# Buildfire, faza 5b: Guide — plan izvedbe

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tab „Guide“ (`#/guide`) s brzim početkom na engleskom. Svaki korak ima izrez snimke sa zlatnim brojevima i popis ispod, a sve snimke nastaju jednom naredbom, `npm run guide:shots`. Prazan planer dobiva poveznicu „New here? Read the guide“.

**Architecture:**
- Stranica je React ruta, kao `#/math`.
- Slike i položaji brojeva dolaze iz `src/features/guide/shots.json` i `src/features/guide/shots/*.webp`.
- Te datoteke piše skripta pod `tsx`-om. Ona vozi headless Edge preko CDP-a nad vlastitim previewom i računa izreze i brojeve iz položaja elemenata na stranici.
- Opis snimki (`manifest.ts`) zajednički je ugovor stranice i skripte.

**Tech Stack:** React 19, react-router 8 (HashRouter), TypeScript 7, Vite 8, Vitest 5 + jsdom + Testing Library, zod 4, tsx, Node 26 (`fetch`, `WebSocket`, `net`), headless Edge preko CDP-a.

**Spec:** [dizajn faze 5b](../specs/2026-12-08-buildfire-phase-5b-guide-design.md) (`2116844`), uz glavni spec [2026-12-04-buildfire-design.md](../specs/2026-12-04-buildfire-design.md).

## Global Constraints

- Tekst Guidea je na engleskom. Imena iz sučelja pišu se točno kao u aplikaciji, podebljano. Tekst ne navodi brojke iz igre: odlomci (`<p>`) nemaju znamenki.
- Nema novih paketa. `package.json` dobiva samo skriptu `"guide:shots": "tsx scripts/guide/shots.ts"`.
- Mobilni prijelom je `(max-width: 900px)`, isti kao u aplikaciji. U kodu je to konstanta `PHONE_MEDIA`.
- **Slike:** WebP, `deviceScaleFactor` 2, najviše 200.000 bajtova po slici i 2.500.000 ukupno. Skripta staje iznad toga.
- **Prozori:** računalo 1366 × 768, osim gdje tablica snimki kaže 1366 × 1400; mobitel 390 × 844, s `mobile: true` i touch emulacijom.
- **Procesi:**
  - Port 5173 (vlasnikov dev server) nikad se ne dira.
  - Skripta koristi 5174 sa `--strictPort` i staje prije builda ako je port zauzet.
  - Gasi samo procese koje je sama pokrenula, po PID-u (na Windowsu `taskkill /PID <pid> /T /F`). Nikad po imenu.
- Headless Edge radi s vlastitim profilom u privremenoj mapi i vozi se preko CDP-a u stvarnom vremenu, bez `--virtual-time-budget`. Put je `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`, ili `GUIDE_BROWSER` ako je zadan.
- **Primjer:** `midas` kao Main i `cricket` kao Backup, oba s Mysteriumom 3, `vulture` kao Demonic i Gnosis 5.
- `GUIDE_OLD_VERSION = "0.9.5"`, a mora biti starija od `CURRENT_GAME_VERSION`.
- Slike se uvoze kroz Vite (`import.meta.glob`), nikad apsolutnim putem.
- `data-raw/` se ne dira. Datoteke su UTF-8 s LF.
- Commitovi idu s lokalnim autorom `Buildfire dev` i bez `Co-Authored-By` ili druge atribucije.
- Testovi, `npx tsc --noEmit` i `npm run build` ostaju čisti, a nijedan chunk nije veći od 500 kB.
- Vitest se pokreće iz `C:/Projekti/Buildfire`: `cd C:/Projekti/Buildfire && npx vitest run`.
- Ako četvrti tab ne stane na 390 ili 360 px, smanjuje se samo razmak između tabova u `Header.module.css` (dizajn §6.5).

## Review Focus

1. **Prozor širok između 901 i 1366 px:** računalna slika se smanjuje, a brojevi moraju ostati na svojim ciljevima. Test u Tasku 4: brojevi imaju položaje u postocima iz opisa. Korak 5 Taska 4 u pravom pregledniku provjerava širinu 1000 px, jer jsdom ne računa raspored.
2. **Granica 900/901 px:** slika i položaji brojeva moraju se zamijeniti na istoj širini. Test u Tasku 4: `<source media>` je `PHONE_MEDIA`, a CSS modul ima `@media (max-width: 900px)` za brojeve.
3. **Planer postaje prazan nakon što je bio pun** (Start over ili nečitljiv link): poveznica se mora vratiti. Test u Tasku 1.
4. **Port 5174 je zauzet kad vlasnik pokrene skriptu:** skripta staje prije builda i ništa ne gasi. Test u Tasku 2 (`isPortFree`), a redoslijed je propisan u Tasku 3.
5. **Skripta padne usred snimanja:** stare slike i `shots.json` ostaju netaknuti. Test u Tasku 2 (`commitShots`).

---

## Odluke plana

1. **Snimke.** Redoslijed je ujedno redoslijed na stranici i u `SHOT_IDS`. Svaki broj u stupcu „Brojevi“ ima svoju stavku u popisu ispod slike (odluka 2).

| id | Stanje | Izrez (elementi, unija) | Brojevi: cilj (sidro) | Računalo |
|---|---|---|---|---|
| `gnosis` | puno | `section[aria-labelledby="planner-gnosis"]` | 1: odabrani gumb Gnosisa (gore desno); 2: redak „Unlocks …“ (desno) | 1366 × 768 |
| `weapons` | početno | `section[aria-labelledby="planner-firearms"]`, `#builder-note` | 1: slot Main; 2: slot Backup; 3: slot Demonic (sva tri gore desno); 4: select Main Mysteriuma (desno); 5: gumb „Build the rest around these weapons“ (desno) | 1366 × 768 |
| `picker` | početno, klik na „Add bead“ | dijalog pickera | 1: polje Search (desno); 2: promjena DPS-a prvog predmeta (desno); 3: uvjeti prvog beada (desno) | 1366 × 768 |
| `attributes` | puno | `section[aria-labelledby="planner-attributes"]`, `section[aria-labelledby="planner-torment"]` | 1: prvo polje atributa (desno); 2: napomena o uvjetima beadova (desno); 3: select Torment (desno) | 1366 × 768 |
| `results` | puno | u `#planner-results`: od `[role="group"][aria-label="Target"]` do `ul[aria-label="Time to kill"]` | 1: grupa Target (gore desno); 2: radio „Each weapon at its full-damage range“ (desno); 3: polje Weak spot hits (desno); 4: `section[aria-label="Main weapon"]` (gore desno); 5: blok Backupa (gore desno); 6: popis Time to kill (gore desno) | 1366 × 1400 |
| `bar` | puno, `scrollY` 0, samo mobitel | `[data-testid="mobile-dps-bar"]` | 1: broj Main DPS-a (desno); 2: gumb Results (desno) | — |
| `swaps` | početno | `section[aria-label="Better swaps"]` | 1: prvi red zamjene (gore desno); 2: njegov gumb Apply (desno) | 1366 × 1400 |
| `builder` | početno, klik na gumb buildera, prije Applyja | `section[aria-labelledby="builder-title"]` | 1: novi Main DPS (desno); 2: prvi promijenjeni red (desno); 3: Apply (desno); 4: Cancel (desno) | 1366 × 1400 |
| `share` | stari link punog stanja | `header` stranice i traka s napomenama (`[role="status"]` s „About this link“) | 1: Copy link (desno); 2: naslov „About this link“ (gore desno); 3: Dismiss (desno) | 1366 × 768 |
| `torments` | `#/torments/i` | `section[aria-label="Settings"]`, prva kartica u `ol[aria-label="Best builds"]` | 1: grupa Target u postavkama (gore desno); 2: prva kartica (gore desno); 3: njezin „Open in planner“ (desno) | 1366 × 768 |
| `library` | `#/library/weapons` | `nav[aria-label="Library categories"]`, polje Search, zaglavlje tablice i prvih šest redova | 1: kategorije (gore desno); 2: Search (desno); 3: prvi stupac koji se sortira (gore desno); 4: ime prvog oružja (desno) | 1366 × 768 |

`MARKER_COUNTS`: gnosis 2, weapons 5, picker 3, attributes 3, results 6, bar 2, swaps 2, builder 4, share 3, torments 3, library 4.

Na mobitelu (390 × 844) snimaju se isti elementi u mobilnom rasporedu. Iznimka je `bar`: snima se samo na mobitelu, a opis za obje verzije pokazuje istu datoteku, `bar-phone.webp`.

2. **Popisi ispod slika i `alt`** (engleski tekst, točno ovako; `**…**` je podebljano):

| id | Stavke popisa | `alt` |
|---|---|---|
| `gnosis` | 1. **Gnosis**: your level; the chosen one is gold. 2. The rosary and Prophecy slots it unlocks. | The Gnosis section, with the chosen level in gold. |
| `weapons` | 1. **Main**: the weapon your Main DPS is measured for. 2. **Backup**: measured on the other target. 3. **Demonic**: shown as damage per load. 4. **Main Mysterium**: as in your run; the Backup has its own. 5. **Build the rest around these weapons**: fills spells, gear, beads and Prophecies for you. | The Firearms section with a Main, a Backup and a Demonic weapon chosen. |
| `picker` | 1. **Search**: type part of a name. 2. How much your **Main DPS** changes with this one. 3. The attributes a bead needs: ✓ met, ✗ not yet. | The list for a new bead, with a search field and each bead's change to Main DPS. |
| `attributes` | 1. **Attributes**: as on your character. 2. Whether your beads' requirements are met. 3. **Torment**: the one you play, if any. | The Attributes and Torment sections. |
| `results` | 1. **Crowd**, **Boss** or **Enemy**: the target your Main is measured on. 2. **Distance**: each weapon at its full-damage range, or all at one distance. 3. **Weak spot hits**: the share of your hits on weak spots. 4. **Main DPS**: sustained damage per second, with burst under it. 5. **Backup** and **Demonic**. 6. **Time to kill**: how long the reference enemies last. | The results: target, distance, weak spot hits, Main DPS, Backup, Demonic and time to kill. |
| `bar` | 1. Your **Main DPS** while the results are off screen. 2. **Results**: jumps down to them. | The bar at the bottom of a phone screen, with Main DPS and a Results button. |
| `swaps` | 1. One change and how much it adds to your **Main DPS**. 2. **Apply**: makes that change. | Better swaps, with two suggested changes and their Apply buttons. |
| `builder` | 1. The new **Main DPS**, and how much it adds. 2. Each slot it changes, from yours to its pick. 3. **Apply**: takes the whole build. The browser's Back brings yours back. 4. **Cancel**: keeps your build. | The builder's proposal, with its new Main DPS and the slots it changes. |
| `share` | 1. **Copy link**: copies the address, which holds your whole build. 2. **About this link**: what changed since the link was made. 3. **Dismiss**: hides the notes. | The top of the planner, with Copy link and the notes for an older link. |
| `torments` | 1. **Crowd** or **Boss**, and the settings the builds use. 2. One of the three best builds. 3. **Open in planner**: loads it into the planner. | A Torment's settings and its first best build. |
| `library` | 1. The categories: every kind of item, and the enemies. 2. **Search** and filters. 3. Click a column's name to sort by it. 4. One row per weapon, with its numbers. | The Library's weapons table, with categories, search and sortable columns. |

3. **Stanja** (sve gradi `scripts/guide/shotSpecs.ts`):
   - **Početno:** `startState()` je `initialPlannerState()` s `build = { ...emptyBuild(), gnosis: 5, weapons: { main: { slug: "midas", mysterium: 3 }, backup: { slug: "cricket", mysterium: 3 }, demonic: "vulture" } }`. Adresa je `#/b/<encodeLink(startState(), CURRENT_GAME_VERSION)>`.
   - **Puno:**
     1. Skripta na računalnoj veličini (1366 × 1400) otvori početno stanje.
     2. Klikne „Build the rest around these weapons“ i čeka prijedlog. Tada snimi `builder` za računalo.
     3. Pritisne Apply u panelu i pročita `location.hash`. To je adresa punog stanja za sve ostale snimke.
   - **Stari link:** `oldVersionPayload(fullPayload)` dekodira payload s `decodeLink(payload, gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges })` i vraća `encodeLink(state, GUIDE_OLD_VERSION)`. Prije toga poziva `assertOlderVersion(GUIDE_OLD_VERSION, CURRENT_GAME_VERSION)`.
4. **Geometrija:**
   - Izrez je unija okvira elemenata iz tablice, proširena za 16 CSS px na svaku stranu i ograničena na dokument.
   - Broj stoji na sidru svog cilja i izražen je u postocima izreza, zaokruženo na 0,1.
   - Broj bliži od 14 px rubu izreza pomiče se na 14 px. Broj izvan izreza je greška.
5. **Skripta, redoslijed:**
   1. `isPortFree(5174)`. Ako port nije slobodan, skripta staje s porukom i ništa ne pokreće.
   2. `npm run build`.
   3. Preview: `process.execPath node_modules/vite/bin/vite.js preview --port 5174 --strictPort`, bez omotača `npx`. Skripta čeka da `http://localhost:5174/` odgovori.
   4. Edge s `--headless=new`, `--user-data-dir=<privremena mapa>`, `--remote-debugging-port=0`, `--hide-scrollbars`, `--no-first-run` i `--no-default-browser-check`. Port CDP-a čita iz `<profil>/DevToolsActivePort`.
   5. **Za svaku snimku i verziju:**
      - stranica se učita ispočetka: `about:blank`, pa adresa;
      - postavljaju se prozor i `prefers-reduced-motion: reduce`;
      - izvedu se klikovi iz tablice;
      - čeka se, najviše 20 s, dok nije ispunjeno sve troje: `document.fonts.status === "loaded"`, u `document.body.innerText` nema „Computing“ i svi selektori postoje. Ako vrijeme istekne, skripta staje s imenom snimke i selektorom koji fali;
      - mjere se okviri u koordinatama dokumenta (`getBoundingClientRect` + `scrollX`/`scrollY`);
      - snima se `Page.captureScreenshot` s `format: "webp"`, s `clip` i s `captureBeyondViewport: true`, osim za `bar`, koji je u prozoru.
   6. **Kvaliteta:** počinje od 80. Ako je slika veća od 200.000 bajtova, kvaliteta se spušta za 10, do najmanje 50. Ako je i tada veća, skripta staje s imenom snimke.
   7. **Zapis:** sve ide u `src/features/guide/.shots-staging/`, provjerava se `parseManifest` i `checkBudget`, a zatim `commitShots` premješta slike u `src/features/guide/shots/` i piše `src/features/guide/shots.json`.
   8. **U `finally`:**
      - CDP `Browser.close`;
      - zatim `taskkill /PID <pid> /T /F` za Edge i za preview (na drugim sustavima `child.kill()`);
      - na kraju provjera da su 5174 i port CDP-a slobodni.
   9. **Ispis:** tablica datoteka s veličinama i zbroj.
6. **Stranica:**
   - `GuidePage` je u `src/features/guide/`, sa stilovima po uzoru na `MathPage.module.css` (`page`, `title`, `lead`, `heading`, `text`, i `step` za `h3`).
   - Slike crta `GuideFigure` (Task 4), odmah ispod odlomka svog koraka. `bar` stoji u koraku 5, ispod `results`.
   - Na vrhu stranice nema sadržaja (dizajn §8, odluka 7).
   - `.mobile-dps-bar` i ostatak aplikacije se ne mijenjaju.
7. **Poveznica i tab:**
   - U `PlannerPage`, u `div` s klasom `toolbar`, ispred „Start over“ stoji `<Link to="/guide">New here? Read the guide</Link>`, samo dok je `state.build.weapons.main === null`.
   - `.toolbar` dobiva `justify-content: space-between` kad poveznica postoji. Kad je nema, „Start over“ ostaje desno.
   - `NAV_ITEMS` dobiva `{ to: "/guide", label: "Guide" }` na kraju.

## Datoteke

| Task | Datoteke |
|---|---|
| 1 | `src/features/guide/GuidePage.tsx`, `Guide.module.css`, `GuidePage.test.tsx` (novo); `src/app/AppRoutes.tsx`; `src/components/Header.tsx`; `src/features/planner/PlannerPage.tsx`, `Planner.module.css`; `src/app/AppRoutes.test.tsx` |
| 2 | `src/features/guide/manifest.ts`, `manifest.test.ts`; `scripts/guide/geometry.ts`, `geometry.test.ts`; `scripts/guide/safety.ts`, `safety.test.ts` (sve novo) |
| 3 | `scripts/guide/shotSpecs.ts`, `shotSpecs.test.ts`, `cdp.ts`, `shots.ts` (novo); `package.json`; `README.md`; izlaz: `src/features/guide/shots/*.webp`, `src/features/guide/shots.json`; `.gitignore` (`src/features/guide/.shots-staging/`) |
| 4 | `src/features/guide/GuideFigure.tsx`, `GuideFigure.module.css`, `GuideFigure.test.tsx` (novo); `GuidePage.tsx`, `GuidePage.test.tsx` |

---

### Task 1: Stranica Guidea, tab i poveznica na praznom planeru

**Files:**
- Create: `src/features/guide/GuidePage.tsx`, `src/features/guide/Guide.module.css`, `src/features/guide/GuidePage.test.tsx`
- Modify: `src/app/AppRoutes.tsx` (ruta `guide`), `src/components/Header.tsx` (`NAV_ITEMS`), `src/features/planner/PlannerPage.tsx` (poveznica), `src/features/planner/Planner.module.css` (`.toolbar`), `src/app/AppRoutes.test.tsx`

**Interfaces:**
- Produces: `export function GuidePage()` bez propsa. Naslovi su točno kao u testu ispod, a Task 4 umeće slike ispod odlomaka koraka.

**Tekst** (graditelj piše rečenice, kratko, bez znamenki u `<p>`). Svaki odlomak mora reći ovo:

| Gdje | Što odlomak kaže |
|---|---|
| uvod (`lead`) | Buildfire računa što build radi iz brojki same igre. Pet kratkih koraka vodi od praznog planera do DPS-a. Formule su na **How it's calculated**, kao poveznica na `/math`. |
| 1. Set your Gnosis | Gnosis određuje broj slotova za rosary i Prophecies. |
| 2. Choose your weapons | Odaberi oružja koja koristiš u runu. |
| 3. Add spells, gear and beads | Klik na slot otvara popis, a svaki predmet pokazuje koliko mijenja Main DPS. Arcana i Prophecies niže na stranici rade isto. |
| 4. Enter your attributes | Beadovi traže atribute. Odaberi Torment koji igraš. |
| 5. Read your DPS | Rezultati su desno na računalu i ispod builda na mobitelu. Na mobitelu traka na dnu pokazuje Main DPS dok rezultati nisu na ekranu. |
| Make it better | **Better swaps** predlaže pojedinačne promjene. **Build the rest around these weapons** gradi ostatak oko tvojih oružja, za tvoje atribute i Gnosis. Apply mijenja build, a Back u pregledniku vraća prijašnji. |
| Share your build | Adresa uvijek nosi cijeli build, a **Copy link** je kopira. Link napravljen za stariju verziju igre ili s promijenjenim predmetima otvara build s napomenama. |
| Torments | Za svaki Torment postoje tri najbolja builda, za Crowd i za Boss, svaki s drugim Main oružjem. Torment se bira na popisu. **Open in planner** otvara build u planeru. Poveznica na `/torments`. |
| Library and How it's calculated | **Library** ima svako oružje, predmet i neprijatelja s brojkama. **How it's calculated** ima formule i pretpostavke. Poveznice na `/library` i `/math`. |

- [ ] **Step 1: Write the failing tests**

`src/features/guide/GuidePage.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { GuidePage } from "./GuidePage";

const renderGuide = () => render(<MemoryRouter><GuidePage /></MemoryRouter>);

describe("GuidePage", () => {
  it("has the title, the sections and the five steps in order", () => {
    renderGuide();
    expect(screen.getByRole("heading", { level: 1, name: "Guide" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Your first build in 5 steps", "Make it better", "Share your build", "Torments", "Library and How it's calculated",
    ]);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "1. Set your Gnosis", "2. Choose your weapons", "3. Add spells, gear and beads", "4. Enter your attributes", "5. Read your DPS",
    ]);
  });
  it("links to How it's calculated, Torments and the Library", () => {
    renderGuide();
    for (const link of screen.getAllByRole("link", { name: "How it's calculated" })) expect(link).toHaveAttribute("href", "/math");
    expect(screen.getAllByRole("link", { name: /Torments/ })[0]).toHaveAttribute("href", "/torments");
    expect(screen.getAllByRole("link", { name: /Library/ })[0]).toHaveAttribute("href", "/library");
  });
  it("quotes no numbers in its paragraphs", () => {
    const { container } = renderGuide();
    for (const p of container.querySelectorAll("p")) expect(p.textContent, p.textContent ?? "").not.toMatch(/\d/);
  });
});
```

U `src/app/AppRoutes.test.tsx`:
- u postojećem testu „shows brand, nav and data version“ popis tabova postaje `["Planner", "Torments", "Library", "Guide"]`;
- u `it.each` za naslove dodaje se `["/guide", "Guide"]`;
- dodaju se ovi testovi (uz `import userEvent from "@testing-library/user-event"`):

```tsx
  it("marks the Guide tab current on /guide", () => {
    renderAt("/guide");
    const link = within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Guide" });
    expect(link).toHaveAttribute("aria-current", "page");
  });
  it("shows the guide link on the planner only while there is no Main weapon", () => {
    const cases: [string, boolean][] = [["/", true], ["/planner", true], ["/b/%25%25%25", true], [LINK, false]];
    for (const [path, shown] of cases) {
      const { unmount } = renderAt(path);
      const links = screen.queryAllByRole("link", { name: "New here? Read the guide" });
      expect(links, path).toHaveLength(shown ? 1 : 0);
      if (shown) expect(links[0]).toHaveAttribute("href", "/guide");
      unmount();
    }
  });
  it("brings the guide link back after Start over", async () => {
    const user = userEvent.setup();
    renderAt(LINK);
    expect(screen.queryByRole("link", { name: "New here? Read the guide" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByRole("link", { name: "New here? Read the guide" })).toBeInTheDocument();
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/guide src/app/AppRoutes.test.tsx`
Expected: FAIL. `./GuidePage` ne postoji, nema taba „Guide“ ni poveznice.

- [ ] **Step 3: Implement**
  - `GuidePage.tsx` i `Guide.module.css`, prema tablici teksta i odluci 6. Poveznice idu kroz `Link` iz `react-router`.
  - Ruta `<Route path="guide" element={<GuidePage />} />` dolazi uz ostale rute u `AppRoutes.tsx`.
  - Tab i poveznica prema odluci 7.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit`
Expected: svi testovi prolaze, a `tsc` ne ispisuje ništa.

- [ ] **Step 5: Commit**

```bash
git add src/features/guide src/app/AppRoutes.tsx src/app/AppRoutes.test.tsx src/components/Header.tsx src/features/planner/PlannerPage.tsx src/features/planner/Planner.module.css
git commit -m "feat: add the Guide page, its tab and a link on the empty planner"
```

### Task 2: Opis snimki i pomoćnici skripte

**Files:**
- Create: `src/features/guide/manifest.ts`, `src/features/guide/manifest.test.ts`, `scripts/guide/geometry.ts`, `scripts/guide/geometry.test.ts`, `scripts/guide/safety.ts`, `scripts/guide/safety.test.ts`

**Interfaces:**
- Produces, `src/features/guide/manifest.ts`:
  - `export const SHOT_IDS = ["gnosis", "weapons", "picker", "attributes", "results", "bar", "swaps", "builder", "share", "torments", "library"] as const;`
  - `export type ShotId = (typeof SHOT_IDS)[number];`
  - `export const MARKER_COUNTS: Readonly<Record<ShotId, number>>`, s vrijednostima iz odluke 1.
  - `export const PHONE_MEDIA = "(max-width: 900px)";`
  - `export type Marker = { n: number; x: number; y: number }` (postoci, 0–100).
  - `export type Variant = { file: string; width: number; height: number; markers: Marker[] }` (CSS px; `file` odgovara `/^[a-z]+-(desktop|phone)\.webp$/`).
  - `export type Manifest = Record<ShotId, { desktop: Variant; phone: Variant }>`.
  - `export function parseManifest(raw: unknown): Manifest`: zod shema. Baca grešku ako fali snimka, ako je viška, ako brojevi nisu točno `1..MARKER_COUNTS[id]` redom u obje verzije, i ako se `bar.desktop.file` razlikuje od `bar.phone.file`.
- Produces, `scripts/guide/geometry.ts`:
  - `export type Box = { x: number; y: number; width: number; height: number }`;
  - `export type Anchor = "top-right" | "right" | "center"`;
  - `unionBox(boxes: readonly Box[]): Box`, koji baca grešku za prazan popis;
  - `padBox(box: Box, pad: number, page: { width: number; height: number }): Box`;
  - `anchorPoint(box: Box, anchor: Anchor): { x: number; y: number }`;
  - `markerPercent(point: { x: number; y: number }, crop: Box, inset = 14): { x: number; y: number }`.
- Produces, `scripts/guide/safety.ts`:
  - `isPortFree(port: number): Promise<boolean>`: lažno ako išta prihvaća vezu na `127.0.0.1` ili `::1`;
  - `checkBudget(files: readonly { name: string; bytes: number }[], perFile = 200_000, total = 2_500_000): void`;
  - `assertOlderVersion(old: string, current: string): void`, preko `compareVersions` iz `src/features/planner/link.ts`;
  - `commitShots(stagingDir: string, imagesDir: string, manifestPath: string, validate: () => void): void`.

- [ ] **Step 1: Write the failing tests**

`scripts/guide/geometry.test.ts`, s ovim provjerama:

```ts
expect(unionBox([{ x: 10, y: 20, width: 30, height: 40 }, { x: 50, y: 5, width: 10, height: 10 }])).toEqual({ x: 10, y: 5, width: 50, height: 55 });
expect(() => unionBox([])).toThrow();
expect(padBox({ x: 10, y: 5, width: 50, height: 55 }, 16, { width: 1366, height: 3000 })).toEqual({ x: 0, y: 0, width: 76, height: 76 });
expect(padBox({ x: 1300, y: 100, width: 60, height: 20 }, 16, { width: 1366, height: 3000 })).toEqual({ x: 1284, y: 84, width: 82, height: 52 });
const box = { x: 100, y: 50, width: 200, height: 40 };
expect(anchorPoint(box, "top-right")).toEqual({ x: 300, y: 50 });
expect(anchorPoint(box, "right")).toEqual({ x: 300, y: 70 });
expect(anchorPoint(box, "center")).toEqual({ x: 200, y: 70 });
const crop = { x: 0, y: 0, width: 400, height: 200 };
expect(markerPercent({ x: 300, y: 50 }, crop)).toEqual({ x: 75, y: 25 });
expect(markerPercent({ x: 399, y: 2 }, crop)).toEqual({ x: 96.5, y: 7 });
expect(() => markerPercent({ x: 420, y: 50 }, crop)).toThrow(/outside its crop/);
```

`scripts/guide/safety.test.ts`, s ovim provjerama:
- `isPortFree`: poslužitelj `net.createServer()` sluša na `127.0.0.1` i portu 0; za njegov port `isPortFree` je `false`, a nakon `close()` je `true`;
- `checkBudget([{ name: "a.webp", bytes: 200_001 }])` baca grešku s „a.webp“, a `checkBudget([{ name: "a.webp", bytes: 200_000 }])` ne baca;
- `checkBudget` za trinaest datoteka od 199.000 bajtova (zbroj veći od 2.500.000) baca grešku s „total“;
- `assertOlderVersion("0.9.5", "0.9.6")` ne baca, a `("0.9.6", "0.9.6")` i `("1.0.0", "0.9.6")` bacaju;
- `commitShots` u privremenim mapama (`mkdtempSync` u `os.tmpdir()`):
  - kad `validate` baca, `imagesDir` i `manifestPath` ostaju bajt-isti;
  - kad prođe, `imagesDir` ima točno slike iz staginga, stare su obrisane, `manifestPath` sadrži staging `shots.json`, a staging mapa je obrisana.

`src/features/guide/manifest.test.ts`, s ovim provjerama:
- valjan opis (sve snimke, brojevi `1..n`, `bar` s istom datotekom) prolazi;
- grešku bacaju: opis bez `library`, opis s brojevima `[2, 1]`, opis s jednim brojem viška i `bar` s različitim datotekama.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd C:/Projekti/Buildfire && npx vitest run scripts/guide src/features/guide/manifest.test.ts`
Expected: FAIL, jer moduli ne postoje.

- [ ] **Step 3: Implement** prema Interfaces i odluci 4. `commitShots` prvo poziva `validate()`, pa tek onda dira odredište.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit`
Expected: svi testovi prolaze, a `tsc` ne ispisuje ništa.

- [ ] **Step 5: Commit**

```bash
git add src/features/guide/manifest.ts src/features/guide/manifest.test.ts scripts/guide
git commit -m "feat: add the guide shot manifest and the capture script's checks"
```

### Task 3: Skripta `npm run guide:shots` i snimke

**Files:**
- Create: `scripts/guide/shotSpecs.ts`, `scripts/guide/shotSpecs.test.ts`, `scripts/guide/cdp.ts`, `scripts/guide/shots.ts`
- Modify: `package.json` (samo skripta `guide:shots`), `README.md` (odjeljak „Guide“), `.gitignore` (`src/features/guide/.shots-staging/`)
- Output: `src/features/guide/shots/*.webp` (21 datoteka) i `src/features/guide/shots.json`

**Interfaces:**
- Consumes: sve iz Taska 2; `encodeLink` i `decodeLink` iz `src/features/planner/link.ts`; `gameData` i `versionChanges` iz `src/data`; `CURRENT_GAME_VERSION`; `initialPlannerState`; `emptyBuild`.
- Produces, `scripts/guide/shotSpecs.ts`:
  - `export const GUIDE_OLD_VERSION = "0.9.5";`
  - `export function startState(): PlannerState`;
  - `export function oldVersionPayload(fullPayload: string): string`;
  - `export type ShotSpec = { id: ShotId; variants: readonly ("desktop" | "phone")[]; state: "start" | "full" | "old" | { route: string }; actions: readonly Action[]; crop: readonly string[]; markers: readonly { n: number; target: string; anchor: Anchor }[]; desktopViewport: { width: number; height: number } }`. Ovdje je `Action` klik na selektor ili na gumb s danim tekstom.
  - `export const SHOT_SPECS: readonly ShotSpec[]`, prema odluci 1. Selektori su CSS, a gumb s tekstom bira se kroz `Action`. Atributi u komponentama aplikacije se ne dodaju. Element bez stabilnog selektora bira se strukturno, unutar svog odjeljka.
- Produces: `shots.json` i slike za Task 4.

- [ ] **Step 1: Write the failing test**

`scripts/guide/shotSpecs.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { gameData, versionChanges } from "../../src/data";
import { CURRENT_GAME_VERSION } from "../../src/data/version";
import { MARKER_COUNTS, SHOT_IDS } from "../../src/features/guide/manifest";
import { decodeLink, encodeLink } from "../../src/features/planner/link";
import { GUIDE_OLD_VERSION, oldVersionPayload, SHOT_SPECS, startState } from "./shotSpecs";

describe("SHOT_SPECS", () => {
  it("covers every shot once, in the page's order", () => {
    expect(SHOT_SPECS.map((s) => s.id)).toEqual([...SHOT_IDS]);
  });
  it("numbers the markers 1..n as the page lists them", () => {
    for (const spec of SHOT_SPECS) {
      expect(spec.markers.map((m) => m.n), spec.id).toEqual(Array.from({ length: MARKER_COUNTS[spec.id] }, (_, i) => i + 1));
    }
  });
  it("captures the bar on a phone only and everything else in both sizes", () => {
    for (const spec of SHOT_SPECS) expect(spec.variants, spec.id).toEqual(spec.id === "bar" ? ["phone"] : ["desktop", "phone"]);
  });
  it("starts from the example build", () => {
    const { build } = startState();
    expect(build.gnosis).toBe(5);
    expect(build.weapons).toEqual({ main: { slug: "midas", mysterium: 3 }, backup: { slug: "cricket", mysterium: 3 }, demonic: "vulture" });
  });
  it("re-stamps a link with the older version and keeps its build", () => {
    const full = encodeLink(startState(), CURRENT_GAME_VERSION);
    const opts = { version: CURRENT_GAME_VERSION, changes: versionChanges };
    const old = decodeLink(oldVersionPayload(full), gameData, opts);
    expect(old.state).toEqual(decodeLink(full, gameData, opts).state);
    expect(old.notes[0]?.text).toContain(`v${GUIDE_OLD_VERSION}`);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd C:/Projekti/Buildfire && npx vitest run scripts/guide/shotSpecs.test.ts`
Expected: FAIL, jer `./shotSpecs` ne postoji.

- [ ] **Step 3: Implement `shotSpecs.ts`**, prema odlukama 1 i 3. Zatim ponovno pokreni test iz Koraka 2. Expected: PASS.

- [ ] **Step 4: Implement `cdp.ts` i `shots.ts`**
  - `cdp.ts` je mali klijent: `connect(wsUrl)`, `send(method, params)` i `waitFor(event, predicate, ms)`.
  - `shots.ts` radi prema odluci 5, u tom redoslijedu: port se provjerava prije builda, a gašenje je u `finally`.
  - `package.json` dobiva `"guide:shots": "tsx scripts/guide/shots.ts"`.
  - `.gitignore` dobiva staging mapu.
  - `README.md` dobiva odjeljak „Guide“: što je `#/guide`, što radi `npm run guide:shots` i kada se pokreće (nakon promjene izgleda ili podataka, npr. za 1.0). Navodi i da treba Edge, da koristi port 5174 i da 5173 ne dira.

- [ ] **Step 5: Run the script**

Run: `cd C:/Projekti/Buildfire && npm run guide:shots`
Expected:
- tablica s 21 datotekom, svaka do 200.000 bajtova, a zbroj do 2.500.000;
- `shots.json` prolazi `parseManifest`;
- na kraju poruka da su 5174 i port CDP-a slobodni;
- `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5174 -State Listen -ErrorAction SilentlyContinue"` ne ispisuje ništa.

- [ ] **Step 6: Look at every image**

Read svaku `.webp` u `src/features/guide/shots/`. Za svaku snimku i verziju u izvještaju zapiši jedan redak: je li izrez potpun i stoji li svaki broj na cilju iz odluke 1. Ako nešto ne štima, popravi `SHOT_SPECS` i vrati se na Korak 5.

- [ ] **Step 7: Run the full suite**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit && npm run build`
Expected: sve prolazi, a nijedan chunk nije veći od 500 kB.

- [ ] **Step 8: Commit**

```bash
git add scripts/guide package.json README.md .gitignore src/features/guide/shots src/features/guide/shots.json
git commit -m "feat: capture the guide's screenshots with npm run guide:shots"
```

### Task 4: Slike s brojevima u Guideu

**Files:**
- Create: `src/features/guide/GuideFigure.tsx`, `src/features/guide/GuideFigure.module.css`, `src/features/guide/GuideFigure.test.tsx`
- Modify: `src/features/guide/GuidePage.tsx`, `src/features/guide/GuidePage.test.tsx`

**Interfaces:**
- Consumes: `parseManifest`, `MARKER_COUNTS`, `PHONE_MEDIA`, `SHOT_IDS` i `ShotId` iz Taska 2; `shots.json` i slike iz Taska 3.
- Produces:
  - `export const MANIFEST: Manifest`, iz `parseManifest(shotsJson)`;
  - `export const SHOT_URLS: Record<string, string>`, ključ je ime datoteke. Puni se preko `import.meta.glob<string>("./shots/*.webp", { eager: true, query: "?url", import: "default" })`;
  - `export function FigureView(props: { id: ShotId; entry: Manifest[ShotId]; urls: Record<string, string>; alt: string; legend: readonly ReactNode[] })`;
  - `export function GuideFigure(props: { id: ShotId; alt: string; legend: readonly ReactNode[] })`, koji poziva `FigureView` s `MANIFEST[id]` i `SHOT_URLS`.

**Izgled** (mockup B):
- `<figure data-shot={id}>`.
- Okvir (`display: inline-block; position: relative; max-width: 100%`) sadrži `<picture>`:
  - `<source media={PHONE_MEDIA} srcSet={phoneUrl} width={phone.width} height={phone.height}>`;
  - `<img src={desktopUrl} width={desktop.width} height={desktop.height} alt={alt} loading="lazy" decoding="async">`, s `height: auto` i `max-width: 100%`.
- Brojevi su `<span data-marker aria-hidden="true">`, s varijablama `--dx`, `--dy`, `--px` i `--py`, u postocima. CSS koristi `left: var(--dx); top: var(--dy)`, a unutar `@media (max-width: 900px)` koristi `--px` i `--py`. Broj je zlatni kružić promjera 28 px s tamnim brojem, kao u mockupu.
- Ispod okvira je `<ol>` popis. Svaka stavka ima zlatni kružić s brojem (`aria-hidden`) i tekst iz odluke 2.

- [ ] **Step 1: Write the failing tests**

`src/features/guide/GuideFigure.test.tsx` provjerava ovo:
- **Slike:** s ulazom `{ desktop: { file: "x-desktop.webp", width: 800, height: 360, markers: [{ n: 1, x: 12.5, y: 20 }, { n: 2, x: 90, y: 80 }] }, phone: { file: "x-phone.webp", width: 390, height: 600, markers: [{ n: 1, x: 50, y: 10 }, { n: 2, x: 85, y: 70 }] } }` i URL-ovima `{ "x-desktop.webp": "/a/x-desktop.webp", "x-phone.webp": "/a/x-phone.webp" }`:
  - `<source>` ima `media` = `PHONE_MEDIA`, `srcset` = `/a/x-phone.webp`, `width` 390 i `height` 600;
  - `<img alt="Alt">` ima `src` `/a/x-desktop.webp`, `width` 800, `height` 360 i `loading="lazy"`.
- **Brojevi:** postoje dva elementa `[data-marker]`, oba s `aria-hidden="true"` i tekstom 1 i 2. Prvi ima stil `--dx: 12.5%`, `--dy: 20%`, `--px: 50%` i `--py: 10%`.
- **Popis:** stavke prate redoslijed `legend`.
- **Isti prijelom:** `import css from "./GuideFigure.module.css?raw"`, pa `expect(css).toContain(`@media ${PHONE_MEDIA}`)`.

U `GuidePage.test.tsx` dodaju se ovi testovi. Uvoze se `within`, zatim `SHOT_IDS`, `MARKER_COUNTS` i `ShotId` iz `./manifest`, te `MANIFEST` i `SHOT_URLS` iz `./GuideFigure`:

```tsx
  it("shows every shot once, in order, with a legend item per marker and a description", () => {
    const { container } = renderGuide();
    const figures = [...container.querySelectorAll("figure[data-shot]")];
    expect(figures.map((f) => f.getAttribute("data-shot"))).toEqual([...SHOT_IDS]);
    for (const figure of figures) {
      const id = figure.getAttribute("data-shot") as ShotId;
      expect(within(figure as HTMLElement).getAllByRole("listitem"), id).toHaveLength(MARKER_COUNTS[id]);
      expect(within(figure as HTMLElement).getByRole("img").getAttribute("alt"), id).not.toBe("");
    }
  });
  it("has an image for every entry of the manifest", () => {
    for (const id of SHOT_IDS) {
      for (const v of ["desktop", "phone"] as const) expect(SHOT_URLS[MANIFEST[id][v].file], `${id} ${v}`).toBeDefined();
    }
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/guide`
Expected: FAIL, jer `./GuideFigure` ne postoji i stranica nema slika.

- [ ] **Step 3: Implement**
  - `GuideFigure.tsx` i njegov CSS prema Izgledu.
  - U `GuidePage.tsx` ispod odlomka svakog koraka ide `<GuideFigure id=… alt=… legend=…/>`, s tekstom iz odluke 2 i redoslijedom iz odluke 1.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit && npm run build`
Expected: sve prolazi. Slike su u `dist/assets` s hashiranim imenima, a nijedan chunk nije veći od 500 kB.

- [ ] **Step 5: Look at the page in a real browser**

Napravi `npm run build` i pokreni vlastiti `npx vite preview --port 5174 --strictPort`. Headless Edge (CDP, vlastiti profil, `timeout 75`) snima `#/guide` na 1366 × 768, 1000 × 800 i 390 × 844 s `mobile: true`. Pogledaj snimke i u izvještaju napiši:
- stoje li brojevi na ciljevima na sve tri širine;
- je li `scrollWidth` jednak širini prozora;
- učitavaju li se slike.
- Preview i Edge gase se po PID-u, a 5174 mora ostati slobodan.

- [ ] **Step 6: Commit**

```bash
git add src/features/guide
git commit -m "feat: show the guide's screenshots with numbered markers"
```

---

## Završna provjera faze 5b

1. **Testovi i build:**
   - `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze;
   - nijedan chunk nije veći od 500 kB;
   - slike u `src/features/guide/shots/` zajedno imaju najviše 2.500.000 bajtova, a svaka najviše 200.000.
2. **Paketi:** `git diff main -- package.json` pokazuje samo redak `guide:shots`.
3. **Pravi preglednik** (Edge, CDP):
   - `#/guide` na 1366 × 768, 1000 × 800 i 390 × 844 s `mobile: true`:
     - `scrollWidth` je jednak širini prozora;
     - svaka slika ima `naturalWidth > 0` kad dođe na ekran;
     - brojevi stoje na svojim ciljevima (snimke pregledane);
     - u konzoli nema grešaka.
   - Zaglavlje s četiri taba ima `scrollWidth` jednak širini prozora na 390 i na 360 px.
   - **Poveznica na planeru:**
     - vidi se na praznom planeru, u retku sa „Start over“;
     - nestaje kad se odabere Main oružje;
     - vidi se i na `#/b/garbage`.
4. **Commitovi i datoteke:**
   - `git log main..HEAD --format=%B | grep -ci co-authored` daje 0;
   - promijenjene tekstualne datoteke su UTF-8 bez CR (`.webp` se ne broji).
5. **STATUS:**
   - zapisati 5b;
   - u „Za sljedeće faze“ označiti „Faza 5, Guide“ kao riješeno;
   - pod 5c zapisati da se nakon osvježavanja za 1.0 pokreće `npm run guide:shots` i da `GUIDE_OLD_VERSION` postaje `"0.9.6"`.
