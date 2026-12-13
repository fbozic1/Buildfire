# Buildfire: stil igre u buildovima — dizajn

**Datum:** 13. 12. 2026.
**Status:** odobren (vlasnik, 13. 12. 2026.: „Odobravam dizajn, napiši plan“). Plan pokriva prvi dio; drugi dio (§5.8) dobiva vlastiti plan.
**Polazište:** `main` na `00ac571` (1090 testova). Podaci igre 0.9.6.

## 1. Namjera

- **8. 12. 2026.** Vlasnik je predložio da builder slaže build i po stilu igre: mobilnost, daljina, blizina i kombinacije. Tada je to zapisano kao „možda kasnije“.
- **13. 12. 2026.** Vlasnik je iz Tormenta IV javio: „nije tu bitan DPS, bitno je da se može proći torment u što manje suza“.
  - Predloženi build (Oracle, Hailstorm, Blessed Aim beadovi) u igri je „mučenje“: neprijatelji se stvore u lice, a nišanjenje troši staminu, pa je dash nakon toga „samoubojstvo“.
  - Dobro rade Hangfire (ispucaš 6 metaka, odmakneš se, reloadaš, a šteta pada dok si udaljen), Nemesis, Dynamo Ring i Eye of the Madwoman.
- **13. 12. 2026.** Vlasnik: „To bi trebali napraviti“. Izabrao je pristup A (§4).
- **13. 12. 2026.** Za Torments je vlasnik izabrao „Uvijek prolaznost“ i dodao: „Any može biti najgori build za određeni torment“. Stranica Torments zato nema „Any“, nego svaki Torment ima zadani stil (§5.2), a tablicu je vlasnik odobrio („Odgovara tablica“).

**Uspjeh:**
- Igrač izabere kako igra.
- Torments i builder daju build koji tom stilu odgovara i s kojim se može preživjeti.
- Ne pojavljuje se snajper bez beada koji mu uklanja trošak stamine.
- U Tormentima IV, V i VIII Ailment Immunity Bead je u buildu.
- Hit-and-run build ima predmete za dash.

## 2. Što znamo (istraživanje 13. 12. 2026.)

**Na internetu je malo.**
- Reddit alatima nije dostupan, Steam rasprave skrivene su iza upozorenja o sadržaju za odrasle, a vodiči su općeniti. Taktike za Tormente nema nigdje.
- Wiki ima savjete po Tormentu i opise predmeta.
- Podloga su zato vlasnikovo iskustvo, datoteke igre i wiki.

**Trošak stamine u datotekama igre** (naš izvadak `.superpowers/game-data/0.9.6/weapons-extracted.json`):

| Oružje | Vrsta | Po pucnju (`StaminaFireCost`) | Dok nišaniš (`StaminaDrainOnTargeting`) |
|---|---|---|---|
| Oracle | Sniper Rifle | 30 | 5 |
| Hailstorm | Sniper Rifle | 30 | 5 |
| Basilisk | Sniper Rifle | 10 | 5–10 |
| Judgment | Shotgun | 16 | 0 |
| Tribunal | Shotgun | 16 | 0 |
| Echo | Shotgun | 13 | 0 |
| Psychopomp | Shotgun | 10 | 0 |
| sva ostala oružja | | 0 | 0 |

- Najveća stamina raste s atributom od 80 do 150 (`StatCurve_Main_Stamina`).
- Vigor smanjuje taj trošak (wiki, stranica Stats).
- **Long Range Bead** uklanja „unwieldy“ (trošak stamine) kod snajpera, a **Short Range Bead** kod shotguna (wiki, Beads). Oba nemaju efekt u izračunu, pa ih pretraga koja traži DPS nikad ne izabere.

**Ailment Immunity Bead** poništava oluju i Decay bombe Tormenta IV, Freeze i Decay Tormenta V i prvi modifikator Tormenta VIII (wiki, Torments).
- Buildfire ga već nudi kao savjet za IV, V i VIII (`src/data/0.9.6/curated/torments.json`), ali je po zadanom otključan (odluka iz faze 4).
- Ni njega pretraga ne izabere sama.

**Hangfire.**
- Zabijeni metci eksplodiraju kad počne reload, i ako se reload prekine.
- M2 daje +25 % po svakom dodatnom neprijatelju sa zabijenim metkom, a M3 pali (wiki, opis u `WeaponPerkData`).
- Krivulja `HC_Heavy_PureDamagePerBulletScalingCurve` smanjuje svaki sljedeći metak u istoj meti: 1,0, 1,0, 0,7, 0,5, 0,3.
- `ExplosionDelay` je 0,12 s.
- Osnovna šteta eksplozije nije pronađena u jednostavnim poljima. Skrivena je u logici `Perk_HC_Heavy_DumDumRounds` i `BP_DumDumRound`.
- Buildfire danas računa samo Burn s M3 („explosion damage is not counted“), pa podcjenjuje upravo oružje koje vlasniku radi.

**Predmeti za kretanje postoje u podacima, ali su izvan izračuna.**
- Beadovi: Dash Range, Dash Stamina, Sprint, Stamina I, Immune Dash, Unbroken Reload.
- Prstenovi: Ring of Wings, Shadowmist, Ring of Thorns, Ring of Excreta, Ring of Obedience.
- Dynamo Ring i Crown of Fire su djelomično u izračunu.

**Pretraga već ima sve poluge** (`SearchSpec` u `src/features/optimizer/search.ts`):
- popis kandidata po slotu;
- zaključane beadove;
- slotove koje smije mijenjati;
- scenarij s udaljenošću.

**Udaljenost u motoru.**
- Torment IV ima pravilo `rangeRuleFar`: bez zadane udaljenosti računa se na 18 m. Torment III ima `rangeRuleClose`.
- Zadana udaljenost ide kroz `evaluationDistance`, pa motor sam primijeni kaznu pravila.

## 3. Ciljevi, ne-ciljevi, anti-ciljevi

**Ciljevi:**
- **Stranica Torments:** prekidač stila **Long range · Close range · Hit and run**. Svaki Torment ima zadani stil (§5.2), a pravila prolaznosti vrijede uvijek. „Any“ tamo ne postoji.
- **Builder:** prekidač **Any · Long range · Close range · Hit and run**. Zadano je „Any“, kao danas (§5.6).
- Pravila po stilu: udaljenost, koja oružja, obavezni predmeti (§5.1, §5.3).
- Ailment Immunity Bead po zadanom zaključan u Tormentima IV, V i VIII (§5.4).
- Trošak stamine Maina i Backupa vidljiv na kartici builda i u prijedlogu buildera (§5.5).
- Hangfireova eksplozija u izračunu, iz datoteka igre i provjerena testom (§5.8, drugi dio).

**Ne-ciljevi:**
- ocjena preživljavanja (pristup B);
- ručno birani buildovi (pristup C);
- stilovi za melee i spellove;
- kombinacija „daljina + blizina“: ide uz način buildera „oba oružja zajedno“, koji je i dalje „možda kasnije“;
- izračun Vigora (trošak stamine prikazuje se kakav je u datotekama, uz napomenu);
- nove snimke za Guide (dolaze s osvježavanjem za 1.0).

**Anti-ciljevi.** Ovo bi bio neuspjeh i kad sve ostalo radi:
- stil koji obećava nešto što build ne radi, npr. „Hit and run“ s Oracleom koji troši 30 stamine po pucnju;
- Torment build s najvećim DPS-om s kojim se u igri ne može preživjeti, kao današnji Torment IV (Oracle i Hailstorm);
- tvrdnje o mehanici koje nisu potvrđene, npr. šteta Hangfireove eksplozije bez izvora u datotekama ili bez mjerenja, a nije označena kao pretpostavka;
- planer ili builder s „Any“ koji računa drukčije nego danas;
- sporiji planer, ili stranica Torments koja za zadani stil računa umjesto da prikaže spremljene buildove.

## 4. Pristupi

- **A. Stil kao pravila** (izabrano, vlasnik: „A“). Stil određuje udaljenost, dopuštena oružja i obavezne predmete. Unutar tih pravila postojeća pretraga bira najveći DPS. Sve ostaje izračunato iz podataka, a pravila se mogu objasniti na `#/math`.
- **B. Ocjena preživljavanja.** Novi broj „koliko je build siguran“, pomiješan s DPS-om. Bliže je cilju „što manje suza“, ali bi težine bile nagađanje bez izvora.
- **C. Ručno birani buildovi** po Tormentu i stilu, a kalkulator samo računa brojke. Daje najbolji savjet, ali je ručni posao, ne pomaže builderu i mora se ponavljati sa svakom verzijom igre.

## 5. Što se gradi

### 5.1 Stilovi

| Stil | Gdje | Udaljenost | Main u Torment buildovima | Dodatno |
|---|---|---|---|---|
| Any | samo builder | kao danas (svako oružje na svom dometu, 18 m uz `rangeRuleFar`) | (nema ga na stranici Torments) | ništa |
| Long range | Torments i builder | 25 m | domet „Long“ (`range` u `weapons.json`) | pravilo nezgrapnih oružja (§5.3) |
| Close range | Torments i builder | 7 m | domet „Close“ | pravilo nezgrapnih oružja |
| Hit and run | Torments i builder | 12 m | pokretljivost „medium“ ili veća (`mobility`) | pravilo nezgrapnih oružja; prsten za dash; Dash Stamina Bead |

- **Backup:** bez ograničenja dometa, uz pravilo nezgrapnih oružja.
- **Demonic:** ne mijenja se.
- **Udaljenost** se zadaje u scenariju (`distance`), pa motor računa pad štete i pravila Tormenta III i IV kao i za ručno zadanu udaljenost. Npr. „Close range“ u Tormentu IV dobije kaznu pravila `rangeRuleFar`, i to je točno.
- **Hit and run, prsten:** pretraga bira među prstenovima čiji efekt pali dash: Crown of Fire, Dynamo Ring, Ring of Excreta, Ring of Obedience, Ring of Thorns, Ring of Wings, Shadowmist Ring. Bira po rezultatu, kao i inače, pa će u praksi pobijediti onaj s efektom u izračunu (Dynamo ili Crown of Fire).
- **Hit and run, bead:** Dash Stamina Bead je uvijek zaključan.
- **U builderu** oružja bira igrač, pa stil ne filtrira oružja. Stil postavlja udaljenost, pravilo nezgrapnih oružja i, za Hit and run, prsten i bead.
- **Unutar pravila** pretraga i dalje bira najveći rezultat Tormenta, kao danas (pristup A).

### 5.2 Zadani stil po Tormentu

Odobrio vlasnik, 13. 12. 2026. („Odgovara tablica“). Razlozi dolaze iz opisa i savjeta u `src/data/0.9.6/curated/torments.json` i iz vlasnikovog iskustva.

| Torment | Što radi (naši podaci) | Zadani stil | Zašto |
|---|---|---|---|
| I | jači napadi iz daljine (i neprijateljski) | Close range | savjet: oružje za blizinu tjera neprijatelje u melee |
| II | jači melee, nema minimape | Close range | savjet: shotgun pomaže protiv bliskih |
| III | puna šteta samo izbliza (`rangeRuleClose`) | Close range | pravilo Tormenta; savjet: Fatum, Rotweaver |
| IV | samo crit, puna šteta samo izdaleka, oluja | Hit and run | vlasnikovo iskustvo: Hangfire, Nemesis, Dynamo Ring |
| V | Freeze i Decay na svakom udarcu, puno elita | Hit and run | savjeti su mješoviti (All-Seeing Eye, Rotweaver, Fatum) |
| VI | ubijeni eksplodiraju, nema crita | Hit and run | savjet: srednja do velika daljina; Hangfire, Ricochet |
| VII | Burn, više zdravlja, nema municije | Hit and run | savjet: burst šteta |
| VIII | Shock, krvarenje | Hit and run | nema jasnog savjeta, pa sigurniji stil |
| Alpha | slučajni modifikatori | Close range ako je među modifikatorima `rangeRuleClose`, inače Hit and run | |

- Spremljeni buildovi (`torment-builds.json`, „crowd“ i „boss“) računaju se sa zadanim stilom svakog Tormenta. Zato se mijenjaju za sve Tormente. To je namjerno.
- Igrač na stranici može izabrati drugi stil. Taj se računa uživo (§5.6).

### 5.3 Pravilo nezgrapnih oružja

Vrijedi u svakom stilu osim „Any“, dakle uvijek na stranici Torments.
- Oružje s troškom stamine (`StaminaFireCost` > 0 ili `StaminaDrainOnTargeting` > 0) uvijek dolazi sa svojim beadom: Sniper Rifle s Long Range Beadom, Shotgun sa Short Range Beadom.
- **Torment buildovi:** kad je Main nezgrapan, njegov bead je zaključan za taj Main. Nezgrapni Backup dolazi u obzir samo ako je njegov bead već u buildu.
- **Builder:** bead nezgrapnog Maina ili Backupa je zaključan. Ako ga igračevi atributi ne dopuštaju, prijedlog to kaže, npr. „Long Range Bead needs Blood 20 and Arsenal 40.“, i ne izostavlja ga potiho.

### 5.4 Ailment Immunity u Tormentima IV, V i VIII

- Savjetni bead Ailment Immunity je u tim Tormentima **po zadanom zaključan**, u svakom stilu. Kvačica „Beads from the tips“ ga može otključati.
- Za ostale savjetne beadove vrijedi odluka iz faze 4: po zadanom otključani.

### 5.5 Stamina na kartici i u prijedlogu

- Za Main i Backup jedan redak, npr. „Stamina: 30 per shot, 5 while aiming“.
- Ako bead trošak uklanja: „No stamina cost (Long Range Bead)“.
- Ako je trošak 0, redak se ne prikazuje.
- Podaci: izvoz podataka igre (`npm run data:game`) dobiva polja `staminaFireCost` i `staminaAimDrain` po oružju, iz istih datoteka kao naš izvadak.
- Jedinica za trošak pri nišanjenju (po sekundi ili jednom) utvrđuje se u datotekama. Ako se ne može utvrditi, tekst ne navodi jedinicu.
- Vigor se ne računa. Na `#/math` piše da ga smanjuje.

### 5.6 Sučelje

- **Torments:**
  - u postavkama je prekidač „Style“ s tri opcije: Long range, Close range, Hit and run. Izgleda kao segmentirani gumbi, a ispod je radio grupa;
  - po zadanom je izabran stil iz §5.2 i prikazuju se spremljeni buildovi;
  - drugi stil računa se uživo u pozadini, kao i svaka druga promijenjena postavka („Computing…“);
  - uz prekidač kratko piše zašto je zadani stil takav, npr. „Default for Torment IV: Hit and run.“
- **Builder:** prekidač s četiri opcije (Any, Long range, Close range, Hit and run) iznad gumba „Build the rest around these weapons“. Po zadanom je „Any“, pa je ponašanje isto kao danas.
- **Kartica builda i prijedlog:** kratak redak sa stilom i njegovim pravilima, npr. „Hit and run · 12 m · Dynamo Ring · Dash Stamina Bead“, i redak sa staminom (§5.5).
- **`#/math`:** odjeljak „Playstyles“ s tablicama iz §5.1 i §5.2, pravilom iz §5.3, zadanim Ailment Immunityjem i napomenom o Vigoru.
- **Pretpostavka:** udaljenosti 25, 7 i 12 m su nova pretpostavka u registru (npr. `A-STYLE-RANGE`, status „assumed“).
- **Na mobitelu** (390 i 360 px) prekidač mora stati bez prelijevanja. Provjera u stvarnom pregledniku.

### 5.7 Rubni slučajevi (Claudeove odluke, nakon provjere graditelja)

1. **Prazan izbor oružja ne može nastati u Torment buildovima.**
   - Domet „Close“ ima 7 oružja, „Long“ 6, a pokretljivost „medium“ ili veću većina.
   - Demonic oružja imaju domet „Demonic“ i nikad nisu Main.
   - Atributi Torment buildova slijede beadove (odluka iz faze 4), pa zaključani bead sam donosi svoje zahtjeve, npr. Blood 20 i Arsenal 40 za Long Range Bead.
   - **U builderu** su atributi igračevi. Pravilo koje se ne može ispuniti (bead ili prsten koji igrač ne može nositi) ne ruši prijedlog: prijedlog nastaje bez toga i kaže što nedostaje, kao u §5.3.
2. **Mjesta na krunici.**
   - Torment buildovi računaju se uz Gnosis V ili više, dakle s 5 mjesta. Najviše zaključanih je 4 (Torment VII, Hit and run, shotgun kao Main, dva savjetna beada), pa uvijek stanu.
   - **U builderu** igrač može imati manje mjesta. Redoslijed je: bead nezgrapnog oružja, pa Dash Stamina Bead, pa igračevi vlastiti zaključani beadovi. Što ne stane, prijedlog navodi.
3. **Backup u Torment buildovima** bira pretraga nakon Maina, kao danas. Pravilo iz §5.3 primjenjuje se u tom koraku: nezgrapni Backup dolazi u obzir samo ako je njegov bead već u buildu.
4. **Udaljenost.**
   - Stranica Torments nema vlastitu udaljenost, pa vrijedi udaljenost stila.
   - **U builderu:** ako je igrač u planeru zadao udaljenost, ona vrijedi, i stil je koristi. Ako nije, pretraga koristi udaljenost stila, a primjena prijedloga upisuje tu udaljenost u planer, da planer pokaže brojke za koje je build složen.
   - „Any“ ne mijenja ništa od današnjeg.
5. **Hit and run u builderu.** Builder već bira opremu, pa za prsten bira samo među prstenovima za dash (§5.1). Dash Stamina Bead je zaključan. Što igrač ne može nositi, prijedlog navodi.
6. **Alpha** se ni danas ne sprema unaprijed; računa se uživo s modifikatorima koje igrač izabere. Zadani stil slijedi izabrane modifikatore (§5.2) i mijenja se kad se oni promijene.
7. **Izračun uživo** za stil koji nije zadani radi kao današnji izračun za promijenjene postavke: jedan Torment i jedan cilj (crowd ili boss), tri builda, u pozadinskom workeru, s istim spremanjem rezultata u memoriji.
8. **Podaci o stamini** dolaze postojećim izvozom podataka igre (`npm run data:game`). On `data-raw/` samo čita, kao i do sada.
   - Shema oružja dobiva dva polja.
   - Izvoz smije promijeniti samo `src/data/0.9.6/game/weapons.json`, a to se provjerava diffom.
   - Testovi podataka dobivaju provjeru vrijednosti iz tablice u §2.
9. **Drugi dio (Hangfire, §5.8)** dobiva vlastiti kratki plan nakon istraživanja i vlasnikovog testa. Plan prvog dijela završava kad su stilovi spojeni u `main`.

### 5.8 Drugi dio: Hangfireova eksplozija

Ide nakon prvog dijela, kao zaseban niz zadataka. Prvi dio ne ovisi o njemu.

1. **Istraživanje u datotekama igre**, samo čitanjem: `Perk_HC_Heavy_DumDumRounds`, `BP_DumDumRound` i krivulje u istoj mapi. Cilj je naći:
   - osnovnu štetu eksplozije, i od čega ovisi;
   - domet;
   - kako se zbraja s Mysteriumom.

   Nalaz s izvorom (datoteka i polje) ide u izvještaj.
2. **Test u Testing Groundu**, koji vlasnik odigra.
   - Postav: nepokretni neprijatelji; 6 metaka u jednog, reload, zapisati brojeve štete; zatim 2 neprijatelja po 3 metka, za M2.
   - Test je za Testing Ground, bez mjerenja udaljenosti, s okidačem držanim kroz reload.
   - Upisuje se u radnu knjigu testova `data-raw/game/0.9.6/testovi-0.9.6.xlsx`, kao do sada.
3. **Model:**
   - šteta eksplozija po spremniku, s krivuljom za istu metu, ulazi u ciklus paljbe;
   - na cilju „crowd“ ulazi i bonus M2;
   - ono što nije potvrđeno ulazi kao pretpostavka u registar.
4. **Dok model ne postoji**, Hangfire ostaje „partial“ s današnjom napomenom.

### 5.8.1 Nalazi i odluke (13. 12. 2026.)

Izvori: istraživanje datoteka igre (izvještaj `.superpowers/game-data/0.9.6/hangfire-report.md`, lokalno) i vlasnikov test H1–H5 (list „Hangfire“ u radnoj knjizi testova).

**Nalazi:**
- **Šteta:** 30 po metku od Mysteriuma I (`Weapons/Perks/PerkAbilityData.json`, red `Perk.HC.Heavy.ExplosionDamage`: 0, 30, 30, 30 za Mysterium 0–III). Na Mysteriumu 0 nema eksplozije (H1.5). Ne ovisi o šteti pogotka.
- **Ista meta:** igra pokazuje 1,0 · 1,0 · 0,6 · 0,4 za prvi do četvrtog metak (H1, H2). Krivulja u datoteci (`HC_Heavy_PureDamagePerBulletScalingCurve`) ima 1,0 · 1,0 · 0,7 · 0,5 · 0,3 na točkama 0–4. To je ista krivulja očitana pola koraka kasnije od trećeg metka. Peti i šesti metak tako daju 0,3; to se ne može izmjeriti, jer meta u igri prije umre.
- **M2:** ×(1 + 0,25 × (broj meta s metkom − 1)) (`Perk.HC.Heavy.ExtraDamagePerBullet`: 0, 0, 0,25, 0,25). Test H2: dvije mete 37, tri mete 45. Metci u zidu se ne broje.
- **Crit i bonusi:** bez crita i weak spota (H3); Blessed Aim i Blessed Hits je ne mijenjaju (H4.2); smrzavanje ×1,5 vrijedi (H4.3).
- **M3:** eksplozije su Fire, a Burn kreće nakon prve eksplozije (H5).
- Eksplozije idu tijekom reloada i ne produljuju ga.

**Vlasnikova odluka** (13. 12. 2026.): meta „crowd“ dijeli spremnik na 3 mete po 2 metka (glavna i 2 dodatne, kao pretpostavka A-CROWD). Boss i izabrani neprijatelj dobivaju svih 6 metaka.

**Claudeove odluke** (vlasnik ih može ispraviti):
- Brojevi 30 i 0,25 i krivulja dolaze iz datoteka igre kroz izvoz (`npm run data:game`), kao Tempest i Koschei. Očitanje pola koraka kasnije od trećeg metka je u kodu, uz pretpostavku u registru.
- Na meti „crowd“ broj meta slijedi A-CROWD (1 + dodatne mete), a metci se dijele što jednakije.
- Eksplozija ne dobiva bonuse builda (testirani su samo beadovi za crit). Dobiva stanje mete kao pogoci (Freeze, Stun, Burn) i otpornost mete na svoj element (Physical, na Mysteriumu III Fire).
- Burn na Mysteriumu III ostaje kao danas (uptime „medium“), za pogotke i za eksplozije.
- Trajni DPS i šteta po punoj municiji uključuju eksplozije. Burst DPS ih ne uključuje, jer dolaze tek s reloadom. Time to kill i dalje broji samo pogotke.
- Eksplozija ne pogađa susjede: splash se ne računa.
- Rezultati u planeru dobivaju redak „Slug explosions“, kao „Crowd hits“.
- Hangfire ostaje „partial“, s novom napomenom. Nove pretpostavke idu u registar.
- Spremljeni Torment buildovi se ponovno izračunaju.

## 6. Odluke

**Vlasnikove:**
- stil igre u buildovima (8. 12. i 13. 12. 2026.);
- pravilo za Tormente: prolaznost, a ne DPS (13. 12. 2026.);
- pristup A (13. 12. 2026.);
- prijedlog s Ailment Immunityjem, Long i Short Range Beadom i Hit and runom prihvaćen uz A;
- Torments uvijek slijedi prolaznost, bez „Any“ (13. 12. 2026.: „Uvijek prolaznost“, „Any može biti najgori build za određeni torment“);
- tablica zadanih stilova po Tormentu iz §5.2 (13. 12. 2026.: „Odgovara tablica“).

**Claudeove**, koje vlasnik može ispraviti:
- imena stilova;
- udaljenosti 25, 7 i 12 m;
- filtar Maina po dometu i pokretljivosti;
- Backup bez filtra;
- popis prstenova za dash;
- Dash Stamina Bead;
- izračun uživo za stil koji nije zadani;
- pravilo za Alphu (§5.2);
- rubni slučajevi iz §5.7: redoslijed zaključanih beadova u builderu, udaljenost iz planera ima prednost, primjena prijedloga upisuje udaljenost stila;
- Hangfire kao drugi dio, s vlastitim planom.

## 7. Ostavljeno graditelju

- Gdje žive pravila stila (konstante u kodu ili kurirani JSON) i kako se testiraju.
- Kako pretraga dobiva pravila: filtrirani popisi, zaključani beadovi, scenarij s udaljenošću.
- Točan izgled prekidača i redaka na kartici, u tonu stranice.
- Spremaju li se stil i ostale postavke na stranici Torments u adresu. Danas se ne spremaju.

## 8. Ograničenja (vrijede za cijelu fazu)

- Engleski tekst u aplikaciji, hrvatski u dokumentima projekta.
- Testovi u Vitestu prolaze, typecheck i build su čisti, a najveći chunk je ispod 500 kB.
- Planer i builder s „Any“ računaju isto kao prije.
- `torment-builds.json` se mijenja za sve Tormente, jer se računa sa zadanim stilom (§5.2) i s Ailment Immunityjem (§5.4). To je namjerno.
- Commitovi s autorom „Buildfire dev“, bez Co-Authored-By i bez spominjanja AI-ja.
- Datoteke su UTF-8 s LF.
- `data-raw/` se samo čita. Iznimka je radna knjiga testova, na vlasnikov zahtjev.
- Provjera u stvarnom pregledniku: prekidač na stranici Torments i u builderu na 1366, 390 i 360 px.
