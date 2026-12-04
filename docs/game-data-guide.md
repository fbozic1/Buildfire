# Izvoz podataka iz igre i testovi u igri

**Zašto:** wiki nema sve brojke (koliko daje bod atributa, pad štete s udaljenošću, kako radi crit, koliko jačaju Torment modifikatori). Igra ih ima u svojim datotekama. Ovim postupkom Buildfire dobiva točne vrijednosti umjesto pretpostavki.

**Kada:** prvi put kad stigneš, zatim nakon svakog većeg patcha (npr. 1.0).
**Trajanje (procjena):** izvoz ~30 min, testovi ~1 h.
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

- [ ] **5. Izvezi podatke kao JSON.** U kartici *Folders* otvori `Witchfire/Content/Gameplay`.
  - Desni klik na mapu `Gameplay`, pa **Save Folder's Packages Properties (.json)**.
  - Ako to traje predugo ili javlja greške, izvezi samo ove podmape (isti desni klik): `Weapons`, `Player`, `AI/Data`, `Inventory`. Uz to izvezi svaku mapu čije ime sadrži *Rosary, Bead, Spell, Arcan, Relic, Fetish, Ring, Incense, Alchemy, Prophec* ili *Torment*.
  - Ako se opcija u izborniku zove malo drugačije, traži onu koja sprema *Properties* kao `.json`. *Export Raw Data (.uasset)* koristi samo ako JSON opcije nema.

- [ ] **6. Zapiši nazive fontova (za izgled stranice).** Otvori `Witchfire/Content/Gameplay/UI/Fonts` i **samo zapiši nazive** fontova. Datoteke ne kopiraj. Ako je font javno dostupan, preuzet ćemo ga legalno s njegovog izvora.

- [ ] **7. Spremi u projekt.** FModel sprema u svoju *Output* mapu (putanja piše u *Settings*). Kopiraj izvezenu mapu `Witchfire` u:
  `C:\Projekti\Buildfire\data-raw\game\<verzija>\` (npr. `data-raw\game\0.9.6\`).
  U istu mapu dodaj datoteku `VERSION.txt` s verzijom igre, datumom i platformom (Steam ili Epic).

Kad završiš, javi mi **„izvoz gotov“**. Pregledat ću podatke i složiti **konačni popis testova**, samo za ono što datoteke ne objašnjavaju. Popis ispod je okviran.

---

## Dio 2: testovi u igri (okvirni popis)

**Priprema**
- U postavkama igre provjeri postoji li opcija za prikaz brojeva štete (*damage numbers*). Ako postoji, uključi je jer su tada testovi puno brži.
- Uključi snimanje videa (Windows: `Win + Alt + R` ili Steamovo snimanje). Pogotke je lakše prebrojati naknadno.
- Testiraj na **običnim** neprijateljima kojima znamo HP (wiki, Gnosis 0): Revenant 80, Husk 100, Arcabusier 140, Assassin 160. **Ne testiraj** na Elite ili Ascended neprijateljima jer imaju +100 % HP-a.
- Za svaki test zapiši verziju igre, Gnosis, oružje i Mysterium razinu, atribute, beadove, neprijatelja i udaljenost.
- Svaki test ponovi **3 puta**.

| # | Što mjerimo | Kako |
|---|---|---|
| T1 | Crit / weak spot množitelj | Isto oružje, isti neprijatelj, ~5 m. Broj pogodaka do smrti samo u tijelo, zatim samo u glavu (weak spot). |
| T2 | Pad štete s udaljenošću | Kao T1 (samo tijelo), na ~5 m, ~20 m i ~40 m. |
| T3 | Je li šteta nasumična | Ponovi T1 na istoj udaljenosti. Mijenja li se broj pogodaka? |
| T4 | Zbrajaju li se ili množe bonusi | Izmjeri s jednim izvorom bonusa na štetu (npr. bead), zatim s dva različita izvora (bead i Arcanum, npr. Firepower Boost). |
| T5 | Učinak atributa | Prije i nakon svakog Ascension levela napravi screenshot ekrana sa statovima i inspect ekrana oružja. Zapiši koji je atribut povišen. |
| T6 | Šteta spellova | Broj castova do smrti za light i za heavy spell. |
| T7 | Burn i Stun bonus | Broj pogodaka do smrti na neprijatelju koji gori ili je stunan, u usporedbi s T1. |
| T8 | Brzina paljbe i reload | Snimi pražnjenje cijelog magazina i reload, pa zapiši vremena iz videa. |
| T9 | Torment modifikatori | U Torment runu ponovi T1. Koliko zapravo iznosi „increased damage“? |

**Gdje upisati rezultate:** datoteka `data-raw/game/<verzija>/tests.csv`, jedan red po mjerenju:

```csv
test,datum,verzija,gnosis,oruzje,mysterium,atributi,beadovi,neprijatelj,udaljenost_m,pogodak,pogodaka_do_smrti,prikazana_steta,video,biljeska
T1,2027-01-10,0.9.6,V,Hypnosis,II,Arsenal 20,-,Husk,5,tijelo,7,,clip01.mp4,
```

Mjerenja ne moraju biti savršena, tri ponavljanja su dovoljna. Iz njih izračunam vrijednosti, a na stranici se te brojke s oznake **assumed** prebace na **measured** ili **game files**.
