// Package calculator evaluates real-valued operations with binary64 precision.
package calculator

import (
	"errors"
	"math"
)

var (
	ErrOperation = errors.New("unsupported operation")
	ErrOperands  = errors.New("invalid operands")
	ErrDivision  = errors.New("division by zero")
	ErrDomain    = errors.New("undefined real result")
	ErrOverflow  = errors.New("numeric overflow")
)

type Operation string

const (
	Add        Operation = "add"
	Subtract   Operation = "subtract"
	Multiply   Operation = "multiply"
	Divide     Operation = "divide"
	Power      Operation = "power"
	Sqrt       Operation = "sqrt"
	Percentage Operation = "percentage"
)

// Arity returns zero for unknown operations.
func (op Operation) Arity() int {
	switch op {
	case Add, Subtract, Multiply, Divide, Power:
		return 2
	case Sqrt, Percentage:
		return 1
	default:
		return 0
	}
}

// Calculate accepts only finite operands and never returns a non-finite result.
func Calculate(op Operation, operands []float64) (float64, error) {
	arity := op.Arity()
	if arity == 0 {
		return 0, ErrOperation
	}
	if len(operands) != arity {
		return 0, ErrOperands
	}
	for _, n := range operands {
		if math.IsNaN(n) || math.IsInf(n, 0) {
			return 0, ErrOperands
		}
	}

	a := operands[0]
	var result float64
	switch op {
	case Add:
		result = a + operands[1]
	case Subtract:
		result = a - operands[1]
	case Multiply:
		result = a * operands[1]
	case Divide:
		if operands[1] == 0 {
			return 0, ErrDivision
		}
		result = a / operands[1]
	case Power:
		b := operands[1]
		// math.Pow defines 0^0 as 1 and 0^negative as infinity.
		if a == 0 && b <= 0 {
			return 0, ErrDomain
		}
		result = math.Pow(a, b)
	case Sqrt:
		result = math.Sqrt(a)
	case Percentage:
		result = a / 100
	}

	// Sqrt of a negative number and fractional powers of negative bases yield NaN.
	switch {
	case math.IsNaN(result):
		return 0, ErrDomain
	case math.IsInf(result, 0):
		return 0, ErrOverflow
	case result == 0:
		return 0, nil // Normalize signed zero.
	default:
		return result, nil
	}
}
