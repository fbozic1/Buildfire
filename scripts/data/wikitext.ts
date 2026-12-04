import type { Attribute, EffectLine, Requirement } from "../../src/data/schema";

const ENTITIES: Record<string, string> = {
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

/** Converts wiki markup to plain text. `<br>` becomes a newline; links, bold/italic and entities are unwrapped. */
export function wikitextToPlain(src: string): string {
  return src
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'{2,}/g, "")
    .replace(/&(?:lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

/** Plain-text lines of the markup, with empty lines dropped. */
export function splitLines(src: string): string[] {
  return wikitextToPlain(src)
    .split("\n")
    .filter((line) => line !== "");
}

const REQUIREMENT_RE = /^(Flesh|Blood|Mind|Witchery|Arsenal|Faith)\s+(\d+)$/;

export function parseRequirements(src: string): Requirement[] {
  return splitLines(src).map((line) => {
    const match = REQUIREMENT_RE.exec(line);
    if (!match) throw new Error(`Unrecognized requirement: ${line}`);
    return { attribute: match[1] as Attribute, value: Number(match[2]) };
  });
}

const EFFECT_LINE_RE = /^([^:]+):\s*(up to\s+)?(.+)$/i;
const EFFECT_VALUE_RE = /^([+-]?\d+(?:\.\d+)?)\s*(%|s|m|HP|x)?$/;

/** Parses "Label: +10% / +13%" style effect lines; returns null when the line is not of that shape. */
export function parseEffectLine(line: string): EffectLine | null {
  const match = EFFECT_LINE_RE.exec(line.trim());
  if (!match) return null;
  const label = (match[1] ?? "").trim();
  if (label === "") return null;
  const values: number[] = [];
  let unit: string | undefined;
  for (const part of (match[3] ?? "").replace(/\u2212/g, "-").split("/")) {
    const value = EFFECT_VALUE_RE.exec(part.trim());
    if (!value) return null;
    const partUnit = value[2] ?? "";
    if (unit !== undefined && unit !== partUnit) return null;
    unit = partUnit;
    values.push(Number(value[1]));
  }
  return { label, upTo: match[2] !== undefined, values, unit: (unit ?? "") as EffectLine["unit"] };
}

const SCALES_WITH_RE = /\bgrows with (Flesh|Blood|Mind|Witchery|Arsenal|Faith)\b/;

/** Finds the attribute named by a "... grows with <Attribute>" line, if any. */
export function parseScalesWith(lines: string[]): Attribute | null {
  for (const line of lines) {
    const match = SCALES_WITH_RE.exec(line);
    if (match) return match[1] as Attribute;
  }
  return null;
}
