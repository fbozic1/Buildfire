# Buildfire: stanje projekta

**Ažurirano:** 6. 12. 2026.

## Gdje smo

- **Dizajn je odobren:** [specs/2026-12-04-buildfire-design.md](specs/2026-12-04-buildfire-design.md)
- **Faza 1 (temelji) je gotova i spojena u `main`** (4. 12. 2026.), prema [planu faze 1](plans/2026-12-04-buildfire-phase-1-foundations.md).
- **Faza 2 (engine) je gotova i spojena u `main`** (4. 12. 2026.), prema [planu faze 2](plans/2026-12-04-buildfire-phase-2-engine.md).
  - Rad je išao na grani `phase-2-engine`. Spojena je fast-forwardom, a zatim obrisana.
  - Izvedena je Subagent-driven. Svaki od 10 taskova pregledao je zaseban reviewer, a Taskovi 8 i 9 trebali su po jednu rundu ispravaka.
  - Završni review cijele grane našao je 5 važnih stvari. Sve su ispravljene u jednom valu i ponovno pregledane.
- **Stanje na kraju faze 2:**
  - 254 testa prolaze (119 iz faze 1), a typecheck i build su čisti.
  - JS je 554 kB (153 kB gzip). Na kraju faze 1 bio je 483 kB.
  - **Podaci s wikija (0.9.6):** 30 oružja, 55 beadova, 121 arcanum, 19 spellova, 26 magičnih predmeta, 6 melee oružja, 62 neprijatelja, 18 incensea, 18 prophecies i 11 omena.
  - **Kurirani podaci:**
    - Gnosis i Tormenti iz faze 1
    - registar od 35 pretpostavki i konstante elemenata
    - 5 overrideova oružja
    - 113 math hookova: 12 beadova, 7 predmeta, 16 spellova, 21 oružje (Mysteria) i 57 arcana
- **Što radi:**
  - Ljuska aplikacije, Library i skripta za podatke iz faze 1.
  - **Engine** u `src/engine/`, sastavljen od čistih funkcija bez Reacta.
    - `evaluateBuild(build, scenario, data)` vraća za Main, Backup i Demonic:
      - štetu po pogotku
      - burst i sustained DPS
      - Shock lance i Decay
      - ammo economy i statuse
      - time to kill za Swordsmana, Grenadiera i Galley Slavea
    - Uz to vraća popis pretpostavki koje je stvarno upotrijebio i upozorenja.
    - Loš ili ručno izmijenjen build nikad ne baca grešku i ne daje NaN.
  - **Stranica `#/math`** („How it's calculated“): formule, kratka objašnjenja i tablica svih pretpostavki.
  - **Library:**
    - Kartice imaju red „In math“, „Partly in math“ ili „Not in math“.
    - Tablica oružja ima DPS stupac; ≈ označava približan način paljbe.
    - Neprijatelji bez podatka o šteti ne prikazuju prazno „Damage“.
    - Gnosis više nema oznaku †.
- **Podaci iz igre su izvezeni i analizirani** (4. 12. 2026.), vidi „Nalazi iz podataka igre“.
  - Analiza je pokazala da se mijenja i sam model, a ne samo brojke.
  - **Odluka vlasnika (4. 12. 2026.):** prvo se radi faza 2b (podaci iz igre), a tek onda faza 3 (planer).
- **Faza 2b (podaci iz igre) je gotova i spojena u `main`** (5. 12. 2026.), prema [planu faze 2b](plans/2026-12-04-buildfire-phase-2b-game-data.md).
  - Rad je išao na grani `phase-2b-game-data`. Vlasnik je odabrao „1, spoji u main“, pa je grana spojena fast-forwardom na `e0a6809` i zatim obrisana. Na `main` je nakon spajanja prošlo 437 testova, typecheck i build.
  - Izvedena je Subagent-driven. Svaki od 16 taskova pregledao je zaseban reviewer. Task 16 trebao je dva kratka kruga ispravaka.
  - Završni review cijele grane (Fable) našao je 5 važnih stvari:
    - Tempest se umanjivao fizičkom otpornošću umjesto zračne (Air).
    - Na `#/math` je stajala stara formula statusa.
    - Library je Tempestovu štetu prikazivao kao neokrugljen broj.
    - Četiri pretpostavke tvrdile su da su potvrđene testom u igri koji još nije napravljen.
    - Vrijednosti Tormenta I bile su spremljene na dva mjesta bez veze.
  - Sve je ispravljeno u jednom valu (10 commitova), uz još nekoliko sitnica, a ponovni review potvrdio je svih 19 ispravaka.
  - Reviewer je pokrenuo `evaluateBuild` na 148.500 kombinacija, uključujući NaN, beskonačno i negativne vrijednosti. Nije bilo nijedne greške ni NaN-a.
- **Stanje na kraju faze 2b** (HEAD `576934f`):
  - 437 testova prolazi, a typecheck i build su čisti.
  - JS je 681 kB (171 kB gzip), a na kraju faze 2 bio je 554 kB.
  - `npm run data:game -- --game-version 0.9.6` ponovno pokrenut ne mijenja nijednu datoteku.
  - Svih 36 commitova ima privremenog autora, a nijedan nema Co-Authored-By.
- **Što je faza 2b donijela:**
  - **Skripta `npm run data:game -- --game-version <v>`.**
    - Čita lokalni FModel izvoz samo kao JSON, prema manifestu verzije (`scripts/data/game/manifest-0.9.6.ts`).
    - Piše sedam datoteka činjenica u `src/data/0.9.6/game/` i ispisuje izvještaj razlika.
    - Na nepoznatom ili nedostajućem polju staje i javlja datoteku i polje.
  - **Engine** sada računa po modelu iz datoteka igre:
    - statovi iz atributa
    - Mysterium retci
    - domet i pad štete
    - shell reload
    - Koschei koji se sam puni
    - trajanje statusa po rangu neprijatelja
    - weak spotovi po neprijatelju, Elite i Ascended
    - pravilo 18 m u Tormentima III i IV
    - Tempestov rast štete i Air šteta
    - Whisperova krivulja udaljenosti
  - **Registar ima 44 pretpostavke.** Svako tumačenje je pretpostavka A-…, a njezino obrazloženje navodi datoteku, polje i test u igri G1–G22.
  - **Stranice:** `#/math` objašnjava novi model, a Library prikazuje brojke iz igre, domete i weak spotove.
  - **Vodič** [../game-data-guide.md](../game-data-guide.md) opisuje izvoz mapa `Gameplay` i `Characters` i 22 testa u igri s očekivanim brojkama.
- **Faza 3 (planer) se izvodi** na grani `phase-3-planner` od 5. 12. 2026., prema [planu faze 3](plans/2026-12-05-buildfire-phase-3-planner.md).
  - Svih 11 taskova je gotovo, i svaki je prošao pregled (commitovi `758d1f6..00b5cc5`). Prolazi 660 testova, a typecheck i build su čisti.
  - Slijedi završni pregled cijele grane na Fableu (vidi „Sljedeći koraci“, točka 2).

## Sljedeći koraci

1. **Faza 2b: podaci iz igre.**
   1. ✅ **Izvoz mape `Characters`** je stigao 4. 12. 2026.: 18.670 JSON datoteka, 719 MB, u `data-raw/game/0.9.6/Witchfire/Content/Characters`. Uz `Gameplay` nije izvezeno ništa drugo. Analizirale su ga dvije analize, a izvještaji su u `.superpowers/game-data/0.9.6/`:
      - `enemies-report.md` i `enemies-extracted.json`: weak spot po neprijatelju, Elite i Ascended, rang, statusi
      - `weapon-timing-report.md` i `weapon-timing-extracted.json`: reload i paljba iz montaža
      - Kontroler je provjerio: Holy Sister ima glavu 1,5 i rep 2, Executioner glavu 1, Dimacher glavu 1,2. Graf `GetReloadPlayRate` postoji. Težine i rasponi statova i trajanja statusa po rangu odgovaraju.
   2. ✅ **Brainstorming** (4. 12. 2026.). Odluke vlasnika:
      - udaljenost: zadano svako oružje u svom dometu, po želji jedna udaljenost za sva; domet se prikazuje uz oružje
      - podaci: skripta iz izvoza (`npm run data:game`)
      - prijedlozi potvrđeni s „Sve štima“: atributi u DPS-u, Mysterium retci, razredi uptimea uz stvarna trajanja, stupnjevi bonusa, Tormenti iz datoteka (pojačanje statusa ×1 za igrača), igra ispred wikija, testovi ne blokiraju
      - **Dizajn faze 2b je odobren** 4. 12. 2026.: [specs/2026-12-04-buildfire-phase-2b-game-data-design.md](specs/2026-12-04-buildfire-phase-2b-game-data-design.md). Builder check je postavio dva tehnička pitanja (redoslijed bonusa i granica, razine krivulja spellova). Oba su riješena iz podataka i upisana u dizajn. Glavni spec u §6, §8 i §10 upućuje na njega.
   3. Teme iz brainstorminga (pokrivene dizajnom):
      - udaljenost do mete postaje parametar scenarija (pad štete; pravilo 18 m u Tormentima III i IV)
      - Mysterium mijenja i osnovne statove (retci Common–Legendary)
      - atributi ulaze u DPS (Weapon Handling skraćuje reload; Blessed Aim iz Faitha i Arsenala; Witchery produljuje statuse)
      - vrijednosti Tormenta
      - trajanje statusa po rangu neprijatelja
      - posebnosti pojedinih oružja i pelleti sačmarica
      - slaganje bonusa u stupnjevima
      - koje pretpostavke prelaze u status `game-files`, a koje ostaju
      - kako se iz `data-raw` dobivaju verzionirani podaci u `src/data/` (samo predmeti s wikija, samo brojke, sirovi izvoz nikad)
   4. ✅ **Plan faze 2b** je napisan 4. 12. 2026.: [plans/2026-12-04-buildfire-phase-2b-game-data.md](plans/2026-12-04-buildfire-phase-2b-game-data.md). Ima 16 taskova: shemu, skriptu (3 taska), manifest i generirane podatke, hookove, engine (7 taskova), `#/math`, Library i vodič. Vlasnik je odabrao izvedbu **Subagent-driven** (4. 12. 2026.), uz compact prije početka.
   5. ✅ **Izvedba** Subagent-driven na grani `phase-2b-game-data` je gotova (5. 12. 2026.):
      - 16 taskova
      - završni review na Fableu
      - jedan val ispravaka na Opusu i njegov ponovni review
      - završna provjera iz plana, uključujući pregled screenshotova `#/math` i `#/library/weapons`

      Grana je spojena u `main` 5. 12. 2026. Ledger izvedbe (`.superpowers/sdd/…`) obrisan je nakon završnog reviewa, kao u fazi 2. Ono što kasnije faze trebaju prepisano je ovdje: odluke u točki 7, odgođene stavke u „Za sljedeće faze“ i iskustva u „Iskustva iz izvođenja faze 2b“.
   6. **Testovi u igri G1–G22** su u [../game-data-guide.md](../game-data-guide.md), Dio 2. Vlasnik ih radi kad stigne, a ne blokiraju nijednu fazu. Ako odgovor zna iz igranja, upiše ga i test preskoči. Rezultati idu u `data-raw/game/<verzija>/tests.csv`. Iz njih se pretpostavke prebacuju na „measured“ ili „game-files“.
   7. **Odluke donesene tijekom izvedbe faze 2b** (R1–R28). Za kasnije faze važne su ove:
      - **R8:** tip neprijatelja čita se preko enuma `E_LoreEnemyType`, jer redak lore tablice ima `NewEnumeratorN`, a ne ime tipa.
      - **R11:** wiki stagger 100 kod Wardena je imunitet. Igra ga bilježi praznim pragovima, ne otpornošću. Engine stagger ne čita. Faza koja prikazuje stagger iz podataka igre mora prazne pragove tretirati kao imunitet.
      - **R12:** Anti-Element, Blindfire i Cleansing Fire u igri su množitelji. Hook ih čita s `"excess": true` (vrijednost − 1), a `values.json` ostaje činjenica.
      - **R13:** vrijednost krivulje statova manja od 1e-6 računa se kao 0. Krivulje počinju od 1,1374318e-8, što je artefakt editora.
      - **R15:** `HitInput` zadržava `weapon` zbog pravila `nonAutomatic`.
      - **R17:** granica od 100 m (cutoff) provjerava se prije dometa nišanjenja.
      - **R19:** očekivane brojke u vodiču su predviđanja enginea. Neke su izračunate iz datoteka igre, a ne prepisane iz izvještaja, jer test potvrđuje ili ruši upravo ono što engine pretpostavlja.
      - **R20:** test G8 koristi Husk Archera, jer wiki za Huska ima samo Elite varijantu.
      - **R21:** Judgment i Hypnosis imaju oznaku ≈ (`approximate: true`), kako traži spec §6.2: nabijeni pucnji nisu uračunati. Plan je tražio `false`.
      - **R22:** nova pretpostavka A-RAMP: Tempestova šteta raste linearno od prvog metka (spec §6.2), a provjerava se testom G15.
      - **R25–R27:** tri sitnice u tekstu čekaju fazu 3 (vidi „Za sljedeće faze“).
      - **R28:** u ekstraktoru oružja nedostajući `NumberOfPellets` i dalje se čita kao 1. Prije prvog `data:game` na novom izvozu treba ga učiniti obaveznim, kao polja neprijatelja.
      - **Napomena za fazu 4:** `scenario.ignoreAttributes` danas samo ukida uvjete beadova i uzima vrijednosti „up to“. Statovi igrača uvijek idu iz atributa builda. Optimizer treba odlučiti smije li zastavica utjecati i na statove.
2. **Plan faze 3 (planer) je napisan** 5. 12. 2026. i commitan na `main` (`e302ef1`): [plans/2026-12-05-buildfire-phase-3-planner.md](plans/2026-12-05-buildfire-phase-3-planner.md).
   - **Sadržaj:** 11 taskova:
     1. engine za planer
     2. stanje
     3. link (lz-string, format v1)
     4. kandidati i razlike
     5. picker
     6. stranica i oružja
     7. rosary, atributi i Arcana
     8. rezultati
     9. Torment i pretpostavke
     10. link u sučelju i „Copy link“
     11. tekstovi R25–R27 i README
   - Plan ima 15 svojih odluka, npr. da adresa prati stanje, da „Better swaps“ ide u fazu 4 i da se Mysterium prenosi pri zamjeni. Vlasnik ih može promijeniti.
   - **Izvedba** (5.–6. 12. 2026.):
     - Vlasnik je na preporuku odgovorio „nastavi“, pa se faza izvodi Subagent-driven na grani `phase-3-planner`.
     - Svih 11 taskova je gotovo i svaki je prošao pregled. To je 19 commitova (`758d1f6..00b5cc5`). Na kraju prolazi 660 testova, a typecheck i build su čisti.
     - Krugovi ispravaka nakon pregleda bili su dva:
       - Task 5: Escape i Tab u pickeru nisu radili nakon klika na naslov.
       - Task 7: kontrast teksta neaktivnog beada.
     - Prije pregleda vraćena su tri taska:
       - Task 4: arcanum u svom slotu i njegova razina.
       - Task 6: „1 rosary slot“.
       - Task 9: test koji ništa nije provjeravao.
     - Ledger izvedbe s odlukama i odgođenim sitnicama je `.superpowers/sdd/2026-12-05-buildfire-phase-3-planner/progress.md`, izvan gita. Nakon završnog pregleda se briše, a odluke se prepisuju u završnu poruku i ovamo.
   - **Odluke vlasnika tijekom izvedbe (6. 12. 2026.):**
     - Backup se i dalje mjeri na drugom cilju (odluka 9), uz rečenicu ispod gumbova cilja koja to objašnjava.
     - Iz vlasnikovih pitanja nastali su ispravci u Tasku 11:
       - weak spot ima labelu „Weak spot hits“, znak „%“ i kratku napomenu;
       - kartica neprijatelja prikazuje se samo kad je cilj Enemy;
       - polje udaljenosti je prazno, a 18 stoji kao prijedlog.
   - **Važnije odluke kontrolera** (sve su u ledgeru):
     - **Beadovi:** status beada u Rosaryju čita se iz upozorenja enginea. Engine preskače bead s neispunjenim uvjetom prije nego što popuni slotove, a plan je tražio pravilo po indeksu.
     - **Spec ispred plana:** neaktivni bead zatamnjuje samo kuglicu i okvir, a tekst zadržava kontrast od 4,5:1.
     - **Arcana:** ponovni odabir istog arcanuma čuva njegovu razinu.
     - **Adresa i stanje** usklađuju se kroz `useLinkSync.ts`, jer react-router 8.5 izvodi navigaciju kao tranziciju, a `main.tsx` koristi StrictMode.
     - **Link na izvor** na `#/math` ima ime poput „assumed, wiki source for A-CRIT“, jer vidljivi tekst mora biti dio imena.
     - **Jedinice:** broj i jedinica ne lome se u novi red (no-break space).
     - **Navigacija:** link „Planner“ aktivan je i na `/b/…`.
   - **Sljedeće:**
     1. Završni pregled cijele grane na Fableu. Paket je spreman (`.superpowers/sdd/2026-12-05-buildfire-phase-3-planner/review-758d1f6..00b5cc5.diff`), a reviewer dobiva i odgođene sitnice iz ledgera. Vlasnik je zatražio compact prije tog pregleda (6. 12. 2026.).
     2. Jedan val ispravaka na Opusu i jedan ponovni pregled.
     3. „Završna provjera faze 3“ iz plana:
        - testovi, typecheck i build
        - veličina JS-a
        - screenshotovi na portu 5174
        - nijedan commit nema Co-Authored-By, a nijedna datoteka CR
        - nigdje nema localStorage, sessionStorage ni cookieja
     4. Zatim superpowers:finishing-a-development-branch, gdje vlasnik bira spajanje u `main`.
   - **Odgođene sitnice za završni pregled** (puni popis je u ledgeru):
     - Tekst u traci iz ručno izmijenjenog linka nije ograničen: slug se ne provjerava shemom, a duljina nema granicu.
     - Množina je u nekim porukama gramatički kriva, npr. „Prophecies … was reset“.
     - Popisi meta i varijanti u `link.ts` kopija su tipova iz enginea.
     - Traka linka:
       - „Start over“ je ne briše;
       - povratak iz Libraryja je briše;
       - „Dismiss“ ostavlja fokus na `<body>`.
     - Status neaktivnog beada je `aria-hidden`, pa ga čitač ekrana ne čuje.
     - Razina arcanuma iz linka koja je veća od ponuđenih opcija prikazuje krivu opciju.
     - `#/math` još ima obične razmake prije jedinica.
   - **Odluke vlasnika od 4. 12. 2026.** (svaki put je izabrana preporučena opcija) ugrađene su u plan:
   - **Time to kill:** kad je meta konkretni neprijatelj, njegov red TTK-a dolazi prvi, a tri referentna neprijatelja ostaju ispod za usporedbu. `BuildResult` zato treba i red za odabranog neprijatelja.
   - **Bilješke oružja** (što nije uračunato, npr. nabijeni pucnji Judgmenta) prikazuju se ispod DPS-a opremljenog oružja i kao drugi red u pickeru. Šest oružja ima takvu bilješku.
   - **Neispravne vrijednosti u linku** (Gnosis izvan raspona, nepoznata varijanta, Torment ili vrsta mete): build se ipak otvara, svaka neispravna vrijednost vraća se na zadanu, a ista traka kao za promijenjene predmete navodi što je vraćeno.
   - Ostaje i dalje: **dekoder linka (zod) obavezno provjerava** polja koja engine ne provjerava jer ih tipovi isključuju:
     - Gnosis 0–VII
     - varijantu
     - id Tormenta i Alpha modifikatore
     - vrstu mete
     - nepoznate slugove za melee, incense i prophecies, uz poruku „predmet više ne postoji“ iz spec §7.5
   - **Pri pisanju plana:**
     - Proći svaki relevantni odjeljak speca (§6.10, §7.2, §7.5, §9).
     - U „Review Focus“ navesti svako polje s enumom ili rasponom, a ne samo primjere.
3. Faze 4 i 5 idu svaka sa svojim planom, nakon prethodne:
   - 4: optimizer i stranica Torments
   - 5: dorada i objava

## Nalazi iz podataka igre (0.9.6)

**Izvor nalaza.** Dvije analize iz 4. 12. 2026. Puni izvještaji s izvorima (datoteka i polje) su u `.superpowers/game-data/0.9.6/`: `weapons-report.md`, `stats-report.md` i `*-extracted.json`. Mapa je izvan gita.

- Oznaka ✓ znači da je kontroler brojku sam provjerio u sirovim datotekama.
- Ostalo je nalaz analize koji još nije neovisno provjeren.

### Gdje su podaci

- Oružja:
  - `Weapons/Data/Archetypes.json`: redak `<Tip>.<Varijanta>`, npr. `AutoRifle.Heavy` = Angelus, `BoltActionRifle.Light` = All-Seeing Eye.
  - `Weapons/Data/<Tip>AttribData.json`: retci po razini (Common, Rare, Epic, Legendary, Blessed).
  - Imena se čitaju iz `Inventory/Data/Weapons/*ItemData.json` i `Localization`.
- Atributi: `Player/Data/StatCurves` i `Player/Data/PlayerStatData.json`.
- Tormenti: `Torments/TormentModifiersData.json`, `Abilities/` i `Effects/`.

### Potvrđeno (wiki i engine su u pravu)

- Šteta, spremnik i rezerva za svih 30 oružja. Rezerva je `MaxAmmo − ClipSize` ✓.
- Crit postotak s wikija = 100 + 20 × `CriticalSectionMultiplier` ✓ (Angelus 0,9 → 118; All-Seeing Eye 1,7 → 134). `CriticalDamageMultiplier` je svugdje 1.
- Brzina paljbe = 1000 / `TimeBetweenShots` (ms) ✓, a reload je trajanje cijelog punjenja u ms ✓.
- Shell reload imaju točno Psychopomp, Echo, Judgment i Nemesis, uz 0,6 s po metku.
- Freeze ×1,5 i Stun ×2, a Stun ne pojačava štetu kroz vrijeme.
- Metci nanose fizičku štetu, osim Tempesta (Air).
- „Up to“ znači vrijednost na atributu 100: Bead of Cain daje točno 0,10 + 0,0015 po bodu Faitha.
- Rosary slotovi, uvjeti beadova, HP neprijatelja i popisi modifikatora Tormenta odgovaraju wikiju. HP ne raste s Gnosisom.

### Mijenja model ili brojke

- **Mysterium mijenja osnovne statove.** Razine Common, Rare, Epic i Legendary odgovaraju Mysteriumu 0–III, a Blessed je peta razina koje nema na wikiju.
  - Ocjena 0–100 u retku razine bira točku između `Min` i `Max` arhetipa.
  - Primjer ✓: Hangfire ima `TimeBetweenShots` 450–550 ms, pa puca 1,82 puta u sekundi na M0, a 2,2 (vrijednost s wikija) tek na M1 i M3.
- **Atributi ulaze u DPS:**
  - Weapon Handling (Arsenal i Blood) skraćuje reload ✓; `WeaponHandlingStat_ReloadTimeModifier` je do −2000 ms.
  - Blessed Aim je krivulja od 0,9 × Faith + 0,1 × Arsenal (0–35 %).
  - Witchery povećava faktor trajanja statusa (1,07–1,5). Acute Ailment Bead od njega oduzima 0,7.
- **Šteta pada s udaljenošću** ✓: `BaseRange`, `FalloffRange`, `CutoffRange` i `FalloffValue` (0,1 ili 0,05). Točnu krivulju treba izmjeriti u igri.
- **Tormenti:**
  - „Increased damage“ je ×1,5 ✓, a ne +25 % (`TormentAbility_10`).
  - „More health“ je ×2, a „less health“ ×0,5 ✓, a ne ×1,5 (`TormentEffect_11/12`).
  - Pravilo dometa u III i IV gleda udaljenost pogotka od 18 m, a ne tip oružja. Kazna izvan dometa nije u podacima; ime polja sugerira da šteta uopće nema.
  - Snaga statusa raste za +300. Nije jasno vrijedi li to i za igračeve statuse.
- **Trajanje statusa ovisi o rangu neprijatelja** (običan, Major, boss):
  - Shock 6 / 4 / 4 s
  - Freeze 8 / 3 / 2 s
  - Decay 5 / 10 / 15 s
- **Pojedina oružja:**
  - Tribunal puca 1,67 puta u sekundi.
  - Striga ima reload iznad svog ograničenja.
  - Tempest u prosjeku nanosi oko 21 po metku, a ne 19,175.
  - Koschei sam puni spremnik.
  - Martyr ima ×2, a ne ×3.
  - Whisper nanosi radijalnu štetu.
  - Sačmarice ispaljuju 6, 8 ili 12 pelleta.
- **Slaganje bonusa:**
  - Bonusi na istu vrijednost u igri se zbrajaju.
  - Freeze, Stun i neki arcana u istom su stupnju, pa se možda zbrajaju umjesto množe.
  - Burn zajedno s Freezeom izaziva eksploziju, što proturječi pretpostavci A-STATUS-IND.
- **Wiki se ponegdje razlikuje od igre:**
  - Full Health Firepower je 15 / 20 / 25 %.
  - Stormball po razini daje 22,5 / 30 / 37,5 %.
  - Dynamo Ring je 18 %.
  - Bead of Barachiel daje i +25 % snage statusa.
  - Cleansing Fire vjerojatno traži neprijatelja koji je i Elite i Ascended.
- **Iz izvoza `Characters`** (`enemies-report.md`, `weapon-timing-report.md`):
  - **Weak spot je po neprijatelju.** Crit = `b · (1 + (s − 1) · CSM)`. 49 od 62 ima glavu sa `s` 1,2 ✓ (Husk, Dimacher).
    - Bez bonusa (`s` 1) su Executioner ✓, High Executioner, Warden, Sentinel i Master Sentinel.
    - Holy Sister i Devotee imaju glavu 1,5 i rep 2 ✓.
    - Posebni su Concelebrant, Spore-head, Stone Golem, Madman, Bonsaire i Spore-father.
  - **Elite i Ascended:** učinci su u kodu igre. Jedini podvostručivači HP-a su Multiplicitive ×2, pa oboje zajedno vjerojatno daju ×3, a ne ×4.
  - **„Powerful“** se čita iz lore tipa (Miniboss ili Boss). Stone Golem je Major, pa nije powerful. Za Propheta se ne zna.
  - **Reload** je `ReloadTime`: montaža se ubrzava ✓ (`GetReloadPlayRate`). Shell reload iz praznog vjerojatno traje dulje (Echo ≈ 7,4 s umjesto 3,6 s). Koschei se iz praznog puni ≈ 4,2 s.
- **Otvoreno (kod igre, testovi u igri):** Decay tick na neprijatelju (nije 1 s), pad Shock lanca (polje ne postoji), Burn od 25 % i kombinacije s Burnom (nisu 0).

## Odluke donesene tijekom faze 2

Vlasnik je prihvatio plan kakav jest, uključujući 15 „Odluka plana“. Tijekom izvođenja donesene su još ove odluke; vlasnik ih može promijeniti.

- **Nevaljani dijelovi builda:**
  - Bead čiji uvjeti nisu ispunjeni daje upozorenje, ne računa se i ne zauzima slot.
  - Razina arcanuma i Mysterium izvan raspona svode se u raspon, a NaN postaje 0. Uz to idu upozorenja `tierClamped` i `mysteriumClamped`.
  - Negativan ili nevaljan atribut računa se kao 0.
  - Scenarij „enemy“ bez odabranog neprijatelja daje upozorenje i pada na Crowd.
- **Popis pretpostavki** sadrži samo ono što je utjecalo na rezultat (spec §6.9):
  - uz „no crits“ nema A-WEAKSPOT, A-BLESSED ni A-CRIT
  - nema A-CROWD kad se nijedno oružje ne mjeri na Crowdu
  - A-POWERFUL je na popisu samo kad build ima bonus protiv moćnih neprijatelja. To mijenja tekst plana, jer je Task 5 tražio da se A-POWERFUL uvijek bilježi.
- **Pravila izračuna:**
  - „Only critical hits“ zajedno s „no crits“ (Alpha) daje štetu 0.
  - Override uptimea ne vrijedi za status na koji je meta imuna, tj. kad je otpornost na taj status 100 ili više.
  - Time to kill nikad nije manji od jednog pucnja ni beskonačan.
- **Stranica `#/math`** ima jednu formulu više od plana: ukupni DPS = DPS pogodaka × (1 + udio lanaca) + Decay + pogoci po drugim neprijateljima u Crowdu.
  - Tekstovi o ulogama, ailment poweru, osnovnoj šteti D, shell reloadu, Shock lancima, metama i Decayu ispravljeni su prema specu i engineu.
  - Brojke na stranici čitaju se iz podataka.
- **Otvorena pitanja modela** ostaju kako jesu, a treba ih provjeriti testovima u igri:
  - nanose li elementalna oružja status i bez Mysteriuma
  - računa li se Koschei (Burst Fire) kao „non-automatic“ za Fire Rate Boost
  - okidači statusa koriste brzinu paljbe bez reloada
  - Critical Burn ne podiže šansu za crit kod učinaka koji se okidaju critom
  - zaokruživanje Large Magazinea
  - nanosi li Decay štetu pod Tormentom IV („Only critical hits inflict damage“); sada se računa
  - override uptimea za stun ne gleda otpornost na stun; nijedan neprijatelj u 0.9.6 je nema

## Za sljedeće faze

Stavke iz reviewa koje nisu blokirale spajanje:

- **Faza 3:**
  - Odluke iz „Sljedeći koraci“, točka 2.
  - Boss ignorira varijantu, pa je sučelje treba onemogućiti za Boss.
  - Linkovi na izvore na `#/math` svi se zovu „wiki“. Svrha je jasna iz reda tablice, ali pristupačnije je ime poput „wiki source for A-CRIT“.
  - `clamp01` i izračun šansi za crit ponavljaju se u `evaluate.ts` i `hit.ts`. Treba ih spojiti na početku faze 3.
- **Testovi koje vrijedi dodati:**
  - okidač uptimea na `status` i `reloadFree` bez uptimea
  - valjani bead nakon neispunjenog dobiva slot
  - bilježenje A-STATUS-IND, A-RES, A-VARIANT i A-UPTIME
  - override uz postojeći izvor i negativna otpornost
  - granica 0,9 za ammo save i najmanji spremnik 1
  - Critical Burn uz „only critical hits“
- **Sitnice u kodu:**
  - `procUptime` ne svodi šansu u raspon, ali pozivatelji jamče raspon.
  - Nedostaju komentari s izvorom za `durationFactor`, stun i `variantHealthMultiplier`.
  - `Object.fromEntries(...) as Record` u `evaluate.ts` zaobilazi provjeru tipova.
  - Boja `.status` na `#/math` preklapa boju linka.
  - Stilske sitnice u Libraryju.
- **Podaci, otvoreno iz faze 1:**
  - `meta.json` nema revizije wiki stranica.
  - `wikiUrl` treba ograničiti na https ili na `wikiBase`, a `counts` vezati uz ključeve kolekcija. To treba prije izvora `game-files`.
  - Dobro bi došla zaštita od nepoznatih HTML entiteta.
- **Faza 4:** podatke treba izdvojiti u lijeno učitavan chunk (JS je nakon faze 2b 681 kB).
- **Faza 5:**
  - error boundary
  - `npm test` u deploy poslu
  - pristupačna imena tablica
  - mobilni prikaz

Stavke iz faze 2b koje nisu blokirale spajanje (završni review i reviewi taskova):

- **Faza 3, prolaz kroz tekstove:**
  - **R25:** A-POWERFUL u stupcu „Default“ još piše „Miniboss and Boss types“, a objašnjenje u istom retku i engine broje i Whispered. Tekst je prikovan testom iz plana, pa treba promijeniti oboje.
  - **R26:** README, korak „New game version“, kaže da se nedostajuće polje popravlja u manifestu. Imena polja neprijatelja i oružja zapravo su u ekstraktorima. Greška ionako navodi datoteku i polje.
  - **R27:** obrazloženja A-WEAKSPOT i A-DECAY-TICK nemaju broj testa (G1, G10).
- **Faza 3, planer:**
  - Unos udaljenosti treba ograničiti na granicu od 100 m. Iza nje sada pada samo izravni pogodak, a Decay, pogoci po Crowdu i Whisperovih 50 i dalje se računaju.
  - A-ADS-RANGE treba navesti i kad se domet nišanjenja samo prikazuje.
  - Whisper pod Tormentom IV nanosi 0 štete, jer ne može critati. Planer treba reći zašto, npr. upozorenjem.
  - Prikaz staggera iz podataka igre mora prazne pragove tretirati kao imunitet (R11).
- **Prije prvog `data:game` na novom izvozu:**
  - `NumberOfPellets` treba postati obavezan (R28).
  - Pregledaj i ostala polja oružja koja se čitaju sa zadanom vrijednošću.
- **Faza 4:**
  - Otvoreno pitanje: dobivaju li Ascended neprijatelji otpornost na Air (R28)? Podaci to ne pokazuju. Kandidat je za test u igri.
  - `scenario.ignoreAttributes` (napomena u točki 1.7).
- **Faza 5, izgled:**
  - Oznaka `*` („razlikuje se od wikija“) pali se i kad wiki samo odreže decimale, npr. Duelist 4,17 prema 4,1.
  - Tekst „full damage to N m“ lomi se u tri retka u uskom stupcu Range.
  - Weak spotovi neprijatelja prikazuju sirova imena sekcija (`Arm_L`, `Skull_LF`), a kod Concelebranta je redak dugačak.
- **Sitnice u kodu iz faze 2b:**
  - Usporedba po code pointu napisana je četiri puta u `scripts/data/game/`.
  - Greška zod sheme u `fetch-game.ts` izlazi kao sirovi ZodError.
  - Upis datoteka nije atomaran, pa greška usred upisa može ostaviti djelomičnu mapu `game/`.
  - `fireCycle` ima opcionalni peti parametar `weapon`.
  - Pravilo „ne može critati“ postoji i u `evaluate.ts` i u `hit.ts`.
  - Testovi Libraryja čitaju ćelije po indeksu.
  - **Testovi koje vrijedi dodati:**
    - tri moda `statusDuration` u `effects.json`
    - Fast Reload i Large Magazine kroz cijeli ciklus paljbe
    - bilješke neprijatelja u Libraryju
    - sortiranje po brojkama iz igre

## Iskustva iz izvođenja faze 3 (dosad)

- **Pre-flight provjera** je prije prvog taska našla sedam rupa u planu. Primjeri:
  - red dometa za Midas (hip 13 m, aimed 18,2 m)
  - ime linka na `#/math`
  - redoslijed efekata pri otvaranju linka

  Prije Taska 7 našla je da pravilo po indeksu za beadove ne odgovara engineu.
- **Vlasnik je isprobao planer usred faze** i našao zbunjujuće stvari koje testovi ne vide:
  - nejasan weak spot
  - Backup na drugom cilju bez objašnjenja
  - karticu neprijatelja uz odabran Boss

  Kratak pogled vlasnika na pola faze isplati se.
- **Headless Edge ne može klikati.** Screenshot punog builda moguć je tek kad postoji link (Task 10). Raniji vizualni pregledi pokazuju samo prazan planer.
- **react-router 8.5 svaku navigaciju izvodi kao tranziciju**, a `main.tsx` koristi StrictMode. Doslovno pravilo iz plana („dekodiraj kad se payload razlikuje od zadnjeg zapisanog“) poništavalo je brzu drugu promjenu i prolazilo kroz `/planner`.
- **Modeli:**
  - Sonnet je radio taskove 1, 2, 5–9 i 11, svaki za 1,5–5 minuta.
  - Opus je radio taskove 3, 4 i 10 i njihove preglede. Svaki od ta tri taska trajao je 20–30 minuta i potrošio 250–300 tisuća tokena.
- **DONE_WITH_CONCERNS često krije pravu stvar.** Primjeri su test koji ništa ne provjerava, kriva jednina i pravilo plana koje proturječi specu. Takve stvari vrijedi vratiti implementeru prije pregleda.

## Iskustva iz izvođenja faze 2b (za sljedeće faze)

- **Pre-flight provjera** je prije prvog dispatcha našla rupe u planu. Najvažnije:
  - U popisu datoteka nekih taskova nedostajale su datoteke koje task mora mijenjati.
  - Tempestov golden test pao bi već u Tasku 8.
  - Tip neprijatelja u izvozu je enum `NewEnumeratorN`, a ne ime.
  - Svaka rupa riješena je odlukom u ledgeru prije nego što je ijedan task zapeo.
- **Iznimka u tablici speca treba vlastiti korak i test u planu.** A-RES je glasio „fizička šteta, osim Tempesta (Air)“. Plan je tražio samo tekst, pa je iznimku tek završni review našao kao bug.
- **Brojčana pretpostavka sa statusom `game-files`:** engine je čita iz `game/*.json`, ili test veže obje kopije. Inače nakon patcha `#/math` pokazuje novu brojku, a engine računa sa starom.
- **Screenshotovi:**
  - Moraju obuhvatiti cijelu stranicu. Screenshot Taska 15 završio je dva retka iznad pokvarene Tempestove ćelije.
  - Headless Edge zapne na vite dev serveru, zbog HMR websocketa uz `--virtual-time-budget`. Pouzdano radi ovako:
    1. `npm run build`.
    2. Vlastiti `vite preview --port 5174 --strictPort`.
    3. Edge s vlastitim `--user-data-dir`, kroz `timeout 75`.
    4. Prozor 1400×15000 za `#/math`, koja je duga oko 9.600 px.
    5. Server se zatim gasi po PID-u.
- **Agent koji zapne:** jedan ponovni review prekinut je nakon 600 s bez napretka. Ponovljeni dispatch uspio je uz uputu da report zapisuje odmah i odustane od naredbe koja traje dulje od dvije minute.
- **Modeli:**
  - Sonnet je bio dovoljan za većinu taskova i reviewa.
  - Opus je radio Taskove 5, 12 i 13, val ispravaka i njihove reviewe.
  - Fable je na završnom reviewu našao 5 važnih stvari i fuzzao engine.
- **Vodič za testove u igri:**
  - Očekivane brojke trebaju izričit uvjet, npr. Arsenal, Blood i Mind na 0.
  - Nalaz reviewa provjerava se u kodu prije ispravka. Prijedlog da se G18 doda na popis testova ovisnih o atributima nije prihvaćen, jer engine Whisperovu štetu čita samo iz njegove krivulje udaljenosti.

## Iskustva iz izvođenja faze 2 (za sljedeće faze)

- **Pre-flight provjera skriptom:** prije prvog taska skripta je provjerila sve slugove i brojke na koje se testovi plana oslanjaju. Nijedan task nije pao zbog podataka.
- **RED korak:** implementeri su ga preskakali dok ga dispatch nije izričito tražio.
- **Krajevi redova i kodiranje:**
  - Izmjene kroz Python dvaput su ostavile CRLF, a jednom znak `§` u Windows-1252.
  - Nakon svakog taska treba provjeriti CR i UTF-8, i u commitu i u radnom stablu.
  - Ako `git status` javi izmjenu, a `git diff` je prazan, index pamti staru veličinu datoteke. Pomaže `git add <datoteka>`.
- **Vitest u Git Bashu** pada s porukom „failed to find the current suite“ kad se pokrene iz `/c/Projekti/Buildfire`. Iz `C:/Projekti/Buildfire` ili iz PowerShella radi.
- **Reviewi:**
  - Sonnet je bio dovoljan za implementaciju i većinu reviewa.
  - Opus je na integracijskom tasku (Task 8) našao dva važna nalaza.
  - Fable je na završnom reviewu našao pet važnih nalaza.
  - Završni review opet je našao rupe u samom planu: kombinacije Torment modifikatora, vrijednosti izvan raspona i previše navedenih pretpostavki.
- **Procesi:** jedan subagent pokušao je ugasiti sve node procese, a harness je to blokirao. Dispatch sada izričito zabranjuje gašenje procesa po imenu.
- **Vizualna provjera:** headless Edge i dalje radi. Za dugačke stranice treba `--window-size=1280,3200`.

## Odluke donesene tijekom faze 1

Ove odluke dopunjuju ili mijenjaju plan faze 1. Vlasnik ih može promijeniti.

- **Grana, autor i trailer:**
  - Rad je išao na grani, a ne izravno na `main` (izbor vlasnika).
  - Git autor je privremen, `Buildfire dev <buildfire-dev@localhost>` (izbor vlasnika).
  - Commitovi nemaju Co-Authored-By trailer (uputa vlasnika). Dva ranija commita su zato prepisana samo u poruci.
- **Krajevi redova:**
  - Repozitorij ima `core.autocrlf=false` i `.gitattributes` s `* text=auto eol=lf`, pa su sve datoteke LF.
  - 9 skill datoteka iz `.claude/skills/` normalizirano je iz CRLF u LF. Promijenjeni su samo krajevi redova.
- **Testovi i TypeScript:**
  - `src/test/setup.ts` čisti DOM nakon svakog testa, jer Vitest radi bez globala.
  - `tsconfig` uključuje `vite/client`, da TypeScript prepozna uvoz CSS datoteka.
- **Greške u podacima:**
  - Svaka greška normalizera počinje s `[Tablica] Ime:` i navodi polje.
  - Neispravan ili prazan odgovor Cargo API-ja prekida skriptu prije ikakvog zapisa.
- **Windows:** skripta za podatke prepoznaje da je pokrenuta izravno usporedbom putanja bez obzira na velika i mala slova.
- **Ručna provjera izgleda:** radi se headless Edge screenshotovima.
- **Izgled stranice:**
  - `<main>` ima bočni razmak od 32 px, kao header i footer.
  - Tekst mora imati kontrast najmanje 4,5:1, pa se `--text-dim` koristi samo za ukrase, nikad za tekst.
- **Library:**
  - Prikazuje opis i način paljbe oružja, charges i recharge za spellove, štetu za melee, varijante i pragove za neprijatelje, te efekt omena za prophecy.
  - Kvalitativni statovi oružja (stun power, stability, mobility) i dometi ostavljeni su za detalje u planeru, u fazi 3.
- **Verzija podataka:** zadržana je konstanta `CURRENT_GAME_VERSION`, uz test koji provjerava da odgovara `meta.gameVersion`.

## Iskustva iz izvođenja faze 1

- **Modeli:** implementeri i task-revieweri na Sonnetu bili su dovoljni. Završni review cijele grane na najjačem modelu našao je 7 važnih stvari, dio njih u samom planu.
- **Dispatch:**
  - Svaki agent dobiva brief taska i datoteku s globalnim ograničenjima, uključujući pravilo bez Co-Authored-By.
  - Nakon svakog taska provjeravaju se trailer i krajevi redova.
- **Vizualna provjera bez preglednika:**
  1. U pozadini pokrenuti `npx vite --port 5173 --strictPort`.
  2. Snimiti screenshot naredbom `"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,900 --virtual-time-budget=5000 --screenshot=<putanja.png> "http://localhost:5173/#/<ruta>"`.
  3. PNG pročitati i usporediti sa skicama, a zatim ugasiti samo taj server.
- **Verzije paketa** su novije nego što planovi pretpostavljaju, pa se pri pisanju plana provjerava stvarni API: react-router 8, zod 4 (`z.url()`), TypeScript 7 i Vitest 5.
- **Git Bash:** `grep` ne vidi CR u datotekama, a naredba `bc` ne postoji.

## Ključne odluke

Puni popis je u dizajnu, §5 (odluke iz razgovora) i §13 (prijedlozi koji se mogu mijenjati).

- **Publika i jezik:** Witchfire zajednica, sučelje na engleskom.
- **Tehnologija:** React + TypeScript, statična stranica bez servera i računa. Build se dijeli linkom (hash).
- **Podaci v1:** samo wiki (Cargo API, CC BY-SA 4.0). Pretpostavke su vidljive na stranici.
- **Izračun:** čista deterministička matematika, bez AI-ja i bez nasumičnosti.
- **Torment buildovi:** računa ih optimizer, uz savjete s wikija.
- **Uloge oružja:** Main (odabrani cilj), Backup (drugi cilj) i Demonic (šteta po punjenju). Glavna brojka je Main DPS.
- **Izgled:** raspored A (sve na jednom ekranu), serif posvuda (EB Garamond), zlatni naglasak i stranica Torments prema odobrenoj skici.
- **Objava:** gradi se na podacima iz 0.9.6, a objavljuje kad je gotovo, na tada aktualnoj verziji igre (1.0 se očekuje krajem Q4 2026).

## Kasnije

- **Podaci iz igre:** izvoz FModelom i testovi u igri rade se prema [../game-data-guide.md](../game-data-guide.md).
  - FModel je 4. 12. 2026. preuzet na novom računalu: službeni `FModel.zip`, izdanje „nov-2026“. SHA-256 se poklapa s GitHubom.
  - **Izvoz je napravljen 4. 12. 2026.** u `data-raw/game/0.9.6/Witchfire/Content/Gameplay`: 8.762 JSON datoteke, 258 MB. Mapa je u `.gitignore` i ne objavljuje se.
  - **Analiza je gotova** (4. 12. 2026.); sažetak je u „Nalazi iz podataka igre“, a izvještaji su u `.superpowers/game-data/0.9.6/`, izvan gita.
  - Slijedi faza 2b (vidi „Sljedeći koraci“). U njoj pretpostavke prelaze u status `game-files` ili `measured`.
  - **Fontovi igre** (mapa `Gameplay/UI/Fonts`, prema vlasniku): Ballet, CrimsonPro, IMFellDWPica i NotoSerif. Stranica sada koristi EB Garamond, odobren u dizajnu. Svi navedeni fontovi postoje i kao besplatni Google Fonts pod licencom OFL, pa vlasnik može odlučiti želi li stranicu bliže igri.
- **Faza 5:** odluka o hostingu (GitHub Pages ili Cloudflare Pages) i licenci koda.
- **Git autor prije objave:** commitovi zasad idu s privremenim autorom `Buildfire dev <buildfire-dev@localhost>` (lokalna postavka repozitorija, po izboru vlasnika). Prije prvog pusha na GitHub treba postaviti pravo ime i email te prepisati autora u svim commitovima, npr. `git rebase --root --rebase-merges --exec "git commit --amend --no-edit --reset-author"`.

## Okruženje i reference

- Windows 11, Node v26.14.0 i npm 12 (novo računalo, od 4. 12. 2026.). Python je dostupan za pomoćne skripte.
- **Instalirane glavne verzije:** React 19.3, react-router 8.5, zod 4.6, Vite 8.4, Vitest 5.1, TypeScript 7.0 i jsdom 31.
- Skillovi u `.claude/skills/` su isti kao superpowers plugin skillovi.
- **Odobrene skice:** `.superpowers/brainstorm/1246-1796386026/content/`, tj. `layout.html` (opcija A), `style.html` i `torments.html`. Mapa je izvan gita.
- **Wiki:** <https://witchfire.wiki.gg>. Cargo tablice: Weapons, Beads, Arcana, Spells, MagicalItems, MeleeWeapons, Enemy, Alchemy, Prophecies, Omens. Polja i posebnosti formata opisani su u planu faze 1, Task 4–6.
- **CRLF se ne provjerava grepom**, nego naredbom `git show <rev>:<file> | tr -cd '\r' | wc -c`.

## Prelazak na drugo računalo

Projekt je 4. 12. 2026. prenesen na novo računalo na ovaj način. Postupak vrijedi i za sljedeći prelazak.

Projekt nema udaljeni repozitorij, a dio stanja nije u gitu. Zato se prenosi kao zip, bez `node_modules/` i `dist/`.

- **Što zip mora sadržavati:**
  - `.git/`, s poviješću i lokalnom git konfiguracijom: privremeni autor i `core.autocrlf=false`
  - `.superpowers/`, s odobrenim skicama, koje nisu u gitu
  - `.claude/skills/`
  - sve ostale datoteke projekta
- **Memorija Claude Codea** nije u projektu. Nalazi se u `%USERPROFILE%\.claude\projects\c--Projekti-Buildfire\memory\`, a ime mape izvedeno je iz putanje projekta.
  - Na novom računalu projekt treba staviti na istu putanju, `C:\Projekti\Buildfire`.
  - Projekt se jednom otvori s Claude Codeom, a zatim se `memory\` kopira u mapu koja se pojavi pod `%USERPROFILE%\.claude\projects\`.
- **Sesija** (razgovor) je datoteka `<id>.jsonl` u istoj mapi. Nije potrebna, jer je trajno stanje u ovom dokumentu, u memoriji i u gitu.
- **Na novom računalu treba instalirati:**
  - Node 26 i Git za Windows (s Git Bashom)
  - VS Code s ekstenzijom Claude Code, uz prijavu istim računom
- **Prije rada:**
  1. Pokrenuti `npm ci`.
  2. Pokrenuti `npm test`; očekivano je 254 testa.
  3. Pokrenuti `git status`; stablo mora biti čisto.
- Na novom računalu rad se nastavlja rečenicom „Učitaj memoriju i sesiju te skillove pa nastavi“.
- **Ne pushati na GitHub** prije prepisivanja privremenog autora (vidi „Kasnije“).
