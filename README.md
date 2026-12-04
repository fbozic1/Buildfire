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
2. Copy `src/data/<old>/curated/` to `src/data/<x.y.z>/curated/` and update it for the new version.
3. Change the import paths in `src/data/index.ts` to the new version folder.
4. Update `CURRENT_GAME_VERSION` in `src/data/version.ts`. A test fails while it differs from the loaded data.
5. Run `npm test` and `npm run build`.
6. Run `npm test`. A failing "match the wiki lines they cite" test names a math hook whose wiki values changed; re-check it in `src/data/<version>/curated/effects.json`.
