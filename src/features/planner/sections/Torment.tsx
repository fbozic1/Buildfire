import { gameData } from "../../../data";
import { TormentModifierKeySchema, type TormentModifierKey } from "../../../data/schema";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { MAX_ALPHA_MODIFIERS } from "../state";

const HOOK_LABELS = { "in-math": "In math", assumed: "Assumed value", "not-in-math": "Not in math" } as const;
const KEYS = TormentModifierKeySchema.options;

/** The text of the first modifier with the key, in data order. */
function keyText(key: TormentModifierKey): string {
  for (const t of gameData.torments) {
    const m = t.modifiers.find((x) => x.key === key);
    if (m) return m.text;
  }
  return key;
}

export function Torment() {
  const { state, dispatch } = usePlanner();
  const { scenario } = state;
  const active = gameData.torments.find((t) => t.id === scenario.torment) ?? null;
  const numeral = active ? gameData.gnosis.find((g) => g.level === active.gnosis)?.numeral : undefined;
  const needsGnosis = active !== null && numeral !== undefined && state.build.gnosis < active.gnosis;
  const chosen = scenario.alphaModifiers;
  const full = chosen.length >= MAX_ALPHA_MODIFIERS;
  const partnerChosen = (key: TormentModifierKey) =>
    gameData.game.torments.exclusivePairs.some(([a, b]) =>
      (a === key && chosen.includes(b)) || (b === key && chosen.includes(a)));

  return (
    <section className={styles.section} aria-labelledby="planner-torment">
      <h2 id="planner-torment" className={styles.heading}>Torment</h2>
      <label className={styles.mysterium}>
        <span className="label">Torment</span>
        <select
          aria-label="Torment"
          value={active?.id ?? ""}
          onChange={(e) => {
            const t = gameData.torments.find((x) => x.id === e.target.value);
            dispatch({ type: "setTorment", torment: t ? t.id : null });
          }}
        >
          <option value="">None</option>
          {gameData.torments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      {needsGnosis && <p className={styles.note}>Needs Gnosis {numeral}.</p>}
      {active && active.id !== "alpha" && (
        <ul className={styles.modifierList}>
          {active.modifiers.map((m) => (
            <li key={m.text}>
              <span>{m.text}</span>{" "}
              <span className={styles.tag}>{HOOK_LABELS[m.hook]}</span>
            </li>
          ))}
        </ul>
      )}
      {active?.id === "alpha" && (
        <fieldset className={styles.alphaModifiers}>
          <legend className="label">Alpha modifiers (choose 3)</legend>
          {KEYS.map((key) => {
            const checked = chosen.includes(key);
            return (
              <label key={key} className={styles.radio}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && (full || partnerChosen(key))}
                  onChange={() => dispatch({ type: "toggleAlphaModifier", key })}
                />
                {keyText(key)}
              </label>
            );
          })}
        </fieldset>
      )}
    </section>
  );
}
