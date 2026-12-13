# Stil igre u buildovima, prvi dio — plan izvedbe

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** stilovi igre (Long range, Close range, Hit and run) kao pravila za Torment buildove i builder.
- Torments uvijek slijedi prolaznost: svaki Torment ima zadani stil, bez „Any“.
- Builder dobiva iste stilove i „Any“, koji radi kao danas.
- Kartice pokazuju trošak stamine.
- `#/math` objašnjava pravila.

**Architecture:**
- **Pravila stila** su čista logika u novoj datoteci `src/features/optimizer/styles.ts`.
- **Postojeća pretraga** (`SearchSpec` u `search.ts`) ih prima kroz svoje poluge: popise kandidata, zaključane beadove i udaljenost u scenariju.
- **Torments:** `TormentSettings` dobiva `style`. Zadane postavke uključuju zadani stil Tormenta i zaključan Ailment Immunity, a spremljeni buildovi (`torment-builds.json`) se ponovno izračunaju.
- **Builder:** `buildAround` dobiva stil kroz opcije, a prijedlog dobiva napomene.
- **Podaci o stamini** dolaze iz izvoza podataka igre.

**Tech Stack:** React 19, react-router (HashRouter), TypeScript 7, zod 4, Vitest 5 + jsdom + Testing Library, CSS Modules, tsx skripte.

**Spec:** `docs/superpowers/specs/2026-12-13-buildfire-playstyles-design.md` (odobren). Plan pokriva prvi dio. Drugi dio (Hangfireova eksplozija, §5.8) dobiva vlastiti plan.

**Odluke plana** (gdje dizajn ostavlja izbor graditelju, §7):
- **Konstante.** Pravila stila su konstante u `styles.ts`, a ne kurirani JSON, jer ih koristi samo kod i testovi ih drže na mjestu.
- **Trošak pri nišanjenju** prikazuje se bez jedinice („5 while aiming“). Polje `StaminaDrainOnTargeting` je raspon Min–Max, a jedinica nije zapisana (dizajn §5.5 dopušta tekst bez jedinice).
- **Adresa.** Stil se ne sprema u adresu, isto kao ostale postavke stranice Torments danas.

## Global Constraints

- Engleski tekst u aplikaciji, točno kako je dan u planu. Hrvatski samo u dokumentima projekta.
- Znak minus je U+2212, a između broja i jedinice (`m`, `%`) ide NBSP (U+00A0), kao u `src/features/planner/format.ts` (`formatMeters`).
- Testovi se pokreću iz korijena: `cd C:/Projekti/Buildfire && npx vitest run`. Prije svakog commita sve prolazi i `npx tsc --noEmit -p .` je čist.
  - Vitest ponekad u naletima padne u svim datotekama s „Vitest failed to find the current suite“ (STATUS). Kod nije kriv: tada se prolaz ponovi jednom, a oba prolaza navedu se u izvještaju.
- `npm run build` prolazi, a najveći chunk je ispod 500 kB.
- Planer i builder s „Any“ računaju isto kao prije: postojeći testovi buildera i planera prolaze bez izmjene očekivanja.
- `src/data/0.9.6/torment-builds.json` se namjerno mijenja u Tasku 3, za sve Tormente. Nijedan drugi task ga ne smije mijenjati.
- Commitovi s lokalnim autorom „Buildfire dev“: nikad Co-Authored-By, nikad spominjanje AI-ja. Git postavke se ne diraju i ništa se ne pusha.
- Sve datoteke su UTF-8 s LF, bez CR. Nikad PowerShell `Set-Content` ni `Out-File`.
- `data-raw/` se samo čita.
  - Izvoz `npm run data:game` ga čita, i to je dopušteno.
  - Ništa se tamo ne piše i ne pokreće, i ne radi se `cd` u tu mapu.
- Port 5173 je vlasnikov dev server i ne dira se. Procesi se nikad ne gase po imenu.

## Review Focus

1. **Zastarjeli spremljeni buildovi.** Kad se promijeni tablica zadanih stilova, zaključavanje ili pravila, `torment-builds.json` više ne odgovara zadanim postavkama.
   - Očekivano: test pada.
   - Test u Tasku 3: svaki spremljeni build poštuje pravila zadanog stila svog Tormenta, a rezultat mu se ponovno izračuna isto.
2. **Alpha s modifikatorom `rangeRuleClose`.**
   - Zadani stil postaje Close range.
   - Stil koji je igrač sam izabrao ostaje kad se modifikatori promijene.
   - Test u Tasku 4.
3. **Builder s malo mjesta na krunici ili premalim atributima.** Obavezni bead se ne izgubi potiho: prijedlog to navodi. Test u Tasku 5.
4. **Igrač je u planeru zadao udaljenost.** Ona vrijedi i uz stil, a prijedlog je ne mijenja. Test u Tasku 5.
5. **Novo oružje (npr. s 1.0) s troškom stamine, a nije Sniper Rifle ni Shotgun.** Pravilo ne smije tiho propustiti takvo oružje. Test podataka u Tasku 2 pada i traži odluku.

---

### Task 1: Podaci o stamini iz datoteka igre

**Files:**
- Modify: `scripts/data/game/extract-weapons.ts`, `scripts/data/game/extract-weapons.test.ts`
- Modify: fixture datoteke u `scripts/data/game/fixtures/Content/Gameplay/Weapons/Data/` (`Archetypes.json`, `TestAttribData.json`)
- Modify: `src/data/schema.ts` (`GameWeaponSchema`, `GameWeaponTierSchema`)
- Regenerate: `src/data/0.9.6/game/weapons.json` (naredbom `npm run data:game`)
- Test: `src/data/index.test.ts`

**Interfaces:**
- Produces:
  - `GameWeapon.staminaAimDrain: { min: number; max: number }`, iz polja `StaminaDrainOnTargeting` u `Archetypes.json`;
  - `GameWeaponTier.staminaFireCost: number`, iz polja `StaminaFireCost` u retku razine u `*AttribData.json`.
  - Oba su ≥ 0 i dostupna su u `gameData.game.weapons`.

- [ ] **Step 1: Napiši testove koji padaju**
  - `extract-weapons.test.ts`:
    - fixture `Archetypes.json` dobiva `"StaminaDrainOnTargeting": { "Min": 5, "Max": 10 }`;
    - `TestAttribData.json` dobiva `"StaminaFireCost": 10`;
    - test očekuje `staminaAimDrain` `{ min: 5, max: 10 }` i `staminaFireCost` 10 na razini;
    - redak bez polja daje grešku izvoza (`GameDataError`), kao i za druga obavezna polja.
  - `src/data/index.test.ts`, test „holds the stamina costs from the game files“. Za razinu Common očekuje točno ove vrijednosti:

| slug | `staminaFireCost` | `staminaAimDrain` |
|---|---|---|
| oracle | 30 | 5–5 |
| hailstorm | 30 | 5–5 |
| basilisk | 10 | 5–10 |
| judgment | 16 | 0–0 |
| tribunal | 16 | 0–0 |
| echo | 13 | 0–0 |
| psychopomp | 10 | 0–0 |

    Za sva ostala oružja obje vrijednosti su 0.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run scripts/data/game/extract-weapons.test.ts src/data/index.test.ts`
Expected: FAIL, jer polja ne postoje.

- [ ] **Step 3: Implementiraj**
  - u `extractOne`: `staminaAimDrain: range(a, "StaminaDrainOnTargeting", ctx)`;
  - u `readTier`: `staminaFireCost: readNumber(r, "StaminaFireCost", ctx, f)`;
  - shema: `staminaAimDrain: MinMaxSchema` i `staminaFireCost: z.number().min(0)`.

- [ ] **Step 4: Ponovi izvoz i provjeri diff**

Run: `cd C:/Projekti/Buildfire && npm run data:game && git status --short`
Expected: promijenjen je samo `src/data/0.9.6/game/weapons.json`.
- Ako se promijeni bilo što drugo, stani i javi BLOCKED s popisom datoteka.
- Diff `weapons.json` smije dodati samo nova polja.

- [ ] **Step 5: Svi testovi, typecheck, commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`

```bash
git add scripts/data/game src/data/schema.ts src/data/0.9.6/game/weapons.json src/data/index.test.ts
git commit -m "feat: export the stamina cost of firing and aiming for each weapon"
```

### Task 2: Pravila stila

**Files:**
- Create: `src/features/optimizer/styles.ts`, `src/features/optimizer/styles.test.ts`
- Modify: `src/data/0.9.6/curated/assumptions.json` (nova `A-STYLE-RANGE`), `src/data/index.test.ts`

**Interfaces:**
- Consumes: `staminaAimDrain` i `staminaFireCost` iz Taska 1; `formatMeters` iz `src/features/planner/format.ts`.
- Produces (sve u `styles.ts`):

```ts
export type PlayStyle = "any" | "long" | "close" | "hitAndRun";
export type TormentStyle = Exclude<PlayStyle, "any">;
export const PLAY_STYLES: readonly PlayStyle[] = ["any", "long", "close", "hitAndRun"];
export const TORMENT_STYLES: readonly TormentStyle[] = ["long", "close", "hitAndRun"];
export const STYLE_LABELS: Record<PlayStyle, string> = { any: "Any", long: "Long range", close: "Close range", hitAndRun: "Hit and run" };
export const STYLE_DISTANCE_M: Record<TormentStyle, number> = { long: 25, close: 7, hitAndRun: 12 };
export const DASH_RINGS: readonly string[] = ["crown-of-fire", "dynamo-ring", "ring-of-excreta", "ring-of-obedience", "ring-of-thorns", "ring-of-wings", "shadowmist-ring"];
export const DASH_STAMINA_BEAD = "dash-stamina-bead";
export const DEFAULT_LOCKED_TIP_BEADS: readonly string[] = ["ailment-immunity-bead"];
export type WeaponStamina = { perShot: number; aimMin: number; aimMax: number };
/** null when the weapon has no game data or costs no stamina at all. */
export function weaponStamina(slug: string, data: GameData): WeaponStamina | null;
/** "long-range-bead" for a Sniper Rifle, "short-range-bead" for a Shotgun, when the weapon costs stamina; otherwise null. */
export function unwieldyBead(slug: string, data: GameData): string | null;
export function mainAllowed(style: PlayStyle, slug: string, data: GameData): boolean;
export function defaultTormentStyle(torment: TormentId, alphaModifiers: readonly TormentModifierKey[]): TormentStyle;
/** The beads a style requires for these weapons, in priority order: the weapons' unwieldy beads (no repeats), then DASH_STAMINA_BEAD for hitAndRun. [] for any. */
export function styleBeads(style: PlayStyle, weapons: readonly (string | null)[], data: GameData): string[];
export function staminaLine(slug: string, beads: readonly string[], data: GameData): string | null;
/** null for any. */
export function styleLine(style: PlayStyle, distanceM: number, ring: string | null, required: readonly string[], data: GameData): string | null;
```

**Pravila:**
- **`weaponStamina`** čita razinu Common: `perShot` iz `staminaFireCost`, a `aimMin` i `aimMax` iz `staminaAimDrain`.
- **`mainAllowed`:**
  - `any`: uvijek true;
  - `long`: `range === "Long"`;
  - `close`: `range === "Close"`;
  - `hitAndRun`: `mobility` je „medium“ ili „very high“, tj. nije „low“ ni „very low“.
  - Oružje dometa „Demonic“ nikad nije Main, kao i danas.
- **`defaultTormentStyle`:**
  - `i`, `ii` i `iii` daju `close`;
  - `iv` do `viii` daju `hitAndRun`;
  - `alpha` daje `close` ako `alphaModifiers` sadrži `"rangeRuleClose"`, inače `hitAndRun`.
- **`staminaLine`:**
  - `null` kad je `weaponStamina` null;
  - `No stamina cost (<ime beada>)` kad je `unwieldyBead(slug)` u `beads`;
  - inače `Stamina: <perShot> per shot`, i ako je `aimMax > 0`, još `, <aim> while aiming`. `<aim>` je `5` kad su min i max isti, a `5–10` (crtica U+2013) kad se razlikuju.
- **`styleLine`:** dijelovi spojeni s „ · “ (razmak, U+00B7, razmak), redom:
  1. `STYLE_LABELS[style]`;
  2. `formatMeters(distanceM)`;
  3. za `hitAndRun` ime prstena ako postoji;
  4. imena beadova iz `required`.

  Imena su iz `data.beads` i `data.magicalItems`.
- **Pretpostavka** u `assumptions.json`, doslovno:

```json
{
  "id": "A-STYLE-RANGE",
  "title": "Playstyle distances",
  "explanation": "Long range is measured at 25 m, Close range at 7 m and Hit and run at 12 m.",
  "value": null,
  "display": "25 / 7 / 12 m",
  "adjustable": false,
  "status": "assumed",
  "usedIn": "Torments, Builder",
  "rationale": "No source gives typical fight distances per playstyle. 7 m is the shortest full-damage range of a close-range weapon (Judgment and Tribunal, hip fire), 25 m lies past the 18 m of Torment IV's far rule, and 12 m sits between them."
}
```

  Pre-flight: prvotni tekst je tvrdio da Echo ima punu štetu do 7 m. Motor daje Echu 9 m, a Judgmentu i Tribunalu 7 m (hip fire, Mysterium III, zadani atributi), pa je rečenica ispravljena.
- **`src/data/index.test.ts`** se mijenja samo ako to traži neki postojeći test podataka. Pretpostavku drži `styles.test.ts`.

- [ ] **Step 1: Napiši testove koji padaju** (`styles.test.ts`)

```ts
it("keeps the distances in step with the assumption", () => {
  expect(STYLE_DISTANCE_M).toEqual({ long: 25, close: 7, hitAndRun: 12 });
  expect(gameData.assumptions.find((a) => a.id === "A-STYLE-RANGE")).toMatchObject({ display: "25 / 7 / 12 m", status: "assumed" });
});
it("names the bead that removes each unwieldy weapon's stamina cost", () => {
  expect(unwieldyBead("oracle", gameData)).toBe("long-range-bead");
  expect(unwieldyBead("basilisk", gameData)).toBe("long-range-bead");
  expect(unwieldyBead("echo", gameData)).toBe("short-range-bead");
  expect(unwieldyBead("midas", gameData)).toBeNull();
});
it("has a bead for every weapon that costs stamina", () => {
  for (const w of gameData.weapons) if (weaponStamina(w.slug, gameData)) expect(unwieldyBead(w.slug, gameData), w.slug).not.toBeNull();
});
it("allows Mains by range and mobility", () => {
  expect(mainAllowed("long", "oracle", gameData)).toBe(true);
  expect(mainAllowed("hitAndRun", "oracle", gameData)).toBe(false);
  expect(mainAllowed("hitAndRun", "hangfire", gameData)).toBe(true);
  expect(mainAllowed("close", "echo", gameData)).toBe(true);
  expect(mainAllowed("close", "midas", gameData)).toBe(false);
  expect(mainAllowed("any", "oracle", gameData)).toBe(true);
});
it("gives each Torment its default style", () => {
  expect((["i", "ii", "iii"] as const).map((t) => defaultTormentStyle(t, []))).toEqual(["close", "close", "close"]);
  expect((["iv", "v", "vi", "vii", "viii"] as const).map((t) => defaultTormentStyle(t, []))).toEqual(Array(5).fill("hitAndRun"));
  expect(defaultTormentStyle("alpha", ["rangeRuleClose"])).toBe("close");
  expect(defaultTormentStyle("alpha", ["rangeRuleFar"])).toBe("hitAndRun");
});
it("lists the beads a style requires, unwieldy first", () => {
  expect(styleBeads("hitAndRun", ["echo", "oracle"], gameData)).toEqual(["short-range-bead", "long-range-bead", "dash-stamina-bead"]);
  expect(styleBeads("long", ["oracle", "hailstorm"], gameData)).toEqual(["long-range-bead"]);
  expect(styleBeads("any", ["oracle"], gameData)).toEqual([]);
});
it("writes the stamina line", () => {
  expect(staminaLine("oracle", [], gameData)).toBe("Stamina: 30 per shot, 5 while aiming");
  expect(staminaLine("basilisk", [], gameData)).toBe("Stamina: 10 per shot, 5\u201310 while aiming");
  expect(staminaLine("echo", [], gameData)).toBe("Stamina: 13 per shot");
  expect(staminaLine("oracle", ["long-range-bead"], gameData)).toBe("No stamina cost (Long Range Bead)");
  expect(staminaLine("midas", [], gameData)).toBeNull();
});
it("writes the style line", () => {
  expect(styleLine("hitAndRun", 12, "dynamo-ring", ["dash-stamina-bead"], gameData)).toBe("Hit and run \u00B7 12\u00A0m \u00B7 Dynamo Ring \u00B7 Dash Stamina Bead");
  expect(styleLine("long", 25, "static-ring", ["long-range-bead"], gameData)).toBe("Long range \u00B7 25\u00A0m \u00B7 Long Range Bead");
  expect(styleLine("any", 0, null, [], gameData)).toBeNull();
});
```

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/optimizer/styles.test.ts`
Expected: FAIL, modul ne postoji.

- [ ] **Step 3: Implementiraj `styles.ts` i dodaj pretpostavku.** Bez Reacta.

- [ ] **Step 4: Svi testovi, typecheck, commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`
Expected: sve prolazi. Test na `#/math` broji retke pretpostavki iz podataka, pa novi redak prolazi sam.

```bash
git add src/features/optimizer/styles.ts src/features/optimizer/styles.test.ts src/data/0.9.6/curated/assumptions.json src/data/index.test.ts
git commit -m "feat: add the playstyle rules and their distance assumption"
```

### Task 3: Torment pretraga sa stilom i spremljeni buildovi

**Files:**
- Modify: `src/features/optimizer/model.ts`, `src/features/optimizer/search.ts`, `src/features/optimizer/stored.ts`
- Modify: `src/features/torments/useTormentBuilds.ts`, te svako mjesto koje gradi `TormentSettings` literal (`tsc` ih pokaže)
- Modify (pre-flight): `src/features/torments/TormentsPage.tsx` (`TormentView`, vidi pravilo „Stranica“ niže), `src/features/optimizer/styles.ts` (`backupAllowed`)
- Regenerate: `src/data/0.9.6/torment-builds.json` (naredbom `npm run data:torments`)
- Test: `src/features/optimizer/model.test.ts`, `search.test.ts`, `stored.test.ts`, `styles.test.ts`; `src/features/torments/BuildCards.test.tsx` i `TormentsPage.test.tsx` gdje im se promijenila pretpostavka (vidi Step 1)

**Interfaces:**
- Consumes: sve iz `styles.ts` (Task 2).
- Produces:
  - `TormentSettings.style: TormentStyle`;
  - `defaultTormentSettings(torment, data)` vraća `style: defaultTormentStyle(torment, [])` i `lockedBeads` = savjetni beadovi tog Tormenta (`tipBeads`) koji su u `DEFAULT_LOCKED_TIP_BEADS`, redom iz podataka;
  - `isDefaultTormentSettings(settings: TormentSettings, data: GameData): boolean` u `model.ts`;
  - (pre-flight, Task 5 ih ponovno koristi) u `search.ts`: `export function withRingFrom(spec: SearchSpec, found: Found, rings: readonly string[]): Found` — vraća `found` kad mu je prsten jedan od `rings`, a inače pick s prstenom iz `rings` koji s ostatkom builda daje najveći rezultat (uz jednak rezultat manje pretpostavki, pa ime, kao drugdje u pretrazi);
  - (pre-flight, Task 5 ga ponovno koristi) u `styles.ts`: `export function backupAllowed(slug: string, beads: readonly string[], data: GameData): boolean` — true kad oružje nema trošak stamine ili je njegov `unwieldyBead` u `beads`.

**Pravila:**
- **`scenarioFor`:** `distance: STYLE_DISTANCE_M[settings.style]`.
- **`tormentSpec`:**
  - `pools.mains` filtrirani s `mainAllowed(settings.style, …)`;
  - za `hitAndRun` `pools.rings` je `DASH_RINGS` (svih sedam, i oni izvan izračuna);
  - `locked` je `settings.lockedBeads`, plus `DASH_STAMINA_BEAD` za `hitAndRun`, bez ponavljanja.
- **Po Mainu:** `searchTorment` i `bestPickFor` za svaki Main traže sa specom čiji `locked` počinje s `unwieldyBead(main)` (ako postoji), pa ostali, bez ponavljanja.
- **`withWeapons`:** Backup za koji `unwieldyBead(backup)` nije null dolazi u obzir samo ako je taj bead već u `found.pick.beads` (`backupAllowed`).
- **Hit and run, prsten:**
  - build uvijek ima prsten iz `DASH_RINGS`;
  - ako ga pretraga ostavi praznog, postavlja se onaj iz `DASH_RINGS` koji s ostatkom builda daje najveći rezultat (`withRingFrom`, u koraku po Mainu, pa ga imaju i `bestPickFor` i `searchTorment`);
  - uz jednak rezultat odlučuje ime, kao drugdje u pretrazi.
- **Pravila stila vrijede nad popisima koji se koriste:** `options.pools ?? defaultPools(data)`.
- **`isDefaultTormentSettings`** je true samo kad vrijedi sve:
  - nije Alpha;
  - `style === defaultTormentStyle(torment, alphaModifiers)`;
  - slaba točka je zadana (`weakSpot === defaultWeakSpot(data)`, današnji uvjet);
  - `lockedBeads` je kao skup jednak zadanima.
- **Stranica (pre-flight):** bez ovoga stranica za IV, V i VIII ne bi pokazala spremljene buildove, pa Task 3 radi najmanji dio `TormentView`:
  - `settings.style` je `defaultTormentStyle(id, alphaChosen)`;
  - `lockedBeads` počinje sa `defaultTormentSettings(id, gameData).lockedBeads`.

  Prekidač, `chosenStyle` i retci na kartici ostaju Tasku 4.
- **`useTormentBuilds`:** spremljeni buildovi se koriste kad je `isDefaultTormentSettings` true. Ta provjera zamjenjuje današnji uvjet „bez zaključanih i zadana težina“.
- **Komentar `storedTormentBuilds`:** „The precomputed builds for the default settings: the Torment's default style, its default locks and the default weak spot; null for Alpha.“

- [ ] **Step 1: Napiši testove koji padaju**
  - `model.test.ts`:
    - `defaultTormentSettings("iv")` ima `style` `"hitAndRun"` i `lockedBeads` `["ailment-immunity-bead"]`;
    - `"i"` ima `"close"` i `[]`;
    - `"vii"` ima `[]`, jer savjetni beadovi za municiju ostaju otključani;
    - `isDefaultTormentSettings` je true za zadane, a false kad se promijeni stil ili otključa Ailment Immunity;
    - `toPlannerState(...).scenario.distance` je 12 za IV i 7 za I.
  - `search.test.ts`, za zadani IV (crowd), svaki build:
    - Main za koji `mainAllowed("hitAndRun")` vrijedi;
    - beadovi sadrže `ailment-immunity-bead` i `dash-stamina-bead`;
    - prsten je iz `DASH_RINGS`.
  - `search.test.ts`, za `{ ...defaultTormentSettings("vi"), style: "long" }`: svaki Main ima domet „Long“, a Main s troškom stamine ima `long-range-bead`.
  - `search.test.ts`, za zadani III: svaki Main ima domet „Close“, a shotgun ima `short-range-bead`.
  - `search.test.ts`, za sve tri pretrage: Backup s troškom stamine ima svoj bead u buildu.
  - `stored.test.ts`, test „follows each Torment's default style“. Za I–VIII i oba cilja svaki spremljeni build:
    - ima Main dopušten zadanim stilom;
    - ima beadove iz `styleBeads(zadani stil, [main, backup])`;
    - za IV, V i VIII ima i `ailment-immunity-bead`.

    Postojeći test „is fresh“ i dalje ponovno izračunava rezultat, sad sa zadanim postavkama.
  - `styles.test.ts`: `backupAllowed("echo", [], gameData)` je false, `backupAllowed("echo", ["short-range-bead"], gameData)` true, `backupAllowed("midas", [], gameData)` true.
  - `search.test.ts`: `withRingFrom` ostavlja pick s prstenom iz popisa, a pick bez prstena dobiva prsten iz popisa.
  - **Postojeći testovi kvalitete pretrage (pre-flight):** `bestPickFor against an exhaustive search`, `bestPickFor on the full pools` i `searchPick` provjeravaju algoritam, a ne stilove.
    - Gdje pravila stila mijenjaju njihovu pretpostavku (zaključani beadovi, popis prstenova, udaljenost), test dobiva postavke ili ručni `SearchSpec` koji usporedbu drže istim s istim. Npr. stil koji za taj Main ne dodaje zaključani bead ni popis prstenova, uz `lockedBeads: []`; ili ručni spec koji preslikava novi `tormentSpec` kad se uspoređuje s `bestPickFor`.
    - Tvrdnje se ne olabavljuju. Ako slučaj i tada padne jer pretraga promaši najbolji build, to ide u izvještaj kao DONE_WITH_CONCERNS, s brojevima.
  - **Postojeći testovi stranice Torments (pre-flight):** testovi u `BuildCards.test.tsx` i `TormentsPage.test.tsx` kojima je pretpostavka bila „Ailment Immunity je po zadanom otključan“ dobivaju novu pretpostavku (po zadanom zaključan u IV, V i VIII), a namjera svakog testa ostaje:
    - promjena postavke računa uživo;
    - zaključani bead je u kartama sa svojim atributima;
    - promjena Tormenta vraća zaključane beadove na zadane tog Tormenta.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/optimizer`
Expected: novi testovi padaju.

- [ ] **Step 3: Implementiraj** pravila iznad, i dodaj `style` svakom `TormentSettings` literalu koji `tsc` prijavi.

- [ ] **Step 4: Ponovo izračunaj spremljene buildove**

Run: `cd C:/Projekti/Buildfire && npm run data:torments && git status --short`
Expected:
- promijenjen je `src/data/0.9.6/torment-builds.json`, uz kod i testove ovog taska, i ništa drugo;
- skripta ispiše vrijeme po Tormentu. Ta vremena ide u izvještaj.

- [ ] **Step 5: Svi testovi, typecheck, build, commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p . && npm run build && git status --short`
Expected:
- sve prolazi;
- `npm run build` više ne mijenja `torment-builds.json`;
- u izvještaju je popis Mainova spremljenih buildova za IV (crowd) prije i poslije.

```bash
git add src/features src/data/0.9.6/torment-builds.json
git commit -m "feat: build Torment builds by playstyle, with Ailment Immunity locked in IV, V and VIII"
```

### Task 4: Stranica Torments — prekidač stila, stamina i stil na kartici

**Files:**
- Create (pre-flight): `src/components/StyleSwitch.tsx`, `src/components/StyleSwitch.module.css`
- Modify: `src/features/torments/TormentsPage.tsx` (`TormentView`), `TormentDetails.tsx`, `SettingsPanel.tsx`, `BuildCards.tsx`, `Torments.module.css`
- Test: `src/features/torments/TormentsPage.test.tsx`, `BuildCards.test.tsx`

**Interfaces:**
- Consumes: `TORMENT_STYLES`, `STYLE_LABELS`, `defaultTormentStyle`, `styleBeads`, `styleLine`, `staminaLine`, `STYLE_DISTANCE_M` (Task 2); `defaultTormentSettings` i `TormentSettings.style` (Task 3).
- Produces (pre-flight, Task 6 ga ponovno koristi): `export function StyleSwitch<S extends PlayStyle>({ styles, value, onChange }: { styles: readonly S[]; value: S; onChange: (style: S) => void })` u `src/components/StyleSwitch.tsx`. To je radio grupa s imenom „Style“, s opcijama iz `STYLE_LABELS` redom iz `styles`. Ime radio grupe je jedinstveno (`useId`). Drugih novih imena izvan stranice nema.

**Pravila:**
- **`TormentView`:**
  - stanje `chosenStyle: TormentStyle | null`, na početku `null`;
  - stil je `chosenStyle ?? defaultTormentStyle(id, alphaChosen)`, pa Alpha prati modifikatore dok igrač sam ne izabere stil;
  - `lockedBeads` počinje sa `defaultTormentSettings(id, gameData).lockedBeads` (to je već uveo Task 3).
- **`SettingsPanel` dobiva prekidač** (`StyleSwitch`):
  - radio grupa s imenom „Style“ (npr. `fieldset` s `legend` „Style“, ili `role="radiogroup"` s `aria-label="Style"`);
  - tri opcije s tekstom iz `STYLE_LABELS`, redom iz `TORMENT_STYLES`;
  - izgleda kao segmentirani gumbi, u stilu prekidača „Target“.
  - Ispod je rečenica `Default for <ime Tormenta>: <stil>.`, npr. „Default for Torment IV: Hit and run.“
- **`BuildCards`, svaka kartica:**
  - jedan redak sa `styleLine(style, STYLE_DISTANCE_M[style], pick.ring, styleBeads(style, [pick.main, pick.backup], gameData), gameData)`;
  - za Main i Backup redak `staminaLine(slug, pick.beads, gameData)` kad nije null, uz to oružje.
- **Mobitel:** na 390 i 360 px prekidač ne smije prelijevati. Smije se prelomiti u dva reda.

- [ ] **Step 1: Napiši testove koji padaju**
  - `TormentsPage.test.tsx`, na `/torments/iv`:
    - radio „Hit and run“ je izabran;
    - postoji tekst „Default for Torment IV: Hit and run.“;
    - kvačica „Lock Ailment Immunity Bead (from tips)“ je označena;
    - buildovi se prikazuju bez „Computing…“, tj. spremljeni.
  - Isti test: klik na „Long range“ pokazuje „Computing…“, a s klijentom koji odgovori pokazuje buildove. Koristi postojeće pomoćne klijente iz `BuildCards.test.tsx`.
  - `TormentsPage.test.tsx`, Alpha:
    - nakon izbora tri modifikatora, među kojima je „Firearms deal normal damage only to close enemies“, izabran je „Close range“ i piše „Default for Torment Alpha: Close range.“;
    - nakon što igrač klikne „Hit and run“ i promijeni jedan modifikator, „Hit and run“ ostaje izabran.
  - `BuildCards.test.tsx`: kartica za ručno složen build (Main `oracle` s `long-range-bead`, Backup `echo` bez `short-range-bead`, stil `long`) pokazuje:
    - „Long range · 25 m · Long Range Bead“ (s NBSP);
    - „No stamina cost (Long Range Bead)“;
    - „Stamina: 13 per shot“.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/torments`

- [ ] **Step 3: Implementiraj.**

- [ ] **Step 4: Svi testovi, typecheck, commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`

```bash
git add src/components src/features/torments
git commit -m "feat: choose the playstyle on the Torments page and show stamina on the build cards"
```

### Task 5: Builder sa stilom

**Files:**
- Modify: `src/features/optimizer/builder.ts`, `src/features/optimizer/handle.ts` (zahtjev `build` dobiva `style`)
- Test: `src/features/optimizer/builder.test.ts`, `handle.test.ts`

**Interfaces:**
- Consumes: sve iz `styles.ts` (Task 2); iz Taska 3 (pre-flight) `withRingFrom` u `search.ts` i `backupAllowed` u `styles.ts`, za pravilo prstena i pravilo Backupa.
- Produces:
  - `buildAround(state: PlannerState, data: GameData, options: SearchOptions & { style?: PlayStyle } = {}): BuilderProposal | null`, gdje je zadano `style: "any"`;
  - `BuilderProposal` dobiva `notes: string[]`, prazan za „Any“ i kad nema napomena;
  - `OptimizerRequest` `{ kind: "build"; state: PlannerState; style: PlayStyle }`.

**Pravila (samo kad stil nije „any“; za „any“ sve ostaje kao danas):**
- **Udaljenost:** `state.scenario.distance ?? STYLE_DISTANCE_M[style]`. Igračeva udaljenost ima prednost. Predloženo stanje nosi tu udaljenost, pa je primjena prijedloga upisuje u planer.
- **Obavezni beadovi** dolaze iz `styleBeads(style, [main, backup], data)` (Backup nakon popunjavanja praznog), u tom redoslijedu.
  - Bead čije zahtjeve igračevi atributi ne ispunjavaju se ne zaključava, i dodaje se napomena `<Bead> needs <zahtjevi>.`
    - Primjer: „Long Range Bead needs Blood 20 and Arsenal 40.“
    - Zahtjevi su `<Atribut> <vrijednost>`. Dva se spajaju s „ and “. Tri i više spajaju se zarezima, a zadnji s „ and “.
  - Zaključani su redom: obavezni beadovi, pa igračevi zaključani beadovi izvan izračuna (današnji `locked`), do broja mjesta na krunici.
    - Što ne stane dobiva napomenu `No rosary slot left for <Bead>.`
- **Hit and run, prsten:**
  - ako je igračev prsten u `DASH_RINGS`, ostaje (nije među slotovima koje builder mijenja);
  - inače builder mijenja prsten, popis kandidata je `DASH_RINGS`, a prsten nikad nije prazan (`withRingFrom`, isto pravilo kao u Tasku 3).
- **Prazan Backup:** kandidat s troškom stamine dolazi u obzir samo ako je njegov bead već u buildu (`backupAllowed`).
- **Uvijek rezultat pretrage:** sa stilom prijedlog uvijek uzima rezultat pretrage. Ne vrijedi današnje „zadrži igračev izbor ako je bolji“, jer igračev izbor može kršiti stil.
- **Napomene** su engleske rečenice, redom kojim su nastale.

- [ ] **Step 1: Napiši testove koji padaju** (`builder.test.ts`; stanja graditi kao postojeći testovi, iz `testStates.ts`)
  - **„Any“ je kao danas:** postojeći testovi prolaze bez izmjene, a `buildAround(state, gameData)` vraća `notes: []`.
  - **Long range, Main `oracle`,** atributi dovoljni za Long Range Bead (Blood ≥ 20, Arsenal ≥ 40):
    - prijedlog ima `long-range-bead`;
    - `scenario.distance` je 25.
  - **Isto, a igrač je u planeru zadao udaljenost 30:** prijedlog ima udaljenost 30.
  - **Hit and run, Main `oracle`, Gnosis s 2 mjesta na krunici,** igračev zaključani `sprint-bead`, atributi dovoljni za sva tri beada (Flesh ≥ 20, Blood ≥ 40, Arsenal ≥ 40):
    - beadovi prijedloga počinju s `long-range-bead` i `dash-stamina-bead`;
    - napomene sadrže „No rosary slot left for Sprint Bead.“
  - **Long range, Main `oracle`, svi atributi 0:**
    - napomene sadrže „Long Range Bead needs Blood 20 and Arsenal 40.“;
    - prijedlog ipak postoji.
  - **Hit and run s igračevim prstenom `static-ring`:** prsten prijedloga je iz `DASH_RINGS`. **S `ring-of-wings`** prsten ostaje `ring-of-wings`.
  - `handle.test.ts`: zahtjev `{ kind: "build", state, style: "long" }` vraća isto što i `buildAround(state, gameData, { style: "long" })`.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/optimizer/builder.test.ts src/features/optimizer/handle.test.ts`

- [ ] **Step 3: Implementiraj.** Pozivatelji `buildAround` i zahtjeva `build` (npr. `BuilderContext`) zasad šalju `style: "any"`, dok Task 6 ne doda izbor.

- [ ] **Step 4: Svi testovi, typecheck, commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`

```bash
git add src/features/optimizer src/features/planner/builder
git commit -m "feat: let the builder follow a playstyle and say which rules it could not meet"
```

### Task 6: Builder — prekidač stila i prijedlog

**Files:**
- Modify: `src/features/planner/builder/BuilderContext.tsx`, `BuilderButton.tsx` (ili `BuilderPanel.tsx`), `proposalView.ts`, te CSS uz njih
- Test: `src/features/planner/builder/Builder.test.tsx`, `proposalView.test.ts`

**Interfaces:**
- Consumes: `PLAY_STYLES`, `STYLE_LABELS`, `styleBeads`, `styleLine`, `staminaLine`, `STYLE_DISTANCE_M` (Task 2); `buildAround` s `style`, `BuilderProposal.notes` i zahtjev `build` sa `style` (Task 5); `StyleSwitch` iz `src/components/StyleSwitch.tsx` (Task 4, pre-flight).
- Produces: nema novih imena izvan buildera.

**Pravila:**
- **`BuilderContext`:**
  - drži `style: PlayStyle`, na početku `"any"`, dok je stranica otvorena;
  - `start` šalje `{ kind: "build", state, style }`;
  - prijedlog je otvoren samo dok su i stanje i stil isti kao kod pokretanja.
- **Prekidač iznad gumba „Build the rest around these weapons“:**
  - radio grupa s imenom „Style“;
  - četiri opcije iz `STYLE_LABELS`, redom iz `PLAY_STYLES`;
  - isti izgled kao na stranici Torments: ista komponenta `StyleSwitch`.
- **Prijedlog (`proposalView`):**
  - za stil koji nije „any“, redak `styleLine(style, udaljenost predloženog stanja, ring, styleBeads(style, [main, backup]), data)`;
  - za Main i Backup redak `staminaLine`;
  - napomene iz `notes`, svaka kao zaseban redak.
  - Za „any“ prijedlog izgleda kao danas.

- [ ] **Step 1: Napiši testove koji padaju**
  - `Builder.test.tsx`:
    - radio „Any“ je izabran na početku;
    - nakon izbora „Hit and run“ i pokretanja, zahtjev ima `style: "hitAndRun"`;
    - prijedlog pokazuje redak koji počinje s „Hit and run · 12 m“;
    - promjena stila zatvara otvoreni prijedlog.
  - `proposalView.test.ts`: s napomenom „Long Range Bead needs Blood 20 and Arsenal 40.“ prikaz sadrži tu rečenicu, a za „any“ nema retka sa stilom.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/planner/builder`

- [ ] **Step 3: Implementiraj.**

- [ ] **Step 4: Svi testovi, typecheck, commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`

```bash
git add src/features/planner/builder
git commit -m "feat: choose the playstyle in the builder and show its rules in the proposal"
```

### Task 7: Odjeljak „Playstyles“ na `#/math`

**Files:**
- Modify: `src/features/math/MathPage.tsx`, `src/features/math/MathPage.test.tsx`

**Interfaces:**
- Consumes: `STYLE_LABELS`, `STYLE_DISTANCE_M`, `defaultTormentStyle` (Task 2); pretpostavka `A-STYLE-RANGE` (Task 2).
- Produces: nema novih imena.

**Pravila:**
- **Mjesto:** novi odjeljak s naslovom `<h2>` „Playstyles“, odmah iza „The builder“, a ispred „Wailing Tower“.
- **Tekst:** brojke udaljenosti dolaze iz `STYLE_DISTANCE_M`, a jedinice idu kroz `keepUnits`. Odjeljak glasi doslovno:

> On the Torments page every Torment has a default playstyle, and you can pick another one. The builder offers the same playstyles and Any, which builds for damage alone, as before.
>
> - Long range is measured at 25 m and takes a Main with long range.
> - Close range is measured at 7 m and takes a Main with close range.
> - Hit and run is measured at 12 m and takes a Main with medium or better mobility, a ring that works on dash and the Dash Stamina Bead.
>
> In every playstyle a sniper rifle comes with the Long Range Bead and a shotgun with the Short Range Bead. Without them every shot costs stamina, and a sniper rifle also costs stamina while aiming. Vigor lowers that cost, but it is not counted here. In Torments IV, V and VIII the Ailment Immunity Bead is locked by default. Within these rules the search picks the highest score, as before. The distances are an assumption (A-STYLE-RANGE).

- **Popis zadanih stilova**, iza teksta, generiran iz `defaultTormentStyle`: jedan redak po Tormentu I–VIII, oblika `Torment IV: Hit and run`, s imenom iz podataka.
- **Alpha** je zadnji redak, doslovno: „Torment Alpha: Close range when a modifier makes firearms deal normal damage only to close enemies, otherwise Hit and run.“

- [ ] **Step 1: Napiši testove koji padaju** (`MathPage.test.tsx`)
  - postoji naslov „Playstyles“, a nalazi se iza „The builder“ i ispred „Wailing Tower“;
  - postoji rečenica „Within these rules the search picks the highest score, as before.“;
  - postoje retci „Torment I: Close range“ i „Torment IV: Hit and run“;
  - tablica pretpostavki ima redak `A-STYLE-RANGE`;
  - postojeći test da stranica nema „broj + običan razmak + m/s/%“ i dalje prolazi.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/math`

- [ ] **Step 3: Implementiraj.**

- [ ] **Step 4: Svi testovi, typecheck, build, commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p . && npm run build && git status --short`
Expected: sve prolazi, a `torment-builds.json` je nepromijenjen.

```bash
git add src/features/math
git commit -m "feat: explain the playstyles on the math page"
```

## Završna provjera

Radi je kontroler nakon završnog pregleda.

- **Naredbe:** `npx vitest run`, `npx tsc --noEmit -p .` i `npm run build` prolaze. Najveći chunk je ispod 500 kB, a `torment-builds.json` se pri buildu ne mijenja.
- **Commitovi:** `git log --format=%B main..HEAD | grep -ci co-authored` daje 0. Autor je „Buildfire dev“, a promijenjene datoteke su UTF-8 bez CR.
- **Stvarni preglednik** (vlastiti preview na 5174, gašenje po PID-u; headless Edge s vlastitim profilom, pod `timeout 75`):
  - **`#/torments/iv`:**
    - izabran je „Hit and run“, a piše „Default for Torment IV: Hit and run.“;
    - Ailment Immunity je zaključan;
    - spremljeni buildovi su bez Oraclea i Hailstorma, svaki s prstenom za dash i Dash Stamina Beadom.
  - **Klik na „Long range“:** pojavi se „Computing…“, a zatim buildovi sa snajperima i Long Range Beadom.
  - **Planer s Oracleom, builder s „Hit and run“:** prijedlog pokazuje redak stila, staminu i napomene, a primjena upisuje udaljenost 12 m.
  - **390 i 360 px:** prekidači na stranici Torments i u builderu ne prelijevaju (`scrollWidth ≤ innerWidth`).
  - **`#/math`:** odjeljak „Playstyles“ i redak `A-STYLE-RANGE` postoje.
  - **Konzola:** nema grešaka, osim poznatog 404 za favicon.
- **Guide:** snimke mogu pokazivati stari izgled stranice Torments i buildera. Nove snimke dolaze s osvježavanjem za 1.0 (dizajn, ne-ciljevi).
