# Buildfire faza 5a: dorada (plan implementacije)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stranica se može pokazati zajednici:
- radi na mobitelu;
- ima font B;
- može se koristiti tipkovnicom i čitačem ekrana;
- brže se učitava;
- kad nešto pukne, ne ostaje prazna stranica;
- sitnice i ostaci faze 4b su riješeni.

**Architecture:**
- **Izgled** se mijenja uglavnom u CSS-u:
  - font i tablice;
  - traka na mobitelu, koja je mala komponenta uz brojku koju prati.
- **Zajednički dijelovi** dolaze u `src/components/`:
  - `TableScroll`;
  - `useModalLock`;
  - error boundary.
- **Optimizer** se ne mijenja u pretrazi, nego u rukovanju zahtjevima:
  - ponovni pokušaj;
  - spajanje zahtjeva istog ključa;
  - otkazivanje zahtjeva koji čeka;
  - odgoda weak spota.
- **Bundler** odvaja podatke i biblioteke u zasebne chunkove.

Engine se ne mijenja, kao ni ijedan izračunati broj.

**Tech Stack:**
- React 19.3, react-router 8.5 (HashRouter), TypeScript 7 (strict), Vite 8.4 s Rolldownom 1.3, Vitest 5.1 s jsdomom, Testing Library i userEventom, CSS Modules.
- Novi paketi su `@fontsource/im-fell-dw-pica`, `@fontsource/im-fell-dw-pica-sc` i `@fontsource/ballet`, svi na `^5.3.1`.

**Spec:**
- [Dizajn faze 5a](../specs/2026-12-07-buildfire-phase-5a-polish-design.md), odobren u commitu b7bfec5. Ovaj plan ga zove „dizajn §x“.
- [Glavni spec](../specs/2026-12-04-buildfire-design.md), §7.2, §7.6 i §9.
- [STATUS.md](../STATUS.md), „Za sljedeće faze“. Tamo su puni opisi odgođenih stavki.

## Global Constraints

- **Jezik:**
  - Sučelje, kod, testovi i commit poruke su na engleskom.
  - Tekstovi sučelja su doslovno oni iz ovog plana.
- **TypeScript:** `strict: true` i `noUncheckedIndexedAccess: true`.
- **Paketi i mreža:**
  - Dodaju se samo tri `@fontsource` paketa iz Taska 1.
  - Nema vanjskih zahtjeva. Fontovi su lokalni i nijedan URL ne vodi na drugu stranicu.
- **Bez trajnog spremanja:**
  - nema localStorage, sessionStorage ni cookieja;
  - format linka se ne mijenja, a stari linkovi otvaraju isto što su i prije.
- **Izgled:**
  - Prema odobrenim skicama:
    - `.superpowers/brainstorm/237-1796659042/content/mobile.html`: traka A i tablice A;
    - `font.html` u istoj mapi: varijanta B;
    - `.superpowers/brainstorm/916-1796579029/content/builder-placement.html`: panel buildera, varijanta A.
  - Boje i fontovi dolaze iz `src/styles/tokens.css`.
  - Kontrast teksta je najmanje 4,5:1, a tekst se ne zatamnjuje s `opacity`.
  - Brojke imaju klasu `num`, a oznake klasu `label`.
  - Ispod 900 px (`@media (max-width: 900px)`) sve je u jednom stupcu.
- **Pristupačnost:**
  - Sve radi tipkovnicom, a fokus je vidljiv.
  - Nakon radnji iz ovog plana fokus nikad ne pada na `<body>`.
  - Stanje izračuna javlja `role="status"`. Taj element postoji i prije nego što dobije tekst.
  - Grešku javlja `role="alert"`.
  - Gumbi, linkovi i regije imaju imena iz ovog plana.
- **Engine i podaci:**
  - Engine se ne mijenja i uvozi se samo kroz `src/engine/index.ts`.
  - Kod čita podatke samo iz `gameData`. Iznimka je worker, koji ih dobiva porukom `init`.
  - Chunk workera ostaje bez podataka igre.
- **Optimizer je čist:**
  - Ne-testne datoteke u `src/features/optimizer/` nemaju DOM, `Date`, `Math.random` ni I/O.
  - Iznimke su `worker.ts`, `client.ts`, `OptimizerContext.tsx` i `useOptimizerResult.ts`.
  - Isti ulaz uvijek daje isti izlaz.
- **Torment pretraga ostaje ista:** nakon svih promjena `npm run data:torments` daje do bajta istu datoteku `src/data/0.9.6/torment-builds.json`.
- **Brojke se ne mijenjaju.** Iznimka je prikaz rubnih brojeva iz Taska 10. Kod nikad ne baca grešku i nikad ne prikazuje `NaN`, `undefined` ni `Infinity`.
- **Testovi:**
  - Vitest 5 radi bez globala, a testovi stoje uz datoteku koju testiraju.
  - Brojke u testovima računa `evaluateBuild` ili funkcija iz koda u samom testu. Nikad se ne prepisuju napamet.
  - Klik i tipkanje idu kroz `userEvent.setup()`, nikad kroz `fireEvent`. Uz lažne satove piše se `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`.
  - U brojčana polja tipka se znak po znak.
  - jsdom nema `IntersectionObserver`, `matchMedia` ni `scrollIntoView`. Testovi koriste pomoćnik iz Taska 4, a kod te API-je provjerava prije poziva.
  - CSS se u testovima ne primjenjuje. Vidljivost se zato provjerava atributom `hidden`, a izgled snimkom.
- **Commitovi:**
  - bez Co-Authored-By i bez ikakve AI atribucije;
  - autor je lokalno postavljen, a git konfiguracija se ne mijenja.
- **Datoteke su UTF-8 s LF krajevima.**
  - Provjera: `iconv -f UTF-8 -t UTF-8 <datoteka> > /dev/null` uspije, a `tr -cd '\r' < <datoteka> | wc -c` daje 0.
  - Datoteke se ne pišu kroz PowerShell Set-Content ili Out-File, ni kroz Python sa zadanim kodiranjem.
- **Procesi i vizualna provjera:**
  - Vitest se pokreće iz `C:/Projekti/Buildfire`.
  - Za vizualnu provjeru: `npm run build`, zatim vlastiti `vite preview --port 5174 --strictPort`, pa headless Edge s vlastitim profilom, pod `timeout 75`.
  - Sadržaj koji računa worker snima se preko CDP-a u stvarnom vremenu.
  - Port 5173 je vlasnikov dev server i nikad se ne dira. Vlastiti procesi gase se po PID-u.

## Review Focus

1. **Igrač na mobitelu skrola planer dok uređuje build.**
   - Traka se pojavi čim brojka Main DPS-a ode ispod ekrana i nestane čim brojka uđe na ekran ili ode iznad njega.
   - Traka nikad ne prekriva gumbe Better swapsa ni footer. Iznad 900 px se ne vidi.
   - Pokrivaju ga testovi u Tasku 4 i CDP prolaz u završnoj provjeri.
2. **Fontovi se ne učitaju, jer su blokirani ili spori.**
   - Tekst ostaje čitljiv u EB Garamondu, a raspored se ne lomi.
   - Znamenke su uvijek u EB Garamondu.
   - Pokrivaju ga test `unicode-range` u Tasku 1 i snimke.
3. **Ručno izmijenjen ili oštećen link sruši stranicu.**
   - Zaglavlje ostaje, a stranica pokazuje poruku.
   - „Back to planner“ daje prazan planer.
   - Ostale rute i dalje rade.
   - Pokriva ga test u Tasku 5.
4. **Brz unos na stranici Torments:** tipkanje weak spota, Crowd i Boss, promjena Tormenta i odlazak sa stranice.
   - Stare kartice se nikad ne vide.
   - Nijedan zahtjev uklonjene stranice ne ostaje u redu.
   - Povratak pokazuje točan rezultat.
   - Pokrivaju ga testovi u Tasku 7.
5. **Korisnik tipkovnice ili čitača ekrana.**
   - Nakon Remove, zadnjeg beada, Dismiss, Apply i Backa fokus stoji na elementu s imenom.
   - Područja stanja postoje prije nego što dobiju tekst.
   - Pokrivaju ga testovi u Taskovima 3 i 6.

## Odluke plana

1. **Zašto tablica širi stranicu.**
   - Uzrok je izmjeren u pregledniku 7. 12. 2026. Unutar tablice oružja je 19 skrivenih tekstova za čitač ekrana (`.visuallyHidden`, `position: absolute`). Njihov blok koji ih sadrži je cijela stranica, a ne omot koji klizi, pa šire dokument na 1.110 px.
   - Kad omot dobije `position: relative`, stranica je široka 390 px.
   - Gnosis i `#/math` već su na 390 px, ali dobivaju isto pravilo.
2. **Fontovi.** Vlastita datoteka `src/styles/fonts.css` s ručnim pravilima `@font-face`.
   - Fontovi se pozivaju kao `url("@fontsource/<paket>/files/<datoteka>.woff2")`. Provjereno je da Vite 8 takav put iz paketa razriješi i datoteku emitira.
   - CSS datoteke samih paketa se ne uvoze.
   - Učitava se samo latinični podskup.
3. **Traka na mobitelu** živi u `WeaponRows`, uz brojku koju prati.
   - Prati je `IntersectionObserver`. Bez njega traka ostaje skrivena.
   - Stranica ne dobiva donji razmak (dizajn §5.1 to traži da footer ostane dostupan). Po pravilu iz dizajna §9.1 traka je skrivena čim je brojka iznad ekrana, a footer je uvijek ispod brojke, pa traka footer nikad ne prekriva.
4. **Prijedlog buildera na mobitelu.**
   - `BuilderPanel` već fokusira svoj naslov kad se pokaže. `focus()` pritom pomakne stranicu do naslova.
   - Zato nema novog koda. Na 390 px to provjerava CDP prolaz u završnoj provjeri, a kod se mijenja samo ako provjera padne.
5. **Picker** se iscrtava kroz portal u `document.body`.
   - `useModalLock` tada postavlja `inert` na `#root` i klasu `modal-open` na `<html>`.
   - Klasa zaključava pomicanje stranice i skriva traku.
6. **Ponovni pokušaj.**
   - `useOptimizerResult` vraća i `retry()`. On podigne brojač pokušaja koji je dio ovisnosti efekta.
   - Isti ključ se tako može pitati ponovno, i spremljena greška se ne pokazuje odmah (4b r1).
7. **Red optimizera:**
   - Zahtjev jednak onome koji se izvodi prima njegov odgovor.
   - Zahtjev koji čeka može se otkazati preko `AbortSignal`.
   - Hook otkazuje svoj zahtjev kad se ukloni.
   - Pretraga se ne mijenja.
8. **Budžet pretrage od 60.000 nije konstanta u kodu.** To je samo granica u testu `search.test.ts`, „stays within the engine-call budget“. Postaje 30.000, a kod se ne mijenja.
9. **Chunkovi:** `build.rolldownOptions.output.codeSplitting.groups` ima grupe `data` (`src/data/`) i `vendor` (React, react-dom, react-router, scheduler, zod i lz-string). Worker se gradi zasebno i to ga ne dira.
10. **Imena weak spotova:**
    - Tablica iz Taska 10 daje osnovno ime svake sekcije.
    - Sekcije s istim osnovnim imenom i istim množiteljem spajaju se u jednu stavku, npr. „Skull (4 spots) ×2.25“.
11. **Redovi prijedloga buildera.**
    - Tip `ProposalRow` (`{ label, text }`) se ne mijenja.
    - Panel boji zlatnom dio teksta iza „ → “ i retke koji počinju s „+ “.
12. **N-c:**
    - Builder zaključava samo one igračeve beadove izvan matematike koji sada zauzimaju slot.
    - Takav bead preko broja slotova ostaje na popisu, iza beadova koje builder složi, i dalje bez slota.
13. **Već riješeno:**
    - **R-F-D:** Better swaps ne dira predmete izvan matematike od 4b (plan 4b, odluka 12).
    - **Okvir za zaključavanje beada:** ime dobiva samo iz `aria-label`, jer je vidljivi tekst `aria-hidden`, pa ga ne navodi dvaput.
    - Obje stavke se u STATUS-u samo označe kao riješene.
14. **Dvije stavke iz STATUS-a kod nisu takve kakve STATUS kaže:**
    - **„Add bead se skriva kad je bead neispunjen“.**
      - Stvarno pravilo je `beads.length < slots`. Bead s neispunjenim uvjetom zato zauzima mjesto na popisu, ali po engineu ne zauzima slot.
      - Task 10 to usklađuje s engineom.
    - **Rezerva u istoj niti** već čeka `setTimeout(0)` prije pretrage. Task 7 to zamjenjuje čekanjem na iscrtavanje.

## Datoteke

| Task | Datoteke |
|---|---|
| 1 | `package.json`; `src/styles/fonts.css` (novo), `fonts.test.ts` (novo), `tokens.css`, `global.css`; `src/main.tsx`; `src/components/Header.module.css`; CSS modula s naslovima (Library, Math, Picker, Planner, Torments). |
| 2 | `src/components/TableScroll.tsx` (novo); `WeaponTable.tsx`, `GnosisTable.tsx`, `LibraryPage.module.css`; `MathPage.tsx`, `MathPage.module.css`; testovi. |
| 3 | `src/components/useModalLock.ts` (novo); `Picker.tsx`; naslovi u `sections/*.tsx`; `NumberField.tsx`, `results/TargetControls.tsx`; `TormentsPage.tsx`; `global.css`; testovi. |
| 4 | `src/test/intersectionObserver.ts` (novo); `results/MobileDpsBar.tsx` (novo) s testom; `results/WeaponRows.tsx`, `results/ResultsColumn.tsx`, `Planner.module.css`; `index.html`. |
| 5 | `src/app/RouteErrorBoundary.tsx` (novo) s testom; `src/app/AppRoutes.tsx`; `useOptimizerResult.ts`; `useTormentBuilds.ts`, `BuildCards.tsx`, `BetterSwaps.tsx`, `builder/BuilderContext.tsx`, `builder/BuilderPanel.tsx`; testovi. |
| 6 | `LinkBanner.tsx`, `PlannerPage.tsx`, `BetterSwaps.tsx`, `BuildCards.tsx`, `builder/BuilderButton.tsx`, `builder/BuilderPanel.tsx`; `results/ResultsAnnouncer.tsx` (novo); `results/ResultsColumn.tsx`; testovi. |
| 7 | `queue.ts`, `client.ts`, `useOptimizerResult.ts`, `search.ts`, `builder.ts`; `src/features/torments/useDebouncedValue.ts` (novo); `TormentsPage.tsx`, `SettingsPanel.tsx`, `BuildCards.tsx`, `useTormentBuilds.ts`; testovi. |
| 8 | `vite.config.ts`; `src/features/optimizer/worker.imports.test.ts` (novo). |
| 9 | `useLinkSync.ts`, `PlannerContext.tsx`, `CopyLinkButton.tsx`, `link.ts`; testovi (`PlannerPage.test.tsx`, `link.test.ts`). |
| 10 | `format.ts`; `BuildCards.tsx`; `MathPage.tsx`; `WeaponTable.tsx`; `ItemCard.tsx` i `src/features/library/sections.ts` (novo); `sections/Rosary.tsx`, `Planner.module.css`; `README.md`; testovi. |
| 11 | `builder/BuilderPanel.tsx`, `builder/proposalView.ts`, `Planner.module.css`; `src/features/optimizer/builder.ts`; `MathPage.tsx`; glavni spec; testovi. |

## Sitnice u kodu uz taskove (dizajn §5.8)

Ove stavke iz STATUS-a („Za sljedeće faze“) task radi samo ako ionako dira isti kod. Ostale ostaju u STATUS-u. Svaka obavljena stavka navodi se u izvještaju taska.

| Task | Stavke |
|---|---|
| 3 | **Picker** (faza 3): `onCloseRef` se postavlja u renderu; sintetički `stopPropagation`; uvoz iz `ItemCard`. |
| 5, 6 | **Better swaps** (faza 4): `compareRanked` uspoređuje dobitke točno; suvišna provjera `fromSlug === null`; negativan `limit` reže s kraja; integracijski test ne zaključava tie-break po Backupu. |
| 5, 6, 7 | **Stranica Torments** (faza 4): `partnerChosen` u modulu komponente; Numeral za Gnosis na dva mjesta; picker uvozi `Planner.module.css`; stariji test s klijentom koji nikad ne odgovori. |
| 7 | **Pretraga i worker** (faza 4): redoslijed izjednačenja R-P4 bez testa; `handle.test.ts` s dvije pune pretrage; test „odgovor nakon unmounta“ koji ne može pasti; odgovor s poznatim id-om bez rezultata i greške. |
| 9 | **Stanje i link** (faza 3): `isInitialState` i `encodeLink` nisu memoizirani; akcija s jednakom vrijednošću vraća novi objekt; `MYSTERIUM_LABELS` nije `readonly`; `TargetSchema` i `VariantSchema` su kopije tipova. |
| 2, 10 | **Library** (faze 2b i 4): testovi čitaju ćelije po indeksu; testovi za sortiranje po brojkama iz igre i za bilješke neprijatelja. |
| 10 | **Planer** (faza 3): U+00A0 u očekivanim natpisima `PlannerPage.test.tsx` postaje imenovana konstanta. |
| 11 | **Builder** (faza 4b): testovi buildera r2, r4 i r8; `proposalView` q4. |

---

### Task 1: Font B

**Files:**
- Modify:
  - `package.json`
  - `src/main.tsx`
  - `src/styles/tokens.css`, `src/styles/global.css`
  - `src/components/Header.module.css`
  - `src/features/library/LibraryPage.module.css`
  - `src/features/math/MathPage.module.css`
  - `src/features/planner/Picker.module.css`, `src/features/planner/Planner.module.css`
  - `src/features/torments/Torments.module.css`
- Create: `src/styles/fonts.css`
- Test: `src/styles/fonts.test.ts` (novi)

**Interfaces:**
- Produces: tokeni `--font-display`, `--font-label` i `--font-logo`. Svi kasniji taskovi koriste klasu `label` i naslove `h1`–`h4` s ovim fontovima.

**Vrijednosti** (dizajn §5.2, skica B):
- **`fonts.css`** ima tri pravila `@font-face`:
  1. `"IM Fell DW Pica"`: `font-style: normal`, `font-weight: 400`, `font-display: swap`.
     - `src: url("@fontsource/im-fell-dw-pica/files/im-fell-dw-pica-latin-400-normal.woff2") format("woff2")`
     - `unicode-range: U+0000-002F, U+003A-FFFF`
  2. `"IM Fell DW Pica SC"`: iste postavke.
     - `src: url("@fontsource/im-fell-dw-pica-sc/files/im-fell-dw-pica-sc-latin-400-normal.woff2") format("woff2")`
     - isti `unicode-range`
  3. `"Ballet"`: 400, `swap`.
     - `src: url("@fontsource/ballet/files/ballet-latin-400-normal.woff2") format("woff2")`

  Komentar na vrhu datoteke kaže zašto se izostavljaju znamenke: IM Fell ima samo starinske brojke, pa svaka znamenka pada na EB Garamond.
- **`tokens.css`:**
  - `--font-display: "IM Fell DW Pica", var(--font-serif);`
  - `--font-label: "IM Fell DW Pica SC", var(--font-serif);`
  - `--font-logo: "Ballet", var(--font-serif);`
- **`global.css`:**
  - novo pravilo `h1, h2, h3, h4 { font-family: var(--font-display); font-weight: 400; font-synthesis: none; }`;
  - `.label` postaje `font-family: var(--font-label); text-transform: none; letter-spacing: 0.08em; font-size: 15px; color: var(--text-muted);`.
- **Debljina 400** umjesto 500 ili 600 u naslovnim klasama:
  - Library `.title`;
  - Math `.title` i `.heading`;
  - Picker `.title`;
  - Planner `.heading`;
  - Torments `.title` i `.buildsTitle`.
  - Ostala svojstva tih klasa ostaju. Primjer su verzal, razmak i sjaj naslova Tormenta.
- **Library `.cardTitle`** dobiva `font-family: var(--font-serif);` i zadržava debljinu 600. Imena predmeta ostaju u EB Garamondu (dizajn §5.2).
- **Header `.brand`:** `font-family: var(--font-logo); font-size: 34px; font-weight: 400; letter-spacing: 0; text-transform: none;`. Boja ostaje.
- **`main.tsx`** uvozi `./styles/fonts.css` prije `tokens.css`.

**Koraci:**
- [ ] **Step 1: Install** `npm install @fontsource/im-fell-dw-pica@^5.3.1 @fontsource/im-fell-dw-pica-sc@^5.3.1 @fontsource/ballet@^5.3.1`.
- [ ] **Step 2: Write the failing test** `src/styles/fonts.test.ts`:
  ```ts
  import { readFileSync } from "node:fs";
  import { describe, expect, it } from "vitest";

  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const faces = () => read("./fonts.css").match(/@font-face\s*{[^}]*}/g) ?? [];

  describe("fonts", () => {
    it("keeps the digits out of both IM Fell faces, so every digit is EB Garamond", () => {
      const fell = faces().filter((f) => f.includes('"IM Fell DW Pica'));
      expect(fell).toHaveLength(2);
      for (const f of fell) expect(f).toContain("unicode-range: U+0000-002F, U+003A-FFFF");
    });
    it("loads every font from the installed packages, never from another site", () => {
      expect(faces()).toHaveLength(3);
      for (const f of faces()) expect(f).toMatch(/url\("@fontsource\//);
      expect(read("./fonts.css")).not.toMatch(/https?:/);
    });
    it("gives headings the display font, labels the label font, and Library card titles EB Garamond", () => {
      expect(read("./global.css")).toMatch(/h1,\s*h2,\s*h3,\s*h4\s*{[^}]*font-family:\s*var\(--font-display\)/);
      expect(read("./global.css")).toMatch(/\.label\s*{[^}]*font-family:\s*var\(--font-label\)[^}]*text-transform:\s*none/);
      expect(read("../features/library/LibraryPage.module.css")).toMatch(/\.cardTitle\s*{[^}]*font-family:\s*var\(--font-serif\)/);
    });
  });
  ```
- [ ] **Step 3: Run** `npx vitest run src/styles/fonts.test.ts`. Expected: FAIL, jer `fonts.css` ne postoji.
- [ ] **Step 4: Implement** vrijednosti iznad.
  - `grep -rn 'className="label"\|className={`label\|"label ' src --include=*.tsx` daje oznake koje bi se bez verzala mogle krivo pročitati, npr. kratice napisane malim slovima. Ispravi ih tako da izvorni tekst bude u ispravnom obliku.
  - Takve ispravke navedi u izvještaju.
- [ ] **Step 5: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 6: Visual check.**
  - Build i preview prema Global Constraints. Snimi preko CDP-a, na 1400 × 900, planer s buildom, `#/torments/i`, `#/library/weapons` i `#/math`. Na 390 × 844 snimi zaglavlje.
  - Usporedi sa skicom `font.html`, varijanta B:
    - naslovi su u IM Fell DW Pica;
    - oznake su u malim verzalima;
    - logo je u Balletu;
    - tekst, imena predmeta i znamenke su u EB Garamondu, npr. „v0.9.6“, a ne „vo.9.6“.
  - Pregledaj snimke i navedi ih u izvještaju.
- [ ] **Step 7: Commit** `feat: use the game's fonts for headings, labels and the logo`.

### Task 2: Tablice koje ne šire stranicu

**Files:**
- Create: `src/components/TableScroll.tsx`
- Modify:
  - `src/features/library/WeaponTable.tsx`, `src/features/library/GnosisTable.tsx`, `src/features/library/LibraryPage.module.css`
  - `src/features/math/MathPage.tsx`, `src/features/math/MathPage.module.css`
- Test: `src/features/library/LibraryPage.test.tsx`, `src/features/library/GnosisTable.test.tsx`, `src/features/math/MathPage.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  /** A table's own scroll box: a named region that the keyboard can reach (dizajn §5.1). */
  export function TableScroll(props: {
    className: string;
    labelledBy?: string;
    label?: string;
    children: ReactNode;
  }): JSX.Element;
  ```
  Iscrtava `<div className={className} role="region" tabIndex={0} aria-labelledby={labelledBy} aria-label={label}>`.

**Vrijednosti** (odluka plana 1, dizajn §5.1):
- **`.tableWrap`** (u Library i Math modulima) dobiva `position: relative`. To je uzrok širenja stranice.
- **Desni rub:** sjena na desnom rubu vidi se samo dok desno ima još stupaca.
  - Tehnika je „scroll shadow“: dvije pozadine na samom omotu, jedna s `background-attachment: local`, druga sa `scroll`.
  - Boje su `var(--panel)` i `rgb(0 0 0 / 0.45)`.
- **Prvi stupac:** `.tableWrap :is(th, td):first-child { position: sticky; left: 0; z-index: 1; background: var(--panel); box-shadow: inset -1px 0 0 var(--line-strong); }`.
- **Imena regija:**

  | Tablica | Ime regije |
  |---|---|
  | oružja | `<caption>` „Weapons“ (vizualno skriven, `id` iz `useId`) |
  | Gnosis | `<caption>` „Gnosis levels“ |
  | pretpostavke na `#/math` | `labelledBy="assumptions-heading"` |
  | „Attribute stats“ | `label="Attribute stats"` |
  | „Status durations by rank“ | `label="Status durations by rank"` |

  Sve tablice ostaju imenovane kao i dosad, a tablice oružja i Gnosisa dobivaju ime iz `<caption>`.
- **Podredak „full damage to N m“** u stupcu Range dobiva i `styles.noWrap`.

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // LibraryPage.test.tsx, rendered at /library/weapons as the file's other tests are
  it("puts the weapons table in a named region that the keyboard can reach and that scrolls on its own", () => {
    const region = screen.getByRole("region", { name: "Weapons" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getByRole("table", { name: "Weapons" })).toBeInTheDocument();
  });
  // GnosisTable.test.tsx
  it("puts the Gnosis table in a named region", () => {
    const region = screen.getByRole("region", { name: "Gnosis levels" });
    expect(within(region).getByRole("table", { name: "Gnosis levels" })).toBeInTheDocument();
  });
  // MathPage.test.tsx
  it("puts each table in a named region", () => {
    for (const name of ["Assumptions", "Attribute stats", "Status durations by rank"]) {
      expect(within(screen.getByRole("region", { name })).getByRole("table")).toBeInTheDocument();
    }
  });
  ```
- [ ] **Step 2: Run** te tri datoteke. Expected: FAIL.
- [ ] **Step 3: Implement** `TableScroll` i vrijednosti iznad.
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Visual check** na 390 × 844, s `mobile: true` u CDP-u:
  - Za svaku kategoriju Libraryja i za `#/math` vrijedi `document.documentElement.scrollWidth === 390`. Ispiši brojke u izvještaju.
  - Snimi `#/library/weapons` prije i poslije pomicanja tablice. Ime ostaje lijevo, a sjena nestaje na kraju.
- [ ] **Step 6: Commit** `fix: keep wide tables inside their own scroll box`.

### Task 3: Picker, fokus nakon uklanjanja i imena polja

**Files:**
- Create: `src/components/useModalLock.ts`
- Modify:
  - `src/features/planner/Picker.tsx`
  - `src/features/planner/sections/*.tsx` (naslovi odjeljaka)
  - `src/features/planner/NumberField.tsx`, `src/features/planner/results/TargetControls.tsx`
  - `src/features/torments/TormentsPage.tsx`
  - `src/styles/global.css`
- Test: `src/features/planner/Picker.test.tsx`, `src/features/planner/PlannerPage.test.tsx`, `src/features/torments/TormentsPage.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  /** While mounted: the app root is inert and the page does not scroll (dizajn §5.3). */
  export function useModalLock(): void;
  ```
  - Na mount radi `document.getElementById("root")?.setAttribute("inert", "")` i `document.documentElement.classList.add("modal-open")`. Na unmount oboje vraća.
  - Bez `#root`, npr. u testovima, samo dodaje klasu.
  - `global.css` dobiva `html.modal-open { overflow: hidden; }`.
- Produces: `NumberField` dobiva neobavezni prop `visibleLabel?: string`.
  - Kad postoji, polje stoji u `<label>` s vidljivim `<span className="label">{visibleLabel}</span>`.
  - `aria-label` ostaje kakav jest.
- Produces: naslovi odjeljaka planera imaju `tabIndex={-1}`: Gnosis, Firearms, Spells, Gear, Rosary, Attributes, Torment, Arcana i Prophecies. Task 6 ih koristi kao mete fokusa.

**Ponašanje** (odluka plana 5):
- **Portal i zaključavanje:** Picker se iscrtava kroz `createPortal(…, document.body)` i zove `useModalLock()`.
- **Pozadina** zatvara picker samo ako je i pritisak počeo na njoj.
  - `onPointerDown` pamti je li `e.target === e.currentTarget`.
  - `onClick` zatvara samo kad su oba uvjeta ispunjena.
- **Povratak fokusa:**
  - Na mount, uz `opener`, Picker pamti i `fallback = opener?.closest("section")?.querySelector<HTMLElement>("h2[tabindex='-1']") ?? null`.
  - Na unmount: ako je `opener.isConnected`, fokus ide na njega. Inače ide na `fallback`.
- **Polje udaljenosti** (dizajn §5.3): `TargetControls` daje `visibleLabel="Metres"`. Ime polja ostaje „Distance in metres“.
- **Nepoznati Torment:** `<p>Unknown Torment.</p>` postaje `<h1>Unknown Torment</h1>`.

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // Picker.test.tsx (the search field found as the file's other tests find it)
  it("stays open when a press starts in the panel and ends on the backdrop", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPicker({ onClose });
    await user.pointer([
      { keys: "[MouseLeft>]", target: searchField() },
      { keys: "[/MouseLeft]", target: screen.getByTestId("picker-backdrop") },
    ]);
    expect(onClose).not.toHaveBeenCalled();
  });
  it("makes the page behind it inert and still while it is open, and undoes both when it closes", () => {
    const root = document.body.appendChild(Object.assign(document.createElement("div"), { id: "root" }));
    const { unmount } = render(<PickerHarness />, { container: root });
    expect(root).toHaveAttribute("inert");
    expect(document.documentElement).toHaveClass("modal-open");
    unmount();
    expect(root).not.toHaveAttribute("inert");
    expect(document.documentElement).not.toHaveClass("modal-open");
    root.remove();
  });
  // PlannerPage.test.tsx
  it("puts focus on the Rosary heading after the last bead is removed", async () => {
    // a build with one bead; open its slot, then Remove
    expect(screen.getByRole("heading", { name: "Rosary" })).toHaveFocus();
  });
  it("labels the distance field with visible text", () => {
    expect(screen.getByText("Metres")).toBeVisible();
    expect(screen.getByRole("spinbutton", { name: "Distance in metres" })).toBeInTheDocument();
  });
  // TormentsPage.test.tsx
  it("titles an unknown Torment", () => {
    // rendered at /torments/nope
    expect(screen.getByRole("heading", { level: 1, name: "Unknown Torment" })).toBeInTheDocument();
  });
  ```
- [ ] **Step 2: Run** te datoteke. Expected: FAIL.
- [ ] **Step 3: Implement** ponašanje iznad.
  - Postojeći test „explains an unknown Torment“ prati novi tekst.
  - Testovi koji traže picker unutar containera traže ga kroz `screen`.
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: lock the page behind the picker and keep focus on a named place`.

### Task 4: Traka s Main DPS-om na mobitelu

**Files:**
- Create:
  - `src/test/intersectionObserver.ts`
  - `src/features/planner/results/MobileDpsBar.tsx`
- Modify:
  - `src/features/planner/results/WeaponRows.tsx`, `src/features/planner/results/ResultsColumn.tsx`
  - `src/features/planner/Planner.module.css`
  - `index.html`
- Test: `src/features/planner/results/MobileDpsBar.test.tsx` (novi)

**Interfaces:**
- Consumes: klasu `modal-open` iz Taska 3.
- Produces:
  ```ts
  // src/test/intersectionObserver.ts
  export type FakeEntry = { isIntersecting: boolean; top: number; bottom?: number };
  /** Replaces IntersectionObserver with a fake whose observers fire only on trigger(); restore() puts the old one back. */
  export function installIntersectionObserver(): { trigger(entry: FakeEntry): void; restore(): void };

  // results/MobileDpsBar.tsx
  export function MobileDpsBar(props: { target: RefObject<HTMLElement | null>; label: string; value: string }): JSX.Element;
  ```
  - `trigger` zove svaki živi observer s jednim unosom: `{ isIntersecting, boundingClientRect: { top }, rootBounds: { bottom: bottom ?? 844 }, target }`.

**Ponašanje** (dizajn §5.1, skica A i odluka plana 3):
- **`MobileDpsBar` prati `target.current`:**
  - vidi se samo kad vrijedi `!entry.isIntersecting && entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? window.innerHeight)`;
  - bez `IntersectionObserver` ostaje skrivena.
- **Oznake elemenata:**
  - korijen: `<div className={styles.mobileBar} data-testid="mobile-dps-bar" hidden={!shown}>`;
  - `<p className="label">{label}</p>`;
  - `<p className={`${styles.mobileBarNumber} num`}>{value}</p>`;
  - `<button type="button">Results<span aria-hidden="true"> ↓</span></button>`, s imenom „Results“.
- **Gumb „Results“** radi `results?.scrollIntoView?.({ block: "start" })` i `results?.focus({ preventScroll: true })` za `results = document.getElementById("planner-results")`.
- **`WeaponRows`:**
  - Velika brojka Maina dobiva `ref`.
  - Kad Main ima rezultat i nije onemogućen, `WeaponRows` iscrtava `<MobileDpsBar>`:
    - `label` je `` `Main DPS · ${targetName(main.target, variant)}` ``;
    - `value` je isti tekst kao velika brojka, uključujući „≈ “ za približan način paljbe.
- **`ResultsColumn`:** `<aside>` dobiva `id="planner-results"` i `tabIndex={-1}`.
- **CSS** u `Planner.module.css`:
  - `.mobileBar { display: none; }`
  - unutar postojećeg `@media (max-width: 900px)`:
    - `.mobileBar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 16px calc(12px + env(safe-area-inset-bottom)); background: var(--panel); border-top: 1px solid var(--line-strong); box-shadow: 0 -10px 24px rgb(0 0 0 / 0.55); }`
    - `.mobileBar[hidden] { display: none; }`
    - `:global(html.modal-open) .mobileBar { display: none; }`
  - `.mobileBarNumber { margin: 0; font-size: 30px; line-height: 1.05; color: var(--gold-bright); }`
- **`index.html`:** viewport postaje `width=device-width, initial-scale=1.0, viewport-fit=cover`.

**Koraci:**
- [ ] **Step 1: Write the failing tests** u `MobileDpsBar.test.tsx`.
  - Planer se iscrtava kao u `PlannerPage.test.tsx`, na adresi `at(s)` za `s = stateWith({ main: ["midas", 3] })`, s optimizer klijentom koji nikad ne odgovori.
  - `io` je `installIntersectionObserver()`. U `afterEach` poziva se `io.restore()`.
  ```ts
  it("shows the Main DPS and its target while the number is below the screen", () => {
    act(() => io.trigger({ isIntersecting: false, top: 2000 }));
    const bar = screen.getByTestId("mobile-dps-bar");
    expect(bar).toBeVisible();
    expect(within(bar).getByText("Main DPS · Crowd")).toBeInTheDocument();
    const main = evaluateBuild(s.build, s.scenario, gameData).main!;
    expect(within(bar).getByText(formatDps(main.sustainedDps))).toBeInTheDocument();
  });
  it("hides while the number is on the screen or above it", () => {
    act(() => io.trigger({ isIntersecting: true, top: 300 }));
    expect(screen.getByTestId("mobile-dps-bar")).not.toBeVisible();
    act(() => io.trigger({ isIntersecting: false, top: -50 }));
    expect(screen.getByTestId("mobile-dps-bar")).not.toBeVisible();
  });
  it("is not there without a Main weapon", () => {
    // planner rendered empty
    expect(screen.queryByTestId("mobile-dps-bar")).toBeNull();
  });
  it("stays hidden where IntersectionObserver does not exist", () => {
    // without installIntersectionObserver()
    expect(screen.getByTestId("mobile-dps-bar")).not.toBeVisible();
  });
  it("moves focus to the results with its button", async () => {
    const user = userEvent.setup();
    act(() => io.trigger({ isIntersecting: false, top: 2000 }));
    await user.click(within(screen.getByTestId("mobile-dps-bar")).getByRole("button", { name: "Results" }));
    expect(screen.getByRole("complementary", { name: "Results" })).toHaveFocus();
  });
  ```
- [ ] **Step 2: Run** `npx vitest run src/features/planner/results/MobileDpsBar.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** ponašanje iznad.
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Visual check** na 390 × 844 preko CDP-a, s buildom iz `scratchpad/phase4b/fix-payload.txt`:
  - Snimi tri stanja:
    - vrh stranice, kad se traka vidi;
    - stranicu pomaknutu do brojke, kad je traka skrivena;
    - stranicu pomaknutu do footera, kad je traka skrivena.
  - Gumb „Results“ dovodi rezultate na vrh.
  - Na 1400 px traka se ne vidi.
- [ ] **Step 6: Commit** `feat: keep the Main DPS on a phone's screen while the build is edited`.

### Task 5: Error boundary i „Try again“

**Files:**
- Create: `src/app/RouteErrorBoundary.tsx`
- Modify:
  - `src/app/AppRoutes.tsx`
  - `src/features/optimizer/useOptimizerResult.ts`
  - `src/features/torments/useTormentBuilds.ts`, `src/features/torments/BuildCards.tsx`
  - `src/features/planner/results/BetterSwaps.tsx`
  - `src/features/planner/builder/BuilderContext.tsx`, `src/features/planner/builder/BuilderPanel.tsx`
- Test:
  - `src/app/RouteErrorBoundary.test.tsx` (novi)
  - `src/features/optimizer/OptimizerContext.test.tsx`
  - `src/features/torments/BuildCards.test.tsx`
  - `src/features/planner/PlannerPage.test.tsx`
  - `src/features/planner/builder/BuilderPanel.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  export class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }>;
  export function useOptimizerResult(request: OptimizerRequest | null): OptimizerState & { retry: () => void };
  ```
  - **`retry()`** podiže brojač pokušaja. Brojač je u ovisnostima efekta, a spremljeni ishod vrijedi samo za isti ključ i isti pokušaj. Tako se ponovno pita i za isti zahtjev (4b r1, odluka plana 6).
  - **`useTormentBuilds`** vraća i `retry`.
  - **`BuilderContext`** izlaže `retry` iz svog `useOptimizerResult`.
- **`RouteErrorBoundary`:**
  - `getDerivedStateFromError` daje `{ failed: true }`, a `componentDidCatch` piše `console.error("Page failed:", error)`.
  - Zamjenski sadržaj je funkcijska komponenta u istoj datoteci:
    ```tsx
    <section>
      <h1>Something went wrong</h1>
      <p>This page hit an unexpected error.</p>
      <p><Link to="/planner" onClick={() => dispatch({ type: "reset" })}>Back to planner</Link></p>
    </section>
    ```
    `dispatch` dolazi iz `usePlanner()`.
- **`Layout`** u `AppRoutes.tsx` piše `<main><RouteErrorBoundary key={location.key}><Outlet /></RouteErrorBoundary></main>`, uz `const location = useLocation()`.

**Tekstovi uz greške:**
- **Torments** (`BuildCards`): `<p role="alert">The best builds could not be computed.</p>`, a iza njega `<button type="button">Try again</button>`, koji zove `retry`.
- **Better swaps:** greška prelazi s `role="status"` na `role="alert"` i zadržava tekst „Better swaps could not be computed.“. Iza nje dolazi „Try again“.
- **Builder** (`BuilderPanel`, grana greške): iza „The build could not be computed.“ dolazi „Try again“ (`retry` iz konteksta), pa „Close“.

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // RouteErrorBoundary.test.tsx
  // Harness: MemoryRouter at /boom; PlannerProvider; a component that reads useLocation() and renders
  // <RouteErrorBoundary key={location.key}><Routes>/boom → <Thrower/>, /planner → <MainProbe/>, /library → <p>library</p></Routes></RouteErrorBoundary>.
  // MainProbe shows state.build.weapons.main?.slug ?? "none"; console.error is spied and silenced.
  it("shows a message in place of a page that throws, and logs the error", () => {
    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });
  it("opens an empty planner from Back to planner", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("link", { name: "Back to planner" }));
    expect(screen.getByTestId("main")).toHaveTextContent("none");
  });
  // OptimizerContext.test.tsx
  it("asks again after retry, even for the same request", async () => {
    // a client whose first request rejects and whose second answers
    // status: "error" → retry() → "computing" → "done", and the client was asked twice
  });
  // BuildCards.test.tsx
  it("shows the cards after Try again", async () => { /* a client that rejects once, then answers */ });
  // PlannerPage.test.tsx
  it("computes the better swaps again after Try again", async () => { /* same client pattern */ });
  // BuilderPanel.test.tsx
  it("computes the build again after Try again", async () => { /* same client pattern */ });
  ```
- [ ] **Step 2: Run** te datoteke. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS. Postojeći test „says so when the best builds could not be computed“ ostaje zelen.
- [ ] **Step 5: Commit** `feat: show a message instead of a blank page, and let failed searches try again`.

### Task 6: Fokus, područja stanja i najava rezultata

**Files:**
- Create: `src/features/planner/results/ResultsAnnouncer.tsx`
- Modify:
  - `src/features/planner/LinkBanner.tsx`, `src/features/planner/PlannerPage.tsx`
  - `src/features/planner/results/BetterSwaps.tsx`, `src/features/planner/results/ResultsColumn.tsx`
  - `src/features/torments/BuildCards.tsx`
  - `src/features/planner/builder/BuilderButton.tsx`, `src/features/planner/builder/BuilderPanel.tsx`
- Test:
  - `src/features/planner/results/ResultsAnnouncer.test.tsx` (novi)
  - `src/features/planner/PlannerPage.test.tsx`
  - `src/features/torments/BuildCards.test.tsx`
  - `src/features/planner/builder/BuilderPanel.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  /** Tells a screen reader the new Main DPS once the changes settle (dizajn §5.3). */
  export function ResultsAnnouncer(props: { text: string }): JSX.Element;
  ```
  - Iscrtava `<p role="status" className={styles.visuallyHidden}>{said}</p>`.
  - Na prvi render pamti `text` kao već rečen i ne pokazuje ništa.
  - Svaka promjena `text` ponovno pokreće sat od 1.000 ms. Kad istekne, a `text` nije prazan i razlikuje se od zadnjeg rečenog, `said` postaje `text`.
  - `ResultsColumn` ga iscrtava s ``text={main ? `Main DPS ${formatDps(main.sustainedDps)}` : ""}``.

**Ponašanje** (dizajn §5.3):
- **`PlannerPage`:** `<h1>` dobiva `id="planner-title"` i `tabIndex={-1}`.
- **`LinkBanner`:**
  - `<div role="status">` je uvijek na stranici, a sadržaj trake ulazi u njega tek kad ima napomena.
  - Nakon „Dismiss“ fokus ide na `#planner-title`.
- **`BetterSwaps`:**
  - Jedno trajno `<p role="status">` s tekstom „Computing better swaps…“ dok se računa, a inače prazno. Dosadašnje skriveno „Calculating better swaps“ nestaje.
  - Taj tekst je vidljiv kad još nema popisa, a skriven (`visuallyHidden`) kad je stari popis na ekranu.
  - Odjeljak dobiva `tabIndex={-1}`, a nakon Applyja fokus ide na njega.
- **`BuildCards`:** trajno `<p role="status">` s tekstom „Computing the best builds…“ dok se računa, a inače prazno.
- **`BuilderButton`:** trajno `<p role="status">` s tekstom „Computing the build…“ dok se računa, a inače prazno.
- **4b N-e:** kad promjena stanja zatvori otvoreni prijedlog dok je fokus u panelu, fokus ide na gumb „Build the rest around these weapons“.
  - `BuilderPanel` to radi u čišćenju `useLayoutEffect`. To čišćenje teče prije uklanjanja DOM-a, pa još može provjeriti `panel.contains(document.activeElement)`.
  - Za fokus koristi isti `buttonRef` kao Cancel.

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // ResultsAnnouncer.test.tsx (fake timers)
  it("says nothing at first", () => {
    render(<ResultsAnnouncer text="Main DPS 91.8" />);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("status")).toHaveTextContent("");
  });
  it("says the new Main DPS one second after the last change", () => {
    const { rerender } = render(<ResultsAnnouncer text="Main DPS 91.8" />);
    rerender(<ResultsAnnouncer text="Main DPS 95.0" />);
    act(() => vi.advanceTimersByTime(999));
    expect(screen.getByRole("status")).toHaveTextContent("");
    rerender(<ResultsAnnouncer text="Main DPS 97.3" />);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toHaveTextContent("Main DPS 97.3");
  });
  // PlannerPage.test.tsx
  it("puts focus on the page title after Dismiss", async () => {
    // a link with an invalid value, then Dismiss
    expect(screen.getByRole("heading", { level: 1, name: "Planner" })).toHaveFocus();
  });
  it("keeps focus in Better swaps after Apply", async () => {
    // a client that answers with one swap; click its Apply
    expect(screen.getByRole("region", { name: "Better swaps" })).toHaveFocus();
  });
  it("has the link's status region before any note arrives", () => {
    // empty planner: the region exists and is empty
  });
  // BuildCards.test.tsx
  it("keeps one status region on the page before, during and after computing", async () => { /* manual client */ });
  // BuilderPanel.test.tsx
  it("returns focus to the builder button when a change closes an open proposal", async () => {
    // proposal open (title focused), then a dispatch from a probe outside the panel changes the state
    expect(screen.getByRole("button", { name: "Build the rest around these weapons" })).toHaveFocus();
  });
  ```
- [ ] **Step 2: Run** te datoteke. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: keep focus on named places and tell screen readers what changed`.

### Task 7: Zahtjevi optimizera

**Files:**
- Modify:
  - `src/features/optimizer/queue.ts`, `client.ts`, `useOptimizerResult.ts`, `search.ts`, `builder.ts`
  - `src/features/torments/TormentsPage.tsx`, `SettingsPanel.tsx`, `BuildCards.tsx`, `useTormentBuilds.ts`
- Create: `src/features/torments/useDebouncedValue.ts`
- Test:
  - `src/features/optimizer/queue.test.ts`, `client.test.ts`, `OptimizerContext.test.tsx`, `search.test.ts`
  - `src/features/torments/useDebouncedValue.test.ts` (novi)
  - `src/features/torments/BuildCards.test.tsx`, `TormentsPage.test.tsx`

**Interfaces:**
- Consumes: `retry` iz Taska 5. Ostaje kakav jest.
- Produces:
  ```ts
  // queue.ts
  export type OptimizerClient = {
    request(r: OptimizerRequest, signal?: AbortSignal): Promise<OptimizerResult | null>;
    dispose(): void;
  };
  // useDebouncedValue.ts
  /** The last value that stayed unchanged for `ms`; pending while a newer value waits. */
  export function useDebouncedValue<T>(value: T, ms: number): { value: T; pending: boolean };
  // search.ts
  export { EPSILON, GEAR_SLOTS, GEAR_KINDS, finiteOrZero, gains };
  ```

**Ponašanje** (dizajn §5.4, odluke plana 7 i 8):
- **Red, isti ključ:** ključ je `JSON.stringify(r)`. Zahtjev jednak onome koji se izvodi u njegovoj vrsti dobiva obećanje tog posla. Posao koji čeka u istoj vrsti tada se izbacuje i razrješava s `null`.
- **Red, `signal`:**
  - Otkazan dok čeka, posao se izbacuje i razrješava s `null`.
  - Kad se već izvodi, otkazivanje se zanemaruje. Odgovor ionako stiže, a hook ga ne pokazuje.
- **Klijenti:** `createInlineClient` i `createWorkerClient` prosljeđuju `signal`.
- **Hook:** `useOptimizerResult` za svako pokretanje efekta stvara `AbortController`, šalje `controller.signal` i u čišćenju zove `controller.abort()`.
- **Weak spot na stranici Torments:**
  - `TormentsPage` drži upisanu vrijednost za polje, a postavke grade `useDebouncedValue(weakSpot, 250).value`.
  - `BuildCards` dobiva `waiting={pending}`. Dok čeka, pokazuje „Computing the best builds…“, a ne kartice.
- **Alpha:**
  - `useTormentBuilds` šalje kopiju `alphaModifiers` sortiranu s `.sort()`.
  - Prije toga provjeri da engine kombinira modifikatore neovisno o redoslijedu. Dovoljan je test koji uspoređuje `evaluateBuild` za dva redoslijeda istih modifikatora.
  - Ako ne kombinira tako, ne sortiraj, nego to prijavi kao BLOCKED.
- **Rezerva u istoj niti:**
  - `inlineRunner` prije `handleRequest` čeka iscrtavanje: dvostruki `requestAnimationFrame` kad postoji, inače `setTimeout` od 30 ms.
  - Zamjenjuje dosadašnji `setTimeout(0)`.
- **Budžet:** u `search.test.ts`, „stays within the engine-call budget“, granica `60_000` postaje `30_000`. Kod pretrage se ne mijenja.
- **4b N-f/n4:**
  - `search.ts` izvozi gornje ime.
  - `builder.ts` briše svoje kopije `EPSILON`, `GEAR_SLOTS`, `GEAR_KINDS` i `finiteOrZero` i uvozi ih.
  - `isBetter` zamjenjuje s `gains` samo ako je značenje isto. To provjeri čitanjem obje funkcije, a ako se razlikuju, `isBetter` ostaje uz komentar zašto.

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // queue.test.ts (execute is a manual deferred per call)
  it("answers a request equal to the running one with that job's answer, and drops the one waiting", async () => {
    // ask A (runs), ask B (waits), ask A again
    // execute ran once; resolving A answers both A promises with the same result; B resolves null; execute never ran B
  });
  it("drops a waiting request whose signal aborts, and resolves it null", async () => {
    // ask A (runs), ask B with controller.signal (waits), controller.abort()
    // B resolves null; once A resolves, execute is not called again
  });
  // OptimizerContext.test.tsx
  it("aborts its waiting request when the component goes away", () => {
    // a client that records the signal it gets; unmount the component
    // expect(signal.aborted).toBe(true)
  });
  // useDebouncedValue.test.ts (fake timers)
  it("gives a value once it has stayed for the delay, and is pending meanwhile", () => {
    // value 0.4 → change to 0.5 → { value: 0.4, pending: true }; advance 249 → same; advance 1 → { value: 0.5, pending: false }
  });
  // BuildCards.test.tsx (fake timers, manual client, weak spot not default so the page asks)
  it("asks 250 ms after the last weak-spot keystroke and shows Computing meanwhile, never the old cards", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    const before = client.asked.length;
    await user.clear(field);
    await user.type(field, "5");
    await user.type(field, "5");
    expect(client.asked.length).toBe(before);
    expect(screen.getByText("Computing the best builds…")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Open in planner/ })).toBeNull();
    act(() => vi.advanceTimersByTime(250));
    expect(client.asked.length).toBe(before + 1);
    expect(client.asked.at(-1)!.request).toMatchObject({ kind: "torment", settings: { weakSpot: 0.55 } });
  });
  it("asks once for the same three Alpha modifiers chosen in another order", async () => { /* pick A, B, C; reset; pick C, A, B; the two requests are equal */ });
  // client.test.ts (replaces "runs a request on a timer, so the page can show Computing first")
  it("waits for a paint before it runs a request in the page, so Computing shows first", async () => {
    // the request does not run synchronously nor after a microtask; it has run after 60 ms
  });
  ```
  - Postojeći test „shows the answer to the newest settings, never an older one, whatever order the answers come in“ mora i dalje imati dva zahtjeva koji se preklapaju.
  - Zato između dvije izmjene weak spota, i nakon druge, pomakni sat za 250 ms.
- [ ] **Step 2: Run** te datoteke. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS. Testovi buildera se ne mijenjaju.
- [ ] **Step 5: Run** `npm run data:torments`, a zatim `git diff --exit-code src/data/0.9.6/torment-builds.json`. Expected: izlazni kod 0, tj. datoteka je ista do bajta.
- [ ] **Step 6: Commit** `feat: wait for the weak spot to settle, share running searches and drop unneeded ones`.

### Task 8: Podaci i biblioteke u zasebnim chunkovima

**Files:**
- Modify: `vite.config.ts`
- Create: `src/features/optimizer/worker.imports.test.ts`

**Vrijednosti** (dizajn §4.5 i §5.4, odluka plana 9):
```ts
build: {
  rolldownOptions: {
    output: {
      codeSplitting: {
        groups: [
          { name: "data", test: /[\\/]src[\\/]data[\\/]/ },
          { name: "vendor", test: /[\\/]node_modules[\\/](react|react-dom|react-router|scheduler|zod|lz-string)[\\/]/ },
        ],
      },
    },
  },
},
```

**Koraci:**
- [ ] **Step 1: Measure before.** Na BASE commitu taska izmjeri dvije stvari:
  1. **Vrijeme do prikaza planera:**
     - build i preview prema Global Constraints;
     - CDP s `Emulation.setCPUThrottlingRate({ rate: 4 })`;
     - tri učitavanja `#/planner`;
     - `performance.now()` u trenutku kad postoji `section[aria-label="Build"]`;
     - zapiši medijan.
  2. **Trajanje `GameDataSchema.parse`:**
     - skripta u scratchpadu, pokrenuta kroz `npx tsx`;
     - medijan od 10 poziva na istim ulazima kao u `src/data/index.ts`.
- [ ] **Step 2: Write the failing test** `worker.imports.test.ts`:
  ```ts
  // Walks the static relative imports from worker.ts: `import … from "…"`, `export … from "…"` and `import "…"`.
  // `import type`, `export type` and an import whose every specifier is `type` are type-only and skipped.
  // "./x" resolves to x.ts, x.tsx or x/index.ts. Paths are relative to the repository root, with "/" separators.
  it("never reaches the game data from the worker", () => {
    const reached = importsFrom("src/features/optimizer/worker.ts");
    expect(reached).toContain("src/features/optimizer/handle.ts");
    expect(reached.filter((p) => p === "src/data/index.ts" || p.startsWith("src/data/0.9.6/"))).toEqual([]);
  });
  ```
  - Test prolazi već danas, jer je to čuvar koji dosad nije postojao.
  - Zato provjeri da zna pasti: privremeno dodaj `import "../../data";` u `handle.ts`, pokreni test i očekuj FAIL. Zatim makni import.
- [ ] **Step 3: Implement** postavku iznad.
- [ ] **Step 4: Run** `npx vitest run`, `npx tsc --noEmit` i `npm run build`. Expected:
  - PASS;
  - build ne ispisuje upozorenje „Some chunks are larger than 500 kB“;
  - `grep -c "Fireballs" dist/assets/worker-*.js` daje 0.
  - Popis `dist/assets/*.js` s veličinama ide u izvještaj.
- [ ] **Step 5: Measure after** kao u Stepu 1.
  - Vrijeme do prikaza ne smije porasti za više od 10 %.
  - Ako `GameDataSchema.parse` × 4 prelazi 100 ms, to ide u izvještaj za STATUS, a kod se ne mijenja (dizajn §9.9).
- [ ] **Step 6: Commit** `perf: split the game data and the libraries into their own chunks`.

### Task 9: Povijest preglednika, link i polje za kopiranje

**Files:**
- Modify:
  - `src/features/planner/useLinkSync.ts`
  - `src/features/planner/CopyLinkButton.tsx`
  - `src/features/planner/link.ts`
- Test:
  - `src/features/planner/PlannerPage.test.tsx` (blok „share links“)
  - `src/features/planner/link.test.ts`

**Ponašanje** (dizajn §5.5 i §5.6):
- **Start over usred prozora od 200 ms:**
  - Upis koji čeka najprije se zapiše kao replace, a tek onda ide push na `/planner`.
  - Back zato vraća zadnju verziju builda.
- **Forward na `/planner`:**
  - Pomak Back/Forward (`useNavigationType() === "POP"`) na `/planner` učitava prazan build i briše napomene.
  - Klik na link „Planner“ (PUSH) i dalje zadržava build.
- **Otvaranje linka:** dekodiranje ide u `useLayoutEffect`, a ne u `useEffect`, pa se prazan build ne iscrta ni na jedan frame. To jsdom ne može provjeriti, pa ostaje recenzentu.
- **Polje za kopiranje:**
  - Polje nakon neuspjelog kopiranja nema `autoFocus`. Fokus dobiva preko `ref` odmah nakon neuspjeha.
  - Stanje neuspjeha briše se kad adresa izađe iz planera.
- **Napomene linka:**
  - Negativan, necijeli i prevelik tier arcanuma daju isti tekst: `` `Arcana: ${name} had an invalid tier and was reset to the lowest tier.` ``.
  - Backup jednak Mainu, uz nevaljan Mysterium, daje samo napomenu `` `Backup: ${name} is already the Main weapon, so the slot was emptied.` ``.
- **Rijedak slučaj F-l:**
  - Pokušaj test u jsdomu: adresa se promijeni dok upis čeka, a router kasnije javi svoju adresu.
  - Ako se slučaj ne može pouzdano složiti, ostaje parkiran, a izvještaj kaže zašto.

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // PlannerPage.test.tsx, describe("share links")
  it("keeps the latest change when Start over follows it inside the 200 ms window", async () => {
    // open at(A); type a new Faith value; click "Start over" at once; browser Back
    // the Faith field shows the new value
  });
  it("empties the build again when Forward returns to Start over's /planner", async () => {
    // open at(A); Start over; Back (A is back); Forward
    // the path is /planner and the Main slot is "Main: empty"
  });
  it("keeps the build when the Planner link is clicked from the Library", async () => { /* … */ });
  it("does not show the share field again after the Library and back", async () => {
    // copying fails → the "Share link" field has focus; go to the Library; back to the planner
    expect(screen.queryByRole("textbox", { name: "Share link" })).toBeNull();
  });
  // link.test.ts
  it("words every invalid arcanum tier the same way", () => {
    // tiers -1, 1.5 and one above the arcanum's tiers: each gives exactly
    // `Arcana: ${name} had an invalid tier and was reset to the lowest tier.`
  });
  it("gives one note for a Backup equal to the Main with an invalid Mysterium", () => {
    // notes equal [`Backup: ${name} is already the Main weapon, so the slot was emptied.`]
  });
  ```
  Postojeći test „opens an arcanum tier above the arcanum's tiers at the first tier, with a note“ prati novi tekst.
- [ ] **Step 2: Run** te datoteke. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS. Svi postojeći testovi linka, Backa i Start overa ostaju zeleni.
- [ ] **Step 5: Commit** `fix: keep the browser history and the link notes consistent`.

### Task 10: Brojevi, tekstovi i sitnice

**Files:**
- Create:
  - `src/features/library/wikiMark.ts`
  - `src/features/library/sections.ts`
- Modify:
  - `src/features/planner/format.ts`
  - `src/features/torments/BuildCards.tsx`
  - `src/features/math/MathPage.tsx`
  - `src/features/library/WeaponTable.tsx`, `src/features/library/ItemCard.tsx`
  - `src/features/planner/sections/Rosary.tsx`, `src/features/planner/Planner.module.css`
  - `README.md`
- Test:
  - `src/features/planner/format.test.ts`
  - `src/features/library/wikiMark.test.ts` (novi), `src/features/library/sections.test.ts` (novi)
  - `src/features/library/LibraryPage.test.tsx`
  - `src/features/math/MathPage.test.tsx`
  - `src/features/planner/PlannerPage.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  // format.ts
  export const DASH = "—";
  // wikiMark.ts
  /** True only when the game's value differs from the wiki's beyond the wiki's own rounding or cutting. */
  export function differsFromWiki(game: number, wiki: number): boolean;
  // sections.ts
  /** A section's plain part name, without side or index (odluka plana 10). */
  export function sectionBase(raw: string): string;
  /** Weak-spot items; sections with the same base and multiplier merge into one. */
  export function weakSpotItems(crits: readonly { name: string; multiplier: number }[]): string[];
  ```

**Pravila:**
- **`formatDps`:**
  - Najprije zaokružuje na jednu decimalu.
  - Ako je zaokružena vrijednost po apsolutnom iznosu 100 ili veća, prikazuje se kao cijeli broj.
- **`formatDelta`:**
  - Postotak se jednako zaokružuje: od 10 % nadalje je cijeli broj.
  - Kad je baza ≤ 0, razlika manja od 0,05 daje `DASH`.
- **`differsFromWiki`:**
  - `d` je broj decimala u `String(wiki)`.
  - Vrijednosti su iste ako `game` zaokružen ili odrezan na `d` decimala daje `wiki`, uz toleranciju 1e-9.
  - `WeaponTable` ga koristi za svih šest brojčanih stupaca.
- **`sectionBase`** radi po ovoj tablici:

  | Sekcije | Ime |
  |---|---|
  | `Arm_L`, `Arm_R` | Arm |
  | `Skull`, `Skull_LF`, `Skull_LB`, `Skull_RF`, `Skull_RB` | Skull |
  | `WingL`, `WingLB`, `WingR`, `WingRB` | Wing |
  | `HeadSpore1`, `HeadSpore2`, `HeadSpore3` | Head spore |
  | `handCrit` | Hand |
  | `legsCrit` | Legs |
  | `Crit` | Weak spot |
  | `Baloon` | Balloon |
  | `head`, `Head` | Head |

  - Svako drugo ime dobiva veliko prvo slovo, a `_` i granice camelCase riječi postaju razmaci. Primjer: `MainBody` daje „Main body“.
- **`weakSpotItems`:**
  - Grupira po osnovnom imenu i množitelju, redom prvog pojavljivanja.
  - Tekst je `` `${base} ×${m}` ``, a za više sekcija `` `${base} (${n} spots) ×${m}` ``.
  - `m` se piše kao danas (`trimNum`).
  - `ItemCard.weakSpotLines` koristi obje funkcije. I redak „no bonus“ koristi `sectionBase`.
- **Rosary:**
  - „Add bead“ se vidi kad je beadova koji zauzimaju slot manje od broja slotova, a cijeli popis je kraći od najvećeg broja beadova u linku (`Math.max(0, ...gameData.gnosis.map((g) => g.rosarySlots))`).
  - Slot ne zauzima bead s upozorenjem `beadRequirementsUnmet`, `unknownItem` ili `duplicateItem`. Rosary već čita ta upozorenja.
- **CSS:**
  - `.bead.slotEmpty::before { content: none; }`, da prazan slot „Add bead“ nema kuglicu;
  - iza pravila `.beadOff .slot` dolazi `.beadOff .slot:hover` s istom bojom ruba kao `.slot:hover`.
- **`BuildCards`** za praznu karticu koristi `DASH` umjesto U+2013.
- **`#/math`:** neprelomivi razmak (U+00A0) stoji između broja i jedinice ili brojane riječi:
  - u `pct()`, ispred `%`;
  - ispred „m“ u retcima o pravilu dometa i u „aimed range … m“;
  - ispred „s“ u tablici trajanja statusa;
  - u „5 rosary slots“.
- **README**, u „Planner and share links“, dobiva tri rečenice:
  - „A share link holds at most 4,096 characters.“
  - „The bar above a link lists at most 5 notes and counts the rest.“
  - „Start over is a new history entry, so the browser's Back brings the build back.“

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // format.test.ts
  it("shows a value that rounds to 100 as a whole number", () => {
    expect(formatDps(99.96)).toBe("100");
    expect(formatDps(99.94)).toBe("99.9");
    expect(formatDps(-99.96)).toBe("−100");
  });
  it("shows a change that rounds to 10 % as a whole number, and hides a change too small to show", () => {
    expect(formatDelta(9.96, 100)).toBe("+10 %");
    expect(formatDelta(9.94, 100)).toBe("+9.9 %");
    expect(formatDelta(0.04, 0)).toBe(DASH);
    expect(formatDelta(0.06, 0)).toBe("+0.1");
  });
  // wikiMark.test.ts
  it("does not mark a value the wiki only rounded or cut", () => {
    expect(differsFromWiki(4.17, 4.1)).toBe(false);
    expect(differsFromWiki(4.17, 4.2)).toBe(false);
    expect(differsFromWiki(2.25, 2.2)).toBe(false);
    expect(differsFromWiki(38, 38)).toBe(false);
  });
  it("marks a value that really differs", () => {
    expect(differsFromWiki(4.3, 4.1)).toBe(true);
    expect(differsFromWiki(13, 12)).toBe(true);
  });
  // sections.test.ts
  it("names a section by its part", () => {
    expect(sectionBase("Skull_LF")).toBe("Skull");
    expect(sectionBase("WingRB")).toBe("Wing");
    expect(sectionBase("HeadSpore2")).toBe("Head spore");
    expect(sectionBase("handCrit")).toBe("Hand");
    expect(sectionBase("MainBody")).toBe("Main body");
    expect(sectionBase("Baloon")).toBe("Balloon");
  });
  it("merges sections with the same part and multiplier", () => {
    const skulls = ["Skull_LF", "Skull_LB", "Skull_RF", "Skull_RB"].map((name) => ({ name, multiplier: 2.25 }));
    expect(weakSpotItems([...skulls, { name: "Head", multiplier: 1.8 }])).toEqual(["Skull (4 spots) ×2.25", "Head ×1.8"]);
  });
  // LibraryPage.test.tsx (enemies)
  it("lists the Concelebrant's weak spots by part, without raw section names", () => {
    // the Concelebrant card's text contains "Skull (4 spots) ×" and no "_"
  });
  // MathPage.test.tsx
  it("keeps every number with its unit", () => {
    expect(document.body.textContent).not.toMatch(/\d (m|s|%)(?![A-Za-z])/);
    expect(document.body.textContent).toContain("5 rosary slots");
  });
  // PlannerPage.test.tsx
  it("offers another bead when a bead's requirements are not met", () => {
    // Gnosis 0 (one slot) and one bead whose requirements attributes 0 do not meet, found in the test from gameData
    expect(screen.getByRole("button", { name: "Add bead" })).toBeInTheDocument();
  });
  ```
- [ ] **Step 2: Run** te datoteke. Expected: FAIL.
- [ ] **Step 3: Implement.** Postojeći testovi koji očekuju „100.0“, „+10.0 %“ ili oznaku `*` za samo odrezanu vrijednost prate nova pravila. Svaku takvu izmjenu navedi u izvještaju.
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Visual check:**
  - Rosary na 1400 px: prazan slot „Add bead“ bez kuglice;
  - bead izvan slota dobiva boju ruba kad je miš iznad njega;
  - Concelebrant u Libraryju.
- [ ] **Step 6: Commit** `fix: tidy edge numbers, wiki marks, weak-spot names and rosary details`.

### Task 11: Panel buildera prema mockupu A i ostaci 4b

**Files:**
- Modify:
  - `src/features/planner/builder/BuilderPanel.tsx`, `src/features/planner/builder/proposalView.ts`
  - `src/features/planner/Planner.module.css`
  - `src/features/optimizer/builder.ts`
  - `src/features/math/MathPage.tsx`
  - `docs/superpowers/specs/2026-12-04-buildfire-design.md`
- Test:
  - `src/features/planner/builder/proposalView.test.ts`, `src/features/planner/builder/BuilderPanel.test.tsx`
  - `src/features/optimizer/builder.test.ts`
  - `src/features/math/MathPage.test.tsx`

**Vrijednosti** (mockup A, dizajn §5.7, odluke plana 11 i 12):
- **Glava panela:**
  - `<div className={styles.builderHead}>` sadrži `<p className={`${styles.builderNumber} num`}>` s novim Main DPS-om i `<p className={styles.builderSummary}>` sa sažetkom.
  - `.builderHead { display: flex; align-items: baseline; gap: 10px; margin-top: 4px; }`
  - `.builderNumber { margin: 0; font-size: 30px; line-height: 1.1; color: var(--gold-bright); }`
  - `.builderSummary { margin: 0; font-size: 13px; color: var(--text-muted); }`
- **Redovi:**
  - `.builderRows { display: grid; grid-template-columns: 88px 1fr; gap: 3px 10px; margin: 8px 0; font-size: 14px; }`
  - `dt` je u `--text-muted`, a `dd` u `--text`.
  - Dio teksta iza prvog „ → “, i cijeli redak koji počinje s „+ “, ide u `<span className={styles.builderTo}>`, gdje je `.builderTo { color: var(--gold-bright); }`.
- **Napomena:** jedan `<p className={styles.builderNote}>` s „Kept: …“ (kad ga ima) i rečenicom „New weapons, spells and items at Mysterium III.“.
  - `.builderNote { margin: 6px 0 8px; font-size: 13px; color: var(--text-muted); }`
- **4b N-a:** kad `formatDelta(mainAfter - mainBefore, mainBefore)` daje `DASH`, sažetak je `` `Main DPS stays at ${formatDps(mainAfter)}` ``.
- **4b N-b, redak Prophecy:**
  - Kad je `p.average` konačan, a `formatDelta(p.average, mainAfter)` daje `DASH`, dio o prosjeku glasi `"under +0.1 % on average"`.
  - Kad `p.average` nije konačan, dio o prosjeku izostaje.
  - Dijelovi se spajaju s `" · "`.
- **4b N-c:** `builderSpec.locked` sadrži samo igračeve beadove izvan matematike koji sada zauzimaju slot.
  - Po pravilu enginea (`src/engine/resolve.ts:120-136`) to je prvih `rosarySlots` beadova koji su poznati, neponovljeni i kojima su uvjeti ispunjeni. Komentar navodi to pravilo, a engine se ne mijenja.
  - Bead izvan matematike koji nema slot ostaje u prijedlogu, iza beadova koje builder složi.
- **t1, `#/math` „Not in math“:** `<li>Prophecies and omens</li>` postaje dvije stavke:
  - `<li>Omens</li>`;
  - `<li>Prophecies: the builder picks them by the Arcana they can bring, but they never change the DPS</li>`.
- **t2, glavni spec (redak 218):** „…, a Prophecies ne ulaze u izračun.“ postaje „…, a Prophecies ne mijenjaju izračunati DPS.“. Ostatak retka ostaje.

**Koraci:**
- [ ] **Step 1: Write the failing tests.**
  ```ts
  // proposalView.test.ts (proposals built as in the file's other tests)
  it("says the Main DPS stays when only the Backup or the Demonic changes (4b N-a)", () => {
    // view.summary === `Main DPS stays at ${formatDps(view.mainAfter)}`
  });
  it("says under +0.1 % for a Prophecy gain too small to show (4b N-b)", () => {
    // the Prophecy row's text starts with "under +0.1 % on average"
  });
  // BuilderPanel.test.tsx
  it("puts the new Main DPS and the summary on one line, as in mockup A", () => {
    const summary = screen.getByText(/^Main DPS, now /);
    expect(summary.parentElement).toContainElement(screen.getByText(formatDps(view.mainAfter)));
  });
  it("sets the new item of a row apart", () => {
    // for a row "<old> → <new>", <new> is its own element, the text of a span inside the row's <dd>
  });
  // builder.test.ts
  it("does not let a bead outside the math that has no slot push out the builder's beads (4b N-c)", () => {
    // Gnosis 0 (one slot); beads [weak, nonMath], where:
    //   nonMath is a bead outside the math whose requirements attributes 0 meet;
    //   weak is the usable bead in the math with the lowest Main DPS for Midas (by evaluateBuild).
    // The proposal's Main DPS is greater than the state's, and its last bead is nonMath.
  });
  // MathPage.test.tsx
  it("lists Prophecies apart from omens under Not in math", () => {
    // the Not in math list has an item "Omens" and an item that contains "they never change the DPS"
  });
  ```
- [ ] **Step 2: Run** te datoteke. Expected: FAIL.
- [ ] **Step 3: Implement**, uključujući spec.
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Run** `npm run data:torments` i `git diff --exit-code src/data/0.9.6/torment-builds.json`. Expected: izlazni kod 0, jer se Torment pretraga ne mijenja.
- [ ] **Step 6: Visual check:** panel s prijedlogom na 1400 px i 390 px preko CDP-a, uspoređen s mockupom A.
- [ ] **Step 7: Commit** `fix: match the builder panel to mockup A and settle the phase 4b leftovers`.

## Završna provjera faze 5a

1. **Testovi, typecheck i build:**
   - `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze.
   - `npm run data:torments`, pokrenut dvaput zaredom, ne ostavlja izmjenu u gitu, a vremena su ispod 2.000 ms.
2. **Paketi:** `git diff main -- package.json` pokazuje samo tri `@fontsource` paketa.
3. **JS:**
   - popis chunkova s veličinama;
   - nijedan nije veći od 500 kB, pa nema upozorenja;
   - sonda na chunku workera daje 0;
   - vrijeme do prikaza planera prije i poslije (Task 8).
4. **Pravi preglednik** (CDP, Edge), na 1366 × 768 i na 390 × 844 s `mobile: true`:
   - **Tri koraka iz STATUS-a:**
     1. Drži se strelica u polju atributa. Vrijednost raste jednoliko i staje na najvećoj.
     2. Broj se obriše i upiše novi.
     3. Otvori se link, ode u Library i pritisne Back. Build i traka s napomenama vraćaju se.
   - Traka s Main DPS-om pojavljuje se i skriva kao u Tasku 4.
   - `document.documentElement.scrollWidth === 390` vrijedi na ovim stranicama:
     - planer: prazan, s buildom i s otvorenim pickerom;
     - Torments: I, VII i Alpha;
     - sve kategorije Libraryja;
     - `#/math`;
     - „Page not found“.
   - **Prijedlog buildera na 390 px:**
     - Nakon „Build the rest around these weapons“ naslov panela ima fokus i nalazi se na ekranu (odluka plana 4).
     - Ako nije na ekranu, `BuilderPanel` dobiva `scrollIntoView`, a izvještaj to navodi.
   - Redovi Better swapsa čitljivi su na 390 px.
5. **Snimke pregledane:**
   - **390 px:**
     - planer na vrhu, s trakom;
     - planer kod rezultata;
     - otvoren picker;
     - Torments I, VII i Alpha;
     - Library: oružja i neprijatelji;
     - `#/math`.
   - **1400 px i 1366 × 768, s fontom B:** planer, Torment I, Library i `#/math`.
6. **Commitovi i datoteke:**
   - `git log main..HEAD --format=%B | grep -ci co-authored` daje 0;
   - u svim promijenjenim datotekama CR je 0, a UTF-8 je valjan.
7. **Ništa izvan hasha:** `git grep -n "localStorage\|sessionStorage\|document.cookie" src` ne nalazi ništa.
   - **Kontrast** (dizajn §5.3):
     - `git grep -n "text-dim" src` i `git grep -n "opacity" src -- "*.css"` pokazuju samo linije, kuglice i druge ukrase, a nikad tekst;
     - svaka iznimka se popravlja.
8. **STATUS:**
   - stavke 5a iz „Za sljedeće faze“ označene su kao riješene, uključujući R-F-D i okvir za zaključavanje beada (odluka plana 13);
   - mjerenja iz Taska 8 su zapisana;
   - zapisano je što je ostalo parkirano, npr. slučaj F-l ako je ostao bez testa.
