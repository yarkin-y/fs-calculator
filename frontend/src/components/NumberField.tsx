interface Props {
  name: "first" | "second";
  inputMode: "text" | "decimal";
  label: string;
  value: string;
  error: string | undefined;
  hint?: string | undefined;
  onChange: (text: string) => void;
}

export function NumberField({
  name,
  label,
  inputMode,
  value,
  error,
  hint,
  onChange,
}: Props) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type="text"
        inputMode={inputMode}
        autoCapitalize="off"
        autoComplete="off"
        spellCheck={false}
        placeholder="0"
        value={value}
        required
        aria-invalid={!!error}
        aria-describedby={error || hint ? name + "-feedback" : undefined}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {(error || hint) && (
        <span
          id={name + "-feedback"}
          className={error ? "error" : "hint"}
          role={error ? "alert" : undefined}
        >
          {error || hint}
        </span>
      )}
    </div>
  );
}
