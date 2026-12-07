import { gameData } from "../../../data";
import { AlphaModifierPicker } from "../AlphaModifierPicker";
import { HOOK_LABELS } from "../labels";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";

export function Torment() {
  const { state, dispatch } = usePlanner();
  const { scenario } = state;
  const active = gameData.torments.find((t) => t.id === scenario.torment) ?? null;
  const numeral = active ? gameData.gnosis.find((g) => g.level === active.gnosis)?.numeral : undefined;
  const needsGnosis = active !== null && numeral !== undefined && state.build.gnosis < active.gnosis;

  return (
    <section className={styles.section} aria-labelledby="planner-torment">
      <h2 id="planner-torment" tabIndex={-1} className={styles.heading}>Torment</h2>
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
        <AlphaModifierPicker
          chosen={scenario.alphaModifiers}
          onToggle={(key) => dispatch({ type: "toggleAlphaModifier", key })}
        />
      )}
    </section>
  );
}
