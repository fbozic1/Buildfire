# Buildovi za Witch Vaultove — plan izvedbe

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** kartica „Vaults“ s tri spremljena builda za svaki od pet Witch Vaultova i svaki stil. Buildovi su rangirani po prosječnom trajnom DPS-u Maina protiv neprijatelja vaulta, na najmanjem Gnosisu vaulta.

**Architecture:**
- **Podaci:** kurirani `src/data/0.9.6/curated/vaults.json` (zod shema, `gameData.vaults`). Puni ga istraživanje datoteka igre, a wiki je rezerva.
- **Ocjena:** čista logika u `src/features/vaults/model.ts`. Svaki neprijatelj se računa kao izabrani neprijatelj, a prosjek ide kroz postojeći `evaluateBuild`.
- **Pretraga:** postojeća Torment pretraga dobiva dvije izvučene funkcije: `styleRules` za pravila stila i `searchBuilds` za tri Maina. Vault pretraga (`src/features/vaults/search.ts`) ih koristi s vlastitim stanjem i ocjenom. Torment pretraga računa točno kao prije.
- **Spremanje:** skripta `npm run data:vaults` sprema sve u `src/data/0.9.6/vault-builds.json`, a test svježine javlja kad je zastarjelo.
- **Stranica:** `#/vaults/<id>` samo prikazuje spremljene buildove i nikad ne računa pretragu.

**Tech Stack:** React 19, react-router (HashRouter), TypeScript 7, zod 4, Vitest 5 + jsdom + Testing Library, CSS Modules, tsx skripte.

**Spec:** `docs/superpowers/specs/2026-12-14-buildfire-vaults-design.md` (odobren 14. 12. 2026.).

**Odluke plana** (gdje dizajn ostavlja izbor graditelju, §8):
- **Pretraga.** Iz `tormentSpec` izvlače se `styleRules` i `searchBuilds`. Vault ima vlastitu specifikaciju, a Torment kod ostaje funkcionalno isti.
- **Komponente.** Vaults ima vlastite komponente i `Vaults.module.css`; pravila se kopiraju iz `Torments.module.css` koliko treba. Zajednički je samo `StyleSwitch` (`src/components/StyleSwitch.tsx`), koji već postoji. Torments se ne dira.
- **Rečenica „zašto“.** Postojeća `whySentence` dobiva prosjek rezultata Maina preko neprijatelja vaulta (`averageResult`, Task 2).
- **Prophecy** rangira postojeći `rankProphecies` s ocjenom vaulta kao `evaluate`. Već ima taj parametar.
- **Neprijatelj bez podataka** ne može nastati: test podataka u Tasku 1 traži da svaki slug postoji u `enemies.json` i u `game/enemies.json`. Zato stranica nema redak „not in the numbers“ iz dizajna §5.2.
- **Vrijeme za čuvara:** zdravlje iz `game/enemies.json` × povećanje vaulta × množitelj varijante, podijeljeno s trajnim DPS-om Maina protiv čuvara. Jedini efekt koji mijenja zdravlje neprijatelja je arcanum Weakened Enemies, a vault buildovi nemaju arcana, pa to odgovara „efektivnom zdravlju“ iz dizajna.
- **Zadani stil** je podatak `defaultStyle` u `vaults.json`: svih pet je `hitAndRun` (dizajn §5.7).

## Global Constraints

- **Tekst:** engleski tekst u aplikaciji, točno kako je dan u planu. Hrvatski samo u dokumentima projekta.
- **Brojevi:** znak minus je U+2212, a između broja i jedinice (`m`, `s`, `%`) ide NBSP (U+00A0), kao u `src/features/planner/format.ts`.
- **Testovi:** pokreću se iz korijena: `cd C:/Projekti/Buildfire && npx vitest run`. Prije svakog commita sve prolazi i `npx tsc --noEmit -p .` je čist.
  - Vitest ponekad u naletu padne u svim datotekama s „Vitest failed to find the current suite“. Tada se prolaz ponovi jednom, a oba prolaza navedu se u izvještaju.
  - Isto vrijedi za povremeni pad testa fokusa u `Builder.test.tsx`.
- **Build:** `npm run build` prolazi, a najveći chunk je ispod 500 kB.
- **Planer, builder i stranica Torments** računaju isto kao prije. `src/data/0.9.6/torment-builds.json` se ne mijenja: nakon `npm run data:torments` je `git diff` te datoteke prazan.
- **Commitovi:** lokalni autor „Buildfire dev“; nikad Co-Authored-By i nikad spominjanje AI-ja. Git postavke se ne diraju i ništa se ne pusha.
- **Datoteke:** UTF-8 s LF, bez CR. Nikad PowerShell `Set-Content` ni `Out-File`.
- **`data-raw/` se samo čita.**
  - Ništa se tamo ne piše, ne pokreće ni ne uvozi, i ne radi se `cd` u tu mapu.
  - Skripte za istraživanje žive u `.superpowers/game-data/0.9.6/scripts/` (izvan gita) i primaju putanje kao argumente. Python se pokreće s `-P`.
- **Procesi:** port 5173 je vlasnikov dev server i ne dira se. Vlastiti preview ide samo na 5174. Procesi se gase samo po vlastitom PID-u, nikad po imenu.
- **Tekst pretpostavki** u registru ne spominje „report.md“ ni dizajn (postojeći test u `src/data/index.test.ts`).

## Review Focus

1. **Zastarjeli `vault-builds.json`.** Promijeni se `vaults.json`, motor ili A-WEAKSPOT, a skripta se ne pokrene.
   - Očekivano: test pada s porukom „run npm run data:vaults“.
   - Test u Tasku 4.
2. **Gnosis I s Hit and runom.** Zaključani beadovi mogu zauzeti oba mjesta na krunici.
   - Očekivano: build je ispravan (najviše 2 beada, Dash Stamina Bead u njemu), bez Prophecyja.
   - Test u Tasku 3.
3. **Nepoznat ili velikim slovima upisan vault u adresi** (`#/vaults/foo`, `#/vaults/Outskirts`).
   - Očekivano: velika slova vode na adresu malim slovima, a nepoznat vault pokazuje „Unknown vault“ s linkom.
   - Test u Tasku 5.
4. **Build koji čuvaru ne radi štetu** (DPS 0).
   - Očekivano: vrijeme je „—“, nikad „Infinity“ ili „NaN“.
   - Test u Tasku 2.
5. **Čuvar koji je i na popisu neprijatelja.**
   - Očekivano: broji se jednom; dvostruki slug u `vaults.json` test podataka odbija.
   - Testovi u Tasku 1 i Tasku 2.

---

### Task 1: Istraživanje i podaci o vaultovima

**Files:**
- Create: `.superpowers/game-data/0.9.6/vaults-report.md` (izvan gita) i skripte u `.superpowers/game-data/0.9.6/scripts/`
- Create: `src/data/0.9.6/curated/vaults.json`
- Modify: `src/data/schema.ts`, `src/data/index.ts`, `src/data/0.9.6/curated/assumptions.json`
- Test: `src/data/index.test.ts`

**Interfaces:**
- Produces, u `src/data/schema.ts`:

  ```ts
  export const VaultEnemySchema = z.object({ slug: SlugSchema, variant: z.enum(["normal", "elite", "ascended", "eliteAscended"]) });
  export const VaultGuardianSchema = z.object({
    slug: SlugSchema,
    /** The vault's MaxHealth multiplier for this guardian; null when the game files do not tie one to it. */
    healthMultiplier: z.number().positive().nullable(),
    /** Final resistances (0-1) the vault gives this guardian, replacing the game enemy's; {} when none is confirmed. */
    resistances: z.object({ physical: z.number(), fire: z.number(), earth: z.number(), water: z.number(), air: z.number() }).partial().strict(),
  });
  export const VaultSchema = z.object({
    id: SlugSchema, name: z.string().min(1), gnosis: z.number().int().min(1).max(7),
    timerSeconds: z.number().int().positive(), defaultStyle: z.enum(["long", "close", "hitAndRun"]),
    guardians: z.array(VaultGuardianSchema), enemies: z.array(VaultEnemySchema).min(1), notes: z.array(z.string().min(1)),
    sources: z.object({ wiki: z.url(), gameFiles: z.string().min(1).nullable() }),
  });
  export type Vault = z.infer<typeof VaultSchema>;
  export type VaultGuardian = z.infer<typeof VaultGuardianSchema>;
  export type VaultEnemy = z.infer<typeof VaultEnemySchema>;
  ```

- `GameDataSchema` dobiva `vaults: z.array(VaultSchema).length(5)`. Podaci su dostupni kao `gameData.vaults`, redom po Gnosisu, kao u tablici ispod.

- [ ] **Step 1: Istraži datoteke igre** (samo čitanje; dizajn §5.1). U `vaults-report.md` za svaku tvrdnju napiši izvor (datoteka i polje):
  1. Koji `SCN_*_Vault.json` u `Content/Gameplay/Events/Scenarios/ArenaScenarios/Preset/` je koji vault s wikija. Postoje `Island`, `Town`, `Village`, `Prologue`, `Castle` i `TEMPLATE`.
  2. Popis neprijatelja i čuvara po vaultu i usporedba s tablicom ispod.
  3. Koje povećanje zdravlja dobiva koji čuvar: `VillageVault/BossHealthBoost*.json`, ×1,5 / 1,75 / 2,3 / 3,5 (`stats-report.md`, A-GNOSIS-HP). Što daje `BossHealthBoostFireResistanceEffect` i kome.
  4. Jesu li neprijatelji Elite ili Ascended.
  5. Usput: najmanji Gnosis za ulazak.

  Pravila za nalaze:
  - Datoteke igre imaju prednost pred wikijem, a razlika se zapiše.
  - Što se ne može utvrditi, ostaje kao na wikiju (povećanje zdravlja `null`, otpornosti `{}`).
  - Rad se ne zaustavlja. Zaustavlja se samo ako se nijedan scenarij ne može povezati s vaultom: tada vrijedi wiki, a to ide u izvještaj kao „za vlasnika“.

- [ ] **Step 2: Napiši testove koji padaju** u `src/data/index.test.ts`, `describe("vaults")`:
  - „lists the five Witch Vaults by Gnosis“: ids redom `island-of-the-damned`, `scarlet-coast`, `velmorne`, `outskirts`, `irongate-castle`; Gnosis je neopadajući niz.
  - „names only enemies that both enemy lists know“: svaki slug iz `enemies` i `guardians` postoji u `gameData.enemies` i u `gameData.game.enemies`.
  - „lists each enemy once and every guardian among the enemies“: slugovi u `enemies` su jedinstveni, a svaki čuvar je i u `enemies`.
  - „defaults every vault to Hit and run“: `defaultStyle === "hitAndRun"` za svih pet.
  - „cites the wiki page of every vault“: `sources.wiki` počinje s `https://witchfire.wiki.gg/wiki/`.
  - „matches the guardian-health assumption to the data“: status A-VAULT-BOSS-HP je `"game-files"` točno onda kad barem jedan čuvar ima `healthMultiplier !== null`, a inače `"assumed"`.
  - „registers the vault assumptions“: A-VAULT-WEIGHTS ima `{ value: null, adjustable: false, status: "assumed", usedIn: "Vaults" }`.

- [ ] **Step 3: Pokreni testove i provjeri da padaju**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/data/index.test.ts`
  Expected: FAIL, jer `vaults` ne postoji.

- [ ] **Step 4: Dodaj sheme i `vaults.json`.** Polazište je tablica iz wikija (dizajn §2.1), a nalazi iz Stepa 1 je mijenjaju.

  | id | name | gnosis | timerSeconds | guardians | enemies (slugovi) | wiki |
  |---|---|---|---|---|---|---|
  | `island-of-the-damned` | Island of the Damned | 1 | 390 | — | arcabusier, hollow-wretch, musketeer, swordsman, thrall | `Island_of_the_Damned_Vault` |
  | `scarlet-coast` | Scarlet Coast | 3 | 480 | holy-sister | assassin, cultist, cultist-archer, grenadier, holy-sister, husk-archer, musketeer | `Scarlet_Coast_Vault` |
  | `velmorne` | Velmorne | 3 | 1200 | executioner | attercop, bladesman, blunderbusser, crossbowman, executioner, grenadier, halberdier, mercenary, thrall, townswoman | `Velmorne_Vault` |
  | `outskirts` | Outskirts | 4 | 1500 | fallen-liberator, drowned-captain | bladesman, blunderbusser, buckler-swordsman, crossbowman, cultist-archer, executioner, gravedigger, grenadier, halberdier, handgunner, holy-sister, maceman, musketeer, warrior-priest, fallen-liberator, drowned-captain | `Outskirts_Vault` |
  | `irongate-castle` | Irongate Castle | 5 | 900 | warrior-priest | arcabusier, blunderbusser, revenant, screecher, warrior-priest, wretch | `Irongate_Castle_Vault` |

  - **Wiki URL** je `https://witchfire.wiki.gg/wiki/` + stupac „wiki“.
  - **Varijanta** svih neprijatelja je `"normal"`, osim ako Step 1 nađe drukčije.
  - **`notes`:** jedna ili dvije engleske rečenice po vaultu, s wiki stranice vaulta:
    - Island of the Damned: Madness Traps;
    - Scarlet Coast: Snapdragons;
    - Velmorne: tko zaobiđe vrata, gubi škrinje;
    - Outskirts: „To open the entrance, destroy four pylons in other regions, each only with its matching element: Scarlet Coast (Fire), Irongate Castle (Air), Velmorne (Earth) and Marshland (Water).“;
    - Irongate Castle: `[]` ako wiki nema ništa.
  - **`sources.gameFiles`:** naziv scenarija (npr. `"Preset/SCN_Village_Vault.json"`), ili `null` ako veza nije utvrđena.

- [ ] **Step 5: Dodaj pretpostavke** u `assumptions.json`, na kraj:
  - **A-VAULT-WEIGHTS:**
    - title „Vault enemy weights“;
    - explanation „Every enemy on a vault's list counts once and with the same weight in the vault's average DPS, guardians included.“;
    - display „Equal“, value `null`, adjustable `false`, status `"assumed"`, usedIn „Vaults“;
    - rationale „How often each enemy appears in a vault is not known, so no enemy is weighted above another.“
  - **A-VAULT-BOSS-HP:**
    - title „Vault guardian health“, value `null`, adjustable `false`, usedIn „Vaults“;
    - display je popis množitelja po čuvaru, ili „Base health“;
    - status `"game-files"` ako je barem jedno povećanje utvrđeno, inače `"assumed"`;
    - explanation kaže koji čuvar dobiva koliko, a koji se računa s osnovnim zdravljem;
    - rationale navodi datoteke i polja iz Stepa 1 (npr. `BossHealthBoostEffect`, `Modifiers`, `MaxHealth`). Bez „report.md“, i za status „assumed“ bez riječi „confirm“, „verified“ i „checked by“.

- [ ] **Step 6: Pokreni testove**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/data` pa `npx tsc --noEmit -p .`
  Expected: PASS, tsc čist.

- [ ] **Step 7: Commit**

  ```bash
  git add src/data/schema.ts src/data/index.ts src/data/index.test.ts src/data/0.9.6/curated/vaults.json src/data/0.9.6/curated/assumptions.json
  git commit -m "feat: Witch Vault data from the game files and the wiki"
  ```

  Izvještaj implementera sažima nalaze iz `vaults-report.md`: mapiranje, razlike prema wikiju, povećanja i otpornosti, varijante, te što je ostalo neutvrđeno.

### Task 2: Ocjena vaulta

**Files:**
- Modify: `src/features/optimizer/model.ts` (izvlačenje `pickBuild`)
- Create: `src/features/vaults/model.ts`
- Test: `src/features/vaults/model.test.ts`, postojeći `src/features/optimizer/model.test.ts`

**Interfaces:**
- Consumes: `Vault`, `VaultGuardian`, `VaultEnemy`, `gameData.vaults` (Task 1).
- Produces:
  - **`src/features/optimizer/model.ts`:** `export function pickBuild(pick: TormentPick, lockedBeads: readonly string[], gnosis: Build["gnosis"], data: GameData): Build`.
    - Beadovi su `[...new Set([...lockedBeads, ...pick.beads])]`, atributi su `requiredAttributes`, a sve je na Mysteriumu III.
    - `toPlannerState` ga koristi i ne mijenja ponašanje.
  - **`src/features/vaults/model.ts`:**

    ```ts
    export type VaultBuild = { pick: TormentPick; score: number; prophecies: string[] };
    export type VaultEnemyResult = { slug: string; main: WeaponResult | null; backup: WeaponResult | null };
    export function findVault(id: string, data: GameData): Vault | undefined;
    /** data, or a cached copy whose game enemies carry the vault guardians' confirmed resistances. */
    export function vaultGameData(vault: Vault, data: GameData): GameData;
    /** Crowd target at the style's distance, no Torment, the vault's Gnosis: the card's and the planner link's state. */
    export function vaultState(pick: TormentPick, vault: Vault, style: TormentStyle, data: GameData): PlannerState;
    export function vaultBareState(main: string, vault: Vault, style: TormentStyle, data: GameData): PlannerState;
    export function vaultResults(build: Build, scenario: Scenario, vault: Vault, data: GameData): VaultEnemyResult[];
    /** Mean Main sustained DPS over vaultResults; a non-finite value counts as 0. */
    export function vaultScore(build: Build, scenario: Scenario, vault: Vault, data: GameData): number;
    /** For the search: the result against the vault's first enemy, with main and backup sustainedDps replaced by their means. */
    export function vaultEvaluate(vault: Vault): typeof evaluateBuild;
    /** health × (healthMultiplier ?? 1) × variant multiplier ÷ dps; null when dps is not above 0 or not finite. */
    export function guardianSeconds(guardian: VaultGuardian, dps: number, vault: Vault, data: GameData): number | null;
    /** The WeaponResult of the first entry, with the fields whySentence reads averaged over all. */
    export function averageResult(results: readonly WeaponResult[]): WeaponResult;
    export function vaultWhy(pick: TormentPick, vault: Vault, style: TormentStyle, data: GameData): string;
    export function resistanceSentence(vault: Vault, data: GameData): string;
    /** 1500 -> "25:00", 390 -> "6:30". */
    export function formatTimer(seconds: number): string;
    ```

- [ ] **Step 1: Napiši testove koji padaju** u `src/features/vaults/model.test.ts`. Fiksni build za provjere: `FATUM` = pick s Mainom `fatum`, Backupom `midas`, ostalo prazno, beadovi `[]`.
  - „puts the build at the vault's Gnosis on the Crowd target at the style's distance“: za `outskirts` i `hitAndRun` je `build.gnosis` 4, `scenario.target` `"crowd"`, `scenario.torment` `null`, `scenario.distance` 12, a beadovi počinju s `dash-stamina-bead`.
  - „scores the mean Main DPS over the vault's enemies“: `vaultScore` je jednak ručnom prosjeku `evaluateBuild(build, { ...scenario, target: "enemy", enemy: slug, variant }, gameData).main.sustainedDps` preko 16 neprijatelja Outskirtsa (`toBeCloseTo`, 9).
  - „gives the search the vault means for Main and Backup“: `vaultEvaluate(vault)(build, scenario, gameData)` ima `main.sustainedDps` jednak `vaultScore`, a `backup.sustainedDps` jednak prosjeku Backupa.
  - „leaves the data alone when no guardian resistance is confirmed“: vault s `resistances: {}` vraća isti objekt (`toBe(gameData)`).
  - „applies a confirmed guardian resistance to a copy, once“: lažni vault s čuvarom `holy-sister` i `resistances: { fire: 0.5 }` daje kopiju u kojoj je `fire` tog neprijatelja 0.5. `gameData` ostaje nepromijenjen, a drugi poziv vraća isti objekt.
  - „times a guardian by its health and the vault's multiplier“: `guardianSeconds({ slug: "fallen-liberator", healthMultiplier: 2, resistances: {} }, 700, outskirts, gameData)` je 10 (3500 × 2 ÷ 700).
  - „has no time for a guardian it cannot hurt“: za `dps` 0, `NaN` i `Infinity` rezultat je `null`.
  - „counts an enemy once even when it is also the guardian“: `vaultResults` za Outskirts ima 16 redaka s jedinstvenim slugovima.
  - „describes the vault's resistances“, sa sintetičkim podacima: `gameData` kopija s tri game neprijatelja i vault s njima.
    - Tri neprijatelja imaju `physical` 0.3, 0.3 i 0, `fire` 0.25, 0.1 i 0, a `earth`, `water` i `air` 0.
    - Statusna otpornost: `water` 0.75 za dva od tri.
    - Očekivani tekst je točno: „Most enemies here resist Physical and Fire. None resist Earth, Water or Air. Most strongly resist Freeze.“
  - „says when no element stands out“: svi 0 daju „None resist Physical, Fire, Earth, Water or Air.“
  - „formats the timer“: 1500 daje „25:00“, 390 daje „6:30“, 480 daje „8:00“.
  - U `src/features/optimizer/model.test.ts`: „builds a pick through pickBuild as toPlannerState did“. Za Torment IV i Hit and run, `toPlannerState(pick, settings, gameData).build` je `toEqual` `pickBuild(pick, [...settings.lockedBeads], 5, gameData)` (Gnosis Tormenta IV je 5).

- [ ] **Step 2: Pokreni testove i provjeri da padaju**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/vaults src/features/optimizer/model.test.ts`
  Expected: FAIL, jer modul ne postoji.

- [ ] **Step 3: Napiši `pickBuild` i `src/features/vaults/model.ts`.**
  - **Neprijatelji** se uzimaju iz `vault.enemies`, jedinstveni po slugu, u redoslijedu iz datoteke.
  - **Scenarij za neprijatelja:** `{ ...scenario, target: "enemy", enemy: slug, variant }`, uz podatke iz `vaultGameData`.
  - **`averageResult`** prosječno računa: `hit.critFactor`, `hit.bonusFactor`, `hit.rangeFactor`, `sustainedDps`, `chainDps`, `dotDps`, `crowdHitDps` i `explosionDps`.
  - **`vaultWhy`** je `whySentence(averageResult(main rezultati), averageResult(bare rezultati), new Set())`, gdje se bare računa iz `vaultBareState`.
  - **`resistanceSentence`** gleda game neprijatelje vaulta (jedinstvene):
    - Ključevi i oznake su `physical` „Physical“, `fire` „Fire“, `earth` „Earth“, `water` „Water“ i `air` „Air“. Statusi su `fire` „Burn“, `earth` „Decay“, `water` „Freeze“ i `air` „Shock“.
    - **„Resist“:** ključ kod kojeg više od pola neprijatelja ima otpornost > 0, poredano po prosječnoj otpornosti silazno, pa po redu oznaka.
    - **„None resist“:** ključ kod kojeg svi imaju ≤ 0, po redu oznaka.
    - **„Strongly resist“:** status kod kojeg više od pola ima statusnu otpornost ≥ 0.5.
    - **Rečenice:** „Most enemies here resist {A}.“, „None resist {B}.“, „Most strongly resist {C}.“, spojene razmakom, a izostavljaju se prazne.
    - **Popisi:** „X“, „X and Y“ i „X, Y and Z“; u „None resist“ umjesto „and“ ide „or“.
    - **Ako su sva tri popisa prazna:** „No element stands out here.“

- [ ] **Step 4: Pokreni testove**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/vaults src/features/optimizer`
  Expected: PASS. Postojeći testovi optimizera prolaze bez izmjene očekivanja.

- [ ] **Step 5: Commit**

  ```bash
  git add src/features/optimizer/model.ts src/features/optimizer/model.test.ts src/features/vaults/model.ts src/features/vaults/model.test.ts
  git commit -m "feat: score a build against a Witch Vault's enemies"
  ```

### Task 3: Vault pretraga

**Files:**
- Modify: `src/features/optimizer/search.ts`
- Create: `src/features/vaults/search.ts`
- Test: `src/features/vaults/search.test.ts`, postojeći `src/features/optimizer/search.test.ts`

**Interfaces:**
- Consumes:
  - Task 2: `vaultState`, `vaultEvaluate`, `vaultGameData`, `vaultScore` i `VaultBuild`;
  - postojeće: `rankProphecies(state, data, evaluate)`, `defaultPools`, `SearchSpec`, `SearchPools`, `GEAR_SLOTS`.
- Produces:
  - **`src/features/optimizer/search.ts`:**
    - `export function styleRules(style: TormentStyle, base: SearchPools, data: GameData): { pools: SearchPools; locked: string[] }`. Mainovi se filtriraju s `mainAllowed`. Za Hit and run prstenovi su `DASH_RINGS`, a `locked` je `[DASH_STAMINA_BEAD]`; za ostale stilove `locked` je `[]`.
    - `export function searchBuilds(spec: SearchSpec, style: TormentStyle): TormentBuild[]`. To je današnje tijelo `searchTorment`: tri Maina, pa `withWeapons`.
    - `tormentSpec` i `searchTorment` ih koriste, a izlaz se ne mijenja.
  - **`src/features/vaults/search.ts`:** `export function searchVault(vault: Vault, style: TormentStyle, data: GameData, options?: { pools?: SearchPools }): VaultBuild[]`.
    - Do tri builda s različitim Mainom, najbolji prvi.
    - `score` je `vaultScore` cijelog builda.
    - `prophecies` su slugovi iz `rankProphecies(vaultState(pick, …), data, vaultEvaluate(vault))`.

- [ ] **Step 1: Napiši testove koji padaju** u `src/features/vaults/search.test.ts`. Da testovi budu brzi, `pools` je `defaultPools(gameData)` sužen:
  - Mainovi i Backupovi: `fatum`, `midas`, `hangfire`, `cricket`, `oracle`, `hailstorm`. Za Hit and run dopušteni su prva četiri, a za Long range zadnja dva;
  - prva dva iz svakog popisa opreme u `defaultPools`. Prstenove za Hit and run ionako daje `styleRules`;
  - beadovi: `dash-stamina-bead`, `acute-ailment-bead`, `ailment-power-bead-i`, `long-range-bead`.

  Testovi:
  - „returns three builds with different Mains, best first, scored by the vault“: za `outskirts` i `hitAndRun` dobiješ 3 builda, Mainovi su različiti, a ocjene neopadajuće od zadnjeg prema prvom. Ocjena svakog je `vaultScore(s.build, s.scenario, vault, gameData)`, gdje je `s = vaultState(pick, vault, style, gameData)` (`toBeCloseTo`, 9).
  - „fits the rosary and the Prophecy slots of Gnosis I“: za `island-of-the-damned` i `hitAndRun` svaki build ima ≤ 2 beada (`vaultState(...).build.beads`), sadrži `dash-stamina-bead`, a `prophecies` je `[]`.
  - „ranks up to three Prophecies at Gnosis IV“: za `outskirts` je `prophecies.length` ≤ 3, i svaki slug postoji u `gameData.prophecies`.
  - „follows the style rules“: za `long` je svaki Main dopušten po `mainAllowed("long", …)`, a beadovi sadrže `styleBeads("long", [main, backup], gameData)`.
- U `src/features/optimizer/search.test.ts`: „applies the style rules through styleRules“. Za `hitAndRun` su prstenovi točno `DASH_RINGS`, a `locked` je `["dash-stamina-bead"]`; za `close` su prstenovi oni iz `base`, a `locked` je `[]`.

- [ ] **Step 2: Pokreni testove i provjeri da padaju**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/vaults/search.test.ts src/features/optimizer/search.test.ts`
  Expected: FAIL, jer `searchVault` i `styleRules` ne postoje.

- [ ] **Step 3: Izvuci `styleRules` i `searchBuilds`, pa napiši `searchVault`.** Vault specifikacija:
  - `stateOf` je `vaultState`;
  - `evaluate` je `vaultEvaluate(vault)`;
  - `scoreOf` je `(r) => [r.main?.sustainedDps ?? 0]`;
  - `rosarySlots` dolazi s Gnosisa vaulta (`data.gnosis`);
  - `locked` je iz `styleRules`;
  - `gearSlots` je `GEAR_SLOTS`.

  `searchMain` umjesto `settings` prima `style`.

- [ ] **Step 4: Pokreni testove i provjeri da su Torment buildovi isti**

  Run: `cd C:/Projekti/Buildfire && npx vitest run` pa `npm run data:torments` pa `git diff --stat -- src/data/0.9.6/torment-builds.json`
  Expected: svi testovi PASS, a diff je prazan.

- [ ] **Step 5: Commit**

  ```bash
  git add src/features/optimizer/search.ts src/features/optimizer/search.test.ts src/features/vaults/search.ts src/features/vaults/search.test.ts
  git commit -m "feat: search the best builds for a Witch Vault"
  ```

### Task 4: Spremljeni vault buildovi

**Files:**
- Create: `scripts/vaults/precompute.ts`, `src/data/0.9.6/vault-builds.json` (generira skripta), `src/features/vaults/stored.ts`
- Modify: `package.json` (skripta `data:vaults`)
- Test: `src/features/vaults/stored.test.ts`

**Interfaces:**
- Consumes: `searchVault` (Task 3); `vaultState`, `vaultScore`, `VaultBuild` (Task 2); `TORMENT_STYLES`, `mainAllowed`, `styleBeads`, `DASH_RINGS`.
- Produces: u `src/features/vaults/stored.ts`:
  - `StoredVaultsSchema`, oblika `{ gameVersion, weakSpot, vaults: Record<id, { long, close, hitAndRun: VaultBuild[] }> }`;
  - `storedVaultFile`;
  - `export function storedVaultBuilds(id: string, style: TormentStyle): VaultBuild[] | null`, koji vraća `null` za nepoznat id.

- [ ] **Step 1: Napiši testove koji padaju** u `src/features/vaults/stored.test.ts`, po uzoru na `src/features/optimizer/stored.test.ts`:
  - „loads a file that passes the schema, for every vault“: ključevi `storedVaultFile.vaults` su ids iz `gameData.vaults`, istim redom.
  - „is for the current game version and default weak spot“.
  - „has three builds with different Mains for every vault and style“.
  - „is fresh: every score matches a re-evaluation“: ponovno izračuna `vaultScore` za svaki build, bez pretrage. Kad se ne slaže, baca `new Error("Stored vault builds are stale: run npm run data:vaults")`.
  - „fits the vault's Gnosis“: beadova je ≤ `rosarySlots`, a Prophecyja ≤ `prophecySlots` Gnosisa vaulta, i svaki slug postoji.
  - „follows each style's rules“: `mainAllowed`, `styleBeads` i, za Hit and run, prsten iz `DASH_RINGS`.

- [ ] **Step 2: Pokreni testove i provjeri da padaju**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/vaults/stored.test.ts`
  Expected: FAIL, jer datoteka ne postoji.

- [ ] **Step 3: Napiši skriptu i loader.**
  - **`scripts/vaults/precompute.ts`** je po uzoru na `scripts/torments/precompute.ts`:
    - za svaki vault iz `gameData.vaults` i svaki stil iz `TORMENT_STYLES` pozove `searchVault(vault, style, gameData)`;
    - baci grešku ako buildova nije 3;
    - ispiše vrijeme po paru;
    - piše `JSON.stringify(file, null, 2) + "\n"`.
  - **`package.json`:** `"data:vaults": "tsx scripts/vaults/precompute.ts"`. `build` ostaje isti (dizajn §4.2).

- [ ] **Step 4: Pokreni skriptu i testove**

  Run: `cd C:/Projekti/Buildfire && npm run data:vaults` (oko dvije minute; pokreni s dovoljno dugim timeoutom), pa `npx vitest run`
  Expected: skripta piše 15 parova, svi testovi PASS. U izvještaju navedi vrijeme po paru i za svaki vault i stil prvi build (Main, Backup i ocjenu).

- [ ] **Step 5: Commit**

  ```bash
  git add scripts/vaults/precompute.ts package.json src/data/0.9.6/vault-builds.json src/features/vaults/stored.ts src/features/vaults/stored.test.ts
  git commit -m "feat: stored builds for every Witch Vault and playstyle"
  ```

### Task 5: Stranica Vaults

**Files:**
- Create: `src/features/vaults/VaultsPage.tsx`, `VaultList.tsx`, `VaultDetails.tsx`, `VaultBuildCards.tsx`, `Vaults.module.css`
- Modify: `src/app/AppRoutes.tsx`, `src/components/Header.tsx`
- Test: `src/features/vaults/VaultsPage.test.tsx`, `src/features/vaults/VaultBuildCards.test.tsx`, `src/app/AppRoutes.test.tsx`

**Interfaces:**
- Consumes:
  - `storedVaultBuilds` (Task 4);
  - `vaultState`, `vaultResults`, `vaultBareState`, `vaultWhy`, `guardianSeconds`, `resistanceSentence`, `formatTimer` i `findVault` (Task 2);
  - postojeće: `StyleSwitch`, `styleLine`, `staminaLine`, `styleBeads`, `STYLE_DISTANCE_M`, `STYLE_LABELS`, `TORMENT_STYLES`, `prophecyShortName`, `encodeLink`, `formatDps` i `DASH`.
- Produces:
  - rute `vaults` (vodi na `/vaults/island-of-the-damned`) i `vaults/:id`;
  - stavka izbornika „Vaults“ odmah iza „Torments“.

- [ ] **Step 1: Napiši testove koji padaju.**
  - **`AppRoutes.test.tsx`:**
    - popis imena u izborniku postaje `["Planner", "Torments", "Vaults", "Tower", "Library", "Guide"]`;
    - „redirects /vaults to /vaults/island-of-the-damned“;
    - `/vaults/outskirts` prikazuje naslov „Outskirts“.
  - **`VaultsPage.test.tsx`:**
    - „lists the five vaults with their Gnosis“: `nav` s imenom „Vaults“ ima 5 linkova, a Outskirts ima tekst „Gnosis IV“.
    - „shows the vault's header“: za `/vaults/outskirts` stranica prikazuje:
      - „Needs Gnosis IV“, „Timer 25:00“ i „Guardians: Fallen Liberator, Drowned Captain“;
      - redak „Enemies:“ sa 16 imena odvojenih s „ · “;
      - `resistanceSentence(outskirts, gameData)`;
      - naslov „Notes from the Witchfire wiki“ i link „Source: Witchfire Wiki“ na `sources.wiki`.
    - „has no guardian line for a vault without guardians“: za `/vaults/island-of-the-damned` nema „Guardians:“.
    - „defaults to the vault's style and switches between stored builds“:
      - radio „Hit and run“ je označen i piše „Default for Outskirts: Hit and run.“;
      - klik na „Close range“ pokazuje Main prvog builda iz `storedVaultBuilds("outskirts", "close")`;
      - tekst „Computing“ se nikad ne pojavi.
    - „lowercases the vault id in the address“: `/vaults/Outskirts` vodi na `/vaults/outskirts`.
    - „says so for an unknown vault“: `/vaults/foo` prikazuje naslov „Unknown vault“ i link „See all vaults“ na `/vaults`.
  - **`VaultBuildCards.test.tsx`**, za `outskirts` i `hitAndRun`:
    - **„shows three cards with the vault DPS“:** tri kartice. Svaka ima:
      - oznaku „Vault DPS“ i `formatDps(score)` spremljenog builda;
      - „Open in planner“ s `aria-label` „Open in planner, build #1“ (pa #2, #3).
    - **„times each guardian“:**
      - redak s čuvarima je „Fallen Liberator ~{N} s · Drowned Captain ~{M} s“, uz NBSP prije „s“, gdje je N = `Math.round(guardianSeconds(...))`;
      - ako je vrijeme `null`, umjesto „~N s“ stoji „—“.
    - **„lists the stored Prophecies“:** „Prophecies: “ + kratka imena (`prophecyShortName`) spojena s „ · “.
    - **„links to the planner at the vault's Gnosis with the Prophecies“:** dekodirani link (`decodeLink`) ima Gnosis 4, spremljene Prophecyje, metu `"crowd"` i udaljenost 12.
    - **„explains the numbers above the cards“:**
      - tekst je točno „Computed with Mysterium III against this vault's enemies. Some items may unlock at a higher Gnosis. The planner opens on the Crowd target, which resists nothing, so its numbers and Better swaps can differ.“;
      - kad neki čuvar vaulta ima `healthMultiplier: null`, slijedi i „Guardian times use base health; the vault may give guardians more.“

- [ ] **Step 2: Pokreni testove i provjeri da padaju**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/vaults src/app`
  Expected: FAIL.

- [ ] **Step 3: Napiši stranicu.**
  - **Struktura:** kao `TormentsPage`. `VaultsPage` čita `:id`, preusmjerava velika slova na mala i drži odabrani stil. Stil je `null` dok igrač ne izabere, a ključ komponente je id, pa promjena vaulta vraća zadani stil.
  - **`VaultList`:** `<nav aria-label="Vaults">` s `NavLink` po vaultu. U njemu su `<b>{name}</b>` i `<small>Gnosis {numeral}</small>`.
  - **`VaultDetails`:**
    - `<h1>` s imenom;
    - meta redak „Needs Gnosis {numeral}“ · „Timer {formatTimer}“ · „Guardians: {imena, zarezom}“ (izostavlja se bez čuvara);
    - „Enemies: “ s imenima iz `gameData.enemies` spojenima s „ · “;
    - rečenica o otpornostima;
    - ako `notes` nije prazan: sekcija „Notes from the Witchfire wiki“ i link „Source: Witchfire Wiki“ (`target="_blank" rel="noreferrer"`);
    - `StyleSwitch` s `TORMENT_STYLES` i ispod „Default for {name}: {STYLE_LABELS[defaultStyle]}.“;
    - kartice.
  - **`VaultBuildCards`:**
    - naslov `<h2>` „Best builds for {name}“ i napomena iz Stepa 1;
    - `<ol aria-label="Best builds">` s karticama kao `BuildCards`, ali s oznakom „Vault DPS“, retkom za čuvare i bez reda „Damage per full ammo“;
    - link: `/b/${encodeLink({ ...state, build: { ...state.build, prophecies } }, CURRENT_GAME_VERSION)}`;
    - kartice se računaju u `useMemo` po vaultu i stilu.
  - **Izbornik i rute:** `Header.tsx` dobiva `{ to: "/vaults", label: "Vaults" }` iza Torments, a `AppRoutes.tsx` dvije rute iz Interfaces.

- [ ] **Step 4: Pokreni testove**

  Run: `cd C:/Projekti/Buildfire && npx vitest run` pa `npx tsc --noEmit -p .`
  Expected: PASS, tsc čist.

- [ ] **Step 5: Commit**

  ```bash
  git add src/features/vaults src/app/AppRoutes.tsx src/app/AppRoutes.test.tsx src/components/Header.tsx
  git commit -m "feat: Vaults tab with the best builds for each Witch Vault"
  ```

### Task 6: `#/math` i provjera u pregledniku

**Files:**
- Modify: `src/features/math/MathPage.tsx`
- Test: `src/features/math/MathPage.test.tsx`

**Interfaces:**
- Consumes: `gameData.vaults` (Task 1); stranica iz Taska 5.

- [ ] **Step 1: Napiši test koji pada** u `MathPage.test.tsx`, „explains the vault builds“:
  - postoji naslov „Witch Vaults“;
  - postoji tekst iz Stepa 3, kroz `keepUnits` (NBSP prije jedinica);
  - postoji stavka „Outskirts: Gnosis IV, 16 enemies“;
  - tablica pretpostavki ima retke A-VAULT-WEIGHTS i A-VAULT-BOSS-HP.

- [ ] **Step 2: Pokreni test i provjeri da pada**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/math`
  Expected: FAIL.

- [ ] **Step 3: Dodaj odjeljak** iza „Playstyles“, a prije „Wailing Tower“:
  - **Naslov:** „Witch Vaults“.
  - **Odlomak:** „The Vaults tab ranks builds for each Witch Vault by the Main's sustained DPS averaged over the vault's enemies, guardians included, each counted once and with the same weight (A-VAULT-WEIGHTS). A build is computed at the lowest Gnosis that opens the vault, so it fits that rosary and those Prophecy slots, with Mysterium III, the attributes its beads need, every item, no Torment and the playstyle's distance. Some items may unlock at a higher Gnosis. The playstyle rules are the same as on the Torments page. A guardian's time is its health, raised where the game files show the vault's boost (A-VAULT-BOSS-HP), divided by the Main's sustained DPS against it. Traps and puzzles are not in the math. Open in planner shows the build on the Crowd target, which resists nothing.“
  - **Popis:** za svaki vault „{name}: Gnosis {numeral}, {n} enemies“, gdje je n broj jedinstvenih neprijatelja.

- [ ] **Step 4: Pokreni sve provjere**

  Run: `cd C:/Projekti/Buildfire && npx vitest run`, `npx tsc --noEmit -p .`, `npm run build`
  Expected: sve PASS, a najveći chunk je ispod 500 kB.

- [ ] **Step 5: Provjeri u stvarnom pregledniku.**
  - **Postav:** `node node_modules/vite/bin/vite.js preview --port 5174 --strictPort`, pokrenut u pozadini, s pamćenjem PID-a. Prije toga provjeri `isPortFree(5174)` (`scripts/guide/safety.ts`).
  - **Preglednik:** headless Edge s vlastitim profilom preko CDP-a (`scripts/guide/cdp.ts`, `connect`), pod `timeout`. Skripta ide u scratchpad.
  - **Na 1366, 390 i 360 px provjeri:**
    - `#/vaults/outskirts` i `#/vaults/island-of-the-damned`: tri kartice, prekidač stila, bez vodoravnog prelijevanja (`scrollWidth <= clientWidth`);
    - izbornik sa šest stavki staje na 360 px;
    - konzola je bez grešaka;
    - prebacivanje stila odmah mijenja kartice;
    - „Open in planner“ otvara planer s Gnosisom IV.
  - **Snimke:** u scratchpad.
  - **Kraj:** ugasi samo svoj preview, po PID-u (`taskkill //PID <pid> //T //F`).

- [ ] **Step 6: Commit**

  ```bash
  git add src/features/math/MathPage.tsx src/features/math/MathPage.test.tsx
  git commit -m "docs: explain the Witch Vault builds on the math page"
  ```
