import type { Arcanum, Bead, Element, Enemy, Incense, MagicalItem, MeleeWeapon, Prophecy, Resistances, Spell } from "../../data/schema";
import styles from "./LibraryPage.module.css";

export function ElementList({ elements }: { elements: readonly Element[] }) {
  return (
    <>
      {elements.map((el) => (
        <span key={el} className={styles.element}>
          <span className={`${styles.dot} ${styles[`dot${el}`] ?? ""}`} aria-hidden="true" />
          {el}
        </span>
      ))}
    </>
  );
}

export type CardProps =
  | { category: "beads"; item: Bead }
  | { category: "arcana"; item: Arcanum }
  | { category: "spells"; item: Spell }
  | { category: "items"; item: MagicalItem }
  | { category: "melee"; item: MeleeWeapon }
  | { category: "enemies"; item: Enemy }
  | { category: "incense"; item: Incense }
  | { category: "prophecies"; item: Prophecy };

const RESISTANCE_LABELS: readonly (readonly [keyof Resistances, string])[] = [
  ["physical", "Physical"],
  ["fire", "Fire"],
  ["earth", "Earth"],
  ["water", "Water"],
  ["air", "Air"],
  ["stun", "Stun"],
  ["burn", "Burn"],
  ["decay", "Decay"],
  ["freeze", "Freeze"],
  ["shock", "Shock"],
  ["stagger", "Stagger"],
];

function resistanceText(resistances: Resistances): string {
  return RESISTANCE_LABELS.flatMap(([key, label]) => {
    const value = resistances[key];
    return value === undefined ? [] : [`${label} ${value}%`];
  }).join(" · ");
}

function details(props: CardProps): string[] {
  switch (props.category) {
    case "beads":
      return props.item.requirements.length > 0
        ? [`Requires ${props.item.requirements.map((r) => `${r.attribute} ${r.value}`).join(" · ")}`]
        : [];
    case "arcana":
      return props.item.effectsText.split("\n").filter(Boolean);
    case "enemies": {
      const { gnosis, health, damage, resistances } = props.item;
      const lines = [`Gnosis ${gnosis} · Health ${health} · Damage ${damage}`];
      const resist = resistanceText(resistances);
      return resist ? [...lines, resist] : lines;
    }
    case "incense":
      return props.item.ingredients.length > 0
        ? [`Ingredients: ${props.item.ingredients.map((i) => (i.amount === null ? i.name : `${i.name} ×${i.amount}`)).join(" · ")}`]
        : [];
    case "prophecies":
      return [`Omen: ${props.item.omen}`];
    default:
      return [];
  }
}

function kindLabel(props: CardProps): string | null {
  switch (props.category) {
    case "beads":
      return props.item.beadType;
    case "spells":
    case "items":
      return props.item.kind;
    case "enemies":
      return props.item.rankLabel;
    default:
      return null;
  }
}

function elementsOf(props: CardProps): readonly Element[] {
  switch (props.category) {
    case "spells":
      return props.item.elements;
    case "items":
    case "melee":
      return props.item.element ? [props.item.element] : [];
    default:
      return [];
  }
}

export function ItemCard(props: CardProps) {
  const { item, category } = props;
  const titleId = `card-${category}-${item.slug}`;
  const kind = kindLabel(props);
  const elements = elementsOf(props);
  const lines = [...item.description.split("\n").filter(Boolean), ...details(props)];
  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.cardTitle}>{item.name}</h2>
      {(kind || elements.length > 0) && (
        <p className={`label ${styles.cardMeta}`}>
          {kind && <span>{kind}</span>}
          <ElementList elements={elements} />
        </p>
      )}
      {lines.map((line, i) => (
        <p key={i} className={styles.cardLine}>{line}</p>
      ))}
      <a className={styles.wikiLink} href={item.wikiUrl} target="_blank" rel="noreferrer noopener">Wiki ↗</a>
    </article>
  );
}
