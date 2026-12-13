# Buildfire: Wailing Tower, poredak corrupted arcana — dizajn

**Datum:** 12. 12. 2026.
**Status:** nacrt za odobrenje vlasnika.
**Polazište:** `main` na `a37920f` i kasnije (1051 test). Podaci igre 0.9.6.

## 1. Namjera

Vlasnik, 12. 12. 2026.: „Trebalo bi dodati tips za wailing tower, kako counterati corruption najbitnije, jer dobivaš teške debuffove, pa je pitanje kako to counterati.“

U Wailing Toweru igrač mora uzimati corrupted arcana, a svaka mu nešto oduzme. Vlasnik danas bira nasumce („Pa ništa ne radim igram dalje“). Buildfire treba reći koja od ponuđenih najmanje košta **baš njegov build**, i to dok igra: „gledat ću na drugom ekranu ili ALT+TAB“.

**Uspjeh:** kad se u igri otvori red od tri corrupted arcane, igrač za nekoliko sekundi vidi koja je od te tri najbolji izbor. Ne mora ništa unositi.

## 2. Kako to radi u igri

Izvori: wiki, stranica „The Wailing Tower“, sekcije o Corrupted Manifestations i Corrupted Totems (uređeno 12. 11. 2026.), i vlasnikov opis.

- Na katovima 1–3 Corrupted Manifestation otkrije **red od tri** corrupted arcane. Jednu moraš probuditi da se otvore vrata na sljedeći kat.
- **Corrupted Totemi** daju zdravlje, municiju, eliksir ili Divine Essence. Plaćaju se novim redom od tri, iz kojeg moraš uzeti jednu. Na jednom katu može se aktivirati jedan totem, a na posljednjem do četiri.
- Uzete corrupted arcane **vrijede istodobno**, do kraja ekspedicije (vlasnik: „Da imaš ih više istodobno“). Po ekspediciji se otkriva najviše sedam redova.
- Ista corrupted arcana može se pojaviti u više redova. Wiki ne kaže kako se dvije iste slažu.
- Wiki ne navodi nikakav način da se uklone.

U datotekama igre (0.9.6) postoje točno 24 corrupted arcane, isto koliko ih navodi wiki:

- `Gameplay/Localization/StringTable_EN_Boosters_Corrupted.json` daje imena i opise;
- `Gameplay/Events/Boosters/Effects/Corrupted/BoosterEffect_Corrupted_*.json` daje efekte za njih 23;
- Potion Loss (`VARIA_01`) nema datoteku efekta, nego klasu `BP_Booster_Corrupted_VARIA_01.json` i redak u `CorruptedBoosterItemsData`;
- `Gameplay/Events/Boosters/CorruptedBoostersAbilityData.json` daje vrijednosti.

Na primjer, Dulled Primary dodaje −0,25 u `PrimaryWeaponPower`, dakle u pul WeaponPower koji Buildfire već računa. Osam imena iz tablice nema efekt (Shrunken, Demistified, One-Way Path, Dark Dice), pa nisu u igri i ne idu u popis.

## 3. Ciljevi, ne-ciljevi, anti-ciljevi

**Ciljevi:**

- Novi tab **Tower** (`#/tower`) s jednim popisom svih 24 corrupted arcana, poredanih od najjeftinije do najskuplje za build iz planera.
- Popis je u četiri razine: **Free, Mild, Moderate, Severe**. Uz svaku arcanu piše zašto je tamo.
- Oznaka **Taken** za svaku uzetu arcanu. Uzete ulaze u izračun, pa se ostale preračunaju i premjeste.
- Gumb **New expedition** briše sve oznake Taken.
- Nekoliko kratkih općih savjeta za toranj (§5.6).

**Ne-ciljevi:**

- savjeti za ostatak tornja (zagonetka s obeliskom, borba s Prophetom, katovi), osim kratkih savjeta u §5.6;
- pomoćnik u koji se unose tri ponuđene arcane (pristup A, §4);
- korak u Guideu i nove snimke (dolazi s osvježavanjem za 1.0);
- izračun preživljavanja (zdravlje, stamina, kretanje); za njih ide fiksna razina s objašnjenjem;
- spremanje oznaka Taken u link builda.

**Anti-ciljevi.** Ovo bi bio neuspjeh i kad sve ostalo radi:

- arcana označena kao Free, a igrača stvarno košta, npr. Silent Light Spell kod nekoga tko spellom nanosi štetu, a izravna šteta spellova nije u računu;
- popis koji traži skrolanje ili klikanje da bi se vidio poredak dok igra traje;
- tvrdnje o mehanici koje ni wiki ni datoteke ne potvrđuju (npr. kako se slažu dvije iste), a nisu označene kao pretpostavka;
- zaglavlje s pet tabova koje na mobitelu (360 px) pukne ili prelije;
- sporiji planer.

## 4. Pristupi

Vlasnik je razmotrio tri:

- **A. Pomoćnik za red od tri.** Igrač izabere tri ponuđene, a Buildfire kaže koju uzeti. Točno odgovara na pitanje, ali svaki put traži traženje i klikanje triju imena, što je sporo uz ALT+TAB.
- **B. Poredak svih za tvoj build** (izabrano: „B“). Jedan sortirani popis s oznakom Taken. U igri igrač samo pogleda koja je od tri najviše gore.
- **C. Samo tekst sa savjetima.** Najbrže za napraviti, ali ne zna ništa o buildu ni o uzetim arcanama.

**Mjesto:** vlasnik je izabrao **vlastiti tab** („neka bude A“), a ne sklopivi dio planera. Tab stoji otvoren uz igru, a build čita iz planera.

## 5. Što se gradi

### 5.1 Tab Tower

- Zaglavlje dobiva peti tab, **Tower**, iza Torments: Planner · Torments · Tower · Library · Guide.
  - Na 390 i 360 px mora stati bez prelijevanja, kao danas četiri taba (provjera u stvarnom pregledniku, kao u 5a i 5b).
  - Ako ne stane, graditelj smanjuje razmak ili veličinu teksta taba. Ne skraćuje imena i ne skriva tab.
- Na vrhu stranice je jedan redak s buildom koji se računa (Main, Backup i Demonic, s Mysteriumom) i poveznica „Edit in planner“.
- Ako planer nema Main, umjesto popisa piše kratka poruka s poveznicom na planer.
- Ispod je gumb **New expedition** i broj uzetih: „Taken: 3“.

### 5.2 Popis

- Jedan popis u četiri skupine s naslovima: Free, Mild, Moderate, Severe.
- Svaki redak ima:
  - ime arcane, iz stringova igre;
  - trošak, npr. „−3 % Main DPS“, „−25 % Backup DPS“, ili „No DPS effect“ s jednom rečenicom objašnjenja;
  - kontrolu Taken.
- Uzete arcane ostaju u popisu na svom mjestu, označene i prigušene, s brojem ako je uzeta više puta.
  - Mjesto je razina kopije koja je već uzeta. Redak uz to pokazuje razinu još jedne kopije, npr. „Taken ×1 · Another copy: Free“ (vlasnik, 13. 12. 2026., izabrao „Ostaje na mjestu“ nakon što je prva izvedba seljenjem retka zbunjivala).
- Na računalu (1366 × 768) svih 24 redaka trebaju stati na jedan ekran, ili barem prve tri skupine, bez skrolanja. Zato su retci zbijeni, poput tablica u Libraryju.
- Engleski tekst, kao ostatak stranice.

### 5.3 Trošak arcana koje Buildfire računa

**Osnova:** build i scenarij iz planera (cilj, udaljenost, Torment), s uzetim arcanama već primijenjenima. Za svaku arcanu Buildfire jednom izračuna build s njom dodanom i usporedi s osnovom:

- gubitak Main = 1 − novi Main sustained DPS / osnovni;
- isto za Backup sustained DPS;
- za Demonic, šteta po punjenju (Demonic damage per load).

**Bodovi** (Claudeova odluka): Main gubitak + 0,5 × Backup gubitak + 0,25 × Demonic gubitak. Builder i Torments već ocjenjuju prvo Main, pa Backup, pa Demonic. Težine to prevode u jedan broj.

**Razina po bodovima** (Claudeova odluka): ispod 0,5 % je Free, do 5 % Mild, 5–15 % Moderate, a iznad 15 % Severe. Unutar razine niži bodovi idu prvi. Tekst troška pokazuje gubitak po ulozi, ne bodove.

Kako se svaka arcana primjenjuje, prema efektu u datotekama igre:

| Arcana | Kako ulazi u izračun |
|---|---|
| Dulled Primary / Secondary | −0,25 u pul WeaponPower te uloge (Main ili Backup); zbraja se s ostalim WeaponPower bonusima, kao u igri |
| Dulled Demonic | −0,50 u WeaponPower Demonic oružja |
| Silent Secondary / Demonic | to oružje ne daje ništa (DPS 0) |
| Silent Ring / Relic / Fetish | build bez tog predmeta |
| Silent Light / Heavy Spell | build bez tog spella |
| Dulled Witchcraft | −75 % spell damage i power, koliko god Buildfire spellove računa (statusi iz spellova) |
| Depleted Primary / Secondary / Demonic | DPS se ne mijenja; vidi §5.4 |

- Primary je Main, a Secondary je Backup (graditelj potvrđuje u datotekama da je to isto).
- Ako je vrijednost u datotekama drukčija od opisa (npr. nije −0,25), vrijedi datoteka. To se tada spominje u izvještaju.

**Najniža razina** (Claudeova odluka), da spell ili predmet bez izračunatog DPS-a ne ispadne Free:

- Silent Light Spell, Silent Heavy Spell i Dulled Witchcraft su barem Mild, s napomenom „Direct spell damage is not in the math“. Free su samo ako je taj slot prazan.
- Isto vrijedi za Silent Ring, Relic i Fetish kad je slot pun („Its other effects are lost too“).

### 5.4 Arcane bez izračuna

Imaju fiksnu razinu i jednu rečenicu objašnjenja, na engleskom.

| Arcana | Razina | Izvor odluke |
|---|---|---|
| Stamina Halved, Dulled Stamina | Severe | vlasnik: „Stamina je dosta loša jer utječe na trčanje, dash“ |
| No Retreat | Moderate | vlasnik: problem kad dashaš unatrag od melee napada |
| Health Halved | Mild | vlasnik: „Health je izdržljivo samo je problem ako te pogode i nisi dobro pozicioniran“ |
| Dulled Healing | Moderate | Claude |
| Stationary Scope | Moderate | Claude (teže za oružja s kojima se puno nišani) |
| Lifeleech, Potion Loss | Mild | Claude (jednokratni gubitak) |
| Grounded | Mild | Claude |
| Melee arcana (Numbed Fist u stringovima, Brittle Knuckles na wikiju) | Mild | Claude (melee nije u računu) |
| Depleted Primary | Moderate | Claude (Main ranije ostane bez municije) |
| Depleted Secondary | Mild | Claude |
| Depleted Demonic | Moderate | vlasnik, 13. 12. 2026.: „Stavi ga u moderate“ (izračun pokazuje oko −33 % štete po punjenju) |

- Depleted za oružje koje je već Silent je Free.
- Unutar razine arcane bez izračuna idu iza izračunatih, redom iz ove tablice.
- Ime melee arcane: ono iz stringova igre (`Numbed Fist`), uz wikijevo u napomeni, dok vlasnik ne potvrdi ime u igri.

### 5.5 Taken, slaganje i New expedition

- Taken je brojač, a ne kvačica, jer se ista arcana može uzeti više puta: klik dodaje jednu, a mala kontrola oduzima jednu.
- Uzete arcane primjenjuju se u osnovi (§5.3). Zato npr. nakon Silent Secondary sve arcane za Secondary postaju Free.
- **Slaganje dviju istih je pretpostavka**, nova u registru (npr. `A-CORRUPT-STACK`, status „assumed“): dva Dulled Primary daju −0,50 u WeaponPower, zbrojeno kao ostali bonusi u pulu.
  - Za arcane bez izračuna druga kopija ne mijenja razinu.
- Oznake se čuvaju u `localStorage` preglednika, odvojeno od builda. Preživljavaju ALT+TAB i osvježavanje, a ne idu u link.
- New expedition briše sve oznake. Promjena builda u planeru ih ne briše, a popis se samo preračuna.
- Tower pamti zadnji build koji je pokazao (u `localStorage`, kao link builda). Ako se stranica osvježi pa je planer prazan, Tower taj build vrati u planer. Novi build u planeru zamijeni zapamćeni (vlasnik, 13. 12. 2026.: „Neka zapamti do drugog runna“).

### 5.6 Savjeti

Kratak okvir ispod popisa, najviše pet točaka, prema wikiju i vlasniku:

- svaki totem košta novu corrupted arcanu, pa uzmi totem kad zdravlje ili municija stvarno trebaju;
- na prvom katu uvijek su totemi za Divine Essence i za municiju;
- prvo traži Free: kletva za ono što ne koristiš ili si već izgubio ne košta ništa;
- arcane se ne mogu skinuti do kraja ekspedicije.

Brojke u savjetima, ako ih ima, dolaze iz podataka, ne iz teksta.

### 5.7 Podaci

- Novi kurirani popis 24 corrupted arcane za 0.9.6. Za svaku sadrži:
  - ključ iz igre (`Corrupted_WPN_05`);
  - ime i opis iz stringova;
  - vrstu primjene iz §5.3;
  - vrijednost iz `CorruptedBoostersAbilityData` ili iz efekta;
  - fiksnu razinu i rečenicu za one iz §5.4;
  - izvor (datoteka i polje).
- Prednost ima postojeći put podataka igre (manifest i `npm run data:game`), ako ga je razumno proširiti. Inače kurirana datoteka s izvorima i testom koji provjerava vrijednosti.
- Nakon izvoza za 1.0 popis se osvježava zajedno s ostalim podacima.

### 5.8 Stranica How it's calculated

Na `#/math` ide kratak odjeljak „Wailing Tower“:

- kako se računa trošak (bodovi, težine, granice razina);
- da arcane bez izračuna imaju fiksnu razinu;
- da izravna šteta spellova nije u računu.

Nova pretpostavka (§5.5) ide u tablicu pretpostavki.

## 6. Odluke

**Vlasnikove:**

- savjeti za Wailing Tower, s naglaskom na corruption (12. 12. 2026.);
- upotreba usred igre, na drugom ekranu ili uz ALT+TAB;
- pristup B, poredak svih („B“);
- vlastiti tab („neka bude A“);
- ocjene za staminu, zdravlje i No Retreat (§5.4).

**Claudeove**, koje vlasnik može ispraviti:

- težine 1 / 0,5 / 0,25 za Main, Backup i Demonic;
- granice razina 0,5 %, 5 % i 15 %;
- razine arcana koje vlasnik nije ocijenio (§5.4);
- najniža razina Mild za spellove i pune slotove predmeta;
- Taken kao brojač;
- pohrana u `localStorage`;
- popis od 24, bez osam arcana koje nemaju efekt;
- tab iza Torments.

## 7. Ostavljeno graditelju

- Točan izgled retka i kontrole Taken, uz uvjet iz §5.2 da popis stane na jedan ekran.
- Kako se primjena arcana uklapa u `evaluateBuild`: novi efekti, filter na buildu ili nešto treće. Uvjet: planer i Torments računaju isto kao prije.
- Pomoću postojećih efekata (`appliesTo`, kategorije), arcana može ući kao efekt na ulogu.
- Riječi u objašnjenjima, kratko i na engleskom, u tonu stranice.

## 8. Ograničenja (vrijede za cijelu fazu)

- Engleski tekst u aplikaciji, hrvatski u dokumentima projekta.
- Testovi u Vitestu prolaze, typecheck i build su čisti, a najveći chunk je ispod 500 kB.
- Commitovi s autorom „Buildfire dev“, bez Co-Authored-By i bez spominjanja AI-ja.
- Datoteke su UTF-8 s LF.
- `data-raw/` se samo čita.
- Planer i Torments računaju isto kao prije, pa se spremljeni Torment buildovi ne mijenjaju.
- Provjera u stvarnom pregledniku: tab i zaglavlje na 1366, 390 i 360 px, a popis na 1366 × 768 bez skrolanja (§5.2).
