import { useState } from "react";
import { gameData } from "../../../data";
import { maxDistanceM } from "../../../engine";
import type { Variant } from "../../../engine";
import { candidatesFor, slotItem, type CandidateList } from "../candidates";
import { formatMeters } from "../format";
import { pickerTitle, slotLabel, VARIANT_LABELS } from "../labels";
import { NumberField } from "../NumberField";
import { Picker } from "../Picker";
import { usePlanner } from "../PlannerContext";
import { Slot } from "../Slot";
import styles from "../Planner.module.css";

const ENEMY_SLOT = { kind: "enemy" } as const;
const VARIANTS = Object.keys(VARIANT_LABELS) as Variant[];
const WEAK_SPOT_ID = "A-WEAKSPOT";

/** Whether the enemy has the variant; follows the engine's rule. */
function variantOffered(variant: Variant, variants: readonly string[]): boolean {
  const elite = variants.includes("Elite");
  const ascended = variants.includes("Ascended");
  switch (variant) {
    case "normal": return true;
    case "elite": return elite;
    case "ascended": return ascended;
    case "eliteAscended": return elite && ascended;
  }
}

/** The active Torment when it measures every weapon at the far range, otherwise null. */
function rangeRuleTorment(torment: string | null, alphaModifiers: readonly string[]): string | null {
  const active = gameData.torments.find((t) => t.id === torment);
  if (!active) return null;
  const far = active.id === "alpha"
    ? alphaModifiers.includes("rangeRuleFar")
    : active.modifiers.some((m) => m.key === "rangeRuleFar");
  return far ? active.name : null;
}

export function TargetControls() {
  const { state, dispatch } = usePlanner();
  const { scenario } = state;
  const [list, setList] = useState<CandidateList | null>(null);
  const enemy = gameData.enemies.find((e) => e.slug === scenario.enemy) ?? null;
  const max = maxDistanceM(gameData);
  const rule = gameData.game.torments.rangeRuleM;
  const weakSpot = scenario.overrides[WEAK_SPOT_ID]
    ?? gameData.assumptions.find((a) => a.id === WEAK_SPOT_ID)?.value ?? 0;
  const fixed = scenario.distance !== null;
  const farTorment = !fixed ? rangeRuleTorment(scenario.torment, scenario.alphaModifiers) : null;

  const targetButton = (target: "crowd" | "boss", text: string) => (
    <button
      type="button"
      className={styles.toggle}
      aria-pressed={scenario.target === target}
      onClick={() => dispatch({ type: "setTarget", target })}
    >
      {text}
    </button>
  );

  return (
    <div className={styles.targetControls}>
      <div className={styles.toggleRow} role="group" aria-label="Target">
        {targetButton("crowd", "Crowd")}
        {targetButton("boss", "Boss")}
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={scenario.target === "enemy"}
          onClick={() => {
            if (enemy) dispatch({ type: "setTarget", target: "enemy" });
            else setList(candidatesFor(ENEMY_SLOT, state, gameData));
          }}
        >
          Enemy
        </button>
      </div>
      <p className={styles.note}>Main is measured on this target, Backup on the other one. A chosen enemy counts for both.</p>
      {enemy && scenario.target === "enemy" && <Slot slot={ENEMY_SLOT} label={slotLabel(ENEMY_SLOT)} item={slotItem(ENEMY_SLOT, state, gameData)} />}
      {list && (
        <Picker
          title={pickerTitle(ENEMY_SLOT)}
          list={list}
          canRemove={false}
          onPick={(slug) => { dispatch({ type: "pick", slot: ENEMY_SLOT, slug }); setList(null); }}
          onClose={() => setList(null)}
        />
      )}

      <label className={styles.mysterium}>
        <span className="label">Variant</span>
        <select
          aria-label="Variant"
          value={scenario.variant}
          onChange={(e) => dispatch({ type: "setVariant", variant: e.target.value as Variant })}
        >
          {VARIANTS.map((v) => (
            <option
              key={v}
              value={v}
              disabled={scenario.target === "enemy" && enemy !== null && !variantOffered(v, enemy.variants)}
            >
              {VARIANT_LABELS[v]}
            </option>
          ))}
        </select>
      </label>
      {scenario.target === "boss" && (
        <p className={styles.note}>
          Bosses have no variants. The variant applies to the Crowd (Backup) and the time-to-kill rows.
        </p>
      )}

      <fieldset className={styles.distance}>
        <legend className="label">Distance</legend>
        <label className={styles.radio}>
          <input
            type="radio"
            name="distance-mode"
            checked={!fixed}
            onChange={() => dispatch({ type: "setDistance", distance: null })}
          />
          Each weapon at its full-damage range
        </label>
        <label className={styles.radio}>
          <input
            type="radio"
            name="distance-mode"
            checked={fixed}
            onChange={() => dispatch({ type: "setDistance", distance: rule })}
          />
          All weapons at
        </label>
        <NumberField
          label="Distance in metres"
          visibleLabel="Metres"
          value={scenario.distance}
          placeholder={String(rule)}
          min={1}
          max={max}
          onCommit={(v) => dispatch({ type: "setDistance", distance: v })}
        />
        {farTorment && <p className={styles.note}>{farTorment} measures every weapon at {formatMeters(rule)}.</p>}
      </fieldset>

      <div className={styles.weakSpot}>
        <label className={styles.weakSpotRow}>
          <span className="label">Weak spot hits</span>
          <span className={styles.weakSpotValue}>
            <NumberField
              label="Weak spot hits (%)"
              value={Math.round(100 * weakSpot)}
              min={0}
              max={100}
              onCommit={(v) => dispatch({ type: "setOverride", id: WEAK_SPOT_ID, value: Math.round(v) / 100 })}
            />
            <span aria-hidden="true">%</span>
          </span>
        </label>
        <p className={styles.note}>
          Share of your shots that hit a weak spot, such as the head. Those hits are critical hits.
        </p>
      </div>
    </div>
  );
}
