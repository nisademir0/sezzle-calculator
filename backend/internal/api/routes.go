package api

import (
	"log/slog"
	"net/http"
)

// NewRouter returns the service's HTTP handler: the calculator and health
// endpoints, wrapped in panic recovery. Unknown paths (404) and wrong methods
// (405) are answered by http.ServeMux itself.
func NewRouter(calc Calculator, logger *slog.Logger) http.Handler {
	h := &handler{calc: calc, logger: logger}

	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/calculate", h.calculate)
	mux.HandleFunc("GET /healthz", health)

	return recoverPanics(logger, mux)
}

// health handles GET /healthz.
func health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, healthResponse{Status: "ok"})
}
