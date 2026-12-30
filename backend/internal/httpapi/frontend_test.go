package httpapi_test

import (
	"log/slog"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"fs-calculator/backend/internal/httpapi"
)

func TestFrontend(t *testing.T) {
	api := httpapi.New(slog.New(slog.DiscardHandler))
	if _, err := httpapi.WithFrontend(api, fstest.MapFS{}); err == nil {
		t.Fatal("accepted missing frontend")
	}
	handler, err := httpapi.WithFrontend(api, fstest.MapFS{
		"index.html":           {Data: []byte("<main>Calculator</main>")},
		"assets/app-abc.js":    {Data: []byte("export default 1")},
		"assets/private/other": {Data: []byte("nested")},
		"secret.txt":           {Data: []byte("private")},
	})
	if err != nil {
		t.Fatal(err)
	}
	send := func(method, path string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, httptest.NewRequest(method, path, nil))
		return w
	}
	index := send("GET", "/")
	if index.Code != 200 || index.Body.String() != "<main>Calculator</main>" ||
		index.Header().Get("Cache-Control") != "no-cache" ||
		!strings.Contains(index.Header().Get("Content-Security-Policy"), "frame-ancestors 'none'") ||
		index.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatalf("unexpected index response: %v", index)
	}
	js := send("GET", "/assets/app-abc.js")
	if js.Code != 200 || js.Body.String() != "export default 1" ||
		!strings.Contains(js.Header().Get("Cache-Control"), "immutable") {
		t.Fatalf("unexpected asset response: %v", js)
	}
	if w := send("HEAD", "/"); w.Code != 200 || w.Body.Len() != 0 {
		t.Fatal("HEAD must return headers only")
	}
	if w := send("POST", "/"); w.Code != 405 || w.Header().Get("Allow") != "GET, HEAD" {
		t.Fatal("static files should only support GET and HEAD")
	}
	if w := send("GET", "/healthz"); w.Code != 200 || w.Body.String() != `{"status":"ok"}` {
		t.Fatal("health route was shadowed")
	}
	for _, path := range []string{"/api/missing", "/assets/../secret.txt", "/assets/private", "/assets/missing.js", "/secret.txt"} {
		w := send("GET", path)
		if w.Code != 404 {
			t.Fatalf("unexpected status %d for %s", w.Code, path)
		}
		checkError(t, w, "NOT_FOUND")
	}
}
