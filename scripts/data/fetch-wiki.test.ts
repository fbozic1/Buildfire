// @vitest-environment node
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { parseArgs, run } from "./fetch-wiki";

it("reads the game version", () => expect(parseArgs(["--game-version", "0.9.6"])).toEqual({ gameVersion: "0.9.6" }));
it.each([[[]], [["--game-version", "latest"]]])("rejects %j", (argv) =>
  expect(() => parseArgs(argv)).toThrow("Usage: npm run data:fetch -- --game-version <x.y.z>"));

// Fake API: table from the URL → rows; other tables are empty.
const fakeApi = (byTable: Record<string, Record<string, string>[]>) =>
  vi.fn(async (url: string) => {
    const table = new URL(url).searchParams.get("tables") ?? "";
    return new Response(JSON.stringify({ cargoquery: (byTable[table] ?? []).map((title) => ({ title })) }));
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
