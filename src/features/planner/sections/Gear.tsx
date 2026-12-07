import { gameData } from "../../../data";
import { slotItem } from "../candidates";
import { slotLabel } from "../labels";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { MysteriumSelect, Slot } from "../Slot";
import type { GearSlot, SlotRef } from "../state";

const MELEE: SlotRef = { kind: "melee" };
const INCENSE: SlotRef = { kind: "incense" };
const ITEMS: GearSlot[] = ["relic", "fetish", "ring"];

export function Gear() {
  const { state } = usePlanner();
  return (
    <section className={styles.section} aria-labelledby="planner-gear">
      <h2 id="planner-gear" tabIndex={-1} className={styles.heading}>Gear</h2>
      <div className={styles.slots}>
        <div className={styles.slotBlock}>
          <Slot slot={MELEE} label={slotLabel(MELEE)} item={slotItem(MELEE, state, gameData)} />
        </div>
        {ITEMS.map((g) => {
          const slot: SlotRef = { kind: "gear", slot: g };
          const label = slotLabel(slot);
          const pick = state.build[g];
          return (
            <div key={g} className={styles.slotBlock}>
              <Slot slot={slot} label={label} item={slotItem(slot, state, gameData)} />
              {pick && <MysteriumSelect slot={g} label={label} value={pick.mysterium} />}
            </div>
          );
        })}
        <div className={styles.slotBlock}>
          <Slot slot={INCENSE} label={slotLabel(INCENSE)} item={slotItem(INCENSE, state, gameData)} />
        </div>
      </div>
    </section>
  );
}
