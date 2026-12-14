import { TableScroll } from "../../components/TableScroll";
import { gameData } from "../../data";
import { STANDARD_WEAK_SPOT, sectionMultiplier } from "../../engine";
import type { Assumption } from "../../data/schema";
import { TIER_LIMITS } from "../tower/ranking";
import { STYLE_DISTANCE_M, STYLE_LABELS, defaultTormentStyle } from "../optimizer/styles";
import styles from "./MathPage.module.css";

/** Keeps a number and its unit on one line. */
const NBSP = "\u00A0";
/** Joins a number and its unit ("m", "s" or "%") in a text from the data with a no-break space. */
const keepUnits = (text: string) => text.replace(/(\d) (m|s|%)(?![A-Za-z])/g, `$1${NBSP}$2`);
const fmt = (n: number) => String(n);
const round2 = (n: number) => fmt(Math.round(n * 100) / 100);
const limitPct = (limit: number) => `${Number((limit * 100).toFixed(1))} %`;
const pct = (n: number) => `${fmt(Math.round(n * 1000) / 10)}${NBSP}%`;

function Formula({ children }: { children: string }) {
  return (
    <p className={styles.formula}>
      <code className="num">{children}</code>
    </p>
  );
}

function ailmentPowerBonus(slug: string): number {
  const entry = gameData.effects.find((e) => e.kind === "bead" && e.slug === slug);
  const effect = entry?.effects.find((e) => e.type === "ailmentPower");
  return effect && "value" in effect && typeof effect.value === "number" ? effect.value : 0;
}

function weaponShockChain(slug: string): number {
  const entry = gameData.effects.find((e) => e.kind === "weapon" && e.slug === slug);
  const effect = entry?.effects.find((e) => e.type === "status" && e.status === "shock");
  return effect?.type === "status" ? (effect.chain ?? 0) : 0;
}

function assumptionValue(id: string): number {
  return gameData.assumptions.find((a) => a.id === id)?.value ?? 0;
}

const STAT_ROWS = [
  ["blessedAim", "Blessed Aim"],
  ["weaponHandling", "Weapon Handling"],
  ["ammoReserves", "Ammo Reserves"],
  ["weaponRange", "Weapon Range"],
  ["elementalDuration", "Elemental Duration"],
] as const;
const ATTRIBUTES = ["Flesh", "Blood", "Mind", "Witchery", "Arsenal", "Faith"] as const;
const RANKS = [["normal", "Normal"], ["major", "Major"], ["boss", "Boss"]] as const;
const STATUS_ROWS = [["shock", "Shock"], ["freeze", "Freeze"], ["decay", "Decay"], ["burn", "Burn"]] as const;

function weightsText(weights: Record<string, number>): string {
  return ATTRIBUTES.filter((k) => (weights[k] ?? 0) > 0).map((k) => `${k} ${fmt(weights[k] ?? 0)}`).join(" + ");
}

function StatusCell({ a }: { a: Assumption }) {
  const cls = `${styles.status} ${a.status === "assumed" ? styles.statusAssumed : a.status === "wiki" ? styles.statusWiki : ""}`;
  return a.source ? (
    <a href={a.source} target="_blank" rel="noreferrer noopener" className={cls} aria-label={`${a.status}, wiki source for ${a.id}`}>
      {a.status}
    </a>
  ) : (
    <span className={cls}>{a.status}</span>
  );
}

export function MathPage() {
  const { burn, shock, combos } = gameData.elements;
  const { freeze, stun, durations } = gameData.game.statuses;
  const { stats, torments } = gameData.game;
  const powerBead = ailmentPowerBonus("ailment-power-bead-i");
  const acuteBead = ailmentPowerBonus("acute-ailment-bead");
  const fatumChain = weaponShockChain("fatum");
  const decayTicks = assumptionValue("A-DECAY-TICK");
  const crowdExtra = assumptionValue("A-CROWD");
  const freezeAndStun = freeze.damageTakenMultiplier * stun.damageTakenMultiplier;
  const allSeeingEye = round2(sectionMultiplier(STANDARD_WEAK_SPOT, 1.7));
  const blessedMax = stats.blessedAimChance.curve.keys.find((k) => k.time === stats.blessedAim.max)?.value ?? 0;
  const echo = gameData.game.weapons.find((w) => w.slug === "echo");
  const echoAimed = echo ? Math.round(echo.baseRangeM.min * echo.opticsMultiplier * 10) / 10 : 0;
  const echoFloor = echo ? pct(echo.falloffValue) : "";

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>How it's calculated</h1>
      <p className={styles.lead}>
        Numbers come from the game's files, from the Witchfire Wiki, or from an assumption listed below. The same build always gives the same result.
      </p>

      <h2 className={styles.heading}>Damage per hit</h2>
      <Formula>E_hit = D × bonuses × crit × status × resistance × falloff × Torment</Formula>
      <p className={styles.text}>
        E_hit is the expected damage of one shot. D is the weapon's damage, and the game applies the rest in stages, in this order:
      </p>
      <ol className={styles.list}>
        <li>Base damage × damage falloff at the distance</li>
        <li>BaseDamage bonuses from the base value (they add up)</li>
        <li>BaseDamage bonuses from the current value: Health Sacrifice, Empty of Magic, Elemental Firepower, Revenge (each one multiplies)</li>
        <li>WeaponPower bonuses (they add up)</li>
        <li>Crit: weak spot and Blessed Aim, with bonuses to the critical damage multiplier</li>
        <li>PreAdd bonuses, such as against powerful enemies (they add up)</li>
        <li>PostAdd bonuses: Freeze, Stun, Blindfire, Anti-Element, Cleansing Fire (each multiplies on its own)</li>
        <li>Elements: Burn and the bonuses against burning or frozen enemies</li>
        <li>Torment I</li>
        <li>Target resistance</li>
        <li>The range rule of Torment III and IV</li>
      </ol>
      <p className={styles.text}>
        Bonuses in one stage add up, and the stages multiply. Two stages are exceptions: BaseDamage bonuses from the current value each multiply, and in PostAdd each bonus is its own factor (A-STACK; measured in game for Freeze with Anti-Element, test G5, and assumed for the other PostAdd bonuses). Freeze and Stun together give ×{fmt(freezeAndStun)}.
      </p>

      <h2 className={styles.heading}>Critical hits</h2>
      <Formula>weak spot = base × (1 + (multiplier − 1) × weapon factor)</Formula>
      <p className={styles.text}>
        The standard weak spot has a base of {fmt(STANDARD_WEAK_SPOT.base)} and a multiplier of {fmt(STANDARD_WEAK_SPOT.crit)}, and most enemies have one. With All-Seeing Eye, whose weapon factor is 1.7, a critical hit therefore deals ×{allSeeingEye}. Enemies with other weak spots use their own numbers.
      </p>
      <p className={styles.text}>
        Hits on the weak spot and Blessed Aim crits both land on the enemy's main weak spot. A share of your hits is assumed to land there (A-WEAKSPOT), and Blessed Aim adds its own chance on top.
      </p>
      <p className={styles.text}>
        On Torment IV only critical hits deal damage. On Torment VI weapons cannot crit.
      </p>

      <h2 className={styles.heading}>Attributes</h2>
      <p className={styles.text}>
        Each stat is a weighted sum of your attributes, run through the game's curve (A-ATTR-INPUT). Blessed Aim chance runs from 0 to {pct(blessedMax)}.
      </p>
      <TableScroll className={styles.tableWrap} label="Attribute stats">
        <table aria-label="Attribute stats" className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Stat</th>
              <th scope="col">Weights</th>
              <th scope="col">Range</th>
            </tr>
          </thead>
          <tbody>
            {STAT_ROWS.map(([key, label]) => (
              <tr key={key}>
                <td>{label}</td>
                <td className="num">{weightsText(stats[key].weights)}</td>
                <td className="num">{fmt(stats[key].min)} to {fmt(stats[key].max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>

      <h2 className={styles.heading}>Distance</h2>
      <p className={styles.text}>
        With no distance set, each weapon is measured inside its own full-damage range, so there is no falloff. With a distance set, every weapon is measured at that distance.
      </p>
      <Formula>falloff = 1 at or inside the aimed range, then a straight line down to the weapon's floor over its falloff range</Formula>
      <p className={styles.text}>
        The aimed range is the hip-fire range × the weapon's optics multiplier (A-ADS-RANGE). Nothing lands beyond the cut-off range.
      </p>
      <p className={styles.text}>
        Torment III and IV judge range at {fmt(torments.rangeRuleM)}{NBSP}m. With no distance set, Torment IV evaluates every weapon at {fmt(torments.rangeRuleM)}{NBSP}m, so close-range weapons are on their falloff floor there
        {echo ? ` (Echo: aimed range ${fmt(echoAimed)}${NBSP}m, floor ${echoFloor})` : ""}.
      </p>

      <h2 className={styles.heading}>Fire cycle</h2>
      <Formula>burst DPS = E_hit × fire rate</Formula>
      <Formula>sustained DPS = (magazine + final bullet bonus) × E_hit ÷ (magazine ÷ fire rate + reload)</Formula>
      <Formula>ammo per load = (magazine + reserves) × E_hit</Formula>
      <p className={styles.text}>
        Burst DPS ignores reloading, and sustained DPS includes one reload per magazine. Ammo per load is the total damage you can deal before you run dry.
      </p>
      <p className={styles.text}>
        A shell reload is a chain of the game's animations: the start, one shell for each remaining round, and the last shell. Each animation is sped up so that one shell takes the weapon's reload time (A-SHELL). Koschei has no reload. It refills itself after a short pause in firing, loading faster the longer it goes (A-KOSCHEI). Weapons with an automatic reload delay wait that long before reloading on their own.
      </p>
      <Formula>DPS = hit DPS × (1 + chain share) + Decay DPS + crowd hits</Formula>
      <p className={styles.text}>
        The burst and sustained DPS shown add Shock chains, Decay and hits on other Crowd enemies to the weapon's own hits.
      </p>
      <p className={styles.text}>
        {keepUnits("Hangfire's slugs explode when you reload, from Mysterium I: 30 damage each, with no crit and none of the build's damage bonuses, while Freeze, Stun, Burn and the target's resistance still apply. In one target the third slug deals 60 %, the fourth 40 % and later ones 30 %. From Mysterium II each explosion gains 25 % for every other target holding a slug, and on the Crowd target the slugs are spread over the main target and the extra enemies (A-CROWD). The explosions come during the reload, so they count in sustained DPS and in damage per full ammo, but not in burst DPS or time to kill (A-HANGFIRE, A-HANGFIRE-RULES, A-HANGFIRE-TAIL).")}
      </p>

      <h2 className={styles.heading}>Status effects</h2>
      <p className={styles.text}>
        How long a status lasts depends on the enemy's rank. A dash means the game files have no duration for that rank, so rank makes no difference there (A-DURATION).
      </p>
      <TableScroll className={styles.tableWrap} label="Status durations by rank">
        <table aria-label="Status durations by rank" className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Status</th>
              {RANKS.map(([, label]) => <th key={label} scope="col">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {STATUS_ROWS.map(([key, label]) => (
              <tr key={key}>
                <td>{label}</td>
                {RANKS.map(([rank]) => {
                  const d = durations[rank][key];
                  return <td key={rank} className="num">{d === null ? "—" : `${fmt(d)}${NBSP}s`}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <Formula>uptime = 1 − (1 − u)^d</Formula>
      <Formula>status = (1 + Burn) × (1 + Freeze) × (1 + Stun)</Formula>
      <Formula>{`Decay tick with Burn = tick × (1 + Burn) × ${fmt(combos.decayBurn)}`}</Formula>
      <p className={styles.text}>
        u is the uptime assumed for a source. d is the duration factor: the duration at the enemy's rank relative to a Normal enemy, times your Elemental Duration, beads and Lasting Element, so longer effects stay up more often (A-DURATION). When several sources give the same status, the strongest active one counts.
      </p>
      <p className={styles.text}>
        Burn adds {pct(burn.magnitude)} damage taken, multiplied by ailment power: 1 without beads, {fmt(1 + powerBead)} with Ailment Power Bead I, {fmt(1 + acuteBead)} with Acute Ailment Bead and {fmt(1 + powerBead + acuteBead)} with both.
        Freeze adds {pct(freeze.damageTakenMultiplier - 1)} and Stun adds {pct(stun.damageTakenMultiplier - 1)}, both from the game's files. Stun does not boost Decay.
      </p>
      <p className={styles.text}>
        Decay ticks {fmt(decayTicks)} times per second (A-DECAY-TICK), and a Decay tick on a burning target deals {fmt(combos.decayBurn)} times as much. Shock and Burn together multiply the Burn bonus of weapon hits by {fmt(combos.shockBurnWeapon)}.
      </p>
      <p className={styles.text}>
        Shock chains hit the next enemy for a share of each hit ({pct(fatumChain)} for Fatum), and each further jump deals {pct(shock.bounceFactor)} as much as the one before; chains count only for a Crowd.
      </p>

      <h2 className={styles.heading}>Targets</h2>
      <p className={styles.text}>
        An enemy's type is Minor, Major, Miniboss, Boss or Whispered (the Prophet of the Whispering God). Powerful means Miniboss, Boss or Whispered (A-POWERFUL). Elite and Ascended variants have double health, and an enemy that is both has four times the health (A-VARIANT). Cleansing Fire needs an enemy that is both Elite and Ascended.
      </p>
      <p className={styles.text}>
        A Crowd is the main target plus {fmt(crowdExtra)} extra Minor enemies (A-CROWD), where Shock chains and crowd hits land. A Boss is one Boss-type enemy and counts as powerful. A specific enemy uses its own health, resistances and variants, and a variant it lacks counts as normal; Crowd and Boss ignore resistances. A resistance never makes damage negative.
      </p>
      <p className={styles.text}>
        Not in the calculation: shields that block hits, breakable parts that fall away, and periods when an enemy is immune.
      </p>

      <h2 className={styles.heading}>Torments</h2>
      <p className={styles.text}>
        Torment I multiplies ranged damage by {fmt(torments.rangedDamageMultiplier)}. Torments change enemy health: health ×{fmt(1 + torments.healthUpCoefficient)} and ×{fmt(1 + torments.healthDownCoefficient)}. By default the status power boost of the higher Torments applies only to enemies' own statuses, not yours (A-T-POWER).
      </p>

      <h2 className={styles.heading}>Time to kill</h2>
      <Formula>shots = ⌈health ÷ E_hit⌉ · time = (shots − 1) ÷ fire rate + reloads × reload</Formula>
      <p className={styles.text}>
        Only weapon hits count, and the weapon starts with a full magazine. If the build deals no damage, time to kill is shown as unavailable.
      </p>

      <h2 className={styles.heading}>Build roles</h2>
      <p className={styles.text}>
        Main is measured by sustained DPS on the target you choose, Backup by sustained DPS on the other target (Crowd and Boss swap; a specific enemy is used for both), and Demonic by its damage per full load, the ammo per load formula above, with burst DPS shown beside it.
      </p>

      <h2 className={styles.heading}>Best builds</h2>
      <p className={styles.text}>
        The Torments page looks for the build with the highest score. The search is a heuristic checked against exhaustive search on smaller item sets, not a proof of the best possible build. It follows these rules:
      </p>
      <ul className={styles.list}>
        <li>Each Torment has a default playstyle, and its builds follow that playstyle's rules (see Playstyles).</li>
        <li>Attributes are exactly what the build's beads require, and the rest are 0. Your own attributes are not used.</li>
        <li>Each build gets Mysterium III on weapons, spells, relic, fetish and ring, and the Gnosis of the Torment, so 5 rosary slots.</li>
        <li>Every item that has a math hook is available, with no per-Gnosis availability. Arcana stay empty, as do melee and incense. Prophecies are filled by the rule under The builder.</li>
        <li>The score is Main sustained DPS. With "No ammo chests or drops", it is the geometric mean of that DPS and the damage per full ammo, and both numbers are shown.</li>
        <li>Ties go to the build with fewer assumptions, then to the alphabetical name.</li>
      </ul>
      <p className={styles.text}>
        Better swaps does not search for a whole build. It tries each spell, relic, fetish, ring and bead in place of what the build has, one change at a time, and shows the change in Main DPS. It uses your own attributes, Gnosis and Mysterium: a swapped-in spell or item keeps the Mysterium of the one it replaces, or 0 in an empty slot. It suggests only beads whose requirements your attributes meet, and never suggests weapons or Arcana. It shows the best swap for two different slots, with the whole rosary as one slot. Because it keeps your attributes and looks at Main DPS alone, it can still suggest a change to a build opened from the Torments page.
      </p>

      <h2 className={styles.heading}>The builder</h2>
      <p className={styles.text}>
        The planner's "Build the rest around these weapons" button builds the best build around the weapons you chose, for your attributes, Gnosis and Mysterium. It shows the result with Apply and Cancel. The search is the same heuristic as for the Torments page: it is not proven optimal, only checked against exhaustive search on smaller item sets.
      </p>
      <p className={styles.text}>
        It keeps your Main, and your Backup and Demonic if you chose them, each at your Mysterium. It keeps your attributes as hard requirements, so it never places a bead they do not meet. It keeps your Gnosis, which sets the rosary and Prophecy slots, and your melee, incense and the Arcana you added. It also keeps every item outside the damage math in its slot, for example a survival bead.
      </p>
      <p className={styles.text}>
        It changes the spells, relic, fetish, ring and beads that have a DPS effect. It fills an empty Backup or Demonic with the best weapon, and it fills the Prophecies. At Gnosis IV and above it replaces the Prophecies you had; below Gnosis IV there are no Prophecy slots, so it leaves yours as they are.
      </p>
      <p className={styles.text}>
        An item you already have in the same slot keeps your Mysterium. Every new item, and a Backup the builder picks, counts at Mysterium III. A new item at Mysterium III can therefore replace yours at a lower Mysterium, and after Apply, Better swaps or a second build may suggest yours back at Mysterium III.
      </p>
      <p className={styles.text}>
        The build with the highest Main DPS wins. If that ties, the higher Backup DPS wins, and then the higher Demonic damage per load. A change is offered only if one of the three rises. The one exception is the Prophecies: when only they would change, the builder offers just those. Otherwise it says your build is already the best it finds.
      </p>
      <p className={styles.text}>
        Apply writes the proposal as a new step in your history, so Back returns exactly the build before it. Cancel and Close leave your build as it was.
      </p>
      <p className={styles.text}>
        Each Prophecy is scored by the average Main DPS gain of the Arcana it can grant, measured at tier 0. Arcana outside the math count as 0. The slots fill best first: 3 at Gnosis IV, 5 at V and 7 at VI and VII, and none below IV. Only Prophecies that help are placed, so a slot can stay empty. Arcana themselves are never placed, because they are random in a run. This assumes that each Prophecy brings Arcana of its own type, which the in-game test G23 in the game data guide checks. The Torment builds get their Prophecies by the same rule.
      </p>

      <h2 className={styles.heading}>Playstyles</h2>
      <p className={styles.text}>
        On the Torments page every Torment has a default playstyle, and you can pick another one. The builder offers the same playstyles and Any, which builds for damage alone, as before.
      </p>
      <ul className={styles.list}>
        <li>{keepUnits(`${STYLE_LABELS.long} is measured at ${STYLE_DISTANCE_M.long} m and takes a Main with long range.`)}</li>
        <li>{keepUnits(`${STYLE_LABELS.close} is measured at ${STYLE_DISTANCE_M.close} m and takes a Main with close range.`)}</li>
        <li>{keepUnits(`${STYLE_LABELS.hitAndRun} is measured at ${STYLE_DISTANCE_M.hitAndRun} m and takes a Main with medium or better mobility, a ring that works on dash and the Dash Stamina Bead.`)}</li>
      </ul>
      <p className={styles.text}>
        In every playstyle a sniper rifle comes with the Long Range Bead and a shotgun with the Short Range Bead. Without them every shot costs stamina, and a sniper rifle also costs stamina while aiming. Vigor lowers that cost, but it is not counted here. In Torments IV, V and VIII the Ailment Immunity Bead is locked by default. Within these rules the search picks the highest score, as before. The distances are an assumption (A-STYLE-RANGE).
      </p>
      <p className={styles.text}>
        With a playstyle other than Any, the builder always offers the best build it finds within these rules, even if your current build scores higher, and the proposal names any rule that your attributes or rosary slots cannot meet. A distance you set in the planner stays; otherwise Apply sets the playstyle's distance. In the builder the weapons stay yours, so a playstyle does not filter the Main, and an empty Backup is filled only with a weapon that costs no stamina or whose bead the build already has.
      </p>
      <ul className={styles.list}>
        {gameData.torments.filter((t) => t.id !== "alpha").map((t) => (
          <li key={t.id}>{`${t.name}: ${STYLE_LABELS[defaultTormentStyle(t.id, [])]}`}</li>
        ))}
        <li>Torment Alpha: Close range when a modifier makes firearms deal normal damage only to close enemies, otherwise Hit and run.</li>
      </ul>

      <h2 className={styles.heading}>Witch Vaults</h2>
      <p className={styles.text}>
        {keepUnits("The Vaults tab ranks builds for each Witch Vault by the Main's sustained DPS averaged over the vault's enemies, guardians included, each counted once and with the same weight (A-VAULT-WEIGHTS). Each enemy is measured alone, so Shock chains and hits on other enemies do not count. A build is computed at the lowest Gnosis that opens the vault, so it fits that rosary and those Prophecy slots, with Mysterium III, the attributes its beads need, only the items unlocked by that Gnosis, no Torment and the playstyle's distance. Items we have no unlock data for count as available, and a vault's own rewards count as locked in that vault; the unlock levels come from the Witchfire wiki and the game files. At a low Gnosis a playstyle may get no dash ring, no Demonic weapon or no build at all when nothing it needs is unlocked yet. The playstyle rules are the same as on the Torments page. A guardian's time is its health, raised where the game files show the vault's boost (A-VAULT-BOSS-HP), divided by the Main's sustained DPS against it. Traps and puzzles are not in the math. Open in planner shows the build on the Crowd target, which resists nothing and counts those extra hits. The vault timers and Velmorne's guardian, the High Executioner, come from the game files; the enemy lists and notes come from the Witchfire wiki pages of the vaults.")}
      </p>
      <ul className={styles.list}>
        {gameData.vaults.map((v) => (
          <li key={v.id}>{`${v.name}: Gnosis ${gameData.gnosis.find((g) => g.level === v.gnosis)?.numeral ?? v.gnosis}, ${new Set(v.enemies.map((e) => e.slug)).size} enemies`}</li>
        ))}
      </ul>

      <h2 className={styles.heading}>Wailing Tower</h2>
      <p className={styles.text}>
        {keepUnits(`The Tower tab ranks the Corrupted Arcana for the build in the planner. Each one is measured by adding it to the build, together with the ones you marked as taken. A taken one keeps its place, and its row shows the tier of another copy. Its score is the loss of Main DPS, plus half the loss of Backup DPS, plus a quarter of the loss of Demonic damage per load. Below ${limitPct(TIER_LIMITS.free)} it is Free, up to ${limitPct(TIER_LIMITS.mild)} Mild, up to ${limitPct(TIER_LIMITS.moderate)} Moderate, and above that Severe. Arcana that change no damage, such as Health Halved or Stamina Halved, have a fixed tier. Direct spell damage is not in the math, so a curse on a filled spell or item slot is at least Mild. The same arcanum taken twice counts twice (A-CORRUPT-STACK).`)}
      </p>

      <h2 className={styles.heading}>Not in math</h2>
      <ul className={styles.list}>
        <li>Direct spell damage</li>
        <li>Melee</li>
        <li>Incense</li>
        <li>Omens</li>
        <li>Prophecies: the builder picks them by the Arcana they can bring, but they never change the DPS</li>
        <li>The explosion when Burn and Freeze meet, and Freeze blocking Stun</li>
        <li>Effects that depend on kills, lightning bolts, maximum health, misses or your own health</li>
      </ul>

      <h2 id="assumptions-heading" className={styles.heading}>Assumptions</h2>
      <TableScroll className={styles.tableWrap} labelledBy="assumptions-heading">
        <table aria-labelledby="assumptions-heading" className={styles.table}>
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Assumption</th>
              <th scope="col">Default</th>
              <th scope="col">Status</th>
              <th scope="col">Used in</th>
            </tr>
          </thead>
          <tbody>
            {gameData.assumptions.map((a) => (
              <tr key={a.id}>
                <td className={styles.noWrap}>{a.id}</td>
                <td>
                  {keepUnits(a.title)}
                  <span className={styles.subLine}>{keepUnits(a.explanation)}</span>
                  <span className={styles.subLine}>{keepUnits(a.rationale)}</span>
                </td>
                <td className={`num ${styles.noWrap}`}>{keepUnits(a.display)}</td>
                <td><StatusCell a={a} /></td>
                <td>{a.usedIn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}
