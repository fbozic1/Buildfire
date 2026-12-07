import { BuilderButton } from "../builder/BuilderButton";
import { gameData } from "../../../data";
import { formatMeters } from "../format";
import { slotLabel } from "../labels";
import { slotItem } from "../candidates";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { MysteriumSelect, Slot } from "../Slot";
import type { GearSlot, SlotRef } from "../state";

const MAIN: SlotRef = { kind: "weapon", role: "main" };
const BACKUP: SlotRef = { kind: "weapon", role: "backup" };
const DEMONIC: SlotRef = { kind: "weapon", role: "demonic" };

export function Weapons() {
  const { state, dispatch, result } = usePlanner();
  const { weapons } = state.build;
  const standard = [
    { slot: MAIN, key: "main" as const, pick: weapons.main, res: result.main },
    { slot: BACKUP, key: "backup" as const, pick: weapons.backup, res: result.backup },
  ];
  return (
    <section className={styles.section} aria-labelledby="planner-firearms">
      <h2 id="planner-firearms" tabIndex={-1} className={styles.heading}>Firearms</h2>
      <p className={styles.note}>2 standard + 1 demonic</p>
      <div className={styles.slots}>
        {standard.map(({ slot, key, pick, res }) => {
          const label = slotLabel(slot);
          const range = res?.rangeM;
          return (
            <div key={key} className={styles.slotBlock}>
              <Slot slot={slot} label={label} item={slotItem(slot, state, gameData)} />
              {pick && (
                <MysteriumSelect slot={key} label={label} value={pick.mysterium} />
              )}
              {range && (
                <p className={`${styles.range} num`}>
                  {range.hip === range.aimed
                    ? `Full damage to ${formatMeters(range.hip)}`
                    : `Full damage to ${formatMeters(range.hip)} · aimed ${formatMeters(range.aimed)}`}
                </p>
              )}
            </div>
          );
        })}
        <div className={styles.slotBlock}>
          <Slot slot={DEMONIC} label={slotLabel(DEMONIC)} variant="demonic" item={slotItem(DEMONIC, state, gameData)} />
        </div>
      </div>
      <button type="button" className={styles.button} onClick={() => dispatch({ type: "swapMainBackup" })}>
        Swap Main and Backup
      </button>
      <BuilderButton />
    </section>
  );
}

const SPELLS: GearSlot[] = ["lightSpell", "heavySpell"];

export function Spells() {
  const { state } = usePlanner();
  return (
    <section className={styles.section} aria-labelledby="planner-spells">
      <h2 id="planner-spells" tabIndex={-1} className={styles.heading}>Spells</h2>
      <div className={styles.slots}>
        {SPELLS.map((g) => {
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
      </div>
    </section>
  );
}
