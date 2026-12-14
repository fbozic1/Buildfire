import { Link, NavLink, useLocation } from "react-router";
import { CURRENT_GAME_VERSION } from "../data/version";
import { CopyLinkButton } from "../features/planner/CopyLinkButton";
import { isPlannerPath } from "../features/planner/routes";
import styles from "./Header.module.css";

const NAV_ITEMS = [
  { to: "/planner", label: "Planner" },
  { to: "/torments", label: "Torments" },
  { to: "/vaults", label: "Vaults" },
  { to: "/tower", label: "Tower" },
  { to: "/library", label: "Library" },
  { to: "/guide", label: "Guide" },
];

export function Header() {
  const { pathname } = useLocation();
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand}>Buildfire</Link>
      <nav aria-label="Main" className={styles.nav}>
        {NAV_ITEMS.map((item) => item.to === "/planner" ? (
          // The planner also lives on "/" and on every build link, so NavLink's own match is too narrow.
          <Link
            key={item.to}
            to={item.to}
            aria-current={isPlannerPath(pathname) ? "page" : undefined}
            className={isPlannerPath(pathname) ? `${styles.link} ${styles.active}` : styles.link}
          >
            {item.label}
          </Link>
        ) : (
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
