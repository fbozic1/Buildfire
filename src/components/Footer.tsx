import { Link } from "react-router";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p>Fan-made, not affiliated with The Astronauts.</p>
      <p>
        Game data: <a href="https://witchfire.wiki.gg">Witchfire Wiki</a> (
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) and numbers from the game's files.
      </p>
      <p>
        <Link to="/math">How it's calculated</Link>
      </p>
    </footer>
  );
}
