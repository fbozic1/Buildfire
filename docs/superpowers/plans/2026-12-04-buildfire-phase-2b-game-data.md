# Buildfire, faza 2b (podaci iz igre): plan izrade

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Skripta `npm run data:game` iz FModel izvoza zapisuje brojke za predmete s wikija u `src/data/<verzija>/game/`. Engine po njima računa model igre: razine Mysteriuma, atribute, udaljenost i pad štete, weak spot po neprijatelju, stupnjeve bonusa, trajanje statusa po rangu, Tormente, Elite i Ascended te „powerful“ po tipu. `#/math`, Library i vodič za testove pokazuju novo stanje.

**Architecture:**
- **Činjenice u podacima, tumačenja u engineu.**
  - Skripta čita samo JSON izvoza, prema verzioniranom manifestu, i piše činjenice.
  - Engine primjenjuje svako tumačenje i bilježi ga kao pretpostavku.
- **Hookovi:** kurirani hookovi u `effects.json` mogu umjesto broja pokazivati na vrijednost iz igre (`{"game": "<ključ>"}`). Loader ih razrješava prije validacije.
- **Slojevi enginea:** novi su `stats.ts` (atributi → statovi), `weaponStats.ts` (brojke oružja po razini, hookovi u atribute igre, granice) i `distance.ts` (udaljenost, pad štete, Tormenti III i IV). `cycle.ts`, `target.ts`, `status.ts` i `hit.ts` prelaze na stupnjeve igre.

**Tech Stack:** postojeći, bez novih paketa: React 19.3, react-router 8.5, zod 4.6, TypeScript 7.0, Vitest 5.1, tsx, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-04-buildfire-phase-2b-game-data-design.md` (odobreno 4. 12. 2026.). Dopunjuje glavni dizajn `docs/superpowers/specs/2026-12-04-buildfire-design.md`.
- Dokazi za svaku brojku su u `.superpowers/game-data/0.9.6/`:
  - `weapons-report.md`, `stats-report.md`, `weapon-timing-report.md`, `enemies-report.md`
  - `*-extracted.json`
  - pomoćne skripte u `scripts/`
- Te datoteke smiju se čitati, ali ne ulaze u git.
- Stanje projekta je u `docs/superpowers/STATUS.md`.

**Izvan opsega faze 2b:**
- planer, unos udaljenosti u sučelju, dijeljenje linkom (faza 3)
- optimizer, Torment buildovi i njihovi atributi (faza 4)
- izračun uptimea iz nakupljanja statusa, izravna šteta spellova, melee
- Blessed razina oružja i sve čega nema na wikiju
- stavke iz `STATUS.md` „Za sljedeće faze“ koje ovaj plan ne spominje

## Global Constraints

- **Jezik:** sučelje, kod, testovi, bilješke u JSON-u i commit poruke su na engleskom. `docs/game-data-guide.md` je na hrvatskom.
- **TypeScript:** `strict: true` i `noUncheckedIndexedAccess: true`.
- **Bez vanjskih zahtjeva i analitike, bez novih npm paketa.**
- **Routing:** hash, s `react-router` 8 (sve se importa iz `"react-router"`).
- **Izgled:**
  - Boje i font dolaze iz `src/styles/tokens.css`.
  - Kontrast teksta je najmanje 4,5:1: prigušeni tekst koristi `--text-muted`, a `--text-dim` služi samo za ukrase.
  - Brojke imaju klasu `num`.
- **Zod sheme:** jedini izvor tipova podataka su sheme u `src/data/schema.ts` (zod 4 API: `z.url()`, `z.discriminatedUnion("type", [...])`).
- **Čistoća enginea:**
  - Ne-testne datoteke u `src/engine/` importaju samo `src/data/schema.ts` i jedna drugu.
  - Engine ne koristi `Date`, `Math.random`, DOM ni I/O.
  - Isti ulaz uvijek daje isti izlaz.
  - Loš build nikad ne baca grešku i nikad ne daje `NaN` ni `Infinity`.
  - Skripte u `scripts/` smiju importati iz `src/engine/` i `src/data/schema.ts`.
- **Izvoz igre (`data-raw/`) je nepouzdan ulaz:**
  - Čita se samo kao JSON (`readFileSync` + `JSON.parse`).
  - Ništa se iz njega ne izvršava, ne importa ni ne `require`-a, i ništa se u njega ne piše.
  - Ni datoteke ni isječci izvoza ne kopiraju se u repozitorij.
  - Testni fixturi su ručno napisani, s izmišljenim imenima i brojkama, a svaki ima najviše oko 60 redaka.
  - Naredbe se pokreću iz korijena projekta.
- **Činjenice u podacima:**
  - `src/data/<verzija>/game/*.json` sadrže samo vrijednosti pročitane iz izvoza, uz pretvorbu cm → m (dijeljenjem sa 100).
  - Jedina izvedena vrijednost je transformacija `shockChainFromPower` iz manifesta (Task 4).
  - Svako tumačenje (A-…) primjenjuje engine i bilježi ga u `AssumptionTracker`.
- **Samo predmeti s wikija:**
  - Manifest i generirane datoteke sadrže samo slugove iz wiki snimke iste verzije.
  - Redovi igre bez sluga ne pojavljuju se ni u jednoj datoteci u gitu, ni po imenu.
  - Blessed retci (`*.Blessed`) se nikad ne čitaju.
- **Determinizam skripte:**
  - Isti izvoz daje bajt-identične datoteke.
  - Nizovi su sortirani po slugu ili ključu.
  - JSON je s uvlakom od 2 razmaka i završava novim retkom.
  - `meta.json` nema datum.
- **Statusi pretpostavki:**
  - `game-files` ima samo vrijednost pročitana iz datoteke.
  - Tumačenje je `assumed`.
  - `rationale` navodi datoteku i polje te test iz speca §9 (G1–G22).
  - `source` je link samo kad je dokaz s wikija.
- **Vitest 5** radi bez globala (`import { describe, expect, it } from "vitest"`), a testovi stoje uz datoteku koju testiraju.
  - U Git Bashu testove pokreći nakon `cd C:/Projekti/Buildfire`. Iz `/c/Projekti/Buildfire` Vitest javlja „failed to find the current suite“.
  - PowerShell radi bez toga.
- **Commitovi:**
  - Bez Co-Authored-By i bez bilo kakve AI atribucije (uputa vlasnika).
  - Autor je lokalno postavljen (`Buildfire dev <buildfire-dev@localhost>`). Git konfiguracija se ne mijenja.
- **Datoteke su UTF-8 s LF krajevima.** Nakon izmjena kroz Python provjeri `tr -cd '\r' < <datoteka> | wc -c` = 0.
- **Procesi:** nikad se ne gase procesi po imenu, npr. `taskkill /IM node.exe`.

## Review Focus

Kad se plan izvodi, posebnu pažnju treba dati ovim situacijama:

1. **Patch promijeni izvoz:** nestane polje, redak se preimenuje, ili wiki predmet ostane bez retka.
   - Skripta izlazi s greškom koja navodi slug, datoteku i polje, i ne zapisuje ništa.
   - Testovi su u Tasku 2 (`readNumber`) i Tasku 4 (`run`: polje koje nedostaje, pokrivenost).
2. **Oružje ili neprijatelj bez podataka iz igre:** testno oružje ili novi predmet na wikiju.
   - Engine koristi wiki brojke i standardni weak spot, i ne baca grešku.
   - Testovi su u Tasku 8 (`weaponStats` bez `GameWeapon`) i Tasku 10 (`enemyTarget` bez `GameEnemy`).
3. **Atribut ili udaljenost izvan raspona:** negativno, `NaN`, 1000.
   - Statovi ostaju u `[min, max]`.
   - Nevaljana udaljenost računa se kao `null`.
   - Faktor pada štete ostaje u `[0, 1]`, nikad `NaN`.
   - Testovi su u Tasku 7 i Tasku 13.
4. **Spremnik se promijeni kod posebnih oružja:**
   - Large Magazine na Echou produljuje lanac reloada.
   - Spremnik 1 ne smije dati negativan broj montaža.
   - Koschei s većim spremnikom puni se dulje.
   - Vremena su konačna i pozitivna. Test je u Tasku 9.
5. **Hook pokazuje na ključ igre koji ne postoji, ili na niz koji je prekratak** (nakon patcha).
   - Loader baca grešku s imenom ključa i test podataka pada. Tiha 0 nije dopuštena.
   - Test je u Tasku 6.

## Odluke plana

Ove odluke su donesene pri pisanju plana, a svaka se oslanja na spec ili na izvještaje. Vlasnik ih može promijeniti.

1. **Sirove vrijednosti, tumačenje u engineu.**
   - Rasponi (`min`, `max`) i ocjene razina (0–100) ulaze u podatke kakvi jesu.
   - A-TIER-INDEX i A-CLAMP primjenjuje engine.
2. **Lanac montaža za shell reload kurira manifest.** Za svako od četiri oružja manifest navodi koje montaže i koliko puta (Task 3).
   - Duljine montaža i vremena oznake `ShellSequenceEnd`/`BulletSequenceEnd` su činjenice.
   - Korak koji nije zadnji traje do te oznake, a zadnji traje cijelom duljinom. Tako je računao i `weapon-timing-report.md` §3.3, gdje Echo puni 7,44 s.
3. **Whisper** dobiva `noCrit: true` u `weapon-overrides.json`. Šteta mu je radijalna, a CSM 4 bi inače dao crit.
4. **Otpornosti:** engine zbraja globalnu otpornost i otpornost elementa iz `EnemyData`. Wiki prikazuje upravo te zbrojeve (`stats-report.md` §5). Test podataka uspoređuje zbrojeve s wikijem.
5. **Hookovi:**
   - Polje hooka može biti `{"game": "<ključ>"}` ili `{"game": "<ključ>", "at": <indeks>}`.
   - Loader zapisuje razriješene ključeve u `gameFields` (polje → ključ).
   - Test „match the wiki lines they cite“ preskače ta polja.
   - Novi test provjerava da bilješka hooka pokazuje vrijednosti iz igre.
6. **Ključevi u `values.json`** imaju oblik `<vrsta>.<slug>.<polje>`. Vrsta je `arcanum`, `bead`, `spell`, `item` ili `weapon`.

   | Vrsta | Razine u nizu |
   |---|---|
   | arcana | 1–3 |
   | spellovi i magični predmeti | po Mysteriumu 0–3, krivulja na razini Mysterium + 1 (spec §6.2) |
   | beadovi | jedan broj, na razini beada |
7. **Standardni weak spot** `{ base: 1, crit: 1.2 }` je konstanta `STANDARD_WEAK_SPOT` u `target.ts`. Test podataka provjerava da Husk ima upravo tu zadanu sekciju, pa patch koji je promijeni ruši test.
8. **Tip neprijatelja bez podataka iz igre** (testne mete) dolazi iz wiki ranka:

   | Wiki rank | Tip |
   |---|---|
   | Minor | Minor |
   | Major | Major |
   | Faithful | Miniboss |
   | Familiar | Boss |
   | Other | Major |

   Prophet („Whispered“) je powerful i koristi boss trajanja (spec §6.9).
9. **Vrijednosti pretpostavki:**
   - A-T-DMG je 0,5 i čini zaseban stupanj ×1,5.
   - A-T-HEALTH je 2. „More health“ množi, a „less health“ dijeli, jer su ×2 i ×0,5 recipročni, pa kod u `ttk.ts` ostaje isti.
   - A-T-POWER je 1.
10. **Freeze i Stun** čitaju se iz `game.statuses` (×1,5 i ×2), a polja `freeze` i `stun` izlaze iz `elements.json`.
    - Stun ne pojačava Decay tickove, jer `StunDamageBoostModifier` blokira `Damage.DamageOverTime` (`stats-report.md` §3).
11. **Burning Stake** ostaje na doslovnim magnitudama (25 % × (1 + boost iz igre)), samo s pomaknutim pragovima: 0,25 na M0, 0,3125 na M1, 0,375 na M2–III.
    - Osnova od 25 % je wiki vrijednost, pa se ne prebacuje u ključ igre.
    - Stormball i Dynamo Ring dobivaju udio lanca iz igre (`shockChainFromPower`).
12. **Neutralni DPS** u Libraryju (`neutralSustainedDps`) i dalje znači: Mysterium 0, prazan build (atributi 0), zadani scenarij (Crowd, `distance` null).

## Struktura datoteka

| Datoteka | Odgovornost | Task |
|---|---|---|
| `src/data/schema.ts` | sheme `GameFiles`; `GameData.game`; promjene hookova i overrideova | 1, 5, 6, 8, 11, 12 |
| `src/engine/curves.ts` | `evalCurve` (UE RichCurve) | 2 |
| `scripts/data/game/fmodel.ts` | čitanje FModel izvoza, `GameDataError` | 2 |
| `scripts/data/game/manifest.ts` | tip `GameManifest` | 2 |
| `scripts/data/game/output.ts` | stabilan JSON i izvještaj razlika | 2 |
| `scripts/data/game/extract-stats.ts` | statovi, statusi, Tormenti | 2 |
| `scripts/data/game/extract-weapons.ts` | oružja i montaže | 3 |
| `scripts/data/game/extract-enemies.ts` | neprijatelji i sekcije | 4 |
| `scripts/data/game/extract-values.ts` | vrijednosti za hookove i posebna oružja | 4 |
| `scripts/data/fetch-game.ts` | CLI `data:game` | 4 |
| `scripts/data/game/fixtures/**` | izmišljeni mini izvoz za testove | 2–4 |
| `scripts/data/game/manifest-0.9.6.ts` | stvarni manifest za 0.9.6 | 5 |
| `src/data/0.9.6/game/*.json` | generirani podaci (u gitu) | 5 |
| `src/data/index.ts`, `src/engine/lookup.ts` | učitavanje i indeks | 5, 6 |
| `src/data/game-refs.ts` | razrješavanje `{"game": …}` u hookovima | 6 |
| `src/engine/stats.ts` | atributi → statovi | 7 |
| `src/engine/weaponStats.ts` | brojke oružja po razini | 8 |
| `src/engine/cycle.ts` | ciklus paljbe | 9 |
| `src/engine/target.ts`, `src/engine/ttk.ts` | mete, sekcije, varijante | 10 |
| `src/engine/status.ts` | statusi | 11 |
| `src/engine/hit.ts` | stupnjevi štete i crit | 12 |
| `src/engine/distance.ts` | udaljenost, pad štete, Tormenti III i IV | 13 |
| `src/engine/evaluate.ts`, `types.ts`, `defaults.ts`, `resolve.ts`, `index.ts` | spajanje i rezultat | 7–13 |
| `src/data/0.9.6/curated/*.json` | pretpostavke, hookovi, overrideovi, elementi | 6–13 |
| `src/features/math/MathPage.tsx` | `#/math` | 14 |
| `src/features/library/*`, `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/data/LICENSE-DATA.md` | Library i izvori | 15 |
| `README.md`, `docs/game-data-guide.md` | upute | 5, 16 |

---

### Task 1: Sheme za podatke iz igre

**Files:**
- Modify: `src/data/schema.ts` (dodaje se na kraj, prije `GameDataSchema`)
- Test: `src/data/game-schema.test.ts`

**Interfaces:**
- Produces (sheme i tipovi iz `src/data/schema.ts`):
  - `GameCurveKeySchema`: `{ time, value, interp: "linear" | "constant" | "cubic", arriveTangent, leaveTangent }`
  - `GameCurveSchema`: `{ keys: GameCurveKey[] (min 1) }` → `GameCurve`
  - `MinMaxSchema`: `{ min: number; max: number }`
  - `ClampSchema`: `{ min: number; max: number | null }`. `null` znači da gornje granice nema.
  - `GameMontageSchema`: `{ lengthS > 0; sequenceEndS: number > 0 | null; source: string }`
  - `ShellStepCountSchema`: `"one" | "clipMinusTwo" | "clipMinusOne"`
  - `GameWeaponTierSchema`:
    - `rarity: "Common" | "Rare" | "Epic" | "Legendary"`
    - `clipSize`: cijeli broj > 0
    - `pellets`: cijeli broj > 0
    - `damageType: "Physical" | "Fire" | "Water" | "Air" | "Earth"`
    - `indices: { damage, rateOfFire, reload, range }`, svaka 0–100
    - `source`
  - `GameWeaponSchema` (vrijednosti po spec §6.2):
    - identitet: `slug`, `source`, `firingMode: "auto" | "single" | "burst"`
    - rasponi (MinMax): `damage`, `timeBetweenShotsMs`, `reloadTimeMs`, `baseRangeM`, `falloffRangeM`, `cutoffRangeM`
    - `falloffValue` 0–1
    - `clamps: { damage, timeBetweenShotsMs, reloadTimeMs, baseRangeM }` (Clamp)
    - `burst: { size ≥ 2, delayS ≥ 0 } | null`
    - `autoReloadDelayS ≥ 0`, `maxAmmo`
    - `csm ≥ 0`, `cdm > 0`, `opticsMultiplier > 0`
    - `statModifiers: { reloadTimeMs, maxAmmo, rangeM }`
    - `tiers`: 1–4 retka razine
    - `shellReload: { oneShell: GameMontage; chain: { montage: GameMontage; count: ShellStepCount }[] (min 1) } | null`
  - `EnemyTypeSchema`: `"Minor" | "Major" | "Miniboss" | "Boss" | "Whispered"`
  - `GameSectionSchema`:
    - `name`
    - `critical: { base, crit, isDefault, enabled } | null`
    - `hitPoints ≥ 0`
    - `blocksDamage`
  - `GameEnemySchema`:
    - `slug`, `source`, `blueprint`, `type`, `health > 0`
    - `resistances: { global, physical, fire, earth, water, air }`
    - `statusResistances: { global, physical, fire, earth, water, air }`
    - `sections: GameSection[]`
    - `note?: string`
  - `GameStatSchema`: `{ weights: Record<Attribute, number>; curve: GameCurve; normalized; min; max; source }`
  - `GameStatsSchema`: `{ blessedAim, weaponHandling, ammoReserves, weaponRange, elementalDuration` (GameStat) `, blessedAimChance: { curve, source } }`
  - `GameDurationsSchema`: `{ burn, shock, freeze, decay }`, svako `number > 0 | null`
  - `GameStatusesSchema`:
    - `durations: { normal, major, boss }` (GameDurations)
    - `shock: { share, rangeM }`
    - `decay: { damagePerSecond }`
    - `freeze: { damageTakenMultiplier }`
    - `stun: { damageTakenMultiplier }`
    - `sources: Record<string, string>`
  - `GameTormentsSchema`:
    - `rangedDamageMultiplier`, `healthUpCoefficient`, `healthDownCoefficient`
    - `statusPowerAdd`, `decayPowerAdd`, `rangeRuleM`
    - `exclusivePairs: [TormentModifierKey, TormentModifierKey][]`
    - `sources: Record<string, string>`
  - `GameValueSchema`: `{ value: number | number[] (min 1) | GameCurve; source }`
  - `GameValuesSchema`: `Record<key, GameValue>`, ključ `^(arcanum|bead|spell|item|weapon)\.[a-z0-9-]+\.[a-zA-Z0-9]+$`
  - `GameMetaSchema`: `{ gameVersion (x.y.z); source: "game-files" }`
  - `GameFilesSchema`: `{ meta, weapons, enemies, stats, statuses, torments, values }`
  - Tipovi: `GameCurve`, `GameWeapon`, `GameWeaponTier`, `GameMontage`, `ShellStepCount`, `EnemyType`, `GameSection`, `GameEnemy`, `GameStat`, `GameStats`, `GameStatuses`, `GameTorments`, `GameValues`, `GameFiles`

- [ ] **Step 1: Write the failing test**

  `src/data/game-schema.test.ts`:
  - gradi minimalan valjan `GameFiles` objekt helperom `sample()`: jedno oružje s jednim retkom razine, jedan neprijatelj, statovi s krivuljom od jednog ključa, statusi, Tormenti, jedna vrijednost
  - provjerava da `GameFilesSchema.parse(sample())` prolazi
  - provjerava odbijanja:

```ts
it.each([
  ["a weapon without tiers", (s: Sample) => { s.weapons[0]!.tiers = []; }],
  ["five tiers", (s: Sample) => { s.weapons[0]!.tiers = Array(5).fill(s.weapons[0]!.tiers[0]); }],
  ["falloffValue above 1", (s: Sample) => { s.weapons[0]!.falloffValue = 1.5; }],
  ["an unknown enemy type", (s: Sample) => { (s.enemies[0] as { type: string }).type = "Elite"; }],
  ["a curve without keys", (s: Sample) => { s.stats.blessedAim.curve.keys = []; }],
  ["a value key with an unknown kind", (s: Sample) => { s.values["relic.x.y"] = { value: 1, source: "f" }; }],
  ["an unknown shell step count", (s: Sample) => { (s.weapons[0]!.shellReload!.chain[0] as { count: string }).count = "two"; }],
])("rejects %s", (_n, mutate) => { const s = sample(); mutate(s); expect(GameFilesSchema.safeParse(s).success).toBe(false); });
it("accepts a clamp without an upper bound", () => expect(ClampSchema.parse({ min: 20, max: null })).toEqual({ min: 20, max: null }));
```

  `Sample` je `z.input<typeof GameFilesSchema>`, a `sample()` gradi oružje sa `shellReload` od jednog koraka.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run src/data/game-schema.test.ts`
  Expected: FAIL, jer `GameFilesSchema` ne postoji.

- [ ] **Step 3: Implement the schemas in `src/data/schema.ts`**

  - Imena i oblici su točno oni iz Interfaces.
  - `GameDataSchema` se u ovom tasku ne mijenja (Task 5).

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run src/data/game-schema.test.ts && npx tsc --noEmit`
  Expected: PASS, a typecheck je čist.

- [ ] **Step 5: Commit**

```bash
git add src/data/schema.ts src/data/game-schema.test.ts
git commit -m "feat: add schemas for numbers read from the game files"
```

---

### Task 2: Temelj skripte, krivulje, statovi, statusi i Tormenti

**Files:**
- Create: `src/engine/curves.ts`, `src/engine/curves.test.ts`
- Create: `scripts/data/game/fmodel.ts`, `scripts/data/game/fmodel.test.ts`
- Create: `scripts/data/game/manifest.ts`
- Create: `scripts/data/game/output.ts`, `scripts/data/game/output.test.ts`
- Create: `scripts/data/game/extract-stats.ts`, `scripts/data/game/extract-stats.test.ts`
- Create: `scripts/data/game/fixtures/Content/**` (izmišljene datoteke koje ovi testovi trebaju)

**Interfaces:**
- Consumes: sheme i tipovi iz Taska 1.
- Produces:
  - `evalCurve(curve: GameCurve, x: number): number` u `src/engine/curves.ts`
  - u `scripts/data/game/fmodel.ts`:
    - `class GameDataError extends Error`
    - `type FExport = { Type: string; Name: string; Super?: { ObjectName: string; ObjectPath: string }; Outer?: { ObjectName: string }; Properties?: Record<string, unknown>; Rows?: Record<string, unknown> }`
    - `readExports(root: string, relPath: string): FExport[]`
    - `dataTableRow(exports: FExport[], row: string, ctx: string): Record<string, unknown>`
    - `curveTableCurve(exports: FExport[], row: string, ctx: string): GameCurve`
    - `curveAsset(exports: FExport[], ctx: string): GameCurve`
    - `classDefaults(exports: FExport[], ctx: string): Record<string, unknown>` (export čije ime počinje s `Default__`)
    - `exportByName(exports: FExport[], name: string, ctx: string): FExport`
    - `getPath(obj: unknown, path: string): unknown`. Staza ima segmente odvojene točkom, `[n]` za indeks i `["ključ"]` za ključ s točkom, npr. `Rows["Ring.AIR_03.LightningExplosion"].AttackSpecs[0].Power`.
    - `readNumber(obj: unknown, path: string, ctx: string): number` (konačan broj ili `GameDataError`)
    - `readMap(obj: unknown, path: string, ctx: string): Record<string, number>` (FModel mapa `[{Key, Value}]` u objekt)
  - u `scripts/data/game/manifest.ts`:
    - `type FieldRef = { file: string; object: string; path: string }`.
      - `object` je ime exporta, npr. `Default__TormentAbility_10_C` ili ime DataTablea.
      - `path` je staza od samog exporta, npr. `Properties.DamageMultiplier` ili `Rows["<redak>"].<polje>`.
    - `type WeaponEntry = { slug: string; archetypeRow: string; attribFile: string; tierRows: string[]; shellReload?: { animationRow: string; oneShell: string; chain: { montage: string; count: ShellStepCount }[] } }`. `montage` je ključ u retku `WeaponAnimations.json`, npr. `M_Reload` ili `ReloadStartEmptyClip`.
    - `type EnemyEntry = { slug: string; enemyDataRow: string; blueprint: string; loreRow: string; note?: string }`
    - `type ValueEntry = { key: string; source: ValueSource; transform?: "shockChainFromPower" }`
    - `type ValueSource` je jedno od:
      - `{ kind: "curveRow"; file; row; levels: number[] }`
      - `{ kind: "field"; ref: FieldRef }`
      - `{ kind: "curveAsset"; file; xScale?: number }`
    - `type GameManifest = { gameVersion; weapons: WeaponEntry[]; enemies: EnemyEntry[]; gaps: { kind: "weapon" | "enemy"; slug: string; reason: string }[]; stats: { file: string; rows: Record<"blessedAim" | "weaponHandling" | "ammoReserves" | "weaponRange" | "elementalDuration", string>; blessedAimChance: FieldRef }; statuses: { component: FieldRef; freeze: FieldRef; stun: FieldRef }; torments: { rangedDamage: FieldRef; healthUp: FieldRef; healthDown: FieldRef; statusPower: FieldRef; decayPower: FieldRef; rangeRule: FieldRef; exclusions: FieldRef; modifierKeys: Record<string, TormentModifierKey> }; values: ValueEntry[] }`
  - u `scripts/data/game/output.ts`:
    - `toJson(value: unknown): string` (`JSON.stringify(value, null, 2) + "\n"`)
    - `diffGameFiles(prev: GameFiles | undefined, next: GameFiles): string[]`
  - u `scripts/data/game/extract-stats.ts`:
    - `extractStats(root: string, m: GameManifest["stats"]): GameStats`
    - `extractStatuses(root: string, m: GameManifest["statuses"]): GameStatuses`
    - `extractTorments(root: string, m: GameManifest["torments"]): GameTorments`

**Pravila koja testovi ne određuju sami:**

- **`evalCurve` (UE RichCurve, konstantna ekstrapolacija):**
  - Ključevi su sortirani po `time`.
  - Za `x ≤` prvog ključa vraća se njegova vrijednost, a za `x ≥` zadnjeg ključa vrijednost zadnjeg.
  - Između ključeva `k0` i `k1` odlučuje `k0.interp`:
    - `constant` → `v0`
    - `linear` → linearna interpolacija
    - `cubic` → Bézier `B(p0, p1, p2, p3, α)`, gdje je `dt = t1 − t0`, `p1 = v0 + k0.leaveTangent · dt / 3`, `p2 = v1 − k1.arriveTangent · dt / 3` i `α = (x − t0) / dt`
  - Nekonačan `x` daje vrijednost prvog ključa.
- **`curveTableCurve`:** redak CurveTablea ima `InterpMode` za cijeli redak (`RCIM_Linear` → `linear`, `RCIM_Constant` → `constant`, `RCIM_Cubic` → `cubic`) i ključeve `{Time, Value}`. Tangente su tada 0.
- **`curveAsset`:** čita `FloatCurve.Keys` s `InterpMode`, `ArriveTangent` i `LeaveTangent` po ključu.
  - Ključ s `TangentWeightMode` različitim od `RCTWM_WeightedNone` (ili bez tog polja) baca `GameDataError` „weighted tangents are not supported“.
- **`GameDataError`:** poruka ima oblik `<ctx>: <datoteka> → <polje>: <problem>`, a `ctx` je slug ili ime sekcije manifesta.
- **Statovi:** čitaju se iz `PlayerStatData` reda.
  - težine: `FleshWeight` … `FaithWeight`
  - `bUseNormalizedCurve`, `MinValue`, `MaxValue`
  - krivulja: `StatCurve` je referenca na `Player/Data/StatCurves/<ime>.json`, a čita se `curveAsset`-om
- **Statusi:** `component` pokazuje na `BPDimensionElementalComponent`. Čitaju se:
  - mape `BaseStatusDurations`, `BaseMajorStatusDurations` i `BaseBossStatusDurations`, s ključevima `EDamageType::Fire/Air/Water/Earth` → burn/shock/freeze/decay; ključ koji nedostaje daje `null`
  - `BaseAirElectrocuteDamageModifier` → `shock.share`
  - `BaseAirElectrocuteRange` / 100 → `shock.rangeM`
  - `BaseEarthDamagePerSecond` → `decay.damagePerSecond`
- **Tormenti:**
  - `rangeRule` se dijeli sa 100 (cm → m) i zapisuje u `rangeRuleM`.
  - `exclusions` pokazuje na mapu portreta koji se isključuju (`RandomPortraitExclusionMap`).
  - `modifierKeys` pretvara broj modifikatora (npr. `"11"`) u ključ (npr. `healthUp`).
  - Par u kojem jedna strana nema ključ preskače se.
  - Parovi se sortiraju i ne ponavljaju.
- **`diffGameFiles`** uspoređuje brojeve po stazi i vraća retke `<datoteka> <slug ili ključ> <staza> <staro> → <novo>`, plus `+ <slug>` i `- <slug>` za dodane i uklonjene zapise. Uz `prev === undefined` vraća `["First game-files snapshot for <verzija>."]`.

- [ ] **Step 1: Write the failing tests**

  `src/engine/curves.test.ts`:

```ts
const lin = { keys: [{ time: 0, value: 0, interp: "linear", arriveTangent: 0, leaveTangent: 0 }, { time: 10, value: 1, interp: "linear", arriveTangent: 0, leaveTangent: 0 }] } as const;
it("interpolates linear keys and clamps outside", () => {
  expect(evalCurve(lin, 5)).toBe(0.5); expect(evalCurve(lin, -3)).toBe(0); expect(evalCurve(lin, 99)).toBe(1); expect(evalCurve(lin, NaN)).toBe(0);
});
it("holds constant keys", () => expect(evalCurve({ keys: [{ ...lin.keys[0], interp: "constant" }, lin.keys[1]] }, 9.9)).toBe(0));
it("evaluates cubic keys as UE Bezier", () => {
  const c = { keys: [{ time: 0, value: 0, interp: "cubic", arriveTangent: 0, leaveTangent: 0 }, { time: 1, value: 1, interp: "cubic", arriveTangent: 0, leaveTangent: 0 }] } as const;
  expect(evalCurve(c, 0.5)).toBeCloseTo(0.5, 12); expect(evalCurve(c, 0.25)).toBeCloseTo(0.15625, 12);
});
```

  `scripts/data/game/fmodel.test.ts`, na fixtureima u `scripts/data/game/fixtures/Content`:
  - čitanje retka DataTablea
  - krivulja iz CurveTablea, uključujući `InterpMode` retka
  - CurveFloat sa ponderiranom tangentom baca grešku
  - `getPath` sa `[n]`
  - `readNumber` za polje koje nedostaje baca `GameDataError` čija poruka sadrži ctx, datoteku i polje
  - `readMap` za FModel mapu

  `scripts/data/game/output.test.ts`:
  - `toJson` završava s `"\n"`
  - `diffGameFiles` javlja `First game-files snapshot for 0.0.1.` bez prethodnih podataka
  - za jednu promijenjenu brojku vraća točno jedan redak s `→`
  - javlja `+ <slug>` za novo oružje

  `scripts/data/game/extract-stats.test.ts`, na fixtureima:
  - `extractStats` vraća težine, normalizaciju, raspon i krivulju za svih pet statova
  - `extractStatuses` daje `null` za element bez ključa u mapi, a `shock.rangeM` u metrima
  - `extractTorments` vraća parove sortirane i bez ponavljanja, a preskače par bez ključa

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine/curves.test.ts scripts/data/game`
  Expected: FAIL, jer moduli ne postoje.

- [ ] **Step 3: Write the fixtures**

  Fixturi su u `scripts/data/game/fixtures/Content/Gameplay/...`.
  - Struktura je ista kao u FModel izvozu: polje exporta s `Type`, `Name`, `Properties` i `Rows`.
  - Imena (`TestStat`, `TestTorment_01`, …) i brojke su izmišljeni.
  - Svaka datoteka ima najviše oko 60 redaka.

- [ ] **Step 4: Implement `curves.ts`, `fmodel.ts`, `manifest.ts`, `output.ts` and `extract-stats.ts`**

  Potpisi su iz Interfaces, a pravila iz odjeljka iznad.

- [ ] **Step 5: Run tests to verify they pass**

  Run: `npx vitest run src/engine/curves.test.ts scripts/data/game && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/engine/curves.ts src/engine/curves.test.ts scripts/data/game
git commit -m "feat: read stats, statuses and Torment values from an FModel export"
```

---

### Task 3: Oružja i montaže iz izvoza

**Files:**
- Create: `scripts/data/game/extract-weapons.ts`, `scripts/data/game/extract-weapons.test.ts`
- Create: fixturi za `Gameplay/Weapons/Data/` (`Archetypes.json`, jedan `*AttribData.json`, `WeaponAnimations.json`) i `Characters/Weapons/<mapa>/Animations/` (montaže)

**Interfaces:**
- Consumes: `fmodel.ts` i `WeaponEntry` iz Taska 2.
- Produces: `extractWeapons(root: string, entries: WeaponEntry[]): GameWeapon[]`, sortirano po slugu.

**Pravila:**

- **Arhetip:** iz retka `Gameplay/Weapons/Data/Archetypes.json` → `archetypeRow` (`weapons-report.md` §2.1).
  - `FiringMode`: `EFiringMode::AutoFire / SingleShot / BurstFire` → `auto / single / burst`.
  - Rasponi `{Min, Max}`: `BaseDamage`, `TimeBetweenShots` i `ReloadTime` (ms), te `BaseRange`, `FalloffRange` i `CutoffRange` (cm, ÷100).
  - Granice: `BaseDamageClamp`, `TimeBetweenShotsClamp`, `ReloadTimeClamp` i `BaseRangeClamp`. `Max` 0 daje `null`.
  - `BurstSize` > 1 daje `burst: { size, delayS: BurstDelay }`, a inače `null`.
  - Ostala polja:
    - `AutoReloadDelay` (s), `MaxAmmo`
    - `CriticalSectionMultiplier` → `csm`, `CriticalDamageMultiplier` → `cdm`, `OpticsMultiplier`
    - `WeaponHandlingStat_ReloadTimeModifier` (ms), `WeaponMaxAmmoStat_MaxAmmoModifier`
    - `WeaponRangeStat_RangeModifier` (cm, ÷100)
- **Retci razine:** po jedan iz `attribFile` za svaki `tierRows`, redom Common, Rare, Epic, Legendary.
  - `ClipSize`
  - `NumberOfPellets` (1 ako ga nema)
  - `DefaultPureDamageType` (`EDamageType::Air` → `Air`)
  - ocjene `Damage`, `RateOfFire`, `Reload` i `Range` → `indices`
- **Shell reload:**
  - Redak `WeaponAnimations.json` → `animationRow` daje putanju montaže za svaki ključ (`M_Reload` ili ključ iz `CustomMontages`).
  - Putanja `/Game/Characters/…/X.X` čita se kao `Characters/…/X.json`.
  - Iz montaže: `SequenceLength` → `lengthS`, a vrijeme (`LinkValue`) prve oznake s imenom `ShellSequenceEnd` ili `BulletSequenceEnd` → `sequenceEndS` (`null` ako je nema).
  - `oneShell` je montaža jednog metka.
- **`source`:** `Weapons/Data/Archetypes.json#<red>` za oružje, `<attribFile>#<red>` za razinu, putanja montaže za montažu.

- [ ] **Step 1: Write the failing test**

  `extract-weapons.test.ts` na fixtureu s dva izmišljena oružja: `test-rifle` (auto, raspon `TimeBetweenShots` 60–90, `Max` granice 0) i `test-shotgun` (lanac od tri koraka).

```ts
const [rifle, shotgun] = extractWeapons(FIXTURE_ROOT, FIXTURE_MANIFEST.weapons);
expect(rifle).toMatchObject({ slug: "test-rifle", firingMode: "auto", timeBetweenShotsMs: { min: 60, max: 90 }, clamps: { damage: { max: null } }, burst: null });
expect(rifle!.baseRangeM.min).toBe(13);            // fixture BaseRange 1300 cm
expect(rifle!.tiers.map((t) => t.rarity)).toEqual(["Common", "Rare", "Epic", "Legendary"]);
expect(shotgun!.tiers[0]!.pellets).toBe(6);
expect(shotgun!.shellReload!.chain.map((s) => [s.count, s.montage.lengthS, s.montage.sequenceEndS]))
  .toEqual([["one", 3.2, 3.1], ["clipMinusTwo", 0.7, 0.69], ["one", 2.75, null]]);
expect(() => extractWeapons(FIXTURE_ROOT, [{ ...FIXTURE_MANIFEST.weapons[0]!, archetypeRow: "Missing.Row" }])).toThrow(/test-rifle.*Archetypes/);
```

  `FIXTURE_ROOT` i `FIXTURE_MANIFEST` su u `scripts/data/game/fixtures/index.ts`. U tom tasku dobivaju dio za oružja.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run scripts/data/game/extract-weapons.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `extractWeapons` in `scripts/data/game/extract-weapons.ts`**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run scripts/data/game && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/data/game
git commit -m "feat: read weapon archetypes, tier rows and reload montages from an FModel export"
```

---

### Task 4: Neprijatelji, vrijednosti za hookove i naredba `data:game`

**Files:**
- Create: `scripts/data/game/extract-enemies.ts`, `scripts/data/game/extract-enemies.test.ts`
- Create: `scripts/data/game/extract-values.ts`, `scripts/data/game/extract-values.test.ts`
- Create: `scripts/data/fetch-game.ts`, `scripts/data/fetch-game.test.ts`
- Create: fixturi za neprijatelje (`EnemyData.json`, `DT_CharacterLore.json`, roditeljski i dječji blueprint), za vrijednosti, i mala wiki snimka (`fixtures/data/0.0.1/*.json`)
- Modify: `package.json` (`"data:game": "tsx scripts/data/fetch-game.ts"`)

**Interfaces:**
- Consumes: Task 2 i Task 3.
- Produces:
  - `extractEnemies(root: string, entries: EnemyEntry[]): GameEnemy[]`
  - `extractValues(root: string, entries: ValueEntry[], shockShare: number): GameValues`
  - u `scripts/data/fetch-game.ts`:
    - `parseArgs(argv: string[]): { gameVersion: string; exportRoot: string | null }`
    - `run(opts: { gameVersion: string; exportRoot: string; dataDir: string; manifest: GameManifest }): string[]` (vraća retke izvještaja razlika)
    - `const MANIFESTS: Record<string, GameManifest>` (u ovom tasku prazan objekt; Task 5 dodaje `"0.9.6"`)

**Pravila:**

- **Neprijatelji:**
  - Iz `Gameplay/AI/Data/EnemyData.json` → `enemyDataRow` čitaju se:
    - `MaxHealth`
    - `Resistance` → `resistances.global`
    - `<El>Resistance` → `physical / fire / earth / water / air`
    - `StatusResistance` → `statusResistances.global`
    - `<El>StatusResistance` → `statusResistances`
    - polje koje nedostaje vrijedi 0
  - Tip dolazi iz `Gameplay/Base/Stations/TestingGrounds/DT_CharacterLore.json` → `loreRow`, iz polja čije ime počinje s `Type_` (korisnička struktura ima GUID sufiks): `E_LoreEnemyType::Miniboss` → `"Miniboss"`, i tako za ostale.
- **Sekcije:** čitaju se iz exporta `BoneModifierComponent` (tip `DimensionBoneModifierComponent`) u blueprintu.
  - Ako ga blueprint nema, traže se kod roditelja (`BlueprintGeneratedClass.Super.ObjectPath` → datoteka roditelja), sve do `BPDimensionAICharacter`.
  - Za svaku sekciju:
    - `critical`: `{ base: BaseDamageMultiplier, crit: CriticalDamageMultiplier, isDefault: bDefaultCriticalSection, enabled: bHasCriticalInfo }`, ako je `bHasCriticalInfo` ili je neki multiplikator ≠ 1; inače `null`
    - `hitPoints`: `bHasHitPointsInfo ? HitPoints : 0`
    - `blocksDamage`: `bHasHitPointsInfo && HitPointsInfo.bBlockDamage`
  - Postupak je opisan u `enemies-report.md` §1.1–1.2, a kao uzor služi `.superpowers/game-data/0.9.6/scripts/enemies-scan.cjs`.
- **Vrijednosti:**
  - `curveRow`: krivulja retka evaluira se `evalCurve`-om na svakoj razini iz `levels`. Jedna razina daje broj, a više njih niz.
  - `shockChainFromPower`: vrijednost × `shockShare` / 100.
  - `field`: `readNumber`.
  - `curveAsset`: krivulja. Uz `xScale` vremena ključeva množe se s `xScale`, a tangente dijele s `xScale` (Whisper: cm → m, `xScale` 0,01).
  - `source`: `<datoteka>#<red>@<razine>`, uz ` × shock share / 100` za transformaciju.
- **`run` redom:**
  1. Čita wiki snimku `<dataDir>/<verzija>/{weapons,enemies,beads,arcana,spells,magical-items}.json`.
  2. Provjerava pokrivenost:
     - svaki slug iz manifesta postoji u wikiju
     - svako wiki oružje i svaki wiki neprijatelj ima zapis ili rupu u `gaps`
     - ključ vrijednosti mora imati slug iz wikija odgovarajuće vrste
     - inače baca `GameDataError` s popisom slugova
  3. Izvlači sve dijelove.
  4. Validira ih s `GameFilesSchema`.
  5. Čita postojeći `<dataDir>/<verzija>/game/` ako postoji, inače najvišu nižu verziju.
  6. Tek kad sve uspije, zapisuje `meta.json`, `weapons.json`, `enemies.json`, `stats.json`, `statuses.json`, `torments.json` i `values.json`.
  7. Vraća izvještaj razlika.

  Ključevi u `values.json` su sortirani.
- **CLI:**
  - `npm run data:game -- --game-version <x.y.z> [--export <putanja>]`
  - zadana putanja izvoza je `data-raw/game/<verzija>/Witchfire/Content`
  - manifest je `MANIFESTS[verzija]`; ako ga nema, poruka je „No game-files manifest for <verzija>“
  - uz grešku izlazni kod je 1 i ispisuje se poruka
  - provjera „pokrenuto izravno“ ista je kao `isMain` u `fetch-wiki.ts`

- [ ] **Step 1: Write the failing tests**

  - `extract-enemies.test.ts`:
    - dijete bez vlastitih sekcija nasljeđuje roditeljeve
    - sekcija s `bHasCriticalInfo` false i crit 1,2 dobiva `critical.enabled === false`
    - lomljiva sekcija ima `hitPoints` 30
    - tip `Miniboss`
  - `extract-values.test.ts`:
    - `curveRow` s razinama `[1, 2, 3]` na linearnim ključevima (1 → 0,1, 3 → 0,2) daje `[0.1, 0.15, 0.2]`
    - `shockChainFromPower` s Power 75 i udjelom 0,3 daje `0.225`
    - `curveAsset` s `xScale` 0,01 pretvara ključ na 500 cm u 5 m
  - `fetch-game.test.ts` (dataDir je kopija fixture snimke u `mkdtempSync(join(tmpdir(), "bf-game-"))`):

```ts
it("writes all seven files and reports the first snapshot", () => {
  const lines = run({ gameVersion: "0.0.1", exportRoot: FIXTURE_ROOT, dataDir, manifest: FIXTURE_MANIFEST });
  expect(readdirSync(join(dataDir, "0.0.1", "game")).sort()).toEqual(
    ["enemies.json", "meta.json", "stats.json", "statuses.json", "torments.json", "values.json", "weapons.json"]);
  expect(lines).toEqual(["First game-files snapshot for 0.0.1."]);
});
it("is deterministic", () => {
  run(opts); const first = readFileSync(join(dataDir, "0.0.1", "game", "weapons.json"), "utf8");
  run(opts); expect(readFileSync(join(dataDir, "0.0.1", "game", "weapons.json"), "utf8")).toBe(first);
});
it("writes nothing when a field is missing", () => {
  expect(() => run({ ...opts, manifest: withBrokenEnemyRow })).toThrow(/test-husk.*EnemyData/);
  expect(existsSync(join(dataDir, "0.0.1", "game"))).toBe(false);
});
it("rejects a wiki weapon without an entry or a gap", () => expect(() => run({ ...opts, manifest: withoutRifle })).toThrow(/test-rifle/));
it("rejects a manifest slug that is not on the wiki", () => expect(() => run({ ...opts, manifest: withUnknownSlug })).toThrow(/not-on-wiki/));
it("parses arguments", () => {
  expect(parseArgs(["--game-version", "0.9.6"])).toEqual({ gameVersion: "0.9.6", exportRoot: null });
  expect(() => parseArgs([])).toThrow(/data:game/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run scripts/data`
  Expected: FAIL, jer novi moduli ne postoje. Postojeći testovi `fetch-wiki` prolaze.

- [ ] **Step 3: Implement the extractors, `fetch-game.ts` and the npm script**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run scripts/data && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/data package.json
git commit -m "feat: add the data:game command that writes game-file numbers for wiki items"
```

---

### Task 5: Manifest za 0.9.6, generirani podaci i učitavanje

**Files:**
- Create: `scripts/data/game/manifest-0.9.6.ts`; dodati ga u `MANIFESTS` u `scripts/data/fetch-game.ts`
- Create (generirano naredbom): `src/data/0.9.6/game/{meta,weapons,enemies,stats,statuses,torments,values}.json`
- Modify: `src/data/schema.ts` (`GameDataSchema` dobiva `game: GameFilesSchema`)
- Modify: `src/data/index.ts`, `src/engine/lookup.ts`
- Modify: `README.md` („New game version“)
- Test: `src/data/game.test.ts`

**Interfaces:**
- Consumes: Task 1 i Task 4.
- Produces:
  - `gameData.game: GameFiles`
  - `DataIndex.gameWeapons: Map<string, GameWeapon>` i `DataIndex.gameEnemies: Map<string, GameEnemy>`
  - ključevi u `values.json` koje kasniji taskovi koriste:
    - `weapon.tempest.rampSeconds`, `weapon.tempest.rampMaxMultiplier` (`Perk_RG`: `DamageRampupDuration`, `DamageRampupMaxMultiplier`)
    - `weapon.koschei.refillDelay`, `weapon.koschei.refillMinPerSecond`, `weapon.koschei.refillRampSeconds`, `weapon.koschei.refillEasePower` (`Perk_AR_Bone`: `AutoReloadDelayAfterShot`, `AutoReloadMinAmmoRefilledPerSecond`, `AutoReloadRampUpTime`, `AutoReloadEaseInPower`)
    - `weapon.koschei.refillMaxPerSecond` (`PerkAbilityData#Perk.AR.Bone.AmmoRefilledPerSecond`, razina 0)
    - `weapon.whisper.damageByDistance` (`curveAsset` `Weapons/WeaponsBP/StungGunDamage.json`, `xScale` 0,01)
    - `spell.stormball.shockChain` (`LightSpellAbilityData#Spell.Light.AIR_02.Power`, razine `[1,2,3,4]`, `shockChainFromPower`)
    - `item.dynamo-ring.shockChain` (`field`, s datotekom i poljem iz zapisa „Dynamo Ring“ u `stats-extracted.json` → `statuses`; `shockChainFromPower`)
    - za svako arcanum s retkom u `stats-extracted.json` (`arcana[].wikiSlug`, `curveRow`): `arcanum.<slug>.<tip hooka>` na razinama `[1,2,3]`. Primjeri: `arcanum.fast-reload.reloadTime`, `arcanum.firepower-boost.damage`
    - beadovi: `bead.ailment-power-bead-i.ailmentPower`, `bead.acute-ailment-bead.ailmentPower`, `bead.acute-ailment-bead.statusDuration`, `bead.elemental-duration-bead-i.statusDuration`, `bead.blessed-aim-bead-i.blessedAim`, `bead.blessed-aim-bead-ii.blessedAim`, `bead.blessed-hits-bead.blessedHits`, `bead.bead-of-barachiel.weaponPower`, `bead.bead-of-barachiel.weaponStatusPower`, `bead.ammo-reserves-bead-i.totalAmmo`, `bead.ammo-preservation-bead.ammoSaveChance` (iz `BeadAbilityData` na razini beada, `stats-report.md` §6)

**Pravila za manifest:**

- **Izvori mapiranja:** retci, datoteke i polja dolaze iz `.superpowers/game-data/0.9.6/*-extracted.json`:
  - `weapons-extracted.json` → `sources`
  - `enemies-extracted.json` → `enemyDataRow` i `blueprints[0].file`
  - `stats-extracted.json` → `arcana` i `beads`

  Svaka staza provjerava se u izvozu.
- **Oružja:** svih 30, s `tierRows` Common–Legendary. Demonska oružja imaju samo Common.
- **Shell reload** za Psychopomp, Echo i Judgment:
  - `ReloadStartEmptyClip` ×`one`
  - `M_Reload` ×`clipMinusTwo`
  - `ReloadEmptyClipOneShell` ×`one`
  - `oneShell`: `M_Reload`
- **Nemesis:**
  - `ReloadStart` ×`one`
  - `M_Reload` ×`clipMinusOne`
  - `ReloadLastBullet_Lever` ×`one`

  Točni ključevi su u retku `WeaponAnimations.json` (`weapon-timing-report.md` §3.3).
- **Neprijatelji:** svih 62. Spriggan je `MiniLarva`, s bilješkom „Mapped by interpretation: HP 100, Minor, Gnosis 0 preset (enemies-report §1.1).“
- **`gaps`** je prazan.
- **Statovi:** retci `Stat.Main.BlessedAim`, `Stat.Main.WeaponHandling`, `Stat.Main.AmmoReserves`, `Stat.Main.WeaponRange` i `Stat.Main.ElementalDuration`. `blessedAimChance` je `BPDimensionPlayerCharacter` → `RandomComponent.BlessedAimChanceCurve`.
- **Statusi:**
  - `component` je `Gameplay/Elementals/BPDimensionElementalComponent.json`
  - `freeze` je `FrozenDamageBoostModifier` → `MultiplicationModifier`
  - `stun` je `StunDamageBoostModifier` → `MultiplicationModifier`
- **Tormenti** (`stats-report.md` §4):
  - `rangedDamage`: `TormentAbility_10` → `DamageMultiplier`
  - `healthUp` i `healthDown`: `TormentEffect_11` i `TormentEffect_12` → koeficijent modifikatora
  - `statusPower`: `TormentAbility_Base_01_04` → `StatusDamagePowerAdditiveModifier`
  - `decayPower`: `TormentAbility_04`
  - `rangeRule`: `TormentAbility_23` → `MaxRange` (cm). Skripta ga pretvara u metre (Task 2).
  - `exclusions`: `BP_DimensionTormentManager` → `RandomPortraitExclusionMap`
  - `modifierKeys`: `"10"` `rangedDamageUp`, `"11"` `healthUp`, `"12"` `healthDown`, `"20"` `critOnly`, `"21"` `noCrits`, `"22"` `rangeRuleFar`, `"23"` `rangeRuleClose`, `"01"` `burnPowerUp`, `"02"` `freezePowerUp`, `"03"` `shockPowerUp`, `"04"` `decayPowerUp`, `"16"` `noStun`, `"19"` `noAmmoDrops`

- [ ] **Step 1: Write the failing test**

  `src/data/game.test.ts` (svaka brojka je provjerena u izvještajima):

```ts
const g = gameData.game; const w = (s: string) => g.weapons.find((x) => x.slug === s)!; const e = (s: string) => g.enemies.find((x) => x.slug === s)!;
it("covers every wiki weapon and enemy", () => {
  expect(g.weapons.map((x) => x.slug)).toEqual(gameData.weapons.map((x) => x.slug).sort());
  expect(g.enemies.map((x) => x.slug)).toEqual(gameData.enemies.map((x) => x.slug).sort());
});
it("holds the weapon numbers checked in the reports", () => {
  expect(w("all-seeing-eye")).toMatchObject({ csm: 1.7, cdm: 1, maxAmmo: 102, autoReloadDelayS: 0.25, falloffValue: 0.05, timeBetweenShotsMs: { min: 1000, max: 1000 } });
  expect(w("angelus")).toMatchObject({ csm: 0.9, maxAmmo: 490, timeBetweenShotsMs: { min: 120, max: 120 }, statModifiers: { reloadTimeMs: -2000 } });
  expect(w("hangfire").timeBetweenShotsMs).toEqual({ min: 450, max: 550 });
  expect(w("hangfire").tiers.map((t) => t.indices.rateOfFire)).toEqual([0, 100, 50, 100]);
  expect(w("midas")).toMatchObject({ reloadTimeMs: { min: 4000, max: 4000 }, clamps: { reloadTimeMs: { min: 1500, max: 4000 } } });
  expect(w("tribunal").clamps.timeBetweenShotsMs.max).toBe(600);
  expect(w("striga").clamps.reloadTimeMs.max).toBe(3000);
  expect(w("koschei").burst).toEqual({ size: 3, delayS: 0.3 });
  expect(w("echo").tiers[0]).toMatchObject({ clipSize: 6, pellets: 6 });
  expect(w("echo").shellReload?.chain).toHaveLength(3);
  expect(w("midas").shellReload).toBeNull();
  expect(w("tempest").tiers[0]!.damageType).toBe("Air");
});
it("holds the enemy facts checked in the reports", () => {
  const def = (s: string) => e(s).sections.find((x) => x.critical?.isDefault)?.critical;
  expect(def("husk")).toMatchObject({ base: 1, crit: 1.2, enabled: true });
  expect(def("holy-sister")?.crit).toBe(1.5);
  expect(e("holy-sister").sections.some((x) => x.critical?.crit === 2)).toBe(true);
  expect(def("executioner")?.crit).toBe(1);
  expect([e("stone-golem").type, e("concelebrant").type, e("anointer").type, e("sentinel").type]).toEqual(["Major", "Boss", "Miniboss", "Minor"]);
  expect(e("prophet-of-the-whispering-god").type).toBe("Whispered");
});
it("matches the wiki's health and resistance sums", () => {
  const status = { stagger: "physical", burn: "fire", decay: "earth", freeze: "water", shock: "air" } as const;
  for (const we of gameData.enemies) {
    const ge = e(we.slug); expect(ge.health, we.slug).toBe(we.health);
    for (const k of ["physical", "fire", "earth", "water", "air"] as const)
      if (we.resistances[k] !== undefined) expect((ge.resistances.global + ge.resistances[k]) * 100, `${we.slug} ${k}`).toBeCloseTo(we.resistances[k]!, 0);
    for (const [k, el] of Object.entries(status) as [keyof typeof status, (typeof status)[keyof typeof status]][])
      if (we.resistances[k] !== undefined) expect((ge.statusResistances.global + ge.statusResistances[el]) * 100, `${we.slug} ${k}`).toBeCloseTo(we.resistances[k]!, 0);
  }
});
it("holds statuses, Torments and stats", () => {
  expect(g.statuses.durations).toEqual({ normal: { burn: null, shock: 6, freeze: 8, decay: 5 }, major: { burn: 7, shock: 4, freeze: 3, decay: 10 }, boss: { burn: null, shock: 4, freeze: 2, decay: 15 } });
  expect(g.statuses).toMatchObject({ shock: { share: 0.3, rangeM: 14 }, decay: { damagePerSecond: 10 }, freeze: { damageTakenMultiplier: 1.5 }, stun: { damageTakenMultiplier: 2 } });
  expect(g.torments).toMatchObject({ rangedDamageMultiplier: 1.5, healthUpCoefficient: 1, healthDownCoefficient: -0.5, statusPowerAdd: 300, decayPowerAdd: 200, rangeRuleM: 18 });
  expect(g.torments.exclusivePairs).toEqual(expect.arrayContaining([["healthDown", "healthUp"], ["critOnly", "noCrits"], ["rangeRuleClose", "rangeRuleFar"]]));
  expect(g.stats.blessedAim.weights).toMatchObject({ Faith: 0.9, Arsenal: 0.1 });
  expect(g.stats.elementalDuration).toMatchObject({ min: 1, max: 1.5, normalized: true });
  expect((g.values["spell.stormball.shockChain"]!.value as number[]).map((x) => +x.toFixed(4))).toEqual([0.225, 0.3, 0.375, 0.375]);
});
```

  Parovi u `exclusivePairs` su sortirani abecedno, kao u Tasku 2.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run src/data/game.test.ts`
  Expected: FAIL, jer `gameData.game` ne postoji.

- [ ] **Step 3: Write `manifest-0.9.6.ts`, register it in `MANIFESTS` and generate the data**

  Run: `npm run data:game -- --game-version 0.9.6`
  Expected: `First game-files snapshot for 0.9.6.` i izlazni kod 0.

  Ako skripta javi grešku, popravi manifest, nikad izvoz. Generirane datoteke se ne uređuju ručno.

- [ ] **Step 4: Load the data and extend the index**

  - `src/data/index.ts` importa sedam datoteka i predaje `game: { meta, weapons, … }` u `GameDataSchema.parse`.
  - `indexData` gradi mape `gameWeapons` i `gameEnemies` po slugu.

- [ ] **Step 5: Update the README step**

  U „New game version“ iza koraka 1 ide novi korak:
  „Export the game files with FModel (`docs/game-data-guide.md`) and run `npm run data:game -- --game-version <x.y.z>`; review the printed changes. A missing field stops the command; fix `scripts/data/game/manifest-<x.y.z>.ts`, starting from a copy of the previous version's manifest.“
  Koraci iza njega se prebrojavaju.

- [ ] **Step 6: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS, uključujući sve dosadašnje testove.

- [ ] **Step 7: Commit**

```bash
git add scripts/data src/data README.md src/engine/lookup.ts
git commit -m "feat: generate the 0.9.6 game-file numbers and load them with the wiki data"
```

---

### Task 6: Vrijednosti hookova iz igre

**Files:**
- Create: `src/data/game-refs.ts`, `src/data/game-refs.test.ts`
- Modify: `src/data/schema.ts` (`gameFields` u zajedničkom obliku efekta)
- Modify: `src/data/index.ts`, `src/data/0.9.6/curated/effects.json`, `src/data/index.test.ts`

**Interfaces:**
- Consumes: `GameValues` iz Taska 5.
- Produces:
  - `resolveGameRefs(effects: readonly unknown[], values: GameValues): unknown[]` i `class GameRefError extends Error`
  - efekt dobiva opcionalno polje `gameFields?: Record<string, string>`. To je staza polja (npr. `value`, `chain`, `value.base`) → ključ igre.

**Pravila:**

- **Razrješavanje:** `resolveGameRefs` obilazi svaki efekt svakog zapisa i zamjenjuje objekte `{ game: string; at?: number }` u bilo kojem polju, i ugniježđenom.
  - Vrijednost je `values[key].value[at]` ako je `at` zadan, inače `values[key].value`.
  - U `gameFields` efekta zapisuje se staza polja → ključ.
  - Ostali efekti ostaju isti objekti.
- **Greška:** `GameRefError` s porukom `Unknown game value "<key>"` / `Index <at> out of range for "<key>"` / `Game value "<key>" is not a number`. Baca se za:
  - nepoznat ključ
  - `at` izvan niza
  - vrijednost koja nije broj, a treba broj (krivulja)
  - niz bez `at` za polje koje traži broj. Niz je dopušten samo u `value` arcanuma.
- **Promjene u `effects.json`:**
  - **Arcana:** svako arcanum s ključem iz Taska 5 dobiva `"value": {"game": "arcanum.<slug>.<tip>"}`. Niz od tri razine zamjenjuje wiki niz.
  - **Beadovi** iz popisa u Tasku 5:
    - `"value": {"game": "bead.<slug>.<tip>"}`
    - Barachiel za sada samo `weaponPower`; efekt `weaponStatusPower` dodaje Task 11
  - **Stormball:** tri efekta sa statusom `shock` i pragovima:
    - M0: `at` 0
    - M1: `at` 1
    - M2–3: `at` 2
    - `"chain": {"game": "spell.stormball.shockChain", "at": i}`
  - **Dynamo Ring:** `"chain": {"game": "item.dynamo-ring.shockChain"}`
  - **Burning Stake** (odluka plana 11): magnitude ostaju 0,25 / 0,3125 / 0,375, a pragovi postaju `maxMysterium` 0, `minMysterium` 1–`maxMysterium` 1 i `minMysterium` 2.
  - **Bilješke** (`note`) hookova s promijenjenim brojkama prepisuju se na vrijednosti iz igre, u istom stilu. Primjeri:
    - „+15 / 20 / 25 % damage at full health (uptime medium).“
    - „Reloads 30 / 45 / 60 % faster.“
    - „Applies Shock (chains 22.5 / 30 / 37.5 % by Mysterium, uptime low); its damage is not counted.“
- **Testovi u `index.test.ts`:**
  - „match the wiki lines they cite“ preskače polja iz `gameFields`.
  - Novi test „show the game values in their notes“: za svako polje iz `gameFields` čija vrijednost (ili svaki član niza) `v` nije 0, bilješka sadrži `String(+Math.abs(v * 100).toFixed(2))`.
  - Očekivanja za Burning Stake (pragovi) i Fire Rate Boost / Firepower Boost (vrijednosti iz igre) usklađuju se.
  - Test „use tier lists only for arcana“ ostaje i mora prolaziti.

- [ ] **Step 1: Write the failing tests**

  `game-refs.test.ts`:

```ts
const values = { "arcanum.x.damage": { value: [0.1, 0.15, 0.2], source: "f" }, "spell.y.shockChain": { value: [0.225, 0.3, 0.375, 0.375], source: "f" } };
it("replaces refs and records them", () => {
  const [e] = resolveGameRefs([{ kind: "arcanum", slug: "x", math: "in-math", note: "n", effects: [{ type: "damage", category: "weapon", value: { game: "arcanum.x.damage" } }] }], values) as EffectEntryInput[];
  expect(e!.effects[0]).toMatchObject({ value: [0.1, 0.15, 0.2], gameFields: { value: "arcanum.x.damage" } });
});
it("picks an index", () => expect(resolveOne({ chain: { game: "spell.y.shockChain", at: 1 } })).toMatchObject({ chain: 0.3, gameFields: { chain: "spell.y.shockChain" } }));
it.each([[{ game: "nope" }, /Unknown game value "nope"/], [{ game: "spell.y.shockChain", at: 9 }, /out of range/]])("throws for %j", (ref, re) => expect(() => resolveOne({ chain: ref })).toThrow(re));
```

  `resolveOne` je lokalni helper testa koji omata jedan efekt.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/data`
  Expected: FAIL.

- [ ] **Step 3: Implement `resolveGameRefs`, add `gameFields` to the effect schema, call the resolver in `src/data/index.ts` before parsing, and edit `effects.json` and its tests**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

  Golden testovi koji ovise o vrijednostima arcana i beadova smiju se promijeniti samo kroz nove vrijednosti iz igre. Svaku takvu promjenu navedi u izvještaju.

- [ ] **Step 5: Commit**

```bash
git add src/data
git commit -m "feat: take arcana, bead and spell hook values from the game files"
```

---

### Task 7: Atributi i statovi igrača

**Files:**
- Create: `src/engine/stats.ts`, `src/engine/stats.test.ts`
- Modify: `src/engine/hit.ts` (`blessedAimChance`), `src/engine/evaluate.ts`
- Modify: `src/data/0.9.6/curated/assumptions.json`, `src/data/index.test.ts` („has the planned defaults“)

**Interfaces:**
- Consumes: `evalCurve` (Task 2), `gameData.game.stats` (Task 5).
- Produces:
  - `type PlayerStats = { blessedAim: number; blessedAimChance: number; weaponHandling: number; ammoReserves: number; weaponRange: number; elementalDuration: number }`
  - `playerStats(attributes: Readonly<Record<Attribute, number>>, stats: GameStats, track: AssumptionTracker): PlayerStats`
  - `blessedAimChance(base: number, effects: readonly ActiveEffect[]): number` u `hit.ts`, gdje je `base` osnovna šansa prije beadova.
  - `HitInput` dobiva `blessedChance: number`: konačnu šansu Blessed Aima, koju računa `evaluate.ts`. `expectedHit` je koristi umjesto vlastitog izračuna.

**Pravila:**

- **Izračun stata:**
  - `x = Σ weights[a] · max(0, konačan atribut)`
  - normalizirani stat = `min + (max − min) · evalCurve(curve, x)`
  - ostali = `clamp(evalCurve(curve, x), min, max)`
  - `blessedAimChance` = `evalCurve(blessedAimChance.curve, blessedAim)`, svedeno na `[0, 1]`
- **A-ATTR-INPUT** (nova, `assumed`, vrijednost `null`, nepromjenjiva): bilježi se kad je barem jedan atribut > 0.
- **A-BLESSED:**
  - Vrijednost postaje `null`, s `adjustable: true` i rasponom `[0, 1]`.
  - `display`: „from Faith and Arsenal“.
  - Override (`track.optional("A-BLESSED")`) zamjenjuje izračunatu osnovnu šansu.
  - `rationale`: krivulje `PlayerStatData` i `BlessedAimChanceCurve`, test G4.
- **`evaluate.ts`:** računa `playerStats` jednom po buildu, iz `build.attributes`. Šansa Blessed Aima = `blessedAimChance(override ?? stats.blessedAimChance, effects)`.
- **A-UPTO** prelazi u `game-files`.
  - `rationale`: krivulje Fallen Preyer beadova ravne su iznad 100, a Bead of Cain se točno poklapa (`stats-report.md` §6).
  - Wiki `source` se uklanja ako ga ima.

- [ ] **Step 1: Write the failing test**

  `stats.test.ts`, s pravim podacima. Očekivanja su iz `stats-report.md` §7 i zaokružena su, pa tolerancija ide na 2 decimale.

```ts
const at = (over: Partial<Record<Attribute, number>>) => playerStats({ ...DEFAULT_ATTRIBUTES, ...over }, gameData.game.stats, tracker());
it("follows the Blessed Aim curve", () => {
  expect(at({ Faith: 10, Arsenal: 10 }).blessedAimChance).toBeCloseTo(0, 2);
  expect(at({ Faith: 30, Arsenal: 30 }).blessedAimChance).toBeCloseTo(0.172, 2);
  expect(at({ Faith: 100, Arsenal: 100 }).blessedAimChance).toBeCloseTo(0.35, 2);
});
it("derives the other stats", () => {
  expect(at({ Witchery: 30 }).elementalDuration).toBeCloseTo(1.299, 2);
  expect(at({ Arsenal: 30, Blood: 30 }).weaponHandling).toBeCloseTo(0.6, 2);
  expect(at({ Arsenal: 50, Mind: 50 }).ammoReserves).toBeCloseTo(0.7, 2);
  expect(at({ Arsenal: 25 }).weaponRange).toBeCloseTo(0.52, 2);
});
it("stays in range for bad attributes", () => {
  const s = at({ Faith: Number.NaN, Arsenal: -5, Witchery: 1000 });
  expect(s.blessedAimChance).toBe(0); expect(s.elementalDuration).toBeCloseTo(1.5, 9);
  for (const v of Object.values(s)) expect(Number.isFinite(v)).toBe(true);
});
it("lists A-ATTR-INPUT only when an attribute is set", () => {
  const t = tracker(); playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, t); expect(t.list().map((u) => u.id)).not.toContain("A-ATTR-INPUT");
});
```

  U `evaluate.test.ts` dodaj test: Faith 30 i Arsenal 30 podižu Main DPS iznad praznog builda. Uz override `A-BLESSED` = 0, DPS je jednak praznom buildu.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine/stats.test.ts src/engine/evaluate.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `stats.ts`, change `blessedAimChance`, wire `evaluate.ts`, and update the registry and its defaults test**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS. Golden DPS se ne mijenja, jer prazan build ima atribute 0 i šansu 0.

- [ ] **Step 5: Commit**

```bash
git add src/engine src/data
git commit -m "feat: compute Blessed Aim and player stats from attributes"
```

---

### Task 8: Brojke oružja po razini

**Files:**
- Create: `src/engine/weaponStats.ts`, `src/engine/weaponStats.test.ts`
- Modify: `src/data/schema.ts` (`WeaponOverrideSchema` dobiva `noCrit: z.boolean().optional()`)
- Modify: `src/data/0.9.6/curated/weapon-overrides.json`, `src/data/0.9.6/curated/assumptions.json`, `src/data/index.test.ts`

**Interfaces:**
- Consumes: `PlayerStats` (Task 7), `GameWeapon` i `GameValues` (Task 5), `ActiveEffect` i `appliesTo` (`resolve.ts`), `classUptime`.
- Produces:
  - `type WeaponStats`:
    - `damage`, `damageCurve: GameCurve | null`, `rateOfFire`
    - `clipSize`, `maxAmmo`, `reserves`
    - `reloadSeconds`: puni reload, ili jedan metak za shell oružja
    - `autoReloadDelay`
    - `csm`, `cdm`, `noCrit`, `pellets`
    - `rangeM: { hip; aimed }`
    - `falloff: { rangeM; value; cutoffM } | null`
    - `shellReload: GameWeapon["shellReload"]`
    - `refill: { delay; minPerSecond; maxPerSecond; rampSeconds; easePower } | null`
    - `burst: { size; delayS } | null`
  - `weaponStats(input: { weapon: Weapon; game: GameWeapon | undefined; override: WeaponOverride | null; mysterium: Mysterium; role: Role; effects: readonly ActiveEffect[]; stats: PlayerStats; values: GameValues; track: AssumptionTracker }): WeaponStats`
  - `valueAt(lo: number, hi: number, index: number, strongIsLow: boolean): number`, izvezeno radi testa

**Pravila (spec §6.2):**

- **Redak razine:** `tiers[min(mysterium, tiers.length − 1)]`.
- **A-TIER-INDEX:** točka u rasponu = `valueAt`, gdje je ocjena 0 slabiji kraj:
  - šteta i domet: `min + (max − min) · idx/100`
  - razmak pucnjeva i reload: `max − (max − min) · idx/100`

  Bilježi se samo kad je `min ≠ max`.
- **A-CLAMP:** `clamp(v, c.min, c.max ?? +∞)`. Bilježi se samo kad granica promijeni vrijednost.
- **Brzina paljbe:**
  - `r0 = 1000 / clamp(TBS)`
  - burst: `size / (size · clamp(TBS)/1000 + delayS)`
  - `rateOfFire = r0 · max(0, 1 + Σ rateOfFire)`. Hookovi se množe uptimeom; granica je prije množitelja.
- **Šteta:**
  - `clamp(valueAt(damage, idx.damage))`
  - Tempest (ključevi `weapon.<slug>.rampSeconds` i `.rampMaxMultiplier` postoje): prosjek `(1/N) Σ_{k=0}^{N−1} (1 + (m − 1) · min(1, k / (rateOfFire · rampSeconds)))` po spremniku `N = clipSize`
  - Whisper: `damageCurve` = `weapon.whisper.damageByDistance`, a `damage` = njena vrijednost na 0 m
- **Spremnik i municija** (A-MAXAMMO, nova):
  - `clipSize = max(1, round(tier.clipSize · max(0, 1 + Σ magSize)))`
  - `maxAmmo = game.maxAmmo · max(0, 1 + Σ totalAmmo) + stats.ammoReserves · statModifiers.maxAmmo`
  - `reserves = max(0, maxAmmo − clipSize) · max(0, 1 + Σ ammoReserves)`
- **Reload:**
  - `clamp((valueAt(reloadTimeMs, idx.reload) + stats.weaponHandling · statModifiers.reloadTimeMs) · max(0, 1 + Σ reloadTime)) / 1000`
  - A-HANDLING se bilježi kad je `weaponHandling > 0`
  - `autoReloadDelay = game.autoReloadDelayS`
- **Domet:**
  - `hip = clamp(valueAt(baseRangeM, idx.range) + stats.weaponRange · statModifiers.rangeM)`
  - `aimed = hip · opticsMultiplier`
  - `falloff = { rangeM: valueAt(falloffRangeM, idx.range), value: falloffValue, cutoffM: cutoffRangeM.min }`
- **Ostalo:**
  - `noCrit = override?.noCrit ?? false`
  - A-PELLETS se bilježi kad je `pellets > 1`
  - `refill` iz ključeva `weapon.<slug>.refill*` kad postoje, inače `null`
- **Bez `GameWeapon`** (wiki):
  - `damage = override?.damage ?? weapon.damage`
  - `rateOfFire = weapon.rateOfFire · (1 + Σ)`
  - `clipSize` iz `magSize`
  - `maxAmmo = magSize + ammoReserves` (uz iste hookove)
  - `reloadSeconds = weapon.reloadSpeed · (1 + Σ)`
  - `csm = max(0, (critDamagePct − 100) / 20)`, `cdm = 1`
  - `rangeM = { hip: hipfireRange ?? 0, aimed: adsRange ?? hipfireRange ?? 0 }`
  - `falloff = null`
  - shell reload se ne modelira
- **Registar:**
  - A-ROF prelazi u `game-files`, `display` „1000 ÷ time between shots“
  - A-HANDLING: `display` „Weapon Handling × the weapon's reload modifier“, `assumed`
  - nove pretpostavke (`assumed`, `null`): A-TIER-INDEX, A-CLAMP, A-PELLETS, A-MAXAMMO; tekstovi prema spec §6.11
- **`weapon-overrides.json`:**
  - Tempest gubi `damage`. Bilješka: „Hip fire ramps from ×1 to ×2 over 3 s of firing; the average over a magazine is computed. The aimed shot is not counted.“
  - Whisper dobiva `noCrit: true`, `approximate: false` i bilješku „Radial damage by distance (220 up to 5 m, 50 from 11 m); it cannot crit.“
  - Martyr: „Hip fire is counted; aimed nails (×2 damage when powered) are not.“
  - Judgment: „Charged shots (Mysterium II, up to ×1.8 after 0.7 s) are not counted; uncharged fire uses the generic model.“
  - Hypnosis dobiva novi zapis s `approximate: false` i bilješkom „Perfect shots after a 1.3 s charge (Mysterium) are not counted.“
  - Test „hold Tempest's average hip-fire damage“ mijenja se u test da Tempest više nema `damage`, a Whisper ima `noCrit`.

- [ ] **Step 1: Write the failing test**

  `weaponStats.test.ts`, s pravim podacima:

```ts
const ws = (slug: string, over: Partial<Parameters<typeof weaponStats>[0]> = {}) => {
  const weapon = gameData.weapons.find((w) => w.slug === slug)!;
  return weaponStats({ weapon, game: gameData.game.weapons.find((w) => w.slug === slug), override: null, mysterium: 0, role: "main", effects: [], stats: playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(), ...over });
};
const handling = (h: number) => ({ ...playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), weaponHandling: h });
it("picks Hangfire's fire rate by Mysterium", () =>
  expect(([0, 1, 2, 3] as const).map((m) => +ws("hangfire", { mysterium: m }).rateOfFire.toFixed(3))).toEqual([1.818, 2.222, 2, 2.222]));
it("applies the clamps", () => {
  expect(ws("tribunal").rateOfFire).toBeCloseTo(1000 / 600, 9);
  expect(ws("striga").reloadSeconds).toBeCloseTo(3, 9);
});
it("shortens reload with Weapon Handling down to the clamp", () => {
  expect(ws("angelus", { stats: handling(1) }).reloadSeconds).toBeCloseTo(2, 9);
  const fastReload = activeEffect({ type: "reloadTime", value: -0.6 });
  expect(ws("midas", { stats: handling(0.5), effects: [{ ...fastReload, value: -0.6 }] }).reloadSeconds).toBeCloseTo(1.5, 9);
});
it("keeps total ammo with Large Magazine", () => {
  const s = ws("angelus", { effects: [{ ...activeEffect({ type: "magSize", value: 0.75 }), value: 0.75 }] });
  expect(s.clipSize).toBe(123); expect(s.clipSize + s.reserves).toBe(490);
});
it("averages Tempest's ramp over a magazine", () => expect(ws("tempest").damage).toBeCloseTo(13 * 1.6125, 9));
it("uses aimed range and falloff", () => expect(ws("all-seeing-eye")).toMatchObject({ rangeM: { hip: 17, aimed: 17 * 1.8 }, falloff: { rangeM: 6, value: 0.05 } }));
it("falls back to wiki numbers without game data", () => {
  const s = ws("all-seeing-eye", { weapon: testWeapon(), game: undefined });
  expect(s).toMatchObject({ damage: 10, rateOfFire: 10, clipSize: 20, maxAmmo: 120, reloadSeconds: 2, csm: 2.5, falloff: null });
});
```

  `ws` za Whisper s `override` iz podataka daje `noCrit: true` i `damage` 220.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run src/engine/weaponStats.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `weaponStats.ts` and update the override schema, overrides, registry and data tests**

  `weaponStats` se u ovom tasku još ne poziva iz `evaluate.ts` (Task 9).

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine src/data
git commit -m "feat: compute weapon numbers from the game files by Mysterium tier"
```

---

### Task 9: Ciklus paljbe

**Files:**
- Modify: `src/engine/cycle.ts`, `src/engine/cycle.test.ts`
- Modify: `src/engine/evaluate.ts`, `src/engine/golden.test.ts`
- Modify: `src/data/0.9.6/curated/assumptions.json`, `src/data/index.test.ts`

**Interfaces:**
- Consumes: `WeaponStats` (Task 8).
- Produces:
  - `fireCycle(ws: WeaponStats, role: Role, effects: readonly ActiveEffect[], track: AssumptionTracker): CycleResult`
    - `CycleResult` zadržava sva polja iz faze 2.
    - `reloadSeconds` je vrijeme od praznog spremnika do sljedećeg pucnja.
  - `shellReloadSeconds(ws: WeaponStats, clipSize: number): number`
  - `refillSeconds(refill: NonNullable<WeaponStats["refill"]>, rounds: number): number`
  - `isShellReload` se uklanja. Shell reload je `ws.shellReload !== null`.

**Pravila (spec §6.7):**

- **A-SHELL:**
  - `rate = oneShell.lengthS / ws.reloadSeconds`
  - Broj ponavljanja: `one` = 1, `clipMinusTwo` = `max(0, N − 2)`, `clipMinusOne` = `max(0, N − 1)`, gdje je `N = clipSize`.
  - Svako ponavljanje koraka koji nije zadnji u lancu traje `sequenceEndS ?? lengthS`. Zadnji korak traje `lengthS`.
  - Zbroj se dijeli s `rate`.
- **A-KOSCHEI:**
  - Brzina punjenja je `r(t) = min + (max − min) · min(1, t / ramp)^p`.
  - Do `ramp` se napuni `min · ramp + (max − min) · ramp / (p + 1)`.
  - Ako je `rounds` veće od toga, vrijeme je `ramp + (rounds − napunjeno) / max`. Inače se `t` traži bisekcijom (60 koraka) na `∫r`.
  - Rezultat je `delay + t`.
- **A-RELOAD:** `reloadSeconds = (shell ? shellReloadSeconds : refill ? refillSeconds(refill, clipSize) : ws.reloadSeconds) + (refill ? 0 : ws.autoReloadDelay)`. Hookovi `reloadFree` množe ga kao u fazi 2.
- **Ostalo iz faze 2:**
  - `shotsPerMag` (ammo save do 0,9) i `finalBulletBonus` ostaju.
  - `totalShots = (clipSize + reserves) / (1 − save)`
  - `magazines = (clipSize + reserves) / clipSize`
- **Registar:**
  - A-SHELL: `assumed`, `display` „montage chain at the per-shell reload time“, `rationale` `weapon-timing-report.md` §3.3, test G3. Wiki `source` se uklanja.
  - A-RELOAD: `display` „reload time + automatic reload delay“, test G21.
  - A-KOSCHEI je nova, test G11.
- **`evaluate.ts`:**
  - Računa `weaponStats` za svako oružje.
  - Predaje ga `fireCycle`-u.
  - Osnovna šteta pogotka je `ws.damage`.
- **Golden DPS** se preračunava s brojkama iz igre:
  - All-Seeing Eye: reload 4 + 0,25 s
  - Angelus: 1000/120 metaka u sekundi
  - Echo: shell lanac i 1000/560 metaka u sekundi
  - Tempest: prosjek rasta štete
  - Vulture: bez promjene

  Izrazi u testu pišu se kao izračun, npr. `(6 * 38 * 1.136) / (6 / 1 + 4.25)`.

- [ ] **Step 1: Write the failing tests**

  `cycle.test.ts`:

```ts
it("chains Echo's shell montages", () => expect(shellReloadSeconds(echoStats, 6)).toBeCloseTo(7.44, 1));
it("never counts negative shells", () => {
  const t = shellReloadSeconds(echoStats, 1); expect(Number.isFinite(t) && t > 0).toBe(true);
  expect(shellReloadSeconds(echoStats, 11)).toBeGreaterThan(shellReloadSeconds(echoStats, 6));
});
it("refills Koschei from empty", () => {
  expect(refillSeconds(koscheiStats.refill!, 36)).toBeCloseTo(4.2, 2);
  expect(refillSeconds(koscheiStats.refill!, 63)).toBeGreaterThan(refillSeconds(koscheiStats.refill!, 36));
});
it("adds the automatic reload delay", () => expect(fireCycle(aseStats, "main", [], tracker()).reloadSeconds).toBeCloseTo(4.25, 9));
```

  `echoStats`, `koscheiStats` i `aseStats` dolaze iz `weaponStats` s pravim podacima, kao u Tasku 8.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine/cycle.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement the cycle, wire `evaluate.ts`, update the registry and the golden tests**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine src/data
git commit -m "feat: time shell reloads, Koschei's refill and automatic reloads from the game files"
```

---

### Task 10: Mete, sekcije i varijante

**Files:**
- Modify: `src/engine/target.ts`, `src/engine/target.test.ts`, `src/engine/ttk.ts`, `src/engine/ttk.test.ts`
- Modify: `src/engine/hit.ts` (samo uvjet za `eliteAscended`), `src/engine/evaluate.ts`
- Modify: `src/data/0.9.6/curated/assumptions.json`, `src/data/index.test.ts`

**Interfaces:**
- Consumes: `GameEnemy` (Task 5).
- Produces:
  - `type WeakSpot = { base: number; crit: number }`
  - `STANDARD_WEAK_SPOT: WeakSpot = { base: 1, crit: 1.2 }`
  - `Target` dobiva:
    - `type: EnemyType`
    - `weakSpot: WeakSpot`
    - `durationRow: "normal" | "major" | "boss"`
    - `eliteAndAscended: boolean`
    - `eliteOrAscended` se uklanja
  - `weakSpotOf(sections: readonly GameSection[]): WeakSpot`
  - `bossTarget()` i `crowdTarget(scenario, track)` zadržavaju potpise
  - `enemyTarget(slug, variant, data, track, warnings)` zadržava potpis

**Pravila (spec §6.5, §6.9):**

- **`weakSpotOf`:** bira sekciju s `critical`:
  1. zadanu (`isDefault`), bez obzira na `enabled`
  2. ako je nema, onu s najvećim `crit`
  3. ako nema nijedne, `STANDARD_WEAK_SPOT`

  Vraća `{ base, crit }`.
- **Tip:**
  - iz `GameEnemy.type`
  - bez podataka iz igre iz wiki ranka (odluka plana 8)
- **Powerful:** `type ∈ {Miniboss, Boss, Whispered}`. Varijante se ne računaju, pa se `variantPowerful` uklanja.
- **`durationRow`:** Minor → `normal`, Major → `major`, a Miniboss, Boss i Whispered → `boss`.
- **Crowd:** Minor, `STANDARD_WEAK_SPOT`, `normal`, nije powerful.
- **Boss:** Boss, `STANDARD_WEAK_SPOT`, `boss`, powerful.
- **Konkretan neprijatelj:**
  - `health` i otpornosti iz igre, ako postoje.
  - Otpornosti:
    - `physical/fire/earth/water/air = (resistances.global + element) · 100`
    - `burn/freeze/shock/decay/stagger = (statusResistances.global + Fire/Water/Air/Earth/Physical) · 100`
  - Bez podataka iz igre: wiki.
- **A-VARIANT:** `variantHealthMultiplier` daje 2 za Elite i Ascended, a 3 za oboje.
- **Hookovi `eliteAscended`** vrijede samo kad je `target.eliteAndAscended` (Cleansing Fire, spec §6.9). To je jedina promjena u `hit.ts` u ovom tasku.
- **Registar:**
  - A-POWERFUL: `value` `null`, nepromjenjiva, `display` „Miniboss and Boss types“, `rationale` Cainov `AllowedModifiers` i lore tablica, test G20.
  - A-VARIANT: `display` „×2 each, ×3 together“, test G8.
  - A-WEAKSPOT: `explanation` dobiva „on the enemy's main weak spot“.
  - A-RES prelazi u `game-files`.
    - `rationale`: metak je fizička šteta, osim Tempesta (Air).
    - Prikazana otpornost je zbroj globalne i elementalne.
  - A-GNOSIS-HP: `rationale` dobiva „No health scaling field, curve or effect in the export“.
- **`evaluate.ts`:** prima nove mete bez druge promjene. Crit sa sekcijama dolazi u Tasku 12.

- [ ] **Step 1: Write the failing tests**

```ts
const t = (slug: string, v: Variant = "normal") => enemyTarget(slug, v, gameData, tracker(), [])!;
it("reads weak spots", () => {
  expect(t("husk").weakSpot).toEqual({ base: 1, crit: 1.2 });
  expect(t("holy-sister").weakSpot).toEqual({ base: 1, crit: 1.5 });
  expect(t("executioner").weakSpot.crit).toBe(1);
  expect(weakSpotOf([])).toEqual(STANDARD_WEAK_SPOT);
});
it("counts Miniboss, Boss and Whispered as powerful", () =>
  expect(["stone-golem", "anointer", "dimacher", "prophet-of-the-whispering-god", "warden"].map((s) => t(s).powerful)).toEqual([false, true, true, true, false]));
it("maps types to duration rows", () => expect([t("husk"), t("grenadier"), t("anointer")].map((x) => x.durationRow)).toEqual(["normal", "major", "boss"]));
it("multiplies variant health", () => expect((["elite", "ascended", "eliteAscended"] as const).map((v) => variantHealthMultiplier(v, tracker()))).toEqual([2, 2, 3]));
it("falls back to wiki data", () => {
  const data = { ...gameData, game: { ...gameData.game, enemies: [] } };
  expect(enemyTarget("anointer", "normal", data, tracker(), [])).toMatchObject({ type: "Miniboss", weakSpot: STANDARD_WEAK_SPOT, powerful: true });
});
```

  U `hit.test.ts` dodaj test: hook `eliteAscended` vrijedi uz varijantu `eliteAscended`, a ne vrijedi uz samu `elite`.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine/target.test.ts src/engine/ttk.test.ts src/engine/hit.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement the targets, the variant multiplier and the Cleansing Fire condition, and update the registry**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine src/data
git commit -m "feat: read enemy types, weak spots and resistances from the game files"
```

---

### Task 11: Statusi po rangu i faktor trajanja

**Files:**
- Modify: `src/engine/status.ts`, `src/engine/status.test.ts`, `src/engine/golden.test.ts`
- Modify: `src/data/schema.ts`:
  - `statusDuration` dobiva `mode: z.enum(["relative", "flat", "separate"]).default("relative")`
  - novi efekt `weaponStatusPower` s `value` i `uptime` (zadano `always`)
  - `ElementsSchema` gubi `freeze` i `stun`
- Modify: `src/data/0.9.6/curated/effects.json`, `src/data/0.9.6/curated/elements.json`, `src/data/0.9.6/curated/assumptions.json`, `src/data/index.test.ts`
- Modify: `src/features/math/MathPage.tsx` (samo dva mjesta koja čitaju `elements.freeze` i `elements.stun`; čitaju `gameData.game.statuses`)

**Interfaces:**
- Consumes: `Target.durationRow` (Task 10), `PlayerStats.elementalDuration` (Task 7), `GameStatuses`.
- Produces:
  - `StatusInput` dobiva `gameStatuses: GameStatuses` i `elementalDuration: number`
  - `durationFactor(effects: readonly ActiveEffect[], elementalDuration: number, resistance: number | undefined): number`
  - `rankDurationRatio(status: StatusKey, row: Target["durationRow"], gameStatuses: GameStatuses): number`
  - `hitStatusFactor(s: StatusState, elements: Elements, gameStatuses: GameStatuses): number`
    - formula je ista kao u fazi 2, ali Freeze i Stun dolaze iz `gameStatuses`
    - Task 12 ga mijenja tako da vraća samo dio za Burn
  - `decayTickDamage(s, elements, gameStatuses, earthResistance)` i `decayDps(s, elements, gameStatuses, earthResistance, track)` dobivaju `gameStatuses` kao treći parametar

**Pravila (spec §6.8):**

- **`durationFactor`:** `max(0, ED · (1 + Σ relative) + Σ flat) · max(0, 1 + Σ separate) · max(0, 1 − res/100)`.
  - `effects.json` dobiva modove:
    - Elemental Duration Bead I: `relative`
    - Acute Ailment Bead: `flat`
    - Lasting Element: `separate`
  - Pokrivenost je `coverage(u0, rankDurationRatio · durationFactor)`.
- **`rankDurationRatio`:** `durations[row][s] / durations.normal[s]`, a 1 kad je bilo koji od njih `null`.
- **A-DURATION** (nova, `assumed`, test G9) bilježi se kad postoji izvor statusa.
- **`weaponStatusPower`:**
  - Magnituda izvora s `source.kind === "weapon"` množi se s `1 + Σ value · classUptime(uptime)`.
  - Barachiel dobiva efekt `{ "type": "weaponStatusPower", "value": {"game": "bead.bead-of-barachiel.weaponStatusPower"}, "uptime": "low" }`.
- **Freeze i Stun:** multiplikatori su `game.statuses.freeze.damageTakenMultiplier − 1` i `stun.damageTakenMultiplier − 1`. Iz `elements.json` se brišu `freeze` i `stun`.
- **Decay:** `decayTickDamage` više ne množi Stunom (odluka plana 10).
- **A-T-POWER:**
  - vrijednost 1, `display` „×1 (enemies' statuses only)“
  - `rationale`: `TormentAbility_Base_01_04` → `ProcessStatusDamages` uspoređuje izvor s igračem, test G7
  - raspon `[1, 5]` ostaje
- **A-DECAY-TICK:** `rationale` dobiva „The enemy's tick interval is not 1 s (the player's component overrides it); its value is in native code.“
- **Golden vrijednosti s wikija** (Burn 25 / 31,25 / 50 / 56,25 %, Decay s Burnom 28,125, Fatum 75 / 37,5 %) moraju ostati iste.

- [ ] **Step 1: Write the failing tests**

```ts
it("scales duration with Witchery and adds Acute flat", () => {
  expect(durationFactor([acute, durBead], 1, undefined)).toBeCloseTo(0.55, 12);
  expect(durationFactor([acute], 1.299, undefined)).toBeCloseTo(0.599, 12);
  expect(durationFactor([acute], 0.5, undefined)).toBe(0);
});
it("shortens Freeze on bosses and lengthens Decay", () => {
  expect(rankDurationRatio("freeze", "boss", gameData.game.statuses)).toBeCloseTo(0.25, 12);
  expect(rankDurationRatio("decay", "boss", gameData.game.statuses)).toBe(3);
  expect(rankDurationRatio("burn", "major", gameData.game.statuses)).toBe(1);
});
it("does not boost Decay ticks with Stun", () =>
  expect(decayTickDamage({ ...state([always({ status: "decay", tick: 10 })]), stunUptime: 1 }, gameData.elements, gameData.game.statuses, undefined)).toBe(10));
it("boosts weapon statuses with Barachiel's status power", () => {
  const burn = { ...always({ status: "burn" }), source: { kind: "weapon" as const, slug: "test" } };
  const power = activeEffect({ type: "weaponStatusPower", value: 0.25 });
  expect(state([burn, power]).burn.expected).toBeCloseTo(0.3125, 12);
  expect(state([always({ status: "burn" }), power]).burn.expected).toBeCloseTo(0.25, 12);
});
```

  - `acute` i `durBead` su `activeEffect` sa `statusDuration` u modovima `flat` (−0,7) i `relative` (0,25).
  - `state` i `always` su lokalni helperi kao u `golden.test.ts`. `state` poziva `computeStatuses` s `bossTarget()`, `gameStatuses` iz podataka i `elementalDuration` 1.
  - `always` daje efekt izvora vrste `bead`.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine/status.test.ts src/engine/golden.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement the status changes and update the schema, curated data, registry, tests and the two MathPage reads**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine src/data src/features/math/MathPage.tsx
git commit -m "feat: scale status coverage by enemy rank, Witchery and duration effects"
```

---

### Task 12: Stupnjevi štete i crit po sekciji

**Files:**
- Modify: `src/data/schema.ts` (`DamageCategorySchema`)
- Modify: `src/data/0.9.6/curated/effects.json`, `src/data/index.test.ts`
- Modify: `src/engine/hit.ts`, `src/engine/hit.test.ts`, `src/engine/evaluate.ts`, `src/engine/golden.test.ts`
- Modify: `src/data/0.9.6/curated/assumptions.json`

**Interfaces:**
- Consumes: `WeaponStats` (Task 8), `Target.weakSpot` (Task 10), `StatusState` (Task 11).
- Produces:
  - `DamageCategorySchema`: `"baseDamage" | "baseDamageCurrent" | "weaponPower" | "crit" | "nonCrit" | "powerful" | "eliteAscended" | "burning" | "frozen" | "elemental"`. Kategorija `weapon` nestaje.
  - `HitInput` dobiva `ws: WeaponStats` i `gameStatuses: GameStatuses`, a gubi `weapon` i `baseDamage`. `role`, `effects`, `statuses: StatusState` i `blessedChance` ostaju.
  - `hitStatusFactor(s, elements, gameStatuses)` vraća samo dio za Burn: `1 + burn.expected · (1 + (shockBurnWeapon − 1) · u_shock)`. Freeze i Stun prelaze u `Q_t`.
  - `sectionMultiplier(spot: WeakSpot, csm: number): number` = `spot.base · (1 + (spot.crit − 1) · csm)`
  - `critMultiplier` se uklanja.

**Pravila (spec §6.4–6.5; formula je ista kao u specu):**

- **`B`** = `D · (1 + Σ baseDamage) · Π (1 + baseDamageCurrent_i) · (1 + Σ weaponPower)`. `D` je `ws.damage`; pad štete dodaje Task 13.
- **`P`** = `1 + Σ powerful`, kad je meta powerful.
- **Vrste pogotka:**
  - `w` = A-WEAKSPOT, `p` = šansa Blessed Aima
  - običan pogodak: `(1 − w)(1 − p)`, a 0 pod `critOnly`
  - weak spot: `w`, s `c_w = sectionMultiplier(target.weakSpot, ws.csm) · ws.cdm · (1 + Σ crit)`
  - Blessed Aim: `(1 − w) · p`, s `c_b = c_w · (1 + blessedBonus)`
  - pod `noCrits` ili `ws.noCrit` je `w = p = 0`
- **`Q_t`** = `1 + u_freeze · (freezeMult − 1) + u_stun · (stunMult − 1) + Σ elemental · u_any + Σ eliteAscended + [t = običan] · Σ nonCrit`. Freeze i Stun ulaze kao očekivanja iz `StatusState`, uz moć Tormenta.
- **`E_el`** = `hitStatusFactor(statuses)` (Burn s Shockom) · `(1 + Σ burning · u_burn) · (1 + Σ frozen · u_freeze)`.
- **Torment I:** `T_I = 1 + A-T-DMG`, kad je `rangedDamageUp` i A-T1-SCOPE ≥ 0,5.
- **Critical Burn:** kao u fazi 2. Na gorućoj meti svi pogoci kritično pogađaju zadanu sekciju: `w · c_w + (1 − w) · c_w · (1 + p · blessedBonus)`, uz `Q` za crit.
- **`HitBreakdown`:** umnožak mora točno dati `expected`.
  - `base = D`
  - `critFactor = Σ p_t · c_t`, gdje je `c` za običan pogodak 1
  - `statusFactor = E_el · (Σ p_t c_t Q_t / Σ p_t c_t)`; kad je zbroj 0, `E_el · Q_običan`
  - `bonusFactor = (B / D) · P · T_I`
  - `resistanceFactor` i `rangeFactor` su kao u fazi 2
- **Pretpostavke:**
  - A-CRIT se bilježi kad crit može nastati.
  - A-WEAKSPOT se bilježi kad se čita `w`.
  - A-STACK se bilježi kad djeluje bilo koji bonus štete ili Torment I.
- **`effects.json`** (prema `stats-report.md` §8):
  - **`baseDamage`:**
    - Mysteria: all-seeing-eye, cricket, fatum, frostbite, hunger, psychopomp
    - arcana: firepower-boost, range-sacrifice, full-of-magic, reload-slide, fertilizer, full-health-firepower
  - **`baseDamageCurrent`:** health-sacrifice, empty-of-magic, elemental-firepower, revenge
  - **`weaponPower`:** bead-of-barachiel, power-drain, dulled-primary, dulled-secondary, dulled-demonic
- **Registar:**
  - A-CRIT: `assumed`, `display` „base × (1 + (weak spot − 1) × weapon factor)“, `rationale` sekcije i wiki 38 → 51, test G1. Wiki `source` ostaje kao dokaz primjera.
  - A-STACK: `display` „game stages; Freeze and Stun add up“, test G5.
  - A-T-DMG: 0,5, `display` „×1.5“, `game-files`.
  - A-T1-SCOPE: `rationale` dobiva „`TormentAbility_10` reads the player's weapon damage categories and is granted to the player.“
- **Testovi u `index.test.ts`** koji koriste kategoriju `weapon` prelaze na `baseDamage`.
- **Golden DPS za Crowd** ostaje isti kao nakon Taska 9, jer standardni weak spot daje wiki crit %.

- [ ] **Step 1: Write the failing tests**

```ts
it("uses the enemy's weak spot", () => {
  expect(sectionMultiplier({ base: 1, crit: 1.5 }, 1.7)).toBeCloseTo(1.85, 12);
  expect(sectionMultiplier({ base: 1, crit: 1 }, 1.7)).toBe(1);
  expect(sectionMultiplier(STANDARD_WEAK_SPOT, 1.7)).toBeCloseTo(1.34, 12);
});
it("adds Freeze and Stun in one stage", () => expect(hit({ statuses: frozenAndStunned }).statusFactor).toBeCloseTo(2.5, 12));
it("compounds current-value bonuses and adds base-value ones", () =>
  expect(hit({ effects: [bonus("baseDamage", 0.1), bonus("baseDamage", 0.2), bonus("baseDamageCurrent", 0.2), bonus("baseDamageCurrent", 0.25)] }).bonusFactor)
    .toBeCloseTo(1.3 * 1.2 * 1.25, 12));
it("multiplies Torment I as its own stage", () => expect(hit({ keys: ["rangedDamageUp"] }).bonusFactor).toBeCloseTo(1.5, 12));
it("never crits with a no-crit weapon", () => expect(hit({ ws: { ...aseStats, noCrit: true } }).critFactor).toBe(1));
it("multiplies the breakdown into the expected hit", () => {
  const h = hit({ effects: [bonus("powerful", 0.25)], target: bossTarget() });
  expect(h.base * h.critFactor * h.bonusFactor * h.resistanceFactor * h.rangeFactor * h.statusFactor).toBeCloseTo(h.expected, 12);
});
```

  - `hit(over)` je lokalni helper oko `expectedHit`, s pravim podacima za All-Seeing Eye i Crowdom.
  - `bonus(cat, v)` je `activeEffect({ type: "damage", category: cat, value: v })`.
  - `frozenAndStunned` je `StatusState` s uptimeom Freezea i Stuna 1, bez Burna.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine/hit.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement the stages and the crit, migrate the categories in the schema and `effects.json`, and update the registry and the tests**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine src/data
git commit -m "feat: combine damage in the game's stages and crit on each enemy's weak spot"
```

---

### Task 13: Udaljenost, pad štete, Tormenti III i IV i rezultat

**Files:**
- Create: `src/engine/distance.ts`, `src/engine/distance.test.ts`
- Modify: `src/engine/types.ts`, `src/engine/defaults.ts`, `src/engine/hit.ts`, `src/engine/resolve.ts`, `src/engine/evaluate.ts`, `src/engine/index.ts`
- Modify: `src/engine/evaluate.test.ts`, `src/engine/golden.test.ts`, `src/engine/resolve.test.ts`
- Modify: `src/data/0.9.6/curated/assumptions.json`, `src/data/index.test.ts`

**Interfaces:**
- Consumes: `WeaponStats`, `evalCurve`, `GameTorments`.
- Produces:
  - u `types.ts`:
    - `Scenario.distance: number | null`, s `DEFAULT_SCENARIO.distance = null`
    - `WeaponResult.rangeM: { hip: number; aimed: number }` i `WeaponResult.distance: number | null`
    - `HitBreakdown.falloffFactor: number`
    - `WarningCode` dobiva `"incompatibleAlphaModifiers"`
  - u `distance.ts`:
    - `evaluationDistance(distance: number | null, keys: ReadonlySet<TormentModifierKey>, rangeRuleM: number): number | null`
    - `falloffFactor(d: number | null, ws: WeaponStats, track: AssumptionTracker): number`
    - `damageAt(ws: WeaponStats, d: number | null): number`
    - `tormentRangeFactor(d: number | null, keys: ReadonlySet<TormentModifierKey>, rangeRuleM: number, track: AssumptionTracker): number`
  - `neutralWeaponStats(data: GameData, slug: string): WeaponStats | null`, izvezeno iz `evaluate.ts` i `index.ts` za Library. Računa se s Mysteriumom 0, praznim buildom i zadanim scenarijem.

**Pravila (spec §6.6):**

- **`evaluationDistance`:**
  - nekonačna ili negativna udaljenost daje `null`
  - uz `rangeRuleFar` i `null` vraća `rangeRuleM`
  - inače vraća `distance`
- **`falloffFactor`:**
  - `null` ili `ws.falloff === null` → 1, bez bilježenja
  - inače `R = ws.rangeM.aimed` (A-ADS-RANGE, nova) i `F = falloff.rangeM`, uz A-FALLOFF:
    - `d ≤ R` → 1
    - `d ≥ cutoffM` → 0
    - `d ≥ R + F` → `value`
    - između → `1 − (1 − value) · (d − R) / F`
    - kad je `F = 0`, skok na `value`
- **`damageAt`:**
  - s `damageCurve`: `evalCurve(curve, d ?? 0)`
  - inače `ws.damage · falloffFactor`
  - `falloffFactor` u `HitBreakdown` je 1 kad postoji `damageCurve`
- **`tormentRangeFactor`:**
  - `rangeRuleClose` i `d !== null && d > rangeRuleM` → A-T-RANGE
  - `rangeRuleFar` i `d !== null && d < rangeRuleM` → A-T-RANGE
  - inače 1
  - `weapon.range` se više ne koristi
- **`resolveTormentKeys`:** uz Alpha izbor koji sadrži oba ključa jednog para iz `data.game.torments.exclusivePairs` dodaje upozorenje `incompatibleAlphaModifiers`. Ključevi ostaju.
- **`evaluate.ts`:** po oružju računa `d = evaluationDistance(scenario.distance, keys, game.torments.rangeRuleM)` i predaje ga `expectedHit`-u. U `WeaponResult` zapisuje `rangeM` i `distance: d`.
- **Registar:**
  - A-FALLOFF: `display` „linear drop to the weapon's floor“, `rationale` `BaseRange`, `FalloffRange` i `FalloffValue`, test G2
  - A-ADS-RANGE: nova, test G2
  - A-T-RANGE: `explanation` „Damage factor outside 18 m in Torment III and inside 18 m in Torment IV.“, test G6
  - A-T-HEALTH: vrijednost 2, `display` „×2 more, ×0.5 less“, `game-files`
  - A-ROSARY-SLOTS prelazi u `game-files`. `rationale`: `BeadSlotRequirements` u `BPDimensionPlayerCharacter` daje Gnosis 0, 1, 2, 3 i 5.
- **Golden testovi s `distance: null`** ostaju isti.

- [ ] **Step 1: Write the failing tests**

```ts
it("ignores invalid distances", () => expect([-1, Number.NaN, Infinity].map((d) => evaluationDistance(d, new Set(), 18))).toEqual([null, null, null]));
it("puts Torment IV at 18 m by default", () => expect(evaluationDistance(null, new Set(["rangeRuleFar"]), 18)).toBe(18));
it("drops damage linearly to the floor", () => {
  const ws = { ...aseStats, rangeM: { hip: 10, aimed: 10 }, falloff: { rangeM: 8, value: 0.1, cutoffM: 100 } };
  expect([5, 10, 14, 18, 50, 101].map((d) => falloffFactor(d, ws, tracker()))).toEqual([1, 1, 0.55, 0.1, 0.1, 0]);
});
it("gives Whisper its distance curve", () => expect(damageAt(whisperStats, null)).toBe(220));
it("penalises the wrong side of 18 m", () => {
  expect(tormentRangeFactor(20, new Set(["rangeRuleClose"]), 18, tracker())).toBe(0.5);
  expect(tormentRangeFactor(18, new Set(["rangeRuleFar"]), 18, tracker())).toBe(1);
  expect(tormentRangeFactor(null, new Set(["rangeRuleClose"]), 18, tracker())).toBe(1);
});
```

  - `aseStats` i `whisperStats` dobivaju se iz `weaponStats` s pravim podacima, kao u Tasku 8.
  - **`evaluate.test.ts`:**
    - pod Tormentom IV Echo ima `falloffFactor` < 1 i `distance` 18
    - Hailstorm ima `falloffFactor` 1, jer mu je nišanjeni domet 15 × 4,5 m
    - `WeaponResult.rangeM` za All-Seeing Eye je `{ hip: 17, aimed: 30.6 }`
    - `distance: 1000` daje konačan DPS ≥ 0
  - **`resolve.test.ts`:** Alpha s `healthUp` i `healthDown` daje `incompatibleAlphaModifiers`.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/engine`
  Expected: FAIL.

- [ ] **Step 3: Implement `distance.ts`, extend the types, defaults, hit, resolve and evaluate, export `neutralWeaponStats`, and update the registry**

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine src/data
git commit -m "feat: add distance, damage falloff and the 18 m Torment rule"
```

---

### Task 14: Stranica „How it's calculated“

**Files:**
- Modify: `src/features/math/MathPage.tsx`, `src/features/math/MathPage.test.tsx`, `src/features/math/MathPage.module.css` (samo ako treba tablica)

**Interfaces:**
- Consumes: `gameData.game` (Task 5), registar (Taskovi 7–13), `STANDARD_WEAK_SPOT` i `sectionMultiplier` (izvezeni iz `src/engine/index.ts`).

**Sadržaj (tekst na engleskom; brojke se čitaju iz podataka):**

- **Uvod:** „Numbers come from the game's files, from the Witchfire Wiki, or from an assumption listed below. The same build always gives the same result.“
- **„Damage per hit“:**
  - Formula: `E_hit = D × bonuses × crit × status × resistance × falloff × Torment`.
  - Popis stupnjeva iz spec §6.4, jedan red po stupnju.
  - Rečenica: bonusi u istom stupnju se zbrajaju, a stupnjevi se množe. Freeze i Stun dijele stupanj, pa daju ×2,5.
- **„Critical hits“:**
  - Formula: `weak spot = base × (1 + (multiplier − 1) × weapon factor)`.
  - Rečenica sa standardnim multiplikatorom (`STANDARD_WEAK_SPOT.crit`) i primjerom All-Seeing Eye ×1.34.
  - Rečenica da Blessed Aim crit pogađa glavni weak spot.
- **„Attributes“:** tablica statova (težine i raspon iz `gameData.game.stats`). Šansa Blessed Aima ide 0–35 %.
- **„Distance“:**
  - Pravilo zadane udaljenosti (svako oružje u svom dometu).
  - Formula pada štete.
  - Pravilo od 18 m za Tormente III i IV (`gameData.game.torments.rangeRuleM`).
- **„Fire cycle“:**
  - Formule iz faze 2.
  - Shell reload kao lanac animacija.
  - Koschei se sam puni.
  - Automatska odgoda reloada.
- **„Status effects“:**
  - Tablica trajanja po rangu (`gameData.game.statuses.durations`, „—“ za `null`).
  - Faktor trajanja.
  - Freeze i Stun iz igre. Stun ne pojačava Decay.
- **„Targets“:**
  - Tipovi.
  - „Powerful“ = Miniboss i Boss.
  - Varijante ×2 i ×3.
  - Cleansing Fire traži oboje.
  - Izvan izračuna: štitovi, lomljivi dijelovi, imunitet.
- **„Torments“:** ×1.5 (`rangedDamageMultiplier`), zdravlje ×2 i ×0.5 (iz koeficijenata), pojačanje statusa samo za neprijatelje (zadano).
- **Tablica pretpostavki** ostaje. Stupac „Status“ prikazuje i `game-files`.

- [ ] **Step 1: Write the failing test**

  U `MathPage.test.tsx` zamijeni zastarjela očekivanja.
  - Novi testovi:
    - postoje naslovi „Attributes“, „Distance“ i „Torments“
    - tablica trajanja ima redak Freeze s 8 / 3 / 2
    - tekst sadrži „×1.34“ i „18 m“
    - tablica pretpostavki sadrži A-ATTR-INPUT, A-MAXAMMO i A-ADS-RANGE
  - Postojeći test da sve pretpostavke iz registra imaju redak ostaje.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run src/features/math`
  Expected: FAIL.

- [ ] **Step 3: Rewrite the page sections**

- [ ] **Step 4: Run tests and a visual check**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS i uspješan build.

  Vizualna provjera, prema postupku iz `STATUS.md` („Vizualna provjera bez preglednika“):
  - Snimi `#/math` na `--window-size=1280,3200` i pročitaj PNG.
  - Ugasi samo taj server.

- [ ] **Step 5: Commit**

```bash
git add src/features/math src/engine/index.ts
git commit -m "feat: explain the game-file model on the math page"
```

---

### Task 15: Library, zaglavlje, footer i licenca podataka

**Files:**
- Modify: `src/features/library/WeaponTable.tsx`, `src/features/library/ItemCard.tsx`, `src/features/library/search.ts`, `src/features/library/LibraryPage.module.css`, `src/features/library/LibraryPage.test.tsx`
- Modify: `src/engine/mathStatus.ts` (`itemMathSource`), `src/engine/index.ts`
- Modify: `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/app/AppRoutes.test.tsx`
- Modify: `src/data/LICENSE-DATA.md`

**Interfaces:**
- Consumes: `neutralWeaponStats` (Task 13), `sectionMultiplier` i `STANDARD_WEAK_SPOT`, `gameData.game.enemies`.
- Produces: `itemMathSource(data: GameData, kind: ItemKind, slug: string): "game" | "wiki" | null`. Vraća `"game"` kad bilo koji efekt hooka ima `gameFields`.

**Pravila (spec §8):**

- **Tablica oružja** pokazuje vrijednosti iz `neutralWeaponStats`:
  - Damage
  - Crit %: `round(100 · sectionMultiplier(STANDARD_WEAK_SPOT, csm))`, a 100 za `noCrit`
  - Fire rate (2 decimale bez nula na kraju)
  - Reload (2 decimale)
  - Mag
  - Reserves
- **Stupac „Range“** pokazuje kategoriju, a ispod nje „full damage to 14.5 m“ (domet bez nišanjenja, jedna decimala bez nule na kraju).
- **Oznaka razlike:**
  - Brojka se označava kad se igra razlikuje od wikija:
    - cijeli brojevi: bilo kakva razlika
    - Fire rate i Reload: vrijednost zaokružena na 1 decimalu ≠ wiki
  - Oznaka je `<sup className={styles.sourceMark} title="Wiki: <wiki vrijednost>">*</sup>`, uz skriveni tekst „differs from the wiki, which lists <x>“.
  - Sortiranje koristi vrijednosti iz igre.
- **Bilješke ispod tablice:**
  - „Values from the game's files at Mysterium 0; * marks a value that differs from the wiki.“
  - „DPS: sustained damage per second at Mysterium 0 with no beads, spells or items, attributes at 0 and 40 % weak spot hits, against a Crowd within each weapon's full-damage range. ≈ marks an approximate fire mode.“ + link „How it's calculated“.
- **Kartica predmeta:** red „In math“ dobiva „ (game files)“ kad `itemMathSource` vrati `"game"`.
- **Kartica neprijatelja:**
  - red „Weak spot: Head ×1.2“; za više sekcija s `crit` > 1 „Weak spots: Head ×1.5 · Tail ×2“; uz `crit` 1 „Weak spot: Head, no bonus“
  - za powerful neprijatelja oznaka „Powerful“
  - bilješke izvedene iz sekcija, svaka u svom redu:
    - neka kritična sekcija ima `enabled: false` → „The weak spot changes during the fight.“
    - neka kritična sekcija ima `hitPoints` > 0 → „Breakable weak spots stop counting once broken.“
    - neka sekcija ima `blocksDamage` → „A shield or shell blocks hits.“
- **Zaglavlje:** `game v{CURRENT_GAME_VERSION} · wiki + game files`.
- **Footer:** `Game data: <a>Witchfire Wiki</a> (<a>CC BY-SA 4.0</a>) and numbers from the game's files.`
- **`LICENSE-DATA.md`** dobiva odlomak: „The files in `src/data/<version>/game/` hold only numbers read from Witchfire's game files for content that is in the game (no images, sounds or text). They are facts about the game by The Astronauts and are not covered by the wiki license above.“

- [ ] **Step 1: Write the failing tests**

  - `LibraryPage.test.tsx`:
    - Hangfire u tablici pokazuje `1.82` s oznakom `*`
    - All-Seeing Eye ima „full damage to 17 m“
    - Husk ima „Weak spot: Head ×1.2“
    - Executioner ima „no bonus“
    - Anointer ima „Powerful“
    - Firepower Boost ima „(game files)“
  - `AppRoutes.test.tsx`: novi tekst zaglavlja i footera.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run src/features src/app`
  Expected: FAIL.

- [ ] **Step 3: Implement the Library, header, footer and license changes**

- [ ] **Step 4: Run tests and a visual check**

  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: PASS.

  Snimi `#/library/weapons` i `#/library/enemies` (1280 px) i pročitaj PNG.

- [ ] **Step 5: Commit**

```bash
git add src/features/library src/engine src/components src/app src/data/LICENSE-DATA.md
git commit -m "feat: show game-file numbers, ranges and weak spots in the Library"
```

---

### Task 16: Vodič za izvoz i konačan popis testova u igri

**Files:**
- Modify: `docs/game-data-guide.md`

**Sadržaj (hrvatski, stil kao postojeći vodič):**

- **Dio 1, korak 5:** izvozi se `Witchfire/Content/Gameplay` i `Witchfire/Content/Characters`, obje mape istom opcijom. Popis podmapa za spori izvoz ostaje.
- **Dio 1, korak 7:**
  - `VERSION.txt` ostaje obavezan.
  - Novi korak „8. Pokreni `npm run data:game -- --game-version <verzija>`“ s objašnjenjem izvještaja razlika.
- **Dio 2** postaje „Testovi u igri“, s popisom G1–G22 iz spec §9 (prvi i drugi krug).
  - Za svaki test:
    - ID
    - što mjeri
    - postupak u 1–3 koraka, preuzet iz izvještaja navedenog u stupcu „Izvor“
    - očekivane brojke iz tih izvještaja, npr. G1: 38 u tijelo, 51 u glavu; s Deadeyeom 56, 55 ili 52
  - Na vrhu stoji rečenica: „Ako odgovor znaš iz igranja, upiši ga i preskoči test.“
  - Stupac `test` u `tests.csv` dobiva ID-jeve G1–G22. Primjer retka koristi G1.

- [ ] **Step 1: Rewrite the guide sections**

- [ ] **Step 2: Check the document**

  Run: `tr -cd '\r' < docs/game-data-guide.md | wc -c`
  Expected: `0`.

  Provjeri:
  - postoji točno 22 ID-ja G1–G22
  - svaki ima postupak i očekivanje
  - nijedan ne spominje sadržaj kojeg nema na wikiju

- [ ] **Step 3: Commit**

```bash
git add docs/game-data-guide.md
git commit -m "docs: export Characters too and list the in-game tests G1–G22"
```

---

## Završna provjera faze 2b

1. `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze.
2. **Skripta je ponovljiva:**
   - `npm run data:game -- --game-version 0.9.6` daje `git status` bez promjena.
   - Izvještaj razlika je prazan ili javlja samo „no changes“.
3. `git grep -n -i "blessed\." src/data/0.9.6/game scripts/data/game/manifest-0.9.6.ts` ne nalazi retke razine Blessed.
4. **Nijedan slug u `src/data/0.9.6/game/` ne nedostaje u wiki snimci.** To pokriva test iz Taska 5.
5. **Svaki commit grane** nema Co-Authored-By. Provjeri naredbom `git log main..HEAD --format=%B | grep -ci co-authored` = 0. CR je 0 u svim promijenjenim datotekama.
6. **Ručni pregled** `#/math` i `#/library/weapons` na screenshotovima.
