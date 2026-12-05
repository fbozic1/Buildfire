import styles from "./Planner.module.css";

type NumberFieldProps = {
  /** The accessible name. */
  label: string;
  /** Null shows an empty field. */
  value: number | null;
  placeholder?: string;
  min: number;
  max: number;
  step?: number;
  onCommit: (value: number) => void;
};

/**
 * A controlled number input. Empty or non-finite text is ignored; any other value is clamped to [min, max] and
 * committed. The field always shows the state's value, so a rejected edit snaps back.
 */
export function NumberField({ label, value, placeholder, min, max, step = 1, onCommit }: NumberFieldProps) {
  return (
    <input
      type="number"
      className={`${styles.numberField} num`}
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => {
        const text = e.target.value;
        if (text.trim() === "") return;
        const n = Number(text);
        if (!Number.isFinite(n)) return;
        onCommit(Math.min(max, Math.max(min, n)));
      }}
    />
  );
}
