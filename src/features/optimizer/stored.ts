import { z } from "zod";
import type { TormentId } from "../../engine";
import { SlugSchema } from "../../data/schema";
import stored from "../../data/0.9.6/torment-builds.json";
import type { TormentBuild, TormentTarget } from "./model";

// Not imported by the optimizer worker: only the Torments page loads this file.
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
const BuildSchema = z.object({ pick: PickSchema, score: z.number().finite().nonnegative() });
const TargetsSchema = z.object({ crowd: z.array(BuildSchema), boss: z.array(BuildSchema) });
export const StoredTormentsSchema = z.object({
  gameVersion: z.string(),
  weakSpot: z.number(),
  torments: z.object({
    i: TargetsSchema, ii: TargetsSchema, iii: TargetsSchema, iv: TargetsSchema,
    v: TargetsSchema, vi: TargetsSchema, vii: TargetsSchema, viii: TargetsSchema,
  }),
});
export type StoredTorments = z.infer<typeof StoredTormentsSchema>;

export const storedTormentFile: StoredTorments = StoredTormentsSchema.parse(stored);

/** The precomputed builds for the default settings: the Torment's default style, its default locks and the default weak spot; null for Alpha. */
export function storedTormentBuilds(torment: TormentId, target: TormentTarget): TormentBuild[] | null {
  if (torment === "alpha") return null;
  return storedTormentFile.torments[torment][target];
}
