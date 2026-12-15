package calculator

import (
	"errors"
	"testing"
	"time"

	"github.com/cockroachdb/apd/v3"
)

func TestCalculate(t *testing.T) {
	tests := []struct {
		name      string
		operation string
		operands  []string
		want      string
		wantErr   error
	}{
		// add
		{name: "add integers", operation: "add", operands: []string{"13", "5"}, want: "18"},
		{name: "add decimals exactly", operation: "add", operands: []string{"0.1", "0.2"}, want: "0.3"},
		{name: "add negatives", operation: "add", operands: []string{"-2.5", "-0.5"}, want: "-3"},
		{name: "add rounds to 16 digits", operation: "add", operands: []string{"1", "0.00000000000000005"}, want: "1"},
		{name: "add switches to scientific", operation: "add", operands: []string{"9999999999999999", "1"}, want: "1E+16"},
		{name: "add scientific operands", operation: "add", operands: []string{"1E+20", "5E+19"}, want: "1.5E+20"},

		// subtract
		{name: "subtract", operation: "subtract", operands: []string{"10", "4.25"}, want: "5.75"},
		{name: "subtract to negative", operation: "subtract", operands: []string{"3", "5"}, want: "-2"},
		{name: "subtract to negative zero", operation: "subtract", operands: []string{"-0", "0"}, want: "0"},

		// multiply
		{name: "multiply", operation: "multiply", operands: []string{"18", "2"}, want: "36"},
		{name: "multiply decimals", operation: "multiply", operands: []string{"1.5", "-0.2"}, want: "-0.3"},
		{name: "multiply negative zero", operation: "multiply", operands: []string{"-0", "5"}, want: "0"},
		{name: "multiply small to scientific", operation: "multiply", operands: []string{"0.001", "0.0001"}, want: "1E-7"},

		// divide
		{name: "divide", operation: "divide", operands: []string{"12", "4"}, want: "3"},
		{name: "divide one third", operation: "divide", operands: []string{"1", "3"}, want: "0.3333333333333333"},
		{name: "divide rounds half up", operation: "divide", operands: []string{"2000", "3"}, want: "666.6666666666667"},
		{name: "divide negative", operation: "divide", operands: []string{"-1", "8"}, want: "-0.125"},
		{name: "divide by zero", operation: "divide", operands: []string{"5", "0"}, wantErr: ErrDivisionByZero},
		{name: "divide by negative zero", operation: "divide", operands: []string{"5", "-0"}, wantErr: ErrDivisionByZero},
		{name: "divide by zero in scientific notation", operation: "divide", operands: []string{"5", "0E+10"}, wantErr: ErrDivisionByZero},
		{name: "divide zero by zero", operation: "divide", operands: []string{"0", "0"}, wantErr: ErrDivisionByZero},

		// power
		{name: "power integer", operation: "power", operands: []string{"2", "10"}, want: "1024"},
		{name: "power negative base odd exponent", operation: "power", operands: []string{"-8", "3"}, want: "-512"},
		{name: "power negative exponent", operation: "power", operands: []string{"2", "-1"}, want: "0.5"},
		{name: "power fractional exponent", operation: "power", operands: []string{"2", "0.5"}, want: "1.414213562373095"},
		{name: "power large fractional exponent", operation: "power", operands: []string{"2.5", "1000.5"}, want: "1.377141850306948E+398"},
		{name: "power zero to zero", operation: "power", operands: []string{"0", "0"}, want: "1"},
		{name: "power negative zero to zero", operation: "power", operands: []string{"-0", "0"}, want: "1"},
		{name: "power zero to positive", operation: "power", operands: []string{"0", "3"}, want: "0"},
		{name: "power zero to negative", operation: "power", operands: []string{"0", "-1"}, wantErr: ErrDivisionByZero},
		{name: "power negative base fractional exponent", operation: "power", operands: []string{"-8", "0.5"}, wantErr: ErrUndefinedResult},
		{name: "power at the upper limit", operation: "power", operands: []string{"10", "1000"}, want: "1E+1000"},
		{name: "power over the upper limit", operation: "power", operands: []string{"10", "1001"}, wantErr: ErrResultOutOfRange},
		{name: "power at the lower limit", operation: "power", operands: []string{"10", "-1000"}, want: "1E-1000"},
		{name: "power under the lower limit", operation: "power", operands: []string{"10", "-1001"}, wantErr: ErrResultOutOfRange},
		{name: "power huge exponent", operation: "power", operands: []string{"10", "999999999"}, wantErr: ErrResultOutOfRange},
		{name: "power huge negative exponent", operation: "power", operands: []string{"10", "-999999999"}, wantErr: ErrResultOutOfRange},
		{name: "power huge fractional result", operation: "power", operands: []string{"2.5", "10000.5"}, wantErr: ErrResultOutOfRange},
		{name: "power exponent beyond int64", operation: "power", operands: []string{"2", "1E+1000"}, wantErr: ErrResultOutOfRange},

		// sqrt
		{name: "sqrt perfect square", operation: "sqrt", operands: []string{"9"}, want: "3"},
		{name: "sqrt irrational", operation: "sqrt", operands: []string{"2"}, want: "1.414213562373095"},
		{name: "sqrt zero", operation: "sqrt", operands: []string{"0"}, want: "0"},
		{name: "sqrt negative zero", operation: "sqrt", operands: []string{"-0"}, want: "0"},
		{name: "sqrt tiny", operation: "sqrt", operands: []string{"1E-999"}, want: "3.162277660168379E-500"},
		{name: "sqrt negative", operation: "sqrt", operands: []string{"-4"}, wantErr: ErrNegativeSquareRoot},

		// percentage
		{name: "percentage", operation: "percentage", operands: []string{"200", "15"}, want: "30"},
		{name: "percentage decimal", operation: "percentage", operands: []string{"80", "12.5"}, want: "10"},
		{name: "percentage negative", operation: "percentage", operands: []string{"-50", "10"}, want: "-5"},
		{name: "percentage avoids intermediate overflow", operation: "percentage", operands: []string{"1E+1000", "200"}, want: "2E+1000"},
		{name: "percentage out of range", operation: "percentage", operands: []string{"1E+1000", "2000"}, wantErr: ErrResultOutOfRange},

		// range
		{name: "overflow", operation: "multiply", operands: []string{"1E+600", "1E+500"}, wantErr: ErrResultOutOfRange},
		{name: "underflow", operation: "multiply", operands: []string{"1E-600", "1E-500"}, wantErr: ErrResultOutOfRange},
		{name: "subnormal", operation: "divide", operands: []string{"1E-1000", "10"}, wantErr: ErrResultOutOfRange},

		// validation
		{name: "unknown operation", operation: "modulo", operands: []string{"5", "3"}, wantErr: ErrUnknownOperation},
		{name: "empty operation", operation: "", operands: []string{"5", "3"}, wantErr: ErrUnknownOperation},
		{name: "operation is case sensitive", operation: "Add", operands: []string{"5", "3"}, wantErr: ErrUnknownOperation},
		{name: "too few operands", operation: "add", operands: []string{"5"}, wantErr: ErrInvalidOperandCount},
		{name: "too many operands", operation: "sqrt", operands: []string{"4", "9"}, wantErr: ErrInvalidOperandCount},
		{name: "no operands", operation: "add", operands: nil, wantErr: ErrInvalidOperandCount},
		{name: "unknown operation before count", operation: "modulo", operands: nil, wantErr: ErrUnknownOperation},
		{name: "count before operand syntax", operation: "add", operands: []string{"abc"}, wantErr: ErrInvalidOperandCount},
		{name: "invalid operand", operation: "add", operands: []string{"1", "NaN"}, wantErr: ErrInvalidOperand},
		{name: "operand too large", operation: "add", operands: []string{"1", "1E+1001"}, wantErr: ErrOperandTooLarge},
	}

	c := New()
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel() // a shared Calculator must be safe for concurrent use

			got, err := c.Calculate(tt.operation, tt.operands)
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("Calculate(%q, %q) error = %v, want %v", tt.operation, tt.operands, err, tt.wantErr)
			}
			if got != tt.want {
				t.Errorf("Calculate(%q, %q) = %q, want %q", tt.operation, tt.operands, got, tt.want)
			}
		})
	}
}

func TestCalculateHugeExponentIsFast(t *testing.T) {
	const limit = time.Second

	start := time.Now()
	_, err := New().Calculate("power", []string{"10", "999999999"})
	elapsed := time.Since(start)

	if !errors.Is(err, ErrResultOutOfRange) {
		t.Fatalf("error = %v, want %v", err, ErrResultOutOfRange)
	}
	if elapsed > limit {
		t.Errorf("took %v, want under %v", elapsed, limit)
	}
}

func TestConditionError(t *testing.T) {
	tests := []struct {
		cond apd.Condition
		want error
	}{
		{0, nil},
		{apd.Inexact | apd.Rounded, nil},
		{apd.DivisionByZero, ErrDivisionByZero},
		{apd.Overflow, ErrResultOutOfRange},
		{apd.Underflow, ErrResultOutOfRange},
		{apd.Subnormal, ErrResultOutOfRange},
		{apd.SystemOverflow, ErrResultOutOfRange},
		{apd.SystemUnderflow, ErrResultOutOfRange},
		{apd.InvalidOperation, ErrUndefinedResult},
		{apd.DivisionUndefined, ErrUndefinedResult},
		{apd.DivisionImpossible, ErrUndefinedResult},
	}

	for _, tt := range tests {
		t.Run(tt.cond.String(), func(t *testing.T) {
			if got := conditionError(tt.cond); !errors.Is(got, tt.want) {
				t.Errorf("conditionError(%v) = %v, want %v", tt.cond, got, tt.want)
			}
		})
	}
}

func TestCheckedReturnsErrorWithoutCondition(t *testing.T) {
	want := errors.New("apd failure")
	if _, err := checked(new(apd.Decimal), 0, want); !errors.Is(err, want) {
		t.Errorf("error = %v, want %v", err, want)
	}
}
