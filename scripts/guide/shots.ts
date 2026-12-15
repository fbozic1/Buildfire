import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gameData, versionChanges } from "../../src/data";
import { CURRENT_GAME_VERSION } from "../../src/data/version";
import { parseManifest, SHOT_IDS, type Variant } from "../../src/features/guide/manifest";
import { decodeLink, encodeLink } from "../../src/features/planner/link";
import { connect, type Cdp } from "./cdp";
import { anchorPoint, closestMarkers, markerPercent, padBox, unionBox, type Box } from "./geometry";
import { browserExitIsHandOff, checkBudget, commitShots, isPortFree } from "./safety";
import {
  BUILDER_APPLY, MOBILE_BAR, oldVersionPayload, SHOT_SPECS, startLinkProblems, startState, type Action, type ShotSpec,
} from "./shotSpecs";

// `npm run guide:shots` (plan decision 5): builds the app, serves it on its own preview, drives headless Edge over CDP
// and writes the Guide's screenshots and shots.json. Port 5173 (the dev server) is never touched.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const GUIDE_DIR = join(ROOT, "src/features/guide");
const STAGING = join(GUIDE_DIR, ".shots-staging");
const IMAGES = join(GUIDE_DIR, "shots");
const MANIFEST = join(GUIDE_DIR, "shots.json");
const PORT = 5174;
const ORIGIN = `http://localhost:${PORT}`;
const BROWSER = process.env.GUIDE_BROWSER ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

type Kind = "desktop" | "phone";
const PHONE = { width: 390, height: 844 };
const SCALE = 2;
/** CSS px around the crop's elements. */
const PAD = 16;
const WAIT_MS = 20_000;
/** The page counts as ready once the checks pass this many times in a row, POLL_MS apart. */
const READY_STREAK = 3;
const POLL_MS = 100;
/**
 * The least distance between the centres of two numbers, in CSS px of the crop. The page shows a number 28 px wide, and
 * a crop at most at its own size: the widest desktop crops at about 0.8, so 36 keeps two numbers apart.
 */
const MIN_MARKER_GAP = 36;
const QUALITIES = [80, 70, 60, 50];
const MAX_BYTES = 200_000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits for `promise`, at most `ms`; its timer is cleared either way, so it never keeps the process alive. */
async function within(promise: Promise<unknown>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([promise, new Promise((resolve) => { timer = setTimeout(resolve, ms); })]);
  } finally {
    clearTimeout(timer);
  }
}

// In the page. Plain JavaScript in strings: a function's own text would carry the transpiler's helpers.

/**
 * `boxOf(selector, text)`: the box of the first element the selector finds, or of its text with `text`, in document px;
 * null when there is none or it has no size. An element with `display: contents` has its children's boxes together
 * (ruling R-P1).
 */
const PAGE_HELPERS = `
  const boxOfElement = (el) => {
    if (getComputedStyle(el).display === "contents") {
      const boxes = Array.from(el.children).map(boxOfElement).filter((b) => b !== null);
      if (boxes.length === 0) return null;
      const left = Math.min(...boxes.map((b) => b.x));
      const top = Math.min(...boxes.map((b) => b.y));
      const right = Math.max(...boxes.map((b) => b.x + b.width));
      const bottom = Math.max(...boxes.map((b) => b.y + b.height));
      return { x: left, y: top, width: right - left, height: bottom - top };
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
  };
  const textBoxOfElement = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
  };
  const boxOf = (selector, text = false) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    return text ? textBoxOfElement(el) : boxOfElement(el);
  };
`;

/** Null when the page is ready; otherwise what it still waits for. */
const readyCheck = (selectors: readonly string[]) => `(() => {
  ${PAGE_HELPERS}
  if (document.fonts.status !== "loaded") return "fonts";
  if (document.body.innerText.includes("Computing")) return "Computing";
  for (const selector of ${JSON.stringify(selectors)}) if (boxOf(selector) === null) return selector;
  return null;
})()`;

/** What to measure: an element's box, or its text's with `text`. */
type Measured = { selector: string; text: boolean };

const measureScript = (targets: readonly Measured[]) => `(() => {
  ${PAGE_HELPERS}
  return {
    boxes: ${JSON.stringify(targets)}.map((t) => boxOf(t.selector, t.text)),
    page: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
    viewport: { width: window.innerWidth, height: window.innerHeight },
    scrollY: window.scrollY,
  };
})()`;

/**
 * Scrolls the action's element to the middle of the screen, clear of the phone's bar, and notes in `__guideClicked`
 * whether a click reaches it. Its centre in viewport px, or null while it is missing, disabled or under something else.
 */
const clickTargetScript = (action: Action) => `(() => {
  const el = ${"click" in action
    ? `document.querySelector(${JSON.stringify(action.click)})`
    : `Array.from(document.querySelectorAll("button")).find((b) => !b.disabled && b.textContent.trim() === ${JSON.stringify(action.clickButton)})`};
  if (!el || el.disabled) return null;
  el.scrollIntoView({ block: "center", inline: "nearest" });
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const hit = document.elementFromPoint(x, y);
  if (!hit || !el.contains(hit)) return null;
  window.__guideClicked = false;
  el.addEventListener("click", () => { window.__guideClicked = true; }, { once: true, capture: true });
  return { x, y };
})()`;

/** Every shot but the bar's own: the bar is fixed to the bottom of a phone's screen and would cover what is under it. */
const HIDE_MOBILE_BAR = `(() => {
  const style = document.createElement("style");
  style.textContent = ${JSON.stringify(`${MOBILE_BAR} { display: none !important; }`)};
  document.head.append(style);
  return true;
})()`;

const TWO_FRAMES = "new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))";

type Evaluated = { result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } };

async function evaluate<T>(page: Cdp, expression: string): Promise<T> {
  const r = await page.send<Evaluated>("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(`in the page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result.value as T;
}

// Processes.

type Running = { preview?: ChildProcess; edge?: ChildProcess; profile?: string; browser?: Cdp; page?: Cdp; cdpPort?: number };

function build(): void {
  console.log("Building the app…");
  const result = spawnSync("npm run build", { cwd: ROOT, stdio: "inherit", shell: true });
  if (result.status !== 0) throw new Error(`npm run build failed (exit ${result.status})`);
}

/** Records a child's output, so a failure can show it. */
function keepOutput(child: ChildProcess): () => string {
  let text = "";
  const add = (chunk: Buffer) => { text = (text + chunk.toString()).slice(-4000); };
  child.stdout?.on("data", add);
  child.stderr?.on("data", add);
  return () => text;
}

function exited(child: ChildProcess): boolean {
  return child.exitCode !== null || child.signalCode !== null;
}

const PORT_TAKEN = `Port ${PORT} was taken during the build. Stop whatever listens on it and run again; nothing was photographed.`;

/**
 * Serves the build on PORT. Another server must never be photographed: the port is checked again after the build, and
 * after the first answer this script's preview must still be running (with --strictPort it stops when the port is taken).
 */
async function startPreview(running: Running): Promise<void> {
  if (!(await isPortFree(PORT))) throw new Error(PORT_TAKEN);
  const preview = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--port", String(PORT), "--strictPort"], {
    cwd: ROOT, stdio: ["ignore", "pipe", "pipe"],
  });
  running.preview = preview;
  const output = keepOutput(preview);
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (exited(preview)) throw new Error(`the preview stopped:\n${output()}`);
    let ok = false;
    try {
      const response = await fetch(`${ORIGIN}/`);
      ok = response.ok;
      await response.body?.cancel();
    } catch {
      // Not up yet.
    }
    if (ok) {
      // A preview that lost the port stops at once: give it a moment, then make sure the answer was this one's.
      await delay(300);
      if (exited(preview)) throw new Error(`${PORT_TAKEN}\n${output()}`);
      return;
    }
    await delay(200);
  }
  throw new Error(`the preview did not answer on ${ORIGIN}/ within 30 s:\n${output()}`);
}

async function startEdge(running: Running): Promise<void> {
  const profile = mkdtempSync(join(tmpdir(), "buildfire-guide-"));
  running.profile = profile;
  const edge = spawn(BROWSER, [
    "--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--hide-scrollbars",
    "--no-first-run", "--no-default-browser-check", "about:blank",
  ], { stdio: ["ignore", "pipe", "pipe"] });
  running.edge = edge;
  let spawnError: Error | null = null;
  edge.once("error", (error) => { spawnError = error; });
  const output = keepOutput(edge);
  const portFile = join(profile, "DevToolsActivePort");
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    if (spawnError) throw new Error(`could not start ${BROWSER}: ${(spawnError as Error).message}`);
    // Edge may hand off to a new process and exit 0 at once; the port file then still appears.
    if (exited(edge) && !browserExitIsHandOff(edge.exitCode, edge.signalCode)) throw new Error(`the browser stopped:\n${output()}`);
    const lines = existsSync(portFile) ? readFileSync(portFile, "utf8").split(/\r?\n/) : [];
    const [port, path] = lines;
    if (port && path) {
      running.cdpPort = Number(port);
      running.browser = await connect(`ws://127.0.0.1:${port}${path}`);
      const { targetId } = await running.browser.send<{ targetId: string }>("Target.createTarget", { url: "about:blank" });
      running.page = await connect(`ws://127.0.0.1:${port}/devtools/page/${targetId}`);
      await running.page.send("Page.enable");
      return;
    }
    await delay(100);
  }
  throw new Error(`the browser wrote no DevToolsActivePort within ${WAIT_MS / 1000} s:\n${output()}`);
}

/** Stops a child this script started, by its PID and with its tree; never by name. */
async function stop(child: ChildProcess | undefined): Promise<void> {
  if (!child || child.pid === undefined || exited(child)) return;
  const gone = new Promise((resolve) => child.once("exit", resolve));
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill();
  await within(gone, 5000);
}

async function waitUntilFree(port: number): Promise<boolean> {
  for (let i = 0; i < 50; i++) {
    if (await isPortFree(port)) return true;
    await delay(200);
  }
  return false;
}

/**
 * After a hand-off the Edge that is still running is not our child, so `stop` cannot reach it. On Windows it is found
 * by this run's own temporary profile path in its command line (never by name alone) and stopped by PID.
 */
function stopHandedOffEdge(profile: string | undefined): void {
  if (!profile || process.platform !== "win32") return;
  const path = profile.replaceAll("'", "''");
  const found = spawnSync("powershell", ["-NoProfile", "-Command",
    `Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains('${path}') } | ForEach-Object { $_.ProcessId }`,
  ], { encoding: "utf8", timeout: 15000 });
  if (found.error || found.status !== 0) console.warn("could not look up the handed-off Edge (PowerShell query failed)");
  for (const pid of (found.stdout ?? "").split(/\s+/).filter((p) => /^\d+$/.test(p))) {
    const killed = spawnSync("taskkill", ["/PID", pid, "/T", "/F"], { stdio: "ignore", timeout: 15000 });
    if (killed.error || killed.status !== 0) console.warn(`could not stop the handed-off Edge (taskkill failed for PID ${pid})`);
  }
}

async function shutDown(running: Running): Promise<void> {
  running.page?.close();
  if (running.browser) {
    await within(running.browser.send("Browser.close").catch(() => undefined), 5000);
    running.browser.close();
  }
  // Browser.close ends Edge on its own; it is stopped by PID only if it is still there after a while
  // (our child by `stop`, an Edge that was handed off to a new process by `stopHandedOffEdge`).
  const edge = running.edge;
  if (edge && !exited(edge)) await within(new Promise((resolve) => edge.once("exit", resolve)), 5000);
  await stop(edge);
  stopHandedOffEdge(running.profile);
  await stop(running.preview);
  if (running.profile) {
    try {
      rmSync(running.profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    } catch (error) {
      console.warn(`Could not remove the browser profile ${running.profile}: ${(error as Error).message}`);
    }
  }
  const ports = running.cdpPort === undefined ? [PORT] : [PORT, running.cdpPort];
  const busy: number[] = [];
  for (const port of ports) if (!(await waitUntilFree(port))) busy.push(port);
  if (busy.length > 0) {
    console.error(`Still busy after shutting down: port ${busy.join(" and ")}.`);
    process.exitCode = 1;
  } else {
    console.log(running.cdpPort === undefined
      ? `Port ${PORT} is free.`
      : `Port ${PORT} and the CDP port ${running.cdpPort} are free.`);
  }
}

// Shots.

type Shot = { name: string; image: Buffer; quality: number; variant: Variant };
type Size = { width: number; height: number };

/** The box grown to whole CSS px, so the image's size matches the manifest's. */
function snapOut(box: Box): Box {
  const x = Math.floor(box.x);
  const y = Math.floor(box.y);
  return { x, y, width: Math.ceil(box.x + box.width) - x, height: Math.ceil(box.y + box.height) - y };
}

/** Opens `url` and waits for its load event. A navigation error stops the run, naming the shot and the address. */
async function navigate(page: Cdp, name: string, url: string): Promise<void> {
  // The wait starts before the navigation, so it cannot miss the event; its catch keeps it from rejecting unhandled
  // when the navigation fails first. It is awaited below all the same.
  const loaded = page.waitFor("Page.loadEventFired", () => true, WAIT_MS);
  loaded.catch(() => undefined);
  const { errorText } = await page.send<{ errorText?: string }>("Page.navigate", { url });
  if (errorText) throw new Error(`${name}: could not open ${url}: ${errorText}`);
  await loaded;
}

/** A fresh load: about:blank, the viewport and reduced motion, then the address. */
async function load(page: Cdp, name: string, url: string, viewport: Size, kind: Kind): Promise<void> {
  await navigate(page, name, "about:blank");
  const phone = kind === "phone";
  await page.send("Emulation.setDeviceMetricsOverride", { ...viewport, deviceScaleFactor: SCALE, mobile: phone });
  await page.send("Emulation.setTouchEmulationEnabled", phone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await navigate(page, name, url);
}

/**
 * A real mouse click, as a user's. A script's click() would leave the focus ring on what the app focuses next, which a
 * mouse user never sees. It waits for the page to settle first: a web font that arrives late moves the layout under the
 * pointer. The pointer then leaves, so the shot shows no hover.
 */
async function act(page: Cdp, name: string, action: Action): Promise<void> {
  await waitReady(page, name, []);
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const point = await evaluate<{ x: number; y: number } | null>(page, clickTargetScript(action));
    if (point) {
      await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
      for (const type of ["mousePressed", "mouseReleased"]) {
        await page.send("Input.dispatchMouseEvent", { type, ...point, button: "left", clickCount: 1 });
      }
      await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 0, y: 0 });
      if (!(await evaluate<boolean>(page, "window.__guideClicked === true"))) {
        throw new Error(`${name}: the click for ${JSON.stringify(action)} did not reach its element`);
      }
      return;
    }
    await delay(POLL_MS);
  }
  throw new Error(`${name}: nothing to click for ${JSON.stringify(action)} after ${WAIT_MS / 1000} s`);
}

async function waitReady(page: Cdp, name: string, selectors: readonly string[]): Promise<void> {
  const deadline = Date.now() + WAIT_MS;
  let streak = 0;
  let missing: string | null = null;
  while (Date.now() < deadline) {
    missing = await evaluate<string | null>(page, readyCheck(selectors));
    streak = missing === null ? streak + 1 : 0;
    if (streak >= READY_STREAK) return;
    await delay(POLL_MS);
  }
  throw new Error(`${name}: not ready after ${WAIT_MS / 1000} s, still waiting for ${missing}`);
}

/** Loads the page, clicks, waits, measures and captures one variant of a shot. */
async function shoot(page: Cdp, spec: ShotSpec, kind: Kind, url: string): Promise<Shot> {
  const name = `${spec.id}-${kind}`;
  const viewport = kind === "phone" ? PHONE : spec.desktopViewport;
  await load(page, name, url, viewport, kind);
  for (const action of spec.actions) await act(page, name, action);
  const spots = spec.markers.map((m) => (kind === "phone" && m.phone) || m);
  const targets = spots.map((s) => s.target);
  await waitReady(page, name, [...spec.crop, ...targets]);
  // The bar is fixed to the screen: its own shot is captured in the viewport.
  const inViewport = spec.id === "bar";
  if (!inViewport) await evaluate(page, HIDE_MOBILE_BAR);
  // Every shot is measured and captured at the top of the page, where a click may have scrolled away from: beyond the
  // viewport a fixed element such as the picker is drawn where it sits at scroll 0.
  await evaluate(page, "(window.scrollTo(0, 0), true)");
  await evaluate(page, TWO_FRAMES);

  const toMeasure: Measured[] = [
    ...spec.crop.map((selector) => ({ selector, text: false })),
    ...spots.map((s) => ({ selector: s.target, text: s.measure === "text" })),
  ];
  const measured = await evaluate<{ boxes: (Box | null)[]; page: Size; viewport: Size; scrollY: number }>(
    page, measureScript(toMeasure));
  const boxes = measured.boxes.map((box, i) => {
    const what = toMeasure[i]!;
    if (box === null) throw new Error(`${name}: ${what.text ? "the text of " : ""}${what.selector} has no box`);
    return box;
  });
  if (measured.scrollY !== 0) throw new Error(`${name}: the page is scrolled to ${measured.scrollY}, not 0`);
  const crop = padBox(snapOut(unionBox(boxes.slice(0, spec.crop.length))), PAD, inViewport ? measured.viewport : measured.page, spec.padBottom);
  const markers = spec.markers.map((m, i) => {
    const spot = spots[i]!;
    try {
      return { n: m.n, ...markerPercent(anchorPoint(boxes[spec.crop.length + i]!, spot.anchor), crop) };
    } catch (error) {
      throw new Error(`${name}: marker ${m.n} (${spot.target}): ${(error as Error).message}`);
    }
  });
  const closest = closestMarkers(markers, crop);
  if (closest !== null && closest.distance < MIN_MARKER_GAP) {
    throw new Error(`${name}: numbers ${closest.a} and ${closest.b} are ${closest.distance.toFixed(1)} CSS px apart, under ${MIN_MARKER_GAP}`);
  }

  for (const quality of QUALITIES) {
    const { data } = await page.send<{ data: string }>("Page.captureScreenshot", {
      format: "webp", quality, clip: { ...crop, scale: 1 }, captureBeyondViewport: !inViewport,
    });
    const image = Buffer.from(data, "base64");
    if (image.length <= MAX_BYTES) {
      const apart = closest === null ? "" : `, numbers at least ${closest.distance.toFixed(1)} px apart`;
      console.log(`  ${name}: ${crop.width} × ${crop.height} CSS px, quality ${quality}, ${image.length} bytes${apart}`);
      return { name, image, quality, variant: { file: `${name}.webp`, width: crop.width, height: crop.height, markers } };
    }
  }
  throw new Error(`${name}: over ${MAX_BYTES} bytes even at quality ${QUALITIES.at(-1)}`);
}

/** The address of the build the builder's Apply wrote, once it has settled. */
async function appliedHash(page: Cdp, before: string): Promise<string> {
  const deadline = Date.now() + WAIT_MS;
  let last = "";
  while (Date.now() < deadline) {
    const hash = await evaluate<string>(page, "location.hash");
    if (hash.startsWith("#/b/") && hash !== before && hash === last) return hash;
    last = hash;
    await delay(300);
  }
  throw new Error(`builder-desktop: the address did not change after Apply (still ${last})`);
}

async function captureAll(page: Cdp): Promise<Map<string, Shot>> {
  const shots = new Map<string, Shot>();
  const specOf = (id: string) => SHOT_SPECS.find((s) => s.id === id)!;
  const startPayload = encodeLink(startState(), CURRENT_GAME_VERSION);
  // A weapon of the example build that the data dropped or renamed would leave its slot empty in every shot.
  const problems = startLinkProblems(startPayload);
  if (problems.length > 0) {
    throw new Error(`The example build (startState in scripts/guide/shotSpecs.ts) does not open as it should:\n${problems.map((p) => `- ${p}`).join("\n")}`);
  }
  const startHash = `#/b/${startPayload}`;

  // The desktop builder run comes first: its Apply makes the full build, whose address every "full" shot opens.
  const builder = await shoot(page, specOf("builder"), "desktop", `${ORIGIN}/${startHash}`);
  shots.set(builder.name, builder);
  await act(page, builder.name, { click: BUILDER_APPLY });
  const fullHash = await appliedHash(page, startHash);
  const fullPayload = fullHash.slice("#/b/".length);
  const opened = decodeLink(fullPayload, gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges });
  if (opened.notes.length > 0) throw new Error(`the full build's link has notes: ${opened.notes.map((n) => n.text).join(" ")}`);

  const urls = {
    start: `${ORIGIN}/${startHash}`,
    full: `${ORIGIN}/${fullHash}`,
    old: `${ORIGIN}/#/b/${oldVersionPayload(fullPayload)}`,
  };
  for (const spec of SHOT_SPECS) {
    const url = typeof spec.state === "string" ? urls[spec.state] : `${ORIGIN}/#${spec.state.route}`;
    for (const kind of spec.variants) {
      if (spec.id === "builder" && kind === "desktop") continue;
      const shot = await shoot(page, spec, kind, url);
      shots.set(shot.name, shot);
    }
  }
  return shots;
}

// Files.

function stage(shots: Map<string, Shot>): void {
  rmSync(STAGING, { recursive: true, force: true });
  mkdirSync(STAGING, { recursive: true });
  for (const shot of shots.values()) writeFileSync(join(STAGING, shot.variant.file), shot.image);
  const variant = (name: string) => {
    const shot = shots.get(name);
    if (!shot) throw new Error(`no shot ${name}`);
    return shot.variant;
  };
  // The bar is a phone shot only: its desktop entry repeats the phone's, with the same file.
  const manifest = Object.fromEntries(SHOT_IDS.map((id) => [id, {
    desktop: variant(id === "bar" ? "bar-phone" : `${id}-desktop`),
    phone: variant(`${id}-phone`),
  }]));
  writeFileSync(join(STAGING, "shots.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

/** Reads staging as commitShots will use it: a missing or broken manifest, a missing image or a size over the budget throws. */
function validateStaging(): void {
  const manifest = parseManifest(JSON.parse(readFileSync(join(STAGING, "shots.json"), "utf8")));
  const files = readdirSync(STAGING)
    .filter((name) => name.endsWith(".webp"))
    .map((name) => ({ name, bytes: statSync(join(STAGING, name)).size }));
  for (const id of SHOT_IDS) {
    for (const kind of ["desktop", "phone"] as const) {
      const file = manifest[id][kind].file;
      if (!files.some((f) => f.name === file)) throw new Error(`staging has no ${file}`);
    }
  }
  checkBudget(files);
}

function printTable(shots: Map<string, Shot>): void {
  const rows = [...shots.values()].sort((a, b) => a.variant.file.localeCompare(b.variant.file));
  const width = Math.max(...rows.map((r) => r.variant.file.length));
  console.log(`\n${"file".padEnd(width)}  ${"bytes".padStart(9)}  quality  CSS px`);
  for (const r of rows) {
    console.log(`${r.variant.file.padEnd(width)}  ${r.image.length.toLocaleString("en").padStart(9)}  ${String(r.quality).padStart(7)}  ${r.variant.width} × ${r.variant.height}`);
  }
  const total = rows.reduce((sum, r) => sum + r.image.length, 0);
  console.log(`${"total".padEnd(width)}  ${total.toLocaleString("en").padStart(9)}  in ${rows.length} files\n`);
}

async function main(): Promise<void> {
  if (!(await isPortFree(PORT))) {
    throw new Error(`Port ${PORT} is busy. Stop whatever listens on it and run again; nothing was started.`);
  }
  const running: Running = {};
  let shuttingDown: Promise<void> | null = null;
  const shutDownOnce = () => (shuttingDown ??= shutDown(running));
  // Ctrl+C, or Ctrl+Break on Windows, skips `finally`: stop what this script started, once, then exit.
  const onSignal = () => {
    console.error("Interrupted: stopping what this script started…");
    void shutDownOnce().finally(() => process.exit(130));
  };
  process.once("SIGINT", onSignal);
  process.once("SIGBREAK", onSignal);
  build();
  try {
    await startPreview(running);
    await startEdge(running);
    console.log(`Capturing on ${ORIGIN} with ${BROWSER}…`);
    const shots = await captureAll(running.page!);
    stage(shots);
    commitShots(STAGING, IMAGES, MANIFEST, validateStaging);
    printTable(shots);
    console.log(`Wrote ${shots.size} images to ${IMAGES} and ${MANIFEST}.`);
  } finally {
    await shutDownOnce();
    process.off("SIGINT", onSignal);
    process.off("SIGBREAK", onSignal);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
