// The trail of the piece that steps on the flat panel of cells: the snail of the key of the lesson
// of paths, the one walker beside the strip only shown from its cell, its trail drawn as the finger's way
// is, a step back past the trail a lesson's step laid refused, and its refusals said in the
// table's words.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import { named, PANEL, stateAfter } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { belowFloor, stepAlone, walkersOf, wayFigures, wayOf } from "./flatFigure.ts";
import { refusesTap } from "./flatGesture.ts";
import { flatTapSaid } from "./text.ts";

const key = named("paths-key");
const step = (to: string) => ({ step: { to } });

describe("the trail of the piece that steps", () => {
  test("lays the snail as the one walker beside the strip only shown, its part figure", () => {
    expect(stepAlone(key)).toBe(true);
    expect(stepAlone(named("paths-fork"))).toBe(false);
    const start = kind.start(key);
    expect(walkersOf(key, start)).toEqual([
      { part: "figure", cell: 0, look: { picture: "snail" }, bare: "piece" },
    ]);
    const ids = flatParts(key, start, flatLayout(key, PANEL), "en").map((p) => p.id);
    expect(ids.filter((id) => id === "figure" || id === "step")).toEqual(["figure"]);
    expect(refusesTap(key, flatLayout(key, PANEL))).toBe(true);
  });

  test("draws the trail as the finger's way: the start's dot alone, then a band from cell to cell", () => {
    const l = flatLayout(key, PANEL);
    const start = kind.start(key);
    expect(wayOf(key, start)).toEqual([0]);
    expect(wayFigures(key, start, l.cells).map((f) => f.look)).toEqual(["flat-way-start"]);
    const walked = stateAfter(key, step("A2"), step("A3"), step("B3"));
    expect(wayOf(key, walked)).toEqual([0, 1, 2, 6]);
    const drawn = wayFigures(key, walked, l.cells);
    expect(drawn.map((f) => f.look)).toEqual(["flat-way", "flat-way-start"]);
    expect(flatShown(key, walked, l).way).toEqual(drawn);
    // A trail the rules never draw lays the start alone.
    expect(wayOf(key, { ...walked, step_trail: ["A1", "Z9"] })).toEqual([0]);
    expect(wayOf(named("paths-key-strip"), kind.start(named("paths-key-strip")))).toBeUndefined();
  });

  test("refuses a step back past the trail the lesson's step laid, and no step on", () => {
    const laid = stateAfter(key, step("A2"));
    const on = stateAfter(key, step("A2"), step("A3"));
    expect(belowFloor(key, laid, laid, step("A1"))).toBe(true);
    expect(belowFloor(key, on, laid, step("A2"))).toBe(false);
    expect(belowFloor(key, laid, laid, step("A3"))).toBe(false);
    expect(belowFloor(key, laid, undefined, step("A1"))).toBe(false);
    // A trail walked again after a reset is the learner's own, though no longer than the floor.
    const again = stateAfter(key, step("B1"));
    expect(belowFloor(key, stateAfter(key, step("B1"), step("C1")), on, step("B1"))).toBe(false);
    expect(belowFloor(key, again, laid, step("A1"))).toBe(false);
    expect(belowFloor(key, laid, laid, { strip: {} })).toBe(false);
    expect(belowFloor(named("paths-frog-toy-rooms"), laid, laid, step("A1"))).toBe(false);
  });

  test("says the trail's refusals in the table's words", () => {
    const back = { move: step("A1") };
    expect(flatTapSaid(back, "", "on-trail", "en")).toBe(
      "The trail has been on that cell already: step back along it.",
    );
    expect(flatTapSaid(back, "", "trail-start", "ru")).toBe(
      "Этот шаг сделан раньше: иди дальше отсюда.",
    );
    expect(flatTapSaid(back, "", "no-trail", "en")).toBe("The piece's trail is lost.");
    expect(flatTapSaid({ move: { option: "a" } }, "", "no-tap", "en")).toBe(
      "The options are pictures: they take no tap.",
    );
  });
});
