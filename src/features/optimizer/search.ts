import { evaluateBuild, itemMathStatus } from "../../engine";
import type { BuildResult } from "../../engine";
import type { GameData } from "../../data/schema";
import type { PlannerState } from "../planner/state";
import {
  toPlannerState, tormentKeys, tormentScore, type TormentBuild, type TormentPick, type TormentSettings,
} from "./model";
import { DASH_RINGS, DASH_STAMINA_BEAD, backupAllowed, mainAllowed, unwieldyBead, type TormentStyle } from "./styles";

// The Torment build search (plan Decisions 5–8): for every standard weapon as Main, the items that raise the Torment
// score most; the three best Mains then get the best Backup and Demonic weapon. Every number comes from the engine,
// through toPlannerState, so attributes follow the beads.
//
// Decision 7 (a greedy fill, then one-for-one swaps) gets stuck where items only pay off together, such as a light
// and a heavy spell whose statuses combine, or two beads that share an attribute requirement: on the full pools it
// fell up to 7% short of a brute-force optimum. As the plan allows, the search is wider:
// - the fill keeps the BEAM_WIDTH best partial builds at each step, besides the plain greedy line;
// - the local search also fills and clears gear slots and fills free rosary slots, and once no single change gains,
//   it tries pairs of the PAIR_CANDIDATES best single changes, then triples of the TRIPLE_CANDIDATES best.
//
// The search itself is general (phase 4b plan decision 1): a SearchSpec says how a pick becomes a planner state, how
// the engine's result is scored and what the search may change. The Torment search is one such spec, the Witch Vault
// search (src/features/vaults/search.ts) another.

export type SearchPools = {
  mains: string[]; backups: string[]; demonics: string[]; beads: string[];
  lightSpells: string[]; heavySpells: string[]; relics: string[]; fetishes: string[]; rings: string[];
};
export type SearchOptions = { evaluate?: typeof evaluateBuild; pools?: SearchPools };

export type SearchGearSlot = "lightSpell" | "heavySpell" | "relic" | "fetish" | "ring";
export type SearchSpec = {
  data: GameData;
  evaluate: typeof evaluateBuild;
  pools: SearchPools;
  /** The planner state the engine scores for a pick. */
  stateOf: (pick: TormentPick) => PlannerState;
  /** The value to maximise, then the tie values, compared in order with EPSILON; non-finite counts as 0. */
  scoreOf: (result: BuildResult) => readonly number[];
  /** Beads that always stay, first in the rosary, without repeats. */
  locked: readonly string[];
  /** All rosary slots, the locked beads' included. */
  rosarySlots: number;
  /** The gear slots the search may change; the others keep the base pick's item. */
  gearSlots: readonly SearchGearSlot[];
};
export type Found = { pick: TormentPick; score: readonly number[]; assumptions: number };

/** A gain must be larger than this; values closer than this are a tie. */
export const EPSILON = 1e-9;
/** The most rounds of the local search. */
const LOCAL_ROUNDS = 10;
/** Partial builds kept at each step of the fill. */
const BEAM_WIDTH = 3;
/** The best single changes whose pairs the local search tries. */
const PAIR_CANDIDATES = 12;
/** The best single changes whose triples the local search tries. */
const TRIPLE_CANDIDATES = 8;
/** Builds searchBuilds returns, each with a different Main. */
const TOP_BUILDS = 3;

const nameOrder = new Intl.Collator("en");

type NameKind = "weapon" | "spell" | "magicalItem" | "bead";
/** The gear slots in their tie order; the rosary slots come after them. */
export const GEAR_SLOTS: readonly SearchGearSlot[] = ["lightSpell", "heavySpell", "relic", "fetish", "ring"];
const GEAR_POOLS = {
  lightSpell: "lightSpells", heavySpell: "heavySpells", relic: "relics", fetish: "fetishes", ring: "rings",
} as const satisfies Record<SearchGearSlot, keyof SearchPools>;
/** The kind of item each gear slot holds. */
export const GEAR_KINDS = {
  lightSpell: "spell", heavySpell: "spell", relic: "magicalItem", fetish: "magicalItem", ring: "magicalItem",
} as const satisfies Record<SearchGearSlot, NameKind>;

/** The candidates the search may pick: every weapon for its slot, and the beads, spells and items in the math. */
export function defaultPools(data: GameData): SearchPools {
  const inMath = (kind: "bead" | "spell" | "magicalItem", slug: string) => itemMathStatus(data, kind, slug) !== "not-in-math";
  const standard = data.weapons.filter((w) => w.range !== "Demonic").map((w) => w.slug);
  const spells = (kind: "Light" | "Heavy") =>
    data.spells.filter((s) => s.kind === kind && inMath("spell", s.slug)).map((s) => s.slug);
  const items = (kind: "Relic" | "Fetish" | "Ring") =>
    data.magicalItems.filter((m) => m.kind === kind && inMath("magicalItem", m.slug)).map((m) => m.slug);
  return {
    mains: standard,
    backups: [...standard],
    demonics: data.weapons.filter((w) => w.range === "Demonic").map((w) => w.slug),
    beads: data.beads.filter((b) => inMath("bead", b.slug)).map((b) => b.slug),
    lightSpells: spells("Light"),
    heavySpells: spells("Heavy"),
    relics: items("Relic"),
    fetishes: items("Fetish"),
    rings: items("Ring"),
  };
}

/** A spec with the values the search derives from it. */
type Context = SearchSpec & {
  /** Rosary slots left for the search after the locked beads. */
  freeSlots: number;
  nameOf: (kind: NameKind, slug: string) => string;
};

function contextOf(spec: SearchSpec): Context {
  return { ...spec, freeSlots: Math.max(0, spec.rosarySlots - spec.locked.length), nameOf: namesIn(spec.data) };
}

/** A slug's name in the data; the slug itself when the data has none. */
function namesIn(data: GameData): (kind: NameKind, slug: string) => string {
  const byKind = (items: readonly { slug: string; name: string }[]) => new Map(items.map((i) => [i.slug, i.name]));
  const names: Record<NameKind, Map<string, string>> = {
    weapon: byKind(data.weapons), spell: byKind(data.spells), magicalItem: byKind(data.magicalItems), bead: byKind(data.beads),
  };
  return (kind, slug) => names[kind].get(slug) ?? slug;
}

function emptyPick(main: string): TormentPick {
  return {
    main, backup: null, demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null, beads: [],
  };
}

type Scored = Found & { result: BuildResult };

/** The value, or 0 for a non-finite one. */
export function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

/** The engine's result for a pick, through the spec's state, and the spec's values for it, a non-finite one as 0. */
function scorePick(ctx: Context, pick: TormentPick): Scored {
  const { build, scenario } = ctx.stateOf(pick);
  const result = ctx.evaluate(build, scenario, ctx.data);
  return { pick, score: ctx.scoreOf(result).map(finiteOrZero), assumptions: result.assumptionsUsed.length, result };
}

/** What decides between two choices: the higher values, then fewer assumptions, then the names, then the positions. */
type Rank = { values: readonly number[]; assumptions: number; names: readonly string[]; orders: readonly number[] };

/**
 * `b`'s value minus `a`'s at the first place where they differ by more than EPSILON, so positive when `b` is higher;
 * 0 when every value is a tie. A value one of them lacks counts as 0.
 */
function compareValues(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const difference = (b[i] ?? 0) - (a[i] ?? 0);
    if (Math.abs(difference) > EPSILON) return difference;
  }
  return 0;
}

/** Whether `to` scores better than `from`: the first value that differs by more than EPSILON is higher. */
export function gains(from: readonly number[], to: readonly number[]): boolean {
  return compareValues(from, to) > 0;
}

/** Negative when `a` comes first. Values closer than EPSILON are a tie, ordered as ruling R-P4 says. */
function compareRanks(a: Rank, b: Rank): number {
  const byValue = compareValues(a.values, b.values);
  if (byValue !== 0) return byValue;
  if (a.assumptions !== b.assumptions) return a.assumptions - b.assumptions;
  for (let i = 0; i < Math.max(a.names.length, b.names.length); i += 1) {
    const byName = nameOrder.compare(a.names[i] ?? "", b.names[i] ?? "");
    if (byName !== 0) return byName;
  }
  for (let i = 0; i < Math.max(a.orders.length, b.orders.length); i += 1) {
    const byOrder = (a.orders[i] ?? -1) - (b.orders[i] ?? -1);
    if (byOrder !== 0) return byOrder;
  }
  return 0;
}

/** The first of the candidates by rank; null for none. */
function first<T extends { rank: Rank }>(candidates: Iterable<T>): T | null {
  let best: T | null = null;
  for (const c of candidates) if (best === null || compareRanks(c.rank, best.rank) < 0) best = c;
  return best;
}

// The search for one base pick: its weapons, and its items in the gear slots the spec leaves out.

/**
 * The search's own choices: the gear (the base's items in the slots the spec leaves out), and the beads besides the
 * locked ones, in name order.
 */
type Draft = { gear: Record<SearchGearSlot, string | null>; beads: string[] };
type Evaluated = Scored & { draft: Draft };

/** One change of a draft: a gear slot to an item or to empty, or a bead in place of another (`out`) or into a free slot. */
type Change =
  | { kind: "gear"; slot: SearchGearSlot; slug: string | null }
  | { kind: "bead"; out: string | null; bead: string };
/**
 * Changes made together, with their tie keys in position order: the incoming items' names ("" for an emptied slot)
 * and the positions (the gear slots, then the rosary slots by index).
 */
type Move = { changes: Change[]; names: string[]; orders: number[] };

/**
 * Scores drafts for one base pick. Each distinct draft runs the engine once and always gets the same object back, so
 * the search can compare drafts by identity.
 */
type Scorer = (draft: Draft) => Evaluated;

function scorerFor(ctx: Context, base: TormentPick): Scorer {
  const known = new Map<string, Evaluated>();
  return (draft) => {
    const key = `${GEAR_SLOTS.map((slot) => draft.gear[slot] ?? "").join("|")}|${draft.beads.join(",")}`;
    let evaluated = known.get(key);
    if (!evaluated) {
      const pick: TormentPick = { ...base, ...draft.gear, beads: [...ctx.locked, ...draft.beads] };
      evaluated = { ...scorePick(ctx, pick), draft };
      known.set(key, evaluated);
    }
    return evaluated;
  };
}

/**
 * Puts the search's beads in name order, in place. One order per set keeps one draft per build, so a score is always
 * that of the very pick returned.
 */
function sortBeads(ctx: Context, beads: string[]): string[] {
  return beads.sort((a, b) => nameOrder.compare(ctx.nameOf("bead", a), ctx.nameOf("bead", b)) || (a < b ? -1 : a > b ? 1 : 0));
}

function applyMove(ctx: Context, draft: Draft, move: Move): Draft {
  const gear = { ...draft.gear };
  let beads = [...draft.beads];
  for (const change of move.changes) {
    if (change.kind === "gear") gear[change.slot] = change.slug;
    else if (change.out === null) beads.push(change.bead);
    else beads = beads.map((b) => (b === change.out ? change.bead : b));
  }
  return { gear, beads: sortBeads(ctx, beads) };
}

/**
 * Every single change: each of the spec's gear slots to each other candidate of its pool (or to empty when filled),
 * each of the search's beads to each bead not yet in the build, and each bead not yet in into the next free rosary
 * slot. A gear slot's position is its index among all five gear slots, whichever the spec leaves out.
 */
function singleMoves(ctx: Context, draft: Draft): Move[] {
  const moves: Move[] = [];
  GEAR_SLOTS.forEach((slot, order) => {
    if (!ctx.gearSlots.includes(slot)) return;
    const current = draft.gear[slot];
    for (const slug of ctx.pools[GEAR_POOLS[slot]]) {
      if (slug !== current) {
        moves.push({ changes: [{ kind: "gear", slot, slug }], names: [ctx.nameOf(GEAR_KINDS[slot], slug)], orders: [order] });
      }
    }
    if (current !== null) moves.push({ changes: [{ kind: "gear", slot, slug: null }], names: [""], orders: [order] });
  });
  const taken = new Set([...ctx.locked, ...draft.beads]);
  const fresh = ctx.pools.beads.filter((slug) => !taken.has(slug));
  const beadMove = (out: string | null, index: number, bead: string): Move => ({
    changes: [{ kind: "bead", out, bead }], names: [ctx.nameOf("bead", bead)], orders: [GEAR_SLOTS.length + index],
  });
  draft.beads.forEach((out, index) => {
    for (const bead of fresh) moves.push(beadMove(out, index, bead));
  });
  if (draft.beads.length < ctx.freeSlots) for (const bead of fresh) moves.push(beadMove(null, draft.beads.length, bead));
  return moves;
}

/** The fill's moves (Decision 7.2): an item into an empty gear slot, or a bead into the next free rosary slot. */
function additions(ctx: Context, draft: Draft): Move[] {
  return singleMoves(ctx, draft).filter((move) =>
    move.changes.every((c) => (c.kind === "gear" ? draft.gear[c.slot] === null : c.out === null)));
}

/** Single moves that can be made together: different positions, and different incoming beads. */
function combine(moves: readonly Move[]): Move | null {
  const positions = new Set<string>();
  const beads = new Set<string>();
  for (const { changes } of moves) {
    for (const change of changes) {
      const position = change.kind === "gear" ? change.slot : `bead:${change.out ?? ""}`;
      if (positions.has(position)) return null;
      positions.add(position);
      if (change.kind === "bead") {
        if (beads.has(change.bead)) return null;
        beads.add(change.bead);
      }
    }
  }
  const sorted = [...moves].sort((a, b) => (a.orders[0] ?? 0) - (b.orders[0] ?? 0));
  return { changes: sorted.flatMap((m) => m.changes), names: sorted.flatMap((m) => m.names), orders: sorted.flatMap((m) => m.orders) };
}

/** Every combination of `size` of the moves, in order. */
function combinations<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]];
  return items.flatMap((item, i) => combinations(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]));
}

type Tried = { evaluated: Evaluated; rank: Rank };

function tryMove(ctx: Context, score: Scorer, draft: Draft, move: Move): Tried {
  const evaluated = score(applyMove(ctx, draft, move));
  const { names, orders } = move;
  return { evaluated, rank: { values: evaluated.score, assumptions: evaluated.assumptions, names, orders } };
}

/** The best of the tried moves that scores better than `from` (see gains); null when none does. */
function bestGain(from: Evaluated, tried: readonly Tried[]): Evaluated | null {
  return first(tried.filter((t) => gains(from.score, t.evaluated.score)))?.evaluated ?? null;
}

/** Decision 7.2: the plain greedy fill, the best addition at each step while one gains. */
function greedyFill(ctx: Context, score: Scorer, start: Evaluated): Evaluated {
  let current = start;
  for (;;) {
    const next = bestGain(current, additions(ctx, current.draft).map((move) => tryMove(ctx, score, current.draft, move)));
    if (!next) return current;
    current = next;
  }
}

/**
 * The widened fill: the BEAM_WIDTH best partial builds at each step, each grown by every addition that gains. A build
 * that no addition improves is complete; the BEAM_WIDTH best complete builds are returned, best first.
 */
function beamFill(ctx: Context, score: Scorer, start: Evaluated): Evaluated[] {
  let beam: Evaluated[] = [start];
  const complete: Evaluated[] = [];
  while (beam.length > 0) {
    // By identity: a child two parents reach is one entry, with the better of its two moves' tie keys.
    const children = new Map<Evaluated, Tried>();
    for (const parent of beam) {
      let grown = false;
      for (const move of additions(ctx, parent.draft)) {
        const tried = tryMove(ctx, score, parent.draft, move);
        if (!gains(parent.score, tried.evaluated.score)) continue;
        grown = true;
        const seen = children.get(tried.evaluated);
        if (!seen || compareRanks(tried.rank, seen.rank) < 0) children.set(tried.evaluated, tried);
      }
      if (!grown) complete.push(parent);
    }
    beam = [...children.values()].sort((a, b) => compareRanks(a.rank, b.rank)).slice(0, BEAM_WIDTH).map((t) => t.evaluated);
  }
  return bestFirst(complete).slice(0, BEAM_WIDTH);
}

/** Complete builds by score, then fewer assumptions; equal ones keep their order. */
function bestFirst(builds: readonly Evaluated[]): Evaluated[] {
  const rank = (n: Evaluated): Rank => ({ values: n.score, assumptions: n.assumptions, names: [], orders: [] });
  return [...builds].sort((a, b) => compareRanks(rank(a), rank(b)));
}

/**
 * Decision 7.3, widened: in each round the best single change that gains; when none does, the best pair of the
 * PAIR_CANDIDATES best single changes, then the best triple of the TRIPLE_CANDIDATES best.
 */
function localSearch(ctx: Context, score: Scorer, start: Evaluated): Evaluated {
  let current = start;
  for (let round = 0; round < LOCAL_ROUNDS; round += 1) {
    const { draft } = current;
    const singles = singleMoves(ctx, draft).map((move) => ({ move, ...tryMove(ctx, score, draft, move) }));
    let next = bestGain(current, singles);
    if (!next) {
      const ranked = [...singles].sort((a, b) => compareRanks(a.rank, b.rank)).map((s) => s.move);
      const together = (size: number, count: number) => combinations(ranked.slice(0, count), size)
        .flatMap((moves) => {
          const move = combine(moves);
          return move ? [tryMove(ctx, score, draft, move)] : [];
        });
      next = bestGain(current, together(2, PAIR_CANDIDATES)) ?? bestGain(current, together(3, TRIPLE_CANDIDATES));
    }
    if (!next) break;
    current = next;
  }
  return current;
}

/** A draft's gear: `from`'s items in the spec's gear slots (empty without `from`), the base's items in the others. */
function draftGear(ctx: Context, base: TormentPick, from: TormentPick | null): Draft["gear"] {
  const item = (slot: SearchGearSlot) => (ctx.gearSlots.includes(slot) ? (from?.[slot] ?? null) : base[slot]);
  return {
    lightSpell: item("lightSpell"), heavySpell: item("heavySpell"),
    relic: item("relic"), fetish: item("fetish"), ring: item("ring"),
  };
}

/**
 * `start` as a draft: its items in the spec's gear slots, even those the pools lack, and its beads besides the locked
 * ones, in its order, as many as the free rosary slots hold (a repeated bead once).
 */
function startDraft(ctx: Context, base: TormentPick, start: TormentPick): Draft {
  const locked = new Set(ctx.locked);
  const beads = [...new Set(start.beads)].filter((bead) => !locked.has(bead)).slice(0, ctx.freeSlots);
  return { gear: draftGear(ctx, base, start), beads: sortBeads(ctx, beads) };
}

/** The pick, its values and its assumptions, without the engine's result. */
function toFound({ pick, score, assumptions }: Found): Found {
  return { pick, score, assumptions };
}

/**
 * The best pick for `base`'s weapons: the greedy and the beam fill from `base` with the search's gear slots and
 * beads empty, each improved by the local search, and the local search from `start` when given; the best by score,
 * then fewer assumptions.
 */
export function searchPick(spec: SearchSpec, base: TormentPick, start?: TormentPick): Found {
  const ctx = contextOf(spec);
  const score = scorerFor(ctx, base);
  const empty = score({ gear: draftGear(ctx, base, null), beads: [] });
  const fills = [greedyFill(ctx, score, empty), ...beamFill(ctx, score, empty)];
  const origins = start ? [...fills, score(startDraft(ctx, base, start))] : fills;
  const distinct = origins.filter((evaluated, i) => origins.indexOf(evaluated) === i);
  return toFound(bestFirst(distinct.map((evaluated) => localSearch(ctx, score, evaluated)))[0] ?? empty);
}

/** The candidate whose pick has the highest `metric` (non-finite counts as 0), then fewer assumptions, then name. */
export function bestWeapon(
  spec: SearchSpec, candidates: readonly string[], pickOf: (slug: string) => TormentPick,
  metric: (r: BuildResult) => number | undefined,
): Found | null {
  const ctx = contextOf(spec);
  const best = first(candidates.map((slug, order) => {
    const scored = scorePick(ctx, pickOf(slug));
    const rank: Rank = {
      values: [finiteOrZero(metric(scored.result) ?? 0)], assumptions: scored.assumptions,
      names: [ctx.nameOf("weapon", slug)], orders: [order],
    };
    return { scored, rank };
  }));
  return best ? toFound(best.scored) : null;
}

// The style's rules and the search for three Mains, shared by the Torment and the Witch Vault searches.

/**
 * The style's rules for a search: the Mains that suit it, and for Hit and run the dash rings and the Dash Stamina Bead
 * to lock.
 */
export function styleRules(style: TormentStyle, base: SearchPools, data: GameData): { pools: SearchPools; locked: string[] } {
  const hitAndRun = style === "hitAndRun";
  return {
    pools: {
      ...base,
      mains: base.mains.filter((slug) => mainAllowed(style, slug, data)),
      rings: hitAndRun ? [...DASH_RINGS] : base.rings,
    },
    locked: hitAndRun ? [DASH_STAMINA_BEAD] : [],
  };
}

/** A build: the pick and the spec's first value, its only one in the Torment and the Witch Vault specs. */
function tormentBuild({ pick, score }: Found): TormentBuild {
  return { pick, score: score[0] ?? 0 };
}

/**
 * `found`, with a ring from `rings`: its own when it has one of them, else the one that scores most with the rest of
 * the build (then fewer assumptions, then name).
 */
export function withRingFrom(spec: SearchSpec, found: Found, rings: readonly string[]): Found {
  if (found.pick.ring !== null && rings.includes(found.pick.ring)) return found;
  const ctx = contextOf(spec);
  const best = first(rings.map((ring, order) => {
    const scored = scorePick(ctx, { ...found.pick, ring });
    return { scored, rank: { values: scored.score, assumptions: scored.assumptions, names: [ctx.nameOf("magicalItem", ring)], orders: [order] } };
  }));
  return best ? toFound(best.scored) : found;
}

/**
 * The best build for one Main in the spec: the Main's own unwieldy bead locked first, a Hit and run build with a ring
 * from the spec's rings, which styleRules made the dash rings (none when the pool has none).
 */
function searchMain(spec: SearchSpec, style: TormentStyle, main: string): Found {
  const bead = unwieldyBead(main, spec.data);
  const locked = bead ? [...new Set([bead, ...spec.locked])] : spec.locked;
  const found = searchPick({ ...spec, locked }, emptyPick(main));
  return style === "hitAndRun" ? withRingFrom({ ...spec, locked }, found, spec.pools.rings) : found;
}

/** Decision 8: the best Backup by its sustained DPS (on the other target), then the best Demonic by damage per load. A Backup with a stamina cost needs its bead in the build. */
function withWeapons(spec: SearchSpec, found: Found): Found {
  const main = found.pick.main;
  const backups = spec.pools.backups.filter((slug) => slug !== main && backupAllowed(slug, found.pick.beads, spec.data));
  const withBackup = bestWeapon(spec, backups, (backup) => ({ ...found.pick, backup }), (r) => r.backup?.sustainedDps) ?? found;
  return bestWeapon(spec, spec.pools.demonics, (demonic) => ({ ...withBackup.pick, demonic }), (r) => r.demonic?.ammoEconomy)
    ?? withBackup;
}

/**
 * Up to three builds with different Mains in the spec, best first, each with the best Backup and Demonic weapon. The
 * spec already holds the style's rules (styleRules); `style` adds the Hit and run dash ring.
 */
export function searchBuilds(spec: SearchSpec, style: TormentStyle): TormentBuild[] {
  const nameOf = namesIn(spec.data);
  const rankOf = (found: Found, order: number): Rank => ({
    values: found.score, assumptions: found.assumptions, names: [nameOf("weapon", found.pick.main)], orders: [order],
  });
  const byRank = (a: { rank: Rank }, b: { rank: Rank }) => compareRanks(a.rank, b.rank);
  const ranked = [...new Set(spec.pools.mains)].map((main, order) => {
    const found = searchMain(spec, style, main);
    return { order, found, rank: rankOf(found, order) };
  }).sort(byRank);
  // The whole build's score is the one returned, so the order is checked again on it.
  const complete = ranked.slice(0, TOP_BUILDS).map(({ order, found }) => {
    const whole = withWeapons(spec, found);
    return { found: whole, rank: rankOf(whole, order) };
  }).sort(byRank);
  return complete.map(({ found }) => tormentBuild(found));
}

// The Torment search.

/**
 * The Torment search's spec: its state and score, its Gnosis's rosary, every gear slot, and the style's rules (see
 * styleRules), whose locked bead comes after the chosen beads.
 */
function tormentSpec(settings: TormentSettings, data: GameData, options: SearchOptions): SearchSpec {
  // The rosary holds as many beads as the Torment's Gnosis gives slots, as in the engine; the Main does not matter.
  const { gnosis } = toPlannerState(emptyPick(""), settings, data).build;
  const keys = tormentKeys(settings, data);
  const rules = styleRules(settings.style, options.pools ?? defaultPools(data), data);
  return {
    data,
    evaluate: options.evaluate ?? evaluateBuild,
    pools: rules.pools,
    stateOf: (pick) => toPlannerState(pick, settings, data),
    scoreOf: (result) => [tormentScore(result, keys)],
    locked: [...new Set([...settings.lockedBeads, ...rules.locked])],
    rosarySlots: data.gnosis.find((g) => g.level === gnosis)?.rosarySlots ?? 1,
    gearSlots: GEAR_SLOTS,
  };
}

/** The best build for one Main (Backup and Demonic empty), scored Main only. */
export function bestPickFor(main: string, settings: TormentSettings, data: GameData, options: SearchOptions = {}): TormentBuild {
  return tormentBuild(searchMain(tormentSpec(settings, data, options), settings.style, main));
}

/** Up to three builds with different Mains, best first, each with the best Backup and Demonic weapon. */
export function searchTorment(settings: TormentSettings, data: GameData, options: SearchOptions = {}): TormentBuild[] {
  return searchBuilds(tormentSpec(settings, data, options), settings.style);
}
