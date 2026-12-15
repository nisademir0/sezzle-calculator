package api

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/nisademir0/sezzle-calculator/backend/internal/calculator"
)

func serve(method, path, body string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	NewRouter(calculator.New(), discardLogger()).ServeHTTP(rec, req)
	return rec
}

func TestHealth(t *testing.T) {
	rec := serve(http.MethodGet, "/healthz", "")

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if ct := rec.Header().Get("Content-Type"); ct != "application/json" {
		t.Errorf("Content-Type = %q, want application/json", ct)
	}
	var got healthResponse
	decodeStrict(t, rec.Body.Bytes(), &got)
	if got.Status != "ok" {
		t.Errorf("status field = %q, want ok", got.Status)
	}
}

func TestRoutes(t *testing.T) {
	tests := []struct {
		name       string
		method     string
		path       string
		body       string
		wantStatus int
	}{
		{"calculate", http.MethodPost, "/api/v1/calculate", `{"operation":"add","operands":["13","5"]}`, http.StatusOK},
		{"unknown path", http.MethodGet, "/nope", "", http.StatusNotFound},
		{"calculate with GET", http.MethodGet, "/api/v1/calculate", "", http.StatusMethodNotAllowed},
		{"health with POST", http.MethodPost, "/healthz", "", http.StatusMethodNotAllowed},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if rec := serve(tt.method, tt.path, tt.body); rec.Code != tt.wantStatus {
				t.Errorf("%s %s status = %d, want %d", tt.method, tt.path, rec.Code, tt.wantStatus)
			}
		})
	}
}
