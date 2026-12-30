import { useRef } from "react";
import { ResultDisplay } from "./ResultDisplay";

const keys = [
  ["(", "Open parenthesis"],
  [")", "Close parenthesis"],
  ["√", "Square root"],
  ["^", "Power"],
  ["⌫", "Backspace"],
  ["7"],
  ["8"],
  ["9"],
  ["÷", "Divide"],
  ["%", "Percentage"],
  ["4"],
  ["5"],
  ["6"],
  ["×", "Multiply"],
  ["−", "Subtract"],
  ["1"],
  ["2"],
  ["3"],
  ["+", "Add"],
  ["=", "Calculate"],
  ["0"],
  [".", "Decimal point"],
] as const;

interface Props {
  expression: string;
  onEdit: (value: string) => void;
  pending: boolean;
  error: string | undefined;
  result: number | undefined;
}

export function Keypad({ expression, onEdit, pending, error, result }: Props) {
  const input = useRef<HTMLInputElement>(null);

  function insert(key: string) {
    const field = input.current!;
    let start = field.selectionStart ?? expression.length;
    const end = field.selectionEnd ?? expression.length;
    let token = key === "√" ? "√(" : key;
    if (key === "⌫") {
      if (start === end) start = Math.max(0, start - 1);
      token = "";
    } else if (
      result !== undefined &&
      start === end &&
      end === expression.length
    ) {
      // Begin a new number, or chain an operator onto the last server result.
      start = 0;
      if ("+−×÷^%-*/".includes(key)) {
        token = (result < 0 ? "(" + result + ")" : String(result)) + token;
      }
    }
    field.setRangeText(token, start, end, "end");
    if (field.selectionEnd === field.value.length)
      field.scrollLeft = field.scrollWidth;
    onEdit(field.value);
  }

  return (
    <>
      <ResultDisplay result={result} pending={pending}>
        <input
          ref={input}
          id="expression"
          aria-label="Expression"
          aria-invalid={!!error}
          aria-describedby={error ? "expression-error" : undefined}
          placeholder="Type or use the keypad"
          autoComplete="off"
          spellCheck={false}
          value={expression}
          onChange={(event) => onEdit(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "=") {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            } else if (
              result !== undefined &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.altKey &&
              /^[0-9.+*/%^(-]$/.test(event.key)
            ) {
              event.preventDefault();
              insert(event.key);
            }
          }}
        />
      </ResultDisplay>
      {error && (
        <p role="alert" id="expression-error" className="error service-error">
          {error}
        </p>
      )}
      <div className="keypad" role="group" aria-label="Number pad">
        {keys.map(([key, label]) => (
          <button
            key={key}
            data-key={key}
            className={label && key !== "." ? "function-key" : undefined}
            aria-label={label}
            title={label}
            type={key === "=" ? "submit" : "button"}
            disabled={pending && key === "="}
            onPointerDown={(event) => {
              event.preventDefault();
              if (event.pointerType === "mouse" && key !== "=")
                input.current?.focus({ preventScroll: true });
            }}
            onClick={key === "=" ? undefined : () => insert(key)}
          >
            {key === "^" ? "xʸ" : key}
          </button>
        ))}
      </div>
    </>
  );
}
