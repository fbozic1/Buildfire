import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { indexData } from "./lookup";

describe("indexData", () => {
  it("indexes the game-file weapons and enemies by slug", () => {
    const index = indexData(gameData);
    expect(index.gameWeapons.size).toBe(gameData.weapons.length);
    expect(index.gameEnemies.size).toBe(gameData.enemies.length);
    expect(index.gameWeapons.get("koschei")?.slug).toBe("koschei");
    expect(index.gameWeapons.get("koschei")).toBe(gameData.game.weapons.find((w) => w.slug === "koschei"));
    expect(index.gameEnemies.get("husk")?.slug).toBe("husk");
    expect(index.gameEnemies.get("husk")).toBe(gameData.game.enemies.find((e) => e.slug === "husk"));
  });
});
