import { useState } from "react";
import { gameData } from "../../../data";
import type { Arcanum } from "../../../data/schema";
import { slotItem } from "../candidates";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { Slot } from "../Slot";
import type { SlotRef } from "../state";

/** The text of one tier: "15 %", a bare value for no unit, otherwise "<v> <unit>". */
function tierText(value: number, unit: string): string {
  return unit === "" ? String(value) : `${value} ${unit}`;
}

/** The first effect line with several values: the tiers of the arcanum. */
function tiersOf(arcanum: Arcanum | undefined) {
  return arcanum?.effects.find((e) => e.values.length > 1) ?? null;
}

export function RunExtras() {
  const { state, dispatch } = usePlanner();
  const { arcana, prophecies, gnosis } = state.build;
  const hasExtras = arcana.length > 0 || prophecies.length > 0;
  // Open when extras appear (e.g. a loaded link); after that the player's own toggle wins.
  const [open, setOpen] = useState(hasExtras);
  const [hadExtras, setHadExtras] = useState(hasExtras);
  if (hasExtras !== hadExtras) {
    setHadExtras(hasExtras);
    if (hasExtras) setOpen(true);
  }

  const level = gameData.gnosis.find((g) => g.level === gnosis);
  const slots = level?.prophecySlots ?? 0;
  const numeral = level?.numeral ?? "0";

  return (
    <details className={styles.extras} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className={styles.summary}>Arcana and prophecies found in this run</summary>
      <section className={styles.section} aria-labelledby="planner-arcana">
        <h2 id="planner-arcana" className={styles.heading}>Arcana</h2>
        <div className={styles.slots}>
          {arcana.map((pick, i) => {
            const slot: SlotRef = { kind: "arcanum", index: i };
            const arcanum = gameData.arcana.find((a) => a.slug === pick.slug);
            const tiers = tiersOf(arcanum);
            return (
              <div key={`${pick.slug}-${i}`} className={styles.slotBlock}>
                <Slot slot={slot} label="Arcanum" item={slotItem(slot, state, gameData)} />
                {arcanum && tiers && (
                  <label className={styles.mysterium}>
                    <span className="label">{arcanum.name} tier</span>
                    <select
                      aria-label={`${arcanum.name} tier`}
                      value={pick.tier}
                      onChange={(e) => dispatch({ type: "setArcanumTier", index: i, tier: Number(e.target.value) })}
                    >
                      {tiers.values.map((v, t) => <option key={t} value={t}>{tierText(v, tiers.unit)}</option>)}
                    </select>
                  </label>
                )}
              </div>
            );
          })}
          <div className={styles.slotBlock}>
            <Slot slot={{ kind: "arcanum", index: arcana.length }} label="Arcanum" item={null} addLabel="Add arcanum" />
          </div>
        </div>
      </section>
      <section className={styles.section} aria-labelledby="planner-prophecies">
        <h2 id="planner-prophecies" className={styles.heading}>Prophecies</h2>
        {slots === 0 && <p className={styles.note}>Prophecy slots open at Gnosis IV.</p>}
        <div className={styles.slots}>
          {prophecies.map((slug, i) => {
            const slot: SlotRef = { kind: "prophecy", index: i };
            return (
              <div key={`${slug}-${i}`} className={`${styles.slotBlock} ${i >= slots ? styles.beadOff : ""}`}>
                <Slot
                  slot={slot} label="Prophecy" item={slotItem(slot, state, gameData)}
                  inactive={i >= slots ? `inactive at Gnosis ${numeral}` : null}
                />
              </div>
            );
          })}
          {prophecies.length < slots && (
            <div className={styles.slotBlock}>
              <Slot
                slot={{ kind: "prophecy", index: prophecies.length }} label="Prophecy" item={null}
                addLabel="Add prophecy"
              />
            </div>
          )}
        </div>
      </section>
    </details>
  );
}
