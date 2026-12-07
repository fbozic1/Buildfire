import { useState } from "react";
import styles from "./Planner.module.css";

type NumberFieldProps = {
  /** The accessible name. */
  label: string;
  /** Text shown beside the field; the accessible name stays `label`. */
  visibleLabel?: string;
  /** Null shows an empty field. */
  value: number | null;
  placeholder?: string;
  min: number;
  max: number;
  step?: number;
  onCommit: (value: number) => void;
};

/** The number a field's text holds; null for empty or non-numeric text. */
function numberOf(text: string): number | null {
  if (text.trim() === "") return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

/**
 * A number input over a value of the state (ruling F-d). While it has focus it shows the text being typed, a draft,
 * and commits only a number inside [min, max]. When it loses focus, a number outside the range is clamped and
 * committed; empty or non-numeric text changes nothing. Without focus it shows the state's value.
 */
export function NumberField({ label, visibleLabel, value, placeholder, min, max, step = 1, onCommit }: NumberFieldProps) {
  // The text typed since the field took focus; null while it does not have focus.
  const [draft, setDraft] = useState<string | null>(null);
  const shown = value === null ? "" : String(value);
  const input = (
    <input
      type="number"
      className={`${styles.numberField} num`}
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={draft ?? shown}
      placeholder={placeholder}
      onFocus={() => setDraft(shown)}
      onChange={(e) => {
        const text = e.target.value;
        if (draft !== null) setDraft(text);
        const n = numberOf(text);
        if (n !== null && n >= min && n <= max) onCommit(n);
      }}
      onBlur={() => {
        const n = draft === null ? null : numberOf(draft);
        if (n !== null && (n < min || n > max)) onCommit(Math.min(max, Math.max(min, n)));
        setDraft(null);
      }}
    />
  );
  if (visibleLabel === undefined) return input;
  return (
    <label className={styles.radio}>
      <span className="label">{visibleLabel}</span>
      {input}
    </label>
  );
}
