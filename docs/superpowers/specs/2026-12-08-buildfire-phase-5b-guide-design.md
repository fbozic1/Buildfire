# Buildfire, faza 5b: Guide — dizajn

**Datum:** 8. 12. 2026.
**Status:** nacrt za odobrenje vlasnika.
**Polazište:** glavni spec ([2026-12-04-buildfire-design.md](2026-12-04-buildfire-design.md)) i faza 5a, spojena u `main` (`b5fdd54`).
**Mockup:** `.superpowers/brainstorm/565-1796748881/content/guide-step-layout-v2.html` (izvan gita).

## 1. Namjera

Vlasnik je 6. 12. 2026. tražio upute za korištenje stranice, sa slikama, na vlastitom tabu: „Kada sve napravimo, budeš napravio upute kako se koristi i stavio ih na stranicu sa slikama…“

**Zašto:** novi igrači ne znaju kako Buildfire radi. Nešto mogu otkriti i sami, ali ne bi bili sigurni.

Guide objašnjava kako se stranica koristi. Kako se računa objašnjava `#/math` („How it's calculated“), a Guide na njega upućuje. Čitatelj poznaje Witchfire (Gnosis, Mysterium, Torment), pa Guide ne objašnjava igru (§8, odluka 1).

## 2. Ciljevi, ne-ciljevi, anti-ciljevi

**Ciljevi:**

- Za otprilike pet minuta čitanja novi igrač složi prvi build, pročita svoj DPS i zna gdje su builder, Better swaps, dijeljenje linka, Torments i Library.
- Svaki korak ima izrez snimke sa zlatnim brojevima i popis s istim brojevima ispod (mockup, varijanta B).
- Ispod 900 px, gdje aplikacija prelazi u mobilni raspored, prikazuju se izrezi snimljeni u mobilnom rasporedu, da ne budu sitni.
- Sve snimke i položaji brojeva nastaju jednom naredbom, `npm run guide:shots`. Nakon 1.0 ili promjene izgleda ponovno se snime bez ručnog rada.
- Tab „Guide“ u navigaciji i poveznica „New here? Read the guide“ na praznom planeru.

**Ne-ciljevi:**

- potpuni priručnik sa svakom kontrolom (vlasnik je izabrao brzi početak);
- objašnjenje formula, jer je to `#/math`;
- video, animacije ili obilazak unutar same aplikacije;
- prijevod: stranica je na engleskom;
- snimanje u CI-ju ili pri svakom buildu.

**Anti-ciljevi.** Ovo bi bio neuspjeh i kad sve ostalo radi:

- tekst koji navodi brojke iz igre, pa zastari s 1.0;
- zlatni broj koji ne pokazuje na pravo mjesto;
- slike koje usporavaju planer ili druge stranice;
- sitne, nečitljive slike na mobitelu;
- Guide koji ponavlja `#/math`;
- novi paket, runtime ili dev.

## 3. Ograničenja

- Tekst je na engleskom, s fontom B kao ostatak stranice. Imena iz sučelja pišu se točno kao u aplikaciji, podebljano.
- Nema novih paketa. Skripta radi pod postojećim `tsx`-om i koristi Nodeove `fetch` i `WebSocket` (Node 26).
- Skripta se pokreće ručno, na vlasnikovom računalu (Windows). Preglednik je Edge na uobičajenom putu (`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`). Drugi put može se zadati varijablom okoline `GUIDE_BROWSER`.
- **Procesi:**
  - Skripta nikad ne dira port 5173, na kojem radi vlasnikov dev server.
  - Pokreće vlastiti `vite preview --port 5174 --strictPort` nad svježim buildom. Ako je 5174 zauzet, staje s porukom i ništa ne gasi.
  - Gasi samo procese koje je sama pokrenula, po PID-u, i na kraju provjeri da su 5174 i njezin port za debugiranje slobodni. Nikad ne gasi po imenu procesa.
- Headless Edge radi s vlastitim profilom u privremenoj mapi i vozi se preko CDP-a u stvarnom vremenu, bez `--virtual-time-budget`, da se snime i odgovori workera.
- Slike su u repozitoriju i uvoze se kroz Vite. Dobivaju hashirana imena i rade s `base: "./"`, dakle i na GitHub Pagesu u 5c.
- **Proračun veličine:** WebP, najviše 200 kB po slici i 2,5 MB ukupno. Skripta staje s porukom ako je proračun premašen, da ne naraste neprimjetno.
- Slike se učitavaju samo na `#/guide`, lijeno (`loading="lazy"`), uz zadane `width` i `height`, da se stranica ne pomiče dok se učitavaju.
- `data-raw/` se ne dira. Datoteke su UTF-8 s LF.
- Testovi, typecheck i build ostaju čisti, i nijedan chunk nije veći od 500 kB.

## 4. Pristupi

**Opseg** (vlasnik: „A, brzi početak“):

- **A. Brzi početak: prvi build u 5 koraka i kratki odjeljci, oko 10 izreza. Izabrano.**
- B. Potpuni priručnik sa svakom kontrolom i 25 ili više slika. Odbijeno: dulje se čita i teže održava.

**Izgled koraka** (mockup; vlasnik: „B, izrez s brojevima“):

- A. Izrez i tekst koji imenuje gumbe.
- **B. Izrez sa zlatnim brojevima i popisom s istim brojevima ispod. Izabrano.**
- C. Dva stupca, tekst lijevo i slika desno. Odbijeno: slika je manja.

**Kako nastaju snimke** (Claudeov izbor, jer je vlasnik tehnički dio prepustio Claudeu):

- **A. Skripta snima izreze i zapisuje položaje brojeva u datoteku, a stranica crta slike i brojeve iz nje. Izabrano.** Svaka promjena izgleda ili podataka rješava se jednom naredbom, a brojevi ostaju na mjestu jer se računaju iz položaja elemenata na stranici.
- B. Snimke jednom, a brojevi ručno. Odbijeno: nakon 1.0 sve se ponavlja ručno, a brojevi se pomiču.
- C. Prave komponente planera unutar Guidea, bez snimki. Odbijeno: komponente ovise o stanju planera i workeru, interakciju bi trebalo isključiti, a svaka promjena aplikacije mogla bi slomiti Guide. Vlasnik je tražio slike.

## 5. Odluke vlasnika

1. **Guide, tab i poveznica** (6. 12. 2026., „Može Guide, i link na praznom planeru“): tab „Guide“, ruta `#/guide`, tekst na engleskom, poveznica „New here? Read the guide“ na praznom planeru.
2. **Opseg:** brzi početak („A, brzi početak“).
3. **Izgled koraka:** izrez sa zlatnim brojevima i popisom ispod („B, izrez s brojevima“).
4. **Sadržaj** iz §6.1 („Može, sadržaj štima, nastavi“).
5. **Izvedba** je Subagent-driven, kao dosad („Kako smo i do sada sa agentima“).

## 6. Dizajn

### 6.1 Sadržaj

Stranica ima naslov „Guide“ i dvije uvodne rečenice: Buildfire računa što build radi iz brojki same igre, a formule su na „How it's calculated“.

Primjer je isti kroz cijeli Guide: Midas kao Main, Cricket kao Backup i Vulture kao Demonic, na Gnosisu V, s Mysteriumom III. Puni build je ono što builder predloži za ta oružja, pa priča ide redom: odaberi oružja, pusti buildera da složi ostalo, pročitaj DPS.

**Stanja za snimke.** Oba nastaju pravilom, bez ručno biranih predmeta. Ručno su izabrani samo tri oružja, Gnosis V i Mysterium III.

- **Početno stanje:** oružja, Gnosis i Mysterium iz primjera, a sve ostalo prazno, sa zadanim vrijednostima planera.
- **Puno stanje:** početno stanje nakon što builder složi ostatak i pritisne se Apply (§6.3).

| Snimka | Stanje |
|---|---|
| korak 1, Gnosis | puno |
| korak 2, Firearms | početno |
| korak 3, picker | početno, otvoren picker za „Add bead“ |
| korak 4, Attributes i Torment | puno |
| korak 5, rezultati i traka s mobitela | puno |
| Make it better, Better swaps | početno: prazni slotovi daju redove „empty → …“ s dobitkom |
| Make it better, prijedlog buildera | početno, nakon klika na gumb buildera, prije Applyja |
| Share your build | puno, s linkom za stariju verziju igre (§6.3) |
| Torments | `#/torments/i` |
| Library | `#/library/weapons` |

**Your first build in 5 steps:**

1. **Set your Gnosis.** Izrez je odjeljak Gnosis. Tekst kaže da Gnosis određuje broj slotova za rosary i Prophecies.
2. **Choose your weapons.** Izrez je odjeljak Firearms, s gumbom buildera, kao u mockupu. Brojevi: Main, Backup, Demonic, Mysterium i „Build the rest around these weapons“.
3. **Add spells, gear and beads.** Izrez je otvoreni picker za „Add bead“. Brojevi: polje za pretragu, promjena Main DPS-a uz predmet i uvjeti beada. Tekst kaže da se klikom na slot otvara popis, a svaki predmet pokazuje koliko mijenja Main DPS. Jedna rečenica kaže da Arcana i Prophecies niže na stranici rade isto.
4. **Enter your attributes.** Izrez su odjeljci Attributes i Torment. Brojevi: polje atributa, napomena o uvjetima beadova („Meets all bead requirements“ ili „… needs …“) i izbor Tormenta. Tekst kaže da beadovi traže atribute i da se bira Torment koji se igra.
5. **Read your DPS.** Izrez je stupac s rezultatima. Brojevi: cilj (Crowd, Boss ili neprijatelj), udaljenost, weak spot, Main DPS, Backup i Demonic te time to kill. Ispod je mala slika trake s mobitela, uz rečenicu da traka pokazuje Main DPS dok rezultati nisu na ekranu.

**Ostali odjeljci:**

- **Make it better.** Dva izreza:
  - Better swaps, s redom zamjene i njezinim dobitkom te gumbom Apply;
  - prijedlog buildera, s novim Main DPS-om, promijenjenim retkom te gumbima Apply i Cancel.
  - Tekst kaže da Apply mijenja build, a Back u pregledniku vraća prijašnji.
- **Share your build.** Izrez je vrh planera s gumbom „Copy link“ i trakom s napomenama za link napravljen za stariju verziju igre. Tekst kaže da adresa uvijek nosi cijeli build, da ga „Copy link“ kopira i da stari ili promijenjeni link otvara build s napomenama.
- **Torments.** Izrez je stranica Tormenta s popisom i prvom karticom. Tekst kaže da za svaki Torment postoje tri najbolja builda za Crowd i za Boss, svaki s drugim Main oružjem, i da ih „Open in planner“ otvara u planeru.
- **Library and How it's calculated.** Izrez je Library s tabovima, pretragom i početkom tablice oružja. Tekst kaže da Library ima svako oružje, predmet i neprijatelja s brojkama, a „How it's calculated“ formule i pretpostavke.

Tekst ne navodi brojke iz igre. Brojke su samo na snimkama.

### 6.2 Izgled stranice

- **Naslovi:** `h1` „Guide“, `h2` za „Your first build in 5 steps“ i ostale odjeljke, `h3` za pet koraka.
- **Slika koraka** je `<figure>` s `<picture>`. Do 900 px prikazuje se mobilna verzija, a šire računalna. Slika ima `width`, `height`, `alt` i `loading="lazy"`. Nikad nije veća od svoje prirodne CSS veličine, a na užem prozoru se smanjuje.
- **Zlatni brojevi** su elementi preko slike, postavljeni u postocima. Svaki ima položaj za obje verzije slike, a prava verzija bira se istim media queryjem kao i slika. Brojevi su `aria-hidden`, jer isto značenje nosi popis.
- **Popis ispod slike** je `<ol>` sa zlatnim kružićem i podebljanim imenom iz sučelja, kao u mockupu.
- **Bez sadržaja na vrhu:** stranica je kratka, a sidra se ne slažu s hash rutama.

### 6.3 Skripta `npm run guide:shots`

**Postupak:**

1. `npm run build`, pa vlastiti preview na portu 5174 (§3).
2. Headless Edge, vozi se preko CDP-a.
3. Za svaku snimku i svaku verziju:
   - postavi se prozor: računalo 1366 × 768, mobitel 390 × 844 s `mobile: true`, oboje s `deviceScaleFactor` 2;
   - otvori se stanje kroz link aplikacije. Skripta ga gradi istim kodom kao aplikacija (`encodeLink`), jer `tsx` uvozi module iz `src`;
   - izvedu se potrebni klikovi, npr. otvaranje pickera ili gumb buildera;
   - čeka se da se fontovi učitaju (`document.fonts.ready`) i da nigdje ne piše „Computing…“;
   - pravokutnik izreza uzima se iz imenovanog elementa stranice, npr. odjeljka, a položaji brojeva iz središta ili kuta imenovanih ciljnih elemenata, kao postotak izreza;
   - izrez se snima kao WebP.
4. Slike se zapisuju u `src/features/guide/shots/`, kao `<id>-desktop.webp` i `<id>-phone.webp`. Uz njih ide opis `src/features/guide/shots.json`: za svaku snimku i verziju datoteka, širina, visina i brojevi `{ n, x, y }` u postocima.
5. Edge i preview gase se po PID-u, a skripta provjeri da su portovi slobodni.

**Puno stanje nastaje svaki put iznova, kroz sučelje** (§6.1):

- Skripta otvori početno stanje na računalnoj veličini i klikne „Build the rest around these weapons“.
- Čeka da nestane „Computing…“ i da se pokaže prijedlog. Tada snimi prijedlog buildera.
- Zatim pritisne Apply i pročita adresu iz `location.hash`. Ta adresa je puno stanje za sve ostale snimke, i na računalu i na mobitelu.
- Tako snimke prolaze istim putem kao igrač, a nakon 1.0 puno stanje dolazi iz novih podataka bez ručnog rada.
- Builder je deterministički, pa isti podaci daju isti build.

**Link za stariju verziju igre** (Share your build):

- Skripta adresu punog stanja dekodira kodom aplikacije (`decodeLink`) i ponovno kodira sa starijom verzijom. `encodeLink(state, gameVersion)` već prima verziju kao parametar, pa aplikaciju ne treba mijenjati.
- Starija verzija je konstanta u skripti, `GUIDE_OLD_VERSION`, sada `"0.9.5"`. Skripta provjeri da je starija od `CURRENT_GAME_VERSION` i inače staje s porukom.
- Traka s napomenama pokazuje što aplikacija inače kaže za takav link. Tekst Guidea je ne citira.

**Greške:** skripta staje s jasnom porukom ako:

- ciljni element nije pronađen;
- broj pada izvan svog izreza;
- proračun veličine je premašen.

Zapisuje se tek kad su sve snimke uspjele: prvo u privremenu mapu, a zatim se premješta na mjesto, da ne ostane pola starih i pola novih slika.

### 6.4 Poveznica na praznom planeru

- U retku sa „Start over“, lijevo, stoji poveznica „New here? Read the guide“ na `#/guide`.
- Vidi se dok build nema Main oružje, a nestaje čim ga dobije.
- To je prvo što novi igrač vidi, i na računalu i na mobitelu (§8, odluka 5).

### 6.5 Navigacija

- `NAV_ITEMS` dobiva četvrti tab, `{ to: "/guide", label: "Guide" }`, iza Libraryja.
- Na 390 px zaglavlje i dalje mora stati u širinu ekrana.
  - Izmjereno na snimci iz završne provjere 5a: tri taba završavaju oko x = 233 px. „Guide“ s razmakom dodaje oko 70 px, pa red završava oko 300 px, unutar 358 px širine sadržaja. Stane i na 360 px, uz 328 px širine sadržaja.
  - Ako u pravom pregledniku ipak ne stane, smanjuje se samo razmak između tabova. Natpisi, font i logo ostaju kako su odobreni u 5a, a drugog reda nema.

### 6.6 Pristupačnost

- Brojevi na slici su `aria-hidden`. Isto značenje nosi `<ol>` ispod slike.
- `alt` kratko opisuje što izrez pokazuje, npr. „The Firearms section with Midas as Main, Cricket as Backup and Vulture as Demonic.“
- Tamni broj na zlatnoj podlozi ima kontrast iznad 4,5:1.
- Redoslijed naslova je `h1` → `h2` → `h3`.

### 6.7 Testovi

- `#/guide` prikazuje `h1` i sve naslove odjeljaka i koraka. Navigacija ima „Guide“, a na `#/guide` taj tab ima `aria-current`.
- Svaka slika na stranici ima zapis u `shots.json`, s obje verzije.
- Popis ispod slike ima onoliko stavki koliko opis ima brojeva, numeriranih od 1, i to vrijedi za obje verzije.
- Svaka slika ima neprazan `alt`.
- Prazan planer pokazuje poveznicu na `#/guide`. Kad se odabere Main oružje, poveznica nestaje.
- Čisti dijelovi skripte imaju testove: izračun izreza i postotaka, provjera opisa (zod, koji je već u projektu) i proračun veličine.
- Pravi preglednik u završnoj provjeri provjerava:
  - `scrollWidth` 390 na `#/guide` i na planeru s poveznicom;
  - da se slike učitavaju i da brojevi stoje na mjestu (snimke se pregledavaju);
  - da zaglavlje s četiri taba stane na 390 px;
  - da u konzoli nema grešaka.

### 6.8 Održavanje

- Nakon osvježavanja podataka za 1.0 (5c) ili promjene izgleda pokreće se `npm run guide:shots`, slike se pregledaju i commitaju.
  - Pri osvježavanju za 1.0 `GUIDE_OLD_VERSION` postaje prethodna verzija, `"0.9.6"`.
  - Ako neko od tri oružja iz primjera nestane ili promijeni ime, skripta staje s porukom, a primjer se mijenja.
- Ako ikad dođe način buildera „oba oružja zajedno“ ili stil igre (STATUS, „Kasnije“), snimke se ponovno snime, a tekst dobiva rečenicu.

## 7. Ostavljeno graditelju

- točni elementi za izreze i ciljevi brojeva, unutar sadržaja iz §6.1;
- točan engleski tekst: kratak, s imenima iz sučelja podebljanima i bez brojki iz igre;
- kvaliteta WebP-a, unutar proračuna;
- točan oblik `shots.json`;
- detalji CDP-a i imena datoteka.

## 8. Claudeove odluke

Vlasnik ih može ispraviti.

1. Čitatelj poznaje igru, a Guide objašnjava stranicu.
2. Jedan primjer kroz cijeli Guide: Midas, Cricket i Vulture na Gnosisu V, s Mysteriumom III. Puni build je builderov prijedlog za njih.
3. Tekst ne navodi brojke iz igre, pa ne zastarijeva s 1.0.
4. Mobilne verzije izreza prikazuju se do 900 px, kao mobilni raspored aplikacije (prikazano u mockupu).
5. Poveznica stoji u retku sa „Start over“ i vidi se dok build nema Main oružje (prikazano u mockupu).
6. Tab „Guide“ je zadnji u navigaciji (prikazano u mockupu).
7. Na vrhu stranice nema sadržaja.
8. Skripta snima na zahtjev, a ne pri svakom buildu ni u CI-ju.
9. Slike se uvoze kroz Vite.
10. Proračun: najviše 200 kB po slici i 2,5 MB ukupno, a skripta staje iznad toga.
11. Arcana i Prophecies dobivaju jednu rečenicu u koraku 3.
12. Traka s mobitela dobiva vlastitu malu sliku u koraku 5, vidljivu na svim širinama.
13. Snimke kreću iz dva stanja izvedena pravilom: početnog (samo oružja, Gnosis i Mysterium) i punog (builderov prijedlog, primijenjen). Better swaps i prijedlog buildera snimaju se na početnom stanju, jer na punom vjerojatno nemaju što predložiti (§6.1).
14. Puno stanje skripta svaki put dobiva kroz sučelje: gumb buildera, Apply i adresa iz preglednika (§6.3).
15. Link za stariju verziju gradi se kodom aplikacije, s konstantom `GUIDE_OLD_VERSION` (§6.3).
16. Ako četvrti tab ne stane, smanjuje se samo razmak između tabova (§6.5).
