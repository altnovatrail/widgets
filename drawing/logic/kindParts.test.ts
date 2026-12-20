// The parts of a scene of logic as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports on a phone's sheet, the test host and
// an iPad, at the start and at every state the vector's sequences reach: the same IDs in the same
// order on every scene vector.
import { describe, expect, test } from "vitest";
import { parts } from "../../kinds/logic/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { layout } from "./layout.ts";
import { shownParts } from "./showing.ts";
import { named, PANEL, vectors } from "./vectors.fixture.ts";

describe("the parts of the kind", () => {
  test.each(vectors.map(({ file, scene, states }) => [file, scene, states] as const))(
    "are those the panel reports at every state of %s",
    (_file, scene, states) => {
      const ids = parts(scene).map((p) => p.id);
      for (const width of [PANEL, PAGE_WIDTH, 1024]) {
        const l = layout(scene, width);
        for (const state of states) {
          const panel = shownParts(scene, state, l, "en").map((p) => p.id);
          expect(ids, String(width)).toEqual(panel);
        }
      }
    },
  );

  test("name the key's table, its slots under the things and the box, and hide only the row of options and its items", () => {
    const key = named("logic-lesson-key");
    const ids = parts(key).map((p) => p.id);
    expect(ids.slice(0, 6)).toEqual([
      "head:kit",
      "head:remy",
      "head:zuri",
      "head:drum",
      "head:kite",
      "head:robot",
    ]);
    expect(ids).toContain("cell:kit:robot");
    expect(ids.slice(-7)).toEqual([
      "slot:drum",
      "slot:kite",
      "slot:robot",
      "box",
      "box-kit",
      "box-remy",
      "box-zuri",
    ]);
    expect(parts(key, ["row:kit", "slot:drum"]).map((p) => p.id)).toEqual(ids);
    expect(parts(key, ["row:kit", "box-remy"]).map((p) => p.id)).toEqual(
      ids.filter((id) => id !== "box-remy"),
    );
  });

  test("name the fork's places and the slot of every place, Una's given one too; its answer's places and no slot", () => {
    expect(parts(named("logic-lesson-fork")).map((p) => [p.id, p.of])).toEqual([
      ["1", "place"],
      ["2", "place"],
      ["3", "place"],
      ["4", "place"],
      ["slot:1", "slot"],
      ["slot:2", "slot"],
      ["slot:3", "slot"],
      ["slot:4", "slot"],
      ["box", "box"],
      ["box-lio", "item"],
      ["box-mae", "item"],
      ["box-teo", "item"],
    ]);
    expect(parts(named("logic-lesson-fork-answer")).map((p) => p.id)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "box",
      "box-lio",
      "box-mae",
      "box-teo",
    ]);
  });
});
