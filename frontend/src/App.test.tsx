import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { App } from "./App";

const fetchMock = vi.fn<typeof fetch>();
const radio = (name: string) => screen.getByRole("radio", { name });
const field = (name: string) => screen.getByRole("textbox", { name });
const calculate = () => screen.getByRole("button", { name: "Calculate" });
const reset = () => screen.getByRole("button", { name: "Reset" });
const output = () => screen.getByRole("status", { name: "Result" });

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

function renderGuided() {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Guided" }));
}

function fillAddition() {
  fireEvent.change(field("First number"), { target: { value: "1" } });
  fireEvent.change(field("Second number"), { target: { value: "2" } });
}

function deferResponse(expression = false) {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((finish) => {
    resolve = finish;
  });
  fetchMock.mockReturnValueOnce(promise);
  return async (result: number) => {
    await act(async () =>
      resolve(
        Response.json(expression ? { result } : { operation: "add", result }),
      ),
    );
  };
}

test("guided mode has a named selector, empty operands and accessible actions", () => {
  renderGuided();
  expect(
    screen.getByRole("heading", { name: "Calculator", level: 1 }),
  ).toBeVisible();
  expect(screen.getByRole("group", { name: "Operation" })).toBeInTheDocument();
  expect(screen.getAllByRole("radio")).toHaveLength(7);
  expect(radio("Addition")).toBeChecked();
  expect(field("First number")).toHaveValue("");
  expect(field("Second number")).toHaveAttribute("inputmode", "decimal");
  expect(calculate()).toBeEnabled();
  expect(reset()).toBeEnabled();
  expect(screen.queryByRole("button", { name: "Copy result" })).toBeNull();
});

test("keypad submits the expression unchanged and chains a negative result as a group", async () => {
  const user = userEvent.setup();
  render(<App />);
  const expression = field("Expression");
  fetchMock.mockResolvedValueOnce(Response.json({ result: -5 }));
  for (const name of [
    "Square root",
    "9",
    "Close parenthesis",
    "Subtract",
    "8",
    "Calculate",
  ]) {
    await user.click(screen.getByRole("button", { name }));
  }
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/v1/evaluate",
    expect.objectContaining({ body: JSON.stringify({ expression: "√(9)−8" }) }),
  );
  expect(output()).toHaveTextContent("-5");
  await user.click(screen.getByRole("button", { name: "Power" }));
  expect(expression).toHaveValue("(-5)^");
  await user.click(reset());
  expect(expression).toHaveValue("");
});

test("keypad replaces a selection, deletes at the caret and starts fresh after equals", async () => {
  const user = userEvent.setup();
  render(<App />);
  const expression = field("Expression") as HTMLInputElement;
  await user.type(expression, "1+32");
  expression.setSelectionRange(2, 3);
  await user.click(screen.getByRole("button", { name: "4" }));
  expect(expression).toHaveValue("1+42");
  await user.click(screen.getByRole("button", { name: "Backspace" }));
  expect(expression).toHaveValue("1+2");
  expression.setSelectionRange(1, 3);
  await user.click(screen.getByRole("button", { name: "Backspace" }));
  expect(expression).toHaveValue("1");
  fetchMock.mockResolvedValueOnce(Response.json({ result: 1 }));
  await user.type(expression, "=");
  expect(output()).toHaveTextContent("1");
  await user.click(screen.getByRole("button", { name: "8" }));
  expect(expression).toHaveValue("8");
});

test("rejects empty or oversized expressions before sending and reports server errors", async () => {
  const user = userEvent.setup();
  render(<App />);
  const expression = field("Expression");
  await user.click(calculate());
  expect(expression).toHaveAccessibleDescription("Enter an expression.");
  fireEvent.change(expression, { target: { value: "1".repeat(513) } });
  await user.click(calculate());
  expect(expression).toHaveAccessibleDescription(/512/);
  expect(fetchMock).not.toHaveBeenCalled();
  for (const [value, code, message] of [
    ["1/0", "DIVISION_BY_ZERO", "divisor"],
    ["√(-1)", "DOMAIN_ERROR", "powers"],
    ["2+(", "INVALID_EXPRESSION", "parentheses"],
  ] as const) {
    fetchMock.mockResolvedValueOnce(
      Response.json({ error: { code, message: "Error" } }, { status: 400 }),
    );
    fireEvent.change(expression, { target: { value } });
    await user.click(calculate());
    expect(screen.getByRole("alert")).toHaveTextContent(message);
  }
});

test("full keyboard mode preserves signed inputs and applies to both fields", async () => {
  const user = userEvent.setup();
  renderGuided();
  const toggle = screen.getByLabelText(/Full keyboard/);
  await user.click(toggle);
  expect(field("First number")).toHaveAttribute("inputmode", "text");
  expect(field("Second number")).toHaveAttribute("inputmode", "text");
  await user.type(field("First number"), "-3e-2");
  await user.click(toggle);
  expect(field("First number")).toHaveValue("-3e-2");
  expect(field("First number")).toHaveAttribute("inputmode", "decimal");
});

test("a bad first number leaves the valid second operand unmarked", () => {
  renderGuided();
  fireEvent.change(field("Second number"), { target: { value: "1" } });
  fireEvent.click(calculate());
  expect(field("First number")).toHaveAttribute("aria-invalid", "true");
  expect(field("Second number")).toHaveAttribute("aria-invalid", "false");
  expect(fetchMock).not.toHaveBeenCalled();
});

test.each([
  ["Addition", "add"],
  ["Subtraction", "subtract"],
  ["Multiplication", "multiply"],
  ["Division", "divide"],
  ["Power", "power"],
  ["Square root", "sqrt"],
  ["Percentage", "percentage"],
])(
  "%s sends only its active operands and displays the server value",
  async (label, operation) => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(
      Response.json({ operation, result: 42.125 }),
    );
    renderGuided();
    await user.type(field("First number"), "2.5e1");
    await user.type(field("Second number"), "-3");
    await user.click(radio(label));
    expect(radio(label)).toBeChecked();
    const unary = operation === "sqrt" || operation === "percentage";
    expect(screen.getAllByRole("textbox")).toHaveLength(unary ? 1 : 2);
    if (unary) expect(field("Number")).toHaveValue("2.5e1");
    if (operation === "power") expect(field("Exponent")).toHaveValue("-3");
    await user.click(calculate());
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("/api/v1/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: expect.any(AbortSignal),
      body: JSON.stringify({ operation, operands: unary ? [25] : [25, -3] }),
    });
    expect(output()).toHaveTextContent("42.125");
  },
);

test("keyboard chaining starts from the answer and mode changes invalidate pending work", async () => {
  const user = userEvent.setup();
  render(<App />);
  fetchMock.mockResolvedValueOnce(Response.json({ result: 5 }));
  await user.type(field("Expression"), "2+3{Enter}");
  expect(output()).toHaveTextContent("5");
  const finish = deferResponse(true);
  await user.keyboard("*4{Enter}");
  expect(field("Expression")).toHaveValue("5*4");
  await user.click(screen.getByRole("button", { name: "Guided" }));
  expect(fetchMock.mock.calls[1]?.[1]?.signal?.aborted).toBe(true);
  await finish(20);
  await user.click(screen.getByRole("button", { name: "Keypad" }));
  expect(field("Expression")).toHaveValue("5*4");
  expect(output()).not.toHaveTextContent("20");
});

test("arrow keys select the operation and Enter submits from an operand", async () => {
  const user = userEvent.setup();
  fetchMock.mockResolvedValueOnce(
    Response.json({ operation: "subtract", result: -2 }),
  );
  renderGuided();
  await user.tab();
  await user.tab();
  expect(reset()).toHaveFocus();
  await user.tab();
  expect(radio("Addition")).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(radio("Subtraction")).toBeChecked();
  await user.tab();
  await user.keyboard("3{Tab}5{Enter}");
  expect(output()).toHaveTextContent("-2");
});

test("reports invalid inputs, focuses the first error and allows correction", async () => {
  const user = userEvent.setup();
  renderGuided();
  const first = field("First number");
  const second = field("Second number");
  await user.type(second, "2e");
  await user.click(calculate());
  expect(first).toHaveFocus();
  expect(first).toHaveAccessibleDescription("Enter a number.");
  expect(second).toHaveAccessibleDescription(/Use a number/);
  await user.type(first, "0");
  await user.click(calculate());
  expect(second).toHaveFocus();
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockResolvedValueOnce(
    Response.json({ operation: "add", result: 20 }),
  );
  await user.type(second, "1{Enter}");
  expect(output()).toHaveTextContent("20");
  expect(screen.queryByRole("alert")).toBeNull();
});

test("unary validation rejects empty numbers and ignores a hidden invalid second field", async () => {
  const user = userEvent.setup();
  renderGuided();
  await user.type(field("Second number"), "bad");
  await user.click(radio("Percentage"));
  await user.click(calculate());
  expect(field("Number")).toHaveFocus();
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a number.");
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockResolvedValueOnce(
    Response.json({ operation: "percentage", result: 0.25 }),
  );
  await user.type(field("Number"), "25{Enter}");
  expect(output()).toHaveTextContent("0.25");
  await user.click(reset());
  expect(radio("Addition")).toBeChecked();
  expect(field("First number")).toHaveValue("");
  expect(field("Second number")).toHaveValue("");
  expect(output()).not.toHaveTextContent("0.25");
});

test("shows pending feedback, blocks duplicate submits and discards a reset response", async () => {
  const finish = deferResponse();
  renderGuided();
  fillAddition();
  fireEvent.click(calculate());
  expect(output()).toHaveTextContent("Calculating");
  expect(calculate()).toBeDisabled();
  fireEvent.submit(calculate().closest("form")!);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fireEvent.click(reset());
  expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  await finish(123);
  expect(output()).not.toHaveTextContent("123");
  expect(calculate()).toBeEnabled();
});

test("an older response cannot replace a newer result after editing", async () => {
  const finishOld = deferResponse();
  const finishNew = deferResponse();
  renderGuided();
  fillAddition();
  fireEvent.click(calculate());
  fireEvent.change(field("Second number"), { target: { value: "7" } });
  fireEvent.click(calculate());
  await finishNew(8);
  await finishOld(3);
  expect(output()).toHaveTextContent(/^8$/);
});

test("switching operations suppresses failures from a canceled request", async () => {
  const finish = deferResponse();
  renderGuided();
  fillAddition();
  fireEvent.click(calculate());
  fireEvent.click(radio("Square root"));
  await finish(Infinity);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(calculate()).toBeEnabled();
});

test("displays recoverable domain, network and service errors without losing inputs", async () => {
  const user = userEvent.setup();
  fetchMock
    .mockResolvedValueOnce(
      Response.json(
        {
          error: {
            code: "DIVISION_BY_ZERO",
            message: "Cannot divide by zero.",
          },
        },
        { status: 422 },
      ),
    )
    .mockRejectedValueOnce(new TypeError("private network detail"))
    .mockResolvedValueOnce(
      new Response("<html>Bad gateway</html>", { status: 502 }),
    )
    .mockResolvedValueOnce(Response.json({ operation: "divide", result: 4 }));
  renderGuided();
  await user.click(radio("Division"));
  await user.type(field("First number"), "8");
  await user.type(field("Second number"), "0{Enter}");
  expect(screen.getByRole("alert")).toHaveTextContent("Cannot divide by zero");
  await user.clear(field("Second number"));
  await user.type(field("Second number"), "2{Enter}");
  expect(screen.getByRole("alert")).toHaveTextContent("Cannot reach");
  expect(field("First number")).toHaveValue("8");
  await user.click(calculate());
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Unexpected calculator response",
  );
  await user.click(calculate());
  expect(output()).toHaveTextContent("4");
  expect(screen.queryByRole("alert")).toBeNull();
});

test("times out a stalled request and ignores its late result", async () => {
  vi.useFakeTimers();
  const finish = deferResponse();
  renderGuided();
  fillAddition();
  fireEvent.click(calculate());
  act(() => {
    vi.advanceTimersByTime(12000);
  });
  await finish(3);
  expect(screen.getByRole("alert")).toHaveTextContent("timed out");
  expect(output()).not.toHaveTextContent("3");
  expect(calculate()).toBeEnabled();
});

test("keeps full precision when copying and allows manual copy if clipboard access fails", async () => {
  const user = userEvent.setup();
  const result = 0.30000000000000004;
  fetchMock.mockResolvedValueOnce(Response.json({ operation: "add", result }));
  renderGuided();
  fillAddition();
  await user.click(calculate());
  const copy = screen.getByRole("button", { name: "Copy result" });
  await user.click(copy);
  expect(await navigator.clipboard.readText()).toBe(String(result));
  expect(copy).toHaveTextContent("Copied");
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error());
  await user.click(copy);
  expect(copy).toHaveTextContent("Select to copy");
  expect(output()).toHaveTextContent(String(result));
});
