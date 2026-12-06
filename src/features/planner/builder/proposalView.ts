import type { GameData } from "../../../data/schema";
import { evaluateBuild, itemMathStatus } from "../../../engine";
import type { ItemPick } from "../../../engine";
import type { BuilderProposal } from "../../optimizer/builder";
import { metricValues } from "../candidates";
import { formatDelta, formatDps } from "../format";
import { MYSTERIUM_LABELS, slotLabel } from "../labels";
import type { GearSlot, PlannerState } from "../state";

// What the builder's panel shows for a proposal (design 6.8): the current state against the proposed one, row by row.
// Pure and in the main thread: the worker sends the proposal, this describes it.

export type ProposalRow = { label: string; text: string };
export type ProposalView = {
  kind: "change" | "prophecies" | "best";
  title: string;
  mainBefore: number;
  mainAfter: number;
  /** Only for "change". */
  summary: string | null;
  rows: ProposalRow[];
  /** "Kept: … (not in math)." or null. */
  kept: string | null;
};

/** A change of a DPS-like value smaller than this is none. */
const EPSILON = 1e-9;
const DASH = "\u2014";
const GEAR_SLOTS: readonly GearSlot[] = ["lightSpell", "heavySpell", "relic", "fetish", "ring"];
const GEAR_KINDS = {
  lightSpell: "spell", heavySpell: "spell", relic: "magicalItem", fetish: "magicalItem", ring: "magicalItem",
} as const satisfies Record<GearSlot, "spell" | "magicalItem">;

const samePick = (a: ItemPick | null, b: ItemPick | null) => a?.slug === b?.slug && a?.mysterium === b?.mysterium;
const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
const finiteOrZero = (n: number) => (Number.isFinite(n) ? n : 0);

function weaponName(data: GameData, slug: string | null): string | null {
  return slug === null ? null : (data.weapons.find((w) => w.slug === slug)?.name ?? slug);
}
function gearName(data: GameData, slot: GearSlot, slug: string): string {
  const list = GEAR_KINDS[slot] === "spell" ? data.spells : data.magicalItems;
  return list.find((i) => i.slug === slug)?.name ?? slug;
}
function beadName(data: GameData, slug: string): string {
  return data.beads.find((b) => b.slug === slug)?.name ?? slug;
}

export function proposalView(current: PlannerState, proposal: BuilderProposal, data: GameData): ProposalView {
  const from = current.build;
  const to = proposal.state.build;
  const [mainBefore, backupBefore, demonicBefore] = metricValues(evaluateBuild(from, current.scenario, data)).map(finiteOrZero) as [number, number, number];
  const [mainAfter, backupAfter, demonicAfter] = metricValues(evaluateBuild(to, proposal.state.scenario, data)).map(finiteOrZero) as [number, number, number];

  const addedBeads = to.beads.filter((b) => !from.beads.includes(b));
  const removedBeads = from.beads.filter((b) => !to.beads.includes(b));
  const weaponsDiffer = !samePick(from.weapons.main, to.weapons.main) || !samePick(from.weapons.backup, to.weapons.backup)
    || from.weapons.demonic !== to.weapons.demonic;
  const gearDiffers = GEAR_SLOTS.some((slot) => !samePick(from[slot], to[slot]));
  const beadsDiffer = !sameSet(from.beads, to.beads);
  const propheciesDiffer = !sameSet(from.prophecies, to.prophecies);
  const kind = weaponsDiffer || gearDiffers || beadsDiffer ? "change" : propheciesDiffer ? "prophecies" : "best";

  const rows: ProposalRow[] = [];
  const mainName = weaponName(data, to.weapons.main?.slug ?? null);
  const backupName = weaponName(data, to.weapons.backup?.slug ?? null);

  // Weapons, each followed by its DPS row where it changes or the builder chose the weapon.
  if (!samePick(from.weapons.main, to.weapons.main)) {
    rows.push({
      label: slotLabel({ kind: "weapon", role: "main" }),
      text: `${weaponName(data, from.weapons.main?.slug ?? null) ?? "empty"} → ${mainName ?? "empty"}`,
    });
  }
  const backupChosen = from.weapons.backup === null && to.weapons.backup !== null;
  if (!samePick(from.weapons.backup, to.weapons.backup)) {
    rows.push({
      label: slotLabel({ kind: "weapon", role: "backup" }),
      text: `${weaponName(data, from.weapons.backup?.slug ?? null) ?? "empty"} → ${backupName ?? "empty"}`,
    });
  }
  if (backupChosen || Math.abs(backupAfter - backupBefore) > EPSILON) {
    const before = from.weapons.backup === null ? DASH : formatDps(backupBefore);
    rows.push({ label: "Backup DPS", text: `${before} → ${formatDps(backupAfter)}` });
  }
  const demonicChosen = from.weapons.demonic === null && to.weapons.demonic !== null;
  if (from.weapons.demonic !== to.weapons.demonic) {
    rows.push({
      label: slotLabel({ kind: "weapon", role: "demonic" }),
      text: `${weaponName(data, from.weapons.demonic) ?? "empty"} → ${weaponName(data, to.weapons.demonic) ?? "empty"}`,
    });
  }
  if (demonicChosen || Math.abs(demonicAfter - demonicBefore) > EPSILON) {
    const before = from.weapons.demonic === null ? DASH : formatDps(demonicBefore);
    rows.push({ label: "Demonic", text: `${before} → ${formatDps(demonicAfter)} per load` });
  }

  for (const slot of GEAR_SLOTS) {
    const was = from[slot];
    const now = to[slot];
    if (samePick(was, now)) continue;
    const wasName = was === null ? null : gearName(data, slot, was.slug);
    const nowName = now === null ? null : gearName(data, slot, now.slug);
    const text = was !== null && now !== null && was.mysterium < 3
      ? `${wasName} (Mysterium ${MYSTERIUM_LABELS[was.mysterium]}) → ${nowName} (Mysterium ${MYSTERIUM_LABELS[now.mysterium]})`
      : `${wasName ?? "empty"} → ${nowName ?? "empty"}`;
    rows.push({ label: slotLabel({ kind: "gear", slot }), text });
  }

  const rosary = slotLabel({ kind: "bead", index: 0 });
  for (const slug of addedBeads) rows.push({ label: rosary, text: `+ ${beadName(data, slug)}` });
  for (const slug of removedBeads) rows.push({ label: rosary, text: `\u2212 ${beadName(data, slug)}` });

  if (propheciesDiffer) {
    for (const p of proposal.prophecies) {
      const average = `${formatDelta(p.average, mainAfter)} on average`;
      rows.push({ label: p.name, text: p.best ? `${average} \u00B7 best: ${p.best.name} ${formatDelta(p.best.gain, mainAfter)}` : average });
    }
  }

  // The items of the current build that the math does not cover stay as they are; the panel says so.
  const keptNames: string[] = [];
  for (const slot of GEAR_SLOTS) {
    const pick = from[slot];
    if (pick !== null && itemMathStatus(data, GEAR_KINDS[slot], pick.slug) === "not-in-math") {
      keptNames.push(gearName(data, slot, pick.slug));
    }
  }
  for (const slug of from.beads) {
    if (itemMathStatus(data, "bead", slug) === "not-in-math") keptNames.push(beadName(data, slug));
  }

  return {
    kind,
    title: backupName === null ? `Builder \u00B7 ${mainName ?? "empty"}` : `Builder \u00B7 ${mainName ?? "empty"} + ${backupName}`,
    mainBefore,
    mainAfter,
    summary: kind === "change"
      ? `Main DPS, now ${formatDps(mainBefore)} \u00B7 ${formatDelta(mainAfter - mainBefore, mainBefore)}`
      : null,
    rows,
    kept: keptNames.length > 0 ? `Kept: ${keptNames.join(", ")} (not in math).` : null,
  };
}
