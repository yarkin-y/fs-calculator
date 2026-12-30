import type { Operation } from "../api/calculator";
import { operations } from "../lib/operations";

interface Props {
  value: Operation;
  onChange: (next: Operation) => void;
}

const choices = Object.keys(operations) as Operation[];

export function OperationPicker({ value, onChange }: Props) {
  return (
    <fieldset className="operations">
      <legend>Operation</legend>
      <span className="selected-name" aria-hidden="true">
        {operations[value].label}
      </span>
      <div className="choices">
        {choices.map((id) => (
          <label key={id} title={operations[id].label}>
            <input
              type="radio"
              name="operation"
              value={id}
              aria-label={operations[id].label}
              checked={value === id}
              onChange={() => onChange(id)}
            />
            <span aria-hidden="true">{operations[id].symbol}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
