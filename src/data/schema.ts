import { z } from "zod";

// Base schemas. Later tasks append further schemas below; these types are the single source of data types.

export const ElementSchema = z.enum(["Fire", "Earth", "Water", "Air"]);
export type Element = z.infer<typeof ElementSchema>;

export const AttributeSchema = z.enum(["Flesh", "Blood", "Mind", "Witchery", "Arsenal", "Faith"]);
export type Attribute = z.infer<typeof AttributeSchema>;

export const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const RequirementSchema = z.object({
  attribute: AttributeSchema,
  value: z.number().int().positive(),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const EffectUnitSchema = z.enum(["%", "s", "m", "HP", "x", ""]);

export const EffectLineSchema = z.object({
  label: z.string().min(1),
  upTo: z.boolean(),
  values: z.array(z.number()).min(1),
  unit: EffectUnitSchema,
});
export type EffectLine = z.infer<typeof EffectLineSchema>;
