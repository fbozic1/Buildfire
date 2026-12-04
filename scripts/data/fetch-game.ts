import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GameFilesSchema, type GameFiles } from "../../src/data/schema";
import { extractEnemies } from "./game/extract-enemies";
import { extractStats, extractStatuses, extractTorments } from "./game/extract-stats";
import { extractValues } from "./game/extract-values";
import { extractWeapons } from "./game/extract-weapons";
import { GameDataError } from "./game/fmodel";
import type { GameManifest } from "./game/manifest";
import { MANIFEST_0_9_6 } from "./game/manifest-0.9.6";
import { diffGameFiles, toJson } from "./game/output";

const USAGE = "Usage: npm run data:game -- --game-version <x.y.z> [--export <path>]";
const VERSION_DIR = /^\d+\.\d+\.\d+$/;
const WIKI_FILES = ["weapons", "enemies", "beads", "arcana", "spells", "magical-items"] as const;
const KEY_KIND_FILE: Record<string, (typeof WIKI_FILES)[number]> = {
  arcanum: "arcana",
  bead: "beads",
  spell: "spells",
  item: "magical-items",
  weapon: "weapons",
};

// One manifest per game version.
export const MANIFESTS: Record<string, GameManifest> = { "0.9.6": MANIFEST_0_9_6 };

export function parseArgs(argv: string[]): { gameVersion: string; exportRoot: string | null } {
  const value = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const gameVersion = value("--game-version");
  if (!gameVersion || !VERSION_DIR.test(gameVersion)) throw new Error(USAGE);
  const exportRoot = value("--export");
  if (argv.includes("--export") && !exportRoot) throw new Error(USAGE);
  return { gameVersion, exportRoot: exportRoot ?? null };
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const delta = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

function readWikiSlugs(dataDir: string, gameVersion: string): Record<(typeof WIKI_FILES)[number], Set<string>> {
  const out = {} as Record<(typeof WIKI_FILES)[number], Set<string>>;
  for (const name of WIKI_FILES) {
    const file = join(dataDir, gameVersion, `${name}.json`);
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      throw new GameDataError("wiki snapshot", `${gameVersion}/${name}.json`, "(file)", e instanceof Error ? e.message : "cannot read");
    }
    if (!Array.isArray(parsed)) throw new GameDataError("wiki snapshot", `${gameVersion}/${name}.json`, "(file)", "expected an array");
    out[name] = new Set(parsed.map((x: unknown) => (typeof x === "object" && x !== null ? (x as { slug?: unknown }).slug : undefined)).filter((s): s is string => typeof s === "string"));
  }
  return out;
}

function checkCoverage(manifest: GameManifest, wiki: ReturnType<typeof readWikiSlugs>): void {
  const problems: string[] = [];
  const inManifest = (kind: "weapon" | "enemy", slug: string) =>
    (kind === "weapon" ? manifest.weapons : manifest.enemies).some((e) => e.slug === slug) ||
    manifest.gaps.some((g) => g.kind === kind && g.slug === slug);
  for (const w of manifest.weapons) if (!wiki.weapons.has(w.slug)) problems.push(`weapon ${w.slug} is not on the wiki`);
  for (const e of manifest.enemies) if (!wiki.enemies.has(e.slug)) problems.push(`enemy ${e.slug} is not on the wiki`);
  for (const g of manifest.gaps) {
    if (!(g.kind === "weapon" ? wiki.weapons : wiki.enemies).has(g.slug)) problems.push(`gap ${g.kind} ${g.slug} is not on the wiki`);
  }
  for (const slug of wiki.weapons) if (!inManifest("weapon", slug)) problems.push(`wiki weapon ${slug} has no entry or gap`);
  for (const slug of wiki.enemies) if (!inManifest("enemy", slug)) problems.push(`wiki enemy ${slug} has no entry or gap`);
  for (const v of manifest.values) {
    const [kind, slug] = v.key.split(".");
    const file = kind === undefined ? undefined : KEY_KIND_FILE[kind];
    if (file === undefined || slug === undefined || !wiki[file].has(slug)) problems.push(`value ${v.key}: ${slug ?? "?"} is not a ${kind ?? "?"} on the wiki`);
  }
  if (problems.length > 0) throw new GameDataError("coverage", `${manifest.gameVersion} manifest`, "slugs", problems.join("; "));
}

function readGameFiles(dir: string): GameFiles | undefined {
  if (!existsSync(join(dir, "meta.json"))) return undefined;
  const read = (name: string): unknown => JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8"));
  const parsed = GameFilesSchema.safeParse({
    meta: read("meta"), weapons: read("weapons"), enemies: read("enemies"),
    stats: read("stats"), statuses: read("statuses"), torments: read("torments"), values: read("values"),
  });
  return parsed.success ? parsed.data : undefined;
}

function findPrevious(dataDir: string, gameVersion: string): GameFiles | undefined {
  const own = readGameFiles(join(dataDir, gameVersion, "game"));
  if (own) return own;
  const lower = readdirSync(dataDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && VERSION_DIR.test(e.name) && compareVersions(e.name, gameVersion) < 0)
    .map((e) => e.name)
    .sort(compareVersions)
    .reverse();
  for (const v of lower) {
    const found = readGameFiles(join(dataDir, v, "game"));
    if (found) return found;
  }
  return undefined;
}

export function run(opts: { gameVersion: string; exportRoot: string; dataDir: string; manifest: GameManifest }): string[] {
  const { gameVersion, exportRoot, dataDir, manifest } = opts;
  checkCoverage(manifest, readWikiSlugs(dataDir, gameVersion));

  const statuses = extractStatuses(exportRoot, manifest.statuses);
  const files = GameFilesSchema.parse({
    meta: { gameVersion, source: "game-files" },
    weapons: extractWeapons(exportRoot, manifest.weapons),
    enemies: extractEnemies(exportRoot, manifest.enemies),
    stats: extractStats(exportRoot, manifest.stats),
    statuses,
    torments: extractTorments(exportRoot, manifest.torments),
    values: extractValues(exportRoot, manifest.values, statuses.shock.share),
  });
  const report = diffGameFiles(findPrevious(dataDir, gameVersion), files);

  const outDir = join(dataDir, gameVersion, "game");
  mkdirSync(outDir, { recursive: true });
  for (const [name, value] of Object.entries(files)) writeFileSync(join(outDir, `${name}.json`), toJson(value));
  return report;
}

// Run only when executed directly (same check as fetch-wiki.ts).
function isMain(): boolean {
  if (!process.argv[1]) return false;
  const normalize = (p: string) => (process.platform === "win32" ? resolve(p).toLowerCase() : resolve(p));
  return normalize(fileURLToPath(import.meta.url)) === normalize(process.argv[1]);
}

if (isMain()) {
  try {
    const { gameVersion, exportRoot } = parseArgs(process.argv.slice(2));
    const manifest = MANIFESTS[gameVersion];
    if (!manifest) throw new Error(`No game-files manifest for ${gameVersion}`);
    const root = exportRoot ?? join("data-raw", "game", gameVersion, "Witchfire", "Content");
    for (const line of run({ gameVersion, exportRoot: root, dataDir: "src/data", manifest })) console.log(line);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
