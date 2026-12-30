export type Calculation =
  | { operation: "sqrt" | "percentage"; operands: [number] }
  | {
      operation: "add" | "subtract" | "multiply" | "divide" | "power";
      operands: [number, number];
    };

export type Operation = Calculation["operation"];
export type CalculatorRequest = Calculation | { expression: string };

export class CalculationError extends Error {}

function messageFor(code: string, operation?: Operation): string {
  switch (code) {
    case "INVALID_EXPRESSION":
      return "Check the numbers, operators and parentheses.";
    case "DIVISION_BY_ZERO":
      if (!operation) return "Cannot divide by zero. Check the divisor.";
      return "Cannot divide by zero. Change the second number.";
    case "DOMAIN_ERROR":
      if (!operation)
        return "Check the square roots and powers in this expression.";
      return operation === "sqrt"
        ? "Enter zero or a positive number for the square root."
        : "Use a positive exponent for zero and an integer exponent for negative bases.";
    case "NUMERIC_OVERFLOW":
      return "The result is outside the supported range. Try smaller values.";
    case "INVALID_OPERANDS":
      return "Check the numbers and try again.";
    default:
      return "The calculator service could not complete the request. Please try again.";
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function calculate(
  request: CalculatorRequest,
  signal: AbortSignal,
): Promise<number> {
  const operation = "operation" in request ? request.operation : undefined;
  const response = await fetch(
    operation ? "/api/v1/calculate" : "/api/v1/evaluate",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    },
  );

  const invalid = new CalculationError(
    "Unexpected calculator response. Please try again.",
  );
  if (
    response.headers
      .get("content-type")
      ?.split(";")[0]
      ?.trim()
      .toLowerCase() !== "application/json"
  ) {
    throw invalid;
  }
  const data: unknown = await response.json().catch(() => null);
  if (!isObject(data)) throw invalid;

  if (!response.ok) {
    const error = data.error;
    if (
      !isObject(error) ||
      typeof error.code !== "string" ||
      typeof error.message !== "string"
    ) {
      throw invalid;
    }
    throw new CalculationError(messageFor(error.code, operation));
  }

  if (
    data.operation !== operation ||
    typeof data.result !== "number" ||
    !Number.isFinite(data.result)
  ) {
    throw invalid;
  }
  return data.result;
}
