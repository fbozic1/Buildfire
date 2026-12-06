# Buildfire, faza 4 (optimizer i Torments): plan izrade

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Optimizer koji u Web Workeru složi tri najbolja builda za svaki Torment, stranica Torments na `#/torments/<id>` i panel „Better swaps“ u planeru.

**Architecture:**
- **Optimizer je čist kod** u `src/features/optimizer/`, bez DOM-a. Svaku brojku dobiva iz `evaluateBuild` (engine ostaje jedini izvor brojki).
  - `model.ts` pretvara izbor predmeta u stanje planera, po odlukama vlasnika.
  - `search.ts` traži najbolje buildove.
  - `why.ts` piše rečenicu „zašto“.
  - `swaps.ts` računa zamjene za planer.
- **Izvođenje:** isti kod radi u Web Workeru (`worker.ts`) ili, gdje Workera nema (testovi, stari preglednik), u istoj niti kroz `setTimeout`. Oba puta prolaze kroz jedan red (`queue.ts`): po vrsti zahtjeva jedan se izvodi, a najviše jedan čeka, i to najnoviji.
- **Zadani buildovi** za Tormente I–VIII, za Crowd i Boss, izračunaju se skriptom pri buildu (`npm run data:torments`). Spremaju se u `src/data/0.9.6/torment-builds.json` i isporučuju sa stranicom. Uživo se računa samo kad igrač promijeni weak spot, zaključa bead ili odabere Alpha modifikatore.
- **Kartica** ne sprema brojke: prikazuje `evaluateBuild` spremljenog izbora. Zato „Open in planner“ uvijek pokazuje istu brojku.

**Tech Stack:** React 19.3, react-router 8.5 (HashRouter), TypeScript 7.0 (strict, `noUncheckedIndexedAccess`), zod 4.6, Vite 8.4 (Worker preko `new Worker(new URL(...), { type: "module" })`), Vitest 5.1 + Testing Library, tsx za skriptu. Nema novih paketa.

**Spec:**
- Glavni dizajn: `docs/superpowers/specs/2026-12-04-buildfire-design.md`:
  - §5: odluke 2, 7 i 9
  - §6.5 i §6.7
  - §6.10 (cijeli)
  - §7.1, §7.2 („Better swaps“) i §7.3
  - §9 (optimizer) i §12 (faza 4)
- Dizajn faze 2b: `docs/superpowers/specs/2026-12-04-buildfire-phase-2b-game-data-design.md`. U njemu: atributi Torment buildova (§6.3, `ignoreAttributes`) i §12 (faza 4).
- `docs/superpowers/STATUS.md`:
  - „Sljedeći koraci“, točka 3: faza 4 je točno §6.10, a builder za odabrana oružja je faza 4b;
  - napomena u točki 1.7 o `ignoreAttributes`;
  - „Za sljedeće faze“.
- **Odluke vlasnika od 6. 12. 2026.** su u „Odlukama plana“, točke 1 i 2.

**Izvan opsega faze 4:**
- **Faza 4b:** builder za odabrana oružja.
- **Faza 5:**
  - tab Guide;
  - error boundary;
  - mobitel osim jednog stupca ispod 900 px;
  - prolaz pristupačnosti;
  - prolaz u Safariju;
  - izdvajanje podataka u zaseban chunk i code splitting (spec §12 stavlja brzinu u fazu 5).
- **Prikaz „treba Faith 40 (+10)“** za zamjene koje su blizu uvjeta: spec ga označava kao opcionalan.
- **Izravna šteta spellova, melee i incensea** (spec §6.6).
- **Ostale stavke iz „Za sljedeće faze“** koje ovaj plan ne navodi.

## Global Constraints

- **Jezik:** sučelje, kod, testovi i commit poruke su na engleskom.
- **TypeScript:** `strict: true` i `noUncheckedIndexedAccess: true`.
- **Paketi i mreža:** nema novih npm paketa. Nema vanjskih zahtjeva ni analitike.
- **Bez trajnog spremanja:** nema localStorage, sessionStorage ni cookieja. Build živi u hashu, a postavke stranice Torments u stanju komponente.
- **Routing:**
  - Hash routing s `react-router` 8; sve se importa iz `"react-router"`.
  - `#/torments` vodi na `#/torments/i`, a `#/torments/<id>` je stranica Tormenta (spec §7.1).
- **Izgled** (spec §7.6 i odobrena skica `.superpowers/brainstorm/1246-1796386026/content/torments.html`):
  - Boje i font dolaze iz `src/styles/tokens.css`.
  - Kontrast teksta je najmanje 4,5:1. Prigušeni tekst je `--text-muted`. Ništa se ne zatamnjuje s `opacity` na tekstu.
  - Brojke imaju klasu `num`, a labele klasu `label`.
  - Stranica Torments: popis lijevo (oko 200 px), detalji desno, tri kartice u retku. Ispod 900 px sve ide u jedan stupac.
- **Pristupačnost:**
  - Sve radi tipkovnicom, a fokus je vidljiv.
  - Stanje izračuna objavljuje se kroz `role="status"`.
  - Linkovi i gumbi imaju imena kakva navodi svaki task.
- **Sloj podataka i engine:**
  - Kod čita podatke samo iz `gameData` (`src/data/index.ts`). Iznimka je worker: on ih dobiva porukom `init`.
  - Engine se uvozi samo kroz `src/engine/index.ts`.
  - Engine se u ovoj fazi ne mijenja.
- **Optimizer je čist:**
  - Ne-testne datoteke u `src/features/optimizer/`, osim `worker.ts`, `client.ts`, `OptimizerContext.tsx` i `useOptimizerResult.ts`, nemaju DOM, `Date`, `Math.random` ni I/O.
  - Isti ulaz uvijek daje isti izlaz.
- **Determinizam** (spec §6.10): pri izjednačenju odlučuje manji broj korištenih pretpostavki (`assumptionsUsed.length`), zatim abecedni red imena (`Intl.Collator("en")`).
- **Nikad ne baca grešku i nikad ne prikazuje `NaN`, `undefined` ni `Infinity`:** ni za nepoznat Torment u adresi, ni za grešku workera, ni za Alpha bez tri modifikatora.
- **Testovi:**
  - Vitest 5 radi bez globala, a testovi stoje uz datoteku koju testiraju.
  - Brojke u testovima računa `evaluateBuild` ili funkcija iz ovog plana u samom testu. Nikad se ne prepisuju napamet.
  - Tipkanje i klik idu kroz `userEvent.setup()`.
  - U brojčana polja tipka se znak po znak, jer `NumberField` od faze 3 čuva upisani tekst dok je u fokusu.
- **Brzina:** jedna pretraga Tormenta mora završiti u manje od 2 s. Test broji pozive enginea, a skripta za zadane buildove ispisuje vrijeme po Tormentu.
- **Commitovi:**
  - Bez Co-Authored-By i bez bilo kakve AI atribucije.
  - Autor je lokalno postavljen (`Buildfire dev <buildfire-dev@localhost>`), a git konfiguracija se ne mijenja.
- **Datoteke su UTF-8 s LF krajevima.** Provjera: `tr -cd '\r' < <datoteka> | wc -c` = 0.
- **Procesi i vizualna provjera:**
  1. `npm run build`.
  2. Vlastiti `vite preview --port 5174 --strictPort` kroz `Start-Process -PassThru`, da se zna PID.
  3. Headless Edge s vlastitim `--user-data-dir`, kroz `timeout 75`.
  4. Server se gasi po PID-u.

  Procesi se nikad ne gase po imenu. Server na portu 5173 nije naš i ne dira se.

## Review Focus

1. **Brze promjene:**
   - **Na stranici Torments** (tipkanje weak spota, zaključavanje beada) kartice uvijek odgovaraju zadnjim postavkama. Stari rezultat se nikad ne prikaže, a red zahtjeva ne raste. *(Task 5: test reda. Task 9: test „zadnje postavke pobjeđuju“.)*
   - **U planeru** se „Better swaps“ odnosi na trenutni build, a „Apply“ ne primjenjuje zastarjelu zamjenu. *(Task 6: test zaštite.)*
2. **Zaključani bead iz savjeta s uvjetima** (Ailment Immunity Bead: Flesh 30, Witchery 30):
   - nalazi se u svakoj kartici;
   - „Needs“ navodi te atribute;
   - „Open in planner“ daje istu Main brojku i nijedno upozorenje „needs“. *(Task 9.)*
3. **Alpha:**
   - dok nisu odabrana tri modifikatora, kartica nema, nego poruka;
   - modifikator koji se isključuje s odabranim je onemogućen;
   - `noAmmoDrops` u Alphi rangira kao Torment VII i prikazuje obje brojke. *(Task 1: ocjena. Task 9: sučelje.)*
4. **Zastarjeli zadani buildovi** nakon promjene enginea ili podataka:
   - test svježine pada s porukom koja navodi `npm run data:torments`;
   - `npm run build` ih uvijek iznova izračuna. *(Task 7.)*
5. **Nepoznat Torment u adresi, i preglednik bez Workera:**
   - nepoznat Torment daje poruku i link, bez rušenja;
   - bez Workera radi rezerva u istoj niti, bez greške. *(Task 8: nepoznat id. Task 5: rezerva.)*

---

## Odluke plana

1. **Atributi Torment buildova (vlasnik, 6. 12. 2026., „Što beadovi traže“):**
   - Svaki atribut je najveći uvjet koji za njega traže beadovi builda, uključujući zaključane. Svi ostali atributi su 0, kao neutralni DPS u Libraryju.
   - `scenario.ignoreAttributes` ostaje `false` i ne mijenja značenje (napomena u STATUS 1.7).
   - Kartica navodi te atribute, a „Open in planner“ ih prenosi.
2. **Beadovi iz savjeta (vlasnik, 6. 12. 2026.):**
   - Zadano su otključani, a igrač ih zaključa jednim klikom.
   - Kurirani podatak je `tipBeads`:
     - Torment IV, V i VIII: `ailment-immunity-bead`;
     - Torment VII: `ammo-preservation-bead` i `ammo-reserves-bead-i`;
     - ostali: prazno.
   - Zaključati se mogu samo beadovi iz `tipBeads` tog Tormenta (spec §7.3).
3. **Gnosis i dostupnost predmeta:**
   - Torment build ima Gnosis svog Tormenta (`torment.gnosis`, V–VII), pa ima 5 rosary slotova.
   - Podataka o dostupnosti predmeta po Gnosisu nema. `gnosis.json` pokazuje da se sva oružja otključaju do Gnosisa IV, pa se računa sa svim predmetima. Stranica to kaže u napomeni.
4. **Mysterium III** za sva standardna oružja (spec §6.10). Isto vrijedi za spellove te relic, fetish i ring, radi dosljednosti, jer je to kasna igra.
5. **Što optimizer bira** (spec §6.10):
   - Main, Backup i Demonic.
   - Beadove, light i heavy spell te relic, fetish i ring, ali samo predmete čiji `itemMathStatus` nije `"not-in-math"`.
   - Melee, incense, Arcana i Prophecies ostaju prazni.
   - Fetish danas nema nijednog kandidata u izračunu, pa ostaje prazan.
6. **Ocjena builda:**
   - **Ocjena** je Main sustained DPS.
   - **Kad je među aktivnim modifikatorima `noAmmoDrops`** (Torment VII ili Alpha s njim), ocjena je `√(sustainedDps · ammoEconomy)` Main oružja (spec §6.10).
   - **Backup** se bira po svom sustained DPS-u na drugom cilju (odluka 9).
   - **Demonic** se bira po šteti po punjenju (`ammoEconomy`).
7. **Pretraga za jedno Main oružje (`bestPickFor`):**
   1. **Početak:** samo Main (Mysterium III). Zaključani beadovi su u rosaryju, a ostale pozicije su prazne.
   2. **Pohlepni korak:** za svaku slobodnu poziciju (light, heavy, relic, fetish, ring, sljedeći slobodni rosary slot) i svakog kandidata iz njenog skupa izračuna se ocjena. Uzima se najveći dobitak veći od `1e-9`. Ponavlja se dok dobitka ima i dok ima slobodnih pozicija.
   3. **Lokalna pretraga:** najviše 10 krugova. U svakom se za svaku zauzetu, nezaključanu poziciju isproba svaki drugi kandidat iz njenog skupa. Za beadove su to oni kojih još nema u buildu. Primjenjuje se najbolja zamjena kruga, ako diže ocjenu više od `1e-9`.
   4. **Ocjenjivanje:** tijekom koraka 1–3 build ima samo Main (bez Backupa i Demonica), jer je to oko 4× brže.
   5. **Izjednačenje:** manje pretpostavki, zatim redoslijed pozicija (light, heavy, relic, fetish, ring, rosary), zatim ime kandidata.
8. **Pretraga Tormenta (`searchTorment`):**
   - `bestPickFor` se izvede za svako standardno oružje.
   - Poredak: ocjena, zatim manje pretpostavki, zatim ime Maina.
   - Prva tri Maina dobivaju najbolji Backup (bilo koje drugo standardno oružje, s već odabranim predmetima), a zatim najbolji Demonic.
   - Konačna ocjena je ocjena cijelog builda.
9. **Kartica ne sprema brojke.**
   - JSON i worker vraćaju samo izbor (`TormentPick`) i ocjenu.
   - Brojke na kartici, rečenica „zašto“ i „Needs“ računaju se iz `evaluateBuild(toPlannerState(...))`.
10. **Zadani buildovi:**
    - `npm run data:torments` piše `src/data/0.9.6/torment-builds.json`: Tormenti I–VIII, za Crowd i Boss, uz weak spot iz registra (A-WEAKSPOT, 0,4), bez zaključanih beadova.
    - `npm run build` ga pokreće prvi.
    - Test svježine ponovno ocijeni svaki spremljeni build.
    - Alpha nema zadanih buildova.
11. **Uživo se računa** kad vrijedi bilo što od ovoga:
    - weak spot ≠ 0,4;
    - zaključan je barem jedan bead;
    - odabran je Alpha s tri modifikatora.

    Promjena cilja (Crowd ili Boss) koristi spremljene buildove.
12. **„Better swaps“** (spec §6.10 i §7.2):
    - **Pozicije koje se gledaju:**
      - Main oružje;
      - light i heavy spell te relic, fetish i ring;
      - rosary pozicije ispod broja slotova za Gnosis, uključujući jednu praznu ako je ima.
    - **Pozicije koje se ne gledaju:** Arcana (spec), te Backup i Demonic, jer imaju svoju metriku i picker ih već sortira.
    - **Prikaz:** dvije najveće pozitivne razlike Main DPS-a.
    - **Uvjeti:** bead s neispunjenim uvjetom ima razliku 0, pa se nikad ne predlaže (spec: „samo zamjene čije uvjete atributi zadovoljavaju“).
    - **Gdje se računa:** u workeru.
13. **Red i worker:**
    - Po vrsti zahtjeva (`torment`, `swaps`) jedan se izvodi, a najviše jedan čeka.
    - Novi zahtjev zamjenjuje onaj koji čeka. Zamijenjeni zahtjev vraća `null`.
    - Worker podatke dobiva jednom, porukom `init`, pa se ne učitavaju dvaput.
    - Provider stvara klijent u efektu, a čisti ga u cleanupu. To je sigurno pod StrictModeom, za razliku od `useState(() => ...)` uz cleanup.
14. **Rečenica „zašto“** (spec §7.3) uspoređuje Main izabranog builda s „golim“ buildom: isto oružje, isti Torment i postavke, bez predmeta, atributi 0. Pravilo i tekstovi su u Tasku 3.

## Struktura datoteka

| Datoteka | Odgovornost |
|---|---|
| `src/data/schema.ts`, `src/data/0.9.6/curated/torments.json` | `tipBeads` po Tormentu (Task 1) |
| `src/features/optimizer/model.ts` | postavke, izbor, atributi iz uvjeta, ocjena, pretvorba u `PlannerState` |
| `src/features/optimizer/search.ts` | skupovi kandidata, `bestPickFor`, `searchTorment` |
| `src/features/optimizer/why.ts` | rečenica „zašto“ |
| `src/features/optimizer/swaps.ts` | `betterSwaps` za planer |
| `src/features/optimizer/handle.ts` | čisti obrađivač zahtjeva (isti u workeru i u istoj niti) |
| `src/features/optimizer/queue.ts` | red: jedan radi, jedan čeka |
| `src/features/optimizer/client.ts`, `worker.ts` | klijent u istoj niti, klijent workera, odabir |
| `src/features/optimizer/OptimizerContext.tsx`, `useOptimizerResult.ts` | provider i hook (zadnji zahtjev pobjeđuje) |
| `src/features/optimizer/stored.ts`, `scripts/torments/precompute.ts`, `src/data/0.9.6/torment-builds.json` | zadani buildovi |
| `src/features/planner/results/BetterSwaps.tsx` | panel u stupcu rezultata |
| `src/features/planner/AlphaModifierPicker.tsx` | izbor Alpha modifikatora, zajednički planeru i stranici Torments |
| `src/features/torments/*` | stranica Torments |

---

### Task 1: Model Torment builda i beadovi iz savjeta

**Files:**
- Modify: `src/data/schema.ts` (`TormentSchema`), `src/data/0.9.6/curated/torments.json`, `src/data/schema.test.ts` ili test podataka koji već provjerava kurirane datoteke
- Create: `src/features/optimizer/model.ts`, `src/features/optimizer/model.test.ts`

**Interfaces:**
- Consumes:
  - iz enginea: `evaluateBuild`, `DEFAULT_SCENARIO`, `emptyBuild` i tipovi `Build`, `BuildResult`, `TormentId`;
  - iz planera: `PlannerState`;
  - `gameData`.
- Produces:

```ts
export type TormentTarget = "crowd" | "boss";
export type TormentSettings = {
  torment: TormentId; alphaModifiers: TormentModifierKey[]; target: TormentTarget;
  weakSpot: number; /* 0–1, A-WEAKSPOT */ lockedBeads: string[];
};
export type TormentPick = {
  main: string; backup: string | null; demonic: string | null;
  lightSpell: string | null; heavySpell: string | null; relic: string | null; fetish: string | null; ring: string | null;
  beads: string[];
};
export type TormentBuild = { pick: TormentPick; score: number };
export function defaultWeakSpot(data: GameData): number;                 // A-WEAKSPOT value from the registry (0.4)
export function defaultTormentSettings(torment: TormentId, data: GameData): TormentSettings; // crowd, default weak spot, no locks, no Alpha modifiers
export function requiredAttributes(beads: readonly string[], data: GameData): Record<Attribute, number>;
export function tormentKeys(settings: TormentSettings, data: GameData): Set<TormentModifierKey>;
export function tormentScore(result: BuildResult, keys: ReadonlySet<TormentModifierKey>): number;
export function toPlannerState(pick: TormentPick, settings: TormentSettings, data: GameData): PlannerState;
export function bareState(main: string, settings: TormentSettings, data: GameData): PlannerState;
```

- [ ] **Step 1: Write the failing tests**
  - **Data:** `tipBeads` postoji za svih 9 Tormenta, a svaki slug postoji u `gameData.beads`:
    - `iv`, `v`, `viii` = `["ailment-immunity-bead"]`;
    - `vii` = `["ammo-preservation-bead", "ammo-reserves-bead-i"]`;
    - ostali `[]`.
  - `requiredAttributes(["ailment-immunity-bead"])` daje Flesh 30, Witchery 30, a ostale 0. Za `["ammo-preservation-bead", "blessed-hits-bead"]` daje Arsenal 20 i Faith 40, tj. najveći uvjet po atributu. `[]` daje sve 0.
  - **`toPlannerState`** s izborom koji ima Main, Backup, spell, ring i dva beada, uz postavke za Torment IV:
    - `build.gnosis === 5` (za VII: `7`);
    - Mysterium 3 na Mainu, Backupu, spellu i ringu;
    - `melee`, `incense`, `arcana` i `prophecies` su prazni;
    - `attributes` je `requiredAttributes` beadova;
    - zaključani beadovi su na početku `beads`, bez ponavljanja;
    - `scenario`: target, torment i `alphaModifiers` samo za `alpha`; `ignoreAttributes: false`, `distance: null`;
    - `overrides` je `{}` kad je weak spot jednak zadanom, a `{ "A-WEAKSPOT": 0.6 }` za 0,6.
  - **`bareState`:** samo Main (Mysterium III), atributi 0, bez beadova.
  - **`tormentKeys`:** za `iv` vraća ključeve njegovih modifikatora bez `null`, a za `alpha` vraća `alphaModifiers`.
  - **`tormentScore`:**
    - bez `noAmmoDrops` vraća `main.sustainedDps`;
    - s njim vraća `Math.sqrt(main.sustainedDps * main.ammoEconomy)`, i to za VII i za Alpha s `noAmmoDrops` (test računa oboje iz `evaluateBuild`);
    - bez Maina, ili s nekonačnom vrijednošću, vraća 0.
- [ ] **Step 2: Run** `cd C:/Projekti/Buildfire && npx vitest run src/features/optimizer/model.test.ts`. Expected: FAIL, jer modul ne postoji.
- [ ] **Step 3: Implement**
  - U `TormentSchema` dodaj `tipBeads: z.array(SlugSchema)` i upiši vrijednosti iz Odluke 2.
  - Napiši funkcije u `model.ts`. Redoslijed atributa slijedi `AttributeSchema.options`.
- [ ] **Step 4: Run** isti test, pa `npx vitest run`. Expected: PASS, i nijedan stari test ne pada.
- [ ] **Step 5: Commit** `feat: model Torment builds and record the beads the wiki tips name`.

### Task 2: Pretraga

**Files:**
- Create: `src/features/optimizer/search.ts`, `src/features/optimizer/search.test.ts`

**Interfaces:**
- Consumes: Task 1, `evaluateBuild`, `itemMathStatus`.
- Produces:

```ts
export type SearchPools = {
  mains: string[]; backups: string[]; demonics: string[]; beads: string[];
  lightSpells: string[]; heavySpells: string[]; relics: string[]; fetishes: string[]; rings: string[];
};
export type SearchOptions = { evaluate?: typeof evaluateBuild; pools?: SearchPools };
export function defaultPools(data: GameData): SearchPools;
export function bestPickFor(main: string, settings: TormentSettings, data: GameData, options?: SearchOptions): TormentBuild; // Backup and Demonic null
export function searchTorment(settings: TormentSettings, data: GameData, options?: SearchOptions): TormentBuild[]; // up to 3, best first
```

- [ ] **Step 1: Write the failing tests**
  - **`defaultPools`:**
    - `mains` i `backups` su standardna oružja (`range !== "Demonic"`), a `demonics` su oružja s `range === "Demonic"`;
    - spellovi i predmeti razdvojeni su po `kind`;
    - nijedan slug u skupovima beadova, spellova i predmeta nema `itemMathStatus === "not-in-math"`.
  - **`searchTorment(defaultTormentSettings("iv"))`:**
    - vraća 3 builda s različitim Mainom, poredana po ocjeni od najveće;
    - Backup je standardni i različit od Maina, a Demonic je iz `demonics`;
    - `evaluateBuild(toPlannerState(...))` nema upozorenja `beadRequirementsUnmet` ni `tooManyBeads`;
    - `score` je jednak `tormentScore` toga rezultata (`toBeCloseTo(…, 9)`).
  - **Determinizam:** dva poziva daju `toEqual` jednake rezultate.
  - **Zaključani bead:** s `lockedBeads: ["ailment-immunity-bead"]` za IV svaki izbor sadrži taj bead.
  - **Torment VII:** `score` je `√(sustainedDps · ammoEconomy)` Main oružja iz ponovljenog izračuna.
  - **Budžet:** brojač u `evaluate` za jedan `searchTorment(defaultTormentSettings("iv"))` broji najviše `60000` poziva.
  - **Iscrpna provjera** (spec §9), dva slučaja:
    - Main `midas`, Torment I, Crowd;
    - Main `fatum`, Torment IV, Boss.

    Smanjeni skupovi:
    - beads: `bead-of-cain`, `blessed-aim-bead-i`, `blessed-aim-bead-ii`, `ailment-power-bead-i`, `elemental-duration-bead-i`, `acute-ailment-bead`, `ammo-reserves-bead-i`;
    - light: `fireballs`, `lightning-bolt`;
    - heavy: `burning-stake`, `ice-sphere`;
    - relic: `painted-tooth`, `parasite`;
    - ring: `dynamo-ring`, `static-ring`;
    - fetish: prazno.

    Test prođe kroz sve podskupove beadova do 5 i kroz svaku poziciju (prazno ili jedan od dva). Najbolja ocjena mora biti jednaka `bestPickFor(...).score` (`toBeCloseTo(…, 9)`). Ako heuristika promaši, proširi pretragu (npr. čuvaj 3 najbolja djelomična builda u svakom koraku), a test ne smiješ oslabiti.
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/search.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** po Odlukama 5–8. Ocjena se uvijek računa kroz `toPlannerState`, pa atributi slijede beadove. Izjednačenja rješavaj kako ih navodi Odluka 7.
- [ ] **Step 4: Run** test, pa `npx vitest run`. Expected: PASS. U izvještaj upiši broj poziva enginea za Torment IV.
- [ ] **Step 5: Commit** `feat: search the best Torment builds`.

### Task 3: Rečenica „zašto“

**Files:**
- Create: `src/features/optimizer/why.ts`, `src/features/optimizer/why.test.ts`

**Interfaces:**
- Consumes: `WeaponResult` iz enginea, `formatShare` iz `src/features/planner/format.ts`.
- Produces: `export function whySentence(main: WeaponResult, bare: WeaponResult, keys: ReadonlySet<TormentModifierKey>): string`

**Pravilo:**
- **Razlozi i njihove vrijednosti:**
  - **`range`:** vrijedi kad `keys` ima `rangeRuleFar` ili `rangeRuleClose`, a `main.hit.rangeFactor >= 1`. Uvijek ide prvi.
  - **`crit`:** `main.hit.critFactor / bare.hit.critFactor − 1`. Samo kad je `bare.hit.critFactor > 0`.
  - **`bonus`:** `main.hit.bonusFactor / bare.hit.bonusFactor − 1`. Samo kad je `bare.hit.bonusFactor > 0`.
  - **`chains`, `dots` i `crowd`:** `chainDps`, `dotDps` i `crowdHitDps` podijeljeni s `main.sustainedDps`. Samo kad je `sustainedDps > 0`.
- **Prag:** razlog ulazi kad mu je vrijednost barem `0.05` i konačna je.
- **Odabir:** uzimaju se najviše dva razloga. `range` je prvi ako vrijedi, a ostali idu po vrijednosti. Pri izjednačenju redoslijed je crit, bonus, chains, dots, crowd.
- **Rečenica:** dijelovi se spajaju s `"; "`, prvo slovo je veliko, a na kraju je točka. `p` je `formatShare(vrijednost)`, s no-break spaceom.
- **Tekstovi:**
  - range: `its range avoids the Torment's range penalty`
  - crit: `crits add +${p} per hit`
  - bonus: `beads and items add +${p} damage`
  - chains: `Shock chains make up ${p} of the DPS`
  - dots: `damage over time makes up ${p} of the DPS`
  - crowd: `hits on other enemies make up ${p} of the DPS`
  - bez razloga: `Its own damage carries the build.`

- [ ] **Step 1: Write the failing tests.** Testovi koriste sintetičke `WeaponResult`: pomoćnik postavlja sve faktore na 1, `sustainedDps` na 100, a ostale DPS-ove na 0. Očekivani tekstovi doslovno:
  - range + crit 1,34 prema 1: `"Its range avoids the Torment's range penalty; crits add +34 % per hit."`. Prije `%` je U+00A0.
  - bonus 1,45 i chains 22: `"Beads and items add +45 % damage; Shock chains make up 22 % of the DPS."`
  - Svi razlozi ispod 5 %: `"Its own damage carries the build."`
  - `rangeFactor` 0,5: range se ne spominje.
  - `bare.hit.critFactor` 0: nema crit razloga i nema `NaN`.
  - Crit i bonus su oba 0,2: crit je prvi.
  - Tri razloga iznad praga: u rečenici su samo dva.
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/why.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** po pravilu iznad.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: explain each Torment build in one sentence`.

### Task 4: Better swaps

**Files:**
- Create: `src/features/optimizer/swaps.ts`, `src/features/optimizer/swaps.test.ts`

**Interfaces:**
- Consumes: `candidatesFor`, `slotItem` iz `src/features/planner/candidates.ts`, `PlannerState` i `SlotRef`, `gameData.gnosis`.
- Produces:

```ts
export type Swap = {
  slot: SlotRef; from: { slug: string; name: string } | null; to: { slug: string; name: string };
  delta: number; base: number; // Main DPS difference and the Main DPS now
};
export function betterSwaps(state: PlannerState, data: GameData, limit?: number): Swap[]; // limit 2
```

- [ ] **Step 1: Write the failing tests**
  - Bez Maina vraća `[]`.
  - Za build samo s Midasom:
    - najviše 2 zamjene, sve s `delta > 0` i konačnim;
    - prva ima najveći `delta` od svih kandidata koje test sam dobije iz `candidatesFor` za pozicije iz Odluke 12;
    - `from` je `null` za praznu poziciju.
  - Nikad se ne predlažu Arcana, Backup ni Demonic.
  - Bead s neispunjenim uvjetom nikad nije među zamjenama: `blessed-hits-bead` (Faith 40) se uz atribute 0 ne predlaže.
  - Rosary: uz Gnosis 0 (jedan slot) i jedan bead gleda se samo indeks 0. Uz Gnosis V i dva beada gledaju se indeksi 0, 1 i 2 (prazan).
  - **Poredak:** `delta` silazno, zatim pozicija (main, lightSpell, heavySpell, relic, fetish, ring, rosary po indeksu), zatim `to.name`.
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/swaps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** preko `candidatesFor` po poziciji. Uzimaju se kandidati koji nisu trenutni i imaju `delta > 1e-9`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: find the two best swaps for the planner`.

### Task 5: Red, worker, klijent i provider

**Files:**
- Create:
  - `src/features/optimizer/handle.ts`, `queue.ts`, `client.ts`, `worker.ts`, `OptimizerContext.tsx`, `useOptimizerResult.ts`
  - njihovi testovi: `handle.test.ts`, `queue.test.ts`, `client.test.ts`, `OptimizerContext.test.tsx`

**Interfaces:**
- Consumes: Taskovi 1, 2 i 4.
- Produces:

```ts
export type OptimizerRequest = { kind: "torment"; settings: TormentSettings } | { kind: "swaps"; state: PlannerState };
export type OptimizerResult = { kind: "torment"; builds: TormentBuild[] } | { kind: "swaps"; swaps: Swap[] };
export function handleRequest(request: OptimizerRequest, data: GameData): OptimizerResult;
export type OptimizerClient = { request(r: OptimizerRequest): Promise<OptimizerResult | null>; dispose(): void }; // null: replaced by a newer request of its kind
export function createQueuedClient(execute: (r: OptimizerRequest) => Promise<OptimizerResult>, onDispose?: () => void): OptimizerClient;
export function createInlineClient(data: GameData): OptimizerClient;            // execute on setTimeout(0)
export type WorkerLike = {
  postMessage(message: unknown): void;
  addEventListener(type: "message" | "error", listener: (event: { data?: unknown; message?: string }) => void): void;
  terminate(): void;
};
export function createWorkerClient(data: GameData, makeWorker: () => WorkerLike): OptimizerClient;
export function createDefaultClient(data: GameData): OptimizerClient; // a Worker when one can be made, else inline
export function OptimizerProvider(props: { client?: OptimizerClient; children: ReactNode }): JSX.Element;
export function useOptimizerResult(request: OptimizerRequest | null): {
  status: "idle" | "computing" | "done" | "error"; result: OptimizerResult | null; // result keeps the last done value while computing
};
```

**Poruke workera:**
- `{ type: "init", data }` šalje se jednom.
- Zatim ide `{ type: "run", id, request }`.
- Odgovor je `{ id, result }` ili `{ id, error: string }`.

`worker.ts` samo prima poruke i zove `handleRequest`.

- [ ] **Step 1: Write the failing tests**
  - **`handleRequest`** daje isto što i izravni `searchTorment` ili `betterSwaps`.
  - **Red** (s ručno upravljanim `execute`):
    - tri brza zahtjeva iste vrste: prvi se izvodi, drugi vraća `null`, a treći se izvodi nakon prvog;
    - zahtjevi različite vrste ne zamjenjuju jedni druge;
    - kad `execute` odbije, obećanje odbija s istom porukom, a sljedeći zahtjev se i dalje izvodi;
    - `dispose` zove `onDispose`.
  - **Klijent workera** s lažnim `WorkerLike`:
    - `init` s podacima šalje se točno jednom, prije prvog `run`;
    - odgovori se spajaju po `id`;
    - `{ id, error }` daje odbijanje;
    - `dispose` zove `terminate`.
  - **Rezerva bez Workera:** u jsdomu nema `Worker`, pa `createDefaultClient(gameData)` radi i vraća isti rezultat kao `handleRequest`.
  - **Provider i hook:**
    - `useOptimizerResult` za zahtjev `swaps` prelazi iz `computing` u `done` s `betterSwaps`;
    - dva brza zahtjeva: prikazan je samo rezultat drugog;
    - klijent koji odbija daje `error` bez iznimke;
    - pod `<StrictMode>` radi, i nikad ne zove klijent nad kojim je pozvan `dispose`.
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Worker:** stvara se kao `new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })` unutar `try`, a ako to ne uspije, koristi se klijent u istoj niti.
  - **Provider** (Odluka 13):
    - stvara klijent u `useEffect` i čisti ga u cleanupu;
    - dok klijenta nema, hook vraća `computing`;
    - prop `client` služi testovima.
  - **Hook:** ključ zahtjeva je `JSON.stringify(request)`, i to je ovisnost efekta.
- [ ] **Step 4: Run** testove optimizera, pa `npx vitest run` i `npm run build`. Expected: PASS. Build mora proizvesti zaseban chunk workera: upiši njegovo ime i veličinu u izvještaj.
- [ ] **Step 5: Commit** `feat: run the optimizer in a Web Worker behind a latest-wins queue`.

### Task 6: Better swaps u planeru

**Files:**
- Create: `src/features/planner/results/BetterSwaps.tsx`, `src/features/planner/results/BetterSwaps.test.tsx`
- Modify:
  - `src/features/planner/results/ResultsColumn.tsx`: panel ide nakon „Damage per full ammo“, a prije „Check your build“;
  - `src/app/AppRoutes.tsx`: `<OptimizerProvider>` obuhvaća `<PlannerProvider>`;
  - `Planner.module.css`.

**Interfaces:**
- Consumes: `useOptimizerResult`, `Swap`, `slotLabel`, `formatDelta`, akcija `pick`.

**Prikaz:**
- **Kad se prikazuje:** samo kad postoji Main.
- **Naslov:** label `Better swaps`.
- **Red:**
  - tekst `${slotLabel(slot)}: ${from?.name ?? "empty"} → ${to.name}`;
  - `formatDelta(delta, base)` u `num`;
  - gumb `Apply` s imenom `` `Apply: ${slotLabel(slot)}, ${to.name}` ``.
- **Bez zamjena:** `No swap raises the Main DPS.`
- **Greška:** `Better swaps could not be computed.`
- **Dok se računa:** stari redovi ostaju, gumbi su onemogućeni, a sekcija ima `aria-busy="true"`. Ništa se ne zatamnjuje.
- **„Apply“ ne čini ništa** kad pozicija više ne drži `from`.

- [ ] **Step 1: Write the failing tests.** Testovi renderiraju planer s klijentom u istoj niti, a za stanja čekanja, greške i praznog popisa s lažnim klijentom.
  - Za Midas su tekstovi i razlike iz `betterSwaps(state)` izračunatog u testu.
  - „Apply“ prve zamjene mijenja gumb pozicije u `"<Slot>: <to.name>"`.
  - Bez Maina nema sekcije.
  - Lažni klijent koji vraća `[]` daje `No swap raises the Main DPS.`
  - Klijent na čekanju: gumbi su onemogućeni i `aria-busy` je `true`.
  - Odbijanje daje poruku o grešci.
  - Zastarjela zamjena (`from` koji pozicija ne drži) nakon „Apply“ ne mijenja stanje.
- [ ] **Step 2: Run** `npx vitest run src/features/planner/results/BetterSwaps.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** cijeli suite. Expected: PASS, a postojeći testovi planera bez izmjena osim nužnih. Svaku izmjenu postojećeg testa navedi u izvještaju.
- [ ] **Step 5: Commit** `feat: show the two best swaps in the planner`.

### Task 7: Zadani buildovi

**Files:**
- Create: `scripts/torments/precompute.ts`, `src/features/optimizer/stored.ts`, `src/features/optimizer/stored.test.ts`, `src/data/0.9.6/torment-builds.json` (generira se)
- Modify: `package.json` (skripte)

**Interfaces:**
- Consumes: Taskovi 1 i 2.
- Produces:
  - `export function storedTormentBuilds(torment: TormentId, target: TormentTarget): TormentBuild[] | null` (null za `alpha`);
  - skripta `"data:torments": "tsx scripts/torments/precompute.ts"`;
  - `"build": "npm run data:torments && tsc --noEmit && vite build"`.
- **JSON:** `{ "gameVersion": "0.9.6", "weakSpot": 0.4, "torments": { "i": { "crowd": [TormentBuild, …], "boss": [...] }, …, "viii": … } }`.
  - Ključevi su u tom redoslijedu.
  - Uvlaka su 2 razmaka, a na kraju je `\n`.
  - Validira se zod shemom u `stored.ts` (slugovi kroz `SlugSchema`, a `score` je konačan i nije negativan).

- [ ] **Step 1: Write the failing tests** u `stored.test.ts`:
  - spremljena datoteka prolazi shemu;
  - `gameVersion === CURRENT_GAME_VERSION`, a `weakSpot === defaultWeakSpot(gameData)`;
  - za I–VIII i oba cilja postoje 3 builda s različitim Mainom;
  - **svježina:** za svaki build `score` je jednak `tormentScore(evaluateBuild(toPlannerState(pick, settings)))` (`toBeCloseTo(…, 9)`), gdje su `settings` zadane postavke s tim ciljem. Poruka greške je `Stored Torment builds are stale: run npm run data:torments`;
  - `storedTormentBuilds("alpha", "crowd") === null`.
- [ ] **Step 2: Run** `npx vitest run src/features/optimizer/stored.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Skripta piše datoteku, ispisuje vrijeme po Tormentu i cilju u ms, a na grešku izlazi s kodom 1.
  - `stored.ts` uvozi JSON i validira ga pri učitavanju, kao `src/data/index.ts`.
- [ ] **Step 4: Run** `npm run data:torments` dvaput. Expected:
  - `git status --short src/data` nakon drugog pokretanja ne pokazuje novu izmjenu;
  - svako vrijeme je ispod 2000 ms.

  Zatim pokreni test i `npm run build`. Expected: PASS. Vremena upiši u izvještaj.
- [ ] **Step 5: Commit** `feat: precompute the default Torment builds at build time`.

### Task 8: Stranica Torments: popis i detalji

**Files:**
- Create:
  - `src/features/torments/TormentsPage.tsx`, `TormentList.tsx`, `TormentDetails.tsx`, `Torments.module.css`, `TormentsPage.test.tsx`
  - `src/features/planner/AlphaModifierPicker.tsx`
- Modify:
  - `src/app/AppRoutes.tsx` i njegov test;
  - `src/features/planner/sections/Torment.tsx`: koristi `AlphaModifierPicker`;
  - `src/features/planner/labels.ts`: `HOOK_LABELS` se seli ovamo.

**Interfaces:**
- Produces:
  - `AlphaModifierPicker({ chosen: TormentModifierKey[]; onToggle: (key: TormentModifierKey) => void })`, s istim pravilima kao danas: najviše 3, a par koji se isključuje je onemogućen;
  - `HOOK_LABELS`.

**Rute:**
- `torments` → `<Navigate to="/torments/i" replace />`;
- `torments/:id` → `TormentsPage`.

**Sadržaj:**
- **Popis:** `<nav aria-label="Torments">`.
  - Svaka stavka je link s tekstom `torment.name` i manjim tekstom `Gnosis ${numeral}`, a za Alphu `3 random`.
  - Aktivna stavka ima `aria-current="page"`.
- **Detalji:**
  - `<h1>` je `torment.name`.
  - `Regions: ${regions.join(" · ")}`.
  - `First reward: ${firstReward}`, samo kad nije null.
  - `Needs Gnosis ${numeral}`.
  - `<h2>Modifiers</h2>`: popis s oznakama iz `HOOK_LABELS`. Za Alphu umjesto popisa piše `Three random modifiers. Choose the ones you got.` i `AlphaModifierPicker`.
  - `<h2>Tips from the Witchfire wiki</h2>`: popis savjeta i link `Source: Witchfire Wiki` na `${gameData.meta.wikiBase}/wiki/Torments`. Skriva se kad savjeta nema.
- **Nepoznat id:** `Unknown Torment.` i link `See all Torments` na `/torments`.

- [ ] **Step 1: Write the failing tests**
  - **Rute:** `/torments` vodi na `/torments/i` (`<h1>` „Torment I“). Link „Torments“ u glavnoj navigaciji ima `aria-current="page"`.
  - **Popis:** 9 linkova, a za IV tekst sadrži „Torment IV“ i „Gnosis V“.
  - **Detalji za IV:**
    - regije „Irongate Castle · Witch Mountain“;
    - „First reward: Biting Tongue“;
    - „Needs Gnosis V“;
    - 4 modifikatora s oznakama iz podataka;
    - 3 savjeta;
    - `href` izvora je `https://witchfire.wiki.gg/wiki/Torments`.
  - **Alpha:** 13 checkboxova. Nakon odabira jednog modifikatora iz para iz `exclusivePairs` drugi je onemogućen. Kad su odabrana 3, ostali su onemogućeni. „First reward“ se ne prikazuje.
  - **`/torments/x`:** „Unknown Torment.“ i link.
  - **Planer:** postojeći testovi odjeljka Torment i dalje prolaze.
- [ ] **Step 2: Run** `npx vitest run src/features/torments src/app`. Expected: FAIL.
- [ ] **Step 3: Implement** prema skici: popis oko 200 px, detalji desno, ispod 900 px jedan stupac.
- [ ] **Step 4: Run** cijeli suite. Expected: PASS. Napravi screenshot `#/torments/iv` na 1400 px i opiši ga u izvještaju.
- [ ] **Step 5: Commit** `feat: add the Torments page with the list and each Torment's details`.

### Task 9: Stranica Torments: postavke i buildovi

**Files:**
- Create: `src/features/torments/SettingsPanel.tsx`, `BuildCards.tsx`, `useTormentBuilds.ts`, `BuildCards.test.tsx` (ili testovi u `TormentsPage.test.tsx`)
- Modify: `TormentsPage.tsx`, `Torments.module.css`

**Interfaces:**
- Consumes: Taskovi 1, 3, 5 i 7, `NumberField`, `encodeLink`, `CURRENT_GAME_VERSION`, `formatDps`.
- Produces: `useTormentBuilds(settings: TormentSettings): { status: "computing" | "done" | "error" | "needsModifiers"; builds: TormentBuild[] }`:
  - za zadane postavke vraća `storedTormentBuilds` (Odluka 11);
  - za Alphu s manje od 3 modifikatora vraća `needsModifiers`;
  - inače vraća rezultat `useOptimizerResult({ kind: "torment", settings })`.

**Postavke:**
- **Weak spot:** `Weak spot hits`, `NumberField` 0–100 s `%`.
- **Target:** gumbi `Crowd` i `Boss` s `aria-pressed`.
- **Zaključavanje:** checkbox `Lock ${bead.name} (from tips)` za svaki `tipBeads`.
- **Što se pamti pri promjeni Tormenta:** weak spot i cilj ostaju. Zaključani beadovi i Alpha modifikatori se brišu.

**Buildovi:**
- **Naslov i napomena:**
  - `<h2>Best builds for ${torment.name}</h2>`;
  - napomena `Computed with Mysterium III, the attributes each build's beads need, and every item.`;
  - kad je `noAmmoDrops` aktivan, i `Ranked by Main DPS and damage per full ammo together.`
- **Stanja:**
  - računa se: `Computing the best builds…` (`role="status"`), bez kartica;
  - greška: `The best builds could not be computed.`;
  - Alpha bez 3 modifikatora: `Choose 3 modifiers to compute the best builds.`
- **Kartice:** `<ol aria-label="Best builds">`. Svaka kartica ima:
  - `#${rank}`;
  - veliku brojku `formatDps(main.sustainedDps)` s labelom `Main DPS`;
  - uz `noAmmoDrops` i red `Damage per full ammo` s `formatDps(main.ammoEconomy)`;
  - red oružja `Main · Backup · Demonic` (imena; prazno se izostavlja);
  - `Needs Flesh 30 · Witchery 30`, tj. atribute iznad 0 redom iz `AttributeSchema`, ili `No attribute requirements`;
  - `whySentence(main, bareMain, keys)`;
  - link `Open in planner` s imenom `` `Open build #${rank} in the planner` `` na `/b/${encodeLink(toPlannerState(pick, settings), CURRENT_GAME_VERSION)}`.

- [ ] **Step 1: Write the failing tests** s klijentom u istoj niti, a za grešku s lažnim klijentom:
  - **Zadano za IV:** 3 kartice redom kao `storedTormentBuilds("iv", "crowd")`. Main brojka svake kartice jednaka je `formatDps` iz `evaluateBuild(toPlannerState(...))` izračunatog u testu. Nema teksta „Computing“.
  - **Kartica:** „Needs“ i rečenica „zašto“ jednaki su vrijednostima izračunatim u testu.
  - **„Open in planner“:** `decodeLink` daje stanje jednako `toPlannerState(pick, settings)`, bez napomena. Klik otvara planer s istom velikom brojkom.
  - **Boss:** kartice iz `storedTormentBuilds("iv", "boss")`.
  - **Zaključavanje** Ailment Immunity Beada (Review Focus 2):
    - prvo se vidi `Computing the best builds…`, zatim 3 kartice;
    - svaki dekodirani link ima taj bead i atribute Flesh i Witchery barem 30;
    - planer za prvu karticu nema upozorenje `beadRequirementsUnmet`.
  - **Weak spot:** tipkanje `60` znak po znak daje link s `overrides: { "A-WEAKSPOT": 0.6 }`. Dvije brze promjene (`55` pa `70`) završe s karticama za `0.7` (Review Focus 1).
  - **VII:** napomena o rangiranju i red `Damage per full ammo` na svakoj kartici.
  - **Alpha** (Review Focus 3):
    - bez modifikatora poruka `Choose 3 modifiers…`;
    - nakon tri spojiva, npr. `noAmmoDrops`, `rangedDamageUp` i `healthUp`, kartice s obje brojke.

    Parovi koji se isključuju su `critOnly`/`noCrits`, `healthDown`/`healthUp` i `rangeRuleClose`/`rangeRuleFar`.
  - **Greška:** lažni klijent koji odbija daje `The best builds could not be computed.`
  - **Promjena Tormenta** (IV → VII) zadrži cilj i weak spot, a obriše zaključane beadove.
- [ ] **Step 2: Run** `npx vitest run src/features/torments`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** cijeli suite i `npm run build`. Expected: PASS. Napravi screenshotove `#/torments/iv` i `#/torments/vii` na 1400 px i opiši ih.
- [ ] **Step 5: Commit** `feat: show the three best builds for each Torment with live settings`.

### Task 10: Dokumentacija i `#/math`

**Files:**
- Modify: `README.md`, `src/features/math/MathPage.tsx`, `src/features/math/MathPage.test.tsx`

**Sadržaj:**
- **README, novi odjeljak „Torments and the optimizer“:**
  - Što stranica računa.
  - Pravila iz Odluka 1, 3, 4, 6 i 7, kratko.
  - Da `npm run data:torments` piše zadane buildove, da ga `npm run build` pokreće sam i da test svježine pada dok se ne pokrene.
  - Da se izračun uživo i „Better swaps“ izvode u Web Workeru.
- **`#/math`, novi odjeljak `<h2>Best builds</h2>`** s pet točaka na engleskom:
  1. atributi iz uvjeta beadova;
  2. Mysterium III i Gnosis Tormenta;
  3. svi predmeti s math hookom, a bez Arcana i Prophecies;
  4. ocjena (Main DPS; uz „No ammo chests or drops“ geometrijska sredina s štetom po punjenju);
  5. izjednačenje (manje pretpostavki, pa abeceda).

- [ ] **Step 1:** Test: `#/math` ima naslov razine 2 „Best builds“ i pet stavki u njegovom popisu.
- [ ] **Step 2: Run** test. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** cijeli suite. Expected: PASS.
- [ ] **Step 5: Commit** `docs: describe the optimizer and the Torments page`.

## Završna provjera faze 4

1. `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze. `npm run data:torments` dvaput zaredom ne ostavlja izmjenu u gitu, a ispisana vremena su ispod 2000 ms.
2. **Paketi:** `git diff main -- package.json` pokazuje samo skripte. Zabilježi JS: glavni chunk (nakon faze 3 imao je 740,6 kB) i chunk workera.
3. **Ručni pregled screenshotova** na 1400 px:
   - `#/torments/iv`, `#/torments/vii` i `#/torments/alpha`;
   - `#/torments/iv` na 800 px;
   - planer s buildom otvorenim iz linka, s vidljivim „Better swaps“.
4. **Commitovi:** `git log main..HEAD --format=%B | grep -ci co-authored` = 0, a CR je 0 u svim promijenjenim datotekama.
5. **Ništa izvan hasha:** `git grep -n "localStorage\|sessionStorage\|document.cookie" src` ne nalazi ništa.
