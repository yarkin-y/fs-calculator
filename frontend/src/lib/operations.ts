import type { Operation } from "../api/calculator";

export const operations = {
  add: { label: "Addition", symbol: "+" },
  subtract: { label: "Subtraction", symbol: "−" },
  multiply: { label: "Multiplication", symbol: "×" },
  divide: { label: "Division", symbol: "÷" },
  power: { label: "Power", symbol: "xʸ" },
  sqrt: { label: "Square root", symbol: "√" },
  percentage: { label: "Percentage", symbol: "%" },
} satisfies Record<Operation, { label: string; symbol: string }>;

export function isUnary(
  operation: Operation,
): operation is "sqrt" | "percentage" {
  return operation === "sqrt" || operation === "percentage";
}
