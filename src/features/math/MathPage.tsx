import { gameData } from "../../data";
import type { Assumption } from "../../data/schema";
import styles from "./MathPage.module.css";

const fmt = (n: number) => String(n);
const pct = (n: number) => `${fmt(Math.round(n * 1000) / 10)} %`;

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

function StatusCell({ a }: { a: Assumption }) {
  const cls = `${styles.status} ${a.status === "assumed" ? styles.statusAssumed : a.status === "wiki" ? styles.statusWiki : ""}`;
  return a.source ? (
    <a href={a.source} target="_blank" rel="noreferrer noopener" className={cls}>
      {a.status}
    </a>
  ) : (
    <span className={cls}>{a.status}</span>
  );
}

export function MathPage() {
  const { burn, shock, combos } = gameData.elements;
  const { freeze, stun } = gameData.game.statuses;
  const powerBead = ailmentPowerBonus("ailment-power-bead-i");
  const acuteBead = ailmentPowerBonus("acute-ailment-bead");
  const fatumChain = weaponShockChain("fatum");
  const decayTicks = assumptionValue("A-DECAY-TICK");
  const crowdExtra = assumptionValue("A-CROWD");

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>How it's calculated</h1>
      <p className={styles.lead}>
        Every number comes from the Witchfire Wiki or from an assumption listed below. The same build always gives the same result.
      </p>

      <h2 className={styles.heading}>Damage per hit</h2>
      <Formula>E_hit = D × crit × bonuses × (1 − resistance) × range × status</Formula>
      <p className={styles.text}>
        E_hit is the expected damage of one shot. D is the weapon's damage from the wiki, or an adjusted value for a few special fire modes, such as Tempest's average hip-fire damage. Resistance, range and status come from the target and the build.
      </p>

      <h2 className={styles.heading}>Critical hits</h2>
      <Formula>crit = (1 − w)(1 − b) × n + w × c + (1 − w) × b × c × (1 + h)</Formula>
      <p className={styles.text}>
        w is the share of your hits that land on a weak spot, b is the Blessed Aim chance, c is the critical damage multiplier, n is the normal-hit multiplier of 1, and h is the extra bonus that Blessed Hits Bead gives to Blessed Aim crits.
      </p>
      <p className={styles.text}>
        On Torment IV only critical hits deal damage, so the normal-hit term is 0. On Torment VI weapons cannot crit, so crit is 1.
      </p>

      <h2 className={styles.heading}>Bonuses</h2>
      <Formula>bonuses = Π (1 + Σ bonuses of one category)</Formula>
      <p className={styles.text}>
        Bonuses inside one category add up, and the categories multiply each other. Bonuses that only apply to critical or non-critical hits sit inside crit.
      </p>

      <h2 className={styles.heading}>Fire cycle</h2>
      <Formula>burst DPS = E_hit × fire rate</Formula>
      <Formula>sustained DPS = (magazine + final bullet bonus) × E_hit ÷ (magazine ÷ fire rate + reload)</Formula>
      <Formula>ammo per load = (magazine + reserves) × E_hit</Formula>
      <p className={styles.text}>
        Burst DPS ignores reloading, and sustained DPS includes one reload per magazine. Ammo per load is the total damage you can deal before you run dry. Shotguns and lever-action rifles with a reload speed under 1 load one shell at a time, so their reload is reload speed × magazine.
      </p>
      <Formula>DPS = hit DPS × (1 + chain share) + Decay DPS + crowd hits</Formula>
      <p className={styles.text}>
        The burst and sustained DPS shown add Shock chains, Decay and hits on other Crowd enemies to the weapon's own hits.
      </p>

      <h2 className={styles.heading}>Status effects</h2>
      <Formula>uptime = 1 − (1 − u)^d</Formula>
      <Formula>status = (1 + Burn) × (1 + Freeze) × (1 + Stun)</Formula>
      <Formula>{`Decay tick with Burn = tick × (1 + Burn) × ${fmt(combos.decayBurn)}`}</Formula>
      <p className={styles.text}>
        u is the uptime assumed for a source and d is the duration factor, so longer effects stay up more often. When several sources give the same status, the strongest active one counts.
      </p>
      <p className={styles.text}>
        Burn adds {pct(burn.magnitude)} damage taken, multiplied by ailment power: 1 without beads, {fmt(1 + powerBead)} with Ailment Power Bead I, {fmt(1 + acuteBead)} with Acute Ailment Bead and {fmt(1 + powerBead + acuteBead)} with both.
        Freeze adds {pct(freeze.damageTakenMultiplier - 1)} and Stun adds {pct(stun.damageTakenMultiplier - 1)}.
      </p>
      <p className={styles.text}>
        Decay ticks {fmt(decayTicks)} times per second (A-DECAY-TICK), and a Decay tick on a burning target deals {fmt(combos.decayBurn)} times as much. Shock and Burn together multiply the Burn bonus of weapon hits by {fmt(combos.shockBurnWeapon)}.
      </p>
      <p className={styles.text}>
        Shock chains hit the next enemy for a share of each hit ({pct(fatumChain)} for Fatum), and each further jump deals {pct(shock.bounceFactor)} as much as the one before; chains count only for a Crowd.
      </p>

      <h2 className={styles.heading}>Targets</h2>
      <p className={styles.text}>
        A Crowd is the main target plus {fmt(crowdExtra)} extra Minor enemies (A-CROWD), where Shock chains and crowd hits land. A Boss is one Familiar-rank enemy and counts as powerful. A specific enemy uses its own health, resistances and variants, and a variant it lacks counts as normal; Crowd and Boss ignore resistances. A resistance never makes damage negative.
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

      <h2 className={styles.heading}>Not in math</h2>
      <ul className={styles.list}>
        <li>Direct spell damage</li>
        <li>Melee</li>
        <li>Incense</li>
        <li>Prophecies and omens</li>
        <li>Attribute effects on stats, except the base Blessed Aim you enter</li>
        <li>Effects that depend on kills, lightning bolts, maximum health, misses or your own health</li>
      </ul>

      <h2 id="assumptions-heading" className={styles.heading}>Assumptions</h2>
      <div className={styles.tableWrap}>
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
                  {a.title}
                  <span className={styles.subLine}>{a.explanation}</span>
                  <span className={styles.subLine}>{a.rationale}</span>
                </td>
                <td className={`num ${styles.noWrap}`}>{a.display}</td>
                <td><StatusCell a={a} /></td>
                <td>{a.usedIn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
