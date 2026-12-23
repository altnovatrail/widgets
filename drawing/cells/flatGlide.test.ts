// The glide of a walker of the flat panel of cells to its next cell: the strip's figure as ▶ plays
// an arrow, the piece at a step on and back with the trail it leaves, and the changes that glide
// nothing.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { named, PANEL, read, stateAfter } from "./flat.fixture.ts";
import { flatLayout, flatShown } from "./flat.ts";
import { glideOf, walkerBox, walkersOf } from "./flatFigure.ts";

const play: Move = { strip: {} };
const step = (to: string): Move => ({ step: { to } });

/** The figure's square as the panel lays a state, a share of the glide from the one before. */
function square(scene: Scene, before: State, state: State, share: number) {
  const l = flatLayout(scene, PANEL);
  const glide = glideOf(scene, before, state);
  const gliding = glide === undefined ? undefined : { ...glide, share };
  const shown = flatShown(scene, state, l, undefined, undefined, 1, gliding);
  return { box: shown.stamps.find((s) => s.look.endsWith("flat-figure"))?.box, way: shown.way };
}

describe("the glide of a walker", () => {
  test("takes the strip's figure to the next cell as an arrow is played, and back as it is undone", () => {
    const scene = named("paths-key-strip");
    const [start, one, two] = [
      kind.start(scene),
      stateAfter(scene, play),
      stateAfter(scene, play, play),
    ];
    expect(glideOf(scene, start, one)).toEqual({ part: "figure", from: 0, to: 1, trail: false });
    expect(glideOf(scene, two, one)).toEqual({ part: "figure", from: 2, to: 1, trail: false });
    // A reset after two arrows and the state that stood lay the figure at once.
    expect(glideOf(scene, two, start)).toBeUndefined();
    expect(glideOf(scene, two, two)).toBeUndefined();
    const l = flatLayout(scene, PANEL);
    const at = (state: State) => {
      const [walker] = walkersOf(scene, state);
      if (walker === undefined) throw new Error("no walker");
      return walkerBox(scene.sheet, walker, l.cells[walker.cell] as never, l.thing);
    };
    const [from, to] = [at(start), at(one)];
    expect(square(scene, start, one, 0).box).toEqual(from);
    expect(square(scene, start, one, 0.5).box).toEqual({
      ...from,
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
    });
    expect(square(scene, start, one, 1).box).toEqual(to);
  });

  test("lays the figure at once where a fill sends it to its start", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      view: "flat",
      operations: { strip: { from: "A1", arrows: ["right", null], box: ["right", "down"] } },
    });
    const fill = (arrow: string): Move => ({ strip: { fill: { at: 2, arrow } } });
    const [full, on] = [stateAfter(scene, fill("down")), stateAfter(scene, fill("down"), play)];
    expect(glideOf(scene, full, on)).toMatchObject({ from: 0, to: 1 });
    expect(on.strip_at).toBe(1);
    const again = stateAfter(scene, fill("down"), play, fill("right"));
    expect(again.strip_at).toBe(0);
    expect(glideOf(scene, on, again)).toBeUndefined();
  });

  test("takes the piece a step on and back, the band of its trail ending where it has come", () => {
    const scene = named("paths-key");
    const [one, two] = [stateAfter(scene, step("A2")), stateAfter(scene, step("A2"), step("B2"))];
    const on = glideOf(scene, one, two);
    expect(on).toMatchObject({ part: "figure", from: 1, trail: true });
    expect(glideOf(scene, two, one)).toEqual({ ...on, from: on?.to, to: on?.from });
    expect(glideOf(scene, two, kind.start(scene))).toBeUndefined();
    const band = (before: State, state: State, share: number) =>
      square(scene, before, state, share).way.map((f) => JSON.stringify(f));
    // At its ends the band is the way of either state, and between them the same way on and back.
    const at = (state: State) =>
      flatShown(scene, state, flatLayout(scene, PANEL)).way.map((f) => JSON.stringify(f));
    expect(band(one, two, 1)).toEqual(at(two));
    expect(band(one, two, 0.25)).toEqual(band(two, one, 0.75));
    expect(band(one, two, 0.5)).not.toEqual(at(two));
  });

  test("takes a piece with no trail to the cell beside it alone", () => {
    const scene = read({
      sheet: { rows: 4, cols: 4 },
      view: "flat",
      operations: { step: { cell: "A2" } },
    });
    const away = stateAfter(scene, step("A1"));
    expect(glideOf(scene, kind.start(scene), away)).toEqual({
      part: "figure",
      from: 1,
      to: 0,
      trail: false,
    });
    expect(glideOf(scene, { ...away, step_at: "D4" }, away)).toBeUndefined();
    expect(glideOf(scene, { ...away, step_at: null }, away)).toBeUndefined();
  });
});
