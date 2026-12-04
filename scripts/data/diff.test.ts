// @vitest-environment node
import { expect, it } from "vitest";
import { diffDataSets, formatDiff } from "./diff";

it("reports added, removed and changed items", () => {
  const diff = diffDataSets(
    { weapons: [{ slug: "midas", damage: 11 } as never, { slug: "echo", damage: 95 } as never] },
    { weapons: [{ slug: "midas", damage: 10 } as never, { slug: "oracle", damage: 160 } as never] });
  expect(diff.weapons).toEqual({ added: ["oracle"], removed: ["echo"], changed: [{ slug: "midas", fields: ["damage"] }] });
  const text = formatDiff(diff);
  expect(text).toContain("weapons: +1 −1 ~1");
  expect(text).toContain("~ midas: damage");
});
it("treats a collection missing before as all added", () =>
  expect(diffDataSets({}, { beads: [{ slug: "a" }] }).beads).toEqual({ added: ["a"], removed: [], changed: [] }));
