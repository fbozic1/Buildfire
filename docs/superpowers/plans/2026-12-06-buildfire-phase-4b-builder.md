# Buildfire faza 4b: builder oko odabranih oružja i izbor Prophecies (plan implementacije)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gumb u planeru složi najbolji build oko igračevih oružja, za igračeve atribute, Gnosis i Mysterium, i ponudi ga uz Apply i Cancel. Builder i Torment buildovi uz to sami biraju Prophecies prema Arcanima koja one mogu donijeti.

**Architecture:**
- Pretraga iz faze 4 (`search.ts`) dobiva opću specifikaciju, `SearchSpec`. Ona kaže kako se pick pretvara u stanje planera i kako se rezultat ocjenjuje. Torment pretraga radi na njoj bez ijedne promjene rezultata, a builder (`builder.ts`) na njoj radi s igračevim ograničenjima.
- Builder je nova vrsta zahtjeva, `build`, u postojećem redu, workeru i rezervi u glavnoj niti.
- Rangiranje Prophecies (`prophecies.ts`) je čista funkcija. Zovu je builder (u workeru) i Torment kartice (u glavnoj niti).
- U planeru `BuilderProvider` drži jedan zahtjev. Gumb stoji ispod oružja, a prijedlog u stupcu s rezultatima. Apply ide kroz `useLinkSync` kao novi unos u povijesti.

**Tech Stack:** React 19.3, react-router 8.5 (HashRouter), TypeScript 7 (strict), Vite 8.4, Vitest 5.1 s jsdomom, Testing Library i userEventom, CSS Modules. Novih paketa nema.

**Spec:**
- [Dizajn faze 4b](../specs/2026-12-06-buildfire-phase-4b-builder-design.md), odobren u commitu 5433737. Odjeljci ovog plana pozivaju se na njega kao „dizajn 6.x“.
- [Glavni spec](../specs/2026-12-04-buildfire-design.md), §6.10 i §7.2.
- [Plan faze 4](2026-12-06-buildfire-phase-4-optimizer.md) opisuje pretragu, red i worker na koje se ovaj plan nadovezuje.

## Global Constraints

- **Jezik:** sučelje, kod, testovi i commit poruke su na engleskom. Tekstovi sučelja su doslovno oni iz ovog plana.
- **TypeScript:** `strict: true` i `noUncheckedIndexedAccess: true`.
- **Paketi i mreža:** nema novih npm paketa ni vanjskih zahtjeva. `package.json` se ne mijenja.
- **Bez trajnog spremanja:** nema localStorage, sessionStorage ni cookieja. Build živi u hashu, a format linka se ne mijenja.
- **Izgled:** prema odobrenom mockupu `.superpowers/brainstorm/916-1796579029/content/builder-placement.html`, varijanta A.
  - Boje i font dolaze iz `src/styles/tokens.css`.
  - Kontrast teksta je najmanje 4,5:1, a tekst se ne zatamnjuje s `opacity`.
  - Brojke imaju klasu `num`, a labele klasu `label`.
  - Ispod 900 px sve ide u jedan stupac.
- **Pristupačnost:**
  - Sve radi tipkovnicom, a fokus je vidljiv.
  - Stanje izračuna javlja `role="status"`, a grešku `role="alert"`.
  - Gumbi i linkovi imaju imena iz ovog plana.
- **Engine i podaci:**
  - Engine se ne mijenja i uvozi se samo kroz `src/engine/index.ts`.
  - Kod čita podatke samo iz `gameData`. Iznimka je worker, koji ih dobiva porukom `init`.
  - Chunk workera ostaje bez podataka igre.
- **Optimizer je čist:**
  - Ne-testne datoteke u `src/features/optimizer/` nemaju DOM, `Date`, `Math.random` ni I/O. Iznimke su `worker.ts`, `client.ts`, `OptimizerContext.tsx` i `useOptimizerResult.ts`.
  - Isti ulaz uvijek daje isti izlaz.
- **Torment pretraga ostaje ista:** nakon svih promjena `npm run data:torments` daje istu datoteku `src/data/0.9.6/torment-builds.json`, do bajta.
- **Ocjena buildera, pravilo A** (dizajn 6.5), vrijedi i pod Tormentom VII. Redoslijed usporedbe:
  1. Main sustained DPS;
  2. Backup sustained DPS;
  3. šteta Demonica po punjenju (vrijednosti 1–3 vraća `metricValues` iz `src/features/planner/candidates.ts`; svaka se uspoređuje s tolerancijom 1e-9);
  4. manje pretpostavki (`assumptionsUsed.length`);
  5. ime (`Intl.Collator("en")`);
  6. pozicija.
- **Nikad ne baca grešku i nikad ne prikazuje `NaN`, `undefined` ni `Infinity`.**
- **Testovi:**
  - Vitest 5 radi bez globala, a testovi stoje uz datoteku koju testiraju.
  - Brojke u testovima računa `evaluateBuild` ili funkcija iz ovog plana u samom testu. Nikad se ne prepisuju napamet.
  - Klik i tipkanje idu kroz `userEvent.setup()`, nikad kroz `fireEvent`.
  - U brojčana polja tipka se znak po znak.
- **Brzina:** jedan zahtjev buildera traje manje od 2 s. Test broji pozive enginea (budžet je u Tasku 3).
- **Commitovi:** bez Co-Authored-By i bez ikakve AI atribucije. Autor je lokalno postavljen, a git konfiguracija se ne mijenja.
- **Datoteke su UTF-8 s LF krajevima.**
  - Provjera: `iconv -f UTF-8 -t UTF-8 <datoteka> > /dev/null` uspije, a `tr -cd '\r' < <datoteka> | wc -c` daje 0.
  - Datoteke se ne pišu kroz PowerShell Set-Content ili Out-File, ni kroz Python sa zadanim kodiranjem.
- **Procesi i vizualna provjera:**
  - Vitest se pokreće iz `C:/Projekti/Buildfire`.
  - Za vizualnu provjeru: `npm run build`, pa vlastiti `vite preview --port 5174 --strictPort`, pa headless Edge s vlastitim profilom, pod `timeout 75`.
  - Sadržaj koji računa worker snima se preko CDP-a u stvarnom vremenu.
  - Port 5173 je vlasnikov dev server i nikad se ne dira. Vlastiti procesi gase se po PID-u.

## Review Focus

1. **Igrač promijeni build ili postavku dok builder računa ili dok je prijedlog otvoren.** Prijedlog tada nestane, stari odgovor se nikad ne prikaže, a Apply nikad ne primijeni prijedlog za staro stanje. Pokriva ga test u Tasku 8, s ručnim klijentom i promjenom weak spota dok zahtjev čeka.
2. **Igrač ima bead za preživljavanje ili neki drugi predmet izvan matematike.** Builder ga zadrži, i on zauzima svoj slot. Better swaps ne predlaže njegovu zamjenu. Pokrivaju ga testovi u Taskovima 3 i 5.
3. **Back nakon Applyja vraća točno prijašnji build**, uključujući Mysterium i Prophecies. Obične promjene nakon toga i dalje samo zamjenjuju adresu. Pokrivaju ga testovi u Taskovima 6 i 8.
4. **Gnosis ispod IV, ili podizanje Gnosisa koje otvori Prophecy slotove dok je oprema već najbolja.** Ispod IV nema Prophecies. U drugom slučaju nudi se prijedlog samo za Prophecies. Pokrivaju ga testovi u Taskovima 2, 3 i 8.
5. **Atributi ne ispunjavaju uvjete nekih beadova.** Builder nikad ne postavi bead s neispunjenim uvjetom, a brojka u prijedlogu jednaka je brojci u planeru nakon Applyja. Pokrivaju ga testovi u Taskovima 3 i 8.

## Odluke plana

1. **Opća pretraga.** `search.ts` dobiva `SearchSpec`:
   - `stateOf(pick)` daje stanje planera;
   - `scoreOf(result)` daje niz vrijednosti `[ocjena, …vrijednosti za izjednačenje]`.

   Torment pretraga daje `[tormentScore]` i ostaje ista. Builder daje `metricValues`.
2. **Pravilo Mysteriuma** (dizajn 6.4) živi u builderovom `stateOf`:
   - slug jednak igračevom u istom slotu zadržava igračev Mysterium;
   - svaki drugi slug dobiva III.

   Isti predmet se zato nikad ne nudi samo s drugom razinom.
3. **Polazišta buildera:**
   - obična pohlepna ispuna i beam ispuna, od praznih slotova kojima builder upravlja, svaka poboljšana lokalnom pretragom;
   - lokalna pretraga od igračevog trenutnog picka.

   Pobjeđuje najbolji po ocjeni. Ako nije bolji od trenutnog, oprema i beadovi ostaju trenutni. „Bolji“ znači: prva vrijednost koja se razlikuje za više od 1e-9 je veća.
4. **Fiksni dijelovi:**
   - Gear slot s predmetom izvan matematike nije u `gearSlots`.
   - Beadovi izvan matematike su `locked` i drže prve slotove.
   - Main, odabrani Backup i odabrani Demonic su fiksni.
   - Prazan Backup i prazan Demonic biraju se nakon opreme, kao u Torment pretrazi (`withWeapons`). Backup tada dobiva Mysterium III.
5. **Bazen beadova buildera:** beadovi u matematici čije uvjete (`requirements`) ispunjavaju igračevi atributi (`state.build.attributes`).
6. **Rangiranje Prophecies** računa se iz gotovog stanja: za builder u workeru, za Torment kartice u glavnoj niti (`useMemo` po kartici). JSON zadanih buildova se ne mijenja.
7. **Arcana koja ne pomažu** u rangiranju daju 0:
   - Arcanum koje je već u buildu ne dodaje ništa novo;
   - Arcanum izvan matematike daje 0 bez poziva enginea.
8. **Kratko ime Prophecy:** s početka imena miče se „Prophecy of “, a zatim i „the “, ako postoji. „Prophecy of the Bull“ postaje „Bull“.
9. **Apply:**
   - šalje `load` s predloženim stanjem i briše napomene linka;
   - `useLinkSync` taj upis šalje kao push, preko zastavice `pushFor`, koja zamjenjuje `startOver`.

   Start over radi kao i dosad.
10. **Zatvaranje prijedloga:**
    - `BuilderProvider` pamti stanje za koje je builder pokrenut i uspoređuje ga s trenutnim po `JSON.stringify`, istim ključem kao `useOptimizerResult`.
    - Svaka stvarna promjena zatvara prijedlog.
    - Nakon Apply, Cancel ili Close fokus se vraća na gumb buildera.
11. **Redovi prijedloga** računaju se u glavnoj niti iz trenutnog i predloženog stanja (`proposalView`). Brojke daje `evaluateBuild`, istim putem kao u planeru.
12. **Better swaps** preskače pozicije čiji je trenutni predmet izvan matematike (dizajn 6.9). Prazne pozicije i predmeti u matematici ostaju kao prije.

## Datoteke

| Task | Datoteke |
|---|---|
| 1 | `src/features/optimizer/search.ts`: opća pretraga (`SearchSpec`, `searchPick`, `bestWeapon`); Torment pretraga prelazi na nju. |
| 2 | `src/features/optimizer/prophecies.ts`, s testom: rangiranje Prophecies i kratko ime. |
| 3 | `src/features/optimizer/builder.ts`, s testom: `buildAround`. |
| 4 | `src/features/optimizer/handle.ts` i `queue.ts`, s testovima: vrsta zahtjeva `build`. |
| 5 | `src/features/optimizer/swaps.ts`, s testom: preskakanje predmeta izvan matematike. |
| 6 | `src/features/planner/useLinkSync.ts`, s testom: Apply kao push. |
| 7 | `src/features/planner/builder/proposalView.ts`, s testom: redovi prijedloga. |
| 8 | `src/features/planner/builder/BuilderContext.tsx`, `BuilderButton.tsx` i `BuilderPanel.tsx`, s testom; uz to se mijenjaju `PlannerPage.tsx`, `sections/Weapons.tsx`, `results/ResultsColumn.tsx` i `Planner.module.css`. |
| 9 | `src/features/torments/BuildCards.tsx`, s testom: Prophecies na karticama. |
| 10 | `README.md`, `src/features/math/MathPage.tsx` s testom, i glavni spec. |

---

### Task 1: Opća pretraga

**Files:**
- Modify: `src/features/optimizer/search.ts`
- Test: `src/features/optimizer/search.test.ts`

**Interfaces:**
- Consumes: `TormentPick`, `toPlannerState`, `tormentKeys` i `tormentScore` iz `model.ts`; `evaluateBuild` i `BuildResult` iz enginea; `PlannerState` iz `planner/state.ts`.
- Produces, izvezeno iz `search.ts`:
  ```ts
  export type SearchGearSlot = "lightSpell" | "heavySpell" | "relic" | "fetish" | "ring";
  export type SearchSpec = {
    data: GameData;
    evaluate: typeof evaluateBuild;
    pools: SearchPools;
    /** The planner state the engine scores for a pick. */
    stateOf: (pick: TormentPick) => PlannerState;
    /** The value to maximise, then the tie values, compared in order with EPSILON; non-finite counts as 0. */
    scoreOf: (result: BuildResult) => readonly number[];
    /** Beads that always stay, first in the rosary, without repeats. */
    locked: readonly string[];
    /** All rosary slots, the locked beads' included. */
    rosarySlots: number;
    /** The gear slots the search may change; the others keep the base pick's item. */
    gearSlots: readonly SearchGearSlot[];
  };
  export type Found = { pick: TormentPick; score: readonly number[]; assumptions: number };
  /**
   * The best pick for `base`'s weapons: the greedy and the beam fill from `base` with the search's gear slots and
   * beads empty, each improved by the local search, and the local search from `start` when given; the best by score,
   * then fewer assumptions.
   */
  export function searchPick(spec: SearchSpec, base: TormentPick, start?: TormentPick): Found;
  /** The candidate whose pick has the highest `metric` (non-finite counts as 0), then fewer assumptions, then name. */
  export function bestWeapon(
    spec: SearchSpec, candidates: readonly string[], pickOf: (slug: string) => TormentPick,
    metric: (r: BuildResult) => number | undefined,
  ): Found | null;
  ```
  - `searchTorment`, `bestPickFor`, `defaultPools`, `SearchPools` i `SearchOptions` zadržavaju potpise i rezultate.
  - `start` se pretvara u nacrt ovako:
    - iz njegovih beadova miču se zaključani;
    - od preostalih se, redom kojim su u `start`, zadržava najviše onoliko koliko ima slobodnih slotova.

- [ ] **Step 1: Write the failing tests** u `search.test.ts`, uz postojeće.
  - Pomoćni objekti:
    - `empty(main)` je pick sa zadanim Mainom i svim ostalim poljima `null`, odnosno `beads: []`.
    - `spec` je Torment specifikacija za Torment IV, Crowd:
      - `stateOf = (p) => toPlannerState(p, settings, gameData)`;
      - `scoreOf = (r) => [tormentScore(r, tormentKeys(settings, gameData))]`;
      - `locked: []`, `rosarySlots: 5` i svih pet gear slotova.
  ```ts
  it("finds on the Torment spec what bestPickFor finds", () => {
    const found = searchPick(spec, empty("oracle"));
    const expected = bestPickFor("oracle", settings, gameData);
    expect(found.pick).toEqual(expected.pick);
    expect(found.score[0]).toBeCloseTo(expected.score, 9);
  });
  it("never changes a gear slot the spec leaves out", () => {
    const found = searchPick({ ...spec, gearSlots: ["lightSpell", "heavySpell", "fetish", "ring"] },
      { ...empty("oracle"), relic: "biting-tongue" });
    expect(found.pick.relic).toBe("biting-tongue");
  });
  it("moves on a tie value when the first values are equal", () => {
    const main = (r: BuildResult) => r.main?.sustainedDps ?? 0;
    expect(searchPick({ ...spec, scoreOf: (r) => [0, main(r)] }, empty("oracle")).pick)
      .toEqual(searchPick({ ...spec, scoreOf: (r) => [main(r)] }, empty("oracle")).pick);
  });
  it("also improves from start, keeping what the pools cannot reach", () => {
    const pools = { ...spec.pools, lightSpells: [] };
    const found = searchPick({ ...spec, pools }, empty("oracle"), { ...empty("oracle"), lightSpell: "lightning-bolt" });
    expect(found.pick.lightSpell).toBe("lightning-bolt");
  });
  ```
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/search.test.ts`. Expected: FAIL, jer `searchPick` ne postoji.
- [ ] **Step 3: Implement.**
  - `Context` postaje `SearchSpec`, uz izvedene vrijednosti `freeSlots = max(0, rosarySlots − locked.length)` i `nameOf`.
  - `Rank` dobiva `values: readonly number[]` umjesto `value`.
    - `compareRanks` uspoređuje vrijednosti redom, svaku s EPSILON. Vrijednost koje nema računa se kao 0.
    - Zatim slijede pretpostavke, imena i pozicije, kao i dosad.
    - `bestGain` traži prvu vrijednost koja se razlikuje za više od EPSILON i koja je veća.
  - `scorerFor` gradi pick kao `{ ...base, ...gear slotovi iz nacrta, beads: [...locked, ...nacrt] }`.
  - `singleMoves` prolazi samo `spec.gearSlots`. Pozicije za izjednačenje ostaju indeksi u punom popisu pet slotova, a rosary počinje od 5. Tako Torment pretraga zadržava isti redoslijed.
  - `searchTorment` i `bestPickFor` grade Torment specifikaciju kao do sada (`contextFor`) i zovu `searchPick(spec, emptyPick(main))`.
  - `withWeapons` koristi `bestWeapon`.
- [ ] **Step 4: Run** `npx vitest run src/features/optimizer/` i `npx tsc --noEmit`. Expected: PASS, uključujući sve postojeće testove pretrage, budžeta, determinizma i svježine (`stored.test.ts`).
- [ ] **Step 5: Verify Torment results unchanged.** Pokreni dvaput `npm run data:torments`.
  - Expected: `git status --short src/data` ništa ne ispisuje, jer je JSON isti do bajta.
  - Ispisana vremena su ispod 2.000 ms.
- [ ] **Step 6: Commit** `refactor: let the optimizer search take a spec of how it scores and builds a state`.

### Task 2: Rangiranje Prophecies

**Files:**
- Create: `src/features/optimizer/prophecies.ts`
- Test: `src/features/optimizer/prophecies.test.ts`

**Interfaces:**
- Consumes: `evaluateBuild` i `itemMathStatus` iz enginea; `PlannerState`.
- Produces:
  ```ts
  export type ProphecyChoice = {
    slug: string;
    name: string;
    /** The average Main DPS gain over all the Prophecy's Arcana. */
    average: number;
    /** The Arcanum with the largest gain; null when none gains. */
    best: { slug: string; name: string; gain: number } | null;
  };
  /** Prophecy slots at this Gnosis (gnosis.json): 0 below IV, then 3, 5, 7, 7. */
  export function prophecySlots(gnosis: number, data: GameData): number;
  /** The Prophecies to take for this build, best first (design 6.10); [] without a Main or below Gnosis IV. */
  export function rankProphecies(state: PlannerState, data: GameData, evaluate?: typeof evaluateBuild): ProphecyChoice[];
  /** The state with the build's Prophecies set to the choices' slugs, in order. */
  export function withProphecies(state: PlannerState, choices: readonly ProphecyChoice[]): PlannerState;
  export function prophecyShortName(name: string): string;
  ```
- Pravila (dizajn 6.10, odluke plana 7 i 8):
  - Arcana jedne Prophecy su `data.arcana.filter((a) => a.prophecyTypes.includes(p.arcanaType))`.
  - Dobitak Arcanuma je Main sustained DPS stanja s tim Arcanumom dodanim na kraj `build.arcana` (`tier: 0`), umanjen za Main sustained DPS stanja bez njega.
  - Svako Arcanum mjeri se najviše jednom po pozivu.
  - Prosjek je zbroj dobitaka podijeljen s brojem svih Arcana te Prophecy.
  - Ostaju samo Prophecies s prosjekom većim od 1e-9.
  - Poredak je po prosjeku, od većeg prema manjem. Izjednačenje unutar 1e-9 rješava ime (`Intl.Collator("en")`).
  - Lista se reže na `prophecySlots(gnosis)`.

- [ ] **Step 1: Write the failing tests.**
  - Stanje u testovima je spremljeni Torment I, Crowd, #1 (`storedTormentBuilds("i", "crowd")`) kroz `toPlannerState`, a Gnosis se po potrebi mijenja.
  - Pomoćnici `atGnosis`, `addArcanum`, `arcanaOf`, `averageInTest` i `inMathArcanaWithAProphecy` pišu se u testu. `averageInTest` ponovno računa prosjek po pravilu iznad, s `evaluateBuild`.
  ```ts
  it("gives no Prophecies below Gnosis IV", () => expect(rankProphecies(atGnosis(3), gameData)).toEqual([]));
  it("fills at most the Gnosis's Prophecy slots", () => {
    expect(rankProphecies(atGnosis(4), gameData).length).toBeLessThanOrEqual(3);
    expect(rankProphecies(atGnosis(5), gameData).length).toBeLessThanOrEqual(5);
    expect(rankProphecies(atGnosis(6), gameData).length).toBeLessThanOrEqual(7);
  });
  it("ranks by the average gain of the Prophecy's Arcana", () => {
    const choices = rankProphecies(atGnosis(6), gameData);
    const top = choices[0]!;
    expect(top.average).toBeCloseTo(averageInTest(top.slug), 9); // recomputed here with evaluateBuild, 0 outside the math
    for (let i = 1; i < choices.length; i++) expect(choices[i - 1]!.average).toBeGreaterThanOrEqual(choices[i]!.average - 1e-9);
  });
  it("counts an Arcanum the build already has as no gain", () => {
    const before = rankProphecies(atGnosis(6), gameData)[0]!;
    const after = rankProphecies(addArcanum(atGnosis(6), before.best!.slug), gameData);
    expect(after.find((c) => c.slug === before.slug)?.best?.slug).not.toBe(before.best!.slug);
  });
  it("never picks a Prophecy whose Arcana are all outside the math", () => {
    const slugs = rankProphecies(atGnosis(6), gameData).map((c) => c.slug);
    expect(slugs).not.toContain("prophecy-of-air");
    expect(slugs).not.toContain("prophecy-of-witchfire");
  });
  it("measures each Arcanum once", () => {
    let calls = 0;
    rankProphecies(atGnosis(6), gameData, (b, s, d) => { calls++; return evaluateBuild(b, s, d); });
    expect(calls).toBeLessThanOrEqual(1 + inMathArcanaWithAProphecy().length);
  });
  it("gives no Prophecies without a Main weapon", () => expect(rankProphecies(initialPlannerState(), gameData)).toEqual([]));
  it("shortens Prophecy names", () => {
    expect(prophecyShortName("Prophecy of the Bull")).toBe("Bull");
    expect(prophecyShortName("Prophecy of Dead Eyes")).toBe("Dead Eyes");
    expect(prophecyShortName("Prophecy of Fire")).toBe("Fire");
  });
  it("sets the build's Prophecies in order", () => {
    const choices = rankProphecies(atGnosis(6), gameData);
    expect(withProphecies(atGnosis(6), choices).build.prophecies).toEqual(choices.map((c) => c.slug));
  });
  ```
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/prophecies.test.ts`. Expected: FAIL, jer modul ne postoji.
- [ ] **Step 3: Implement** prema pravilima iznad. Funkcija ne baca grešku. Vrijednost koja nije konačna računa se kao 0.
- [ ] **Step 4: Run** isti test i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: rank Prophecies by the Arcana they can bring to a build`.

### Task 3: Builder

**Files:**
- Create: `src/features/optimizer/builder.ts`
- Create: `src/features/optimizer/testStates.ts`. Pomoćnik samo za testove; Taskovi 4 i 5 ga koriste ponovno.
- Test: `src/features/optimizer/builder.test.ts`

**Interfaces:**
- Consumes:
  - iz Taska 1: `SearchSpec`, `searchPick`, `bestWeapon`, `defaultPools` i `SearchOptions`;
  - iz Taska 2: `rankProphecies`, `withProphecies` i `ProphecyChoice`;
  - `metricValues` iz `planner/candidates.ts`;
  - `itemMathStatus` i `evaluateBuild` iz enginea.
- Produces:
  ```ts
  export type BuilderProposal = { state: PlannerState; prophecies: ProphecyChoice[] };
  /** The best build around the state's weapons (design 6.2–6.6 and 6.10); null without a Main weapon. */
  export function buildAround(state: PlannerState, data: GameData, options?: SearchOptions): BuilderProposal | null;
  ```
  U `testStates.ts`:
  ```ts
  type Item = readonly [slug: string, mysterium: Mysterium];
  export type StateOptions = {
    main?: Item; backup?: Item; demonic?: string;
    lightSpell?: Item; heavySpell?: Item; relic?: Item; fetish?: Item; ring?: Item;
    beads?: string[]; gnosis?: GnosisLevelNumber; attributes?: Partial<Record<Attribute, number>>;
    arcana?: ArcanumPick[]; prophecies?: string[]; torment?: TormentId;
  };
  /** initialPlannerState() with these parts set; everything else as the planner starts. */
  export function stateWith(options: StateOptions): PlannerState;
  ```
- Pravila (odluke plana 2–5):
  - **Spec:**
    - `scoreOf = metricValues`;
    - `rosarySlots` dolazi iz Gnosisa stanja;
    - `locked` su beadovi stanja izvan matematike, redom kojim su u stanju;
    - `gearSlots` su slotovi koji su prazni ili drže predmet u matematici;
    - bazen beadova su `defaultPools(data).beads` čije uvjete atributi stanja ispunjavaju.
  - **`stateOf(pick)`** daje igračevo stanje (scenario, atributi, Gnosis, melee, incense, Arcana) s pickom upisanim po pravilu Mysteriuma.
    - Slot izvan `gearSlots` uzima predmet iz stanja.
    - Beadovi su točno `pick.beads`.
    - Prophecies stanja zasad ostaju.
  - **Polazište:** `base` su igračeva oružja, s fiksnim gear slotovima. `start` je igračev trenutni pick.
  - **Kad pretraga nije bolja od trenutne ocjene**, oprema i beadovi ostaju trenutni (odluka plana 3).
  - **Prazan Backup i Demonic:**
    - prazan Backup: `bestWeapon` među standardnim oružjima osim Maina, po `r.backup?.sustainedDps`, s Mysteriumom III;
    - zatim prazan Demonic: `bestWeapon` po `r.demonic?.ammoEconomy`.
  - **Na kraju:** `rankProphecies` na predloženom stanju, pa `withProphecies`. Ispod Gnosisa IV to daje praznu listu.
  - **Brojanje poziva:** `options.evaluate` se prosljeđuje i pretrazi i u `rankProphecies`.

- [ ] **Step 1: Write the failing tests.**
  - Stanja se grade s `stateWith`.
  - Pomoćnici `requirementsMet`, `metrics` i `lexicographicallyAtLeast` pišu se u testu:
    - `requirementsMet` provjerava uvjete beada prema atributima stanja;
    - `metrics(s)` je `metricValues(evaluateBuild(s.build, s.scenario, gameData))`;
    - `lexicographicallyAtLeast` uspoređuje vrijednosti redom, svaku s tolerancijom 1e-9.
  ```ts
  it("gives nothing without a Main weapon", () => expect(buildAround(initialPlannerState(), gameData)).toBeNull());
  it("keeps the weapons the player chose, at their Mysterium", () => {
    const s = stateWith({ main: ["fatum", 1], backup: ["koschei", 2], demonic: "soul-eater", gnosis: 5 });
    expect(buildAround(s, gameData)!.state.build.weapons).toEqual(s.build.weapons);
  });
  it("fills an empty Backup at Mysterium III and an empty Demonic", () => {
    const w = buildAround(stateWith({ main: ["fatum", 3], gnosis: 5 }), gameData)!.state.build.weapons;
    expect(w.backup?.mysterium).toBe(3);
    expect(w.backup?.slug).not.toBe("fatum");
    expect(w.demonic).not.toBeNull();
  });
  it("keeps items outside the math where they are", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, beads: ["ailment-immunity-bead"], relic: ["biting-tongue", 0], ring: ["ring-of-excreta", 1] });
    const b = buildAround(s, gameData)!.state.build;
    expect(b.beads[0]).toBe("ailment-immunity-bead");
    expect(b.relic).toEqual({ slug: "biting-tongue", mysterium: 0 });
    expect(b.ring).toEqual({ slug: "ring-of-excreta", mysterium: 1 });
  });
  it("never places a bead whose requirements the attributes do not meet", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5 }); // all attributes 0
    for (const slug of buildAround(s, gameData)!.state.build.beads) expect(requirementsMet(slug, s)).toBe(true);
  });
  it("keeps the player's item at its own Mysterium and puts new items at III", () => {
    const s = stateWith({ main: ["oracle", 2], gnosis: 5, heavySpell: ["burning-stake", 0] });
    const b = buildAround(s, gameData)!.state.build;
    expect(b.weapons.main).toEqual({ slug: "oracle", mysterium: 2 });
    if (b.heavySpell?.slug === "burning-stake") expect(b.heavySpell.mysterium).toBe(0);
    for (const g of ["lightSpell", "relic", "fetish", "ring"] as const) if (b[g] !== null) expect(b[g]!.mysterium).toBe(3);
  });
  it("is a fixed point: building again changes nothing", () => {
    const first = buildAround(stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", gnosis: 5 }), gameData)!;
    expect(buildAround(first.state, gameData)!.state).toEqual(first.state);
  });
  it("never offers a weaker build", () => {
    const s = stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", lightSpell: ["fireballs", 3],
      beads: ["bead-of-cain", "blessed-aim-bead-i"], attributes: { Faith: 15 }, gnosis: 5 }); // the owner's example link
    expect(lexicographicallyAtLeast(metrics(buildAround(s, gameData)!.state), metrics(s))).toBe(true);
  });
  it("leaves Better swaps nothing to gain", () => {
    for (const s of [stateWith({ main: ["midas", 3], gnosis: 5 }), stateWith({ main: ["oracle", 3], gnosis: 5, torment: "iv" }), stateWith({ main: ["fatum", 3], gnosis: 3 })]) {
      expect(betterSwaps(buildAround(s, gameData)!.state, gameData)).toEqual([]);
    }
  });
  it("sets the Prophecies it ranks, none below Gnosis IV", () => {
    const p = buildAround(stateWith({ main: ["fatum", 3], gnosis: 5 }), gameData)!;
    expect(p.state.build.prophecies).toEqual(p.prophecies.map((c) => c.slug));
    expect(buildAround(stateWith({ main: ["fatum", 3], gnosis: 3 }), gameData)!.state.build.prophecies).toEqual([]);
  });
  it("keeps the Arcana the player added", () => {
    const s = stateWith({ main: ["fatum", 3], gnosis: 5, arcana: [{ slug: "accelerant", tier: 1 }] });
    expect(buildAround(s, gameData)!.state.build.arcana).toEqual([{ slug: "accelerant", tier: 1 }]);
  });
  it("stays within 6,000 engine calls", () => {
    let calls = 0;
    buildAround(stateWith({ main: ["midas", 3], gnosis: 7 }), gameData, { evaluate: (b, s, d) => { calls++; return evaluateBuild(b, s, d); } });
    expect(calls).toBeLessThanOrEqual(6000);
  });
  it("is deterministic", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 6 });
    expect(buildAround(s, gameData)).toEqual(buildAround(s, gameData));
  });
  ```
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/builder.test.ts`. Expected: FAIL, jer modul ne postoji.
- [ ] **Step 3: Implement** `buildAround` prema pravilima iznad.
  - Teški testovi dijele rezultate kroz `beforeAll` i dobivaju izričiti timeout. Provjere se nikad ne slabe.
  - U izvještaj upiši izmjereno vrijeme jednog poziva u Nodeu, za test s budžetom.
- [ ] **Step 4: Run** isti test i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: build the rest of a build around the player's weapons`.

### Task 4: Zahtjev `build` u redu i workeru

**Files:**
- Modify: `src/features/optimizer/handle.ts`, `src/features/optimizer/queue.ts`
- Test: `src/features/optimizer/handle.test.ts`, `src/features/optimizer/queue.test.ts`

**Interfaces:**
- Consumes: `buildAround` i `BuilderProposal` iz Taska 3.
- Produces:
  ```ts
  export type OptimizerRequest =
    | { kind: "torment"; settings: TormentSettings } | { kind: "swaps"; state: PlannerState } | { kind: "build"; state: PlannerState };
  export type OptimizerResult =
    | { kind: "torment"; builds: TormentBuild[] } | { kind: "swaps"; swaps: Swap[] } | { kind: "build"; proposal: BuilderProposal | null };
  ```
  Red dobiva treću traku, `build`. U njoj, kao i u ostale dvije, pobjeđuje najnoviji zahtjev.

- [ ] **Step 1: Write the failing tests.**
  ```ts
  it("answers a build request with the builder's proposal", () => {
    const s = stateWith({ main: ["midas", 3], gnosis: 5 });
    expect(handleRequest({ kind: "build", state: s }, gameData)).toEqual({ kind: "build", proposal: buildAround(s, gameData) });
  });
  ```
  - U `queue.test.ts`, test „keeps build requests in their own lane“:
    - zahtjev `build` ne zamjenjuje zahtjev `swaps` koji čeka, ni obrnuto;
    - od dva zahtjeva `build` prvi dobije `null`, a drugi odgovor.
- [ ] **Step 2: Run** oba testa. Expected: FAIL.
- [ ] **Step 3: Implement.** `worker.ts` i `client.ts` se ne mijenjaju, jer prosljeđuju bilo koji zahtjev.
- [ ] **Step 4: Run** `npx vitest run src/features/optimizer/` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Verify the worker chunk stays data-free.**
  - Pokreni `npm run build`.
  - Zatim `grep -c "Scarlet Coast\|witchfire.wiki.gg" dist/assets/worker-*.js` mora dati 0.
  - Zapiši veličinu chunka workera.
- [ ] **Step 6: Commit** `feat: run the builder in the optimizer worker`.

### Task 5: Better swaps ne dira predmete izvan matematike

**Files:**
- Modify: `src/features/optimizer/swaps.ts`
- Test: `src/features/optimizer/swaps.test.ts`

**Interfaces:**
- Consumes: `itemMathStatus`. Vrste su `spell` za spellove, `magicalItem` za relic, fetish i ring, te `bead`.
- Produces: `allSwaps` i `betterSwaps` s istim potpisima. Preskaču poziciju čiji je trenutni predmet izvan matematike (odluka plana 12).

- [ ] **Step 1: Write the failing test.**
  ```ts
  it("never suggests replacing an item outside the math", () => {
    const s = stateWith({ main: ["midas", 3], gnosis: 5, beads: ["ailment-immunity-bead"], relic: ["biting-tongue", 0], ring: ["ring-of-excreta", 0] });
    const swaps = allSwaps(s, gameData);
    for (const slug of ["ailment-immunity-bead", "biting-tongue", "ring-of-excreta"]) expect(swaps.some((w) => w.from?.slug === slug)).toBe(false);
    expect(swaps.some((w) => w.slot.kind === "bead" && w.from === null)).toBe(true); // the next free rosary slot is still offered
  });
  ```
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/swaps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** u `allSwaps`: pozicija se preskače kad slot drži predmet izvan matematike.
- [ ] **Step 4: Run** isti test, `npx vitest run src/features/planner/results/` i `npx tsc --noEmit`. Expected: PASS, a postojeći testovi Better swapsa se ne mijenjaju.
- [ ] **Step 5: Commit** `feat: keep Better swaps off items outside the math`.

### Task 6: Apply kao novi unos u povijesti

**Files:**
- Modify: `src/features/planner/useLinkSync.ts`, `src/features/planner/PlannerPage.tsx`
- Test: `src/features/planner/useLinkSync.test.tsx` (novi)

**Interfaces:**
- Produces:
  ```ts
  export function useLinkSync(): { startOver: () => void; applyBuild: (state: PlannerState) => void };
  ```
  - `applyBuild` postavlja `pushFor` na adresu stanja: `""` za prazni build, inače `encodeLink(state, CURRENT_GAME_VERSION)`. Zatim šalje `{ type: "load", state }` i `setNotes([])`.
  - Upis baš te adrese ide kao push, i to odmah, uz zatvaranje prozora koji čeka, isto kao Start over. Svaki drugi upis ostaje replace.
  - Start over postavlja `pushFor = ""`.
  - `PlannerPage` zasad samo prima `applyBuild`. Gumb ga dobiva u Tasku 8.

- [ ] **Step 1: Write the failing tests** s malom komponentom za test.
  - Komponenta zove `useLinkSync()` i ima dva gumba: „apply“, koji zove `applyBuild(stateB)`, i „back“, koji zove `navigate(-1)`.
  - Rute su `/planner` i `/b/:payload`, u `MemoryRouter` i `PlannerProvider`, uz `LocationProbe` kao u `PlannerPage.test.tsx`.
  - Komponenta za test ima i gumb „faith“, koji šalje `setAttribute` (Faith 20), i gumb „start over“. Pokazuje `state.build.weapons.main?.slug` u `data-testid="main"`.
  - `A` i `B` su dva različita builda iz `stateWith`, s Mainom `midas` odnosno `oracle`.
  - `at(s)` je `` `/b/${encodeLink(s, CURRENT_GAME_VERSION)}` ``.
  ```ts
  it("writes an applied build as a new history entry, so Back returns the build before it", async () => {
    const user = userEvent.setup();
    renderHarness(at(A), B);
    await user.click(screen.getByRole("button", { name: "apply" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(B)));
    await user.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(A)));
    expect(screen.getByTestId("main")).toHaveTextContent("midas");
  });
  it("still replaces the address for an ordinary change after Apply", async () => {
    const user = userEvent.setup();
    renderHarness(at(A), B);
    await user.click(screen.getByRole("button", { name: "apply" }));
    await user.click(screen.getByRole("button", { name: "faith" }));
    await waitFor(() => expect(screen.getByTestId("path")).not.toHaveTextContent(at(B)));
    await user.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(A)));
  });
  it("keeps Start over's push", async () => {
    const user = userEvent.setup();
    renderHarness(at(A), B);
    await user.click(screen.getByRole("button", { name: "start over" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent("/planner"));
    await user.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(A)));
  });
  ```
- [ ] **Step 2: Run** `npx vitest run src/features/planner/useLinkSync.test.tsx`. Expected: FAIL, jer `applyBuild` ne postoji.
- [ ] **Step 3: Implement.** Zastavica `startOver: boolean` u `LinkSync` postaje `pushFor: string | null`. Komentari u datoteci prate tu promjenu.
- [ ] **Step 4: Run** taj test, `npx vitest run src/features/planner/PlannerPage.test.tsx` i `npx tsc --noEmit`. Expected: PASS, a svi postojeći testovi linka i Backa ostaju zeleni.
- [ ] **Step 5: Commit** `feat: write an applied build as a new history entry`.

### Task 7: Redovi prijedloga

**Files:**
- Create: `src/features/planner/builder/proposalView.ts`
- Test: `src/features/planner/builder/proposalView.test.ts`

**Interfaces:**
- Consumes: `BuilderProposal` (Task 3); `formatDps` i `formatDelta` (`planner/format.ts`); `slotLabel` i `MYSTERIUM_LABELS` (`planner/labels.ts`); `evaluateBuild` i `itemMathStatus`.
- Produces:
  ```ts
  export type ProposalRow = { label: string; text: string };
  export type ProposalView = {
    kind: "change" | "prophecies" | "best";
    title: string;
    mainBefore: number;
    mainAfter: number;
    /** Only for "change". */
    summary: string | null;
    rows: ProposalRow[];
    /** "Kept: … (not in math)." or null. */
    kept: string | null;
  };
  export function proposalView(current: PlannerState, proposal: BuilderProposal, data: GameData): ProposalView;
  ```
- **Vrsta prijedloga:**
  - `change`, kad se razlikuju oružja (slug ili Mysterium), gear slotovi (slug ili Mysterium) ili skup beadova;
  - inače `prophecies`, kad se razlikuje skup Prophecies;
  - inače `best`.
- **Doslovni tekstovi** (dizajn 6.8). Znak „−“ je U+2212, a „—“ je U+2014:

| Što | Tekst |
|---|---|
| naslov | `Builder · ${main} + ${backup}`; bez Backupa `Builder · ${main}` |
| sažetak | `Main DPS, now ${formatDps(mainBefore)} · ${formatDelta(mainAfter - mainBefore, mainBefore)}` |
| gear ili oružje | label `slotLabel(slot)` (npr. `Light spell`, `Backup`); text `${from ?? "empty"} → ${to ?? "empty"}` |
| gear, kad je stari Mysterium niži od III | text `${from} (Mysterium ${MYSTERIUM_LABELS[m]}) → ${to} (Mysterium III)` |
| novi bead | label `Rosary`; text `+ ${name}` |
| uklonjeni bead | label `Rosary`; text `− ${name}` |
| Backup DPS | label `Backup DPS`; text `${before} → ${formatDps(after)}`, gdje je `before` jednak `—` za prazni slot |
| Demonic | label `Demonic`; text `${before} → ${formatDps(after)} per load` |
| Prophecy | label puno ime; text `${formatDelta(average, mainAfter)} on average · best: ${best.name} ${formatDelta(best.gain, mainAfter)}`, a bez `best` samo prvi dio |
| zadržano | `Kept: ${imena predmeta izvan matematike iz trenutnog builda, odvojena s ", "} (not in math).` |

- **Redoslijed redova:**
  1. oružja (Backup, pa Demonic) i njihovi DPS redovi;
  2. gear slotovi redom Light spell, Heavy spell, Relic, Fetish, Ring;
  3. novi beadovi, redom iz prijedloga;
  4. uklonjeni beadovi, redom iz trenutnog stanja;
  5. Prophecies, samo kad se razlikuju, redom iz prijedloga.

  Redovi za Backup DPS i Demonic pojavljuju se kad je builder izabrao oružje ili kad se vrijednost promijenila za više od 1e-9.

- [ ] **Step 1: Write the failing tests.**
  - Stanja se grade s `stateWith` (Task 3). Prijedlog je `{ state, prophecies }` složen u testu i ne mora biti optimalan.
  - Brojke daju `formatDps` i `formatDelta` na vrijednostima iz `evaluateBuild`.
  ```ts
  const current = stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", lightSpell: ["fireballs", 3],
    beads: ["bead-of-cain"], gnosis: 5 });
  const proposed = stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", lightSpell: ["lightning-bolt", 3],
    heavySpell: ["burning-stake", 3], beads: ["acute-ailment-bead"], gnosis: 5 });
  it("describes a change row by row", () => {
    const view = proposalView(current, { state: proposed, prophecies: [] }, gameData);
    const before = mainDps(current); const after = mainDps(proposed);
    expect(view.kind).toBe("change");
    expect(view.title).toBe("Builder · Midas + Cricket");
    expect(view.summary).toBe(`Main DPS, now ${formatDps(before)} · ${formatDelta(after - before, before)}`);
    expect(view.rows).toEqual([
      { label: "Light spell", text: "Fireballs → Lightning Bolt" },
      { label: "Heavy spell", text: "empty → Burning Stake" },
      { label: "Rosary", text: "+ Acute Ailment Bead" },
      { label: "Rosary", text: "− Bead of Cain" },
    ]);
  });
  it("shows the Mysterium when a lower one is replaced", () => {
    const from = stateWith({ main: ["midas", 3], heavySpell: ["burning-stake", 0], gnosis: 5 });
    const to = stateWith({ main: ["midas", 3], heavySpell: ["iron-cross", 3], gnosis: 5 });
    expect(proposalView(from, { state: to, prophecies: [] }, gameData).rows)
      .toContainEqual({ label: "Heavy spell", text: "Burning Stake (Mysterium 0) → Iron Cross (Mysterium III)" });
  });
  it("lists the kept items outside the math", () => {
    const s = stateWith({ main: ["midas", 3], beads: ["ailment-immunity-bead"], relic: ["biting-tongue", 0], gnosis: 5 });
    const to = stateWith({ main: ["midas", 3], beads: ["ailment-immunity-bead", "acute-ailment-bead"], relic: ["biting-tongue", 0], gnosis: 5 });
    expect(proposalView(s, { state: to, prophecies: [] }, gameData).kept).toBe("Kept: Biting Tongue, Ailment Immunity Bead (not in math).");
  });
  it("is prophecies when only the Prophecies differ", () => {
    const to = { ...current, build: { ...current.build, prophecies: ["prophecy-of-the-bull"] } };
    expect(proposalView(current, { state: to, prophecies: rankedForTest(to) }, gameData).kind).toBe("prophecies");
  });
  it("is best when nothing differs, beads compared as a set", () => {
    const ab = stateWith({ main: ["midas", 3], beads: ["acute-ailment-bead", "bead-of-cain"], gnosis: 5 });
    const ba = stateWith({ main: ["midas", 3], beads: ["bead-of-cain", "acute-ailment-bead"], gnosis: 5 });
    expect(proposalView(ab, { state: ba, prophecies: [] }, gameData).kind).toBe("best");
  });
  it("titles without a Backup", () => {
    const solo = stateWith({ main: ["midas", 3], gnosis: 5 });
    expect(proposalView(solo, { state: solo, prophecies: [] }, gameData).title).toBe("Builder · Midas");
  });
  ```
  - Napomena o redoslijedu u `kept`: prvo gear slotovi (Light spell, Heavy spell, Relic, Fetish, Ring), zatim beadovi redom iz trenutnog stanja.
  - `mainDps` i `rankedForTest` su pomoćnici u testu. `rankedForTest` zove `rankProphecies`.
- [ ] **Step 2: Run** `npx vitest run src/features/planner/builder/proposalView.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** isti test i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: describe a builder proposal row by row`.

### Task 8: Gumb i prijedlog u planeru

**Files:**
- Create:
  - `src/features/planner/builder/BuilderContext.tsx`
  - `src/features/planner/builder/BuilderButton.tsx`
  - `src/features/planner/builder/BuilderPanel.tsx`
- Modify:
  - `src/features/planner/PlannerPage.tsx`: `BuilderProvider apply={applyBuild}` oko oba stupca;
  - `src/features/planner/sections/Weapons.tsx`: `BuilderButton` nakon gumba „Swap Main and Backup“;
  - `src/features/planner/results/ResultsColumn.tsx`: `BuilderPanel` između `TargetControls` i `WeaponRows`;
  - `src/features/planner/Planner.module.css`: nove klase, samo s tokenima.
- Test: `src/features/planner/builder/Builder.test.tsx`

**Interfaces:**
- Consumes: `useOptimizerResult` sa zahtjevom `{ kind: "build", state }` (Task 4), `proposalView` (Task 7), `applyBuild` (Task 6) i `usePlanner`.
- Produces:
  ```ts
  export function BuilderProvider(props: { apply: (state: PlannerState) => void; children: ReactNode }): JSX.Element;
  export function useBuilder(): {
    status: "closed" | "computing" | "done" | "error";
    view: ProposalView | null;
    start: () => void;
    close: () => void;
    apply: () => void;
    buttonRef: RefObject<HTMLButtonElement | null>;
  };
  ```
  - `BuilderProvider` je jedini korisnik zahtjeva vrste `build`.
  - Prijedlog je otvoren dok je trenutno stanje, po `JSON.stringify`, jednako stanju za koje je builder pokrenut (odluka plana 10).
- **Doslovni tekstovi i ponašanje** (dizajn 6.1 i 6.8):
  - **Gumb** `Build the rest around these weapons`, preko cijele širine.
    - Ispod gumba je napomena `Picks spells, items, beads and Prophecies for your attributes and Gnosis.`
    - Bez Maina gumb je onemogućen, a njegov `aria-describedby` pokazuje na `Choose a Main weapon first.`
    - Dok builder računa, gumb je onemogućen, a uz njega stoji `<p role="status">Computing the build…</p>`.
  - **Prijedlog:**
    - Element je `<section aria-labelledby>`. Naslov je `<h2 className="label" tabIndex={-1}>` s tekstom `view.title`. Fokus prelazi na naslov kad prijedlog stigne (`done` ili `error`).
    - `change`:
      - velika brojka `formatDps(mainAfter)` s klasom `num`;
      - sažetak;
      - redovi kao `<dl>`;
      - napomena `kept`;
      - napomena `New weapons, spells and items at Mysterium III.`;
      - gumbi `Apply` i `Cancel`.
    - `prophecies`: tekst `Your spells, items and beads are already the best for these weapons.`, redovi, te gumbi `Apply` i `Cancel`.
    - `best`: tekst `Your build is already the best the builder finds for these weapons.` i gumb `Close`.
    - Greška: `<p role="alert">The build could not be computed.</p>` i gumb `Close`.
  - **Apply** zove `apply(proposal.state)`. Apply, Cancel i Close zatvaraju prijedlog i vraćaju fokus na gumb buildera.

- [ ] **Step 1: Write the failing tests.**
  - Testovi renderiraju `AppRoutes` s `optimizerClient`:
    - s ručnim klijentom (jedan odgođeni promise po zahtjevu, kao u `BuildCards.test.tsx`);
    - ili s pravim klijentom u glavnoj niti, gdje brojke moraju biti prave.
  - Dva ključna testa u kodu (`ownersLink` je link stanja iz vlasnikova primjera u Tasku 3, a `manualClient` je klijent iz `BuildCards.test.tsx`):
    ```ts
    const BUILD = { name: "Build the rest around these weapons" };
    it("disables the button without a Main weapon and says why", () => {
      renderPlanner("/planner");
      const button = screen.getByRole("button", BUILD);
      expect(button).toBeDisabled();
      expect(button).toHaveAccessibleDescription("Choose a Main weapon first.");
    });
    it("closes the proposal when the build changes", async () => {
      const client = manualClient();
      const user = userEvent.setup();
      renderPlanner(ownersLink, client);
      await user.click(screen.getByRole("button", BUILD));
      await user.click(screen.getByRole("button", { name: "Boss" }));
      client.resolve(0, { kind: "build", proposal: aProposalFor(client.requests[0]!) });
      await waitFor(() => expect(screen.queryByRole("region", { name: /^Builder ·/ })).toBeNull());
      expect(screen.getByRole("button", BUILD)).toBeEnabled();
    });
    ```
  - Svi testovi:
    1. „disables the button without a Main weapon and says why“, kao gore.
    2. „says Computing the build… while the builder works“, s ručnim klijentom.
    3. „shows the proposal and moves focus to its title“:
       - koristi pravi klijent u glavnoj niti i link iz vlasnikova primjera;
       - naslov je `Builder · Midas + Cricket` i ima fokus;
       - velika brojka i redovi jednaki su onima iz `proposalView` izračunatog u testu.
    4. „applies the proposal: the planner shows its numbers and Back returns the build before it“. Back radi kao u testu „goes back to /planner with Start over“.
    5. „closes the proposal when the build changes“ (Review Focus 1), kao gore: odgovor na stari zahtjev ne prikazuje prijedlog.
    6. „never shows a proposal asked for an older state“:
       - klik, promjena postavke, ponovni klik;
       - prvo se odgovori na noviji zahtjev, zatim na stariji;
       - vidi se samo noviji prijedlog.
    7. „offers only the Prophecies when the gear is already the best“: lažni odgovor razlikuje se samo u Prophecies.
    8. „says the build is already the best; Close returns focus to the button“.
    9. „says when the build could not be computed“: klijent odbije zahtjev, a `role="alert"` pokazuje tekst.
    10. „Cancel closes and keeps the build“.
- [ ] **Step 2: Run** `npx vitest run src/features/planner/builder/`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run src/features/planner/` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Visual check.**
  - Uzmi vlastiti build i `vite preview` na portu 5174.
  - Planer otvori iz linka iz vlasnikova primjera, klikni gumb kroz CDP i pričekaj prijedlog u stvarnom vremenu.
  - Snimi zaslon na 1400 px i 800 px, opiši slike u izvještaju i ugasi server po PID-u.
- [ ] **Step 6: Commit** `feat: add the builder button and its proposal to the planner`.

### Task 9: Prophecies na Torment karticama

**Files:**
- Modify: `src/features/torments/BuildCards.tsx`, `src/features/torments/Torments.module.css` (ako treba)
- Test: `src/features/torments/BuildCards.test.tsx`

**Interfaces:**
- Consumes: `rankProphecies`, `withProphecies` i `prophecyShortName` (Task 2).
- Ponašanje (dizajn 6.10):
  - Svaka kartica računa `rankProphecies(state, gameData)` u postojećem `useMemo`.
  - Kad lista nije prazna, kartica ispod oružja pokazuje `Prophecies: ${kratka imena odvojena s " · "}`.
  - Link `Open in planner` kodira `withProphecies(state, choices)`.

- [ ] **Step 1: Write the failing tests.**
  - „shows each card's Prophecies, ranked for its build“: tekst kartice jednak je onome iz `rankProphecies` izračunatog u testu.
  - „opens the planner with the card's Prophecies“: `decodeLink` na hrefu daje `build.prophecies` jednake slugovima iz rangiranja.
- [ ] **Step 2: Run** `npx vitest run src/features/torments/BuildCards.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run src/features/torments/` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Visual check:** `#/torments/iv` i `#/torments/vii` na 1400 px. Opiši slike u izvještaju.
- [ ] **Step 6: Commit** `feat: show and carry each Torment build's Prophecies`.

### Task 10: Dokumentacija

**Files:**
- Modify: `README.md`, `src/features/math/MathPage.tsx`, `docs/superpowers/specs/2026-12-04-buildfire-design.md`
- Test: `src/features/math/MathPage.test.tsx`

- **README:** novi odjeljak „The builder“. Opisuje:
  - gdje je gumb;
  - što builder zadržava, a što mijenja;
  - Mysterium III za nove predmete i za Backup koji izabere;
  - ocjenu A;
  - Apply i Back;
  - kako se rangiraju Prophecies, uz pretpostavku koju provjerava test G23 u `docs/game-data-guide.md`.
- **`#/math`:** nakon „Best builds“ dolazi novi `h2`, „The builder“, s istim točkama u kratkim odlomcima. Treba i rečenica da i Torment buildovi dobivaju Prophecies po istom pravilu. Tekst ne tvrdi da je pretraga dokazano optimalna.
- **Glavni spec §6.10:** redak „**Optimizer nikad ne bira Arcana ni Prophecies.** …“ postaje „**Optimizer nikad ne bira Arcana. Prophecies bira po Arcanima koja mogu donijeti (faza 4b).** …“. Ostatak retka ostaje isti.

- [ ] **Step 1: Write the failing test** u `MathPage.test.tsx`:
  - postoji naslov `The builder`;
  - postoji rečenica s `Mysterium III`;
  - postoji rečenica o Prophecies, koja spominje Arcana.
- [ ] **Step 2: Run** test. Expected: FAIL.
- [ ] **Step 3: Implement** README, `#/math` i spec.
- [ ] **Step 4: Run** `npx vitest run` i `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `docs: describe the builder and the Prophecy ranking`.

## Završna provjera faze 4b

1. **Testovi, typecheck i build:** `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze. `npm run data:torments`, pokrenut dvaput zaredom, ne ostavlja izmjenu u gitu, a vremena su ispod 2.000 ms.
2. **Paketi:** `git diff main -- package.json` je prazan.
   - Zabilježi JS: glavni chunk (nakon faze 4 imao je 781,8 kB) i chunk workera (149,7 kB).
   - Sonda na chunku workera daje 0.
3. **Ručni pregled screenshotova:**
   - planer s prijedlogom buildera na 1400 px i 800 px, snimljen preko CDP-a u stvarnom vremenu;
   - planer nakon Applyja;
   - `#/torments/iv` i `#/torments/vii` s Prophecies;
   - odjeljak „The builder“ na `#/math`.
4. **Commitovi i datoteke:** `git log main..HEAD --format=%B | grep -ci co-authored` daje 0. U svim promijenjenim datotekama CR je 0, a UTF-8 je valjan.
5. **Ništa izvan hasha:** `git grep -n "localStorage\|sessionStorage\|document.cookie" src` ne nalazi ništa.
