import { useState } from "react";
import { Keypad } from "./components/Keypad";
import { NumberField } from "./components/NumberField";
import { OperationPicker } from "./components/OperationPicker";
import { ResultDisplay } from "./components/ResultDisplay";
import { useCalculator } from "./hooks/useCalculator";
import { isUnary, operations } from "./lib/operations";
import "./styles/calculator.css";

export function App() {
  const {
    keypad,
    switchMode,
    operation,
    inputs,
    state,
    edit,
    select,
    submit,
    reset,
  } = useCalculator();
  const unary = isUnary(operation);
  const [fullKeyboard, setFullKeyboard] = useState(false);
  const inputMode = fullKeyboard ? "text" : "decimal";
  const pending = state.status === "pending";
  const errors = state.status === "invalid" ? state.errors : {};

  return (
    <main>
      <form
        className="calculator"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const invalid = submit();
          if (invalid)
            event.currentTarget
              .querySelector<HTMLInputElement>("#" + invalid)
              ?.focus();
        }}
      >
        <header>
          <h1>
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <path d="M2 7h10M7 2v10M17 7h9M3.5 17.5l7 7m0-7-7 7M17 19h9M17 24h9" />
            </svg>
            Calculator
          </h1>
          <button type="button" className="mode" onClick={switchMode}>
            {keypad ? "Guided" : "Keypad"}
          </button>
          <button className="reset" type="button" onClick={reset}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4v6h6M3.5 9.5a9 9 0 1 1 .6 6.5" />
            </svg>
            Reset
          </button>
        </header>

        {keypad ? (
          <Keypad
            expression={inputs.expression}
            onEdit={(value) => edit("expression", value)}
            pending={pending}
            error={
              state.status === "failed" ? state.message : errors.expression
            }
            result={state.status === "success" ? state.result : undefined}
          />
        ) : (
          <>
            <ResultDisplay
              pending={pending}
              result={state.status === "success" ? state.result : undefined}
            />
            <OperationPicker value={operation} onChange={select} />

            <div className="operands">
              <NumberField
                name="first"
                inputMode={inputMode}
                label={
                  unary
                    ? "Number"
                    : operation === "power"
                      ? "Base"
                      : "First number"
                }
                value={inputs.first}
                hint={
                  operation === "percentage"
                    ? "Divides the number by 100."
                    : operation === "sqrt"
                      ? "Enter zero or a positive number."
                      : undefined
                }
                error={errors.first}
                onChange={(value) => edit("first", value)}
              />
              {!unary && (
                <>
                  <span className="operator" aria-hidden="true">
                    {operation === "power" ? "^" : operations[operation].symbol}
                  </span>
                  <NumberField
                    name="second"
                    inputMode={inputMode}
                    label={operation === "power" ? "Exponent" : "Second number"}
                    value={inputs.second}
                    error={errors.second}
                    onChange={(value) => edit("second", value)}
                  />
                </>
              )}
            </div>

            <label className="keyboard-option">
              <input
                type="checkbox"
                checked={fullKeyboard}
                onChange={(event) =>
                  setFullKeyboard(event.currentTarget.checked)
                }
              />
              Full keyboard for negatives and exponents
            </label>

            {state.status === "failed" && (
              <p role="alert" className="error service-error">
                {state.message}
              </p>
            )}
            <button className="calculate" type="submit" disabled={pending}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9h16M4 15h16" />
              </svg>
              Calculate
            </button>
          </>
        )}
      </form>
    </main>
  );
}
