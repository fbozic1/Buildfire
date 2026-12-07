import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { gameData } from "../../data";
import type { TormentModifierKey } from "../../data/schema";
import type { TormentId } from "../../engine";
import { defaultWeakSpot, type TormentSettings, type TormentTarget } from "../optimizer/model";
import { partnerChosen } from "../planner/AlphaModifierPicker";
import { MAX_ALPHA_MODIFIERS } from "../planner/state";
import { TormentDetails } from "./TormentDetails";
import { TormentList } from "./TormentList";
import styles from "./Torments.module.css";

type Shared = { weakSpot: number; target: TormentTarget };

/**
 * Holds the state that goes with one Torment (Alpha modifiers, locked beads); it is keyed by Torment id, so changing
 * the Torment clears it. The weak spot and the target come from the page above and stay.
 */
function TormentView({ id, shared, onWeakSpot, onTarget }: {
  id: string;
  shared: Shared;
  onWeakSpot: (weakSpot: number) => void;
  onTarget: (target: TormentTarget) => void;
}) {
  const torment = gameData.torments.find((t) => t.id === id);
  const [alphaChosen, setAlphaChosen] = useState<TormentModifierKey[]>([]);
  const [lockedBeads, setLockedBeads] = useState<string[]>([]);
  const settings = useMemo((): TormentSettings => ({
    torment: id as TormentId,
    alphaModifiers: alphaChosen,
    target: shared.target,
    weakSpot: shared.weakSpot,
    lockedBeads,
  }), [id, alphaChosen, shared.target, shared.weakSpot, lockedBeads]);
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
      onToggleAlpha={toggle}
      onWeakSpot={onWeakSpot}
      onTarget={onTarget}
      onToggleBead={toggleBead}
    />
  );
}

export function TormentsPage() {
  const { id = "" } = useParams();
  const [shared, setShared] = useState<Shared>(() => ({ weakSpot: defaultWeakSpot(gameData), target: "crowd" }));
  // A hand-typed id in another case goes to the lowercase path; an unknown id still gets its message.
  if (id !== id.toLowerCase()) return <Navigate to={`/torments/${id.toLowerCase()}`} replace />;
  return (
    <div className={styles.page}>
      <TormentList />
      <TormentView
        key={id}
        id={id}
        shared={shared}
        onWeakSpot={(weakSpot) => setShared((s) => ({ ...s, weakSpot }))}
        onTarget={(target) => setShared((s) => ({ ...s, target }))}
      />
    </div>
  );
}
