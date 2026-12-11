import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { assertOlderVersion, browserExitIsHandOff, checkBudget, commitShots, isPortFree } from "./safety";

describe("isPortFree", () => {
  it("is false while a server listens and true after it closes", async () => {
    const server = net.createServer();
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as net.AddressInfo).port;
    expect(await isPortFree(port)).toBe(false);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    expect(await isPortFree(port)).toBe(true);
  });
});

describe("checkBudget", () => {
  it("rejects a file over the per-file limit, naming it", () => {
    expect(() => checkBudget([{ name: "a.webp", bytes: 200_001 }])).toThrow(/a\.webp/);
  });
  it("accepts a file exactly at the limit", () => {
    expect(() => checkBudget([{ name: "a.webp", bytes: 200_000 }])).not.toThrow();
  });
  it("rejects a total over the limit", () => {
    const files = Array.from({ length: 13 }, (_, i) => ({ name: `f${i}.webp`, bytes: 199_000 }));
    expect(() => checkBudget(files)).toThrow(/total/);
  });
});

describe("assertOlderVersion", () => {
  it("accepts an older version", () => {
    expect(() => assertOlderVersion("0.9.5", "0.9.6")).not.toThrow();
  });
  it("rejects the same or a newer version", () => {
    expect(() => assertOlderVersion("0.9.6", "0.9.6")).toThrow();
    expect(() => assertOlderVersion("1.0.0", "0.9.6")).toThrow();
  });
});

describe("commitShots", () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true });
  });

  function setup() {
    const root = mkdtempSync(join(tmpdir(), "guide-commit-"));
    roots.push(root);
    const staging = join(root, "staging");
    const images = join(root, "shots");
    const manifest = join(root, "shots.json");
    mkdirSync(staging);
    mkdirSync(images);
    writeFileSync(join(staging, "new-desktop.webp"), "new-d");
    writeFileSync(join(staging, "new-phone.webp"), "new-p");
    writeFileSync(join(staging, "shots.json"), '{"new":true}');
    writeFileSync(join(images, "old-desktop.webp"), "old");
    writeFileSync(manifest, '{"old":true}');
    return { staging, images, manifest };
  }

  it("leaves the destination untouched when validation throws", () => {
    const { staging, images, manifest } = setup();
    expect(() =>
      commitShots(staging, images, manifest, () => {
        throw new Error("bad");
      }),
    ).toThrow("bad");
    expect(readdirSync(images)).toEqual(["old-desktop.webp"]);
    expect(readFileSync(join(images, "old-desktop.webp"), "utf8")).toBe("old");
    expect(readFileSync(manifest, "utf8")).toBe('{"old":true}');
  });

  it("replaces the images and the manifest and removes staging", () => {
    const { staging, images, manifest } = setup();
    commitShots(staging, images, manifest, () => {});
    expect(readdirSync(images).sort()).toEqual(["new-desktop.webp", "new-phone.webp"]);
    expect(readFileSync(manifest, "utf8")).toBe('{"new":true}');
    expect(existsSync(staging)).toBe(false);
  });
});

describe("browserExitIsHandOff", () => {
  it("is true only for a clean exit without a signal", () => {
    expect(browserExitIsHandOff(0, null)).toBe(true);
    expect(browserExitIsHandOff(1, null)).toBe(false);
    expect(browserExitIsHandOff(null, "SIGTERM")).toBe(false);
    expect(browserExitIsHandOff(0, "SIGKILL")).toBe(false);
  });
});
