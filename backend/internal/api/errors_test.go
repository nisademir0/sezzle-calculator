package api

import (
	"errors"
	"fmt"
	"net/http"
	"testing"

	"github.com/nisademir0/sezzle-calculator/backend/internal/calculator"
)

func TestFromCalculatorError(t *testing.T) {
	tests := []struct {
		err        error
		wantStatus int
		wantCode   string
	}{
		{calculator.ErrInvalidOperand, http.StatusBadRequest, "INVALID_OPERAND"},
		{calculator.ErrInvalidOperandCount, http.StatusBadRequest, "INVALID_OPERAND_COUNT"},
		{calculator.ErrUnknownOperation, http.StatusUnprocessableEntity, "UNKNOWN_OPERATION"},
		{calculator.ErrDivisionByZero, http.StatusUnprocessableEntity, "DIVISION_BY_ZERO"},
		{calculator.ErrNegativeSquareRoot, http.StatusUnprocessableEntity, "NEGATIVE_SQUARE_ROOT"},
		{calculator.ErrUndefinedResult, http.StatusUnprocessableEntity, "UNDEFINED_RESULT"},
		{calculator.ErrOperandTooLarge, http.StatusUnprocessableEntity, "OPERAND_TOO_LARGE"},
		{calculator.ErrResultOutOfRange, http.StatusUnprocessableEntity, "RESULT_OUT_OF_RANGE"},
		{fmt.Errorf("wrapped: %w", calculator.ErrDivisionByZero), http.StatusUnprocessableEntity, "DIVISION_BY_ZERO"},
		{errors.New("something else"), http.StatusInternalServerError, "INTERNAL_ERROR"},
	}

	for _, tt := range tests {
		t.Run(tt.err.Error(), func(t *testing.T) {
			got := fromCalculatorError(tt.err)
			if got.status != tt.wantStatus || got.code != tt.wantCode {
				t.Errorf("fromCalculatorError(%v) = %d %s, want %d %s",
					tt.err, got.status, got.code, tt.wantStatus, tt.wantCode)
			}
			if got.message == "" {
				t.Errorf("fromCalculatorError(%v) has an empty message", tt.err)
			}
		})
	}
}
