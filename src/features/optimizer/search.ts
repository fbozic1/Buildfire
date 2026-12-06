import { evaluateBuild, itemMathStatus } from "../../engine";
import type { BuildResult } from "../../engine";
import type { GameData, TormentModifierKey } from "../../data/schema";
import {
  toPlannerState, tormentKeys, tormentScore, type TormentBuild, type TormentPick, type TormentSettings,
} from "./model";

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

export type SearchPools = {
  mains: string[]; backups: string[]; demonics: string[]; beads: string[];
  lightSpells: string[]; heavySpells: string[]; relics: string[]; fetishes: string[]; rings: string[];
};
export type SearchOptions = { evaluate?: typeof evaluateBuild; pools?: SearchPools };

/** A gain must be larger than this; values closer than this are a tie. */
const EPSILON = 1e-9;
/** The most rounds of the local search. */
const LOCAL_ROUNDS = 10;
/** Partial builds kept at each step of the fill. */
const BEAM_WIDTH = 3;
/** The best single changes whose pairs the local search tries. */
const PAIR_CANDIDATES = 12;
/** The best single changes whose triples the local search tries. */
const TRIPLE_CANDIDATES = 8;
/** Builds a Torment search returns, each with a different Main. */
const TOP_BUILDS = 3;

const nameOrder = new Intl.Collator("en");

type GearSlot = "lightSpell" | "heavySpell" | "relic" | "fetish" | "ring";
type NameKind = "weapon" | "spell" | "magicalItem" | "bead";
/** The gear slots in their tie order; the rosary slots come after them. */
const GEAR_SLOTS: readonly GearSlot[] = ["lightSpell", "heavySpell", "relic", "fetish", "ring"];
const GEAR_POOLS = {
  lightSpell: "lightSpells", heavySpell: "heavySpells", relic: "relics", fetish: "fetishes", ring: "rings",
} as const satisfies Record<GearSlot, keyof SearchPools>;
const GEAR_KINDS = {
  lightSpell: "spell", heavySpell: "spell", relic: "magicalItem", fetish: "magicalItem", ring: "magicalItem",
} as const satisfies Record<GearSlot, NameKind>;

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

type Context = {
  settings: TormentSettings;
  data: GameData;
  evaluate: typeof evaluateBuild;
  pools: SearchPools;
  keys: ReadonlySet<TormentModifierKey>;
  /** The locked beads, without repeats; they take the first rosary slots. */
  locked: string[];
  /** Rosary slots left for the search after the locked beads. */
  freeSlots: number;
  nameOf: (kind: NameKind, slug: string) => string;
};

function contextFor(settings: TormentSettings, data: GameData, options: SearchOptions): Context {
  const locked = [...new Set(settings.lockedBeads)];
  // The rosary holds as many beads as the Torment's Gnosis gives slots, as in the engine; the Main does not matter.
  const { gnosis } = toPlannerState(emptyPick(""), settings, data).build;
  const slots = data.gnosis.find((g) => g.level === gnosis)?.rosarySlots ?? 1;
  const byKind = (items: readonly { slug: string; name: string }[]) => new Map(items.map((i) => [i.slug, i.name]));
  const names: Record<NameKind, Map<string, string>> = {
    weapon: byKind(data.weapons), spell: byKind(data.spells), magicalItem: byKind(data.magicalItems), bead: byKind(data.beads),
  };
  return {
    settings, data,
    evaluate: options.evaluate ?? evaluateBuild,
    pools: options.pools ?? defaultPools(data),
    keys: tormentKeys(settings, data),
    locked,
    freeSlots: Math.max(0, slots - locked.length),
    nameOf: (kind, slug) => names[kind].get(slug) ?? slug,
  };
}

function emptyPick(main: string): TormentPick {
  return {
    main, backup: null, demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null, beads: [],
  };
}

type Scored = { pick: TormentPick; score: number; assumptions: number; result: BuildResult };

function scorePick(ctx: Context, pick: TormentPick): Scored {
  const { build, scenario } = toPlannerState(pick, ctx.settings, ctx.data);
  const result = ctx.evaluate(build, scenario, ctx.data);
  return { pick, score: tormentScore(result, ctx.keys), assumptions: result.assumptionsUsed.length, result };
}

/** What decides between two choices: the higher value, then fewer assumptions, then the names, then the positions. */
type Rank = { value: number; assumptions: number; names: readonly string[]; orders: readonly number[] };

/** Negative when `a` comes first. Values closer than EPSILON are a tie, ordered as ruling R-P4 says. */
function compareRanks(a: Rank, b: Rank): number {
  if (Math.abs(a.value - b.value) > EPSILON) return b.value - a.value;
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

// One Main's search.

/** The search's own choices for one Main: the gear, and the beads besides the locked ones, in name order. */
type Draft = { gear: Record<GearSlot, string | null>; beads: string[] };
type Evaluated = Scored & { draft: Draft };

/** One change of a draft: a gear slot to an item or to empty, or a bead in place of another (`out`) or into a free slot. */
type Change = { kind: "gear"; slot: GearSlot; slug: string | null } | { kind: "bead"; out: string | null; bead: string };
/**
 * Changes made together, with their tie keys in position order: the incoming items' names ("" for an emptied slot)
 * and the positions (the gear slots, then the rosary slots by index).
 */
type Move = { changes: Change[]; names: string[]; orders: number[] };

/**
 * Scores drafts for one Main. Each distinct draft runs the engine once and always gets the same object back, so the
 * search can compare drafts by identity.
 */
type Scorer = (draft: Draft) => Evaluated;

function scorerFor(ctx: Context, main: string): Scorer {
  const known = new Map<string, Evaluated>();
  return (draft) => {
    const key = `${GEAR_SLOTS.map((slot) => draft.gear[slot] ?? "").join("|")}|${draft.beads.join(",")}`;
    let evaluated = known.get(key);
    if (!evaluated) {
      const pick: TormentPick = { ...emptyPick(main), ...draft.gear, beads: [...ctx.locked, ...draft.beads] };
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
 * Every single change: each gear slot to each other candidate of its pool (or to empty when filled), each of the
 * search's beads to each bead not yet in the build, and each bead not yet in into the next free rosary slot.
 */
function singleMoves(ctx: Context, draft: Draft): Move[] {
  const moves: Move[] = [];
  GEAR_SLOTS.forEach((slot, order) => {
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
  return { evaluated, rank: { value: evaluated.score, assumptions: evaluated.assumptions, names: move.names, orders: move.orders } };
}

/** The best of the tried moves that raises the score by more than EPSILON; null when none does. */
function bestGain(from: Evaluated, tried: readonly Tried[]): Evaluated | null {
  return first(tried.filter((t) => t.evaluated.score - from.score > EPSILON))?.evaluated ?? null;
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
        if (tried.evaluated.score - parent.score <= EPSILON) continue;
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
  const rank = (n: Evaluated): Rank => ({ value: n.score, assumptions: n.assumptions, names: [], orders: [] });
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

/**
 * Decision 7 for one Main (Backup and Demonic empty, as Decision 7.4 says): the Main alone with the locked beads,
 * filled, then improved; the best of the plain greedy line and the beam's complete builds.
 */
function searchMain(ctx: Context, main: string): Evaluated {
  const score = scorerFor(ctx, main);
  const start = score({ gear: { lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null }, beads: [] });
  const filled = [greedyFill(ctx, score, start), ...beamFill(ctx, score, start)];
  const distinct = filled.filter((evaluated, i) => filled.indexOf(evaluated) === i);
  const best = bestFirst(distinct.map((evaluated) => localSearch(ctx, score, evaluated)))[0];
  return best ?? start;
}

// The Torment search.

/**
 * The candidate whose build has the highest `metric` (non-finite counts as 0), ties by fewer assumptions, then the
 * weapon's name; null without candidates.
 */
function bestWeapon(
  ctx: Context, candidates: readonly string[], build: (slug: string) => TormentPick, metric: (r: BuildResult) => number | undefined,
): Scored | null {
  return first(candidates.map((slug, order) => {
    const scored = scorePick(ctx, build(slug));
    const value = metric(scored.result) ?? 0;
    const rank: Rank = {
      value: Number.isFinite(value) ? value : 0, assumptions: scored.assumptions, names: [ctx.nameOf("weapon", slug)], orders: [order],
    };
    return { scored, rank };
  }))?.scored ?? null;
}

/** Decision 8: the best Backup by its sustained DPS (on the other target), then the best Demonic by damage per load. */
function withWeapons(ctx: Context, found: Scored): Scored {
  const main = found.pick.main;
  const backups = ctx.pools.backups.filter((slug) => slug !== main);
  const withBackup = bestWeapon(ctx, backups, (backup) => ({ ...found.pick, backup }), (r) => r.backup?.sustainedDps) ?? found;
  return bestWeapon(ctx, ctx.pools.demonics, (demonic) => ({ ...withBackup.pick, demonic }), (r) => r.demonic?.ammoEconomy)
    ?? withBackup;
}

/** The best build for one Main (Backup and Demonic empty), scored Main only. */
export function bestPickFor(main: string, settings: TormentSettings, data: GameData, options: SearchOptions = {}): TormentBuild {
  const { pick, score } = searchMain(contextFor(settings, data, options), main);
  return { pick, score };
}

/** Up to three builds with different Mains, best first, each with the best Backup and Demonic weapon. */
export function searchTorment(settings: TormentSettings, data: GameData, options: SearchOptions = {}): TormentBuild[] {
  const ctx = contextFor(settings, data, options);
  const rankOf = (scored: Scored, order: number): Rank => ({
    value: scored.score, assumptions: scored.assumptions, names: [ctx.nameOf("weapon", scored.pick.main)], orders: [order],
  });
  const byRank = (a: { rank: Rank }, b: { rank: Rank }) => compareRanks(a.rank, b.rank);
  const ranked = [...new Set(ctx.pools.mains)].map((main, order) => {
    const scored: Scored = searchMain(ctx, main);
    return { order, scored, rank: rankOf(scored, order) };
  }).sort(byRank);
  // The whole build's score is the one returned, so the order is checked again on it.
  const complete = ranked.slice(0, TOP_BUILDS).map(({ order, scored }) => {
    const whole = withWeapons(ctx, scored);
    return { scored: whole, rank: rankOf(whole, order) };
  }).sort(byRank);
  return complete.map(({ scored: { pick, score } }) => ({ pick, score }));
}
