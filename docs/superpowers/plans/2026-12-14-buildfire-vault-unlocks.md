# Vault buildovi samo s otključanim predmetima — plan izvedbe

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** vault buildovi koriste samo predmete otključane do najmanjeg Gnosisa vaulta (dizajn §10).

**Architecture:**
- **Podaci:** kurirani popis `src/data/0.9.6/curated/unlocks.json` (slug → Gnosis i izvor), sa zod shemom, dostupan kao `gameData.unlocks`.
- **Pretraga:** vault pretraga prije pretrage sužava `defaultPools` na otključane predmete.
- **Spremljeni buildovi:** ponovno se izračunaju. Stil koji na niskom Gnosisu nema tri Maina sprema koliko ih ima.
- **Tekst:** kartica i `#/math` kažu koja pravila vrijede.

**Tech Stack:** React 19, TypeScript 7, zod 4, Vitest 5, tsx skripte.

**Spec:** `docs/superpowers/specs/2026-12-14-buildfire-vaults-design.md`, §10 (vlasnik, 14. 12. 2026.: „Svi predmeti po Gnosisu“). Ostatak dizajna i dalje vrijedi.

## Global Constraints

- **Tekst:** engleski tekst u aplikaciji, točno kako je dan u planu. Hrvatski samo u dokumentima projekta. NBSP (U+00A0) između broja i jedinice.
- **Testovi:**
  - Pokreću se s `cd C:/Projekti/Buildfire && npx vitest run`. Prije svakog commita sve prolazi i `npx tsc --noEmit -p .` je čist.
  - Ako Vitest u naletu javi „failed to find the current suite“ ili padne test fokusa u `Builder.test.tsx`, prolaz se ponovi jednom i navedu se oba prolaza.
- **Build:** `npm run build` prolazi, a najveći chunk je ispod 500 kB.
- **Ostatak aplikacije se ne mijenja:**
  - planer, builder i stranica Torments računaju isto kao prije;
  - `src/data/0.9.6/torment-builds.json` se ne mijenja;
  - tablica Gnosisa u Libraryju ostaje ista.
- **Commitovi:**
  - autor je lokalni „Buildfire dev“, bez Co-Authored-By i bez spominjanja AI-ja;
  - git postavke se ne diraju;
  - ništa se ne pusha.
- **Datoteke:** UTF-8 s LF.
- **`data-raw/`:**
  - samo se čita;
  - ništa se tamo ne piše, ne pokreće ni ne uvozi, i ne radi se `cd` u tu mapu;
  - skripte za istraživanje žive u `.superpowers/game-data/0.9.6/scripts/` i primaju putanje kao argumente, a Python se pokreće s `-P`.
- **Web:** na webu se traži i čita samo o igri (wiki), bez spominjanja projekta ili korisnika.
- **Procesi i portovi:**
  - port 5173 se ne dira, a preview ide samo na 5174;
  - procesi se gase samo po vlastitom PID-u.

## Review Focus

1. **Gnosis I s malo Mainova.** Island of the Damned s Hit and runom ili Long rangeom može imati manje od tri dopuštena Maina.
   - Očekivano: spremi se 1–3 builda, a stranica prikazuje toliko kartica bez greške.
   - Testovi u Tasku 2.
2. **Nijedan Demonic otključan na Gnosisu I.**
   - Očekivano: `demonic` je `null`, a kartica u retku oružja prikazuje samo Main i Backup.
   - Test u Tasku 2.
3. **Predmet iz regije** (npr. Fatum, Rotweaver) **bez pouzdanog podatka.**
   - Očekivano: smatra se dostupnim, a izvor tog „ne znamo“ vidi se u izvještaju istraživanja.
   - Test podataka u Tasku 1 provjerava da Soul Eater ima Gnosis 4.
4. **Slug u popisu koji ne postoji** (tipfeler, preimenovanje s 1.0).
   - Očekivano: test podataka pada.
   - Test u Tasku 1.

---

### Task 1: Popis otključavanja

**Files:**
- Create: `.superpowers/game-data/0.9.6/unlocks-report.md` (izvan gita), `src/data/0.9.6/curated/unlocks.json`
- Modify: `src/data/schema.ts`, `src/data/index.ts`
- Test: `src/data/index.test.ts`

**Interfaces:**
- Produces, u `src/data/schema.ts`:

  ```ts
  export const UnlockSchema = z.object({
    slug: SlugSchema,
    gnosis: z.number().int().min(0).max(7),
    /** Where the level comes from, e.g. "wiki: Gnosis", "wiki: Weapons", "wiki: Soul Eater (Marshland) + region", "owner". */
    source: z.string().min(1),
  });
  export type Unlock = z.infer<typeof UnlockSchema>;
  ```

- `GameDataSchema` dobiva `unlocks: z.array(UnlockSchema)`. Podaci su dostupni kao `gameData.unlocks`.

- [ ] **Step 1: Istraži izvore** i rezultat s izvorom za svaki predmet zapiši u `unlocks-report.md`:
  1. **Stranica Gnosis na wikiju** (`https://witchfire.wiki.gg/wiki/Gnosis`), odjeljci „Unlocks“ za Gnosis I–VII: svako oružje, čarolija i čarobni predmet, s razinom.
  2. **Stranica Weapons** (`https://witchfire.wiki.gg/wiki/Weapons`), stupac Gnosis. Angelus i Echo su na 0.
  3. **Dvanaest oružja bez razine:** Corpse Eater, Fatum, Heart Eater, Hunger, Judgment, Koschei, Martyr, Oracle, Rotweaver, Soul Eater, Striga i Tribunal.
     - Na stranici svakog oružja pronađi gdje se dobiva.
     - Za tu regiju na wikiju pronađi Gnosis na kojem se otvara.
     - Ako se regija može utvrditi, Gnosis oružja je Gnosis te regije. Inače oružje ne ide u popis.
     - Soul Eater je na Gnosisu IV (vlasnik: Marshland je tek na Gnosisu IV).
  4. **Beadovi i fetiši:** pogledaj stranice Beads i Fetishes, je li ondje navedeno otključavanje po Gnosisu. Ako nije, ne idu u popis.
  5. **Datoteke igre, samo čitanje:** postoji li u izvozu polje s uvjetom otključavanja predmeta (Gnosis ili regija). Ako postoji i slaže se s wikijem, navedi ga kao izvor.
     - Gdje se izvor i wiki ne slažu, vrijede datoteke igre, a razlika se zapiše.

  Imena s wikija pretvori u slugove iz naših podataka (`weapons.json`, `spells.json`, `magical-items.json`, `beads.json`). Ime koje se ne može povezati zapiši u izvještaj, a ne u popis.

- [ ] **Step 2: Napiši testove koji padaju** u `src/data/index.test.ts`, `describe("unlocks")`:
  - „puts Soul Eater at Gnosis IV“: unos `soul-eater` ima `gnosis` 4.
  - „puts the wiki's Gnosis IV weapons at IV“: `tempest` ima 4.
  - „puts the starting weapons at 0“: `angelus` i `echo` imaju 0.
  - „names only items the data knows, once each“: svaki slug postoji u `gameData.weapons`, `gameData.spells`, `gameData.magicalItems` ili `gameData.beads`, i svaki se pojavljuje jednom.

- [ ] **Step 3: Pokreni testove i provjeri da padaju**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/data/index.test.ts`
  Expected: FAIL, jer `unlocks` ne postoji.

- [ ] **Step 4: Dodaj shemu, `unlocks.json` i povezivanje u `src/data/index.ts`.**
  - Unosi su poredani po Gnosisu, pa po slugu.
  - `source` je kratak i engleski, kao u Interfaces.

- [ ] **Step 5: Pokreni testove**

  Run: `cd C:/Projekti/Buildfire && npx vitest run` pa `npx tsc --noEmit -p .`
  Expected: PASS, tsc čist.

- [ ] **Step 6: Commit**

  ```bash
  git add src/data/schema.ts src/data/index.ts src/data/index.test.ts src/data/0.9.6/curated/unlocks.json
  git commit -m "feat: the Gnosis at which items unlock, from the wiki"
  ```

  Izvještaj implementera sažima `unlocks-report.md`:
  - koliko je predmeta po razini;
  - koja oružja iz regija su dobila razinu i kako;
  - što je ostalo bez podatka.

### Task 2: Vault buildovi samo s otključanim predmetima

**Files:**
- Modify:
  - `src/features/vaults/search.ts`
  - `scripts/vaults/precompute.ts`
  - `src/features/vaults/stored.ts` (ako shema traži točno tri)
  - `src/features/vaults/VaultBuildCards.tsx`
  - `src/features/math/MathPage.tsx`
- Regenerate: `src/data/0.9.6/vault-builds.json` (naredbom `npm run data:vaults`)
- Test:
  - `src/features/vaults/search.test.ts`
  - `src/features/vaults/stored.test.ts`
  - `src/features/vaults/VaultBuildCards.test.tsx`
  - `src/features/math/MathPage.test.tsx`

**Interfaces:**
- Consumes: `gameData.unlocks` (Task 1).
- Produces:
  - `export function unlockedPools(pools: SearchPools, gnosis: number, data: GameData): SearchPools` u `src/features/vaults/search.ts`. Iz svakog popisa izbacuje slug kojemu je `unlocks` Gnosis veći od `gnosis`. Slug bez unosa ostaje.
  - `searchVault` ga primjenjuje na `options.pools ?? defaultPools(data)` s `vault.gnosis`, prije `styleRules`.

- [ ] **Step 1: Napiši testove koji padaju.**
  - **`search.test.ts`:**
    - „keeps only items unlocked by the vault's Gnosis“: `unlockedPools(defaultPools(gameData), 1, gameData)`.
      - Nema `soul-eater`, `tempest`, `vulture` ni `midas`.
      - Ima `hangfire` i `angelus`.
      - Svaki popis je podskup ulaznog.
    - „builds Island of the Damned from Gnosis I items only“: `searchVault(island, "hitAndRun", gameData, { pools })`, sa suženim poolovima kao u postojećim testovima i dodanim `soul-eater` i `tempest`.
      - Nijedan build nema predmet s Gnosisom otključavanja > 1.
      - `demonic` je `null` ako nijedan Demonic iz poolova nije otključan do I.
  - **`stored.test.ts`:**
    - „uses only items unlocked by each vault's Gnosis“: za svaki spremljeni build svaki slug u `pick` (oružja, čarolije, predmeti, beadovi) ima Gnosis otključavanja ≤ Gnosis vaulta, ili nema unosa.
    - Postojeći test „has three builds…“ postaje „has one to three builds with different Mains for every vault and style“: duljina je 1–3, a Mainovi su različiti.
  - **`VaultBuildCards.test.tsx`:**
    - očekivani tekst napomene zamijeni rečenicom iz Stepa 3;
    - „shows as many cards as stored builds“: broj kartica je `storedVaultBuilds(id, style).length` za svaki vault i stil.
  - **`MathPage.test.tsx`:** očekivani odlomak Witch Vaults postaje tekst iz Stepa 3.

- [ ] **Step 2: Pokreni testove i provjeri da padaju**

  Run: `cd C:/Projekti/Buildfire && npx vitest run src/features/vaults src/features/math`
  Expected: FAIL.

- [ ] **Step 3: Napravi izmjene.**
  - **`searchVault`** sužava poolove s `unlockedPools`.
  - **`scripts/vaults/precompute.ts`** baca grešku samo za 0 buildova ili više od 3.
  - **`stored.ts`:** shema dopušta 1–3 builda po stilu.
  - **Napomena na kartici** (`VaultBuildCards.tsx`): rečenica „Some items may unlock at a higher Gnosis.“ postaje točno „Uses only items unlocked by Gnosis {numeral}; items we have no unlock data for count as available.“, gdje je `{numeral}` rimski broj Gnosisa vaulta iz `gameData.gnosis`. Ostatak napomene ostaje isti.
  - **Odlomak na `#/math`** (`MathPage.tsx`):
    - „…the attributes its beads need, every item, no Torment…“ postaje „…the attributes its beads need, only the items unlocked by that Gnosis, no Torment…“;
    - rečenica „Some items may unlock at a higher Gnosis.“ postaje „Items we have no unlock data for count as available; the unlock levels come from the Witchfire wiki.“;
    - sve ostalo ostaje od riječi do riječi.

- [ ] **Step 4: Ponovno izračunaj i provjeri**

  Run: `cd C:/Projekti/Buildfire && npm run data:vaults`, pa `npx vitest run`, `npx tsc --noEmit -p .` i `npm run build`.

  Expected:
  - Skripta piše 15 parova.
  - Svi testovi PASS.
  - Najveći chunk je ispod 500 kB.
  - `torment-builds.json` je nepromijenjen.
  - U izvještaju je za svaki vault i stil prvi build (Main, Backup, Demonic, ocjena) i broj buildova.

- [ ] **Step 5: Provjera u pregledniku.**
  - **Postav:** preview na 5174 nakon `isPortFree(5174)`, headless Edge s vlastitim profilom preko CDP-a, pod `timeout`.
  - **Na 1366 i 360 px provjeri:**
    - `#/vaults/island-of-the-damned` u sva tri stila: broj kartica odgovara spremljenom, nema „Soul Eater“ ni „Tempest“, nema prelijevanja, a konzola je bez grešaka;
    - `#/vaults/irongate-castle`: tri kartice.
  - **Kraj:** ugasi samo svoje procese, po PID-u.

- [ ] **Step 6: Commit**

  ```bash
  git add src/features/vaults scripts/vaults/precompute.ts src/data/0.9.6/vault-builds.json src/features/math/MathPage.tsx src/features/math/MathPage.test.tsx
  git commit -m "fix: vault builds use only items unlocked by the vault's Gnosis"
  ```
