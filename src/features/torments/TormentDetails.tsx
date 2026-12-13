import { gameData } from "../../data";
import type { TormentModifierKey } from "../../data/schema";
import { AlphaModifierPicker } from "../planner/AlphaModifierPicker";
import { HOOK_LABELS } from "../planner/labels";
import type { TormentSettings, TormentTarget } from "../optimizer/model";
import type { TormentStyle } from "../optimizer/styles";
import { BuildCards } from "./BuildCards";
import { SettingsPanel } from "./SettingsPanel";
import styles from "./Torments.module.css";

type Torment = (typeof gameData.torments)[number];

export function TormentDetails({
  torment, settings, typedWeakSpot, waiting, onToggleAlpha, onWeakSpot, onTarget, onStyle, onToggleBead,
}: {
  torment: Torment;
  /** What the builds are for; its weak spot is the typed one once that has stayed for a moment. */
  settings: TormentSettings;
  /** The weak spot the field shows, as typed. */
  typedWeakSpot: number;
  /** The typed weak spot has not reached `settings` yet. */
  waiting: boolean;
  onToggleAlpha: (key: TormentModifierKey) => void;
  onWeakSpot: (weakSpot: number) => void;
  onTarget: (target: TormentTarget) => void;
  onStyle: (style: TormentStyle) => void;
  onToggleBead: (slug: string) => void;
}) {
  const numeral = gameData.gnosis.find((g) => g.level === torment.gnosis)?.numeral ?? String(torment.gnosis);
  return (
    <div className={styles.details}>
      <h1 className={styles.title}>{torment.name}</h1>
      <p className={styles.meta}>
        <span>Regions: {torment.regions.join(" · ")}</span>
        {torment.firstReward !== null && <span>First reward: {torment.firstReward}</span>}
        <span>Needs Gnosis {numeral}</span>
      </p>
      <section className={styles.block}>
        <h2 className="label">Modifiers</h2>
        {torment.id === "alpha" ? (
          <>
            <p>Three random modifiers. Choose the ones you got.</p>
            <AlphaModifierPicker chosen={settings.alphaModifiers} onToggle={onToggleAlpha} />
          </>
        ) : (
          <ul className={styles.mods}>
            {torment.modifiers.map((m) => (
              <li key={m.text}>
                <span>{m.text}</span>
                <span className={styles.tag}>{HOOK_LABELS[m.hook]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {torment.tips.length > 0 && (
        <section className={styles.tips}>
          <h2 className="label">Tips from the Witchfire wiki</h2>
          <ul>
            {torment.tips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
          <a href={`${gameData.meta.wikiBase}/wiki/Torments`} target="_blank" rel="noreferrer">Source: Witchfire Wiki</a>
        </section>
      )}
      <SettingsPanel
        torment={torment}
        weakSpot={typedWeakSpot}
        target={settings.target}
        lockedBeads={settings.lockedBeads}
        onWeakSpot={onWeakSpot}
        onTarget={onTarget}
        style={settings.style}
        alphaModifiers={settings.alphaModifiers}
        onStyle={onStyle}
        onToggleBead={onToggleBead}
      />
      <BuildCards torment={torment} settings={settings} waiting={waiting} />
    </div>
  );
}
