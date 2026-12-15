package calculator

import (
	"testing"

	"github.com/cockroachdb/apd/v3"
)

func TestFormat(t *testing.T) {
	tests := []struct {
		input string
		want  string
	}{
		{"3.000", "3"},
		{"-0", "0"},
		{"0.000", "0"},
		{"0.3333333333333333", "0.3333333333333333"},
		{"666.6666666666667", "666.6666666666667"},
		{"9999999999999999", "9999999999999999"},
		{"1E+16", "1E+16"},
		{"10000000000000000", "1E+16"},
		{"1.5E+20", "1.5E+20"},
		{"0.000001", "0.000001"},
		{"0.0000001", "1E-7"},
		{"-2.25E-9", "-2.25E-9"},
		{"-12.50", "-12.5"},
		{"1.2E+3", "1200"},
		{"-9.87654321E+1000", "-9.87654321E+1000"},
		{"1E-1000", "1E-1000"},
	}

	for _, tt := range tests {
		t.Run(tt.input, func(t *testing.T) {
			d, _, err := apd.NewFromString(tt.input)
			if err != nil {
				t.Fatalf("NewFromString(%q): %v", tt.input, err)
			}
			if got := format(d); got != tt.want {
				t.Errorf("format(%s) = %q, want %q", tt.input, got, tt.want)
			}
		})
	}
}
