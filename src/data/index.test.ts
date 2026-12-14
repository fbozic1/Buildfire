import { describe, expect, it } from "vitest";
import { z } from "zod";
import { gameData, versionChanges } from "./index";
import {
  AssumptionSchema, COLLECTION_KEYS, EffectEntrySchema, TormentModifierSchema, VersionChangeSchema, type EffectEntry,
} from "./schema";
import { CURRENT_GAME_VERSION } from "./version";

describe("gameData", () => {
  it("is the data of the current game version", () => expect(gameData.meta.gameVersion).toBe(CURRENT_GAME_VERSION));
  it("matches meta counts", () => {
    for (const key of COLLECTION_KEYS) expect(gameData[key].length, key).toBe(gameData.meta.counts[key]);
  });
  it("has unique slugs per collection", () => {
    for (const key of COLLECTION_KEYS) {
      const slugs = gameData[key].map((i) => i.slug);
      expect(new Set(slugs).size, key).toBe(slugs.length);
    }
  });
  it("has Gnosis 0..VII with sane slot counts", () => {
    const g = gameData.gnosis;
    expect(g.map((l) => l.level)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(g[0]!.rosarySlots).toBe(1);
    g.slice(1).forEach((l, i) => expect(l.rosarySlots).toBeGreaterThanOrEqual(g[i]!.rosarySlots));
    expect(g.map((l) => l.prophecySlots)).toEqual([0, 0, 0, 0, 3, 5, 7, 7]);
  });
  it("has all Torments with the right Gnosis and hooks", () => {
    const t = gameData.torments;
    expect(t.map((x) => x.id)).toEqual(["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "alpha"]);
    expect(t.map((x) => x.gnosis)).toEqual([5, 5, 5, 5, 5, 6, 7, 7, 5]);
    expect(t[3]!.modifiers).toContainEqual({ text: "Only Critical Hits inflict damage", hook: "in-math", key: "critOnly" });
    expect(t[8]).toMatchObject({ modifiers: [], randomModifierCount: 3 });
  });
  it("names the beads the wiki tips recommend, and every one exists", () => {
    const t = gameData.torments;
    const slugs = new Set(gameData.beads.map((b) => b.slug));
    for (const x of t) for (const b of x.tipBeads) expect(slugs.has(b), b).toBe(true);
    const tip = (id: string) => t.find((x) => x.id === id)?.tipBeads;
    expect(tip("iv")).toEqual(["ailment-immunity-bead"]);
    expect(tip("v")).toEqual(["ailment-immunity-bead"]);
    expect(tip("viii")).toEqual(["ailment-immunity-bead"]);
    expect(tip("vii")).toEqual(["ammo-preservation-bead", "ammo-reserves-bead-i"]);
    for (const id of ["i", "ii", "iii", "vi", "alpha"]) expect(tip(id), id).toEqual([]);
  });
  it("rejects in-math modifiers without a key", () =>
    expect(TormentModifierSchema.safeParse({ text: "x", hook: "in-math", key: null }).success).toBe(false));
  it("holds the stamina costs from the game files", () => {
    const expected: Record<string, [number, number, number]> = {
      oracle: [30, 5, 5], hailstorm: [30, 5, 5], basilisk: [10, 5, 10], judgment: [16, 0, 0],
      tribunal: [16, 0, 0], echo: [13, 0, 0], psychopomp: [10, 0, 0],
    };
    for (const w of gameData.game.weapons) {
      const [fire, min, max] = expected[w.slug] ?? [0, 0, 0];
      expect(w.tiers.find((t) => t.rarity === "Common")?.staminaFireCost, w.slug).toBe(fire);
      expect(w.staminaAimDrain, w.slug).toEqual({ min, max });
    }
  });
  it("gives each weapon the same stamina cost of firing in all its tiers, as the playstyles read only Common's", () => {
    for (const w of gameData.game.weapons) {
      expect(w.tiers.length, w.slug).toBeGreaterThan(0);
      for (const t of w.tiers) expect(t.staminaFireCost, `${w.slug} ${t.rarity}`).toBe(w.tiers[0]!.staminaFireCost);
    }
  });
});

describe("versionChanges", () => {
  it("is a list that passes the schema", () => {
    expect(Array.isArray(versionChanges)).toBe(true);
    expect(z.array(VersionChangeSchema).safeParse(versionChanges).success).toBe(true);
  });
  it("rejects a version that is not x.y.z and a changed item that is not a slug", () => {
    expect(VersionChangeSchema.safeParse({ version: "0.9", changed: [] }).success).toBe(false);
    expect(VersionChangeSchema.safeParse({ version: "0.9.7", changed: ["Midas"] }).success).toBe(false);
    expect(VersionChangeSchema.safeParse({ version: "0.9.7", changed: ["midas"] }).success).toBe(true);
  });
});

const SPEC_IDS = ["A-CRIT", "A-BLESSED", "A-STACK", "A-UPTO", "A-RES", "A-T-RANGE", "A-FALLOFF", "A-ROF", "A-RELOAD",
  "A-SHELL", "A-HANDLING", "A-T-POWER", "A-UPTIME", "A-STATUS-IND", "A-CROWD", "A-VARIANT", "A-GNOSIS-HP", "A-T-HEALTH",
  "A-T1-SCOPE", "A-ROSARY-SLOTS", "A-T-DMG", "A-POWERFUL"];

describe("assumption registry", () => {
  const byId = new Map(gameData.assumptions.map((a) => [a.id, a]));
  const v = (id: string) => byId.get(id)?.value;
  it("lists the stacking of Corrupted arcana as an assumption", () => {
    expect(byId.get("A-CORRUPT-STACK")).toMatchObject({ value: null, adjustable: false, status: "assumed" });
  });
  it("gives Dulled Witchcraft a three-quarter cut to spell status power", () => {
    const entry = gameData.effects.find((e) => e.kind === "arcanum" && e.slug === "dulled-witchcraft");
    expect(entry?.effects).toEqual([expect.objectContaining({ type: "spellStatusPower", value: -0.75 })]);
    expect(entry?.math).toBe("partial");
  });
  it("marks the assumptions the 0.9.6 in-game tests confirmed as measured", () => {
    const confirmed = { "A-CRIT": "G1", "A-BLESSED": "G4", "A-ATTR-INPUT": "G4", "A-FALLOFF": "G2", "A-ADS-RANGE": "G2",
      "A-ROF": "G16", "A-PELLETS": "G14", "A-MAXAMMO": "G22", "A-RELOAD": "T4", "A-DURATION": "T6", "A-RAMP": "T8", "A-HANDLING": "T10" };
    for (const [id, test] of Object.entries(confirmed)) {
      expect(byId.get(id)?.status, id).toBe("measured");
      expect(byId.get(id)?.rationale, id).toContain(test);
    }
  });
  it("notes the re-tests on the assumptions they did not confirm", () => {
    const noted = { "A-TIER-INDEX": "T3", "A-SHELL": "T5" };
    for (const [id, test] of Object.entries(noted)) {
      expect(byId.get(id)?.status, id).toBe("assumed");
      expect(byId.get(id)?.rationale, id).toContain(test);
      expect(byId.get(id)?.rationale, id).not.toContain("To be checked");
    }
    expect(byId.get("A-ROF")?.rationale).toContain("T3");
    expect(byId.get("A-HANDLING")?.rationale).not.toContain("faster than this rule");
  });
  it("has unique ids", () => expect(byId.size).toBe(gameData.assumptions.length));
  it("contains every assumption the spec names", () => {
    for (const id of SPEC_IDS) expect(byId.has(id), id).toBe(true);
  });
  it("has the planned defaults", () => {
    expect(["A-WEAKSPOT", "A-BLESSED", "A-CROWD", "A-T-RANGE", "A-T-DMG", "A-T-HEALTH", "A-T-POWER", "A-T1-SCOPE",
      "A-POWERFUL", "A-DECAY-TICK", "A-UPTIME-STUN"].map(v)).toEqual([0.4, null, 2, 0, 0.5, 2, 1, 1, null, 4, 0]);
    expect(byId.get("A-T-DMG")).toMatchObject({ display: "×1.5", status: "game-files", adjustable: true, range: [0, 1] });
    expect(byId.get("A-CRIT")).toMatchObject({
      value: null, status: "measured", display: "base × (1 + (weak spot − 1) × weapon factor)",
      source: "https://witchfire.wiki.gg/wiki/Game_Mechanics#Critical_Hit",
    });
    expect(byId.get("A-CRIT")?.rationale).toContain("G1");
    expect(byId.get("A-POWERFUL")?.display).toBe("Miniboss, Boss and Whispered types");
    expect(byId.get("A-WEAKSPOT")?.rationale).toContain("To be checked by in-game test G1.");
    expect(byId.get("A-DECAY-TICK")?.rationale).toContain("G10");
    expect(byId.get("A-DECAY-TICK")).toMatchObject({ display: "4 per second", status: "measured" });
    expect(byId.get("A-STACK")).toMatchObject({ display: "game stages; PostAdd bonuses multiply", status: "measured" });
    expect(byId.get("A-STACK")?.rationale).toContain("G5");
    expect(byId.get("A-T1-SCOPE")?.rationale).toContain("TormentAbility_10 reads the player's weapon damage categories and is granted to the player.");
    expect(byId.get("A-POWERFUL")).toMatchObject({ value: null, adjustable: false, display: "Miniboss, Boss and Whispered types" });
    expect(byId.get("A-VARIANT")).toMatchObject({ display: "×2 each, ×4 together", status: "measured" });
    expect(byId.get("A-RES")?.status).toBe("game-files");
    expect(["A-UPTIME-HIGH", "A-UPTIME-MEDIUM", "A-UPTIME-LOW", "A-UPTIME-RARE"].map(v)).toEqual([0.75, 0.5, 0.25, 0.1]);
    expect(byId.get("A-BLESSED")).toMatchObject({ value: null, adjustable: true, range: [0, 1], display: "from Faith and Arsenal" });
    expect(byId.get("A-ATTR-INPUT")).toMatchObject({ value: null, adjustable: false, status: "measured" });
    expect(byId.get("A-UPTO")?.status).toBe("game-files");
    for (const s of ["BURN", "FREEZE", "SHOCK", "DECAY"])
      expect(byId.get(`A-UPTIME-${s}`)).toMatchObject({ value: null, adjustable: true, range: [0, 1] });
  });
  it("describes distance, falloff and the Torment values from the game files", () => {
    expect(byId.get("A-FALLOFF")).toMatchObject({ value: null, adjustable: false, status: "measured", display: "linear drop to the weapon's floor" });
    for (const field of ["BaseRange", "FalloffRange", "FalloffValue", "G2"]) expect(byId.get("A-FALLOFF")?.rationale).toContain(field);
    expect(byId.get("A-ADS-RANGE")).toMatchObject({ value: null, adjustable: false, status: "measured" });
    for (const field of ["OpticsMultiplier", "G2"]) expect(byId.get("A-ADS-RANGE")?.rationale).toContain(field);
    expect(byId.get("A-T-RANGE")).toMatchObject({
      value: 0, display: "×0 (1 damage)", status: "measured",
      explanation: "Damage factor outside 18 m in Torment III and inside 18 m in Torment IV.",
    });
    for (const part of ["G6", "Torment IV", "1 damage"]) expect(byId.get("A-T-RANGE")?.rationale).toContain(part);
    expect(byId.get("A-T-HEALTH")).toMatchObject({ value: 2, display: "×2 more, ×0.5 less", status: "game-files", adjustable: true, range: [1, 3] });
    // Read from the game files now, so the wiki link goes.
    expect(byId.get("A-ROSARY-SLOTS")).toMatchObject({ status: "game-files", display: "1 · 2 · 3 · 4 · 4 · 5 · 5 · 5" });
    expect(byId.get("A-ROSARY-SLOTS")).not.toHaveProperty("source");
    for (const field of ["BeadSlotRequirements", "BPDimensionPlayerCharacter"]) expect(byId.get("A-ROSARY-SLOTS")?.rationale).toContain(field);
  });
  it("holds Hangfire's slug explosion numbers from the game files", () => {
    const v = gameData.game.values;
    expect(v["weapon.hangfire.explosionDamage"]?.value).toEqual([0, 30, 30, 30]);
    expect(v["weapon.hangfire.extraDamagePerTarget"]?.value).toEqual([0, 0, 0.25, 0.25]);
    const keys = (v["weapon.hangfire.slugCurve"]?.value as { keys: { time: number; value: number }[] }).keys;
    expect(keys.map((k) => k.time)).toEqual([0, 1, 2, 3, 4]);
    // slugFactor's half-step reading and the manifest's ignoreTangentWeights comment rely on straight segments here.
    expect(keys.slice(1).map((k) => (k as { interp?: string }).interp)).toEqual(["linear", "linear", "linear", "linear"]);
    [1, 1, 0.7, 0.5, 0.3].forEach((x, i) => expect(keys[i]?.value).toBeCloseTo(x));
  });
  it("lists Tempest's linear damage ramp with the numbers of the game files", () => {
    const ramp = (key: string) => gameData.game.values[`weapon.tempest.${key}`]?.value;
    expect(byId.get("A-RAMP")).toMatchObject({ value: null, adjustable: false, status: "measured" });
    expect(byId.get("A-RAMP")?.explanation).toContain(`from ×1 at the first shot to ×${ramp("rampMaxMultiplier")} after ${ramp("rampSeconds")} s of firing`);
    for (const field of ["Perk_RG", "DamageRampupMaxMultiplier", "DamageRampupDuration", "G15"]) expect(byId.get("A-RAMP")?.rationale).toContain(field);
  });
  it("claims no in-game check that has not happened and cites only what a reader can open", () => {
    for (const a of gameData.assumptions) {
      const text = `${a.explanation} ${a.rationale}`;
      if (a.status === "assumed") expect(text, a.id).not.toMatch(/confirm|verified|tested in game|(?<!to be )checked by/i);
      expect(text, a.id).not.toMatch(/report\.md|design spec|spec section/i);
    }
  });
  it("names the game file, field and in-game test of the weapon, attribute, resistance and duration rules", () => {
    const cited: Record<string, string[]> = {
      "A-TIER-INDEX": ["Archetypes", "AttribData", "RateOfFire", "G13"],
      "A-CLAMP": ["Archetypes", "ReloadTimeClamp", "G12", "G22"],
      "A-PELLETS": ["ShotgunsAttribData", "NumberOfPellets", "G14"],
      "A-MAXAMMO": ["Archetypes", "MaxAmmo", "G22"],
      "A-HANDLING": ["Archetypes", "WeaponHandlingStat_ReloadTimeModifier", "G4"],
      "A-ROF": ["Archetypes", "TimeBetweenShots", "G16"],
      "A-RELOAD": ["Archetypes", "AutoReloadDelay", "G21"],
      "A-SHELL": ["WeaponAnimations", "AbilityShotgunReload_C", "G3"],
      "A-KOSCHEI": ["Perk_AR_Bone", "PerkAbilityData", "G11"],
      "A-ATTR-INPUT": ["PlayerStatData", "StatCurve", "G4"],
      "A-RES": ["DefaultPureDamageType", "EnemyData", "AirResistance", "StatusResistance", "No in-game test"],
      "A-DURATION": ["BPDimensionElementalComponent", "BaseStatusDurations", "PlayerStatData", "G9"],
      "A-UPTO": ["Rosary/Curves", "ActualFaithLevel", "No in-game test"],
    };
    for (const [id, words] of Object.entries(cited))
      for (const w of words) expect(byId.get(id)?.rationale, id).toMatch(new RegExp(`${w}\\b`));
  });
  it("cites a source for every wiki-backed entry", () => {
    for (const a of gameData.assumptions) if (a.status === "wiki") expect(a.source, a.id).toBeDefined();
  });
  it("rejects adjustable entries without a range and defaults outside it", () => {
    const base = { id: "A-X", title: "t", explanation: "e", display: "d", usedIn: "u", rationale: "r", status: "assumed" };
    expect(AssumptionSchema.safeParse({ ...base, value: 1, adjustable: true }).success).toBe(false);
    expect(AssumptionSchema.safeParse({ ...base, value: 2, adjustable: true, range: [0, 1] }).success).toBe(false);
    expect(AssumptionSchema.safeParse({ ...base, value: null, adjustable: true, range: [0, 1] }).success).toBe(true);
  });
});

describe("vaults", () => {
  const vaults = gameData.vaults;
  const assumption = (id: string) => gameData.assumptions.find((a) => a.id === id);
  it("lists the five Witch Vaults by Gnosis", () => {
    expect(vaults.map((v) => v.id)).toEqual(["island-of-the-damned", "scarlet-coast", "velmorne", "outskirts", "irongate-castle"]);
    vaults.slice(1).forEach((v, i) => expect(v.gnosis, v.id).toBeGreaterThanOrEqual(vaults[i]!.gnosis));
  });
  it("names only enemies that both enemy lists know", () => {
    const wiki = new Set(gameData.enemies.map((e) => e.slug));
    const game = new Set(gameData.game.enemies.map((e) => e.slug));
    for (const v of vaults)
      for (const slug of [...v.enemies.map((e) => e.slug), ...v.guardians.map((g) => g.slug)]) {
        expect(wiki.has(slug), `${v.id}: ${slug} in enemies.json`).toBe(true);
        expect(game.has(slug), `${v.id}: ${slug} in game/enemies.json`).toBe(true);
      }
  });
  it("lists each enemy once and every guardian among the enemies", () => {
    for (const v of vaults) {
      const slugs = v.enemies.map((e) => e.slug);
      expect(new Set(slugs).size, v.id).toBe(slugs.length);
      for (const g of v.guardians) expect(slugs, `${v.id}: ${g.slug}`).toContain(g.slug);
    }
  });
  it("defaults every vault to Hit and run", () => {
    for (const v of vaults) expect(v.defaultStyle, v.id).toBe("hitAndRun");
  });
  it("cites the wiki page of every vault", () => {
    for (const v of vaults) expect(v.sources.wiki.startsWith("https://witchfire.wiki.gg/wiki/"), v.id).toBe(true);
  });
  it("matches the guardian-health assumption to the data", () => {
    const tied = vaults.some((v) => v.guardians.some((g) => g.healthMultiplier !== null));
    expect(assumption("A-VAULT-BOSS-HP")?.status).toBe(tied ? "game-files" : "assumed");
  });
  it("registers the vault assumptions", () => {
    expect(assumption("A-VAULT-WEIGHTS")).toMatchObject({ value: null, adjustable: false, status: "assumed", usedIn: "Vaults" });
  });
});

describe("unlocks", () => {
  const level = (slug: string) => gameData.unlocks.find((u) => u.slug === slug)?.gnosis;
  it("puts Soul Eater at Gnosis IV", () => expect(level("soul-eater")).toBe(4));
  it("puts the wiki's Gnosis IV weapons at IV", () => expect(level("tempest")).toBe(4));
  it("puts the starting weapons at 0", () => {
    expect(level("angelus")).toBe(0);
    expect(level("echo")).toBe(0);
  });
  it("names only items the data knows, once each", () => {
    const known = new Set(
      [...gameData.weapons, ...gameData.spells, ...gameData.magicalItems, ...gameData.beads].map((i) => i.slug),
    );
    const slugs = gameData.unlocks.map((u) => u.slug);
    for (const slug of slugs) expect(known.has(slug), slug).toBe(true);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
  it("puts region beads at their region's Gnosis", () => {
    expect(level("blessed-fire-bead")).toBe(3);
    expect(level("short-range-bead")).toBe(3);
  });
  it("lists the entries by Gnosis, then by slug", () => {
    const keys = gameData.unlocks.map((u) => `${u.gnosis} ${u.slug}`);
    expect(keys).toEqual([...keys].sort());
  });
  it("ties each vault reward to its vault", () => {
    for (const { slug, gnosis, vault } of gameData.unlocks) {
      if (vault === undefined) continue;
      const own = gameData.vaults.find((v) => v.id === vault);
      expect(own, `${slug}: ${vault}`).toBeDefined();
      expect(gnosis, slug).toBe(own?.gnosis);
    }
    expect(gameData.unlocks.find((u) => u.slug === "blessed-fire-bead")?.vault).toBe("velmorne");
  });
});

describe("elements", () => {
  it("holds the wiki constants", () =>
    expect(gameData.elements).toMatchObject({
      burn: { magnitude: 0.25 },
      shock: { bounceFactor: 0.5 }, combos: { decayBurn: 1.5, shockBurnWeapon: 2.3 },
    }));
});

describe("effect entry schema", () => {
  const entry = (over: object) => ({ kind: "bead", slug: "x", math: "in-math", note: "n", effects: [], ...over });
  it("fills defaults", () =>
    expect(EffectEntrySchema.parse(entry({ effects: [{ type: "damage", category: "baseDamage", value: 0.1 }] })).effects[0])
      .toMatchObject({ uptime: "always", appliesTo: "all", minMysterium: 0, maxMysterium: 3 }));
  it.each([
    ["decay without tick", { effects: [{ type: "status", status: "decay", uptime: "low" }] }],
    ["shock without chain", { effects: [{ type: "status", status: "shock", uptime: "low" }] }],
    ["in-math without effects", {}],
    ["not-in-math with effects", { math: "not-in-math", effects: [{ type: "blessedHits", value: 0.5 }] }],
    ["min above max Mysterium", { effects: [{ type: "blessedHits", value: 0.5, minMysterium: 3, maxMysterium: 1 }] }],
    ["a trigger uptime outside status", { effects: [{ type: "damage", category: "baseDamage", value: 0.1, uptime: { on: "crit", seconds: 3 } }] }],
    ["the retired weapon damage category", { effects: [{ type: "damage", category: "weapon", value: 0.1 }] }],
  ])("rejects %s", (_name, over) => expect(EffectEntrySchema.safeParse(entry(over)).success).toBe(false));
});

const COLLECTION_OF = { bead: "beads", arcanum: "arcana", spell: "spells", magicalItem: "magicalItems", weapon: "weapons" } as const;
const lineOf = (e: EffectEntry, label: string) => {
  const item = e.kind === "bead" ? gameData.beads.find((b) => b.slug === e.slug)
    : e.kind === "arcanum" ? gameData.arcana.find((a) => a.slug === e.slug) : undefined;
  return item?.effects.find((l) => l.label === label);
};

describe("effect hooks", () => {
  it("point at existing items, once per kind and slug", () => {
    const keys = gameData.effects.map((e) => `${e.kind}:${e.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const e of gameData.effects)
      expect(gameData[COLLECTION_OF[e.kind]].some((i) => i.slug === e.slug), `${e.kind}:${e.slug}`).toBe(true);
  });
  it("use tier lists only for arcana and Mysterium gates only for weapons, spells and items", () => {
    for (const e of gameData.effects)
      for (const fx of e.effects) {
        if ("value" in fx && Array.isArray(fx.value)) expect(e.kind, e.slug).toBe("arcanum");
        if (fx.minMysterium > 0 || fx.maxMysterium < 3) expect(["weapon", "spell", "magicalItem"], e.slug).toContain(e.kind);
      }
  });
  it("give Mysteria only to standard weapons", () => {
    for (const e of gameData.effects.filter((x) => x.kind === "weapon"))
      expect(gameData.weapons.find((w) => w.slug === e.slug)?.range, e.slug).not.toBe("Demonic");
  });
  it("match the wiki lines they cite", () => {
    for (const e of gameData.effects)
      for (const fx of e.effects) {
        if (!fx.line || !("value" in fx) || fx.gameFields?.value) continue;
        const line = lineOf(e, fx.line);
        expect(line, `${e.slug}: ${fx.line}`).toBeDefined();
        const wiki = line!.values.map((x) => x / 100);
        const ours = Array.isArray(fx.value) ? fx.value : typeof fx.value === "number" ? [fx.value] : [fx.value.max];
        expect(ours.length, e.slug).toBe(Array.isArray(fx.value) ? wiki.length : 1);
        ours.forEach((x, i) => expect(x, e.slug).toBeCloseTo(Array.isArray(fx.value) ? wiki[i]! : wiki[wiki.length - 1]!, 10));
      }
  });
  it("hold the planned bead, spell and weapon hooks", () => {
    const get = (kind: string, slug: string) => gameData.effects.find((e) => e.kind === kind && e.slug === slug);
    expect(get("bead", "acute-ailment-bead")?.effects).toMatchObject([{ type: "ailmentPower", value: 1 }, { type: "statusDuration", value: -0.7 }]);
    expect(get("bead", "bead-of-cain")?.effects[0]).toMatchObject({ category: "powerful", value: { attribute: "Faith", base: 0.1, perPoint: 0.0015, max: 0.25 } });
    expect(get("bead", "blessed-fire-bead")?.effects[0]).toMatchObject({ status: "burn", affectedByBeads: false, uptime: { on: "blessed", seconds: 3 } });
    expect(get("spell", "burning-stake")?.effects.map((x) => "magnitude" in x && x.magnitude)).toEqual([0.25, 0.3125, 0.375]);
    expect(get("spell", "burning-stake")?.effects.map((x) => [x.minMysterium, x.maxMysterium])).toEqual([[0, 0], [1, 1], [2, 3]]);
    expect(get("spell", "stormball")?.effects.map((x) => "chain" in x && [x.chain, x.minMysterium, x.maxMysterium])).toEqual([[0.225, 0, 0], [0.3, 1, 1], [0.375, 2, 3]]);
    expect(get("magicalItem", "dynamo-ring")?.effects[0]).toMatchObject({ chain: 0.18, gameFields: { chain: "item.dynamo-ring.shockChain" } });
    expect(get("weapon", "koschei")?.effects).toMatchObject([{ tick: 5, minMysterium: 1, maxMysterium: 2 }, { tick: 7, minMysterium: 3 }]);
    expect(get("bead", "demonic-ammo-bead")).toMatchObject({ math: "not-in-math", effects: [] });
  });
  it("holds the planned arcana hooks", () => {
    const get = (slug: string) => gameData.effects.find((e) => e.kind === "arcanum" && e.slug === slug);
    expect(get("firepower-boost")?.effects[0]).toMatchObject({ type: "damage", category: "baseDamage", value: [0.1, 0.13, 0.15], gameFields: { value: "arcanum.firepower-boost.damage" } });
    expect(get("critical-burn")?.effects).toEqual([expect.objectContaining({ type: "critOnStatus", status: "burn" })]);
    expect(get("fire-rate-boost")?.effects[0]).toMatchObject({ type: "rateOfFire", value: [0.2, 0.25, 0.3], appliesTo: "nonAutomatic" });
    expect(get("anti-element")?.effects[0]).toMatchObject({ value: [0.1, 0.15, 0.2] });
    expect(get("cleansing-fire")?.effects[0]).toMatchObject({ value: [0.5, 0.75, 1] });
    expect(get("dulled-demonic")?.effects[0]).toMatchObject({ type: "damage", value: -0.5, appliesTo: "demonic" });
    expect(get("silent-secondary")?.effects[0]).toMatchObject({ type: "disableSlot", slot: "backup" });
    expect(get("putrefaction")).toMatchObject({ math: "not-in-math", effects: [] });
    expect(gameData.effects.filter((e) => e.kind === "arcanum")).toHaveLength(58);
  });
  it("put weapon damage hooks in the game's damage pools", () => {
    const pool = (category: string) => gameData.effects
      .filter((e) => e.effects.some((fx) => fx.type === "damage" && fx.category === category))
      .map((e) => e.slug).sort();
    expect(pool("baseDamage")).toEqual(["all-seeing-eye", "cricket", "fatum", "fertilizer", "firepower-boost", "frostbite",
      "full-health-firepower", "full-of-magic", "hunger", "psychopomp", "range-sacrifice", "reload-slide"]);
    expect(pool("baseDamageCurrent")).toEqual(["elemental-firepower", "empty-of-magic", "health-sacrifice", "revenge"]);
    expect(pool("weaponPower")).toEqual(["bead-of-barachiel", "dulled-demonic", "dulled-primary", "dulled-secondary", "power-drain"]);
  });
});

describe("game-sourced hooks", () => {
  it("show the game values in their notes", () => {
    const fmt = (v: number) => String(+Math.abs(v * 100).toFixed(2));
    for (const e of gameData.effects)
      for (const fx of e.effects) {
        if (!fx.gameFields) continue;
        for (const path of Object.keys(fx.gameFields)) {
          const raw = (fx as Record<string, unknown>)[path];
          for (const v of Array.isArray(raw) ? raw : [raw])
            if (typeof v === "number" && v !== 0) expect(e.note, `${e.slug}: ${path}`).toContain(fmt(v));
        }
      }
  });
});

describe("weapon overrides", () => {
  it("point at existing weapons", () => {
    for (const o of gameData.weaponOverrides) expect(gameData.weapons.some((w) => w.slug === o.slug), o.slug).toBe(true);
  });
  it("mark Whisper as unable to crit", () =>
    expect(gameData.weaponOverrides.find((o) => o.slug === "whisper")).toMatchObject({ noCrit: true, approximate: false }));
  it("leave Tempest's damage to the ramp computed from the game files", () => {
    const tempest = gameData.weaponOverrides.find((o) => o.slug === "tempest");
    expect(tempest).toMatchObject({ approximate: false });
    expect(tempest).not.toHaveProperty("damage");
  });
});
