import { useId } from "react";
import { STYLE_LABELS, type PlayStyle } from "../features/optimizer/styles";
import styles from "./StyleSwitch.module.css";

/** The play style as a row of segmented radio buttons, in the order of `styles`. */
export function StyleSwitch<S extends PlayStyle>({ styles: options, value, onChange }: {
  styles: readonly S[];
  value: S;
  onChange: (style: S) => void;
}) {
  const name = useId();
  return (
    <div className={styles.row} role="radiogroup" aria-label="Style">
      {options.map((style) => (
        <label key={style} className={styles.option}>
          <input
            type="radio"
            className={styles.input}
            name={name}
            checked={value === style}
            onChange={() => onChange(style)}
          />
          <span className={styles.text}>{STYLE_LABELS[style]}</span>
        </label>
      ))}
    </div>
  );
}
