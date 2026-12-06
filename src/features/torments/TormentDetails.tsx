import { gameData } from "../../data";
import type { TormentModifierKey } from "../../data/schema";
import { AlphaModifierPicker } from "../planner/AlphaModifierPicker";
import { HOOK_LABELS } from "../planner/labels";
import styles from "./Torments.module.css";

type Torment = (typeof gameData.torments)[number];

export function TormentDetails({ torment, alphaChosen, onToggleAlpha }: {
  torment: Torment;
  alphaChosen: readonly TormentModifierKey[];
  onToggleAlpha: (key: TormentModifierKey) => void;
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
            <AlphaModifierPicker chosen={alphaChosen} onToggle={onToggleAlpha} />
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
      {/* Task 9: settings panel and the three best-build cards go here. */}
    </div>
  );
}
