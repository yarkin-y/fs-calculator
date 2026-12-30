package calculator

import (
	"strings"
	"testing"
)

func TestEvaluate(t *testing.T) {
	for expr, want := range map[string]float64{
		" 2 + 3 * 4 - 6 / 2 ":          11,
		"2(3 + (8 − 4) × 2)":           22,
		"(2+3)(4-1)":                   15,
		"24 ÷ 3 / 2 * 4":               16,
		"10-3-2":                       5,
		"-2^2":                         -4,
		"(-2)^2":                       4,
		"2^3^2":                        512,
		"2^-3":                         0.125,
		"100 × (1 + 25%)":              125,
		"50%%":                         0.005,
		"√(81 + 19) + sqrt(4) - √9":    9,
		"2sqrt(16) + 3√4":              14,
		"1.5e2 + .5 - +1E-1":           150.4,
		"3--4":                         7,
		strings.Repeat("-", 511) + "1": -1,
	} {
		got, err := Evaluate(expr)
		if err != nil || got != want {
			t.Errorf("%q = %v, %v; want %v", expr, got, err, want)
		}
	}
}

func TestExpressionErrors(t *testing.T) {
	for _, expr := range []string{
		"", " ", "2+", "(2+3", "3)", "()", "2..3", "2 3", "1e", "1e400",
		"1/0)", "sqrt4", "√", "2**3", "sin(0)", "alert(1)", "0x10", strings.Repeat("1", 513),
	} {
		if _, err := Evaluate(expr); err != ErrExpression {
			t.Errorf("%q: got %v", expr, err)
		}
	}
	for expr, want := range map[string]error{
		"2/(3-3)":   ErrDivision,
		"sqrt(1-2)": ErrDomain,
		"0^0":       ErrDomain,
		"(-2)^.5":   ErrDomain,
		"2^1024-1":  ErrOverflow,
		"1/0+√(-2)": ErrDivision,
	} {
		if _, err := Evaluate(expr); err != want {
			t.Errorf("%q: got %v, want %v", expr, err, want)
		}
	}
}
