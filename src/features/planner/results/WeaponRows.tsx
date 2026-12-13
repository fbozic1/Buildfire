import { useRef } from "react";
import { gameData } from "../../../data";
import { weaponNote } from "../../../engine";
import type { Variant, WeaponResult } from "../../../engine";
import { formatDps } from "../format";
import { VARIANT_LABELS } from "../labels";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { MobileDpsBar } from "./MobileDpsBar";

const ROLE_LABELS = { main: "Main", backup: "Backup", demonic: "Demonic" } as const;
const DISABLED_TEXT = "Disabled by an arcanum in this run.";

const weaponName = (slug: string) => gameData.weapons.find((w) => w.slug === slug)?.name ?? slug;
export const enemyName = (slug: string) => gameData.enemies.find((e) => e.slug === slug)?.name ?? slug;

/**
 * "Crowd" or the enemy's name, with a variant that is not Normal in brackets, e.g. "Crowd (Elite)": the engine applies
 * the variant to the Crowd too. "Boss" never shows one.
 */
export function targetName(target: string, variant: Variant): string {
  if (target === "boss") return "Boss";
  const base = target === "crowd" ? "Crowd" : enemyName(target);
  return variant === "normal" ? base : `${base} (${VARIANT_LABELS[variant]})`;
}

function Note({ slug }: { slug: string }) {
  const note = weaponNote(gameData, slug);
  return note ? <p className={styles.weaponNote}>{note}</p> : null;
}

function Row({ name, value }: { name: string; value: string }) {
  return (
    <div className={styles.resultRow}>
      <span>{name}</span>
      <span className="num">{value}</span>
    </div>
  );
}

export function WeaponRows() {
  const { state, result } = usePlanner();
  const variant = state.scenario.variant;
  const label = (w: WeaponResult, withTarget: boolean) =>
    `${ROLE_LABELS[w.role]} · ${weaponName(w.slug)}${withTarget ? ` · ${targetName(w.target, variant)}` : ""}`;
  const { main, backup, demonic } = result;
  const bigNumber = useRef<HTMLParagraphElement>(null);
  const mainValue = main ? `${main.approximate ? "≈ " : ""}${formatDps(main.sustainedDps)}` : "";

  return (
    <>
      <section className={styles.weaponBlock} aria-label="Main weapon">
        {main ? (
          <>
            <p className="label">{label(main, true)}</p>
            {main.disabled ? <p className={styles.note}>{DISABLED_TEXT}</p> : (
              <>
                <p ref={bigNumber} className={`${styles.bigNumber} num`}>{mainValue}</p>
                <p className="label">Sustained DPS</p>
                <MobileDpsBar target={bigNumber} label={`Main DPS · ${targetName(main.target, variant)}`} value={mainValue} />
                <Row name="Burst" value={formatDps(main.burstDps)} />
                {main.chainDps > 0 && <Row name="Shock chains" value={`+${formatDps(main.chainDps)}`} />}
                {main.dotDps > 0 && <Row name="Decay" value={`+${formatDps(main.dotDps)}`} />}
                {main.crowdHitDps > 0 && <Row name="Crowd hits" value={`+${formatDps(main.crowdHitDps)}`} />}
                {main.explosionDps > 0 && <Row name="Slug explosions" value={`+${formatDps(main.explosionDps)}`} />}
              </>
            )}
            <Note slug={main.slug} />
          </>
        ) : (
          <p className={styles.note}>Choose a Main weapon to see its DPS.</p>
        )}
      </section>

      {backup && (
        <section className={styles.weaponBlock} aria-label="Backup weapon">
          <p className="label">{label(backup, true)}</p>
          {backup.disabled
            ? <p className={styles.note}>{DISABLED_TEXT}</p>
            : <p className={`${styles.weaponLine} num`}>{backup.approximate ? "≈ " : ""}{formatDps(backup.sustainedDps)} DPS</p>}
          <Note slug={backup.slug} />
        </section>
      )}

      {demonic && (
        <section className={`${styles.weaponBlock} ${styles.demonicBlock}`} aria-label="Demonic weapon">
          <p className="label">{label(demonic, false)}</p>
          {demonic.disabled
            ? <p className={styles.note}>{DISABLED_TEXT}</p>
            : (
              <p className={`${styles.weaponLine} num`}>
                {formatDps(demonic.ammoEconomy)} per load · {formatDps(demonic.burstDps)} burst
              </p>
            )}
          <Note slug={demonic.slug} />
        </section>
      )}
    </>
  );
}
