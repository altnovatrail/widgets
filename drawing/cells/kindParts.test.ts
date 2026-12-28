// The parts of a scene of cells as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the flat panel reports at the scene's start on a phone
// and an iPad: the same IDs in the same order, the card's dots, signs, mirror and ⟳ among them, but
// the lines paper folds along, which come and go with the state; the rows and the columns of a square
// to fill among them, on the tasks a lesson gives seen flat too; and only the row of options, the options and
// the pieces hidden by a step.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Scene } from "../../kinds/cells/kind.ts";
import { parts } from "../../kinds/cells/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { flat, flatVectors, named, PANEL } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";

// The lines the paper folds along, which follow the state; a grid's lines to choose are the kind's.
const drawingOwn = (scene: Scene, id: string): boolean =>
  /^[vh]\d+$/.test(id) && !scene.operations.some(({ op }) => op.name === "lines");

describe("the parts of the kind", () => {
  test.each(flatVectors.map(({ file, scene }) => [file, scene] as const))(
    "are those the flat panel reports at the start of %s",
    (_file, scene) => {
      const ids = parts(scene).map((p) => p.id);
      for (const width of [PANEL, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = flatParts(scene, kind.start(scene), l, "en")
          .map((p) => p.id)
          .filter((id) => !drawingOwn(scene, id));
        expect(ids).toEqual(panel);
      }
    },
  );

  // The host refuses a widget whose part says more, so a picture of many quarters says its halves.
  test("say themselves within the protocol's 200 characters, in both languages", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of flatVectors) {
      const l = flatLayout(scene, PANEL);
      for (const lang of ["en", "ru"] as const) {
        for (const { id, label } of flatParts(scene, kind.start(scene), l, lang)) {
          expect(label.length, `${file} ${id} ${lang}`).toBeGreaterThan(0);
          expect(label.length, `${file} ${id} ${lang}`).toBeLessThanOrEqual(200);
        }
      }
    }
  });

  // The tasks the lesson of rows and columns gives to solve alone, which a module sees flat.
  test.each([
    "rows-and-columns-toys-bottom-row",
    "rows-and-columns-moon-square-triangle",
    "rows-and-columns-pond-four",
  ])("are those the flat panel reports at the start of %s seen flat", (file) => {
    const scene = flat(file);
    const panel = flatParts(scene, kind.start(scene), flatLayout(scene, PANEL), "en");
    expect(parts(scene).map((p) => p.id)).toEqual(panel.map((p) => p.id));
  });

  test("name a square's rows from the top and its columns from the left, before the row of options", () => {
    const square = parts(named("rows-and-columns-fork")).filter(
      (p) => p.of === "row" || p.of === "column" || p.of === "box",
    );
    expect(square.map((p) => [p.id, p.of])).toEqual([
      ...["A", "B", "C", "D"].map((r) => [`row-${r}`, "row"]),
      ...[1, 2, 3, 4].map((c) => [`column-${c}`, "column"]),
      ["box", "box"],
      ...["bell", "drum", "kite", "balloon"].map((t) => [`box-${t}`, "box"]),
    ]);
  });

  test("name a side by its kind, an option, a walker and a piece, and hide an option alone of them", () => {
    const key = named("cutting-key");
    const of = new Map(parts(key).map((p) => [p.id, p.of]));
    expect([of.get("B2"), of.get("thing-nut"), of.get("v2:B"), of.get("option-b")]).toEqual([
      "cell",
      "thing",
      "side",
      "option",
    ]);
    expect(parts(key, ["B2", "thing-nut", "v2:B"])).toEqual(parts(key));
    expect(parts(key, ["option-b"])).toEqual(parts(key).filter((p) => p.id !== "option-b"));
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
