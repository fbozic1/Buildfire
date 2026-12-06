# Buildfire, faza 4b: builder oko odabranih oružja (dizajn)

- **Datum:** 6. 12. 2026.
- **Status:** odobren 6. 12. 2026. („Može, odobreno, nastavi“).
- **Veze:**
  - glavni spec [2026-12-04-buildfire-design.md](2026-12-04-buildfire-design.md), osobito §6.10 (optimizer) i §7.2 (planer);
  - [plan faze 4](../plans/2026-12-06-buildfire-phase-4-optimizer.md), čija je pretraga temelj ovog buildera;
  - [STATUS](../STATUS.md), „Sljedeći koraci“, točka 3 (4b);
  - mockup koji je vlasnik odobrio: `.superpowers/brainstorm/916-1796579029/content/builder-placement.html`, varijanta A.

## 1. Namjera

Vlasnik je 6. 12. 2026. tražio sljedeće. Igrač odabere Main i Backup te unese Gnosis, atribute i Mysterium svakog oružja. Stranica zatim sama složi najbolji build za ta oružja.

Cilj je najtočniji mogući rezultat za igračev vlastiti lik. Torment buildovi iz faze 4 su generički: atributi su točno ono što traže beadovi, a svaki predmet ima Mysterium III. Builder je osoban: računa s igračevim atributima, Gnosisom i Mysteriumom oružja.

Vlasnik je isti dan dodao još jedan zahtjev: Prophecies neka se biraju same, i u builderu i u Torment buildovima. Razlog je sinergija oružja i spellova s Arcanama: Prophecies određuju koja se Arcana mogu pojaviti u runu.

## 2. Ciljevi, ne-ciljevi i anti-ciljevi

**Ciljevi:**

- Jedan klik u planeru predloži najbolji build oko odabranih oružja. Računa se s igračevim atributima, Gnosisom i Mysteriumom te s postavkama planera: Torment, cilj, varijanta, udaljenost i weak spot.
- Igrač vidi svaku promjenu i novu brojku prije nego što se išta promijeni. Zatim bira Apply ili Cancel, a Back poništava Apply.
- Rezultat se slaže s Better swapsom. Nakon Applyja Better swaps ne nalazi pozitivnu zamjenu u slotovima koje builder kontrolira.
- Builder i Torment buildovi popune Prophecy slotove onim Prophecies čija Arcana najviše pomažu tom buildu (6.10).

**Ne-ciljevi:**

- Builder ne mijenja oružja koja je igrač odabrao: Main, Backup ako je odabran i Demonic ako je odabran.
- Arcana ne ulaze u build. Nalaze se nasumično tijekom runa, pa ih igrač i dalje dodaje ručno kad ih nađe. Builder ih samo spominje uz Prophecy, kao „Arcana koja vrijedi tražiti“.
- Ne dira melee ni incense, kao ni predmete izvan matematike.
- Ne zna što je igraču dostupno. Ne poznaje dostupnost po Gnosisu, a nema ni popis „imam / nemam“. Svi predmeti su dostupni, kao kod Torment buildova (odluka 3 faze 4).
- Nema lokota po slotu. Vlasnik je odbio opciju C, a lokoti mogu doći kasnije.
- Ne modelira preživljavanje.

**Anti-ciljevi.** Ovo bi bio neuspjeh i kad sve ostalo radi:

- Prikazan je prijedlog koji pripada starijem stanju planera, ili Apply primijeni takav prijedlog.
- Brojka u prijedlogu razlikuje se od one koju planer pokaže nakon Applyja.
- Builder bez upozorenja izbaci igračev bead za preživljavanje ili neki drugi predmet izvan matematike.
- Stranica se zamrzne ili računanje traje dulje od 2 s na prosječnom laptopu.
- Builder predloži build slabiji od trenutnog.

## 3. Ograničenja

Vrijede sva globalna ograničenja plana faze 4:

- jezik sučelja i koda je engleski;
- TypeScript `strict` i `noUncheckedIndexedAccess`;
- nema novih paketa ni mrežnih zahtjeva;
- nema trajnog spremanja;
- izgled iz `tokens.css`, uz kontrast najmanje 4,5:1;
- pristupačnost;
- podaci samo iz `gameData`, a engine samo kroz `src/engine/index.ts`;
- optimizer je čist i determinističan;
- ništa nikad ne baca grešku i ne prikazuje `NaN`;
- testovi koriste `userEvent`;
- jedna pretraga traje manje od 2 s;
- commitovi bez atribucije;
- datoteke su UTF-8 s LF krajevima.

Dodatno vrijedi:

- Engine se ne mijenja.
- Chunk workera ostaje bez podataka igre.
- Format linka se ne mijenja. Prijedlog nije u linku, a nakon Applyja build u linku stoji kao i inače. Prophecies su već dio builda i linka (`prophecies[]`).
- Ovaj dizajn mijenja glavni spec §6.10, redak „Optimizer nikad ne bira Arcana ni Prophecies“. Prophecies se sada biraju, a Arcana i dalje ne (odluka vlasnika 6). Plan uključuje i izmjenu tog retka u specu.

## 4. Razmotreni pristupi

**Gdje builder živi** (vlasnik: „Može A, nastavi“):

- **A. Gumb u planeru. Izabrano.** Svi ulazi već su u planeru, a rezultat se pojavi uz brojke. Back poništava Apply, a link se može podijeliti.
- B. Zaseban tab „Builder“. Odbijeno, jer ponavlja pola planera: igrač bi svoj lik unosio dvaput, a dva obrasca trebalo bi držati usklađenima.

**Što builder smije mijenjati** (vlasnik: „A“):

- **A. Sve što utječe na DPS, a ono izvan matematike ostaje. Izabrano.**
- B. Samo prazne slotove. Odbijeno, jer tada rezultat nije najbolji build oko oružja.
- C. Sve, uz lokot na svakom slotu. Za sada odbijeno: to je novo sučelje, a lokoti bi promijenili format linka.

**Izgled** (vlasnik: „Može A, nastavi“, na mockupu):

- **A. Gumb ispod oružja, a prijedlog u stupcu s rezultatima, sa svakom promjenom u svom retku. Izabrano.**
- B. Builder kao dio panela Better swaps. Odbijeno: promjene su skrivene, a gumb je daleko od oružja.
- C. Pregled na samim slotovima. Odbijeno: stranica je tada najbučnija, a to je i najviše posla.

**Prophecies i Arcana** (vlasnik: „Može, samo Prophecies“):

- **A. Samo Prophecies, rangirane po Arcanima koja mogu donijeti. Izabrano.**
- B. Uz Prophecies i Arcana u buildu, kao najbolji mogući slučaj. Odbijeno: Arcana su nasumična u runu, pa bi brojka obećavala ono što igrač vjerojatno neće imati.
- C. Ni jedno ni drugo, kao u fazi 4. Odbijeno, jer vlasnik želi sinergiju.

**Kako se računa** (moj izbor, jedini razuman put):

- **Ista pretraga kao Torment buildovi faze 4, s igračevim ograničenjima, u Web Workeru. Izabrano.** Pretraga prvo puni build korak po korak, uz tri najbolje grane odjednom. Zatim lokalno isprobava pojedinačne, dvostruke i trostruke zamjene.
- Ponavljanje Better swapsa dok ima dobitka. Odbijeno, jer zapne na lokalnom vrhu: u fazi 4 takva pretraga promašivala je najbolji build za do 7,4 %.
- Iscrpna pretraga. Odbijeno: stotine tisuća buildova znače desetke sekundi u pregledniku.

## 5. Odluke vlasnika

1. **Cilj A, „Main first“** (6. 12. 2026., prije faze 4): najveći Main DPS. Pri izjednačenju odlučuje Backup DPS, zatim šteta Demonica po punjenju.
2. **Builder je zasebna, nova značajka** (6. 12. 2026.). Nije dio Better swapsa ni Torment buildova faze 4.
3. **Gdje živi:** gumb u planeru.
4. **Što mijenja:** sve što utječe na DPS. Predmeti izvan matematike ostaju, a Demonic ostaje ako je odabran.
5. **Izgled:** varijanta A s mockupa.
6. **Prophecies da, Arcana ne** („Može, samo Prophecies, dodaj test u vodič, nastavi“).
   - Builder i Torment buildovi sami popune Prophecy slotove.
   - Ocjena Prophecy je prosjek dobitka svih njezinih Arcana. Arcana izvan matematike računaju se kao 0.
   - Arcana ostaju ručna.
   - U vodič za testove u igri dodan je test G23, koji provjerava kako igra bira Arcana iz Prophecies.

## 6. Ponašanje

### 6.1 Gumb

- **Mjesto:** odjeljak Firearms, odmah ispod kartica oružja, preko cijele širine stupca.
- **Tekst:** „Build the rest around these weapons“. Ispod gumba stoji redak: „Picks spells, items, beads and Prophecies for your attributes and Gnosis.“
- **Bez Maina:** gumb je onemogućen i ispod njega piše „Choose a Main weapon first.“ (povezano s gumbom kroz `aria-describedby`).
- **Dok računa:** gumb je onemogućen, a `role="status"` javlja „Computing the build…“.

### 6.2 Ulazi

Sve dolazi iz trenutnog stanja planera:

- **Main** je obavezan i ostaje.
- **Backup:**
  - ako je odabran, ostaje;
  - ako je prazan, builder bira najboljeg po Backup DPS-u na drugom cilju, kao Torment buildovi. Tako izabran Backup dobiva Mysterium III (6.4).
- **Demonic:**
  - ako je odabran, ostaje;
  - ako je prazan, builder bira najboljeg po šteti po punjenju.
- **Mysterium oružja:** onaj koji je igrač postavio.
- **Gnosis** određuje broj slotova u rosaryju.
- **Atributi** su igračevi i ne mijenjaju se. Ulaze samo beadovi čije uvjete atributi ispunjavaju, po istom pravilu kao u Better swapsu (spec §6.10).
- **Postavke planera** ostaju kakve jesu: Torment, cilj (Crowd, Boss ili odabrani neprijatelj), varijanta, udaljenost i weak spot.

### 6.3 Što builder mijenja, a što čuva

- **Mijenja:**
  - light spell, heavy spell, relic, fetish, ring i beadove. Postavlja samo predmete koji su u matematici, tj. kojima `itemMathStatus` nije `not-in-math`;
  - Prophecies, prema 6.10.
- **Polazi od igračevog builda.**
  - Igračev predmet u matematici ostaje na svom Mysteriumu.
  - Zamijeni ga ili ukloni samo ako to podiže brojke (6.6).
  - Ništa se ne gradi ispočetka, pa ostaje i spell koji igrač koristi zbog izravne štete, jer nju matematika ne broji. Iznimka je kad ga neki drugi spell nadmaši.
- **Čuva:**
  - svaki predmet izvan matematike koji je igrač stavio. Na primjer, bead za preživljavanje ostaje i zauzima svoj slot u rosaryju;
  - Arcana koja je igrač dodao. Ona ostaju u buildu i ulaze u izračun, kao i inače u planeru;
  - melee, incense i odabrana oružja.
- **Prazni slotovi:** slot za koji nijedan predmet ne podiže brojke ostaje prazan. Builder smije i isprazniti slot ako to podiže brojke.

### 6.4 Mysterium

- Svaki spell i predmet koji builder postavi, u prazan slot ili umjesto igračevog, dobiva Mysterium III.
- Isto vrijedi za Backup koji builder sam izabere. Demonic nema Mysterium.
- Predmeti koje builder zadrži zadržavaju svoj Mysterium. Builder nikad ne nudi isti predmet samo s drugom razinom, jer Mysterium igrač podiže u igri, a ne u planeru.
- Oružja koja je igrač odabrao zadržavaju njegov Mysterium.
- **Posljedica:** novi spell na razini III može nadmašiti igračev spell na nižoj razini. Danas to vrijedi za tri spella kojima Mysterium mijenja učinak: Burning Stake, Stigma Diabolicum i Stormball. Kad zamijenjeni predmet ima Mysterium niži od III, redak u prijedlogu to kaže, npr. `Heavy spell  Burning Stake (Mysterium 0) → Iron Cross (Mysterium III)`.

### 6.5 Ocjena i izjednačenja

- Ocjena je Main DPS (sustained) na cilju planera, prema pravilu A. Isto vrijedi i pod Tormentom VII, kao u Better swapsu.
- Kod izjednačenja redom odlučuju:
  1. Backup DPS;
  2. Demonic po punjenju;
  3. manje korištenih pretpostavki;
  4. ime, abecedno (`Intl.Collator("en")`);
  5. pozicija (R-P4 iz faze 4).

### 6.6 Pretraga

- **Jezgra** dolazi iz `src/features/optimizer/search.ts`. Umjesto zadanih postavki Tormenta koristi igračeva ograničenja:
  - oružja su zadana;
  - atributi su nepromjenjivi;
  - Mysterium je kao u 6.4;
  - u svakom slotu koji builder kontrolira kandidati su igračev predmet (na svom Mysteriumu), drugi predmeti u matematici (na Mysteriumu III) i prazan slot;
  - igračev trenutni build i sam je kandidat. Plan odlučuje kreće li lokalna pretraga i od njega.
- **Nikad lošije od trenutnog:**
  - Promjena se nudi samo ako raste Main DPS, Backup DPS ili Demonic po punjenju, i to za više od 1e-9, redom iz 6.5: Main, pa Backup, pa Demonic.
  - Manje pretpostavki, ime i pozicija samo biraju između jednako jakih buildova. Sami ne opravdavaju prijedlog, pa se „+0 %“ nikad ne nudi.
  - Kad promjene nema, prijedlog kaže da je build već najbolji (6.8).
- **Prophecies ne mijenjaju brojke, ali smiju biti jedina promjena.**
  - Primjer: igrač podigne Gnosis s III na IV, pa se otvore tri Prophecy slota, a oprema ostaje najbolja.
  - Primjer: igrač doda pronađeno Arcanum, pa se promijeni rang Prophecies.
  - Tada se nudi prijedlog samo za Prophecies (6.8).
  - Poruka da je build već najbolji pojavljuje se tek kad su i oprema i Prophecies onakvi kakve builder bira.
- **Slaganje s Better swapsom:** lokalna pretraga obuhvaća sve pojedinačne zamjene koje Better swaps razmatra, s istim Mysteriumom. Nakon Applyja Better swaps zato ne nalazi pozitivnu zamjenu u slotovima koje builder kontrolira. Test to provjerava na nekoliko stanja.
- **Brzina:** manje od 2 s. Test broji pozive enginea. Main je zadan, pa se očekuje bitno manje od pretrage za Torment, koja traje 0,6–1,1 s.
- **Determinizam:** isti ulaz uvijek daje isti prijedlog.

### 6.7 Worker i zastarjeli prijedlozi

- Builder je nova vrsta zahtjeva u postojećem redu. Vrijedi pravilo da pobjeđuje najnoviji zahtjev iste vrste. Zahtjev ide kroz isti worker i istu rezervu u glavnoj niti.
- Prijedlog pripada stanju za koje je izračunat, a to stanje određuje ključ zahtjeva.
- Svaka promjena builda ili postavki zatvara prijedlog.
- Apply primjenjuje samo prijedlog za trenutno stanje, kao Apply u Better swapsu.

### 6.8 Prijedlog

- **Mjesto:** stupac s rezultatima, između kontrola cilja i bloka Main DPS (moj izbor, prema mockupu).
- **Sadržaj:**
  - labela `Builder · {Main} + {Backup}`;
  - velika brojka novog Main DPS-a;
  - redak `Main DPS, now {x} · +{p} %`;
  - po jedan redak za svaki promijenjeni slot, npr. `Light spell  Fireballs → Lightning Bolt` i `Heavy spell  empty → Burning Stake`;
  - za rosary redovi `+ {bead}` i `− {bead}`;
  - redovi `Backup DPS {a} → {b}` i `Demonic {a} → {b} per load`, ako se ta vrijednost mijenja ili je builder sam izabrao to oružje;
  - Prophecies, po jedan redak za svaku izabranu: `Prophecy of the Bull  +{a} % on average · best: {Arcanum} +{b} %` (6.10);
  - napomena `Kept: {items outside the math} (not in math).`, ako takvih ima;
  - napomena `New weapons, spells and items at Mysterium III.`;
  - gumbi Apply i Cancel.
- **Samo Prophecies:** kad se oprema ne mijenja, a Prophecies se mijenjaju, prijedlog nema veliku brojku ni redak s postotkom.
  - Piše `Your spells, items and beads are already the best for these weapons.`
  - Ispod su retci za Prophecies te gumbi Apply i Cancel.
- **Već najbolji build:** prijedlog piše „Your build is already the best the builder finds for these weapons.“ i ima gumb Close.
- **Greška:** prijedlog piše „The build could not be computed.“ (`role="alert"`) i ima gumb Close.
- **Fokus:** kad se prijedlog pojavi, fokus prelazi na njegov naslov, pa se stranica pomakne do njega. To pomaže tipkovnici i uskom zaslonu, gdje je stupac s rezultatima ispod builda.
- **Apply:**
  - stvara jedan unos u povijesti preglednika (push, kao „Start over“), pa Back vraća prijašnji build;
  - prijedlog se zatim zatvara, a Better swaps se ponovno izračuna.
- **Cancel** zatvara prijedlog, a build ostaje kakav je bio.
- **Brojke** u prijedlogu računa `evaluateBuild` na predloženom stanju, istim putem kao planer. Nakon Applyja planer zato pokazuje istu brojku.

### 6.9 Better swaps

Better swaps više ne predlaže zamjenu predmeta izvan matematike, na primjer beada za preživljavanje. To je isto pravilo kao kod buildera (moj izbor; vlasnik ga može promijeniti).

- Bez toga bi Better swaps odmah nakon Applyja predložio izbacivanje beada koji je builder namjerno zadržao.
- Ova promjena zatvara i stavku R-F-D iz faze 4.

### 6.10 Prophecies

- **Broj slotova** određuje Gnosis (`prophecySlots` u `gnosis.json`): Gnosis IV daje 3 slota, V daje 5, a VI i VII po 7. Ispod Gnosisa IV slotova nema, pa se Prophecies ne biraju.
- **Ocjena Prophecy za neki build:**
  - Uzmu se sva Arcana čiji `prophecyTypes` sadrži `arcanaType` te Prophecy.
  - Za svako se izmjeri dobitak Main DPS-a kad se to Arcanum doda buildu kao „pronađeno u ovom runu“, na najnižoj razini (tier 0, isto kao zadano u planeru).
  - Ocjena je prosjek tih dobitaka.
  - Arcana izvan matematike daju 0, a djelomična ulaze s dijelom koji je modeliran.
  - Arcana koja je igrač već dodao ostaju u buildu, pa se dobitak mjeri uz njih.
  - Ocjena se računa na konačnom buildu: na onom koji builder predlaže, odnosno na Torment buildu.
- **Izbor:**
  - Prophecies s ocjenom većom od 1e-9 slažu se od najveće prema manjoj dok ima slotova. Kod izjednačenja odlučuje ime, abecedno (`Intl.Collator("en")`).
  - Prophecies se rangiraju svaka za sebe. Arcanum koje pripada u više Prophecies (takvih je 36 od 121) računa se u svakoj od njih.
  - Slotovi za koje nema Prophecy s pozitivnom ocjenom ostaju prazni (moj izbor). Nijedna druga Prophecy ne pomaže DPS-u tog builda, pa ih igrač može popuniti po svom, npr. radi preživljavanja.
- **Pretpostavke, dok G23 ne pokaže drukčije:**
  - Svaka odabrana Prophecy donosi Arcana svog tipa. Podaci to opisuju kao „Grants Arcana tied to …“, pa se Prophecies međusobno ne razvodnjavaju.
  - Unutar jedne Prophecy sva su njezina Arcana jednako vjerojatna.
  - Sve Prophecies dostupne su od Gnosisa IV naviše, jer podataka o redovima Prophecy Studyja nemamo.
  - Ako G23 pokaže da Prophecies ne donose dodatna Arcana, nego samo određuju iz kojeg zajedničkog skupa dolazi isti broj Arcana, pravilo se mijenja. Builder bi tada birao skup Prophecies s najboljim zajedničkim prosjekom, pri čemu se zajedničko Arcanum broji jednom. Takav skup može ostaviti slotove prazne.
- **Builder:**
  - Uvijek popuni Prophecy slotove i zamijeni Prophecies koje je igrač imao (moj izbor). Prijedlog ih navodi, pa ih igrač vidi prije Applyja.
  - Redak za svaku Prophecy (6.8) pokazuje prosječan dobitak i Arcanum s najvećim dobitkom.
- **Torment kartice:**
  - Dobivaju redak `Prophecies: Bull · Fire · Firearms · …`, s kratkim imenima bez „Prophecy of“.
  - „Open in planner“ ih prenosi u planer.
  - Izračun je jeftin, desetak milisekundi po buildu. Plan odlučuje računa li se iz builda kartice ili sprema u JSON zadanih buildova.
- **Better swaps** ne predlaže Prophecies, jer one same ne mijenjaju DPS.

### 6.11 Tekstovi i dokumentacija

- **README:** odjeljak o builderu i Prophecies.
- **`#/math`:** odlomak „Builder“. Opisuje:
  - što builder drži nepromijenjenim, a što mijenja;
  - pravilo Mysteriuma III;
  - ocjenu A;
  - da je pretraga heuristika provjerena iscrpnom pretragom, a ne dokaz;
  - kako se rangiraju Prophecies, s pretpostavkama koje provjerava test G23.
- **Glavni spec §6.10:** redak „Optimizer nikad ne bira Arcana ni Prophecies“ mijenja se u „Optimizer nikad ne bira Arcana. Prophecies bira po Arcanima koja mogu donijeti (faza 4b)“.
- **Guide** iz faze 5 opisuje i builder.

## 7. Što ostaje onome tko piše plan

- Točan oblik proširenja `search.ts`: kontekst s igračevim stanjem i polazištem, filtar beadova po uvjetima i pravilo Mysteriuma.
- Ime nove vrste zahtjeva, raspored datoteka i komponenti.
- Gdje se računa rangiranje Prophecies (u workeru ili u glavnoj niti) i sprema li se za Torment kartice u JSON.
- Točno mjesto u DOM-u i stilovi, u okviru tokena i odobrenog mockupa.
- Testovi i Review Focus. Kandidati su:
  - prazan Main;
  - rosary pun predmeta izvan matematike;
  - Gnosis 0, tj. jedan slot;
  - Gnosis ispod IV, kad nema Prophecy slotova;
  - nijedna Prophecy s pozitivnom ocjenom;
  - atributi koji ne ispunjavaju nijedan uvjet;
  - promjena postavki dok traje računanje;
  - Apply nakon promjene stanja;
  - već najbolji build;
  - greška workera.
- Završna formulacija pomoćnih tekstova, u granicama ovog dizajna.

## 8. Moji izbori u ovom dizajnu (vlasnik ih može promijeniti)

1. Prazan Backup ili Demonic builder popuni najboljim oružjem. Odabrani Backup ili Demonic ostaje.
2. Spellovi i predmeti koje builder postavi dobivaju Mysterium III.
3. Svi predmeti smatraju se dostupnima.
4. Ocjena A vrijedi i pod Tormentom VII, kao u Better swapsu.
5. Prijedlog stoji između kontrola cilja i bloka Main DPS.
6. Fokus prelazi na prijedlog kad se pojavi.
7. Apply je push u povijest, pa ga Back poništava.
8. Builder nikad ne predlaže slabiji build. Kad nema boljeg, kaže da je build već najbolji.
9. Better swaps više ne predlaže zamjenu predmeta izvan matematike (6.9).
10. Tekstovi gumba, napomena i poruka su oni iz 6.1 i 6.8.
11. Builder zamjenjuje Prophecies koje je igrač imao. Prijedlog ih pokazuje prije Applyja.
12. Prophecy slotove popune samo Prophecies s pozitivnom ocjenom. Ostali slotovi ostaju prazni.
13. Arcana se u ocjeni Prophecy računaju na najnižoj razini (tier 0), kao što je zadano u planeru.
14. Sve Prophecies smatraju se dostupnima od Gnosisa IV, dok G23 ne pokaže redove.
15. Builder polazi od igračevog builda.
    - Igračev predmet ostaje na svom Mysteriumu, a mijenja se samo ako to podiže brojke.
    - Novi predmeti dobivaju Mysterium III.
    - Promjena samo razine Mysteriuma ne nudi se.
16. Backup koji builder sam izabere dobiva Mysterium III.
17. Promjena se nudi samo kad raste Main, Backup ili Demonic. Manje pretpostavki samo bira između jednakih buildova.
18. Prijedlog smije mijenjati samo Prophecies, npr. kad se otvore novi slotovi. Tada piše da je oprema već najbolja.
19. Prophecies se rangiraju svaka za sebe, jer svaka donosi svoja Arcana. Ako G23 pokaže zajednički skup, prelazi se na izbor najboljeg skupa.
