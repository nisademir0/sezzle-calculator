package api

import (
	"log/slog"
	"net/http"
)

// recoverPanics turns a panic in next into a logged 500 INTERNAL_ERROR
// response instead of a dropped connection. http.ErrAbortHandler is
// re-raised, because net/http uses it to abort a response on purpose.
func recoverPanics(logger *slog.Logger, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			v := recover()
			if v == nil {
				return
			}
			if v == http.ErrAbortHandler { // recover returns the value itself, never a wrapped error
				panic(v)
			}
			logger.Error("panic recovered", "panic", v, "method", r.Method, "path", r.URL.Path)
			writeError(w, errInternal)
		}()
		next.ServeHTTP(w, r)
	})
}
