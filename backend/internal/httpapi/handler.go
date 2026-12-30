// Package httpapi exposes the calculator over JSON and HTTP.
package httpapi

import (
	"encoding/json/v2"
	"log/slog"
	"net/http"
	"time"
)

const (
	calculatePath = "/api/v1/calculate"
	evaluatePath  = "/api/v1/evaluate"
	healthPath    = "/healthz"
)

type response struct {
	status int
	body   any
}

func failure(status int, code, message string) response {
	return response{status, map[string]any{
		"error": map[string]string{"code": code, "message": message},
	}}
}

func internalError() response {
	return failure(http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to process the request.")
}

// New serves exact API routes without redirecting or cleaning unknown paths.
func New(logger *slog.Logger) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		res := dispatch(w, r)
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
		w.WriteHeader(res.status)
		if r.Method != http.MethodHead {
			if err := json.MarshalWrite(w, res.body); err != nil {
				logger.Warn("response write failed", "status", res.status)
			}
		}
		route := r.URL.Path
		if res.status == http.StatusNotFound {
			route = "unknown"
		}
		logger.Info("request", "method", r.Method, "route", route, "status", res.status, "duration", time.Since(start))
	})
}

func dispatch(w http.ResponseWriter, r *http.Request) (res response) {
	// Finish request processing before committing headers so failures stay JSON.
	defer func() {
		if recover() != nil {
			res = internalError()
		}
	}()

	switch r.URL.Path {
	case healthPath:
		if r.Method == http.MethodGet {
			return response{http.StatusOK, map[string]string{"status": "ok"}}
		}
		w.Header().Set("Allow", http.MethodGet)
	case calculatePath, evaluatePath:
		if r.Method == http.MethodPost {
			return calculate(w, r)
		}
		w.Header().Set("Allow", http.MethodPost)
	default:
		return failure(http.StatusNotFound, "NOT_FOUND", "Endpoint not found.")
	}
	return failure(http.StatusMethodNotAllowed, "METHOD_NOT_ALLOWED", "Method not allowed.")
}
