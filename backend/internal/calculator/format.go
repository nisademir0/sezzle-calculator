package calculator

import (
	"strconv"
	"strings"

	"github.com/cockroachdb/apd/v3"
)

// Results use plain notation when the adjusted exponent is within these
// bounds: at most as many integer digits as the precision (8) and an absolute
// value of at least 0.000001. Larger integers would show rounded-off zeros.
const (
	maxPlainAdjustedExponent = precision - 1
	minPlainAdjustedExponent = -6
)

// format renders d without trailing zeros, in plain notation ("12.5") or, for
// very large or small values, in scientific notation ("1.5E+20", "1E-7").
func format(d *apd.Decimal) string {
	var r apd.Decimal
	r.Reduce(d)
	if r.IsZero() {
		return "0" // also turns -0 into 0
	}

	adjusted := r.NumDigits() + int64(r.Exponent) - 1
	if adjusted >= minPlainAdjustedExponent && adjusted <= maxPlainAdjustedExponent {
		return r.Text('f')
	}
	return scientific(&r, adjusted)
}

// scientific renders a reduced, non-zero d as "<mantissa>E<sign><exponent>".
func scientific(d *apd.Decimal, adjusted int64) string {
	digits := d.Coeff.String()

	var b strings.Builder
	if d.Negative {
		b.WriteByte('-')
	}
	b.WriteString(digits[:1])
	if len(digits) > 1 {
		b.WriteByte('.')
		b.WriteString(digits[1:])
	}
	b.WriteByte('E')
	if adjusted >= 0 {
		b.WriteByte('+')
	}
	b.WriteString(strconv.FormatInt(adjusted, 10))
	return b.String()
}
