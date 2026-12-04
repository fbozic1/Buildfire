// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { USER_AGENT, fetchCargoTable } from "./cargo";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const page = (...names: string[]) => json({ cargoquery: names.map((name) => ({ title: { page: name, name } })) });

describe("fetchCargoTable", () => {
  it("requests one page with limit, offset and User-Agent", async () => {
    const fetchImpl = vi.fn(async () => page("A"));
    expect(await fetchCargoTable("Weapons", ["_pageName=page", "name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .toEqual([{ page: "A", name: "A" }]);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("tables=Weapons"); expect(url).toContain("limit=500"); expect(url).toContain("offset=0");
    expect(new Headers(init.headers).get("User-Agent")).toBe(USER_AGENT);
  });
  it("pages while a full page comes back", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(page("A", "B")).mockResolvedValueOnce(page("C"));
    const rows = await fetchCargoTable("Beads", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch, pageSize: 2 });
    expect(rows.map((r) => r.name)).toEqual(["A", "B", "C"]);
    expect(String(fetchImpl.mock.calls[1]?.[0])).toContain("offset=2");
  });
  it("throws on API errors", async () => {
    const fetchImpl = vi.fn(async () => json({ error: { info: "Table X not found" } }));
    await expect(fetchCargoTable("Weapons", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toThrow("Cargo Weapons: Table X not found");
  });
  it("throws on HTTP errors", async () => {
    const fetchImpl = vi.fn(async () => json({}, 503));
    await expect(fetchCargoTable("Weapons", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toThrow("Cargo Weapons: HTTP 503");
  });
  it.each(["{}", "null", '{"cargoquery":"none"}', '{"cargoquery":[{}]}'])("throws on the malformed response %s", async (body) => {
    const fetchImpl = vi.fn(async () => new Response(body));
    await expect(fetchCargoTable("Weapons", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toThrow("Cargo Weapons: malformed response");
  });
  it("throws on invalid JSON", async () => {
    const fetchImpl = vi.fn(async () => new Response("<!DOCTYPE html><title>Server error</title>"));
    await expect(fetchCargoTable("Weapons", ["name"], { fetchImpl: fetchImpl as unknown as typeof fetch }))
      .rejects.toThrow("Cargo Weapons: invalid JSON");
  });
});
