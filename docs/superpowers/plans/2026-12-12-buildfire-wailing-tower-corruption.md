# Wailing Tower, poredak corrupted arcana — plan izvedbe

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** novi tab Tower (`#/tower`) koji svih 24 corrupted arcana poreda za build iz planera, u razinama Free, Mild, Moderate i Severe, s brojačem Taken.

**Architecture:**
- Corrupted arcane već su arcane u podacima: `arcana.json` ima 24 arcane s `prophecyTypes: ["Corrupted"]`, a 13 ih već ima efekte u `effects.json`.
- Motor dobiva tri stvari:
  - efekt `spellStatusPower`, za Dulled Witchcraft;
  - ponavljanje corrupted arcana, gdje svaka kopija vrijedi;
  - pretpostavku `A-CORRUPT-STACK`.
- Tower je čista logika u `src/features/tower/ranking.ts`. Ona za svaku arcanu pozove `evaluateBuild` s arcanom dodanom u build iz planera i usporedi rezultat po `metricValues`.
- Stranica, pohrana oznaka Taken, ruta, tab u zaglavlju i odjeljak na `#/math` su tanki slojevi oko te logike.

**Tech Stack:** React 19, react-router (HashRouter), TypeScript 7, zod 4, Vitest 5 + jsdom + Testing Library, CSS Modules.

**Odstupanja od dizajna** (odluke plana, uz razlog):
- **Nema novog popisa podataka (§5.7).** Svih 24 corrupted arcana već su u `arcana.json` (s wikija), a 13 ih ima vrijednosti u `effects.json`, iste kao u stringovima igre. Plan koristi te postojeće podatke i u Tasku 1 jednom provjerava vrijednosti u datotekama igre. Dizajn to dopušta („Inače kurirana datoteka s izvorima i testom koji provjerava vrijednosti“).
- **Imena su s wikija, kao u cijeloj aplikaciji (§5.2, §5.4).** 23 od 24 imena ista su kao u stringovima igre. Jedino se melee arcana zove Brittle Knuckles, a njezina bilješka spominje da je datoteke igre zovu Numbed Fist. Dizajn je tražio obrnuto, ali svako drugo ime u aplikaciji dolazi s wikija.

**Spec:** `docs/superpowers/specs/2026-12-12-buildfire-wailing-tower-corruption-design.md`

## Global Constraints

- Engleski tekst u aplikaciji. Točan tekst za svaki natpis dan je u planu i vrijedi doslovno. Hrvatski je samo u dokumentima projekta.
- Testovi se pokreću iz korijena repozitorija: `cd C:/Projekti/Buildfire && npx vitest run`. Prije svakog commita sve prolazi, `npx tsc --noEmit -p .` je čist, a `npm run build` prolazi s najvećim chunkom ispod 500 kB.
- Planer i Torments računaju isto kao prije. `npm run build` (koji pokreće `npm run data:torments`) ne smije promijeniti `src/data/0.9.6/torment-builds.json`.
- Commitovi idu s lokalnim autorom „Buildfire dev“. Nikad Co-Authored-By, nikad spominjanje AI-ja. Git postavke se ne diraju i ništa se ne pusha.
- Sve datoteke su UTF-8 s LF, bez CR. Nikad PowerShell `Set-Content` ni `Out-File`.
- `data-raw/` se samo čita: ništa se tamo ne pokreće, ne uvozi i ne zapisuje.
- Port 5173 je vlasnikov dev server i ne dira se. Vlastiti preview ide na 5174 i gasi se po PID-u. Procesi se nikad ne gase po imenu.
- Znak minus u tekstu je U+2212 (`−`), a između broja i `%` ide NBSP (U+00A0), kao u `src/features/planner/format.ts`.

## Review Focus

1. **Prazan planer (nema Main):** Tower ne smije pasti ni pokazati NaN. `rankCorruptions` vraća `[]`, a stranica pokazuje poruku s poveznicom na planer. Test je u Tasku 2 i Tasku 3.
2. **Pokvaren ili star zapis u `localStorage`:** neispravan JSON, nepoznata imena, negativni, decimalni ili ogromni brojevi. Učitavanje vraća samo poznate arcane s cijelim brojem od 1 do 7, a ostalo tiho odbaci. Test je u Tasku 3.
3. **Uloga s DPS-om 0** (Backup prazan, Demonic prazan ili već utišan): gubitak te uloge je 0, a ne NaN ili Infinity. Test je u Tasku 2.
4. **Ista arcana i u planeru i kao Taken:** obje kopije vrijede, jer svaka kopija vrijedi. Test je u Tasku 2.
5. **Pet tabova na mobitelu:** zaglavlje na 390 i 360 px ne smije prelijevati. To provjerava završna provjera u stvarnom pregledniku. Na to se odnosi i ograničenje iz dizajna (§5.1): ne skraćuju se imena i ne skriva se tab.

---

### Task 1: Motor — Dulled Witchcraft i ponovljene corrupted arcane

**Files:**
- Modify: `src/data/schema.ts` (EffectSchema, oko retka 322)
- Modify: `src/engine/status.ts` (`computeStatuses`, oko redaka 89–120)
- Modify: `src/engine/resolve.ts` (dio „Arcana.“ u `resolveBuild`)
- Modify: `src/data/0.9.6/curated/effects.json` (novi unos `arcanum:dulled-witchcraft`)
- Modify: `src/data/0.9.6/curated/assumptions.json` (nova `A-CORRUPT-STACK`)
- Test: `src/engine/status.test.ts`, `src/engine/resolve.test.ts`, `src/engine/evaluate.test.ts`, `src/data/index.test.ts`

**Interfaces:**
- Produces:
  - efekt `{ type: "spellStatusPower"; value: EffectValue; uptime: UptimeClass }`, istog oblika kao `weaponStatusPower`;
  - `isCorruptedArcanum(data: GameData, slug: string): boolean` u `src/engine/resolve.ts`, izvezen i iz `src/engine/index.ts`. Vraća true kad arcana postoji i `prophecyTypes` sadrži `"Corrupted"`;
  - `resolveBuild` primjenjuje svaku kopiju corrupted arcane u `build.arcana` i ne javlja `duplicateItem` za njih. Za sve ostale arcane ponašanje ostaje isto.

- [ ] **Step 1: Napiši testove koji padaju**

`src/engine/evaluate.test.ts`:

```ts
it("applies each copy of a Corrupted arcanum, adding up in the WeaponPower pool", () => {
  const build = (arcana: string[]) => ({
    ...emptyBuild(), weapons: { main: { slug: "midas", mysterium: 0 as const }, backup: null, demonic: null },
    arcana: arcana.map((slug) => ({ slug, tier: 0 })),
  });
  const dps = (arcana: string[]) => evaluateBuild(build(arcana), DEFAULT_SCENARIO, gameData).main!.sustainedDps;
  expect(dps(["dulled-primary"]) / dps([])).toBeCloseTo(0.75, 9);
  expect(dps(["dulled-primary", "dulled-primary"]) / dps([])).toBeCloseTo(0.5, 9);
  expect(evaluateBuild(build(["dulled-primary", "dulled-primary"]), DEFAULT_SCENARIO, gameData).warnings).toEqual([]);
  expect(evaluateBuild(build(["dulled-primary", "dulled-primary"]), DEFAULT_SCENARIO, gameData).assumptionsUsed.map((a) => a.id))
    .toContain("A-CORRUPT-STACK");
});
```

`src/engine/resolve.test.ts`: test „still rejects a repeated regular arcanum“. Ista obična arcana (ne corrupted) dvaput u `build.arcana` i dalje daje jedno upozorenje `duplicateItem` s njezinim slugom i primjenjuje se jednom. Uzmi arcanu koja već ima efekt u `effects.json`, a nije corrupted.

`src/engine/status.test.ts`: test „scales spell statuses by spell status power“, napravljen po uzoru na postojeći test za Barachiel („boosts weapon statuses with Barachiel's status power“):
- status iz izvora vrste `"spell"` s efektom `spellStatusPower` vrijednosti −0,75 ima vrijednost ×0,25;
- isti status iz izvora vrste `"weapon"` ostaje nepromijenjen.

`src/data/index.test.ts`:

```ts
it("lists the stacking of Corrupted arcana as an assumption", () => {
  expect(byId.get("A-CORRUPT-STACK")).toMatchObject({ value: null, adjustable: false, status: "assumed" });
});
it("gives Dulled Witchcraft a three-quarter cut to spell status power", () => {
  const entry = gameData.effects.find((e) => e.kind === "arcanum" && e.slug === "dulled-witchcraft");
  expect(entry?.effects).toEqual([expect.objectContaining({ type: "spellStatusPower", value: -0.75 })]);
  expect(entry?.math).toBe("partial");
});
```

(Ako `gameData.effects` nije pravo ime polja, koristi polje koje `src/data/index.ts` izvozi za kurirane efekte. Asercije ostaju iste.)

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/engine/evaluate.test.ts src/engine/status.test.ts src/engine/resolve.test.ts src/data/index.test.ts`
Expected: novi testovi padaju. Omjer za dva Dulled Primary je 0,75 umjesto 0,5, uz upozorenje `duplicateItem`, a `A-CORRUPT-STACK` i `dulled-witchcraft` ne postoje.

- [ ] **Step 3: Implementiraj**

- **`schema.ts`:** dodaj `z.object({ ...mysteriumShape, type: z.literal("spellStatusPower"), value: EffectValueSchema, uptime: uptimeClass })` odmah iza `weaponStatusPower`.
- **`status.ts`:**
  - uz `weaponPower` izračunaj `spellPower` na isti način iz efekata `spellStatusPower`, ali ga ograniči na najmanje 0;
  - u `sources` dodaj `else if (e.source.kind === "spell") value *= spellPower;`;
  - komentar: „Dulled Witchcraft cuts the power of statuses that come from spells.“
- **`resolve.ts`:**
  - u petlji arcana, provjera `seenArcana` preskače arcane za koje `isCorruptedArcanum` vraća true;
  - kad se corrupted arcana pojavi drugi put, pozovi `track.use("A-CORRUPT-STACK")`.
- **`effects.json`:** novi unos:

```json
{ "kind": "arcanum", "slug": "dulled-witchcraft", "math": "partial",
  "note": "Statuses from spells lose three quarters of their power; direct spell damage is not in the math.",
  "effects": [{ "type": "spellStatusPower", "value": -0.75 }] }
```

Poštuj format datoteke (uvlake, redoslijed ključeva kao kod susjednih unosa).

- **`assumptions.json`:** novi unos, iza ostalih pretpostavki o arcanama ili na kraju:

```json
{
  "id": "A-CORRUPT-STACK",
  "title": "Repeated Corrupted Arcana",
  "explanation": "The same Corrupted Arcanum taken twice counts twice; two Dulled Primary give −0.50 in the WeaponPower pool.",
  "value": null,
  "display": "each copy counts",
  "adjustable": false,
  "status": "assumed",
  "usedIn": "Tower",
  "rationale": "The wiki's Wailing Tower page says a Corrupted Arcanum can appear in more than one row, but not how two copies combine. The game adds bonuses to one attribute together (GAS), so the copies are added."
}
```

- **Provjera vrijednosti:** jednom, samo čitanjem, provjeri u `data-raw/game/0.9.6/Witchfire/Content/Gameplay/Events/Boosters/CorruptedBoostersAbilityData.json` i u `Effects/Corrupted/BoosterEffect_Corrupted_WPN_05.json` da su vrijednosti za Dulled Primary, Secondary i Demonic −0,25, −0,25 i −0,50, za Depleted −0,50, a za Dulled Witchcraft (`ATTR_03`) −0,75. Nalaz upiši u izvještaj. Ako se neka vrijednost razlikuje, vrijedi datoteka igre: ispravi `effects.json` i to navedi.

- [ ] **Step 4: Pokreni testove i provjeri Torment buildove**

Run: `cd C:/Projekti/Buildfire && npx vitest run`, zatim `npm run build`, zatim `git status --short`.
Expected:
- svi testovi prolaze;
- build je čist;
- `git status` ne pokazuje promjenu u `src/data/0.9.6/torment-builds.json`.

- [ ] **Step 5: Commit**

```bash
git add src/data/schema.ts src/engine/status.ts src/engine/resolve.ts src/engine/index.ts src/data/0.9.6/curated/effects.json src/data/0.9.6/curated/assumptions.json src/engine/*.test.ts src/data/index.test.ts
git commit -m "feat: count each Corrupted arcanum and cut spell status power for Dulled Witchcraft"
```

### Task 2: Poredak corrupted arcana

**Files:**
- Create: `src/features/tower/ranking.ts`
- Test: `src/features/tower/ranking.test.ts`

**Interfaces:**
- Consumes:
  - `isCorruptedArcanum` (Task 1);
  - `evaluateBuild`;
  - `metricValues(result): [number, number, number]` iz `src/features/planner/candidates.ts` (Main sustained, Backup sustained, Demonic `ammoEconomy`);
  - `PlannerState` iz `src/features/planner/state.ts`;
  - `formatShare` i znakovi iz `src/features/planner/format.ts`.
- Produces:

```ts
export type CorruptionTier = "free" | "mild" | "moderate" | "severe";
export type TakenCounts = Readonly<Record<string, number>>;
export type CorruptionLosses = { main: number; backup: number; demonic: number };
export type RankedCorruption = {
  slug: string; name: string; tier: CorruptionTier;
  /** null for the arcana with a fixed tier */
  score: number | null; losses: CorruptionLosses | null;
  /** the explanation shown instead of, or after, the losses */
  note: string | null;
  taken: number;
};
export const SCORE_WEIGHTS = { main: 1, backup: 0.5, demonic: 0.25 } as const;
export const TIER_LIMITS = { free: 0.005, mild: 0.05, moderate: 0.15 } as const;
export const TIER_ORDER: readonly CorruptionTier[] = ["free", "mild", "moderate", "severe"];
export const TIER_LABELS: Record<CorruptionTier, string> = { free: "Free", mild: "Mild", moderate: "Moderate", severe: "Severe" };
export function corruptedSlugs(data: GameData): string[];
export function withTaken(state: PlannerState, taken: TakenCounts, data: GameData): PlannerState;
export function rankCorruptions(state: PlannerState, taken: TakenCounts, data: GameData): RankedCorruption[];
export function costText(c: RankedCorruption): string;
```

**Pravila koja testovi ne određuju do kraja** (iz dizajna §5.3–§5.5):

- `corruptedSlugs`: slugovi arcana za koje `isCorruptedArcanum` vraća true, redom kojim su u `data.arcana`.
- `withTaken`: vraća novo stanje. Na `build.arcana` dodaje `{ slug, tier: 0 }` onoliko puta koliko je zapisano u `taken` (samo za corrupted slugove i samo za cijele brojeve veće od 0). Ulazno stanje se ne mijenja.
- `rankCorruptions`:
  1. Ako je `state.build.weapons.main === null`, vraća `[]`.
  2. **Osnova:** `metricValues` za `withTaken(state, taken)`.
  3. **Fiksna razina:** svaka arcana iz tablice `FIXED` (ispod) dobiva razinu i bilješku iz tablice, a `score` i `losses` su `null`. Izuzetak je Depleted Primary, Secondary ili Demonic kad u osnovnom rezultatu ta uloga nema oružje (`null`) ili je `disabled`. Tada je razina `"free"`, a bilješka „No cost: that weapon is empty or already silent.“
  4. **Izračun za ostale:**
     - kandidat je `withTaken` s jednom kopijom više;
     - gubitak po ulozi je `base > 0 ? clamp(1 − kandidat / base, 0, 1) : 0`;
     - `score = Σ SCORE_WEIGHTS × gubitak`;
     - razina: `score < 0.005` → free, `≤ 0.05` → mild, `≤ 0.15` → moderate, inače severe.
  5. **Najniža razina Mild** za `MIN_MILD`:
     - silent-light-spell → `lightSpell`;
     - silent-heavy-spell → `heavySpell`;
     - dulled-witchcraft → `lightSpell` ili `heavySpell`;
     - silent-ring → `ring`, silent-relic → `relic`, silent-fetish → `fetish`.
     - Ako je bilo koji navedeni slot u `state.build` pun, a razina je free, postaje mild. Bilješka je za spellove i Dulled Witchcraft „Direct spell damage is not in the math.“, a za prsten, relikviju i fetiš „Its other effects are lost too.“
     - Bilješka se dodaje i kad je razina već viša od Mild.
  6. **Poredak:**
     - po `TIER_ORDER`;
     - unutar razine prvo izračunate, po `score` uzlazno, uz jednake po redu iz `corruptedSlugs`;
     - zatim fiksne, redom iz tablice `FIXED`.
  7. `name` je ime arcane iz `data.arcana`, a `taken` je broj iz `taken` (0 ako ga nema).
- `costText`:
  - za fiksne vraća `note`;
  - za izračunate spaja gubitke veće od 0,005 s „ · “, redom Main, Backup, Demonic. Oblik je `−25 % Main DPS`, `−25 % Backup DPS`, `−50 % Demonic damage per load`, s postotkom iz `formatShare(gubitak)` i minusom U+2212;
  - ako nema nijednog takvog gubitka, vraća „No cost for this build“;
  - ako postoji `note`, dodaje ga iza teksta, odvojenog s „ · “.

**Tablica `FIXED`** (redom, razina i doslovna bilješka):

| slug | razina | bilješka |
|---|---|---|
| stamina-halved | severe | Max Stamina halved: fewer sprints and dashes. |
| dulled-stamina | severe | Stamina comes back four times slower: fewer sprints and dashes. |
| no-retreat | moderate | Hard to back away or dash backwards from melee attacks. |
| dulled-healing | moderate | Healing does a quarter as much. |
| stationary-scope | moderate | You stand still while aiming down sights. |
| depleted-primary | moderate | Half the Main ammo reserves: you run dry sooner. |
| health-halved | mild | Max Health halved: fine while you keep your distance. |
| lifeleech | mild | Costs half your current Health once. |
| potion-loss | mild | Costs one Healing Elixir once. |
| grounded | mild | No jumping in the air. |
| brittle-knuckles | mild | No melee. Melee is not in the math; the game files call it Numbed Fist. |
| depleted-secondary | mild | Half the Backup ammo reserves. |
| depleted-demonic | mild | Half the Demonic ammo reserves. |

- [ ] **Step 1: Napiši testove koji padaju** (`src/features/tower/ranking.test.ts`)

Pomoćno stanje: `const state = (over: Partial<Build>) => ({ build: { ...emptyBuild(), weapons: { main: { slug: "midas", mysterium: 0 }, backup: null, demonic: null }, ...over }, scenario: DEFAULT_SCENARIO })`.
`find(list, slug)` vraća redak za taj slug.

```ts
it("lists the 24 Corrupted Arcana", () => {
  expect(corruptedSlugs(gameData)).toHaveLength(24);
  expect(corruptedSlugs(gameData)).toEqual(expect.arrayContaining(["dulled-primary", "brittle-knuckles", "silent-secondary"]));
});
it("returns nothing without a Main weapon", () => {
  expect(rankCorruptions({ build: emptyBuild(), scenario: DEFAULT_SCENARIO }, {}, gameData)).toEqual([]);
});
it("puts Dulled Primary at a quarter of Main DPS, Severe", () => {
  const c = find(rankCorruptions(state({}), {}, gameData), "dulled-primary");
  expect(c.losses!.main).toBeCloseTo(0.25, 9);
  expect(c.score).toBeCloseTo(0.25, 9);
  expect(c.tier).toBe("severe");
  expect(costText(c)).toBe("\u221225\u00A0% Main DPS");
});
it("makes Dulled Secondary Free without a Backup and counts half its loss with one", () => {
  expect(find(rankCorruptions(state({}), {}, gameData), "dulled-secondary").tier).toBe("free");
  const withBackup = state({ weapons: { main: { slug: "midas", mysterium: 0 }, backup: { slug: "cricket", mysterium: 0 }, demonic: null } });
  const c = find(rankCorruptions(withBackup, {}, gameData), "dulled-secondary");
  expect(c.losses!.backup).toBeCloseTo(0.25, 9);
  expect(c.score).toBeCloseTo(0.125, 9);
  expect(c.tier).toBe("moderate");
});
it("makes the Secondary curses Free once Silent Secondary is taken", () => {
  const withBackup = state({ weapons: { main: { slug: "midas", mysterium: 0 }, backup: { slug: "cricket", mysterium: 0 }, demonic: null } });
  const list = rankCorruptions(withBackup, { "silent-secondary": 1 }, gameData);
  expect(find(list, "dulled-secondary").tier).toBe("free");
  expect(find(list, "depleted-secondary").tier).toBe("free");
  expect(find(list, "silent-secondary").taken).toBe(1);
});
it("measures the next copy against the copies already taken", () => {
  // Pool 1 − 0.50 → 1 − 0.75: the third copy costs half of what is left.
  expect(find(rankCorruptions(state({}), { "dulled-primary": 2 }, gameData), "dulled-primary").losses!.main).toBeCloseTo(0.5, 9);
});
it("counts a copy in the planner and a taken copy both", () => {
  const planner = state({ arcana: [{ slug: "dulled-primary", tier: 0 }] });
  expect(find(rankCorruptions(planner, { "dulled-primary": 1 }, gameData), "dulled-primary").losses!.main).toBeCloseTo(0.5, 9);
});
it("keeps a spell curse at least Mild while the spell slot is filled", () => {
  expect(find(rankCorruptions(state({}), {}, gameData), "silent-light-spell").tier).toBe("free");
  const c = find(rankCorruptions(state({ lightSpell: { slug: "blight-cyst", mysterium: 0 } }), {}, gameData), "silent-light-spell");
  expect(TIER_ORDER.indexOf(c.tier)).toBeGreaterThanOrEqual(TIER_ORDER.indexOf("mild"));
  expect(c.note).toBe("Direct spell damage is not in the math.");
});
it("gives the arcana without damage their fixed tiers", () => {
  const list = rankCorruptions(state({}), {}, gameData);
  expect(find(list, "stamina-halved")).toMatchObject({ tier: "severe", score: null, note: "Max Stamina halved: fewer sprints and dashes." });
  expect(find(list, "no-retreat").tier).toBe("moderate");
  expect(find(list, "health-halved").tier).toBe("mild");
  expect(find(list, "depleted-secondary")).toMatchObject({ tier: "free", note: "No cost: that weapon is empty or already silent." });
});
it("orders by tier, then computed by score, then fixed ones", () => {
  const list = rankCorruptions(state({}), {}, gameData);
  const tiers = list.map((c) => TIER_ORDER.indexOf(c.tier));
  expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
  const severe = list.filter((c) => c.tier === "severe");
  expect(severe.findIndex((c) => c.score === null)).toBeGreaterThan(severe.findIndex((c) => c.slug === "dulled-primary"));
  expect(list).toHaveLength(24);
});
it("never gives NaN or Infinity", () => {
  for (const c of rankCorruptions(state({}), { "silent-demonic": 1 }, gameData)) {
    if (c.losses) for (const v of Object.values(c.losses)) expect(Number.isFinite(v)).toBe(true);
  }
});
```

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/tower/ranking.test.ts`
Expected: FAIL, modul ne postoji.

- [ ] **Step 3: Implementiraj `src/features/tower/ranking.ts`** prema pravilima i tablici iznad. Bez Reacta.

- [ ] **Step 4: Pokreni testove**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/tower`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/tower/ranking.ts src/features/tower/ranking.test.ts
git commit -m "feat: rank the Corrupted Arcana for the planner build"
```

### Task 3: Oznake Taken i stranica Tower

**Files:**
- Create: `src/features/tower/takenStore.ts`, `src/features/tower/takenStore.test.ts`
- Create: `src/features/tower/TowerPage.tsx`, `src/features/tower/TowerPage.module.css`, `src/features/tower/TowerPage.test.tsx`
- Modify: `src/app/AppRoutes.tsx` (ruta `tower` uz ostale u istom `Layout`-u)

**Interfaces:**
- Consumes: `rankCorruptions`, `costText`, `TIER_ORDER`, `TIER_LABELS`, `TakenCounts` i `corruptedSlugs` (Task 2); `usePlanner()` iz `src/features/planner/PlannerContext.tsx`.
- Produces:

```ts
export const TAKEN_KEY = "buildfire.tower.taken.v1";
export const MAX_TAKEN = 7;
export function parseTaken(raw: string | null, validSlugs: ReadonlySet<string>): TakenCounts;
export function useTaken(validSlugs: ReadonlySet<string>): {
  taken: TakenCounts; take: (slug: string) => void; undo: (slug: string) => void; reset: () => void;
};
export function TowerPage(): JSX.Element;
```

**Pravila:**
- **`parseTaken`:**
  - neispravan JSON, `null` ili nešto što nije objekt daje `{}`;
  - zadržava samo slugove iz `validSlugs`, s vrijednošću koja je konačan broj;
  - vrijednost se zaokružuje prema dolje i ograničava na najviše `MAX_TAKEN`; manje od 1 se odbacuje.
- **`useTaken`:**
  - čita `window.localStorage` jednom pri postavljanju;
  - piše pri svakoj promjeni;
  - pristup `localStorage` u `try`/`catch`, pa bez pohrane radi samo u memoriji;
  - `take` povećava za 1 (najviše `MAX_TAKEN`), `undo` smanjuje i briše na 0, `reset` briše sve.
- **Stranica** (tekst doslovno):
  - `<h1>` „Wailing Tower“.
  - Uvod: „Corrupted Arcana ranked for the build in your planner, cheapest first. Mark the ones you take; the rest are ranked again.“
  - **Bez Main:**
    - samo poruka „Pick a Main weapon in the planner first.“ i poveznica „Open the planner“ na `/planner`;
    - bez popisa i bez gumba.
  - **S Main**, jedan redak: „For: “, pa Main, Backup i Demonic s imenima iz podataka. Mysterium ide kao `MYSTERIUM_LABELS` iz `src/features/planner/labels.ts` (npr. „Midas II“). Prazne uloge se izostave, a odvojene su s „ · “. Iza toga poveznica „Edit in planner“ na `/planner`.
  - Gumb „New expedition“ (zove `reset`) i tekst „Taken: N“, gdje je N zbroj svih brojača.
  - Četiri skupine, svaka s naslovom `<h2>` iz `TIER_LABELS`. Prazna skupina se ne prikazuje.
  - **Svaki redak:**
    - ime arcane;
    - `costText`;
    - gumb „Take“ (`aria-label` „Take {name}“);
    - kad je `taken > 0`: tekst „Taken ×N“ i gumb „−“ (`aria-label` „Undo {name}“), a redak je prigušen.
  - **Okvir „Tips“** (`<h2>` „Tips“) s točno ove četiri točke:
    1. „Every Corrupted Totem costs another Corrupted Arcanum. Use one only when you really need the health or ammo.“
    2. „The first floor always has a Divine Essence Totem and a Standard Ammo Totem.“
    3. „Look for Free ones first: a curse on something you don't use, or have already lost, costs nothing.“
    4. „Corrupted Arcana stay until the end of the expedition.“
  - **Izgled:**
    - retci su zbijeni, jedan redak po arcani na računalu, kao tablice u Libraryju;
    - cilj je da na 1366 × 768 stanu barem skupine Free, Mild i Moderate bez skrolanja, ili cijeli popis ako stane;
    - ispod 900 px redak se smije prelomiti u dva;
    - boje i fontovi su postojeći tokeni stranice.
- `rankCorruptions` se računa u `useMemo` ovisno o stanju planera i `taken`.

- [ ] **Step 1: Napiši testove koji padaju**

`src/features/tower/takenStore.test.ts`:

```ts
const valid = new Set(["dulled-primary", "silent-ring"]);
it("reads only known arcana with whole counts from 1 to 7", () => {
  expect(parseTaken(JSON.stringify({ "dulled-primary": 2.9, "silent-ring": 99, "nope": 1, "x": -1 }), valid))
    .toEqual({ "dulled-primary": 2, "silent-ring": 7 });
});
it("treats broken or missing data as nothing taken", () => {
  for (const raw of [null, "", "{", "[]", "42", JSON.stringify({ "dulled-primary": "2" }), JSON.stringify({ "dulled-primary": 0 })])
    expect(parseTaken(raw, valid)).toEqual({});
});
```

`src/features/tower/TowerPage.test.tsx` (render unutar `PlannerProvider` i `MemoryRouter`, kao drugi testovi stranica; prije svakog testa `localStorage.clear()`):
- **„asks for a Main weapon first“:** prazan planer pokazuje „Pick a Main weapon in the planner first.“ i poveznicu „Open the planner“, a nema gumba „New expedition“.
- **„ranks the arcana for the planner build“:**
  - planer s Midasom kao Main (postavi ga istim putem kao drugi testovi stranica, npr. akcijom reducera ili linkom builda);
  - naslovi „Free“, „Mild“ i „Severe“ postoje;
  - redak „Dulled Primary“ je pod „Severe“ i sadrži „−25 % Main DPS“;
  - redak „Stamina Halved“ sadrži „Max Stamina halved: fewer sprints and dashes.“
- **„takes, undoes and starts a new expedition“:**
  - klik na „Take Silent Ring“ pokazuje „Taken ×1“ i „Taken: 1“, a `localStorage.getItem(TAKEN_KEY)` sadrži `"silent-ring":1`;
  - klik na „Undo Silent Ring“ vraća „Taken: 0“;
  - nakon dva Take i klika na „New expedition“ prikazuje se „Taken: 0“, a zapis je prazan objekt ili ga nema.
- **„remembers the taken arcana“:** zapiši `{"silent-ring":1}` u `localStorage` prije rendera, pa provjeri da je „Taken: 1“ prikazan.
- **„shows the tips“:** sve četiri točke postoje doslovno.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/tower`
Expected: novi testovi padaju, jer moduli ne postoje.

- [ ] **Step 3: Implementiraj** `takenStore.ts` i `TowerPage.tsx` sa stilovima, te dodaj `<Route path="tower" element={<TowerPage />} />` u `AppRoutes.tsx`.

- [ ] **Step 4: Pokreni sve testove**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p .`
Expected: sve prolazi.

- [ ] **Step 5: Commit**

```bash
git add src/features/tower src/app/AppRoutes.tsx
git commit -m "feat: show the Tower page with the ranked Corrupted Arcana and Taken marks"
```

### Task 4: Tab u zaglavlju i odjeljak na `#/math`

**Files:**
- Modify: `src/components/Header.tsx` (`NAV_ITEMS`), po potrebi `src/components/Header.module.css`
- Modify: `src/app/AppRoutes.test.tsx`
- Modify: `src/features/math/MathPage.tsx`, `src/features/math/MathPage.test.tsx`

**Interfaces:**
- Consumes: ruta `/tower` (Task 3), te `SCORE_WEIGHTS` i `TIER_LIMITS` (Task 2) za brojke u tekstu na `#/math`.
- Produces: nema novih imena.

**Pravila:**
- **`NAV_ITEMS`:** Planner, Torments, **Tower** (`/tower`), Library, Guide.
- **Stranica `#/math`:** novi odjeljak s naslovom `<h2>` „Wailing Tower“, ispred odjeljka „Not in math“. Tekst glasi doslovno, s brojkama iz konstanti iz Taska 2, a ne upisanima:

> The Tower tab ranks the Corrupted Arcana for the build in the planner. Each one is measured by adding it to the build, together with the ones you marked as taken. Its score is the loss of Main DPS, plus half the loss of Backup DPS, plus a quarter of the loss of Demonic damage per load. Below 0.5 % it is Free, up to 5 % Mild, up to 15 % Moderate, and above that Severe. Arcana that change no damage, such as Health Halved or Stamina Halved, have a fixed tier. Direct spell damage is not in the math, so a curse on a filled spell or item slot is at least Mild. The same arcanum taken twice counts twice (A-CORRUPT-STACK).

Postotke formatiraj s NBSP-om, kao ostatak stranice (`keepUnits`).

- [ ] **Step 1: Napiši testove koji padaju**
  - `AppRoutes.test.tsx`: popis u testu „shows brand, nav and data version“ postaje `["Planner", "Torments", "Tower", "Library", "Guide"]`, a linkovi su tim redom u navigaciji.
  - Novi slučaj u tablici ruta: `["/tower", "Wailing Tower"]`.
  - Test „marks the Tower tab current on /tower“, po uzoru na postojeći test za Guide.
  - `MathPage.test.tsx`: postoji naslov „Wailing Tower“ i rečenica „Its score is the loss of Main DPS, plus half the loss of Backup DPS, plus a quarter of the loss of Demonic damage per load.“, a tablica pretpostavki ima redak `A-CORRUPT-STACK`.

- [ ] **Step 2: Pokreni i vidi da padaju**

Run: `cd C:/Projekti/Buildfire && npx vitest run src/app/AppRoutes.test.tsx src/features/math/MathPage.test.tsx`
Expected: FAIL, jer taba i odjeljka nema.

- [ ] **Step 3: Implementiraj.** Zaglavlje mora stati na 390 i 360 px. Ako ne stane, smanji razmak ili veličinu teksta tabova u `Header.module.css`, ali ne skraćuj imena i ne skrivaj tab. Provjeri to u stvarnom pregledniku (vlastiti preview na 5174, headless Edge preko CDP-a, `Emulation.setDeviceMetricsOverride`), a nalaz upiši u izvještaj.

- [ ] **Step 4: Pokreni sve, typecheck i build**

Run: `cd C:/Projekti/Buildfire && npx vitest run && npx tsc --noEmit -p . && npm run build && git status --short`
Expected: sve prolazi, a `torment-builds.json` je nepromijenjen.

- [ ] **Step 5: Commit**

```bash
git add src/components/Header.tsx src/components/Header.module.css src/app/AppRoutes.test.tsx src/features/math/MathPage.tsx src/features/math/MathPage.test.tsx
git commit -m "feat: add the Tower tab and explain its ranking on the math page"
```

## Završna provjera

Radi je kontroler nakon završnog pregleda.

- `npx vitest run`, `npx tsc --noEmit -p .` i `npm run build`: sve prolazi, najveći chunk je ispod 500 kB, a `torment-builds.json` je nepromijenjen.
- `git log --format=%B main..HEAD | grep -ci co-authored` daje 0. Svi commitovi imaju autora „Buildfire dev“, a promijenjene datoteke su UTF-8 bez CR.
- **Stvarni preglednik** (vlastiti preview na 5174, gašenje po PID-u; headless Edge s vlastitim profilom, pod `timeout 75`):
  - učitaj build linkom (`#/b/…`, Midas + Cricket), pa klikni tab Tower;
  - **1366 × 768:**
    - popis se vidi;
    - Dulled Primary je pod Severe;
    - izmjeri dno skupine Moderate u odnosu na 768 px i zapiši je li stala bez skrolanja;
    - klik na Take mijenja broj, a nakon osvježavanja stranice oznaka ostaje;
  - **390 i 360 px:**
    - zaglavlje bez vodoravnog prelijevanja (`scrollWidth ≤ innerWidth`);
    - svih pet tabova vidljivo;
    - stranica Tower bez prelijevanja;
  - `#/math` ima odjeljak „Wailing Tower“ i redak `A-CORRUPT-STACK`;
  - u konzoli nema grešaka, osim poznatog 404 za favicon.
- **Guide:** slika „share“ izrezuje zaglavlje, pa će do snimanja za 1.0 pokazivati četiri taba. To je odluka iz dizajna (Guide nije u opsegu). U STATUS se upisuje kao stavka za snimanje s 1.0.
