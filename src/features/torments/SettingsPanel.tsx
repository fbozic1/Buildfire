import { gameData } from "../../data";
import { StyleSwitch } from "../../components/StyleSwitch";
import type { TormentModifierKey } from "../../data/schema";
import type { TormentTarget } from "../optimizer/model";
import { defaultTormentStyle, STYLE_LABELS, TORMENT_STYLES, type TormentStyle } from "../optimizer/styles";
import { NumberField } from "../planner/NumberField";
import styles from "./Torments.module.css";

type Torment = (typeof gameData.torments)[number];

export function SettingsPanel({ torment, weakSpot, target, style, alphaModifiers, lockedBeads, onWeakSpot, onTarget, onStyle, onToggleBead }: {
  torment: Torment;
  /** 0-1, as typed: the builds follow it once it has stayed for a moment. */
  weakSpot: number;
  target: TormentTarget;
  style: TormentStyle;
  /** The chosen Alpha modifiers: Alpha's default style depends on them. */
  alphaModifiers: readonly TormentModifierKey[];
  lockedBeads: readonly string[];
  onWeakSpot: (weakSpot: number) => void;
  onTarget: (target: TormentTarget) => void;
  onStyle: (style: TormentStyle) => void;
  onToggleBead: (slug: string) => void;
}) {
  const targetButton = (value: TormentTarget, text: string) => (
    <button type="button" className={styles.toggle} aria-pressed={target === value} onClick={() => onTarget(value)}>
      {text}
    </button>
  );
  const tipBeads = torment.tipBeads.flatMap((slug) => {
    const bead = gameData.beads.find((b) => b.slug === slug);
    return bead ? [bead] : [];
  });
  return (
    <section className={styles.settings} aria-label="Settings">
      <h2 className="label">Settings</h2>
      <div className={styles.toggleRow} role="group" aria-label="Target">
        {targetButton("crowd", "Crowd")}
        {targetButton("boss", "Boss")}
      </div>
      <StyleSwitch styles={TORMENT_STYLES} value={style} onChange={onStyle} />
      <p className={styles.styleNote}>
        Default for {torment.name}: {STYLE_LABELS[defaultTormentStyle(torment.id, alphaModifiers)]}.
      </p>
      <label className={styles.weakSpotRow}>
        <span className="label">Weak spot hits</span>
        <span className={styles.weakSpotValue}>
          <NumberField
            label="Weak spot hits (%)"
            value={Math.round(100 * weakSpot)}
            min={0}
            max={100}
            onCommit={(v) => onWeakSpot(Math.round(v) / 100)}
          />
          <span aria-hidden="true">%</span>
        </span>
      </label>
      {tipBeads.length > 0 && (
        <fieldset className={styles.locks}>
          <legend className="label">Beads from the tips</legend>
          {tipBeads.map((bead) => (
            <label key={bead.slug} className={styles.lock}>
              <input
                type="checkbox"
                checked={lockedBeads.includes(bead.slug)}
                onChange={() => onToggleBead(bead.slug)}
                aria-label={`Lock ${bead.name} (from tips)`}
              />
              <span aria-hidden="true">Lock {bead.name} (from tips)</span>
            </label>
          ))}
        </fieldset>
      )}
    </section>
  );
}
