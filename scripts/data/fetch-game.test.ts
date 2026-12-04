import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FIXTURE_MANIFEST, FIXTURE_ROOT } from "./game/fixtures";
import { parseArgs, run } from "./fetch-game";

const SNAPSHOT = join(FIXTURE_ROOT, "..", "data");

describe("data:game run", () => {
  let dataDir = "";
  beforeEach(() => {
    dataDir = mkdtempSync(join(tmpdir(), "bf-game-"));
    cpSync(SNAPSHOT, dataDir, { recursive: true });
  });
  afterEach(() => rmSync(dataDir, { recursive: true, force: true }));
  const opts = () => ({ gameVersion: "0.0.1", exportRoot: FIXTURE_ROOT, dataDir, manifest: FIXTURE_MANIFEST });

  it("writes all seven files and reports the first snapshot", () => {
    const lines = run(opts());
    expect(readdirSync(join(dataDir, "0.0.1", "game")).sort()).toEqual([
      "enemies.json", "meta.json", "stats.json", "statuses.json", "torments.json", "values.json", "weapons.json",
    ]);
    expect(lines).toEqual(["First game-files snapshot for 0.0.1."]);
  });

  it("is deterministic", () => {
    run(opts());
    const first = readFileSync(join(dataDir, "0.0.1", "game", "weapons.json"), "utf8");
    run(opts());
    expect(readFileSync(join(dataDir, "0.0.1", "game", "weapons.json"), "utf8")).toBe(first);
    expect(run(opts())).toEqual([]);
  });

  it("writes nothing when a field is missing", () => {
    const manifest = { ...FIXTURE_MANIFEST, enemies: [{ ...FIXTURE_MANIFEST.enemies[0]!, enemyDataRow: "Missing" }] };
    expect(() => run({ ...opts(), manifest })).toThrow(/test-husk.*EnemyData/);
    expect(existsSync(join(dataDir, "0.0.1", "game"))).toBe(false);
  });

  it("rejects a wiki weapon without an entry or a gap", () => {
    const manifest = { ...FIXTURE_MANIFEST, weapons: FIXTURE_MANIFEST.weapons.filter((w) => w.slug !== "test-rifle") };
    expect(() => run({ ...opts(), manifest })).toThrow(/test-rifle/);
    expect(existsSync(join(dataDir, "0.0.1", "game"))).toBe(false);
  });

  it("accepts a wiki weapon that is listed as a gap", () => {
    const manifest = {
      ...FIXTURE_MANIFEST,
      weapons: FIXTURE_MANIFEST.weapons.filter((w) => w.slug !== "test-rifle"),
      gaps: [{ kind: "weapon" as const, slug: "test-rifle", reason: "not in the files" }],
      values: FIXTURE_MANIFEST.values.filter((v) => !v.key.startsWith("weapon.test-rifle")),
    };
    expect(() => run({ ...opts(), manifest })).not.toThrow();
  });

  it("rejects a manifest slug that is not on the wiki", () => {
    const manifest = { ...FIXTURE_MANIFEST, gaps: [{ kind: "enemy" as const, slug: "not-on-wiki", reason: "x" }] };
    expect(() => run({ ...opts(), manifest })).toThrow(/not-on-wiki/);
  });

  it("rejects a value key whose slug is not of that kind on the wiki", () => {
    const manifest = { ...FIXTURE_MANIFEST, values: [{ ...FIXTURE_MANIFEST.values[0]!, key: "bead.test-arcanum.chance" }] };
    expect(() => run({ ...opts(), manifest })).toThrow(/test-arcanum/);
  });
});

describe("parseArgs", () => {
  it("parses arguments", () => {
    expect(parseArgs(["--game-version", "0.9.6"])).toEqual({ gameVersion: "0.9.6", exportRoot: null });
    expect(parseArgs(["--game-version", "0.9.6", "--export", "x/y"])).toEqual({ gameVersion: "0.9.6", exportRoot: "x/y" });
    expect(() => parseArgs([])).toThrow(/data:game/);
  });
});
