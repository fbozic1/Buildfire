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

The script prints a diff report against the previous data version. Review that report before committing. Wiki-derived data is licensed under CC BY-SA 4.0, see `src/data/LICENSE-DATA.md`.
