import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { gameData } from "../../data";
import type { TormentModifierKey } from "../../data/schema";
import type { TormentId } from "../../engine";
import { defaultTormentSettings, defaultWeakSpot, type TormentSettings, type TormentTarget } from "../optimizer/model";
import { defaultTormentStyle, type TormentStyle } from "../optimizer/styles";
import { partnerChosen } from "../planner/AlphaModifierPicker";
import { MAX_ALPHA_MODIFIERS } from "../planner/state";
import { TormentDetails } from "./TormentDetails";
import { TormentList } from "./TormentList";
import { useDebouncedValue } from "./useDebouncedValue";
import styles from "./Torments.module.css";

/** The weak spot as typed in the field, and the target. */
type Shared = { weakSpot: number; target: TormentTarget };
/** How long a typed weak spot must stay before the builds are asked for it. */
const WEAK_SPOT_WAIT_MS = 250;

/**
 * Holds the state that goes with one Torment (Alpha modifiers, the chosen style, locked beads); it is keyed by Torment
 * id, so changing the Torment clears the modifiers and the chosen style and resets the locked beads to that Torment's defaults. The weak spot and the target come from the page above and stay; the builds are for
 * `settledWeakSpot`, the typed weak spot once it has stayed for WEAK_SPOT_WAIT_MS.
 */
function TormentView({ id, shared, settledWeakSpot, waiting, onWeakSpot, onTarget }: {
  id: string;
  shared: Shared;
  settledWeakSpot: number;
  /** The typed weak spot has not become `settledWeakSpot` yet. */
  waiting: boolean;
  onWeakSpot: (weakSpot: number) => void;
  onTarget: (target: TormentTarget) => void;
}) {
  const torment = gameData.torments.find((t) => t.id === id);
  const [alphaChosen, setAlphaChosen] = useState<TormentModifierKey[]>([]);
  const [lockedBeads, setLockedBeads] = useState<string[]>(() => defaultTormentSettings(id as TormentId, gameData).lockedBeads);
  // null until the player chooses: then the style follows the Torment's default (Alpha's depends on its modifiers).
  const [chosenStyle, setChosenStyle] = useState<TormentStyle | null>(null);
  const settings = useMemo((): TormentSettings => ({
    torment: id as TormentId,
    alphaModifiers: alphaChosen,
    target: shared.target,
    weakSpot: settledWeakSpot,
    style: chosenStyle ?? defaultTormentStyle(id as TormentId, alphaChosen),
    lockedBeads,
  }), [id, alphaChosen, chosenStyle, shared.target, settledWeakSpot, lockedBeads]);
  if (!torment) {
    return (
      <div className={styles.details}>
        <h1>Unknown Torment</h1>
        <Link to="/torments">See all Torments</Link>
      </div>
    );
  }
  const toggle = (key: TormentModifierKey) =>
    setAlphaChosen((cur) => {
      if (cur.includes(key)) return cur.filter((k) => k !== key);
      if (cur.length >= MAX_ALPHA_MODIFIERS || partnerChosen(key, cur)) return cur;
      return [...cur, key];
    });
  const toggleBead = (slug: string) =>
    setLockedBeads((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]));
  return (
    <TormentDetails
      torment={torment}
      settings={settings}
      typedWeakSpot={shared.weakSpot}
      waiting={waiting}
      onToggleAlpha={toggle}
      onWeakSpot={onWeakSpot}
      onTarget={onTarget}
      onStyle={setChosenStyle}
      onToggleBead={toggleBead}
    />
  );
}

export function TormentsPage() {
  const { id = "" } = useParams();
  const [shared, setShared] = useState<Shared>(() => ({ weakSpot: defaultWeakSpot(gameData), target: "crowd" }));
  const settled = useDebouncedValue(shared.weakSpot, WEAK_SPOT_WAIT_MS);
  // A hand-typed id in another case goes to the lowercase path; an unknown id still gets its message.
  if (id !== id.toLowerCase()) return <Navigate to={`/torments/${id.toLowerCase()}`} replace />;
  return (
    <div className={styles.page}>
      <TormentList />
      <TormentView
        key={id}
        id={id}
        shared={shared}
        settledWeakSpot={settled.value}
        waiting={settled.pending}
        onWeakSpot={(weakSpot) => setShared((s) => ({ ...s, weakSpot }))}
        onTarget={(target) => setShared((s) => ({ ...s, target }))}
      />
    </div>
  );
}
