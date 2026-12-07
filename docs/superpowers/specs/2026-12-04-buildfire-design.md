# Buildfire: dizajn

**Datum:** 4. 12. 2026.
**Status:** odobreno 4. 12. 2026.
**Verzija igre u trenutku pisanja:** Witchfire 0.9.6 (Revelations Update). 1.0 je najavljen za kraj Q4 2026.

---

## 1. Namjera i zašto

Buildfire je fan-made web stranica za Witchfire zajednicu, na engleskom. Igrač na njoj složi build: oružja, spellove, melee, magične predmete, rosary beadove, atribute i Gnosis razinu. Odmah vidi koliko build radi štete (DPS) i koliko brzo ubija neprijatelje, te je li optimalan, jer stranica predlaže bolje zamjene. Za svaki Torment stranica sama izračuna najbolje buildove. Build se dijeli linkom.

Zašto: u zajednici nema alata koji iz brojki iz igre računa koliko build vrijedi. Postojeći vodiči su mišljenja i brzo zastarijevaju s patchevima. Ključno je da je **izračun čista, provjerljiva matematika**: bez AI-ja, bez nasumičnih simulacija, svaka pretpostavka vidljiva.

## 2. Ciljevi, ne-ciljevi, anti-ciljevi

**Ciljevi**
- Odabir svih dijelova builda: 2 standardna + 1 demonsko oružje (s Mysterium razinom), light i heavy spell, melee, relic, fetish, ring, do 5 rosary beadova, 6 atributa, Gnosis, incense, te opcionalno Arcana pronađene u runu.
- Determinističan izračun: sustained DPS, burst DPS, time to kill, Crowd i Boss scenarij, utjecaj Torment modifikatora.
- Prijedlozi zamjena po slotu („Health Bead II → Bead of Cain: +18 % boss DPS“).
- Stranica Torments: za svaki Torment tri najbolja izračunata builda, modifikatori s oznakom ulaze li u izračun, kratki savjeti s wikija.
- Library: pregled svih predmeta s opisima i statovima, uključujući Gnosis razine i što koja otključava.
- Dijeljenje builda linkom, bez servera i računa.
- Izgled igre (vidi 7.6) i kratki, konkretni opisi, po mogućnosti onako kako su ih napisali devovi.
- Lako osvježavanje podataka nakon patcha (1.0 dolazi uskoro).

**Ne-ciljevi (v1)**
- Korisnički računi, javna galerija buildova, backend.
- Slike i ikone iz igre (vidi 7.6).
- Lokalizacija: samo engleski.
- Modeliranje izravne štete spellova (wiki nema brojke, vidi 6.6) i preživljavanja (osim oznaka „not in math“).
- Podaci iz datoteka igre (FModel). Dolaze kasnije, vidi 10.

**Anti-ciljevi** (ovo bi bio neuspjeh i kad sve tehnički radi)
- Pretpostavka prikazana kao činjenica. Svaki broj mora pokazati izvor.
- Monte Carlo, AI ili bilo kakva nasumičnost u izračunu. Isti ulaz uvijek daje isti izlaz.
- Natrpano sučelje i dugi opisi.
- Objava datamined ili neobjavljenog sadržaja (izričita zamolba devova).
- Stari share linkovi koji tiho prestanu raditi ili pokazuju krive brojke.

## 3. Ograničenja

- **Tehnologija:** React + TypeScript, statična stranica bez servera.
- **Jezik sučelja:** engleski.
- **Izvor podataka v1:** samo [Witchfire Wiki](https://witchfire.wiki.gg) (Cargo tablice plus nekoliko stranica). Sadržaj je pod licencom **CC BY-SA 4.0**: navodi se izvor, a podaci izvedeni s wikija dijele se pod istom licencom.
- **Igra je u Early Accessu.** Brojke se mijenjaju s patchevima, a 1.0 će vjerojatno promijeniti mnogo toga.
- **Wiki nema ključne brojke.** Nedostaju učinak bodova atributa, pad štete s udaljenošću, semantika crita, vrijednosti „increased“ u Tormentima i šteta spellova. To se pokriva registrom pretpostavki (6.9).
- **Optimizer** mora završiti u nekoliko sekundi u pregledniku i ne smije blokirati sučelje.
- **Bez praćenja korisnika:** nema analitike ni vanjskih zahtjeva osim same stranice. Fontovi se hostaju lokalno.

## 4. Pristupi

| Pristup | Prednosti | Mane |
|---|---|---|
| **A. Statična stranica, podaci pripremljeni unaprijed (odabrano)** | Besplatan hosting. Podaci su verzionirani u gitu, pa se vidi što je patch promijenio. Stari linkovi znaju verziju podataka. Brzo i determinističko. | Nakon patcha treba pokrenuti skriptu i objaviti. |
| B. Podaci uživo s wiki API-ja | Uvijek svježe. | Pogrešna izmjena na wikiju odmah kvari izračune. Nema verzioniranja za linkove. Ovisnost o dostupnosti wikija. |
| C. Server s bazom (npr. Next.js + DB) | Omogućuje javnu galeriju i SEO po buildu. | Troškovi i održavanje, a ništa u v1 ne traži server. |

Odabran je **A**, jer jedini podržava sve dogovoreno: linkove bez servera, verzionirane podatke i kasnije dodavanje podataka iz datoteka igre bez promjene ostatka.

## 5. Odluke donesene u razgovoru

1. Publika je Witchfire zajednica. Sučelje je na engleskom, a buildovi se dijele linkom.
2. Najbolji buildovi za Tormente **računaju se** (optimizer primjenjuje modifikatore Tormenta na matematiku), uz kratke savjete s wikija. Planer pokazuje prijedloge zamjena. Odbijena opcija: ručno složeni buildovi zajednice.
3. Podaci v1 dolaze samo s wikija. Pretpostavke su označene na stranici i točnost je slabija dok se ne provjere. Izvoz iz datoteka igre (FModel) i testovi u igri dolaze kasnije, prema [docs/game-data-guide.md](../../game-data-guide.md).
4. **Raspored planera A:** sve na jednom ekranu. Lijevo je build, desno rezultati koji se odmah ažuriraju.
5. **Font:** serif posvuda (EB Garamond).
6. **Boja naglaska:** zlatna.
7. **Stranica Torments** kao na odobrenoj skici: popis lijevo, detalji desno, tri izračunata builda.
8. **Tehnički pristup A** (gore).
9. **Ocjena builda po ulogama.** Prvi standardni slot je Main (za odabrani cilj), drugi je Backup (za drugi cilj), a demonsko oružje mjeri se štetom po punjenju. Glavna brojka je DPS Main oružja. Detalji su u 6.10.
10. **Objava:** gradi se na podacima iz 0.9.6, a objavljuje kad je gotovo, na verziji koja je tada aktualna (vjerojatno 1.0). Izvještaj razlika iz skripte za podatke pokazuje koje predmete treba ponovno provjeriti. Nove mehanike iz 1.0 (npr. novi slotovi) dodaju se kad se vidi što je točno promijenjeno.

Odobrene skice nalaze se u `.superpowers/brainstorm/1246-1796386026/content/` (`layout.html` opcija A, `style.html`, `torments.html`) i služe kao vizualna referenca. Brojke i buildovi na skicama su izmišljeni.

---

## 6. Model izračuna

> **Faza 2b** mijenja ovaj odjeljak: vidi [dizajn faze 2b](2026-12-04-buildfire-phase-2b-game-data-design.md). Gdje se razlikuju, vrijedi dizajn faze 2b.

Ovo je srce projekta. Sav izračun živi u čistom TypeScript modulu (`engine`), bez Reacta, testiranom zasebno.

### 6.1 Ulazi

**Build**
- `weapons`: std1, std2, demonic, svako s `mysterium: 0 | 1 | 2 | 3` (demonska oružja nemaju Mysteria)
- `lightSpell`, `heavySpell`, `melee`, `relic`, `fetish`, `ring`
- `beads[]`: broj slotova ovisi o Gnosisu (6.8)
- `attributes`: Flesh, Blood, Mind, Witchery, Arsenal, Faith (cijeli brojevi)
- `gnosis`: 0–VII
- `incense` (opcionalno)
- `prophecies[]` (opcionalno, slotovi od Gnosisa IV). Ulaze u build i link, ali ne i u izračun (6.6).
- `arcana[]` (opcionalno): Arcana „pronađena u ovom runu“. Igrač za svaki bira razinu s popisa vrijednosti koje wiki navodi (npr. +10 / +13 / +15 %), zadano najnižu, jer wiki ne kaže što određuje razinu.

**Uloge oružja:** std1 je **Main**, std2 je **Backup**, a treći slot je **Demonic**. Igrač može zamijeniti Main i Backup jednim klikom.

**Scenarij**
- `target`: `Crowd` (više Minor neprijatelja) | `Boss` (rank Familiar) | konkretan neprijatelj iz tablice. Main se mjeri na odabranom cilju, a Backup na drugom (Crowd ↔ Boss). Kad je odabran konkretan neprijatelj, oba se mjere na njemu.
- `variant`: normal | elite | ascended
- `weakSpotShare` *w*: udio pogodaka u weak spot (zadano 40 %, igrač ga mijenja)
- `torment`: none | I–VIII | Alpha (s odabrana 3 modifikatora)
- uptime pretpostavke za statuse (6.4), koje igrač može mijenjati

### 6.2 Šteta po pogotku (jedna meta)

1. **Osnovna šteta** `D0` = wiki `damage`. Ako override datoteka ima raspon (min–max), koristi se prosjek.
2. **Crit.** Multiplikator `Mc = criticalDamage / 100` (pretpostavka **A-CRIT**: 118 znači ×1.18).
   Šansa za crit po pogotku: `pc = w + (1 − w) · pBA`, gdje je `pBA` šansa Blessed Aima (parametar s pretpostavljenom zadanom vrijednošću, **A-BLESSED**).
   Očekivani multiplikator:
   `E_crit = (1 − w)(1 − pBA) · 1 + w · Mc + (1 − w) · pBA · Mc · (1 + blessedBonus)`
   `blessedBonus` dolazi iz Blessed Hits Beada (+50 %).
   - Torment IV („Only Critical Hits inflict damage“): prvi član je 0.
   - Torment VI („Weapons cannot deal Critical Hits“): `w` i `pBA` su 0, pa je `E_crit = 1`.
3. **Bonusi na štetu** grupiraju se u kategorije: weapon damage, crit damage, damage vs powerful, damage vs burning i slično. Unutar kategorije se **zbrajaju**, a između kategorija **množe** (**A-STACK**). Zbrajanje unutar kategorije potkrepljuje wiki primjer beadova: ×1.25 i ×2 zajedno daju ×2.25. Množenje između kategorija je pretpostavka.
   Uvjetni bonusi (npr. Bead of Cain samo protiv „powerful“ neprijatelja, Accelerant samo protiv gorućih) primjenjuju se prema scenariju i uptimeu statusa. Za „up to +X %“ uzima se maksimum (**A-UPTO**).
4. **Otpornosti neprijatelja** (wiki daje postotke po elementu): `× (1 − r/100)`. Metak je fizička šteta, a element nanosi samo status i elementalnu štetu (**A-RES**).
5. **Pravila dometa u Tormentima.** III daje punu štetu samo bliskim metama, a IV samo dalekim. Oružje čija `rangeCategory` ne odgovara dobiva faktor `P` (pretpostavljeno 0.5, **A-T-RANGE**). Pad štete s udaljenošću izvan Tormenta se ne modelira jer se pretpostavlja da je meta u efektivnom dometu (**A-FALLOFF**).

`E_hit = D0 · E_crit · Π(1 + Σ bonusi_kategorije) · (1 − r) · f_range · E_status`

### 6.3 Ciklus paljbe

- `RoF` su metci u sekundi (**A-ROF**), a `reload` su sekunde (**A-RELOAD**).
- Za sačmarice i lever action s `reloadSpeed < 1` reload ide metak po metak, pa puni reload traje `reloadSpeed · magSize` (**A-SHELL**).
- Atribut Weapon Handling ne mijenja reload jer je učinak nepoznat (**A-HANDLING**).
- **Burst DPS** = `E_hit · RoF`
- **Sustained DPS** = `magSize · E_hit / (magSize / RoF + reloadTotal)`
- **Posebni načini paljbe** (Burst Fire, Charged, sačma po pelletima, Rotweaverov gauge i sl.) idu u override datoteku po oružju. Oružje bez overridea koristi generički model i dobiva oznaku „approximate“.
- **Ammo economy** = `(magSize + ammoReserves · ammoBonus) · E_hit`. To je ukupna šteta jednog punjenja. Koristi se kao metrika Demonic uloge i u rangiranju za Torment VII („No ammo chests or drops“).

### 6.4 Statusi (Elements)

Formule i konstante preuzimaju se s wikijeve stranice Elements, a svaka ima referencu na izvor u kodu:

| Status | Učinak | Napomena |
|---|---|---|
| Burn | meta prima `+m · AP` štete (osnovni `m` = 0.25, ovisi o izvoru) | Tablica: 25 / 31.25 / 50 / 56.25 % |
| Freeze | meta prima +50 % štete | Ne ovisi o beadovima |
| Stun | meta prima +100 % štete | Uptime je zadano 0 jer je stun bar presložen za v1, a igrač ga može postaviti |
| Shock | lanac na druge mete: `D_hit · c1`, pa `D_hit · c1/2`, … | Npr. Fatum 75 % / 37.5 %, Hypnosis 30 % / 15 %. Ulazi samo u Crowd. |
| Decay | DoT po izvoru (wiki tablica) | |
| Kombinacije | Decay + Burn: `tick · burnMagnitude · 1.5`. Shock + Burn po wiki formulama. | Wiki ih označava kao „approximately“. |

- **AP (ailment power)** = `1 + 0.25` (Ailment Power Bead I) `+ 1.0` (Acute Ailment Bead), zbrojeno, pa oba zajedno daju 2.25 kao na wikiju.
- Torment V, VII i VIII („power greatly increased“) primjenjuju pretpostavljeni faktor (**A-T-POWER**).
- **Uptime statusa** (koliko vremena je meta pod statusom) je pretpostavka po izvoru (**A-UPTIME**). Igrač ga vidi i može promijeniti.
- `E_status = Π (1 + uptime_s · (mult_s − 1))`. Statusi se tretiraju kao neovisni (**A-STATUS-IND**).

### 6.5 Scenariji i time to kill

- **Boss:** jedna meta ranka Familiar. Vrijede „powerful“ bonusi. Otpornosti se ignoriraju osim ako je odabran konkretan neprijatelj.
- **Crowd:** primarna meta plus `N` dodatnih Minor neprijatelja u blizini (pretpostavljeno N = 2, **A-CROWD**). Shock lanci i eksplozije računaju se na dodatne mete. „Powerful“ bonusi ne vrijede.
- **Time to kill** računa se za referentne neprijatelje s wikija (HP iz tablice Enemy). Za oružja s pojedinačnim pucnjima broje se pucnji (`ceil(HP / šteta po pucnju)`) i vrijeme uključuje reload ako treba.
- **Varijante:** Elite +100 % HP-a, Ascended +100 % HP-a. Kad se kombiniraju, množe se, ×4 (**A-VARIANT**).
- **HP ne raste s Gnosisom** ni s World Corruptionom (**A-GNOSIS-HP**; wiki ne navodi skaliranje).
- Torment VI i VII („Everyone has less/more health“) primjenjuju pretpostavljene faktore (**A-T-HEALTH**).

### 6.6 Što ulazi u izračun, a što ne

Svaki predmet ima oznaku **in math**, **partial** ili **not in math**, vidljivu u pickeru i Libraryju.
- **Oružja:** sva (generički model plus overridei).
- **Beadovi i Arcana:** svi s brojčanim učinkom na štetu, statuse ili municiju. Ostali (npr. Adrenaline Bead) su „not in math“, uz opis.
- **Spellovi:** v1 ne modelira njihovu izravnu štetu jer wiki nema brojke, a punjenje ne ide po vremenu nego od štete i pokupljenog witchfirea. Ulaze samo statusi koje nanose (npr. Burning Stake s Burnom), uz uptime pretpostavku.
- **Magični predmeti i Mysteria:** ulaze oni s jasnim brojkama ili mehanikom (npr. Painted Tooth: crit na meti punog HP-a je zapali). Ostali imaju samo opis.
- **Melee i incense:** samo opis, osim ako imaju jasnu brojku. Incense dolazi iz Cargo tablice Alchemy.
- **Prophecies i Omens:** samo opis. Prophecies određuju koja se Arcana mogu pojaviti, a Omens ih jačaju, pa ne mijenjaju štetu izravno.
- **Arcana:** ulaze u izračun samo kad ih igrač doda kao „pronađene u ovom runu“ (6.10).
- **Atributi:** u v1 služe za uvjete beadova. Njihov učinak na statove je nepoznat i ne računa se, osim kroz parametre koje igrač postavi (npr. šansa Blessed Aima).

### 6.7 Torment modifikatori

Kurirana datoteka sadrži svih 9 Tormenta: modifikatore (tekst s wikija), regije, nagrade, potrebni Gnosis, savjete s wikija i **math hook** za svaki modifikator:
- **in DPS math:** ulazi u izračun, npr. „only crits deal damage“, „no crits“, „no ammo drops“ (ammo metrika postaje relevantna)
- **assumed value:** ulazi u izračun, ali s pretpostavljenom vrijednošću, npr. „increased damage“, „greatly increased power“, faktor dometa
- **not in math:** ne ulazi u izračun, npr. eksplozije, oluja, minimap, krvarenje

Napomena: Torment I („All ranged non-spell attacks deal increased damage“) vjerojatno se odnosi i na neprijatelje, jer wikijev savjet kaže da se približiš kako bi neprijatelji prešli na melee. Vrijedi li i za igračeva oružja, pretpostavka je **A-T1-SCOPE** (zadano: vrijedi za oboje).

Alpha: igrač odabere 3 modifikatora iz cijelog popisa.

### 6.8 Gnosis

Kurirana datoteka za Gnosis 0–VII: broj rosary slotova po razini, što otključava i vezani Tormenti. Izvori se ne slažu oko slotova: stranica Rosary kaže +1 na I, II, III i V (najviše 5), a stranica Gnosis spominje dodatne slotove na V i VI. Builder to razrješava čitanjem obiju stranica. Ako ostane nejasno, ide pretpostavka **A-ROSARY-SLOTS**.

Dostupnost predmeta po Gnosisu (za Torment buildove „samo predmeti do Gnosisa X“): Cargo tablice to nemaju po predmetu, ali stranice predmeta imaju u infoboxu. Vidi 11.

### 6.9 Registar pretpostavki

Svaka pretpostavka je zapis s ovim poljima:
- `id`
- kratki naslov na engleskom (za UI)
- objašnjenje u jednoj rečenici
- zadana vrijednost
- može li je igrač mijenjati
- status: `wiki` | `assumed` | `measured` | `game-files`
- gdje se koristi

Izračun vraća i **popis pretpostavki koje je stvarno upotrijebio** za trenutni build. UI prikazuje „⚠ N assumptions“ i, na klik, taj popis s vrijednostima.

Početni registar: A-CRIT, A-BLESSED, A-STACK, A-UPTO, A-RES, A-T-RANGE, A-FALLOFF, A-ROF, A-RELOAD, A-SHELL, A-HANDLING, A-T-POWER, A-UPTIME, A-STATUS-IND, A-CROWD, A-VARIANT, A-GNOSIS-HP, A-T-HEALTH, A-T1-SCOPE, A-ROSARY-SLOTS i, za Torment I, A-T-DMG („increased damage“ = +25 %). Zadane vrijednosti bira builder, uz kratko obrazloženje u zapisu. Kad stignu podaci iz igre (10), pretpostavke prelaze u `measured` ili `game-files`.

### 6.10 Optimizer

Radi u Web Workeru.
- **Metrike po ulogama** (odluka 9), sve pod modifikatorima odabranog Tormenta:
  - **Main:** sustained DPS na odabranom cilju. To je **glavna brojka** builda.
  - **Backup:** sustained DPS na drugom cilju.
  - **Demonic:** šteta po punom punjenju (`(magSize + ammoReserves) · E_hit`). Burst DPS se prikazuje uz nju.
- **Prijedlozi i delte:**
  - Zamjena oružja pokazuje promjenu metrike uloge tog slota.
  - Zamjena zajedničkog slota (beadovi, spellovi, predmeti, incense) pokazuje promjenu Main DPS-a. Pri izjednačenju odlučuje Backup DPS, zatim Demonic po punjenju.
- **Pretraga za Torment buildove:**
  1. Za svako standardno oružje kao Main (oko 25): pohlepni (greedy) odabir beadova po marginalnom dobitku na Main DPS, poštujući slotove i zaključane beadove, zatim lokalna pretraga zamjenama 1 za 1, plus spellovi i magični predmeti koji imaju math hook.
  2. Tri najbolja builda imaju **tri različita Main oružja**.
  3. Za svaki od njih bira se najbolji Backup (bilo koje drugo standardno oružje, uz već odabrane beadove) i najbolji Demonic.
  4. Ostali slotovi ostaju kakvi jesu ili se označe „no DPS effect“.
- **Optimizer nikad ne bira Arcana. Prophecies bira po Arcanima koja mogu donijeti (faza 4b).** Arcana su nasumična unutar runa, a Prophecies ne mijenjaju izračunati DPS. Torment buildovi nemaju Arcana. U planeru se Arcana koje je igrač dodao uračunavaju u rezultate, ali ne ulaze u prijedloge zamjena.
- **Torment buildovi pretpostavljaju Mysterium III** za sva standardna oružja, jer Tormenti traže Gnosis V ili više (kasna igra).
- **Torment Alpha:** igrač odabere 3 modifikatora koje je dobio, pa se rezultati računaju uživo. Nema unaprijed izračunatih rezultata.
- **Torment VII** („No ammo chests or drops“) rangira Main oružja po geometrijskoj sredini DPS-a i štete po punom punjenju (`√(DPS · ammoEconomy)`). Na kartici se prikazuju obje brojke. Tako build koji brzo potroši municiju ne može biti prvi.
- **„Powerful“ neprijatelji** (za Bead of Cain i slične bonuse) su rankovi Faithful i Familiar te Elite i Ascended varijante (**A-POWERFUL**). Po wikiju, Elite i Ascended varijante postoje samo za Minor i Major neprijatelje.
- **Determinizam:** kod izjednačenja odlučuje manji broj korištenih pretpostavki, zatim abecedni red. Isti ulaz uvijek daje isti rezultat.
- **Brzina:** cilj je ispod 2 s na prosječnom laptopu. Zadani rezultati za Tormente izračunaju se pri buildu stranice i isporuče kao JSON. Uživo se računa samo kad igrač promijeni parametre (weak-spot %, target, zaključavanja).
- **Atributi:**
  - **Planer** predlaže samo zamjene čije uvjete igračevi atributi zadovoljavaju. Opcionalno prikazuje „treba Faith 40 (+10)“ za one koji su blizu.
  - **Torment buildovi** ignoriraju igračeve atribute i na kartici navode koje atribute build traži.
- **Swap prijedlozi u planeru:** za svaki slot procijene se sve dopuštene alternative. U panelu rezultata prikazuju se dvije najbolje pozitivne, a picker je sortiran po DPS razlici.
- **Provjera:** na smanjenom skupu predmeta iscrpna pretraga mora dati isti najbolji build kao heuristika (test).

---

## 7. Stranica

### 7.1 Stranice i rute

Koristi se hash routing, pa radi na bilo kojem statičnom hostingu:
- `#/` i `#/planner`: planer (raspored A)
- `#/b/<payload>`: dijeljeni build, otvara se u planeru
- `#/torments` i `#/torments/<id>`: Torments
- `#/library/<kategorija>`: Library (weapons, spells, beads, arcana, items, melee, enemies, gnosis)
- `#/math`: „How it's calculated“, kratki popis formula i pretpostavki

### 7.2 Planer (raspored A)

**Zaglavlje:** Buildfire, navigacija, „game v0.9.6 · wiki data“, gumb „Copy link“.

**Lijevi stupac**
- Gnosis selektor (0–VII) s napomenom koliko slotova otključava
- Firearms: 3 slota s oznakama Main, Backup i Demonic, te gumbom za zamjenu Main ↔ Backup
- Spells (2)
- Melee, Relic, Fetish, Ring
- Rosary (slotovi po Gnosisu)
- Attributes (6 polja s − i +)
- Torment (opcionalno)
- Arcana (opcionalno, sklopljeno)

**Desni stupac (rezultati, sticky)**
- Prekidač cilja Crowd ili Boss, koji vrijedi za Main (Backup dobiva drugi cilj)
- Main sustained DPS (veliki broj) i burst
- Red za Backup (DPS na drugom cilju) i red za Demonic (šteta po punjenju i burst)
- Time to kill za 2–3 referentna neprijatelja
- Ammo economy (kad je relevantna)
- „Better swaps“ (2 prijedloga)
- „⚠ N assumptions“

**Picker:** klik na slot otvara popis sa pretragom. Svaki red ima ime, opis u jednoj rečenici (tekst devova s wikija), uvjete (✓ ili ✗) i DPS razliku. Popis je sortiran po DPS razlici, uz oznaku in math, partial ili not in math.

**Mobitel (< 900 px):** jedan stupac, rezultati ispod. Na dnu je sticky traka s glavnim DPS brojem, a pickeri se otvaraju preko cijelog ekrana.

### 7.3 Torments

Prema odobrenoj skici:
- popis I–VIII i Alpha s potrebnim Gnosisom
- detalji: regije, prva nagrada, modifikatori s oznakama, savjeti s wikija s navedenim izvorom
- postavke: weak-spot %, Crowd ili Boss, zaključani beadovi iz savjeta
- tri najbolja builda s različitim Main oružjem. Svaka kartica ima Main DPS kao veliku brojku, Backup i Demonic oružje, potrebne atribute, jednu rečenicu „zašto“ i gumb „Open in planner“

Rečenicu „zašto“ generira kod iz izračuna, ne ručno. Na primjer: najveći doprinos crit multiplikatora, Shock lanaca ili izbjegnute kazne za domet.

### 7.4 Library

Za svaku kategoriju: popis sa pretragom i filterima (element, tip, range). Svaki predmet ima opis, statove, oznaku in math i link na wiki stranicu.
- Oružja imaju i sortabilnu tablicu s „neutral build“ sustained DPS-om (bez beadova, w = 40 %).
- Pod „Gnosis“ je tablica razina i što svaka otključava.

### 7.5 Dijeljenje linkom

- Build se serijalizira u kompaktni JSON sa slugovima predmeta (stabilni nazivi s wikija), komprimira (lz-string) i spremi u `#/b/<payload>`.
- Payload sadrži verziju podataka.
- Pri otvaranju linka sa starom verzijom koriste se trenutni podaci po slugu, uz traku: „Built for game v0.9.6. 2 items changed since: …“. Predmet koji više ne postoji ostaje prazan slot s porukom.
- Link nikad ne šalje podatke serveru jer je sve u hashu.

### 7.6 Izgled

- **Boje:**

  | Uloga | Vrijednost |
  |---|---|
  | Pozadina | `#0c0b0d` |
  | Paneli | `#141215` / `#1a1716` |
  | Linije | `#262019` / `#3a3129` |
  | Tekst | `#e8dfcf` |
  | Prigušeni tekst | `#9b907f` |
  | Zlato | `#c8a464`, svijetlo `#e3c68b`, uz blagi sjaj |
  | Upozorenje / demonsko | `#5a2a26` / `#e0b4a8` |
  | Elementi | shock `#8fb8e0`, fire `#e08a3c`, decay `#97a85c`, freeze `#a8d8e6` |

- **Font:** EB Garamond (licenca OFL), hostan lokalno (npr. @fontsource). Labele su velikim slovima s razmakom (oko 0.2 em), a brojke lining i tabular.
- **Bez slika iz igre u v1.** Beadovi su CSS kuglice, elementi obojene točke. Slike i ikone su vlasništvo The Astronautsa. Mogu se dodati kasnije ako to dopušta njihova politika za fan sadržaj.
- **Footer:** „Fan-made, not affiliated with The Astronauts.“ Podaci: Witchfire Wiki, CC BY-SA 4.0, s linkom.
- **Pristupačnost:** sve dostupno tipkovnicom, fokus vidljiv u zlatnoj, kontrast teksta najmanje 4.5:1.
- Opisi su u jednoj rečenici, onako kako ih je igra ili wiki napisao. Bilješka o izračunu ide u zaseban kratki red („In math: …“).

---

## 8. Podaci

> **Faza 2b** mijenja ovaj odjeljak: vidi [dizajn faze 2b](2026-12-04-buildfire-phase-2b-game-data-design.md). Gdje se razlikuju, vrijedi dizajn faze 2b.

- **Skripta** `npm run data:fetch -- --game-version <x.y.z>` (Node + TS):
  1. dohvati Cargo tablice preko `api.php?action=cargoquery`: Weapons, Beads, Arcana, Spells, MagicalItems, MeleeWeapons, Enemy, Alchemy, Prophecies, Omens
  2. parsira wikitext (npr. `[[Flesh]] 25<br>[[Blood]] 20` u uvjete, „Weapon damage: +10% / +13% / +15%“ u razine)
  3. validira sheme (zod)
  4. zapiše `src/data/<gameVersion>/*.json` i `meta.json` (datum dohvata, revizije stranica)
  5. ispiše **izvještaj razlika** u odnosu na prethodnu verziju
  - Generički User-Agent bez osobnih podataka.
- **Kurirane datoteke** (ručno održavane, verzionirane uz podatke):
  - `torments`, `gnosis` i `elements` (konstante i formule s referencama)
  - `effects`: math hookovi po predmetu (beadovi, arcana, predmeti, Mysteria, spellovi), u strukturiranom obliku, npr. `{ category: "damageVsPowerful", value: 0.25, op: "add", condition: "target:boss" }`
  - `weapon-overrides`: načini paljbe, reload po metku, rasponi štete
  - `assumptions`
- **Licenca podataka:** datoteke izvedene s wikija dobivaju CC BY-SA 4.0 (LICENSE u mapi s podacima). Licencu koda bira vlasnik repozitorija.
- `data-raw/` i `.superpowers/` su u `.gitignore`.

## 9. Kvaliteta i testovi

- **Engine (Vitest):** test za svaku formulu. Uz to idu **golden testovi s wikija**, potvrđeni u igri:
  - Decay + Burn: 15 × 1.25 × 1.5 = 28.125 (u igri 28)
  - Burn tablica: 25 / 31.25 / 50 / 56.25 %
  - multiplikatori beadova: 1.25 / 2 / 2.25
  - Shock odbijanja: Fatum 75 / 37.5 %
  - Ručno izračunati sustained DPS za barem 3 oružja različitih tipova.
- **Optimizer:** test determinizma i usporedba s iscrpnom pretragom na malom skupu.
- **Linkovi:** encode i decode tam-amo, otvaranje linka sa starom verzijom.
- **Podaci:** testovi shema, a skripta pada na nevaljanim podacima.
- **UI:** testovi komponenti za ključne interakcije planera, plus smoke test (otvori planer, odaberi predmet, kopiraj link, otvori link).

## 10. Kasnije: podaci iz datoteka igre

> **Faza 2b** mijenja ovaj odjeljak: vidi [dizajn faze 2b](2026-12-04-buildfire-phase-2b-game-data-design.md). Gdje se razlikuju, vrijedi dizajn faze 2b.

Kad se napravi FModel izvoz i testovi prema [docs/game-data-guide.md](../../game-data-guide.md), dodaje se drugi izvor podataka (`source: game-files`). Isti zapisi dobivaju točne vrijednosti, a pretpostavke prelaze u `measured` ili `game-files`. Engine i UI se ne mijenjaju, pa je sloj podataka od početka zamjenjiv. Iz datoteka se uzimaju samo predmeti koji postoje na wikiju ili u igri, a neobjavljeni sadržaj nikad.

## 11. Ostavljeno builderu

- Konkretne biblioteke: router, upravljanje stanjem, CSS pristup (preporuka: CSS Modules i CSS varijable kao design tokeni) i alati za testiranje.
- Struktura mapa i točan format `effects` zapisa.
- Zadane vrijednosti pretpostavki, uz obrazloženje u registru.
- Podešavanje heuristike optimizera (veličina beama i sl.), uz zadržavanje determinizma i testa iscrpne pretrage.
- Dohvat dostupnosti po Gnosisu: parsiranje infoboxa stranica predmeta ili ručni popis.
- Parsiranje wikitexta i rubni slučajevi u podacima.
- Hosting (GitHub Pages s GitHub Actions ili Cloudflare Pages), uz hash routing koji radi na oba.

## 12. Faze

1. **Temelji:** repozitorij, Vite + React + TS, design tokeni i font, skripta za podatke, sheme, kostur kuriranih datoteka, osnovni Library (dokaz da podaci rade od početka do kraja).
2. **Engine:** model izračuna, registar pretpostavki, golden testovi, stranica „How it's calculated“.
3. **Planer:** raspored A, pickeri s DPS razlikom, rezultati, pretpostavke, dijeljenje linkom.
4. **Optimizer:** Web Worker, swap prijedlozi, stranica Torments, unaprijed izračunati rezultati.
5. **Dorada i objava:** mobitel, pristupačnost, brzina, deploy.

Faze se grade na podacima iz 0.9.6. Objava je nakon faze 5, na verziji koja je tada aktualna (odluka 10). Prije objave na novoj verziji pokreće se skripta za podatke i prolazi izvještaj razlika: promijenjeni predmeti ponovno se provjeravaju, uključujući njihove math hookove.

Kasnije: podaci iz igre (10), javna galerija (treba backend), ikone (ako dopuštenje postoji).

## 13. Moji prijedlozi (nisu dogovoreni u razgovoru, mogu se promijeniti)

- **Routing:** hash routing (`#/…`), pa radi na bilo kojem statičnom hostingu bez dodatnih postavki.
- **Slike:** nema slika ni ikona iz igre u v1.
- **Font:** EB Garamond se hosta lokalno, bez Google Fonts zahtjeva.
- **Zadane vrijednosti izračuna:** weak spot 40 %, Crowd = primarna meta + 2 Minor neprijatelja, Elite i Ascended zajedno ×4 HP, kazna za domet u Tormentima III/IV ×0.5, Torment I „increased damage“ = +25 % i vrijedi i za igrača. Sve su u registru pretpostavki i igrač ih vidi.
- **Izvan izračuna u v1:** izravna šteta spellova i učinak atributa na statove (nema brojki na wikiju).
- **Torment buildovi:** pretpostavljaju Mysterium III. Torment VII rangira po `√(DPS · šteta po punjenju)`.
- **„Powerful“ neprijatelji:** Faithful, Familiar, Elite i Ascended.
- **Arcana:** razina zadano najniža, a igrač je mijenja.
- **Licenca podataka:** podaci s wikija pod CC BY-SA 4.0. Licencu koda bira vlasnik.
- **Hosting:** GitHub Pages ili Cloudflare Pages, ovisno o tome gdje će repozitorij biti.
