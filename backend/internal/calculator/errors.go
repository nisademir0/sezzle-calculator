package calculator

import "errors"

// Errors returned by Calculate. Callers match them with errors.Is.
var (
	// ErrUnknownOperation means the operation name is not registered.
	ErrUnknownOperation = errors.New("unknown operation")
	// ErrInvalidOperandCount means the number of operands does not match the operation's arity.
	ErrInvalidOperandCount = errors.New("invalid number of operands")
	// ErrInvalidOperand means an operand is not a valid decimal number.
	ErrInvalidOperand = errors.New("invalid operand")
	// ErrOperandTooLarge means an operand is too long or its exponent is out of range.
	ErrOperandTooLarge = errors.New("operand too large")
	// ErrDivisionByZero means the calculation divides by zero.
	ErrDivisionByZero = errors.New("division by zero")
	// ErrNegativeSquareRoot means the square root of a negative number was requested.
	ErrNegativeSquareRoot = errors.New("square root of a negative number")
	// ErrUndefinedResult means the result is mathematically undefined.
	ErrUndefinedResult = errors.New("undefined result")
	// ErrResultOutOfRange means the result overflows or underflows the supported range.
	ErrResultOutOfRange = errors.New("result out of range")
)
