// The parts of a scene of cells as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the flat panel reports at the scene's start on a phone
// and an iPad: the same IDs in the same order, the card's dots, signs, mirror and ⟳ among them, but
// the lines paper folds along, which come and go with the state; and none of them hidden by a step.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import { parts } from "../../kinds/cells/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { flatVectors, named, PANEL } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";

// The lines the paper folds along, which follow the state.
const drawingOwn = /^[vh]\d+$/;

describe("the parts of the kind", () => {
  test.each(flatVectors.map(({ file, scene }) => [file, scene] as const))(
    "are those the flat panel reports at the start of %s",
    (_file, scene) => {
      const ids = parts(scene).map((p) => p.id);
      for (const width of [PANEL, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = flatParts(scene, kind.start(scene), l, "en")
          .map((p) => p.id)
          .filter((id) => !drawingOwn.test(id));
        expect(ids).toEqual(panel);
      }
    },
  );

  test("name a side by its kind, an option, a walker and a piece, and hide none for a step", () => {
    const key = named("cutting-key");
    const of = new Map(parts(key).map((p) => [p.id, p.of]));
    expect([of.get("B2"), of.get("thing-nut"), of.get("v2:B"), of.get("option-b")]).toEqual([
      "cell",
      "thing",
      "side",
      "option",
    ]);
    expect(parts(key, ["option-b"])).toEqual(parts(key));
    const strip = new Map(parts(named("paths-key-strip")).map((p) => [p.id, p.of]));
    expect([strip.get("figure"), strip.get("strip-play"), strip.get("arrow-1")]).toEqual([
      "walker",
      "play",
      "arrow",
    ]);
    expect(
      parts(named("pieces-key"))
        .filter((p) => p.of === "piece")
        .map((p) => p.id),
    ).toEqual(["figure-a", "figure-b", "figure-c", "figure-d"]);
    const card = parts(named("mirror-and-turn-riddle")).filter((p) => p.of !== "cell");
    expect(card.map((p) => [p.id, p.of])).toEqual([
      ["sign-1", "sign"],
      ["mirror", "mirror"],
      ["turn", "turn"],
      ["option-a", "option"],
      ["option-b", "option"],
      ["option-c", "option"],
    ]);
  });
});
