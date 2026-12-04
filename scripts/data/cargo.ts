import type { CargoRow } from "./types";

export const USER_AGENT = "BuildfirePlanner/0.1 (fan-made build calculator)";
const API_URL = "https://witchfire.wiki.gg/api.php";

type CargoResponse = { error?: { info?: string }; cargoquery?: { title: CargoRow }[] };

/** Fetch every row of one Cargo table, paging while a full page comes back. */
export async function fetchCargoTable(
  table: string,
  fields: readonly string[],
  opts: { fetchImpl?: typeof fetch; pageSize?: number } = {},
): Promise<CargoRow[]> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const pageSize = opts.pageSize ?? 500;
  const rows: CargoRow[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const params = new URLSearchParams({
      action: "cargoquery",
      format: "json",
      tables: table,
      fields: fields.join(","),
      limit: String(pageSize),
      offset: String(offset),
    });
    const response = await fetchImpl(`${API_URL}?${params.toString()}`, { headers: { "User-Agent": USER_AGENT } });
    if (!response.ok) throw new Error(`Cargo ${table}: HTTP ${response.status}`);
    const body = (await response.json()) as CargoResponse;
    if (body.error) throw new Error(`Cargo ${table}: ${body.error.info ?? "unknown error"}`);
    const batch = (body.cargoquery ?? []).map((entry) => entry.title);
    rows.push(...batch);
    if (batch.length < pageSize) return rows;
  }
}
