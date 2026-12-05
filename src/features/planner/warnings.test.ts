import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import type { EngineWarning } from "../../engine";
import { warningText } from "./warnings";

const text = (warning: EngineWarning) => warningText(warning, gameData);

describe("warningText", () => {
  it("says an unknown item is not in the game data", () => {
    expect(text({ code: "unknownItem", slug: "no-such-thing" })).toBe('"no-such-thing" is not in the game data.');
  });

  it("says no enemy is chosen when the unknown item has no slug", () => {
    expect(text({ code: "unknownItem" })).toBe("No enemy is chosen, so the Crowd is measured.");
  });

  it("names the item for a wrong slot", () => {
    expect(text({ code: "wrongSlot", slug: "midas" })).toBe("Midas does not fit its slot.");
  });

  it("names the item equipped twice", () => {
    expect(text({ code: "duplicateItem", slug: "midas" })).toBe("Midas is equipped twice; the second one does not count.");
  });

  it("names the bead that does not fit the Rosary", () => {
    expect(text({ code: "tooManyBeads", slug: "bead-of-cain" }))
      .toBe("Bead of Cain does not fit in the Rosary at this Gnosis level and does not count.");
  });

  it("lists the unmet bead requirements", () => {
    expect(text({ code: "beadRequirementsUnmet", slug: "acute-ailment-bead" }))
      .toBe("Acute Ailment Bead needs Witchery 30; it does not count.");
  });

  it("says the tier was clamped", () => {
    expect(text({ code: "tierClamped", slug: "midas" })).toBe("Midas: that tier does not exist; the nearest one is used.");
  });

  it("says the Mysterium level was clamped", () => {
    expect(text({ code: "mysteriumClamped", slug: "midas" }))
      .toBe("Midas: that Mysterium level does not exist; the nearest one is used.");
  });

  it("says the variant is unavailable", () => {
    expect(text({ code: "variantUnavailable", slug: "husk" })).toBe("Husk has no such variant; it is measured as normal.");
  });

  it("says Torment Alpha takes 3 modifiers", () => {
    expect(text({ code: "tooManyAlphaModifiers" })).toBe("Torment Alpha takes 3 modifiers; the extra ones do not count.");
  });

  it("says two Alpha modifiers cancel out", () => {
    expect(text({ code: "incompatibleAlphaModifiers" })).toBe("Two of the chosen Alpha modifiers cancel each other out.");
  });

  it("says a weapon cannot crit", () => {
    expect(text({ code: "critOnlyNoCrit", slug: "midas" }))
      .toBe("Midas cannot crit, so it deals no damage while only critical hits count.");
  });

  it("falls back to the slug for a name that is not in the data and never says undefined", () => {
    expect(text({ code: "wrongSlot", slug: "zzz" })).toBe("zzz does not fit its slot.");
    for (const code of ["wrongSlot", "duplicateItem", "tooManyBeads", "beadRequirementsUnmet", "tierClamped",
      "mysteriumClamped", "variantUnavailable", "critOnlyNoCrit"] as const) {
      expect(text({ code })).not.toContain("undefined");
    }
  });
});
