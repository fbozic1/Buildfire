# Buildfire: stanje projekta

**Ažurirano:** 4. 12. 2026.

## Gdje smo

- **Dizajn je odobren:** [specs/2026-12-04-buildfire-design.md](specs/2026-12-04-buildfire-design.md)
- **Plan faze 1 (temelji) je odobren:** [plans/2026-12-04-buildfire-phase-1-foundations.md](plans/2026-12-04-buildfire-phase-1-foundations.md)
- **Način izvođenja je Subagent-driven** (skill `superpowers:subagent-driven-development`), po izboru vlasnika projekta.
- **Izvođenje faze 1 je u tijeku** na grani `phase-1-foundations`. `main` ima samo početni commit s `docs/` i `.claude/skills/`, a grana se u `main` spaja na kraju faze.
- Napredak po taskovima vodi se u ledgeru `.superpowers/sdd/2026-12-04-buildfire-phase-1-foundations/progress.md` (izvan gita). Nakon compacta ili pauze prvo se čitaju ledger i `git log`, pa se nastavlja od prvog taska bez oznake `complete`.

## Sljedeći koraci

1. Izvesti plan faze 1 (9 zadataka) sa `superpowers:subagent-driven-development`.
2. Nakon faze 1 napisati plan faze 2 (engine i model izračuna, spec §6) sa `superpowers:writing-plans`. Plan se oslanja na stvarni kod, prije svega `src/data/schema.ts`.
3. Faze 3–5 ići će jedna po jedna, svaka sa svojim planom nakon prethodne:
   - 3: planer
   - 4: optimizer i stranica Torments
   - 5: dorada i objava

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
- Skillovi u `.claude/skills/` su isti kao superpowers plugin skillovi.
- **Odobrene skice:** `.superpowers/brainstorm/1246-1796386026/content/`, tj. `layout.html` (opcija A), `style.html` i `torments.html`. Mapa je izvan gita, a mockup server je ugašen.
- **Wiki:** https://witchfire.wiki.gg. Cargo tablice: Weapons, Beads, Arcana, Spells, MagicalItems, MeleeWeapons, Enemy, Alchemy, Prophecies, Omens. Polja i posebnosti formata opisani su u planu faze 1, Task 4–6.
