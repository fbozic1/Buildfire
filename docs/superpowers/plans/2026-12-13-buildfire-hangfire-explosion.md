# Hangfireova eksplozija (stil igre, drugi dio) — plan izvedbe

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hangfireovi metci koji eksplodiraju na reload ulaze u izračun: trajni DPS, štetu po punoj municiji, prikaz u planeru, `#/math` i spremljene Torment buildove.

**Architecture:**
- **Brojevi iz datoteka igre** (30 po metku, +25 % po dodatnoj meti, krivulja po metku) dolaze postojećim izvozom u `src/data/0.9.6/game/values.json`, kao Tempest i Koschei.
- **Motor:** `weaponStats` daje `lodgedExplosion` za Hangfire.
  - Nova čista datoteka `src/engine/explosion.ts` računa štetu eksplozija po spremniku.
  - `evaluate.ts` je dodaje kao zaseban član, `explosionDps`, kao što je `crowdHitDps`.
- **Prikaz:** redak „Slug explosions“ u rezultatima, rečenica „zašto“ i odlomak na `#/math`.

**Tech Stack:** React 19, TypeScript 7, zod 4, Vitest 5 + jsdom + Testing Library, tsx skripte.

**Spec:** `docs/superpowers/specs/2026-12-13-buildfire-playstyles-design.md`, §5.8 (odobreno) i §5.8.1 (nalazi, vlasnikova odluka o meti „crowd“, Claudeove odluke; `2be34d6`). Izvještaj istraživanja s izvorima polja: `.superpowers/game-data/0.9.6/hangfire-report.md` (lokalno, nije u gitu).

**Odluke plana** (gdje dizajn ostavlja izbor graditelju):
- **Pravila Tormenta za pogotke** ne vrijede za eksploziju: „Only Critical Hits inflict damage“ (Torment IV), pravila dometa (III i IV) i bonus Tormenta I. Eksplozija nije pogodak vatrenim oružjem. Vlasnik javlja da u Tormentu IV eksplozije rade štetu.
- **Broj meta na „crowd“** je `1 + target.extraTargets` (A-CROWD, zadano 2, dakle 3 mete). Metci se dijele što jednakije: 6 na 3 mete daje 2 po meti.

## Global Constraints

- Engleski tekst u aplikaciji, točno kako je dan u planu. Hrvatski samo u dokumentima projekta.
- Znak minus je U+2212, a između broja i jedinice (`m`, `%`, `s`) ide NBSP (U+00A0). Na `#/math` tekst ide kroz `keepUnits`.
- Testovi se pokreću iz korijena: `cd C:/Projekti/Buildfire && npx vitest run`. Prije svakog commita sve prolazi i `npx tsc --noEmit -p .` je čist.
  - Vitest ponekad u naletima padne u svim datotekama s „Vitest failed to find the current suite“. Kod nije kriv: tada se prolaz ponovi jednom, a oba prolaza navedu se u izvještaju.
- `npm run build` prolazi, a najveći chunk je ispod 500 kB.
- Svako oružje osim Hangfirea računa točno kao prije. Postojeći testovi prolaze bez izmjene očekivanja, osim dodanog polja `explosionDps: 0` u literalima rezultata.
- `src/data/0.9.6/torment-builds.json` se namjerno mijenja samo u Tasku 3 (naredbom `npm run data:torments`).
- Commitovi s lokalnim autorom „Buildfire dev“: nikad Co-Authored-By, nikad spominjanje AI-ja. Git postavke se ne diraju i ništa se ne pusha.
- Sve datoteke su UTF-8 s LF, bez CR. Nikad PowerShell `Set-Content` ni `Out-File`.
- `data-raw/` se samo čita. Izvoz `npm run data:game -- --game-version 0.9.6` ga čita, i to je dopušteno. Ništa se tamo ne piše i ne pokreće, i ne radi se `cd` u tu mapu.
- Port 5173 je vlasnikov dev server i ne dira se. Procesi se nikad ne gase po imenu.

## Review Focus

1. **Hangfire na Mysteriumu 0:** nema eksplozije, `explosionDps` je 0 i pretpostavke Hangfirea se ne bilježe. Test u Tasku 3.
2. **Torment IV (samo crit):** pogoci broje samo critove, a eksplozija broji punu štetu. `explosionDps` je isti kao bez Tormenta. Test u Tasku 3.
3. **Izabrani neprijatelj s otpornošću:** eksplozija na Mysteriumu I–II uzima otpornost na Physical, a na III na Fire. Test u Tasku 3.
4. **Igrač promijeni A-CROWD:**
   - 0 dodatnih znači 1 meta i svih 6 metaka u nju;
   - 5 dodatnih znači 6 meta po 1 metak.

   Test u Tasku 2 (funkcija) i u Tasku 3 (preko pretpostavke).
5. **Zastarjeli spremljeni buildovi:** nakon promjene motora `torment-builds.json` više ne odgovara. Postojeći test „is fresh“ pada, a Task 3 ih ponovno izračuna.

---

### Task 1: Brojevi eksplozije iz datoteka igre

**Files:**
- Modify: `scripts/data/game/manifest-0.9.6.ts` (`WEAPON_VALUES`, abecedno ispred Koscheija)
- Regenerate: `src/data/0.9.6/game/values.json` (naredbom `npm run data:game -- --game-version 0.9.6`)
- Test: `src/data/index.test.ts` (i test izvoza vrijednosti, ako mu treba fixture)

**Interfaces:**
- Produces, u `gameData.game.values`:
  - `"weapon.hangfire.explosionDamage"`: `{ value: number[] }`, po Mysteriumu 0–III: `[0, 30, 30, 30]`;
  - `"weapon.hangfire.extraDamagePerTarget"`: `{ value: number[] }`: `[0, 0, 0.25, 0.25]`;
  - `"weapon.hangfire.slugCurve"`: `{ value: GameCurve }`, ključevi (vrijeme, vrijednost): (0, 1), (1, 1), (2, 0,7), (3, 0,5), (4, 0,3).

**Izvori** (izvještaj §2 i §3):
- `curveRow("weapon.hangfire.explosionDamage", "Gameplay/Weapons/Perks/PerkAbilityData.json", "Perk.HC.Heavy.ExplosionDamage", [0, 1, 2, 3])`;
- `curveRow("weapon.hangfire.extraDamagePerTarget", "Gameplay/Weapons/Perks/PerkAbilityData.json", "Perk.HC.Heavy.ExtraDamagePerBullet", [0, 1, 2, 3])`;
- `{ key: "weapon.hangfire.slugCurve", source: { kind: "curveAsset", file: "Gameplay/Weapons/Perks/InherentWeaponPerks/HandCannon/Heavy/HC_Heavy_PureDamagePerBulletScalingCurve.json" } }`, s `xScale` kakav traži shema (1 ako je obavezan).

- [ ] **Step 1: Napiši test koji pada** (`src/data/index.test.ts`, „holds Hangfire's slug explosion numbers from the game files“)
  - `explosionDamage` je `[0, 30, 30, 30]`;
  - `extraDamagePerTarget` je `[0, 0, 0.25, 0.25]`;
  - `slugCurve.keys` imaju vremena `[0, 1, 2, 3, 4]` i vrijednosti `[1, 1, 0.7, 0.5, 0.3]` (`toBeCloseTo`).
- [ ] **Step 2: Pokreni i vidi da pada.** Run: `cd C:/Projekti/Buildfire && npx vitest run src/data/index.test.ts`. Expected: FAIL, ključevi ne postoje.
- [ ] **Step 3: Dodaj tri unosa u manifest.** Ako `curveRow` s više razina ne daje polje brojeva ili `curveAsset` traži drugo polje, prilagodi unos postojećem obliku (Whisper, Koschei). Ništa novo ne izmišljaj.
- [ ] **Step 4: Ponovi izvoz i provjeri diff.** Run: `cd C:/Projekti/Buildfire && npm run data:game -- --game-version 0.9.6 && git status --short`.
  - Expected: od podataka je promijenjen samo `src/data/0.9.6/game/values.json`, i to samo dodavanjem.
  - Ako se promijeni bilo što drugo, vrati te datoteke (`git checkout -- <file>`) i javi BLOCKED s popisom.
- [ ] **Step 5: Svi testovi, typecheck, commit.**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`

```bash
git add scripts/data/game src/data/0.9.6/game/values.json src/data/index.test.ts
git commit -m "feat: export Hangfire's slug explosion numbers from the game files"
```

### Task 2: Šteta eksplozija po spremniku

**Files:**
- Create: `src/engine/explosion.ts`, `src/engine/explosion.test.ts`
- Modify: `src/engine/weaponStats.ts` (polje `lodgedExplosion`, čitanje vrijednosti po Mysteriumu), `src/engine/weaponStats.test.ts`

**Interfaces:**
- Consumes: tri vrijednosti iz Taska 1; `evalCurve` iz `src/engine/curves.ts`.
- Produces:

```ts
// src/engine/explosion.ts
export type LodgedExplosion = { damage: number; slugCurve: GameCurve; extraDamagePerTarget: number; damageType: "Physical" | "Fire" };
/** The share of the explosion for the k-th slug (0-based) lodged in one target. The game reads the curve at k for the first two slugs and half a step later from the third (in-game H1–H2: 1, 1, 0.6, 0.4, then 0.3). */
export function slugFactor(curve: GameCurve, k: number): number;
/** The explosion damage of one magazine: `slugs` slugs spread as evenly as possible over `targets` targets (never more targets than slugs), before the target factor. Each explosion gains `extraDamagePerTarget` for every other target holding a slug. */
export function explosionPerMagazine(ex: LodgedExplosion, slugs: number, targets: number): number;
/** The most slugs any one target gets when `slugs` are spread over `targets`. */
export function slugsPerTarget(slugs: number, targets: number): number;
```

  - `WeaponStats.lodgedExplosion: LodgedExplosion | null`, u `src/engine/weaponStats.ts`.
  - Nije null samo kad sve tri vrijednosti postoje za `weapon.<slug>`, a šteta na Mysteriumu oružja je veća od 0.
  - `damage` i `extraDamagePerTarget` su elementi polja na indeksu Mysteriuma.
  - `damageType` je `"Fire"` na Mysteriumu III, inače `"Physical"`. Mysterium III Hangfirea ima Fire attack setove (izvještaj Q5, test H5).

- [ ] **Step 1: Napiši testove koji padaju**
  - `explosion.test.ts`, s `curve` = krivulja iz `gameData.game.values` i `m1 = { damage: 30, slugCurve: curve, extraDamagePerTarget: 0, damageType: "Physical" }`, `m2 = { ...m1, extraDamagePerTarget: 0.25 }`:
    - `[0, 1, 2, 3, 4, 5].map((k) => slugFactor(curve, k))` je približno `[1, 1, 0.6, 0.4, 0.3, 0.3]`;
    - `explosionPerMagazine(m1, 6, 1)` je 108, `(m1, 6, 3)` je 180;
    - `explosionPerMagazine(m2, 6, 3)` je 270, `(m2, 6, 2)` je 195, `(m2, 6, 1)` je 108;
    - `explosionPerMagazine(m2, 6, 10)` je 405 (6 meta po 1 metak, ×2,25);
    - `explosionPerMagazine(m1, 0, 3)` je 0;
    - `slugsPerTarget(6, 1)` je 6, `(6, 3)` je 2, `(6, 4)` je 2.
  - `weaponStats.test.ts`, „reads Hangfire's slug explosion by Mysterium“:
    - Mysterium 0 daje `lodgedExplosion` null;
    - I daje `{ damage: 30, extraDamagePerTarget: 0, damageType: "Physical" }` (`toMatchObject`);
    - II daje `extraDamagePerTarget` 0.25;
    - III daje `damageType` `"Fire"`;
    - Midas na III daje null.
- [ ] **Step 2: Pokreni i vidi da padaju.** Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine/explosion.test.ts src/engine/weaponStats.test.ts`.
- [ ] **Step 3: Implementiraj.**
  - `slugFactor` je `evalCurve(curve, k < 2 ? k : k + 0.5)`.
  - U `weaponStats.ts` dodaj čitač polja po Mysteriumu, uz postojeće `num` i `curveOf`.
  - Ništa drugo u `WeaponStats` se ne mijenja.
- [ ] **Step 4: Svi testovi, typecheck, commit.**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`

```bash
git add src/engine/explosion.ts src/engine/explosion.test.ts src/engine/weaponStats.ts src/engine/weaponStats.test.ts
git commit -m "feat: compute Hangfire's slug explosion damage per magazine"
```

### Task 3: Eksplozije u rezultatu, pretpostavke i spremljeni buildovi

**Files:**
- Modify: `src/engine/types.ts` (`WeaponResult.explosionDps`), `src/engine/evaluate.ts` (i `disabledResult`), `src/engine/cycle.ts` (izvoz `cycleSeconds` ili pomoćne funkcije za štetu po spremniku), `src/engine/explosion.ts` (`explosionTargetFactor`), `src/engine/hit.ts` (samo izvoz onoga što `explosionTargetFactor` treba, bez promjene rezultata pogotka)
- Modify: `src/data/0.9.6/curated/assumptions.json` (`A-HANGFIRE`, `A-HANGFIRE-TAIL`), te svaki literal `WeaponResult` koji `tsc` prijavi (`explosionDps: 0`)
- Regenerate: `src/data/0.9.6/torment-builds.json` (naredbom `npm run data:torments`)
- Test: `src/engine/evaluate.test.ts` ili `src/engine/golden.test.ts`, `src/engine/explosion.test.ts`

**Interfaces:**
- Consumes: `LodgedExplosion`, `explosionPerMagazine`, `slugsPerTarget`, `WeaponStats.lodgedExplosion` (Task 2).
- Produces:
  - `WeaponResult.explosionDps: number`. Sa štetom po punoj municiji ulazi u `sustainedDps`, a u `burstDps` ne ulazi.
  - `export function explosionTargetFactor(statuses: Statuses, elements: ElementsData, gameStatuses: GameStatuses, target: Target, damageType: "Physical" | "Fire"): number` u `explosion.ts`. Tipove uzmi kako ih `hit.ts` već koristi.

**Pravila:**
- **Faktor mete** je `stage(freeze) × stage(stun) × hitStatusFactor(statuses, elements, gameStatuses) × otpornost`.
  - Freeze, Stun i Burn uzimaju se kao u `hit.ts`.
  - Otpornost je `max(0, 1 − target.resistances[resistanceOf(damageType)] / 100)`.
  - Bez crita, weak spota, bonusa builda (`sums.*`) i pravila Tormenta za pogotke.
- **Broj meta** je `target.kind === "crowd" ? 1 + target.extraTargets : 1`.
- **Po spremniku:** `perMag = explosionPerMagazine(ex, cycle.shotsPerMag, targets) × faktor mete`.
- **DPS i municija:**
  - `explosionDps = perMag / (cycle.shotsPerMag / cycle.rateOfFire + cycle.reloadSeconds)`, a 0 kad je `rateOfFire ≤ 0`;
  - `ammoEconomy` dobiva `+ perMag × cycle.magazines`;
  - time to kill se ne mijenja.
- **Pretpostavke se bilježe ovako:**
  - `track.use("A-HANGFIRE")` kad je `perMag > 0`;
  - `track.use("A-HANGFIRE-TAIL")` kad je uz to `slugsPerTarget(shotsPerMag, targets) > 4`.
- **Pretpostavke u `assumptions.json`, doslovno:**

```json
{
  "id": "A-HANGFIRE",
  "title": "Hangfire's slug explosions",
  "explanation": "From Mysterium I each slug explodes when you reload, for 30 damage with no crit and none of the build's damage bonuses. In one target the third slug deals 60 % and the fourth 40 %. From Mysterium II each explosion gains 25 % for every other target holding a slug.",
  "value": null,
  "display": "30 per slug",
  "adjustable": false,
  "status": "measured",
  "usedIn": "Weapon numbers",
  "rationale": "Game files: PerkAbilityData rows Perk.HC.Heavy.ExplosionDamage (0, 30, 30, 30) and Perk.HC.Heavy.ExtraDamagePerBullet (0, 0, 0.25, 0.25), and the curve HC_Heavy_PureDamagePerBulletScalingCurve. The owner's Testing Ground tests H1 to H5 showed 30, 30, 18 and 12 in one target (the curve read half a step later from the third slug), 37 and 45 with two and three targets, no crit, Freeze ×1.5, and Burn from the first explosion at Mysterium III. The explosions come during the reload and add no time. Torment rules for firearm hits are not applied to them, and splash on nearby enemies is not counted."
}
```

```json
{
  "id": "A-HANGFIRE-TAIL",
  "title": "Hangfire's later slugs in one target",
  "explanation": "The fifth and sixth slug in one target are taken at 30 % of the explosion.",
  "value": null,
  "display": "30 %",
  "adjustable": false,
  "status": "assumed",
  "usedIn": "Weapon numbers",
  "rationale": "A target usually dies before its fifth explosion, so the value was not measured. It is the game-file curve read the same way as for the third and fourth slug."
}
```

- [ ] **Step 1: Napiši testove koji padaju**
  - `explosion.test.ts`:
    - `explosionTargetFactor` bez statusa i otpornosti daje 1;
    - sa `freeze.expected` 0.5 daje 1.5;
    - za metu s Fire otpornošću 50 daje 0.5 kad je tip `"Fire"`, a 1 kad je `"Physical"`.
  - `evaluate.test.ts` (ili `golden.test.ts`), Hangfire kao Main:
    - **Mysterium 0, crowd:** `explosionDps` je 0, a `assumptionsUsed` nema `A-HANGFIRE`.
    - **Mysterium I, boss:** `explosionDps` × (6 / brzina paljbe + reload) je 108. Ciklus uzmi iz motora (`fireCycle`/pomoćnici testova), a ne napamet. Uz to se bilježe `A-HANGFIRE` i `A-HANGFIRE-TAIL`.
    - **Mysterium II, crowd prema bossu:** omjer `explosionDps` je 270 / 108. Crowd bilježi `A-CROWD`, a ne bilježi `A-HANGFIRE-TAIL`.
    - **Mysterium II, crowd s pretpostavkom `A-CROWD` 0:** `explosionDps` je jednak bossu (Review Focus 4).
    - **Mysterium I, scenarij Torment IV (`critOnly`):** `explosionDps` je isti kao bez Tormenta, a `hit.expected` je manji (Review Focus 2).
    - **Mysterium III, izabrani neprijatelj s otpornošću na Fire:** `explosionDps` je smanjen za tu otpornost. Na Mysteriumu I uzima se otpornost na Physical (Review Focus 3). Neprijatelja i otpornosti uzmi iz podataka (`enemies` / `gameResistances`).
    - **Šteta po punoj municiji, Mysterium I, boss:** veća za `108 × magazines`, gdje je `magazines` = (spremnik + rezerva) / spremnik.
    - **Midas:** `explosionDps` je 0, a rezultat je isti kao prije.
- [ ] **Step 2: Pokreni i vidi da padaju.** Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine`.
- [ ] **Step 3: Implementiraj** pravila iznad.
  - `burstDps` ostaje kakav je.
  - Svaki literal `WeaponResult` koji `tsc` prijavi dobiva `explosionDps: 0`.
- [ ] **Step 4: Ponovo izračunaj spremljene buildove.** Run: `cd C:/Projekti/Buildfire && npm run data:torments && git status --short`.
  - Expected: promijenjen je `torment-builds.json`, uz kod i testove ovog taska.
  - Izvještaj daje Mainove po Tormentu i cilju prije i poslije, te gdje je Hangfire.
- [ ] **Step 5: Svi testovi, typecheck, build, commit.**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p . && npm run build && git status --short`

Expected: sve prolazi, a `npm run build` više ne mijenja `torment-builds.json`.

```bash
git add src/engine src/data/0.9.6/curated/assumptions.json src/data/0.9.6/torment-builds.json src/features
git commit -m "feat: count Hangfire's slug explosions in sustained DPS and ammo, and refresh the stored Torment builds"
```

### Task 4: Prikaz i objašnjenje

**Files:**
- Modify: `src/features/planner/results/WeaponRows.tsx`, `src/features/optimizer/why.ts`, `src/data/0.9.6/curated/effects.json` (napomena za `hangfire`), `src/features/math/MathPage.tsx`
- Test: testovi uz te datoteke (`why.test.ts`, `MathPage.test.tsx`, test rezultata planera koji već provjerava „Crowd hits“ ili najbliži)

**Interfaces:**
- Consumes: `WeaponResult.explosionDps` (Task 3).
- Produces: nema novih imena.

**Pravila (tekst doslovno):**
- **`WeaponRows.tsx`:** odmah iza retka „Crowd hits“ ide `{main.explosionDps > 0 && <Row name="Slug explosions" value={`+${formatDps(main.explosionDps)}`} />}`.
- **`why.ts`:** iza retka za „hits on other enemies“ ide `add(main.explosionDps / main.sustainedDps, (p) => `slug explosions make up ${p} of the DPS`)`.
- **`effects.json`, unos `hangfire`:**
  - `math` ostaje `"partial"`;
  - `note` glasi: „From Mysterium I each slug explodes on reload: 30 damage, less for later slugs in one target, ×1.5 spread over a crowd from Mysterium II. M3: the explosions are Fire and apply Burn (uptime medium). Splash on nearby enemies is not counted.“
- **`#/math`:** u odjeljku „Fire cycle“, iza postojećeg teksta, novi odlomak kroz `keepUnits`, doslovno:

> Hangfire's slugs explode when you reload, from Mysterium I: 30 damage each, with no crit and none of the build's damage bonuses, while Freeze, Stun, Burn and the target's resistance still apply. In one target the third slug deals 60 %, the fourth 40 % and later ones 30 %. From Mysterium II each explosion gains 25 % for every other target holding a slug, and on the Crowd target the slugs are spread over the main target and the extra enemies (A-CROWD). The explosions come during the reload, so they count in sustained DPS and in damage per full ammo, but not in burst DPS or time to kill (A-HANGFIRE, A-HANGFIRE-TAIL).

- [ ] **Step 1: Napiši testove koji padaju**
  - **Rezultati planera:** Hangfire Mysterium II (crowd) pokazuje redak „Slug explosions“ s vrijednošću `+<formatDps(explosionDps)>`, a Midas ga nema.
  - **`why.test.ts`:** rezultat s `explosionDps: 30`, `sustainedDps: 100` daje rečenicu sa „slug explosions make up 30“ (postotak u formatu kao ostale rečenice).
  - **`MathPage.test.tsx`:** postoji rečenica „The explosions come during the reload, so they count in sustained DPS and in damage per full ammo, but not in burst DPS or time to kill (A-HANGFIRE, A-HANGFIRE-TAIL).“, a postojeći test bez „broj + običan razmak + jedinica“ i dalje prolazi.
  - **Test podataka** koji čita `effects.json` i dalje prolazi.
- [ ] **Step 2: Pokreni i vidi da padaju.** Run: `cd C:/Projekti/Buildfire && npx vitest run src/features`.
- [ ] **Step 3: Implementiraj.**
- [ ] **Step 4: Svi testovi, typecheck, build, commit.**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p . && npm run build && git status --short`

Expected: sve prolazi, a `torment-builds.json` je nepromijenjen.

```bash
git add src/features src/data/0.9.6/curated/effects.json
git commit -m "feat: show Hangfire's slug explosions in the results and explain them on the math page"
```

## Završna provjera

Radi je kontroler nakon završnog pregleda.

- **Naredbe:** `npx vitest run`, `npx tsc --noEmit -p .` i `npm run build` prolaze. Najveći chunk je ispod 500 kB, a `torment-builds.json` se pri buildu ne mijenja.
- **Commitovi:** `git log --format=%B main..HEAD | grep -ci co-authored` daje 0. Autor je „Buildfire dev“, a promijenjene datoteke su UTF-8 bez CR.
- **Stvarni preglednik** (vlastiti preview na 5174, gašenje po PID-u; headless Edge s vlastitim profilom):
  - **Planer s Hangfireom:**
    - Mysterium II, Crowd: redak „Slug explosions“ postoji, a Main DPS je veći nego na Mysteriumu 0;
    - na Bossu je redak manji nego na Crowdu.
  - **`#/math`:** odlomak o Hangfireu i retci `A-HANGFIRE` i `A-HANGFIRE-TAIL` u tablici pretpostavki.
  - **`#/torments/iv`:** buildovi se prikazuju bez „Computing…“. Je li Hangfire među njima, to se samo zapiše.
  - **Konzola:** nema grešaka, osim poznatog 404 za favicon.
