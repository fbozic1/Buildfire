# Buildfire: ispravci enginea iz testova u igri (0.9.6), kratki dizajn

Datum: 11. 12. 2026.
Vlasnik: „Pogledaj excel … doradi na stranici što treba, točnije engine“, a na prijedlog četiri ispravka: „Može krenuti“.

## Namjera

Vlasnik je u igri 0.9.6 odigrao veći dio testova G1–G23 (`docs/game-data-guide.md`, Dio 2). Analiza je svako mjerenje usporedila s onim što engine predviđa za vlasnikov lik:
- Gnosis VI;
- Flesh 35, Blood 33, Mind 25, Witchery 39, Arsenal 45, Faith 40;
- Mysterium kakav je stvarno korišten;
- bez beadova i Arcana, osim gdje redak navodi.

Puni izvještaj je u `.superpowers/game-data/0.9.6/ingame-analysis-2026-12-11.md` (izvan gita).

| Ishod | Redaka |
|---|---|
| Potvrđeno | 59 |
| Engine griješi | 4 |
| Nejasno | 16 |
| Nije odrađeno | 39 |

Ova faza ispravlja četiri dokazane greške. Pretpostavke koje su mjerenja potvrdila dobivaju oznaku „measured“, kako je vodič od početka predviđao. Slike u Guideu se ponovno snimaju, jer pokazuju brojke koje se mijenjaju.

## Ciljevi

1. **C1, A-STACK: bonusi u fazi PostAdd se množe.**
   - Izmjereno je 224 → 336 (Freeze) → 370 (uz Anti-Element). Zbrajanje bi dalo 358,4, a množenje daje 369,6.
   - Freeze, Stun, elementalni bonus i Elite/Ascended bonus množe se međusobno. Bonus za ne-crit pogotke množi se na to.
2. **C2, A-DECAY-TICK: 4 ticka u sekundi, a ne 5.**
   - Prebrojano je 4 u sekundi, tri puta. To se slaže i s wikijevih 30 tickova: 5 s × 1,5 × 4.
   - Decay DPS pada za 20 %. Spremljeni Torment buildovi se ponovno računaju.
3. **C3, A-VARIANT: Elite + Ascended ima ×4 zdravlja, a ne ×3.**
   - Na Husk Archeru je izmjereno 8, 9 i 8 pogodaka, te 6 uz Cleansing Fire. Uz ×3 ti brojevi ne mogu ispasti.
   - Mijenja se samo vrijeme do ubojstva.
4. **C4, All-Seeing Eye, Mysterium I: bonus od +100 % vrijedi samo iznad 75 % ili ispod 25 % zdravlja.**
   - Izmjereno je 76 na svježem Husku i 38 na načetom neprijatelju.
   - Kroz cijelo ubojstvo to je ×1,333, a ne sadašnjih ×1,5 („uptime medium“). DPS All-Seeing Eyea na M1–M3 pada za oko 11 %.
5. **C5, oznaka „measured“ za potvrđene pretpostavke**, s razlogom koji navodi test:
   - A-CRIT (G1, G5, G19);
   - A-BLESSED i A-ATTR-INPUT (G4, G22);
   - A-FALLOFF i A-ADS-RANGE (G2, redovi na 10 i 30 m bez nišanjenja i na 17 m s nišanjenjem);
   - A-ROF (G16);
   - A-PELLETS (G14);
   - A-MAXAMMO (G22);
   - nakon ispravaka i A-STACK, A-DECAY-TICK i A-VARIANT.
6. **Guide:** `npm run guide:shots` ponovno snima slike, jer snimke rezultata i buildera pokazuju Main DPS s udjelom Decaya. Brojevi na slikama moraju i dalje stajati na mjestu.

## Što nije cilj

Sve ovo čeka ponovne testove T1–T12:
- zdravlje neprijatelja po Gnosisu (A-GNOSIS-HP);
- Weapon Range;
- Hangfire na M1;
- ručni reload;
- pucanje na zadnjem metku (A-SHELL);
- trajanje Decaya i Elemental Duration;
- Shock lanac;
- Tempestov rast štete;
- A-RELOAD i A-HANDLING, za koje vlasnik upravo dopisuje vremena do kraja animacije Midasova reloada.

Izvan opsega su i nabijeni i savršeni hici (Hypnosis, Judgment, Martyr), kao moguća značajka za kasnije, te svaka druga promjena enginea.

## Ograničenja

- **Zapis ispravaka:**
  - Svaki ispravak mijenja i tekst pretpostavke u `src/data/0.9.6/curated/assumptions.json` (`explanation`, `display`, `rationale`). U razlogu se navodi test i izmjerene brojke, a stranica „How it's calculated“ ga prikazuje.
  - Komentari u kodu koji opisuju staro pravilo idu s ispravkom.
- **Torment buildovi:** nakon C1–C4 pokreće se `npm run data:torments`, a test svježine spremljenih buildova mora proći.
- **Završno stanje:** testovi, typecheck i build prolaze. Nijedan chunk ne smije biti veći od 500 kB.
- **Postojeća pravila:**
  - Commitovi idu bez Co-Authored-By, a autor je „Buildfire dev“.
  - Port 5173 je vlasnikov.
  - `data-raw/` se ne dira.

## Pristupi

Postoji jedan razuman put: male, izravne promjene na mjestima koja je analiza imenovala. Za C1 to je `hit.ts` `expectedHit`, za C2 i C3 podaci i `target.ts`, a za C4 `effects.json`. Svaku prate testovi s izmjerenim brojkama iz igre kao očekivanim vrijednostima.

Prepisivanje modela stanja i faza odbačeno je. Mjerenja ne traže ništa više, a svaka veća promjena traži nove testove.

## Ostavljeno graditelju

- Točan oblik izraza u `expectedHit` za C1. Uvjet je da za iste ulaze daje 224 × 1,5 × 1,1 = 369,6, te da Freeze i Stun zajedno daju ×3.
- Kako C4 izraziti u `effects.json`:
  - ili `value` 0.333 uz uptime „always“,
  - ili postojeći mehanizam uptimea koji daje isti prosjek.

  Uz to dolazi bilješka „+100 % above 75 % or below 25 % health: a third of the hits of a kill“.
- Točan popis testova koji se mijenjaju. Analiza ih navodi, a graditelj provjerava pretragom.
