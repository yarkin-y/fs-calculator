package httpapi

import (
	"errors"
	"io/fs"
	"net/http"
	"strings"
)

// WithFrontend serves the Vite entry page and its fingerprinted assets.
// Delegate all other paths to the API to preserve its JSON errors.
func WithFrontend(api http.Handler, files fs.FS) (http.Handler, error) {
	index, err := fs.Stat(files, "index.html")
	if err != nil || !index.Mode().IsRegular() {
		return nil, errors.New("STATIC_DIR must contain an index.html file")
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		name := strings.TrimPrefix(r.URL.Path, "/")
		switch {
		case r.URL.Path == "/":
			name = "index.html"
			w.Header().Set("Cache-Control", "no-cache")
		case strings.HasPrefix(name, "assets/") && fs.ValidPath(name):
			info, err := fs.Stat(files, name)
			if err != nil || !info.Mode().IsRegular() {
				api.ServeHTTP(w, r)
				return
			}
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		default:
			api.ServeHTTP(w, r)
			return
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			w.Header().Set("Cache-Control", "no-store")
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}
		http.ServeFileFS(w, r, files, name)
	}), nil
}
