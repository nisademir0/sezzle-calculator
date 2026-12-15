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
		{"0.33333333", "0.33333333"},
		{"666.66667", "666.66667"},
		{"99999999", "99999999"},
		{"1E+8", "1E+8"},
		{"100000000", "1E+8"},
		{"-12345678", "-12345678"},
		{"-0.0000012345678", "-0.0000012345678"},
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
