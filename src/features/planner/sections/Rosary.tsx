import { gameData } from "../../../data";
import type { EngineWarning } from "../../../engine";
import { slotItem } from "../candidates";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { Slot } from "../Slot";
import type { SlotRef } from "../state";

const BEAD_CODES = new Set<EngineWarning["code"]>(["unknownItem", "duplicateItem", "beadRequirementsUnmet", "tooManyBeads"]);

export function Rosary() {
  const { state, result } = usePlanner();
  const { beads, gnosis, attributes } = state.build;
  const level = gameData.gnosis.find((g) => g.level === gnosis);
  const slots = level?.rosarySlots ?? 1;
  // The link can hold as many beads as the highest Gnosis has slots.
  const maxBeads = Math.max(0, ...gameData.gnosis.map((g) => g.rosarySlots));
  const numeral = level?.numeral ?? "0";

  // The engine decides which beads count; read its verdict for each slug.
  const warned = (slug: string, code: EngineWarning["code"]) =>
    result.warnings.some((w) => w.code === code && w.slug === slug);
  const seen = new Set<string>();
  const statuses = beads.map((slug) => {
    const repeated = seen.has(slug);
    seen.add(slug);
    if (repeated || warned(slug, "unknownItem")) return { active: false, text: null };
    if (warned(slug, "tooManyBeads")) return { active: false, text: `inactive at Gnosis ${numeral}` };
    if (warned(slug, "beadRequirementsUnmet")) {
      const unmet = gameData.beads.find((b) => b.slug === slug)?.requirements
        .find((r) => (attributes[r.attribute] ?? 0) < r.value);
      return { active: false, text: unmet ? `needs ${unmet.attribute} ${unmet.value}` : null };
    }
    return { active: !result.warnings.some((w) => w.slug === slug && BEAD_CODES.has(w.code)), text: null };
  });
  const active = statuses.filter((s) => s.active).length;

  return (
    <section className={styles.section} aria-labelledby="planner-rosary">
      <h2 id="planner-rosary" tabIndex={-1} className={styles.heading}>Rosary</h2>
      <p className={styles.note}>{`${active} / ${slots} slots`}</p>
      <div className={styles.slots}>
        {beads.map((slug, i) => {
          const slot: SlotRef = { kind: "bead", index: i };
          const status = statuses[i];
          const text = status?.text ?? null;
          return (
            <div key={`${slug}-${i}`} className={`${styles.slotBlock} ${text ? styles.beadOff : ""}`}>
              <Slot slot={slot} label="Bead" variant="bead" item={slotItem(slot, state, gameData)} inactive={text} />
            </div>
          );
        })}
        {active < slots && beads.length < maxBeads && (
          <div className={styles.slotBlock}>
            <Slot
              slot={{ kind: "bead", index: beads.length }} label="Bead" variant="bead" item={null} addLabel="Add bead"
            />
          </div>
        )}
      </div>
    </section>
  );
}
