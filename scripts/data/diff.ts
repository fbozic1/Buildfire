import { COLLECTION_KEYS, type CollectionKey } from "../../src/data/schema";

export type DataSet = Partial<Record<CollectionKey, { slug: string }[]>>;
export type DataDiff = Partial<
  Record<CollectionKey, { added: string[]; removed: string[]; changed: { slug: string; fields: string[] }[] }>
>;

/** Compare two data sets per collection; top-level fields are compared by their JSON form. */
export function diffDataSets(prev: DataSet, next: DataSet): DataDiff {
  const diff: DataDiff = {};
  for (const key of COLLECTION_KEYS) {
    const nextItems = next[key];
    if (!nextItems) continue;
    const prevBySlug = new Map((prev[key] ?? []).map((item) => [item.slug, item as Record<string, unknown>]));
    const nextSlugs = new Set(nextItems.map((item) => item.slug));
    const added: string[] = [];
    const changed: { slug: string; fields: string[] }[] = [];
    for (const item of nextItems) {
      const before = prevBySlug.get(item.slug);
      if (!before) { added.push(item.slug); continue; }
      const after = item as Record<string, unknown>;
      const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])]
        .filter((field) => JSON.stringify(before[field]) !== JSON.stringify(after[field]));
      if (fields.length > 0) changed.push({ slug: item.slug, fields });
    }
    const removed = [...prevBySlug.keys()].filter((slug) => !nextSlugs.has(slug));
    diff[key] = { added, removed, changed };
  }
  return diff;
}

export function formatDiff(diff: DataDiff): string {
  const lines: string[] = [];
  for (const key of COLLECTION_KEYS) {
    const entry = diff[key];
    if (!entry) continue;
    lines.push(`${key}: +${entry.added.length} −${entry.removed.length} ~${entry.changed.length}`);
    for (const slug of entry.added) lines.push(`  + ${slug}`);
    for (const slug of entry.removed) lines.push(`  − ${slug}`);
    for (const change of entry.changed) lines.push(`  ~ ${change.slug}: ${change.fields.join(", ")}`);
  }
  return lines.join("\n");
}
