import { useEffect, useRef, useState } from "react";
import styles from "../Planner.module.css";

/** How long the text must stay unchanged before it is said. */
const SETTLE_MS = 1000;

/** Tells a screen reader the new Main DPS once the changes settle (design 5.3). Says nothing for the first text. */
export function ResultsAnnouncer({ text }: { text: string }) {
  const [said, setSaid] = useState("");
  const lastSaid = useRef(text);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (text === "" || text === lastSaid.current) return;
      lastSaid.current = text;
      setSaid(text);
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return <p role="status" className={styles.visuallyHidden}>{said}</p>;
}
