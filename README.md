# Buildfire

Buildfire is a fan-made, static build planner for the game Witchfire. It runs entirely in the browser with no server, makes no external requests and has no analytics. It is not affiliated with the developers of Witchfire.

```
npm i
npm run dev
npm test
npm run build
```

## Data

Game data comes from the Witchfire Wiki (https://witchfire.wiki.gg) Cargo API and is stored per game version in `src/data/<version>/`. To fetch or refresh a version:

```
npm run data:fetch -- --game-version <x.y.z>
```

The script prints a diff report against the existing snapshot of that version, or else against the previous data version. Review that report before committing. Wiki-derived data is licensed under CC BY-SA 4.0, see `src/data/LICENSE-DATA.md`.

### New game version

1. Run `npm run data:fetch -- --game-version <x.y.z>` and review the printed diff.
2. Export the game files with FModel (`docs/game-data-guide.md`). Create `scripts/data/game/manifest-<x.y.z>.ts` from a copy of the previous version's manifest and register it in `MANIFESTS` in `scripts/data/fetch-game.ts`. Then run `npm run data:game -- --game-version <x.y.z>` and review the printed changes. A missing field stops the command and names the file and field. Rows and blueprints are listed in the manifest; field names are in the extractors in `scripts/data/game/`.
3. List the slugs whose numbers changed, from both diff reports, in `src/data/version-changes.json` under the new version, so old share links can name them.
4. Copy `src/data/<old>/curated/` to `src/data/<x.y.z>/curated/` and update it for the new version.
5. Change the import paths in `src/data/index.ts` to the new version folder.
6. Update `CURRENT_GAME_VERSION` in `src/data/version.ts`. A test fails while it differs from the loaded data.
7. Run `npm test` and `npm run build`. A failing "match the wiki lines they cite" test names a math hook whose wiki values changed; re-check it in `src/data/<version>/curated/effects.json`.

## Planner and share links

The planner is at `#/planner`. Every change updates the address to `#/b/<payload>`: the build and scenario as JSON with the game data version, compressed with lz-string. The address never reaches a server. An old or edited link still opens: invalid values return to their defaults, and a banner lists what changed. A share link holds at most 4,096 characters. The bar above a link lists at most 5 notes and counts the rest. Start over is a new history entry, so the browser's Back brings the build back.

## Torments and the optimizer

The Torments page (`#/torments`) lists Torments I to VIII and Alpha. For each one it shows the three best builds for a Crowd and for a Boss, and the planner's "Better swaps" suggests single changes to your own build. Both use the same optimizer in `src/features/optimizer/`, which scores builds with the damage engine.

The rules, in short:

- Attributes are exactly what the build's beads require, and the rest are 0. The player's own attributes are not used.
- Each build has the Torment's Gnosis (5 rosary slots) and Mysterium III on weapons, spells, relic, fetish and ring. Every item with a math hook is available; there is no per-Gnosis availability data. Melee, incense and Arcana stay empty. Prophecies are filled by the rule described under "The builder".
- The score is Main sustained DPS. With "No ammo chests or drops" (Torment VII, or Alpha with that modifier) it is the geometric mean of that DPS and the damage per full ammo, and the cards show both. Ties go to the build with fewer assumptions, then to the alphabetical name.
- The search is a heuristic, not a proof. It scores Mains, fills them greedily alongside a beam of the 3 best partial builds, then improves them with single, paired and tripled changes. The 3 best Mains then get the best Backup and Demonic. It was checked against exhaustive search on reduced item sets and on full-pool cases.
- Better swaps suggests only spells, items (relic, fetish, ring) and beads, never weapons or Arcana. It shows the best swap for two different slots, with the whole rosary as one slot, and uses only beads whose requirements your attributes meet. Each row shows the change in Main DPS, and "Apply" puts the item in.

The default builds (weak spot 40 %, no locks) are precomputed. `npm run data:torments` writes them to `src/data/<version>/torment-builds.json`, and `npm run build` runs it first. A freshness test (`src/features/optimizer/stored.test.ts`) fails with "Stored Torment builds are stale: run npm run data:torments" after an engine or data change until you run it again. The page computes live when the weak spot differs from 40 %, when a tip bead is locked, or for Alpha with 3 modifiers.

Live search and Better swaps run in a Web Worker, with a fallback on the same thread when a Worker cannot be created or fails.

## The builder

The planner has a button, "Build the rest around these weapons", under the Firearms cards, after "Swap Main and Backup". It is disabled until a Main weapon is chosen. It builds the best build it finds around the weapons you chose, for your attributes, Gnosis and Mysterium, and offers it with Apply and Cancel.

What it keeps:

- The Main, and the Backup and Demonic if you chose them, each at your Mysterium.
- Your attributes, as hard requirements: it never places a bead whose requirements they do not meet.
- Your Gnosis, which sets the rosary and Prophecy slots.
- Your melee, incense and the Arcana you added.
- Every item outside the damage math, in its slot (for example a survival bead).

What it changes: spells, relic, fetish, ring and beads that have a DPS effect; an empty Backup or Demonic, which it fills with the best weapon; and the Prophecies. At Gnosis IV and above it replaces the Prophecies you had; below Gnosis IV there are no Prophecy slots, so it leaves yours as they are.

Mysterium: an item you already have in the same slot keeps your Mysterium. Every new item, and a Backup the builder picks, counts at Mysterium III. A new item at Mysterium III can therefore replace yours at a lower Mysterium, and after Apply, Better swaps or a second build may suggest yours back at Mysterium III.

Objective: the highest Main DPS first, then Backup DPS, then Demonic damage per load. A change is offered only if one of them rises. The one exception is the Prophecies: when only they would change, the builder offers just those. Otherwise it says your build is already the best it finds. The search is a heuristic, the same one the Torment builds use, and it is not proven optimal.

Apply writes the proposal as a new history entry, so Back returns exactly the build before it. Cancel and Close leave your build as it was.

Prophecies: each Prophecy is scored by the average Main DPS gain of the Arcana it can grant, measured at tier 0; Arcana outside the math count as 0. The slots fill best first: 3 at Gnosis IV, 5 at V, 7 at VI and VII, none below IV. Only Prophecies that help are placed, and Arcana themselves are never placed because they are random in a run. This assumes that each Prophecy brings Arcana of its own type; in-game test G23 in `docs/game-data-guide.md` checks that. The Torment builds get their Prophecies by the same rule.

## Guide

The Guide (`#/guide`) is a quick start: five steps to a first build, then better builds, share links, the Torments and the Library. Each part has a screenshot crop with gold numbers, explained in a list under it. The empty planner links to it with "New here? Read the guide".

The screenshots and the positions of their numbers come from one command:

```
npm run guide:shots
```

Run it after a change to the app's look or to the data, for example for game version 1.0, then look at the images and commit them. It writes `src/features/guide/shots/*.webp`, a desktop and a phone image of each shot, and `src/features/guide/shots.json`. The shots, with the elements each crop holds and the element each number points at, are listed in `scripts/guide/shotSpecs.ts`.

- It needs Microsoft Edge at `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`; set `GUIDE_BROWSER` to the path of another Chromium browser.
- It uses port 5174 and never touches port 5173, where `npm run dev` runs. If 5174 is busy, it stops before it starts anything.
- It runs `npm run build`, serves the build with its own `vite preview --port 5174 --strictPort`, and drives headless Edge, with a temporary profile, over the DevTools protocol.
- The shots open the example build (Midas and Cricket at Mysterium III, Vulture, Gnosis V), the build the builder makes of it, that build in a link from an older game version, or a page such as `#/torments/i`.
- An image may have at most 200,000 bytes, and all of them together 2,500,000. The script lowers the WebP quality from 80 to 50 to fit, and stops when an image is still too large.
- It stops with a message when a weapon of the example build is missing or renamed in the data (the tests of `scripts/guide/shotSpecs.ts` fail for that too), and when two numbers of a shot would be closer than 36 px.
- It writes to `src/features/guide/.shots-staging/` first, and replaces the images and `shots.json` only when every shot has succeeded. A failed run leaves the old ones as they were.
- A new shot, or a new number on an old one, needs a stand-in entry in `shots.json` before the run: the app reads that file when it starts and does not open while an entry or a number is missing. Copy another shot's entry and give it the right count of numbers; the run replaces it.
- Ctrl+C stops the preview and Edge it started before it exits.
- At the end it stops the preview and Edge it started, by process id, prints each file with its size, and checks that port 5174 and Edge's debugging port are free.

The WebP files alone do not show the numbers: after a run, open `#/guide` at a desktop width and at a phone width (for example in DevTools' device mode) and check every number against its item in the list under the image.

At the 1.0 data refresh, set `GUIDE_OLD_VERSION` in `scripts/guide/shotSpecs.ts` to "0.9.6" first, so the share shot's link is still from an older game version, then run the script.
