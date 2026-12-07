const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

/** True only when the game's value differs from the wiki's beyond the wiki's own rounding or cutting. */
export function differsFromWiki(game: number, wiki: number): boolean {
  const d = decimals(wiki);
  const f = 10 ** d;
  const rounded = Math.round(game * f) / f;
  const cut = Math.trunc(game * f) / f;
  return !(Math.abs(rounded - wiki) < 1e-9 || Math.abs(cut - wiki) < 1e-9);
}
