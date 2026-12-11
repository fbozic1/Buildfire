import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, unlinkSync } from "node:fs";
import net from "node:net";
import { join } from "node:path";
import { compareVersions } from "../../src/features/planner/link";

function accepts(port: number, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    const done = (connected: boolean) => {
      socket.destroy();
      resolve(connected);
    };
    socket.setTimeout(1000, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });
}

/** True only when nothing accepts a connection on 127.0.0.1 or ::1. */
export async function isPortFree(port: number): Promise<boolean> {
  const results = await Promise.all([accepts(port, "127.0.0.1"), accepts(port, "::1")]);
  return !results.some(Boolean);
}

export function checkBudget(
  files: readonly { name: string; bytes: number }[],
  perFile = 200_000,
  total = 2_500_000,
): void {
  const over = files.filter((f) => f.bytes > perFile);
  if (over.length > 0) {
    throw new Error(
      `over the ${perFile} byte limit: ${over.map((f) => `${f.name} (${f.bytes})`).join(", ")}`,
    );
  }
  const sum = files.reduce((s, f) => s + f.bytes, 0);
  if (sum > total) {
    throw new Error(
      `total ${sum} bytes is over the ${total} byte limit: ${files.map((f) => `${f.name} (${f.bytes})`).join(", ")}`,
    );
  }
}

export function assertOlderVersion(old: string, current: string): void {
  if (compareVersions(old, current) >= 0) {
    throw new Error(`version ${old} is not older than ${current}`);
  }
}

/** Validates first; only then replaces the images and the manifest, and removes staging. */
export function commitShots(
  stagingDir: string,
  imagesDir: string,
  manifestPath: string,
  validate: () => void,
): void {
  validate();
  mkdirSync(imagesDir, { recursive: true });
  for (const name of readdirSync(imagesDir)) {
    if (name.endsWith(".webp")) unlinkSync(join(imagesDir, name));
  }
  for (const name of readdirSync(stagingDir)) {
    if (name.endsWith(".webp")) copyFileSync(join(stagingDir, name), join(imagesDir, name));
  }
  copyFileSync(join(stagingDir, "shots.json"), manifestPath);
  if (existsSync(stagingDir)) rmSync(stagingDir, { recursive: true, force: true });
}

/** Newer Edge builds start a second process and let the first one exit with code 0; that is a hand-off, not a crash. */
export function browserExitIsHandOff(code: number | null, signal: NodeJS.Signals | null): boolean {
  return code === 0 && signal === null;
}
