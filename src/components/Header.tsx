import { Link, NavLink } from "react-router";
import { CURRENT_GAME_VERSION } from "../data/version";
import { CopyLinkButton } from "../features/planner/CopyLinkButton";
import styles from "./Header.module.css";

const NAV_ITEMS = [
  { to: "/planner", label: "Planner" },
  { to: "/torments", label: "Torments" },
  { to: "/library", label: "Library" },
];

export function Header() {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand}>Buildfire</Link>
      <nav aria-label="Main" className={styles.nav}>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className={styles.end}>
        <CopyLinkButton />
        <span className={styles.version}>game v{CURRENT_GAME_VERSION} · wiki + game files</span>
      </div>
    </header>
  );
}
