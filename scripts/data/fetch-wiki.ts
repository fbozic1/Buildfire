import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COLLECTION_KEYS, DataMetaSchema, type CollectionKey } from "../../src/data/schema";
import { fetchCargoTable } from "./cargo";
import { diffDataSets, formatDiff, type DataSet } from "./diff";
import { TABLES } from "./tables";

const USAGE = "Usage: npm run data:fetch -- --game-version <x.y.z>";
const WIKI_BASE = "https://witchfire.wiki.gg";
const VERSION_DIR = /^\d+\.\d+\.\d+$/;

export function parseArgs(argv: string[]): { gameVersion: string } {
  const index = argv.indexOf("--game-version");
  const value = index >= 0 ? argv[index + 1] : undefined;
  if (!value || !VERSION_DIR.test(value)) throw new Error(USAGE);
  return { gameVersion: value };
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

/** The highest version folder in dataDir that is lower than gameVersion, if any. */
function findPreviousVersion(dataDir: string, gameVersion: string): string | undefined {
  if (!existsSync(dataDir)) return undefined;
  return readdirSync(dataDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && VERSION_DIR.test(entry.name) && compareVersions(entry.name, gameVersion) < 0)
    .map((entry) => entry.name)
    .sort(compareVersions)
    .pop();
}

function readDataSet(dir: string): DataSet {
  const set: DataSet = {};
  for (const spec of TABLES) {
    const file = join(dir, spec.file);
    if (existsSync(file)) set[spec.key] = JSON.parse(readFileSync(file, "utf8")) as { slug: string }[];
  }
  return set;
}

export async function run(opts: { gameVersion: string; dataDir: string; fetchImpl?: typeof fetch }): Promise<void> {
  const next: Record<string, { slug: string }[]> = {};
  for (const spec of TABLES) {
    const rows = await fetchCargoTable(spec.table, spec.fields, { fetchImpl: opts.fetchImpl });
    const items = rows.map((row) => spec.normalize(row)).sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
    const seen = new Set<string>();
    for (const item of items) {
      if (seen.has(item.slug)) throw new Error(`Duplicate slug "${item.slug}" in ${spec.key}`);
      seen.add(item.slug);
    }
    next[spec.key] = items;
  }

  const counts = Object.fromEntries(TABLES.map((spec) => [spec.key, next[spec.key]?.length ?? 0]));
  const meta = DataMetaSchema.parse({
    gameVersion: opts.gameVersion,
    source: "wiki",
    wikiBase: WIKI_BASE,
    fetchedAt: new Date().toISOString().slice(0, 10),
    counts,
  });

  // Only now, when every table has passed, is anything written. A curated/ subfolder is never touched.
  const outDir = join(opts.dataDir, opts.gameVersion);
  mkdirSync(outDir, { recursive: true });
  for (const spec of TABLES) writeFileSync(join(outDir, spec.file), `${JSON.stringify(next[spec.key], null, 2)}\n`);
  writeFileSync(join(outDir, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`);

  const previous = findPreviousVersion(opts.dataDir, opts.gameVersion);
  if (previous) {
    console.log(`Changes since ${previous}:`);
    console.log(formatDiff(diffDataSets(readDataSet(join(opts.dataDir, previous)), next as DataSet)));
  } else {
    console.log("No previous data version to compare.");
  }
  for (const key of COLLECTION_KEYS) console.log(`${key}: ${counts[key as CollectionKey]}`);
}

// Run only when executed directly. Paths are compared normalized, because the drive-letter case
// can differ between import.meta.url and process.argv[1] on Windows.
function isMain(): boolean {
  if (!process.argv[1]) return false;
  const normalize = (p: string) => (process.platform === "win32" ? resolve(p).toLowerCase() : resolve(p));
  return normalize(fileURLToPath(import.meta.url)) === normalize(process.argv[1]);
}

if (isMain()) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  try {
    await run({ ...parseArgs(process.argv.slice(2)), dataDir: join(root, "src", "data") });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
