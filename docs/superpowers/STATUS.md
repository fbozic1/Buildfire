# Buildfire: stanje projekta

**Ažurirano:** 13. 12. 2026.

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
- **Faza 3 (planer) je gotova i spojena u `main`** (6. 12. 2026.), prema [planu faze 3](plans/2026-12-05-buildfire-phase-3-planner.md).
  - Vlasnik je izabrao „1, spoji u main“. `main` je fast-forwardan s grane `phase-3-planner` na `b3da209`, a grana je obrisana.
  - Na `main` prolazi 714 testova, a typecheck i build su čisti.
  - Grana je imala 31 commit koda i ispravaka (`758d1f6..85336f9`) te commitove STATUS-a.
  - **Rad:**
    - 11 taskova iz plana;
    - jedan val ispravaka nakon završnog pregleda;
    - Task 12, dodan prije spajanja: izbornik tiera arcana prati engine.
  - **Završna provjera:**
    - Prolazi 714 testova u 48 datoteka, a typecheck i build su čisti.
    - JS ima 740,6 kB (gzip 188 kB).
    - Jedini novi paket je `lz-string`.
    - Svi commitovi imaju autora „Buildfire dev“ i nijedan nema Co-Authored-By. Nijedna datoteka nema CR.
    - Kod ne koristi localStorage, sessionStorage ni cookieje.
    - Screenshotovi su pregledani: 1400 px, 800 px, traka linka, `#/math` i laptop 1366×768.
  - **Odluke izvođenja** su u odjeljku „Odluke donesene tijekom faze 3“.
- **Faza 4 (optimizer i Torments) je GOTOVA i SPOJENA u `main` (6. 12. 2026.).** Izvedena je prema [planu faze 4](plans/2026-12-06-buildfire-phase-4-optimizer.md).
  - Vlasnik je izabrao „A, 1“.
    - A: nalaz I2 ostaje objašnjen napomenom, a opcija B se ne radi.
    - 1: `main` je fast-forwardom došao s `a13b80e` na `a171bf5`. Na `main` prolazi 855 testova, a typecheck i build su čisti. Grana `phase-4-optimizer` je obrisana.
  - Svih 10 taskova i korak 6b gotovi su i pregledani (`a13b80e..79707ab`).
  - Završni pregled na Fableu dao je ocjenu „With fixes“: 0 kritičnih i 2 važna nalaza.
  - Jedan val ispravaka (`8fe245c`, `5aec9e7`) potvrđen je ponovnim pregledom.
  - Završna provjera prošla je na `5aec9e7`.
  - Nestabilan test ispravljen je u `1e30c2f`. Nakon toga tri puna prolaza zaredom dala su 855 od 855.
  - Stanje i način nastavka su u „Sljedeći koraci“, točka 3. Odluke su u „Odluke donesene tijekom faze 4“.
- **Faza 4b (builder za odabrana oružja i izbor Prophecies) je GOTOVA i SPOJENA u `main` (6. 12. 2026.).** Izvedena je prema [planu faze 4b](plans/2026-12-06-buildfire-phase-4b-builder.md).
  - Vlasnikov izbor bio je „A, 1“:
    - A: ograničenje R-T3-2 prihvaća se onako kako ga opisuju README i `#/math`;
    - 1: `main` je fast-forwardom došao s `cbae1ea` na `bc25f16`. Na `main` prolazi 917 testova, a typecheck i build su čisti. Grana `phase-4b-builder` je obrisana.
  - Izvedena je Subagent-driven, na grani odvojenoj od `main` na `cbae1ea`.
  - Svih 10 taskova gotovo je i pregledano (`c4fd321..fdb4116`).
  - Završni pregled na Fableu dao je ocjenu „With fixes“: 0 kritičnih i 3 važna nalaza.
  - Jedan val ispravaka (`c42b588..3485907`) potvrđen je ponovnim pregledom.
  - **Završna provjera prošla je na `3485907`:**
    - 917 testova prolazi, a typecheck i build su čisti;
    - Torment JSON je isti do bajta, a najsporiji Torment traje 1.573 ms;
    - worker je bez podataka.
  - Odluke izvođenja, poznata ograničenja i rezultati su u „Odluke donesene tijekom faze 4b“.
- **Faza 5 (dorada i objava) podijeljena je na tri dijela** (7. 12. 2026., vlasnik: „Može A, nastavi“). Dijelovi idu ovim redom: 5a dorada, 5b Guide, 5c objava.
  - **Faza 5a je gotova i spojena u `main`** (8. 12. 2026., vlasnik: „1, spoji u main“).
  - **Faza 5b je gotova i spojena u `main`** (8. 12. 2026.).
  - **Faza 5c, objava: odluka B, ali tek nakon 1.0** (8. 12. 2026., vlasnik: „Bude bio B, ALI za sada ne, sada će koristiti samo meni, kada izađe 1.0 onda ćemo publicirati kada doradimo za 1.0“).
    - Do tada Buildfire koristi samo vlasnik, lokalno.
    - Redoslijed i detalji su u „Sljedeći koraci“, točka 5, pod „Faza 5c“.
  - **Dizajn 5a je odobren** i commitan na `main` kao `b7bfec5`: [dizajn faze 5a](specs/2026-12-07-buildfire-phase-5a-polish-design.md).
  - **Plan 5a je napisan i odobren:** [plan faze 5a](plans/2026-12-07-buildfire-phase-5a-polish.md), s 11 taskova. Vlasnik je izabrao Subagent-driven.
  - **Svih 11 taskova faze 5a je gotovo i pregledano** (7. 12. 2026.), na grani `phase-5a-polish` (`e65a443..a51e2b7`).
    - Prolazi 991 test, a typecheck i build su čisti. Najveći chunk ima 389 kB.
    - **Završni pregled na Fableu je gotov.** Ocjena je „With fixes“: 0 Critical, 3 Important i 9 Minor. Sve odluke drže.
    - **Jedan val ispravaka na Opusu je gotov:** `d2b500f..e6c7fe2`, 10 commitova. Prolazi 997 testova.
    - **Nakon „nastavi“ (8. 12. 2026.):**
      - kratki pregled vala ispravaka: svih 11 nalaza je riješeno, bez novih ozbiljnih grešaka;
      - završna provjera je prošla, a u pravom Edgeu 20 od 21 točke. R14, razmak od 4 px, samo je izgled i odložen je;
      - STATUS je ažuriran.
    - **Spojeno u `main`** (8. 12. 2026., vlasnik: „1, spoji u main“).
      - `main` je pomaknut fast-forwardom s `b24460b` na `d86b176`, bez promjene radnog stabla.
      - Na `main` prolazi 997 testova, a typecheck i build su čisti.
      - Grana `phase-5a-polish` je obrisana. Ledger izvedbe obrisan je po pravilu SDD-a, a zapis su sada ovaj STATUS i git povijest.
    - **Faza 5b, Guide:** dizajn je odobren (8. 12. 2026., „Može, odobreno, nastavi“): [dizajn faze 5b](specs/2026-12-08-buildfire-phase-5b-guide-design.md). Plan je napisan, s 4 taska: [plan faze 5b](plans/2026-12-08-buildfire-phase-5b-guide.md). **Faza 5b je gotova i spojena u `main`** (8. 12. 2026., vlasnik unaprijed: „Da spoji u main“). Sljedeća je faza 5c, objava.
    - Detalji su u „Sljedeći koraci“, točka 5.
  - Stanje i način nastavka su u „Sljedeći koraci“, točka 5.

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
      - **R25–R27:** tri sitnice u tekstu riješene su u fazi 3 (Task 11).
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
   - **Završni pregled i ispravci** (6. 12. 2026.):
     1. **Završni pregled cijele grane na Fableu.** Ocjena je „With fixes“: 0 kritičnih, 4 važna i 10 manjih nalaza. Važni nalazi:
        - Svaka promjena odmah je pisala adresu (`replaceState`). Safari baca grešku nakon 100 upisa u 10 s, a greška je gasila cijelu stranicu.
        - Broj u polju nije se mogao obrisati: 40, dvaput Backspace pa 25 davalo je 100.
        - Namjerno složen link mogao je zamrznuti karticu ili u traci ispisati izmišljen tekst.
        - Sticky stupac rezultata bio je viši od ekrana laptopa.
     2. **Jedan val ispravaka na Opusu**, 7 commitova `5af32e0..b978456`.
        - Ispravio je sva 4 važna nalaza i manje nalaze M1–M7.
        - Ponovni pregled (Opus) potvrdio je sve ispravke. Našao je jedan novi rijedak „race“: odgođeni upis adrese može pasti na stranicu na koju je igrač upravo prešao.
     3. **Task 12, dodan prije spajanja** (vlasnik: „1, popravi prije spajanja“). Opus je tijekom ispravaka primijetio da izbornik tiera arcana čita wiki, a engine računa s vrijednostima iz datoteka igre.
        - Zbog toga je kod 21 arcane izbornik pokazivao jednu brojku, a izračun koristio drugu. Na primjer, „25 %“ se računao kao 20 %.
        - Sada izbornik prati engine, s natpisima poput „I · +15 %“.
        - U isti task ušli su i ispravak tog „racea“ te granica od 16 znakova za verziju igre u linku.
        - Pregled (Opus) je odobrio task, a jedan krug ispravka zatvorio je dva mala odstupanja. Commitovi su `b978456..85336f9`.
     4. **„Završna provjera faze 3“** iz plana prolazi (vidi „Gdje smo“).
   - **Odluke vlasnika tijekom završnog pregleda (6. 12. 2026.):**
     - **„Start over“:** može se poništiti tipkom Back, bez dijaloga za potvrdu.
     - **Variant pod Bossom:** izbornik ostaje uključen, a uz Crowd piše varijanta.
     - **Tier arcana:** popravlja se prije spajanja.
     - Nove značajke za kasnije su u točki 3.
   - **Spajanje (6. 12. 2026.):** vlasnik je izabrao „1, spoji u main“. `main` je fast-forwardan na `b3da209`, a na `main` prolaze testovi (714), typecheck i build. Grana `phase-3-planner` je obrisana.
   - **Sljedeće:** plan faze 4 (optimizer i stranica Torments), kad ga vlasnik zatraži. Vidi točku 3.
   - Ledger izvedbe obrisan je nakon završnog pregleda. Sve odluke su u „Odlukama donesenim tijekom faze 3“, a odgođene stavke u „Za sljedeće faze“.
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
3. **Sljedeće faze**, svaka sa svojim planom, nakon prethodne:
   - **4: optimizer i stranica Torments**, točno kako ih opisuje spec §6.10: „Better swaps“ u planeru i tri Torment builda po Tormentu. Vlasnik je 6. 12. 2026. potvrdio da faza 4 ostaje takva.
     - **Plan je napisan** 6. 12. 2026.: [plans/2026-12-06-buildfire-phase-4-optimizer.md](plans/2026-12-06-buildfire-phase-4-optimizer.md). Ima 10 taskova:
       1. model Torment builda i `tipBeads`
       2. pretraga, s iscrpnom provjerom i budžetom poziva
       3. rečenica „zašto“
       4. Better swaps (čista funkcija)
       5. red, Web Worker, klijent i provider
       6. Better swaps u planeru
       7. zadani buildovi (`npm run data:torments`, JSON i test svježine)
       8. stranica Torments: popis i detalji
       9. stranica Torments: postavke i kartice
       10. README i `#/math`
     - **Odluke vlasnika prije plana (6. 12. 2026., obje preporučene):**
       - Torment buildovi računaju s atributima koje traže njihovi beadovi, a ostali su 0, kao neutralni DPS u Libraryju. Kartica ih navodi, a „Open in planner“ ih prenosi, pa pokazuje istu brojku. `ignoreAttributes` ne mijenja značenje.
       - Beadovi iz savjeta s wikija zadano su otključani, a jednim klikom se zaključaju. Tada se buildovi računaju uživo.
     - **Važnije odluke plana** (sve su u planu, „Odluke plana“):
       - Torment build ima Gnosis svog Tormenta (5 slotova) i sve predmete. Podataka o dostupnosti po Gnosisu nema, a sva oružja se otključaju do Gnosisa IV.
       - Mysterium III vrijedi i za spellove te relic, fetish i ring.
       - Ocjena je Main DPS. Uz `noAmmoDrops` (VII ili Alpha) ocjena je `√(DPS · šteta po punjenju)`.
       - Kartica ne sprema brojke, nego ih računa iz `evaluateBuild`.
       - Better swaps gledaju samo Main oružje, spellove, predmete i rosary, a ne Arcana, Backup ni Demonic. Odluka vlasnika O-1 kasnije je izbacila i Main.
       - Izdvajanje podataka u zaseban chunk ide u fazu 5 (brzina).
     - **Izvedba (6. 12. 2026., spojena u `main`):**
       - Nakon compacta vlasnik je rekao „nastavi“. Faza se zato izvodi Subagent-driven na grani `phase-4-optimizer`, odvojenoj od `main` na `a13b80e` u istom checkoutu.
       - **Ledger izvedbe** je `.superpowers/sdd/2026-12-06-buildfire-phase-4-optimizer/progress.md`, izvan gita. Sadrži odluke, nalaze i sitnice za završni pregled.
         - Uz ledger su datoteke za agente: `global-constraints.md` (pravila, odluke R-… i O-…), `plan-context.md` (odluke plana) te briefovi, izvještaji i paketi za preglede.
         - Nakon compacta prvo se čita ledger.
       - **Gotovo i pregledano** (`a13b80e..4db9c0d`):
         1. **Task 1, model Torment builda:** `02712ac`.
         2. **Task 2, pretraga:** `1f7f552`.
            - Pretraga je šira od plana: beam od 3 te zamjene u parovima i trojkama (R-T2-a).
            - Plan je predviđao običnu pohlepnu pretragu, koja bi promašila najbolji build za do 7,4 %. Proširena nalazi optimum u svih 1.232 provjerena slučaja.
            - Jedna pretraga traje 0,6–1,4 s.
         3. **Task 3, rečenica „zašto“:** `aa3f413`.
         4. **Task 4, Better swaps kao čista funkcija:** `7e07df1`. Uz dva kruga ispravaka:
            - `e037d10`: bead s neispunjenim uvjetom više se nikad ne predlaže;
            - `124ec92`: uklonjen je bajt koji nije bio valjani UTF-8.
         5. **Task 5, Web Worker, red zahtjeva i provider:** `9af7849`. Uz jedan krug ispravaka, `fa32ab4`:
            - greške se bilježe u konzolu;
            - ako Worker padne, zahtjevi u tijeku ponovno se izvedu u istoj niti.
         6. **Task 6, panel „Better swaps“ u planeru:** `b361b0c` i `c40c57e`. Korak 6b, prema odluci O-2: `e7bb9a2`.
         7. **Task 7, zadani buildovi:** `1e31f6d`.
            - `npm run data:torments` izračuna 16 pretraga i piše uvijek istu datoteku, do bajta.
            - `npm run build` ga pokreće prvi.
         8. **Task 8, stranica Torments (popis i detalji):** `2510500`.
         9. **Task 9, postavke i tri kartice:** `4db9c0d`. Pregled (Opus) ocijenio je kod ispravnim i našao 3 važna nalaza u testovima i imenu linka. Ispravljeni su u jednom krugu, `0eda7ce`:
            - novi test s ručno upravljanim klijentom stvarno hvata zastarjeli rezultat; s namjerno vraćenom greškom pada;
            - svi klikovi idu kroz `userEvent`;
            - link se zove „Open in planner, build #N“ (R-T9-a).
         10. **Task 10, README i odjeljak „Best builds“ na `#/math`:** `79707ab`. Tekst opisuje proširenu pretragu kao heuristiku provjerenu iscrpnom pretragom, a ne kao dokaz.
       - **Završni pregled i ispravci** (6. 12. 2026., nakon compacta i vlasnikova „nastavi“):
         1. **Završni pregled cijele grane na Fableu** (`a13b80e..ff7cd21`, oko 7,5 minuta). Ocjena je „With fixes“: 0 kritičnih, 2 važna i 8 manjih nalaza.
            - Pregled je potvrdio da arhitektura nikad ne prikazuje zastarjeli rezultat. To su red zahtjeva, klijent workera, provider i rezultat vezan uz ključ zahtjeva.
            - Svih pet točaka Review Focusa drži se u kodu i u testovima.
            - Nijedna odluka iz ledgera nije pogrešna.
            - Od sitnica iz ledgera samo je jedna podignuta na važnu (I1).
            - **I1:** odjeljak „Best builds“ na `#/math` pripisivao je pravila Torment buildova i Better swapsu, npr. „Your own attributes are not used“. Za Better swaps to nije istina.
            - **I2 (posljedica odluke 1):** Torment build ima točno one atribute koje traže njegovi beadovi. Planer nakon „Open in planner“ zadrži te atribute, pa Better swaps kod nekih buildova predloži zamjenu:
              - Torment I i III, Boss, #2 Fatum: Blessed Hits Bead → Ammo Preservation Bead, +1,3 %;
              - Torment II, V i VIII, Crowd, #3 Psychopomp: Elemental Duration Bead I → Ailment Power Bead I, +0,6 %;
              - Torment VII: do +6,6 %, i zato što Better swaps gleda samo Main DPS, a VII rangira geometrijskom sredinom;
              - kod zaključanog beada iz savjeta Better swaps predloži zamjenu baš tog beada.

              Nijedna prikazana brojka nije pogrešna.
         2. **Jedan val ispravaka (Sonnet)**, nakon kojeg 855 testova prolazi:
            - `8fe245c`, I1 i I2:
              - „Best builds“ na `#/math` vrijedi samo za stranicu Torments;
              - novi odlomak opisuje Better swaps: jedna promjena odjednom, tvoji atributi, Gnosis i Mysterium, nikad oružja ni Arcana;
              - napomena na stranici Torments dobila je rečenicu „In the planner, Better swaps keeps the attributes as they are and looks at Main DPS alone, so it may still suggest a change.“ (R-F-I2).
            - `5aec9e7`, dvije sitnice:
              - oba polja weak spota, na Tormentima i u planeru, zaokružuju upisani postotak na cijeli broj;
              - `#/torments/IV` vodi na `#/torments/iv`.
         3. **Ponovni pregled vala (Sonnet):** sva četiri nalaza su riješena, bez novih kvarova.
         4. **Završna provjera na `5aec9e7`** je prošla:
            - 60 datoteka i 855 testova, typecheck i build su čisti;
            - `data:torments` dvaput zaredom ne mijenja ništa u gitu, a pretrage traju 620–1.081 ms;
            - `package.json` mijenja samo skripte;
            - glavni JS ima 781,8 kB (nakon faze 3 bio je 740,6 kB); chunk workera ima 149,7 kB i ne sadrži podatke;
            - screenshotovi su pregledani:
              - `#/torments/iv`, `vii` i `alpha` na 1400 px te `iv` na 800 px;
              - planer otvoren iz linka: „Heavy spell: empty → Miasma +36 %“ i „Light spell: Fireballs → Lightning Bolt +20 %“, 271 ms nakon otvaranja;
            - 20 commitova, svi s autorom „Buildfire dev“ i bez Co-Authored-By;
            - nijedna datoteka nema CR i sve su valjani UTF-8;
            - kod ne koristi localStorage, sessionStorage ni cookieje.
         5. **Nestabilan test, ispravljen prije izbora spajanja (`1e30c2f`, R-F-T):**
            - Jedan puni prolaz testova pao je na timeoutu testa „shows the Alpha picker with its rules and no first reward“: 5,6 s uz granicu od 5 s.
            - Uzrok: od Taska 9 treći Alpha modifikator pokreće pravu pretragu. U jsdomu nema Workera, pa se ona vrti u istoj niti, a sam taj test trajao je 950 ms.
            - Testovi stranice Torments sad dobivaju klijent koji nikad ne odgovori. Alpha test traje 155 ms i provjerava da se pojavi „Computing the best builds…“.
            - Ponovni pregled to je potvrdio. Tri puna prolaza zaredom dala su 855 od 855.
       - **Izbor vlasnika i spajanje (6. 12. 2026.):** vlasnik je odgovorio „A, 1“.
         - **A:** nalaz I2 ostaje objašnjen napomenom iz R-F-I2. Opcija B se ne radi.
           - B bi značila da pretraga na kraju zadrži atribute, isproba zamjene beadova i ponovno izračuna JSON. Odluka 1 tada bi glasila „barem ono što beadovi traže“.
           - Najbolji build za igračeve atribute posao je buildera iz faze 4b.
         - **1, spajanje u `main`:**
           - `main` je fast-forwardom došao s `a13b80e` na `a171bf5`.
           - Pomaknuta je samo referenca (`git fetch . phase-4-optimizer:main`), pa vlasnikov dev server nije vidio privremenu promjenu datoteka.
           - Na `main` prolazi 60 datoteka i 855 testova, a typecheck i build su čisti. Build daje iste chunkove i ne mijenja ništa u gitu.
           - Grana `phase-4-optimizer` je obrisana. Remotea nema, a push dolazi tek nakon promjene autora.
         - SDD workspace i ledger obrisani su nakon završnog pregleda, kao u ranijim fazama. Ovaj zapis i git povijest ih zamjenjuju.
       - **Modeli:**
         - Opus: Taskovi 2 i 5, njihovi pregledi, pregled Taska 9 i ponovni pregled Taska 5.
         - Fable: završni pregled cijele grane.
         - Sonnet: sve ostalo, uključujući val ispravaka i njegov ponovni pregled.
         - Haiku: jedan mali ponovni pregled.
   - **4b: builder za odabrana oružja.** To je nova, zasebna značajka. Vlasnik ju je zatražio 6. 12. 2026.
     - **Što radi:**
       - Igrač odabere Main i Backup.
       - Unese Mysterium svakog oružja, Gnosis i atribute, a po želji i Torment, cilj i weak spot.
       - Stranica zatim složi najbolji build za ta dva oružja.
     - **Cilj (vlasnik je izabrao A, Main na prvom mjestu):** najveći Main DPS. Pri izjednačenju odlučuje Backup DPS, a zatim šteta Demonica po punjenju.
     - **Što bira:** beadove, spellove, relic, fetish, ring i incense koji imaju math hook.
       - Poštuje atribute i Gnosis igrača.
       - Nikad ne bira Arcana. Prophecies bira po Arcanima koja mogu donijeti (odluka vlasnika iz dizajna, vidi dolje).
       - Demonic ostaje ako ga je igrač odabrao. Ako je slot prazan, builder bira najbolji.
     - **Kako:** koristi pretragu iz faze 4. Zato dolazi nakon faze 4, a prije faze 5, pa ga Guide može opisati.
     - **Dizajn je odobren** 6. 12. 2026. (commit 5433737): [specs/2026-12-06-buildfire-phase-4b-builder-design.md](specs/2026-12-06-buildfire-phase-4b-builder-design.md). Vlasnik je svaki put izabrao preporučenu opciju:
       - builder je gumb u planeru, a ne zaseban tab;
       - mijenja sve što utječe na DPS, a predmeti izvan matematike ostaju;
       - izgled je varijanta A s mockupa `.superpowers/brainstorm/916-1796579029/content/builder-placement.html`;
       - Prophecies da, Arcana ne. Prophecies se rangiraju po prosjeku svojih Arcana, i to i u builderu i na Torment karticama. Test G23 u vodiču (6d8d4f7) provjerit će kako igra izvlači Arcana.
       - Moji izbori su u §8 dizajna (19 točaka). Najvažniji su:
         - novi predmeti dobivaju Mysterium III, a igračevi zadržavaju svoj;
         - promjena se nudi samo kad raste Main, Backup ili Demonic;
         - Better swaps više ne predlaže zamjenu predmeta izvan matematike.
     - **Plan je napisan** 6. 12. 2026.: [plans/2026-12-06-buildfire-phase-4b-builder.md](plans/2026-12-06-buildfire-phase-4b-builder.md). Ima 10 taskova:
       1. opća pretraga (`SearchSpec`), uz JSON Torment buildova isti do bajta
       2. rangiranje Prophecies
       3. builder (`buildAround`)
       4. zahtjev `build` u redu i workeru
       5. Better swaps preskače predmete izvan matematike
       6. Apply kao novi unos u povijesti (`useLinkSync`)
       7. redovi prijedloga (`proposalView`)
       8. gumb i prijedlog u planeru
       9. Prophecies na Torment karticama
       10. README, `#/math` i redak u glavnom specu
     - **Prijedlog modela:** Opus za Taskove 1, 3 i 6 i njihove preglede, Sonnet za ostalo, Fable za završni pregled.
     - **Izvedba (od 6. 12. 2026.):** vlasnik je plan odobrio i izabrao Subagent-driven („Može, Subagent-driven, nastavi“).
       - Grana `phase-4b-builder` odvojena je od `main` na `cbae1ea`, u istom checkoutu.
       - **Ledger izvedbe, koji se nakon compacta čita prvi:** `.superpowers/sdd/2026-12-06-buildfire-phase-4b-builder/progress.md`, izvan gita. U istoj mapi su `global-constraints.md` i `plan-context.md` za agente.
       - **Pre-flight je gotov.** Plan je provjeren prema kodu i podacima, a slugovi iz testova postoje. Dvije odluke:
         - R-P1: Task 6 ne dira `PlannerPage.tsx`, nego `applyBuild` tamo uvodi Task 8;
         - R-P2: Task 9 smije prilagoditi postojeće testove kartica, jer link sada nosi i Prophecies.
       - **Taskovi su gotovi** (6. 12. 2026.): svih 10 je izvedeno i pregledano, `c4fd321..fdb4116`. Na grani prolazi 914 testova.
         - Task 3 dobio je drugi prolaz opreme kad builder sam popuni Backup ili Demonic (R-T3-1).
         - Krugovi popravaka bili su dva: u Tasku 5 test O-2 grupe, a u Tasku 8 test za otvoreni prijedlog i stare odgovore.
         - Sitni nalazi iz pregleda zapisani su u ledgeru kao „minor (deferred)“. Završni pregled odlučuje koje treba popraviti prije spajanja.
       - **Završni pregled i val ispravaka su gotovi** (6. 12. 2026.). Vlasnikova riječ bila je: „Može, pokreni Fable pregled“.
         - Fable je dao ocjenu „With fixes“, s tri važna nalaza:
           - I1: Apply bi ispod Gnosisa IV potiho obrisao igračeve Prophecies;
           - I2: panel nije pratio mockup A;
           - I3: ograničenje R-T3-2 traži rečenicu u dokumentaciji.
         - Jedan val ispravaka (Opus, `c42b588..3485907`) riješio je I1–I3 i sitne nalaze n1–n3, r3 i r7. Ponovni pregled potvrdio je sve.
         - Završna provjera prošla je na `3485907`.
         - Ledger izvedbe obrisan je po pravilu SDD-a. Zapis su sada ovaj STATUS i git povijest.
       - **Spojeno u `main`** (6. 12. 2026., vlasnikov izbor „A, 1“): `main` je na `bc25f16`, a R-T3-2 se prihvaća onako kako je opisan. Sljedeća je faza 5.
   - **5: dorada i objava.** Vlasnik je 6. 12. 2026. dogovorio i tab **„Guide“**: upute sa slikama, plus poveznicu „New here? Read the guide“ na praznom planeru. Slike se snimaju iz prave aplikacije, kad je izgled konačan.
     - **Podjela (7. 12. 2026., vlasnik: „Može A, nastavi“):** tri dijela ovim redom, svaki s vlastitim dizajnom, planom i spajanjem:
       1. **5a dorada:** mobitel, font, pristupačnost, brzina, robusnost, sitnice i ostaci 4b.
       2. **5b Guide:** snima se tek kad je izgled konačan.
       3. **5c objava:** hosting, licenca koda, pravo ime autora u commitovima i deploy s testovima.
          - Prije nje dolazi osvježavanje podataka za Witchfire 1.0, ako 1.0 izađe. Izlazak se očekivao „krajem Q4 2026“. Vlasnik je 11. 12. 2026. javio datum: **27. 2. 2027.**
          - Uz osvježavanje idu i stavke skripte za podatke.
          - **Odgovori vlasnika za 5c (7. 12. 2026.):** „Stranica se hosta na github pages, ne znam licencu, ime neka bude Bam2bus, email je sa gita“.
            - **Hosting:** GitHub Pages.
            - **Licenca koda:** nije odabrana. U dizajnu 5c Claude predlaže dvije ili tri opcije s preporukom. Licenca pokriva samo kod; podaci i imena iz igre nisu naši.
            - **Ime autora** u commitovima: „Bam2bus“.
            - **E-mail:** s GitHuba. Točna adresa potvrđuje se u 5c. Prijedlog je GitHubova noreply adresa (`…@users.noreply.github.com`), da prava adresa ne bude javna u commitovima.
     - **5a, odluke vlasnika (7. 12. 2026.):**
       - **Opseg i Claudeove odluke** (dizajn §5.8 i §6): „Može, sve štima“. Sitnice u kodu rade se samo tamo gdje task ionako dira taj kod.
       - **Traka i tablice:** „A, A“, prema skici `.superpowers/brainstorm/237-1796659042/content/mobile.html`.
         - Main DPS stoji u traci na dnu ekrana dok je brojka ispod ekrana.
         - Tablica klizi u vlastitom okviru, a prvi stupac ostaje na mjestu.
       - **Font B** (`font.html`):
         - IM Fell DW Pica za naslove;
         - IM Fell DW Pica SC za oznake;
         - Ballet za logo;
         - EB Garamond za tekst, imena predmeta i sve znamenke.
     - **Dizajn 5a je odobren** („Može, odobreno, nastavi“) i commitan kao `b7bfec5`.
       - Provjera dizajna dala je tri pitanja. Claude ih je riješio prema vlasnikovim odlukama, a odgovori su u dizajnu §9.
     - **Plan 5a je napisan:** [plan faze 5a](plans/2026-12-07-buildfire-phase-5a-polish.md).
       - Ima 11 taskova:
         1. font;
         2. tablice;
         3. picker i imena polja;
         4. traka na mobitelu;
         5. error boundary i „Try again“;
         6. fokus i najave;
         7. zahtjevi optimizera;
         8. chunkovi;
         9. povijest i link;
         10. brojevi i tekstovi;
         11. panel buildera i ostaci 4b.
       - Plan ima i 14 odluka plana te Review Focus od 5 stavki.
       - **Nalazi iz pripreme plana:**
         - Tablicu širi 19 skrivenih tekstova za čitač ekrana s `position: absolute`. Rješenje je `position: relative` na omotu, izmjereno u pregledniku: s 1.110 px na 390 px.
         - Vite 8 razrješava put `url("@fontsource/…")` u CSS-u.
         - Budžet od 60.000 poziva postoji samo kao granica u testu.
     - **Prijedlog modela:** Opus za Taskove 7 i 9 i njihove preglede, Sonnet za ostale, a Fable za završni pregled.
     - **Vlasnik je odobrio plan i izabrao Subagent-driven** (7. 12. 2026.: „Može, Subagent-driven, ide compact“). Prijedlog modela vrijedi.
     - **Izvedba (od 7. 12. 2026.):** nakon compacta vlasnik je rekao „Učitaj memoriju i sesiju i skillove, pa nastavi“.
       - Grana `phase-5a-polish` je odvojena od `main` na `b24460b`, u istom checkoutu.
       - **Ledger:** `.superpowers/sdd/2026-12-07-buildfire-phase-5a-polish/progress.md`, izvan gita. Obrisan je nakon spajanja, po pravilu SDD-a.
         - U istoj mapi su i datoteke za agente: `global-constraints.md` i `plan-context.md`.
       - **Pre-flight je gotov.** Odluke:
         - **R-P1:** error boundary se ne ključa s `location.key`.
           - Link sync piše adresu kroz replace otprilike svakih 200 ms, i svaki put nastane novi ključ. Planer bi se zato ponovno montirao pri svakom upisu.
           - Umjesto toga boundary dobiva prop `resetKey` i vraća se samo dok pokazuje grešku.
           - Test provjerava da se zdrava stranica ne montira ponovno.
         - **R-P2:** Task 9 smije mijenjati i `PlannerContext.tsx`, jer ga navodi tablica datoteka.
         - **R-P3:** testovi pišu U+00A0 između broja i jedinice, kao `format.ts`. Isto vrijedi za tekst „under +0.1 % on average“.
         - **R-P4:** stranica ne dobiva donji razmak (odluka plana 3). Traka se nikad ne vidi dok je footer na ekranu.
         - **R-P5:** pri mjerenju vremena do prikaza planera dopušta se 10 % šuma. Veći rast se prijavljuje.
         - **R-P6:** `queue.ts` smije primiti `AbortSignal`. To nije DOM, vrijeme, slučajnost ni I/O, pa je optimizer i dalje čist.
       - Commit STATUS-a `e65a443` na grani je BASE Taska 1.
       - **Svih 11 taskova je gotovo i svaki je prošao pregled** (7. 12. 2026.). Commitovi:
         1. Font B (`ab582b3`).
         2. Tablice u vlastitom okviru (`156f2ac`). Stranica je sada široka 390 px na svih 10 kategorija Libraryja i na `#/math`. Tablica oružja prije je bila široka 1.055 px.
         3. Picker kroz portal, s `inert` pozadinom i fokusom na imenovanom mjestu (`8c810e8`). U pravom pregledniku je provjereno da Escape i Remove vraćaju fokus na gumb, odnosno na naslov Rosaryja.
         4. Traka s Main DPS-om na mobitelu (`ba3b1b6`, ispravak `96194ca`).
         5. Error boundary i „Try again“ (`904b8a8`).
         6. Fokus, trajna područja stanja i najava rezultata (`0eba977`).
         7. Zahtjevi optimizera (`f92a44a`).
            - Odgoda weak spota je 250 ms.
            - Zahtjevi istog ključa dijele jedan posao, a zahtjev koji čeka može se otkazati.
            - Alpha modifikatori se sortiraju.
            - Budžet u testu je 30.000.
            - `isBetter` je zamijenjen s `gains`.
            - Torment JSON je isti do bajta.
         8. Podaci i biblioteke u zasebnim chunkovima (`d635859`).
            - Veličine chunkova: data 389 kB, vendor 261 kB, worker 154 kB bez podataka igre, a aplikacija 151 kB (prije 801 kB).
            - Vrijeme do prikaza planera uz 4× usporen CPU, medijan od 6 mjerenja: 606 ms prije i 577 ms poslije.
            - `GameDataSchema.parse` traje 2,8 ms, a uz 4× usporen CPU 11,3 ms. To je ispod granice od 100 ms, pa za kasnije ne ostaje ništa.
         9. Povijest preglednika, link i polje za kopiranje (`f30c9f7`). Slučaj F-l sada ima deterministički test i više nije parkiran.
         10. Brojevi, tekstovi i sitnice (`b0bb42a`, ispravak `02ad511`).
         11. Panel buildera prema mockupu A i ostaci 4b (`a51e2b7`).
       - **Odluke izvođenja** (uz R-P1 … R-P6 iz pre-flighta):
         - **R-T4-1:** test skrivanja trake prvo pokaže traku. Verzija iz plana prolazila je i za traku koja se nikad ne pokaže.
         - **R-T9-1:** Back ili Forward na `/planner` učitava prazan build i briše napomene samo ako build već nije prazan.
           - Pravilo postoji da ponovi Start over.
           - Iz faze 3 ostaje pravilo „link, Library, Back vraća build i traku“. Vrijedi i za nečitljiv link, čija je adresa `/planner`.
       - **Krugovi ispravaka:**
         - **Task 4:** test skrivanja nije mogao pasti.
         - **Task 10:** regexu u testu za `#/math` falila je obrnuta kosa crta. Popravljeni test otkrio je stvarne parove broja i jedinice iz podataka igre. Popravlja ih novi pomoćnik `keepUnits()`.
       - **Proces:** preview iz Taska 2 ostao je raditi na portu 5174.
         - Ugašen je po PID-u. Port 5173 nije diran.
         - Pravila za agente sada opisuju pouzdano gašenje previewa.
       - **Sitnice za trijažu u završnom pregledu** (puni popis je u ledgeru). Najvažnije su:
         - živa regija trake linka ima `display: contents`, pa je Safari možda ne najavi;
         - Apply ispušta upis adrese koji čeka, isto kao što je Start over radio prije Taska 9;
         - odluka R-T9-1 nema test;
         - error boundary kod prve greške vjerojatno dvaput zapiše „Page failed:“;
         - stranica Torments pokreće pretragu i dok weak spot čeka.
       - **Završni pregled cijele grane** (`b24460b..d2b500f`) na Fableu pokrenut je na vlasnikovu riječ („Može, pokreni Fable pregled“).
         - **Ocjena:** „With fixes“, uz 0 Critical, 3 Important i 9 Minor nalaza. Sve odluke (R-P1 … R-P6, R-T4-1 i R-T9-1) drže.
         - **I-1:** greška u engineu i dalje je davala praznu stranicu. Engine računa u `PlannerProvider`, a taj stoji iznad boundaryja za rute.
         - **I-2:** „Try again“ je na sva tri mjesta ispuštao fokus na `<body>`.
         - **I-3:** traka na mobitelu nije se mijenjala kad brojka u jednom koraku skoči ispod ekrana ili iznad njega.
         - **Trijaža odgođenih sitnica:**
           - prije spajanja moraju se riješiti čuvar workera, koji nije vidio JSON importe, i test za R-T9-1;
           - ostalo može čekati.
       - **Jedan val ispravaka na Opusu** (`d2b500f..e6c7fe2`, 10 commitova):
         - **Ispravci iz pregleda:**
           1. Vanjski boundary hvata greške iznad boundaryja za rute (`f12f634`).
           2. Nakon „Try again“ fokus ostaje na imenovanom mjestu, a gumb na Torments dobio je klasu (`5ad9845`).
           3. Traka koristi `rootMargin` (`49ed96f`). U pejzažu 844 × 390 stara verzija zapinjala je u oba smjera, a nova ne.
           4. Čuvar workera vidi JSON importe (`36952f2`).
           5. Test za R-T9-1 (`ea5816f`).
           6. Bočni razmak za notch (`bc7f92a`).
           7. `role="alert"` u obje poruke o grešci (`ff86409`).
           8. Neprelomivi razmak pisan je kao escape, a komentari su na engleskom (`0616841`).
           9. `scrollbar-gutter` dok je picker otvoren (`7f5193b`). Na 1366 px zaglavlje se više ne pomiče.
           10. Apply prvo zapiše promjenu koja čeka (`e6c7fe2`).
         - **Stanje nakon vala:**
           - prolazi 997 testova;
           - typecheck i build su čisti;
           - Torment JSON je isti do bajta, a engine je netaknut;
           - nijedan commit nema atribuciju.
         - **Napomene iz vala:**
           - Vanjski boundary vraća se po putanji, upitu i ključu adrese. Zalijepljen link i prvi unos imaju isti ključ, „default“.
           - Na ekranu višem od planera picker dodaje prazan prostor od 15 px.
           - Ostalo je još nekoliko doslovnih neprelomivih razmaka.
       - **Odgođene stavke** upisane su u „Za sljedeće faze“, pod „Stavke iz faze 5a koje nisu blokirale spajanje“.
       - **Nakon compacta vlasnik je rekao „Nastavi“ (8. 12. 2026.):**
         1. **Kratki pregled vala ispravaka** (Sonnet): svih 11 nalaza je riješeno, bez novih Critical ili Important grešaka.
            - Ključ vanjskog boundaryja prihvaćen je kao opravdan (R-F-2).
            - Tri sitnice idu u „Za sljedeće faze“ (R-F-3).
         2. **Završna provjera na `43be74d`:**
            - prolazi 997 testova u 74 datoteke, a typecheck i build su čisti;
            - chunkovi: data 388,9 kB, vendor 261,0 kB, aplikacija 154,2 kB i worker 154,3 kB. Nijedan nije veći od 500 kB, a worker nema podataka igre;
            - `data:torments` dvaput zaredom ne mijenja ništa u gitu. Najsporija pretraga traje 1.826 ms, a sve su ispod 2.000 ms;
            - `package.json` dobiva samo tri `@fontsource` paketa;
            - nijedan od 27 commitova nema atribuciju, a 94 promijenjene datoteke su UTF-8 bez CR;
            - nema storagea ni cookieja, a `text-dim` i prozirnost koriste samo ukrasi;
            - vrijeme do prikaza planera iz Taska 8 je 606 ms prije i 576,5 ms poslije.
            - **U pravom Edgeu** (Opus, 28 pokretanja, na 1366 × 768, 1400 px i 390 × 844) prošla je 20 od 21 točke. Među njima su:
              - tri koraka iz STATUS-a i traka s Main DPS-om;
              - `scrollWidth` 390 u 18 stanja;
              - prijedlog buildera na mobitelu, picker i „Try again“;
              - `#/b/garbage`, povijest i nijedan prazan frame pri otvaranju linka;
              - jedan zahtjev za „55“ i blokirani fontovi;
              - tablica tipkovnicom, notch kroz emulaciju, stablo pristupačnosti i Apply.
            - R14 pada samo zbog izgleda: prazni odlomci stanja dodaju 4 px razmaka (R-F-4).
            - Agent je pregledao 20 snimki, a Claude je sam pogledao četiri.
         3. **STATUS:** stavke 5a u „Za sljedeće faze“ označene su kao riješene. Dodani su odluke, odgođene stavke i iskustva faze 5a.
         4. **Spojeno u `main`** (8. 12. 2026., vlasnik: „1, spoji u main“).
            - `main` je pomaknut s `b24460b` na `d86b176` naredbom `git fetch . phase-5a-polish:main`, pa `git switch main`. Radno stablo se nije mijenjalo, pa dev server na portu 5173 ništa nije osjetio.
            - Na `main` prolazi 997 testova, a typecheck i build su čisti.
            - Grana je obrisana, a radna mapa ledgera također.
         5. **Faza 5b, Guide** (8. 12. 2026., vlasnik: „Krenimo s 5b, Guide. Kako smo i do sada sa agentima“):
            - **Odluke vlasnika:**
              - brzi početak, a ne potpuni priručnik („A, brzi početak“);
              - svaki korak ima izrez sa zlatnim brojevima i popis s istim brojevima ispod („B, izrez s brojevima“), prema mockupu `.superpowers/brainstorm/565-1796748881/content/guide-step-layout-v2.html`;
              - sadržaj: uvod, „Your first build in 5 steps“, Make it better, Share your build, Torments te Library and How it's calculated („Može, sadržaj štima, nastavi“);
              - izvedba s agentima, kao dosad.
            - **Dizajn je odobren** („Može, odobreno, nastavi“): [dizajn faze 5b](specs/2026-12-08-buildfire-phase-5b-guide-design.md).
              - Snimke nastaju naredbom `npm run guide:shots`, u dvije veličine, a položaji brojeva računaju se iz stranice.
              - Claudeove odluke su u dizajnu, §8.
              - Agent je dokument provjerio i postavio četiri pitanja. Claude ih je riješio u dokumentu.
            - **Plan 5b je napisan:** [plan faze 5b](plans/2026-12-08-buildfire-phase-5b-guide.md).
              - Ima 4 taska:
                1. stranica Guidea, tab i poveznica na praznom planeru;
                2. opis snimki i pomoćnici skripte;
                3. skripta `npm run guide:shots` i snimke;
                4. slike s brojevima u Guideu.
              - Plan ima i odluke plana (tablica snimki, popisi ispod slika, stanja, geometrija i redoslijed skripte) te Review Focus od 5 stavki.
              - **Prijedlog modela:** Opus za Task 3 i njegov pregled, Sonnet za ostale, a Fable za završni pregled.
            - **Vlasnik je odobrio plan** („Može, plan štima, nastavi“).
            - **Izvedba je počela** (8. 12. 2026.) na grani `phase-5b-guide`, odvojenoj od `main` na `210f9fe`, u istom checkoutu.
              - **Ledger:** `.superpowers/sdd/2026-12-08-buildfire-phase-5b-guide/progress.md`, izvan gita. Nakon compacta čita se prvi.
              - **Odluke iz pre-flighta:**
                - R-P1: traka s napomenama mjeri se po svom vidljivom okviru, jer njezina regija ima `display: contents`;
                - R-P2: brojevi u pickeru pokazuju na prvi predmet koji ima promjenu DPS-a, odnosno uvjete;
                - R-P3: ako alat ne prikazuje WebP, slike se pregledavaju kao PNG u scratchpadu.
              - **Gotovo i pregledano** (8. 12. 2026.):
                1. **Task 1** (`6f321d8`): stranica Guidea s tekstom, tab „Guide“ i poveznica „New here? Read the guide“ na praznom planeru.
                   - Pregled je čist.
                   - Claude je u pregledniku, emulacijom mobitela, provjerio dvije stvari koje se iz diffa ne vide: četiri taba stanu u jedan red na 390 i na 360 px („Guide“ završava na x = 295), a poveznica i „Start over“ stoje u istom retku.
                   - Prolazi 1004 testa.
                2. **Task 2** (`bb90b2e`): opis snimki (`manifest.ts`), geometrija izreza i provjere skripte (port, proračun, starija verzija, siguran zapis).
                   - Pregled je čist, a moduli se učitavaju pod `tsx`-om.
                   - Prolazi 1026 testova.
              - **Pauza na vlasnikovu riječ** („Pričekaj sad sa ostalim taskovima, mora ići compact…“). HEAD je `bb90b2e`, a stablo je čisto.
              - **Nastavak nakon compacta** (8. 12. 2026., „nastavi“):
                3. **Task 3** (`9ef67e3`, popravak `2568a2a`): skripta `npm run guide:shots`, 21 snimka i `shots.json`. Snimke ukupno imaju 813.546 B, a najveća 105.708 B.
                   - U prvom krugu brojevi su prekrivali tekst. Claude je odredio pravila R-T3-1..5:
                     - broj ne prekriva tekst ni znakove i stoji uz sadržaj;
                     - svaka dva broja razmaknuta su barem 36 px, a to provjerava skripta;
                     - dodana su sidra „after“ i „before“ te mjerenje teksta.
                   - Pregled (Opus) je čist. Odgođene sitnice su u ledgeru. Na primjer, broj 2 u builderu pokazuje na „Backup DPS“ umjesto na prvi slot, a broj 3 stoji između Apply i Cancel.
                   - Prolazi 1035 testova.
                4. **Task 4** (`0b80bb1`, popravak `27f29c0`): `GuideFigure` crta snimke s brojevima i popisom ispod, na stranici Guidea.
                   - Odluka R-T4-1: broj ima 28 px kad je slika u punoj veličini, a smanjuje se sa slikom, na primjer na prozorima od 901 do 1130 px.
                   - Popravak C-T4-1: snimke imaju okvir kao u mockupu B. Claudeova uputa „bez obruba“ bila je pogrešna.
                   - Pregled (Sonnet) je čist, a popravak je potvrđen.
                   - U pravom pregledniku brojevi stoje na mjestu, do 0,02 px, na 1366, 1000 i 390 px.
                   - Prolazi 1042 testa.
              - **Vlasnik je unaprijed odobrio spajanje** (8. 12. 2026., „Da spoji u main“, pa „Dobro, nastavi“).
                - Claude spaja bez ponovnog pitanja kad prođu završni pregled, val ispravaka, završna provjera i testovi na spojenom stanju.
                - Ako nešto ne prođe ili iskrsne odluka koja je vlasnikova, Claude staje i pita.
              - **Završni pregled (Fable): „spojiti uz ispravke“.** Kritičnih nalaza nije bilo. Važna su bila tri:
                - I-1: skripta nije stajala kad oružje iz primjera nestane (dizajn §6.8);
                - I-2: broj 2 u builderu pokazivao je na „Backup DPS“, a ne na slot;
                - I-3: brojevi na spoju dviju kontrola (builder 3, Gnosis 1).
              - **Jedan val ispravaka** (`1779a31`, dopuna `dd6229a`):
                - `startLinkProblems` zaustavi skriptu, a test javi ako primjer više ne postoji u podacima;
                - novi ciljevi za builder 2 i 3, Gnosis 1 (iza zadnje razine, VII) i Library 1 (iza trake kategorija);
                - Ctrl+C uredno gasi Edge;
                - port se ponovno provjerava prije previewa;
                - obećanja u CDP klijentu ne mogu ostati neuhvaćena;
                - README opisuje pregled brojeva i `GUIDE_OLD_VERSION`;
                - popis ispod slike ima `role="list"`.
                - Slike su ostale bajt za bajtom iste. Ponovni pregled (Sonnet) potvrdio je svih 8 nalaza.
              - **Završna provjera** (8. 12. 2026., na `dd6229a`):
                - **Testovi i build:** prolaze 1044 testa u 80 datoteka, a typecheck i build su čisti. Najveći chunk ima 388,89 kB.
                - **Slike:** 21 slika, ukupno 813.546 B, najveća 105.708 B.
                - **`package.json`:** dodan je samo redak `guide:shots`, uz zarez na retku iznad.
                - **Pravi Edge, `#/guide` na 1366 × 768, 1000 × 800 i 390 × 844 (mobilno):**
                  - `scrollWidth` je jednak širini;
                  - svih 11 slika se učita;
                  - svaki broj je najviše 0,015 px od svoje točke;
                  - promjer brojeva prati R-T4-1: share i library na 1000 imaju 19,2 i 19,6 px, a slike na mobitelu 23,4–28 px;
                  - svaka slika ima okvir, a svaki popis `role="list"`.
                - **Zaglavlje:** četiri taba stoje u jednom redu na 390 i 360 px, a `scrollWidth` je jednak širini.
                - **Poveznica „New here? Read the guide“:**
                  - stoji u retku sa „Start over“ na praznom planeru, na 1366 i na 390 px;
                  - nestaje nakon odabira Main oružja (Tribunal);
                  - vidi se na `#/b/garbage`.
                - **Konzola:** jedina greška je 404 za `/favicon.ico`. Ona je stara, jer aplikacija nema favicon, i zapisana je za 5c.
                - **Commitovi:** svi su od autora „Buildfire dev“, bez Co-Authored-By. Promijenjene tekstualne datoteke su UTF-8 bez CR.
                - Claude je pogledao snimke Guidea za builder, Gnosis, Library i share.
                - Preview na 5174 ugašen je po PID-u, a 5173 vlasnika nije diran.
              - **Spojeno u `main`** (8. 12. 2026., uz vlasnikovo unaprijed dano odobrenje).
                - `main` je pomaknut s `210f9fe` na `17a3777`: `git fetch . phase-5b-guide:main`, pa `git switch main`.
                - Radno stablo se nije mijenjalo, pa dev server na 5173 ništa nije osjetio.
                - Na `main` prolazi 1044 testa, a typecheck je čist.
                - Grana `phase-5b-guide` i radna mapa ledgera su obrisane. Zapis su sada ovaj STATUS i git povijest.
         6. **Faza 5c, objava** (brainstorm 8. 12. 2026., vlasnik: „Krenimo s 5c, objava“):
            - **Nalazi iz pregleda projekta:**
              - Besplatni GitHub Pages radi samo s javnim repozitorijem. Za privatni treba plaćeni GitHub Pro.
              - Privatnih podataka nema nigdje.
                - Svih 220 commitova ima autora i committera „Buildfire dev <buildfire-dev@localhost>“.
                - Vlasnikovog imena, e-maila ni korisničkog imena nema ni u datotekama ni u povijesti.
                - `data-raw/` i `.superpowers/` nisu u gitu, a testni podaci u `scripts/data/game/fixtures` su izmišljeni.
              - Footer već kaže „Fan-made, not affiliated with The Astronauts.“, a `src/data/LICENSE-DATA.md` navodi CC BY-SA 4.0 za podatke s wikija.
              - Prepisivanje autora promijenilo bi ID svih 220 commitova, a STATUS i planovi ih navode na stotine.
              - `gh` nije instaliran, pa prazan repozitorij na GitHubu otvara vlasnik.
            - **Odluka vlasnika: B, čist početak.**
              - Javni repozitorij počinje jednim početnim commitom s tadašnjim stanjem. Autor je Bam2bus, s GitHubovom noreply adresom.
              - `.claude/skills` (80 kopija skillova) se ne objavljuje.
              - Bilješke `docs/superpowers` objavljuju se, jer ne sadrže ništa osobno.
              - Stara povijest (220+ commitova) ostaje samo lokalno, kao arhivska grana koja se ne pusha.
              - Ništa se ne prepisuje, a ID-evi u bilješkama i dalje vrijede lokalno.
            - **ALI ne sada.** Do 1.0 Buildfire koristi samo vlasnik, lokalno (dev server na `http://localhost:5173`).
            - **Redoslijed nakon izlaska 1.0** („kada izađe 1.0 onda ćemo publicirati kada doradimo za 1.0“):
              1. Vlasnik izveze datoteke igre 1.0 (FModel, `docs/game-data-guide.md`). Claude osvježi podatke i pokaže što se promijenilo.
              2. Vlasnik odigra testove G1–G23 u 1.0, a Claude ispravi ono što testovi pokažu. To je dorada za 1.0, sa svojim dizajnom i planom.
              3. `GUIDE_OLD_VERSION` postaje `"0.9.6"`, pa se pokrene `npm run guide:shots`.
              4. 5c, prema odluci B:
                 - Claude predlaže dvije ili tri licence za kod, s preporukom;
                 - potvrđuju se točna noreply adresa i ime repozitorija;
                 - deploy ide preko GitHub Actions s testovima, a push tek na vlasnikovu riječ;
                 - tu su i stavke „Za 5c“ iz „Za sljedeće faze“: favicon, ručna provjera u Firefoxu i Safariju te možda gumb Close u pickeru.
            - Ako 1.0 kasni do sredine siječnja 2027., testovi G1–G23 igraju se na 0.9.6 (vlasnikova odluka od 8. 12. 2026.).
            - **Datum izlaska 1.0 je 27. 2. 2027.** (vlasnik, 11. 12. 2026.), dakle poslije sredine siječnja. Po tom uvjetu testovi G1–G23 idu na 0.9.6.
            - **Vlasnik igra testove G1–G23 na 0.9.6** (11. 12. 2026.: „Da, odraditi ću testove“).
              - Upute su u `docs/game-data-guide.md`, Dio 2. Rezultati idu u `data-raw/game/0.9.6/tests.csv`; datoteku piše vlasnik, a Claude je samo čita.
              - Kad vlasnik javi da je gotovo, Claude preračuna očekivanja za vlasnikove razine atributa i usporedi ih s izmjerenim.
              - Pretpostavke koje se potvrde mijenjaju oznaku s „assumed“ na „measured“. Gdje igra odstupa, Claude predlaže ispravak kao malu fazu, s dizajnom i planom.
              - Nakon izvoza za 1.0 Claude kaže koje testove treba ponoviti.
            - **Prvi rezultati (11. 12. 2026.):** popunjeno je 115 od 120 redaka u `data-raw/game/0.9.6/testovi-0.9.6.xlsx`.
              - Lik: Gnosis VI; Flesh 35, Blood 33, Mind 25, Witchery 39, Arsenal 45, Faith 40.
              - Testovi su rađeni bez beadova, osim gdje redak navodi bead. Mysterium je onaj koji vlasnik stvarno ima i koji se ne može mijenjati, na primjer Midas M2.
              - Analiza je usporedila svaki redak s engineom za te uvjete: 59 je potvrđeno, 4 su greške enginea, 16 je nejasno, a 39 nije odrađeno.
                - Puni izvještaj, s dopunom za Midasov reload: `.superpowers/game-data/0.9.6/ingame-analysis-2026-12-11.md`, izvan gita.
                - Vlasnikovi odgovori: atributi u G4 stvarno su mijenjani; „običan“ znači Husk ili Assassin, a Oracle je gađao glavu; drugih Arcana nije bilo; vrijeme je mjereno štopericom.
            - **Faza ispravaka enginea** (vlasnik: „Može krenuti“, pa „Pokriva“):
              - Dokumenti: [dizajn](specs/2026-12-11-buildfire-engine-fixes-from-ingame-tests-design.md) i [plan](plans/2026-12-11-buildfire-engine-fixes-from-ingame-tests.md), 4 taska. Izvedba je Subagent-driven, na grani `engine-fixes-ingame`.
              - Task 1 (`0f22708`, `ede30c2`): bonusi PostAdd se množe (G5: 224 → 336 → 370). Stranica „How it's calculated“ to sada i piše.
              - Task 2 (`d88966c`, `186bf96`): Decay ima 4 ticka u sekundi (G10), a Elite + Ascended ×4 zdravlja (G8, uz računicu za All-Seeing Eye M1).
                - Torment buildovi su ponovno izračunati. Liste II, IV, V, VI, VII i VIII su se promijenile, a Koschei je ispao iz nekoliko top 3 lista.
                - Najbolja zamjena za heavy spell u testnom buildu je sada Iron Cross, a ne Miasma.
              - Task 3 (`4b5b3e2`): bonus All-Seeing Eyea na M1 vrijedi ×1,333 kroz ubojstvo. Oznaku „measured“ dobilo je osam pretpostavki (A-CRIT, A-BLESSED, A-ATTR-INPUT, A-FALLOFF, A-ADS-RANGE, A-ROF, A-PELLETS i A-MAXAMMO), uz A-STACK, A-DECAY-TICK i A-VARIANT.
              - Task 4 (`0b09e48`, `fc7b842`):
                - skripta `guide:shots` sada podnosi to što Edge 158 posao preda novom procesu;
                - na kraju gasi po PID-u samo Edge procese sa svojim privremenim profilom;
                - Guide je ponovno snimljen, sa 7 promijenjenih slika i brojevima na istim mjestima.
              - Svaki task je prošao pregled, a Taskovi 1, 2 i 4 imali su po jedan krug ispravaka. Prolazi 1050 testova, a typecheck i build su čisti.
              - **Završni pregled cijele grane (Fable):** „spremno uz ispravke“, bez kritičnih nalaza. Motor odgovara mjerenjima i nigdje nije ostalo staro zbrajanje.
                - Važno: A-STACK je tvrdio „measured“ za više nego što je izmjereno. G5 je izmjerio samo Freeze s Anti-Elementom; na Freeze × Stun, Cleansing Fire i Blindfire pravilo je samo prošireno i čeka ponovni test T12.
                - Claude je našao još jedno: formula statusa na `#/math` još je zbrajala Freeze i Stun.
                - Jedan val ispravaka (`adfd991`): oba važna nalaza; A-ROF dobiva brojke iz G16; A-VARIANT objašnjava 8–9 pogodaka; A-FALLOFF i A-ADS-RANGE navode otvorene retke iz G2 (ponovni test T2); „is assumed“ postaje „was assumed“; komentar o neovisnosti Freezea i Anti-Elementa u `hit.ts`; skripta `guide:shots` dobiva vremensko ograničenje i upozorenja pri gašenju. Ponovni pregled potvrdio je svih devet ispravaka.
                - Brojke motora se nisu mijenjale, pa ni Torment buildovi ni slike u Guideu.
              - **Završna provjera** (HEAD `adfd991`):
                - 1050 testova, typecheck i build su čisti; najveći chunk ima 390,46 kB.
                - Nijedan commit nema Co-Authored-By; sve datoteke su UTF-8 bez CR.
                - U pravom pregledniku `#/math` pokazuje „measured“ za svih 11 pretpostavki, ×3 za Freeze i Stun, pomnoženu formulu statusa, 4 ticka u sekundi i četverostruko zdravlje. Brojevi u Guideu su na mjestu na 1366, 1000 i 390 px.
                - Jedno od tri dodatna pokretanja testova imalo je 4 prekoračenja vremena u datotekama koje grana ne dira, dok je računalo bilo opterećeno (51 s umjesto 21 s). Mirno ponovljeno pokretanje prošlo je čisto.
              - **Spojeno u `main`** (11. 12. 2026., uz vlasnikovo unaprijed dano odobrenje): fast-forward s `85ddab5` na `2c8cd19`. Na `main` prolazi 1050 testova. Grana `engine-fixes-ingame` i radni prostor faze su obrisani.
              - **Odluke koje je Claude donio tijekom faze** (ako je neka kriva, to je cijena):
                - R-P1: test za Critical Burn daje oba pogotka bonus elemental 0,1, inače bi prolazio i na starom kodu. Cijena: jedna vrijednost u testu.
                - Taskovi 2 i 3 provjeravali su i stranicu Math, jer ju je plan izostavio za C1. Cijena: propust bi se našao tek u pregledu.
                - Task 4 je uz ponovno snimanje popravio i skriptu `guide:shots` (Edge 158). Plan je za takav slučaj tražio samo javljanje. Cijena: vratiti jednu pomoćnu funkciju i korak gašenja.
                - Redak „Očekivano“ za G8 u vodiču ostaje kakav jest (točan, ali nespretan). Cijena: preurediti jedan redak.
                - Naredba PowerShella u skripti nema vlastiti test (pregled ju je pokrenuo i radi). Cijena: buduća greška u navodnicima vidjela bi se tek pri snimanju.
                - Četiri prekoračenja vremena u testovima pripisana su opterećenju računala. Cijena: ako je test stvarno nestabilan, pojavit će se opet.
            - **Ponovni testovi T1–T13** su na novom listu „Ponovni testovi“ u `data-raw/game/0.9.6/testovi-0.9.6.xlsx` (11. 12. 2026.), jedan redak po mjerenju, s očekivanjima Buildfirea.
              - Mysterium je upisan prema vlasnikovim upisima (Midas II, Hangfire I, All-Seeing Eye I, Oracle 0, Judgment II, Psychopomp I). Za Nemesis, Echo i Tempest stoji 0; ako je vlasnikov drukčiji, prepiše ga, a Claude preračuna očekivanje.
              - Ostali listovi su ostali netaknuti (provjereno ćeliju po ćeliju), a kopija prije izmjene je u scratchpadu.
              - **Gdje se testira** (vlasnik, 11. 12. 2026.): u runu se neprijatelji miču i sve je kaotično, pa se udaljenost ne može izmjeriti, a igra je nigdje ne pokazuje. U testing groundu mogu se prizvati 3 neprijatelja koji stoje na mjestu i primaju statuse.
                - List ima stupac „Gdje“: T3–T8, T10 i T13 idu u testing ground, T11 bilo gdje, a T1 (kao G8) i neobavezni T12 u run.
                - **T2 (domet) i T9 (kazna za domet u Tormentu III i IV) su preskočeni**, jer traže točnu udaljenost. A-FALLOFF, A-ADS-RANGE i A-T-RANGE ostaju kakvi jesu. Retci G2 „8 na 17 m“ i „1 na 30 m“ vjerojatno su greška u procjeni udaljenosti: Buildfire daje 8 na oko 18,7 m.
              - **Prvi rezultati ponovnih testova** (11. 12. 2026., testing ground; detalji u izvještaju analize, odjeljak „Re-tests T1–T13“):
                - Potvrđeno: brzina paljbe All-Seeing Eyea (4,04 s prema 4,00), automatski i ručni reload, trajanje Decaya na Major neprijatelju i s beadom (13,5 i 16,7 s prema 13,6 i 17,0), Shock (drugi susjed dobije pola), Tempest (najviše ×2), Midas mora završiti animaciju reloada.
                - Hangfire: prvi test je imao grešku (6 metaka, pa je u 10 pucnjeva bio i reload; isto i G13). Ponovljen sa 6 pucnjeva: 2,58, 2,51 i 2,45 s, dakle najviše 0,49 s po pucnju. Sumnja na 0,55 s otpada; Buildfireovih 0,45 s uz kašnjenje klika odgovara.
                - Otvoreno, bez promjene motora: shell reload puca 5–7 % prije kraja animacije; Midasov reload je 8–12 % brži od linearnog pravila za Handling, ali druga oružja to ne potvrđuju.
                - **Oznake prema ponovnim testovima** (vlasnik: „Napravi izmjenu“): na grani `measured-labels-retests` (`105647b`, `147a830`).
                  - A-DURATION, A-RAMP i A-RELOAD su „measured“, a svaka točno kaže što je izmjereno (A-DURATION samo Major i Elemental Duration I, A-RAMP samo granicu ×2, A-RELOAD na All-Seeing Eyeu i Midasu).
                  - A-TIER-INDEX, A-SHELL i A-HANDLING ostaju „assumed“, s napomenama i brojkama; A-ROF dobiva rezultat iz testing grounda (4,04 s).
                  - Brojke motora, Torment buildovi i slike u Guideu se ne mijenjaju. Pregled je našao 4 važne i 3 sitne nepreciznosti u tekstu; sve su ispravljene i ponovno pregledane. Prolazi 1051 test, typecheck i build su čisti.
                  - **Spojeno u `main`** (11. 12. 2026., vlasnik: „Spoji u main“): fast-forward s `8499a05` na `397edde`; na `main` prolazi 1051 test. Grana je obrisana.
                - **Midasov reload, ponovno** (vlasnik, 11. 12. 2026.): s okidačem držanim kroz reload, od početka reloada do prvog novog metka izmjereno je 2,64, 2,71 i 2,55 s, a Buildfire računa 2,55 s. Buildfire je dakle u pravu. Puška puca oko 0,3 s nakon što animacija izgleda gotova, pa su raniji „8–12 % brže“ bili mjereni do vidljivog kraja animacije.
                  - Napomena u A-HANDLING (iz `147a830`) bila je kriva. Ispravljena je (vlasnik: „Da zapiši“): A-HANDLING je sada „measured“, a napomena navodi mjerenje s držanim okidačem i kaže da je ovako mjeren samo Midas. Pregledano i spojeno u `main` (`29db4ce`, `1271c36`); prolazi 1051 test.
                  - Ekran statova pokazuje opće vrijednosti Weapon Handlinga (equip i nišanjenje −36,2 %, reload −33,8 %), ne reload pojedinog oružja.
                - **Nestabilan test (za doradu za 1.0):** testovi fokusa u `src/features/planner/builder/Builder.test.tsx` povremeno padnu kad se pokreće cijeli skup, i to i bez opterećenja računala (jednom u normalnom pokretanju od 22,6 s). Sami prolaze 5 od 5 puta. Ranija odluka da je to opterećenje bila je dakle samo djelomično točna.
              - Teme su zdravlje po Gnosisu, Weapon Range, Hangfire M1, ručni reload, pucanje na zadnjem metku, trajanje Decaya, Shock, Tempest i G6 bez Huska.
              - Za Midas: reload na pravim atributima (T10) i pucanje čim brojač pokaže 60 (T13).
            - **Wailing Tower, poredak corrupted arcana** (vlasnik, 12. 12. 2026.: „Trebalo bi dodati tips za wailing tower, kako counterati corruption najbitnije“):
              - Izbori vlasnika: pristup B (poredak svih 24 za build iz planera, s oznakom Taken), vlastiti tab Tower, upotreba usred igre preko drugog ekrana ili ALT+TAB; ocjene: stamina teška, No Retreat srednja, zdravlje blaga.
              - Dizajn: [specs/2026-12-12-buildfire-wailing-tower-corruption-design.md](specs/2026-12-12-buildfire-wailing-tower-corruption-design.md) (`8152b79`), provjera graditelja bez otvorenih pitanja. Vlasnik je odobrio („Može“).
              - Plan: [plans/2026-12-12-buildfire-wailing-tower-corruption.md](plans/2026-12-12-buildfire-wailing-tower-corruption.md) (`97789ba`), 4 taska: motor (Dulled Witchcraft, ponovljene corrupted arcane, A-CORRUPT-STACK), poredak, stranica s oznakama Taken, tab i `#/math`. Odstupanja: koriste se postojeći podaci (`arcana.json`, `effects.json`) i imena s wikija. Vlasnik je odobrio plan (12. 12. 2026.: „Odgovara plan, zapiši ide compact“).
              - **Izvedba** (vlasnik: „Preko agenta radimo“, pa „Nastavi“ nakon compacta): Subagent-driven na grani `wailing-tower` (od `main` na `01b91bf`), ledger u `.superpowers/sdd/2026-12-12-buildfire-wailing-tower-corruption/`.
                - Svi 4 taska su gotovi i pregledani (13. 12. 2026.): `5a3c4ba` motor, `6f62c01` poredak, `49d0ff3` stranica, `d827760` tab i `#/math`, `015cac7` popravak izgleda.
                - Provjera u stvarnom pregledniku našla je da na 1366 × 768 stane samo skupina Free. Nakon jednog kruga popravka (dva stupca od 1100 px, niži retci) stane cijeli popis od 24 retka. Zaglavlje s pet tabova stane na 390 i 360 px (na 360 px ostaju 2 px).
                - Odluka kontrolera: osvježavanje stranice na tabu Tower isprazni planer, jer planer drži build samo u memoriji i u linku `#/b/…`. Oznake Taken ostaju. Vlasniku se na kraju nudi popravak.
                - Prolaze testovi, typecheck i build (najveći chunk 393,31 kB), `torment-builds.json` je nepromijenjen, a Co-Authored-By nema.
                - Završni pregled (Fable): spremno uz ispravke. Jedan val ispravaka (`8d9438c`): Mild se više ne daje kletvi na slot koji je arcana već utišala; kletva na ulogu koju su izbrisale samo složene kopije je barem Mild s napomenom „Assumes repeated copies add up.“; „No DPS effect“ umjesto proturječnog teksta; Take onemogućen na 7; veći gumbi na mobitelu.
                - Vlasnikove odluke (13. 12. 2026.), u `187d95d`: Tower pamti zadnji build i vraća ga nakon osvježavanja („Neka zapamti do drugog runna“); Depleted Demonic je Moderate („Stavi ga u moderate“); uzeta arcana ostaje na svom mjestu i pokazuje „Another copy:“ s razinom još jedne kopije (izabrao „Ostaje na mjestu“). Dizajn je ažuriran (`0854411`).
                - Završna provjera na `0854411`: 1090 testova, typecheck i build čisti, `torment-builds.json` nepromijenjen, Co-Authored-By nema; preglednik: cijeli popis stane na 1366 × 768, zaglavlje na 390 i 360 px, osvježavanje vraća build i oznake.
                - **Spojeno u `main`** (13. 12. 2026., vlasnik: „Spoji u main“): fast-forward s `01b91bf` na `30e1d11`; na `main` prolazi 1090 testova (dvaput zaredom). Grana i SDD radni prostor su obrisani.
                - **Povremeni pad testova (za doradu za 1.0), uzrok nepoznat:** Vitest ponekad u naletima padne u svakoj datoteci, čak i kad se pokreće samo jedna, s „Vitest failed to find the current suite“ u `src/test/setup.ts:5` (`afterEach(cleanup)`). Prolaz tada traje oko 7 s, od čega je 99 % „environment“. Nalet potraje nekoliko pokretanja i sam prestane, a isti kod zatim prolazi (1090 testova).
                  - Provjereno (13. 12. 2026.): nema drugog Node procesa ni dev servera; postoji samo jedan Vitest (5.1.2); sama promjena `vite.config.ts` pad ne izaziva.
                  - Predmemorija modula (`fsModuleCache`) **nije** uzrok. S `fsModuleCache: false` u configu (config ima prednost) testovi su pali isto, pa se postavka nije dodala. Raniji dojam da `VITEST_FS_MODULE_CACHE=false` pomaže bio je slučajnost.
                  - Do tada: kad se pad pojavi, testove ponoviti. Za dublju istragu ispis s `DEBUG=vitest:*` uhvatiti baš za vrijeme naleta.
            - **Stil igre u buildovima** (vlasnik, 13. 12. 2026.: „To bi trebali napraviti“; ideja iz 8. 12. 2026.):
              - Istraživanje (tri agenta na modelu haiku, wiki, datoteke igre): na internetu gotovo ničega, Reddit alatima nedostupan, Steam iza upozorenja za odrasle. Datoteke igre: Oracle i Hailstorm troše 30 stamine po pucnju i 5 dok nišaniš; Long i Short Range Bead uklanjaju trošak; Ailment Immunity poništava modifikatore IV, V i VIII; Hangfireova eksplozija nije u izračunu.
              - Vlasnikove odluke: pristup A (stil kao pravila, unutar njih najbolji rezultat); Torments uvijek slijedi prolaznost, bez „Any“ („Any može biti najgori build za određeni torment“); tablica zadanih stilova po Tormentu („Odgovara tablica“).
              - Dizajn: [specs/2026-12-13-buildfire-playstyles-design.md](specs/2026-12-13-buildfire-playstyles-design.md) (`bdc8026`, dopune `f75fa25`). Provjera graditelja nije trebala vlasnika; devet rubnih slučajeva riješio je Claude (§5.7). Vlasnik je odobrio dizajn („Odobravam dizajn, napiši plan“).
              - Plan prvog dijela: [plans/2026-12-13-buildfire-playstyles.md](plans/2026-12-13-buildfire-playstyles.md) (`09a210a`), 7 taskova: podaci o stamini, pravila stila, Torment pretraga i spremljeni buildovi, stranica Torments, builder (logika), builder (sučelje), `#/math`. Drugi dio (Hangfireova eksplozija) dobiva vlastiti plan.
              - **Izvedba:** preko agenata, Subagent-driven (vlasnik, 13. 12. 2026.: „Preko agenta radimo, zapiši u memoriju ide compact“). Pokrenuta 13. 12. 2026. na vlasnikov „Nastavi“, na grani `playstyles` (od `main` `b108209`). Ledger: `.superpowers/sdd/2026-12-13-buildfire-playstyles/progress.md`.
                - Provjera plana prije Taska 1 našla je dvije greške u planu, ispravljene u `bcb0068`:
                  - tekst pretpostavke A-STYLE-RANGE tvrdio je da Echo ima punu štetu do 7 m, a motor daje Echu 9 m (Judgmentu i Tribunalu 7 m);
                  - Task 3 nije mogao proći testove bez najmanjeg dijela stranice Torments.
                - Svih 7 taskova je gotovo (`5cf03af` do `6ff135c`), svaki s vlastitim pregledom. Taskovi 2, 3 i 5 trebali su po jedan krug popravaka.
                - Spremljeni buildovi za Torment IV (crowd): Fatum, Rotweaver i Midas, svi s Dynamo Ringom i Dash Stamina Beadom. Prije su bili Oracle, Hailstorm i Basilisk. Hangfire i Nemesis ne ulaze u prva tri, jer Hangfireova eksplozija još nije u izračunu (drugi dio).
                - Provjere na `6ff135c`: 1139 testova prolazi; tsc i build su čisti (najveći chunk 396,95 kB); `torment-builds.json` se pri buildu ne mijenja. Preglednik (1366, 390 i 360 px): prekidači ne prelijevaju, nema grešaka u konzoli, Apply u builderu upisuje 12 m.
                - **Završni pregled (Fable): spremno uz popravke.** Tri bitna nalaza, svi u prijedlogu buildera: redak stila navodio je beadove koje build nema (kad atributi ne dopuštaju); napomene su nestajale kad je build „već najbolji“; „No stamina cost“ za bead koji igrač ne može nositi. Popravljeno u jednom valu (`a4c78b1`, `cb4606a`, `4ba58b3`, `7cf1a1e`), zajedno sa sažetkom „Main DPS at 12 m, now …“, rečenicom na `#/math` da builder ne mijenja igračeva oružja i dva testa. Uži pregled popravaka: sve riješeno.
                - Provjere na `7cf1a1e`: 1150 testova; tsc i build čisti (396,95 kB); `torment-builds.json` se pri buildu ne mijenja; 16 commitova, svi „Buildfire dev“, bez Co-Authored-By. Preglednik: prijedlog pokazuje samo postavljene beadove, napomene odmah ispod retka stila, i ostaju kad je build „već najbolji“.
                - **Claudeove odluke tijekom izvedbe** (vlasnik ih može ispraviti; sve su u planu ili u commitima):
                  - tekst pretpostavke A-STYLE-RANGE: „7 m is the shortest full-damage range of a close-range weapon (Judgment and Tribunal, hip fire)“ (umjesto netočnog „Echo's“);
                  - Hit and run prima pokretljivost „medium“, „high“ i „very high“ (dizajn: „medium ili veća“);
                  - kartica s Backupom shotgunom navodi i Short Range Bead (formula stila);
                  - builder: bead kojem ne ostane mjesto na krunici dobiva napomenu; igračev vlastiti bead ostaje na popisu, a bead stila se izostavlja; zahtjevi vrijede kao ispunjeni uz „ignore attributes“;
                  - prijedlog buildera: redak „Distance“ kad stil postavi udaljenost; „prije“ i „poslije“ mjere se na istoj udaljenosti; „Kept“ navodi samo ono što ostaje; redak stila i stamina koriste samo postavljene beadove;
                  - `#/math`: dvije dodatne rečenice o builderu sa stilom i točka u „Best builds“.
              - **Spojeno u `main`** (vlasnik, 13. 12. 2026.: „Spoji u main“): fast-forward `b108209` → `99041d4`, grana `playstyles` obrisana. Na spojenom `main`: 1150 testova, tsc čist. Ništa nije pushano; `main` je 17 commitova ispred `origin/main` (`origin/main` je dobio push u 11:35 i 12:13, ne od Claudea).
              - **Drugi dio: Hangfireova eksplozija** (vlasnik, 13. 12. 2026.: „Nastavi s drugim dijelom, Hangfire“).
                - **Istraživanje datoteka igre (gotovo):** izvještaj `.superpowers/game-data/0.9.6/hangfire-report.md` (lokalno, nije u gitu).
                  - Eksplozija nosi fiksnih 30 po metku od Mysteriuma I (`PerkAbilityData.json`, `Perk.HC.Heavy.ExplosionDamage`); na Mysteriumu 0 je 0. Ne ovisi o šteti pogotka (38).
                  - Krivulja `HC_Heavy_PureDamagePerBulletScalingCurve` smanjuje eksplozije u istoj meti: 1,0 · 1,0 · 0,7 · 0,5 · 0,3 · 0,3, pa 6 metaka u jednu metu daje 114.
                  - M2: svaka eksplozija ×(1 + 0,25 × (broj meta s metkom − 1)). M3: eksplozije su Fire i dodaju 50 build-upa.
                  - Eksplozije počinju 0,31 s u animaciji reloada, jedna za drugom svakih 0,12 s, pa ne produljuju reload. Puna šteta do 1,5 m, do 4,5 m pada na ×0,1.
                  - Otvoreno: dižu li bonusi builda tih 30; ima li crit; Burn nakon 1. ili 2. eksplozije.
                - **Test u igri:** novi list „Hangfire“ u `data-raw/game/0.9.6/testovi-0.9.6.xlsx`, testovi H1–H5 (osnovna šteta i krivulja, više meta za M2, crit, bonus builda, Burn na M3). Rezerva prije upisa je u scratchpadu sesije.
                - **Rezultati testa** (vlasnik, 13. 12. 2026.): 30 po metku potvrđeno; Mysterium 0 bez štete; bez crita i weak spota; Blessed Aim i Blessed Hits ne mijenjaju eksploziju; smrzavanje ×1,5 vrijedi; M2 ×1,25 (dvije mete) i ×1,5 (tri) potvrđeno, metci u zidu se ne broje; Burn na M3 kreće nakon prve eksplozije.
                  - Razlika: u istoj meti igra daje 30, 30, 18, 12 (faktori 1,0 · 1,0 · 0,6 · 0,4), a datoteka 0,7 i 0,5. To je ista krivulja očitana pola koraka kasnije od trećeg metka; peti i šesti metak bi tako bili 0,3 (pretpostavka, jer meta prije umre).
                  - Prikaz zaokružuje prema dolje (37,5 → 37).
                - **Vlasnikova odluka** (13. 12. 2026.): meta „crowd“ dijeli spremnik na 3 mete po 2 metka (×1,5 od Mysteriuma II); boss je jedna meta.
                - Dodatak dizajnu §5.8.1 (`2be34d6`) i plan [plans/2026-12-13-buildfire-hangfire-explosion.md](plans/2026-12-13-buildfire-hangfire-explosion.md) (`397ff8b`), 4 taska: brojevi iz datoteka igre, šteta po spremniku, eksplozije u rezultatu (s pretpostavkama i spremljenim buildovima), prikaz i `#/math`.
                - **Izvedba** (vlasnik, 13. 12. 2026.: „Odobravam plan, radimo preko agenata“): grana `hangfire-explosion` od `main` `6be4813`; implementeri i pregledi preko agenata.
                  - Task 1 (`a7db8bc`, `208a800`): tri vrijednosti iz datoteka igre u `values.json`. Prvi ključ krivulje ima ponderirane tangente, koje izvoz odbija; zato unos u manifestu dobiva izričitu dozvolu (`ignoreTangentWeights`), a zaštita za sve ostale krivulje ostaje.
                  - Task 2 (`515e3b7`): `src/engine/explosion.ts` (šteta eksplozija po spremniku) i `WeaponStats.lodgedExplosion`.
                  - Task 3 (`8fa9114`): `explosionDps` u trajnom DPS-u i šteti po punoj municiji, pretpostavke A-HANGFIRE i A-HANGFIRE-TAIL, ponovno izračunati spremljeni buildovi.
                    - Torment IV (crowd i boss): Mainovi su sada Fatum, Hangfire i Rotweaver (prije Fatum, Rotweaver i Midas).
                    - Hangfire je i Backup u Boss buildovima: IV #1 i #3, V #1, VI #1 i VIII #1. Torment I, II, III i VII su nepromijenjeni.
                  - Task 4 (`bc994a1`): redak „Slug explosions“ u rezultatima, rečenica „zašto“, nova napomena u `effects.json` i odlomak na `#/math`.
                  - Provjera: 1173 testa, tsc čist, build prolazi (najveći chunk 399 kB).
                    - Preglednik (vlastiti preview na 5174): Hangfire M2 na Crowdu ima +43,2 od eksplozija (Main DPS 81,1, a na M0 36,2), na Bossu +17,3.
                    - Torment IV bez računanja: Fatum 204, Hangfire 174 (eksplozije 51 % DPS-a), Rotweaver 144. Konzola bez grešaka.
                  - Claudeove odluke (vlasnik ih može ispraviti): broj metaka po spremniku je cijeli broj, zaokružen prema dolje kad build štedi municiju; dozvola za ponderirane tangente vrijedi samo za Hangfireovu krivulju.
                  - **Završni pregled (Fable):** spremno uz ispravke, bez kritičnih nalaza. Claudeove odluke su potvrđene, a spremljeni buildovi provjereni ponovnim izračunom (svih 16 kombinacija Tormenta i mete identično).
                    - Važan nalaz: A-HANGFIRE je bio označen „measured“, a nosio je i neizmjerene izbore. Podijeljen je na A-HANGFIRE (izmjereno) i novu pretpostavku A-HANGFIRE-RULES (`9e84cd0`): bonusi builda ne dižu eksploziju; Burn (jači uz Shock) i Stun je dižu kao pogodak; otpornost se uzima po elementu eksplozije; pravila Tormenta za pogotke ne vrijede; splash se ne broji.
                    - Dodani testovi (`8fc0e33`): Burn i Stun u faktoru mete, nejednaka podjela metaka, zaokruživanje s Ammo Preservation Beadom (8 metaka) i oblik krivulje. Dodan je i komentar zašto je eksplozija na Mysteriumu III Fire.
                    - Provjera nakon ispravaka: 1178 testova, tsc čist, build prolazi (najveći chunk 400 kB). Od četiri puna prolaza jedan je imao jedan pad u `Builder.test.tsx`, koji grana ne dira (poznata nestabilnost, vidi gore). Preglednik daje iste brojeve kao prije, a na `#/math` su tri retka pretpostavki. Konzola je čista.
                    - Claudeove odluke iz pregleda (vlasnik ih može ispraviti): podjela pretpostavke; formula „DPS = hit DPS × (1 + chain share) + Decay DPS + crowd hits“ na `#/math` ostaje, jer odmah iza nje odlomak kaže da eksplozije ulaze samo u trajni DPS.
                  - **Za 1.0, ponovni testovi za Hangfire:**
                    - diže li Burn eksploziju (meta koja već gori);
                    - diže li je Stun;
                    - dobiva li eksplozija pravilo dometa u Tormentu IV (ispod 18 m).
                    - O Burnu ovisi drugo mjesto Hangfirea u Tormentu IV: bez njega bi Hangfire bio izjednačen s Rotweaverom (oko 144).
                  - Za znati:
                    - Hangfireov trajni DPS sada može biti veći od bursta, jer eksplozije ulaze samo u trajni.
                    - Backup se po postojećem pravilu mjeri na drugoj meti, pa se Backup Hangfire u Boss buildovima mjeri na Crowdu. Kartica za Backup pokazuje samo ukupni broj, bez retka „Slug explosions“.
                - **Spojeno u `main`** (vlasnik, 13. 12. 2026.: „Spoji u main“): fast-forward `6be4813` → `a59c905`, grana `hangfire-explosion` obrisana. Na spojenom `main`: 1178 testova, tsc čist.
                  - `origin/main` je u međuvremenu dobio push u 14:00 i 14:22 (do `77ae6e1`, prvi dio), ne od Claudea.
                  - Drugi dio je pushan na GitHub na vlasnikovu riječ: prvo `77ae6e1..0169d12` (13. 12. 2026.: „Pushaj main na GitHub“), zatim ovaj ispravak STATUS-a („Ispravi STATUS i pushaj“). Prije pusha provjereno: svi commitovi od „Buildfire dev“, bez Co-Authored-By i bez osobnog e-maila.
                - Stil igre (oba dijela) je time gotov. Ostaje za doradu za 1.0: ponovni testovi za Hangfire (gore) i vlasnikovo pravilo za Torment buildove (prolaznost umjesto DPS-a).
            - **Do 1.0 nema novog posla** (8. 12. 2026., vlasnik: „C, javim se kad izađe 1.0“).
              - Vlasnik koristi Buildfire u igri i bilježi sve čudno ili nejasno. To je ulaz za doradu za 1.0.
              - **Vlasnikov dojam iz igre, Torment IV** (12. 12. 2026.): predloženi build (Oracle s Blessed Aim beadovima) u igri ne radi dobro. Neprijatelji se stvore blizu, pa se ne može pucati izdaleka, a critovi se ne događaju tako često. Vlasnik će probati na karti gdje neprijatelji nisu tako jaki.
                - Uzrok u Buildfireu: Torment IV računa kao da se uvijek puca s 18 m ili više (bez kazne za blizinu), a zadani udio pogodaka u weak spot je 40 %.
                - Za doradu za 1.0: Torment III i IV trebaju računati s dijelom borbe na manje od 18 m (postavka ili razumna zadana vrijednost), a za Tormente treba razmotriti niži zadani weak spot. Već sada se „Weak spot hits“ može smanjiti na stranici Torments.
                - Vlasnikov Oracle bio je na Mysteriumu 0, a Torment buildovi računaju s Mysteriumom III. Oracle je sada na M2 (12. 12. 2026.); vlasnik će ponovno probati na M3.
                - **Vlasnikovo pravilo za Torment buildove** (13. 12. 2026.): cilj nije DPS, nego da se Torment prođe uz što manje ponavljanja („u što manje suza“, „da neko ne mora prolaziti 30 puta jedan torment“).
                  - Dobro za Torment IV: Nemesis (crit, Burn, označava neprijatelje) i Hangfire (metci eksplodiraju nakon reloada, pa ispucaš 6 metaka, odmakneš se i reloadaš, a šteta pada dok si udaljen); Dynamo Ring (pucaš pa dash) i Eye of the Madwoman; prophecy „kolko tolko“, beadovi dobri.
                  - Loše: Oracle i Hailstorm (i Echo s Hailstormom): neprijatelji se stvore u lice, nišanjenje sa scopeom troši staminu, pa je dash nakon što ti se zalijepe samoubojstvo.
                  - Za doradu za 1.0: s vlasnikom promisliti kako se biraju Torment buildovi (sigurnost na blizinu, odgođena šteta poput Hangfirea, trošak stamine za nišanjenje i dash, predmeti za pokretljivost), prije podešavanja brojki.
                - **Pravilo dometa u Tormentu IV** (vlasnik, 13. 12. 2026.): unutar 18 m i critovi, i obični i Blessed, rade 1 štete. Šteta se zato radi samo izdaleka ili pasivno; vlasniku su uspjeli Nemesis i Hangfire nakon par pokušaja.
                  - Buildfire je pretpostavljao da pogodak s pogrešne strane 18 m zadrži pola štete (A-T-RANGE ×0,5); test G6 nikad nije dovršen. Datoteke igre (provjera udaljenosti, pa „CanDealDamage“) bolje odgovaraju nuli.
                  - Promjena (vlasnik: „Da, postavi A-T-RANGE na 0 i izračunaj“), grana `t4-range`, `092a909`: A-T-RANGE je 0, oznaka „measured“. 1 šteta po pogotku se zanemaruje. Torment III koristi istu provjeru, ali nije testiran.
                  - Spremljeni buildovi Tormenta IV (Hit and run, 12 m): Crowd Hangfire 150, Rotweaver 115, Koschei 98; Boss Hangfire 162, Rotweaver 143, Koschei 137. Prije su bili Fatum, Hangfire i Rotweaver. Ostali Tormenti i stil Long range (25 m) su nepromijenjeni.
                  - Testovi:
                    - Testovi mehanizma s pogrešne strane granice sad očekuju 0.
                    - Umnožak faktora u `hit.test.ts` i golden test za All-Seeing Eye zadržavaju izričitu vrijednost 0,5, a novi golden test drži zadanu vrijednost 0.
                    - Test pretrage kojem treba koristan light spell prebačen je na Long range.
                  - Provjera: 1179 testova, tsc čist, build prolazi (najveći chunk 400 kB). U pregledniku su kartice Tormenta IV i redak A-T-RANGE na `#/math` ispravni, a konzola je čista.
                  - Sitnica za kasnije: kartica Rotweavera u Tormentu IV i dalje kaže „crits add +25 % per hit“, iako pogoci na 12 m ne rade štetu.
                  - **Spojeno u `main` i pushano** (vlasnik, 13. 12. 2026.: „Spoji u main i pushaj“): fast-forward `c5278d2` → `491654a`, grana `t4-range` obrisana. Na spojenom `main`: 1179 testova, tsc čist.
                    - Push na GitHub nosi i ovaj zapis. Prije pusha provjereno: svi commitovi od „Buildfire dev“, bez Co-Authored-By i bez osobnog e-maila.
                - **Dopuna: predmeti po Gnosisu** (vlasnik, 14. 12. 2026.):
                  - Povod: „Demonic weapon je soul eater, to se tek dobije na Marshlands koji je tek na gnosis 4“. Soul Eater i Tempest bili su u svim vault buildovima, i na Gnosisu I i III.
                  - Odluka: „Svi predmeti po Gnosisu“. Vault build koristi samo predmete otključane do Gnosisa vaulta; predmet bez podatka smatra se dostupnim.
                  - Wiki ima popis otključavanja po Gnosisu (stranice Gnosis i Weapons). 12 oružja se dobiva u regijama i treba im utvrditi regiju.
                  - Dizajn §10 i plan `docs/superpowers/plans/2026-12-14-buildfire-vault-unlocks.md` (`1e35bbc`), 2 zadatka.
                  - Izvedba preko agenata na grani `vault-unlocks`, oba zadatka gotova i pregledana (`fb33042` … `22c0cd3`), 1240 testova:
                    - popis otključavanja: 99 predmeta s izvorom (wiki, datoteke igre, vlasnik); 28 beadova, Striga, Firebreath i Twinshade bez podatka (smatraju se dostupnima; vlasnik: „Striga je ok“);
                    - vault buildovi samo s otključanim predmetima; Island of the Damned (I) nema Close range build (Echo i Psychopomp trebaju Short Range Bead s III), a stranica to kaže; na Gnosisu I nema Demonica, prstena, relica ni fetiša.
                  - **Završni pregled** (Fable): spajanje uz popravke. Popravljeno u jednom krugu (`a3b48a0` … `d2b53a0`), a ponovni pregled je čist:
                    - vlastita nagrada vaulta u tom je vaultu zaključana, pa šest Velmorne buildova više nema Blessed Fire Bead;
                    - test kartice na Gnosisu I;
                    - tekst na `#/math`.
                  - **Vlasnikovi odgovori:** „Striga je ok, ostavi je“ i „Neka ostane bez Close range builda“ (Island).
                  - **Provjera:** 1244 testa, tsc čist, build prolazi (najveći chunk 430 kB), Torment buildovi nepromijenjeni.
                  - **Za 1.0:**
                    - Dash Stamina Bead se ne provjerava prema popisu otključavanja (danas nema podatak);
                    - Prophecyji se ne filtriraju po otključavanju;
                    - Striga možda dobije uvjet;
                    - 28 beadova bez podatka.
                  - **Spojeno u `main` i pushano** (vlasnik, 14. 12. 2026.: „Spoji u main i pushaj“): fast-forward `c5e31b4` → `afa00f9`, grana `vault-unlocks` obrisana. Na spojenom `main`: 1244 testa.
                    - Push na GitHub nosi i ovaj zapis. Prije pusha provjereno: svi commitovi od „Buildfire dev“, bez Co-Authored-By i bez osobnog e-maila.
              - **Buildovi i vodič za Witch Vaultove** (vlasnik, 14. 12. 2026.: build za Outskirts Vault, pa „guide kako smo za tormente samo za vaultove“, nekoliko buildova po vaultu ako je moguće, s objašnjenjem zašto).
                - **Build za Outskirts Vault (gotov, bez promjena u repou):**
                  - Složen skriptom u scratchpadu: Torment pretraga bez modifikatora (Gnosis V, Mysterium III), ocjena je prosječni Main DPS protiv 16 neprijatelja iz vaulta (svaki kao izabrani neprijatelj).
                  - Preporuka (Hit and run, 12 m): Fatum / Midas / Soul Eater, Stigma Diabolicum, Miasma, Painted Tooth, Crown of Fire; beadovi Dash Stamina, Acute Ailment, Ailment Power I, Blessed Fire, Elemental Duration I. Prosjek 288 DPS; Fallen Liberator oko 15 s, Drowned Captain oko 7 s.
                  - Ostali stilovi: Close range Fatum / Cricket 320, Long range Oracle / Hailstorm 216. Vlasnik je dobio link na planer.
                  - Better swaps u planeru predlaže Miasma → Iron Cross, jer generička meta Crowd nema otpornosti. U vaultu je Miasma bolja: majori odolijevaju Physical i Fire 25–35 %, Freeze traje 75 % kraće, a na Earth nitko ne odolijeva.
                - **Istraživanje (wiki, svih 5 stranica su u nastajanju, bez taktika):**
                  - Island of the Damned: Gnosis I, 6:30, obični neprijatelji, Madness Traps.
                  - Scarlet Coast: Gnosis III, 8:00, Holy Sister.
                  - Velmorne: Gnosis III, 20:00, Executioner.
                  - Outskirts: Gnosis IV, 25:00, Fallen Liberator i Drowned Captain.
                  - Irongate Castle: Gnosis V, 15:00, Warrior Priest.
                  - Svi neprijatelji s popisa vaultova postoje u podacima iz igre.
                - **Prijedlog** (Claude, 14. 12. 2026.):
                  - Kartica „Vaults“ uz Torments, sa zaglavljem vaulta (Gnosis, vrijeme, čuvari, neprijatelji, rečenica o otpornostima).
                  - Tri builda s različitim Mainom, s prosječnim DPS-om protiv neprijatelja vaulta, vremenom za čuvare, rečenicom „zašto“ i „Open in planner“.
                  - Prekidač stila (zadano Hit and run), spremljeni buildovi, svaki neprijatelj jednake težine, zamke samo u tekstu, odjeljak na `#/math`.
                - **Vlasnikova odluka** (14. 12. 2026.: „Najmanji Gnosis vaulta, piši dizajn“): buildovi pretpostavljaju najmanji Gnosis vaulta.
                - **Dizajn** (`docs/superpowers/specs/2026-12-14-buildfire-vaults-design.md`, `e6c1545`): napisan nakon compacta i prošao provjeru graditelja.
                  - Vlasnikov odgovor na jedino otvoreno pitanje (14. 12. 2026.: „Svi predmeti“): pretraga koristi i predmete koji se otključavaju na višem Gnosisu, uz napomenu na stranici.
                  - Claudeov izbor: sva tri stila su spremljena, pa stranica nikad ne računa uživo. Pokus je pokazao do 18 s čekanja.
                  - Prvi zadatak izvedbe: istraživanje scenarija `SCN_*_Vault` u datotekama igre (popisi, čuvari, dodatno zdravlje čuvara ×1,5–3,5).
                - **Dizajn odobren** (vlasnik, 14. 12. 2026.: „Odobravam dizajn, napiši plan“).
                - **Plan** (`docs/superpowers/plans/2026-12-14-buildfire-vaults.md`, `b52eb34`), 6 zadataka:
                  1. istraživanje datoteka igre i `vaults.json`;
                  2. ocjena vaulta;
                  3. vault pretraga (`styleRules`, `searchBuilds`, `searchVault`);
                  4. spremljeni buildovi (`npm run data:vaults`);
                  5. stranica Vaults;
                  6. `#/math` i provjera u pregledniku.
                - **Izvedba** (vlasnik, 14. 12. 2026.: „Preko agenata radimo“), na grani `vaults`:
                  - Svih 6 zadataka gotovo i pregledano (`46c5d68` … `a72f023`), 1226 testova, build prolazi (najveći chunk 423 kB).
                  - Istraživanje: scenariji su povezani s vaultovima po vremenu. Čuvar Velmornea je prema datotekama igre High Executioner (2300 HP), a Executioner ostaje običan neprijatelj s wikija (pitanje za vlasnika). Koji čuvar dobiva koje dodatno zdravlje nije utvrđeno, pa se vremena računaju s osnovnim zdravljem.
                  - Provjera u pregledniku našla je da izbornik sa šest stavki ne stane na 390 i 360 px. Popravljeno u `Header.module.css` (na 360 px „Guide“ prelazi u drugi red).
                  - **Završni pregled** (Fable): spajanje uz popravke. Popravljeno u jednom krugu (`44ef219` … `e54bfb0`), a ponovni pregled je čist:
                    - Demonic se bira po prosjeku vaulta. Promijenila su se tri builda Outskirts Long range: Vulture je zamijenio Tempest;
                    - link na wiki vidi se na svakom vaultu;
                    - tekst kaže da se svaki neprijatelj računa sam, bez Shock lanaca i pogodaka po drugima;
                    - test svježine provjerava i Prophecyje.
                  - **Provjera:** 1228 testova, tsc čist, build prolazi (najveći chunk 423 kB).
                  - **Vlasnikovi odgovori** (14. 12. 2026.: „1. DA, 2. Jedan red, 3. To je ok“):
                    - Executioner ostaje običan neprijatelj Velmornea, uz High Executionera kao čuvara.
                    - Izbornik je i na 360 px u jednom redu (`dab6493`, uži razmaci ispod 480 px). U pregledniku na 1366, 390 i 360 px nema prelijevanja, a izgled na računalu je isti.
                    - Vrijeme za čuvara na kartici ostaje zdravlje ÷ trajni DPS, iako se razlikuje od Time to kill u planeru.
                  - **Za 1.0:**
                    - test svježine ne primijeti promjenu Gnosisa vaulta;
                    - potvrđena otpornost čuvara još nije u rečenici o otpornostima;
                    - otvorene točke istraživanja: drugi `BossTag` u Scarlet Coastu, dva štićena bossa u Irongateu, skupine „Elites“ u Outskirtsu.
                - **Spojeno u `main` i pushano** (vlasnik, 14. 12. 2026.: „Spoji u main i pushaj“): fast-forward `604c940` → `dab6493`, grane `vaults` i `header-one-row` obrisane. Na spojenom `main`: 1228 testova.
                  - Push na GitHub nosi i ovaj zapis. Prije pusha provjereno: svi commitovi od „Buildfire dev“, bez Co-Authored-By i bez osobnog e-maila.
              - **Torment buildovi bez filtra otključavanja** (vlasnik, 15. 12. 2026.: „ne znamo kako će neko raditi torment, može baš ide raditi VI pa onda III … neka ostane kako je zapravo“): buildovi i dalje koriste sve predmete, i nagrade drugih Tormenta (Tribunal iz VI, Static Ring iz V). Filtar se ne predlaže ponovno. Guide to sada i kaže.
              - **Dorada Guidea** (vlasnik, 15. 12. 2026.: „Doraditi“, pa „Odgovara, kreni s Guideom“), na grani `guide-refresh`:
                - Stil igre je objašnjen kod oružja, buildera i Tormenta. Novi su odjeljci „Witch Vaults“ (slika Outskirtsa) i „Wailing Tower“ (slika s jednom uzetom Arcanom).
                - Sve slike su ponovno snimljene: 25 datoteka, 1,30 MB. `shotSpecs.ts` je dobio `padBottom` i zasebno mjesto oznake za mobitel (`phone`).
                - Za znati: nova slika ili oznaka prije snimanja treba privremeni zapis u `shots.json`, jer se aplikacija bez njega ne otvara (opisano u README-u).
                - Provjera: 1247 testova, tsc čist, build prolazi. U pregledniku na 1366, 390 i 360 px nema prelijevanja ni grešaka, a sve oznake imaju svoj redak. Izračun svih 48 kombinacija Tormenta I–VIII, mete i stila daje po tri builda, kako Guide i piše.
                - **Spojeno u `main` i pushano** (vlasnik, 15. 12. 2026.: „Spoji u main i pushaj“): fast-forward `4019d4f` → `cd80231`, grana `guide-refresh` obrisana. Na spojenom `main`: 1247 testova. Push na GitHub nosi i ovaj zapis.
              - Sitnice iz pregleda 5a i 5b idu u doradu za 1.0: gumb Close u pickeru, favicon, Arial na „Remove“, preljev duge napomene i panel 18 px ispod prozora.
              - Builder za oba oružja čeka da se vidi što 1.0 mijenja.
              - Vlasnik se javlja kad 1.0 izađe.
            - Način buildera „oba oružja zajedno“ zapisan je kao „možda kasnije“, pod „Kasnije“. Stil igre se radi od 13. 12. 2026. (gore).
            - Ako se ikad rade, najbolje je prije 5b, jer Guide snima builder.
     - Ulaz za fazu 5:
       - tab „Guide“;
       - stavke iz „Za sljedeće faze“, uključujući „Faza 4b, ostaci“ (npr. izgled panela buildera prema mockupu A);
       - testovi G1–G23 iz `docs/game-data-guide.md`, kad ih vlasnik odigra.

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

## Odluke donesene tijekom faze 5b

Claudeove odluke tijekom izvedbe. Svaka ima i cijenu ako je kriva.

- **R-P1:** traka s napomenama mjeri se po svom vidljivom djetetu, jer živa regija ima `display: contents`. Cijena: drugi izrez za share.
- **R-P2:** brojevi u pickeru pokazuju na prvi predmet koji ima promjenu DPS-a, odnosno uvjete. To mogu biti dva različita predmeta. Cijena: drugi cilj.
- **R-P3:** ako alat ne prikazuje WebP, slike se pregledavaju kao PNG u scratchpadu. Cijena: jedno dodatno snimanje.
- **R-T3-1:** broj ne prekriva tekst ni znakove, središte mu je unutar oko 24 px od sadržaja, a dva broja su barem 36 px razmaknuta (skripta to provjerava). Cijena: brojevi su drukčije postavljeni nego u odluci plana 4.
- **R-T3-2:** dodani su sidro „after“ i mjerenje teksta. Broj smije pokazati na potomka cilja, a swaps 1 pokazuje na „+N %“. Cijena: mali dodatak tipu `Anchor`.
- **R-T3-3:** rubovi izreza smiju pokazati susjedni sadržaj (rub od 16 px iz odluke 4). Cijena: novo snimanje s drukčijim izrezima.
- **R-T3-4:** dodano je sidro „before“. Za swaps 1 nema drugog mjesta. Cijena: još jedna vrijednost tipa.
- **R-T3-5:** builder 1, results 6 i library 4 pokazuju na brata ili roditelja cilja, uz isto značenje. Cijena: drugi cilj.
- **R-T4-1:** broj ima 28 px kad je slika u punoj veličini, a smanjuje se sa slikom, inače bi na 901–1130 px prekrio tekst. Cijena: manji brojevi na srednjim širinama.
- **C-T4-1:** okvir izreza vraćen je kao u mockupu B. Claudeova napomena „bez obruba“ povučena je. Cijena: jedno CSS pravilo.
- **Opseg vala ispravaka:** ušli su I-1, I-2, I-3, M-1, M-2, M-3, M-4 i T4-4, i library 1 po istom načelu kao Gnosis 1. Cijena: library 1 vraća se na kut taba.
- **Gnosis 1:** stoji iza zadnjeg gumba razine (VII), jer se red na mobitelu lomi. Cijena: jedan cilj.
- **Library 1 na mobitelu:** prihvaćen je na oko 30 px od trake, jer je u njezinu praznom prostoru i ništa ne prekriva. Cijena: jedan cilj.
- **M-1 i M-4:** provjereni su čitanjem koda. Ctrl+C se odavde ne može poslati, a za M-4 bi trebao tuđi server usred builda. Cijena: Edge koji ostane ili pogrešno snimljen tuđi server, a oboje se vidi pri sljedećem pokretanju.
- **Dvije sitnice oko signala** ostale su zapisane. Prozori su sićušni. Cijena: jedan zaostali Edge.
- **Library 2–4, results 5 i rubovi izreza:** ostaju za vlasnikov pogled. Cijena: promjena cilja i novo snimanje.

## Odluke donesene tijekom faze 5a

Izvedba je Subagent-driven. Svaka odluka ima razlog i cijenu ako je pogrešna. Završni pregled na Fableu potvrdio je R-P1 … R-P6, R-T4-1 i R-T9-1.

- **R-P1:** error boundary za rute ne ključa se s `location.key`. Dobiva prop `resetKey` i vraća se samo dok pokazuje grešku. Test provjerava da se zdrava stranica ne montira ponovno.
  - Razlog: `useLinkSync` dok se build mijenja piše adresu kroz replace otprilike svakih 200 ms, i svaki upis daje novi ključ. S ključem bi se planer ponovno montirao pri svakom upisu, a fokus, otvoreni picker i upisani tekst bi se izgubili.
  - Cijena ako je pogrešno: jedan prop i jedna metoda.
- **R-P2:** Task 9 smije mijenjati `PlannerContext.tsx`, a `state.ts` samo za navedene sitnice, jer ih tablica datoteka u planu navodi. Cijena: nešto širi diff.
- **R-P3:** testovi pišu U+00A0 gdje kod spaja broj i jedinicu, kao `format.ts`. Tekst „under +0.1 % on average“ ima U+00A0 prije znaka %. Cijena: izmjena doslovnog teksta.
- **R-P4:** stranica ne dobiva donji razmak (odluka plana 3), jer se traka nikad ne vidi dok je footer na ekranu. Cijena: jedno CSS pravilo.
- **R-P5:** pri mjerenju vremena do prikaza planera prihvaća se do 10 % šuma između medijana. Veći rast se prijavljuje. Cijena: ponovno mjerenje.
- **R-P6:** `queue.ts` smije primiti `AbortSignal`, jer to nije DOM, vrijeme, slučajnost ni I/O. Cijena: premještanje slušača u `client.ts`.
- **R-T4-1:** test skrivanja trake iz plana prolazio je i za traku koja se nikad ne pokaže. Test zato prvo pokaže traku, pa provjeri skrivanje. Cijena: nikakva, test je samo stroži.
- **R-T9-1:** Back ili Forward na `/planner` učitava prazan build i briše napomene samo ako build već nije prazan.
  - Pravilo postoji da ponovi Start over.
  - Iz faze 3 ostaje pravilo „link, Library, Back vraća build i traku“. Vrijedi i za nečitljiv link, čija je adresa `/planner`.
  - Test je dodao val ispravaka. Cijena: izmjena jednog retka.
- **R-F-1:** jedan val ispravaka nakon završnog pregleda pokrio je I-1, I-2 (s klasom gumba na Torments), I-3, M-1, M-2, M-3, M-4, M-7, M-8, M-9 i `endWindow` u Applyju.
  - M-5, M-6 i sitnice „može čekati“ otišle su u „Za sljedeće faze“. Val je samo jedan, a M-5 i M-6 imaju malen učinak i traže odluke o rasporedu i značenju.
  - Cijena: mali dodatak u 5b ili 5c.
- **R-F-2:** vanjski boundary vraća se po putanji, upitu i ključu adrese, a ne samo po ključu.
  - Zalijepljen link i prvi unos imaju isti ključ, „default“, pa se boundary s ključem kao jedinim uvjetom tu nikad ne bi vratio. Val ispravaka to je pokazao testom.
  - R-P1 i dalje vrijedi, jer se boundary vraća samo dok pokazuje grešku. Ponovni pregled ocijenio je odstupanje opravdanim.
  - Cijena: jedan redak, ako se ikad vrati na sam ključ.
- **R-F-3:** tri sitnice iz ponovnog pregleda i preostali doslovni neprelomivi razmaci otišli su u „Za sljedeće faze“, bez novih ispravaka. Sitnice su: panel buildera s `tabIndex={-1}`, rubni slučaj ključa i prazan prostor od 15 px. Nijedna nije Critical ni Important, a drugog vala nema. Cijena: mali dodatak kasnije.
- **R-F-4:** nalazi završne provjere u pregledniku otišli su u „Za sljedeće faze“, bez ispravka prije spajanja:
  - razmak od 4 px praznih odlomaka stanja (R14);
  - širenje stranice kod ručno složenog linka sa slugom od 64 znaka;
  - stari Arial na gumbu „Remove“;
  - stari prelazak panela s rezultatima za 18 px na 1366 × 768.
  - Nijedan ne nosi funkciju: to su izgled, ručno složen link ili staro stanje s `main`a. Vlasnik ih vidi uz izbor spajanja i može tražiti ispravak prije.
  - Cijena: mali CSS dodatak (`overflow-wrap` na napomenama, prazni odlomci bez razmaka).

## Odluke donesene tijekom faze 4b

Izvedba je Subagent-driven. Svaka odluka ima razlog i cijenu ako je pogrešna, a cijeli tijek je u ledgeru `.superpowers/sdd/2026-12-06-buildfire-phase-4b-builder/progress.md`.

- **R-P1:** Task 6 ne dira `PlannerPage.tsx`. `applyBuild` tamo uvodi Task 8, da jedan task ne ostavi neiskorišten kod.
- **R-P2:** Task 9 smije prilagoditi postojeće testove kartica čiji se očekivani link gradi iz `toPlannerState(pick)`. Grade ga s `withProphecies(…)`, jer link sada nosi i Prophecies. Nijedna provjera nije maknuta.
- **R-T3-1:** kad builder sam popuni prazan Backup ili Demonic, opremu i beadove traži još jednom, s tim oružjima.
  - Bez toga je 75 od 100 stanja s praznim Backupom na drugi klik nudilo novu promjenu. Za Angelus je Main DPS rastao sa 145,7 na 153,1.
  - Cijena: najviše oko dvostruko više poziva enginea. Izmjereno je do 2.577 poziva i 232 ms, a budžet je 6.000 poziva i 2 s.
- **R-T3-2, poznato ograničenje, prihvaćeno vlasnikovim izborom A (6. 12. 2026.):** builder može zamijeniti igračev predmet nižeg Mysteriuma novim predmetom na III.
  - Primjer: Oracle na II i Burning Stake na 0. Builder stavlja Rotten Fiend na III, jer je to bolje od Burning Stakea na 0.
  - Nakon Applyja build više ne pamti da je igračev Burning Stake bio na 0. Zato Better swaps, a i drugi klik buildera, predlažu Burning Stake natrag na Mysteriumu III (+7,83).
  - Prijedlog i dalje kaže „New weapons, spells and items at Mysterium III.“
  - Moguće rješenje za kasnije: pamtiti igračev Mysterium za predmete koje je builder zamijenio.
- **R-T3-3, poznato ograničenje:** zajednička pretraga ne nalazi optimum za 4 od 25 Maina. Provjera je bila iscrpna pretraga na Gnosisu V s atributima 0. Razlike su: Hunger 2,78 %, Ricochet 2,62 %, Heart Eater 2,14 % i Martyr 1,78 %.
  - Svaki od njih traži tri istodobne promjene: heavy spell, relic i ring.
  - Pretraga je po dizajnu heuristika (6.11). Jača pretraga promijenila bi Torment JSON, a on u ovoj fazi mora ostati isti do bajta. Angelus je popravio R-T3-1.
- **R-T5-1 i R-T5-2:** četiri postojeća testa Better swapsa polazila su od predmeta izvan matematike (`health-bead-i`, `shadowmist-ring`). Novo pravilo (dizajn 6.9) te pozicije namjerno preskače.
  - Testovi zato sada polaze od predmeta u matematici (`bead-of-cain` i najslabiji ring u matematici). Sve provjere su ostale.
  - Jedan od njih (test O-2 grupe) bez toga bi prolazio trivijalno.
- **R-T6-1:** Apply unutar 200 ms od obične promjene, čiji upis još čeka, taj upis odbacuje, isto kao Start over. Kroz sučelje se to ne može dogoditi: svaka promjena zatvara prijedlog, a računanje i klik traju dulje od 200 ms.
- **R-T7-1:** test „describes a change row by row“ dobio je redove „Backup DPS“ i „Demonic“. Pravilo iz dizajna 6.8 traži ih jer se te vrijednosti u tom primjeru mijenjaju, a plan ih je izostavio.
- **R-F-1:** jedan val ispravaka nakon završnog pregleda pokrio je:
  - I1, uz r3;
  - I2, uz r5 i r6;
  - rečenicu za I3 i tekst N-d;
  - n1–n3 i r7.

  Za I1 izabran je prvi prijedlog pregleda: ispod Gnosisa IV builder ne dira igračeve Prophecies (dizajn 6.10), pa je takav slučaj „best“. Odluku o R-T3-2 donosi vlasnik, a rečenica u dokumentaciji opisuje trenutno ponašanje.
- **R-F-2:** sitni nalazi označeni s „može čekati“ nisu ušli u val ispravaka. Zapisani su u „Za sljedeće faze“, pod „Faza 4b, ostaci“.
- **R-F-3:** stavke koje završni pregled nije ocjenjivao:
  - zamjena svih Prophecies od Gnosisa IV naviše ostaje (vlasnikov izbor 11);
  - promjena pravila Mysteriuma pitanje je za vlasnika;
  - pretpostavku o Arcanima provjerava test G23;
  - `role="status"` ostaje kako ga traži plan;
  - stvarno vrijeme u pregledniku i Torment JSON pokrila je završna provjera.
- **Završna provjera (`3485907`):**
  - 65 datoteka i 917 testova; typecheck i build su čisti.
  - `data:torments`, pokrenut tri puta, ne mijenja ništa. Najsporiji Torment traje 1.573 ms.
  - `package.json` je isti kao na `main`.
  - Glavni chunk ima 796,5 kB (nakon faze 4 bio je 781,8 kB). Worker ima 154,3 kB (bio je 149,7 kB) i nema podataka.
  - Nijedan od 21 commita nema co-authored redak. Sve 32 promijenjene datoteke su u UTF-8 s LF.
  - Nema localStoragea, sessionStoragea ni cookieja.
  - U pravom pregledniku, preko CDP-a:
    - prijedlog stiže za 83 ms;
    - nakon Applyja planer pokazuje 167, a Better swaps ne nalazi zamjenu;
    - Back vraća točno prijašnji build.

## Odluke donesene tijekom faze 4

Faza je gotova i spojena u `main`. Ovo su sve odluke iz ledgera izvedbe, uključujući one iz završnog pregleda. Ledger je obrisan nakon završnog pregleda, kao u ranijim fazama. Uz svaku odluku piše što košta ako je pogrešna. Završni pregled na Fableu provjerio je svaku odluku prema kodu i nijednu nije našao pogrešnom.

**Odluke vlasnika tijekom izvedbe (6. 12. 2026.):**

- **O-1, Better swaps bez Main oružja** („Može, samo spellovi, predmeti i beadovi“):
  - Panel predlaže samo spellove, predmete i beadove. Nikad ne predlaže Main, Backup, Demonic ni Arcana.
  - Usporedba oružja ostaje u pickeru Main slota, koji je poredan po DPS razlici.
  - Razlog: s praznim buildom i Midasom oba prijedloga bila su zamjena Main oružja.
- **O-2, najbolja zamjena za dva različita slota** („Može, dva različita slota“):
  - Slot je skupina po natpisu retka: Light spell, Heavy spell, Relic, Fetish, Ring i Rosary.
  - Cijeli rosary je jedna skupina (odluka kontrolera R-O2), pa dva prijedloga ne mogu biti isti bead.
  - Primjer koji je vlasnik vidio: oba prijedloga bila su za Heavy spell.

**Odluke kontrolera:**

- **R-P1:** Better swaps se redaju po razlici Main DPS-a, zatim Backup DPS-a, pa Demonica (spec §6.10). Tek nakon toga odlučuju pozicija i ime.
  - Cijena: drukčiji redoslijed samo kod točno jednakih razlika.
- **R-P2:** hook bez providera vraća „idle“ i ne baca grešku.
  - Cijena: nikakva, jer je provider u aplikaciji uvijek tu.
- **R-P3:** polje weak spota na stranici Torments ima isti natpis kao u planeru, „Weak spot hits (%)“.
  - Cijena: samo tekst.
- **R-P4:** izjednačenje u pretrazi rješava se ovim redom: manje pretpostavki, ime, pozicija. Tako kaže spec; plan je stavljao poziciju prije imena.
  - Cijena: drukčiji izbor samo kod točno jednakog dobitka.
- **R-P5, izmijenjena nakon pregleda Taska 5:** kad Worker padne, zahtjevi u tijeku ponovno se izvode u istoj niti, a greška se bilježi u konzolu. Prvotna verzija ih je odbijala, pa bi stranica pokazala grešku iako rezerva radi.
  - Cijena: zahtjev koji bi sam srušio worker izvede se jednom u glavnoj niti.
- **R-T2-a:** pretraga je šira od plana: beam od 3 te zamjene u parovima i trojkama. Obična pretraga promašivala je najbolji build za do 7,4 %; za Torment I našla je 979 umjesto 1.057 DPS-a.
  - Cijena: oko 3× više računanja. `npm run build` traje oko 14 s dulje, a živa pretraga 0,7–1,4 s.
- **R-T5-a:** `AppRoutes` ima opcionalni prop `optimizerClient`, da testovi mogu ubaciti klijent.
  - Cijena: jedan prop.
- **R-T5-b:** provjera chunka workera premještena je u Task 6, jer prije njega nitko ne uvozi optimizer.
  - Cijena: nikakva.
- **R-T9-a:** link „Open in planner“ dobiva ime „Open in planner, build #N“, umjesto planskog „Open build #N in the planner“. Pravilo je WCAG 2.5.3: vidljivi tekst mora biti dio imena, kao kod P3 u fazi 3.
  - Cijena: samo tekst imena.

**Odluke iz završnog pregleda:**

- **R-F-I2:** odluka 1 ostaje kakva jest. Tako je odlučio vlasnik: atributi Torment builda točno su ono što traže njegovi beadovi. Posljedica je objašnjena jednom rečenicom u napomeni na stranici Torments i u novom odlomku o Better swapsu na `#/math`. Pretraga, model i JSON nisu mijenjani.
  - Opcija 2 išla je vlasniku na izbor prije spajanja: nakon pretrage zadržati atribute i isprobati zamjene beadova. Vlasnik je 6. 12. 2026. izabrao A, pa objašnjenje ostaje, a opcija 2 se ne radi.
  - Cijena ako je pogrešno: jedan mali task s vlastitim pregledom (dodatni korak u `search.ts`, ponovno izračunat JSON, nova formulacija napomene).
- **R-F-D:** deset stvari koje je završni pregled ostavio po strani ostaju izvan opsega:
  - kartice pokazuju samo oružja (spec §7.3, mockup);
  - Better swaps pod Tormentom VII gleda Main DPS (spec §6.10);
  - Better swaps smije predložiti zamjenu beada koji nije u matematici;
  - „Open in planner“ zamjenjuje trenutni build (tekst linka to kaže, a Back radi);
  - nema podataka koliko atributa i koji predmeti postoje po Gnosisu (odluka 3);
  - mobiteli: spec cilja prosječan laptop;
  - prikaz ispod 900 px pokriva screenshot na 800 px;
  - tvrdnja o 1.232 slučaja potječe iz Taska 2;
  - stil hrvatskog teksta u STATUS-u.
  - Cijena ako je pogrešno: igrač bi mogao primijetiti da Better swaps predlaže izbaciti bead koji je stavio radi preživljavanja. Neka kasnija faza može takve beadove izostaviti ili označiti.
- **R-F-T:** nestabilan test ispravljen je prije izbora spajanja, jer izbor dolazi tek nakon zelenih testova. Ispravak dira samo test: testovi stranice Torments dobivaju klijent koji nikad ne odgovori, pa ne pokreću pretragu. Ovo nije drugi val ispravaka za nalaze pregleda.
  - Cijena ako je pogrešno: nikakva za aplikaciju; u najgorem slučaju još jedna izmjena iste testne datoteke.
- **Kodiranje:** jedan je implementer Python skriptom upisao bajt u cp1252. Od tada svaki agent uz CR provjerava i valjani UTF-8 (`iconv`).

## Odluke donesene tijekom faze 3

Ove odluke donio je kontroler tijekom izvođenja, umjesto vlasnika, i sve su bile u ledgeru. Uz svaku piše što košta ako je pogrešna. Redoslijed je onaj kojim su donesene.

**Pre-flight (prije prvog taska):**
- **P1:** `distance.ts` zadržava svoj `clamp01`, a zajednički dijele samo `evaluate.ts` i `hit.ts`, inače bi nastao kružni import. *Cijena:* jedan duplicirani redak.
- **P2:** test reda dometa očekuje cijeli red „Full damage to 13 m · aimed 18.2 m“, s obje vrijednosti iz `evaluateBuild`. *Cijena:* nema.
- **P3:** link na izvor na `#/math` ima ime `<status>, wiki source for <id>` (WCAG 2.5.3). *Cijena:* jedan regex u testu.
- **P4:** upozorenje bez sluga glasi „No enemy is chosen, so the Crowd is measured.“ *Cijena:* jedan tekst.
- **P5:** dekompresija i `JSON.parse` su u istom `try`. *Cijena:* nema.
- **P6:** otvaranje linka ne smije se utrkivati s praćenjem adrese. *Cijena:* nema.
- **P7:** izbornik varijante prati pravilo enginea: Elite i Ascended nude se samo ako ih neprijatelj ima. *Cijena:* nema.

**Taskovi 2–4:**
- **T2-a:** Mysterium na praznom slotu ništa ne mijenja. *Cijena:* nema.
- **T2-b:** tier se zaokružuje, a negativan ili nekonačan tier postaje 0. Gornju granicu za linkove kasnije su preuzeli F-c i F-k. *Cijena:* nema.
- **T2-c:** akcija koja ništa ne mijenja vraća isto stanje. *Cijena:* nema.
- **T2-d:** za neprijatelja je trenutni slug zapamćeni neprijatelj, bez obzira na cilj. *Cijena:* nema.
- **T3-a:** napomena za atribute je u množini: „Attributes had invalid values and were reset to 0.“ *Cijena:* jedan tekst.
- **T3-b:** za 1 se koristi jednina, npr. „Rosary: 1 extra or repeated item was removed.“ *Cijena:* dva teksta.
- **T3-c:** napomene linka idu redom polja. *Cijena:* nema.
- **T3-d:** polje krivog oblika vraća se na prazno uz napomenu. *Cijena:* nekoliko tekstova.
- **T3-e:** polje kojeg nema dobiva zadanu vrijednost bez napomene. *Cijena:* ručno uređen link može tiho izgubiti polje.
- **T3-f:** neispravni elementi popisa broje se u napomeni „extra or repeated“. *Cijena:* labava formulacija za takve elemente.
- **T3-g:** svaki slug traži se kroz `Map`, nikad kao `object[slug]`, što štiti od ključeva poput `__proto__`. *Cijena:* nema.
- **T4-a:** test sortiranja koristi build samo s Main oružjem, a poseban test pokriva izjednačenje preko Backupa. *Cijena:* nema.
- **T4-b:** opis u drugom retku je prazan za arcana, melee, incense i prophecies. *Cijena:* nema.
- **T10-a:** test provjerava da krajnje vrijednosti iz sučelja daju link bez napomena. *Cijena:* jedan test.
- **T5-a:** Tab kruži unutar pickera, pa fokus ne izlazi iz njega. *Cijena:* nekoliko redaka.
- **T5-b:** picker koristi oznake iz Libraryja (izvezen `MATH_LABELS`). *Cijena:* nema.
- **T4-c:** popisi arcana i prophecies skrivaju samo predmete s drugih mjesta, a vlastiti predmet ostaje označen. *Cijena:* redak po slučaju i test.
- **T4-d:** slotovi bez metrike nemaju razliku u DPS-u. *Cijena:* nema.
- **T4-e:** ponovni odabir istog arcanuma čuva njegov tier. *Cijena:* pravilo u `state.ts` i testovi.

**Taskovi 6–11:**
- **T6-a:** podaci o predmetu u slotu dolaze iz jednog pomoćnika (`slotItem`) i istog popisa kao u pickeru. *Cijena:* mali izvoz. Završni pregled našao je posljedicu M1, koju je ispravio F-g.
- **T7-a:** status beada čita se iz upozorenja enginea, a ne po indeksu. *Cijena:* jedan test više.
- **T7-b:** natpisi tierova poput „15 %“. Zamijenio ih je F-k. *Cijena:* nema.
- **T7-c:** testovi upisuju u brojčana polja s `fireEvent.change`. *Cijena:* nema, ali se pokazalo da je to sakrilo nalaz I2.
- **T7-d:** `NumberField` uvijek prikazuje vrijednost iz stanja. Zamijenio ga je F-d. *Cijena:* jedna mala datoteka.
- **T8-a:** radio gumbi udaljenosti prate stanje, a „All weapons at“ postavlja 18 m. *Cijena:* početna vrijednost je izbor.
- **T8-b:** napomena „Torment IV measures every weapon at 18 m.“ imenuje Torment. *Cijena:* nema.
- **T8-c:** jedan pogodak piše se u jednini, „1 shot“. *Cijena:* nema.
- **T7-e:** spec ima prednost pred planom: neaktivni bead zatamnjuje samo kuglicu i okvir, a tekst zadržava kontrast 4,5:1. *Cijena:* CSS i provjera kontrasta.
- **T8-d:** snimke punog builda sele se u Task 10, jer headless Edge ne može klikati. *Cijena:* pun stupac rezultata prvi put se vidio u Tasku 10.
- **T9-a:** `NumberField` prima `null` i placeholder. *Cijena:* mala izmjena.
- **T9-b:** polje pretpostavke prikazuje override ili vrijednost iz registra, redom kojim ih engine koristi. *Cijena:* nema.
- **T9-c:** upis udaljenosti prebacuje na „All weapons at“. *Cijena:* jedan redak i test.
- **T10-b:** „Copy link“ gradi adresu iz `origin + pathname`. *Cijena:* nema.
- **T10-c:** čitanje linka i praćenje adrese jedan su uređen korak (`useLinkSync`). *Cijena:* nema.
- **T10-d:** snimke punog builda rade se iz linka složenog u nodeu s lz-stringom. *Cijena:* nema.
- **T11-a:** weak spot ima natpis „Weak spot hits“, znak „%“ i napomenu. *Cijena:* mala izmjena i test.
- **T11-b:** rečenica ispod gumbova cilja objašnjava cilj Maina i Backupa. *Cijena:* tekst i test.
- **T11-c:** kartica neprijatelja prikazuje se samo kad je cilj Enemy. *Cijena:* uvjet i test.
- **T11-d:** polje udaljenosti je prazno, a 18 stoji kao prijedlog. *Cijena:* nema.
- **T11-e:** link „Planner“ aktivan je i na `/b/…`. *Cijena:* mala izmjena i test.
- **T11-f:** broj i jedinica ne lome se u novi red (no-break space). *Cijena:* testovi formata.

**Završni pregled, val ispravaka i Task 12:**
- **F-a:** „Start over“ se piše kao push, pa Back vraća build. Dijaloga za potvrdu nema. *Cijena:* jedan unos više u povijesti preglednika; odstupa od odluke plana 2.
- **F-b:** izbornik varijante ostaje uključen pod Bossom, a Crowd prikazuje varijantu. *Cijena:* odstupa od odluke plana 14.
- **F-c:** tier arcanuma iz linka koji je iznad zadnjeg vraća se na prvi, uz napomenu. *Cijena:* ručno uređen link gubi viši tier.
- **F-d:** `NumberField` čuva upisani tekst dok je polje u fokusu, a vrijednost svodi u raspon kad polje izgubi fokus. Ovo poništava T7-d. *Cijena:* malo lokalnog stanja.
- **F-e:** adresa se piše najviše jednom u 200 ms: prva promjena odmah, a zadnja na kraju prozora. Svaka greška pri upisu je uhvaćena. *Cijena:* zadnji korak niza promjena gubi se ako igrač napusti planer unutar 200 ms.
- **F-f:** granice linka:
  - payload do 4.096 znakova;
  - dekomprimirani tekst do 65.536 znakova;
  - slug do 64 znaka;
  - nepoznate pretpostavke se samo prebroje;
  - traka prikazuje najviše 5 napomena.

  *Cijena:* budući build dulji od 4.096 znakova ne bi se otvorio.
- **F-g:** Backup jednak Mainu prazni se uz napomenu. *Cijena:* nema.
- **F-h:** opseg vala ispravaka. Ostalo ide u fazu 5 (vidi „Za sljedeće faze“). *Cijena:* odgođene sitnice ostaju do faze 5.
- **F-i:** stavke koje recenzent nije ocjenjivao pokrivene su ispravcima ili prihvaćene takve kakve jesu. *Cijena:* nijedna ne blokira spajanje.
- **F-j:** neispravan tekst u popisu broji se u napomeni tog popisa. *Cijena:* nema.
- **F-k:** dizajn Taska 12. Jedan broj tierova iz enginea (`arcanumTierCount`) koriste izračun, izbornik i link, a natpisi se čitaju iz bilješke. *Cijena:* 32 arcane bez tierova u engineu gube izbornik, a stari link s takvim tierom dobiva napomenu.
- **F-l:** odgođeni upis adrese odbacuje se ako je preglednik već na drugoj adresi. *Cijena:* u tom rijetkom slučaju zadnji korak niza promjena ne upiše se.
- **F-m:** verzija igre u linku ima najviše 16 znakova. *Cijena:* nema za prave verzije.
- **Parkirano (Task 12):** rijedak slučaj pravila F-l, kad stigne odjek vlastitog upisa, nema svoj test, jer ga jsdom ne može pouzdano složiti. *Cijena:* kasnija izmjena te logike mogla bi neopaženo vratiti uski „race“.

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

- **Faza 4b, ostaci** (ništa od ovoga ne blokira spajanje; odluka R-F-2):
  - **Riješeno u fazi 5a** (Task 11, osim gdje piše drugi task):
    - izgled panela buildera prema mockupu A: veličina brojke i sažetak u istom retku, raspored i boje redova, razmak napomena;
    - N-a, N-b i N-c;
    - N-e (Task 6);
    - r1 (Task 5: „Try again“ ponovno pita isti ključ, pa se spremljena greška ne pokazuje odmah);
    - N-f/n4 (Task 7: `search.ts` izvozi dijelove koje `builder.ts` treba);
    - tekstovi t1 i t2.
  - **R-T3-2 i R-T3-3**, poznata ograničenja (vidi „Odluke donesene tijekom faze 4b“). R-T3-2 je prihvaćen vlasnikovim izborom A. Moguća rješenja, ako se ikad budu htjela:
    - pamćenje igračevog Mysteriuma za zamijenjene predmete;
    - jača pretraga s trostrukom promjenom opreme, uz novi Torment JSON.
  - **Testovi koje vrijedi pooštriti** (r2, r4, r8 i q4 bili su u planu 5a, ali ih je Task 11 preskočio jer ih ovaj popis opisuje preopćenito):
    - `start` u pretrazi i prednost prve vrijednosti (M1–M3);
    - Prophecies (m1–m4);
    - `handle` (o1);
    - `useLinkSync` (p2–p3);
    - `proposalView` (q4);
    - testovi buildera r2, r4 i r8;
    - n2 ne izdvaja filtar beadova iz `start`, a n3 ima labavu granicu.
  - Ovo je sažetak. Ledger izvedbe s punim opisima obrisan je nakon završnog pregleda, po pravilu SDD-a.

- **Faza 3:** sve je riješeno u fazi 3.
  - Odluke iz „Sljedeći koraci“, točka 2, ugrađene su u plan i izvedene.
  - Izbornik varijante pod Bossom ostaje uključen, jer varijanta djeluje na Crowd i na time to kill (F-b).
  - Linkovi na izvore na `#/math` imaju ime poput „assumed, wiki source for A-CRIT“ (P3).
  - `clamp01` i provjeru crita sada dijele `evaluate.ts` i `hit.ts` (Task 1, P1).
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
- **Faza 5 (plan faze 4 to je prebacio ovamo):** riješeno u fazi 5a (Task 8).
  - Podaci i biblioteke su u vlastitim chunkovima: data 389 kB, vendor 261 kB, a aplikacija 154 kB.
  - Glavni JS prije je imao 681 kB nakon faze 2b, 740,6 kB nakon faze 3, 781,8 kB nakon faze 4 i 801 kB neposredno prije Taska 8.
- **Faza 5:**
  - **Riješeno u fazi 5a:**
    - error boundary (Task 5, a vanjski boundary dodao je val ispravaka);
    - pristupačna imena tablica (Task 2: regija s imenom i skriveni `<caption>`);
    - mobilni prikaz (Task 2 za tablice, Task 4 za traku s Main DPS-om).
  - **Ostaje za 5c:** `npm test` u deploy poslu.

Stavke iz faze 2b koje nisu blokirale spajanje (završni review i reviewi taskova):

- **Faza 3, prolaz kroz tekstove:** riješeno u Tasku 11 (R25 prikaz A-POWERFUL, R26 README, R27 brojevi testova G1 i G10).
- **Faza 3, planer:**
  - **Riješeno u fazi 3:**
    - Udaljenost je ograničena na 100 m (`maxDistanceM`).
    - A-ADS-RANGE se bilježi za svako oružje s padom štete.
    - Whisper pod Tormentom IV dobiva upozorenje `critOnlyNoCrit`.
  - **Ostaje:** prikaz staggera iz podataka igre mora prazne pragove tretirati kao imunitet (R11). Planer stagger zasad ne prikazuje.
- **Prije prvog `data:game` na novom izvozu:**
  - `NumberOfPellets` treba postati obavezan (R28).
  - Pregledaj i ostala polja oružja koja se čitaju sa zadanom vrijednošću.
- **Iz faze 4:**
  - Otvoreno pitanje, ostaje i nakon faze 4: dobivaju li Ascended neprijatelji otpornost na Air (R28)? Podaci to ne pokazuju. Kandidat je za test u igri.
  - `scenario.ignoreAttributes` (napomena u točki 1.7): riješeno odlukom 1 faze 4. Zastavica i dalje samo ukida uvjete beadova i ne dira statove.
- **Faza 5, izgled:** riješeno u fazi 5a.
  - Oznaka `*` pali se samo kad se brojka stvarno razlikuje od wikija, a ne kad wiki odreže decimale (Task 10, `wikiMark.ts`).
  - „full damage to N m“ više se ne lomi u stupcu Range (Task 2).
  - Weak spotovi imaju čitljiva imena, a jednaki se spajaju, npr. „Skull (4 spots) ×2.25“ (Task 10, `sections.ts`).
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

Stavke iz faze 3 koje nisu blokirale spajanje (završni pregled, val ispravaka, Task 12 i pregledi taskova):

- **Faza 4b:** builder za odabrana oružja je gotov i spojen u `main` (6. 12. 2026.).
- **Faza 5, Guide:** riješeno u fazi 5b (8. 12. 2026.).
  - Tab „Guide“ ima slike iz prave aplikacije, sa zlatnim brojevima i popisom ispod, u verziji za računalo i za mobitel.
  - Poveznica „New here? Read the guide“ stoji na praznom planeru.
  - Slike se ponovno snimaju naredbom `npm run guide:shots`.
- **Faza 5, robusnost:**
  - **Riješeno u fazi 5a:**
    - error boundary oko ruta, s porukom i linkom „Back to planner“ (Task 5), i vanjski boundary za greške iznad ruta (val ispravaka);
    - rijedak slučaj pravila F-l ima deterministički test (Task 9);
    - „Start over“ i povijest preglednika: Start over prvo zapiše promjenu koja čeka, a Forward nakon Backa ponavlja Start over (Task 9).
  - **Prolaz u pravom pregledniku** prošao je u Edgeu u završnoj provjeri 5a (8. 12. 2026.), na 1366 × 768 i na 390 × 844:
    - držana strelica podiže vrijednost za 1 po pritisku i staje na 100;
    - broj se može obrisati i upisati novi;
    - link, Library pa Back vraća build i traku s napomenama.
    - Safari ostaje za ručnu provjeru u 5c.
- **Faza 5, pristupačnost:** riješeno u fazi 5a.
  - Nakon „Remove“, zadnjeg beada i „Dismiss“ fokus ide na imenovano mjesto, npr. naslov odjeljka (Taskovi 3 i 6).
  - Područja `role="status"` postoje stalno i mijenjaju samo tekst (Task 6).
  - Promjenu rezultata najavljuje `ResultsAnnouncer` (Task 6).
  - Picker zaključava stranicu iza sebe i čini je inertnom (Task 3).
  - Polje udaljenosti ima vidljivu labelu „Metres“ (Task 3).
- **Faza 5, sitnice u sučelju i tekstu:** riješeno u fazi 5a.
  - Picker se zatvara samo ako je pritisak počeo na pozadini (Task 3).
  - Rubni brojevi (Task 10): `formatDps(99.96)` daje „100“, a ne „100.0“; razlika od 9,96 % daje „+10 %“; sitna razlika daje crticu, a ne „+0.0“.
  - Na `#/math` broj i jedinica drže se zajedno neprelomivim razmakom, i u tekstovima iz podataka igre (Task 10, `keepUnits()`).
  - Napomene linka: svaki nevaljan tier arcanuma ima istu napomenu, a Backup jednak Mainu daje samo jednu (Task 9).
  - README navodi granicu linka, najviše 5 napomena u traci i da Back poništava „Start over“ (Task 10).
  - „Add bead“ prati pravilo enginea (odluka plana 14), prazan slot nema kuglicu, a okvir `.beadOff` pri prelasku mišem postaje zlatan (Task 10).
  - Polje za neuspjelo kopiranje nema autofokus; fokus dobiva jednom, odmah nakon neuspjeha (Task 9).
  - Otvoreni link više ne pokazuje prazan build ni na jedan frame (Task 9, `useLayoutEffect`).
- **Testovi i sitnice u kodu iz faze 3:**
  - Testovi koje vrijedi dodati:
    - upozorenje `tierClamped` za arcanum s jednim tierom;
    - natpisi za fast-reload i chaos-flame iz `gameData`, umjesto ručno prepisanih bilješki;
    - TTK s odabranim neprijateljem kojeg nema i s isključenim Mainom;
    - redoslijed Backup i Demonic te samo Demonic u kandidatima;
    - povratak iz Libraryja i ponovni odabir pretpostavke;
    - jednina „1 assumption“.
  - **Riješeno u fazi 5a:**
    - natpisi u `PlannerPage.test.tsx` koriste imenovanu konstantu `NBSP` (Task 10);
    - `isInitialState` i `encodeLink` računaju se samo kad se build promijeni (Task 9);
    - picker: `onCloseRef` se postavlja u efektu, suvišni `stopPropagation` je uklonjen, a oznake se uvoze iz `mathLabels.ts`, ne iz `ItemCard` (Task 3).
  - `RunExtras` dvaput računa broj tierova, a uvoz enginea stoji između srodnih uvoza.
  - `TargetSchema` i `VariantSchema` u `link.ts` kopija su tipova iz enginea, bez provjere jednakosti tipova.
  - **`slotItem`:** gradi popis kandidata pri svakom renderu.
  - **Stanje:**
    - akcija s jednakom vrijednošću vraća novi objekt;
    - `MYSTERIUM_LABELS` nije `readonly`.
  - **Usporedba imena:** jednaka imena kandidata padaju na redoslijed podataka, bez završne usporedbe po slugu.
  - **Plan:** redak 372 plana faze 3 još kaže da tier pada na 0. Vrijedi T4-e.
  - **Planner u navigaciji** je poseban slučaj unutar petlje u `Header`.

Stavke iz faze 4 koje nisu blokirale spajanje (završni pregled i pregledi taskova):

- **Faza 4b (gotova, 6. 12. 2026.):** builder koristi pretragu iz `src/features/optimizer/search.ts`, preko općeg `SearchSpec`.
- **Faza 5, brzina:**
  - **Riješeno u fazi 5a (Task 7):**
    - weak spot čeka 250 ms prije zahtjeva, a „Computing…“ se pokaže odmah;
    - zahtjev jednak onome koji se izvodi dijeli njegov odgovor, a Alpha modifikatori se sortiraju prije ključa;
    - zahtjev koji čeka izbacuje se iz reda kad se komponenta ukloni;
    - granica u testu budžeta pretrage je 30.000 poziva.
  - **Ostaje, kao odluka dizajna 5a:** jedan worker za obje vrste zahtjeva. Zamjene mogu čekati iza pretrage Tormenta, najviše oko 1 s.
  - **Chunk workera nosi zod i sheme** jer `model.ts` čita `AttributeSchema.options`. Utječe samo na veličinu (worker ima 154 kB).
- **Faza 5, robusnost:** riješeno u fazi 5a.
  - Rezerva u istoj niti čeka iscrtavanje (`requestAnimationFrame`) prije pretrage (Task 7).
  - Test `worker.imports.test.ts` prolazi uvozima od `worker.ts` i pada ako worker uveze podatke igre, i kroz JSON import (Task 8 i val ispravaka).
  - Poruka o grešci na stranici Torments, u Better swapsu i u builderu ima gumb „Try again“ (Task 5).
- **Faza 5, pristupačnost:** riješeno u fazi 5a.
  - Nakon „Apply“ u Better swapsu fokus ide na odjeljak (Task 6).
  - Područja `role="status"` u Better swapsu i na stranici Torments postoje stalno (Task 6). Iznimka je M-5, vidi stavke iz faze 5a.
  - Nepoznati Torment ima `<h1>` (Task 3).
  - Okvir za zaključavanje beada već je bio riješen: ime dobiva samo iz `aria-label` (odluka plana 13).
- **Faza 5, sitnice u sučelju i tekstu:**
  - **Riješeno u fazi 5a:**
    - pri prvom računanju Better swaps pokazuje „Computing better swaps…“, ne samo naslov (Task 6);
    - „5 rosary slots“ na `#/math` ima neprelomivi razmak (Task 10);
    - prazna kartica i `formatDps` koriste istu crticu, U+2014 (Task 10);
    - R-F-D je već bio riješen u 4b: Better swaps ne dira predmete izvan matematike (odluka plana 13);
    - `.swapRow` je provjeren na 390 px u završnoj provjeri 5a: redovi su čitljivi, bez preklapanja.
- **Testovi i sitnice u kodu iz faze 4:**
  - **Pretraga:**
    - nijedan test ne zaključava redoslijed izjednačenja R-P4;
    - tolerancija 1e-9 čini usporedbu netranzitivnom (praktično nedostižno);
    - izjednačenja cijelih buildova padaju na redoslijed pretrage;
    - granice poteza nisu dokumentirane;
    - cache drži cijele `BuildResult`e;
    - pravilo slotova rosaryja kopija je iz `resolve.ts`;
    - testovi ovise o današnjim podacima.
  - **Better swaps:**
    - `compareRanked` uspoređuje dobitke točno, pa tie-break Backup/Demonic (R-P1) radi samo kod bit-jednakih dobitaka;
    - integracijski test ne zaključava tie-break po Backupu;
    - provjera `fromSlug === null` je suvišna;
    - nema komentara o cijeni računanja;
    - testovi iz koraka 6b ne provjeravaju svoj preduvjet;
    - negativan `limit` reže s kraja.
  - **Worker i klijent:**
    - odgovor s poznatim id-om, a bez rezultata i greške, završio bi kao „done“ bez rezultata (`worker.ts` ga nikad ne šalje);
    - test „odgovor nakon unmounta“ ne može pasti;
    - `handle.test.ts` dodaje dvije pune pretrage;
    - StrictMode u dev načinu šalje prvi zahtjev dvaput.
  - **Zadani buildovi:**
    - `stored.ts` ima zapisanu putanju `0.9.6` (isto kao `src/data/index.ts`);
    - test svježine uspoređuje samo ocjene;
    - `weakSpot` u shemi nema granica.
  - **Stranica Torments:**
    - `partnerChosen` izvozi se iz modula komponente (bolji dom je `planner/state.ts`);
    - Numeral za Gnosis računa se na dva mjesta;
    - picker uvozi `Planner.module.css`;
    - nekoliko labavih provjera u testovima kartica i Alphe;
    - stariji test s klijentom koji čeka nikad ne dobije odgovor;
    - `.visuallyHidden` je u `Planner.module.css`.
  - **Model i „zašto“:**
    - `defaultWeakSpot` bi bez A-WEAKSPOT pao na 0 (štiti ga test podataka);
    - nepoznati slugovi u `requiredAttributes` preskaču se tiho;
    - nekoliko slabijih testova rečenice „zašto“.

Stavke iz faze 5a koje nisu blokirale spajanje (završni pregled, val ispravaka, ponovni pregled, pregledi taskova i završna provjera):

- **Za 5c:**
  - **Ručna provjera u Firefoxu i Safariju te sa stvarnim čitačem ekrana:**
    - picker: pamti li gumb koji ga je otvorio i u pregledniku koji pri `inert` makne fokus (u Edgeu radi);
    - traka s napomenama linka: njezina živa regija ima `display: contents`, pa je Safari i stariji preglednici možda ne najave;
    - poruka o grešci.
  - **Možda gumb Close u pickeru.** Danas ga nema, a Back na mobitelu picker ne zatvara.
- **Pristupačnost:**
  - **M-5:** Better swaps nema regiju stanja prije prvog Maina.
  - **M-6:** najava rezultata javi se jednom pri otvaranju linka, a komentar u kodu to ne opisuje točno.
  - `ResultsAnnouncer` ne kaže ništa za slijed A, prazno, pa opet A.
  - Regije „Attribute stats“ i „Status durations by rank“ sadrže tablicu istog imena, pa čitač ime kaže dvaput. Imena je propisao plan.
  - Pozadina pickera zatvara ga samo nakon pritiska i klika na njoj. Klik bez pritiska, kakav šalju neke pomoćne tehnologije, ne zatvara ga.
  - Panel buildera ima `tabIndex={-1}` u svakom prikazu, pa klik mišem na običan tekst fokusira odjeljak, bez vidljivog okvira.
- **Robusnost i povijest:**
  - Boundary za rute (Task 5) vraća se samo po ključu adrese. Zalijepljen novi link dok se greška vidi zato je ne makne. „Back to planner“ i vanjski boundary i dalje rade.
  - Vanjski boundary ima rubni slučaj pri prvoj izmjeni nakon izravnog otvaranja `#/planner`. Praktično je nedostižan, jer engine ne baca grešku na stanjima koja sučelje može napraviti.
  - Prva greška na stranici vjerojatno dvaput zapiše „Page failed:“. Ono što se vidi je ispravno.
  - Stranica Torments pita i dok weak spot čeka. Promjena mete, beada ili Tormenta unutar 250 ms od tipkanja pokrene pretragu za postavke koje se nikad ne pokažu, a upisana vrijednost čeka iza nje. Završna provjera to je potvrdila u pravom pregledniku: prave kartice stignu jednu pretragu kasnije.
  - `retry` ne radi ništa za spremljene buildove ni za Alphu bez modifikatora. Bezopasno je i ima komentar.
  - U kartici u pozadini `requestAnimationFrame` pauzira rezervu u istoj niti. Ovo je samo informacija.
- **Izgled:**
  - Na ekranu višem od planera otvoreni picker dodaje prazan prostor od 15 px (`scrollbar-gutter: stable`).
  - Stupac oznaka od 88 px u panelu buildera lomi duga imena Prophecyja. Treba ga usporediti s mockupom A.
  - Bead izvan matematike bez slota, dodan iza beadova buildera, zauzme slobodan slot kad builder složi manje beadova nego što ima slotova. Odluka plana 12 kaže „i dalje bez slota“. DPS se ne mijenja.
  - Sitan negativan prosjek u prijedlogu također bi glasio „under +0.1 %“ (`proposalView.ts`). Ne bi se smio dogoditi, jer se Prophecies rangiraju kao korisne.
  - `formatDps(-0.04)` daje „−0.0“. To je staro ponašanje.
  - `sectionBase` bi `Leg_L` pretvorio u „Leg l“. U podacima 0.9.6 takvog imena nema.
  - **Iz završne provjere u pregledniku:**
    - Prazni odlomci stanja dodaju 4 px razmaka: u BuildCards 16 umjesto 12 px, a ispod gumba buildera 28 umjesto 24 px (R14). Better swaps ne dodaje ništa, jer prazan odlomak skriva klasom.
    - Ručno složen link čija napomena navodi slug od 64 znaka bez crtice raširi stranicu na 578 px pri širini od 390 px, a „Dismiss“ ode izvan ekrana. Takav link aplikacija nikad ne napravi. Rješenje je `overflow-wrap: anywhere` na napomenama.
    - Staro, isto i na `main`: gumb „Remove“ u pickeru piše se Arialom, jer `.remove` nema `font: inherit`.
    - Staro, isto i na `main`: zalijepljeni panel s rezultatima na 1366 × 768 završava 18 px ispod prozora.
- **Kod:**
  - preostali doslovni neprelomivi razmaci (`MathPage.tsx:250` i nekoliko testova);
  - `sections.ts` kopira `trim2` iz `WeaponTable.tsx`;
  - CSS za stupac koji stoji na mjestu i sjenu kopiran je u modulima Library i Math, kako je propisao plan;
  - `NumberField.tsx` za omot labele koristi klasu `styles.radio`, čije ime zavarava;
  - efekt `onCloseRef` namjerno nema niz ovisnosti, a fali komentar koji to kaže;
  - `TableScroll` ima `className` tipa `string | undefined`;
  - `fonts.test.ts` uspoređuje `unicode-range` kao doslovni tekst, a komentar u `fonts.css` mogao bi jasnije opisati podjelu raspona.
- **Testovi koje vrijedi dodati ili pooštriti:**
  - test za N-c pokriva samo bead bez slota; grane za duplikat, neispunjen uvjet, nepoznat bead i `ignoreAttributes` nemaju test;
  - ponovni pokušaj dok zahtjev radi i kasni odgovor ranijeg pokušaja;
  - promjena Tormenta dok weak spot čeka i izlazak sa stranice dok zahtjev čeka u stvarnom redu;
  - StrictMode test za POP na `/planner`;
  - testovi za `ResultsAnnouncer` nemaju zaseban RED;
  - pomoćnik `bigNumber` u `PlannerPage.test.tsx` uzima `[0]!` i daje slabu poruku o grešci;
  - filtar trake napisan je dvaput (`PlannerPage.test.tsx` i `Builder.test.tsx`), a `Builder.test.tsx` dvaput uvozi iz `../state`;
  - zamjena za `jest` pod lažnim timerima postoji u tri datoteke; bolje je zajednički `userWithFakeTimers` u `src/test/`;
  - `goBack` i `goForward` vise pod lažnim timerima, što treba zapisati u pomoćniku;
  - regex za uvoze u `worker.imports.test.ts` može uhvatiti i komentar, ali to daje samo lažno pozitivan rezultat.
- **Stari nalazi iz završnog pregleda** (nisu nastali u 5a):
  - picker ostavljen otvoren preko Backa između dva builda pokazuje zastarjeli popis;
  - promjena unutar 200 ms prije izlaska s planera gubi se na Backu (pravilo iz faze 3);
  - klik na „Planner“ dok je planer otvoren dodaje isti unos u povijest;
  - Close pa ponovno „Build…“ nakon greške na trenutak pokaže spremljenu grešku;
  - stupac DPS u Libraryju koristi `toFixed(1)`, a ne `formatDps`;
  - worker koji umre bez događaja greške ostavlja svoj red u stanju „computing“;
  - README kaže da link drži 4.096 znakova, a granica vrijedi za payload.
- Ovo je sažetak. Ledger izvedbe s punim opisima briše se nakon spajanja, po pravilu SDD-a.

Stavke iz faze 5b koje nisu blokirale spajanje (pregledi taskova, završni pregled, ponovni pregled i završna provjera):

- **Za 5c:**
  - **Nakon osvježavanja podataka za 1.0:**
    1. postaviti `GUIDE_OLD_VERSION` u `scripts/guide/shotSpecs.ts` na `"0.9.6"`;
    2. pokrenuti `npm run guide:shots`;
    3. otvoriti `#/guide` na računalu i na mobitelu i provjeriti svaki broj prema popisu ispod slike (README, odjeljak „Guide“).
    - Ako je neko od oružja iz primjera (Midas, Cricket, Vulture) nestalo ili promijenilo ime, to javljaju test u `shotSpecs.test.ts` i skripta. Tada treba odabrati novi primjer.
  - **Favicon:** aplikacija ga nema, pa preglednik javlja 404 za `/favicon.ico`. Ovo je staro, nije nastalo u 5b.
- **Vlasniku na pogled, bez promjene za sada:**
  - Rubovi izreza pokazuju susjedni sadržaj (R-T3-3):
    - u Tormentima se vidi dio kartice #2, a uvodni redak je odrezan;
    - u Libraryju se vidi početak 7. reda;
    - iznad trake na mobitelu vidi se 16 px stranice.
  - **Results:** brojevi 4–6 stoje na desnom kraju crta između blokova. Broj 5 je bliže „Decay +32.1“ nego naslovu „Backup“.
  - **Library:**
    - brojevi 3 i 4 stoje jedan ispod drugog na crti između stupaca Name i Type, 36 px razmaka;
    - broj 1 stoji odmah iza zadnjeg taba, „Gnosis“;
    - na mobitelu broj 1 stoji oko 30 px od trake.
- **Skripta `guide:shots`:**
  - `shots.ts` ima oko 500 redaka i miješa skripte stranice, procese, snimanje i staging.
  - Provjere `spec.id === "bar"` i `"builder"` mogle bi biti zastavice u `shotSpecs.ts`.
  - `snapOut` je čista geometrija bez testa.
  - Ctrl+C u djeliću sekunde između pokretanja Edgea i zapisa njegova PID-a mogao bi ostaviti Edge.
  - `commitShots` briše stare slike prije kopiranja. To je ublaženo, jer se staging provjeri prije brisanja, a slike su u gitu.
  - Regex imena datoteke ne veže datoteku uz snimku i verziju.
  - `markerPercent` bi se obrnuo za izrez uži od 28 px. S rubom od 16 px to se ne može dogoditi.
- **Testovi i kod:**
  - `GuidePage.test.tsx` ne provjerava podebljana imena.
  - CSS testovi samo traže podniz, a put za `readFileSync` ovisi o radnom direktoriju.
  - `phone.markers[i] ?? d` je mrtva pričuva, a URL koji nedostaje tiho izostavi `src`. Oboje hvataju `parseManifest` i test stranice.
  - Nema testa s više prekoračenja proračuna ni testa za `commitShots` bez mape slika.
  - `PlannerPage.tsx` slaže klasu trake u istom retku.

## Iskustva iz izvođenja faze 5b

- **Brojevi na snimkama traže oči, a ne samo testove.**
  - U prvom krugu sidro „desno“ centriralo je broj na desni rub cilja i prekrivalo tekst. To je pokazao tek pregled slika s ucrtanim brojevima.
  - Riješila su to pravila R-T3-1 (bez prekrivanja, blizu sadržaja, 36 px razmaka u skripti) i R-T4-1 (broj se smanjuje sa slikom).
- **Kontrolerova uputa može biti greška.**
  - Napomena „okvir bez obruba“ maknula je okvir iz mockupa, a obrub uopće ne pomiče postotke (C-T4-1).
  - Uputa koja odstupa od mockupa treba razlog.
- **Završni pregled našao je obećanje iz dizajna koje nitko nije testirao:** skripta staje kad oružje iz primjera nestane (§6.8). Svaka rečenica oblika „skripta staje ako…“ u dizajnu treba test u planu.
- **Prelamanje na mobitelu mijenja značenje „iza reda“.** Red razina Gnosisa lomi se u dva retka, pa je broj pao uz VI. Sidro ide na zadnji element, a ne na okvir reda.
- **Stupac Guidea širok je 1100 px na računalu i 324 px na mobitelu** (bez okvira). Slike se zato često prikazuju smanjeno, pa je skaliranje brojeva bilo potrebno i na mobitelu.
- **Isti Opus agent vodio je Task 3, njegov popravak i val ispravaka**, s vlastitim alatom za pregled slika. Tako se znanje o skripti nije gubilo.

## Iskustva iz izvođenja faze 5a

- **Test iz plana koji ne može pasti.** Pregledi su našli dva: test skrivanja trake (Task 4, R-T4-1) i regex bez obrnute kose crte (Task 10).
  - Svaki novi test treba RED koji pokazuje baš tu grešku.
  - Kad je test iz plana, kontroler prije dispatcha provjerava može li uopće pasti.
- **Završni pregled našao je ono što pregledi taskova nisu:** tri Important nalaza koja prelaze granice taskova.
  - Boundary je stajao ispod providera koji računa.
  - Gumb koji sam sebe ukloni ispuštao je fokus.
  - Observer je propuštao skok u jednom frameu.
  - **Pouka:** plan koji dodaje gumb koji sam sebe ukloni u istom tasku imenuje kamo ide fokus. Plan koji dodaje boundary imenuje što sve obuhvaća, i providere.
- **`location.key` je „default“** i za zalijepljen link i za prvi unos. Uvjet vraćanja koji gleda samo ključ tu nikad ne okine.
- **Pravi preglednik nalazi ono što jsdom ne može:** skok trake u pejzažu, pomak zaglavlja kad se otvori picker i fokus na `<body>`.
- **Gašenje previewa:** gašenje omotača `npx` ili `bash` ostavlja `node.exe` da radi. Gasi se stablo procesa po PID-u vlasnika porta, pa se provjeri da je port slobodan.
- **Komanda iz plana:** `git grep -n "opacity" src -- "*.css"` ne radi, jer git čita `src` kao reviziju. Ispravno je `git grep -n "opacity" -- "src/*.css"`.
- **Ponovni pregled vala ispravaka** na Sonnetu trajao je ispod minute, pa ga vrijedi uvijek pokrenuti.

## Iskustva iz izvođenja faze 4b

- **Pre-flight nije uhvatio stare testove pogođene novim pravilom.** Tri testa Better swapsa, i četvrti koji bi postao trivijalan, polazila su od predmeta izvan matematike (Task 5, R-T5-1 i R-T5-2). Kad plan mijenja pravilo, pre-flight treba pretražiti postojeće testove po ulazima na koje to pravilo djeluje.
- **Brojke iz testova u planu vrijedi provjeriti prije dispatcha.** Kratka `tsx` skripta u scratchpadu pokazala je da očekivani redovi u testu Taska 7 proturječe dizajnu 6.8 (R-T7-1). Implementer je odluku dobio unaprijed, pa nije trebao dodatni krug.
- **Provjere izvan briefa kod pretrage su se isplatile.** Opus je u Tasku 3 prošao 100–400 stanja i usporedio pretragu s iscrpnom. Tako je našao:
  - da builder nije stabilan kad sam popuni Backup (R-T3-1, popravljeno);
  - dva ograničenja dizajna (R-T3-2 i R-T3-3).
- **UI task bez RED-a:** u Tasku 8 je mutacija za svaki test zamijenila RED i uhvatila slab test (Cancel). Pregled na Opusu ipak je našao još jednu mutaciju koja preživi: stari odgovor dok se računa novi. Za UI sa zaštitama treba tražiti mutacijski dokaz za svaku zaštitu, a pregled takvog taska dati Opusu.
- **Auto-mode klasifikator** odbio je implementerovu izmjenu postojećih testova jer je proturječila briefu. Zapisana odluka kontrolera (R-T5-1) riješila je to bez zaobilaženja.
- **Završni pregled na Fableu** pokrenuo je nasumični sweep od 400 stanja. Našao je I1, tiho brisanje Prophecies ispod Gnosisa IV, koje nijedan test nije pokrivao.
- **Mockup u briefu:** plan UI taska nije tražio usporedbu snimke s mockupom, pa je odstupanje od mockupa A (I2) stiglo tek na završni pregled. Ubuduće brief UI taska treba tražiti „usporedi snimku s mockupom i opiši razlike“.
- **Spajanje bez diranja radnog stabla:** `git fetch . <grana>:main`, pa `git switch main`. Dev server na portu 5173 nije osjetio nikakvu promjenu.
- **Trajanje:**
  - Opus implementeri (Taskovi 1, 3 i 6): 13–17 minuta;
  - Sonnet taskovi: 1–5 minuta;
  - Opus pregledi: 7–12 minuta;
  - Sonnet pregledi: ispod pola minute;
  - završni pregled na Fableu: oko 22 minute i 181 tisuća tokena, sa sweepom;
  - val ispravaka na Opusu: oko 18 minuta;
  - ponovni pregled: pola minute.

## Iskustva iz izvođenja faze 4

- **Pre-flight provjera** je prije Taska 1 našla pet rupa u planu. Sve su riješene odlukom u ledgeru:
  - redoslijed zamjena prema specu;
  - ponašanje bez providera;
  - natpis weak spota;
  - redoslijed izjednačenja;
  - Worker koji padne nakon pokretanja.
- **Provjera na punim skupovima predmeta isplatila se.** Opus je u Tasku 2 iscrpno provjerio 32 slučaja na punim skupovima (oko 1,6 milijuna izračuna po slučaju). Pokazalo se da bi obična pohlepna pretraga iz plana promašila najbolji build nekih Tormenta. Iscrpna provjera iz plana, na smanjenim skupovima, to nije uhvatila.
- **Headless Edge s `--virtual-time-budget`** snimi stranicu prije nego što Web Worker odgovori, pa je „Better swaps“ na slici bio prazan. Za stvarno stanje treba CDP u stvarnom vremenu: skripta čeka da se pojave redovi, pa tek onda snima.
- **Vlasnik je usred faze donio dvije odluke o „Better swaps“** (O-1 i O-2). Obje su došle nakon kratkog primjera s pravim brojkama, pa se mjerenje na stvarnom buildu isplatilo.
- **Zaključano računalo** zaustavilo je agenta za pregled Taska 9 na sat vremena. TaskStop i nastavak iz transkripta (SendMessage) sačuvali su sve što je već pregledao.
- **Završni pregled našao je I2 jednom sondom:** pokrenuo je Better swaps na svih 48 spremljenih buildova. Svi pregledi taskova gledali su dijelove odvojeno, pa nijedan nije spojio pretragu, kartice i planer.
  - Takva sonda vrijedi kao trajni test kad vlasnik odluči o opciji 2. Test bi provjeravao „nema pozitivne zamjene uz zadržane atribute“ ili popis dopuštenih iznimaka.
- **Kasniji task može otežati test ranijeg taska.** Task 9 je trećem Alpha modifikatoru dodao pravu pretragu, pa je test iz Taska 8 tiho počeo računati. Pod opterećenjem punog prolaza jednom je pao na timeoutu. Kad task doda posao nekoj radnji, treba pogledati i starije testove koji tu radnju izvode.
- **Trajanje:**
  - Opus implementer za Taskove 2 i 5: 25–37 minuta.
  - Sonnet taskovi: 1,5–6 minuta.
  - Opus pregledi: 6–12 minuta.
  - Završni pregled na Fableu: oko 7,5 minuta i 237 tisuća tokena.
  - Val ispravaka (Sonnet): oko 2 minute.
  - Ponovni pregled vala: manje od minute.

## Iskustva iz izvođenja faze 3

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
- **Završni pregled na Fableu našao je ono što pregledi taskova nisu.** Sva četiri važna nalaza vidljiva su tek u pravom pregledniku ili uz neprijateljski unos:
  - ograničenje broja upisa u povijest preglednika;
  - stvarno tipkanje u brojčano polje;
  - neograničen link;
  - visina ekrana.

  Za iduće planove vrijedi:
  - u „Review Focus“ navesti i ponašanje u pravom pregledniku;
  - polja testirati tipkanjem (`userEvent`), a ne s `fireEvent.change`, jer je upravo to sakrilo grešku s brisanjem broja.
- **Jedan izvor za svaku brojku.** Izbornik tiera čitao je wiki, a engine je računao s vrijednostima iz igre. To nije uhvatio nijedan pregled, a primijetio ga je implementer vala ispravaka.
  - Sve što sučelje prikazuje kao brojku treba dolaziti iz enginea.
  - Podatkovni test treba vezati opcije sučelja uz vrijednosti enginea.
- **Val ispravaka je unio novi rijedak „race“**, odgođeni upis adrese. Ponovni pregled ga je uhvatio, a ispravak je ušao u Task 12. Ponovni pregled vala vrijedi i kad je val velik.
- **Vlasnik je tijekom završnog pregleda dodao dvije nove značajke:** tab Guide i builder za odabrana oružja. Obje su odmah zapisane u memoriju, a na kraju faze i ovdje.
- **Trajanje:**
  - završni pregled na Fableu: oko 12 minuta i 237 tisuća tokena;
  - val ispravaka na Opusu: oko 40 minuta i 442 tisuće tokena;
  - ponovni pregled vala: oko 18 minuta;
  - Task 12 na Sonnetu: oko 5 minuta;
  - pregled Taska 12 na Opusu: oko 17 minuta.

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
  - **Kada igrati testove G1–G23** (8. 12. 2026., Claudeova preporuka; vlasnik: „Dobro, čekam 1.0“): pričekati 1.0, koji se očekuje do kraja prosinca.
    - Testovi traju 3–4 sata. Ako 1.0 promijeni ono što test mjeri, test bi se ponavljao.
    - Ništa ne čeka na njih, ni 5b ni 5c, a `#/math` pretpostavke već označava kao pretpostavke.
    - Ako 1.0 kasni dulje od otprilike sredine siječnja 2027., testovi se igraju na 0.9.6. Testovi koji provjeravaju kako nešto radi uglavnom vrijede i poslije, pa se nakon 1.0 ponavljaju samo oni čije je područje 1.0 promijenio.
    - Nakon izvoza za 1.0 Claude kaže koje je testove 1.0 pogodio.
  - **Fontovi igre** (mapa `Gameplay/UI/Fonts`, prema vlasniku): Ballet, CrimsonPro, IMFellDWPica i NotoSerif. Stranica sada koristi EB Garamond, odobren u dizajnu. Svi navedeni fontovi postoje i kao besplatni Google Fonts pod licencom OFL, pa vlasnik može odlučiti želi li stranicu bliže igri.
- **Faza 5c:** hosting je GitHub Pages (vlasnik, 7. 12. 2026.). Licenca koda još nije odabrana. Vlasnik je 8. 12. 2026. izabrao B, čist početak, ali objava dolazi tek nakon 1.0 i dorade za 1.0.
- **Git autor prije objave:** commitovi zasad idu s privremenim autorom `Buildfire dev <buildfire-dev@localhost>` (lokalna postavka repozitorija, po izboru vlasnika). Vlasnik je 7. 12. 2026. odredio ime „Bam2bus“ i e-mail s GitHuba; točna adresa potvrđuje se u 5c. Po odluci B (8. 12. 2026.) stara povijest se ne prepisuje. Javni repozitorij počinje novim početnim commitom pod imenom Bam2bus, s noreply adresom, a stara povijest ostaje lokalno kao arhivska grana koja se nikad ne pusha.
- **Možda kasnije: drugi način buildera, „oba oružja zajedno“** (vlasnik, 8. 12. 2026.: „A, oba oružja zajedno, ali za sada ne, MOŽDA poslije ćemo raditi, zapiši pa ako pitam da znam“). Nije u planu nijedne faze.
  - **Ideja:** uz „Build the rest around these weapons“ ide drugi način u kojem su Main i Backup ravnopravni, npr. najveći zbroj Main i Backup DPS-a.
    - Danas vrijedi cilj A, „Main first“: builder gleda Main DPS, a Backup odlučuje samo pri izjednačenju.
    - Današnji gumb već računa sinergiju oružja sa spellovima, gearom i beadovima, onoliko koliko je kalkulator modelira. Drugi način zato mijenja samo cilj, ne i ono što se računa.
  - **Izvedba (Claudeov prijedlog):**
    - novo pravilo ocjenjivanja: pretraga ga već prima kroz `scoreOf` u `src/features/optimizer/builder.ts`;
    - iznad gumba mali prekidač s dvije opcije, npr. „Main DPS | Both weapons“. Izgleda kao dva gumba, a ispod je radio grupa, pa radi s tipkovnicom i čitačem ekrana;
    - tekst prijedloga koji pokazuje oba broja;
    - testovi, kao i za sve ostalo.
  - **Opseg:** kratki dizajn, plan i 3–4 taska, otprilike 2 sata.
  - **Kada:** najbolje prije 5b, jer Guide snima builder. Ako dođe nakon 5b, slike buildera u Guideu treba snimiti ponovno.
  - **Druga značenja „sinergije“, nisu izabrana:**
    - B, Arcana u ocjeni pretrage: vlasnik je to odbio već 6. 12. 2026.;
    - C, ono što kalkulator ne računa (statusi izvan matematike, preživljavanje, municija): teško, jer to treba prvo modelirati i provjeriti u igri.
  - **Stil igre: istraživanje** (8. 12. 2026., na vlasnikov zahtjev; ideja je da builder složi build i po stilu igre: mobilnost, daljina, blizina i kombinacije).
    - **Što igrači pišu.** Izvori su Steam vodiči i rasprave. Reddit alatu nije dostupan, a rasprave o mobilnosti uglavnom su stare 500–800 dana.
      - Kretanje je temelj borbe: dash i skok su glavno izmicanje, a stamina je „najvažniji resurs“ (vodič za početnike, 0.9).
      - Svako oružje ima svoj najbolji domet. Klasa se bira po stilu: Slayer za blizinu, Shadow za daljinu.
      - Česta kombinacija je oružje za daljinu uz oružje za blizinu.
      - Za mobilnost se najčešće spominju Ring of Wings (dash u zraku) i Shadowmist Ring (dash kroz neprijatelje), uz beadove za dash i sprint.
      - Buildovi se slažu i oko parova elemenata (vatra i decay, vatra i munja, decay i led…), a „najboljeg elementa nema“.
    - **Što to znači za Buildfire:**
      - **Daljina i blizina:** kalkulator već računa udaljenost (pad štete, svako oružje na svom dometu), pa stil može postaviti udaljenost.
      - **Mobilnost:** beadovi za dash, sprint i staminu, Ring of Wings, Shadowmist Ring i Long Range Bead su izvan matematike. Builder bi im mogao samo rezervirati mjesta i pokazati koliko DPS-a mobilnost košta. Preživljavanje se ne računa.
      - **Elementi:** filtar „samo vatra“, „samo led“ i sl. je jednostavan.
      - **Kombinacija daljine i blizine** prirodno se veže uz način „oba oružja zajedno“.
    - **Opseg:** veći od samog načina „oba oružja zajedno“. Kad dođe na red, treba mu vlastiti kratki dizajn.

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
