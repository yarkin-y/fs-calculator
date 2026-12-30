package calculator

import (
	"errors"
	"regexp"
	"strconv"
	"strings"
	"unicode/utf8"
)

var ErrExpression = errors.New("invalid expression")

var (
	literal = regexp.MustCompile(`^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?`)
	symbols = strings.NewReplacer("×", "*", "÷", "/", "−", "-")
)

// Evaluate parses a single expression. The length bound also limits recursion
// for nested parentheses, prefixes and right-associative powers.
func Evaluate(expression string) (float64, error) {
	if utf8.RuneCountInString(expression) > 512 {
		return 0, ErrExpression
	}
	p := parser{rest: symbols.Replace(expression)}
	n := p.sum()
	if p.rest != "" || p.err != nil {
		return 0, ErrExpression
	}
	if p.mathErr != nil {
		return 0, p.mathErr
	}
	return n, nil
}

type parser struct {
	rest         string
	err, mathErr error
}

func (p *parser) take(token string) bool {
	p.rest = strings.TrimLeft(p.rest, " \t\r\n")
	if !strings.HasPrefix(p.rest, token) {
		return false
	}
	p.rest = p.rest[len(token):]
	return true
}

// Finish checking syntax even after a domain failure, but keep its first cause.
func (p *parser) apply(op Operation, args ...float64) float64 {
	if p.mathErr != nil || p.err != nil {
		return 0
	}
	n, err := Calculate(op, args)
	p.mathErr = err
	return n
}

func (p *parser) sum() float64 {
	n := p.product()
	for {
		switch {
		case p.take("+"):
			n = p.apply(Add, n, p.product())
		case p.take("-"):
			n = p.apply(Subtract, n, p.product())
		default:
			return n
		}
	}
}

func (p *parser) product() float64 {
	n := p.signed()
	for {
		switch {
		case p.take("/"):
			n = p.apply(Divide, n, p.signed())
		case p.take("*"), strings.HasPrefix(p.rest, "("), strings.HasPrefix(p.rest, "√"), strings.HasPrefix(p.rest, "sqrt"):
			n = p.apply(Multiply, n, p.signed())
		default:
			return n
		}
	}
}

// A leading sign binds less tightly than a power. Parsing the exponent
// as another signed value permits 2^-3 and groups 2^3^2 as 2^(3^2).
func (p *parser) signed() float64 {
	if p.take("-") {
		return p.apply(Subtract, 0, p.signed())
	}
	if p.take("+") {
		return p.signed()
	}
	n := p.primary()
	for p.take("%") {
		n = p.apply(Percentage, n)
	}
	if p.take("^") {
		n = p.apply(Power, n, p.signed())
	}
	return n
}

func (p *parser) primary() float64 {
	if p.take("√") {
		return p.apply(Sqrt, p.primary())
	}
	root := p.take("sqrt")
	if p.take("(") {
		n := p.sum()
		if !p.take(")") {
			p.err = ErrExpression
		}
		if root {
			return p.apply(Sqrt, n)
		}
		return n
	}
	token := literal.FindString(p.rest)
	if root || token == "" {
		p.err = ErrExpression
		return 0
	}
	p.rest = p.rest[len(token):]
	n, err := strconv.ParseFloat(token, 64)
	if err != nil {
		p.err = ErrExpression
	}
	return n
}
