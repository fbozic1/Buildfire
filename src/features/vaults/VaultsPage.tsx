import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { gameData } from "../../data";
import type { TormentStyle } from "../optimizer/styles";
import { findVault } from "./model";
import { VaultDetails } from "./VaultDetails";
import { VaultList } from "./VaultList";
import styles from "./Vaults.module.css";

/** Holds the chosen style of one vault; keyed by vault id, so changing the vault goes back to its default style. */
function VaultView({ id }: { id: string }) {
  const vault = findVault(id, gameData);
  // null until the player chooses: then the style is the vault's default.
  const [chosen, setChosen] = useState<TormentStyle | null>(null);
  if (!vault) {
    return (
      <div className={styles.details}>
        <h1>Unknown vault</h1>
        <Link to="/vaults">See all vaults</Link>
      </div>
    );
  }
  return <VaultDetails vault={vault} style={chosen ?? vault.defaultStyle} onStyle={setChosen} />;
}

export function VaultsPage() {
  const { id = "" } = useParams();
  // A hand-typed id in another case goes to the lowercase path; an unknown id still gets its message.
  if (id !== id.toLowerCase()) return <Navigate to={`/vaults/${id.toLowerCase()}`} replace />;
  return (
    <div className={styles.page}>
      <VaultList />
      <VaultView key={id} id={id} />
    </div>
  );
}
