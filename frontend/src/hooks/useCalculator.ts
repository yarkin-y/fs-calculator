import { useEffect, useRef, useState } from "react";
import {
  calculate,
  CalculationError,
  type CalculatorRequest,
  type Operation,
} from "../api/calculator";
import { isUnary } from "../lib/operations";
import { parseOperand } from "../lib/numbers";

type Field = "first" | "second" | "expression";
type State =
  | { status: "idle" | "pending" }
  | { status: "invalid"; errors: Partial<Record<Field, string>> }
  | { status: "failed"; message: string }
  | { status: "success"; result: number };

const empty = { first: "", second: "", expression: "" };

export function useCalculator() {
  const [keypad, setKeypad] = useState(true);
  const [operation, setOperation] = useState<Operation>("add");
  const [inputs, setInputs] = useState(empty);
  const [state, setState] = useState<State>({ status: "idle" });
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  function invalidate() {
    active.current?.abort();
    active.current = null;
    setState({ status: "idle" });
  }

  function edit(field: Field, text: string) {
    invalidate();
    setInputs((current) => ({ ...current, [field]: text }));
  }

  function select(next: Operation) {
    invalidate();
    setOperation(next);
  }

  function reset() {
    invalidate();
    setOperation("add");
    setInputs(empty);
  }

  function switchMode() {
    invalidate();
    setKeypad(!keypad);
  }

  async function send(request: CalculatorRequest) {
    const controller = new AbortController();
    active.current = controller;
    setState({ status: "pending" });
    const timeout = window.setTimeout(() => {
      controller.abort();
      active.current = null;
      setState({
        status: "failed",
        message: "The request timed out. Please try again.",
      });
    }, 12000);
    controller.signal.addEventListener("abort", () =>
      window.clearTimeout(timeout),
    );
    try {
      const result = await calculate(request, controller.signal);
      if (!controller.signal.aborted) setState({ status: "success", result });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({
        status: "failed",
        message:
          error instanceof CalculationError
            ? error.message
            : "Cannot reach the calculator. Check your connection and try again.",
      });
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) active.current = null;
    }
  }

  function submit(): Field | undefined {
    if (active.current) return;
    if (keypad) {
      const expression = inputs.expression.trim();
      if (!expression || expression.length > 512) {
        setState({
          status: "invalid",
          errors: {
            expression: expression
              ? "Use at most 512 characters."
              : "Enter an expression.",
          },
        });
        return "expression";
      }
      void send({ expression });
      return;
    }
    const first = parseOperand(inputs.first);
    if (isUnary(operation)) {
      if (typeof first === "string") {
        setState({ status: "invalid", errors: { first } });
        return "first";
      }
      void send({ operation, operands: [first] });
      return;
    }
    const second = parseOperand(inputs.second);
    if (typeof first === "string" || typeof second === "string") {
      const errors: Partial<Record<Field, string>> = {};
      if (typeof first === "string") errors.first = first;
      if (typeof second === "string") errors.second = second;
      setState({ status: "invalid", errors });
      return errors.first ? "first" : "second";
    }
    void send({ operation, operands: [first, second] });
  }

  return {
    keypad,
    switchMode,
    operation,
    inputs,
    state,
    edit,
    select,
    submit,
    reset,
  };
}
