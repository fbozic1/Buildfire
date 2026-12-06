import { gameData } from "../../data";
import { TormentModifierKeySchema, type TormentModifierKey } from "../../data/schema";
import styles from "./Planner.module.css";
import { MAX_ALPHA_MODIFIERS } from "./state";

const KEYS = TormentModifierKeySchema.options;

/** The text of the first modifier with the key, in data order. */
function keyText(key: TormentModifierKey): string {
  for (const t of gameData.torments) {
    const m = t.modifiers.find((x) => x.key === key);
    if (m) return m.text;
  }
  return key;
}

/** Whether an exclusive partner of the key is among the chosen ones. */
export function partnerChosen(key: TormentModifierKey, chosen: readonly TormentModifierKey[]): boolean {
  return gameData.game.torments.exclusivePairs.some(([a, b]) =>
    (a === key && chosen.includes(b)) || (b === key && chosen.includes(a)));
}

/** The 13 Alpha modifiers as checkboxes: at most three, and a key whose exclusive partner is chosen is disabled. */
export function AlphaModifierPicker({ chosen, onToggle }: {
  chosen: readonly TormentModifierKey[];
  onToggle: (key: TormentModifierKey) => void;
}) {
  const full = chosen.length >= MAX_ALPHA_MODIFIERS;
  return (
    <fieldset className={styles.alphaModifiers}>
      <legend className="label">Alpha modifiers (choose 3)</legend>
      {KEYS.map((key) => {
        const checked = chosen.includes(key);
        return (
          <label key={key} className={styles.radio}>
            <input
              type="checkbox"
              checked={checked}
              disabled={!checked && (full || partnerChosen(key, chosen))}
              onChange={() => onToggle(key)}
            />
            {keyText(key)}
          </label>
        );
      })}
    </fieldset>
  );
}
