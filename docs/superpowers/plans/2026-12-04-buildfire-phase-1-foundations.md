# Buildfire, faza 1 (temelji): plan izrade

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Postaviti projekt (Vite + React + TS) s izgledom iz dizajna, skriptu koja povlači i normalizira podatke s wikija u verzionirani JSON, kurirane podatke za Gnosis i Tormente te stranicu Library koja sve to prikazuje.

**Architecture:** Statična React aplikacija s hash routingom. Podatke generira skripta (`scripts/data/`) u `src/data/<verzija>/`, a validiraju ih zod sheme, koje su jedini izvor tipova (`z.infer`). Library je prva stvarna stranica i dokazuje da podaci rade od izvora do ekrana. Planer, Torments i „How it's calculated“ zasad su placeholderi (faze 2–4).

**Tech Stack:** Node 26, npm, Vite, React, TypeScript (strict), React Router (`react-router`, HashRouter), zod, Vitest, Testing Library, jsdom, tsx, `@fontsource/eb-garamond`. Verzije se ne pinaju, instaliraju se trenutne.

**Spec:** `docs/superpowers/specs/2026-12-04-buildfire-design.md` (odobreno). Executor čita spec i plan zajedno.

**Izvan opsega faze 1** (dolaze u sljedećim planovima):
- engine i model izračuna
- kurirane datoteke `effects`, `weapon-overrides`, `elements` i `assumptions`
- oznake „in math“ i DPS stupac u Libraryju
- planer, optimizer, stranica Torments i dijeljenje linkom
- deploy

## Global Constraints

- Sav tekst u sučelju je na engleskom. Imena u kodu su na engleskom.
- TypeScript: `strict: true`, `noUncheckedIndexedAccess: true`.
- Aplikacija ne radi vanjske zahtjeve i nema analitiku. Font se hosta lokalno preko `@fontsource/eb-garamond`, bez Google Fonts.
- Routing je hash (`#/…`), s `HashRouter` iz `react-router`.
- Boje i font su točno kao u spec §7.6 (Task 2, `tokens.css`). Nema slika ni ikona iz igre.
- Podaci v1 dolaze samo s Cargo API-ja `https://witchfire.wiki.gg/api.php`, uz User-Agent `BuildfirePlanner/0.1 (fan-made build calculator)` bez osobnih podataka.
- Podaci izvedeni s wikija su pod CC BY-SA 4.0 (`src/data/LICENSE-DATA.md`), a footer navodi izvor.
- Verzija igre za podatke je `0.9.6`.
- `data-raw/` i `.superpowers/` su u `.gitignore`. Sirovi izvozi iz igre nikad se ne commitaju.
- Zod sheme u `src/data/schema.ts` su jedini izvor tipova podataka.
- Testovi u `scripts/**` počinju linijom `// @vitest-environment node`.
- Commit poruke nemaju Co-Authored-By ni drugu AI atribuciju (uputa vlasnika repozitorija, 4. 12. 2026.).

## Review Focus

1. **Wiki red s praznom ili neočekivanom brojkom** (npr. novo oružje s `damage: ""` ili `"12-15"`): skripta mora pasti s porukom koja navodi tablicu, ime i polje, i ne smije zapisati djelomične podatke. Testovi su u Tasku 4 (poruka) i Tasku 6 (ništa se ne zapisuje).
2. **Cargo API vrati grešku, HTTP grešku ili točno punu stranicu redova:** fetch baca jasnu grešku, odnosno dohvaća sljedeću stranicu. Testovi su u Tasku 6.
3. **Dva predmeta s istim slugom u kolekciji:** skripta i test integriteta moraju pasti. Testovi su u Tasku 6 (skripta) i Tasku 7 (učitani podaci).
4. **Pretraga s posebnim znakovima, velikim slovima, crticama, dijakritikom ili obrnutim redom riječi** (`"("`, `"ALL-SEEING"`, `"eye all"`, `"zweihänder"`): mora raditi bez rušenja, bez obzira na velika i mala slova. Test je u Tasku 8.
5. **Nepoznata kategorija u URL-u** (`#/library/foo`): stranica prikazuje „Unknown category.“ i kartice kategorija, bez rušenja. Test je u Tasku 9.

---

## Struktura datoteka

```
.gitignore  package.json  tsconfig.json  vite.config.ts  index.html  README.md
scripts/data/
  types.ts         CargoRow
  wikitext.ts      wikitext → plain, uvjeti, efekti
  normalize.ts     red tablice → tipizirani predmet (po tablici)
  tables.ts        TABLES: tablica, polja, datoteka, normalizer (jedini izvor)
  cargo.ts         fetchCargoTable (straničenje, UA, greške)
  diff.ts          diffDataSets, formatDiff
  fetch-wiki.ts    CLI: npm run data:fetch -- --game-version x.y.z
src/
  main.tsx  app/App.tsx  app/AppRoutes.tsx  app/Placeholder.tsx
  components/Header.tsx  components/Footer.tsx  (+ .module.css)
  styles/tokens.css  styles/global.css  test/setup.ts
  data/version.ts  data/slug.ts  data/schema.ts  data/index.ts  data/LICENSE-DATA.md
  data/0.9.6/*.json            (generira skripta)
  data/0.9.6/curated/gnosis.json, torments.json   (ručno)
  features/library/categories.ts  search.ts  LibraryPage.tsx  ItemCard.tsx  WeaponTable.tsx  GnosisTable.tsx
```

Testovi stoje uz datoteku koju testiraju (`*.test.ts` / `*.test.tsx`).

---

### Task 1: Kostur projekta

**Files:**
- Create: `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `README.md`, `src/main.tsx`, `src/app/App.tsx`, `src/test/setup.ts`
- Test: `src/app/App.test.tsx`

**Interfaces:**
- Produces: npm skripte `dev`, `build`, `preview`, `test`, `test:watch`, `typecheck`, `data:fetch`. `App` komponenta bez propsa.

- [ ] **Step 1: Inicijaliziraj git.** U `c:\Projekti\Buildfire` pokreni `git init -b main`. Očekivano: `git status` pokazuje neprećene `docs/`, `.claude/` i `.superpowers/`.
- [ ] **Step 2: Napravi `.gitignore`** s ovim redovima: `node_modules/`, `dist/`, `coverage/`, `data-raw/`, `.superpowers/`, `*.log`, `.DS_Store`, `.claude/settings.local.json`.
- [ ] **Step 3: Napravi `package.json`.** Pokreni `npm init -y`, pa postavi `"name": "buildfire"`, `"private": true` i `"type": "module"`. Skripte:
  `"dev": "vite"`, `"build": "tsc --noEmit && vite build"`, `"preview": "vite preview"`, `"test": "vitest run"`, `"test:watch": "vitest"`, `"typecheck": "tsc --noEmit"`, `"data:fetch": "tsx scripts/data/fetch-wiki.ts"`.
- [ ] **Step 4: Instaliraj pakete.**
  `npm i react react-dom react-router zod @fontsource/eb-garamond`
  `npm i -D vite @vitejs/plugin-react typescript vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @types/react @types/react-dom @types/node tsx`
- [ ] **Step 5: Napravi `tsconfig.json`.** compilerOptions: `target ES2022`, `module ESNext`, `moduleResolution bundler`, `jsx react-jsx`, `lib ["ES2022","DOM","DOM.Iterable"]`, `strict`, `noUncheckedIndexedAccess`, `resolveJsonModule`, `isolatedModules`, `skipLibCheck`, `noEmit`, `types ["node"]`. `include`: `["src","scripts","vite.config.ts"]`.
- [ ] **Step 6: Napravi `vite.config.ts`** preko `defineConfig` iz `vitest/config`:
  - `plugins: [react()]`
  - `base: "./"`, da build radi pod bilo kojom putanjom
  - `test: { environment: "jsdom", include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"], setupFiles: ["src/test/setup.ts"] }`

  U `src/test/setup.ts` stavi `import "@testing-library/jest-dom/vitest";`.
- [ ] **Step 7: Napiši test koji pada** (`src/app/App.test.tsx`):

```tsx
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { App } from "./App";

it("renders the Buildfire heading", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Buildfire" })).toBeInTheDocument();
});
```

- [ ] **Step 8: Pokreni test.** `npm test`. Očekivano: FAIL, jer `./App` ne postoji.
- [ ] **Step 9: Napravi aplikaciju.**
  - `src/app/App.tsx` exporta `App`, koja vraća `<h1>Buildfire</h1>`.
  - `src/main.tsx` renderira `<App />` u `#root` (`createRoot`, `StrictMode`).
  - `index.html` ima `lang="en"`, title `Buildfire — Witchfire build planner` i `<div id="root">`.
  - `README.md` sadrži jedan odlomak o projektu i naredbe `npm i`, `npm run dev`, `npm test`, `npm run build`.
- [ ] **Step 10: Provjeri.** `npm test` → PASS. `npm run typecheck` → bez grešaka. `npm run build` → nastaje `dist/index.html`.
- [ ] **Step 11: Commitaj.** Pokreni `git add -A`, pa `git status` i provjeri da `.superpowers/` i `node_modules/` nisu u indeksu. Zatim `git commit -m "chore: scaffold Vite + React + TypeScript project"`. Commit uključuje i `docs/` i `.claude/skills/`.

---

### Task 2: Design tokeni, font i ljuska aplikacije s rutama

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/global.css`, `src/data/version.ts`, `src/app/AppRoutes.tsx`, `src/app/Placeholder.tsx`, `src/components/Header.tsx`, `src/components/Header.module.css`, `src/components/Footer.tsx`, `src/components/Footer.module.css`
- Modify: `src/app/App.tsx`, `src/main.tsx`
- Delete: `src/app/App.test.tsx` (provjera naslova seli u novi test)
- Test: `src/app/AppRoutes.test.tsx`

**Interfaces:**
- Produces:
  - `CURRENT_GAME_VERSION = "0.9.6"` (`src/data/version.ts`)
  - `AppRoutes()`: komponenta koju treba renderirati unutar Routera
  - `Placeholder({ title }: { title: string })`
  - CSS varijable iz tablice dolje, koje koriste svi kasniji taskovi

- [ ] **Step 1: Napiši testove koji padaju** (`src/app/AppRoutes.test.tsx`):

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "./AppRoutes";

function LocationProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}
const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes /><LocationProbe /></MemoryRouter>);

describe("AppRoutes", () => {
  it("shows brand, nav and data version", () => {
    renderAt("/planner");
    expect(screen.getByRole("link", { name: "Buildfire" })).toBeInTheDocument();
    for (const name of ["Planner", "Torments", "Library"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(screen.getByText("game v0.9.6 · wiki data")).toBeInTheDocument();
  });
  it.each([["/", "Planner"], ["/planner", "Planner"], ["/torments", "Torments"], ["/math", "How it's calculated"]])(
    "renders placeholder at %s", (path, title) => {
      renderAt(path);
      expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    });
  it("redirects /library to /library/weapons", () => {
    renderAt("/library");
    expect(screen.getByTestId("path")).toHaveTextContent("/library/weapons");
  });
  it("shows not found for unknown routes", () => {
    renderAt("/nope");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to planner" })).toHaveAttribute("href", "/planner");
  });
  it("shows attribution footer", () => {
    renderAt("/planner");
    expect(screen.getByText("Fan-made, not affiliated with The Astronauts.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Witchfire Wiki" })).toHaveAttribute("href", "https://witchfire.wiki.gg");
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");
  });
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- src/app/AppRoutes.test.tsx`. Očekivano: FAIL, jer `./AppRoutes` ne postoji.
- [ ] **Step 3: Napravi `tokens.css` i `global.css`.** `tokens.css` definira na `:root` točno ove vrijednosti (spec §7.6):

| Varijabla | Vrijednost | Varijabla | Vrijednost |
|---|---|---|---|
| `--bg` | `#0c0b0d` | `--gold` | `#c8a464` |
| `--panel` | `#141215` | `--gold-bright` | `#e3c68b` |
| `--panel-2` | `#1a1716` | `--gold-glow` | `rgba(200,164,100,.32)` |
| `--line` | `#262019` | `--warn-line` | `#5a2a26` |
| `--line-strong` | `#3a3129` | `--warn-text` | `#e0b4a8` |
| `--text` | `#e8dfcf` | `--warn-bg` | `#1a1012` |
| `--text-muted` | `#9b907f` | `--el-fire` | `#e08a3c` |
| `--text-dim` | `#6d645a` | `--el-earth` | `#97a85c` |
| `--font-serif` | `"EB Garamond", Garamond, "Times New Roman", serif` | `--el-water` | `#a8d8e6` |
| | | `--el-air` | `#8fb8e0` |

  `global.css` sadrži:
  - `body`: pozadina `--bg`, boja `--text`, font `--font-serif`, veličina 16px
  - klasu `.num`: `font-variant-numeric: lining-nums tabular-nums`
  - klasu `.label`: uppercase, `letter-spacing: .22em`, 12px, boja `--text-muted`
  - `:focus-visible`: outline `2px solid var(--gold)`
  - linkove u boji `--gold`
- [ ] **Step 4: Napravi `version.ts`, `Placeholder`, `Header`, `Footer` i `AppRoutes`.**
  - **Header:** link `Buildfire` vodi na `/`. NavLinkovi su `Planner` (`/planner`), `Torments` (`/torments`) i `Library` (`/library`), a aktivni je zlatne boje. Desno je tekst `game v{CURRENT_GAME_VERSION} · wiki data`.
  - **Footer:** tekst `Fan-made, not affiliated with The Astronauts.`, red `Game data: ` + link `Witchfire Wiki` + ` (` + link `CC BY-SA 4.0` + `)`, te link `How it's calculated` na `/math`.
  - **Placeholder:** `<h1>{title}</h1>` i tekst `Coming in a later phase.`
  - **AppRoutes:** layout ruta (Header, `<main><Outlet/></main>`, Footer) s ovim rutama:
    - index i `planner` → Placeholder `Planner`
    - `torments` → `Torments`
    - `library` → `<Navigate to="/library/weapons" replace />`
    - `library/:category` → Placeholder `Library` (Task 9 ga zamjenjuje)
    - `math` → `How it's calculated`
    - `*` → `<h1>Page not found</h1>` i link `Back to planner` na `/planner`
  - **App:** `<HashRouter><AppRoutes /></HashRouter>`.
  - **main.tsx:** importa `@fontsource/eb-garamond/400.css`, `500.css`, `600.css`, `700.css` i `400-italic.css`, zatim `tokens.css` i `global.css`.
- [ ] **Step 5: Pokreni testove i typecheck.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 6: Provjeri izgled ručno.** `npm run dev` pa otvori `http://localhost:5173/#/torments`. Pozadina mora biti gotovo crna, tekst kost-bijeli u EB Garamondu, a aktivni link zlatan (usporedi s `.superpowers/brainstorm/1246-1796386026/content/torments.html`).
- [ ] **Step 7: Commitaj.** `git add -A && git commit -m "feat: add design tokens, EB Garamond font and app shell with hash routes"`

---

### Task 3: Slug, wikitext parseri i osnovne sheme

**Files:**
- Create: `src/data/slug.ts`, `src/data/schema.ts`, `scripts/data/wikitext.ts`
- Test: `src/data/slug.test.ts`, `scripts/data/wikitext.test.ts`

**Interfaces:**
- Produces:
  - `toSlug(name: string): string`
  - u `schema.ts`: `ElementSchema = z.enum(["Fire","Earth","Water","Air"])`, `AttributeSchema = z.enum(["Flesh","Blood","Mind","Witchery","Arsenal","Faith"])`, `SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)`, `RequirementSchema = z.object({ attribute: AttributeSchema, value: z.number().int().positive() })`, `EffectUnitSchema = z.enum(["%","s","m","HP","x",""])`, `EffectLineSchema = z.object({ label: z.string().min(1), upTo: z.boolean(), values: z.array(z.number()).min(1), unit: EffectUnitSchema })`, plus tipovi `Element`, `Attribute`, `Requirement` i `EffectLine` preko `z.infer`
  - u `wikitext.ts`: `wikitextToPlain(src: string): string`, `splitLines(src: string): string[]`, `parseRequirements(src: string): Requirement[]`, `parseEffectLine(line: string): EffectLine | null`, `parseScalesWith(lines: string[]): Attribute | null`

- [ ] **Step 1: Napiši testove koji padaju.**

`src/data/slug.test.ts`:
```ts
import { expect, it } from "vitest";
import { toSlug } from "./slug";

it.each([
  ["Bead of Cain", "bead-of-cain"], ["All-Seeing Eye", "all-seeing-eye"],
  ["Ailment Power Bead I", "ailment-power-bead-i"], ["Maiden's Hair", "maidens-hair"],
  ["Bonsaire, The Illuminated", "bonsaire-the-illuminated"], ["Zweihänder", "zweihander"],
])("%s -> %s", (name, slug) => expect(toSlug(name)).toBe(slug));
it("throws when nothing is left", () => expect(() => toSlug("—")).toThrow('Cannot slugify "—"'));
```

`scripts/data/wikitext.test.ts` (prva linija `// @vitest-environment node`):
```ts
import { describe, expect, it } from "vitest";
import { parseEffectLine, parseRequirements, parseScalesWith, splitLines, wikitextToPlain } from "./wikitext";

describe("wikitextToPlain", () => {
  it("unwraps links, formatting and entities; <br> becomes a newline", () => {
    expect(wikitextToPlain("[[Flesh]] 25<br>[[Blood]] 20")).toBe("Flesh 25\nBlood 20");
    expect(wikitextToPlain("[[Witch Mountain|the mountain]] is ''cold''<br />&amp; dark")).toBe("the mountain is cold\n& dark");
    expect(wikitextToPlain("")).toBe("");
  });
  it("splitLines drops empty lines", () => expect(splitLines("a<br><br>b")).toEqual(["a", "b"]));
});
describe("parseRequirements", () => {
  it("parses attribute lines", () => {
    expect(parseRequirements("[[Arsenal]] 20<br>[[Faith]] 40")).toEqual([
      { attribute: "Arsenal", value: 20 }, { attribute: "Faith", value: 40 }]);
    expect(parseRequirements("")).toEqual([]);
  });
  it("rejects unknown lines", () =>
    expect(() => parseRequirements("[[Faith]] forty")).toThrow("Unrecognized requirement: Faith forty"));
});
describe("parseEffectLine", () => {
  it.each([
    ["Weapon damage: +10% / +13% / +15%", { label: "Weapon damage", upTo: false, values: [10, 13, 15], unit: "%" }],
    ["Damage to powerful enemies: up to +25%", { label: "Damage to powerful enemies", upTo: true, values: [25], unit: "%" }],
    ["Enemy damage: -39.99% / -60%", { label: "Enemy damage", upTo: false, values: [-39.99, -60], unit: "%" }],
    ["Damage from powerful enemies: up to −30%", { label: "Damage from powerful enemies", upTo: true, values: [-30], unit: "%" }],
    ["Duration: 4s / 6s / 8s", { label: "Duration", upTo: false, values: [4, 6, 8], unit: "s" }],
    ["Explosion range: 11m / 13m", { label: "Explosion range", upTo: false, values: [11, 13], unit: "m" }],
    ["Bolt damage: 30 HP", { label: "Bolt damage", upTo: false, values: [30], unit: "HP" }],
  ])("parses %s", (line, expected) => expect(parseEffectLine(line)).toEqual(expected));
  it.each(["Duration: 4s, RPM: +30%", "Ailment Immunity", "Damage boost +30% / +40% / +50%"])(
    "returns null for %s", (line) => expect(parseEffectLine(line)).toBeNull());
});
describe("parseScalesWith", () => {
  it("finds the scaling attribute", () =>
    expect(parseScalesWith(["Damage to powerful enemies: up to +25%", "The bead's power grows with Faith"])).toBe("Faith"));
  it("returns null without one", () => expect(parseScalesWith([])).toBeNull());
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- src/data/slug.test.ts scripts/data/wikitext.test.ts`. Očekivano: FAIL, jer moduli ne postoje.
- [ ] **Step 3: Napravi `slug.ts`, `schema.ts` i `wikitext.ts`** sa signaturama iz Interfaces.
  - **`toSlug`:** NFKD normalizacija, uklanjanje dijakritike, uklanjanje apostrofa (`'` i `’`), mala slova, svaki niz znakova koji nisu `[a-z0-9]` postaje `-`, rubne crtice se režu. Prazan rezultat baca `Cannot slugify "<name>"`.
  - **`parseEffectLine`:** regex `^([^:]+):\s*(up to\s+)?(.+)$` (bez obzira na velika i mala slova). Vrijednosti se dijele po `/`. Svaki dio mora odgovarati `^([+-]?\d+(?:\.\d+)?)\s*(%|s|m|HP|x)?$`, a prije toga se `−` (U+2212) zamjenjuje s `-`. Svi dijelovi moraju imati istu jedinicu, inače je rezultat `null`.
  - **`parseRequirements`** radi nad `splitLines`. Linija mora odgovarati `^(Flesh|Blood|Mind|Witchery|Arsenal|Faith)\s+(\d+)$`.
- [ ] **Step 4: Pokreni testove.** Isti `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add -A && git commit -m "feat: add slug, wikitext parsers and base data schemas"`

---

### Task 4: Sheme i normalizeri za loadout (oružja, beadovi, arcana, spellovi, magični predmeti, melee)

**Files:**
- Create: `scripts/data/types.ts`, `scripts/data/normalize.ts`
- Modify: `src/data/schema.ts`
- Test: `scripts/data/normalize.test.ts`

**Interfaces:**
- Consumes: sve iz Taska 3.
- Produces:
  - `type CargoRow = Record<string, string | undefined>` (`scripts/data/types.ts`)
  - u `schema.ts` (tipovi preko `z.infer`):
    - `ItemBase`: `{ slug: SlugSchema, name: z.string().min(1), description: z.string(), wikiUrl: z.string().url() }`
    - `RangeSchema = z.enum(["Close","Medium","Long","Demonic"])`
    - `TierSchema = z.enum(["very low","low","average","medium","high","very high"])`
    - `WeaponSchema` = ItemBase + `{ weaponType: string, range: Range, elements: Element[], fireMode: string, damage: number>0, critDamagePct: number≥100, stunPower: Tier|null, stability: Tier|null, mobility: Tier|null, adsRange: number≥0|null, hipfireRange: number≥0|null, rateOfFire: number>0, reloadSpeed: number≥0, magSize: int>0, ammoReserves: int≥0 }`
    - `BeadSchema` = ItemBase + `{ beadType: string, effects: EffectLine[], requirements: Requirement[], scalesWith: Attribute|null }`
    - `ArcanumSchema` = ItemBase + `{ prophecyTypes: string[], effects: EffectLine[], effectsText: string }`
    - `SpellSchema` = ItemBase + `{ kind: "Light"|"Heavy", elements: Element[], charges: int>0, recharge: number≥0 }`
    - `MagicalItemSchema` = ItemBase + `{ kind: "Relic"|"Fetish"|"Ring", element: Element|null }`
    - `MeleeWeaponSchema` = ItemBase + `{ element: Element|null, specialAttack: string, baseDamage: number>0, chargedDamage: number>0, specialDamage: string }`
  - u `normalize.ts`: `normalizeWeapon(row: CargoRow): Weapon`, `normalizeBead(row): Bead`, `normalizeArcanum(row): Arcanum`, `normalizeSpell(row): Spell`, `normalizeMagicalItem(row): MagicalItem`, `normalizeMelee(row): MeleeWeapon`, `wikiUrlFor(page: string): string`

- [ ] **Step 1: Napiši testove koji padaju** (`scripts/data/normalize.test.ts`, s `// @vitest-environment node`). Redovi su stvarni podaci s wikija (0.9.6), samo je `description` zamijenjen.

```ts
import { describe, expect, it } from "vitest";
import { normalizeArcanum, normalizeBead, normalizeMagicalItem, normalizeMelee, normalizeSpell, normalizeWeapon } from "./normalize";
import type { CargoRow } from "./types";

const row = (o: Record<string, string>): CargoRow => ({ page: o.name, description: "Test description.", ...o });
const weapon = (o: Record<string, string>) => row({ element1: "", element2: "", element3: "", ...o });
const ROTWEAVER = weapon({ name: "Rotweaver", rangeCategory: "Close Range Weapon", type: "Machine Pistol", element1: "Earth",
  fireMode: "Auto", damage: "8", criticalDamage: "110", stunPower: "low", adsRange: "11", hipfireRange: "10", rateOfFire: "15.1",
  reloadSpeed: "3.3", stability: "low", mobility: "very high", magSize: "60", ammoReserves: "480" });

describe("normalizeWeapon", () => {
  it("maps a full row", () => expect(normalizeWeapon(ROTWEAVER)).toEqual({
    slug: "rotweaver", name: "Rotweaver", description: "Test description.", wikiUrl: "https://witchfire.wiki.gg/wiki/Rotweaver",
    weaponType: "Machine Pistol", range: "Close", elements: ["Earth"], fireMode: "Auto", damage: 8, critDamagePct: 110,
    stunPower: "low", stability: "low", mobility: "very high", adsRange: 11, hipfireRange: 10, rateOfFire: 15.1,
    reloadSpeed: 3.3, magSize: 60, ammoReserves: 480 }));
  it("collects up to three elements", () =>
    expect(normalizeWeapon({ ...ROTWEAVER, name: "Fatum", page: "Fatum", element1: "Fire", element2: "Water", element3: "Air" }).elements)
      .toEqual(["Fire", "Water", "Air"]));
  it("maps demonic range and normalizes 'Semi Auto'", () => {
    const w = normalizeWeapon({ ...ROTWEAVER, rangeCategory: "Demonic Weapon", fireMode: "Semi Auto" });
    expect([w.range, w.fireMode]).toEqual(["Demonic", "Semi-Auto"]);
  });
  it("names table, item and field on bad numbers", () =>
    expect(() => normalizeWeapon({ ...ROTWEAVER, damage: "" })).toThrow('[Weapons] Rotweaver: field "damage" is not a number: ""'));
});

describe("normalizeBead", () => {
  it("parses effects and requirements", () => expect(normalizeBead(row({ name: "Ailment Power Bead I", type: "Spell Bead",
    description: "Ailment Power: +25%", requirement: "[[Witchery]] 15" }))).toMatchObject({
    slug: "ailment-power-bead-i", beadType: "Spell Bead", description: "Ailment Power: +25%",
    effects: [{ label: "Ailment Power", upTo: false, values: [25], unit: "%" }],
    requirements: [{ attribute: "Witchery", value: 15 }], scalesWith: null }));
  it("handles multi-line 'up to' beads without requirements", () => expect(normalizeBead(row({ name: "Bead of Cain",
    type: "Fallen Preyer Bead", requirement: "",
    description: "Damage to powerful enemies: up to +25%<br>Damage from powerful enemies: up to -30%<br>The bead's power grows with Faith" })))
    .toMatchObject({ requirements: [], scalesWith: "Faith",
      description: "Damage to powerful enemies: up to +25%\nDamage from powerful enemies: up to -30%\nThe bead's power grows with Faith",
      effects: [{ label: "Damage to powerful enemies", upTo: true, values: [25], unit: "%" },
                { label: "Damage from powerful enemies", upTo: true, values: [-30], unit: "%" }] }));
  it("keeps prose-only beads with empty effects", () => expect(normalizeBead(row({ name: "Blessed Hits Bead", type: "Weapon Bead",
    description: "Blessed Aim hits deal 50% more damage", requirement: "[[Arsenal]] 20<br>[[Faith]] 40" })).effects).toEqual([]));
});

describe("other loadout tables", () => {
  it("arcanum", () => expect(normalizeArcanum(row({ name: "Accelerant", prophecyTypes: "Fire Element",
    description: "Burning enemies receive even more damage.", effects: "Damage to burning enemies: +15% / +25%" }))).toMatchObject({
    prophecyTypes: ["Fire Element"], effectsText: "Damage to burning enemies: +15% / +25%",
    effects: [{ label: "Damage to burning enemies", upTo: false, values: [15, 25], unit: "%" }] }));
  it("arcanum prophecy types split on commas", () => {
    expect(normalizeArcanum(row({ name: "X", prophecyTypes: "Health,Variety", effects: "" })).prophecyTypes).toEqual(["Health", "Variety"]);
    expect(normalizeArcanum(row({ name: "Y", prophecyTypes: "", effects: "" })).prophecyTypes).toEqual([]);
  });
  it("spell", () => expect(normalizeSpell(row({ name: "Burning Stake", type: "Heavy Spell", element1: "Fire", element2: "",
    charges: "1", recharge: "60" }))).toMatchObject({ kind: "Heavy", elements: ["Fire"], charges: 1, recharge: 60 }));
  it("magical items", () => {
    expect(normalizeMagicalItem(row({ name: "Painted Tooth", type: "Relic", element: "Fire" }))).toMatchObject({ kind: "Relic", element: "Fire" });
    expect(normalizeMagicalItem(row({ name: "Mandrake", type: "Fetish", element: "" })).element).toBeNull();
  });
  it("melee", () => expect(normalizeMelee(row({ name: "Zweihander", type: "Melee Weapon", element: "Fire", specialAttack: "Hold melee.",
    baseDamage: "20", chargedDamage: "50", specialDamage: "180, 120" }))).toMatchObject({
    element: "Fire", baseDamage: 20, chargedDamage: 50, specialDamage: "180, 120" }));
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- scripts/data/normalize.test.ts`. Očekivano: FAIL, jer modul ne postoji.
- [ ] **Step 3: Dodaj sheme u `schema.ts` i napravi `types.ts` i `normalize.ts`** sa signaturama iz Interfaces. Svaki normalizer na kraju poziva `<Schema>.parse(...)`.
  - Pomoćne funkcije: `field(row, key)` vraća `row[key] ?? ""` (polje koje nedostaje je isto što i prazno), `num(table, row, key)` baca `[<Table>] <name>: field "<key>" is not a number: "<value>"`, `optNum` (prazno → `null`), `elements(...values)`.
  - `wikiUrlFor(page)` vraća `https://witchfire.wiki.gg/wiki/` + `encodeURIComponent(page.replaceAll(" ", "_"))`.
  - Nazivi tablica u porukama: `Weapons`, `Beads`, `Arcana`, `Spells`, `MagicalItems`, `MeleeWeapons`.
  - `description` je uvijek `wikitextToPlain(...)`. Kod beadova se `effects` parsiraju iz linija opisa (`null` se preskače), a `scalesWith` se čita iz istih linija.
- [ ] **Step 4: Pokreni testove.** Isti `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add -A && git commit -m "feat: add loadout schemas and wiki row normalizers"`

---

### Task 5: Sheme i normalizeri za svijet igre (neprijatelji, incense, prophecies, omens)

**Files:**
- Modify: `src/data/schema.ts`, `scripts/data/normalize.ts`
- Test: `scripts/data/normalize-world.test.ts`

**Interfaces:**
- Consumes: `ItemBase`, `CargoRow`, pomoćne funkcije iz Taska 4.
- Produces:
  - `RankSchema = z.enum(["Minor","Major","Faithful","Familiar","Other"])`
  - `ResistancesSchema = z.object({ physical, fire, earth, water, air, stun, burn, decay, freeze, shock, stagger })`, gdje je svako polje `z.number().optional()`
  - `EnemySchema` = ItemBase + `{ rank: Rank, rankLabel: string, gnosis: int 0–7, health: number>0, damage: string, variants: ("Elite"|"Ascended")[], resistances: Resistances, exhaustThreshold: string, stunThreshold: number|null }`
  - `IncenseSchema` = ItemBase + `{ ingredients: { name: string.min(1), amount: int>0|null }[] }`
  - `ProphecySchema` = ItemBase + `{ omen: string.min(1), arcanaType: string }`
  - `OmenSchema` = ItemBase (`description` je efekt)
  - funkcije `normalizeEnemy`, `normalizeIncense`, `normalizeProphecy`, `normalizeOmen`, sve `(row: CargoRow) => T`

- [ ] **Step 1: Napiši testove koji padaju** (`scripts/data/normalize-world.test.ts`, `// @vitest-environment node`):

```ts
import { describe, expect, it } from "vitest";
import { normalizeEnemy, normalizeIncense, normalizeOmen, normalizeProphecy } from "./normalize";
import type { CargoRow } from "./types";

const row = (o: Record<string, string>): CargoRow => ({ page: o.name, description: "", ...o });

describe("normalizeEnemy", () => {
  it("maps ranks, resistances (incl. negative) and thresholds", () => expect(normalizeEnemy(row({ name: "Anointer",
    rank: "Faithful", gnosis: "3", health: "2600", damage: "4 - 35", variants: "", physicalResistance: "35", fireResistance: "75",
    airResistance: "35", decayResistance: "-100", freezeResistance: "50", staggerResistance: "80", earthResistance: "",
    exhaustThreshold: "60 / 90", stunThreshold: "100" }))).toMatchObject({
    slug: "anointer", rank: "Faithful", rankLabel: "Faithful", gnosis: 3, health: 2600, damage: "4 - 35", variants: [],
    resistances: { physical: 35, fire: 75, air: 35, decay: -100, freeze: 50, stagger: 80 },
    exhaustThreshold: "60 / 90", stunThreshold: 100 }));
  it("parses variants", () => {
    expect(normalizeEnemy(row({ name: "Husk", rank: "Minor", gnosis: "0", health: "100", variants: "Elite", stunThreshold: "100" })).variants).toEqual(["Elite"]);
    expect(normalizeEnemy(row({ name: "Z", rank: "Minor", gnosis: "0", health: "80", variants: "Elite / Ascended", stunThreshold: "" })))
      .toMatchObject({ variants: ["Elite", "Ascended"], stunThreshold: null });
  });
  it("keeps unknown ranks as Other with the raw label", () => expect(normalizeEnemy(row({ name: "Bonsaire, The Illuminated",
    rank: "Bonsaire", gnosis: "0", health: "1600", stunThreshold: "100" }))).toMatchObject({
    slug: "bonsaire-the-illuminated", rank: "Other", rankLabel: "Bonsaire" }));
});

describe("normalizeIncense / Prophecy / Omen", () => {
  it("incense skips empty ingredient names and keeps missing amounts as null", () => {
    expect(normalizeIncense(row({ name: "Restoration Incense", type: "Recipe", ingredient1: "Angelica", amount1: "",
      ingredient2: "", amount2: "2" })).ingredients).toEqual([{ name: "Angelica", amount: null }]);
    expect(normalizeIncense(row({ name: "Bloodthirst Incense", type: "Recipe", ingredient1: "Eryngium", amount1: "3",
      ingredient2: "Maiden's Hair", amount2: "2" })).ingredients).toEqual([{ name: "Eryngium", amount: 3 }, { name: "Maiden's Hair", amount: 2 }]);
  });
  it("prophecy", () => expect(normalizeProphecy(row({ name: "Prophecy of Air", description: "x",
    omenName: "Omen of the Indifferent Cosmos", arcanaType: "Air Element" }))).toMatchObject({
    slug: "prophecy-of-air", omen: "Omen of the Indifferent Cosmos", arcanaType: "Air Element" }));
  it("omen from a template page links to the Prophecies page", () => expect(normalizeOmen({ page: "Template:CargoDeclare/Omens",
    name: "Omen of Rot", effect: "Unveils three Arcana instead of two." })).toMatchObject({
    slug: "omen-of-rot", description: "Unveils three Arcana instead of two.", wikiUrl: "https://witchfire.wiki.gg/wiki/Prophecies" }));
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- scripts/data/normalize-world.test.ts`. Očekivano: FAIL, jer funkcije ne postoje.
- [ ] **Step 3: Implementiraj sheme i normalizere** sa signaturama iz Interfaces.
  - Polja otpornosti prevode se po imenu: `physicalResistance` → `physical`, `fireResistance` → `fire`, i tako dalje do `staggerResistance`. Prazna polja se izostavljaju.
  - Kod omena: ako `page` počinje s `Template:`, `wikiUrl` je `https://witchfire.wiki.gg/wiki/Prophecies`.
  - Nazivi tablica u porukama o greškama: `Enemy`, `Alchemy`, `Prophecies`, `Omens`.
- [ ] **Step 4: Pokreni testove.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add -A && git commit -m "feat: add enemy, incense, prophecy and omen normalizers"`

---

### Task 6: Cargo klijent, izvještaj razlika, CLI i podaci za 0.9.6

**Files:**
- Create: `scripts/data/tables.ts`, `scripts/data/cargo.ts`, `scripts/data/diff.ts`, `scripts/data/fetch-wiki.ts`, `src/data/LICENSE-DATA.md`
- Modify: `src/data/schema.ts` (`COLLECTION_KEYS`, `DataMetaSchema`), `README.md` (odjeljak Data)
- Generated: `src/data/0.9.6/{weapons,beads,arcana,spells,magical-items,melee,enemies,incense,prophecies,omens,meta}.json`
- Test: `scripts/data/cargo.test.ts`, `scripts/data/diff.test.ts`, `scripts/data/fetch-wiki.test.ts`

**Interfaces:**
- Consumes: svi normalizeri (Task 4 i 5).
- Produces:
  - `COLLECTION_KEYS = ["weapons","beads","arcana","spells","magicalItems","melee","enemies","incense","prophecies","omens"] as const` i `type CollectionKey`
  - `DataMetaSchema = z.object({ gameVersion: z.string().regex(/^\d+\.\d+\.\d+$/), source: z.literal("wiki"), wikiBase: z.string().url(), fetchedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), counts: z.record(z.string(), z.number().int().nonnegative()) })`
  - `tables.ts`: `TABLES: readonly TableSpec[]`, gdje je `TableSpec = { key: CollectionKey; table: string; file: string; fields: readonly string[]; normalize: (row: CargoRow) => { slug: string } }`
  - `cargo.ts`: `USER_AGENT = "BuildfirePlanner/0.1 (fan-made build calculator)"` i `fetchCargoTable(table: string, fields: readonly string[], opts?: { fetchImpl?: typeof fetch; pageSize?: number }): Promise<CargoRow[]>`
  - `diff.ts`: `type DataSet = Partial<Record<CollectionKey, { slug: string }[]>>`, `diffDataSets(prev: DataSet, next: DataSet): DataDiff` (gdje je `DataDiff = Partial<Record<CollectionKey, { added: string[]; removed: string[]; changed: { slug: string; fields: string[] }[] }>>`) i `formatDiff(diff: DataDiff): string`
  - `fetch-wiki.ts`: `parseArgs(argv: string[]): { gameVersion: string }` i `run(opts: { gameVersion: string; dataDir: string; fetchImpl?: typeof fetch }): Promise<void>`

- [ ] **Step 1: Napiši testove koji padaju** (sva tri s `// @vitest-environment node`).

`scripts/data/cargo.test.ts`:
```ts
import { describe, expect, it, vi } from "vitest";
import { USER_AGENT, fetchCargoTable } from "./cargo";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const page = (...names: string[]) => json({ cargoquery: names.map((name) => ({ title: { page: name, name } })) });

describe("fetchCargoTable", () => {
  it("requests one page with limit, offset and User-Agent", async () => {
    const fetchImpl = vi.fn(async () => page("A"));
    expect(await fetchCargoTable("Weapons", ["_pageName=page", "name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .toEqual([{ page: "A", name: "A" }]);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("tables=Weapons"); expect(url).toContain("limit=500"); expect(url).toContain("offset=0");
    expect(new Headers(init.headers).get("User-Agent")).toBe(USER_AGENT);
  });
  it("pages while a full page comes back", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(page("A", "B")).mockResolvedValueOnce(page("C"));
    const rows = await fetchCargoTable("Beads", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch, pageSize: 2 });
    expect(rows.map((r) => r.name)).toEqual(["A", "B", "C"]);
    expect(String(fetchImpl.mock.calls[1]?.[0])).toContain("offset=2");
  });
  it("throws on API errors", async () => {
    const fetchImpl = vi.fn(async () => json({ error: { info: "Table X not found" } }));
    await expect(fetchCargoTable("Weapons", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toThrow("Cargo Weapons: Table X not found");
  });
  it("throws on HTTP errors", async () => {
    const fetchImpl = vi.fn(async () => json({}, 503));
    await expect(fetchCargoTable("Weapons", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toThrow("Cargo Weapons: HTTP 503");
  });
});
```

`scripts/data/diff.test.ts`:
```ts
import { expect, it } from "vitest";
import { diffDataSets, formatDiff } from "./diff";

it("reports added, removed and changed items", () => {
  const diff = diffDataSets(
    { weapons: [{ slug: "midas", damage: 11 } as never, { slug: "echo", damage: 95 } as never] },
    { weapons: [{ slug: "midas", damage: 10 } as never, { slug: "oracle", damage: 160 } as never] });
  expect(diff.weapons).toEqual({ added: ["oracle"], removed: ["echo"], changed: [{ slug: "midas", fields: ["damage"] }] });
  const text = formatDiff(diff);
  expect(text).toContain("weapons: +1 −1 ~1");
  expect(text).toContain("~ midas: damage");
});
it("treats a collection missing before as all added", () =>
  expect(diffDataSets({}, { beads: [{ slug: "a" }] }).beads).toEqual({ added: ["a"], removed: [], changed: [] }));
```

`scripts/data/fetch-wiki.test.ts`:
```ts
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { parseArgs, run } from "./fetch-wiki";

it("reads the game version", () => expect(parseArgs(["--game-version", "0.9.6"])).toEqual({ gameVersion: "0.9.6" }));
it.each([[[]], [["--game-version", "latest"]]])("rejects %j", (argv) =>
  expect(() => parseArgs(argv)).toThrow("Usage: npm run data:fetch -- --game-version <x.y.z>"));

// Lažni API: tablica iz URL-a → redovi; ostale tablice su prazne.
const fakeApi = (byTable: Record<string, Record<string, string>[]>) =>
  vi.fn(async (url: string) => {
    const table = new URL(url).searchParams.get("tables") ?? "";
    return new Response(JSON.stringify({ cargoquery: (byTable[table] ?? []).map((title) => ({ title })) }));
  }) as unknown as typeof fetch;

it("writes nothing when any table fails", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bf-"));
  await expect(run({ gameVersion: "9.9.9", dataDir: dir,
    fetchImpl: fakeApi({ Weapons: [{ page: "Bad", name: "Bad", damage: "" }] }) })).rejects.toThrow("[Weapons] Bad");
  expect(existsSync(join(dir, "9.9.9"))).toBe(false);
});
it("rejects duplicate slugs", async () => {
  const bead = { page: "X", name: "X", type: "Stat Bead", description: "Health: +10%", requirement: "" };
  await expect(run({ gameVersion: "9.9.9", dataDir: mkdtempSync(join(tmpdir(), "bf-")),
    fetchImpl: fakeApi({ Beads: [bead, bead] }) })).rejects.toThrow('Duplicate slug "x" in beads');
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- scripts/data`. Očekivano: novi testovi padaju, jer moduli ne postoje.
- [ ] **Step 3: Implementiraj `tables.ts`, `cargo.ts`, `diff.ts` i `fetch-wiki.ts`** sa signaturama iz Interfaces.
  - **`tables.ts`:** polja po tablici, svaka lista počinje s `_pageName=page`:

| key | table | file | fields (nakon `_pageName=page`) |
|---|---|---|---|
| weapons | Weapons | weapons.json | name, description, rangeCategory, type, element1, element2, element3, fireMode, damage, criticalDamage, stunPower, adsRange, hipfireRange, rateOfFire, reloadSpeed, stability, mobility, magSize, ammoReserves |
| beads | Beads | beads.json | name, type, description, requirement |
| arcana | Arcana | arcana.json | name, prophecyTypes, description, effects |
| spells | Spells | spells.json | name, description, type, element1, element2, charges, recharge |
| magicalItems | MagicalItems | magical-items.json | name, description, type, element |
| melee | MeleeWeapons | melee.json | name, description, specialAttack, type, element, baseDamage, chargedDamage, specialDamage |
| enemies | Enemy | enemies.json | name, description, rank, gnosis, health, damage, variants, physicalResistance, fireResistance, earthResistance, waterResistance, airResistance, stunResistance, burnResistance, decayResistance, freezeResistance, shockResistance, staggerResistance, exhaustThreshold, stunThreshold |
| incense | Alchemy | incense.json | name, description, type, ingredient1, amount1, ingredient2, amount2 |
| prophecies | Prophecies | prophecies.json | name, description, omenName, arcanaType |
| omens | Omens | omens.json | name, effect |

  - **`cargo.ts`:** GET na `https://witchfire.wiki.gg/api.php`, s parametrima `action=cargoquery`, `format=json`, `tables`, `fields` (spojeni zarezom), `limit` i `offset`, preko `URLSearchParams`. Poziv je `fetchImpl(urlString, { headers: { "User-Agent": USER_AGENT } })`, a URL se predaje kao string. Iz odgovora uzima `cargoquery[].title`.
  - **`diff.ts`:** polja se uspoređuju preko `JSON.stringify` po ključu najviše razine. `formatDiff` za svaku kolekciju piše red `<key>: +A −R ~C`, a ispod redove `  + slug`, `  − slug` i `  ~ slug: polje, polje`.
  - **`fetch-wiki.ts`, funkcija `run`:**
    1. Za svaku tablicu iz `TABLES` dohvati redove i normaliziraj ih. Redovi se sortiraju po slugu.
    2. Dupli slug baca `Duplicate slug "<slug>" in <key>`.
    3. Tek kad **sve** tablice prođu, zapiši datoteke u `<dataDir>/<gameVersion>/`: JSON s uvlakom od 2 razmaka, s novim redom na kraju, te `meta.json` validiran s `DataMetaSchema` (`fetchedAt` je današnji datum, `counts` po ključu). Ako mapa već postoji, generirane datoteke se prepisuju, a postojeća podmapa `curated/` ostaje netaknuta.
    4. Usporedi s najvećom ranijom verzijom u `dataDir` (mape oblika `x.y.z`, semver usporedba) i ispiši `formatDiff`. Ako ranije verzije nema, ispiši `No previous data version to compare.`
    5. Na kraju ispiši broj predmeta po kolekciji.

    Glavni dio se pokreće samo kad se datoteka izvršava izravno, provjerom `import.meta.url === pathToFileURL(process.argv[1]!).href`. Tada je `dataDir` putanja `src/data` od korijena projekta.
- [ ] **Step 4: Pokreni testove.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Generiraj podatke.** `npm run data:fetch -- --game-version 0.9.6`. Očekivano je da skripta uspješno završi s porukom `No previous data version to compare.` Brojevi na dan pisanja plana bili su: weapons 30, beads 55, arcana 121, spells 19, magicalItems 26, melee 6, enemies 62, incense 18, prophecies 18, omens 11. Ako se wiki u međuvremenu promijenio, brojevi mogu biti drugačiji, ali skripta ne smije pasti. Ako padne na validaciji, poruka navodi tablicu, predmet i polje. Tada popravi normalizer i dodaj test s tim redom, ne podatke ručno.
- [ ] **Step 6: Licenca podataka i README.**
  - `src/data/LICENSE-DATA.md` navodi da su datoteke u `src/data/<version>/`, uključujući `curated/`, izvedene s Witchfire Wikija (`https://witchfire.wiki.gg`), pretvorene u JSON i licencirane pod CC BY-SA 4.0 (link na licencu).
  - U `README.md` dodaj odjeljak `## Data` s naredbom `npm run data:fetch -- --game-version <x.y.z>` i napomenom da se izvještaj razlika pregleda prije commita.
- [ ] **Step 7: Commitaj.** `git add -A && git commit -m "feat: add wiki data pipeline and 0.9.6 data snapshot"`

---

### Task 7: Kurirani Gnosis i Torment podaci te tipizirani loader

**Files:**
- Create: `src/data/0.9.6/curated/gnosis.json`, `src/data/0.9.6/curated/torments.json`, `src/data/index.ts`
- Modify: `src/data/schema.ts`
- Test: `src/data/index.test.ts`

**Interfaces:**
- Consumes: sve sheme, `COLLECTION_KEYS`, generirani JSON (Task 6).
- Produces:
  - `GnosisLevelSchema = z.object({ level: int 0–7, numeral: z.enum(["0","I","II","III","IV","V","VI","VII"]), rosarySlots: int 1–5, prophecySlots: int 0–7, unlocks: z.array(z.string().min(1)), notes: z.string().optional() })`
  - `TormentModifierKeySchema = z.enum(["rangedDamageUp","rangeRuleClose","rangeRuleFar","critOnly","noCrits","noStun","noAmmoDrops","healthUp","healthDown","freezePowerUp","decayPowerUp","burnPowerUp","shockPowerUp"])`
  - `TormentModifierSchema = z.object({ text: string.min(1), hook: z.enum(["in-math","assumed","not-in-math"]), key: TormentModifierKey.nullable() })`, s `refine`: `key === null` ⇔ `hook === "not-in-math"`
  - `TormentSchema = z.object({ id: z.enum(["i","ii","iii","iv","v","vi","vii","viii","alpha"]), name: string, gnosis: int 5–7, regions: string[] (min 1), firstReward: string|null, modifiers: TormentModifier[], randomModifierCount: int ≥ 0, tips: string[] })`
  - `GameDataSchema = z.object({ meta: DataMeta, weapons, beads, arcana, spells, magicalItems, melee, enemies, incense, prophecies, omens, gnosis: z.array(GnosisLevelSchema).length(8), torments: z.array(TormentSchema).length(9) })`
  - tip `GameData`
  - `gameData: GameData` (`src/data/index.ts`): statički importa JSON za `CURRENT_GAME_VERSION` i parsira ga s `GameDataSchema`

- [ ] **Step 1: Napiši testove koji padaju** (`src/data/index.test.ts`):

```ts
import { describe, expect, it } from "vitest";
import { gameData } from "./index";
import { COLLECTION_KEYS, TormentModifierSchema } from "./schema";

describe("gameData", () => {
  it("matches meta counts", () => {
    for (const key of COLLECTION_KEYS) expect(gameData[key].length, key).toBe(gameData.meta.counts[key]);
  });
  it("has unique slugs per collection", () => {
    for (const key of COLLECTION_KEYS) {
      const slugs = gameData[key].map((i) => i.slug);
      expect(new Set(slugs).size, key).toBe(slugs.length);
    }
  });
  it("has Gnosis 0..VII with sane slot counts", () => {
    const g = gameData.gnosis;
    expect(g.map((l) => l.level)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(g[0]!.rosarySlots).toBe(1);
    g.slice(1).forEach((l, i) => expect(l.rosarySlots).toBeGreaterThanOrEqual(g[i]!.rosarySlots));
    expect(g.map((l) => l.prophecySlots)).toEqual([0, 0, 0, 0, 3, 5, 7, 7]);
  });
  it("has all Torments with the right Gnosis and hooks", () => {
    const t = gameData.torments;
    expect(t.map((x) => x.id)).toEqual(["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "alpha"]);
    expect(t.map((x) => x.gnosis)).toEqual([5, 5, 5, 5, 5, 6, 7, 7, 5]);
    expect(t[3]!.modifiers).toContainEqual({ text: "Only Critical Hits inflict damage", hook: "in-math", key: "critOnly" });
    expect(t[8]).toMatchObject({ modifiers: [], randomModifierCount: 3 });
  });
  it("rejects in-math modifiers without a key", () =>
    expect(TormentModifierSchema.safeParse({ text: "x", hook: "in-math", key: null }).success).toBe(false));
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- src/data/index.test.ts`. Očekivano: FAIL, jer `./index` ne postoji.
- [ ] **Step 3: Napiši `torments.json`** točno po ovoj tablici. `name` je `Torment <rimski broj>`, odnosno `Torment Alpha`. Svi Tormenti osim Alphe imaju `randomModifierCount: 0`.

| id | gnosis | regions | firstReward | modifiers: tekst → hook / key | tips |
|---|---|---|---|---|---|
| i | 5 | Scarlet Coast | Quickdraw Bead | All ranged non-spell attacks deal increased damage → assumed / rangedDamageUp | Close-range weapons can make enemies switch from ranged to melee attacks. |
| ii | 5 | Scarlet Coast, Velmorne | Buckler | All melee attacks deal increased damage → not-in-math; Minimap is disabled → not-in-math | The map still works while the minimap is off. · Melee damage is dangerous; a close-range shotgun-type weapon helps. |
| iii | 5 | Irongate Castle, Velmorne | Adrenaline Bead | All ranged non-spell attacks deal increased damage → assumed / rangedDamageUp; Melee attacks and spells regenerate much slower → not-in-math; Firearms deal normal damage only to close enemies → assumed / rangeRuleClose | Fatum and Rotweaver are very effective. · Yew is suggested. |
| iv | 5 | Irongate Castle, Witch Mountain | Biting Tongue | Killed enemies explode with three homing Decay bombs → not-in-math; A magical storm randomly applies Shock to everyone → not-in-math; Only Critical Hits inflict damage → in-math / critOnly; Firearms deal normal damage only to distant enemies → assumed / rangeRuleFar | Ailment Immunity Bead cancels the storm and the Decay bombs. · Blessed Aim works with the crit-only rule. · Protective Devices are not affected by Torment modifiers. |
| v | 5 | Velmorne | Static Ring | Freeze power is greatly increased. All enemy attacks apply Freeze → assumed / freezePowerUp; Decay power is greatly increased. All enemy attacks apply Decay → assumed / decayPowerUp; All combat areas are maximum danger tier → not-in-math; Increased number of Elite or Ascended enemies → not-in-math | Ailment Immunity Bead cancels the first two modifiers. · All-Seeing Eye and Rotweaver (Decay) and Fatum (Freeze) are good for clearing. · Yew is suggested. |
| vi | 6 | Irongate Castle, Velmorne | Tribunal | Killed enemies explode → not-in-math; Everyone has less health → assumed / healthDown; Enemies cannot be knocked back or stunned → in-math / noStun; Weapons cannot deal Critical Hits → in-math / noCrits | Stay at medium to far range. · Hangfire and Ricochet are suggested; Echo, Angelus, Freeze and Yew are also mentioned. |
| vii | 7 | Velmorne, Marshland | Winter Nail | Burn power is greatly increased. All enemy attacks apply Burn → assumed / burnPowerUp; Everyone has more health → assumed / healthUp; Every ten kills, a random enemy spawns nearby → not-in-math; The witch's magic periodically heals enemies → not-in-math; No ammo chests or drops from enemies → in-math / noAmmoDrops | Ammo Preservation Bead with Ammo Reserves Bead I helps. · Burst damage is preferred. · Burning Stake, Torch Turrets and Standard and Demonic Ammo Packs help. |
| viii | 7 | Scarlet Coast, Marshland | Heart Eater | Shock power is greatly increased. All enemy attacks apply Shock → assumed / shockPowerUp; Bleed slowly while below full health → not-in-math; All combat areas are maximum danger tier → not-in-math | Painful Recharge with Conjurer Incense gives healing via bleed. · Bloodthirst Incense helps with a small-magazine weapon. · Ailment Immunity Bead removes the first modifier's downside. |
| alpha | 5 | Irongate Castle, Velmorne, Witch Mountain | null | (prazno), `randomModifierCount: 3` | (prazno) |

  Izvor je https://witchfire.wiki.gg/wiki/Torments. Tekstovi modifikatora su doslovni, a savjeti skraćeni.
- [ ] **Step 4: Napiši `gnosis.json`.** Polazne vrijednosti (`level`, `numeral`, `rosarySlots`, `prophecySlots`):

| level | numeral | rosarySlots | prophecySlots |
|---|---|---|---|
| 0 | 0 | 1 | 0 |
| 1 | I | 2 | 0 |
| 2 | II | 3 | 0 |
| 3 | III | 4 | 0 |
| 4 | IV | 4 | 3 |
| 5 | V | 5 | 5 |
| 6 | VI | 5 | 7 |
| 7 | VII | 5 | 7 |

  Poznati `unlocks`:
  - I: `Soul Sigils`, `Island of the Damned Witch Vault`
  - III: `Profane Study (with the Profane Study Key)`, `World Corruption`
  - IV: `Prophecy rows 1, 4 and 7`
  - V: `Prophecy rows 2 and 5`, `Torments I–V and Alpha`
  - VI: `Prophecy rows 3 and 6`, `Torment VI`
  - VII: `Torments VII and VIII`

  Pročitaj https://witchfire.wiki.gg/wiki/Gnosis i https://witchfire.wiki.gg/wiki/Rosary i dopuni `unlocks` kratkim stavkama (regije, predmeti), najviše 6 po razini. Stranica Gnosis spominje dodatne rosary slotove na V i VI, što je u sukobu s najviše 5 slotova na stranici Rosary (spec §6.8). Zadrži vrijednosti iz tablice i na razinama V i VI upiši `notes: "Wiki pages disagree on rosary slots at this level; see assumption A-ROSARY-SLOTS."`
- [ ] **Step 5: Dodaj sheme i `index.ts`** sa signaturama iz Interfaces. `index.ts` importa sve JSON datoteke iz `./0.9.6/` i `./0.9.6/curated/`, a `gameData` exporta kao rezultat `GameDataSchema.parse({...})`.
- [ ] **Step 6: Pokreni testove.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 7: Commitaj.** `git add -A && git commit -m "feat: add curated Gnosis and Torment data and typed game data loader"`

---

### Task 8: Logika Libraryja (kategorije, pretraga, sortiranje)

**Files:**
- Create: `src/features/library/categories.ts`, `src/features/library/search.ts`
- Test: `src/features/library/search.test.ts`

**Interfaces:**
- Consumes: tipovi `Weapon` i `Element`.
- Produces:
  - `type LibraryCategoryKey = "weapons"|"spells"|"beads"|"arcana"|"items"|"melee"|"incense"|"prophecies"|"enemies"|"gnosis"`
  - `LIBRARY_CATEGORIES: readonly { key: LibraryCategoryKey; label: string }[]`, točno ovim redom: Weapons, Spells, Beads, Arcana, Magical Items, Melee, Incense, Prophecies, Enemies, Gnosis
  - `isLibraryCategory(value: string | undefined): value is LibraryCategoryKey`
  - `normalizeForSearch(s: string): string`
  - `matchesQuery(item: { name: string; description: string }, query: string): boolean`
  - `filterItems<T extends { name: string; description: string }>(items: readonly T[], query: string, predicate?: (item: T) => boolean): T[]`
  - `hasElement(item: { elements?: readonly Element[]; element?: Element | null }, el: Element): boolean`
  - `type WeaponSortKey = "name"|"damage"|"critDamagePct"|"rateOfFire"|"reloadSpeed"|"magSize"|"ammoReserves"`
  - `sortWeapons(weapons: readonly Weapon[], key: WeaponSortKey, dir: "asc" | "desc"): Weapon[]`

- [ ] **Step 1: Napiši testove koji padaju** (`src/features/library/search.test.ts`):

```ts
import { describe, expect, it } from "vitest";
import type { Weapon } from "../../data/schema";
import { isLibraryCategory } from "./categories";
import { filterItems, hasElement, matchesQuery, sortWeapons } from "./search";

const eye = { name: "All-Seeing Eye", description: "Bolt action rifle." };
describe("matchesQuery", () => {
  it.each(["all seeing", "ALL-SEEING", "eye all", "", "(", "[", "  bolt  "])("matches %j", (q) => expect(matchesQuery(eye, q)).toBe(true));
  it("fails when a token is missing", () => expect(matchesQuery(eye, "seeing shotgun")).toBe(false));
  it("ignores diacritics", () => expect(matchesQuery({ name: "Zweihander", description: "" }, "zweihänder")).toBe(true));
});
it("filterItems applies query and predicate", () =>
  expect(filterItems([eye, { name: "Echo", description: "Shotgun." }], "", (i) => i.name.startsWith("E")).map((i) => i.name)).toEqual(["Echo"]));
it("hasElement works for lists and single elements", () => {
  expect(hasElement({ elements: ["Fire", "Air"] }, "Air")).toBe(true);
  expect(hasElement({ element: null }, "Fire")).toBe(false);
});
it("sortWeapons sorts without mutating; ties by name", () => {
  const w = (name: string, damage: number) => ({ name, damage }) as Weapon;
  const input = [w("Rotweaver", 8), w("Vulture", 200), w("Hypnosis", 40), w("Amber", 40)];
  expect(sortWeapons(input, "damage", "desc").map((x) => x.name)).toEqual(["Vulture", "Amber", "Hypnosis", "Rotweaver"]);
  expect(input[0]!.name).toBe("Rotweaver");
});
it("isLibraryCategory", () => {
  expect(isLibraryCategory("weapons")).toBe(true);
  expect(isLibraryCategory("foo")).toBe(false);
  expect(isLibraryCategory(undefined)).toBe(false);
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- src/features/library/search.test.ts`. Očekivano: FAIL, jer moduli ne postoje.
- [ ] **Step 3: Implementiraj.**
  - `normalizeForSearch`: NFKD, uklanjanje dijakritike, mala slova, svaki niz ne-alfanumeričkih znakova postaje razmak, trim.
  - `matchesQuery`: svaki token upita mora biti podniz normaliziranog teksta `name + " " + description`. Upit bez tokena uvijek prolazi.
  - `sortWeapons` vraća novi niz. Kod izjednačenja odlučuje `name` uzlazno, u oba smjera.
- [ ] **Step 4: Pokreni testove.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add -A && git commit -m "feat: add library categories, search and weapon sorting"`

---

### Task 9: Stranica Library

**Files:**
- Create: `src/features/library/LibraryPage.tsx`, `src/features/library/LibraryPage.module.css`, `src/features/library/ItemCard.tsx`, `src/features/library/WeaponTable.tsx`, `src/features/library/GnosisTable.tsx`
- Modify: `src/app/AppRoutes.tsx` (ruta `library/:category` → `LibraryPage`)
- Test: `src/features/library/LibraryPage.test.tsx`

**Interfaces:**
- Consumes: `gameData` (Task 7) i sve iz Taska 8.
- Produces: `LibraryPage()`, koja čita `:category` iz `useParams`.

- [ ] **Step 1: Napiši testove koji padaju** (`src/features/library/LibraryPage.test.tsx`):

```tsx
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData } from "../../data";

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>);
const bodyRows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("LibraryPage", () => {
  it("lists every weapon and sorts by damage", async () => {
    renderAt("/library/weapons");
    expect(bodyRows()).toHaveLength(gameData.weapons.length);
    await userEvent.click(screen.getByRole("button", { name: "Damage" }));
    await userEvent.click(screen.getByRole("button", { name: "Damage" })); // drugi klik: silazno
    const top = [...gameData.weapons].sort((a, b) => b.damage - a.damage || a.name.localeCompare(b.name))[0]!;
    expect(bodyRows()[0]).toHaveTextContent(top.name);
  });
  it("filters weapons by search and range", async () => {
    renderAt("/library/weapons");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Range" }), "Demonic");
    expect(bodyRows()).toHaveLength(gameData.weapons.filter((w) => w.range === "Demonic").length);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search" }), "vulture");
    expect(bodyRows()).toHaveLength(1);
  });
  it("shows bead requirements", () => {
    renderAt("/library/beads");
    const card = screen.getByRole("article", { name: "Ailment Power Bead I" });
    expect(card).toHaveTextContent("Requires Witchery 15");
  });
  it("shows the Gnosis table", () => {
    renderAt("/library/gnosis");
    expect(bodyRows()).toHaveLength(8);
  });
  it("says when nothing matches", async () => {
    renderAt("/library/arcana");
    await userEvent.type(screen.getByRole("searchbox", { name: "Search" }), "zzzz");
    expect(screen.getByText("No matches.")).toBeInTheDocument();
  });
  it("handles unknown categories", () => {
    renderAt("/library/foo");
    expect(screen.getByText("Unknown category.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Weapons" })).toHaveAttribute("href", "/library/weapons");
  });
});
```

- [ ] **Step 2: Pokreni testove.** `npm test -- src/features/library/LibraryPage.test.tsx`. Očekivano: FAIL, jer `LibraryPage` ne postoji.
- [ ] **Step 3: Napravi komponente.**
  - **Zajednički dio stranice:**
    - naslov `<h1>Library</h1>`
    - red kartica kategorija (NavLink na `/library/<key>`, aktivna zlatna)
    - `<input type="search" aria-label="Search">`
    - tekst `N items`, odnosno `No matches.` kad je rezultat prazan
  - **Facet selecti** (`<select aria-label="...">`, prva opcija je `All`):
    - weapons: `Range` (Close, Medium, Long, Demonic) i `Element` (Fire, Earth, Water, Air)
    - spells: `Kind` (Light, Heavy) i `Element`
    - items: `Kind` (Relic, Fetish, Ring) i `Element`
    - beads: `Type` (različite vrijednosti `beadType`, sortirane)
  - **WeaponTable:** stupci Name, Type, Range, Elements, Damage, Crit %, Fire rate, Reload, Mag, Reserves. Zaglavlja stupaca s brojkama i stupca Name su `<button>`. Klik na isti stupac mijenja smjer sortiranja, a prvi klik je uzlazni. Zadano sortiranje je po imenu uzlazno. Brojke imaju klasu `num`. Ispod tablice je napomena `Values as listed on the Witchfire Wiki.`
  - **ItemCard:** `<article aria-labelledby>`, gdje je ime u `<h2>`.
    - Ispod imena je red s vrstom (beadType, kind, rankLabel) i elementima kao obojenim točkama, uz ime elementa u tekstu.
    - Zatim idu linije opisa (`description.split("\n")`). Kod arcana se dodaju linije `effectsText`.
    - Uvjeti su u obliku `Requires Witchery 15` (više uvjeta spojeno s ` · `).
    - Kod neprijatelja: `Gnosis N · Health N · Damage X` i otpornosti u obliku `Physical 35% · Fire 75%`.
    - Kod incensea: sastojci.
    - Kod prophecies: `Omen: …`.
    - Na kraju je link `Wiki ↗` (`target="_blank" rel="noreferrer noopener"`).
  - **GnosisTable:** stupci Level, Rosary slots, Prophecy slots, Unlocks (stavke spojene s ` · `).
  - **Izgled:** paneli `--panel`, linije `--line`, labele s klasom `label`, kao na skicama.
- [ ] **Step 4: Pokreni testove.** `npm test` → PASS (svi). `npm run typecheck` → bez grešaka. `npm run build` → uspješan.
- [ ] **Step 5: Provjeri ručno.** `npm run dev` pa otvori `http://localhost:5173/#/library/weapons`, zatim `#/library/beads` i `#/library/gnosis`. Tablica se mora sortirati, filteri raditi, tekst biti u EB Garamondu, a naglasci zlatni.
- [ ] **Step 6: Commitaj.** `git add -A && git commit -m "feat: add Library page with search, filters, weapon table and Gnosis table"`

---

## Završna provjera faze 1

- [ ] `npm test` → svi testovi prolaze.
- [ ] `npm run typecheck` → bez grešaka.
- [ ] `npm run build` → uspješan.
- [ ] `git status` → čisto. `git log --oneline` → 9 commitova taskova.

Sljedeći plan (faza 2, engine) piše se nakon ove faze. Oslanja se na stvarne tipove iz `src/data/schema.ts`.
