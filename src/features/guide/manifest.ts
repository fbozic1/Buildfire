import { z } from "zod";

export const SHOT_IDS = [
  "gnosis",
  "weapons",
  "picker",
  "attributes",
  "results",
  "bar",
  "swaps",
  "builder",
  "share",
  "torments",
  "vaults",
  "tower",
  "library",
] as const;

export type ShotId = (typeof SHOT_IDS)[number];

export const MARKER_COUNTS: Readonly<Record<ShotId, number>> = {
  gnosis: 2,
  weapons: 6,
  picker: 3,
  attributes: 3,
  results: 6,
  bar: 2,
  swaps: 2,
  builder: 4,
  share: 3,
  torments: 4,
  vaults: 4,
  tower: 4,
  library: 4,
};

export const PHONE_MEDIA = "(max-width: 900px)";

/** Position in percent (0-100) of the crop. */
export type Marker = { n: number; x: number; y: number };
/** Width and height in CSS px. */
export type Variant = { file: string; width: number; height: number; markers: Marker[] };
export type Manifest = Record<ShotId, { desktop: Variant; phone: Variant }>;

const markerSchema = z.object({
  n: z.number().int().positive(),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});

const variantSchema = z.object({
  file: z.string().regex(/^[a-z]+-(desktop|phone)\.webp$/),
  width: z.number().positive(),
  height: z.number().positive(),
  markers: z.array(markerSchema),
});

const shotSchema = z.object({ desktop: variantSchema, phone: variantSchema });

const manifestSchema = z
  .object(Object.fromEntries(SHOT_IDS.map((id) => [id, shotSchema])) as Record<ShotId, typeof shotSchema>)
  .strict()
  .superRefine((manifest, ctx) => {
    for (const id of SHOT_IDS) {
      for (const kind of ["desktop", "phone"] as const) {
        const numbers = manifest[id][kind].markers.map((m) => m.n);
        const expected = Array.from({ length: MARKER_COUNTS[id] }, (_, i) => i + 1);
        if (numbers.length !== expected.length || numbers.some((n, i) => n !== expected[i])) {
          ctx.addIssue({
            code: "custom",
            path: [id, kind, "markers"],
            message: `markers must be numbered 1..${MARKER_COUNTS[id]} in order`,
          });
        }
      }
    }
    if (manifest.bar.desktop.file !== manifest.bar.phone.file) {
      ctx.addIssue({ code: "custom", path: ["bar"], message: "bar must use the same file on both" });
    }
  });

export function parseManifest(raw: unknown): Manifest {
  return manifestSchema.parse(raw) as Manifest;
}
