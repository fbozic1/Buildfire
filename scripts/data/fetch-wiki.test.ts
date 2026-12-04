// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished, vi } from "vitest";
import { DataMetaSchema } from "../../src/data/schema";
import { parseArgs, run } from "./fetch-wiki";
import { normalizeWeapon } from "./normalize";

it("reads the game version", () => expect(parseArgs(["--game-version", "0.9.6"])).toEqual({ gameVersion: "0.9.6" }));
it.each([[[]], [["--game-version", "latest"]]])("rejects %j", (argv) =>
  expect(() => parseArgs(argv)).toThrow("Usage: npm run data:fetch -- --game-version <x.y.z>"));

// Fake API: table from the URL → rows (a string is sent as the raw response body); other tables are empty.
const fakeApi = (byTable: Record<string, Record<string, string>[] | string>) =>
  vi.fn(async (url: string) => {
    const table = new URL(url).searchParams.get("tables") ?? "";
    const rows = byTable[table] ?? [];
    return new Response(typeof rows === "string" ? rows : JSON.stringify({ cargoquery: rows.map((title) => ({ title })) }));
  }) as unknown as typeof fetch;

it("writes nothing when any table fails", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bf-"));
  await expect(run({ gameVersion: "9.9.9", dataDir: dir,
    fetchImpl: fakeApi({ Weapons: [{ page: "Bad", name: "Bad", damage: "" }] }) })).rejects.toThrow("[Weapons] Bad");
  expect(existsSync(join(dir, "9.9.9"))).toBe(false);
});
it("rejects duplicate slugs", async () => {
  const bead = { page: "X", name: "X", type: "Stat Bead", description: "Health: +10%", requirement: "" };
  await expect(run({ gameVersion: "9.9.9", dataDir: mkdtempSync(join(tmpdir(), "bf-")),
    fetchImpl: fakeApi({ Beads: [bead, bead] }) })).rejects.toThrow('Duplicate slug "x" in beads');
});

// Valid rows for all 10 Cargo tables; the two weapons arrive unsorted.
const row = (name: string, fields: Record<string, string>) => ({ page: name, name, description: `About ${name}.`, ...fields });
const weapon = (name: string, damage: string) => row(name, { rangeCategory: "Close Range Weapon", type: "Machine Pistol",
  element1: "Earth", fireMode: "Auto", damage, criticalDamage: "110", stunPower: "low", adsRange: "11", hipfireRange: "10",
  rateOfFire: "15.1", reloadSpeed: "3.3", stability: "low", mobility: "very high", magSize: "60", ammoReserves: "480" });
const VALID = {
  Weapons: [weapon("Rotweaver", "8"), weapon("Cricket", "9")],
  Beads: [row("Health Bead I", { type: "Stat Bead", description: "Health: +10%", requirement: "" })],
  Arcana: [row("Accelerant", { prophecyTypes: "Fire Element", effects: "Damage to burning enemies: +15% / +25%" })],
  Spells: [row("Burning Stake", { type: "Heavy Spell", element1: "Fire", charges: "1", recharge: "60" })],
  MagicalItems: [row("Painted Tooth", { type: "Relic", element: "Fire" })],
  MeleeWeapons: [row("Zweihander", { element: "Fire", specialAttack: "Hold melee.", baseDamage: "20", chargedDamage: "50",
    specialDamage: "180, 120" })],
  Enemy: [row("Husk", { rank: "Minor", gnosis: "0", health: "100", stunThreshold: "100" })],
  Alchemy: [row("Bloodthirst Incense", { ingredient1: "Eryngium", amount1: "3" })],
  Prophecies: [row("Prophecy of Variety", { omenName: "Omen of Rot", arcanaType: "Variety" })],
  Omens: [{ page: "Template:CargoDeclare/Omens", name: "Omen of Rot", effect: "Unveils three Arcana instead of two." }],
};

/** A fresh data directory, removed after the test. */
function tmpDataDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "bf-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** Runs the script with console.log captured and returns the printed lines. */
async function runQuietly(opts: Parameters<typeof run>[0]): Promise<string[]> {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    await run(opts);
    return log.mock.calls.flatMap((args) => args.join(" ").split("\n"));
  } finally {
    log.mockRestore();
  }
}

it("writes a sorted snapshot beside curated/ and reports the diff and counts", async () => {
  const dir = tmpDataDir();
  // A lower version whose weapons differ, and curated files already in place for the new version.
  mkdirSync(join(dir, "0.9.5"));
  const oldRotweaver = { ...normalizeWeapon(VALID.Weapons[0]!), damage: 7 };
  writeFileSync(join(dir, "0.9.5", "weapons.json"), JSON.stringify([oldRotweaver, { slug: "echo" }]));
  const keep = join(dir, "0.9.6", "curated", "keep.json");
  mkdirSync(join(dir, "0.9.6", "curated"), { recursive: true });
  writeFileSync(keep, '{ "keep": true }\n');

  const printed = await runQuietly({ gameVersion: "0.9.6", dataDir: dir, fetchImpl: fakeApi(VALID) });

  const out = join(dir, "0.9.6");
  expect(readdirSync(out).sort()).toEqual(["arcana.json", "beads.json", "curated", "enemies.json", "incense.json",
    "magical-items.json", "melee.json", "meta.json", "omens.json", "prophecies.json", "spells.json", "weapons.json"]);
  for (const file of readdirSync(out).filter((name) => name.endsWith(".json"))) {
    const text = readFileSync(join(out, file), "utf8");
    const data: unknown = JSON.parse(text);
    expect(text, file).toBe(`${JSON.stringify(data, null, 2)}\n`);
    if (Array.isArray(data)) {
      const slugs = data.map((item: { slug: string }) => item.slug);
      expect(slugs, file).toEqual([...slugs].sort());
    }
  }
  expect(JSON.parse(readFileSync(join(out, "weapons.json"), "utf8")).map((w: { slug: string }) => w.slug))
    .toEqual(["cricket", "rotweaver"]);
  const meta = DataMetaSchema.parse(JSON.parse(readFileSync(join(out, "meta.json"), "utf8")));
  expect(meta).toMatchObject({ gameVersion: "0.9.6", source: "wiki", wikiBase: "https://witchfire.wiki.gg" });
  expect(meta.counts).toEqual({ weapons: 2, beads: 1, arcana: 1, spells: 1, magicalItems: 1, melee: 1, enemies: 1,
    incense: 1, prophecies: 1, omens: 1 });
  expect(readFileSync(keep, "utf8")).toBe('{ "keep": true }\n');
  expect(printed).toContain("Changes since 0.9.5:");
  expect(printed).toEqual(expect.arrayContaining(["weapons: +1 −1 ~1", "  + cricket", "  − echo", "  ~ rotweaver: damage"]));
  expect(printed).toEqual(expect.arrayContaining(Object.entries(meta.counts).map(([key, count]) => `${key}: ${count}`)));

  // A second fetch of the same version is compared with the snapshot it replaces, so that is read before writing.
  const again = await runQuietly({ gameVersion: "0.9.6", dataDir: dir,
    fetchImpl: fakeApi({ ...VALID, Weapons: [weapon("Rotweaver", "10"), weapon("Cricket", "9")] }) });
  expect(again).toContain("Changes since the existing 0.9.6 snapshot:");
  expect(again).not.toContain("Changes since 0.9.5:");
  expect(again).toEqual(expect.arrayContaining(["weapons: +0 −0 ~1", "  ~ rotweaver: damage", "beads: +0 −0 ~0"]));
  expect(readFileSync(keep, "utf8")).toBe('{ "keep": true }\n');
});
it("says when there is no lower version to compare", async () => {
  const dir = tmpDataDir();
  mkdirSync(join(dir, "1.0.0"));
  writeFileSync(join(dir, "1.0.0", "weapons.json"), "[]\n");
  const printed = await runQuietly({ gameVersion: "0.9.6", dataDir: dir, fetchImpl: fakeApi(VALID) });
  expect(printed[0]).toBe("No previous data version to compare.");
});

const BROKEN_OMENS: [string, Record<string, string>[] | string, string][] = [
  ["a malformed response", '{"warnings":{}}', "Cargo Omens: malformed response"],
  ["invalid JSON", "<!DOCTYPE html><title>Server error</title>", "Cargo Omens: invalid JSON"],
  ["no rows", [], "No rows in omens"],
  ["a bad row", [{ page: "Template:CargoDeclare/Omens", name: "", effect: "x" }], "[Omens] Template:CargoDeclare/Omens"],
];
it.each(BROKEN_OMENS)("writes nothing when the last table (Omens) has %s", async (_, omens, message) => {
  const dir = tmpDataDir();
  await expect(runQuietly({ gameVersion: "9.9.9", dataDir: dir, fetchImpl: fakeApi({ ...VALID, Omens: omens }) }))
    .rejects.toThrow(message);
  expect(existsSync(join(dir, "9.9.9"))).toBe(false);
});
