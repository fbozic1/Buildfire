import { Link } from "react-router";
import styles from "./Guide.module.css";

export function GuidePage() {
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>Guide</h1>
      <p className={styles.lead}>
        Buildfire works out what a build does from the numbers in the game itself. Five short steps take you from an
        empty planner to your DPS. The formulas are on <Link to="/math">How it's calculated</Link>.
      </p>

      <h2 className={styles.heading}>Your first build in 5 steps</h2>

      <h3 className={styles.step}>1. Set your Gnosis</h3>
      <p className={styles.text}>Your Gnosis decides how many rosary and Prophecy slots you have.</p>

      <h3 className={styles.step}>2. Choose your weapons</h3>
      <p className={styles.text}>Pick the weapons you take on your run.</p>

      <h3 className={styles.step}>3. Add spells, gear and beads</h3>
      <p className={styles.text}>
        Click a slot to open its list. Each item shows how much it changes your <strong>Main DPS</strong>. Arcana and
        Prophecies, further down the page, work the same way.
      </p>

      <h3 className={styles.step}>4. Enter your attributes</h3>
      <p className={styles.text}>
        Beads ask for attributes, so fill them in. Then pick the <strong>Torment</strong> you play.
      </p>

      <h3 className={styles.step}>5. Read your DPS</h3>
      <p className={styles.text}>
        The results are on the right on a computer and under your build on a phone. On a phone, a bar at the bottom
        shows your <strong>Main DPS</strong> until the results are on screen.
      </p>

      <h2 className={styles.heading}>Make it better</h2>
      <p className={styles.text}>
        <strong>Better swaps</strong> suggests single changes. <strong>Build the rest around these weapons</strong>{" "}
        builds everything else around your weapons, for your attributes and Gnosis. <strong>Apply</strong> changes your
        build, and the browser's Back button brings your old one back.
      </p>

      <h2 className={styles.heading}>Share your build</h2>
      <p className={styles.text}>
        The address always holds your whole build, and <strong>Copy link</strong> copies it. A link made for an older
        version of the game, or with items that have changed, opens your build with notes.
      </p>

      <h2 className={styles.heading}>Torments</h2>
      <p className={styles.text}>
        Every Torment has three best builds, for a Crowd and for a Boss, each with a different Main weapon. Choose the
        Torment from the list, and <strong>Open in planner</strong> opens a build in the planner. See{" "}
        <Link to="/torments">Torments</Link>.
      </p>

      <h2 className={styles.heading}>Library and How it's calculated</h2>
      <p className={styles.text}>
        The <Link to="/library">Library</Link> has every weapon, item and enemy with its numbers.{" "}
        <Link to="/math">How it's calculated</Link> has the formulas and the assumptions.
      </p>
    </section>
  );
}
