package calculator

import "github.com/cockroachdb/apd/v3"

// applyFunc computes an operation's result from operands whose count already
// matches the operation's arity.
type applyFunc func(ctx *apd.Context, args []*apd.Decimal) (*apd.Decimal, error)

// operation is a registry entry: the exact number of operands and the function.
type operation struct {
	arity int
	apply applyFunc
}

// operations is the registry of supported operations. Adding an operation
// only takes a new entry here.
var operations = map[string]operation{
	"add":        {arity: 2, apply: binary((*apd.Context).Add)},
	"subtract":   {arity: 2, apply: binary((*apd.Context).Sub)},
	"multiply":   {arity: 2, apply: binary((*apd.Context).Mul)},
	"divide":     {arity: 2, apply: divide},
	"power":      {arity: 2, apply: power},
	"sqrt":       {arity: 1, apply: sqrt},
	"percentage": {arity: 2, apply: percentage},
}

// binary adapts an apd method such as (*apd.Context).Add to an applyFunc.
func binary(f func(ctx *apd.Context, d, x, y *apd.Decimal) (apd.Condition, error)) applyFunc {
	return func(ctx *apd.Context, args []*apd.Decimal) (*apd.Decimal, error) {
		d := new(apd.Decimal)
		cond, err := f(ctx, d, args[0], args[1])
		return checked(d, cond, err)
	}
}

var quo = binary((*apd.Context).Quo)

// divide returns a ÷ b. Any zero divisor, including 0 ÷ 0, is a division by zero.
func divide(ctx *apd.Context, args []*apd.Decimal) (*apd.Decimal, error) {
	if args[1].IsZero() {
		return nil, ErrDivisionByZero
	}
	return quo(ctx, args)
}

var pow = binary((*apd.Context).Pow)

// power returns a ^ b for integer and fractional exponents.
func power(ctx *apd.Context, args []*apd.Decimal) (*apd.Decimal, error) {
	base, exponent := args[0], args[1]
	if base.IsZero() {
		switch {
		case exponent.IsZero():
			// 0 ^ 0 = 1 by convention; apd treats it as undefined.
			return apd.New(1, 0), nil
		case exponent.Negative:
			// 0 ^ -n = 1 ÷ 0 ^ n.
			return nil, ErrDivisionByZero
		}
	}
	return pow(ctx, args)
}

// sqrt returns √a. The square root of -0 is 0.
func sqrt(ctx *apd.Context, args []*apd.Decimal) (*apd.Decimal, error) {
	x := args[0]
	if x.Negative && !x.IsZero() {
		return nil, ErrNegativeSquareRoot
	}
	d := new(apd.Decimal)
	cond, err := ctx.Sqrt(d, x)
	return checked(d, cond, err)
}

// percentage returns a × b ÷ 100 ("b percent of a"). Dividing by 100 only
// shifts the exponent, so it is applied exactly to b and the result is rounded
// once, by the multiplication.
func percentage(ctx *apd.Context, args []*apd.Decimal) (*apd.Decimal, error) {
	percent := new(apd.Decimal).Set(args[1])
	percent.Exponent -= 2
	return binary((*apd.Context).Mul)(ctx, []*apd.Decimal{args[0], percent})
}

// checked returns d, or an error when cond makes d invalid or err is set.
// cond is checked first: apd reports an exponent overflow inside an
// operation (e.g. 10 ^ 999999999) as an error together with the
// SystemOverflow or SystemUnderflow condition.
func checked(d *apd.Decimal, cond apd.Condition, err error) (*apd.Decimal, error) {
	if condErr := conditionError(cond); condErr != nil {
		return nil, condErr
	}
	if err != nil {
		return nil, err
	}
	return d, nil
}

// conditionError maps the apd conditions that make a result invalid to errors.
func conditionError(cond apd.Condition) error {
	switch {
	case cond&apd.DivisionByZero != 0:
		return ErrDivisionByZero
	case cond&(apd.Overflow|apd.Underflow|apd.Subnormal|apd.SystemOverflow|apd.SystemUnderflow) != 0:
		return ErrResultOutOfRange
	case cond&(apd.InvalidOperation|apd.DivisionUndefined|apd.DivisionImpossible) != 0:
		return ErrUndefinedResult
	}
	return nil
}
