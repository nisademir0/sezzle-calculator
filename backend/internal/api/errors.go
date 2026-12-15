package api

import (
	"errors"
	"net/http"

	"github.com/nisademir0/sezzle-calculator/backend/internal/calculator"
)

// apiError is a handled error: an HTTP status plus the JSON error body.
// 400 means the request is malformed; 422 means it is well-formed but cannot
// be calculated.
type apiError struct {
	status  int
	code    string
	message string
}

// Errors raised by the HTTP layer itself.
var (
	errInvalidJSON = apiError{
		http.StatusBadRequest, "INVALID_JSON",
		`Request body must be a JSON object with an "operation" string and an "operands" array of strings.`,
	}
	errPayloadTooLarge = apiError{
		http.StatusRequestEntityTooLarge, "PAYLOAD_TOO_LARGE",
		"Request body must not exceed 1 KiB.",
	}
	errUnsupportedMediaType = apiError{
		http.StatusUnsupportedMediaType, "UNSUPPORTED_MEDIA_TYPE",
		"Content-Type must be application/json.",
	}
	errInternal = apiError{
		http.StatusInternalServerError, "INTERNAL_ERROR",
		"An unexpected error occurred.",
	}
)

// fromCalculatorError maps a calculator error to its API error. Unknown
// errors become INTERNAL_ERROR.
func fromCalculatorError(err error) apiError {
	switch {
	case errors.Is(err, calculator.ErrInvalidOperand):
		return apiError{http.StatusBadRequest, "INVALID_OPERAND",
			`Operands must be decimal numbers as strings, e.g. "12.5" or "1E+20".`}
	case errors.Is(err, calculator.ErrInvalidOperandCount):
		return apiError{http.StatusBadRequest, "INVALID_OPERAND_COUNT",
			"Wrong number of operands for this operation."}
	case errors.Is(err, calculator.ErrUnknownOperation):
		return apiError{http.StatusUnprocessableEntity, "UNKNOWN_OPERATION",
			"Unknown or missing operation."}
	case errors.Is(err, calculator.ErrDivisionByZero):
		return apiError{http.StatusUnprocessableEntity, "DIVISION_BY_ZERO",
			"Division by zero is not allowed."}
	case errors.Is(err, calculator.ErrNegativeSquareRoot):
		return apiError{http.StatusUnprocessableEntity, "NEGATIVE_SQUARE_ROOT",
			"Cannot take the square root of a negative number."}
	case errors.Is(err, calculator.ErrUndefinedResult):
		return apiError{http.StatusUnprocessableEntity, "UNDEFINED_RESULT",
			"The result is mathematically undefined."}
	case errors.Is(err, calculator.ErrOperandTooLarge):
		return apiError{http.StatusUnprocessableEntity, "OPERAND_TOO_LARGE",
			"Operands must be at most 50 characters with an exponent between -1000 and 1000."}
	case errors.Is(err, calculator.ErrResultOutOfRange):
		return apiError{http.StatusUnprocessableEntity, "RESULT_OUT_OF_RANGE",
			"The result is outside the supported range (exponent between -1000 and 1000)."}
	default:
		return errInternal
	}
}
