package calculator

import (
	"regexp"

	"github.com/cockroachdb/apd/v3"
)

// Limits for operands and results. They keep arbitrary-precision arithmetic
// cheap enough that a single request cannot exhaust CPU or memory.
const (
	// maxOperandLength is the maximum operand length in characters,
	// including sign, decimal point and exponent.
	maxOperandLength = 50
	// maxAdjustedExponent and minAdjustedExponent bound the adjusted exponent
	// (the exponent in scientific notation) of operands and results:
	// 1E-1000 <= abs(x) < 1E+1001, or x = 0.
	maxAdjustedExponent = 1000
	minAdjustedExponent = -1000
)

// operandPattern accepts an optional sign, digits, an optional fraction and an
// optional exponent, e.g. "-12", "0.5", "1E+20", "2.5e-3". It rejects
// everything else apd would accept, such as "NaN", "Infinity" or whitespace.
var operandPattern = regexp.MustCompile(`^[+-]?[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?$`)

// parseOperands converts operand strings to decimals. The syntax of every
// operand is checked before any size limit, so a malformed operand is always
// reported as ErrInvalidOperand even when another one is too large.
func parseOperands(operands []string) ([]*apd.Decimal, error) {
	for _, s := range operands {
		if !operandPattern.MatchString(s) {
			return nil, ErrInvalidOperand
		}
	}

	args := make([]*apd.Decimal, len(operands))
	for i, s := range operands {
		d, err := parseOperand(s)
		if err != nil {
			return nil, err
		}
		args[i] = d
	}
	return args, nil
}

// parseOperand converts a syntactically valid operand and enforces the limits.
func parseOperand(s string) (*apd.Decimal, error) {
	if len(s) > maxOperandLength {
		return nil, ErrOperandTooLarge
	}

	d, _, err := apd.NewFromString(s)
	if err != nil {
		// The syntax is already valid, so apd only fails when the exponent
		// does not fit its own range.
		return nil, ErrOperandTooLarge
	}

	if !d.IsZero() && !inRange(d) {
		return nil, ErrOperandTooLarge
	}
	return d, nil
}

// inRange reports whether the adjusted exponent of a non-zero d is within the limits.
func inRange(d *apd.Decimal) bool {
	adjusted := d.NumDigits() + int64(d.Exponent) - 1
	return adjusted >= minAdjustedExponent && adjusted <= maxAdjustedExponent
}
