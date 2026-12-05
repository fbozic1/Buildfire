import { gameData } from "../../data";
import { isPowerful, itemMathNote, itemMathSource, itemMathStatus, sectionMultiplier, type ItemKind } from "../../engine";
import type { GameSection, Arcanum, Bead, Element, Enemy, Incense, MagicalItem, MeleeWeapon, Prophecy, Resistances, Spell } from "../../data/schema";
import styles from "./LibraryPage.module.css";

/** Omen effects by omen name, shown on the prophecy cards. */
const OMEN_EFFECTS = new Map(gameData.omens.map((omen) => [omen.name, omen.description]));

/** The non-empty lines of a plain-text field. */
const textLines = (text: string) => text.split("\n").filter(Boolean);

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

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const trimNum = (n: number) => String(Number(n.toFixed(2)));

/** The weak-spot line and the notes derived from an enemy's sections. */
function weakSpotLines(sections: readonly GameSection[]): string[] {
  const crits = sections.flatMap((s) => (s.critical ? [{ name: capitalize(s.name), c: s.critical }] : []));
  const lines: string[] = [];
  const bonus = crits.filter((x) => x.c.crit > 1);
  if (bonus.length > 0) {
    const text = bonus.map((x) => `${x.name} ×${trimNum(sectionMultiplier(x.c, 1))}`).join(" · ");
    lines.push(`${bonus.length > 1 ? "Weak spots" : "Weak spot"}: ${text}`);
  } else if (crits.length > 0) {
    lines.push(`Weak spot: ${crits.map((x) => x.name).join(", ")}, no bonus`);
  }
  if (crits.some((x) => !x.c.enabled)) lines.push("The weak spot changes during the fight.");
  if (sections.some((s) => s.critical && s.hitPoints > 0)) lines.push("Breakable weak spots stop counting once broken.");
  if (sections.some((s) => s.blocksDamage)) lines.push("A shield or shell blocks hits.");
  return lines;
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
      return textLines(props.item.effectsText);
    case "spells":
      return [`Charges ${props.item.charges} · Recharge ${props.item.recharge}s`];
    case "melee": {
      const { specialAttack, baseDamage, chargedDamage, specialDamage } = props.item;
      const damage = [`Base ${baseDamage}`, `Charged ${chargedDamage}`, ...(specialDamage ? [`Special: ${specialDamage}`] : [])];
      return [...textLines(specialAttack), damage.join(" · ")];
    }
    case "enemies": {
      const { gnosis, health, damage, resistances, stunThreshold, exhaustThreshold, variants } = props.item;
      const thresholds = [
        ...(stunThreshold !== null ? [`Stun threshold ${stunThreshold}`] : []),
        ...(exhaustThreshold ? [`Exhaust threshold ${exhaustThreshold}`] : []),
      ];
      return [
        ["Gnosis " + gnosis, "Health " + health, ...(damage ? [`Damage ${damage}`] : [])].join(" · "),
        resistanceText(resistances),
        thresholds.join(" · "),
        variants.length > 0 ? `Variants: ${variants.join(", ")}` : "",
      ].filter(Boolean);
    }
    case "incense":
      return props.item.ingredients.length > 0
        ? [`Ingredients: ${props.item.ingredients.map((i) => (i.amount === null ? i.name : `${i.name} ×${i.amount}`)).join(" · ")}`]
        : [];
    case "prophecies": {
      const effect = OMEN_EFFECTS.get(props.item.omen);
      return [`Omen: ${props.item.omen}`, ...(effect ? textLines(effect) : [])];
    }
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

/** The engine's item kind for each Library category that has a math label (enemies have none). */
const MATH_KIND: Partial<Record<CardProps["category"], ItemKind>> = {
  beads: "bead",
  arcana: "arcanum",
  spells: "spell",
  items: "magicalItem",
  melee: "melee",
  incense: "incense",
  prophecies: "prophecy",
};

export const MATH_LABELS = { "in-math": "In math", partial: "Partly in math", "not-in-math": "Not in math" } as const;

function MathLine({ kind, slug }: { kind: ItemKind; slug: string }) {
  const note = itemMathNote(gameData, kind, slug);
  return (
    <p className={styles.mathLine}>
      <span className={styles.mathLabel}>{MATH_LABELS[itemMathStatus(gameData, kind, slug)]}</span>
      {itemMathSource(gameData, kind, slug) === "game" && " (game files)"}
      {note && `: ${note}`}
    </p>
  );
}

export function ItemCard(props: CardProps) {
  const { item, category } = props;
  const titleId = `card-${category}-${item.slug}`;
  const kind = kindLabel(props);
  const elements = elementsOf(props);
  const mathKind = MATH_KIND[category];
  const lines = [...textLines(item.description), ...details(props)];
  const game = category === "enemies" ? gameData.game.enemies.find((e) => e.slug === item.slug) : undefined;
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
      {game && isPowerful(game.type) && <p className={`label ${styles.powerful}`}>Powerful</p>}
      {game && weakSpotLines(game.sections).map((line) => <p key={line} className={styles.cardLine}>{line}</p>)}
      {mathKind && <MathLine kind={mathKind} slug={item.slug} />}
      <a className={styles.wikiLink} href={item.wikiUrl} target="_blank" rel="noreferrer noopener">Wiki ↗</a>
    </article>
  );
}
