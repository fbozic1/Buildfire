# Izvoz podataka iz igre i testovi u igri

**Zašto:** wiki nema sve brojke (koliko daje bod atributa, pad štete s udaljenošću, kako radi crit, koliko jačaju Torment modifikatori). Igra ih ima u svojim datotekama. Ovim postupkom Buildfire dobiva točne vrijednosti umjesto pretpostavki.

**Kada:** prvi put kad stigneš, zatim nakon svakog većeg patcha (npr. 1.0).
**Trajanje (procjena):** izvoz ~45 min, testovi 3–4 h (najbolje u dva termina: prvi krug G1–G10, pa drugi krug G11–G23).
**Trebaš:** Windows PC s instaliranim Witchfireom (Steam ili Epic).

> **Važno:** izvezene datoteke ne objavljuj nigdje (GitHub, Discord, forumi). Devovi su zamolili da se ne dijeli neobjavljeni sadržaj iz datoteka igre, a datoteke su vlasništvo The Astronautsa. Ostaju samo na tvom računalu, u mapi `data-raw/` koja se ne šalje na GitHub. Stranica iz njih uzima samo brojke za stvari koje su već u igri.

---

## Dio 1: izvoz podataka (FModel)

- [ ] **1. Zapiši verziju igre.** Piše u glavnom izborniku igre ili u zadnjim patch notama na Steamu (npr. `0.9.6`).

- [ ] **2. Preuzmi FModel** (besplatan alat otvorenog koda).
  - Otvori <https://github.com/4sval/FModel/releases/latest> (na isto izdanje vodi i <https://fmodel.app>).
  - Pod **Assets** preuzmi `FModel.zip` (oko 21 MB). Ne uzimaj „Source code (zip)“: to je izvorni kod sa `.slnx` datotekom, bez `FModel.exe`.
  - Provjeri da je datoteka prava. U PowerShellu pokreni `Get-FileHash "$env:USERPROFILE\Downloads\FModel.zip" -Algorithm SHA256`. Rezultat mora biti jednak hashu (`sha256:…`) koji GitHub prikazuje uz `FModel.zip` pod Assets.
  - Microsoft Defender ga može označiti kao `Program:Script/…!ml`. To je heuristika strojnog učenja. Ako se hash poklapa, datoteku smiješ vratiti iz karantene.
  - Raspakiraj zip i pokreni `FModel.exe`.
    - Ako Windows kaže „Windows je zaštitio vaše računalo“, odaberi *Više informacija* → *Svejedno pokreni*, jer program nije potpisan.
    - Ako Windows traži instalaciju .NET-a, instaliraj ono što ponudi.

- [ ] **3. Postavi igru.** Kod prvog pokretanja otvara se *Directory Selector* (kasnije ga nađeš u *Settings*).
  - Ako Witchfire nije prepoznat sam: *Add undetected game*, ime `Witchfire`, a putanja vodi do **glavne mape igre** (ne do mape `Paks`):
    - Steam: `...\Steam\steamapps\common\Witchfire` (najčešće `C:\Program Files (x86)\Steam\steamapps\common\Witchfire`)
    - Epic: najčešće `C:\Program Files\Epic Games\Witchfire`
  - *UE Version*: igra radi na Unreal Engineu 4, pa odaberi `GAME_UE4_27`. Ako se datoteke kasnije ne otvaraju (javlja greške), probaj `GAME_UE4_26`.
  - Ako FModel traži **AES ključ**, stani i javi mi. Wikijev modding vodič ga ne spominje, pa ne bi trebao.

- [ ] **4. Učitaj arhive.** U kartici *Archives* označi sve `pakchunk…` datoteke i klikni *Load*.

- [ ] **5. Izvezi podatke kao JSON.** Izvoze se dvije mape, obje istom opcijom: `Witchfire/Content/Gameplay` i `Witchfire/Content/Characters`. U kartici *Folders* otvori prvu, pa drugu.
  - Desni klik na mapu (`Gameplay`, zatim `Characters`), pa **Save Folder's Packages Properties (.json)**.
  - Ako izvoz `Gameplay` traje predugo ili javlja greške, izvezi samo ove podmape (isti desni klik): `Weapons`, `Player`, `AI/Data`, `Inventory`. Uz to izvezi svaku mapu čije ime sadrži *Rosary, Bead, Spell, Arcan, Relic, Fetish, Ring, Incense, Alchemy, Prophec* ili *Torment*.
  - `Characters` izvezi cijelu (samo *Properties*, bez zvukova i tekstura). Ako traje predugo, javi mi pa je podijelimo.
  - Ako se opcija u izborniku zove malo drugačije, traži onu koja sprema *Properties* kao `.json`. *Export Raw Data (.uasset)* koristi samo ako JSON opcije nema.

- [ ] **6. Zapiši nazive fontova (za izgled stranice).** Otvori `Witchfire/Content/Gameplay/UI/Fonts` i **samo zapiši nazive** fontova. Datoteke ne kopiraj. Ako je font javno dostupan, preuzet ćemo ga legalno s njegovog izvora.

- [ ] **7. Spremi u projekt.** FModel sprema u svoju *Output* mapu (putanja piše u *Settings*). Kopiraj izvezenu mapu `Witchfire` u:
  `C:\Projekti\Buildfire\data-raw\game\<verzija>\` (npr. `data-raw\game\0.9.6\`).
  Unutra moraju biti obje mape: `Witchfire\Content\Gameplay` i `Witchfire\Content\Characters`.
  U istu mapu dodaj datoteku `VERSION.txt` s verzijom igre, datumom i platformom (Steam ili Epic). Ona je obavezna jer bilježi verziju, datum i platformu izvoza. Skripta tu datoteku ne čita, nego verziju uzima iz `--game-version` (korak 8), pa pazi da je to ista verzija kao u `VERSION.txt`.

- [ ] **8. Pokreni skriptu.** U terminalu, u korijenu projekta (`C:\Projekti\Buildfire`):
  `npm run data:game -- --game-version <verzija>` (npr. `--game-version 0.9.6`).
  - Skripta čita samo JSON iz `data-raw/` i zapisuje brojke u `src/data/<verzija>/game/`. Ništa iz izvoza ne izvršava ni ne kopira.
  - Na kraju ispiše **izvještaj razlika** u odnosu na prethodni snimak:
    - `First game-files snapshot for <verzija>.` znači da je to prvi izvoz te verzije.
    - `+ …` je novi red, `- …` je red kojeg više nema.
    - Redak oblika `datoteka red polje stara → nova` je vrijednost koja se promijenila (npr. nakon patcha).
    - Ako ne ispiše ništa, ništa se nije promijenilo.
  - Ako ispiše grešku (piše datoteku i polje), kopiraj je i pošalji mi.
  - Za novu verziju igre (npr. 1.0) skripta prvo traži manifest te verzije. Ako javi `No game-files manifest for …`, javi mi pa ga dodamo.

Kad završiš, javi mi **„izvoz gotov“** i pošalji izvještaj razlika. Ostaje samo ono što datoteke ne objašnjavaju: testovi u igri u Dijelu 2. Popis je konačan.

---

## Dio 2: testovi u igri (G1–G23)

Ako odgovor znaš iz igranja, upiši ga i preskoči test.

Testovi su poredani po tome koliko mijenjaju DPS. **Prvi krug (G1–G10)** je najvažniji. **Drugi krug (G11–G23)** su pojedina oružja i neprijatelji, a na kraju Prophecies. Uz svaki test piše što Buildfire trenutno pretpostavlja, pa je lako vidjeti potvrđuje li igra pretpostavku ili je opovrgava. Ako izmjereno odstupa, zapiši točno ono što se dogodilo u igri, ne ono što očekuješ.

**Priprema**
- U postavkama igre provjeri postoji li opcija za prikaz brojeva štete (*damage numbers*). Ako postoji, uključi je jer su tada testovi puno brži.
- Uključi snimanje videa (Windows: `Win + Alt + R` ili Steamovo snimanje). Pogotke i vremena je lakše izmjeriti naknadno.
- Testiraj na **običnim** neprijateljima kojima znamo HP (wiki, Gnosis 0): Revenant 80, Husk 100, Arcabusier 140, Assassin 160. **Ne testiraj** na Elite ili Ascended neprijateljima jer imaju +100 % HP-a. Izuzetak je G8, koji mjeri upravo njih.
- Gdje test uspoređuje dvije štete (glava i tijelo, s bonusom i bez njega), koristi **omjer**. Tako se otpornosti neprijatelja pokrate.
- Za svaki test zapiši verziju igre, Gnosis, oružje i Mysterium razinu, atribute, beadove, neprijatelja i udaljenost.
- Svaki test ponovi **3 puta**.
- **Neki testovi traže Arcanum, a ne bead:** Deadeye (Prophecy of Dead Eyes), Firepower Boost (Prophecy of Destruction), Cleansing Fire (Prophecy of Firearms ili of Destruction), Large Magazine (Prophecy of Gunpowder), Fast Reload (Prophecy of Nimble Fingers) i Anti-Element (wiki ne navodi Prophecy). Arcana se dobivaju nasumično tijekom runa, od Prophecy odabrane u Prophecy Studyju prije runa. Ako se Arcanum ne pojavi, taj se korak preskače. Takvi runovi mogu se spojiti s G23.
- **Atributi utječu na brojke.** „Očekivano“ vrijedi kad su Arsenal, Blood i Mind na 0. Igra ih čita ovako: Weapon Handling = 0,8 Arsenal + 0,2 Blood (kraći reload), Weapon Range = Arsenal (veći domet pune štete), Ammo Reserves = 0,8 Arsenal + 0,2 Mind (veća ukupna municija). Zato se vremena reloada (G3, G11, G12, G13, G21), dometi (G2) i ukupna municija (G22) mijenjaju s atributima. Likovi u pravilu nemaju sve atribute na 0, pa u tom slučaju **upiši razine atributa u stupac `atributi` u `tests.csv`** i ništa ne „opovrgavaj“ sam: očekivanja ću preračunati za tvoje razine. G18 (Whisper) ne ovisi o atributima: Buildfire njegovu štetu čita iz Whisperove vlastite krivulje udaljenosti. Blessed Aim i trajanje statusa ovise o Faithu, Arsenalu i Witcheryju; G4 i G9 navode vlastite razine, a G22 vlastite uvjete.
- Brojke u „Očekivano“ vrijede za Mysterium 0, osim ako piše drukčije. Ako brojevi štete nisu prikazani, broji pogotke do smrti (HP neprijatelja ÷ očekivana šteta).

### Prvi krug (najveći utjecaj na DPS)

#### G1. Weak spot i Deadeye
*Što mjeri:* weak spot i Deadeye: All-Seeing Eye tijelo i glava na Husku, zatim s Deadeyeom; glava i rep na Holy Sister. Potvrđuje A-CRIT i A-WEAKSPOT. Izvor: T1, E1.
1. All-Seeing Eye na Husku, ~5 m: jedan pogodak u tijelo i jedan u glavu. Zapiši prikazanu štetu.
2. Isto s Deadeyeom prve razine (+10 %).
3. All-Seeing Eye na Holy Sister: tijelo, glava i rep. Računaj omjere glava ÷ tijelo i rep ÷ tijelo.

*Očekivano:*
- Husk: 38 u tijelo, 51 u glavu (38 × 1,34).
- S Deadeyeom na glavu: 56 ako množi cijeli crit pogodak (38 × 1,34 × 1,1), 55 ako dodaje 0,1 množitelju (38 × 1,44) ili 52 ako množi samo bonus (38 × 1,374).
- Holy Sister: glava ÷ tijelo = 1,85, rep ÷ tijelo = 2,7. Ako je svugdje 1,34, weak spot množitelj nije svojstvo neprijatelja nego je općenit. Buildfire sada računa po neprijatelju: baza × (1 + (weak spot − 1) × faktor oružja).
- Izmjereno 0.9.6 (All-Seeing Eye na Mysteriumu I): 76 u tijelo svježeg Huska, 101 u glavu; bonus +100 % vrijedi iznad 75 % i ispod 25 % zdravlja, pa Buildfire računa ×1,333 kroz ubojstvo.

#### G2. Pad štete i nišanjenje
*Što mjeri:* pad štete i nišanjenje: Midas na 10, 17 i 30 m, bez nišanjenja i s nišanjenjem. Potvrđuje A-FALLOFF i A-ADS-RANGE. Izvor: T2, pitanje 2.
1. Midas, tijelo Huska, bez nišanjenja: zapiši prikaz štete jednog metka na 10, 17 i 30 m.
2. Isto s nišanjenjem.
3. Ako brojevi štete nisu prikazani, broji pogotke do smrti Huska (100 HP).

*Očekivano:*
- Bez nišanjenja: ≈ 11 na 10 m, ≈ 6 na 17 m, ≈ 1 na 30 m (puna šteta do 13 m, pad do 21 m, na kraju 10 % štete). Pogodaka do smrti: 10, ≈ 17, ≈ 91.
- S nišanjenjem: ≈ 11 na 10 m i na 17 m, ≈ 1 na 30 m (puna šteta do ≈ 18 m). Buildfire sada pretpostavlja ovo.
- Ako je `FalloffValue` samo 10 % smanjenja, izmjerit ćeš ≈ 11, ≈ 10,5 i ≈ 10 (bez nišanjenja).

#### G3. Shell reload
*Što mjeri:* shell reload iz praznog i s jednim metkom manje: Echo, Judgment, Nemesis, Psychopomp. Potvrđuje A-SHELL. Izvor: W1, W2.
1. Isprazni oružje, pokreni reload i izmjeri vrijeme do trenutka kad možeš pucati i do kraja animacije.
2. Isto s jednim metkom manje (a po želji i s dva).
3. Zapiši i može li se pucanjem prekinuti animacija nakon zadnjeg metka.

*Očekivano:* Buildfire sada računa vrijeme od praznog do kraja animacije kao u prvom stupcu. Raspon obuhvaća trenutak kad ulazi zadnji metak (donji kraj) i kraj animacije bez ubrzanja (gornji kraj). Zapiši oba vremena.

| Oružje | Buildfire (prazno) | Raspon (prazno) | Raspon (1 nedostaje) |
|---|---|---|---|
| Echo | 7,44 s | 6,4 – 8,7 s | 0,9 – 2,7 s |
| Psychopomp | 9,64 s | 8,6 – 11,2 s | 0,8 – 2,7 s |
| Judgment | 7,32 s | 5,8 – 7,3 s | 0,8 – 1,8 s |
| Nemesis | 5,84 s | 4,7 – 8,1 s | 0,7 – 1,5 s |

Jednostavna formula „0,6 s × broj metaka“ daje Echo 3,6 s. Ako izmjeriš toliko, početak i kraj animacije ne postoje.

#### G4. Atributi
*Što mjeri:* atributi: Blessed Aim na ekranu statova i Midasov reload na dvije razine atributa. Potvrđuje A-ATTR-INPUT, A-BLESSED i A-HANDLING. Izvor: S1, W11.
1. Na ekranu statova zapiši Faith, Arsenal i Blessed Aim % na dvije razine atributa. Zatim stavi Blessed Aim Bead I i zapiši % opet.
2. Midas: izmjeri jedan reload iz praznog (Arsenal = Blood = 20, pa Arsenal = Blood = 30).
3. Ako ne možeš namjestiti jednake atribute, zapiši sve razine pa ja izračunam.

*Očekivano:*
- Blessed Aim s Faith = Arsenal: 8,3 % na 20, 17,2 % na 30, 23,9 % na 40. Faith 20 uz Arsenal 10 daje 7,4 %.
- Bead I dodaje točno +15 postotnih bodova (npr. 17,2 % → 32,2 %).
- Midasov reload: 4,0 s na Weapon Handlingu 0, ≈ 3,2 s na razini 20 i ≈ 2,8 s na razini 30 (Handling = 0,8 Arsenal + 0,2 Blood; donja granica reloada je 1,5 s).

#### G5. Slaganje bonusa
*Što mjeri:* slaganje bonusa: Freeze s Anti-Elementom i bez njega; Firepower Boost i Barachiel zajedno. Potvrđuje A-STACK. Izvor: S6.
1. Smrznuti neprijatelj (npr. Frost Cone): jedan pogodak Oracleom bez Anti-Elementa, pa s Anti-Elementom prve razine (+10 %). Isto bez Freezea kao osnova.
2. Oracle (do 15 m) na običnom neprijatelju: pogodak s Firepower Boostom prve razine (+10 %), pa samo s Bead of Barachiel (pogodi nakon podizanja streljiva, dok bonus traje), pa s oba.
3. Zapiši prikazanu štetu u svakom slučaju.

*Očekivano (Oracle 160):*
- Osnova 160, smrznut 240 (×1,5). S Anti-Elementom 256 ako se bonusi zbrajaju (×1,6) ili 264 ako se množe (×1,65).
- Firepower Boost 176, Barachiel 200. Oba zajedno: 220 ako se množe (×1,375), 216 ako se zbrajaju (×1,35).
- Buildfire sada: Freeze i Anti-Element se množe (izmjereno u 0.9.6), a bazni bonusi (Firepower Boost) i Barachiel množe se među sobom.

#### G6. Kazna izvan dometa
*Što mjeri:* kazna izvan dometa u Tormentima III i IV, na 15 i 20 m. Potvrđuje A-T-RANGE. Izvor: S3.
1. Torment III: All-Seeing Eye s nišanjenjem na Husku, pogodak u tijelo na 15 m i na 20 m.
2. Torment IV: pogodak u glavu na 15 m i na 20 m (Torment IV broji samo critove).
3. Zapiši i udaljenost; pravilo gleda stvarnu udaljenost od strijelca do pogodka (granica 18 m).

*Očekivano:*
- Torment III ima i pojačanje ranged štete ×1,5, pa normalna šteta u tijelo iznosi 57 (38 × 1,5). Na 15 m: 57. Na 20 m: manje.
- Torment IV: normalna šteta u glavu iznosi 51 (38 × 1,34). Na 20 m: 51. Na 15 m: manje.
- Koliko ostaje izvan granice? Buildfire pretpostavlja pola (×0,5: ≈ 28,5 u Tormentu III na 20 m i ≈ 25,5 u Tormentu IV na 15 m). Ako izmjeriš 0, kazna je potpuna. Zapiši točan udio.

#### G7. Pojačanje statusa u Tormentu VII
*Što mjeri:* pojačanje statusa u Tormentu VII za igračev Burn. Potvrđuje A-T-POWER. Izvor: S5.
1. U Tormentu VII zapali neprijatelja (npr. Blessed Fire Bead ili Burning Stake).
2. All-Seeing Eye u tijelo: šteta na neprijatelju koji gori i na onom koji ne gori.
3. Računaj omjer.

*Očekivano:* ×1,25 (≈ 47 – 48 umjesto 38) ako pojačanje vrijedi samo za statuse neprijatelja. Buildfire sada pretpostavlja ovo (×1). ×2,0 (≈ 76) ako se +300 Powera primjenjuje i na tvoje statuse.

#### G8. HP Elite i Ascended neprijatelja
*Što mjeri:* HP Elite, Ascended i Elite Ascended neprijatelja (Husk ima samo Elite na wikiju, pa za Ascended i oba uzmi Husk Archera, koji ima oba). Potvrđuje A-VARIANT. Izvor: S10, E8.
1. All-Seeing Eye u tijelo: broji pogotke do smrti na običnom Husk Archeru (100 HP), pa na Elite, Ascended i Elite + Ascended.
2. Isto s Cleansing Fireom na neprijatelju koji je samo Elite i na onom koji je Elite + Ascended.
3. Zapiši i koliko štete Ascended neprijatelj nanosi tebi.

*Očekivano:* pogodaka do smrti: 3 (običan), 6 (Elite), 6 (Ascended), 8 (oba, ×3 HP) ili 11 (oba, ×4 HP). Buildfire sada računa ×2 svaki i ×4 zajedno (izmjereno: Elite + Ascended Husk Archer padao je nakon 8, 9 i 8 pogodaka, a 6 uz Cleansing Fire). Uz All-Seeing Eye na Mysteriumu I (×2 iznad 75 % i ispod 25 % zdravlja): ×3 daje 6 pogodaka (uz Cleansing Fire 4), a ×4 daje 8–9 (uz Cleansing Fire 6). Izmjereno 0.9.6: 8, 9, 8 i 6, dakle ×4. Cleansing Fire: bonus samo kad je neprijatelj i Elite i Ascended, ne na samo-Elite.

#### G9. Burn i trajanje statusa
*Što mjeri:* Burn (+25 %?) i trajanje statusa uz Witchery, Acute Ailment i Elemental Duration. Potvrđuje `burn.magnitude` i A-DURATION. Izvor: S4, S7.
1. Burn: All-Seeing Eye u tijelo neprijatelja koji gori (Blessed Fire Bead) i onog koji ne gori.
2. Trajanje: na običnom neprijatelju izazovi Decay (npr. Blight Cyst) i izmjeri trajanje na videu uz zabilježen Witchery (npr. 30).
3. Ponovi s Acute Ailment Beadom, s Elemental Duration Beadom I i s oba.

*Očekivano:*
- Burn: ×1,25 (38 → ≈ 47,5).
- Decay traje 5 s × faktor trajanja. Witchery 30 daje faktor 1,299, dakle ≈ 6,5 s.
- Elemental Duration I: ≈ 8,1 s (faktor 1,624).
- Acute Ailment: ≈ 3,0 s (faktor 1,299 − 0,7 = 0,6). Oba: ≈ 4,6 s (faktor 0,925).
- Ako Acute Ailment umjesto toga množi ×0,3, trajanje je ≈ 1,9 s.

#### G10. Decay tickovi i Shock lanci
*Što mjeri:* Decay tickovi u sekundi i Shock lanci na tri susjeda. Potvrđuje A-DECAY-TICK i `shock.bounceFactor`. Izvor: S8, E10, E11.
1. Decay: izazovi ga na običnom neprijatelju (npr. Parasite, 2 po ticku po wikiju) i na videu prebroji brojeve štete u jednoj sekundi.
2. Shock: postavi tri neprijatelja na 5, 10 i 13 m od pogođenog (npr. Static Ring ili Stormball) i pročitaj njihovu štetu.
3. Zapiši izvor, njegovu štetu po ticku i štetu na svakom neprijatelju.

*Očekivano:*
- Decay: ukupno ≈ 10 štete u sekundi za izvor s Powerom 100, a interval tickova nije 1 s. Buildfire sada računa 4 ticka u sekundi (izmjereno: 4 broja štete u sekundi, triput). Parasite tako pokazuje 4 broja po 2 u sekundi.
- Shock: Buildfire pretpostavlja da svaki sljedeći susjed dobije pola prethodnog udjela. Ako su sva tri susjeda jednaka, lanac nema pada po skoku (domet je 14 m).

### Drugi krug (pojedina oružja i neprijatelji)

#### G11. Koschei, prazno do puno
*Što mjeri:* koliko traje da se Koscheijev magazin sam napuni od praznog. Izvor: W7.
1. Isprazni magazin (36), prestani pucati i izmjeri vrijeme do 36 (Mysterium 0, pa I).
2. Ponovi s magazinom kojem fali 12 metaka.
3. Pritisni reload tijekom punjenja: napuni li išta ili samo pokrene roj?

*Očekivano:* Buildfire računa da punjenje počinje 0,5 s nakon zadnjeg metka i da brzina raste od 2 do 15 metaka u sekundi kroz 2,5 s. Prazan magazin tada je pun ≈ 4,2 s nakon zadnjeg metka (≈ 3,7 s nakon kašnjenja od 0,5 s), a s 12 metaka koji fale ≈ 2,05 s nakon kašnjenja. Ako je najveća brzina 36 u sekundi, izmjerit ćeš ≈ 2,9 s nakon zadnjeg metka (≈ 2,4 s nakon kašnjenja), odnosno ≈ 1,5 s uz 12 metaka koji fale. Reload od 1,0 s nije točan ni u jednom slučaju.

#### G12. Granice
*Što mjeri:* razmak pucnjeva Tribunala i Strigin reload (primjenjuju li se granice na konačnu vrijednost). Izvor: W6, pitanje 5.
1. Tribunal: izmjeri vrijeme od prvog do petog uzastopnog pucnja.
2. Striga: isprazni magazin i izmjeri reload do trenutka kad možeš pucati.

*Očekivano:* Buildfire pretpostavlja da granice vrijede: Tribunal 4 razmaka po 0,6 s = 2,4 s (1,67 pucnja u sekundi), Striga 3,0 s. Bez granice izmjerio bi 4,0 s za Tribunal i 3,6 s za Strigu. Ako Strigin reload traje ≈ 2,0 s, vrijedi trajanje animacije.

#### G13. Hangfire i Oracle po Mysteriumu
*Što mjeri:* Hangfire i Oracle na M0 i M1. Izvor: pitanje 11.
1. Hangfire: izmjeri vrijeme za 10 uzastopnih pucnjeva na M0 i M1.
2. Oracle: izmjeri jedan reload iz praznog na M0 i M1.

*Očekivano:*
- Hangfire: M0 0,55 s po pucnju (1,82 u sekundi), M1 0,45 s (2,22 u sekundi).
- Oracle: M0 2,8 s, M1 2,32 s (Buildfire sada). Ako izmjeriš 2,0 s i 2,48 s, vrijedi drugi kraj raspona.

#### G14. Pelleti
*Što mjeri:* je li šteta sačmarice po pucnju ili po peletu. Potvrđuje A-PELLETS. Izvor: pitanje 3.
1. Jedan Echo pucanj iz blizine u tijelo običnog Huska (100 HP).
2. Zapiši je li mrtav i prikazanu štetu.

*Očekivano:* Husk preživi s ≈ 5 HP i treba mu drugi pucanj (Buildfire sada: 95 po pucnju, ≈ 16 po peletu). Ako padne od jednog pucnja, 95 je šteta po peletu.

#### G15. Tempest
*Što mjeri:* Tempestov spin-up i rast štete. Izvor: W10, pitanje 7.
1. Izmjeri vrijeme od pritiska na paljbu do prve štete, bez nišanjenja i s nišanjenjem.
2. Drži paljbu 4 s bez nišanjenja i prati brojeve štete.
3. S nišanjenjem: jedan pucanj (nalet), zapiši štetu, potrošene metke i trajanje.

*Očekivano:*
- Spin-up: 0,3 s bez nišanjenja, 0,6 s s nišanjenjem.
- Šteta raste od 13 do 26 kroz 3 s i ostaje na 26 (A-RAMP: Buildfire pretpostavlja linearan rast od prvog metka). Prosjek po metku kroz magazin od 40 je ≈ 21 (Buildfire sada 20,96); ≈ 21,9 ako sat počinje tek nakon spin-upa.
- S nišanjenjem: jedan nalet od 169 (13 × 13) uz 8 potrošenih metaka.

#### G16. Ritam pucanja
*Što mjeri:* ritam Vulturea, Basiliska, All-Seeing Eyea i Hypnosisa (dodaje li nešto vrijeme uz razmak pucnjeva). Izvor: W4.
1. Za svako oružje pucaj 5 puta bez stanke i izmjeri vrijeme od prvog do petog pucnja.

*Očekivano (4 razmaka):* Basilisk 3,6 s (0,9 s), Vulture 4,0 s (1,0 s), All-Seeing Eye 4,0 s (1,0 s), Hypnosis 4,4 s (1,1 s na M0). Ako je Vulture oko 6,0 s (1,5 s po pucnju), ponovno napinjanje samostrela dodaje vrijeme.

#### G17. Charge
*Što mjeri:* trajanje nabijanja i množitelji: Martyr, Judgment, Hypnosis. Izvor: W8, W9, pitanje 12.
1. Hypnosis: drži paljbu i izmjeri vrijeme do punog naboja i prozor savršenog pucnja.
2. Judgment: izmjeri vrijeme do punog naboja i štetu nabijenog pucnja.
3. Martyr: izmjeri nabijanje nišanjenog pucnja i štetu čavla.

*Očekivano:*
- Hypnosis: puni naboj 1,3 s, savršeni pucanj 1,3 – 1,45 s. Šteta ×2 na punom naboju (od M1) i ×2 za savršen pucanj (od M2).
- Judgment: puni naboj 0,7 s, šteta do ×1,8 (od M2), 140 → 252.
- Martyr: ≈ 1,0 s, šteta čavla ×2. Zapiši i ako je drukčije.

#### G18. Whisper
*Što mjeri:* Whisperova šteta po udaljenosti. Izvor: pitanje 14.
1. Whisper u neprijatelja na 4, 8 i 12 m. Zapiši prikazanu štetu.

*Očekivano:* 220, ≈ 136, 50 (puna šteta do 5 m, pad do 11 m, nakon toga 50).

#### G19. Posebni weak spotovi
*Što mjeri:* weak spotovi koji ne slijede standardno pravilo: Stone Golem, Concelebrant, Blessed Aim na Holy Sister. Izvor: E3, E4, E6.
1. Stone Golem: All-Seeing Eye na središte prsa, pa na glavu i udove.
2. Concelebrant: All-Seeing Eye u lubanju (kad je otkrivena) i u tijelo.
3. Blessed Aim crit na tijelu: Holy Sister, Husk i Stone Golem.

*Očekivano:*
- Stone Golem: ×6,1 negdje na prsima, ili nigdje critova.
- Concelebrant: lubanja ÷ tijelo = 2,775 (baza i crit), 1,85 (samo crit) ili 1,5 (samo baza). Buildfire sada računa 2,775.
- Blessed Aim crit na tijelu: Holy Sister ×1,85, Husk ×1,34, Stone Golem ×6,1.

#### G20. Rang
*Što mjeri:* rang neprijatelja: izgled health bara za Stone Golema, Wardena, Master Sentinela i Propheta (Prophet of the Whispering God). Potvrđuje A-POWERFUL. Izvor: E9, S11.
1. Zapiši izgled health bara svakog od njih i usporedi ga s Grenadierom (Major) i Anointerom (Faithful).
2. Bead of Cain: šteta na Stone Golemu s beadom i bez njega, pa isto na Anointeru.

*Očekivano:*
- Isti stil kao Grenadier znači Major, dakle nije „powerful“. Buildfire to očekuje za Stone Golema, Wardena i Master Sentinela. Prophet: nepoznato, zapiši. Buildfire ga sada broji kao powerful.
- Bead of Cain daje bonus na Anointeru (10 % + 0,15 % po bodu Faitha, npr. 14,5 % na Faithu 30), a na Stone Golemu ga nema.

#### G21. Kad se metci broje pri reloadu
*Što mjeri:* kad se metci broje pri reloadu, Frostbiteov aktivni reload i `AutoReloadDelay`. Izvor: W3, W12, pitanje 13.
1. Midas i All-Seeing Eye: pokreni reload i opali na ≈ 40 % animacije. Je li magazin već pun ili reload mora završiti?
2. Frostbite: reload s uspješnim i neuspjelim drugim pritiskom i bez njega.
3. All-Seeing Eye: isprazni magazin, pusti da se reload pokrene sam i izmjeri vrijeme do spremnosti. Ponovi pritiskom na reload odmah nakon zadnjeg metka.

*Očekivano:*
- Reload mora završiti: 4,0 s (Buildfire sada). Ako je magazin pun na ≈ 40 %, možeš pucati ≈ 1,7 s (Midas) odnosno ≈ 1,5 s (All-Seeing Eye) nakon pokretanja.
- Frostbite: običan reload 3,5 s; zapiši koliko je kraći uz savršeni pritisak.
- `AutoReloadDelay`: automatski reload All-Seeing Eyea ≈ 4,25 s (4,0 + 0,25), ručni ≈ 4,0 s. Ako su oba ≈ 4,0 s, kašnjenje ne dodaje vrijeme.

#### G22. Large Magazine i Fast Reload (builder check)
*Što mjeri:* smanji li Large Magazine rezervu tako da ukupna municija ostane ista, i prelazi li Fast Reload uz visok Weapon Handling donju granicu reloada. Izvor: provjera enginea (nema izvještaja).
1. Angelus (ukupno 490 metaka, magazin 70): zapiši magazin i rezervu bez Large Magazinea i s njim (prva i treća razina).
2. Midas s Fast Reloadom treće razine (−60 %): izmjeri reload na Weapon Handlingu 0, pa uz Arsenal = Blood = 25 ili više.
3. Zapiši prikazane brojke.

*Očekivano:*
- Ukupna municija ostaje 490: magazin 98 i rezerva 392 (razina I, +40 %), odnosno magazin ≈ 123 i rezerva ≈ 367 (razina III, +75 %; zaokruživanje ±1).
- Fast Reload III na Handlingu 0: 1,6 s. Uz Handling ≥ 0,5: 1,5 s (donja granica). Ako izmjeriš 1,2 s, granica ne vrijedi za Fast Reload.

#### G23. Prophecies i Arcana (builder)
*Što mjeri:* kako igra bira Arcana iz odabranih Prophecies i u kojem je redu koja Prophecy. O tome ovisi kako Buildfire rangira Prophecies za build (faza 4b). Izvor: spec §6.6 („Prophecies određuju koja se Arcana mogu pojaviti“). Veza Prophecy → Arcana dolazi iz podataka s wikija.
1. U Prophecy Studyju zapiši u kojem je redu koja Prophecy. Redovi 1–7 otključavaju se s Gnosisom IV, V i VI.
2. Odaberi samo jednu Prophecy, npr. Prophecy of Fire, pa igraj dok ne dobiješ nekoliko Arcana. Za svako Arcanum zapiši:
   - koje se pojavilo;
   - je li bilo ponuđeno na izbor ili dano bez izbora;
   - ako je bio izbor, koliko je Arcana bilo ponuđeno odjednom.
3. Ponovi s dvije Prophecies, npr. Fire i Firearms, na sličnom dijelu runa. Usporedi koliko je Arcana ukupno bilo s jednom, a koliko s dvije Prophecies.
4. Ako se može, odigraj dio runa bez ijedne Prophecy i zapiši pojavljuju li se Arcana.

*Očekivano (što Buildfire sada pretpostavlja):*
- Svaka odabrana Prophecy donosi Arcana svog tipa („Grants Arcana tied to …“). Uz Prophecy of Fire to su Arcana tipa „Fire Element“. S dvije Prophecies dobiješ više Arcana nego s jednom.
- Unutar jedne Prophecy svako je njezino Arcanum jednako vjerojatno. Zato Buildfire svaku Prophecy ocjenjuje prosjekom njezinih Arcana i rangira ih svaku za sebe. Arcana izvan matematike računa kao 0.
- Ako dvije Prophecies ne daju više Arcana od jedne, nego samo miješaju isti broj Arcana iz većeg skupa, Buildfire mora birati najbolji skup Prophecies, pa može ostaviti slotove prazne.
- Na Gnosisu IV i višem dostupne su sve Prophecies. Ako se redovi otključavaju postupno, zapiši ih i Buildfire će ih poštovati.
- Ako igra nudi izbor između više Arcana, ocjena se mijenja u „najbolje od ponuđenih“.
- Ako se pojavljuju i Arcana izvan odabranih Prophecies, zapiši koja.

---

**Gdje upisati rezultate:** za 0.9.6 postoji gotova Excel tablica `data-raw/game/0.9.6/testovi-0.9.6.xlsx`, s jednim retkom po mjerenju i već upisanim oružjem, neprijateljem, udaljenošću i očekivanom vrijednošću. Vlasnik upisuje samo u žuta polja. Drugi način je datoteka `data-raw/game/<verzija>/tests.csv`, jedan red po mjerenju. Stupac `test` je ID testa (G1–G23). Za testove koji mjere vrijeme upiši vrijeme u sekundama u `biljeska` (npr. `reload 7.4 s`), a `pogodak` ostavi na `-`. Za G23 u `biljeska` upiši odabrane Prophecies i Arcana koja su se pojavila, npr. `Fire; ponuđeno 3: Accelerant, …; uzeto Accelerant`.

```csv
test,datum,verzija,gnosis,oruzje,mysterium,atributi,beadovi,neprijatelj,udaljenost_m,pogodak,pogodaka_do_smrti,prikazana_steta,video,biljeska
G1,2027-01-10,0.9.6,V,All-Seeing Eye,II,Arsenal 20,-,Husk,5,tijelo,3,38,clip01.mp4,
```

Mjerenja ne moraju biti savršena, tri ponavljanja su dovoljna. Iz njih izračunam vrijednosti, a na stranici se te brojke s oznake **assumed** prebace na **measured** ili **game files**.
