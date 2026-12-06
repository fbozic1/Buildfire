import { useId, useState } from "react";
import { gameData } from "../../data";
import type { Element } from "../../data/schema";
import type { Mysterium } from "../../engine";
import { ElementList } from "../library/ItemCard";
import { candidatesFor, type CandidateList } from "./candidates";
import { MYSTERIUM_LABELS, pickerTitle } from "./labels";
import { Picker } from "./Picker";
import { usePlanner } from "./PlannerContext";
import styles from "./Planner.module.css";
import type { GearSlot, SlotRef } from "./state";

export type SlotProps = {
  slot: SlotRef;
  label: string;
  item: { name: string; detail: string | null; elements: readonly Element[] } | null;
  variant?: "default" | "demonic" | "bead";
  /** Shown under the name, e.g. "inactive at Gnosis I"; it is also the button's description. */
  inactive?: string | null;
  /** For an empty list slot: the button's whole name, e.g. "Add bead". */
  addLabel?: string;
};

export function Slot({ slot, label, item, variant = "default", inactive = null, addLabel }: SlotProps) {
  const { state, dispatch } = usePlanner();
  // The list is computed when the picker opens, never on a plain render.
  const [list, setList] = useState<CandidateList | null>(null);
  const statusId = useId();
  const empty = item === null;
  const name = empty && addLabel ? addLabel : `${label}: ${empty ? "empty" : item.name}`;
  const classes = [styles.slot, empty ? styles.slotEmpty : "", variant === "demonic" ? styles.demonic : "",
    variant === "bead" ? styles.bead : ""].join(" ");
  return (
    <>
      <button
        type="button"
        className={classes}
        aria-label={name}
        aria-describedby={!empty && inactive ? statusId : undefined}
        onClick={() => setList(candidatesFor(slot, state, gameData))}
      >
        {empty ? (
          <>
            {!addLabel && <span className={`label ${styles.slotLabel}`} aria-hidden="true">{label}</span>}
            <span className={styles.choose} aria-hidden="true">{addLabel ? `+ ${addLabel}` : "Choose…"}</span>
          </>
        ) : (
          <>
            <span className={`label ${styles.slotLabel}`} aria-hidden="true">{label}</span>
            <span className={styles.itemName} aria-hidden="true">{item.name}</span>
            {item.detail && <span className={styles.itemDetail} aria-hidden="true">{item.detail}</span>}
            {item.elements.length > 0 && (
              <span className={styles.itemElements} aria-hidden="true"><ElementList elements={item.elements} /></span>
            )}
            {inactive && <span id={statusId} className={styles.inactive}>{inactive}</span>}
          </>
        )}
      </button>
      {list && (
        <Picker
          title={pickerTitle(slot)}
          list={list}
          canRemove={!empty}
          onPick={(slug) => {
            dispatch({ type: "pick", slot, slug });
            setList(null);
          }}
          onClose={() => setList(null)}
        />
      )}
    </>
  );
}

/** The Mysterium select of a full weapon or gear slot. */
export function MysteriumSelect({ slot, label, value }: {
  slot: "main" | "backup" | GearSlot; label: string; value: Mysterium;
}) {
  const { dispatch } = usePlanner();
  return (
    <label className={styles.mysterium}>
      <span className="label">{label} Mysterium</span>
      <select
        value={value}
        onChange={(e) => dispatch({ type: "setMysterium", slot, mysterium: Number(e.target.value) as Mysterium })}
      >
        {MYSTERIUM_LABELS.map((text, i) => <option key={text} value={i}>{text}</option>)}
      </select>
    </label>
  );
}
