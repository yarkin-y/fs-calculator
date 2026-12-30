package httpapi_test

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"

	"fs-calculator/backend/internal/httpapi"
)

const path = "/api/v1/calculate"

func TestEvaluate(t *testing.T) {
	const url = "/api/v1/evaluate"
	eval := func(body string, status int) *httptest.ResponseRecorder {
		t.Helper()
		return serve(t, request("POST", url, "application/json", body), status)
	}
	if w := eval(`{"expression":"2 + (3 × 4)^2 ÷ 6"}`, 200); w.Body.String() != `{"result":26}` {
		t.Fatalf("unexpected result %s", w.Body)
	}
	for _, body := range []string{`{}`, `{"expression":null}`, `{"expression":1}`, `{"expression":"1","extra":true}`, `{"expression":"1","expression":"2"}`, `{"expression":"1"} 2`} {
		checkError(t, eval(body, 400), "INVALID_REQUEST")
	}
	checkError(t, eval(`{"expression":"2+("}`, 400), "INVALID_EXPRESSION")
	checkError(t, eval(`{"expression":"2/(1-1)"}`, 422), "DIVISION_BY_ZERO")
	checkError(t, eval(`{"expression":"√(-1)"}`, 422), "DOMAIN_ERROR")
	checkError(t, eval(`{"expression":"2^1024"}`, 422), "NUMERIC_OVERFLOW")
	checkError(t, eval(strings.Repeat(" ", 4097), 413), "REQUEST_TOO_LARGE")
	checkError(t, serve(t, request("GET", url, "", ""), 405), "METHOD_NOT_ALLOWED")
	checkError(t, serve(t, request("POST", url, "text/plain", "1"), 415), "UNSUPPORTED_MEDIA_TYPE")
}

func request(method, url, media, body string) *http.Request {
	r := httptest.NewRequest(method, url, strings.NewReader(body))
	if media != "" {
		r.Header.Set("Content-Type", media)
	}
	return r
}

func post(body string) *http.Request {
	return request("POST", path, "application/json", body)
}

func serve(t *testing.T, r *http.Request, status int) *httptest.ResponseRecorder {
	t.Helper()
	w := httptest.NewRecorder()
	httpapi.New(slog.New(slog.DiscardHandler)).ServeHTTP(w, r)
	if w.Code != status {
		t.Fatalf("got %d %s, want %d", w.Code, w.Body, status)
	}
	for name, want := range map[string]string{
		"Content-Type":                "application/json",
		"Cache-Control":               "no-store",
		"X-Content-Type-Options":      "nosniff",
		"Access-Control-Allow-Origin": "",
	} {
		if got := w.Header().Get(name); got != want {
			t.Errorf("%s = %q, want %q", name, got, want)
		}
	}
	return w
}

func checkError(t *testing.T, w *httptest.ResponseRecorder, code string) {
	t.Helper()
	var envelope map[string]map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &envelope); err != nil {
		t.Fatal(err)
	}
	detail := envelope["error"]
	if len(envelope) != 1 || len(detail) != 2 || detail["code"] != code || detail["message"] == "" {
		t.Fatalf("got %s, want JSON error %s", w.Body, code)
	}
	if code == "DIVISION_BY_ZERO" && detail["message"] != "Cannot divide by zero." {
		t.Fatalf("unexpected division error %q", detail["message"])
	}
}

func TestOperations(t *testing.T) {
	for _, tc := range []struct {
		op, args string
		want     float64
	}{
		{"add", "[12,8]", 20},
		{"subtract", "[4,10]", -6},
		{"multiply", "[6,7]", 42},
		{"divide", "[2e1,4]", 5},
		{"power", "[2,-3]", 0.125},
		{"sqrt", "[144]", 12},
		{"percentage", "[25]", 0.25},
		{"multiply", "[-4,0]", 0},
	} {
		t.Run(tc.op, func(t *testing.T) {
			body := `{"operands":` + tc.args + `,"operation":"` + tc.op + `"}`
			w := serve(t, request("POST", path, "application/json; charset=UTF-8", body), 200)
			var got map[string]any
			if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
				t.Fatal(err)
			}
			want := map[string]any{"operation": tc.op, "result": tc.want}
			if !reflect.DeepEqual(got, want) {
				t.Fatalf("got %v, want %v", got, want)
			}
		})
	}
}

func TestCalculationErrors(t *testing.T) {
	for _, tc := range []struct {
		name, body string
		status     int
		code       string
	}{
		{"empty", "", 400, "INVALID_REQUEST"},
		{"bad json", `{"`, 400, "INVALID_REQUEST"},
		{"array", `[]`, 400, "INVALID_REQUEST"},
		{"null", `null`, 400, "INVALID_REQUEST"},
		{"absent operation", `{"operands":[1]}`, 400, "INVALID_REQUEST"},
		{"null operation", `{"operation":null}`, 400, "INVALID_REQUEST"},
		{"empty operation", `{"operation":""}`, 400, "INVALID_REQUEST"},
		{"number operation", `{"operation":42}`, 400, "INVALID_REQUEST"},
		{"wrong key case", `{"Operation":"sqrt","operands":[9]}`, 400, "INVALID_REQUEST"},
		{"unknown key", `{"operation":"sqrt","operands":[9],"other":1}`, 400, "INVALID_REQUEST"},
		{"duplicate key", `{"operation":"sqrt","operands":[9],"oper\u0061nds":[4]}`, 400, "INVALID_REQUEST"},
		{"trailing value", `{"operation":"sqrt","operands":[9]} {}`, 400, "INVALID_REQUEST"},
		{"trailing garbage", `{"operation":"sqrt","operands":[9]}!`, 400, "INVALID_REQUEST"},
		{"invalid utf8", `{"operation":"` + "\xff" + `","operands":[1]}`, 400, "INVALID_REQUEST"},
		{"nan", `{"operation":"sqrt","operands":[NaN]}`, 400, "INVALID_REQUEST"},
		{"infinity", `{"operation":"sqrt","operands":[Infinity]}`, 400, "INVALID_REQUEST"},
		{"unknown operation before operands", `{"operation":"mod","operands":false}`, 400, "INVALID_OPERATION"},
		{"case sensitive", `{"operation":"ADD","operands":[1,2]}`, 400, "INVALID_OPERATION"},
		{"missing", `{"operation":"sqrt"}`, 400, "INVALID_OPERANDS"},
		{"null array", `{"operation":"sqrt","operands":null}`, 400, "INVALID_OPERANDS"},
		{"not array", `{"operation":"sqrt","operands":9}`, 400, "INVALID_OPERANDS"},
		{"empty array", `{"operation":"sqrt","operands":[]}`, 400, "INVALID_OPERANDS"},
		{"short", `{"operation":"add","operands":[1]}`, 400, "INVALID_OPERANDS"},
		{"excess", `{"operation":"sqrt","operands":[9,4]}`, 400, "INVALID_OPERANDS"},
		{"null element", `{"operation":"divide","operands":[1,null]}`, 400, "INVALID_OPERANDS"},
		{"string", `{"operation":"sqrt","operands":["9"]}`, 400, "INVALID_OPERANDS"},
		{"bool", `{"operation":"sqrt","operands":[true]}`, 400, "INVALID_OPERANDS"},
		{"input overflow", `{"operation":"sqrt","operands":[1e400]}`, 400, "INVALID_OPERANDS"},
		{"zero", `{"operation":"divide","operands":[1,0]}`, 422, "DIVISION_BY_ZERO"},
		{"negative zero", `{"operation":"divide","operands":[1,-0]}`, 422, "DIVISION_BY_ZERO"},
		{"negative sqrt", `{"operation":"sqrt","operands":[-1]}`, 422, "DOMAIN_ERROR"},
		{"zero power", `{"operation":"power","operands":[0,0]}`, 422, "DOMAIN_ERROR"},
		{"negative power", `{"operation":"power","operands":[0,-1]}`, 422, "DOMAIN_ERROR"},
		{"complex power", `{"operation":"power","operands":[-2,0.5]}`, 422, "DOMAIN_ERROR"},
		{"output overflow", `{"operation":"multiply","operands":[1e308,2]}`, 422, "NUMERIC_OVERFLOW"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			checkError(t, serve(t, post(tc.body), tc.status), tc.code)
		})
	}
}

func TestMediaType(t *testing.T) {
	for _, media := range []string{"", "text/plain", "application/json; charset=latin1", "application/json; x", "application/json; version=1"} {
		r := request("POST", path, media, "")
		checkError(t, serve(t, r, 415), "UNSUPPORTED_MEDIA_TYPE")
	}
	r := post("")
	r.Header.Add("Content-Type", "text/plain")
	checkError(t, serve(t, r, 415), "UNSUPPORTED_MEDIA_TYPE")
}

func TestBodyLimit(t *testing.T) {
	body := `{"operation":"sqrt","operands":[9]}`
	body += strings.Repeat(" ", 4096-len(body))
	serve(t, post(body), 200)
	r := post(body + " ")
	r.ContentLength = -1
	checkError(t, serve(t, r, 413), "REQUEST_TOO_LARGE")
}

func TestRoutes(t *testing.T) {
	w := serve(t, request("GET", "/healthz", "", ""), 200)
	if w.Body.String() != `{"status":"ok"}` {
		t.Fatalf("unexpected health response %s", w.Body)
	}
	for _, url := range []string{"/api", path + "/", "/api/v2/calculate", "/api//calculate"} {
		checkError(t, serve(t, request("GET", url, "", ""), 404), "NOT_FOUND")
	}
	for url, allow := range map[string]string{path: "POST", "/healthz": "GET"} {
		w := serve(t, request("PUT", url, "", ""), 405)
		checkError(t, w, "METHOD_NOT_ALLOWED")
		if w.Header().Get("Allow") != allow {
			t.Errorf("%s should allow %s", url, allow)
		}
		if w := serve(t, request("HEAD", url, "", ""), 405); w.Body.Len() != 0 {
			t.Error("HEAD must omit the body")
		}
	}
}

type brokenBody struct{}

func (brokenBody) Read([]byte) (int, error) { panic("private runtime detail") }

func TestInternalError(t *testing.T) {
	r := post("")
	r.Body = io.NopCloser(brokenBody{})
	w := serve(t, r, 500)
	checkError(t, w, "INTERNAL_ERROR")
	if strings.Contains(w.Body.String(), "private") {
		t.Fatal("client saw runtime detail")
	}
}

func TestLogsOmitInput(t *testing.T) {
	var logs bytes.Buffer
	handler := httpapi.New(slog.New(slog.NewJSONHandler(&logs, nil)))
	handler.ServeHTTP(httptest.NewRecorder(), request("POST", path+"?token=private", "application/json", `{"operation":"private"}`))
	if strings.Contains(logs.String(), "private") || !strings.Contains(logs.String(), `"status":400`) {
		t.Fatalf("unexpected log %s", logs.String())
	}
}
