# Buildfire, faza 5a: dorada (dizajn)

**Datum:** 7. 12. 2026.
**Status:** nacrt, čeka odobrenje vlasnika.
**Glavni dizajn:** [2026-12-04-buildfire-design.md](2026-12-04-buildfire-design.md), posebno §7.2 (mobitel), §7.6 (izgled), §9 (kvaliteta) i §12 (faze). Gdje se razlikuju, za fazu 5a vrijedi ovaj dokument.
**Skice (izvan gita):** `.superpowers/brainstorm/237-1796659042/content/`:
- `mobile.html`: traka i tablice na mobitelu;
- `font.html`: font, sa snimkama `font-a|b|c-planner|torments.png`.

**Popis odgođenih stavki:** [STATUS.md](../STATUS.md), odjeljak „Za sljedeće faze“. Ovaj dokument kaže koje stavke ulaze u 5a. Pune opise ima STATUS.

## 1. Namjera i zašto

Faza 5 priprema stranicu za objavu u Witchfire zajednici. Vlasnik ju je podijelio na tri dijela, koji idu ovim redom:

1. **5a, dorada:** ovaj dokument.
2. **5b, Guide:** upute sa snimkama.
3. **5c, objava:**
   - hosting, licenca koda, pravo ime autora u commitovima i deploy s testovima;
   - prije toga osvježavanje podataka za Witchfire 1.0, ako izađe.

Nakon 5a stranica je spremna da se pokaže ljudima:
- radi na mobitelu;
- može se koristiti tipkovnicom i čitačem ekrana;
- brzo se učitava;
- kad nešto pukne, ne ostaje prazna stranica;
- izgled je konačan.

Zadnja točka je razlog zašto 5a ide prva. Guide u 5b snima prave snimke stranice, a vlasnik je tražio da se snimaju „kad je izgled konačan“.

**Stanje danas, snimljeno na 390 px (7. 12. 2026.):**
- Planer je u jednom stupcu, a Main DPS je oko 2.800 px ispod vrha. Nakon svake promjene treba skrolati do dna da se vidi brojka.
- Tablica oružja u Libraryju širi cijelu stranicu na 1.110 px. Omot `.tableWrap` već ima `overflow-x: auto`, ali mu roditelj dopušta da naraste.
- Picker se otvara gotovo preko cijelog ekrana i radi dobro. Stranica Torments je u redu.

## 2. Ciljevi, ne-ciljevi, anti-ciljevi

**Ciljevi**
- **Mobitel (uži od 900 px):**
  - Dok se build uređuje, Main DPS je uvijek na ekranu: u rezultatima ili u traci na dnu.
  - Nijedna stranica na širini 390 px ne klizi u stranu.
- **Font B:** izgled bliži igri (§5.2).
- **Pristupačnost:**
  - fokus nikad ne pada na `<body>`;
  - čitač ekrana čuje promjene;
  - stranica iza otvorenog pickera ne reagira;
  - tablice i polja imaju imena.
- **Brzina:**
  - nijedan JS chunk nije veći od 500 kB;
  - weak spot ne pokreće pretragu na svaki upisani znak;
  - zahtjevi koji više ne trebaju ne zauzimaju worker.
- **Robusnost:**
  - neočekivana greška pokazuje poruku, a ne praznu stranicu;
  - greška pretrage ima „Try again“;
  - Start over i povijest preglednika rade u rubnim slučajevima.
- Sitnice u sučelju i tekstu, kao i ostaci faze 4b, riješene su ili svjesno ostavljene, i to je zapisano u STATUS.

**Ne-ciljevi**
- Guide (5b).
- Hosting, deploy, licenca, autor i osvježavanje podataka (5c).
- Rješenja za R-T3-2 i R-T3-3. Ta su ograničenja prihvaćena.
- Ideja o sinergiji s Prophecies. Vlasnik ju je odbio.
- Nove mogućnosti planera i novi sadržaj.

**Anti-ciljevi** (neuspjeh, iako sve radi)
- **Promijenjen broj.** Engine, optimizer i Torment JSON ostaju isti do bajta.
  - Iznimka su stavke koje mijenjaju samo prikaz broja, npr. rubno zaokruživanje u `formatDps`.
  - Torment JSON čuva postojeći test svježine.
- Natrpan mobilni prikaz.
- Vanjski zahtjevi: fontovi s Google Fontsa ili CDN-a.
- Stari share linkovi koji prestanu raditi.

## 3. Ograničenja

- **Stack ostaje:** React 19, react-router 8.5 (HashRouter), TypeScript 7, Vite 8 (Rolldown), Vitest 5 s jsdomom i CSS Modules s tokenima.
- **Jedine nove ovisnosti su tri paketa fontova, sva tri pod licencom OFL i lokalno hostana:**
  - `@fontsource/im-fell-dw-pica`;
  - `@fontsource/im-fell-dw-pica-sc`;
  - `@fontsource/ballet`.

  Sva tri su na verziji 5.3.1 od 7. 12. 2026.
- Chunk workera ostaje bez podataka.
- Bez analitike, praćenja i vanjskih zahtjeva (glavni dizajn §3).
- Kontrast teksta je najmanje 4,5:1. Izmjereno na tokenima:

  | Tekst | Na podlogama |
  |---|---|
  | `--text` | 13,49–14,86 |
  | `--text-muted` | 5,68–6,26 |
  | `--gold` | 7,60–8,37 |

  `--text-dim` je samo za ukrase i ne smije nositi tekst.

## 4. Pristupi

### 4.1 Podjela faze 5 (odlučio vlasnik)

| Pristup | Za | Protiv |
|---|---|---|
| **A: tri dijela, 5a → 5b → 5c, svaki s dizajnom, planom i spajanjem (odabrano)** | Dorađena stranica može se probati prije snimanja slika za Guide. Objava čeka 1.0. | Više papira. |
| B: jedan veliki plan | Manje koraka. | Nema provjere između dorade i Guidea. |

### 4.2 Main DPS na mobitelu (odlučio vlasnik, `mobile.html`, pitanje 1)

| Pristup | Za | Protiv |
|---|---|---|
| **A: traka na dnu s brojkom i gumbom „Results ↓“ (odabrano)** | Najjednostavnija i zauzima najmanje mjesta. Odgovara glavnom dizajnu §7.2. | Za ostale rezultate treba skrolati. |
| B: kao A, plus promjena od zadnje izmjene | Korisno uz gumbe atributa. | Još jedan broj na malom ekranu. |
| C: ladica sa svim rezultatima preko builda | Rezultati su vidljivi bez gubitka mjesta na stranici. | Najviše posla i najteže za čitač ekrana. |

### 4.3 Tablice na mobitelu (odlučio vlasnik, `mobile.html`, pitanje 2)

| Pristup | Za | Protiv |
|---|---|---|
| **A: tablica klizi u svom okviru, a prvi stupac ostaje lijevo (odabrano)** | Sortiranje i usporedba po stupcu ostaju. Isto rješenje za sve tri tablice. | Dio stupaca vidi se tek nakon pomicanja. |
| B: kartice umjesto redova | Lakše se čita. | Teže je usporediti jedan stupac kroz sva oružja. Sortiranje ide kroz izbornik. |

### 4.4 Font (odlučio vlasnik, `font.html`)

| Pristup | Za | Protiv |
|---|---|---|
| A: EB Garamond posvuda, kao danas | Najčitljivije i bez posla. | Dalje od igre. |
| **B: fontovi igre za naslove, oznake i logo, a tekst i brojke u EB Garamondu (odabrano)** | Lik igre je tamo gdje oko prvo padne, a duži tekst (`#/math`, Guide) ostaje lako čitljiv. | Oko 140 kB fontova više. |
| C: sav tekst u IM Fell DW Pica | Najbliže igri. | Duži tekst se teže čita. IM Fell nema podebljani rez. |

**Odakle fontovi:** UI datoteke igre koriste IM Fell DW Pica u 209 datoteka, Crimson Pro u 37, Noto Serif u 10 i Ballet u 8 (izvoz 0.9.6).

### 4.5 Podaci u zasebnom chunku (Claudeova odluka)

| Pristup | Za | Protiv |
|---|---|---|
| **A: postavka bundlera stavlja `src/data/**` u vlastiti chunk, a biblioteke u drugi, i oba se učitavaju usporedno s glavnim (odabrano)** | Bez promjene koda koji čita `gameData`. Kod, podaci i biblioteke zasebno se spremaju u cache. | Ukupno se preuzima isto. |
| B: dinamički `import()` podataka uz ekran „Loading…“ | Ljuska se prije iscrta. | Treba mijenjati svako mjesto koje čita `gameData`, a svaka stranica ionako odmah treba podatke. |

### 4.6 Provjera u pravom pregledniku (Claudeova odluka)

| Pristup | Za | Protiv |
|---|---|---|
| **A: CDP skripta s instaliranim Edgeom, kao u prijašnjim fazama, i vlasnikov mobitel ako želi (odabrano)** | Bez novih ovisnosti, a radi već tri faze. | Nije dio `npm test`. |
| B: Playwright s e2e testovima | Ponovljivo i može ući u CI. | Nova ovisnost i preuzimanje preglednika. Bolje je odlučiti u 5c, uz CI. |

## 5. Što se gradi

### 5.1 Mobitel (uži od 900 px)

**Traka s Main DPS-om (skica A):**
- **Gdje:** samo u planeru, ispod 900 px, pričvršćena na dno ekrana.
- **Sadržaj:** oznaka „Main DPS · <cilj>“, ista brojka kao u rezultatima i gumb „Results ↓“.
  - Cilj je isti kao u rezultatima: Crowd, Boss ili odabrani neprijatelj.
  - Brojka koristi isti `formatDps`.
- **„Results ↓“:** pomiče stranicu na početak rezultata i premješta fokus tamo.
- **Kad se vidi:** samo dok je sama brojka Main DPS-a ispod ekrana, tj. dok se uređuje build iznad nje.
  - Prati se brojka, a ne početak stupca rezultata. Kontrole cilja stoje oko 340 px iznad brojke, pa bi se traka po početku stupca skrila dok brojka još nije na ekranu, npr. dok se uređuju atributi.
  - Kad je brojka na ekranu ili iznad njega, traka je skrivena. Iznad je kad se čitaju Better swaps ili pretpostavke, a tamo „Results ↓“ ne bi imao smisla.
- **Skriva se i:**
  - kad Main nema rezultat, npr. kad Main nije odabran;
  - dok je picker otvoren.
- **Ne pokriva sadržaj:** stranica dobiva donji razmak jednak visini trake, pa footer ostaje dostupan. Poštuje se `env(safe-area-inset-bottom)`.
- **Izgled:** prema skici A. Podloga je `--panel` s gornjom linijom `--line-strong`. Brojka je zlatna (`--gold-bright`). Oznaka je u stilu `.label` iz fonta B.

**Prijedlog buildera na mobitelu (Claudeova odluka):**
- Danas se gumb „Build the rest around these weapons“ nalazi gore, a prijedlog se otvara na dnu stranice, izvan ekrana.
- Ispod 900 px stranica se zato, kad prijedlog stigne, pomakne do njega, a fokus prelazi na njegov naslov.

**Tablice (skica A):**
- **Na koje se odnosi:** oružja i Gnosis u Libraryju i pretpostavke na `#/math`.
- Svaka tablica klizi vodoravno u svom okviru, a stranica ostaje široka kao ekran. Popravlja se uzrok širenja (roditelj omota), a ne samo omot.
- **Prvi stupac ostaje lijevo:** `position: sticky` s podlogom i desnom linijom. U Libraryju je to ime oružja.
- **Desni rub tablice postupno se zatamnjuje** kao znak da ima još stupaca, kao u skici.
- **„full damage to N m“ ostaje u jednom retku.** To rješava i stavku iz faze 2b.
- **Okvir koji klizi** dostupan je tipkovnicom i ima ime, npr. `role="region"` s `aria-label`.

**Provjera:** sve stranice provjeravaju se na 390 × 844 px. Na svakoj mora vrijediti `scrollWidth` = 390.
- planer: prazan, s buildom i s otvorenim pickerom;
- prijedlog buildera i Better swaps;
- Torments: I, VII i Alpha;
- sve kategorije Libraryja;
- `#/math`;
- stranica „Not found“.

Provjerava se i `.swapRow` ispod 900 px, što je stavka iz faze 4.

### 5.2 Font (B)

Vrijednosti su iz odobrene skice `font.html`, varijanta B:
- **Naslovi `h1`–`h4`:** IM Fell DW Pica, debljina 400, `font-synthesis: none`. Ostala svojstva, npr. verzal i razmak naslova Tormenta, ostaju.
  - **Iznimka su naslovi koji su ime predmeta.** Naslovi kartica u Libraryju (`<h2 className={styles.cardTitle}>`, oko 325 kartica) ostaju u EB Garamondu, debljine 600. Varijanta B kaže da imena predmeta ostaju u EB Garamondu.
  - Naslovi s klasom `.label`, npr. „Settings“, „Modifiers“ i naslov panela buildera, dobivaju font oznaka (SC), kao na snimci B.
- **`.label`:** IM Fell DW Pica SC, bez `text-transform`, razmak slova 0,08 em, veličina 15 px. Danas je 12 px, verzalom, s razmakom 0,22 em.
  - Izvorni tekst oznaka ostaje kakav jest.
  - Plan provjerava da nijedna oznaka ne ovisi o pretvaranju u verzal, npr. kratice.
- **Logo „Buildfire“:** Ballet, 34 px, debljina 400, bez verzala i razmaka slova, boja `--gold-bright`.
- **Sav ostali tekst i sve brojke ostaju u EB Garamondu.**
  - IM Fell ima samo starinske brojke, pa se u njegovim `@font-face` pravilima znamenke izostavljaju: `unicode-range: U+0000-002F, U+003A-FFFF`.
  - Svaka znamenka tako pada na EB Garamond, i u naslovima i u oznakama.
- **Fontovi se učitavaju iz `@fontsource` paketa, bez vanjskih zahtjeva.** Pravila `@font-face` pišu se ručno zbog `unicode-range`. Builder bira način na koji Vite dohvaća datoteke fontova.
- **Provjera na snimkama:**
  - planer, Torments, Library i `#/math` na 1400 px i 1366 × 768 px;
  - zaglavlje s logom na 390 px.

### 5.3 Pristupačnost

- **Fokus nikad ne pada na `<body>`.** Nakon ovih radnji fokus ide na stabilan element, npr. na naslov odjeljka s `tabindex="-1"`:
  - „Remove“ u pickeru;
  - uklanjanje zadnjeg beada;
  - „Dismiss“ na traci linka;
  - „Apply“ u Better swapsu (gumb je onemogućen dok se računa);
  - „Back“ koji zatvara prijedlog buildera (4b N-e).
- **Područja `role="status"` postoje prije nego što dobiju tekst.**
  - Danas se ubacuju već popunjena, pa ih neki čitači preskoče.
  - Odnosi se na traku linka, Better swaps, stranicu Torments i prijedlog buildera.
  - Područje u Better swapsu i na Torments ostaje i kad računanje završi.
- **Promjena rezultata najavljuje se čitaču ekrana (Claudeova odluka):**
  - jedno skriveno polite područje javlja „Main DPS 91.8“;
  - javlja se tek kad se promjene smire, oko 1 s, da ne bude buke.
- **Picker:** dok je otvoren, stranica iza njega je `inert` i ne pomiče se.
- **Imena:**
  - polje udaljenosti dobiva vidljivu labelu;
  - nepoznati Torment dobiva `<h1>`;
  - okvir za zaključavanje beada ne navodi svoje ime dvaput;
  - tablice dobivaju ime (§5.1).
- **Kontrast:** tokeni prolaze (§3). Plan provjerava da `--text-dim` ni prozirnost ne nose tekst.

### 5.4 Brzina

- **Podaci i biblioteke u zasebnim chunkovima (§4.5):**
  - Danas glavni chunk ima 796,5 kB, a podaci su u njemu oko 280 kB.
  - Kad bi se izdvojili samo podaci, ostalo bi oko 505–515 kB. Tu procjenu napravio je provjeravač na postojećem buildu.
  - Zato ista postavka bundlera izdvaja i biblioteke (React, react-dom, react-router, zod, lz-string) u vlastiti chunk.
  - **Cilj:**
    - nijedan chunk nije veći od 500 kB;
    - chunk aplikacije nema ni podatke ni biblioteke;
    - chunk workera ostaje bez podataka.
  - Vrijeme do prikaza planera mjeri se prije i poslije, u headless Edgeu s 4× usporenim CPU-om, i ne smije porasti.
  - Ako mjerenje pokaže da `GameDataSchema.parse` traje dulje od 100 ms, to se zapisuje u STATUS za kasnije. Ne mijenja se u 5a.
- **Automatski čuvar chunka workera:** test koji pada ako uvozi iz `worker.ts` dosegnu `src/data/0.9.6/`. Danas je to ručni grep.
- **Weak spot na stranici Torments:**
  - zahtjev kreće tek 250 ms nakon zadnjeg upisa;
  - dok se čeka, stranica pokazuje „Computing…“, a ne stare kartice;
  - test s ručnim klijentom i dalje mora imati dva zahtjeva koja se preklapaju.
- **Postavke vraćene na staru vrijednost:** kad se postavka vrati na vrijednost koja se još računa, taj se izračun koristi, umjesto da se baci i pokrene ponovno. Ključ za Alphu ne ovisi o redoslijedu modifikatora.
- **Zahtjevi uklonjene stranice:** zahtjevi koji su na čekanju, a još nisu počeli, izbacuju se iz reda workera kad se stranica ukloni. Jedan worker za obje vrste zahtjeva ostaje.
- **Pretraga bez Workera:** prije pretrage koja blokira čeka se jedan frame, npr. dvostruki `requestAnimationFrame`, da se „Computing…“ iscrta.
- **Budžet pretrage:**
  - smanjuje se sa 60.000 na 30.000 poziva, jer stvarna potrošnja je 14–19 tisuća;
  - uvjet je da Torment JSON ostane isti do bajta.
  - Uz to se izvoze zajednički dijelovi iz `search.ts` koje `builder.ts` danas kopira (4b N-f/n4).

### 5.5 Robusnost

- **Error boundary oko ruta:**
  - Neočekivana greška pokazuje kratku poruku i link „Back to planner“, koji otvara prazan planer.
  - Greška u jednoj ruti ne ruši zaglavlje.
- **„Try again“** stoji uz poruke o grešci na stranici Torments, u Better swapsu i u prijedlogu buildera. Ponovni pokušaj ne smije odmah pokazati spremljenu grešku (4b r1, zajednički hook `useOptimizerResult`).
- **Start over i povijest preglednika:**
  - Start over unutar 200 ms od promjene koja čeka upis ne smije preskočiti taj upis.
  - Forward nakon Backa mora ponoviti Start over.
- **Rijedak slučaj pravila F-l** (parkiran u fazi 3, Task 12):
  - Pokuša se test u jsdomu.
  - Ako se ne može pouzdano složiti, slučaj ostaje parkiran i provjerava se u pravom pregledniku (§7).
- **Sitnice iz faze 3:**
  - polje za neuspjelo kopiranje ne otvara se ponovno s autofokusom nakon povratka iz Libraryja;
  - otvoreni link ne pokazuje ni na jedan frame prazan build (`useLayoutEffect`).

### 5.6 Sitnice u sučelju i tekstu

Pune opise ima STATUS „Za sljedeće faze“: blokovi „Faza 5, izgled“ (2b), „Faza 5, sitnice u sučelju i tekstu“ (3 i 4) i „Faza 5“.

- **Rubni brojevi:**
  - `formatDps(99.96)` danas daje „100.0“;
  - razlika od 9,96 % daje „+10.0 %“;
  - sitna razlika daje „+0.0“.

  Ispravak slijedi postojeća pravila formata.
- **Crtica za praznu karticu** je U+2013, a `formatDps` koristi U+2014. Ujednačuje se.
- **Na `#/math`** broj i jedinica, npr. „9.9 m“ i „5 rosary slots“, dobivaju neprelomivi razmak.
- **Library:**
  - oznaka `*` ne pali se kad wiki samo reže decimale, npr. 4,17 prema 4,1;
  - weak spotovi neprijatelja dobivaju čitljiva imena umjesto `Arm_L` i `Skull_LF`;
  - dugačak redak Concelebranta se lomi.
- **Picker:** zatvara se samo ako je i pritisak počeo na pozadini. Danas ga zatvori i povlačenje odabira teksta koje završi na pozadini.
- **Napomene linka:**
  - tekst za negativan, necijeli i prevelik tier arcanuma se ujednačuje;
  - Backup jednak Mainu uz nevaljan Mysterium daje jednu napomenu, a ne dvije.
- **Rosary:**
  - „Add bead“ se ne skriva kad je bead neispunjen;
  - prazan slot „Add bead“ nema kuglicu;
  - okvir `.beadOff` ne prekriva boju kad se prijeđe mišem.
- **Better swaps:** pri prvom računanju odmah se pokazuje „Computing…“, a ne samo naslov.
- **README:**
  - granica linka od 4.096 znakova;
  - najviše 5 napomena u traci;
  - Back poništava „Start over“.

Svaka stavka iz STATUS-a provjerava se u kodu prije nego što uđe u plan. Ono što je već riješeno samo se označi. Primjer: Better swaps od 4b ne dira predmete izvan matematike (plan 4b, odluka 12), pa je R-F-D riješen.

### 5.7 Ostaci faze 4b

- **Panel buildera prema mockupu A** (`.superpowers/brainstorm/916-1796579029/content/builder-placement.html`):
  - brojka od 30 px stoji u istom retku sa sažetkom (danas 44 px u vlastitom retku);
  - raspored i boje redova;
  - razmak napomena.
- **N-a:** kad builder samo popuni oružje ili raste samo Backup ili Demonic, sažetak više ne glasi „Main DPS, now 165 · —“.
- **N-b:** redak Prophecy ne glasi „— on average“ kad je dobitak manji od 0,05 %.
- **N-c:** bead izvan matematike koji nakon spuštanja Gnosisa ostane preko broja slotova ne istiskuje bead u matematici.
- **N-e** (§5.3), **r1** (§5.5) i **N-f/n4** (§5.4).
- **t1:** red „Not in math“ na `#/math` više ne navodi Prophecies kao nekorištene. Builder ih bira po Arcanima, a u DPS ne ulaze.
- **t2:** u §6.10 glavnog dizajna uklanja se ostatak „Prophecies ne ulaze u izračun“.

### 5.8 Sitnice u kodu i testovi koje vrijedi dodati

Pravilo, koje je vlasnik prihvatio: rade se samo kad task ionako dira taj kod. Plan ih pridružuje taskovima po području:
- picker;
- stanje i link;
- pretraga i worker;
- Better swaps;
- stranica Torments;
- Library.

Ostale ostaju u STATUS-u.

## 6. Izvan 5a

- **5b:**
  - tab „Guide“ sa snimkama;
  - poveznica „New here? Read the guide“ na praznom planeru;
  - novi tab u navigaciji.
- **5c:**
  - hosting, licenca koda, prepisivanje autora i deploy s `npm test`;
  - osvježavanje podataka za 1.0.
  - Uz osvježavanje idu stavke skripte za podatke:
    - `NumberOfPellets` postaje obavezan, a pregledaju se i ostala polja sa zadanom vrijednošću;
    - revizije wiki stranica u `meta.json`;
    - ograničenje za `wikiUrl`;
    - zaštita od nepoznatih HTML entiteta;
    - čitljiva greška zod sheme;
    - atomaran upis;
    - dupla usporedba po code pointu;
    - parametar `fireCycle`.
  - Rezultati testova G1–G23, ako stignu.
- **Ostaje otvoreno, bez plana:**
  - prikaz staggera (R11);
  - pitanje imaju li Ascended otpornost na Air (kandidat za test u igri);
  - R-T3-2 i R-T3-3.

## 7. Provjera

- **Svaki task:** `npm test`, typecheck i build prolaze.
- **Na kraju 5a:**
  - **Snimke:**
    - 390 × 844 svih stranica iz §5.1;
    - 1400 × 900 i 1366 × 768 s fontom B.
  - **Pravi preglednik:** headless Edge preko CDP-a, na prozoru visine 768 px.
    - držati strelicu u polju atributa;
    - obrisati broj i upisati novi;
    - otvoriti link, otići u Library i pritisnuti Back;
    - traka se pojavi i skrije;
    - nijedna stranica nije šira od ekrana.
  - **Brojke:** nijedan chunk nije veći od 500 kB, a chunk workera je bez podataka. Torment JSON je isti do bajta.
- **Vlasnik, ako želi:** pokrene `npm run dev -- --host` i otvori adresu „Network“ na svom mobitelu u istoj Wi-Fi mreži.

## 8. Odluke vlasnika (7. 12. 2026.)

- **Podjela faze 5 na 5a, 5b i 5c (§4.1):** „Može A, nastavi“.
- **Opseg 5a i Claudeove odluke o sitnicama u kodu i stavkama skripte za podatke (§5.8, §6):** „Može, sve štima, nastavi sa skicama“.
- **Traka A i tablice A (§4.2, §4.3):** „A, A, nastavi“.
- **Font B (§4.4):** „B, nastavi“.

## 9. Claudeove odluke (vlasnik ih može promijeniti)

1. Traka se vidi samo dok je brojka Main DPS-a ispod ekrana. Skriva se kad Main nema rezultat i dok je picker otvoren (§5.1).
2. Na mobitelu se prijedlog buildera pomakne na ekran i dobije fokus (§5.1).
3. Sve tri tablice imaju prvi stupac koji ostaje lijevo, zatamnjen desni rub i okvir dostupan tipkovnicom (§5.1).
4. Podaci i biblioteke idu u zasebne chunkove kroz postavke bundlera, bez dinamičkog importa. Cilj je da nijedan chunk ne prijeđe 500 kB (§4.5, §5.4).
5. Provjera u pravom pregledniku radi se CDP skriptom, bez Playwrighta u 5a (§4.6).
6. Budžet pretrage je 30.000 poziva, uz isti Torment JSON (§5.4).
7. Promjena rezultata najavljuje se čitaču ekrana nakon oko 1 s mira (§5.3).
8. „Back to planner“ iz error boundaryja otvara prazan planer (§5.5).
9. Mjerenje `GameDataSchema.parse` samo se bilježi i ne mijenja se u 5a (§5.4).
10. Naslovi kartica u Libraryju su imena predmeta, pa ostaju u EB Garamondu, debljine 600 (§5.2).

Točke 1, 4 i 10 dorađene su nakon provjere dizajna (7. 12. 2026.). Provjeravač je pitao koja točno granica skriva traku, kojim fontom idu naslovi s imenom predmeta i je li sam izdvojeni chunk s podacima dovoljan za cilj od 500 kB.

## 10. Ostavljeno builderu

- Točan CSS, struktura komponenti te tehnika za vidljivost trake (IntersectionObserver ili drugo) i za `inert`.
- Kako Vite dohvaća datoteke fontova (§5.2).
- Točni tekstovi poruka, npr. u error boundaryju, i rubna pravila formata brojeva, u skladu s postojećima.
- Raspored stavki po taskovima. Procjena je oko 11 taskova:
  - font;
  - traka;
  - tablice;
  - error boundary i „Try again“;
  - fokus i najave;
  - picker i imena;
  - podaci u chunku i čuvar workera;
  - zahtjevi optimizera i budžet;
  - povijest i link;
  - brojevi i tekstovi;
  - panel buildera i ostaci 4b.
