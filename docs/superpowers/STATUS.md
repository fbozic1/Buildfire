# Buildfire: stanje projekta

**Ažurirano:** 4. 12. 2026.

## Gdje smo

- **Dizajn je odobren:** [specs/2026-12-04-buildfire-design.md](specs/2026-12-04-buildfire-design.md)
- **Faza 1 (temelji) je gotova** na grani `phase-1-foundations`, prema [planu faze 1](plans/2026-12-04-buildfire-phase-1-foundations.md). Izvedena je Subagent-driven: svaki task je pregledao zaseban reviewer, a cijelu granu na kraju završni reviewer. Svi nalazi koje je završni review tražio prije spajanja su ispravljeni i ponovno pregledani.
- **Grana čeka odluku vlasnika o spajanju u `main`.** `main` zasad ima samo početni commit s `docs/` i `.claude/skills/`.
- **Stanje na kraju faze 1:**
  - 119 testova prolazi, a typecheck i build su čisti.
  - Podaci za 0.9.6 povučeni su s wikija: 30 oružja, 55 beadova, 121 arcanum, 19 spellova, 26 magičnih predmeta, 6 melee oružja, 62 neprijatelja, 18 incensea, 18 prophecies i 11 omena.
  - Uz to postoje kurirani podaci za Gnosis i Tormente.
- **Što radi:**
  - Ljuska aplikacije: header, footer s atribucijom i hash rute.
  - Stranica Library (`#/library/<kategorija>`) s pretragom, filterima, tablicom oružja, karticama predmeta i Gnosis tablicom.
  - Skripta `npm run data:fetch -- --game-version <x.y.z>`. Ništa ne zapisuje dok sve tablice ne prođu, a ispisuje razlike prema prethodnoj ili postojećoj verziji. Upute za novu verziju igre su u README-u.

## Sljedeći koraci

1. Spojiti `phase-1-foundations` u `main`, kako odluči vlasnik.
2. Napisati plan faze 2 (engine i model izračuna, spec §6) sa `superpowers:writing-plans`. Plan se oslanja na stvarni kod, prije svega `src/data/schema.ts`, i preuzima stavke iz odjeljka „Za sljedeće faze“ niže.
3. Faze 3–5 ići će jedna po jedna, svaka sa svojim planom nakon prethodne:
   - 3: planer
   - 4: optimizer i stranica Torments
   - 5: dorada i objava

## Odluke donesene tijekom faze 1

Ove odluke dopunjuju ili mijenjaju plan faze 1. Vlasnik ih može promijeniti.

- **Grana, autor i trailer:**
  - Rad je išao na grani, a ne izravno na `main` (izbor vlasnika).
  - Git autor je privremen, `Buildfire dev <buildfire-dev@localhost>` (izbor vlasnika).
  - Commitovi nemaju Co-Authored-By trailer (uputa vlasnika). Dva ranija commita su zato prepisana samo u poruci.
- **Krajevi redova:**
  - Repozitorij ima `core.autocrlf=false` i `.gitattributes` s `* text=auto eol=lf`, pa su sve datoteke LF.
  - 9 skill datoteka iz `.claude/skills/` normalizirano je iz CRLF u LF. Promijenjeni su samo krajevi redova.
- **Testovi i TypeScript:**
  - `src/test/setup.ts` čisti DOM nakon svakog testa, jer Vitest radi bez globala.
  - `tsconfig` uključuje `vite/client`, da TypeScript prepozna uvoz CSS datoteka.
- **Greške u podacima:**
  - Svaka greška normalizera počinje s `[Tablica] Ime:` i navodi polje.
  - Neispravan ili prazan odgovor Cargo API-ja prekida skriptu prije ikakvog zapisa.
- **Windows:** skripta za podatke prepoznaje da je pokrenuta izravno usporedbom putanja bez obzira na velika i mala slova.
- **Ručna provjera izgleda:** radi se headless Edge screenshotovima.
- **Izgled stranice:**
  - `<main>` ima bočni razmak od 32 px, kao header i footer.
  - Tekst mora imati kontrast najmanje 4,5:1, pa se `--text-dim` koristi samo za ukrase, nikad za tekst.
- **Library:**
  - Prikazuje opis i način paljbe oružja, charges i recharge za spellove, štetu za melee, varijante i pragove za neprijatelje, te efekt omena za prophecy.
  - Kvalitativni statovi oružja (stun power, stability, mobility) i dometi ostavljeni su za detalje u planeru, u fazi 3.
  - Napomene o spornim rosary slotovima (Gnosis V i VI) prikazane su kao fusnota s oznakom †. Tekst je doslovno onaj iz kuriranih podataka, a pretpostavka A-ROSARY-SLOTS dobiva unos u registru u fazi 2.
- **Verzija podataka:** zadržana je konstanta `CURRENT_GAME_VERSION`, uz test koji provjerava da odgovara `meta.gameVersion`.

## Za sljedeće faze

Stavke iz reviewa koje nisu blokirale spajanje:

- **Faza 2:**
  - Rankovi neprijatelja izvan Minor, Major, Faithful i Familiar spremljeni su kao „Other“. Trebaju pravilo za Boss scenarij i za „powerful“ (A-POWERFUL).
  - `weaponType` i `fireMode` su otvoreni stringovi, npr. „Semi-Auto / Charged“ i „Burst Fire“. Na njih će se oslanjati A-SHELL i override logika.
- **Sitni ispravak:** 11 neprijatelja s praznim poljem `damage` na kartici prikazuje samo „Damage“. Treba izostaviti dio „Damage X“ kad je prazan.
- **Podaci:**
  - `meta.json` nema revizije wiki stranica iz spec §8, što je svjesno odgođeno.
  - `wikiUrl` treba ograničiti na https ili na `wikiBase`, a `counts` vezati uz ključeve kolekcija. To dolazi prije drugog izvora podataka (`game-files`).
  - Dobro bi došla zaštita od nepoznatih HTML entiteta i predložaka u imenima. Današnji podaci je ne trebaju.
- **Faza 4:** podatke treba izdvojiti u lijeno učitavan chunk. JS je sada 482 kB (134 kB gzip).
- **Faza 5:**
  - error boundary
  - `npm test` u deploy poslu
  - pristupačna imena tablica
  - mobilni prikaz
- **Sitnice u testovima i kodu, bez utjecaja na korisnika:** nekoliko rupa u pokrivenosti testovima i stilske sitnice. Završni reviewer ih je pregledao i ocijenio da mogu čekati.

## Ključne odluke

Puni popis je u dizajnu, §5 (odluke iz razgovora) i §13 (prijedlozi koji se mogu mijenjati).

- **Publika i jezik:** Witchfire zajednica, sučelje na engleskom.
- **Tehnologija:** React + TypeScript, statična stranica bez servera i računa. Build se dijeli linkom (hash).
- **Podaci v1:** samo wiki (Cargo API, CC BY-SA 4.0). Pretpostavke su vidljive na stranici.
- **Izračun:** čista deterministička matematika, bez AI-ja i bez nasumičnosti.
- **Torment buildovi:** računa ih optimizer, uz savjete s wikija.
- **Uloge oružja:** Main (odabrani cilj), Backup (drugi cilj) i Demonic (šteta po punjenju). Glavna brojka je Main DPS.
- **Izgled:** raspored A (sve na jednom ekranu), serif posvuda (EB Garamond), zlatni naglasak i stranica Torments prema odobrenoj skici.
- **Objava:** gradi se na podacima iz 0.9.6, a objavljuje kad je gotovo, na tada aktualnoj verziji igre (1.0 se očekuje krajem Q4 2026).

## Kasnije

- **Podaci iz igre:** FModel izvoz i testovi u igri, kad budu mogući, prema [../game-data-guide.md](../game-data-guide.md). Tada se dodaje izvor podataka `game-files`, a pretpostavke prelaze u `measured`.
- **Faza 5:** odluka o hostingu (GitHub Pages ili Cloudflare Pages) i licenci koda.
- **Git autor prije objave:** commitovi zasad idu s privremenim autorom `Buildfire dev <buildfire-dev@localhost>` (lokalna postavka repozitorija, po izboru vlasnika). Prije prvog pusha na GitHub treba postaviti pravo ime i email te prepisati autora u svim commitovima, npr. `git rebase --root --rebase-merges --exec "git commit --amend --no-edit --reset-author"`.

## Okruženje i reference

- Windows 11, Node v26.13.1, npm. Python s Pillow je dostupan za pomoćne skripte.
- **Instalirane glavne verzije:** React 19.3, react-router 8.5, zod 4.6, Vite 8.4, Vitest 5.1, TypeScript 7.0 i jsdom 31. Plan faze 1 pisan je za ranije API-je, pa se u novim planovima provjerava stvarni API.
- Skillovi u `.claude/skills/` su isti kao superpowers plugin skillovi.
- **Odobrene skice:** `.superpowers/brainstorm/1246-1796386026/content/`, tj. `layout.html` (opcija A), `style.html` i `torments.html`. Mapa je izvan gita, a mockup server je ugašen.
- **Wiki:** https://witchfire.wiki.gg. Cargo tablice: Weapons, Beads, Arcana, Spells, MagicalItems, MeleeWeapons, Enemy, Alchemy, Prophecies, Omens. Polja i posebnosti formata opisani su u planu faze 1, Task 4–6.
- **Grep u Git Bashu ne vidi CR znakove u datotekama.** Za provjeru CRLF koristi se `git show <rev>:<file> | tr -cd '\r' | wc -c`.
