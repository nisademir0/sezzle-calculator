// Package calculator implements the calculator's arithmetic on
// arbitrary-precision decimals. It knows nothing about HTTP or JSON.
package calculator

import "github.com/cockroachdb/apd/v3"

// precision is the number of significant digits in every result.
const precision = 16

// Calculator runs operations with a shared, read-only decimal context.
// It is safe for concurrent use.
type Calculator struct {
	ctx apd.Context
}

// New returns a Calculator that rounds results half up to 16 significant
// digits and keeps them within the operand exponent limits.
func New() *Calculator {
	return &Calculator{ctx: apd.Context{
		Precision:   precision,
		MaxExponent: maxAdjustedExponent,
		MinExponent: minAdjustedExponent,
		Rounding:    apd.RoundHalfUp,
		// Traps is left empty: conditions are checked after every
		// operation and mapped to this package's errors.
	}}
}

// Calculate applies the named operation to the operands and returns the
// formatted result. Operands and the result are decimal strings.
//
// Errors are checked in this order: unknown operation, operand count,
// operand syntax, operand limits, and finally the calculation itself.
func (c *Calculator) Calculate(operation string, operands []string) (string, error) {
	op, ok := operations[operation]
	if !ok {
		return "", ErrUnknownOperation
	}
	if len(operands) != op.arity {
		return "", ErrInvalidOperandCount
	}

	args, err := parseOperands(operands)
	if err != nil {
		return "", err
	}

	result, err := op.apply(&c.ctx, args)
	if err != nil {
		return "", err
	}
	return format(result), nil
}
