import type { GameData } from "../../../data/schema";
import { evaluateBuild, itemMathStatus } from "../../../engine";
import type { ItemPick } from "../../../engine";
import type { BuilderProposal } from "../../optimizer/builder";
import { metricValues } from "../candidates";
import { STYLE_DISTANCE_M, staminaLine, styleLine, type PlayStyle } from "../../optimizer/styles";
import { DASH, formatDelta, formatDps, formatMeters } from "../format";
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
  /**
   * The playstyle's rows, shown with every kind before its own content: the Style row, a Note row per note, then the
   * stamina of the Main and the Backup. [] for "any", whose proposals have no notes.
   */
  styleRows: ProposalRow[];
  /** The kind's own rows: the changes, or the Prophecies. */
  rows: ProposalRow[];
  /** "Kept: … (not in math)." or null. */
  kept: string | null;
};

/** A change of a DPS-like value smaller than this is none. */
const EPSILON = 1e-9;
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

/**
 * The summary line: the change of the Main DPS, or that it stays when the change is too small to show (4b N-a). With
 * `distance`, the one the proposal sets, it names it: both values are measured there, so "now" may differ from the
 * planner's number.
 */
function mainSummary(before: number, after: number, distance: number | null): string {
  const change = formatDelta(after - before, before);
  const subject = distance === null ? "Main DPS" : `Main DPS at ${formatMeters(distance)}`;
  return change === DASH ? `${subject} stays at ${formatDps(after)}` : `${subject}, now ${formatDps(before)} · ${change}`;
}

/** `style` is the one the proposal was started with; "any" shows no style and no stamina lines. */
export function proposalView(current: PlannerState, proposal: BuilderProposal, data: GameData, style: PlayStyle = "any"): ProposalView {
  const from = current.build;
  const to = proposal.state.build;
  // Both sides are measured in the proposal's scenario, so a distance the style sets does not mix into the change.
  const [mainBefore, backupBefore, demonicBefore] = metricValues(evaluateBuild(from, proposal.state.scenario, data)).map(finiteOrZero) as [number, number, number];
  const [mainAfter, backupAfter, demonicAfter] = metricValues(evaluateBuild(to, proposal.state.scenario, data)).map(finiteOrZero) as [number, number, number];

  const addedBeads = to.beads.filter((b) => !from.beads.includes(b));
  const removedBeads = from.beads.filter((b) => !to.beads.includes(b));
  const weaponsDiffer = !samePick(from.weapons.main, to.weapons.main) || !samePick(from.weapons.backup, to.weapons.backup)
    || from.weapons.demonic !== to.weapons.demonic;
  const gearDiffers = GEAR_SLOTS.some((slot) => !samePick(from[slot], to[slot]));
  const beadsDiffer = !sameSet(from.beads, to.beads);
  const propheciesDiffer = !sameSet(from.prophecies, to.prophecies);
  const distanceDiffers = current.scenario.distance !== proposal.state.scenario.distance;
  const kind = weaponsDiffer || gearDiffers || beadsDiffer || distanceDiffers ? "change" : propheciesDiffer ? "prophecies" : "best";

  // The playstyle's rows: the Style row, the notes, then the stamina of the Main and the Backup. They name only the
  // style's beads that hold a rosary slot: a bead on the list without a slot does not remove a cost, and the notes
  // name the beads the builder could not place.
  const styleRows: ProposalRow[] = [];
  if (style !== "any") {
    const distance = proposal.state.scenario.distance ?? STYLE_DISTANCE_M[style];
    const line = styleLine(style, distance, to.ring?.slug ?? null, proposal.placedStyleBeads, data);
    if (line !== null) styleRows.push({ label: "Style", text: line });
  }
  for (const note of proposal.notes) styleRows.push({ label: "Note", text: note });
  if (style !== "any") {
    const stamina: [string, string | null][] = [["Main", to.weapons.main?.slug ?? null], ["Backup", to.weapons.backup?.slug ?? null]];
    for (const [role, slug] of stamina) {
      const text = slug === null ? null : staminaLine(slug, proposal.placedStyleBeads, data);
      if (text !== null) styleRows.push({ label: `${role} stamina`, text });
    }
  }

  const rows: ProposalRow[] = [];
  const mainName = weaponName(data, to.weapons.main?.slug ?? null);
  const backupName = weaponName(data, to.weapons.backup?.slug ?? null);

  if (distanceDiffers) {
    const before = current.scenario.distance === null ? "full-damage range" : formatMeters(current.scenario.distance);
    rows.push({ label: "Distance", text: `${before} \u2192 ${formatMeters(proposal.state.scenario.distance ?? Number.NaN)}` });
  }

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
      // A gain too small to show reads "under +0.1 %" (with formatDelta's non-breaking space); one that is not a number is left out.
      const averageText = formatDelta(p.average, mainAfter);
      const parts: string[] = [];
      if (Number.isFinite(p.average)) parts.push(`${averageText === DASH ? "under +0.1\u00A0%" : averageText} on average`);
      if (p.best) parts.push(`best: ${p.best.name} ${formatDelta(p.best.gain, mainAfter)}`);
      rows.push({ label: p.name, text: parts.length > 0 ? parts.join(" \u00B7 ") : DASH });
    }
  }

  // The items outside the math that the proposal keeps; the panel says so.
  const keptNames: string[] = [];
  for (const slot of GEAR_SLOTS) {
    const pick = from[slot];
    if (pick !== null && to[slot]?.slug === pick.slug && itemMathStatus(data, GEAR_KINDS[slot], pick.slug) === "not-in-math") {
      keptNames.push(gearName(data, slot, pick.slug));
    }
  }
  for (const slug of from.beads) {
    if (to.beads.includes(slug) && itemMathStatus(data, "bead", slug) === "not-in-math") keptNames.push(beadName(data, slug));
  }

  return {
    kind,
    title: backupName === null ? `Builder \u00B7 ${mainName ?? "empty"}` : `Builder \u00B7 ${mainName ?? "empty"} + ${backupName}`,
    mainBefore,
    mainAfter,
    summary: kind === "change" ? mainSummary(mainBefore, mainAfter, distanceDiffers ? proposal.state.scenario.distance : null) : null,
    styleRows,
    rows,
    kept: keptNames.length > 0 ? `Kept: ${keptNames.join(", ")} (not in math).` : null,
  };
}
