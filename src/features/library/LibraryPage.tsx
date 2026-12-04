import { useState, type ReactNode } from "react";
import { NavLink, useParams } from "react-router";
import { gameData } from "../../data";
import type { Element } from "../../data/schema";
import { isLibraryCategory, LIBRARY_CATEGORIES, type LibraryCategoryKey } from "./categories";
import { GnosisTable } from "./GnosisTable";
import { ItemCard } from "./ItemCard";
import { filterItems, hasElement, matchesQuery } from "./search";
import { WeaponTable } from "./WeaponTable";
import styles from "./LibraryPage.module.css";

const ELEMENTS: readonly Element[] = ["Fire", "Earth", "Water", "Air"];
const ALL = "All";

type Facet = { label: string; options: readonly string[] };
type View = { count: number; content: ReactNode };

function facetsFor(category: LibraryCategoryKey): Facet[] {
  switch (category) {
    case "weapons":
      return [{ label: "Range", options: ["Close", "Medium", "Long", "Demonic"] }, { label: "Element", options: ELEMENTS }];
    case "spells":
      return [{ label: "Kind", options: ["Light", "Heavy"] }, { label: "Element", options: ELEMENTS }];
    case "items":
      return [{ label: "Kind", options: ["Relic", "Fetish", "Ring"] }, { label: "Element", options: ELEMENTS }];
    case "beads":
      return [{ label: "Type", options: [...new Set(gameData.beads.map((b) => b.beadType))].sort() }];
    default:
      return [];
  }
}

function buildView(category: LibraryCategoryKey, query: string, facets: Record<string, string>): View {
  const is = (label: string, value: string) => (facets[label] ?? ALL) === ALL || facets[label] === value;
  const elementOk = (item: { elements?: readonly Element[]; element?: Element | null }) =>
    (facets.Element ?? ALL) === ALL || hasElement(item, facets.Element as Element);

  switch (category) {
    case "weapons": {
      const weapons = filterItems(gameData.weapons, query, (w) => is("Range", w.range) && elementOk(w));
      return { count: weapons.length, content: <WeaponTable weapons={weapons} /> };
    }
    case "gnosis": {
      const levels = gameData.gnosis.filter((g) =>
        matchesQuery({ name: `Gnosis ${g.numeral}`, description: g.unlocks.join(" ") }, query),
      );
      return { count: levels.length, content: <GnosisTable levels={levels} /> };
    }
    case "spells": {
      const items = filterItems(gameData.spells, query, (s) => is("Kind", s.kind) && elementOk(s));
      return cards(items.map((item) => <ItemCard key={item.slug} category="spells" item={item} />));
    }
    case "items": {
      const items = filterItems(gameData.magicalItems, query, (m) => is("Kind", m.kind) && elementOk(m));
      return cards(items.map((item) => <ItemCard key={item.slug} category="items" item={item} />));
    }
    case "beads": {
      const items = filterItems(gameData.beads, query, (b) => is("Type", b.beadType));
      return cards(items.map((item) => <ItemCard key={item.slug} category="beads" item={item} />));
    }
    case "arcana":
      return cards(filterItems(gameData.arcana, query).map((item) => <ItemCard key={item.slug} category="arcana" item={item} />));
    case "melee":
      return cards(filterItems(gameData.melee, query).map((item) => <ItemCard key={item.slug} category="melee" item={item} />));
    case "incense":
      return cards(filterItems(gameData.incense, query).map((item) => <ItemCard key={item.slug} category="incense" item={item} />));
    case "prophecies":
      return cards(filterItems(gameData.prophecies, query).map((item) => <ItemCard key={item.slug} category="prophecies" item={item} />));
    case "enemies":
      return cards(filterItems(gameData.enemies, query).map((item) => <ItemCard key={item.slug} category="enemies" item={item} />));
  }
}

function cards(nodes: ReactNode[]): View {
  return { count: nodes.length, content: <div className={styles.cards}>{nodes}</div> };
}

function CategoryView({ category }: { category: LibraryCategoryKey }) {
  const [query, setQuery] = useState("");
  const [facets, setFacets] = useState<Record<string, string>>({});
  const view = buildView(category, query, facets);

  return (
    <>
      <div className={styles.controls}>
        <input
          type="search"
          aria-label="Search"
          placeholder="Search"
          className={styles.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {facetsFor(category).map((facet) => (
          <label key={facet.label} className={styles.facet}>
            <span className="label">{facet.label}</span>
            <select
              aria-label={facet.label}
              className={styles.select}
              value={facets[facet.label] ?? ALL}
              onChange={(e) => setFacets((f) => ({ ...f, [facet.label]: e.target.value }))}
            >
              <option value={ALL}>{ALL}</option>
              {facet.options.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
        <p className={`num ${styles.count}`} role="status">
          {view.count === 0 ? "No matches." : `${view.count} ${view.count === 1 ? "item" : "items"}`}
        </p>
      </div>
      {view.count > 0 && view.content}
    </>
  );
}

export function LibraryPage() {
  const { category } = useParams();
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>Library</h1>
      <nav aria-label="Library categories" className={styles.tabs}>
        {LIBRARY_CATEGORIES.map((c) => (
          <NavLink
            key={c.key}
            to={`/library/${c.key}`}
            className={({ isActive }) => (isActive ? `${styles.tab} ${styles.tabActive}` : styles.tab)}
          >
            {c.label}
          </NavLink>
        ))}
      </nav>
      {isLibraryCategory(category) ? <CategoryView key={category} category={category} /> : <p>Unknown category.</p>}
    </section>
  );
}
