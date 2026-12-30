import { useState } from "react";
import { formatResult } from "../lib/numbers";

function CopyResult({ text }: { text: string }) {
  const [message, setMessage] = useState("Copy");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied");
    } catch {
      setMessage("Select to copy");
    }
  }

  return (
    <button
      type="button"
      className="copy"
      onClick={copy}
      aria-label="Copy result"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="8" y="8" width="13" height="13" rx="3" />
        <path d="M15 5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2" />
      </svg>
      <span role="status">{message}</span>
    </button>
  );
}

interface Props {
  pending: boolean;
  result: number | undefined;
}

export function ResultDisplay({ pending, result }: Props) {
  const text = result === undefined ? undefined : formatResult(result);
  return (
    <section className="display" aria-label="Calculation result">
      <div className="display-top">
        <span id="result-label">Result</span>
        {text !== undefined && <CopyResult key={text} text={text} />}
      </div>
      <output
        aria-labelledby="result-label"
        aria-live="polite"
        aria-atomic="true"
        className={text && text.length > 10 ? "long" : undefined}
      >
        {pending ? (
          <span className="pending">Calculating…</span>
        ) : (
          (text ?? <span aria-hidden="true">0</span>)
        )}
      </output>
    </section>
  );
}
