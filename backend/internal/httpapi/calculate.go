package httpapi

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"io"
	"mime"
	"net/http"
	"strings"

	"fs-calculator/backend/internal/calculator"
)

const maxBodyBytes = 4096

type calculation struct {
	Operation calculator.Operation `json:"operation"`
	Operands  jsontext.Value       `json:"operands"`
}

type result struct {
	Operation calculator.Operation `json:"operation"`
	Result    float64              `json:"result"`
}

func isJSON(header http.Header) bool {
	if len(header.Values("Content-Type")) != 1 {
		return false
	}
	mediaType, params, err := mime.ParseMediaType(header.Get("Content-Type"))
	if err != nil || mediaType != "application/json" {
		return false
	}
	return len(params) == 0 || (len(params) == 1 && strings.EqualFold(params["charset"], "utf-8"))
}

func calculate(w http.ResponseWriter, r *http.Request) response {
	if !isJSON(r.Header) {
		return failure(http.StatusUnsupportedMediaType, "UNSUPPORTED_MEDIA_TYPE", "Send UTF-8 application/json.")
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBodyBytes))
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		return failure(http.StatusRequestEntityTooLarge, "REQUEST_TOO_LARGE", "Request exceeds 4096 bytes.")
	}
	if err != nil {
		return failure(http.StatusBadRequest, "INVALID_REQUEST", "Unable to read request.")
	}
	if r.URL.Path == evaluatePath {
		return evaluate(body)
	}

	// JSON v2 rejects duplicate keys, invalid UTF-8 and trailing values.
	// Delay operand decoding so malformed structure and unknown operations take precedence.
	var req calculation
	if json.Unmarshal(body, &req, json.RejectUnknownMembers(true)) != nil || req.Operation == "" {
		return failure(http.StatusBadRequest, "INVALID_REQUEST", "Send one JSON object with operation and operands.")
	}
	if req.Operation.Arity() == 0 {
		return calculationError(calculator.ErrOperation)
	}

	// A pointer distinguishes a JSON null element from a numeric zero.
	var values []*float64
	if err := json.Unmarshal(req.Operands, &values); err != nil || len(values) != req.Operation.Arity() {
		return calculationError(calculator.ErrOperands)
	}
	operands := make([]float64, len(values))
	for i, value := range values {
		if value == nil {
			return calculationError(calculator.ErrOperands)
		}
		operands[i] = *value
	}
	n, err := calculator.Calculate(req.Operation, operands)
	if err != nil {
		return calculationError(err)
	}
	return response{http.StatusOK, result{Operation: req.Operation, Result: n}}
}

func evaluate(body []byte) response {
	var req struct {
		Expression *string `json:"expression"`
	}
	if json.Unmarshal(body, &req, json.RejectUnknownMembers(true)) != nil || req.Expression == nil {
		return failure(http.StatusBadRequest, "INVALID_REQUEST", "Send one JSON object with an expression string.")
	}
	n, err := calculator.Evaluate(*req.Expression)
	if err != nil {
		return calculationError(err)
	}
	return response{http.StatusOK, map[string]float64{"result": n}}
}

func calculationError(err error) response {
	switch err {
	case calculator.ErrExpression:
		return failure(http.StatusBadRequest, "INVALID_EXPRESSION", "Check the numbers, operators and parentheses. Limit expressions to 512 characters.")
	case calculator.ErrOperation:
		return failure(http.StatusBadRequest, "INVALID_OPERATION", "Unsupported operation.")
	case calculator.ErrOperands:
		return failure(http.StatusBadRequest, "INVALID_OPERANDS", "Provide the required number of finite numeric operands.")
	case calculator.ErrDivision:
		return failure(http.StatusUnprocessableEntity, "DIVISION_BY_ZERO", "Cannot divide by zero.")
	case calculator.ErrDomain:
		return failure(http.StatusUnprocessableEntity, "DOMAIN_ERROR", "This operation is undefined for these real numbers.")
	case calculator.ErrOverflow:
		return failure(http.StatusUnprocessableEntity, "NUMERIC_OVERFLOW", "Result exceeds the supported numeric range.")
	default:
		return internalError()
	}
}
