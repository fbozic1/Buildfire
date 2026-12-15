import { Link } from "react-router";
import styles from "./Guide.module.css";
import { GuideFigure } from "./GuideFigure";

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
      <GuideFigure
        id="gnosis"
        alt="The Gnosis section, with the chosen level in gold."
        legend={[
          <><strong>Gnosis</strong>: your level; the chosen one is gold.</>,
          "The rosary and Prophecy slots it unlocks.",
        ]}
      />

      <h3 className={styles.step}>2. Choose your weapons</h3>
      <p className={styles.text}>Pick the weapons you take on your run.</p>
      <GuideFigure
        id="weapons"
        alt="The Firearms section with a Main, a Backup and a Demonic weapon chosen."
        legend={[
          <><strong>Main</strong>: the weapon your Main DPS is measured for.</>,
          <><strong>Backup</strong>: measured on the other target.</>,
          <><strong>Demonic</strong>: shown as damage per load.</>,
          <><strong>Main Mysterium</strong>: as in your run; the Backup has its own.</>,
          <><strong>Style</strong>: the playstyle the builder follows. <strong>Any</strong> goes for damage alone.</>,
          <><strong>Build the rest around these weapons</strong>: fills spells, gear, beads and Prophecies for you.</>,
        ]}
      />

      <h3 className={styles.step}>3. Add spells, gear and beads</h3>
      <p className={styles.text}>
        Click a slot to open its list. Each item shows how much it changes your <strong>Main DPS</strong>. Arcana and
        Prophecies, further down the page, work the same way.
      </p>
      <GuideFigure
        id="picker"
        alt="The list for a new bead, with a search field and each bead's change to Main DPS."
        legend={[
          <><strong>Search</strong>: type part of a name.</>,
          <>How much your <strong>Main DPS</strong> changes with this one.</>,
          "The attributes a bead needs: ✓ met, ✗ not yet.",
        ]}
      />

      <h3 className={styles.step}>4. Enter your attributes</h3>
      <p className={styles.text}>
        Beads ask for attributes, so fill them in. Then pick the <strong>Torment</strong> you play.
      </p>
      <GuideFigure
        id="attributes"
        alt="The Attributes and Torment sections."
        legend={[
          <><strong>Attributes</strong>: as on your character.</>,
          "Whether your beads' requirements are met.",
          <><strong>Torment</strong>: the one you play, if any.</>,
        ]}
      />

      <h3 className={styles.step}>5. Read your DPS</h3>
      <p className={styles.text}>
        The results are on the right on a computer and under your build on a phone. On a phone, a bar at the bottom
        shows your <strong>Main DPS</strong> until the results are on screen.
      </p>
      <GuideFigure
        id="results"
        alt="The results: target, distance, weak spot hits, Main DPS, Backup, Demonic and time to kill."
        legend={[
          <><strong>Crowd</strong>, <strong>Boss</strong> or <strong>Enemy</strong>: the target your Main is measured on.</>,
          <><strong>Distance</strong>: each weapon at its full-damage range, or all at one distance.</>,
          <><strong>Weak spot hits</strong>: the share of your hits on weak spots.</>,
          <><strong>Main DPS</strong>: sustained damage per second, with burst under it.</>,
          <><strong>Backup</strong> and <strong>Demonic</strong>.</>,
          <><strong>Time to kill</strong>: how long the reference enemies last.</>,
        ]}
      />
      <GuideFigure
        id="bar"
        alt="The bar at the bottom of a phone screen, with Main DPS and a Results button."
        legend={[
          <>Your <strong>Main DPS</strong> while the results are off screen.</>,
          <><strong>Results</strong>: jumps down to them.</>,
        ]}
      />

      <h2 className={styles.heading}>Make it better</h2>
      <p className={styles.text}>
        <strong>Better swaps</strong> suggests single changes. <strong>Build the rest around these weapons</strong>{" "}
        builds everything else around your weapons, for your attributes and Gnosis. Pick a playstyle first if you have
        one: the builder then follows its distance and its rules. <strong>Apply</strong> changes your build, and the
        browser's Back button brings your old one back.
      </p>
      <GuideFigure
        id="swaps"
        alt="Better swaps, with two suggested changes and their Apply buttons."
        legend={[
          <>One change and how much it adds to your <strong>Main DPS</strong>.</>,
          <><strong>Apply</strong>: makes that change.</>,
        ]}
      />
      <GuideFigure
        id="builder"
        alt="The builder's proposal, with its new Main DPS and the slots it changes."
        legend={[
          <>The new <strong>Main DPS</strong>, and how much it adds.</>,
          "Each slot it changes, from yours to its pick.",
          <><strong>Apply</strong>: takes the whole build. The browser's Back brings yours back.</>,
          <><strong>Cancel</strong>: keeps your build.</>,
        ]}
      />

      <h2 className={styles.heading}>Share your build</h2>
      <p className={styles.text}>
        The address always holds your whole build, and <strong>Copy link</strong> copies it. A link made for an older
        version of the game, or with items that have changed, opens your build with notes.
      </p>
      <GuideFigure
        id="share"
        alt="The top of the planner, with Copy link and the notes for an older link."
        legend={[
          <><strong>Copy link</strong>: copies the address, which holds your whole build.</>,
          <><strong>About this link</strong>: what changed since the link was made.</>,
          <><strong>Dismiss</strong>: hides the notes.</>,
        ]}
      />

      <h2 className={styles.heading}>Torments</h2>
      <p className={styles.text}>
        Every Torment has three best builds for each playstyle, for a Crowd and for a Boss, each with a different Main
        weapon. They use every item, so a build may have one you have not unlocked yet. Choose the Torment from the
        list, and <strong>Open in planner</strong> opens a build in the planner. See{" "}
        <Link to="/torments">Torments</Link>.
      </p>
      <GuideFigure
        id="torments"
        alt="A Torment's settings and its first best build."
        legend={[
          <><strong>Crowd</strong> or <strong>Boss</strong>: the target the builds are for.</>,
          <><strong>Style</strong>: the playstyle the builds follow. Each Torment has its own default.</>,
          "One of the three best builds.",
          <><strong>Open in planner</strong>: loads it into the planner.</>,
        ]}
      />

      <h2 className={styles.heading}>Witch Vaults</h2>
      <p className={styles.text}>
        Every Witch Vault has its timer, guardians and enemies, and up to three best builds for each playstyle. These
        use only items unlocked by the Gnosis the vault needs. Items we have no unlock data for count as available. See{" "}
        <Link to="/vaults">Vaults</Link>.
      </p>
      <GuideFigure
        id="vaults"
        alt="A vault's Gnosis, timer, guardians and enemies, the playstyles and its first best build."
        legend={[
          "The Gnosis the vault needs, its timer, guardians and enemies.",
          <><strong>Style</strong>: the playstyle the builds follow. Each vault has its own default.</>,
          <><strong>Vault DPS</strong>: what a build's Main does on average against the vault's enemies.</>,
          <><strong>Open in planner</strong>: loads it into the planner.</>,
        ]}
      />

      <h2 className={styles.heading}>Wailing Tower</h2>
      <p className={styles.text}>
        <Link to="/tower">Tower</Link> ranks the Corrupted Arcana for the build in your planner, cheapest first. Mark
        the ones you take, and the rest are ranked again.
      </p>
      <GuideFigure
        id="tower"
        alt="The Tower's ranking for the planner's build, with one Corrupted Arcanum taken."
        legend={[
          "Your build, from the planner.",
          <>How much the Arcana cost you: <strong>Free</strong> ones come first, <strong>Severe</strong> ones last.</>,
          <><strong>Take</strong>: marks one you took.</>,
          <><strong>New expedition</strong>: clears everything you marked.</>,
        ]}
      />

      <h2 className={styles.heading}>Library and How it's calculated</h2>
      <p className={styles.text}>
        The <Link to="/library">Library</Link> has every weapon, item and enemy with its numbers.{" "}
        <Link to="/math">How it's calculated</Link> has the formulas and the assumptions.
      </p>
      <GuideFigure
        id="library"
        alt="The Library's weapons table, with categories, search and sortable columns."
        legend={[
          "The categories: every kind of item, and the enemies.",
          <><strong>Search</strong> and filters.</>,
          "Click a column's name to sort by it.",
          "One row per weapon, with its numbers.",
        ]}
      />
    </section>
  );
}
