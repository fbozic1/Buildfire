import { gameData } from "../../../data";
import { AttributeSchema, type Attribute } from "../../../data/schema";
import { NumberField } from "../NumberField";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { ATTRIBUTE_MAX } from "../state";

const ATTRIBUTES: readonly Attribute[] = AttributeSchema.options;

export function Attributes() {
  const { state, dispatch } = usePlanner();
  const { attributes, beads } = state.build;
  const set = (attribute: Attribute, value: number) => dispatch({ type: "setAttribute", attribute, value });

  // The first bead (in rosary order) whose requirement is not met; none when attributes are ignored.
  let unmet: string | null = null;
  if (!state.scenario.ignoreAttributes) {
    for (const slug of beads) {
      const bead = gameData.beads.find((b) => b.slug === slug);
      const r = bead?.requirements.find((req) => (attributes[req.attribute] ?? 0) < req.value);
      if (bead && r) { unmet = `${bead.name} needs ${r.attribute} ${r.value}`; break; }
    }
  }

  return (
    <section className={styles.section} aria-labelledby="planner-attributes">
      <h2 id="planner-attributes" tabIndex={-1} className={styles.heading}>Attributes</h2>
      <p className={styles.note}>{unmet ?? "Meets all bead requirements"}</p>
      <div className={styles.attributes}>
        {ATTRIBUTES.map((attr) => {
          const value = attributes[attr] ?? 0;
          return (
            <div key={attr} className={styles.attribute}>
              <span className="label" aria-hidden="true">{attr}</span>
              <div className={styles.stepper}>
                <button type="button" className={styles.stepButton} aria-label={`Lower ${attr}`}
                  onClick={() => set(attr, value - 1)}>−</button>
                <NumberField label={attr} value={value} min={0} max={ATTRIBUTE_MAX} step={1}
                  onCommit={(v) => set(attr, v)} />
                <button type="button" className={styles.stepButton} aria-label={`Raise ${attr}`}
                  onClick={() => set(attr, value + 1)}>+</button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
