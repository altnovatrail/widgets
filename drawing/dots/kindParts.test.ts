// The parts of a scene of dots as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports on a phone's sheet, the test host and
// an iPad, at the start and at every state the vector's sequences reach: the same IDs in the same
// order on every scene vector, a state's copies kept after them.
import { describe, expect, test } from "vitest";
import { copyPart } from "../../kinds/dots/copies.ts";
import { parts } from "../../kinds/dots/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { bySize } from "./copies.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, sized, stateLaid } from "./showing.ts";
import { allVectors, bandsNamed, named, PANEL, sticksNamed, textNamed } from "./vectors.fixture.ts";

describe("the parts of the kind", () => {
  test.each(allVectors.map(({ file, scene, states }) => [file, scene, states] as const))(
    "are those the panel reports at every state of %s",
    (_file, scene, states) => {
      const ids = parts(scene).map((p) => p.id);
      for (const width of [PANEL, PAGE_WIDTH, 1024]) {
        for (const state of states) {
          const l = sized(layout(scene, width), scene, state);
          const held = heldOf(scene, state);
          const panel = shownParts(l, held, stateLaid(l, held), "en").map((p) => p.id);
          const kept = [...held.kept].sort(bySize).map(copyPart);
          expect([...ids, ...kept], String(width)).toEqual(panel);
        }
      }
    },
  );

  test("name the key's pieces, points, stretches, box and copies, and hide only the row of options and its things", () => {
    const key = named("dots-lesson-key-copies");
    const all = parts(key);
    expect(all.map((p) => p.id)).toEqual([
      "piece-1",
      "piece-2",
      "piece-3",
      "point:T",
      "point:A",
      "point:P",
      "point:Q",
      "point:B",
      "seg:T-A",
      "seg:T-P",
      "seg:T-Q",
      "seg:T-B",
      "seg:A-P",
      "seg:P-Q",
      "seg:Q-B",
      "box",
      "box-3",
      "box-5",
      "box-6",
      "box-7",
      "copies",
      "copy-new",
    ]);
    expect(new Set(all.map((p) => p.of))).toEqual(
      new Set(["piece", "point", "stretch", "box", "item", "copies", "copy"]),
    );
    expect(parts(key, ["piece-1", "copies"])).toEqual(all);
    expect(parts(key, ["piece-1", "box-6"])).toEqual(all.filter((p) => p.id !== "box-6"));
    // The riddle keeps no copies; Шкатулка's flag does, and its line A–O–C is two stretches.
    expect(parts(named("dots-lesson-riddle")).map((p) => p.id)).not.toContain("copies");
    expect(parts(named("dots-lesson-flag-copies")).map((p) => p.id)).toEqual(
      expect.arrayContaining(["seg:A-O", "seg:O-C", "copies", "copy-new"]),
    );
  });

  test("name each band and then its sides, each place of sticks and the cells, each symbol and then its places", () => {
    const fork = parts(bandsNamed("dots-lesson-fork"));
    expect(fork.slice(0, 6).map((p) => [p.id, p.of])).toEqual([
      ["band-a", "band"],
      ["band-a:1", "side"],
      ["band-a:2", "side"],
      ["band-a:3", "side"],
      ["band-a:4", "side"],
      ["band-b", "band"],
    ]);
    const sticks = parts(sticksNamed("matchsticks-lesson-key-notebook"));
    expect(sticks.some((p) => p.of === "place")).toBe(true);
    expect(sticks.some((p) => p.of === "cell")).toBe(true);
    const text = parts(textNamed("matchsticks-sum-answer-fix"));
    expect(text[0]).toEqual({ id: "s1", of: "symbol" });
    expect(text[1]).toEqual({ id: "s1:top", of: "symbol-place" });
  });
});
