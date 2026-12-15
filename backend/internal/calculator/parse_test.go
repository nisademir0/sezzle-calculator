package calculator

import (
	"errors"
	"strings"
	"testing"
)

func TestParseOperand(t *testing.T) {
	maxLength := "1" + strings.Repeat("0", maxOperandLength-1)

	tests := []struct {
		name    string
		input   string
		want    string // apd's canonical string of the parsed value
		wantErr error
	}{
		{name: "integer", input: "42", want: "42"},
		{name: "zero", input: "0", want: "0"},
		{name: "negative zero", input: "-0", want: "-0"},
		{name: "explicit plus sign", input: "+5", want: "5"},
		{name: "negative decimal", input: "-12.5", want: "-12.5"},
		{name: "uppercase exponent", input: "1E+20", want: "1E+20"},
		{name: "lowercase exponent", input: "2.5e-3", want: "0.0025"},
		{name: "exponent without sign", input: "1e3", want: "1E+3"},
		{name: "maximum length", input: maxLength, want: maxLength},
		{name: "maximum exponent", input: "9.99E+1000", want: "9.99E+1000"},
		{name: "minimum exponent", input: "1E-1000", want: "1E-1000"},
		{name: "zero with huge exponent", input: "0E+5000", want: "0E+5000"},

		{name: "empty", input: "", wantErr: ErrInvalidOperand},
		{name: "leading space", input: " 1", wantErr: ErrInvalidOperand},
		{name: "trailing space", input: "1 ", wantErr: ErrInvalidOperand},
		{name: "inner space", input: "1 2", wantErr: ErrInvalidOperand},
		{name: "newline", input: "1\n", wantErr: ErrInvalidOperand},
		{name: "NaN", input: "NaN", wantErr: ErrInvalidOperand},
		{name: "lowercase nan", input: "nan", wantErr: ErrInvalidOperand},
		{name: "signaling NaN", input: "sNaN", wantErr: ErrInvalidOperand},
		{name: "Infinity", input: "Infinity", wantErr: ErrInvalidOperand},
		{name: "negative Inf", input: "-Inf", wantErr: ErrInvalidOperand},
		{name: "lowercase inf", input: "inf", wantErr: ErrInvalidOperand},
		{name: "hex", input: "0x10", wantErr: ErrInvalidOperand},
		{name: "thousands separator", input: "1,000", wantErr: ErrInvalidOperand},
		{name: "two decimal points", input: "1.2.3", wantErr: ErrInvalidOperand},
		{name: "trailing decimal point", input: "5.", wantErr: ErrInvalidOperand},
		{name: "leading decimal point", input: ".5", wantErr: ErrInvalidOperand},
		{name: "exponent without digits", input: "1e", wantErr: ErrInvalidOperand},
		{name: "double sign", input: "--1", wantErr: ErrInvalidOperand},
		{name: "letters", input: "abc", wantErr: ErrInvalidOperand},
		{name: "non-ASCII digit", input: "٣", wantErr: ErrInvalidOperand},

		{name: "too long", input: maxLength + "0", wantErr: ErrOperandTooLarge},
		{name: "exponent too large", input: "1E+1001", wantErr: ErrOperandTooLarge},
		{name: "exponent too small", input: "1E-1001", wantErr: ErrOperandTooLarge},
		{name: "many digits push exponent over", input: "10E+1000", wantErr: ErrOperandTooLarge},
		{name: "exponent beyond apd range", input: "1E+99999999999", wantErr: ErrOperandTooLarge},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := parseOperands([]string{tt.input})
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("parseOperands(%q) error = %v, want %v", tt.input, err, tt.wantErr)
			}
			if tt.wantErr != nil {
				return
			}
			if s := got[0].String(); s != tt.want {
				t.Errorf("parseOperands(%q) = %s, want %s", tt.input, s, tt.want)
			}
		})
	}
}

func TestParseOperandsChecksSyntaxBeforeLimits(t *testing.T) {
	_, err := parseOperands([]string{"1E+2000", "abc"})
	if !errors.Is(err, ErrInvalidOperand) {
		t.Fatalf("error = %v, want %v", err, ErrInvalidOperand)
	}
}

func TestParseOperandsReturnsAllOperands(t *testing.T) {
	got, err := parseOperands([]string{"1", "-2.5"})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(got) != 2 || got[0].String() != "1" || got[1].String() != "-2.5" {
		t.Errorf("got %v, want [1 -2.5]", got)
	}
}
