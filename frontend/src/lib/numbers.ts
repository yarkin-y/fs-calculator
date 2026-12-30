const decimal = /^[+-]?(?:\d+|\d*\.\d+)(?:[eE][+-]?\d+)?$/;

export function parseOperand(text: string): number | string {
  const trimmed = text.trim().replaceAll("−", "-");
  if (!trimmed) return "Enter a number.";
  if (!decimal.test(trimmed)) return "Use a number like −2.5 or 1e3.";
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : "Number outside the supported range.";
}

// Preserve the shortest round-trippable representation, including scientific notation.
export function formatResult(value: number): string {
  return String(value);
}
