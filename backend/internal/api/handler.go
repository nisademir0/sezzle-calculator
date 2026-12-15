package api

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"mime"
	"net/http"
)

// maxBodyBytes is the maximum request body size (1 KiB).
const maxBodyBytes = 1 << 10

// Calculator performs a named operation on decimal string operands.
// *calculator.Calculator implements it.
type Calculator interface {
	Calculate(operation string, operands []string) (string, error)
}

// handler serves the calculator endpoints.
type handler struct {
	calc   Calculator
	logger *slog.Logger
}

// calculate handles POST /api/v1/calculate. Checks run in this order:
// Content-Type (415), body size and JSON (413/400), then the calculator's
// own validation and the calculation (400/422/200).
func (h *handler) calculate(w http.ResponseWriter, r *http.Request) {
	if !isJSON(r.Header.Get("Content-Type")) {
		writeError(w, errUnsupportedMediaType)
		return
	}

	var req calculateRequest
	if err := decodeJSON(http.MaxBytesReader(w, r.Body, maxBodyBytes), &req); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, errPayloadTooLarge)
		} else {
			writeError(w, errInvalidJSON)
		}
		return
	}

	result, err := h.calc.Calculate(req.Operation, req.Operands)
	if err != nil {
		apiErr := fromCalculatorError(err)
		if apiErr.status == http.StatusInternalServerError {
			h.logger.Error("calculation failed", "operation", req.Operation, "error", err)
		}
		writeError(w, apiErr)
		return
	}
	writeJSON(w, http.StatusOK, calculateResponse{Result: result})
}

// isJSON reports whether a Content-Type header is application/json,
// with or without parameters such as charset.
func isJSON(contentType string) bool {
	mediaType, _, err := mime.ParseMediaType(contentType)
	return err == nil && mediaType == "application/json"
}

// decodeJSON decodes exactly one JSON value into v. Unknown fields, wrong
// types and trailing data after the value are errors.
func decodeJSON(r io.Reader, v any) error {
	dec := json.NewDecoder(r)
	dec.DisallowUnknownFields()
	if err := dec.Decode(v); err != nil {
		return err
	}
	if err := dec.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			return err
		}
		return errors.New("unexpected data after the JSON value")
	}
	return nil
}

// writeError writes a handled error as JSON.
func writeError(w http.ResponseWriter, e apiError) {
	writeJSON(w, e.status, errorResponse{Error: errorBody{Code: e.code, Message: e.message}})
}

// writeJSON writes v as a JSON response with the given status.
func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	// The status is already sent, so an encoding error (in practice only a
	// disconnected client) cannot be reported to the client anymore.
	_ = json.NewEncoder(w).Encode(v)
}
