# Buildfire: ispravci enginea iz testova u igri, plan izvedbe

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** engine računa kako su testovi u igri 0.9.6 izmjerili:
- bonusi PostAdd se množe;
- Decay otkucava 4 puta u sekundi;
- Elite + Ascended ima ×4 zdravlja;
- bonus All-Seeing Eyea na M1 vrijedi ×1,333 kroz ubojstvo;
- potvrđene pretpostavke nose oznaku „measured“.

Slike u Guideu ponovno se snimaju.

**Architecture:** male, izravne promjene na mjestima koja je analiza imenovala: `src/engine/hit.ts`, `src/engine/target.ts`, `src/data/0.9.6/curated/assumptions.json` i `effects.json`. Svaku prate testovi s izmjerenim brojkama iz igre. Spremljeni Torment buildovi i slike u Guideu ponovno se generiraju postojećim naredbama.

**Tech Stack:** TypeScript 7, Vitest 5, zod 4, tsx; `npm run data:torments`, `npm run guide:shots`.

**Spec:** `docs/superpowers/specs/2026-12-11-buildfire-engine-fixes-from-ingame-tests-design.md`. Dokazi po redu i točna mjesta su u `.superpowers/game-data/0.9.6/ingame-analysis-2026-12-11.md` (izvan gita, čita se samo za kontekst).

## Global Constraints

- **Engine:** mijenja se samo ono što imenuju C1–C5 iz dizajna. Sve ostalo čeka ponovne testove: A-GNOSIS-HP, Weapon Range, Hangfire, ručni reload, A-SHELL, trajanje Decaya, Shock, Tempest, A-RELOAD i A-HANDLING.
- **Tekst pretpostavke:** svaki ispravak mijenja `explanation`, `display` i `rationale` svoje pretpostavke u `assumptions.json`.
  - Razlog navodi test i izmjerene brojke, na engleskom, npr. „Measured in-game (0.9.6, 11 Dec 2026, test G5): 224 → 336 frozen → 370 with Anti-Element.“
  - `status` postaje `"measured"`.
- **Komentari** u kodu koji opisuju staro pravilo mijenjaju se s ispravkom.
- **Torment buildovi:** kad test svježine (`src/features/optimizer/stored.test.ts`) javi „Stored Torment builds are stale“, pokreni `npm run data:torments` i commitaj regenerirane datoteke u istom tasku.
- **`docs/game-data-guide.md`:** rečenice „Buildfire sada …“ u testovima kojih se ispravak tiče prate novo pravilo (G5, G8, G10).
- **Kraj svakog taska:** `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze, a nijedan chunk nije veći od 500 kB.
- **Commitovi:**
  - autor je postojeći lokalni „Buildfire dev“;
  - bez `Co-Authored-By` i bez ikakvog spomena AI-a;
  - git config se ne mijenja.
- **`data-raw/`** se ne čita, ne pokreće i ne piše.
- **Port 5173 je vlasnikov dev server.** Ne spajaj se na njega, ne gasi ga i ne koristi ga.
  - Vlastiti procesi gase se po PID-u, nikad po imenu.
  - Preview se pokreće s `node`, ne s `npx`.
- **Datoteke** su UTF-8 s LF. Nikad PowerShell `Set-Content` ni `Out-File`.
- **Vitest** se pokreće iz korijena repozitorija: `cd C:/Projekti/Buildfire && npx vitest run …`.

## Review Focus

1. **Svi bonusi PostAdd odjednom:** Freeze, Stun, Anti-Element i Cleansing Fire na Elite + Ascended neprijatelju. Umnožak četiri stupnja, bez dvostrukog brojanja. Test u Tasku 1.
2. **Critical Burn:** grana „svaki pogodak je crit na zapaljenom neprijatelju“ koristi isti pomnoženi `qCrit`. Test u Tasku 1.
3. **Decay uz bonus na tick** (npr. `decayTick` +20 %): 4 × 1,2 = 4,8 u sekundi, ne 6. Test u Tasku 2.
4. **All-Seeing Eye na Mysteriumu 0** ostaje bez bonusa, jer vrijedi `minMysterium` 1. Test u Tasku 3.
5. **Guide nakon novog snimanja:** brojevi i dalje poštuju pravila R-T3-1 (ne prekrivaju tekst, barem 36 px razmaka). Skripta provjerava razmak, a pregled slika ostalo. Task 4.

---

### Task 1: C1, A-STACK: bonusi PostAdd se množe

**Files:**
- Modify: `src/engine/hit.ts` (`expectedHit`, oko redaka 112–140: zbroj `postAdd`, `qCrit`, `qNormal` i komentari A-STACK)
- Modify: `src/engine/status.ts` (komentar u `hitStatusFactor`: „Freeze and Stun … add up in the hit's PostAdd stage“)
- Modify: `src/data/0.9.6/curated/assumptions.json` (A-STACK)
- Modify: `docs/game-data-guide.md` (G5, rečenica „Buildfire sada: …“)
- Test: `src/engine/hit.test.ts`, `src/engine/golden.test.ts`, `src/data/index.test.ts`

**Interfaces:**
- `expectedHit` ne mijenja potpis; mijenja se samo kako se slažu `qCrit` i `qNormal`.

- [ ] **Step 1: Write the failing tests**

U `hit.test.ts` (`describe("expectedHit")`) promijeni i dodaj ovo. `frozenAndStunned`, `bonus`, `normal`, `weakSpot` i `hit` već postoje u datoteci. Zamrznuto bez Stuna je `{ ...frozenAndStunned, stunUptime: 0 }`.

```ts
it("multiplies Freeze and Stun as their own PostAdd factors", () =>
  expect(hit({ statuses: frozenAndStunned }).statusFactor).toBeCloseTo(3, 12));        // was 2.5
it("multiplies Freeze and Anti-Element, as measured in G5 (224 → 336 → 370)", () =>
  expect(hit({ effects: [bonus("elemental", 0.1)], statuses: { ...frozenAndStunned, stunUptime: 0 } }).statusFactor)
    .toBeCloseTo(1.5 * 1.1, 12));
it("multiplies the other PostAdd bonuses with Freeze and Stun, and Burn as before", () => {
  expect(hit({ effects: [bonus("elemental", 0.2)], statuses: frozenAndStunned }).statusFactor).toBeCloseTo(3.6, 12);  // was 2.7
  // the Burn half of the old test stays: 1.25 × 1.5
});
it("gives Blindfire's non-critical bonus to normal hits only, as one more PostAdd factor", () =>
  expect(hit({ effects: [bonus("nonCrit", 0.2)], statuses: frozenAndStunned }).expected)
    .toBeCloseTo(38 * (normal * 3.6 + weakSpot * 3), 12));                                  // was 2.7 / 2.5
it("multiplies all four PostAdd bonuses on an Elite and Ascended enemy", () => { /* Review Focus 1 */ });
it("uses the multiplied PostAdd for Critical Burn's all-crit hits", () => { /* Review Focus 2 */ });
```

Testovi za Review Focus 1 i 2 grade se ovako:
- **Review Focus 1:**
  - meta s `eliteAndAscended: true`, efekti `bonus("elemental", 0.1)` i `bonus("eliteAscended", 0.5)`, statusi `frozenAndStunned`;
  - očekivani `statusFactor` je 1,5 × 2 × 1,1 × 1,5.
- **Review Focus 2:**
  - postojeći način aktiviranja Critical Burna u testovima (efekt `critOnStatus` sa statusom `burn`), uz uptime Burna 1 i Freeze;
  - očekivano je da omjer `expected` i istog pogotka bez Freezea bude točno 1,5.

U `golden.test.ts` preimenuj i promijeni ovaj test:

```ts
it("Freeze and Stun multiply: ×3, as G5 measured for Freeze and Anti-Element", () =>
  expect(solo("all-seeing-eye", "main", scenarioWith({ overrides: { "A-UPTIME-FREEZE": 1, "A-UPTIME-STUN": 1 } })).hit.expected)
    .toBeCloseTo(38 * 1.136 * 3, 9));
```

U `src/data/index.test.ts` provjera A-STACK postaje:

```ts
expect(byId.get("A-STACK")).toMatchObject({ display: "game stages; PostAdd bonuses multiply", status: "measured" });
expect(byId.get("A-STACK")?.rationale).toContain("G5");
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine/hit.test.ts src/engine/golden.test.ts src/data/index.test.ts`
Expected: FAIL. Engine daje 2,5 i 2,7, a display je još „Freeze and Stun add up“.

- [ ] **Step 3: Implement**
  - **`hit.ts`:**
    - `qCrit = stage(freeze) * stage(stun) * stage(sums.elemental) * stage(sums.eliteAscended)`;
    - `qNormal = qCrit * stage(sums.nonCrit)`;
    - komentari kažu da se svaki bonus PostAdd množi kao vlastiti faktor (A-STACK, G5).
  - **`status.ts`:** komentar se ispravlja isto.
  - **`assumptions.json`, A-STACK:**
    - `explanation` kaže da se bonusi unutar jednog poola zbrajaju, a pooli i faze se množe, te da se bonusi PostAdd (Freeze, Stun, elementalni, Elite/Ascended, Blindfire) množe međusobno, pa Freeze i Stun daju ×3;
    - `display` je „game stages; PostAdd bonuses multiply“;
    - `status` je `"measured"`;
    - `rationale` navodi G5: 224 → 336 → 370 (zbrajanje bi dalo 358,4).
  - **`docs/game-data-guide.md`, G5:** rečenica „Buildfire sada …“ kaže da se Freeze i Anti-Element množe (izmjereno 0.9.6).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine src/data src/features/optimizer`
Expected: PASS. Ako test svježine javi zastarjele Torment buildove, pokreni `npm run data:torments` i ponovi.

- [ ] **Step 5: Full check and commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit && npm run build`, pa:

```bash
git add src/engine src/data docs/game-data-guide.md
git commit -m "fix: multiply the PostAdd damage bonuses, as measured in game"
```

---

### Task 2: C2 i C3: Decay 4 ticka u sekundi, Elite + Ascended ×4

**Files:**
- Modify: `src/data/0.9.6/curated/assumptions.json` (A-DECAY-TICK, A-VARIANT)
- Modify: `src/engine/target.ts:114-118` (`variantHealthMultiplier`)
- Modify: `docs/game-data-guide.md` (G8 i G10, rečenice „Buildfire sada/pretpostavlja …“)
- Test: `src/engine/status.test.ts`, `src/engine/target.test.ts`, `src/engine/ttk.test.ts`, `src/data/index.test.ts`
- Regenerirano: spremljeni Torment buildovi (`npm run data:torments`); Koschei buildovi gube 3,6–11 %.

**Interfaces:**
- `variantHealthMultiplier(v: Variant, track: AssumptionTracker): number` ne mijenja potpis.

- [ ] **Step 1: Write the failing tests**

```ts
// status.test.ts, "adds Decay with tick rate, Necrosis and Earth resistance"
expect(decayDps(state([decay(15)]), e, gs, undefined, tracker())).toBe(60);                                  // was 75
expect(decayDps(state([decay(15), fx({ type: "decayTick", value: 0.2 })]), e, gs, undefined, tracker())).toBeCloseTo(72, 12);  // was 90 (Review Focus 3)
// target.test.ts
expect((["normal", "elite", "ascended", "eliteAscended"] as const).map((v) => variantHealthMultiplier(v, tracker()))).toEqual([1, 2, 2, 4]);
// ttk.test.ts
expect([hp(swordsman()), hp(swordsman("elite")), hp(swordsman("eliteAscended"))]).toEqual([200, 400, 800]);
```

U `src/data/index.test.ts`:
- u popisu zadanih vrijednosti, na mjestu A-DECAY-TICK `5` postaje `4`;
- `expect(byId.get("A-DECAY-TICK")?.rationale).toContain("G10")` zamjenjuje provjeru „To be checked by in-game test G10.“;
- dodaje se `expect(byId.get("A-DECAY-TICK")).toMatchObject({ display: "4 per second", status: "measured" })`;
- `expect(byId.get("A-VARIANT")).toMatchObject({ display: "×2 each, ×4 together", status: "measured" })` zamjenjuje provjeru „×3 together“.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine/status.test.ts src/engine/target.test.ts src/engine/ttk.test.ts src/data/index.test.ts`
Expected: FAIL. Engine još daje 75, 90 i ×3.

- [ ] **Step 3: Implement**
  - **A-DECAY-TICK:**
    - `value` je 4, a `display` „4 per second“;
    - `status` je `"measured"`;
    - `rationale` navodi G10: 4 broja štete u sekundi, triput; 5 s × 1,5 × 4 = wikijevih 30 tickova.
  - **A-VARIANT:**
    - `explanation` i `display` glase „×2 each, ×4 together“;
    - `status` je `"measured"`;
    - `rationale` navodi G8: Husk Archer Elite + Ascended 8, 9, 8 pogodaka i 6 uz Cleansing Fire. Uz ×3 to nije moguće.
  - **`target.ts`:** `eliteAscended` vraća 4.
  - **Vodič:** rečenice u G8 i G10 prate nova pravila.

- [ ] **Step 4: Run the tests, then regenerate the Torment builds**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine src/data`, zatim `npm run data:torments` i `npx vitest run src/features/optimizer`.
Expected: PASS. U `git diff --stat` mijenjaju se spremljeni buildovi. U izvještaju navedi koje se Torment rang liste promijenile.

- [ ] **Step 5: Full check and commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit && npm run build`, pa:

```bash
git add src docs/game-data-guide.md
git commit -m "fix: tick Decay 4 times a second and give Elite Ascended enemies four times the health"
```

---

### Task 3: C4 i C5: bonus All-Seeing Eyea na M1, oznaka „measured“

**Files:**
- Modify: `src/data/0.9.6/curated/effects.json` (oružje `all-seeing-eye`, prvi efekt i `note`)
- Modify: `src/data/0.9.6/curated/assumptions.json`. Pretpostavke A-CRIT, A-BLESSED, A-ATTR-INPUT, A-FALLOFF, A-ADS-RANGE, A-ROF, A-PELLETS i A-MAXAMMO dobivaju `status` i `rationale`.
- Test: `src/engine/evaluate.test.ts:43-53`, `src/data/index.test.ts`, `src/engine/golden.test.ts` (novi test za Review Focus 4)

**Interfaces:** nema novih.

- [ ] **Step 1: Write the failing tests**

```ts
// evaluate.test.ts, "adds All-Seeing Eye's hits on the other Crowd enemies": the M1 perk is +100 % on a third of a kill's hits.
const eHit = 38 * 1.136 * (1 + 1 / 3);                     // was 38 * 1.136 * 1.5
// golden.test.ts, Review Focus 4: Mysterium 0 has no perk
it("All-Seeing Eye at Mysterium 0 has no health-threshold bonus", () =>
  expect(solo("all-seeing-eye", "main", scenarioWith({})).hit.expected).toBeCloseTo(38 * 1.136, 9));
// index.test.ts
it("marks the assumptions the 0.9.6 in-game tests confirmed as measured", () => {
  const confirmed = { "A-CRIT": "G1", "A-BLESSED": "G4", "A-ATTR-INPUT": "G4", "A-FALLOFF": "G2", "A-ADS-RANGE": "G2",
    "A-ROF": "G16", "A-PELLETS": "G14", "A-MAXAMMO": "G22" };
  for (const [id, test] of Object.entries(confirmed)) {
    expect(byId.get(id)?.status, id).toBe("measured");
    expect(byId.get(id)?.rationale, id).toContain(test);
  }
});
```

U `index.test.ts` postojeće provjere `status: "assumed"` za A-CRIT i A-ATTR-INPUT postaju `status: "measured"`. Prije pisanja provjeri koristi li `solo` u `golden.test.ts` Mysterium 0. Ako ne koristi, test za Review Focus 4 zada `mysterium: 0`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine/evaluate.test.ts src/engine/golden.test.ts src/data/index.test.ts`
Expected: FAIL u evaluate testu i u testu oznaka. Test za Review Focus 4 može proći već sada, jer brani postojeće ponašanje; zapiši to u izvještaj.

- [ ] **Step 3: Implement**
  - **`effects.json`, `all-seeing-eye`:**
    - prvi efekt je `{ "type": "damage", "category": "baseDamage", "value": 0.3333333333333333, "minMysterium": 1 }`, bez `uptime`, pa vrijedi zadani „always“;
    - `note` počinje s „M1: +100 % damage above 75 % or below 25 % health, a third of the hits of a kill (measured in-game, G1 and G8).“, a ostatak bilješke ostaje.
  - **Osam pretpostavki iz testa:**
    - `status` je `"measured"`;
    - `rationale` dobiva rečenicu „Measured in-game (0.9.6, 11 Dec 2026, test Gx): …“ s izmjerenim brojkama:

      | Pretpostavka | Test | Izmjereno |
      |---|---|---|
      | A-CRIT | G1 | glava ÷ tijelo 1,329 |
      | A-CRIT | G5 | Oracle crit 224 = 160 × 1,4 |
      | A-BLESSED | G4 | 17,1 / 23,9 / 7,4 %, bead +15 bodova |
      | A-ATTR-INPUT | G4, G22 | isto; Angelus 510 |
      | A-FALLOFF | G2 | Midas 1 na 30 m bez nišanjenja |
      | A-ADS-RANGE | G2 | 11 na 17 m s nišanjenjem |
      | A-ROF | G16 | 4 razmaka uz kašnjenje klika |
      | A-PELLETS | G14 | Echo 95, Husk preživi |
      | A-MAXAMMO | G22 | Angelus 70 / 510 |

    - Rečenice „To be checked by in-game test …“ za te pretpostavke se uklanjaju. Za A-WEAKSPOT ostaju, jer je to podesiv udio.
  - **`mathStatus` i stranica `#/math`:** već prikazuju oznaku „measured“ (`AssumptionsPanel.tsx` je ima). Provjeri da `MathPage.tsx` nema posebno pravilo koje bi „measured“ prikazalo kao pretpostavku. Ako ima, ispravi ga uz test.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine src/data src/features`
Expected: PASS. Ako test svježine javi zastarjele buildove, pokreni `npm run data:torments`.

- [ ] **Step 5: Full check and commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit && npm run build`, pa:

```bash
git add src
git commit -m "fix: average All-Seeing Eye's Mysterium I bonus over a kill and mark measured assumptions"
```

---

### Task 4: Ponovno snimanje Guidea

**Files:**
- Regenerirano: `src/features/guide/shots/*.webp`, `src/features/guide/shots.json`
- Bez promjene koda, osim ako skripta stane. Tada se ne popravlja sama, nego vraća izvještaj (DONE_WITH_CONCERNS).

- [ ] **Step 1: Run the script**

Run: `cd C:/Projekti/Buildfire && npm run guide:shots`
Expected:
- tablica s 21 datotekom, svaka do 200.000 B, a zbroj do 2.500.000 B;
- na kraju poruka da su port 5174 i CDP port slobodni.

- [ ] **Step 2: See what changed**

Run: `git diff --stat -- src/features/guide`
Expected:
- promijenjene su slike koje pokazuju DPS: rezultati, traka, builder i možda share;
- u `shots.json` pomaknuti su samo brojevi kojima se pomaknuo cilj.

Za svaku promijenjenu sliku pogledaj sliku s ucrtanim brojevima od 28 px u veličini prikaza. Zapiši po jedan redak: brojevi ne prekrivaju tekst, stoje uz sadržaj i razmaknuti su barem 36 px (R-T3-1).

- [ ] **Step 3: Full check and commit**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit && npm run build`, pa:

```bash
git add src/features/guide/shots src/features/guide/shots.json
git commit -m "chore: re-shoot the guide after the engine fixes"
```

---

## Završna provjera

1. **Testovi i build:** `npx vitest run`, `npx tsc --noEmit` i `npm run build` prolaze, a nijedan chunk nije veći od 500 kB.
2. **Commitovi:** `git log main..HEAD --format=%B | grep -ci co-authored` daje 0, a promijenjene tekstualne datoteke su UTF-8 bez CR.
3. **Pravi preglednik:**
   - na `#/math` oznaku „measured“ imaju A-STACK, A-DECAY-TICK, A-VARIANT, A-CRIT, A-BLESSED, A-ATTR-INPUT, A-FALLOFF, A-ADS-RANGE, A-ROF, A-PELLETS i A-MAXAMMO;
   - na `#/guide` brojevi stoje na mjestu na 1366, 1000 i 390 px.
4. **STATUS:**
   - zapisati fazu, ispravke i promjene Torment buildova;
   - pod testovima u igri navesti što je potvrđeno, što je ispravljeno i koji ponovni testovi (T1–T12) čekaju.
