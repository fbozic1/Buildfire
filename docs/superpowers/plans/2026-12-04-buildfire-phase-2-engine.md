# Buildfire, faza 2 (engine): plan izrade

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Napraviti čisti TypeScript engine koji iz builda i scenarija deterministički računa štetu po pogotku, burst i sustained DPS, statuse, ammo economy i time to kill za uloge Main, Backup i Demonic. Uz engine idu registar pretpostavki, kurirani math hookovi, stranica „How it's calculated“ te oznake „in math“ i DPS stupac u Libraryju.

**Architecture:** Engine živi u `src/engine/` kao skup čistih funkcija bez Reacta. Prima `Build`, `Scenario` i `GameData`, a vraća `BuildResult` s popisom pretpostavki koje je upotrijebio i s upozorenjima. Sve brojke koje wiki nema ili ih treba protumačiti nalaze se u četiri kurirane JSON datoteke (`assumptions`, `elements`, `weapon-overrides`, `effects`), validirane zod shemama. Stranica `#/math` i Library čitaju iste podatke i isti engine, pa formule, pretpostavke i brojke imaju jedan izvor.

**Tech Stack:** postojeći, bez novih paketa: React 19.3, react-router 8.5, zod 4.6, TypeScript 7.0, Vitest 5.1, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-04-buildfire-design.md` (odobreno). Ovaj plan pokriva §6.1–6.9, metrike po ulogama iz §6.10, §7.1 (`#/math`), oznake i DPS stupac iz §7.4, kurirane datoteke iz §8 i golden testove iz §9. Executor čita spec i plan zajedno. Stanje projekta je u `docs/superpowers/STATUS.md`.

**Izvan opsega faze 2:**
- planer, pickeri, dijeljenje linkom i zod shema za build iz linka (faza 3)
- optimizer, Web Worker, swap prijedlozi i stranica Torments (faza 4)
- izravna šteta spellova, melee DPS te učinak atributa na statove, osim Blessed Aima koji igrač upiše (spec §6.6)
- dostupnost predmeta po Gnosisu za Torment buildove (spec §6.8, faza 4)
- stavke za fazu 4 i 5 iz `STATUS.md`: lijeni chunk podataka, `wikiUrl` na `z.url()`, revizije u `meta.json`, error boundary, mobilni prikaz

## Global Constraints

- Sav tekst u sučelju je na engleskom. Imena u kodu su na engleskom.
- TypeScript: `strict: true`, `noUncheckedIndexedAccess: true`.
- Aplikacija ne radi vanjske zahtjeve i nema analitiku. Faza 2 ne dodaje npm pakete.
- Routing je hash, s `react-router` 8 (sve se importa iz `"react-router"`).
- Boje i font dolaze iz `src/styles/tokens.css`. Kontrast teksta je najmanje 4,5:1: prigušeni tekst koristi `--text-muted`, a `--text-dim` služi samo za ukrase. Brojke imaju klasu `num`.
- Podaci su samo s wikija (0.9.6) i iz kuriranih datoteka. Svaka kurirana brojka navodi wiki stranicu (polje `source` ili tekst bilješke) ili id pretpostavke.
- Zod sheme u `src/data/schema.ts` su jedini izvor tipova podataka. Koristi se API zoda 4: `z.url()`, `z.discriminatedUnion("type", [...])`.
- **Čistoća enginea.** Ne-testne datoteke u `src/engine/` importaju samo `src/data/schema.ts` i jedna drugu. Ne importaju React, `react-router`, `src/features/**` ni `src/data/index.ts`.
  - Engine ne koristi `Date`, `Math.random`, DOM ni I/O.
  - Isti ulaz uvijek daje isti izlaz.
  - Loš build nikad ne baca grešku, nego vraća rezultat s upozorenjima.
- Vitest 5 radi bez globala (`import { describe, expect, it } from "vitest"`). Testovi stoje uz datoteku koju testiraju.
- Commit poruke nemaju Co-Authored-By ni drugu AI atribuciju (uputa vlasnika repozitorija, 4. 12. 2026.).

## Review Focus

Kad se plan izvodi, posebnu pažnju treba dati ovim situacijama:

1. **Build iz starog ili ručno izmijenjenog linka.** To uključuje nepoznate slugove, demonsko oružje u standardnom slotu, više beadova nego što Gnosis dopušta, dvostruki bead i razinu arcanuma izvan raspona.
   - Engine vraća rezultate i upozorenja i ne baca grešku.
   - Test je u Tasku 4 (`resolveBuild`) i Tasku 8 (`evaluateBuild` od početka do kraja).
2. **Šteta 0.** Primjer je Torment IV, gdje štetu nanose samo critovi, uz weak spot 0 % i bez Blessed Aima. Drugi primjer je oružje utišano Corrupted arcanumom.
   - DPS je 0, a time to kill je `null`, nikad `NaN` ni `Infinity`.
   - Test je u Tasku 7 (`timeToKill`) i Tasku 8.
3. **Igračeve vrijednosti izvan raspona.** Primjeri su weak spot 5 ili −1, `NaN` i override pretpostavke koja se ne može mijenjati.
   - Vrijednost se svede na raspon ili ignorira.
   - Test je u Tasku 4 (`AssumptionTracker`).
4. **Konkretan neprijatelj s krajnjim otpornostima ili s varijantom koju nema.**
   - Primjeri otpornosti: Stone Golem ima physical 60 i Earth 100, a više neprijatelja ima Decay −100.
   - Primjer varijante: Elite na Familiaru.
   - Šteta ne smije biti negativna. Nepostojeća varijanta pada na normal, uz upozorenje.
   - Testovi su u Tasku 5 (meta, statusi) i Tasku 6 (pogodak).
5. **Trajanje statusa pada na nulu ili ispod nje.** Primjeri su Acute Ailment Bead (−70 %) uz druge kazne ili otpornost 100.
   - Uptime je 0, a ne negativan.
   - Acute zajedno s Elemental Duration daje faktor 0,55.
   - Test je u Tasku 5.

## Odluke plana

Ove odluke su donesene pri pisanju plana. Svaka se oslanja na wiki ili na spec. Vlasnik ih može promijeniti.

1. **A-POWERFUL.**
   - **Odluka:** powerful neprijatelji su Faithful, Familiar i neprijatelji ranka „Other“ s barem 1500 HP-a (bossovi poput Watch Commandera).
   - **Elite i Ascended:** računaju se samo ako igrač uključi zastavicu A-POWERFUL = 1.
   - **Zašto:** bilješka na wiki stranici Bead of Cain kaže da bead djeluje na Faithful i Familiars. Spec §6.10 predlagao je i Elite i Ascended.
2. **A-ROSARY-SLOTS** ima status `wiki`.
   - Stranice Rosary (rev. 34717) i Gnosis (rev. 34720) sada se slažu: +1 slot na I, II, III i V.
   - Zato se bilješke „Wiki pages disagree…“ brišu iz `gnosis.json` (Task 10).
3. **Spellovi i magični predmeti** u buildu imaju `mysterium` 0–3, kao i standardna oružja.
   - Njihovi Mysteria mijenjaju brojke, npr. Burn od Burning Stakea je 25 / 31,25 / 37,5 %.
   - Spec §6.1 navodi Mysterium samo za oružja.
4. **Crit i non-crit bonusi** (Deadeye, Blindfire, Nemesisov znak) množe samo kritične, odnosno nekritične pogotke. Zato su unutar `E_crit`, a ne u općem umnošku kategorija.
5. **Acute Ailment Bead:**
   - Ailment power je +1,0, pa uz Ailment Power Bead I ukupno ×2,25.
   - Trajanje statusa je −70 % (wiki bilješka, patch 0.8.1).
6. **Model statusa.** Spec kaže da je uptime pretpostavka po izvoru (A-UPTIME).
   - **Razredi uptimea.** Svaki izvor ima razred: always 1, high 0,75, medium 0,5, low 0,25 ili rare 0,1.
   - **Trajanje.** Faktor trajanja `d` mijenja uptime u `1 − (1 − u)^d`.
   - **Više izvora istog statusa.** Vrijedi najjači aktivni izvor (wiki: jači Burn prepisuje slabiji).
   - **Okidači.** Blessed Fire Bead i Basilisk M1 računaju uptime iz šanse okidača i brzine paljbe.
7. **Decay i kombinacije:**
   - Decay otkucava 5 puta u sekundi (A-DECAY-TICK).
   - Shock + Burn povećava štetu oružja (×2,3 na Burn bonus, prema wikiju).
   - Pojačanje Shock lanaca Burnom se ne računa (A-SHOCK-BURN), jer ga wiki naziva nekonzistentnim.
8. **Što se ne računa.**
   - Ne računaju se učinci koji ovise o ubojstvima, o lightning boltovima (oni nisu isto što i Shock lanci), o maksimalnom HP-u neprijatelja, o promašajima ili o igračevu zdravlju.
   - Takvi beadovi i arcana dobivaju oznaku „Not in math“ s razlogom.
   - Spec §6.6 traži sve brojčane učinke, ali za ove v1 nema model.
   - Melee i incense također se ne računaju, jer ne mijenjaju DPS oružja.
9. **Varijante:** `normal`, `elite`, `ascended` i `eliteAscended`. Wiki kaže da se Elite i Ascended mogu kombinirati.
10. **Municija.**
    - Ammo Reserves Bead I daje +20 % ukupne municije, i Demonic oružjima (wiki bilješka).
    - Metrika Demonic uloge je `ammoEconomy` demonskog oružja. Bez učinaka na municiju to je točno formula iz speca, `(magSize + ammoReserves) · E_hit`.
11. **Time to kill** (A-TTK):
    - Broji samo pogotke oružja i počinje s punim spremnikom.
    - Referentni neprijatelji su Swordsman (Minor), Grenadier (Major) i Galley Slave (Familiar).
12. **Pravila dometa u Tormentima** (A-T-RANGE): oružja ranga Close su „bliska“, a sva ostala, uključujući Demonic, su „daleka“.
13. **Igračevi parametri.** Svi parametri koje igrač mijenja override su pretpostavki iz registra: weak spot % (A-WEAKSPOT), uptime po statusu, osnovni Blessed Aim i drugi.
14. **Zadani scenarij** je Crowd, bez Tormenta, s varijantom normal.
15. **A-UPTO.** Spec kaže da se za „up to +X %“ uzima maksimum.
    - Wiki sada daje formule za Fallen Preyer beadove, npr. Bead of Cain `10 + 0,15 × Faith` %.
    - Zato planer računa iz igračevih atributa, a maksimum (A-UPTO) uzima samo kad se atributi ignoriraju, kao kod Torment buildova.

## Struktura datoteka

```
src/data/schema.ts                     + sheme kuriranih podataka, GameData proširen
src/data/index.ts                      + import četiri nove kurirane datoteke
src/data/index.test.ts                 + testovi registra i integriteta hookova
src/data/0.9.6/curated/
  assumptions.json  elements.json  weapon-overrides.json  effects.json   (novo)
  gnosis.json                          (Task 10: bez bilješki za V i VI)
src/engine/
  types.ts        Build, Scenario, rezultati, upozorenja
  defaults.ts     emptyBuild, DEFAULT_SCENARIO, REFERENCE_ENEMIES, DEFAULT_ATTRIBUTES
  lookup.ts       indexData: mape po slugu (memoizirano)
  assumptions.ts  AssumptionTracker, classUptime
  resolve.ts      resolveBuild, effectsFor, appliesTo, resolveTormentKeys
  target.ts       crowdTarget, bossTarget, enemyTarget, variantHealthMultiplier
  status.ts       uptime, ailment power, statusi, lanci, Decay
  hit.ts          critChances, blessedAimChance, expectedCrit, expectedHit, critMultiplier
  cycle.ts        fireCycle, burst/sustained, ammoEconomy
  ttk.ts          effectiveHealth, timeToKill
  evaluate.ts     evaluateBuild, neutralSustainedDps
  mathStatus.ts   itemMathStatus, itemMathNote, isApproximate
  index.ts        javni API
  test-helpers.ts testWeapon, buildWith, scenarioWith, activeEffect, noStatuses
  golden.test.ts  wiki golden testovi i ručno izračunati DPS
src/features/math/MathPage.tsx, MathPage.module.css, MathPage.test.tsx
src/app/AppRoutes.tsx                  #/math → MathPage
src/features/library/…                 oznake, DPS stupac, ispravak „Damage“, Gnosis
```

---

### Task 1: Sheme kuriranih podataka, registar pretpostavki i konstante elemenata

**Files:**
- Modify: `src/data/schema.ts` (dodaje se na kraj, a `GameDataSchema` dobiva četiri polja), `src/data/index.ts`
- Create: `src/data/0.9.6/curated/assumptions.json`, `elements.json`, `weapon-overrides.json` (sadržaj `[]`), `effects.json` (sadržaj `[]`)
- Test: `src/data/index.test.ts` (novi `describe` blokovi)

**Interfaces:**
- Consumes: `AttributeSchema`, `SlugSchema`, `GameDataSchema` (postojeći).
- Produces (`src/data/schema.ts`):
  - **Pretpostavke.** `AssumptionSchema` je `z.object` sa sljedećim poljima:
    - `id`: string, regex `/^A-[A-Z0-9]+(?:-[A-Z0-9]+)*$/`
    - `title`, `explanation`, `display`, `usedIn`, `rationale`: string min 1
    - `value`: `number | null`
    - `adjustable`: boolean
    - `range`: `z.tuple([z.number(), z.number()]).optional()`
    - `status`: `z.enum(["wiki","assumed","measured","game-files"])`
    - `source`: `z.url().optional()`

    Uz to idu refine pravila:
    - `adjustable` traži `range`
    - `range[0] ≤ range[1]`
    - `value`, kad nije `null`, mora biti unutar `range` ako `range` postoji

    Tip je `Assumption`.
  - **Elementi.** `ElementsSchema = z.object({ burn: { magnitude, source }, freeze: { damageTaken, source }, stun: { damageTaken, source }, shock: { bounceFactor, source }, combos: { decayBurn, shockBurnWeapon, source } })`. Brojke su `z.number().positive()`, `bounceFactor` je još `.max(1)`, a `source` je `z.url()`. Tip je `Elements`.
  - **Overrideovi oružja.** `WeaponOverrideSchema = z.object({ slug: SlugSchema, damage: z.number().positive().optional(), approximate: z.boolean(), note: string min 1, source: z.url() })`. Tip je `WeaponOverride`.
  - **Enumi:**
    - `StatusKeySchema = z.enum(["burn","freeze","shock","decay"])`
    - `UptimeClassSchema = z.enum(["always","high","medium","low","rare"])`
    - `UptimeSchema = z.union([UptimeClassSchema, z.object({ on: z.enum(["crit","blessed"]), seconds: z.number().positive() })])`
    - `DamageCategorySchema = z.enum(["weapon","crit","nonCrit","powerful","eliteAscended","burning","frozen","elemental"])`
    - `AppliesToSchema = z.enum(["all","standard","main","backup","demonic","nonAutomatic"])`
  - **Vrijednosti učinaka:**
    - `ScaledValueSchema = z.object({ attribute: AttributeSchema, base: z.number(), perPoint: z.number(), max: z.number() })`
    - `EffectValueSchema = z.union([z.number(), z.array(z.number()).min(1), ScaledValueSchema])`
  - **`EffectSchema`** je `z.discriminatedUnion("type", [...])`.
    - Svaki član ima zajednička polja:
      - `minMysterium`: int 0–3, `.default(0)`
      - `maxMysterium`: int 0–3, `.default(3)`
      - `line`: `z.string().min(1).optional()`
    - Članovi (polja s `= …` imaju zadanu vrijednost):

      | `type` | polja |
      |---|---|
      | `"damage"` | `category`, `value`, `uptime = "always"`, `appliesTo = "all"` |
      | `"blessedAim"` | `value` |
      | `"blessedHits"` | `value` |
      | `"critOnStatus"` | `status` |
      | `"status"` | `status`, `uptime`, `magnitude?`, `tick?`, `chain?` (sve tri pozitivne), `affectedByBeads = true` |
      | `"ailmentPower"` | `value` |
      | `"statusDuration"` | `value` |
      | `"decayTick"` | `value` |
      | `"rateOfFire"` | `value`, `uptime = "always"`, `appliesTo = "all"` |
      | `"reloadTime"` | `value`, `uptime = "always"`, `appliesTo = "all"` |
      | `"reloadFree"` | `uptime`, `appliesTo = "all"` |
      | `"magSize"` | `value`, `appliesTo = "all"` |
      | `"ammoReserves"` | `value`, `appliesTo = "all"` |
      | `"totalAmmo"` | `value`, `appliesTo = "all"` |
      | `"ammoSaveChance"` | `value` |
      | `"finalBullet"` | `value` |
      | `"crowdHitOnCrit"` | `damage: z.number().positive()` |
      | `"enemyHealth"` | `value` |
      | `"disableSlot"` | `slot: z.enum(["main","backup","demonic","lightSpell","heavySpell","relic","fetish","ring"])` |

    - Tipovi su `Effect` (`z.infer`) i `EffectInput` (`z.input`).
  - **Unosi učinaka:**
    - `EffectKindSchema = z.enum(["bead","arcanum","spell","magicalItem","weapon"])`
    - `MathStatusSchema = z.enum(["in-math","partial","not-in-math"])`
    - `EffectEntrySchema = z.object({ kind, slug: SlugSchema, math: MathStatusSchema, note: string min 1, effects: z.array(EffectSchema) })`. Uz to ide `superRefine` s pravilima:
      - `math === "not-in-math"` ⇔ `effects.length === 0`
      - status `decay` traži `tick`, a status `shock` traži `chain`
      - `minMysterium ≤ maxMysterium`
      - uptime s okidačem (`{ on, seconds }`) dopušten je samo za `type: "status"`
    - Tipovi su `EffectEntry` i `EffectEntryInput`.
  - **`GameDataSchema`** dobiva polja `assumptions: z.array(AssumptionSchema)`, `elements: ElementsSchema`, `weaponOverrides: z.array(WeaponOverrideSchema)` i `effects: z.array(EffectEntrySchema)`.

- [ ] **Step 1: Napiši testove koji padaju.** U `src/data/index.test.ts` dodaj:

```ts
const SPEC_IDS = ["A-CRIT", "A-BLESSED", "A-STACK", "A-UPTO", "A-RES", "A-T-RANGE", "A-FALLOFF", "A-ROF", "A-RELOAD",
  "A-SHELL", "A-HANDLING", "A-T-POWER", "A-UPTIME", "A-STATUS-IND", "A-CROWD", "A-VARIANT", "A-GNOSIS-HP", "A-T-HEALTH",
  "A-T1-SCOPE", "A-ROSARY-SLOTS", "A-T-DMG", "A-POWERFUL"];

describe("assumption registry", () => {
  const byId = new Map(gameData.assumptions.map((a) => [a.id, a]));
  const v = (id: string) => byId.get(id)?.value;
  it("has unique ids", () => expect(byId.size).toBe(gameData.assumptions.length));
  it("contains every assumption the spec names", () => {
    for (const id of SPEC_IDS) expect(byId.has(id), id).toBe(true);
  });
  it("has the planned defaults", () => {
    expect(["A-WEAKSPOT", "A-BLESSED", "A-CROWD", "A-T-RANGE", "A-T-DMG", "A-T-HEALTH", "A-T-POWER", "A-T1-SCOPE",
      "A-POWERFUL", "A-DECAY-TICK", "A-UPTIME-STUN"].map(v)).toEqual([0.4, 0, 2, 0.5, 0.25, 1.5, 2, 1, 0, 5, 0]);
    expect(["A-UPTIME-HIGH", "A-UPTIME-MEDIUM", "A-UPTIME-LOW", "A-UPTIME-RARE"].map(v)).toEqual([0.75, 0.5, 0.25, 0.1]);
    for (const s of ["BURN", "FREEZE", "SHOCK", "DECAY"])
      expect(byId.get(`A-UPTIME-${s}`)).toMatchObject({ value: null, adjustable: true, range: [0, 1] });
  });
  it("cites a source for every wiki-backed entry", () => {
    for (const a of gameData.assumptions) if (a.status === "wiki") expect(a.source, a.id).toBeDefined();
  });
  it("rejects adjustable entries without a range and defaults outside it", () => {
    const base = { id: "A-X", title: "t", explanation: "e", display: "d", usedIn: "u", rationale: "r", status: "assumed" };
    expect(AssumptionSchema.safeParse({ ...base, value: 1, adjustable: true }).success).toBe(false);
    expect(AssumptionSchema.safeParse({ ...base, value: 2, adjustable: true, range: [0, 1] }).success).toBe(false);
    expect(AssumptionSchema.safeParse({ ...base, value: null, adjustable: true, range: [0, 1] }).success).toBe(true);
  });
});

describe("elements", () => {
  it("holds the wiki constants", () =>
    expect(gameData.elements).toMatchObject({
      burn: { magnitude: 0.25 }, freeze: { damageTaken: 0.5 }, stun: { damageTaken: 1 },
      shock: { bounceFactor: 0.5 }, combos: { decayBurn: 1.5, shockBurnWeapon: 2.3 },
    }));
});

describe("effect entry schema", () => {
  const entry = (over: object) => ({ kind: "bead", slug: "x", math: "in-math", note: "n", effects: [], ...over });
  it("fills defaults", () =>
    expect(EffectEntrySchema.parse(entry({ effects: [{ type: "damage", category: "weapon", value: 0.1 }] })).effects[0])
      .toMatchObject({ uptime: "always", appliesTo: "all", minMysterium: 0, maxMysterium: 3 }));
  it.each([
    ["decay without tick", { effects: [{ type: "status", status: "decay", uptime: "low" }] }],
    ["shock without chain", { effects: [{ type: "status", status: "shock", uptime: "low" }] }],
    ["in-math without effects", {}],
    ["not-in-math with effects", { math: "not-in-math", effects: [{ type: "blessedHits", value: 0.5 }] }],
    ["min above max Mysterium", { effects: [{ type: "blessedHits", value: 0.5, minMysterium: 3, maxMysterium: 1 }] }],
    ["a trigger uptime outside status", { effects: [{ type: "damage", category: "weapon", value: 0.1, uptime: { on: "crit", seconds: 3 } }] }],
  ])("rejects %s", (_name, over) => expect(EffectEntrySchema.safeParse(entry(over)).success).toBe(false));
});
```

  Dodaj importe `AssumptionSchema` i `EffectEntrySchema` iz `./schema`.
- [ ] **Step 2: Pokreni testove.** Naredba je `npm test -- src/data/index.test.ts`. Očekivano je FAIL, jer `gameData.assumptions` ne postoji.
- [ ] **Step 3: Dodaj sheme** iz bloka Interfaces u `src/data/schema.ts`. Zatim proširi `GameDataSchema` i u `src/data/index.ts` importaj i proslijedi četiri nove datoteke.
- [ ] **Step 4: Napiši `elements.json`:**

```json
{
  "burn": { "magnitude": 0.25, "source": "https://witchfire.wiki.gg/wiki/Elements#Burn" },
  "freeze": { "damageTaken": 0.5, "source": "https://witchfire.wiki.gg/wiki/Elements#Freeze" },
  "stun": { "damageTaken": 1, "source": "https://witchfire.wiki.gg/wiki/Game_Mechanics#Stun" },
  "shock": { "bounceFactor": 0.5, "source": "https://witchfire.wiki.gg/wiki/Elements#Shock" },
  "combos": { "decayBurn": 1.5, "shockBurnWeapon": 2.3, "source": "https://witchfire.wiki.gg/wiki/Elements#Elemental_Combinations" }
}
```

- [ ] **Step 5: Napiši `assumptions.json`** točno po tablici niže, redom kojim su zapisi u njoj.
  - Kod zapisa koji se ne mogu mijenjati (`adj` je „—“) ne piše se `range`, a `adjustable` je `false`.
  - `source` se piše samo kod statusa `wiki`.
  - Tekstovi su doslovni.

| id | title | value | display | adj (range) | status | usedIn | explanation | rationale |
|---|---|---|---|---|---|---|---|---|
| A-WEAKSPOT | Weak spot hits | 0.4 | 40 % | [0, 1] | assumed | Crit chance | Share of hits that land on a weak spot. | A middle value between careless and perfect aim; set your own. |
| A-CRIT | Crit multiplier | null | critical damage ÷ 100 | — | wiki | Crit damage | A weapon's critical damage is a multiplier: 134 means ×1.34. | The wiki's example: All-Seeing Eye deals 38, or 51 on a critical hit (38 × 1.34). |
| A-BLESSED | Base Blessed Aim | 0 | 0 % | [0, 1] | assumed | Crit chance | Chance that a hit outside a weak spot counts as critical, before beads; beads add their listed bonus. | Faith and Arsenal raise it, but the wiki has no formula; enter the value from your stats screen. |
| A-STACK | Bonus stacking | null | add within a category, multiply across | — | assumed | Damage per hit | Bonuses of the same category add up; different categories multiply. | The wiki shows adding within a category (Accelerant with Pyrolysis is about +30 %); multiplying across categories is assumed. |
| A-UPTO | "Up to" values | null | maximum | — | assumed | Torment builds | When attributes are ignored, effects that grow with an attribute use their maximum. | Torment builds ignore your attributes, so they assume a fully grown bead. |
| A-RES | Resistances | null | bullets use physical resistance | — | assumed | Damage per hit, statuses | Bullets are reduced by physical resistance, Decay by Earth and Shock chains by Air; status resistances shorten statuses. | The wiki lists resistances per element and status but not how bullets with an element are treated. |
| A-T-RANGE | Torment range penalty | 0.5 | ×0.5 | [0, 1] | assumed | Torments III and IV | Damage factor for firearms outside the range a Torment allows; Close weapons count as close, all others as distant. | The wiki only says "normal damage only to close/distant enemies"; the cut-off is about the reach of Close weapons. |
| A-FALLOFF | No damage falloff | null | target in effective range | — | assumed | Damage per hit | Targets are within effective range, so there is no damage falloff and every shotgun pellet hits. | The wiki has no falloff curves. |
| A-ROF | Rate of fire | null | shots per second | — | assumed | Fire cycle | The wiki's rate of fire is read as shots per second. | The wiki gives no unit. |
| A-RELOAD | Reload | null | seconds per full reload | — | assumed | Fire cycle | Reload speed is the time of a full reload in seconds. | The wiki gives no unit. |
| A-SHELL | Shell-by-shell reload | null | reload speed × magazine | — | wiki | Fire cycle | Shotguns and lever-action rifles with a reload speed under 1 load one shell at a time. | Weapon pages give 0.6 s per shell for Echo, Judgment, Psychopomp and Nemesis. |
| A-HANDLING | Weapon Handling | null | not counted | — | assumed | Fire cycle | Weapon Handling does not change reload time here. | The wiki does not say how much it helps. |
| A-T-POWER | "Greatly increased" status power | 2 | ×2 | [1, 5] | assumed | Torments V, VII and VIII | Factor for status power in Torments that greatly increase it. | Matches the strongest bead boost (Acute Ailment, ×2); the wiki gives no value. |
| A-UPTIME | Status uptime | null | by source class | — | assumed | Statuses, conditional bonuses | Each status source has an uptime class; a duration factor d turns uptime u into 1 − (1 − u)^d. | Spell and item charge is not time-based, so uptime cannot be computed from the wiki. |
| A-UPTIME-HIGH | High uptime | 0.75 | 75 % | [0, 1] | assumed | Statuses, conditional bonuses | Uptime of sources that apply on most shots. | Frequent, but not constant. |
| A-UPTIME-MEDIUM | Medium uptime | 0.5 | 50 % | [0, 1] | assumed | Statuses, conditional bonuses | Uptime of sources that apply about half the time. | A neutral middle value. |
| A-UPTIME-LOW | Low uptime | 0.25 | 25 % | [0, 1] | assumed | Statuses, conditional bonuses | Uptime of sources that need a trigger such as a dash, a slide or a spell. | Triggers are used between shots, not all the time. |
| A-UPTIME-RARE | Rare uptime | 0.1 | 10 % | [0, 1] | assumed | Statuses, conditional bonuses | Uptime of sources that need a rare trigger. | Rare triggers barely matter over a fight. |
| A-UPTIME-BURN | Burn uptime | null | from sources | [0, 1] | assumed | Burn | Share of time the target burns; set it to replace the value from the build's sources. | Lets you match what you see in game. |
| A-UPTIME-FREEZE | Freeze uptime | null | from sources | [0, 1] | assumed | Freeze | Share of time the target is frozen; set it to replace the value from the build's sources. | Lets you match what you see in game. |
| A-UPTIME-SHOCK | Shock uptime | null | from sources | [0, 1] | assumed | Shock | Share of time the target is shocked; set it to replace the value from the build's sources. | Lets you match what you see in game. |
| A-UPTIME-DECAY | Decay uptime | null | from sources | [0, 1] | assumed | Decay | Share of time the target decays; set it to replace the value from the build's sources. | Lets you match what you see in game. |
| A-UPTIME-STUN | Stun uptime | 0 | 0 % | [0, 1] | assumed | Stun | Share of time the target is hard-stunned and takes double damage. | The stun bar is too complex to model, so stun counts only when you set it. |
| A-STATUS-IND | Independent statuses | null | independent | — | assumed | Statuses | Statuses are treated as independent of each other. | The wiki gives no data on how often they overlap. |
| A-DECAY-TICK | Decay tick rate | 5 | 5 per second | [1, 10] | assumed | Decay | Decay deals its tick damage this many times per second. | All-Seeing Eye's 30 ticks at +50 % duration fit a 4 s Decay with 5 ticks per second. |
| A-SHOCK-BURN | Shock with Burn | null | chain boost not counted | — | assumed | Shock chains | Burn on a shocked target raises weapon damage (×2.3 on the Burn bonus), but its boost to Shock chains is not counted. | The wiki calls the chain formula approximate and inconsistent. |
| A-CROWD | Crowd size | 2 | 2 extra Minor enemies | [0, 5] | assumed | Crowd target | A Crowd is the main target plus this many Minor enemies nearby. | A small group is typical of combat encounters. |
| A-VARIANT | Elite and Ascended health | null | ×2 each, ×4 together | — | assumed | Time to kill | Elite and Ascended each double health; together they multiply to ×4. | The wiki gives +100 % each and says they can combine, but not how. |
| A-GNOSIS-HP | Enemy health | null | fixed | — | assumed | Time to kill | Enemy health does not grow with Gnosis or World Corruption. | The wiki lists one health value per enemy. |
| A-T-HEALTH | Torment health | 1.5 | ×1.5 more, ÷1.5 less | [1, 3] | assumed | Torments VI and VII | Factor for "more health"; "less health" divides by it. | The wiki gives no value. |
| A-T1-SCOPE | Torment ranged bonus | 1 | applies to you | [0, 1] | assumed | Torments I and III | Whether "ranged non-spell attacks deal increased damage" also boosts your firearms (1 = yes, 0 = no). | The wording covers everyone; the wiki's tip only talks about enemies. |
| A-T-DMG | "Increased damage" | 0.25 | +25 % | [0, 1] | assumed | Torments I and III | Bonus for "increased damage" in Torment modifiers. | The wiki gives no value. |
| A-ROSARY-SLOTS | Rosary slots | null | 1 · 2 · 3 · 4 · 4 · 5 · 5 · 5 | — | wiki | Beads | Rosary slots for Gnosis 0 to VII: +1 at I, II, III and V. | The Rosary and Gnosis pages agree. |
| A-POWERFUL | Powerful enemies | 0 | Faithful, Familiar, bosses | [0, 1] | assumed | Bonuses vs powerful enemies | Faithful and Familiar enemies are powerful, and so are other bosses with at least 1500 health; set 1 to count Elite and Ascended enemies too. | The Bead of Cain page names Faithful and Familiars; other bosses and variants are not mentioned. |
| A-TTK | Time to kill | null | weapon hits only | — | assumed | Time to kill | Time to kill counts weapon hits only, starting with a full magazine; Decay and Shock chains are left out. | Keeps the count exact and easy to check. |

  Izvori (`source`) za zapise sa statusom `wiki`:

  | id | source |
  |---|---|
  | A-CRIT | `https://witchfire.wiki.gg/wiki/Game_Mechanics#Critical_Hit` |
  | A-SHELL | `https://witchfire.wiki.gg/wiki/Echo` |
  | A-ROSARY-SLOTS | `https://witchfire.wiki.gg/wiki/Rosary` |

- [ ] **Step 6: Provjeri.**
  - `npm test` → PASS. Postojeći testovi i dalje prolaze, jer `effects` i `weaponOverrides` su prazni.
  - `npm run typecheck` → bez grešaka.
- [ ] **Step 7: Commitaj.** `git add src/data && git commit -m "feat: add curated engine data schemas, assumption registry and element constants"`.

---

### Task 2: Overrideovi oružja i hookovi za beadove, predmete, spellove i Mysteria oružja

**Files:**
- Modify: `src/data/0.9.6/curated/weapon-overrides.json`, `src/data/0.9.6/curated/effects.json`
- Test: `src/data/index.test.ts`

**Interfaces:**
- Consumes: sheme iz Taska 1.
- Produces:
  - sadržaj `weapon-overrides.json`
  - unosi u `effects.json` za `kind` `bead`, `magicalItem`, `spell` i `weapon`; Task 3 dodaje `arcanum`
  - integritetski testovi, koji vrijede i za Task 3

**Notacija u tablicama.** Svaki učinak postaje jedan JSON objekt. Izostavljena polja dobivaju zadane vrijednosti iz sheme.

| Notacija | JSON |
|---|---|
| `damage <category> <value>` | `{ "type": "damage", "category": "<category>", "value": <value> }` |
| `status burn mag=0.5` | `{ "type": "status", "status": "burn", "magnitude": 0.5 }`; isto vrijedi za `tick=` → `tick` i `chain=` → `chain` |
| `up=<razred>` | `"uptime": "<razred>"` |
| `up=crit 3s` | `"uptime": { "on": "crit", "seconds": 3 }`; isto za `up=blessed 3s` |
| `to=<x>` | `"appliesTo": "<x>"` |
| `noBeads` | `"affectedByBeads": false` |
| `M2+` | `"minMysterium": 2` |
| `M3` | `"minMysterium": 3` |
| `M1–2` | `"minMysterium": 1, "maxMysterium": 2` |
| `M0–1` | `"maxMysterium": 1` |
| `line="…"` | `"line": "…"` |
| `Faith 0.10 + 0.0015/pt, max 0.25` | `{ "attribute": "Faith", "base": 0.1, "perPoint": 0.0015, "max": 0.25 }` |
| `[a, b, c]` | niz razina, samo kod arcana |
| `disableSlot <slot>` | `{ "type": "disableSlot", "slot": "<slot>" }` |
| ostale vrste | po istom obrascu, npr. `ailmentPower 0.25` → `{ "type": "ailmentPower", "value": 0.25 }` |

`math` je `in-math` ili `partial`. Bilješka (`note`) je doslovna.

- [ ] **Step 1: Napiši testove koji padaju.** U `src/data/index.test.ts` dodaj:

```ts
const COLLECTION_OF = { bead: "beads", arcanum: "arcana", spell: "spells", magicalItem: "magicalItems", weapon: "weapons" } as const;
const lineOf = (e: EffectEntry, label: string) => {
  const item = e.kind === "bead" ? gameData.beads.find((b) => b.slug === e.slug)
    : e.kind === "arcanum" ? gameData.arcana.find((a) => a.slug === e.slug) : undefined;
  return item?.effects.find((l) => l.label === label);
};

describe("effect hooks", () => {
  it("point at existing items, once per kind and slug", () => {
    const keys = gameData.effects.map((e) => `${e.kind}:${e.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const e of gameData.effects)
      expect(gameData[COLLECTION_OF[e.kind]].some((i) => i.slug === e.slug), `${e.kind}:${e.slug}`).toBe(true);
  });
  it("use tier lists only for arcana and Mysterium gates only for weapons, spells and items", () => {
    for (const e of gameData.effects)
      for (const fx of e.effects) {
        if ("value" in fx && Array.isArray(fx.value)) expect(e.kind, e.slug).toBe("arcanum");
        if (fx.minMysterium > 0 || fx.maxMysterium < 3) expect(["weapon", "spell", "magicalItem"], e.slug).toContain(e.kind);
      }
  });
  it("give Mysteria only to standard weapons", () => {
    for (const e of gameData.effects.filter((x) => x.kind === "weapon"))
      expect(gameData.weapons.find((w) => w.slug === e.slug)?.range, e.slug).not.toBe("Demonic");
  });
  it("match the wiki lines they cite", () => {
    for (const e of gameData.effects)
      for (const fx of e.effects) {
        if (!fx.line || !("value" in fx)) continue;
        const line = lineOf(e, fx.line);
        expect(line, `${e.slug}: ${fx.line}`).toBeDefined();
        const wiki = line!.values.map((x) => x / 100);
        const ours = Array.isArray(fx.value) ? fx.value : typeof fx.value === "number" ? [fx.value] : [fx.value.max];
        expect(ours.length, e.slug).toBe(Array.isArray(fx.value) ? wiki.length : 1);
        ours.forEach((x, i) => expect(x, e.slug).toBeCloseTo(Array.isArray(fx.value) ? wiki[i]! : wiki[wiki.length - 1]!, 10));
      }
  });
  it("hold the planned bead, spell and weapon hooks", () => {
    const get = (kind: string, slug: string) => gameData.effects.find((e) => e.kind === kind && e.slug === slug);
    expect(get("bead", "acute-ailment-bead")?.effects).toMatchObject([{ type: "ailmentPower", value: 1 }, { type: "statusDuration", value: -0.7 }]);
    expect(get("bead", "bead-of-cain")?.effects[0]).toMatchObject({ category: "powerful", value: { attribute: "Faith", base: 0.1, perPoint: 0.0015, max: 0.25 } });
    expect(get("bead", "blessed-fire-bead")?.effects[0]).toMatchObject({ status: "burn", affectedByBeads: false, uptime: { on: "blessed", seconds: 3 } });
    expect(get("spell", "burning-stake")?.effects.map((x) => "magnitude" in x && x.magnitude)).toEqual([0.25, 0.3125, 0.375]);
    expect(get("weapon", "koschei")?.effects).toMatchObject([{ tick: 5, minMysterium: 1, maxMysterium: 2 }, { tick: 7, minMysterium: 3 }]);
    expect(get("bead", "demonic-ammo-bead")).toMatchObject({ math: "not-in-math", effects: [] });
  });
});

describe("weapon overrides", () => {
  it("point at existing weapons", () => {
    for (const o of gameData.weaponOverrides) expect(gameData.weapons.some((w) => w.slug === o.slug), o.slug).toBe(true);
  });
  it("hold Tempest's average hip-fire damage", () =>
    expect(gameData.weaponOverrides.find((o) => o.slug === "tempest")).toMatchObject({ damage: 19.175, approximate: false }));
});
```

  Dodaj import tipa `EffectEntry` iz `./schema`.
- [ ] **Step 2: Pokreni testove.** Očekivano je FAIL na „hold the planned …“ i „hold Tempest's …“.
- [ ] **Step 3: Napiši `weapon-overrides.json`.** `source` je wiki stranica oružja: `https://witchfire.wiki.gg/wiki/<Ime_s_podvlakom>`, npr. `Falling_Star`.

| slug | damage | approximate | note |
|---|---|---|---|
| judgment | — | false | Charged shots need Mysterium II and are not counted; uncharged fire uses the generic model. |
| martyr | — | true | Hip fire is counted; aimed rail shots (single shot, ×3 damage) are not. |
| koschei | — | true | Burst fire and the self-loading reload use the generic model. |
| tempest | 19.175 | false | Hip fire ramps from 13 to 26 damage (+1 every 3 rounds); 19.175 is the average over a full 40-round magazine. The aimed beam is not counted. |
| falling-star | — | true | Damage grows with flight time, up to ×2 after 1.5 s; base damage is used. |

- [ ] **Step 4: Napiši unose za beadove** u `effects.json`, s `kind: "bead"`:

| slug | math | effects | note |
|---|---|---|---|
| ailment-power-bead-i | in-math | `ailmentPower 0.25 line="Ailment Power"` | Burn, Decay and Shock chains ×1.25. |
| acute-ailment-bead | in-math | `ailmentPower 1`; `statusDuration -0.7` | Burn, Decay and Shock chains ×2; statuses last 70 % shorter. |
| elemental-duration-bead-i | in-math | `statusDuration 0.25 line="Elemental Duration"` | Statuses last 25 % longer, which raises their uptime. |
| blessed-aim-bead-i | in-math | `blessedAim 0.15 line="Blessed Aim"` | +15 % chance that a hit outside a weak spot is critical. |
| blessed-aim-bead-ii | in-math | `blessedAim 0.2 line="Blessed Aim"` | +20 % chance that a hit outside a weak spot is critical. |
| blessed-hits-bead | in-math | `blessedHits 0.5` | Blessed Aim hits deal +50 % damage. |
| blessed-fire-bead | in-math | `status burn mag=0.25 noBeads up=blessed 3s` | Blessed Aim hits ignite for 3 s (Burn +25 %, not boosted by beads). |
| bead-of-cain | in-math | `damage powerful (Faith 0.10 + 0.0015/pt, max 0.25) line="Damage to powerful enemies"` | +10 % plus 0.15 % per Faith point (max +25 %) against powerful enemies. |
| bead-of-barachiel | partial | `damage weapon 0.25 up=low` | +25 % weapon damage after ammo pickups (uptime low); the extra ammo is not counted. |
| ammo-reserves-bead-i | in-math | `totalAmmo 0.2 line="Ammo Reserves"` | +20 % total ammo, Demonic weapons included. |
| ammo-preservation-bead | in-math | `ammoSaveChance 0.25` | 25 % chance that a shot uses no ammo. |
| demonic-ammo-bead | not-in-math | (prazno) | Extra Demonic ammo at the start of an expedition, not per load. |

- [ ] **Step 5: Napiši unose za magične predmete** (`kind: "magicalItem"`). Svi su `partial`:

| slug | effects | note |
|---|---|---|
| painted-tooth | `status burn up=low` | Critical hits on full-health enemies apply Burn (uptime low); the bonus ignition damage is not counted. |
| crown-of-fire | `status burn up=low` | Dashing gives the weapon Fire for a short time (Burn, uptime low). |
| meteor-ring | `status burn up=low` | Sliding leaves a burning trail (Burn, uptime low); the trail damage is not counted. |
| static-ring | `status shock chain=0.3 up=low` | Sliding leaves a mote that applies Shock (chains 30 %, uptime low); the mote damage is not counted. |
| dynamo-ring | `status shock chain=0.175 up=low` | Dashing shocks the last enemy you hit (chains 17.5 %, uptime low). |
| eye-of-the-madwoman | `status shock chain=0.15 up=low` | Near-death enemies are struck and shocked (chains 15 %, uptime low); the strike is not counted. |
| parasite | `status decay tick=2 noBeads up=high` | Curses the nearest enemy with Decay (2 per tick, not boosted by beads); growth after jumps is not counted. |

- [ ] **Step 6: Napiši unose za spellove** (`kind: "spell"`). Svi su `partial`:

| slug | effects | note |
|---|---|---|
| burning-stake | `M0–1 status burn mag=0.25 up=medium`; `M2–2 status burn mag=0.3125 up=medium`; `M3 status burn mag=0.375 up=medium` | Ignites enemies near the stake (Burn 25 / 31.25 / 37.5 % by Mysterium, uptime medium); the explosion is not counted. |
| fireballs | `status burn mag=0.375 up=low` | Burn +37.5 % (uptime low); direct hits are not counted. |
| firebreath | `status burn up=low` | Applies Burn (uptime low); its damage is not counted. |
| pyre-skull | `status burn up=medium` | The flame turret applies Burn (uptime medium); its damage is not counted. |
| rotten-fiend | `status decay tick=5 up=medium`; `status burn up=low` | The summoned Grenadier applies Decay (5 per tick) and Burn; its attacks are not counted. |
| miasma | `status decay tick=8.23 up=medium` | Decays nearby enemies (8.23 per tick on average: 428 over 52 ticks, uptime medium). |
| blight-cyst | `status decay tick=2 up=low` | Shooting the cyst applies Decay (2 per tick when shot at once, uptime low); the blast is not counted. |
| stigma-diabolicum | `M0–1 damage crit 0.25 up=medium`; `M2–2 damage crit 0.29 up=medium`; `M3 damage crit 0.35 up=medium`; `M2+ status decay tick=4 up=medium` | An extra weak spot (×1.25 / 1.29 / 1.35 by Mysterium, uptime medium); from Mysterium II it also applies Decay (4 per tick). |
| frost-cone | `status freeze up=low` | Freezes enemies in its path (uptime low). |
| ice-stiletto | `status freeze up=low` | Freezes the target (uptime low). |
| ice-sphere | `status freeze up=low` | Freezes enemies that enter it (uptime low). |
| winter-nail | `status freeze up=low` | Falling icicles freeze nearby enemies (uptime low); their damage is not counted. |
| lightning-bolt | `status shock chain=0.6 up=low` | Applies Shock (chains 60 %, uptime low); the bolt is not counted. |
| stormball | `status shock chain=0.375 up=low` | Applies Shock (chains 37.5 %, uptime low); its damage is not counted. |
| iron-cross | `status shock chain=0.3 up=medium` | Binds and shocks nearby enemies (chains 30 %, uptime medium). |
| cornucopia | `reloadFree up=low to=standard` | While active the last bullet comes back, so standard weapons skip reloads (uptime low). |

  Burning Stake ima tri učinka, a vrata Mysteriuma su redom:
  - prvi: `maxMysterium: 1`
  - drugi: `minMysterium: 2`, `maxMysterium: 2`
  - treći: `minMysterium: 3`

  Kod Stigme isto vrijedi za tri učinka `damage crit`, a Decay ima `minMysterium: 2`.
- [ ] **Step 7: Napiši unose za Mysteria oružja** (`kind: "weapon"`). Svi su `partial`. Učinci vrijede samo za oružje koje ih nosi (Task 4).

| slug | effects | note |
|---|---|---|
| all-seeing-eye | `M1+ damage weapon 1 up=medium`; `M2+ crowdHitOnCrit damage=35` | M1: +100 % damage above 75 % or below 25 % health (uptime medium). M2: critical hits deal 35 to the other Crowd targets. M3's Decay is not counted. |
| basilisk | `M1+ status burn mag=0.5 noBeads up=crit 3s` | M1: critical hits light the scope for 3 s (Burn 50 %, not boosted by beads). M2 and M3 are not counted. |
| corpse-eater | `M1+ status decay tick=4 noBeads up=medium` | M1: aimed critical hits apply Decay (4 per tick, not boosted by beads, uptime medium); hip-fire bonuses are not counted. |
| cricket | `M3 damage weapon 0.5 up=low` | M3: dashing after a kill gives +50 % damage (uptime low). |
| duelist | `M2+ status burn up=low` | M2: winning a duel adds Burn to bullets (uptime low); duels are not counted. |
| echo | `M1+ status burn mag=0.125 up=high` | M1: pellets explode and apply Burn (+12.5 %, uptime high); explosion damage is not counted. |
| fatum | `M1+ damage weapon 0.4 up=medium`; `M2+ status burn up=low`; `M2+ status freeze up=low`; `M2+ status shock chain=0.75 up=low` | M1: rings add up to +40 % damage (uptime medium). M2: matched rings add Burn, Freeze or Shock (chains 75 %), each with uptime low. |
| frostbite | `M1+ damage weapon 0.3 up=medium`; `M2+ status freeze up=low` | M1: a well-timed reload gives +30 % for three shots (uptime medium). M2: perfect reloads add Freeze (uptime low). |
| hailstorm | `M3 status freeze up=low` | M3: every third critical hit in a row freezes the target (uptime low). |
| hangfire | `M3 status burn up=medium` | M3: bullet explosions apply Burn (uptime medium); explosion damage is not counted. |
| heart-eater | `M1+ damage crit 0.87 up=low` | M1: shots on the spawned weak spot deal +87 % (uptime low). |
| hunger | `M1+ damage weapon 0.6 up=medium`; `M3 status freeze up=rare` | M1: charged bullets deal +60 % (uptime medium). M3: the first bullet after a perfect magazine freezes (uptime rare). |
| hypnosis | `M3 status shock chain=0.3 up=medium` | M3: perfect shots apply Shock (chains 30 %, uptime medium); charged shots are not counted. |
| judgment | `M3 status decay tick=5 up=low` | M3: fully charged hip-fire shots apply Decay (5 per tick, uptime low); charging is not counted. |
| koschei | `M1–2 status decay tick=5 up=medium`; `M3 status decay tick=7 up=medium` | M1: the bone swarm applies Decay (5 per tick, 7 from M3, uptime medium). |
| midas | `M2+ status burn up=medium` | M2: overheated bullets apply Burn (uptime medium); heat damage changes are not counted. |
| nemesis | `M1+ damage crit 0.5 up=medium`; `M3 status burn mag=0.125 noBeads up=medium` | M1: marked enemies take ×1.5 critical damage (uptime medium). M3: marking applies Burn (+12.5 %, not boosted by beads). |
| psychopomp | `M2+ damage weapon 0.5 up=high` | M2: consecutive shots on one enemy build up to +50 % (uptime high). |
| rotweaver | `M1+ status decay tick=6.5 up=high` | M1: shots apply Decay (5 per tick, 8 with a full gauge; 6.5 used, uptime high). |
| striga | `M2+ status burn up=medium`; `M3 status shock chain=0.3 up=medium` | M2: the stake's shockwave applies Burn (uptime medium). M3: critical hits shock nearby enemies (chains 30 %, uptime medium). |
| tribunal | `M1+ status shock chain=0.5 noBeads up=low` | M1: dash- or slide-charged shots chain lightning at 50 % (not boosted by beads, uptime low). |

- [ ] **Step 8: Provjeri.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 9: Commitaj.** `git add src/data && git commit -m "feat: add weapon overrides and math hooks for beads, items, spells and weapon Mysteria"`.

---

### Task 3: Hookovi za arcana i uputa za novu verziju igre

**Files:**
- Modify: `src/data/0.9.6/curated/effects.json`, `README.md`
- Test: `src/data/index.test.ts`

**Interfaces:**
- Consumes: notacija i integritetski testovi iz Taska 2.
- Produces: unosi s `kind: "arcanum"`. Nizovi su vrijednosti po razinama (indeks je `ArcanumPick.tier`).

- [ ] **Step 1: Napiši test koji pada:**

```ts
it("holds the planned arcana hooks", () => {
  const get = (slug: string) => gameData.effects.find((e) => e.kind === "arcanum" && e.slug === slug);
  expect(get("firepower-boost")?.effects[0]).toMatchObject({ type: "damage", category: "weapon", value: [0.1, 0.13, 0.15] });
  expect(get("critical-burn")?.effects).toEqual([expect.objectContaining({ type: "critOnStatus", status: "burn" })]);
  expect(get("fire-rate-boost")?.effects[0]).toMatchObject({ type: "rateOfFire", value: [0.2], appliesTo: "nonAutomatic" });
  expect(get("dulled-demonic")?.effects[0]).toMatchObject({ type: "damage", value: -0.5, appliesTo: "demonic" });
  expect(get("silent-secondary")?.effects[0]).toMatchObject({ type: "disableSlot", slot: "backup" });
  expect(get("putrefaction")).toMatchObject({ math: "not-in-math", effects: [] });
  expect(gameData.effects.filter((e) => e.kind === "arcanum")).toHaveLength(57);
});
```

- [ ] **Step 2: Pokreni test.** Očekivano je FAIL.
- [ ] **Step 3: Napiši unose za arcana** (42 unosa koja ulaze u izračun):

| slug | math | effects | note |
|---|---|---|---|
| accelerant | in-math | `damage burning [0.15, 0.25] line="Damage to burning enemies"` | +15 / 25 % damage to burning enemies. |
| anti-element | in-math | `damage elemental [0.1] line="Weapon damage"` | +10 % damage to enemies under any status. |
| blindfire | in-math | `damage nonCrit [0.1, 0.2] line="Non-critical weapon damage"` | +10 / 20 % non-critical damage. |
| chaos-flame | in-math | `damage burning [0.1, 0.2] line="Chance per bullet"` | 10 / 20 % chance of double damage to burning enemies, counted as +10 / 20 %. |
| cleansing-fire | in-math | `damage eliteAscended [0.5, 0.75, 1] line="Weapon damage"` | +50 / 75 / 100 % damage to Elite and Ascended enemies. |
| critical-burn | in-math | `critOnStatus burn` | Every hit on a burning enemy counts as critical. |
| deadeye | in-math | `damage crit [0.1, 0.15] line="Critical weapon damage"` | +10 / 15 % critical damage. |
| elemental-firepower | partial | `damage weapon [0.15, 0.2, 0.25] up=medium line="Weapon damage"` | +15 / 20 / 25 % damage after killing an enemy under a status (uptime medium). |
| elemental-fire-rate | partial | `rateOfFire [0.3] up=low to=nonAutomatic` | +30 % fire rate for non-automatic weapons after such kills (uptime low). |
| empty-of-magic | partial | `damage weapon [0.2] up=low line="Weapon damage"` | +20 % damage while all spells are drained (uptime low). |
| fast-reload | in-math | `reloadTime [-0.3, -0.6] line="Reload"` | Reloads 30 / 60 % faster. |
| fertilizer | partial | `damage weapon [0.1, 0.2] up=low line="Weapon damage"` | +10 / 20 % damage in the pool left by decayed enemies (uptime low). |
| final-bullet | in-math | `finalBullet [1, 1.5, 2] line="Final bullet damage"` | The last bullet of each magazine deals +100 / 150 / 200 %. |
| fire-rate-boost | in-math | `rateOfFire [0.2] to=nonAutomatic line="RPM"` | +20 % fire rate for non-automatic weapons. |
| firepower-boost | in-math | `damage weapon [0.1, 0.13, 0.15] line="Weapon damage"` | +10 / 13 / 15 % weapon damage. |
| full-health-firepower | partial | `damage weapon [0.1, 0.13, 0.15] up=medium line="Weapon damage"` | +10 / 13 / 15 % damage at full health (uptime medium). |
| full-of-magic | partial | `damage weapon [0.1, 0.13, 0.15] up=medium line="Weapon damage per charged spell"` | +10 / 13 / 15 % per fully charged spell; one charged spell is counted (uptime medium). |
| health-sacrifice | in-math | `damage weapon [0.2, 0.25] line="Weapon damage"` | +20 / 25 % weapon damage; the health cost is not counted. |
| ignition | partial | `reloadTime [-0.3, -0.5] up=low line="Reload"` | Reloads 30 / 50 % faster after casting a Fire spell (uptime low). |
| large-magazine | in-math | `magSize [0.4, 0.75] line="Magazine size"` | +40 / 75 % magazine size. |
| lasting-element | in-math | `statusDuration [0.2, 0.25] line="Elemental status effect duration"` | Statuses last 20 / 25 % longer. |
| necrosis | in-math | `decayTick [0.2, 0.3] line="Tick damage"` | +20 / 30 % Decay tick damage. |
| pagophobia | in-math | `damage frozen [0.2] line="Weapon damage to frozen enemies"` | +20 % damage to frozen enemies. |
| power-drain | partial | `damage weapon [0.3, 0.4, 0.5] up=rare` | +30 / 40 / 50 % damage while Stamina is drained (uptime rare). |
| pyrolysis | partial | `damage burning [0.15, 0.25] line="Damage to burning enemies"` | +15 / 25 % damage to burning enemies; the healing when Burn ends is not counted. |
| range-sacrifice | in-math | `damage weapon [0.2] line="Weapon damage"` | +20 % weapon damage; the range cost is not counted. |
| reload-slide | partial | `damage weapon [0.2] up=rare line="Weapon damage"` | +20 % damage during a slide (uptime rare). |
| revenge | partial | `damage weapon [0.25] up=low line="Weapon damage"` | +25 % damage for 3 s after taking damage (uptime low). |
| weakened-enemies | in-math | `enemyHealth [-0.1, -0.15] line="Enemy health"` | Enemies have 10 / 15 % less health. |
| dulled-primary | in-math | `damage weapon -0.25 to=main` | Main weapon damage −25 %. |
| dulled-secondary | in-math | `damage weapon -0.25 to=backup` | Backup weapon damage −25 %. |
| dulled-demonic | in-math | `damage weapon -0.5 to=demonic` | Demonic weapon damage −50 %. |
| depleted-primary | in-math | `ammoReserves -0.5 to=main` | Main weapon ammo reserves −50 %. |
| depleted-secondary | in-math | `ammoReserves -0.5 to=backup` | Backup weapon ammo reserves −50 %. |
| depleted-demonic | in-math | `ammoReserves -0.5 to=demonic` | Demonic weapon ammo reserves −50 %. |
| silent-secondary | in-math | `disableSlot backup` | The Backup weapon cannot fire. |
| silent-demonic | in-math | `disableSlot demonic` | The Demonic weapon cannot fire. |
| silent-light-spell | in-math | `disableSlot lightSpell` | The Light Spell and its statuses are lost. |
| silent-heavy-spell | in-math | `disableSlot heavySpell` | The Heavy Spell and its statuses are lost. |
| silent-relic | in-math | `disableSlot relic` | The Relic's effects are lost. |
| silent-fetish | in-math | `disableSlot fetish` | The Fetish's effects are lost. |
| silent-ring | in-math | `disableSlot ring` | The Ring's effects are lost. |

  Zatim dodaj 15 unosa `not-in-math` s praznim `effects` i ovim bilješkama:

| slug | note |
|---|---|
| putrefaction | The final Decay tick depends on the enemy's max health. |
| shattered-soul | Damage when Freeze ends depends on the enemy's max health. |
| doomsday-clock | The endless low Decay after the main phase is not counted. |
| flashover | Explosions on critical kills; kills are not counted. |
| fire-orb | Explosions from burning kills; kills are not counted. |
| kill-reload | Reloads on kills; kills are not counted. |
| critical-chain | Extra bullets after two critical hits in a row are not counted. |
| phantom-bullets | Missed bullets return; misses are not counted. |
| chaos-reload | A random element after reloading is not counted. |
| stormbringer | Lightning bolts from a spell aura; bolts are not counted. |
| thunderbolt | Lightning bolt damage; bolts are not counted. |
| perun | Extra lightning bolts on critical hits; bolts are not counted. |
| more-bolt-jumps | Extra lightning bolt jumps; bolts are not counted. |
| ice-statue | The wiki's numbers do not match this effect. |
| pendulum | Depends on your current health. |

- [ ] **Step 4: Dopuni README.** U popis „New game version“ u `README.md` dodaj korak 6:

  > Run `npm test`. A failing "match the wiki lines they cite" test names a math hook whose wiki values changed; re-check it in `src/data/<version>/curated/effects.json`.

- [ ] **Step 5: Provjeri.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 6: Commitaj.** `git add src/data README.md && git commit -m "feat: add math hooks for arcana"`.

---

### Task 4: Tipovi enginea, registar u radu i razrješavanje builda

**Files:**
- Create: `src/engine/types.ts`, `src/engine/defaults.ts`, `src/engine/lookup.ts`, `src/engine/assumptions.ts`, `src/engine/resolve.ts`, `src/engine/test-helpers.ts`
- Test: `src/engine/assumptions.test.ts`, `src/engine/resolve.test.ts`

**Interfaces:**
- Consumes: `GameData`, `Effect`, `EffectInput`, `EffectEntry`, `Weapon`, `Attribute`, `TormentModifierKey`, `Torment`, `Rank`, `Resistances`, `AppliesTo`, `UptimeClass`, `MathStatus` (`src/data/schema.ts`).
- Produces:
  - **`types.ts`:**
    - **Pickovi:**
      - `Mysterium = 0 | 1 | 2 | 3`
      - `GnosisLevelNumber = 0 | … | 7`
      - `WeaponPick = { slug: string; mysterium: Mysterium }`
      - `ItemPick = { slug: string; mysterium: Mysterium }` (spellovi i magični predmeti)
      - `ArcanumPick = { slug: string; tier: number }` (0 je najniža razina)
    - **`Build`:**
      - `weapons: { main: WeaponPick | null; backup: WeaponPick | null; demonic: string | null }`
      - `lightSpell`, `heavySpell`, `relic`, `fetish`, `ring`: `ItemPick | null`
      - `melee`, `incense`: `string | null`
      - `beads: string[]`
      - `attributes: Record<Attribute, number>`
      - `gnosis: GnosisLevelNumber`
      - `prophecies: string[]`
      - `arcana: ArcanumPick[]`
    - **Scenarij:**
      - `TargetKind = "crowd" | "boss" | "enemy"`
      - `Variant = "normal" | "elite" | "ascended" | "eliteAscended"`
      - `TormentId = Torment["id"]`
      - `Scenario`:
        - `target: TargetKind`
        - `enemy: string | null`
        - `variant: Variant`
        - `torment: TormentId | null`
        - `alphaModifiers: TormentModifierKey[]`
        - `ignoreAttributes: boolean`
        - `overrides: Readonly<Record<string, number>>`
    - **Rezultati:**
      - `Role = "main" | "backup" | "demonic"`
      - `ResultStatusKey = "burn" | "freeze" | "shock" | "decay" | "stun"`
      - `StatusSummary = { uptime: number; magnitude: number }`
      - `HitBreakdown = { base; critFactor; bonusFactor; resistanceFactor; rangeFactor; statusFactor; expected }` (sve `number`)
      - `TtkResult = { enemy: string; variant: Variant; shots: number | null; seconds: number | null }`
      - `WeaponResult`:
        - `slug`, `role`, `target: string` (`"crowd"`, `"boss"` ili slug neprijatelja)
        - `approximate`, `disabled`
        - `hit: HitBreakdown`, `statuses: Record<ResultStatusKey, StatusSummary>`
        - `burstDps`, `sustainedDps`, `chainDps`, `dotDps`, `crowdHitDps`, `ammoEconomy`
        - `ttk: TtkResult[]`
    - **Upozorenja i rezultat builda:**
      - `WarningCode = "unknownItem" | "wrongSlot" | "duplicateItem" | "tooManyBeads" | "beadRequirementsUnmet" | "tierClamped" | "variantUnavailable" | "tooManyAlphaModifiers"`
      - `EngineWarning = { code: WarningCode; slug?: string }`
      - `AssumptionUse = { id: string; value: number | null }`
      - `BuildResult = { main, backup, demonic: WeaponResult | null; assumptionsUsed: AssumptionUse[]; warnings: EngineWarning[]; ammoRelevant: boolean }`
      - `ItemKind = "weapon" | "bead" | "arcanum" | "spell" | "magicalItem" | "melee" | "incense" | "prophecy" | "omen"`
  - **`defaults.ts`:**
    - `DEFAULT_ATTRIBUTES`: svih šest atributa je 0
    - `emptyBuild(): Build`: svi slotovi `null`, prazni nizovi, gnosis 0, `attributes` je kopija `DEFAULT_ATTRIBUTES`
    - `DEFAULT_SCENARIO: Scenario = { target: "crowd", enemy: null, variant: "normal", torment: null, alphaModifiers: [], ignoreAttributes: false, overrides: {} }`
    - `REFERENCE_ENEMIES = ["swordsman", "grenadier", "galley-slave"] as const`
  - **`lookup.ts`:** `indexData(data: GameData): DataIndex`, memoizirano preko `WeakMap`. Sadrži:
    - `Map` po slugu za svaku kolekciju
    - `effects: Map<"<kind>:<slug>", EffectEntry>`
    - `overrides: Map<string, WeaponOverride>`
    - `torments: Map<TormentId, Torment>`
  - **`assumptions.ts`:**
    - **`class AssumptionTracker`**, konstruktor `(registry: readonly Assumption[], overrides: Readonly<Record<string, number>>)`. Metode:
      - `value(id): number` vraća override ili zadanu vrijednost i bilježi upotrebu. Baca grešku za nepoznat id ili kad nema brojke.
      - `optional(id): number | null` bilježi upotrebu samo kad rezultat nije `null`.
      - `use(id): void` bilježi zapis s njegovom stvarnom vrijednošću: override, zadanom vrijednošću ili `null` za pravila. Baca grešku za nepoznat id.
      - `list(): AssumptionUse[]` vraća svaki id jednom, sortirano po id-u.
      - Override se uzima samo za `adjustable` zapise i samo ako je `Number.isFinite`. Svodi se na `range`.
    - **`classUptime(c: UptimeClass, track): number`** vraća:
      - `always` → 1
      - ostali razredi → `track.value("A-UPTIME-<RAZRED>")`, uz `track.use("A-UPTIME")`
  - **`resolve.ts`:**
    - `ActiveEffect = { effect: Effect; value: number; source: { kind: EffectKind; slug: string }; scope: "shared" | Role }`
    - `ResolvedWeapon = { weapon: Weapon; mysterium: Mysterium; override: WeaponOverride | null }`
    - `ResolvedBuild = { weapons: Record<Role, ResolvedWeapon | null>; disabled: ReadonlySet<Role>; effects: ActiveEffect[] }`
    - `resolveBuild(build, scenario, data, track, warnings: EngineWarning[]): ResolvedBuild`
    - `effectsFor(resolved, role): ActiveEffect[]` vraća učinke sa `scope` `"shared"` ili jednakim ulozi
    - `appliesTo(rule: AppliesTo, role: Role, weapon: Weapon): boolean`
    - `resolveTormentKeys(scenario, data, warnings): Set<TormentModifierKey>`
  - **`test-helpers.ts`:**
    - `testWeapon(over?: Partial<Weapon>): Weapon` s osnovom: slug `test-gun`, name `Test Gun`, description `""`, wikiUrl `https://witchfire.wiki.gg/wiki/Test_Gun`, weaponType `Auto Rifle`, range `Medium`, elements `[]`, fireMode `Auto`, damage 10, critDamagePct 150, stunPower/stability/mobility `null`, adsRange 20, hipfireRange 15, rateOfFire 10, reloadSpeed 2, magSize 20, ammoReserves 100
    - `buildWith(over: Partial<Build>): Build`
    - `scenarioWith(over: Partial<Scenario>): Scenario`
    - `activeEffect(effect: EffectInput, scope: "shared" | Role = "shared"): ActiveEffect`, gdje je `value` brojčani `effect.value` ili 0 i `source` je `{ kind: "bead", slug: "test" }`
    - `tracker(overrides = {})`: novi `AssumptionTracker` nad `gameData.assumptions`

**Pravila za `resolveBuild`.** Redoslijed je ujedno i redoslijed upozorenja: oružja (main, backup, demonic), spellovi (light, heavy), predmeti (relic, fetish, ring), beadovi, arcana.
- **Oružja.**
  - Nepoznat slug → `unknownItem`.
  - Demonsko oružje (`range === "Demonic"`) u main ili backup slotu, odnosno standardno u demonic slotu → `wrongSlot`.
  - Isto oružje u main i backup slotu → `duplicateItem`, a backup je `null`.
  - `override` dolazi iz `weaponOverrides`.
- **Spellovi i predmeti.** Nepoznat slug → `unknownItem`. Krivi `kind` za slot (Light ili Heavy; Relic, Fetish ili Ring) → `wrongSlot`. U oba slučaja slot se preskače.
- **Beadovi.**
  - Nepoznat → `unknownItem`. Ponovljen → `duplicateItem`.
  - Nezadovoljeni uvjeti → `beadRequirementsUnmet`, osim kad je `ignoreAttributes`.
  - Od valjanih se uzima prvih `gnosis[build.gnosis].rosarySlots`. Svaki višak daje `tooManyBeads` sa svojim slugom.
  - Kad build ima beadova, poziva se `track.use("A-ROSARY-SLOTS")`.
- **Arcana.** Nepoznat → `unknownItem`. Ponovljen → `duplicateItem`. Razina izvan `0…(najduži niz − 1)` svodi se u raspon i daje `tierClamped`. Arcanum bez nizova ne provjerava razinu.
- **Vrijednosti.**
  - Broj ostaje broj.
  - Niz daje `value[tier]`.
  - `ScaledValue` daje `min(max, base + perPoint × attributes[attribute])`. S `ignoreAttributes` daje `max`, uz `track.use("A-UPTO")`.
- **Mysteria.** Učinak vrijedi kad je `minMysterium ≤ mysterium ≤ maxMysterium` pickova. Beadovi i arcana nemaju Mysterium, pa se uspoređuje s 0.
  - Učinci oružja imaju `scope` jednak ulozi tog oružja.
  - Svi ostali učinci imaju `scope: "shared"`.
- **`disableSlot`.** Uklanja sve učinke predmeta u utišanom slotu (lightSpell, heavySpell, relic, fetish, ring). Za main, backup i demonic dodaje ulogu u `disabled`.
- **`appliesTo`:**
  - `all` → uvijek
  - `standard` → `role !== "demonic"`
  - `main`, `backup` i `demonic` → ista uloga
  - `nonAutomatic` → `!weapon.fireMode.startsWith("Auto")`
- **`resolveTormentKeys`.**
  - Bez Tormenta → prazan skup.
  - Alpha → prva tri `alphaModifiers`. Ako ih je više od tri, `tooManyAlphaModifiers` bez sluga.
  - Inače `key` svih modifikatora odabranog Tormenta koji nisu `null`.

- [ ] **Step 1: Napiši testove koji padaju.** `src/engine/assumptions.test.ts`:

```ts
describe("AssumptionTracker", () => {
  it("returns defaults and records each use once, sorted by id", () => {
    const t = tracker();
    expect(t.value("A-WEAKSPOT")).toBe(0.4);
    expect(t.value("A-CROWD")).toBe(2);
    t.value("A-WEAKSPOT");
    t.use("A-FALLOFF");
    expect(t.list()).toEqual([{ id: "A-CROWD", value: 2 }, { id: "A-FALLOFF", value: null }, { id: "A-WEAKSPOT", value: 0.4 }]);
  });
  it("clamps overrides to the range and ignores bad ones", () => {
    expect(tracker({ "A-WEAKSPOT": 5 }).value("A-WEAKSPOT")).toBe(1);
    expect(tracker({ "A-WEAKSPOT": -1 }).value("A-WEAKSPOT")).toBe(0);
    expect(tracker({ "A-WEAKSPOT": Number.NaN }).value("A-WEAKSPOT")).toBe(0.4);
    expect(tracker({ "A-SHELL": 3 }).optional("A-SHELL")).toBeNull();
  });
  it("reads optional values and records only real ones", () => {
    const t = tracker({ "A-UPTIME-BURN": 0.6 });
    expect([t.optional("A-UPTIME-BURN"), t.optional("A-UPTIME-FREEZE")]).toEqual([0.6, null]);
    expect(t.list()).toEqual([{ id: "A-UPTIME-BURN", value: 0.6 }]);
  });
  it("throws on unknown ids and on value() of a rule", () => {
    expect(() => tracker().value("A-NOPE")).toThrow();
    expect(() => tracker().value("A-STACK")).toThrow();
  });
  it("maps uptime classes", () => {
    const t = tracker({ "A-UPTIME-LOW": 0.3 });
    const classes: UptimeClass[] = ["always", "high", "medium", "low", "rare"];
    expect(classes.map((c) => classUptime(c, t))).toEqual([1, 0.75, 0.5, 0.3, 0.1]);
    expect(t.list().map((u) => u.id)).toEqual(["A-UPTIME", "A-UPTIME-HIGH", "A-UPTIME-LOW", "A-UPTIME-MEDIUM", "A-UPTIME-RARE"]);
  });
});
```

  `src/engine/resolve.test.ts`:

```ts
const run = (b: Partial<Build>, s: Partial<Scenario> = {}) => {
  const warnings: EngineWarning[] = [];
  const track = tracker(s.overrides ?? {});
  return { r: resolveBuild(buildWith(b), scenarioWith(s), gameData, track, warnings), warnings, track };
};
const values = (r: ResolvedBuild, slug: string) => r.effects.filter((e) => e.source.slug === slug).map((e) => e.value);
const high = { Flesh: 50, Blood: 50, Mind: 50, Witchery: 50, Arsenal: 50, Faith: 50 };

describe("resolveBuild", () => {
  it("resolves bead values and arcanum tiers", () => {
    const { r, warnings } = run({ gnosis: 3, beads: ["ailment-power-bead-i"], attributes: high, arcana: [{ slug: "firepower-boost", tier: 1 }] });
    expect(warnings).toEqual([]);
    expect(values(r, "ailment-power-bead-i")).toEqual([0.25]);
    expect(values(r, "firepower-boost")).toEqual([0.13]);
  });
  it("applies Mysterium gates and scopes weapon Mysteria to their role", () => {
    const { r } = run({ heavySpell: { slug: "burning-stake", mysterium: 2 },
      weapons: { main: { slug: "koschei", mysterium: 3 }, backup: null, demonic: null } });
    expect(r.effects.filter((e) => e.source.slug === "burning-stake").map((e) => e.effect)).toMatchObject([{ status: "burn", magnitude: 0.3125 }]);
    expect(r.effects.filter((e) => e.source.slug === "koschei")).toMatchObject([{ scope: "main", effect: { status: "decay", tick: 7 } }]);
    expect(effectsFor(r, "backup").some((e) => e.source.slug === "koschei")).toBe(false);
  });
  it("scales Bead of Cain with Faith and uses its maximum when attributes are ignored", () => {
    const faith = (Faith: number) => values(run({ gnosis: 1, beads: ["bead-of-cain"], attributes: { ...high, Faith } }).r, "bead-of-cain")[0];
    expect(faith(40)).toBeCloseTo(0.16, 10);
    expect(faith(0)).toBeCloseTo(0.1, 10);
    expect(faith(200)).toBe(0.25);
    const ignored = run({ gnosis: 1, beads: ["bead-of-cain"] }, { ignoreAttributes: true });
    expect(values(ignored.r, "bead-of-cain")).toEqual([0.25]);
    expect(ignored.track.list().map((u) => u.id)).toContain("A-UPTO");
  });
  it("drops invalid picks with warnings and never throws", () => {
    const { r, warnings } = run({
      gnosis: 1, attributes: high,
      weapons: { main: { slug: "vulture", mysterium: 0 }, backup: { slug: "no-such-gun", mysterium: 0 }, demonic: "angelus" },
      lightSpell: { slug: "burning-stake", mysterium: 0 },
      beads: ["health-bead-i", "health-bead-i", "no-such-bead", "blessed-hits-bead", "ammo-preservation-bead"],
      arcana: [{ slug: "firepower-boost", tier: 7 }],
    });
    expect(warnings).toEqual([
      { code: "wrongSlot", slug: "vulture" }, { code: "unknownItem", slug: "no-such-gun" }, { code: "wrongSlot", slug: "angelus" },
      { code: "wrongSlot", slug: "burning-stake" }, { code: "duplicateItem", slug: "health-bead-i" },
      { code: "unknownItem", slug: "no-such-bead" }, { code: "tooManyBeads", slug: "ammo-preservation-bead" },
      { code: "tierClamped", slug: "firepower-boost" },
    ]);
    expect(r.weapons).toEqual({ main: null, backup: null, demonic: null });
    expect(values(r, "blessed-hits-bead")).toEqual([0.5]);
    expect(values(r, "firepower-boost")).toEqual([0.15]);
  });
  it("checks bead requirements unless attributes are ignored", () => {
    expect(run({ beads: ["blessed-hits-bead"] }).warnings).toEqual([{ code: "beadRequirementsUnmet", slug: "blessed-hits-bead" }]);
    expect(run({ beads: ["blessed-hits-bead"] }, { ignoreAttributes: true }).warnings).toEqual([]);
  });
  it("rejects the same weapon twice", () => {
    const { r, warnings } = run({ weapons: { main: { slug: "angelus", mysterium: 0 }, backup: { slug: "angelus", mysterium: 0 }, demonic: null } });
    expect(warnings).toEqual([{ code: "duplicateItem", slug: "angelus" }]);
    expect(r.weapons.backup).toBeNull();
  });
  it("silences slots", () => {
    const { r } = run({ relic: { slug: "painted-tooth", mysterium: 0 }, arcana: [{ slug: "silent-relic", tier: 0 }, { slug: "silent-secondary", tier: 0 }] });
    expect(r.effects.some((e) => e.source.slug === "painted-tooth")).toBe(false);
    expect([...r.disabled]).toEqual(["backup"]);
  });
});

describe("resolveTormentKeys", () => {
  const keys = (s: Partial<Scenario>) => {
    const w: EngineWarning[] = [];
    return { keys: [...resolveTormentKeys(scenarioWith(s), gameData, w)].sort(), w };
  };
  it("reads the modifiers of a Torment", () => expect(keys({ torment: "vii" }).keys).toEqual(["burnPowerUp", "healthUp", "noAmmoDrops"]));
  it("is empty without a Torment", () => expect(keys({}).keys).toEqual([]));
  it("takes at most three Alpha modifiers", () => {
    const a = keys({ torment: "alpha", alphaModifiers: ["critOnly", "noCrits", "healthUp", "noStun"] });
    expect(a.keys).toEqual(["critOnly", "healthUp", "noCrits"]);
    expect(a.w).toEqual([{ code: "tooManyAlphaModifiers" }]);
  });
});
```

- [ ] **Step 2: Pokreni testove.** Naredba je `npm test -- src/engine`. Očekivano je FAIL, jer moduli ne postoje.
- [ ] **Step 3: Napravi datoteke** iz bloka Interfaces po pravilima iznad.
- [ ] **Step 4: Provjeri.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add src/engine && git commit -m "feat: add engine types, assumption tracker and build resolution"`.

---

### Task 5: Mete i statusi

**Files:**
- Create: `src/engine/target.ts`, `src/engine/status.ts`, `src/engine/golden.test.ts`
- Modify: `src/engine/test-helpers.ts` (dodaje se `noStatuses`)
- Test: `src/engine/target.test.ts`, `src/engine/status.test.ts`, `src/engine/golden.test.ts`

**Interfaces:**
- Consumes: Task 4 (`ActiveEffect`, `AssumptionTracker`, `classUptime`, `EngineWarning`, `Variant`, `Scenario`), te `Elements` i `Enemy`.
- Produces:
  - **`target.ts`:**
    - **`Target`** ima polja:
      - `kind: TargetKind`, `slug: string | null`, `label: string` (`"crowd"`, `"boss"` ili slug)
      - `rank: Rank`, `health: number | null`
      - `powerful: boolean`, `eliteOrAscended: boolean`, `variant: Variant`
      - `resistances: Resistances`, `extraTargets: number`
    - **`crowdTarget(scenario, track): Target`:**
      - rank Minor, otpornosti `{}`
      - `extraTargets` je `Math.round(track.value("A-CROWD"))`
      - varijanta dolazi iz scenarija
      - `powerful` je true samo kad je varijanta različita od `normal` i A-POWERFUL ≥ 0,5; A-POWERFUL se čita samo tada
    - **`bossTarget(track): Target`:** rank Familiar, powerful, varijanta normal, `extraTargets` 0, otpornosti `{}`.
    - **`enemyTarget(slug, variant, data, track, warnings: EngineWarning[] | null): Target | null`:**
      - Nepoznat slug → `null`, uz `unknownItem` kad `warnings` nije `null`.
      - Varijanta koju neprijatelj nema → `normal`, uz `variantUnavailable` sa slugom kad `warnings` nije `null`. `eliteAscended` traži obje varijante.
      - `powerful` je true za rank Faithful ili Familiar, za rank Other s `health ≥ 1500`, i za varijantu različitu od `normal` kad je A-POWERFUL ≥ 0,5.
      - Uvijek se bilježi `track.use("A-POWERFUL")` i `track.use("A-RES")`.
    - **`variantHealthMultiplier(v, track)`:** normal 1, elite 2, ascended 2, eliteAscended 4. Za sve osim normal bilježi `A-VARIANT`.
  - **`status.ts`** — pomoćne funkcije:
    - `coverage(u, d)`:
      - 0 ako je `u ≤ 0` ili `d ≤ 0`
      - 1 ako je `u ≥ 1`
      - inače `1 − (1 − u)^d`
    - `procUptime(p, seconds, rateOfFire) = 1 − (1 − p)^(seconds × rateOfFire)`
    - `expectedStrongest(sources: { value: number; uptime: number }[]) → { expected, uptime, strongest }`:
      - izvori se sortiraju po `value` silazno
      - `expected = Σ uₖ · Π_{j<k}(1 − uⱼ) · valueₖ`
      - `uptime = 1 − Π(1 − uⱼ)`
      - `strongest` je najveća vrijednost, ili 0 bez izvora
    - `ailmentPower(effects) = 1 + Σ` vrijednosti `ailmentPower`
    - `durationFactor(effects, resistance: number | undefined) = max(0, 1 + Σ statusDuration) × max(0, 1 − (resistance ?? 0)/100)`
  - **`status.ts`** — računanje statusa:
    - `StatusLine = { uptime; expected; strongest }`
    - `StatusState = { burn, freeze, shock, decay: StatusLine; stunUptime: number; anyUptime: number }`
    - `StatusInput = { effects: readonly ActiveEffect[]; target: Target; critChance: number; blessedChance: number; rateOfFire: number; tormentKeys: ReadonlySet<TormentModifierKey>; elements: Elements; track }`
    - `computeStatuses(input): StatusState`
  - **`status.ts`** — iz `StatusState` u štetu:
    - `hitStatusFactor(s, elements) = (1 + s.burn.expected × (1 + (combos.shockBurnWeapon − 1) × s.shock.uptime)) × (1 + s.freeze.expected) × (1 + s.stunUptime × stun.damageTaken)`
    - `chainShare(s, extraTargets, airResistance: number | undefined, elements) = s.shock.expected × Σ_{k=0}^{extraTargets−1} bounceFactorᵏ × max(0, 1 − (airResistance ?? 0)/100)`
    - `decayTickDamage(s, elements, earthResistance: number | undefined) = s.decay.expected × (1 + (combos.decayBurn − 1) × s.burn.uptime + combos.decayBurn × s.burn.expected) × (1 + s.freeze.expected) × (1 + s.stunUptime × stun.damageTaken) × max(0, 1 − (earthResistance ?? 0)/100)`
    - `decayDps(s, elements, earthResistance, track) = decayTickDamage × track.value("A-DECAY-TICK")`, ali samo kad je `s.decay.expected > 0`, inače 0 bez bilježenja
  - **`test-helpers.ts`:** `noStatuses(): StatusState`, sve na 0.

**Pravila za `computeStatuses`** za svaki status `s` iz `burn | freeze | shock | decay`:
1. **Izvori** su učinci `type: "status"` za taj status.
2. **Osnovni uptime** izvora `u₀`:
   - razred → `classUptime`
   - okidač `{ on, seconds }` → `procUptime(p, seconds, rateOfFire)`, gdje je `p` `critChance` (za `crit`) ili `blessedChance` (za `blessed`)
   - Konačni uptime izvora je `coverage(u₀, d)`, gdje je `d = durationFactor(effects, target.resistances[s])`.
3. **Vrijednost izvora:**
   - burn: `(magnitude ?? elements.burn.magnitude) × (affectedByBeads ? AP : 1) × P`
   - freeze: `(magnitude ?? elements.freeze.damageTaken) × P`, jer ga beadovi ne mijenjaju
   - shock: `chain × (affectedByBeads ? AP : 1) × P`
   - decay: `tick × (affectedByBeads ? AP : 1) × P × (1 + Σ decayTick)`

   Ovdje je `AP = ailmentPower(effects)`. Faktor `P` je `track.value("A-T-POWER")` kad je aktivan ključ `<s>PowerUp` i status ima izvor ili override, inače 1.
4. **Kombiniranje:** `line = expectedStrongest(izvori)`.
5. **Override.** Ako `track.optional("A-UPTIME-<S>")` vrati broj `o`:
   - `uptime = o`
   - `expected = o × osnovica`; osnovica je `strongest` ako postoji izvor
   - Bez izvora osnovica je `elements.burn.magnitude × AP × P` za burn i `elements.freeze.damageTaken × P` za freeze. Za shock i decay je 0.
6. **Stun:** `stunUptime` je 0 kad je aktivan `noStun`, inače `track.value("A-UPTIME-STUN")`.
7. **`anyUptime`** je `1 − Π(1 − uptime)` preko četiri statusa.
8. Kad barem dva statusa imaju uptime > 0, bilježi se `track.use("A-STATUS-IND")`.

- [ ] **Step 1: Napiši testove koji padaju.** `src/engine/target.test.ts`:

```ts
describe("targets", () => {
  it("builds the generic targets", () => {
    expect(crowdTarget(scenarioWith({ variant: "elite" }), tracker())).toMatchObject(
      { kind: "crowd", label: "crowd", rank: "Minor", powerful: false, eliteOrAscended: true, variant: "elite", extraTargets: 2, resistances: {} });
    expect(bossTarget(tracker())).toMatchObject(
      { kind: "boss", label: "boss", rank: "Familiar", powerful: true, eliteOrAscended: false, variant: "normal", extraTargets: 0 });
    expect(crowdTarget(scenarioWith({}), tracker({ "A-CROWD": 3.6 })).extraTargets).toBe(4);
  });
  it("marks powerful enemies", () => {
    const p = (slug: string, v: Variant = "normal", o = {}) => enemyTarget(slug, v, gameData, tracker(o), null)!.powerful;
    expect([p("anointer"), p("widow"), p("watch-commander"), p("sentinel"), p("handgunner")]).toEqual([true, true, true, false, false]);
    expect(p("handgunner", "elite")).toBe(false);
    expect(p("handgunner", "elite", { "A-POWERFUL": 1 })).toBe(true);
  });
  it("falls back to normal for variants an enemy lacks", () => {
    const warnings: EngineWarning[] = [];
    expect(enemyTarget("widow", "elite", gameData, tracker(), warnings)!.variant).toBe("normal");
    expect(enemyTarget("swordsman", "eliteAscended", gameData, tracker(), warnings)!.variant).toBe("eliteAscended");
    expect(enemyTarget("arcabusier", "eliteAscended", gameData, tracker(), null)!.variant).toBe("normal");
    expect(enemyTarget("no-such-enemy", "normal", gameData, tracker(), warnings)).toBeNull();
    expect(warnings).toEqual([{ code: "variantUnavailable", slug: "widow" }, { code: "unknownItem", slug: "no-such-enemy" }]);
  });
  it("multiplies variant health", () =>
    expect((["normal", "elite", "ascended", "eliteAscended"] as const).map((v) => variantHealthMultiplier(v, tracker()))).toEqual([1, 2, 2, 4]));
});
```

  `src/engine/status.test.ts`:

```ts
const fx = activeEffect;
const input = (effects: ActiveEffect[], over: Partial<StatusInput> = {}): StatusInput => ({
  effects, target: bossTarget(tracker()), critChance: 0.4, blessedChance: 0, rateOfFire: 10,
  tormentKeys: new Set(), elements: gameData.elements, track: tracker(), ...over,
});
const burn = (over = {}) => fx({ type: "status", status: "burn", uptime: "always", ...over });

describe("uptime helpers", () => {
  it("coverage", () => {
    expect([coverage(0.5, 1), coverage(1, 0.3), coverage(0.5, 0), coverage(0, 3)]).toEqual([0.5, 1, 0, 0]);
    expect(coverage(0.5, 2)).toBeCloseTo(0.75, 12);
    expect(coverage(0.75, 0.3)).toBeCloseTo(1 - 0.25 ** 0.3, 12);
  });
  it("procUptime", () => expect(procUptime(0.12, 3, 10)).toBeCloseTo(1 - 0.88 ** 30, 12));
  it("expectedStrongest", () => {
    expect(expectedStrongest([{ value: 0.25, uptime: 1 }, { value: 0.5, uptime: 0.5 }])).toEqual({ expected: 0.375, uptime: 1, strongest: 0.5 });
    expect(expectedStrongest([])).toEqual({ expected: 0, uptime: 0, strongest: 0 });
  });
  it("durationFactor never drops below zero", () => {
    const acute = fx({ type: "statusDuration", value: -0.7 });
    expect(durationFactor([acute], undefined)).toBeCloseTo(0.3, 12);
    expect(durationFactor([acute, fx({ type: "statusDuration", value: 0.25 })], undefined)).toBeCloseTo(0.55, 12);
    expect([durationFactor([], 50), durationFactor([], 100), durationFactor([], -100)]).toEqual([0.5, 0, 2]);
    expect(durationFactor([fx({ type: "statusDuration", value: -1.5 })], undefined)).toBe(0);
  });
});

describe("computeStatuses", () => {
  it("lets ailment power boost only bead-affected sources", () => {
    const acute = fx({ type: "ailmentPower", value: 1 });
    expect(computeStatuses(input([burn(), acute])).burn.expected).toBe(0.5);
    expect(computeStatuses(input([burn({ magnitude: 0.5, affectedByBeads: false }), acute])).burn.expected).toBe(0.5);
  });
  it("combines sources by the strongest active one", () =>
    expect(computeStatuses(input([burn(), burn({ magnitude: 0.5, uptime: "medium" })])).burn).toEqual({ uptime: 1, expected: 0.375, strongest: 0.5 }));
  it("shortens statuses by the target's status resistance", () => {
    const halberdier = enemyTarget("halberdier", "normal", gameData, tracker(), null)!;   // burn 50
    expect(computeStatuses(input([burn({ uptime: "medium" })], { target: halberdier })).burn.uptime).toBeCloseTo(1 - 0.5 ** 0.5, 12);
  });
  it("uses a proc uptime for Blessed Aim triggers", () =>
    expect(computeStatuses(input([burn({ uptime: { on: "blessed", seconds: 3 } })], { blessedChance: 0.12 })).burn.uptime)
      .toBeCloseTo(1 - 0.88 ** 30, 12));
  it("lets the player override uptimes", () => {
    const s = computeStatuses(input([], { track: tracker({ "A-UPTIME-BURN": 0.6, "A-UPTIME-DECAY": 0.6 }) }));
    expect(s.burn).toMatchObject({ uptime: 0.6, expected: 0.15 });
    expect(s.decay.expected).toBe(0);
  });
  it("handles stun", () => {
    expect(computeStatuses(input([])).stunUptime).toBe(0);
    expect(computeStatuses(input([], { track: tracker({ "A-UPTIME-STUN": 0.5 }) })).stunUptime).toBe(0.5);
    expect(computeStatuses(input([], { track: tracker({ "A-UPTIME-STUN": 0.5 }), tormentKeys: new Set(["noStun"]) })).stunUptime).toBe(0);
  });
  it("applies Torment status power", () =>
    expect(computeStatuses(input([burn()], { tormentKeys: new Set(["burnPowerUp"]) })).burn.expected).toBe(0.5));
  it("combines uptimes for the elemental bonus", () =>
    expect(computeStatuses(input([burn({ uptime: "medium" }), fx({ type: "status", status: "freeze", uptime: "medium" })])).anyUptime).toBe(0.75));
});

describe("status damage", () => {
  const state = (effects: ActiveEffect[]) => computeStatuses(input(effects));
  const shock = (chain: number) => fx({ type: "status", status: "shock", uptime: "always", chain });
  const decay = (tick: number) => fx({ type: "status", status: "decay", uptime: "always", tick });
  const e = gameData.elements;
  it("multiplies Burn, Freeze and Stun", () => {
    const freeze = fx({ type: "status", status: "freeze", uptime: "always" });
    expect(hitStatusFactor(state([burn()]), e)).toBe(1.25);
    expect(hitStatusFactor(state([freeze]), e)).toBe(1.5);
    expect(hitStatusFactor(state([burn(), freeze]), e)).toBe(1.875);
  });
  it("raises the Burn bonus ×2.3 on shocked targets", () => expect(hitStatusFactor(state([burn(), shock(0.3)]), e)).toBeCloseTo(1.575, 12));
  it("chains Shock only to extra targets", () => {
    expect(chainShare(state([shock(0.75)]), 2, undefined, e)).toBe(1.125);
    expect(chainShare(state([shock(0.75)]), 0, undefined, e)).toBe(0);
    expect(chainShare(state([shock(0.75)]), 2, 50, e)).toBe(0.5625);
  });
  it("adds Decay with tick rate, Necrosis and Earth resistance", () => {
    expect(decayDps(state([decay(15)]), e, undefined, tracker())).toBe(75);
    expect(decayDps(state([decay(15), fx({ type: "decayTick", value: 0.2 })]), e, undefined, tracker())).toBeCloseTo(90, 12);
    expect(decayDps(state([decay(15)]), e, 100, tracker())).toBe(0);
  });
});
```

  `src/engine/golden.test.ts`:

```ts
// Golden values from https://witchfire.wiki.gg/wiki/Elements (spec §9).
const beadFx = (slug: string) =>
  gameData.effects.find((x) => x.kind === "bead" && x.slug === slug)!.effects
    .filter((x) => x.type === "ailmentPower")
    .map((x) => activeEffect(x));
const apb = beadFx("ailment-power-bead-i");
const acute = beadFx("acute-ailment-bead");
const state = (effects: ActiveEffect[]) => computeStatuses({
  effects, target: bossTarget(tracker()), critChance: 0, blessedChance: 0, rateOfFire: 1,
  tormentKeys: new Set(), elements: gameData.elements, track: tracker(),
});
const always = (over: object) => activeEffect({ type: "status", uptime: "always", ...over } as EffectInput);

describe("wiki golden values", () => {
  it("bead multipliers: 1.25, 2 and 2.25", () =>
    expect([ailmentPower(apb), ailmentPower(acute), ailmentPower([...apb, ...acute])]).toEqual([1.25, 2, 2.25]));
  it("Burn magnitudes: 25 / 31.25 / 50 / 56.25 %", () =>
    expect([[], apb, acute, [...apb, ...acute]].map((b) => state([always({ status: "burn" }), ...b]).burn.expected))
      .toEqual([0.25, 0.3125, 0.5, 0.5625]));
  it("Decay with Burn: 15 × 1.25 × 1.5 = 28.125", () =>
    expect(decayTickDamage(state([always({ status: "decay", tick: 15 }), always({ status: "burn" })]), gameData.elements, undefined))
      .toBeCloseTo(28.125, 12));
  it("Shock bounces: Fatum 75 % then 37.5 %", () => {
    const fatum = state([always({ status: "shock", chain: 0.75 })]);
    expect(chainShare(fatum, 1, undefined, gameData.elements)).toBe(0.75);
    expect(chainShare(fatum, 2, undefined, gameData.elements) - 0.75).toBe(0.375);
  });
});
```

- [ ] **Step 2: Pokreni testove.** Očekivano je FAIL.
- [ ] **Step 3: Napravi `target.ts` i `status.ts`** po blokovima iznad.
  - U `status.ts` svaka formula ima komentar s izvorom, npr. `// https://witchfire.wiki.gg/wiki/Elements#Decay_and_Burn`.
  - Pravila i pretpostavke spominju se po id-u, npr. `// A-UPTIME: coverage model`.
- [ ] **Step 4: Provjeri.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add src/engine && git commit -m "feat: add engine targets and the status model with wiki golden tests"`.

---

### Task 6: Šteta po pogotku

**Files:**
- Create: `src/engine/hit.ts`
- Test: `src/engine/hit.test.ts`

**Interfaces:**
- Consumes: Task 4 i Task 5 (`Target`, `StatusState`, `ActiveEffect`, `appliesTo`, `classUptime`).
- Produces (`hit.ts`):
  - **Crit pomoćne funkcije:**
    - `critMultiplier(critDamagePct: number): number` vraća `critDamagePct / 100` (A-CRIT)
    - `blessedAimChance(effects, track)` vraća `min(1, max(0, track.value("A-BLESSED") + Σ blessedAim))`
    - `critChances(w, pBA, tormentKeys)`:
      - `noCrits` → `{ crit: 0, blessed: 0 }`
      - inače `{ crit: w + (1 − w)·pBA, blessed: (1 − w)·pBA }`
  - **`CritParams = { w; pBA; mc; critBonus; nonCritBonus; blessedBonus; critOnly: boolean; noCrits: boolean }`**
  - **`expectedCrit(p)`:**
    - kad je `noCrits`, vraća `1 + nonCritBonus`
    - inače neka je `c = mc × (1 + critBonus)` i `n = 1 + nonCritBonus`
    - vraća `(critOnly ? 0 : (1 − w)(1 − pBA)·n) + w·c + (1 − w)·pBA·c·(1 + blessedBonus)`
  - **`HitInput = { weapon; role; baseDamage: number; effects: readonly ActiveEffect[]; target: Target; statuses: StatusState; tormentKeys; elements: Elements; track }`**
  - **`expectedHit(input): HitBreakdown`**

**Pravila za `expectedHit`:**
1. **Ulazne vrijednosti:**
   - `w = track.value("A-WEAKSPOT")`
   - `pBA = blessedAimChance`
   - `mc = critMultiplier(weapon.critDamagePct)`
   - `critOnly` i `noCrits` dolaze iz ključeva Tormenta
   - Kad nije `noCrits`, bilježe se `A-WEAKSPOT`, `A-CRIT` i `A-BLESSED`.
2. **Aktivacija učinka `damage`** s vrijednošću `v` je `v × classUptime(uptime) × uvjet`. Učinak mora proći `appliesTo(appliesTo, role, weapon)`. Uvjet ovisi o kategoriji:
   - `burning` → `statuses.burn.uptime`
   - `frozen` → `statuses.freeze.uptime`
   - `elemental` → `statuses.anyUptime`
   - `powerful` → `target.powerful ? 1 : 0`
   - `eliteAscended` → `target.eliteOrAscended ? 1 : 0`
   - ostale kategorije → 1
3. **Zbrojevi po kategorijama (A-STACK):**
   - `crit` i `nonCrit` idu u `expectedCrit`.
   - `blessedHits` daje `blessedBonus`.
   - `bonusFactor = Π max(0, 1 + Σ)` preko kategorija `weapon`, `powerful`, `eliteAscended`, `burning`, `frozen`, `elemental` i `torment`.
   - Kategorija `torment` postoji kad je aktivan `rangedDamageUp` i `track.value("A-T1-SCOPE") ≥ 0.5`. Tada je jednaka `track.value("A-T-DMG")`.
   - Kad postoji barem jedan učinak `damage` ili kategorija `torment`, bilježi se `A-STACK`.
4. **Critical Burn.** Kad postoji `critOnStatus burn` i nije `noCrits`:
   - prvo se izračuna `allCrit = w·c + (1 − w)·c·(1 + pBA·blessedBonus)`
   - zatim `critFactor = (1 − u)·expectedCrit(...) + u·allCrit`, gdje je `u = statuses.burn.uptime`
5. **Otpornost.** `resistanceFactor = max(0, 1 − (target.resistances.physical ?? 0)/100)`.
6. **Domet:**
   - `rangeFactor` je 1, osim kad je aktivan `rangeRuleClose` a oružje nije Close, ili kad je aktivan `rangeRuleFar` a oružje je Close.
   - U oba slučaja množi se s `track.value("A-T-RANGE")`.
   - Uvijek se bilježi `A-FALLOFF`.
7. **Ostali dijelovi:**
   - `statusFactor = hitStatusFactor(statuses, elements)`
   - `base = baseDamage`
   - `expected` je umnožak svih dijelova

- [ ] **Step 1: Napiši testove koji padaju** (`src/engine/hit.test.ts`):

```ts
const base: CritParams = { w: 0.4, pBA: 0, mc: 1.5, critBonus: 0, nonCritBonus: 0, blessedBonus: 0, critOnly: false, noCrits: false };
describe("expectedCrit", () => {
  it("matches the spec formula", () => expect(expectedCrit(base)).toBeCloseTo(1.2, 12));
  it("adds Blessed Aim and Blessed Hits", () => expect(expectedCrit({ ...base, pBA: 0.2, blessedBonus: 0.5 })).toBeCloseTo(0.48 + 0.6 + 0.27, 12));
  it("drops non-critical hits under Torment IV", () => expect(expectedCrit({ ...base, pBA: 0.2, critOnly: true })).toBeCloseTo(0.78, 12));
  it("has no crits under Torment VI", () => expect(expectedCrit({ ...base, nonCritBonus: 0.2, noCrits: true })).toBeCloseTo(1.2, 12));
  it("applies crit and non-crit bonuses to their own hits", () =>
    expect(expectedCrit({ ...base, critBonus: 0.15, nonCritBonus: 0.2 })).toBeCloseTo(0.72 + 0.69, 12));
  it("matches the wiki example 38 × 1.34 ≈ 51", () => expect(Math.round(38 * critMultiplier(134))).toBe(51));
});

describe("critChances", () => {
  it("adds Blessed Aim outside weak spots", () => {
    const c = critChances(0.4, 0.2, new Set());
    expect(c.crit).toBeCloseTo(0.52, 12);
    expect(c.blessed).toBeCloseTo(0.12, 12);
  });
  it("is zero without crits", () => expect(critChances(0.4, 0.2, new Set(["noCrits"]))).toEqual({ crit: 0, blessed: 0 }));
});

describe("expectedHit", () => {
  const gun = testWeapon();   // damage 10, crit 150 %
  const hit = (effects: ActiveEffect[], over: Partial<HitInput> = {}) => expectedHit({
    weapon: gun, role: "main", baseDamage: gun.damage, effects, target: crowdTarget(scenarioWith({}), tracker()),
    statuses: noStatuses(), tormentKeys: new Set(), elements: gameData.elements, track: tracker(), ...over,
  });
  const dmg = (category: string, value: number, uptime = "always") => activeEffect({ type: "damage", category, value, uptime } as EffectInput);
  it("multiplies the parts", () => expect(hit([]).expected).toBeCloseTo(12, 12));
  it("adds within a category and multiplies across", () => {
    const effects = [dmg("weapon", 0.1), dmg("weapon", 0.15), dmg("powerful", 0.25)];
    expect(hit(effects, { target: bossTarget(tracker()) }).bonusFactor).toBeCloseTo(1.5625, 12);
    expect(hit(effects).bonusFactor).toBeCloseTo(1.25, 12);
  });
  it("weights conditional bonuses", () => {
    expect(hit([dmg("weapon", 0.4, "medium")]).bonusFactor).toBeCloseTo(1.2, 12);
    expect(hit([dmg("burning", 0.25)], { statuses: { ...noStatuses(), burn: { uptime: 0.5, expected: 0.125, strongest: 0.25 } } }).bonusFactor).toBeCloseTo(1.125, 12);
    expect(hit([dmg("elemental", 0.1)], { statuses: { ...noStatuses(), anyUptime: 0.75 } }).bonusFactor).toBeCloseTo(1.075, 12);
    expect(hit([dmg("eliteAscended", 1)], { target: crowdTarget(scenarioWith({ variant: "elite" }), tracker()) }).bonusFactor).toBe(2);
    expect(hit([activeEffect({ type: "damage", category: "weapon", value: -0.25, appliesTo: "main" })], { role: "backup" }).bonusFactor).toBe(1);
  });
  it("counts Blessed Aim beads", () =>
    expect(hit([activeEffect({ type: "blessedAim", value: 0.2 }), activeEffect({ type: "blessedHits", value: 0.5 })]).critFactor).toBeCloseTo(1.35, 12));
  it("applies physical resistance without going negative", () => {
    const enemy = (slug: string) => enemyTarget(slug, "normal", gameData, tracker(), null)!;
    expect(hit([], { target: enemy("grenadier") }).resistanceFactor).toBeCloseTo(0.65, 12);
    expect(hit([], { target: enemy("stone-golem") }).resistanceFactor).toBeCloseTo(0.4, 12);
    expect(hit([], { target: { ...enemy("husk"), resistances: { physical: 150 } } }).resistanceFactor).toBe(0);
  });
  it("applies the Torment range rules", () => {
    const close = testWeapon({ range: "Close" });
    expect(hit([], { tormentKeys: new Set(["rangeRuleClose"]) }).rangeFactor).toBe(0.5);
    expect(hit([], { weapon: close, tormentKeys: new Set(["rangeRuleClose"]) }).rangeFactor).toBe(1);
    expect(hit([], { weapon: close, tormentKeys: new Set(["rangeRuleFar"]) }).rangeFactor).toBe(0.5);
    expect(hit([], { tormentKeys: new Set(["rangeRuleClose"]), track: tracker({ "A-T-RANGE": 0.3 }) }).rangeFactor).toBe(0.3);
  });
  it("applies Torment I to your weapons unless A-T1-SCOPE is 0", () => {
    expect(hit([], { tormentKeys: new Set(["rangedDamageUp"]) }).bonusFactor).toBe(1.25);
    expect(hit([], { tormentKeys: new Set(["rangedDamageUp"]), track: tracker({ "A-T1-SCOPE": 0 }) }).bonusFactor).toBe(1);
  });
  it("counts every hit on a burning enemy as critical with Critical Burn", () =>
    expect(hit([activeEffect({ type: "critOnStatus", status: "burn" })],
      { statuses: { ...noStatuses(), burn: { uptime: 0.5, expected: 0, strongest: 0 } } }).critFactor).toBeCloseTo(0.5 * 1.2 + 0.5 * 1.5, 12));
  it("records the assumptions it uses", () => {
    const track = tracker();
    hit([], { track });
    expect(track.list().map((u) => u.id)).toEqual(["A-BLESSED", "A-CRIT", "A-FALLOFF", "A-WEAKSPOT"]);
  });
});
```

- [ ] **Step 2: Pokreni testove.** Očekivano je FAIL.
- [ ] **Step 3: Napravi `hit.ts`** po pravilima iznad, uz komentare s id-evima pretpostavki.
- [ ] **Step 4: Provjeri.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add src/engine && git commit -m "feat: add expected damage per hit"`.

---

### Task 7: Ciklus paljbe, municija i time to kill

**Files:**
- Create: `src/engine/cycle.ts`, `src/engine/ttk.ts`
- Test: `src/engine/cycle.test.ts`, `src/engine/ttk.test.ts`

**Interfaces:**
- Consumes: Task 4 (`ActiveEffect`, `appliesTo`, `classUptime`, `AssumptionTracker`, `variantHealthMultiplier` iz Taska 5) i `Target`.
- Produces:
  - **`cycle.ts`:**
    - `CycleResult = { rateOfFire; magSize; shotsPerMag; reloadSeconds; finalBulletBonus; totalShots; magazines; shellReload: boolean }`
    - `isShellReload(weapon) = (weaponType === "Shotgun" || weaponType === "Lever Action Rifle") && reloadSpeed < 1`
    - `fireCycle(weapon, role, effects, track): CycleResult`
    - `burstHitDps(eHit, c) = eHit × c.rateOfFire`
    - `sustainedShotsPerSecond(c)`: `c.shotsPerMag / (c.shotsPerMag / c.rateOfFire + c.reloadSeconds)`, ili 0 kad je `rateOfFire ≤ 0`
    - `sustainedHitDps(eHit, c)`: `(c.shotsPerMag + c.finalBulletBonus) × eHit / (c.shotsPerMag / c.rateOfFire + c.reloadSeconds)`, ili 0 kad je `rateOfFire ≤ 0`
    - `ammoEconomy(eHit, c, chainShare) = (c.totalShots + c.finalBulletBonus × c.magazines) × eHit × (1 + chainShare)`
  - **`ttk.ts`:**
    - `effectiveHealth(target, effects, tormentKeys, track): number | null` vraća `null` za mete bez `health`. Inače je to umnožak:
      - `health`
      - `variantHealthMultiplier(target.variant)`
      - Torment faktor: `healthUp` → × `A-T-HEALTH`; `healthDown` → ÷ `A-T-HEALTH`
      - `max(0, 1 + Σ enemyHealth)`

      Bilježi `A-GNOSIS-HP`, a uz aktivni ključ i `A-T-HEALTH`.
    - `timeToKill(health, perShot, c): { shots: number | null; seconds: number | null }`:
      - `{ null, null }` kad `perShot ≤ 0`, kad `perShot` nije konačan ili kad je `c.rateOfFire ≤ 0`
      - inače `shots = Math.ceil(health / perShot − 1e-9)`
      - i `seconds = (shots − 1) / c.rateOfFire + Math.floor((shots − 1) / c.shotsPerMag) × c.reloadSeconds`

**Pravila za `fireCycle`.** Učinke filtrira `appliesTo(…, role, weapon)`. Aktivacija je `classUptime(uptime)`, a bez polja `uptime` iznosi 1.
1. **Brzina paljbe:** `rateOfFire = weapon.rateOfFire × max(0, 1 + Σ rateOfFire·aktivacija)`.
2. **Spremnik:** `magSize = max(1, Math.round(weapon.magSize × max(0, 1 + Σ magSize)))`.
3. **Reload:**
   - Osnovni reload je `reloadSpeed × magSize` kad je `isShellReload` (bilježi `A-SHELL`), inače `reloadSpeed`.
   - Na osnovni reload primjenjuje se `max(0, 1 + Σ reloadTime·aktivacija)` i `(1 − f)`, gdje je `f = 1 − Π(1 − aktivacija)` preko učinaka `reloadFree`.
   - Uvijek se bilježe `A-ROF`, `A-RELOAD` i `A-HANDLING`.
4. **Pucnji po spremniku:** `save = min(0.9, Σ ammoSaveChance)` i `shotsPerMag = magSize / (1 − save)`.
5. **Zadnji metak:** `finalBulletBonus = Σ finalBullet`.
6. **Ukupna municija:**
   - `reserves = weapon.ammoReserves × max(0, 1 + Σ ammoReserves)`
   - `totalAmmo = (magSize + reserves) × max(0, 1 + Σ totalAmmo)`
   - `totalShots = totalAmmo / (1 − save)`
   - `magazines = totalAmmo / magSize`

- [ ] **Step 1: Napiši testove koji padaju.** `src/engine/cycle.test.ts`:

```ts
const gun = testWeapon();   // RoF 10, mag 20, reload 2, Auto, reserves 100
const cycle = (w = gun, effects: ActiveEffect[] = [], role: Role = "main", track = tracker()) => fireCycle(w, role, effects, track);

describe("fireCycle", () => {
  it("computes burst and sustained DPS", () => {
    expect(burstHitDps(12, cycle())).toBe(120);
    expect(sustainedHitDps(12, cycle())).toBe(60);
  });
  it("reloads shotguns and lever-action rifles shell by shell", () => {
    const track = tracker();
    expect(cycle(testWeapon({ weaponType: "Shotgun", reloadSpeed: 0.6, magSize: 6 }), [], "main", track).reloadSeconds).toBeCloseTo(3.6, 12);
    expect(cycle(testWeapon({ weaponType: "Lever Action Rifle", reloadSpeed: 0.6, magSize: 8 })).reloadSeconds).toBeCloseTo(4.8, 12);
    expect(cycle(testWeapon({ weaponType: "Shotgun", reloadSpeed: 2.5, magSize: 3 })).reloadSeconds).toBe(2.5);
    expect(track.list().map((u) => u.id)).toContain("A-SHELL");
  });
  it("applies fire-cycle effects", () => {
    expect(cycle(gun, [activeEffect({ type: "reloadTime", value: -0.3 })]).reloadSeconds).toBeCloseTo(1.4, 12);
    const rof = activeEffect({ type: "rateOfFire", value: 0.2, appliesTo: "nonAutomatic" });
    expect(cycle(gun, [rof]).rateOfFire).toBe(10);
    expect(cycle(testWeapon({ fireMode: "Single Shot" }), [rof]).rateOfFire).toBe(12);
    expect(cycle(gun, [activeEffect({ type: "magSize", value: 0.4 })]).magSize).toBe(28);
    expect(cycle(gun, [activeEffect({ type: "ammoSaveChance", value: 0.25 })]).shotsPerMag).toBeCloseTo(20 / 0.75, 12);
    expect(sustainedHitDps(12, cycle(gun, [activeEffect({ type: "finalBullet", value: 1 })]))).toBe(63);
    expect(cycle(gun, [activeEffect({ type: "reloadFree", uptime: "low" })]).reloadSeconds).toBe(1.5);
  });
  it("computes ammo per full load", () => {
    expect(ammoEconomy(12, cycle(), 0)).toBe(1440);
    expect(ammoEconomy(12, cycle(gun, [activeEffect({ type: "totalAmmo", value: 0.2 })]), 0)).toBeCloseTo(1728, 9);
    const depleted = activeEffect({ type: "ammoReserves", value: -0.5, appliesTo: "main" });
    expect(ammoEconomy(12, cycle(gun, [depleted]), 0)).toBe(840);
    expect(ammoEconomy(12, cycle(gun, [depleted], "backup"), 0)).toBe(1440);
    expect(ammoEconomy(12, cycle(), 0.5)).toBe(2160);
  });
});
```

  `src/engine/ttk.test.ts`:

```ts
const c = fireCycle(testWeapon(), "main", [], tracker());
describe("timeToKill", () => {
  it("counts shots and reloads from a full magazine", () => {
    expect(timeToKill(100, 12, c)).toEqual({ shots: 9, seconds: 0.8 });
    expect(timeToKill(240, 12, c)).toEqual({ shots: 20, seconds: 1.9 });
    const long = timeToKill(300, 12, c);
    expect(long.shots).toBe(25);
    expect(long.seconds).toBeCloseTo(2.4 + 2, 12);
  });
  it("returns null when no damage lands", () => {
    expect(timeToKill(100, 0, c)).toEqual({ shots: null, seconds: null });
    expect(timeToKill(100, Number.NaN, c)).toEqual({ shots: null, seconds: null });
  });
});
describe("effectiveHealth", () => {
  const swordsman = (v: Variant = "normal") => enemyTarget("swordsman", v, gameData, tracker(), null)!;
  const hp = (t: Target, keys: string[] = [], effects: ActiveEffect[] = []) =>
    effectiveHealth(t, effects, new Set(keys as TormentModifierKey[]), tracker());
  it("applies variants, Torments and Weakened Enemies", () => {
    expect([hp(swordsman()), hp(swordsman("elite")), hp(swordsman("eliteAscended"))]).toEqual([200, 400, 800]);
    expect(hp(swordsman(), ["healthUp"])).toBe(300);
    expect(hp(swordsman(), ["healthDown"])).toBeCloseTo(200 / 1.5, 9);
    expect(hp(swordsman(), [], [activeEffect({ type: "enemyHealth", value: -0.1 })])).toBeCloseTo(180, 9);
    expect(hp(bossTarget(tracker()))).toBeNull();
  });
});
```

- [ ] **Step 2: Pokreni testove.** Očekivano je FAIL.
- [ ] **Step 3: Napravi `cycle.ts` i `ttk.ts`** po pravilima iznad.
- [ ] **Step 4: Provjeri.** `npm test` → PASS. `npm run typecheck` → bez grešaka.
- [ ] **Step 5: Commitaj.** `git add src/engine && git commit -m "feat: add fire cycle, ammo economy and time to kill"`.

---

### Task 8: Procjena builda, uloge, oznake „in math“ i golden DPS

**Files:**
- Create: `src/engine/evaluate.ts`, `src/engine/mathStatus.ts`, `src/engine/index.ts`
- Modify: `src/engine/golden.test.ts`
- Test: `src/engine/evaluate.test.ts`, `src/engine/mathStatus.test.ts`

**Interfaces:**
- Consumes: Taskovi 4–7.
- Produces:
  - **`evaluate.ts`:**
    - `evaluateBuild(build: Build, scenario: Scenario, data: GameData): BuildResult`
    - `neutralSustainedDps(data, weaponSlug): number | null`: oružje u slotu `main`, odnosno `demonic` za demonska oružja, Mysterium 0, prazan build i `DEFAULT_SCENARIO`. Vraća `sustainedDps`, ili `null` za nepoznat slug.
  - **`mathStatus.ts`:**
    - `GENERIC_FIRE_MODES = ["Auto", "Semi-Auto", "Single Shot"] as const`
    - `itemMathStatus(data, kind: ItemKind, slug): MathStatus`:
      - `weapon` → `"in-math"`
      - `bead`, `arcanum`, `spell` i `magicalItem` → `math` iz unosa, ili `"not-in-math"` bez unosa
      - ostale vrste → `"not-in-math"`
    - `itemMathNote(data, kind, slug): string | null`
    - `isApproximate(data, weapon)`: `override.approximate` ako override postoji, inače `!GENERIC_FIRE_MODES.includes(weapon.fireMode)`
  - **`index.ts`** ponovno izvozi:
    - tipove iz `types.ts`
    - `evaluateBuild`, `neutralSustainedDps`
    - `itemMathStatus`, `itemMathNote`, `isApproximate`
    - `emptyBuild`, `DEFAULT_SCENARIO`, `DEFAULT_ATTRIBUTES`, `REFERENCE_ENEMIES`

**Tijek `evaluateBuild`:**
1. **Priprema.** Napravi `track = new AssumptionTracker(data.assumptions, scenario.overrides)` i `warnings = []`. Pozovi `resolveBuild`, a zatim `resolveTormentKeys`.
2. **Mete:**
   - **Primarna meta:** `enemyTarget(scenario.enemy, scenario.variant, …, warnings)` kad je `target === "enemy"`.
     - Ako je enemy `null` ili nepoznat, upozorenje (`unknownItem` iz `enemyTarget`) i pad na Crowd.
     - Za `"crowd"` je `crowdTarget`, za `"boss"` je `bossTarget`.
   - **Druga meta:** za Crowd je Boss, za Boss je Crowd, a za konkretnog neprijatelja isti neprijatelj.
3. **Uloge.** Main i Demonic mjere se na primarnoj meti, a Backup na drugoj.
4. **Procjena jednog oružja** `evaluateWeapon(rw, role, target)`, s `effects = effectsFor(resolved, role)`:
   1. Ako je uloga u `disabled`, vrati rezultat sa sljedećim vrijednostima:
      - `disabled: true` i sve brojke 0
      - `hit` je `{ base: 0, critFactor: 0, bonusFactor: 0, resistanceFactor: 0, rangeFactor: 0, statusFactor: 0, expected: 0 }`
      - `statuses` je `{ uptime: 0, magnitude: 0 }` za svih pet ključeva
      - `ttk` ima zapis `{ enemy: slug, variant: "normal", shots: null, seconds: null }` za svakog referentnog neprijatelja koji postoji u podacima
   2. `cycle = fireCycle(weapon, role, effects, track)`.
   3. Crit šanse: `w = track.value("A-WEAKSPOT")`, `pBA = blessedAimChance(effects, track)`, `chances = critChances(w, pBA, keys)`.
   4. `statuses = computeStatuses({ effects, target, critChance: chances.crit, blessedChance: chances.blessed, rateOfFire: cycle.rateOfFire, tormentKeys, elements, track })`.
   5. `hit = expectedHit({ …, baseDamage: rw.override?.damage ?? weapon.damage })`.
   6. Udio lanaca: `share = chainShare(statuses, target.extraTargets, target.resistances.air, elements)`. Kad je `share > 0` i `statuses.burn.uptime > 0`, bilježi se `A-SHOCK-BURN`. `A-CROWD` bilježi već `crowdTarget`.
   7. Komponente DPS-a:
      - `hitDps = sustainedHitDps(hit.expected, cycle)`
      - `chainDps = hitDps × share`
      - `dotDps = decayDps(statuses, elements, target.resistances.earth, track)`
      - `crowdHitDps = Σ crowdHitOnCrit.damage × target.extraTargets × chances.crit × sustainedShotsPerSecond(cycle)`
   8. Zbrojevi:
      - `sustainedDps = hitDps + chainDps + dotDps + crowdHitDps`
      - `burstDps = burstHitDps(hit.expected, cycle) × (1 + share) + dotDps + Σ crowdHitOnCrit.damage × target.extraTargets × chances.crit × cycle.rateOfFire`
      - `ammoEconomy = ammoEconomy(hit.expected, cycle, share)`
   9. `statuses` u rezultatu: `{ burn: { uptime, magnitude: strongest }, … , stun: { uptime: stunUptime, magnitude: elements.stun.damageTaken } }`.
   10. **Time to kill.** Za svaki slug iz `REFERENCE_ENEMIES` koji postoji u podacima:
       - meta je `enemyTarget(slug, scenario.variant, …, null)`
       - na toj meti računaju se statusi i pogodak kao u koracima 4–5
       - zatim `timeToKill(effectiveHealth(...)!, hit.expected, cycle)`
       - zapis je `{ enemy: slug, variant: <varijanta te mete>, shots, seconds }`
       - bilježi se `A-TTK`
   11. `approximate = isApproximate(data, weapon)`.
5. **Rezultat.** Vrati `{ main, backup, demonic, assumptionsUsed: track.list(), warnings, ammoRelevant: keys.has("noAmmoDrops") }`.

- [ ] **Step 1: Napiši testove koji padaju.** U `src/engine/golden.test.ts` dodaj:

```ts
// Hand-computed with the neutral build: Crowd, w = 0.4, Blessed Aim 0, Mysterium 0 (spec §9).
const solo = (slug: string, slot: "main" | "demonic" = "main") => {
  const weapons = slot === "main" ? { main: { slug, mysterium: 0 as const }, backup: null, demonic: null } : { main: null, backup: null, demonic: slug };
  return evaluateBuild(buildWith({ weapons }), DEFAULT_SCENARIO, gameData)[slot]!;
};
describe("hand-computed DPS", () => {
  it("All-Seeing Eye (bolt action)", () => {
    const r = solo("all-seeing-eye");
    expect(r.hit.expected).toBeCloseTo(38 * (0.6 + 0.4 * 1.34), 9);
    expect(r.burstDps).toBeCloseTo(38 * 1.136 * 1, 9);
    expect(r.sustainedDps).toBeCloseTo((6 * 38 * 1.136) / (6 / 1 + 4), 9);
  });
  it("Angelus (auto rifle)", () => expect(solo("angelus").sustainedDps).toBeCloseTo((70 * 13 * 1.072) / (70 / 8.3 + 4), 9));
  it("Echo (shotgun, shell reload)", () => expect(solo("echo").sustainedDps).toBeCloseTo((6 * 95 * 1.04) / (6 / 1.7 + 0.6 * 6), 9));
  it("Vulture per full load", () => expect(solo("vulture", "demonic").ammoEconomy).toBeCloseTo((5 + 10) * 200 * 1.2, 9));
  it("Tempest uses its override damage", () => expect(solo("tempest", "demonic").ammoEconomy).toBeCloseTo((40 + 120) * 19.175 * 1.12, 9));
});
```

  `src/engine/evaluate.test.ts`:

```ts
const pick = (slug: string) => ({ slug, mysterium: 0 as const });
describe("evaluateBuild", () => {
  const cainBuild = buildWith({ gnosis: 1, beads: ["bead-of-cain"], attributes: { ...DEFAULT_ATTRIBUTES, Faith: 100 },
    weapons: { main: pick("angelus"), backup: pick("midas"), demonic: "vulture" } });
  it("measures Main on the chosen target and Backup on the other one", () => {
    const crowd = evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData);
    expect([crowd.main!.target, crowd.backup!.target, crowd.demonic!.target]).toEqual(["crowd", "boss", "crowd"]);
    expect([crowd.main!.hit.bonusFactor, crowd.backup!.hit.bonusFactor]).toEqual([1, 1.25]);
    const boss = evaluateBuild(cainBuild, scenarioWith({ target: "boss" }), gameData);
    expect([boss.main!.hit.bonusFactor, boss.backup!.hit.bonusFactor]).toEqual([1.25, 1]);
    const widow = evaluateBuild(cainBuild, scenarioWith({ target: "enemy", enemy: "widow" }), gameData);
    expect([widow.main!.target, widow.backup!.target]).toEqual(["widow", "widow"]);
    expect(widow.main!.hit.resistanceFactor).toBeCloseTo(0.45, 12);
  });
  it("gives time to kill for the reference enemies", () =>
    expect(evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData).main!.ttk.map((t) => t.enemy)).toEqual(["swordsman", "grenadier", "galley-slave"]));
  it("survives a messy build", () => {
    const r = evaluateBuild(buildWith({
      weapons: { main: pick("vulture"), backup: pick("echo"), demonic: "no-such-demonic" },
      beads: ["no-such-bead", "health-bead-i", "health-bead-ii"], arcana: [{ slug: "accelerant", tier: -2 }],
    }), scenarioWith({ target: "enemy", enemy: "no-such-enemy", variant: "ascended" }), gameData);
    expect(r.warnings).toEqual([
      { code: "wrongSlot", slug: "vulture" }, { code: "unknownItem", slug: "no-such-demonic" }, { code: "unknownItem", slug: "no-such-bead" },
      { code: "beadRequirementsUnmet", slug: "health-bead-ii" }, { code: "tierClamped", slug: "accelerant" },
      { code: "unknownItem", slug: "no-such-enemy" },
    ]);
    expect([r.main, r.demonic]).toEqual([null, null]);
    expect(r.backup!.target).toBe("boss");
    expect(Number.isFinite(r.backup!.sustainedDps)).toBe(true);
  });
  it("returns zero damage and no time to kill when no hit can count", () => {
    const r = evaluateBuild(buildWith({ weapons: { main: pick("angelus"), backup: null, demonic: null } }),
      scenarioWith({ torment: "iv", overrides: { "A-WEAKSPOT": 0 } }), gameData).main!;
    expect([r.burstDps, r.sustainedDps, r.ammoEconomy]).toEqual([0, 0, 0]);
    expect(r.ttk.every((t) => t.shots === null && t.seconds === null)).toBe(true);
  });
  it("zeroes a silenced Backup weapon", () => {
    const r = evaluateBuild(buildWith({ weapons: { main: pick("angelus"), backup: pick("midas"), demonic: null },
      arcana: [{ slug: "silent-secondary", tier: 0 }] }), DEFAULT_SCENARIO, gameData);
    expect(r.backup).toMatchObject({ disabled: true, sustainedDps: 0, burstDps: 0 });
  });
  it("is deterministic", () => {
    const a = evaluateBuild(cainBuild, scenarioWith({ torment: "vii" }), gameData);
    expect(evaluateBuild(cainBuild, scenarioWith({ torment: "vii" }), gameData)).toEqual(a);
  });
  it("lists the assumptions it used", () => {
    const ids = evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData).assumptionsUsed.map((u) => u.id);
    expect(ids).toEqual([...new Set(ids)].sort());
    expect(ids).toEqual(expect.arrayContaining(["A-CROWD", "A-ROSARY-SLOTS", "A-TTK", "A-WEAKSPOT"]));
    expect(ids).not.toContain("A-UPTO");
    expect(evaluateBuild(cainBuild, scenarioWith({ ignoreAttributes: true }), gameData).assumptionsUsed.map((u) => u.id)).toContain("A-UPTO");
  });
  it("flags ammo for Torment VII", () => {
    expect(evaluateBuild(cainBuild, scenarioWith({ torment: "vii" }), gameData).ammoRelevant).toBe(true);
    expect(evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData).ammoRelevant).toBe(false);
  });
  it("gives the neutral DPS for the Library", () => {
    expect(neutralSustainedDps(gameData, "all-seeing-eye")).toBeCloseTo((6 * 38 * 1.136) / 10, 9);
    expect(neutralSustainedDps(gameData, "vulture")).toBeGreaterThan(0);
    expect(neutralSustainedDps(gameData, "no-such-gun")).toBeNull();
  });
});
```

  `src/engine/mathStatus.test.ts`:

```ts
describe("math labels", () => {
  it("labels items", () => {
    expect(itemMathStatus(gameData, "weapon", "koschei")).toBe("in-math");
    expect(itemMathStatus(gameData, "bead", "ailment-power-bead-i")).toBe("in-math");
    expect(itemMathStatus(gameData, "bead", "bead-of-barachiel")).toBe("partial");
    expect(itemMathStatus(gameData, "bead", "sprint-bead")).toBe("not-in-math");
    expect(itemMathStatus(gameData, "arcanum", "putrefaction")).toBe("not-in-math");
    expect(itemMathNote(gameData, "arcanum", "putrefaction")).toMatch(/max health/);
    expect(itemMathNote(gameData, "bead", "sprint-bead")).toBeNull();
    expect(itemMathStatus(gameData, "melee", "katar")).toBe("not-in-math");
  });
  it("marks approximate weapons", () => {
    const approx = (slug: string) => isApproximate(gameData, gameData.weapons.find((w) => w.slug === slug)!);
    expect(["koschei", "martyr", "falling-star", "tempest", "judgment", "all-seeing-eye"].map(approx))
      .toEqual([true, true, true, false, false, false]);
  });
});
```

- [ ] **Step 2: Pokreni testove.** Očekivano je FAIL.
- [ ] **Step 3: Napravi `evaluate.ts`, `mathStatus.ts` i `index.ts`** po tijeku iznad.
- [ ] **Step 4: Provjeri.**
  - `npm test` → PASS. `npm run typecheck` → bez grešaka.
  - Provjeri čistoću enginea: `grep -rEn 'from "(react|react-router)"|from "\.\./data"|data/index|features/' src/engine --include=*.ts | grep -v '\.test\.ts\|test-helpers'` ne smije ništa ispisati.
- [ ] **Step 5: Commitaj.** `git add src/engine && git commit -m "feat: evaluate builds by role with golden DPS tests and math labels"`.

---

### Task 9: Stranica „How it's calculated“

**Files:**
- Create: `src/features/math/MathPage.tsx`, `src/features/math/MathPage.module.css`
- Modify: `src/app/AppRoutes.tsx` (ruta `math` renderira `<MathPage />`, a ne `Placeholder`)
- Test: `src/features/math/MathPage.test.tsx`

**Interfaces:**
- Consumes: `gameData` (`assumptions`, `elements`) iz `src/data`.
- Produces: `MathPage()` bez propsa.

**Sadržaj stranice** (engleski, sažeto, kratke rečenice, spec §7.6):
- `<h1>How it's calculated</h1>` i uvod: „Every number comes from the Witchfire Wiki or from an assumption listed below. The same build always gives the same result.“
- Odjeljci (`<h2>`) idu ovim redom:
  1. Damage per hit
  2. Critical hits
  3. Bonuses
  4. Fire cycle
  5. Status effects
  6. Targets
  7. Time to kill
  8. Build roles
  9. Not in math
  10. Assumptions
- **Formule** idu u `<p className={styles.formula}><code>…</code></p>`. Tekst je točno ovaj:
  1. `E_hit = D × crit × bonuses × (1 − resistance) × range × status`
  2. `crit = (1 − w)(1 − b) × n + w × c + (1 − w) × b × c × (1 + h)`
  3. `bonuses = Π (1 + Σ bonuses of one category)`
  4. `burst DPS = E_hit × fire rate`
  5. `sustained DPS = (magazine + final bullet bonus) × E_hit ÷ (magazine ÷ fire rate + reload)`
  6. `ammo per load = (magazine + reserves) × E_hit`
  7. `uptime = 1 − (1 − u)^d`
  8. `status = (1 + Burn) × (1 + Freeze) × (1 + Stun)`
  9. `Decay tick with Burn = tick × (1 + Burn) × 1.5`
  10. `shots = ⌈health ÷ E_hit⌉ · time = (shots − 1) ÷ fire rate + reloads × reload`
- **Objašnjenja ispod formula** su po jedna rečenica. Moraju navesti:
  - `w`, `b`, `c`, `n` i `h`
  - pravila Tormenta IV i VI
  - Shell reload
  - Burn kao +25 % × ailment power (1 + 0,25 + 1,0)
  - Freeze kao +50 % i Stun kao +100 %
  - Shock lance kao `c`, `c/2`, … samo za Crowd
  - Decay ×5 u sekundi
  - Crowd, Boss i konkretnog neprijatelja
  - uloge Main, Backup i Demonic iz spec §6.10
- **Brojke** 0,25, 0,5, 1, 0,5, 1,5 i 2,3 čitaju se iz `gameData.elements`, a ne upisuju ručno.
- **„Not in math“** je kratki popis:
  - izravna šteta spellova
  - melee
  - incense
  - prophecies i omens
  - učinak atributa na statove osim upisanog Blessed Aima
  - učinci koji ovise o ubojstvima, lightning boltovima, maksimalnom HP-u, promašajima ili igračevu zdravlju
- **Tablica pretpostavki:** `<table aria-labelledby="assumptions-heading">`, s `<h2 id="assumptions-heading">Assumptions</h2>`. Stupci su ID, Assumption, Default, Status i Used in.
  - Stupac Assumption sadrži naslov, a ispod njega objašnjenje i obrazloženje u `--text-muted`.
  - Stupac Default prikazuje `display`.
  - Stupac Status prikazuje oznaku `wiki`, `assumed`, `measured` ili `game-files`. Za zapise s `source` oznaka je link na izvor (`target="_blank" rel="noreferrer noopener"`).
- **Stil:**
  - Formule su u panelu s `--panel` i `--line`, a `<code>` koristi serif font i lining tabular brojke.
  - Oznaka statusa za `assumed` koristi `--warn-text` na `--warn-bg`, a za `wiki` koristi `--gold`.

- [ ] **Step 1: Napiši testove koji padaju** (`src/features/math/MathPage.test.tsx`):

```tsx
const renderPage = () => render(<MemoryRouter><MathPage /></MemoryRouter>);
describe("MathPage", () => {
  it("shows the formulas", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "How it's calculated" })).toBeInTheDocument();
    for (const f of ["E_hit = D × crit × bonuses × (1 − resistance) × range × status", "uptime = 1 − (1 − u)^d",
      "Decay tick with Burn = tick × (1 + Burn) × 1.5"]) expect(screen.getByText(f)).toBeInTheDocument();
  });
  it("lists every assumption with its default and status", () => {
    renderPage();
    const rows = within(screen.getByRole("table", { name: "Assumptions" })).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(gameData.assumptions.length);
    const weakspot = rows.find((r) => within(r).queryByText("A-WEAKSPOT"))!;
    expect(within(weakspot).getByText("40 %")).toBeInTheDocument();
    expect(within(weakspot).getByText("assumed")).toBeInTheDocument();
    const crit = rows.find((r) => within(r).queryByText("A-CRIT"))!;
    expect(within(crit).getByRole("link", { name: "wiki" })).toHaveAttribute("href", "https://witchfire.wiki.gg/wiki/Game_Mechanics#Critical_Hit");
  });
});
```

- [ ] **Step 2: Pokreni testove.** Očekivano je FAIL. Test rute u `AppRoutes.test.tsx` i dalje mora proći, jer naslov ostaje „How it's calculated“.
- [ ] **Step 3: Napravi stranicu i rutu.**
- [ ] **Step 4: Provjeri.**
  - `npm test` → PASS. `npm run typecheck` → bez grešaka. `npm run build` → bez grešaka.
  - Napravi screenshot `#/math` u headless Edgeu (naredba je u `STATUS.md`) i usporedi ga sa `style.html` iz odobrenih skica: serif font, zlatni naglasak, čitljiv kontrast.
- [ ] **Step 5: Commitaj.** `git add src && git commit -m "feat: add the How it's calculated page"`.

---

### Task 10: Library: oznake „in math“, DPS stupac, ispravak „Damage“ i Gnosis

**Files:**
- Modify:
  - `src/features/library/ItemCard.tsx`, `WeaponTable.tsx`, `search.ts`, `LibraryPage.module.css`, `LibraryPage.test.tsx`, `search.test.ts`
  - `src/data/0.9.6/curated/gnosis.json`: iz razina V i VI briše se polje `notes`
- Create: `src/features/library/GnosisTable.test.tsx`
- Test: navedene test datoteke

**Interfaces:**
- Consumes: `itemMathStatus`, `itemMathNote`, `isApproximate` i `neutralSustainedDps` iz `src/engine`; `gameData`.
- Produces:
  - `WeaponSortKey` dobiva `"dps"`
  - novi potpis `sortWeapons(weapons, key, dir, dps?: ReadonlyMap<string, number>)`: za `"dps"` uspoređuje `dps.get(slug) ?? 0`, uz izjednačenje po imenu

**Pravila:**
- **ItemCard.** Kartice beads, arcana, spells, items, melee, incense i prophecies dobivaju zadnji red `<p className={styles.mathLine}>` prije wiki linka.
  - Vrste se preslikavaju ovako: beads → bead, arcana → arcanum, spells → spell, items → magicalItem, melee → melee, incense → incense, prophecies → prophecy.
  - Tekst ovisi o oznaci i bilješci:
    - `in-math` s bilješkom: „In math: {note}“
    - `partial` s bilješkom: „Partly in math: {note}“
    - `not-in-math` s bilješkom: „Not in math: {note}“
    - bez bilješke samo „In math“, „Partly in math“ ili „Not in math“
  - Dio prije dvotočke je u `<span className={styles.mathLabel}>` (`--gold`), a ostatak u `--text-muted`.
  - Kartice neprijatelja nemaju taj red.
- **Neprijatelji.** Red „Gnosis · Health · Damage“ izostavlja „Damage …“ kad je `damage` prazan string.
- **WeaponTable.** Dodaj zadnji sortabilni numerički stupac „DPS“.
  - Vrijednost je `neutralSustainedDps(gameData, slug)` zaokružena na jednu decimalu (`toFixed(1)`).
  - Za `isApproximate` ispred broja dolazi `≈`, uz `<span className={styles.visuallyHidden}>approximate </span>`.
  - Mapa DPS-a računa se jednom, u `useMemo`.
  - Ispod postojeće bilješke dolazi druga: „DPS: sustained damage per second with no beads, spells, items or Mysteria, 40 % weak spot hits, against a Crowd. ≈ marks an approximate fire mode. <Link to="/math">How it's calculated</Link>“.
- **Gnosis.** `GnosisTable` ostaje kakav jest, jer i dalje podržava bilješke. Test bilješki seli se u `GnosisTable.test.tsx`, s vlastitim podacima.

- [ ] **Step 1: Napiši testove koji padaju.** U `LibraryPage.test.tsx` zamijeni test „marks the rosary slots …“ ovim testom i dodaj ostale:

```tsx
it("shows rosary slots per Gnosis level without notes", () => {
  renderAt("/library/gnosis");
  expect(bodyRows().map((row) => within(row).getAllByRole("cell")[1]!.textContent)).toEqual(["1", "2", "3", "4", "4", "5", "5", "5"]);
  expect(screen.queryByText("†")).not.toBeInTheDocument();
});
it("shows the math label on item cards", () => {
  renderAt("/library/beads");
  const card = (name: string) => screen.getByRole("article", { name });
  expect(within(card("Ailment Power Bead I")).getByText(/Burn, Decay and Shock chains ×1\.25\./)).toHaveTextContent("In math: Burn, Decay and Shock chains ×1.25.");
  expect(card("Bead of Barachiel")).toHaveTextContent("Partly in math: +25 % weapon damage after ammo pickups");
  expect(card("Sprint Bead")).toHaveTextContent("Not in math");
});
it("leaves the math label off enemy cards and hides an empty damage value", () => {
  renderAt("/library/enemies");
  const bloater = screen.getByRole("article", { name: "Bloater" });
  expect(bloater).toHaveTextContent("Gnosis 4 · Health 350");
  expect(bloater).not.toHaveTextContent("Damage");
  expect(bloater).not.toHaveTextContent("in math");
});
it("shows and sorts the neutral DPS of weapons", async () => {
  const user = userEvent.setup();
  renderAt("/library/weapons");
  const dpsCell = (name: string) => within(bodyRows().find((r) => within(r).queryByRole("link", { name }))!).getAllByRole("cell").at(-1)!;
  expect(dpsCell("All-Seeing Eye")).toHaveTextContent("25.9");
  expect(dpsCell("Koschei")).toHaveTextContent(/^approximate ≈/);
  await user.click(screen.getByRole("button", { name: /DPS/ }));
  await user.click(screen.getByRole("button", { name: /DPS/ }));
  const values = bodyRows().map((r) => Number(within(r).getAllByRole("cell").at(-1)!.textContent!.replace(/[^\d.]/g, "")));
  expect(values).toEqual([...values].sort((a, b) => b - a));
});
```

  `GnosisTable.test.tsx` preuzima stare provjere (oznaka †, „see note“ u ćeliji rosary slotova i bilješka ispod tablice) na vlastitim podacima: dvije razine s istim `notes` i jedna bez. U `search.test.ts` dodaj:

```ts
it("sorts weapons by DPS from a map", () => {
  const ws = [testWeapon({ slug: "a", name: "A" }), testWeapon({ slug: "b", name: "B" }), testWeapon({ slug: "c", name: "C" })];
  const dps = new Map([["a", 5], ["b", 9], ["c", 5]]);
  expect(sortWeapons(ws, "dps", "desc", dps).map((w) => w.slug)).toEqual(["b", "a", "c"]);
});
```

- [ ] **Step 2: Pokreni testove.** Očekivano je FAIL.
- [ ] **Step 3: Napravi izmjene** po pravilima iznad, i obriši `notes` iz `gnosis.json` za V i VI.
- [ ] **Step 4: Provjeri.**
  - `npm test` → PASS. `npm run typecheck` → bez grešaka. `npm run build` → bez grešaka.
  - Napravi screenshotove `#/library/weapons` i `#/library/beads` u headless Edgeu. DPS stupac mora stati u tablicu, a red „In math“ mora biti čitljiv i na razini ostalog prigušenog teksta.
- [ ] **Step 5: Commitaj.** `git add src && git commit -m "feat: show math labels and neutral DPS in the Library"`.

---

## Završna provjera faze 2

- `npm test` → svi testovi prolaze, uz 119 iz faze 1.
- `npm run typecheck` i `npm run build` → bez grešaka. Zabilježi veličinu JS-a radi stavke o lijenom chunku za fazu 4.
- Provjera čistoće enginea iz Taska 8, koraka 4, ne ispisuje ništa.
- `git log --format=%B <base>..HEAD | grep -ci co-authored` → 0.
- `git show <rev>:<file> | tr -cd '\r' | wc -c` → 0 za nove datoteke.
- Ručno pogledaj screenshotove:
  - `#/math`
  - `#/library/weapons`
  - `#/library/beads`
  - `#/library/gnosis`, koji više nema oznaku †
- Ažuriraj `docs/superpowers/STATUS.md`:
  - stanje i brojke testova
  - odluke iz ovog plana i one donesene tijekom izvođenja
  - sljedeći korak, plan faze 3 (planer)
