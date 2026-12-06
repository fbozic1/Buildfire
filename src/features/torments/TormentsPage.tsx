import { useState } from "react";
import { Link, useParams } from "react-router";
import { gameData } from "../../data";
import type { TormentModifierKey } from "../../data/schema";
import { MAX_ALPHA_MODIFIERS } from "../planner/state";
import { TormentDetails } from "./TormentDetails";
import { TormentList } from "./TormentList";
import styles from "./Torments.module.css";

function partnerOf(key: TormentModifierKey, chosen: readonly TormentModifierKey[]): boolean {
  return gameData.game.torments.exclusivePairs.some(([a, b]) =>
    (a === key && chosen.includes(b)) || (b === key && chosen.includes(a)));
}

/** Holds the page's own state; it is keyed by Torment id, so changing the Torment clears it. */
function TormentView({ id }: { id: string }) {
  const torment = gameData.torments.find((t) => t.id === id);
  const [alphaChosen, setAlphaChosen] = useState<TormentModifierKey[]>([]);
  if (!torment) {
    return (
      <div className={styles.details}>
        <p>Unknown Torment.</p>
        <Link to="/torments">See all Torments</Link>
      </div>
    );
  }
  const toggle = (key: TormentModifierKey) =>
    setAlphaChosen((cur) => {
      if (cur.includes(key)) return cur.filter((k) => k !== key);
      if (cur.length >= MAX_ALPHA_MODIFIERS || partnerOf(key, cur)) return cur;
      return [...cur, key];
    });
  return <TormentDetails torment={torment} alphaChosen={alphaChosen} onToggleAlpha={toggle} />;
}

export function TormentsPage() {
  const { id = "" } = useParams();
  return (
    <div className={styles.page}>
      <TormentList />
      <TormentView key={id} id={id} />
    </div>
  );
}
