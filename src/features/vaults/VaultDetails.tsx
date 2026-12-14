import { gameData } from "../../data";
import type { Vault } from "../../data/schema";
import { STYLE_LABELS, TORMENT_STYLES, type TormentStyle } from "../optimizer/styles";
import { StyleSwitch } from "../../components/StyleSwitch";
import { formatTimer, resistanceSentence } from "./model";
import { VaultBuildCards } from "./VaultBuildCards";
import styles from "./Vaults.module.css";

const enemyName = (slug: string) => gameData.enemies.find((e) => e.slug === slug)?.name ?? slug;

export function VaultDetails({ vault, style, onStyle }: {
  vault: Vault;
  style: TormentStyle;
  onStyle: (style: TormentStyle) => void;
}) {
  const numeral = gameData.gnosis.find((g) => g.level === vault.gnosis)?.numeral ?? String(vault.gnosis);
  const enemies = [...new Set(vault.enemies.map((e) => e.slug))].map(enemyName);
  const source = <a href={vault.sources.wiki} target="_blank" rel="noreferrer">Source: Witchfire Wiki</a>;
  return (
    <div className={styles.details}>
      <h1 className={styles.title}>{vault.name}</h1>
      <p className={styles.meta}>
        <span>Needs Gnosis {numeral}</span>
        <span>Timer {formatTimer(vault.timerSeconds)}</span>
        {vault.guardians.length > 0 && <span>Guardians: {vault.guardians.map((g) => enemyName(g.slug)).join(", ")}</span>}
      </p>
      <p className={styles.meta}>Enemies: {enemies.join(" \u00B7 ")}</p>
      <p className={styles.meta}>{resistanceSentence(vault, gameData)}</p>
      {vault.notes.length > 0 ? (
        <section className={styles.tips}>
          <h2 className="label">Notes from the Witchfire wiki</h2>
          <ul>
            {vault.notes.map((note) => <li key={note}>{note}</li>)}
          </ul>
          {source}
        </section>
      ) : (
        <p className={styles.source}>{source}</p>
      )}
      <div className={styles.switch}>
        <StyleSwitch styles={TORMENT_STYLES} value={style} onChange={onStyle} />
        <p className={styles.styleNote}>Default for {vault.name}: {STYLE_LABELS[vault.defaultStyle]}.</p>
      </div>
      <VaultBuildCards vault={vault} style={style} />
    </div>
  );
}
