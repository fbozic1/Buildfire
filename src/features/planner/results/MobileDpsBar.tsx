import { useEffect, useState, type RefObject } from "react";
import styles from "../Planner.module.css";

/** A bar fixed to the bottom of a phone's screen that shows the Main DPS while the number itself is below the screen. */
export function MobileDpsBar({ target, label, value }: { target: RefObject<HTMLElement | null>; label: string; value: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const element = target.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      setShown(!entry.isIntersecting && entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? window.innerHeight));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);

  const toResults = () => {
    const results = document.getElementById("planner-results");
    results?.scrollIntoView?.({ block: "start" });
    results?.focus({ preventScroll: true });
  };

  return (
    <div className={styles.mobileBar} data-testid="mobile-dps-bar" hidden={!shown}>
      <div>
        <p className="label">{label}</p>
        <p className={`${styles.mobileBarNumber} num`}>{value}</p>
      </div>
      <button type="button" className={styles.button} onClick={toResults}>Results<span aria-hidden="true"> ↓</span></button>
    </div>
  );
}
