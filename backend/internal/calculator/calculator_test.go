package calculator

import (
	"math"
	"testing"
)

func TestCalculate(t *testing.T) {
	for _, tc := range []struct {
		name string
		op   Operation
		args []float64
		want float64
	}{
		{"mixed signs", Add, []float64{10, -3}, 7},
		{"decimal", Add, []float64{0.1, 0.2}, 0.3},
		{"negative difference", Subtract, []float64{3, 4}, -1},
		{"zero product", Multiply, []float64{-55, 0}, 0},
		{"scientific notation", Multiply, []float64{1e-35, 2e20}, 2e-15},
		{"division", Divide, []float64{-1, 8}, -0.125},
		{"positive power", Power, []float64{2, 8}, 256},
		{"negative power", Power, []float64{2, -3}, 0.125},
		{"negative base", Power, []float64{-3, 3}, -27},
		{"fractional power", Power, []float64{4, 1.5}, 8},
		{"zero base", Power, []float64{0, 0.5}, 0},
		{"zero exponent", Power, []float64{-2, 0}, 1},
		{"zero root", Sqrt, []float64{0}, 0},
		{"positive root", Sqrt, []float64{2}, math.Sqrt2},
		{"percentage", Percentage, []float64{25}, 0.25},
		{"negative percentage", Percentage, []float64{-12.5}, -0.125},
		{"underflow", Percentage, []float64{-math.SmallestNonzeroFloat64}, 0},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, err := Calculate(tc.op, tc.args)
			if err != nil {
				t.Fatal(err)
			}
			if math.IsNaN(got) || math.Abs(got-tc.want) > 1e-14*math.Abs(tc.want) {
				t.Fatalf("got %g, want %g", got, tc.want)
			}
			if got == 0 && math.Signbit(got) {
				t.Fatal("negative zero was not normalized")
			}
		})
	}
}

func TestInvalidCalculation(t *testing.T) {
	negativeZero := math.Copysign(0, -1)
	for _, tc := range []struct {
		name string
		op   Operation
		args []float64
		want error
	}{
		{"unknown operation", "mod", nil, ErrOperation},
		{"missing unary", Percentage, nil, ErrOperands},
		{"extra unary", Sqrt, []float64{1, 2}, ErrOperands},
		{"missing binary", Add, []float64{1}, ErrOperands},
		{"extra binary", Power, []float64{2, 3, 4}, ErrOperands},
		{"nan", Multiply, []float64{math.NaN(), 0}, ErrOperands},
		{"infinite exponent", Power, []float64{1, math.Inf(1)}, ErrOperands},
		{"infinite root", Sqrt, []float64{math.Inf(-1)}, ErrOperands},
		{"plus zero divisor", Divide, []float64{0, 0}, ErrDivision},
		{"minus zero divisor", Divide, []float64{1, negativeZero}, ErrDivision},
		{"zero to zero", Power, []float64{0, 0}, ErrDomain},
		{"zero to negative", Power, []float64{negativeZero, -1}, ErrDomain},
		{"noninteger exponent", Power, []float64{-8, 1.0 / 3}, ErrDomain},
		{"negative root", Sqrt, []float64{-0.1}, ErrDomain},
		{"overflow", Power, []float64{2, 1024}, ErrOverflow},
		{"negative overflow", Multiply, []float64{-math.MaxFloat64, 2}, ErrOverflow},
		{"division overflow", Divide, []float64{1, math.SmallestNonzeroFloat64}, ErrOverflow},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := Calculate(tc.op, tc.args); err != tc.want {
				t.Fatalf("got %v, want %v", err, tc.want)
			}
		})
	}
}
