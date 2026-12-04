# Buildfire, faza 2b: podaci iz igre — dizajn

**Datum:** 4. 12. 2026.
**Status:** odobreno 4. 12. 2026.
**Dopunjuje** [glavni dizajn](2026-12-04-buildfire-design.md): mijenja njegov §6 (model izračuna), §8 (podaci) i §10 (podaci iz datoteka igre). Gdje se dva dokumenta razlikuju, vrijedi ovaj.
**Dokazi:** izvještaji analize izvoza u `.superpowers/game-data/0.9.6/` (izvan gita): `weapons-report.md`, `stats-report.md`, `weapon-timing-report.md` i `enemies-report.md`. Za svaku brojku navode datoteku i polje te je li činjenica (F) ili tumačenje (I).

---

## 1. Namjera i zašto

Engine iz faze 2 računa na brojkama s wikija i na 35 pretpostavki. Izvoz datoteka igre (FModel, verzija 0.9.6) pokazao je da su neke pretpostavke krive i da igra ima brojke koje wiki nema. Mijenja se i sam model:
- šteta pada s udaljenošću
- atributi mijenjaju reload, Blessed Aim, municiju, domet i trajanje statusa
- Mysterium mijenja osnovne statove oružja
- bonusi se slažu po stupnjevima igre

Točan DPS je uvjet projekta. Zato je vlasnik odlučio da se ovo napravi prije planera (faza 3): planer se gradi na točnom modelu, umjesto da se poslije prepravlja. Nakon patcha (1.0 se očekuje krajem Q4 2026) brojke se osvježavaju jednom naredbom.

## 2. Ciljevi, ne-ciljevi, anti-ciljevi

**Ciljevi**
1. Skripta `npm run data:game -- --game-version <x.y.z>` čita FModel izvoz iz `data-raw/` i zapisuje brojke za predmete s wikija u `src/data/<verzija>/game/`, uz izvještaj razlika (7).
2. Engine računa po modelu igre (6):
   - razine Mysteriuma
   - atributi
   - udaljenost i pad štete
   - weak spot po neprijatelju
   - stupnjevi bonusa
   - trajanje statusa po rangu
   - vrijednosti Tormenta
   - Elite i Ascended
   - „powerful“ po tipu neprijatelja
3. Registar pretpostavki pokazuje novo stanje (6.11).
   - Vrijednost pročitana iz datoteke ima status `game-files`.
   - Tumačenje ostaje `assumed`, uz obrazloženje koje navodi dokaz iz datoteka.
4. `#/math`, Library, zaglavlje i footer pokazuju nove formule, brojke i izvore (8).
5. Konačan popis testova u igri ulazi u `docs/game-data-guide.md`, samo za ono što datoteke ne odgovaraju (9).

**Ne-ciljevi**
- planer, dijeljenje linkom, optimizer i stranica Torments (faze 3 i 4)
- izračun uptimea statusa iz nakupljanja; razredi uptimea ostaju (6.8)
- izravna šteta spellova, melee i incense
- Blessed razina oružja i sve čega nema na wikiju
- promjena izgleda i fontova

**Anti-ciljevi** (neuspjeh i kad sve tehnički radi)
- tumačenje sa statusom `game-files`
- sirovi izvoz, kopije datoteka igre ili neobjavljeni sadržaj u repozitoriju, uključujući testne fixture i izlaz skripte
- skripta koja nakon patcha tiho zapiše krive ili prazne brojke
- izgubljen determinizam, NaN ili Infinity u rezultatu

## 3. Ograničenja

- **Izvoz je nepouzdan ulaz.**
  - Skripta ga samo čita kao JSON (`JSON.parse`).
  - Nikad ništa iz njega ne izvršava ni ne importa.
  - Ne piše u `data-raw/`.
  - Putanja izvoza je argument.
- **Samo predmeti s wikija.**
  - Svaki zapis u izlazu odgovara slugu iz wiki snimke iste verzije (`src/data/<verzija>/*.json`).
  - Redovi igre bez sluga se preskaču.
  - Takvi se redovi ne spominju ni u jednoj datoteci koja ide u git.
- **Determinizam izlaza:** isti izvoz daje bajt-identične datoteke (sortirani ključevi, ista notacija brojeva).
- **Bez novih npm paketa.** Skripta koristi Node, `tsx` i zod, kao `data:fetch`.
- **Licenca:** `src/data/LICENSE-DATA.md` dobiva odlomak o mapi `game/` (6.1).
- Ostalo je kao u glavnom dizajnu §3 i u „Global Constraints“ plana faze 2:
  - strogi TypeScript
  - Vitest bez globala
  - LF krajevi redova
  - commitovi bez Co-Authored-By

## 4. Pristupi

| Pristup | Prednosti | Mane |
|---|---|---|
| **A. Skripta iz izvoza (odabrano)** | Nakon patcha: izvoz, jedna naredba i popis promjena. Polje koje nestane zaustavlja skriptu. | Najviše posla sada. Skripta ovisi o internim imenima igre. |
| B. Ručno prepisivanje u kurirane datoteke | Najbrže sada. | Nakon svakog patcha stotine brojki ručno, a greške se ne vide. |
| C. Skripta za velike tablice, ručno za pojedinačne vrijednosti | Manje koda od A. | Pojedinačne vrijednosti nakon patcha opet treba ručno provjeriti. |

Vlasnik je 4. 12. 2026. odabrao **A**: „Tako mi se čini najlakše za automatizaciju.“

## 5. Odluke iz razgovora (4. 12. 2026.)

1. **Udaljenost:**
   - Zadano se svako oružje računa unutar svog dometa pune štete.
   - Po želji se zada jedna udaljenost za sva oružja.
   - Uz oružje se prikazuje njegov domet (6.6).
2. **Podaci:** skripta iz izvoza (pristup A).
3. **Prijedlozi koje je vlasnik potvrdio** („Sve štima“):
   - Atributi ulaze u DPS (6.3).
   - Mysterium bira redak statova oružja, a Blessed razina se ne koristi (6.2).
   - Razredi uptimea ostaju, a trajanje statusa postaje stvarno (6.8).
   - Bonusi se slažu po stupnjevima igre (6.4).
   - Vrijednosti Tormenta dolaze iz datoteka. Pojačanje statusa u Tormentima V, VII i VIII zadano ne vrijedi za igračeve statuse (6.10).
   - Kad se wiki i igra razlikuju, izračun koristi igru, a Library pokazuje broj iz izračuna s oznakom izvora (8).
   - Testovi u igri ne blokiraju fazu 2b. Rezultat testa kasnije samo mijenja vrijednost i status pretpostavke.

Pravila za mete (6.5, 6.9) moj su prijedlog prema analizi neprijatelja. Vlasnik ih vidi u ovom dokumentu.

---

## 6. Model izračuna

Sve što ovdje nije spomenuto ostaje kao u glavnom dizajnu §6 i u engineu faze 2.

### 6.1 Izvori brojki

- **Redoslijed:** prvo vrijednost iz datoteka igre (`game-files`), zatim wiki, zatim pretpostavka.
- **Predmet bez retka u izvozu** zadržava wiki brojke. Takav predmet je naveden u manifestu, uz razlog (7.2). Redak dobiven tumačenjem (npr. Spriggan, 6.9) koristi se, a u manifestu ima bilješku.
- **Izvor:** svaka brojka zadržava svoj izvor. Kurirani hook u `effects.json` može umjesto broja pokazivati na vrijednost iz igre (7.3).
- **`LICENSE-DATA.md`** dobiva odlomak o mapi `game/`:
  - Datoteke u njoj sadrže samo brojke pročitane iz datoteka igre, za sadržaj koji je u igri.
  - U njima nema slika, zvukova ni teksta igre.
  - Wiki dio i dalje je pod CC BY-SA 4.0.

### 6.2 Oružja

Za oružje i njegovu Mysterium razinu vrijedi sljedeće.

- **Redak razine:**
  - Mysterium 0, I, II i III čitaju retke Common, Rare, Epic i Legendary iz `<Tip>AttribData.json` (F).
  - Demonska oružja imaju samo Common.
  - Blessed se ne koristi.
- **Rasponi:** gdje arhetip (`Archetypes.json`) ima raspon Min–Max, ocjena 0–100 u retku razine bira točku u njemu.
  - Ocjena 0 je slabiji kraj: manja šteta, dulji razmak između pucnjeva, dulji reload.
  - To je **A-TIER-INDEX** (assumed). Pravilo daje vrijednosti s wikija za sva oružja s rasponom, osim Hangfirea i Oraclea.
- **Granice (clamp):** konačna vrijednost svodi se u raspon polja `*Clamp`, a `Max` 0 znači da gornje granice nema.
  - To je **A-CLAMP** (assumed).
  - Primjeri: Tribunal 1000 ms → 600 ms, tj. 1,67 pucnja u sekundi, što odgovara wikijevih 1,6. Striga reload 3,6 s → 3,0 s.
- **Šteta:** `D` = `BaseDamage` (F).
  - Kod sačmarica šteta vrijedi po pucnju i svi pelleti pogađaju: **A-PELLETS** (assumed).
  - Broj pelleta služi samo za prikaz.
- **Brzina paljbe** = 1000 / `TimeBetweenShots` (ms) (F).
  - Burst paljba: `BurstSize / (BurstSize · TBS + BurstDelay)`. Koschei tako puca 6,25 puta u sekundi.
- **Spremnik** = `ClipSize`.
- **Rezerva** = `MaxAmmo − ClipSize + AmmoReserves · WeaponMaxAmmoStat_MaxAmmoModifier`.
  - Da Ammo Reserves povećava `MaxAmmo` je F, a zbroj je I.
- **Reload** = clamp(`ReloadTime + WeaponHandling · WeaponHandlingStat_ReloadTimeModifier`).
  - Da Weapon Handling skraćuje reload je F.
  - Zbroj je **A-HANDLING** (assumed, nova vrijednost).
  - `AutoReloadDelay` (0,25 s za pet oružja; 0,05 s za demonska oružja i Strigu) dodaje se svakom reloadu. To je dio A-RELOAD (assumed).
- **Domet pune štete** = `BaseRange + WeaponRange · WeaponRangeStat_RangeModifier`.
  - S nišanjenjem se množi s `OpticsMultiplier`: **A-ADS-RANGE** (assumed). Dokaz: wikijev ADS domet = hip domet × `OpticsMultiplier`.
- **Pad štete** (oblik je **A-FALLOFF**, assumed):
  - puna šteta do dometa
  - zatim linearni pad do `FalloffValue` × šteta, na dometu + `FalloffRange`
  - zatim `FalloffValue` sve do `CutoffRange` (100 m za sva oružja)
- **Crit:** `CriticalSectionMultiplier` (CSM) i `CriticalDamageMultiplier` (CDM, 1 za sva oružja) ulaze u weak spot (6.5).
- **Posebna oružja** zamjenjuju ili dopunjuju `weapon-overrides.json`:
  - **Tempest:** šteta raste s ×1 na ×2 kroz 3 s paljbe. Prosjek preko spremnika je ≈ 21, a ne 19,175. Linearni rast od prvog metka je pretpostavka.
  - **Whisper:** radijalna šteta po krivulji udaljenosti, 220 do 5 m i 50 od 11 m, bez crita.
  - **Koschei:** nema reloada, spremnik se sam puni (6.7).
  - **Martyr:** nišanjeni čavli daju ×2, a ne ×3. To je bilješka; hip fire računa se generički.
  - **Falling Star, Judgment i Hypnosis:** punjenje (charge) ostaje bilješka s oznakom ≈, uz vremena iz datoteka (Hypnosis 1,3 s, Judgment 0,7 s).
- **Razlika od wikija:** kad se brojka iz igre razlikuje od wikija, vrijedi igra. Primjer: Hangfire puca 1,82 puta u sekundi na M0, a 2,22 na M1.
- **Hookovi koji mijenjaju brojke oružja** ulaze u atribut igre koji mijenjaju. Atribut svakog arcanuma i beada naveden je u `stats-extracted.json` (F).

  | Atribut | Što ga mijenja |
  |---|---|
  | `ReloadTime` | Weapon Handling (dodaje ms), Fast Reload, Ignition i ostali hookovi na reload |
  | `RateOfFireMultiplier` | Fire Rate Boost, Elemental Fire Rate |
  | `ClipSize` | Large Magazine |
  | `MaxAmmo` | Ammo Reserves stat, Ammo Reserves bead (+20 % osnovnog `MaxAmmo`) |

  - **Redoslijed unutar atributa** (GAS, F): prvo zbroj dodavanja, zatim množenje zbrojem viškova (×0,8 i ×0,9 daju ×0,7).
  - **Granica atributa** dolazi na kraju (A-CLAMP). Fast Reload tako ne može spustiti reload ispod donje granice oružja.
  - **Hook s uptimeom** se, kao u fazi 2, najprije pomnoži uptimeom, a zatim ulazi u zbroj.
  - **Brzina paljbe** = 1000 / clamp(`TimeBetweenShots`) · `RateOfFireMultiplier`. Množitelj dolazi nakon granice razmaka pucnjeva (assumed, A-CLAMP), pa Elemental Fire Rate i na Hailstormu daje punih +50 %.
  - **`MaxAmmo` je ukupna municija** (**A-MAXAMMO**, assumed, nova). Rezerva = `MaxAmmo − ClipSize`, najmanje 0.
    - Large Magazine tako ne dodaje municiju, nego puni veći spremnik iz rezerve.
    - To je promjena prema fazi 2, gdje je Large Magazine povećavao ukupnu municiju. Mijenja metriku Demonic i poredak u Tormentu VII (test G22).
  - **Razine krivulja:**

    | Izvor | Razina krivulje |
    |---|---|
    | perkovi i statusi oružja (`PerkAbilityData`, `WeaponDamageProficiencyData`) | Mysterium |
    | spellovi i magični predmeti | Mysterium + 1 |
    | beadovi | razina beada (I–III) |
    | arcana | razina arcanuma (1–3) |

    - Za spellove je to F. Svaka krivulja spella na razini 0 ima vrijednost 0, uključujući domet, trajanje i broj projektila, pa spell na Mysteriumu 0 koristi razinu 1.
    - Stormball tako daje 22,5 / 30 / 37,5 / 37,5 % na Mysteriumu 0–III.
    - Burning Stake daje 25 / 31,25 / 37,5 / 37,5 % (u fazi 2 bilo je 25 / 25 / 31,25 / 37,5).
    - Manifest za svaki izvor krivulje navodi pomak razine.
    - Test provjerava da svaki hook s ključem igre i `minMysterium` 0 ima vrijednost veću od 0 na Mysteriumu 0.

### 6.3 Atributi i statovi

Stat se računa iz atributa builda:
- `x = Σ težina · atribut`, s težinama iz `PlayerStatData.json`. Da je atribut iz builda ulaz krivulje 0–100 je **A-ATTR-INPUT** (assumed, nova).
- Krivulja `StatCurve_*` (UE RichCurve) daje vrijednost.
  - Normalizirani stat = `Min + (Max − Min) · krivulja(x)`.
  - Ostali statovi = `clamp(krivulja(x), Min, Max)`.

| Stat | Težine (F) | Raspon (F) | Gdje ulazi |
|---|---|---|---|
| Blessed Aim | Faith 0,9 + Arsenal 0,1 | 0–1, zatim krivulja šanse 0–35 % | šansa Blessed Aima (6.5) |
| Weapon Handling | Arsenal 0,8 + Blood 0,2 | 0–1 | reload (6.2) |
| Ammo Reserves | Arsenal 0,8 + Mind 0,2 | 0–1 | rezerva (6.2) |
| Weapon Range | Arsenal 1,0 | 0–1 | domet (6.2) |
| Elemental Duration | Witchery 1,0 | 1,0–1,5 | trajanje statusa (6.8) |

- **Šansa Blessed Aima** = krivulja šanse(stat) + beadovi (`BlessedAimChanceModifier`). Dodavanje nakon krivulje je assumed (A-BLESSED).
  - Ručni unos A-BLESSED ostaje kao override. Kad ga igrač postavi, zamjenjuje izračunatu osnovnu šansu.
- **`scenario.ignoreAttributes`** zadržava značenje iz faze 2: preskače uvjete beadova i uzima „up to“ vrijednosti.
  - Statovi uvijek dolaze iz `build.attributes`.
  - Koje atribute pretpostavljaju Torment buildovi, odlučuje faza 4 (12).
- **Prazan build** ima sve atribute 0. Neutralni DPS u Libraryju zato koristi `ReloadTime` bez Handlinga, što je reload s wikija.

### 6.4 Šteta po pogotku: stupnjevi

Igra štetu računa u stupnjevima (F: bazeni atributa i stupnjevi modifikatora, `stats-report.md` §8 i redoslijed događaja štete u §3).

| # | Stupanj | Što je u njemu |
|---|---|---|
| 1 | Osnovna šteta | `D` (6.2) × pad štete na udaljenosti (6.6) |
| 2 | BaseDamage, od osnovne vrijednosti (zbroj) | Firepower Boost, Range Sacrifice, Full of Magic, Final Bullet, Reload Slide, Fertilizer, Full Health Firepower, Mysterium perkovi oružja |
| 3 | BaseDamage, od trenutne vrijednosti | Health Sacrifice, Empty of Magic, Elemental Firepower, Revenge. Svaki od njih množi (assumed). |
| 4 | WeaponPower (zbroj) | Barachiel, Power Drain, fetiši, snaga po slotu (Dulled) |
| 5 | Crit (6.5) | weak spot i Blessed Aim, s bonusima na `CriticalDamageMultiplier` (Deadeye) |
| 6 | PreAdd (zbroj) | Bead of Cain i Brawler, protiv „powerful“ meta |
| 7 | PostAdd (zbroj) | Freeze ×1,5, Stun ×2, Blindfire (samo pogoci bez crita), Anti-Element, Cleansing Fire |
| 8 | Elementi | Burn (`1 + m · AP`), bonusi protiv gorućih (Accelerant, Pyrolysis) i smrznutih (Pagophobia), kao u fazi 2 |
| 9 | Torment I | ×1,5, nakon „pure“ modifikatora (F: redoslijed događaja) |
| 10 | Otpornost mete | kao u fazi 2 |
| 11 | Pravilo dometa | Tormenti III i IV (6.6) |

- **Unutar jednog bazena bonusi se zbrajaju.** To je F: GAS pravilo za modifikatore istog atributa.
- **Između bazena i stupnjeva bonusi se množe, a unutar PostAdd zbrajaju.** To je **A-STACK** (assumed). Zato Freeze i Stun zajedno daju ×2,5, a ne ×3.
- **Očekivanje:**
  - `E_hit = B · P · Σ_t p_t · c_t · Q_t · E_el · T_I · (1 − r) · f_T`
  - `B` je umnožak stupnjeva 1–4, a `P = 1 + ΣPreAdd`.
  - `t` je vrsta pogotka: običan, weak spot ili Blessed Aim. `p_t` je njezina šansa, a `c_t` njezin crit multiplikator (6.5).
  - `Q_t = 1 + Σ uptime · PostAdd bonus`, s Blindfireom samo za običan pogodak.
  - `E_el` je stupanj 8, `T_I` je Torment I, `r` je otpornost mete, a `f_T` je pravilo dometa.
  - PostAdd je zbroj, pa je njegovo očekivanje točno bez obzira na A-STATUS-IND.
  - Umnošci između stupnjeva koji ovise o statusima i dalje koriste A-STATUS-IND.
- **Hookovi:** svaki hook u `effects.json` dobiva bazen ili stupanj igre umjesto sadašnje kategorije, prema tablici u `stats-report.md` §8.
- **Torment IV** („only critical hits“) briše običan pogodak. **Torment VI** („no crits“) ostavlja samo običan pogodak. Oba pravila vrijede kao u fazi 2.

### 6.5 Crit i weak spot

- **Sekcije (F).** Svaki neprijatelj ima sekcije tijela u `BoneModifierComponent.Sections[]` blueprinta. Sekcija s `CriticalInfo` ima:
  - osnovni multiplikator `b` (`BaseDamageMultiplier`)
  - crit multiplikator `s` (`CriticalDamageMultiplier`)
  - oznaku zadane sekcije (`bDefaultCriticalSection`)

  Standardnu sekciju ima 49 od 62 neprijatelja s wikija: glava, `b` = 1 i `s` = 1,2.
- **Pravilo** (**A-CRIT**: vrijednosti su F, a pravilo assumed):
  - Crit pogodak množi se s `c = b · (1 + (s − 1) · CSM) · (1 + Σ crit bonusi)`.
  - Za standardnu sekciju pravilo daje wikijev postotak 100 + 20 × CSM za svih 29 oružja s običnim pogotkom.
  - Daje i 38 → 51 iz wikijeva testa u igri (All-Seeing Eye na Husku).
  - Deadeye (+0,1 / 0,15 / 0,2, tri razine iz igre) množi cijeli crit pogodak, kao u fazi 2. Test G1 to razlučuje.
- **Koja sekcija** (dio **A-WEAKSPOT**, assumed):
  - Pogoci u weak spot (udio `w`) i Blessed Aim critovi koriste zadanu sekciju mete. Oznaka `Damage.ForceCriticalHit` kaže: „just like it would hit a critical section“.
  - Bez zadane sekcije uzima se sekcija s najvećim multiplikatorom.
  - Lomljive sekcije računaju se kao cijele.
  - Weak spot koji se uključuje tijekom igre koristi spremljene vrijednosti.
- **Weak spot bez bonusa** (`s` = 1): Executioner, High Executioner, Warden, Sentinel i Master Sentinel. Pogodak se i dalje računa kao crit za učinke koji se okidaju critom (I).
- **Crowd i Boss** koriste standardnu sekciju (`b` = 1, `s` = 1,2). Ona vrijedi za gotovo sve Minor neprijatelje i za 3 od 4 Familiara (Concelebrant je iznimka).
- **Blessed Hits Bead** (+50 % na Blessed Aim crit) ostaje kao u fazi 2.
- **Posebni neprijatelji** (bilješka na zapisu neprijatelja i u Libraryju):
  - Holy Sister i Devotee: glava 1,5, rep 2.
  - Concelebrant: lubanje i glava s `b` = 1,5 i `s` = 1,5, bez zadane sekcije.
  - Spore-head: lomljive spore 2,4 / 2,4 / 1,5.
  - Stone Golem: sekcija bez kostiju, `s` = 4.
  - Madman, Bonsaire i Spore-father: weak spot se uključuje tijekom igre.

### 6.6 Udaljenost, pad štete i Tormenti III i IV

- **Scenarij** dobiva polje `distance: number | null`, u metrima.
- **`null` (zadano):** svako oružje računa se na udaljenosti na kojoj nanosi punu štetu, pa pada štete nema.
- **Broj:** sva oružja računaju se na toj udaljenosti.
  - Svako dobiva svoj pad štete (A-FALLOFF).
  - Uzima se nišanjeni domet (A-ADS-RANGE), jer se na udaljenost puca s nišanjenjem.
- **Torment III** („normal damage only to close enemies“, granica 18 m, F):
  - uz `null` nema učinka
  - uz udaljenost veću od 18 m vrijedi kazna A-T-RANGE
- **Torment IV** („normal damage only to distant enemies“):
  - uz `null` sva se oružja računaju na 18 m, s padom štete
  - uz udaljenost manju od 18 m vrijedi kazna A-T-RANGE
- **Kazna A-T-RANGE** ostaje ×0,5 (assumed). Datoteke pokazuju samo da postoji provjera `CanDealDamage`, bez iznosa (test u 9).
- **Whisper** se uz `null` računa na 5 m ili bliže, pa je šteta 220.
- **Rezultat po oružju** dobiva:
  - domet pune štete, bez nišanjenja i s nišanjenjem, s Arsenalom iz builda
  - udaljenost na kojoj je oružje računato

### 6.7 Ciklus paljbe

- Brzina paljbe, spremnik, reload i rezerva dolaze iz 6.2. Formule za burst i sustained DPS iz glavnog dizajna ostaju.
- **Shell reload** imaju Psychopomp, Echo, Judgment i Nemesis. Blueprint im kaže `AbilityShotgunReload_C` (F).
  - Reload iz praznog spremnika je lanac montaža: početak, (N − 2) metka i zadnji metak.
  - Svaka montaža se ubrzava tako da jedan metak traje `ReloadTime` (0,6 s, a s Handlingom manje).
  - To je **A-SHELL** (assumed, nova vrijednost). Echo tako puni 7,4 s umjesto 3,6 s, a ostale tri 5,8–9,6 s.
  - Duljine montaža čita skripta (7.7).
- **Koschei** nema reload. Nakon 0,5 s bez paljbe spremnik se sam puni:
  - brzina raste od 2 metka u sekundi do 15 u sekundi kroz 2,5 s, s potencijom 1,5 (F: `Perk_AR_Bone`, `PerkAbilityData`)
  - prazan spremnik je pun ≈ 4,2 s nakon zadnjeg pucnja
  - najveća brzina 15/s i oblik rasta su **A-KOSCHEI** (assumed, nova)
- `AutoReloadDelay`: vidi 6.2.

### 6.8 Statusi

- **Pokrivenost:** razredi uptimea (A-UPTIME-*) ostaju, a pokrivenost se i dalje računa kao `1 − (1 − u)^d`. Novo je kako se dobiva `d`:
  - `d = (trajanje na rangu mete ÷ trajanje na običnom neprijatelju) · faktor trajanja · (1 − otpornost)`
- **Trajanje po rangu** (F: `BPDimensionElementalComponent`):

  | Status | Običan | Major | Boss |
  |---|---|---|---|
  | Shock | 6 s | 4 s | 4 s |
  | Freeze | 8 s | 3 s | 2 s |
  | Decay | 5 s | 10 s | 15 s |
  | Burn | nije u datotekama | 7 s | nije u datotekama |

  - Burn zato ne ovisi o rangu (assumed).
  - Minor neprijatelj koristi stupac „Običan“, Major stupac „Major“, a Miniboss i Boss stupac „Boss“. Da Miniboss koristi boss trajanja je dio A-DURATION (assumed).
- **Faktor trajanja:**
  - Formula: `(Elemental Duration · (1 + 0,25 · Elemental Duration Bead) − 0,7 · Acute Ailment) · (1 + Lasting Element za taj element)`.
  - F: Witchery stat, bead od osnovne vrijednosti, Acute −0,7.
  - Kombinacija s Lasting Elementom i s otpornošću mete je **A-DURATION** (assumed, nova).
- **Snaga statusa** (F, pravilo `Power / 100`):
  - Stormball po razini daje 22,5 / 30 / 37,5 %.
  - Dynamo Ring daje 18 %.
  - Barachiel daje i +25 % snage statusa oružja.
- **Shock** (F): udio je 0,3 na Power 100, a domet 14 m.
  - Polje za pad po skoku ne postoji nigdje u izvozu.
  - Pad ostaje 0,5 (assumed, test G10).
- **Decay:** neprijatelj prima 10 štete u sekundi na Power 100 (F).
  - Interval ticka na neprijatelju nije 1 s kao kod igrača (I), a točna vrijednost je u kodu igre.
  - A-DECAY-TICK zato ostaje 5 tickova u sekundi (assumed).
- **Burn i kombinacije:** Burn od 25 % i kombinacije s Burnom ostaju kao u fazi 2 (assumed).
  - Datoteke potvrđuju samo da na neprijateljima nisu 0.
  - Datoteke potvrđuju i da Burn nije 0,5 kao kod igrača.
- **Izvan izračuna** (bilješka na `#/math`):
  - eksplozija kad se spoje Burn i Freeze
  - Freeze koji blokira Stun

  A-STATUS-IND ostaje.

### 6.9 Mete

- **Tip neprijatelja** dolazi iz `DT_CharacterLore.Type` (F): Minor, Major, Miniboss ili Boss.
  - Prophet of the Whispering God ima tip „Whispered“.
  - Oznake `Type.Character.Enemy.*` koje igra provjerava ne dodjeljuje nijedna izvezena datoteka.
  - Da tip iz lore tablice odgovara oznaci je I. Dokaz: 7 od 9 Miniboss neprijatelja s wikija gasi boss bar.
- **„Powerful“ = Miniboss ili Boss** (**A-POWERFUL**: uvjet Bead of Caina je F, a čitanje tipa assumed).
  - To su 4 Familiara, 4 Faithfula, Watch Commander, High Executioner, Sepulcher, Bonsaire i Spore-father.
  - Stone Golem više nije powerful, jer mu je tip Major.
  - Prophet (6000 HP) ostaje powerful kao u fazi 2, uz oznaku da je nesigurno (test G20).
  - Elite i Ascended nisu powerful, jer ih Cainov uvjet ne navodi. A-POWERFUL zato više nije prekidač za varijante.
- **Varijante** (**A-VARIANT**, assumed): Elite ×2 HP, Ascended ×2 HP, a oboje ×3 (ne ×4).
  - Jedini učinci u izvozu koji podvostručuju HP neprijatelja su Multiplicitive ×2.
  - GAS zbraja višak takvih modifikatora: 1 + 1 + 1.
  - Koje učinke varijanta stvarno primjenjuje, zapisano je u kodu igre (test G8).
- **Cleansing Fire** vrijedi samo za neprijatelja koji je i Elite i Ascended.
  - Uvjet navodi obje oznake (F). Da znači „obje“ je I, jer drugdje u igri isti oblik znači „sve od“.
  - U fazi 2 vrijedio je za bilo koju varijantu.
- **Crowd:** glavna meta i 2 dodatna Minor neprijatelja (A-CROWD). Ima standardni weak spot i običan red trajanja, a nije powerful.
- **Boss:** jedna meta tipa Boss, sa standardnim weak spotom i boss redom trajanja. Powerful je, a otpornosti se ignoriraju kao u fazi 2.
- **Konkretan neprijatelj:** HP, otpornosti, tip i sekcije dolaze iz `game/enemies.json`.
  - HP iz igre jednak je wikiju za svih 61 neprijatelja s retkom (F).
  - Spriggan je redak `MiniLarva` (I; HP 100 kao na wikiju). U manifestu ima bilješku.
- **Izvan izračuna** (bilješka na `#/math` i u Libraryju):
  - štitovi i oklopi koji blokiraju pogotke: Blunderbusser, Shieldbearer, Buckler Swordsman, Sentinel
  - lomljive sekcije koje padnu na ×0
  - razdoblja imuniteta: Concelebrant pod zemljom, Axeman dok je nestao

### 6.10 Tormenti

| Modifikator | Vrijednost | Status |
|---|---|---|
| Torment I: ranged attacks deal increased damage | ×1,5 | `game-files` (A-T-DMG) |
| Torment III i IV: pravilo dometa | granica 18 m, kazna ×0,5 | granica `game-files`, kazna `assumed` (A-T-RANGE) |
| Torment VI: everyone has less health | ×0,5 | `game-files` (A-T-HEALTH) |
| Torment VII: everyone has more health | ×2 | `game-files` (A-T-HEALTH) |
| Tormenti V, VII i VIII: status power greatly increased | ×1 za igračeve statuse | `assumed` (A-T-POWER) |
| Alpha | parovi koji se isključuju: 11↔12, 20↔21, 22↔23 | `game-files` |

- **A-T-POWER:** graf sposobnosti (`TormentAbility_Base_01_04`, funkcija `ProcessStatusDamages`) uspoređuje izvor štete s igračem. Pojačanje od +300 (Decay +200) tako najvjerojatnije vrijedi samo za neprijateljske statuse (I).
- **Alpha:** engine dobiva upozorenje `incompatibleAlphaModifiers`. U ključevima to su parovi `healthUp`↔`healthDown`, `critOnly`↔`noCrits` i `rangeRuleFar`↔`rangeRuleClose`.

### 6.11 Registar pretpostavki

| ID | Faza 2 | Faza 2b | Status |
|---|---|---|---|
| A-CRIT | crit damage ÷ 100 | `b · (1 + (s − 1) · CSM)` po sekciji mete; Deadeye množi (6.5) | assumed (`s`, `b` i CSM su F) |
| A-WEAKSPOT | 40 % | 40 % na zadanoj sekciji mete (6.5) | assumed |
| A-BLESSED | 0 % | izračun iz atributa; unos postaje override | assumed (krivulje su F) |
| A-STACK | zbroj u kategoriji, množenje između | stupnjevi igre (6.4) | assumed (bazeni su F) |
| A-UPTO | maksimum | vrijednost na atributu 100 | game-files |
| A-RES | metak je fizička šteta | isto, osim Tempesta (Air) | game-files |
| A-T-RANGE | ×0,5 po vrsti oružja | 18 m po pogotku, kazna ×0,5 | assumed |
| A-FALLOFF | meta u dometu | oblik pada (6.2) | assumed |
| A-ROF | metci u sekundi | 1000 / TBS | game-files |
| A-RELOAD | sekunde po punom reloadu | `ReloadTime` + `AutoReloadDelay` | assumed (`ReloadTime` je F) |
| A-SHELL | 0,6 s × spremnik | lanac montaža (6.7) | assumed |
| A-HANDLING | ne računa se | skraćuje reload (6.2) | assumed (učinak je F) |
| A-T-POWER | ×2 | ×1 za igrača | assumed |
| A-UPTIME i razredi | bez promjene | bez promjene, uz trajanja iz 6.8 | assumed |
| A-STATUS-IND | neovisni | bez promjene | assumed |
| A-DECAY-TICK | 5 u sekundi | bez promjene; na neprijatelju interval nije 1 s | assumed |
| A-SHOCK-BURN | lanac se ne računa | bez promjene | assumed |
| A-CROWD | 2 dodatna Minor | bez promjene | assumed |
| A-VARIANT | ×2 svaki, ×4 zajedno | ×2 svaki, ×3 zajedno (6.9) | assumed |
| A-GNOSIS-HP | fiksno | bez promjene; nema skaliranja u izvozu | assumed |
| A-T-HEALTH | ×1,5 / ÷1,5 | ×2 / ×0,5 | game-files |
| A-T1-SCOPE | vrijedi za igrača | bez promjene; dokaz iz `TormentAbility_10` | assumed |
| A-T-DMG | +25 % | ×1,5 | game-files |
| A-ROSARY-SLOTS | 1·2·3·4·4·5·5·5 | bez promjene | game-files |
| A-POWERFUL | Faithful, Familiar, bossovi; prekidač za varijante | tip Miniboss ili Boss; bez prekidača (6.9) | assumed (Cainov uvjet je F) |
| A-TTK | samo pogoci oružja | bez promjene | assumed |

Nove pretpostavke (sve `assumed`):

| ID | Sadržaj |
|---|---|
| A-TIER-INDEX | ocjena 0–100 u retku razine bira točku u rasponu |
| A-CLAMP | granice vrijede za konačnu vrijednost |
| A-PELLETS | šteta po pucnju, svi pelleti pogađaju |
| A-ADS-RANGE | nišanjenje množi domet s `OpticsMultiplier` |
| A-ATTR-INPUT | atribut iz builda je ulaz krivulje statova |
| A-DURATION | kako se faktor trajanja slaže s Lasting Elementom i otpornošću; Miniboss koristi boss trajanja |
| A-KOSCHEI | brzina i oblik samopunjenja |
| A-MAXAMMO | `MaxAmmo` je ukupna municija; veći spremnik se puni iz rezerve |

- Svaka pretpostavka u obrazloženju navodi dokaz iz datoteka (datoteka i polje) i test iz 9 koji bi je potvrdio.
- `source` ostaje link na wiki samo kad je dokaz s wikija.

### 6.12 Ulazi i rezultat engina

- `Scenario` dobiva `distance: number | null` (6.6).
- `WeaponResult` dobiva domet pune štete (bez nišanjenja i s nišanjenjem) i udaljenost na kojoj je oružje računato.
- `HitBreakdown` dobiva faktor pada štete, odvojeno od pravila dometa Tormenta.
- `WarningCode` dobiva `incompatibleAlphaModifiers`.
- Sve ostalo u `Build`, `Scenario` i `BuildResult` ostaje kao u fazi 2, pa planer iz faze 3 radi s istim ugovorom.

---

## 7. Skripta `data:game`

### 7.1 Pokretanje

- Naredba: `npm run data:game -- --game-version 0.9.6 [--export <putanja>]`.
- Zadana putanja izvoza je `data-raw/game/<verzija>/Witchfire/Content`, s mapama `Gameplay` i `Characters`.

### 7.2 Manifest

Verzionirana datoteka u `scripts/data/game/` kaže:
- za svaki slug s wikija koji redak igre mu odgovara: arhetip i retci razina oružja, `EnemyData` redak i blueprint neprijatelja, redak beada, arcanuma, spella ili predmeta
- za svaku pojedinačnu vrijednost datoteku i polje
- poznate rupe, svaku s razlogom
- retke dobivene tumačenjem, s bilješkom (npr. Spriggan = `MiniLarva`)

Ponovno pokretanje za istu verziju daje isti izlaz.

### 7.3 Izlaz

`src/data/<verzija>/game/`:

| Datoteka | Sadržaj |
|---|---|
| `meta.json` | verzija igre, datum, izvor `game-files` |
| `weapons.json` | po slugu i Mysterium razini: vrijednosti iz 6.2, s granicama i modifikatorima statova; montaže za shell reload |
| `enemies.json` | po slugu: HP, otpornosti, tip, sekcije weak spota, varijante |
| `stats.json` | težine, rasponi i ključevi krivulja statova iz 6.3, krivulja šanse Blessed Aima |
| `statuses.json` | trajanja po rangu, Shock, Decay, Freeze i Stun multiplikatori |
| `torments.json` | vrijednosti iz 6.10 |
| `values.json` | vrijednosti za hookove: ključ → broj ili niz po razini |

- **Izvor zapisa:** svaki zapis nosi izvor u obliku `datoteka#redak.polje`, s putanjom relativnom na `Content/`.
- **Hook s vrijednošću iz igre** piše `{"game": "<ključ>"}` umjesto broja.
  - Loader u `src/data/index.ts` taj ključ zamijeni brojem prije validacije.
  - Ključ bez vrijednosti je greška pri učitavanju i pada test.
- **Koji hookovi prelaze na ključeve igre:**
  - sva arcana (razine 1–3 iz `BoostersAbilityData`)
  - beadovi s vrijednostima iz `BeadAbilityData`
  - Stormball, Dynamo Ring i Barachiel

  Ostali hookovi mogu ostati na wikiju (11).

### 7.4 Provjere

- Izlaz validiraju zod sheme u `src/data/schema.ts`.
- Svaki slug iz wiki snimke ima zapis ili je u popisu rupa.
- Skripta se zaustavlja kad polje nedostaje ili nije konačan broj. Poruka navodi slug, datoteku i polje.
- Nijedan redak bez sluga ne ulazi u izlaz, pa tako ni u git.

### 7.5 Izvještaj razlika

Kao kod `data:fetch`, ali po brojci. Uspoređuje s postojećim `game/` iste verzije ili s najvišom nižom verzijom. Primjer retka: `hangfire M0 rateOfFire 2.22 → 1.82`.

### 7.6 Testovi skripte

- Testovi rade na izmišljenom malom izvozu (fixture) u istoj strukturi, s izmišljenim brojkama. Nikad na kopijama datoteka igre.
- Testiraju:
  - čitanje svake vrste podataka
  - zaustavljanje kad polje nedostaje
  - preskakanje redaka bez sluga
  - determinizam: dva pokretanja daju iste bajtove

### 7.7 Montaže

- Skripta čita duljine montaža za shell reload iz `Characters/Weapons`, preko putanja u `Gameplay/Weapons/Data/WeaponAnimations.json`. Čita samo za četiri oružja iz 6.7.
- Čita i vremena oznaka (notify) koje lanac treba.

### 7.8 Dokumentacija

- README, „New game version“, dobiva korak `data:game`.
- `docs/game-data-guide.md`:
  - u koraku 5 traži izvoz mapa `Gameplay` i `Characters`
  - traži `VERSION.txt`
  - dobiva konačan popis testova (9)

---

## 8. Stranica

- **Zaglavlje:** „game v0.9.6 · wiki + game files“.
- **Footer:** „Game data: Witchfire Wiki (CC BY-SA 4.0) and numbers from the game's files.“
- **`#/math`:**
  - Uvod navodi tri izvora: datoteke igre, wiki i pretpostavke.
  - Novi odjeljci:
    - stupnjevi štete
    - atributi i statovi
    - udaljenost i pad štete
    - reload (shell i Koschei)
    - trajanje statusa po rangu
    - tipovi meta i varijante
  - Tablica pretpostavki pokazuje nove statuse.
  - Brojke se čitaju iz podataka, kao u fazi 2.
- **Library:**
  - **Oružja:**
    - Brojke su iz igre, na Mysteriumu 0.
    - Novi stupac „Range“ pokazuje domet pune štete u metrima.
    - DPS stupac se preračunava.
    - Gdje se igra razlikuje od wikija, uz brojku stoji oznaka izvora.
    - Rečenica „Values as listed on the Witchfire Wiki.“ postaje „Values from the game's files at Mysterium 0; differences from the wiki are marked.“
  - **Predmeti:** red „In math“ pokazuje vrijednost iz izračuna, npr. Full Health Firepower +15 / 20 / 25 %.
  - **Neprijatelji:**
    - weak spot, npr. „Weak spot: head ×1.2“
    - oznaka „Powerful“
    - bilješka za posebne slučajeve iz 6.5 i 6.9

## 9. Testovi u igri

Popis spaja testove iz četiri izvještaja:
- S1–S11 iz `stats-report.md`
- pitanja 1–14 iz `weapons-report.md`
- W1–W12 iz `weapon-timing-report.md`
- E1–E11 iz `enemies-report.md`

Poredan je po tome koliko mijenja DPS. U `docs/game-data-guide.md` ide kao zamjena za okvirni popis T1–T9: ID testa, korake iz izvještaja i očekivane brojke. Ako vlasnik odgovor već zna iz igranja, upiše ga i test preskoči.

**Prvi krug** (najveći utjecaj na DPS)

| ID | Što mjeri | Izvor | Pretpostavke koje potvrđuje |
|---|---|---|---|
| G1 | weak spot i Deadeye: All-Seeing Eye tijelo i glava na Husku, zatim s Deadeyeom; glava i rep na Holy Sister | T1, E1 | A-CRIT, A-WEAKSPOT |
| G2 | pad štete i nišanjenje: Midas na 10, 17 i 30 m, bez nišanjenja i s nišanjenjem | T2, pitanje 2 | A-FALLOFF, A-ADS-RANGE |
| G3 | shell reload iz praznog i s jednim metkom manje: Echo, Judgment, Nemesis, Psychopomp | W1, W2 | A-SHELL |
| G4 | atributi: Blessed Aim na ekranu statova i Midasov reload na dvije razine atributa | S1, W11 | A-ATTR-INPUT, A-BLESSED, A-HANDLING |
| G5 | slaganje bonusa: Freeze s Anti-Elementom i bez njega; Firepower Boost i Barachiel zajedno | S6 | A-STACK |
| G6 | kazna izvan dometa u Tormentima III i IV, na 15 i 20 m | S3 | A-T-RANGE |
| G7 | pojačanje statusa u Tormentu VII za igračev Burn | S5 | A-T-POWER |
| G8 | HP Elite, Ascended i Elite Ascended Huska | S10, E8 | A-VARIANT |
| G9 | Burn (+25 %?) i trajanje statusa uz Witchery, Acute Ailment i Elemental Duration | S4, S7 | `burn.magnitude`, A-DURATION |
| G10 | Decay tickovi u sekundi i Shock lanci na tri susjeda | S8, E10, E11 | A-DECAY-TICK, `shock.bounceFactor` |

**Drugi krug** (pojedina oružja i neprijatelji)

| ID | Što mjeri | Izvor |
|---|---|---|
| G11 | Koschei, prazno → puno | W7 |
| G12 | granice: razmak pucnjeva Tribunala i Strigin reload | W6, pitanje 5 |
| G13 | Hangfire i Oracle na M0 i M1 | pitanje 11 |
| G14 | pelleti: jedan Echo pucanj iz blizine na Husku | pitanje 3 |
| G15 | Tempest: spin-up i rast štete | W10, pitanje 7 |
| G16 | ritam Vulturea, Basiliska, All-Seeing Eyea i Hypnosisa | W4 |
| G17 | charge: Martyr, Judgment, Hypnosis | W8, W9, pitanje 12 |
| G18 | Whisper na 4, 8 i 12 m | pitanje 14 |
| G19 | posebni weak spotovi: Stone Golem, Concelebrant, Blessed Aim na Holy Sister | E3, E4, E6 |
| G20 | rang: izgled health bara za Stone Golema, Wardena, Master Sentinela i Propheta | E9, S11 |
| G21 | kad se metci broje pri reloadu; Frostbiteov active reload; `AutoReloadDelay` | W3, W12, pitanje 13 |
| G22 | Large Magazine: smanji li se rezerva, a ukupna municija ostane ista? Fast Reload uz visok Weapon Handling | builder check |

## 10. Kvaliteta i testovi

- **Engine:**
  - test za svako novo pravilo
  - golden testovi koje je wiki provjerio u igri ostaju (npr. 38 → 51)
- **Novi golden testovi iz datoteka:**

  | Što | Očekivano |
  |---|---|
  | Angelus reload | 4,0 s na Weapon Handlingu 0 i 2,0 s na 1 |
  | Hangfire brzina paljbe | 1,82 / 2,22 / 2,0 / 2,22 metka u sekundi na M0–III |
  | Tribunal brzina paljbe | 1,67 metka u sekundi |
  | Blessed Aim | Faith = Arsenal = 30 → 17,2 % |
  | Witchery 30 | faktor trajanja 1,299 |
  | Echo shell reload iz praznog | ≈ 7,44 s |
  | Koschei, prazno → puno | ≈ 4,2 s |
  | Freeze i Stun zajedno | ×2,5 |
  | Midas, Weapon Handling 0,5 i Fast Reload III | reload na donjoj granici, 1,5 s |
  | Large Magazine | ukupna municija ostaje `MaxAmmo` |
  | Stormball na M0 | Shock 22,5 % |

- **Podaci:**
  - sheme za `game/`
  - svaki wiki slug je pokriven
  - svaki ključ igre u hooku se razriješi
- **Skripta:** testovi iz 7.6.
- **Stranica:** testovi za nove tekstove na `#/math` i za stupac „Range“.

## 11. Ostavljeno builderu

- struktura modula skripte i manifesta, imena polja u `game/*.json` te kako loader spaja `game/` s wiki podacima
- evaluacija krivulja: vlastita implementacija UE RichCurvea u engineu ili uzorkovanje u skripti, uz točnost 1e-6 na cijelom rasponu 0–100
- imena i tekstovi novih pretpostavki i odjeljaka na `#/math`
- koji hookovi, osim navedenih u 7.3, prelaze na ključeve igre

## 12. Za sljedeće faze

- **Faza 3 (planer):**
  - unos udaljenosti
  - prikaz dometa
  - atributi sada mijenjaju DPS, pa ih rezultati i prijedlozi moraju uzeti u obzir
- **Faza 4 (optimizer):**
  - koje atribute pretpostavljaju Torment buildovi
  - Torment IV, gdje udaljenost od 18 m mijenja poredak oružja
