import { afterEach, expect, test, vi } from "vitest";
import { calculate, type Calculation } from "./calculator";

afterEach(() => vi.unstubAllGlobals());

const root: Calculation = { operation: "sqrt", operands: [-1] };
const power: Calculation = { operation: "power", operands: [0, 0] };

function send(response: Response, request: Calculation = root) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
  return calculate(request, new AbortController().signal);
}

test.each([
  [root, "DOMAIN_ERROR", 422, "square root"],
  [power, "DOMAIN_ERROR", 422, "exponent"],
  [power, "NUMERIC_OVERFLOW", 422, "range"],
  [root, "INVALID_OPERANDS", 400, "Check the numbers"],
  [root, "INTERNAL_ERROR", 500, "Please try again"],
] as const)(
  "maps API failures to actionable messages for %o and %s",
  async (request, code, status, expected) => {
    const response = Response.json(
      { error: { code, message: "private server detail" } },
      { status },
    );
    await expect(send(response, request)).rejects.toThrow(expected);
  },
);

test.each([
  ["broken JSON", "{", 200],
  ["wrong operation", '{"operation":"percentage","result":0.1}', 200],
  ["infinite result", '{"operation":"sqrt","result":1e400}', 200],
  ["string result", '{"operation":"sqrt","result":"1"}', 200],
  ["missing result", '{"operation":"sqrt"}', 200],
  ["null", "null", 200],
  ["missing error", "{}", 500],
  ["invalid code", '{"error":{"message":"Bad input","code":42}}', 400],
  ["missing message", '{"error":{"code":"INVALID_REQUEST"}}', 400],
] as const)("rejects %s in a server response", async (_, body, status) => {
  const response = new Response(body, {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
  await expect(send(response)).rejects.toThrow(
    "Unexpected calculator response",
  );
});
