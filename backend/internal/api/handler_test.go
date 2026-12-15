package api

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/nisademir0/sezzle-calculator/backend/internal/calculator"
)

// calculatorFunc adapts a function to the Calculator interface.
type calculatorFunc func(operation string, operands []string) (string, error)

func (f calculatorFunc) Calculate(operation string, operands []string) (string, error) {
	return f(operation, operands)
}

func discardLogger() *slog.Logger {
	return slog.New(slog.NewTextHandler(io.Discard, nil))
}

func postCalculate(t *testing.T, h *handler, contentType, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/calculate", strings.NewReader(body))
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	rec := httptest.NewRecorder()
	h.calculate(rec, req)
	return rec
}

// decodeStrict decodes a response body and fails on fields not in v.
func decodeStrict(t *testing.T, body []byte, v any) {
	t.Helper()
	dec := json.NewDecoder(bytes.NewReader(body))
	dec.DisallowUnknownFields()
	if err := dec.Decode(v); err != nil {
		t.Fatalf("decode %s: %v", body, err)
	}
}

func TestCalculateSuccess(t *testing.T) {
	tests := []struct {
		name        string
		contentType string
		body        string
		want        string
	}{
		{"divide", "application/json", `{"operation":"divide","operands":["12","4"]}`, "3"},
		{"charset parameter", "application/json; charset=utf-8", `{"operation":"add","operands":["0.1","0.2"]}`, "0.3"},
		{"uppercase media type", "Application/JSON", `{"operation":"sqrt","operands":["9"]}`, "3"},
		{"fractional power", "application/json", `{"operation":"power","operands":["2","0.5"]}`, "1.414213562373095"},
		{"percentage", "application/json", `{"operation":"percentage","operands":["200","15"]}`, "30"},
		{"trailing whitespace", "application/json", "{\"operation\":\"add\",\"operands\":[\"1\",\"2\"]}\n", "3"},
	}

	h := &handler{calc: calculator.New(), logger: discardLogger()}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			rec := postCalculate(t, h, tt.contentType, tt.body)

			if rec.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200; body %s", rec.Code, rec.Body)
			}
			if ct := rec.Header().Get("Content-Type"); ct != "application/json" {
				t.Errorf("Content-Type = %q, want application/json", ct)
			}
			var got calculateResponse
			decodeStrict(t, rec.Body.Bytes(), &got)
			if got.Result != tt.want {
				t.Errorf("result = %q, want %q", got.Result, tt.want)
			}
		})
	}
}

func TestCalculateErrors(t *testing.T) {
	const jsonType = "application/json"
	oversized := `{"operation":"add","operands":["1","` + strings.Repeat("1", maxBodyBytes) + `"]}`

	tests := []struct {
		name        string
		contentType string
		body        string
		wantStatus  int
		wantCode    string
	}{
		{"missing content type", "", `{"operation":"add","operands":["1","2"]}`, 415, "UNSUPPORTED_MEDIA_TYPE"},
		{"text content type", "text/plain", `{"operation":"add","operands":["1","2"]}`, 415, "UNSUPPORTED_MEDIA_TYPE"},
		{"form content type", "application/x-www-form-urlencoded", "operation=add", 415, "UNSUPPORTED_MEDIA_TYPE"},
		{"content type checked before body", "text/plain", "not json", 415, "UNSUPPORTED_MEDIA_TYPE"},

		{"body too large", jsonType, oversized, 413, "PAYLOAD_TOO_LARGE"},
		{"trailing data too large", jsonType, `{"operation":"add","operands":["1","2"]}` + strings.Repeat(" ", maxBodyBytes), 413, "PAYLOAD_TOO_LARGE"},

		{"empty body", jsonType, "", 400, "INVALID_JSON"},
		{"malformed JSON", jsonType, `{"operation":`, 400, "INVALID_JSON"},
		{"array instead of object", jsonType, `["add"]`, 400, "INVALID_JSON"},
		{"number operand", jsonType, `{"operation":"add","operands":[1,2]}`, 400, "INVALID_JSON"},
		{"operands not an array", jsonType, `{"operation":"add","operands":"1,2"}`, 400, "INVALID_JSON"},
		{"unknown field", jsonType, `{"operation":"add","operands":["1","2"],"precision":4}`, 400, "INVALID_JSON"},
		{"trailing object", jsonType, `{"operation":"add","operands":["1","2"]}{}`, 400, "INVALID_JSON"},
		{"trailing garbage", jsonType, `{"operation":"add","operands":["1","2"]} x`, 400, "INVALID_JSON"},

		{"invalid operand", jsonType, `{"operation":"add","operands":["1","abc"]}`, 400, "INVALID_OPERAND"},
		{"NaN operand", jsonType, `{"operation":"add","operands":["NaN","1"]}`, 400, "INVALID_OPERAND"},
		{"wrong operand count", jsonType, `{"operation":"sqrt","operands":["1","2"]}`, 400, "INVALID_OPERAND_COUNT"},
		{"missing operands", jsonType, `{"operation":"add"}`, 400, "INVALID_OPERAND_COUNT"},

		{"unknown operation", jsonType, `{"operation":"modulo","operands":["5","3"]}`, 422, "UNKNOWN_OPERATION"},
		{"missing operation", jsonType, `{"operands":["5","3"]}`, 422, "UNKNOWN_OPERATION"},
		{"division by zero", jsonType, `{"operation":"divide","operands":["5","0"]}`, 422, "DIVISION_BY_ZERO"},
		{"zero to a negative power", jsonType, `{"operation":"power","operands":["0","-2"]}`, 422, "DIVISION_BY_ZERO"},
		{"negative square root", jsonType, `{"operation":"sqrt","operands":["-4"]}`, 422, "NEGATIVE_SQUARE_ROOT"},
		{"undefined result", jsonType, `{"operation":"power","operands":["-8","0.5"]}`, 422, "UNDEFINED_RESULT"},
		{"operand too large", jsonType, `{"operation":"add","operands":["1E+1001","1"]}`, 422, "OPERAND_TOO_LARGE"},
		{"result out of range", jsonType, `{"operation":"power","operands":["10","999999999"]}`, 422, "RESULT_OUT_OF_RANGE"},
	}

	h := &handler{calc: calculator.New(), logger: discardLogger()}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			rec := postCalculate(t, h, tt.contentType, tt.body)
			assertError(t, rec, tt.wantStatus, tt.wantCode)
		})
	}
}

func TestCalculateUnexpectedErrorIsInternalAndLogged(t *testing.T) {
	var logs bytes.Buffer
	h := &handler{
		calc: calculatorFunc(func(string, []string) (string, error) {
			return "", errors.New("boom")
		}),
		logger: slog.New(slog.NewTextHandler(&logs, nil)),
	}

	rec := postCalculate(t, h, "application/json", `{"operation":"add","operands":["1","2"]}`)

	assertError(t, rec, http.StatusInternalServerError, "INTERNAL_ERROR")
	if !strings.Contains(logs.String(), "boom") {
		t.Errorf("log %q does not contain the error", logs.String())
	}
}

func TestCalculateHandledErrorIsNotLogged(t *testing.T) {
	var logs bytes.Buffer
	h := &handler{calc: calculator.New(), logger: slog.New(slog.NewTextHandler(&logs, nil))}

	postCalculate(t, h, "application/json", `{"operation":"divide","operands":["1","0"]}`)

	if logs.Len() != 0 {
		t.Errorf("unexpected log output: %s", logs.String())
	}
}

// assertError checks the status, the Content-Type and the exact error JSON shape.
func assertError(t *testing.T, rec *httptest.ResponseRecorder, wantStatus int, wantCode string) {
	t.Helper()
	if rec.Code != wantStatus {
		t.Errorf("status = %d, want %d; body %s", rec.Code, wantStatus, rec.Body)
	}
	if ct := rec.Header().Get("Content-Type"); ct != "application/json" {
		t.Errorf("Content-Type = %q, want application/json", ct)
	}
	var got errorResponse
	decodeStrict(t, rec.Body.Bytes(), &got)
	if got.Error.Code != wantCode {
		t.Errorf("code = %q, want %q", got.Error.Code, wantCode)
	}
	if got.Error.Message == "" {
		t.Error("message is empty")
	}
}
