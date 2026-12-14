# Buildfire: buildovi za Witch Vaultove — dizajn

**Datum:** 14. 12. 2026.
**Status:** odobren (vlasnik, 14. 12. 2026.: „Odobravam dizajn, napiši plan“).
**Polazište:** `main` na `807ac66` (1179 testova). Podaci igre 0.9.6.

## 1. Namjera

- **14. 12. 2026.** Vlasnik: „trebo bi build za outskirts vault … napravi neki guide kako smo za tormente samo za vaultove koji bi bio najbolji build ako korisnik misli ići u neki i zašto, neka ih bude par ako je moguće“.
  - Build za Outskirts Vault je isti dan složen skriptom i predan kao link na planer (§2.4).
  - Ovaj dizajn je drugi dio zahtjeva: stalna stranica s buildovima za svaki vault.
- **14. 12. 2026.** Vlasnik je prihvatio prijedlog stranice (§5) i izabrao: „Najmanji Gnosis vaulta, piši dizajn“ (pristup A u §4.1).

**Zašto:** igrač koji ide u vault želi build koji odgovara baš tim neprijateljima i tom vremenu, a ne općeniti build za Crowd ili Boss. To je ista ideja kao stranica Torments. Vrijedi i vlasnikovo pravilo iz Tormenta: build se bira po tome da se vault može proći s malo pokušaja, a ne po najvećem DPS-u.

**Uspjeh:**
- Igrač izabere vault i odmah vidi tri builda s različitim Mainom, s brojem koji pokazuje koliko build radi protiv neprijatelja tog vaulta i koliko traje svaki čuvar.
- Svaki build se može nositi na najmanjem Gnosisu vaulta: stane u krunicu i u mjesta za Prophecy na tom Gnosisu.
- Svaka tvrdnja o vaultu (neprijatelji, čuvari, vrijeme, zamke, dodatno zdravlje) ima izvor: datoteke igre ili wiki.

## 2. Što znamo (istraživanje 14. 12. 2026.)

### 2.1 Wiki

Wiki ima pet Witch Vaultova. Sve stranice su u nastajanju i nemaju taktike.

| Vault | Gnosis | Vrijeme | Čuvari | Neprijatelji i napomene |
|---|---|---|---|---|
| Island of the Damned | I | 6:30 | obični neprijatelji | Arcabusier, Hollow Wretch, Musketeer, Swordsman, Thrall; Madness Traps |
| Scarlet Coast | III | 8:00 | Holy Sister | Assassin, Cultist, Cultist Archer, Grenadier, Holy Sister, Husk Archer, Musketeer; Snapdragons |
| Velmorne | III | 20:00 | Executioner | Attercop, Bladesman, Blunderbusser, Crossbowman, Executioner, Grenadier, Halberdier, Mercenary, Thrall, Townswoman; tko zaobiđe vrata, gubi škrinje |
| Outskirts | IV | 25:00 | Fallen Liberator, Drowned Captain | 14 običnih (Bladesman, Blunderbusser, Buckler Swordsman, Crossbowman, Cultist Archer, Executioner, Gravedigger, Grenadier, Halberdier, Handgunner, Holy Sister, Maceman, Musketeer, Warrior Priest); slagalica s pilonima |
| Irongate Castle | V | 15:00 | Warrior Priest | Arcabusier, Blunderbusser, Revenant, Screecher, Warrior Priest, Wretch |

Svi ti neprijatelji postoje u našim podacima igre (`src/data/0.9.6/game/enemies.json`), sa zdravljem i otpornostima.

### 2.2 Datoteke igre (samo pogled na nazive datoteka, sadržaj još nije pročitan)

- U `Gameplay/Events/Scenarios/ArenaScenarios/Preset/` postoje scenariji `SCN_Island_Vault`, `SCN_Town_Vault`, `SCN_Village_Vault`, `SCN_Prologue_Vault` i `SCN_Castle_Vault` (300–520 kB svaki), te mape `IslandVault`, `TownVault`, `VillageVault`, `PrologueVault` i `CastleVault`.
- Naš izvještaj `stats-report.md` (A-GNOSIS-HP) kaže: čuvari u Witch Vaultu dobivaju vlastito povećanje najvećeg zdravlja, ×1,5 / 1,75 / 2,3 / 3,5. Ti efekti su u `VillageVault/BossHealthBoost*.json`. Jedan od njih je `BossHealthBoostFireResistanceEffect`, pa neki čuvar vjerojatno dobiva i otpornost na Fire.
- Koji scenarij je koji vault, koji čuvar dobiva koje povećanje i jesu li popisi neprijatelja u scenarijima, još se ne zna. To je prvi korak izvedbe (§5.1).

### 2.3 Gnosis

Iz `src/data/0.9.6/curated/gnosis.json` (potvrđeno datotekama igre u `stats-report.md`):

| Gnosis | Mjesta na krunici | Mjesta za Prophecy | Vaultovi |
|---|---|---|---|
| I | 2 | 0 | Island of the Damned |
| III | 4 | 0 | Scarlet Coast, Velmorne |
| IV | 4 | 3 | Outskirts |
| V | 5 | 5 | Irongate Castle |

- U motoru Gnosis mijenja samo broj mjesta na krunici. Prophecy mjesta broji `prophecySlots`.
- Isti `gnosis.json` navodi i oružja i čarolije koje se otključavaju na Gnosisu I–IV, npr. Tempest, Scourge i Henbane na IV. Podaci su stariji od 0.9.0 i Outskirts ne navode. Ostali predmeti tamo nemaju Gnosis. Vlasnikova odluka o tome je u §7.

### 2.4 Pokus s Outskirtsom (scratchpad, bez promjena u repou)

- **Način:** Torment pretraga bez modifikatora (Gnosis V, Mysterium III). Ocjena je prosječni trajni DPS Maina protiv 16 neprijatelja Outskirtsa, svaki kao izabrani neprijatelj.
- **Rezultat:**
  - Hit and run: Fatum / Midas, prosjek 288.
  - Close range: Fatum / Cricket, 320.
  - Long range: Oracle / Hailstorm, 216.
- **Trajanje pretrage u Nodeu:** Hit and run 18 s, Close range 6 s, Long range 3,5 s. To je oko 16 puta više od Torment pretrage, jer se svaki build računa protiv svakog neprijatelja.
- **Uz pristup A** Outskirts se računa na Gnosisu IV (4 beada, 3 Prophecyja), pa će spremljeni build biti nešto drukčiji od onog koji je vlasnik dobio.
- **U planeru** Better swaps za taj build predlaže Miasmu zamijeniti Iron Crossom. Razlog je što generička meta Crowd nema otpornosti. U vaultu je Miasma bolja: majori odolijevaju Physical i Fire 25–35 %, a Earth nitko.

## 3. Ciljevi, ne-ciljevi, anti-ciljevi

**Ciljevi:**
- **Nova kartica „Vaults“** u izborniku, odmah iza „Torments“. Na njoj je popis pet vaultova i stranica za svaki vault (§5.5).
- **Zaglavlje vaulta:** Gnosis, vrijeme, čuvari, neprijatelji, rečenica o otpornostima i napomene s wikija.
- **Tri builda s različitim Mainom** za svaki vault i svaki stil, rangirani po prosječnom DPS-u protiv neprijatelja tog vaulta (§5.2).
- **Prekidač stila** Long range · Close range · Hit and run, kao na Torments. Zadano je Hit and run.
- **Spremljeni buildovi** za svih pet vaultova i sva tri stila. Stranica nikad ne računa i ne čeka (§4.2).
- **Odjeljak na `#/math`** koji objašnjava ocjenu i pretpostavke.

**Ne-ciljevi:**
- izračun zamki i slagalica; one su samo tekst;
- izračun vremena vaulta, odnosno je li build dovoljno brz za vrijeme;
- težine po broju neprijatelja u vaultu: svaki neprijatelj vrijedi jednako (§5.2);
- nova meta „vault“ u planeru: „Open in planner“ otvara Crowd (§5.5);
- postavke kao na Torments (weak spot, cilj, zaključavanje savjetnih beadova): vault ih nema;
- Corruption i Torment modifikatori u vaultu;
- nove snimke za Guide (dolaze s osvježavanjem za 1.0).

**Anti-ciljevi.** Ovo bi bio neuspjeh i kad sve ostalo radi:
- build koji se ne može nositi na Gnosisu vaulta: više beadova nego mjesta, ili Prophecy ispod Gnosisa IV;
- popis neprijatelja, čuvar ili dodatno zdravlje bez izvora;
- stranica koja čeka na izračun;
- promjena u ponašanju planera, buildera ili stranice Torments;
- broj na kartici koji se ne može ponoviti u planeru i na `#/math`, odnosno ocjena koju nitko ne može objasniti.

## 4. Pristupi

### 4.1 Na kojem Gnosisu se računa (vlasnik je izabrao A)

- **A. Najmanji Gnosis vaulta.** Izabrano: „Najmanji Gnosis vaulta, piši dizajn“.
  - Build se može nositi pri prvom ulasku.
  - Island of the Damned ima samo 2 mjesta na krunici.
- **B. Gnosis V za sve**, kao Torment buildovi. Jači buildovi, ali igrač na Gnosisu I ili III ih ne može složiti.
- **C. Prekidač Gnosisa na stranici.** Najviše slobode, ali pet puta više spremljenih buildova ili izračun uživo.

### 4.2 Kako stranica dobiva buildove (Claudeov izbor, vlasnik ga može promijeniti)

- **A. Svi stilovi spremljeni.** Izabrano. Spremljeno je 5 vaultova × 3 stila × 3 builda. Stranica samo prikazuje i nikad ne čeka.
  - Cijena: izračun svih spremljenih buildova traje oko dvije minute.
  - Zato ga ne pokreće svaki `build`, nego vlastita skripta; test svježine javlja kad su spremljeni buildovi zastarjeli (§5.4).
- **B. Spremljen samo zadani stil, ostali uživo**, kao na Torments. To je bilo u prijedlogu. Pokus pokazuje da bi igrač čekao do 18 s ili duže u pregledniku, pa B ne odgovara.
- **C. Sve uživo.** Isto čekanje i za zadani stil.

### 4.3 Ocjena (prihvaćeno u prijedlogu)

- **A. Prosjek protiv svih neprijatelja vaulta, jednake težine, čuvari uključeni.** Izabrano. Lako se objasni, a podaci za težine ne postoje.
- **B. Težine po broju neprijatelja u vaultu.** Točnije, ali brojeve ne znamo. Ako ih istraživanje (§5.1) nađe, to je moguće poboljšanje za kasnije.
- **C. Posebno obični neprijatelji i čuvari.** Dva broja za rangiranje bi trebalo pomiriti nekim pravilom. Umjesto toga kartica pokazuje vrijeme za svakog čuvara (§5.5).

## 5. Što se gradi

### 5.1 Podaci o vaultovima

**Istraživanje datoteka igre** je prvi zadatak, samo čitanjem i bez pokretanja ičega iz `data-raw/`, kao kod Hangfirea. Nalazi s izvorom (datoteka i polje) idu u `.superpowers/game-data/0.9.6/vaults-report.md`. Cilj je utvrditi:
1. koji scenarij (`SCN_*_Vault`) je koji vault s wikija;
2. popis neprijatelja i čuvara u svakom vaultu, i podudara li se s wikijem;
3. koje povećanje zdravlja (×1,5 / 1,75 / 2,3 / 3,5) i koju otpornost dobiva koji čuvar;
4. jesu li neprijatelji u vaultu Elite ili Ascended;
5. ako se nađe usput: najmanji Gnosis za ulazak.

Pravila za nalaze:
- Kad se datoteke igre i wiki ne slažu, vrijede datoteke igre, a razlika se zapiše.
- Što se ne može utvrditi, ostaje kako piše na wikiju i dobiva pretpostavku u registru.
- **Istraživanje ne zaustavlja rad.** Nalazi mijenjaju samo podatke u `vaults.json`: popise, čuvare, povećanja zdravlja, varijantu neprijatelja i najmanji Gnosis.
  - Pravila ovog dizajna ostaju ista: Gnosis vaulta (pristup A), jednake težine, pravilo za čuvare.
  - Claude pročita izvještaj prije sljedećeg zadatka, a vlasnik dobije sažetak na kraju.
  - Rad stane samo ako se nijedan scenarij ne može povezati s vaultom. Tada vrijedi wiki, a vlasnik se pita na kraju.

**Kurirana datoteka `src/data/0.9.6/curated/vaults.json`**, sa zod shemom kao ostali kurirani podaci. Za svaki vault:
- id, npr. `outskirts`;
- ime;
- najmanji Gnosis;
- vrijeme;
- čuvari: slug, i povećanje zdravlja ako je utvrđeno;
- neprijatelji (slugovi);
- napomene s wikija (zamke, slagalice);
- izvori.

Testovi podataka provjeravaju:
- da je vaultova pet;
- da svaki slug postoji u `game/enemies.json`;
- da je Gnosis između 0 i 7;
- da je čuvar i na popisu neprijatelja.

### 5.2 Ocjena

Ocjena builda u vaultu je **prosječni trajni DPS Maina** protiv svakog neprijatelja s popisa vaulta. Svaki neprijatelj se računa kao izabrani neprijatelj, a svi imaju jednaku težinu. Varijanta neprijatelja je „normal“, osim ako istraživanje (§5.1) pokaže drukčije; tada je varijanta upisana uz neprijatelja u `vaults.json`.
- **Gnosis:** najmanji Gnosis vaulta. On daje broj mjesta na krunici i za Prophecy.
- **Udaljenost:** udaljenost stila (25, 7 ili 12 m, A-STYLE-RANGE).
- **Bez Tormenta** i bez modifikatora.
- **Mysterium III**, i atributi koje traže beadovi, kao Torment buildovi.
- **Neprijatelj bez zdravlja ili otpornosti u podacima** izostaje iz prosjeka, a stranica ga navodi kao „not in the numbers“.
- **Backup** se bira istim prosjekom; **Demonic** kao i do sada.
- **Dodatno zdravlje čuvara ne mijenja DPS**, nego samo vrijeme za čuvara (§5.5).
- **Dodatna otpornost čuvara** ulazi u njegov DPS samo ako je istraživanje potvrdi. Nepotvrđena se ne računa.
- **DPS protiv čuvara** u retku s vremenom (§5.5) je isti broj koji ulazi u prosjek, s čuvarovim otpornostima.

**Nove pretpostavke** u registru:
- A-VAULT-WEIGHTS: jednake težine, status „assumed“;
- A-VAULT-BOSS-HP: dodatno zdravlje čuvara. Status ovisi o tome je li veza čuvara i povećanja utvrđena u datotekama.

### 5.3 Pretraga

Koristi se postojeća pretraga Torment buildova (`searchTorment` u `src/features/optimizer/search.ts`). Ona već ima:
- tri različita Maina;
- pravila stila: filtar Maina, zaključan bead nezgrapnog oružja, a za Hit and run prsten za dash i Dash Stamina Bead;
- izbor Backupa i Demonica.

Mijenjaju se dvije stvari:
- **Gnosis i scenarij** dolaze iz vaulta, a ne iz Tormenta;
- **ocjena** je prosjek iz §5.2.

Pretraga za Torments mora računati točno kao danas. To potvrđuju postojeći testovi i nepromijenjen `torment-builds.json`.

**Prophecy:** na Gnosisu IV i V buildovi dobivaju Prophecyje kao kartice Tormenta, ali rangirane po ocjeni vaulta, i spremaju se uz build. Na Gnosisu I i III Prophecyja nema.

**Savjetni beadovi:** vaultovi ih nemaju, pa se ništa ne zaključava osim pravila stila.

### 5.4 Spremljeni buildovi

- **Datoteka:** `src/data/0.9.6/vault-builds.json`, sa shemom kao `torment-builds.json`. Za svaki vault i svaki stil sadrži tri builda, i uz svaki build njegove Prophecyje.
- **Skripta:** `npm run data:vaults` (`scripts/vaults/precompute.ts`), po uzoru na `data:torments`. Ne pokreće je `npm run build`, jer traje oko dvije minute (§4.2).
- **Test svježine,** kao za Torments:
  - ponovno izračuna ocjenu svakog spremljenog builda, bez nove pretrage. To je oko 720 izračuna (45 buildova × 16 neprijatelja), nekoliko sekundi, pa test ostaje u običnom `npm test`;
  - pada s porukom „run npm run data:vaults“;
  - provjerava da svaki build stane u krunicu i mjesta za Prophecy na Gnosisu vaulta;
  - provjerava da build poštuje pravila stila.

### 5.5 Sučelje

**Izbornik:** Planner · Torments · **Vaults** · Tower · Library · Guide. Adrese su `#/vaults`, koja vodi na prvi vault, i `#/vaults/<id>`.

**Stranica vaulta** (tekst u aplikaciji je engleski; skica):

```
[Island of the Damned] [Scarlet Coast] [Velmorne] [Outskirts] [Irongate Castle]

Outskirts
Needs Gnosis IV · Timer 25:00 · Guardians: Fallen Liberator, Drowned Captain
Enemies: Bladesman · Blunderbusser · … (16)
Most enemies here resist Physical and Fire; none resist Earth.
Notes from the Witchfire wiki: a pylon puzzle opens the way …   Source: Witchfire Wiki

Style: ( Long range ) ( Close range ) (• Hit and run )
Default for vaults: Hit and run.

Best builds for Outskirts
┌──────────────────────────────────────────────┐
│ #1  Vault DPS  288                           │
│ Fatum · Midas · Soul Eater                   │
│ Hit and run · 12 m · Crown of Fire · Dash …  │
│ Fallen Liberator ~15 s · Drowned Captain ~7 s│
│ Prophecies: Bull · Fire · Health             │
│ Needs Flesh 20 · Blood 30 · …                │
│ Damage over time makes up 40 % of the DPS.   │
│ [Open in planner]                            │
└──────────────────────────────────────────────┘
```

**Rečenica o otpornostima** računa se iz podataka igre za neprijatelje vaulta:
- elementi kojima je prosječna otpornost najveća;
- elementi kojima nitko ne odolijeva;
- status kojem većina jako odolijeva, npr. Freeze.

Pragove i točan tekst određuje graditelj, a uzorak je rečenica u skici.

**Kartica** je kao kartica Tormenta (`BuildCards`), uz ove razlike:
- **Glavni broj** je „Vault DPS“, prosjek iz §5.2.
- **Redak s čuvarima:** za svakog čuvara vrijeme „~N s“. To je njegovo efektivno zdravlje, s dodatnim zdravljem vaulta ako je utvrđeno, podijeljeno s trajnim DPS-om Maina protiv njega. Island of the Damned nema čuvara, pa nema ni retka.
  - Ako veza čuvara i povećanja zdravlja nije utvrđena, vrijeme se računa s osnovnim zdravljem.
  - Tada napomena iznad kartica dobiva rečenicu „Guardian times use base health; the vault may give guardians more.“
- **Rečenica „zašto“** je postojeća `whySentence`, ali za build u vaultu, a ne za Crowd: udjeli i faktori su prosjek preko neprijatelja vaulta.
- **„Open in planner“** otvara build na Gnosisu vaulta, s Prophecyjima, na meti Crowd i udaljenosti stila, bez Tormenta. Današnji format linka već nosi Gnosis 0–7 i Prophecyje (`src/features/planner/link.ts`), pa se planer ne mijenja.
- **Napomena iznad kartica:** „Computed with Mysterium III against this vault's enemies. Some items may unlock at a higher Gnosis. The planner opens on the Crowd target, which resists nothing, so its numbers and Better swaps can differ.“

**Prekidač stila:** isti izgled kao na Torments. Mijenja samo koji se spremljeni buildovi prikazuju.

**Mobitel:** na 390 i 360 px popis vaultova, prekidač i kartice ne smiju se prelijevati. Šest stavki izbornika mora stati u mobilnu traku. Provjera je u stvarnom pregledniku.

### 5.6 `#/math`

Odjeljak „Witch Vaults“:
- kako se računa ocjena (§5.2), s Gnosisom svakog vaulta;
- jednake težine i dodatno zdravlje čuvara, kao pretpostavke iz registra;
- zašto planer otvara Crowd;
- izvori: datoteke igre i wiki.

### 5.7 Rubni slučajevi (Claudeove odluke)

1. **Gnosis I i Hit and run.**
   - Na 2 mjesta Dash Stamina Bead zauzima jedno.
   - Ako je Main nezgrapan, njegov bead zauzima drugo i slobodnih mjesta nema. Build je i dalje ispravan.
   - Takav Main se ne isključuje posebnim pravilom. Ocjena odlučuje: bez slobodnog mjesta ima manji DPS i izgubi od boljeg Maina.
   - Tri različita Maina uvijek postoje, jer Hit and run dopušta većinu oružja.
   - Test svježine pokriva da zaključani beadovi uvijek stanu.
2. **Jedan isti neprijatelj** se u prosjeku broji jednom, i kad je i čuvar i na popisu.
3. **Ako istraživanje promijeni popis neprijatelja**, mijenja se samo `vaults.json` i ponovno se pokrene `data:vaults`. Stranica i ocjena ne ovise o tome koji su neprijatelji.
4. **Zadani stil** je Hit and run za svih pet vaultova, jer:
   - u svim vaultovima ima neprijatelja koji pucaju (Musketeer, Crossbowman, Grenadier i drugi);
   - vrijeme tjera na kretanje;
   - vrijedi vlasnikovo pravilo o prolaznosti.

   Ako vlasnik želi drukčije za pojedini vault, to je jedan podatak u `vaults.json`.

### 5.8 Izmjene tijekom izvedbe (14. 12. 2026.)

- **Istraživanje datoteka igre:**
  - Scenariji su povezani s vaultovima po vremenu: Island of the Damned = `SCN_Island_Vault`, Scarlet Coast = `SCN_Village_Vault`, Velmorne = `SCN_Town_Vault`, Outskirts = `SCN_Prologue_Vault`, Irongate Castle = `SCN_Castle_Vault`.
  - Čuvar Velmornea je prema datotekama igre High Executioner (2300 HP), a ne Executioner. Executioner ostaje običan neprijatelj s wikija.
  - Koji čuvar dobiva koje povećanje zdravlja nije u izvozu (logika je u prevedenom kodu), pa su sva povećanja `null`, a vremena se računaju s osnovnim zdravljem.
  - Popisi neprijatelja ostaju s wikija (izvoz nema mape razina), a sve varijante su „normal“.
- **Napomena iznad kartica**, nakon završnog pregleda (razlika prema planeru inače nije objašnjena), sad glasi: „Computed with Mysterium III against this vault's enemies, each measured alone, so Shock chains and hits on other enemies do not count. Some items may unlock at a higher Gnosis. The planner opens on the Crowd target, which resists nothing and counts those extra hits, so its numbers and Better swaps can differ.“
- **Izvori:** link na wiki vidi se na svakom vaultu, i kad vault nema napomena. `#/math` navodi što dolazi iz datoteka igre, a što s wikija.
- **Demonic** se bira po prosjeku vaulta, a ne po prvom neprijatelju s popisa.
- **Izbornik** na 360 px prelazi u dva reda.

## 6. Odluke

**Vlasnikove:**
- buildovi i vodič za vaultove, nekoliko buildova po vaultu s objašnjenjem (14. 12. 2026.);
- najmanji Gnosis vaulta (14. 12. 2026.: „Najmanji Gnosis vaulta, piši dizajn“);
- prijedlog stranice: kartica „Vaults“, zaglavlje, tri builda s različitim Mainom, prosjek jednakih težina s čuvarima, vrijeme za čuvare, prekidač stila sa zadanim Hit and runom, zamke samo kao tekst, odjeljak na `#/math`;
- svi predmeti u pretrazi, i oni koji se otključavaju na višem Gnosisu (14. 12. 2026.: „Svi predmeti“, §7).

**Claudeove**, koje vlasnik može ispraviti:
- svi stilovi spremljeni, nema izračuna uživo (§4.2). To je odstupanje od prijedloga, gdje su ostali stilovi bili uživo;
- `data:vaults` nije dio `npm run build`;
- istraživanje datoteka igre kao prvi zadatak, a datoteke igre imaju prednost pred wikijem;
- Hit and run kao zadani stil za svih pet vaultova;
- vrijeme za čuvara kao efektivno zdravlje podijeljeno s trajnim DPS-om;
- planer se otvara na Crowd, uz napomenu;
- Prophecy rangirani po ocjeni vaulta i spremljeni;
- Backup se bira po prosjeku vaulta;
- imena i adrese (`#/vaults/<id>`, „Vault DPS“);
- nakon provjere graditelja:
  - istraživanje ne zaustavlja rad (§5.1);
  - varijanta neprijatelja iz `vaults.json`;
  - nepotvrđena otpornost čuvara se ne računa;
  - nepotvrđeno dodatno zdravlje znači osnovno zdravlje, uz napomenu;
  - nema posebnog pravila za nezgrapni Main na Gnosisu I;
  - test svježine ostaje u običnom `npm test`.

## 7. Predmeti koji se otključavaju kasnije (vlasnik, 14. 12. 2026.: „Svi predmeti“)

> **Zamijenjeno odlukom iz §10** (vlasnik, 14. 12. 2026.: „Svi predmeti po Gnosisu“). Tekst ispod ostaje kao zapis prve odluke.

- **Pitanje nakon provjere graditelja.** Smiju li buildovi koristiti predmete koji se otključavaju na višem Gnosisu od vaultovog? Primjeri iz `gnosis.json`: Basilisk i Ricochet na II, Nemesis na III, Tempest na IV. Popis je stariji od 0.9.0 i navodi samo 14 predmeta.
- **Odluka:** pretraga koristi sve predmete, kao na Torments.
- **Napomena iznad kartica:** „Some items may unlock at a higher Gnosis.“
- **Što to znači za uspjeh iz §1:** „može se nositi na Gnosisu vaulta“ znači da build stane u krunicu i u mjesta za Prophecy na tom Gnosisu, a ne da su svi predmeti već otključani.

## 8. Ostavljeno graditelju

- Kako pretraga dobiva Gnosis i ocjenu vaulta: proširenje `tormentSpec`/`SearchOptions` ili vlastita specifikacija. Torment pretraga ostaje ista.
- Kako se računa prosjek za rečenicu „zašto“.
- Pragovi i tekst rečenice o otpornostima.
- Kako se Prophecy rangiraju po ocjeni vaulta, npr. opcija za ocjenu u `rankProphecies`.
- Izgled popisa vaultova i zaglavlja, u tonu stranice Torments.
- Dijele li Torments i Vaults komponente (popis, prekidač, kartica) ili se kopiraju i prilagode.

## 9. Ograničenja (vrijede za cijelu fazu)

- Engleski tekst u aplikaciji, hrvatski u dokumentima projekta.
- Testovi u Vitestu prolaze, typecheck i build su čisti, a najveći chunk je ispod 500 kB.
- Planer, builder i stranica Torments računaju isto kao prije, a `torment-builds.json` se ne mijenja.
- Commitovi s autorom „Buildfire dev“, bez Co-Authored-By i bez spominjanja AI-ja.
- Datoteke su UTF-8 s LF.
- `data-raw/` se samo čita: ništa se odande ne pokreće i ne uvozi, a skripte rade iz scratchpada s putanjama kao argumentima.
- Provjera u stvarnom pregledniku: stranica Vaults na 1366, 390 i 360 px, na vlastitom portu 5174.

## 10. Dopuna: predmeti po Gnosisu (14. 12. 2026.)

**Povod.** Nakon spajanja vlasnik je javio: „Demonic weapon je soul eater, to se tek dobije na Marshlands koji je tek na gnosis 4“.
- Soul Eater je Demonic u 30 od 45 spremljenih buildova, a Tempest u ostalih 15. Oba dolaze tek na Gnosisu IV.
- Island of the Damned (I), Scarlet Coast (III) i Velmorne (III) zato nude Demonic koji igrač tamo još nema.

**Odluka** (vlasnik, 14. 12. 2026.: „Svi predmeti po Gnosisu“): vault build koristi samo predmete koji su otključani do najmanjeg Gnosisa vaulta. Zamjenjuje §7.

**Što znamo** (wiki, 14. 12. 2026.):
- **Stranica Gnosis** u odjeljcima „Unlocks“ navodi oružja, čarolije i čarobne predmete za Gnosis I–IV, npr.:
  - I: Hailstorm, Hangfire, Hypnosis, Psychopomp;
  - II: Falling Star, Vulture, Whisper, Crown of Fire, Iron Cross;
  - III: Cricket, Midas, Nemesis, Dynamo Ring;
  - IV: Tempest, Painted Tooth, Shadowmist Ring.
- **Za Gnosis V–VII** stranica ne navodi predmete.
- **Tablica oružja** (stranica Weapons) ima stupac Gnosis i slaže se sa stranicom Gnosis.
  - Angelus i Echo su na Gnosisu 0.
  - 12 oružja nema razinu („—“): Corpse Eater, Fatum, Heart Eater, Hunger, Judgment, Koschei, Martyr, Oracle, Rotweaver, Soul Eater, Striga i Tribunal. Ona se dobivaju u regijama, npr. Soul Eater „by unsealing three Latent Orbs of Marshland“.
- **Beadovi i fetiši** nisu u tim popisima.
- **Naš `gnosis.json`** je stariji od 0.9.0 i navodi samo dio toga.

**Što se gradi:**
1. **Popis otključavanja.** Kurirana datoteka `src/data/0.9.6/curated/unlocks.json` sa zod shemom. Za svaki predmet koji ima podatak sadrži slug, Gnosis (0–7) i izvor.
   - Izvori:
     - stranica Gnosis i tablica oružja s wikija;
     - za oružja iz regija, stranica oružja (gdje se dobiva) i Gnosis na kojem se ta regija otvara;
     - vlasnikov podatak: Soul Eater na Gnosisu IV.
   - Datoteke igre se istraže samo čitanjem, za slučaj da sadrže uvjete otključavanja. Nalaz s izvorom ide u izvještaj.
   - Predmet bez podatka smatra se dostupnim.
2. **Vault pretraga** iz kandidata izbacuje predmete kojima je Gnosis otključavanja veći od Gnosisa vaulta:
   - oružja (Main, Backup, Demonic);
   - čarolije;
   - predmete;
   - beadove.

   Spremljeni buildovi se izračunaju ponovno.
3. **Manje od tri builda.** Ako na niskom Gnosisu stil nema tri dopuštena Maina, sprema se koliko ih ima (najmanje jedan), a stranica prikazuje toliko kartica. Ako nijedan Demonic nije otključan, build nema Demonica.
4. **Tekst.**
   - Na kartici i na `#/math` rečenicu „Some items may unlock at a higher Gnosis.“ zamjenjuje „Uses only items unlocked by Gnosis {numeral}; items we have no unlock data for count as available.“
   - Odjeljak na `#/math` navodi izvor popisa.
5. **Testovi:**
   - nijedan spremljeni vault build ne koristi predmet otključan iznad Gnosisa vaulta;
   - Soul Eater je na Gnosisu IV;
   - svaki slug u popisu postoji u podacima.

**Ne mijenja se:**
- Torment buildovi: Gnosis V i više, a wiki iznad IV ne navodi predmete;
- planer;
- builder;
- tablica Gnosisa u Libraryju: stari tekst `gnosis.json` osvježava se s 1.0.

**Claudeove odluke** (vlasnik ih može ispraviti):
- predmet bez podatka je dostupan;
- dopušteno je manje od tri builda;
- popis je zasebna kurirana datoteka, a ne polje u podacima predmeta;
- točan tekst iz točke 4.

### 10.1 Odluke tijekom izvedbe (14. 12. 2026.)

**Popis otključavanja.** 99 predmeta, svaki s izvorom (wiki, datoteke igre, vlasnik). Beadovi se upisuju po istom pravilu kao oružja iz regija:
- regija ili Witch Vault s poznatim Gnosisom otvaranja daje taj Gnosis;
- beadovi samo iz Latent Orbova su na III, jer ih datoteke igre zaključavaju na Gnosisu 3;
- Striga, Firebreath, Twinshade i 28 beadova nemaju podatak, pa se smatraju dostupnima. Vlasnik za Stragu: „Striga je ok, ostavi je“.

**Pretraga.**
- Filtar ide nakon pravila stila, jer Hit and run inače vrati zaključane prstenove za dash. Torment buildovi su zato nepromijenjeni.
- Main kojemu je bead za staminu (Long ili Short Range Bead) zaključan nije dopušten.
- Nagrada vaulta u tom je istom vaultu zaključana (polje `vault` u popisu), npr. Blessed Fire Bead u Velmorneu.
- Ako nijedan prsten za dash nije otključan, Hit and run build nema prstena.

**Stil bez ijednog builda.** Sprema se 0 buildova, a stranica umjesto kartica kaže: „No {style} build at Gnosis {numeral}: each Main for this playstyle unlocks later or needs a bead that does.“
- To zamjenjuje „najmanje jedan“ iz točke 3.
- Island of the Damned nema Close range build: Echo i Psychopomp trebaju Short Range Bead s III. Vlasnik: „Neka ostane bez Close range builda“.

**`#/math`** kaže da razine dolaze s wikija i iz datoteka igre, da su vlastite nagrade vaulta zaključane i da na niskom Gnosisu stil može ostati bez prstena za dash, bez Demonica ili bez ijednog builda.
