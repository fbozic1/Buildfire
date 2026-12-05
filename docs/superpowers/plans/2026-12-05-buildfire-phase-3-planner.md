# Buildfire, faza 3 (planer): plan izrade

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Planer na `#/` i `#/planner` (raspored A) u kojem igrač složi build i odmah vidi rezultate.
- **Build:**
  - oružja s Mysteriumom
  - spellovi, melee, relic, fetish, ring i incense
  - rosary po Gnosisu i atributi
  - Torment, Arcana i Prophecies
- **Rezultati:**
  - Main, Backup i Demonic
  - time to kill
  - upozorenja i korištene pretpostavke
- **Picker** za svaki slot ima pretragu i razliku u DPS-u.
- **Dijeljenje:** build se dijeli linkom `#/b/<payload>`.

**Architecture:**
- **Engine ostaje jedini izvor brojki.**
  - Planer zove `evaluateBuild` za trenutno stanje i, u pickeru, za svakog kandidata.
  - Jedan izračun traje oko 0,26 ms, pa razlike za 121 arcanum traju oko 33 ms. Web Worker zato ne treba; on dolazi s optimizerom u fazi 4.
- **Stanje je čisti model:** `PlannerState = { build, scenario }`, s reducerom u `state.ts`.
  - React ga drži u `PlannerProvider` iznad ruta, pa build ostaje i nakon odlaska u Library.
- **Adresa je uvijek link na build.**
  - Svaka promjena zamijeni hash s `#/b/<payload>`: JSON formata v1 s verzijom podataka, komprimiran lz-stringom.
  - Dekoder provjerava svako polje zasebno i nikad ne baca grešku. Neispravnu vrijednost vraća na zadanu i navodi je u traci.

**Tech Stack:**
- React 19.3, react-router 8.5, zod 4.6, TypeScript 7.0, Vitest 5.1
- Testing Library s user-event 14, CSS Modules
- Jedini novi paket je `lz-string` 1.5.0 (MIT, ima vlastite tipove), jer ga spec §7.5 navodi.

**Spec:**
- Glavni dizajn: `docs/superpowers/specs/2026-12-04-buildfire-design.md`:
  - §5 (odluke 4 i 9)
  - §6.1, §6.6 i §6.9
  - §6.10 („Prijedlozi i delte“, „Atributi“)
  - §7.1, §7.2, §7.5 i §7.6
  - §9 i §12 (faza 3)
- Dizajn faze 2b: `docs/superpowers/specs/2026-12-04-buildfire-phase-2b-game-data-design.md`:
  - §5 (odluka 1, udaljenost)
  - §6.6 i §6.9
  - §6.10 (Alpha parovi)
  - §6.12 i §12 (faza 3)
- **Odluke vlasnika za fazu 3 i odgođene stavke** su u `docs/superpowers/STATUS.md`: „Sljedeći koraci“, točka 2, i „Za sljedeće faze“. Ovaj plan ih preuzima u „Odlukama plana“.

**Izvan opsega faze 3:**
- **Faza 4** (spec §12):
  - panel „Better swaps“
  - optimizer i Web Worker
  - stranica Torments i unaprijed izračunati rezultati
- **Faza 5:** od mobitela ova faza radi samo jedan stupac ispod 900 px. Sticky traka s DPS-om i pickeri preko cijelog ekrana dolaze tek tada.
- Izravna šteta spellova, melee i incensea (spec §6.6).
- **Stagger:** planer ga ne prikazuje, pa R11 (prazni pragovi su imunitet) dolazi na red tek kad ga neka faza prikaže.
- Stavke iz `STATUS.md` „Za sljedeće faze“ koje ovaj plan ne navodi, npr. izgled Libraryja i „Testovi koje vrijedi dodati“.

## Global Constraints

- **Jezik:** sučelje, kod, testovi i commit poruke su na engleskom.
- **TypeScript:** `strict: true` i `noUncheckedIndexedAccess: true`.
- **Paketi i mreža:**
  - Nema vanjskih zahtjeva ni analitike.
  - Jedini novi npm paket je `lz-string@1.5.0`. Uvozi se kao `import LZString from "lz-string"`. Paket je CommonJS, pa imenovani importi ne rade u Vitestu.
- **Bez trajnog spremanja:** nema localStorage, sessionStorage ni cookieja. Build živi samo u hashu i nikad ne ide serveru (spec §7.5).
- **Routing:**
  - Hash routing s `react-router` 8; sve se importa iz `"react-router"`.
  - Planer se otvara na `/`, `/planner` i `/b/:payload`.
- **Izgled** (spec §7.6):
  - Boje i font dolaze iz `src/styles/tokens.css`.
  - Kontrast teksta je najmanje 4,5:1. Prigušeni tekst koristi `--text-muted`, a `--text-dim` služi samo za ukrase.
  - Brojke imaju klasu `num`.
  - Labele su velikim slovima, s klasom `label` iz `global.css`.
  - Demonski slot koristi `--warn-line`, a točke elemenata `--el-*`.
  - Beadovi su CSS kuglice, bez slika iz igre.
- **Pristupačnost:**
  - Sve radi tipkovnicom, a fokus je vidljiv (`:focus-visible` već postoji).
  - Picker je `role="dialog"` s `aria-modal="true"` i naslovom. Escape ga zatvara, a fokus se vraća na gumb koji ga je otvorio.
  - Gumb slota ima ime `"<Slot>: <predmet>"` ili `"<Slot>: empty"`. Prazno mjesto u popisu (bead, arcanum, prophecy) ima ime poput „Add bead“.
- **Sloj podataka i engine:**
  - Planer čita podatke samo iz `gameData` (`src/data/index.ts`).
  - Planer uvozi engine samo kroz `src/engine/index.ts`, nikad iz internih modula enginea.
  - Pravila čistoće enginea iz faze 2b vrijede i za Task 1:
    - Ne-testne datoteke u `src/engine/` importaju samo `src/data/schema.ts` i jedna drugu.
    - Nema `Date`, `Math.random`, DOM-a ni I/O-a.
    - Loš build nikad ne daje `NaN` ni `Infinity`.
- **Zod:**
  - Tipovi podataka igre i dalje dolaze samo iz `src/data/schema.ts`.
  - Shema linka je u `src/features/planner/link.ts`, jer opisuje format adrese, a ne podatke igre.
- **Determinizam:**
  - Isto stanje daje isti payload.
  - Poredak u pickeru je razlika, pa ime (`Intl.Collator("en")`).
  - Brojke u testovima računa `evaluateBuild` u samom testu. Nikad se ne prepisuju napamet.
- **Nikad ne baca grešku i nikad ne prikazuje `NaN`, `undefined` ni `Infinity`:** ni za loš link, ni za prazan build, ni za unos izvan raspona.
- **Vitest 5** radi bez globala (`import { describe, expect, it } from "vitest"`), a testovi stoje uz datoteku koju testiraju.
  - U Git Bashu testove pokreni nakon `cd C:/Projekti/Buildfire`.
  - Za klik i tipkanje koristi `userEvent.setup()`. On postavlja i zamjenski `navigator.clipboard`.
  - Za upis u polje `type="number"` koristi `fireEvent.change(input, { target: { value } })`. Kontrolirano polje odmah svodi vrijednost u raspon, pa bi tipkanje znak po znak dalo krive međuvrijednosti.
- **Commitovi:**
  - Bez Co-Authored-By i bez bilo kakve AI atribucije (uputa vlasnika).
  - Autor je lokalno postavljen (`Buildfire dev <buildfire-dev@localhost>`). Git konfiguracija se ne mijenja.
- **Datoteke su UTF-8 s LF krajevima.** Provjera: `tr -cd '\r' < <datoteka> | wc -c` = 0.
- **Procesi i vizualna provjera** (`STATUS.md`, „Iskustva iz izvođenja faze 2b“):
  1. `npm run build`.
  2. Vlastiti `vite preview --port 5174 --strictPort`, pokrenut kroz `Start-Process` uz `-PassThru` da se zna PID.
  3. Headless Edge s vlastitim `--user-data-dir`, kroz `timeout 75`.
  4. Server se gasi po PID-u.
  - Procesi se nikad ne gase po imenu. Server na portu 5173 nije naš i ne dira se.

## Review Focus

1. **Ručno izmijenjen ili star link s neispravnim vrijednostima.** Ovo su sva polja s enumom ili rasponom (STATUS traži sva, ne samo primjere):

   | Polje | Valjano |
   |---|---|
   | `game` | `x.y.z` |
   | `gnosis` | 0–7 |
   | Mysterium svakog slota | 0–3 |
   | šest atributa | 0–100 |
   | tier arcanuma | ≥ 0 |
   | `target` | crowd, boss, enemy |
   | `enemy` | postojeći slug |
   | `variant` | četiri vrijednosti |
   | `torment` | devet id-ova ili `null` |
   | `alpha` | 13 ključeva, najviše 3 |
   | `distance` | 1–100 m ili `null` |
   | `overrides` | samo podesive pretpostavke, svaka u svom rasponu |
   | slug svakog slota | prava vrsta predmeta |
   | duljine nizova | beadovi najviše 5, prophecies najviše 7, bez duplikata |

   - Očekivanje: build se otvara, svaka vrijednost se vraća na zadanu, a traka navodi što je vraćeno.
   - Testovi su u Tasku 3 (jedan slučaj po retku tablice polja) i Tasku 10 (traka).
2. **Nečitljiv payload:** prazan, `%%%`, odrezan, drugi format ili nasumični znakovi.
   - Očekivanje: nikad greška, nego prazan build i poruka „This link could not be read…“.
   - Testovi su u Tasku 3 (popis i 200 pseudo-nasumičnih nizova) i Tasku 10.
3. **Gnosis spušten ispod broja opremljenih beadova ili prophecies:**
   - Očekivanje: višak ostaje, ali je označen kao neaktivan, a brojke se slažu s engineom (broje samo prvi N).
   - Test je u Tasku 7.
4. **Djelomičan build:** bez Main oružja, samo Demonic, prazni slotovi ili onemogućen slot.
   - Očekivanje: rezultati pokazuju poruku umjesto brojke, bez `NaN`, `undefined` i `Infinity`. Razlika za prazan slot je apsolutna vrijednost.
   - Testovi su u Tasku 4 i Tasku 8.
5. **Upis izvan raspona ili tekst umjesto broja:** −5, 250, prazno ili „abc“ u atributu, udaljenosti, weak spotu ili pretpostavci.
   - Očekivanje: vrijednost se svede u raspon ili se unos zanemari.
   - Testovi su u Taskovima 7, 8 i 9.

## Odluke plana

Odluke su donesene pri pisanju plana i oslanjaju se na spec. Vlasnik ih može promijeniti.

1. **Odluke vlasnika (4. 12. 2026.):**
   - **Time to kill:** kad je meta konkretni neprijatelj, njegov red dolazi prvi, a referentni neprijatelji ostaju ispod (Task 1 i Task 8).
   - **Bilješke oružja** (`note` u `weapon-overrides.json`) idu ispod reda Main, Backup ili Demonic i kao drugi red u pickeru (Task 4 i Task 8).
   - **Neispravne vrijednosti u linku:** build se otvara, svaka se vrijednost vraća na zadanu, a ista traka kao za promijenjene predmete navodi što je vraćeno (Task 3 i Task 10).
2. **Adresa prati stanje.**
   - Svaka promjena radi `navigate("/b/<payload>", { replace: true })`. Povijest preglednika se zato ne puni.
   - Prazno stanje ostaje na `/planner`.
   - Osvježavanje stranice čuva build.
   - „Copy link“ kopira link sastavljen iz stanja.
   - Stanje je u provideru iznad ruta, pa link u navigaciji „Planner“ ne briše build.
3. **„Better swaps“ ide u fazu 4** (spec §12). Picker već pokazuje razliku za svakog kandidata.
4. **Razlika u pickeru** (spec §6.10):
   - Oružje mjeri metriku svoje uloge: Main i Backup sustained DPS, a Demonic štetu po punjenju.
   - Zajednički slotovi (spell, relic, fetish, ring, bead, arcanum) mjere Main DPS. Kod izjednačenja odlučuje Backup, pa Demonic.
   - Prikaz je postotak od trenutne vrijednosti, a apsolutna vrijednost kad je trenutna 0. „—“ znači bez promjene.
   - Melee, incense i prophecies nemaju razliku (spec §6.6).
5. **Mysterium se prenosi.** Novo oružje, spell ili predmet u slotu dobiva Mysterium koji je slot već imao (0 ako je bio prazan). Tako je usporedba u pickeru poštena.
6. **Format linka v1** opisan je u Tasku 3.
   - Zapisuje build i scenarij: metu, neprijatelja, varijantu, Torment, Alpha modifikatore, udaljenost i promijenjene pretpostavke.
   - `ignoreAttributes` nije u linku, jer je u planeru uvijek `false`.
7. **Predmeti promijenjeni od stare verzije:**
   - Popis je u kuriranoj datoteci `src/data/version-changes.json`. Ona sada ima `[]`, a README dobiva korak koji je puni pri novoj verziji.
   - Traka navodi samo predmete iz tog builda (spec §7.5).
8. **Alpha:** popis za odabir ima 13 modifikatora s ključem, tj. one koji ulaze u izračun, najviše 3.
   - Parovi koji se isključuju čitaju se iz `gameData.game.torments.exclusivePairs` i u sučelju su onemogućeni.
9. **Udaljenost** se upisuje od 1 do `maxDistanceM(gameData)` m, a to je najmanji `cutoffRangeM.min` među oružjima: 100 m u 0.9.6 (STATUS „Za sljedeće faze“, faza 3).
10. **Atributi** su cijeli brojevi od 0 do 100. To je raspon ulaza krivulja statova (A-ATTR-INPUT).
11. **Weak spot i ostale podesive pretpostavke** zapisuju se u `scenario.overrides`.
    - Weak spot ima vlastito polje u rezultatima.
    - Ostale se mijenjaju u panelu „⚠ N assumptions“.
    - Vrijednosti s rasponom [0, 1] prikazuju se u postocima.
12. **A-ADS-RANGE** se bilježi za svako oružje s brojkama iz igre i padom štete, jer planer prikazuje domet s nišanjenjem (STATUS „Za sljedeće faze“).
13. **Whisper pod Tormentom IV:** engine dobiva upozorenje `critOnlyNoCrit` za oružje koje ne može critati dok vrijedi „only critical hits“.
14. **Boss nema varijante,** pa je izbor varijante za Bossa onemogućen (STATUS, iz faze 2).
15. **Duplikat:** `clamp01` i pravilo „može li critati“ postoje i u `evaluate.ts` i u `hit.ts`. Spajaju se u Tasku 1 (STATUS, iz faza 2 i 2b).

## Struktura datoteka

| Datoteka | Odgovornost | Task |
|---|---|---|
| `src/engine/{types,hit,evaluate,mathStatus,distance,index}.ts` | red TTK za odabranog neprijatelja, `critOnlyNoCrit`, A-ADS-RANGE, `weaponNote`, `maxDistanceM`, jedno pravilo crita | 1 |
| `src/features/planner/state.ts` | `PlannerState`, `SlotRef`, akcije, `withPick`, reducer | 2 |
| `src/features/planner/labels.ts` | tekstovi slotova, Mysteriuma, varijanti i meta | 2 |
| `src/features/planner/link.ts` | format v1, `encodeLink`, `decodeLink`, `compareVersions` | 3 |
| `src/data/version-changes.json`, `src/data/schema.ts`, `src/data/index.ts` | predmeti promijenjeni po verziji | 3 |
| `src/features/planner/candidates.ts` | kandidati za slot, uvjeti, bilješke, razlike i poredak | 4 |
| `src/features/planner/format.ts` | formatiranje DPS-a, razlike, sekundi, metara i udjela | 5 |
| `src/features/planner/Picker.tsx`, `Picker.module.css` | dijalog s pretragom | 5 |
| `src/features/planner/PlannerContext.tsx` | provider: stanje, rezultat, bilješke linka | 6 |
| `src/features/planner/PlannerPage.tsx`, `Planner.module.css` | raspored A, dva stupca | 6 |
| `src/features/planner/Slot.tsx` | gumb slota koji otvara picker | 6 |
| `src/features/planner/sections/{Gnosis,Weapons,Gear}.tsx` | Gnosis, vatreno oružje, spellovi i oprema | 6 |
| `src/features/planner/sections/{Rosary,Attributes,RunExtras}.tsx` | rosary, atributi, Arcana i Prophecies | 7 |
| `src/features/planner/results/{ResultsColumn,TargetControls,WeaponRows}.tsx`, `warnings.ts` | desni stupac i tekstovi upozorenja | 8 |
| `src/features/planner/sections/Torment.tsx`, `results/AssumptionsPanel.tsx` | Torment, Alpha i pretpostavke | 9 |
| `src/features/planner/{LinkBanner,CopyLinkButton}.tsx`, `src/components/Header.tsx`, `src/app/AppRoutes.tsx` | ruta `/b/:payload`, adresa prati stanje, traka i „Copy link“ | 10 (ruta `/planner` u 6) |
| `src/data/0.9.6/curated/assumptions.json`, `src/features/math/MathPage.tsx`, `README.md` | tekstovi R25–R27, pristupačna imena linkova i dokumentacija | 11 |

Testovi stoje uz datoteke. UI testovi planera su u `src/features/planner/PlannerPage.test.tsx`, s jednim `describe` blokom po tasku. Renderiraju `<MemoryRouter initialEntries={[path]}><AppRoutes /><LocationProbe /></MemoryRouter>`, kao `src/app/AppRoutes.test.tsx`.

---

### Task 1: Engine za planer

**Files:**
- Modify: `src/engine/types.ts`, `src/engine/hit.ts`, `src/engine/evaluate.ts`, `src/engine/mathStatus.ts`, `src/engine/distance.ts`, `src/engine/index.ts`
- Test: `src/engine/evaluate.test.ts`, `src/engine/hit.test.ts`, `src/engine/mathStatus.test.ts`, `src/engine/distance.test.ts`

**Interfaces:**
- Produces:
  - `export const clamp01 = (x: number): number` i `export function canCrit(tormentKeys: ReadonlySet<TormentModifierKey>, ws: Pick<WeaponStats, "noCrit">): boolean` u `hit.ts`.
    - `evaluate.ts` i `hit.ts` koriste te dvije funkcije, bez lokalnih kopija.
    - `canCrit` je `false` pod `noCrits` ili kad je `ws.noCrit` istinit.
  - `WarningCode` dobiva `"critOnlyNoCrit"`. Upozorenje `{ code: "critOnlyNoCrit", slug }` dobiva svako izmjereno oružje koje ne može critati (`ws.noCrit`) dok je aktivan ključ `critOnly`.
  - `WeaponResult.ttk` ima ovaj poredak:
    - Kad je `scenario.target === "enemy"` i neprijatelj postoji, prvi red je taj neprijatelj, a za njim `REFERENCE_ENEMIES` bez njega.
    - Inače samo `REFERENCE_ENEMIES`.
    - Isti poredak vrijedi i za onemogućeno oružje.
  - A-ADS-RANGE se bilježi za svako izmjereno, neonemogućeno oružje s `ws.falloff !== null`.
  - `weaponNote(data: GameData, slug: string): string | null` u `mathStatus.ts` vraća `note` iz `weapon-overrides.json`, a `null` ako ga nema.
  - `maxDistanceM(data: GameData): number` u `distance.ts` vraća najmanji `cutoffRangeM.min` iz `data.game.weapons`. Bez oružja iz igre vraća 100.
  - `src/engine/index.ts` izvozi `weaponNote` i `maxDistanceM`.

- [ ] **Step 1: Write the failing tests**

```ts
// evaluate.test.ts
const midasMain = { ...emptyBuild(), weapons: { main: { slug: "midas", mysterium: 0 as const }, backup: null, demonic: null } };
it("lists the chosen enemy's time to kill first, then the reference enemies", () => {
  const r = evaluateBuild(midasMain, { ...DEFAULT_SCENARIO, target: "enemy", enemy: "husk" }, gameData);
  expect(r.main!.ttk.map((t) => t.enemy)).toEqual(["husk", "swordsman", "grenadier", "galley-slave"]);
});
it("does not repeat a reference enemy that is the target", () => {
  const r = evaluateBuild(midasMain, { ...DEFAULT_SCENARIO, target: "enemy", enemy: "grenadier" }, gameData);
  expect(r.main!.ttk.map((t) => t.enemy)).toEqual(["grenadier", "swordsman", "galley-slave"]);
});
it("warns that a weapon that cannot crit deals no damage when only crits count", () => {
  const whisper = { ...emptyBuild(), weapons: { main: null, backup: null, demonic: "whisper" } };
  expect(evaluateBuild(whisper, { ...DEFAULT_SCENARIO, torment: "iv" }, gameData).warnings)
    .toContainEqual({ code: "critOnlyNoCrit", slug: "whisper" });
  expect(evaluateBuild(whisper, DEFAULT_SCENARIO, gameData).warnings)
    .not.toContainEqual({ code: "critOnlyNoCrit", slug: "whisper" });
});
it("lists A-ADS-RANGE when an aimed range comes from the game files", () => {
  expect(usedIds(midasMain, DEFAULT_SCENARIO)).toContain("A-ADS-RANGE");
});
// mathStatus.test.ts
it("returns a weapon's note from the overrides", () => {
  expect(weaponNote(gameData, "judgment")).toMatch(/^Charged shots/);
  expect(weaponNote(gameData, "midas")).toBeNull();
});
// distance.test.ts
it("caps the distance at the shortest cut-off range", () => expect(maxDistanceM(gameData)).toBe(100));
// hit.test.ts
it("cannot crit under noCrits or with a weapon that cannot crit", () => {
  expect(canCrit(new Set(["noCrits"]), { noCrit: false })).toBe(false);
  expect(canCrit(new Set(), { noCrit: true })).toBe(false);
  expect(canCrit(new Set(), { noCrit: false })).toBe(true);
});
```

  - Postojeći test koji za Crowd očekuje samo tri referentna neprijatelja ostaje i mora prolaziti.
  - Postojeći testovi koji uspoređuju točan popis pretpostavki ažuriraju se za A-ADS-RANGE. Svaku takvu promjenu navedi u reportu.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine`
  Expected: FAIL. Funkcije `weaponNote`, `maxDistanceM` i `canCrit` ne postoje, a poredak TTK-a i upozorenje još ne rade.

- [ ] **Step 3: Implement the engine changes**

  U `evaluate.ts`:
  - Popis za TTK je `ttkSlugs`. Kad je meta neprijatelj, prvi je njegov slug, a za njim reference bez njega. Popis se koristi i u `disabledResult`.
  - Upozorenje dodaj nakon `statsOfWeapon`, uz ključ `critOnly` i `ws.noCrit`.

- [ ] **Step 4: Run all tests**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine
git commit -m "feat: give the planner the chosen enemy's time to kill, weapon notes and the Torment IV warning"
```

---

### Task 2: Stanje planera

**Files:**
- Create: `src/features/planner/state.ts`, `src/features/planner/labels.ts`
- Test: `src/features/planner/state.test.ts`

**Interfaces:**
- Consumes: `Build`, `Scenario`, `Role`, `Mysterium`, `GnosisLevelNumber`, `TargetKind`, `Variant`, `TormentId`, `emptyBuild` i `DEFAULT_SCENARIO`, sve iz `src/engine/index.ts`. Uz to `Attribute` i `TormentModifierKey` iz `src/data/schema.ts`.
- Produces (`state.ts`):

```ts
export type PlannerState = { build: Build; scenario: Scenario };
export const ATTRIBUTE_MAX = 100;
export type GearSlot = "lightSpell" | "heavySpell" | "relic" | "fetish" | "ring";
export type SlotRef =
  | { kind: "weapon"; role: Role }
  | { kind: "gear"; slot: GearSlot }
  | { kind: "melee" }
  | { kind: "incense" }
  | { kind: "bead"; index: number }
  | { kind: "arcanum"; index: number }
  | { kind: "prophecy"; index: number }
  | { kind: "enemy" };
export type PlannerAction =
  | { type: "pick"; slot: SlotRef; slug: string | null }
  | { type: "setMysterium"; slot: "main" | "backup" | GearSlot; mysterium: Mysterium }
  | { type: "swapMainBackup" }
  | { type: "setGnosis"; gnosis: GnosisLevelNumber }
  | { type: "setAttribute"; attribute: Attribute; value: number }
  | { type: "setArcanumTier"; index: number; tier: number }
  | { type: "setTarget"; target: TargetKind }
  | { type: "setVariant"; variant: Variant }
  | { type: "setTorment"; torment: TormentId | null }
  | { type: "toggleAlphaModifier"; key: TormentModifierKey }
  | { type: "setDistance"; distance: number | null }
  | { type: "setOverride"; id: string; value: number | null }
  | { type: "reset" }
  | { type: "load"; state: PlannerState };
export function initialPlannerState(): PlannerState;
export function isInitialState(state: PlannerState): boolean;
export function currentSlug(state: PlannerState, slot: SlotRef): string | null;
export function withPick(state: PlannerState, slot: SlotRef, slug: string | null): PlannerState;
export function plannerReducer(state: PlannerState, action: PlannerAction): PlannerState;
```

- Produces (`labels.ts`):
  - `slotLabel(slot: SlotRef): string`:

    | Slot | Labela |
    |---|---|
    | weapon | „Main“, „Backup“, „Demonic“ |
    | gear | „Light spell“, „Heavy spell“, „Relic“, „Fetish“, „Ring“ |
    | melee | „Melee“ |
    | incense | „Incense“ |
    | bead | „Rosary“ |
    | arcanum | „Arcana“ |
    | prophecy | „Prophecies“ |
    | enemy | „Enemy“ |

  - `pickerTitle(slot: SlotRef): string`, redom za iste slotove:
    - „Choose Main weapon“, „Choose Backup weapon“, „Choose Demonic weapon“
    - „Choose light spell“, „Choose heavy spell“, „Choose relic“, „Choose fetish“, „Choose ring“
    - „Choose melee weapon“, „Choose incense“, „Choose bead“, „Choose arcanum“, „Choose prophecy“, „Choose enemy“
  - `MYSTERIUM_LABELS = ["0", "I", "II", "III"]`
  - `VARIANT_LABELS: Record<Variant, string>`: „Normal“, „Elite“, „Ascended“, „Elite + Ascended“

**Pravila reducera.** Uvijek vraća novi objekt, a ulaz nikad ne mijenja. Nepoznat indeks ne mijenja ništa.

- **`pick`:**
  - **Main, Backup i gear:** novi slug dobiva Mysterium koji je slot imao, ili 0 ako je bio prazan. `null` prazni slot.
  - **Demonic, melee i incense:** slug ili `null`.
  - **Bead, arcanum i prophecy:**
    - Indeks manji od duljine niza mijenja element, a `null` ga briše i pomiče ostale.
    - Indeks jednak duljini dodaje novi element, a `null` tada ne radi ništa.
    - Arcanum se uvijek dodaje ili mijenja s `tier: 0`.
  - **Enemy:** slug postavlja `target: "enemy"` i `enemy: slug`. `null` postavlja `target: "crowd"` i `enemy: null`.
- **`swapMainBackup`:** zamjenjuje Main i Backup, zajedno s Mysteriumom.
- **`setAttribute`:** vrijednost koja nije konačan broj daje 0. Inače se zaokružuje na cijeli broj i svodi na [0, `ATTRIBUTE_MAX`].
- **`setTarget`:**
  - „crowd“ i „boss“ zadržavaju `enemy`.
  - „enemy“ bez postavljenog `enemy` ne mijenja ništa. Sučelje tada otvara picker neprijatelja.
- **`setTorment`:** postavlja Torment. `alphaModifiers` se prazne, osim kad je novi Torment „alpha“.
- **`toggleAlphaModifier`:**
  - Radi samo uz Torment „alpha“.
  - Ključ koji postoji uklanja. Novi ključ dodaje samo dok su odabrana manje od 3.
  - Parove koji se isključuju onemogućuje sučelje (Task 9).
- **`setDistance`:** `null` ili konačan broj veći od 0. Sve ostalo ne mijenja ništa. Gornju granicu postavlja sučelje.
- **`setOverride`:** `null` ili vrijednost koja nije konačan broj briše ključ. Inače ga postavlja.
- **`reset`:** vraća `initialPlannerState()`.
- **`load`:** zamjenjuje cijelo stanje.

- [ ] **Step 1: Write the failing tests**

  U `state.test.ts`, po jedan `it` za svako pravilo iznad. Primjeri:

```ts
const main = (slug: string, mysterium: Mysterium = 0) => ({ slug, mysterium });
it("keeps the slot's Mysterium for a new weapon", () => {
  const s = withPick(withPick(initialPlannerState(), { kind: "weapon", role: "main" }, "midas"), { kind: "weapon", role: "main" }, "cricket");
  const s2 = plannerReducer(s, { type: "setMysterium", slot: "main", mysterium: 2 });
  expect(withPick(s2, { kind: "weapon", role: "main" }, "hypnosis").build.weapons.main).toEqual(main("hypnosis", 2));
});
it("clamps attributes to whole numbers from 0 to 100", () => {
  const set = (value: number) => plannerReducer(initialPlannerState(), { type: "setAttribute", attribute: "Faith", value }).build.attributes.Faith;
  expect([set(-5), set(250), set(12.6), set(Number.NaN)]).toEqual([0, 100, 13, 0]);
});
it("adds, replaces and removes beads by index", () => {
  const bead = (index: number) => ({ kind: "bead" as const, index });
  let s = withPick(initialPlannerState(), bead(0), "bead-of-cain");
  s = withPick(s, bead(1), "health-bead-ii");
  s = withPick(s, bead(0), "acute-ailment-bead");
  expect(s.build.beads).toEqual(["acute-ailment-bead", "health-bead-ii"]);
  expect(withPick(s, bead(0), null).build.beads).toEqual(["health-bead-ii"]);
  expect(withPick(s, bead(2), null).build.beads).toEqual(s.build.beads);
});
it("allows at most three Alpha modifiers and only under Torment Alpha", () => {
  const toggle = (st: PlannerState, key: TormentModifierKey) => plannerReducer(st, { type: "toggleAlphaModifier", key });
  expect(toggle(initialPlannerState(), "critOnly").scenario.alphaModifiers).toEqual([]);
  let s = plannerReducer(initialPlannerState(), { type: "setTorment", torment: "alpha" });
  for (const k of ["critOnly", "healthUp", "noAmmoDrops", "burnPowerUp"] as const) s = toggle(s, k);
  expect(s.scenario.alphaModifiers).toEqual(["critOnly", "healthUp", "noAmmoDrops"]);
  expect(toggle(s, "healthUp").scenario.alphaModifiers).toEqual(["critOnly", "noAmmoDrops"]);
  expect(plannerReducer(s, { type: "setTorment", torment: "iv" }).scenario.alphaModifiers).toEqual([]);
});
it("is the initial state after reset", () => {
  const filled = withPick(initialPlannerState(), { kind: "weapon", role: "main" }, "midas");
  expect(isInitialState(filled)).toBe(false);
  expect(isInitialState(plannerReducer(filled, { type: "reset" }))).toBe(true);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner/state.test.ts`
  Expected: FAIL (modul ne postoji).

- [ ] **Step 3: Implement `state.ts` and `labels.ts`**

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npx vitest run src/features/planner && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner
git commit -m "feat: add the planner's state model"
```

---

### Task 3: Link na build

**Files:**
- Modify: `package.json` i `package-lock.json` (`npm install lz-string@1.5.0`)
- Create: `src/features/planner/link.ts`, `src/data/version-changes.json` (sadržaj `[]` i novi red)
- Modify: `src/data/schema.ts`, `src/data/index.ts`
- Test: `src/features/planner/link.test.ts`, `src/data/index.test.ts`

**Interfaces:**
- Consumes: `PlannerState`, `initialPlannerState` i `slotLabel` (Task 2), `GameData`, `CURRENT_GAME_VERSION`.
- Produces:

```ts
// schema.ts
export const VersionChangeSchema = z.object({ version: z.string().regex(/^\d+\.\d+\.\d+$/), changed: z.array(SlugSchema) });
export type VersionChange = z.infer<typeof VersionChangeSchema>;
// index.ts
export const versionChanges: VersionChange[]; // z.array(VersionChangeSchema).parse(version-changes.json)
// link.ts
export const LINK_FORMAT = 1;
export type LinkNote = { kind: "unreadable" | "version" | "reset" | "missing"; text: string };
export function encodeLink(state: PlannerState, gameVersion: string): string;
export function decodeLink(
  payload: string, data: GameData, opts: { version: string; changes: readonly VersionChange[] },
): { state: PlannerState; notes: LinkNote[] };
export function compareVersions(a: string, b: string): number; // "0.9.6" < "0.10.0"
```

**Format v1.** JSON se sastavlja uvijek istim redoslijedom ključeva, s ključevima `overrides` sortiranima po abecedi. Zatim se komprimira s `LZString.compressToEncodedURIComponent`.

```json
{
  "v": 1,
  "game": "0.9.6",
  "build": {
    "main": ["hypnosis", 2], "backup": ["cricket", 3], "demonic": "vulture",
    "lightSpell": ["fireballs", 0], "heavySpell": null, "relic": null, "fetish": null, "ring": null,
    "melee": null, "incense": null,
    "beads": ["bead-of-cain"],
    "attributes": [25, 20, 10, 30, 30, 40],
    "gnosis": 5,
    "prophecies": [],
    "arcana": [["accelerant", 1]]
  },
  "scenario": {
    "target": "enemy", "enemy": "husk", "variant": "elite", "torment": null,
    "alpha": [], "distance": null, "overrides": { "A-WEAKSPOT": 0.5 }
  }
}
```

`attributes` ide redom `AttributeSchema.options`: Flesh, Blood, Mind, Witchery, Arsenal, Faith.

**Dekoder.**
1. Payload se dekomprimira s `LZString.decompressFromEncodedURIComponent`, pa parsira s `JSON.parse` unutar `try`.
2. Mora biti objekt s `v === 1`. Inače se vraća `initialPlannerState()` i jedna bilješka `unreadable`: „This link could not be read. The planner starts with an empty build.“
3. Svako polje se zatim provjerava zasebno, `safeParse` po polju. Jedno loše polje nikad ne ruši ostala.

| Polje | Valjano | Inače |
|---|---|---|
| `game` | `x.y.z` | trenutna verzija; bilješka `reset` za „Game version“ |
| oružje, gear, melee, incense, bead, prophecy, arcanum, enemy | slug postoji u podacima za tu vrstu | slot prazan; bilješka `missing` |
| isto, ali slug pripada drugom slotu (npr. demonsko oružje u Main, Heavy spell u Light) | — | slot prazan; bilješka `reset` „does not fit this slot“ |
| `beads`, `prophecies`, `arcana` | niz; duplikati se izbacuju; beadova najviše koliko je najviše `rosarySlots` u podacima (5), prophecies najviše koliko je najviše `prophecySlots` (7) | višak i duplikati se izbacuju; jedna bilješka po nizu |
| `mysterium` | 0, 1, 2 ili 3 | 0 |
| `attributes` | niz od 6 cijelih brojeva 0–100 | svaki loš element 0; ako nije niz od 6 elemenata, svi su 0 |
| `gnosis` | cijeli broj 0–7 | 0 |
| tier arcanuma | cijeli broj ≥ 0 (gornju granicu reže engine) | 0 |
| `target` | crowd, boss, enemy | crowd |
| `enemy` uz `target: "enemy"` | postoji | `target: "crowd"`, `enemy: null`; bilješka `missing` |
| `enemy` uz drugu metu | postoji ili `null` | `null`, bez bilješke, jer ne utječe na rezultat |
| `variant` | normal, elite, ascended, eliteAscended | normal |
| `torment` | id iz `data.torments` ili `null` | `null` |
| `alpha` | ključevi iz `TormentModifierKeySchema`, najviše 3, samo uz Torment „alpha“ | višak i nepoznati se izbacuju; jedna bilješka |
| `distance` | `null` ili broj od 1 do `maxDistanceM(data)` | `null` |
| `overrides` | id podesive pretpostavke iz registra s konačnim brojem u njezinu `range` | izbacuje se |

**Tekstovi bilješki** (engleski, točno ovako):
- `reset`, polje: „`<Label>` had an invalid value and was reset to `<default>`.“
  - Labele i zadane vrijednosti:
    - „Gnosis“ → „0“
    - „Variant“ → „Normal“
    - „Torment“ → „None“
    - „Target“ → „Crowd“
    - „Distance“ → „each weapon's own range“
    - „Game version“ → „0.9.6“ (trenutna)
    - ime atributa → „0“
    - „Attributes“ → „0“, kad cijeli niz nije valjan
    - „`<Slot>` Mysterium“ → „0“
    - „`<Arcanum name>` tier“ → „the lowest tier“
    - „Assumption `<id>`“ → „its default“
  - Primjer: „Gnosis had an invalid value and was reset to 0.“
- `reset`, krivi slot: „`<Slot>`: "`<slug>`" does not fit this slot, so the slot is empty.“
- `reset`, Alpha: „Alpha modifiers: `<n>` were not valid and were removed.“
- `reset`, nizovi: „`<Slot>`: `<n>` extra or repeated items were removed.“ (`<Slot>` je „Rosary“, „Prophecies“ ili „Arcana“)
- `missing`: „`<Slot>`: "`<slug>`" is no longer in the game data, so the slot is empty.“
- `version`, kad se `game` razlikuje od trenutne verzije:
  - S promijenjenim predmetima iz ovog builda: „Built for game v`<x>`. `<n>` item(s) changed since: `<Name>`, `<Name>`.“
    - Množina je „1 item“ i „2 items“.
    - Predmeti su unija `changed` iz zapisa u `changes` čija je `version` veća od `x` i najviše jednaka trenutnoj.
    - Imena se čitaju iz podataka, a poredak je poredak slotova u buildu.
  - Bez takvih predmeta: „Built for game v`<x>`. Numbers now use game v`<trenutna>` data.“

- [ ] **Step 1: Install the package and write the failing tests**

  Run: `npm install lz-string@1.5.0`

  Testovi u `link.test.ts`:
  - **„round-trips a full state“:** svi slotovi, 5 beadova, arcanum s tierom 1, prophecy, meta `husk` uz Elite, Torment Alpha s 3 ključa, udaljenost 25 i dvije pretpostavke. Dekodirano stanje je `toEqual` stanju koje je kodirano, a `notes` je prazan.
  - **„drops extra and repeated beads“:** 7 beadova s jednim duplikatom daje prvih 5 različitih i „Rosary: 2 extra or repeated items were removed.“
  - **„uses only URL-safe characters“:** payload odgovara `/^[A-Za-z0-9+$-]*$/`.
  - **„gives the same payload for the same state“:** uključuje obrnuti redoslijed ključeva u `overrides`.
  - **„resets each invalid field“:** `it.each` po retku tablice. Svaki slučaj sastavi payload ručno, s `LZString.compressToEncodedURIComponent(JSON.stringify(...))`, i provjerava vraćenu vrijednost i točan tekst bilješke. Npr. `gnosis: 9` → `0` i „Gnosis had an invalid value and was reset to 0.“
  - **„empties a slot whose item no longer exists“:** `main: ["old-gun", 0]` → `main: null` i „Main: "old-gun" is no longer in the game data, so the slot is empty.“
  - **„empties a slot given the wrong kind of item“:** `main: ["vulture", 0]` → „Main: "vulture" does not fit this slot, so the slot is empty.“
  - **„reads nothing from an unreadable link“:**
    - Payloadi: `""`, `"%%%"`, `"not-a-link"`, komprimirani `{"v":2}`, `[]`, `"text"` i payload s odrezanih zadnjih 5 znakova.
    - Za svaki: početno stanje i točno jedna bilješka `unreadable`.
  - **„never throws“:** 200 nizova iz LCG-a sa sjemenom 1, `a = 1664525`, `c = 1013904223`, mod 2³², duljine 0–80. Znakovi se biraju iz `A–Z a–z 0–9 + - $ % "`.
  - **„names items changed since an older version“:**
    - `game: "0.9.5"`, build s Main `midas` i `changes = [{ version: "0.9.6", changed: ["midas", "echo"] }]` daju „Built for game v0.9.5. 1 item changed since: Midas.“
    - Bez Midasa u buildu: „Built for game v0.9.5. Numbers now use game v0.9.6 data.“
  - **`compareVersions`:**
    - `compareVersions("0.9.6", "0.10.0") < 0`
    - `compareVersions("1.0.0", "1.0.0") === 0`
  - **`index.test.ts`:** `versionChanges` je niz i prolazi shemu.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner/link.test.ts src/data`
  Expected: FAIL.

- [ ] **Step 3: Implement `link.ts`, the schema, the JSON file and the export**

- [ ] **Step 4: Run all tests and the build**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src/features/planner src/data
git commit -m "feat: encode builds in share links and read old or edited links safely"
```

---

### Task 4: Kandidati za slot i razlike

**Files:**
- Create: `src/features/planner/candidates.ts`
- Test: `src/features/planner/candidates.test.ts`

**Interfaces:**
- Consumes:
  - Task 2: `PlannerState`, `SlotRef`, `withPick`, `currentSlug`
  - engine: `evaluateBuild`, `itemMathStatus`, `weaponNote` (Task 1)
  - `gameData`
- Produces:

```ts
export type CandidateRequirement = { attribute: Attribute; value: number; met: boolean };
export type Candidate = {
  slug: string; name: string;
  summary: string;           // first non-empty line of the description
  detail: string | null;     // weapons "Hand Cannon · Medium", spells "Light spell", items "Relic", beads beadType, enemies "Minor · 100 HP"
  note: string | null;       // weaponNote for weapons
  math: MathStatus | null;   // null for enemies
  requirements: CandidateRequirement[]; // beads only
  current: boolean;
  delta: number | null;      // change of the slot's metric; null when the slot has none
};
export type CandidateList = { metricLabel: string | null; base: number; candidates: Candidate[] };
export function metricValues(result: BuildResult): [number, number, number]; // main sustainedDps, backup sustainedDps, demonic ammoEconomy (0 when absent)
export function candidatesFor(slot: SlotRef, state: PlannerState, data: GameData): CandidateList;
```

**Pravila:**
- **Skup kandidata po slotu:**

  | Slot | Kandidati |
  |---|---|
  | Main i Backup | oružja bez `range === "Demonic"`, osim oružja u drugom standardnom slotu |
  | Demonic | demonska oružja |
  | gear | spellovi vrste Light ili Heavy, predmeti vrste Relic, Fetish ili Ring |
  | melee | svi melee |
  | incense | svi incensei |
  | bead | svi beadovi, osim onih na drugim indeksima |
  | arcanum i prophecy | svi, osim već odabranih |
  | enemy | svi neprijatelji |

- **Metrika i labela:**

  | Slot | Metrika | Labela |
  |---|---|---|
  | Main | sustained DPS Maina | „Main DPS“ |
  | Backup | sustained DPS Backupa | „Backup DPS“ |
  | Demonic | `ammoEconomy` Demonica | „Damage per load“ |
  | gear, bead, arcanum | sustained DPS Maina | „Main DPS“ |
  | melee, incense, prophecy, enemy | nema (`delta: null`) | `null` |

- **Razlika i baza:**
  - `delta` = metrika za `evaluateBuild(withPick(state, slot, slug))` minus metrika trenutnog stanja.
  - `base` je metrika trenutnog stanja.
- **Poredak:**
  - Kandidati s razlikom: po razlici silazno. Kod zajedničkih slotova izjednačenje rješava razlika Backupa, pa Demonica.
  - Zatim, i za kandidate bez razlike, po imenu (`Intl.Collator("en")`).
- **`math`:**
  - oružja: „in-math“
  - bead, arcanum, spell, magični predmet: `itemMathStatus`
  - melee, incense i prophecy: „not-in-math“
  - neprijatelj: `null`

- [ ] **Step 1: Write the failing tests**

  Testovi:
  - **„offers standard weapons for Main, without the Backup weapon“:**
    - Nema nijednog demonskog oružja.
    - Uz Backup `cricket` nema `cricket`.
  - **„matches the engine's difference for each candidate“:**
    - Build s Main `midas`.
    - Za prva 3 kandidata za bead, `delta` je razlika `main.sustainedDps` između `evaluateBuild(withPick(...))` i `evaluateBuild(state)`.
    - Usporedba je `toBeCloseTo(…, 9)`.
  - **„sorts by difference, then by name“:** razlike ne rastu, a kod jednakih razlika imena idu abecedno.
  - **„marks unmet bead requirements“:** `acute-ailment-bead` ima `met: false` uz Witchery 0, a `met: true` uz Witchery 30.
  - **„uses the candidate's own DPS for an empty Main slot“:** `base === 0`, a `delta` je Main DPS kandidata.
  - **„has no difference for melee and sorts it by name“.**
  - **„shows a weapon's note“:** `judgment.note` počinje s „Charged shots“.
  - **„describes enemies by rank and health“:** detalj Huska je `${husk.rankLabel} · ${husk.health} HP`, s vrijednostima pročitanima iz `gameData.enemies`.
  - **„marks the current item“.**
  - **„is deterministic“:** dva poziva daju isti popis slugova.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner/candidates.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `candidates.ts`**

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npx vitest run src/features/planner && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner
git commit -m "feat: list picker candidates with their DPS difference"
```

---

### Task 5: Formatiranje i picker

**Files:**
- Create: `src/features/planner/format.ts`, `src/features/planner/Picker.tsx`, `src/features/planner/Picker.module.css`
- Test: `src/features/planner/format.test.ts`, `src/features/planner/Picker.test.tsx`

**Interfaces:**
- Consumes: `Candidate` i `CandidateList` (Task 4), `matchesQuery` iz `src/features/library/search.ts`.
- Produces (`format.ts`). Negativni brojevi pišu se s „−“ (U+2212), a pozitivne razlike s „+“.

| Funkcija | Pravilo | Primjeri |
|---|---|---|
| `formatDps(n)` | nije konačan → „—“; 0 → „0“; \|n\| ≥ 100 → cijeli broj; inače 1 decimala | 54.94 → „54.9“, 412.4 → „412“ |
| `formatDelta(delta, base)` | `null` ili nije konačan → „—“. Za `base > 0`: postotak `p`. \|p\| < 0,05 → „—“; \|p\| < 10 → 1 decimala; inače cijeli broj; uz „ %“. Za `base ≤ 0`: \|delta\| < 0,005 → „—“; inače predznak i `formatDps(\|delta\|)` | (6.2, 100) → „+6.2 %“, (−12, 100) → „−12 %“, (0.01, 100) → „—“, (54.94, 0) → „+54.9“ |
| `formatSeconds(s)` | `null` ili nije konačan → „—“; inače `${Number(s.toFixed(1))} s` | 7.44 → „7.4 s“, 0 → „0 s“ |
| `formatMeters(m)` | `${Number(m.toFixed(1))} m` | — |
| `formatShare(x)` | `${Math.round(x * 100)} %` | 0.4 → „40 %“ |

- Produces (`Picker.tsx`):

```tsx
export type PickerProps = {
  title: string;
  list: CandidateList;
  canRemove: boolean;
  onPick: (slug: string | null) => void;
  onClose: () => void;
};
export function Picker(props: PickerProps): JSX.Element;
```

**Ponašanje pickera:**
- **Dijalog:** `role="dialog"`, `aria-modal="true"`, `aria-labelledby` na naslov `<h2>`, s pozadinom ispod.
- **Pretraga:** polje s labelom „Search“ dobiva fokus pri otvaranju. Filtrira s `matchesQuery({ name, description: summary + " " + (detail ?? "") }, query)`.
- **Red** je `<button aria-label={name} aria-describedby={id opisa}>`. Ime gumba je tako točno ime predmeta, a sve ostalo je u opisu:
  - oznaka „Current“ za trenutni predmet
  - `detail` i `summary`
  - `note` kao drugi, prigušeni red
  - uvjeti u obliku „Faith 40 ✓“ ili „Faith 40 ✗“, uz skriveni tekst „met“ ili „not met“
  - oznaka računa: „In math“, „Partly in math“ ili „Not in math“
  - razlika kao „`<metricLabel>`: `<formatDelta(delta, base)>`“. Labela metrike je vizualno skrivena, a vidljiv je samo broj.
- **Uklanjanje:** gumb „Remove“ postoji uz `canRemove` i zove `onPick(null)`.
- **Zatvaranje:** Escape i klik na pozadinu zovu `onClose`. Klik na red zove `onPick(slug)`.
- **Bez rezultata:** prikazuje se „No matches.“.
- **Fokus:** pri otvaranju se pamti `document.activeElement`, a pri zatvaranju se fokus vraća na njega.

- [ ] **Step 1: Write the failing tests**

  - **`format.test.ts`:** primjeri iz tablice iznad, plus „—“ za `NaN` i `Infinity`.
  - **`Picker.test.tsx`**, s ručno sastavljenim `CandidateList` od tri kandidata:
    - Redovi su u zadanom poretku, a razlike formatirane.
    - Upis „mid“ ostavlja samo Midas.
    - Klik na red zove `onPick("midas")`.
    - „Remove“ zove `onPick(null)`.
    - Escape zove `onClose`.
    - Fokus je u polju „Search“. Nakon unmounta fokus je na gumbu koji je bio fokusiran prije otvaranja.
    - Bilješka i uvjet „✗“ su vidljivi.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner/format.test.ts src/features/planner/Picker.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `format.ts`, `Picker.tsx` and its styles**

  Picker je panel širok najviše 640 px. Popis se pomiče unutar panela, a razlika stoji desno, poravnata s klasom `num`.

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npx vitest run src/features/planner && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner
git commit -m "feat: add the item picker with search and DPS differences"
```

---

### Task 6: Stranica planera, provider i prvi dijelovi builda

**Files:**
- Create:
  - `src/features/planner/PlannerContext.tsx`
  - `src/features/planner/PlannerPage.tsx`
  - `src/features/planner/Planner.module.css`
  - `src/features/planner/Slot.tsx`
  - `src/features/planner/sections/Gnosis.tsx`, `sections/Weapons.tsx`, `sections/Gear.tsx`
  - `src/features/planner/results/ResultsColumn.tsx` (za sada samo glavna brojka)
- Modify: `src/app/AppRoutes.tsx`
- Test: `src/features/planner/PlannerPage.test.tsx`, `src/app/AppRoutes.test.tsx`

**Interfaces:**
- Consumes: Taskovi 1–5.
- Produces:

```tsx
export type PlannerContextValue = {
  state: PlannerState;
  dispatch: (action: PlannerAction) => void;
  result: BuildResult;                 // useMemo(() => evaluateBuild(state.build, state.scenario, gameData), [state])
  notes: LinkNote[];
  setNotes: (notes: LinkNote[]) => void;
};
export function PlannerProvider({ children }: { children: ReactNode }): JSX.Element;
export function usePlanner(): PlannerContextValue;           // throws outside the provider
export function useOptionalPlanner(): PlannerContextValue | null;
export function Slot(props: {
  slot: SlotRef; label: string;
  item: { name: string; detail: string | null; elements: readonly Element[] } | null;
  variant?: "default" | "demonic" | "bead";
  inactive?: string | null;            // shown under the name, e.g. "inactive at Gnosis I"
  addLabel?: string;                   // for an empty list slot: the button's whole name, e.g. "Add bead"
}): JSX.Element;                       // opens <Picker> with candidatesFor(slot, state, gameData) computed on open;
                                       // the picker can remove only when the slot holds an item
```

**Rute:** `<Route element={<PlannerProvider><Layout /></PlannerProvider>}>`. Index i `planner` prikazuju `<PlannerPage />`, a `torments` i dalje placeholder.

**Raspored** (spec §7.2, skica `layout.html` opcija A):
- **Stranica:**
  - `<h1>` „Planner“ je vizualno skriven, klasom `srOnly` u `Planner.module.css`.
  - Lijevo je `<section aria-label="Build">`, a desno `<aside aria-label="Results">` sa `position: sticky`.
  - Grid je `minmax(0, 1.6fr) minmax(0, 1fr)`. Ispod 900 px stupci idu jedan ispod drugog.
- **Vrh lijevog stupca:** gumb „Start over“ (`reset`).
- **Gnosis:**
  - Naslov „Gnosis“ i bilješka „Unlocks N rosary slots“. Kad ima mjesta za prophecies, dodaje se „ and M prophecy slots“.
  - Osam gumbova s brojevima iz `gameData.gnosis`, s `aria-pressed`.
- **Firearms:**
  - Naslov „Firearms“ i bilješka „2 standard + 1 demonic“.
  - Slotovi „Main“, „Backup“ i „Demonic“.
  - Main i Backup imaju `<select>` s labelom „Main Mysterium“ ili „Backup Mysterium“ i opcijama `MYSTERIUM_LABELS`. Vidljiv je samo kad je slot pun.
  - Gumb „Swap Main and Backup“.
  - Ispod punog slota je red dometa iz rezultata: „Full damage to `<hip>` · aimed `<aimed>`“. Kad su jednaki, samo „Full damage to `<hip>`“.
- **Spells:** slotovi „Light spell“ i „Heavy spell“, svaki sa selectom Mysteriuma.
- **Gear:** „Melee“, „Relic“, „Fetish“, „Ring“ (ova tri sa selectom Mysteriuma) i „Incense“.
- **Slot:**
  - Ime gumba je „`<label>`: `<predmet>`“ ili „`<label>`: empty“. Uz `addLabel` prazan slot ima točno to ime, npr. „Add bead“.
  - Prikazuje ime, detalj i točke elemenata (`ElementList` iz `src/features/library/ItemCard.tsx`).
  - Prazan slot ima isprekidani okvir i tekst „Choose…“, ili „+ `<addLabel>`“.
  - Picker dobiva naslov `pickerTitle(slot)` i `canRemove` kad slot ima predmet.
- **Desni stupac (privremeno):**
  - Kad postoji Main: labela „Sustained DPS“ i velik broj `formatDps(result.main.sustainedDps)`.
  - Inače: „Choose a Main weapon to see its DPS.“

- [ ] **Step 1: Write the failing tests**

  U `PlannerPage.test.tsx`, unutar `describe("build column")`:
  - **Main iz pickera:** klik na „Main: empty“, pa u dijalogu „Choose Main weapon“ klik na „Midas“. Očekuje se gumb „Main: Midas“, a velik broj je `formatDps(evaluateBuild(<build s midas M0>, DEFAULT_SCENARIO, gameData).main!.sustainedDps)`.
  - **Mysterium:** „Main Mysterium“ na „III“ daje broj enginea za Mysterium 3.
  - **Zamjena:** uz Main `midas` i Backup `cricket`, „Swap Main and Backup“ daje „Main: Cricket“ i „Backup: Midas“.
  - **Picker za Main** ne nudi oružje iz Backupa.
  - **Gnosis „V“** daje „Unlocks 5 rosary slots and 5 prophecy slots“.
  - **Red dometa za Midas** je `Full damage to ${formatMeters(result.main.rangeM.hip)}`.
  - **„Start over“** prazni slotove.

  U `AppRoutes.test.tsx`: `/` i `/planner` imaju `h1` „Planner“, a `/torments` i dalje placeholder.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner src/app`
  Expected: FAIL.

- [ ] **Step 3: Implement the provider, page, slot and sections**

- [ ] **Step 4: Run tests and a visual check**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

  Vizualna provjera (Global Constraints):
  - Snimi `#/planner` na `--window-size=1400,1400` i pročitaj PNG.
  - Na `--window-size=800,2000` stupci moraju ići jedan ispod drugog.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner src/app
git commit -m "feat: add the planner page with weapons, spells and gear"
```

---

### Task 7: Rosary, atributi, Arcana i Prophecies

**Files:**
- Create: `src/features/planner/sections/Rosary.tsx`, `sections/Attributes.tsx`, `sections/RunExtras.tsx`
- Modify: `src/features/planner/PlannerPage.tsx`, `src/features/planner/Planner.module.css`
- Test: `src/features/planner/PlannerPage.test.tsx`

**Interfaces:**
- Consumes: `Slot`, `usePlanner`, akcije `pick`, `setAttribute`, `setArcanumTier` i `setGnosis`, te `gameData.gnosis`, `beads` i `arcana`.

**Pravila:**
- **Rosary:**
  - Naslov „Rosary“ i bilješka „`<aktivni>` / `<slotovi>` slots“. `slotovi` je `rosarySlots` za Gnosis builda, a `aktivni` je manji broj od broja beadova i broja slotova.
  - Bead je `Slot` u varijanti „bead“, s labelom „Bead“, pa mu je ime „Bead: Bead of Cain“.
  - Bead na indeksu ≥ slotova dobiva `inactive` „inactive at Gnosis `<numeral>`“.
  - Bead s neispunjenim uvjetom pokazuje „needs Witchery 30“ za prvi neispunjeni uvjet.
  - Dok je beadova manje od slotova, postoji prazan `Slot` s `addLabel` „Add bead“ i indeksom jednakim duljini niza. Isto vrijedi za „Add arcanum“ i „Add prophecy“ niže.
- **Attributes:**
  - Naslov „Attributes“ i bilješka:
    - „Meets all bead requirements“, ili
    - „`<Bead>` needs `<Attribute>` `<value>`“ za prvi neispunjeni uvjet.
  - Za svaki atribut:
    - gumb „−“ (`aria-label` „Lower `<Attr>`“)
    - polje `type="number"` (`aria-label` „`<Attr>`“, `min=0`, `max=100`, `step=1`)
    - gumb „+“ („Raise `<Attr>`“)
  - Unos se šalje u reducer samo kad tekst nije prazan i jest konačan broj. Reducer svodi vrijednost u raspon.
- **Run extras:**
  - `<details>` sa sažetkom „Arcana and prophecies found in this run“. Otvoren je kad build ima Arcana ili Prophecies.
  - **Arcana:**
    - Za svaki arcanum: `Slot` „Arcanum“ i, ako prvi red efekta s više vrijednosti postoji, `<select>` s labelom „`<Name>` tier“.
    - Opcije selecta su te vrijednosti: „15 %“ za jedinicu „%“, inače „`<v>` `<unit>`“.
    - Zatim gumb „Add arcanum“.
  - **Prophecies:**
    - Broj slotova je `prophecySlots`.
    - Uz 0 slotova piše „Prophecy slots open at Gnosis IV.“
    - Svaki prophecy je `Slot` „Prophecy“. Višak dobiva `inactive` kao kod beada.
    - Gumb „Add prophecy“ postoji dok ima mjesta.

- [ ] **Step 1: Write the failing tests**

  Unutar `describe("rosary, attributes and run extras")`:
  - **Dodavanje beada:** „Add bead“, pa „Bead of Cain“. Očekuje se „Bead: Bead of Cain“, a velik broj odgovara engineu.
  - **Review Focus 3:**
    - Gnosis II s tri beada, pa Gnosis „0“.
    - Dva beada pokazuju „inactive at Gnosis 0“.
    - Velik broj odgovara engineu za isti build (engine broji samo prvi).
  - **Review Focus 5**, za polje „Faith“:
    - `clear` i `type("250")` daju vrijednost „100“.
    - `type("-5")` daje „0“.
    - `type("abc")` ostavlja prijašnju vrijednost.
    - „Lower Faith“ na 0 ostaje 0.
  - **Uvjet beada:**
    - Uz `acute-ailment-bead` na Witchery 0 piše „needs Witchery 30“, a u bilješci atributa „Acute Ailment Bead needs Witchery 30“.
    - Nakon Witchery 30 oba teksta nestaju.
  - **Arcanum `accelerant`:** select „Accelerant tier“ ima opcije „15 %“ i „25 %“. Odabir „25 %“ ostaje odabran.
  - **Prophecies:** na Gnosisu 0 piše „Prophecy slots open at Gnosis IV.“, a na Gnosisu IV postoji „Add prophecy“.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner/PlannerPage.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement the three sections**

  Bead kuglica je CSS kao na skici:

  ```css
  radial-gradient(circle at 35% 30%, #f1dcae, #a67c3d 55%, #3d2a14)
  ```

  Neaktivni bead ima smanjenu prozirnost i tekst `--text-muted`.

- [ ] **Step 4: Run tests and a visual check**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

  Snimi `#/planner` s nekoliko beadova (1400 px) i pročitaj PNG.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner
git commit -m "feat: add the rosary, attributes, arcana and prophecies to the planner"
```

---

### Task 8: Desni stupac s rezultatima

**Files:**
- Create:
  - `src/features/planner/results/TargetControls.tsx`
  - `src/features/planner/results/WeaponRows.tsx`
  - `src/features/planner/warnings.ts`
- Modify: `src/features/planner/results/ResultsColumn.tsx`, `src/features/planner/Planner.module.css`
- Test: `src/features/planner/warnings.test.ts`, `src/features/planner/PlannerPage.test.tsx`

**Interfaces:**
- Consumes: `result` iz providera, `weaponNote`, `maxDistanceM`, `REFERENCE_ENEMIES`, `VARIANT_LABELS` i formatiranje iz Taska 5.
- Produces: `warningText(warning: EngineWarning, data: GameData): string`. Ime predmeta je iz podataka, a ako ga nema, slug.

  | Kod | Tekst |
  |---|---|
  | `unknownItem` | „"`<slug>`" is not in the game data.“ |
  | `wrongSlot` | „`<Name>` does not fit its slot.“ |
  | `duplicateItem` | „`<Name>` is equipped twice; the second one does not count.“ |
  | `tooManyBeads` | „`<Name>` does not fit in the Rosary at this Gnosis level and does not count.“ |
  | `beadRequirementsUnmet` | „`<Name>` needs `<Attr value, …>`; it does not count.“ |
  | `tierClamped` | „`<Name>`: that tier does not exist; the nearest one is used.“ |
  | `mysteriumClamped` | „`<Name>`: that Mysterium level does not exist; the nearest one is used.“ |
  | `variantUnavailable` | „`<Name>` has no such variant; it is measured as normal.“ |
  | `tooManyAlphaModifiers` | „Torment Alpha takes 3 modifiers; the extra ones do not count.“ |
  | `incompatibleAlphaModifiers` | „Two of the chosen Alpha modifiers cancel each other out.“ |
  | `critOnlyNoCrit` | „`<Name>` cannot crit, so it deals no damage while only critical hits count.“ |

**Sadržaj stupca, redom:**
1. **Meta:**
   - Gumbi „Crowd“, „Boss“ i „Enemy“ s `aria-pressed`.
   - „Enemy“ bez odabranog neprijatelja otvara picker neprijatelja. S odabranim prikazuje i gumb „Enemy: `<Name>`“ za promjenu.
   - Select „Variant“ s opcijama `VARIANT_LABELS`:
     - Za Bossa je onemogućen, uz tekst „Bosses have no variants.“
     - Za odabranog neprijatelja su onemogućene varijante koje nema (`enemy.variants`).
2. **Udaljenost:**
   - Radio „Each weapon at its full-damage range“ (zadano) i radio „All weapons at“, uz polje „Distance in metres“ (`min=1`, `max=maxDistanceM(gameData)`).
   - Unos se svodi u [1, max]. Prazan ili tekst se zanemaruje.
   - Uz Torment IV i `null`: „Torment IV measures every weapon at `<rangeRuleM>` m.“
3. **Weak spot:**
   - Polje „Weak spot hits (%)“ (0–100) pokazuje `Math.round(100 × (overrides["A-WEAKSPOT"] ?? vrijednost iz registra))`.
   - Promjena postavlja `setOverride("A-WEAKSPOT", v / 100)`, svedeno u [0, 1]. Tekst se zanemaruje.
4. **Main:**
   - Labela „Main · `<Weapon>` · `<Target>`“. Meta je „Crowd“, „Boss“ ili ime neprijatelja; varijanta koja nije Normal ide u zagradu.
   - Velik broj je `formatDps`, s „≈ “ ispred kad je `approximate`, i ispod „Sustained DPS“.
   - Redovi:
     - „Burst“
     - samo kad su veći od 0: „Shock chains“ (`+`), „Decay“ (`+`) i „Crowd hits“ (`+`)
   - Ispod je bilješka oružja (`weaponNote`) ako postoji.
   - Bez Maina: „Choose a Main weapon to see its DPS.“
5. **Backup:** „Backup · `<Weapon>` · `<Target>`“ → „`<dps>` DPS“, s bilješkom.
6. **Demonic:** „Demonic · `<Weapon>`“ → „`<ammoEconomy>` per load · `<burstDps>` burst“, s bilješkom.
   - Kad je oružje onemogućeno (`disabled`, npr. arcanum Silent Secondary), red umjesto brojki ima „Disabled by an arcanum in this run.“ To vrijedi za Main, Backup i Demonic.
7. **Time to kill:**
   - Naslov „Time to kill · Main“.
   - Red po `result.main.ttk`, istim redom. Odabrani neprijatelj je prvi (Task 1).
   - Red je ime neprijatelja (s varijantom ako nije Normal) → „`<formatSeconds>` · `<shots>` shots“, ili „—“ kad je `shots` `null`.
8. **Municija:** kad je `result.ammoRelevant` i postoji Main, red „Damage per full ammo“ → `formatDps(main.ammoEconomy)`.
9. **Upozorenja:** naslov „Check your build“ i popis `warningText`, bez ponavljanja istog koda i sluga. Stil je `--warn-*`.

- [ ] **Step 1: Write the failing tests**

  - **`warnings.test.ts`:** jedan test po kodu iz tablice, s imenima iz podataka. Npr. `{ code: "beadRequirementsUnmet", slug: "acute-ailment-bead" }` daje „Acute Ailment Bead needs Witchery 30; it does not count.“
  - **`PlannerPage.test.tsx`**, `describe("results column")`:
    - „Boss“ mijenja labelu Maina u „… · Boss“, a Backup dobiva „Crowd“.
    - „Enemy“ otvara picker, a odabir „Husk“ daje prvi red TTK-a „Husk“ i za njim Swordsman, Grenadier i Galley Slave.
    - „Variant“ je onemogućen za Bossa. Za Huska je opcija „Ascended“ onemogućena.
    - „All weapons at“ i 30 daju velik broj enginea uz `distance: 30`.
    - Review Focus 5: upis 500 daje 100 u polju, a „abc“ ne mijenja ništa.
    - Weak spot 60 daje broj enginea uz `overrides: { "A-WEAKSPOT": 0.6 }`. Upis 150 daje 100.
    - **Review Focus 4:**
      - Build sa samo Demonic `vulture` prikazuje „Choose a Main weapon to see its DPS.“ i red Demonica.
      - Main `midas`, Backup `cricket` i arcanum `silent-secondary` daju u redu Backupa „Disabled by an arcanum in this run.“
      - U oba slučaja `container.textContent` ne sadrži `NaN`, `undefined` ni `Infinity`.
    - Main `judgment` ima bilješku koja počinje s „Charged shots“.
    - Bead s neispunjenim uvjetom daje upozorenje iz tablice.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner`
  Expected: FAIL.

- [ ] **Step 3: Implement the results column**

  Velik broj ima 44 px i boju `--gold-bright`, a redovi su odvojeni točkastom crtom `--line` (skica).

- [ ] **Step 4: Run tests and a visual check**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

  Snimi `#/planner` s punim buildom i metom Husk (1400 px) i pročitaj PNG.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner
git commit -m "feat: show results, targets, time to kill and warnings in the planner"
```

---

### Task 9: Torment i pretpostavke

**Files:**
- Create: `src/features/planner/sections/Torment.tsx`, `src/features/planner/results/AssumptionsPanel.tsx`
- Modify:
  - `src/features/planner/PlannerPage.tsx` (lijevi stupac: … Attributes, Torment, Run extras)
  - `src/features/planner/results/ResultsColumn.tsx` (panel na dnu)
  - `src/features/planner/Planner.module.css`
- Test: `src/features/planner/PlannerPage.test.tsx`

**Interfaces:**
- Consumes:
  - `gameData.torments`, `gameData.game.torments.exclusivePairs`, `gameData.assumptions`
  - `TormentModifierKeySchema.options`
  - `result.assumptionsUsed`
  - akcije `setTorment`, `toggleAlphaModifier` i `setOverride`

**Pravila:**
- **Torment:**
  - Select „Torment“: „None“, zatim `name` svakog Tormenta, redom iz podataka („Torment I“ … „Torment Alpha“).
  - Za odabrani Torment:
    - Kad je Gnosis builda manji od `gnosis` Tormenta: „Needs Gnosis `<numeral>`.“
    - Popis modifikatora s oznakom: `in-math` → „In math“, `assumed` → „Assumed value“, `not-in-math` → „Not in math“.
  - **Alpha:**
    - Fieldset „Alpha modifiers (choose 3)“ s 13 checkboxova, redom `TormentModifierKeySchema.options`.
    - Tekst ključa je tekst prvog modifikatora s tim ključem u `gameData.torments`.
    - Kad su odabrana 3, neoznačeni su onemogućeni. Onemogućen je i par odabranog ključa iz `exclusivePairs`.
- **Pretpostavke:**
  - Gumb „⚠ `<n>` assumptions“ (`n = result.assumptionsUsed.length`; za 1 „⚠ 1 assumption“) s `aria-expanded` otvara popis.
  - Red pretpostavke sadrži:
    - `id` i `title`
    - oznaku statusa: „assumed“, „game files“, „wiki“ ili „measured“
    - za nepodesivu pretpostavku `display`
    - za podesivu polje s labelom `title`:
      - za raspon [0, 1] vrijednost × 100, sa sufiksom „%“ uz polje
      - inače sirova vrijednost
      - unos se svodi u `range`, a tekst se zanemaruje
    - gumb „Reset“ (`aria-label` „Reset `<title>`“) kad postoji override
  - Podesiva pretpostavka s `value: null` (npr. A-BLESSED) ima prazno polje, a placeholder je njezin `display` („from Faith and Arsenal“).
  - Na dnu je link „How it's calculated“ na `/math`.

- [ ] **Step 1: Write the failing tests**

  `describe("torment and assumptions")`:
  - **Torment I:** velik broj odgovara engineu uz `torment: "i"`.
  - **Torment IV:** popis pokazuje „Only Critical Hits inflict damage“ s oznakom „In math“. Uz Demonic `whisper` vidi se upozorenje „Whisper cannot crit, so it deals no damage while only critical hits count.“
  - **Alpha:**
    - Nakon tri odabira ostali checkboxovi su onemogućeni.
    - Odabir „Everyone has more health“ onemogućuje „Everyone has less health“.
  - **Gnosis 0 i Torment VII:** „Needs Gnosis VII.“
  - **Pretpostavke:**
    - Gumb glasi `⚠ ${evaluateBuild(...).assumptionsUsed.length} assumptions`.
    - Otvaranje pokazuje polje „Weak spot hits“ s vrijednošću 40.
    - Upis 55 daje broj enginea uz `A-WEAKSPOT: 0.55`. „Reset Weak spot hits“ vraća 40.
    - Review Focus 5: upis 250 u postotno polje daje 100.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner/PlannerPage.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement the Torment section and the assumptions panel**

- [ ] **Step 4: Run all tests**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner
git commit -m "feat: choose a Torment and adjust assumptions in the planner"
```

---

### Task 10: Link u sučelju

**Files:**
- Create: `src/features/planner/LinkBanner.tsx`, `src/features/planner/CopyLinkButton.tsx`
- Modify:
  - `src/features/planner/PlannerPage.tsx` (čitanje payloada i praćenje adrese)
  - `src/app/AppRoutes.tsx` (ruta `b/:payload`)
  - `src/components/Header.tsx`
- Test: `src/features/planner/PlannerPage.test.tsx`, `src/app/AppRoutes.test.tsx`

**Interfaces:**
- Consumes:
  - `encodeLink`, `decodeLink` i `versionChanges` (Task 3)
  - `useOptionalPlanner` i `isInitialState`
  - `CURRENT_GAME_VERSION`
- Produces: `CopyLinkButton(): JSX.Element | null`. Vraća `null` izvan providera i izvan ruta planera.

**Pravila:**
- **Ruta `b/:payload`** prikazuje `<PlannerPage />`.
- **Čitanje linka.** Kad se `payload` iz rute razlikuje od zadnjeg payloada koji je planer sam zapisao (`useRef`):
  - `decodeLink(payload, gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges })`
  - zatim `dispatch({ type: "load" })` i `setNotes(notes)`
- **Praćenje adrese.** Nakon svake promjene stanja:
  - Ako stanje nije početno i `encodeLink(state)` se razlikuje od payloada u ruti: zapamti ga i napravi `navigate("/b/" + encoded, { replace: true })`.
  - Ako je stanje početno, a ruta je `/b/…` (nakon „Start over“): `navigate("/planner", { replace: true })`.
- **Traka (`LinkBanner`):**
  - Prikazuje se kad `notes` nije prazan, kao `<div role="status">` iznad stupaca.
  - Naslov je „About this link“, a ispod su tekstovi bilješki kao popis.
  - Gumb „Dismiss“ zove `setNotes([])`.
- **„Copy link“ u zaglavlju:**
  - Vidljiv samo na rutama `/`, `/planner` i `/b/…`.
  - Kopira `${location.origin}${location.pathname}#/b/${encodeLink(state, CURRENT_GAME_VERSION)}` s `navigator.clipboard.writeText`.
  - Uspjeh: tekst „Link copied“ u `aria-live="polite"`.
  - Neuspjeh ili nema `navigator.clipboard`: tekst „Copy this link:“ i polje samo za čitanje s labelom „Share link“ i linkom u njemu.

- [ ] **Step 1: Write the failing tests**

  `describe("share links")`:
  - **Otvaranje linka:** `/b/<encodeLink(stanje s Main midas)>` pokazuje „Main: Midas“.
  - **Review Focus 1:**
    - Payload s `gnosis: 9` pokazuje traku s „Gnosis had an invalid value and was reset to 0.“
    - „Dismiss“ uklanja traku.
  - **Review Focus 2:** `/b/%25%25%25` pokazuje „This link could not be read. The planner starts with an empty build.“
  - **Praćenje adrese:** nakon odabira Midasa na `/planner`, `LocationProbe` pokazuje putanju koja počinje s `/b/`. `decodeLink` tog payloada daje build s Main `midas`.
  - **„Start over“** na `/b/…` vraća putanju `/planner`.
  - **Copy link:**
    - Uz `userEvent.setup()`, klik na „Copy link“ daje „Link copied“.
    - `await navigator.clipboard.readText()` završava s `#/b/<payload>`, a taj payload se dekodira u trenutno stanje.
  - **Neuspjeh kopiranja:** uz `vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"))` vidi se polje „Share link“ s linkom.
  - **Smoke (spec §9):**
    1. Otvori planer, odaberi Midas kroz picker, kopiraj link i napravi `unmount`.
    2. Renderiraj aplikaciju na `/b/<payload iz clipboarda>`.
    3. Očekuje se „Main: Midas“ i isti velik broj.
  - **`AppRoutes.test.tsx`:** zaglavlje nema „Copy link“ na `/library/weapons`, a ima ga na `/planner`.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/features/planner src/app`
  Expected: FAIL.

- [ ] **Step 3: Implement the route, address sync, banner and Copy link**

- [ ] **Step 4: Run tests and a visual check**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

  Snimi `#/b/<payload s gnosis 9>` (1400 px) i pročitaj PNG. Traka mora biti vidljiva.

- [ ] **Step 5: Commit**

```bash
git add src/features/planner src/app src/components
git commit -m "feat: keep the build in the address, open shared links and copy them"
```

---

### Task 11: Tekstovi, pristupačna imena i dokumentacija

**Files:**
- Modify: `src/data/0.9.6/curated/assumptions.json`, `src/data/index.test.ts`, `src/features/math/MathPage.tsx`, `src/features/math/MathPage.test.tsx`, `README.md`

**Izmjene** (STATUS „Za sljedeće faze“: R25–R27 i stavka iz faze 2):
- **R25:** `display` od A-POWERFUL postaje „Miniboss, Boss and Whispered types“. Test u `src/data/index.test.ts` koji drži stari tekst se ažurira.
- **R27:** `rationale` od A-WEAKSPOT navodi in-game test G1, a od A-DECAY-TICK test G10, u obliku „To be checked by in-game test G1.“
- **`#/math`:** link na izvor pretpostavke dobiva `aria-label` „wiki source for `<id>`“.
- **README:**
  - **R26:** u koraku 2 „New game version“ rečenica „A missing field stops the command; fix it in the new manifest.“ postaje:

    > A missing field stops the command and names the file and field. Rows and blueprints are listed in the manifest; field names are in the extractors in `scripts/data/game/`.

  - Novi korak nakon koraka 2:

    > List the slugs whose numbers changed, from both diff reports, in `src/data/version-changes.json` under the new version, so old share links can name them.

  - Novi odjeljak „Planner and share links“:

    > The planner is at `#/planner`. Every change updates the address to `#/b/<payload>`: the build and scenario as JSON with the game data version, compressed with lz-string. The address never reaches a server. An old or edited link still opens: invalid values return to their defaults, and a banner lists what changed.

- [ ] **Step 1: Write the failing tests**

  - **`index.test.ts`:**
    - A-POWERFUL `display` je „Miniboss, Boss and Whispered types“.
    - `rationale` od A-WEAKSPOT sadrži „G1“, a od A-DECAY-TICK „G10“.
  - **`MathPage.test.tsx`:** svaki link na izvor ima ime koje odgovara `/^wiki source for A-[A-Z0-9-]+$/`, i takav link postoji barem jedan.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npx vitest run src/data src/features/math`
  Expected: FAIL.

- [ ] **Step 3: Make the text, label and README changes**

- [ ] **Step 4: Run all tests**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data src/features/math README.md
git commit -m "docs: fix registry texts, name source links and describe share links"
```

---

## Završna provjera faze 3

1. `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze.
2. **Paketi:** `git diff main -- package.json` pokazuje samo `lz-string`. JS je zabilježen; na kraju faze 2b bio je 681 kB.
3. **Ručni pregled screenshotova** (postupak iz Global Constraints), sve na 1400 px:
   - `#/planner` s punim buildom otvorenim iz linka: tri oružja, spellovi, oprema, 5 beadova, atributi, meta Husk i Torment IV
   - isti build na 800 px: jedan stupac
   - `#/b/<payload s nevaljanim poljima>`: traka
   - `#/math`: zbog pristupačnih imena linkova
4. **Commitovi:** `git log main..HEAD --format=%B | grep -ci co-authored` = 0. CR je 0 u svim promijenjenim datotekama.
5. **Ništa izvan hasha:** `git grep -n "localStorage\|sessionStorage\|document.cookie" src` ne nalazi ništa.
