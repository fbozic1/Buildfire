import { z } from "zod";
import { SlugSchema } from "../../data/schema";
import stored from "../../data/0.9.6/vault-builds.json";
import type { TormentStyle } from "../optimizer/styles";
import type { VaultBuild } from "./model";

// Not imported by the optimizer worker: only the Vaults page loads this file.
const SlugOrNull = SlugSchema.nullable();
const PickSchema = z.object({
  main: SlugSchema,
  backup: SlugOrNull,
  demonic: SlugOrNull,
  lightSpell: SlugOrNull,
  heavySpell: SlugOrNull,
  relic: SlugOrNull,
  fetish: SlugOrNull,
  ring: SlugOrNull,
  beads: z.array(SlugSchema),
});
const BuildSchema = z.object({ pick: PickSchema, score: z.number().finite().nonnegative(), prophecies: z.array(SlugSchema) });
const StylesSchema = z.object({ long: z.array(BuildSchema), close: z.array(BuildSchema), hitAndRun: z.array(BuildSchema) });
export const StoredVaultsSchema = z.object({
  gameVersion: z.string(),
  weakSpot: z.number(),
  vaults: z.record(z.string(), StylesSchema),
});
export type StoredVaults = z.infer<typeof StoredVaultsSchema>;

export const storedVaultFile: StoredVaults = StoredVaultsSchema.parse(stored);

/** The precomputed builds of a Witch Vault for a playstyle; null for an unknown vault. */
export function storedVaultBuilds(id: string, style: TormentStyle): VaultBuild[] | null {
  return storedVaultFile.vaults[id]?.[style] ?? null;
}
