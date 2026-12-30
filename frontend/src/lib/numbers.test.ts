import { expect, test } from "vitest";
import { formatResult, parseOperand } from "./numbers";

test.each([
  ["0", 0],
  [" -23.75 ", -23.75],
  ["−.5", -0.5],
  ["+7E-2", 0.07],
  ["3.4e+5", 340000],
  ["5e-324", Number.MIN_VALUE],
  ["1e-400", 0],
])("accepts the complete numeric input %j", (text, value) => {
  expect(parseOperand(text)).toBe(value);
});

test.each([
  "",
  "   ",
  "1.",
  "1.2.3",
  ".",
  "-.",
  "12px",
  "3e-",
  "1 2",
  "0xff",
  "1,234",
  "Infinity",
  "NaN",
  "1e400",
  "1+2",
])("rejects invalid numeric input %j", (text) => {
  expect(parseOperand(text)).toEqual(expect.any(String));
});

test("normalizes negative zero and preserves round-trip precision", () => {
  expect(formatResult(-0)).toBe("0");
  for (const n of [Number.MAX_VALUE, -Number.MIN_VALUE, 0.30000000000000004]) {
    expect(Number(formatResult(n))).toBe(n);
  }
});
