// The lesson of cutting of grade 2 on the flat panel of cells: the key's fourth step played by taps
// to the state it compares, and each cut the step has words for; the riddle's guess; the fork's two
// lays of a part of the mat; the four tasks solved alone, cut by taps that answer nothing; and
// every scene within a phone's panel with targets of 24, its hints' parts among the kind's.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { laidOver } from "../../kinds/cells/lay.ts";
import { parts } from "../../kinds/cells/parts.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { middle, named, PANEL, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";
import { optionCuts, partOverFigures } from "./flatCuts.ts";
import { tap, targets } from "./flatGesture.ts";

/** Plays taps on the parts of a scene from its start, as the learner does: the state after all. */
function taps(scene: Scene, ids: readonly string[], width = PANEL): State {
  const l = flatLayout(scene, width);
  let state = kind.start(scene);
  for (const id of ids) {
    const box = targets(scene, l, state).find((t) => t.id === id)?.box;
    if (box === undefined) throw new Error(`no target ${id}`);
    const move = tap(scene, l, middle(box), middle(box), null)?.move as Move;
    const played = kind.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(`${id}: ${played.reason}`);
    state = played.state;
  }
  return state;
}

const sides = (scene: Scene, id: string): readonly string[] =>
  optionCuts(scene)?.find((cut) => cut.id === id)?.sides ?? [];

/** The tasks solved alone; their vectors prove their keys, D, B, A and 8. */
const TASKS = [
  "cutting-cells-gift-tags-four-friends",
  "cutting-cells-card-three-game-tiles",
  "cutting-cells-pizza-tomato-each",
  "cutting-cells-letter-i-four-parts",
];

describe("the key's fourth step", () => {
  const scene = named("cutting-2-key-cut");

  test("is the cake cut as C in twelve taps, in any order, to the state the step compares", () => {
    const cut = ["v1:B", "v1:D", "v2:B", "v2:C", "v3:A", "v3:C"].concat([
      "h1:1",
      "h1:3",
      "h2:2",
      "h2:3",
      "h3:2",
      "h3:4",
    ]);
    expect(sides(scene, "c")).toEqual(cut);
    for (const width of [PANEL, PAGE_WIDTH]) {
      const state = taps(scene, [...cut].reverse(), width);
      expect(state).toEqual({ marks: {}, cut, option: null });
      expect(kind.meets(scene, state)).toBe(true);
    }
    // Each side of it is needed, and a side more is one too many until it is mended.
    for (const side of cut) {
      expect(kind.meets(scene, taps(scene, [...cut, side])), side).toBe(false);
    }
    expect(kind.meets(scene, taps(scene, [...cut, "v2:A"]))).toBe(false);
    expect(kind.meets(scene, taps(scene, [...cut, "v2:A", "v2:A"]))).toBe(true);
  });

  test("meets nothing on the cake uncut nor cut as A, B or D, the states it has words for", () => {
    expect(kind.start(scene)).toEqual({ marks: {}, cut: [], option: null });
    expect(kind.meets(scene, kind.start(scene))).toBe(false);
    const wrong = ["a", "b", "d"].map((id) => taps(scene, sides(scene, id)));
    expect(wrong.map((state) => state.cut)).toEqual(["a", "b", "d"].map((id) => sides(scene, id)));
    for (const state of wrong) expect(kind.meets(scene, state)).toBe(false);
    // A step's state is one JSON: no two of the four cuts are the same sides.
    const all = ["a", "b", "c", "d"].map((id) => sides(scene, id).join());
    expect(new Set(all).size).toBe(4);
  });

  test("takes no tap on a cut to follow, whose copy lies beside the cake on a phone", () => {
    const l = flatLayout(scene, PANEL);
    expect(targets(scene, l).some((t) => t.id.startsWith("option-"))).toBe(false);
  });
});

describe("the riddle and the box", () => {
  test("take a guess by a tap, B the way with a tulip in each of four parts of one shape", () => {
    const scene = named("cutting-2-riddle");
    expect(taps(scene, ["option-a"])).toMatchObject({ option: "a" });
    expect(kind.meets(scene, taps(scene, ["option-a", "option-b"]))).toBe(true);
    expect(kind.meets(scene, taps(scene, ["option-c"]))).toBe(false);
  });
});

describe("the fork", () => {
  const scene = named("cutting-2-fork");
  const l = flatLayout(scene, PANEL);
  const ringed = (part: string, on: string) =>
    partOverFigures(scene, stateAfter(scene, { lay_on: { part, on } }), l.cells).filter(
      (figure) => figure.look === "flat-left",
    ).length;

  test("lays D over B with no square over and none bare, and A with one of each", () => {
    expect(ringed("d", "b")).toBe(0);
    expect(ringed("a", "b")).toBe(2);
    expect(ringed("c", "a")).toBe(0);
    const options = scene.operations.find(({ op }) => op.name === "lay_on")?.options;
    const lay = laidOver(
      scene.sheet,
      options as Parameters<typeof laidOver>[1],
      stateAfter(scene, { lay_on: { part: "a", on: "b" } }),
    );
    // Row D, column 3 sticks out and A2 stays bare, as the option's words say.
    expect([lay?.over, lay?.bare]).toEqual([[[3, 2]], [[0, 1]]]);
  });
});

describe("the tasks solved alone", () => {
  test("take a cut on every side, which meets no goal, and no tap on an option", () => {
    for (const file of TASKS) {
      const scene = named(file);
      const l = flatLayout(scene, PANEL);
      const all = targets(scene, l).map((t) => t.id);
      expect(
        all.every((id) => /^[vh]\d:/.test(id)),
        file,
      ).toBe(true);
      const state = taps(scene, all);
      expect(state.cut, file).toEqual(all);
      expect(kind.meets(scene, state), file).toBe(false);
    }
  });
});

describe("every scene of the lesson", () => {
  test("lies within its panel, each target and each option 24 by 24 or more", () => {
    const files = ["riddle", "key", "key-cut", "fork"].map((name) => `cutting-2-${name}`);
    for (const file of [...files, ...TASKS]) {
      const scene = named(file);
      for (const width of [260, 275, 290, PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const options = flatParts(scene, kind.start(scene), l, "en").filter((part) => {
          expect(within(part.box, panel), `${file} ${part.id} at ${width}`).toBe(true);
          return part.id.startsWith("option-");
        });
        for (const { id, box } of [...targets(scene, l), ...options]) {
          expect(
            Math.min(box.width, box.height),
            `${file} ${id} at ${width}`,
          ).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });

  test("has the parts its hints name", () => {
    const hints = {
      "cutting-2-riddle": ["A1", "A3", "A4", "B3"],
      "cutting-2-key": ["option-c", "B1", "B2", "C4", "D2"],
      "cutting-2-fork": ["thing-b", "thing-a"],
    };
    for (const [file, ids] of Object.entries(hints)) {
      const known = parts(named(file)).map((part) => part.id);
      expect(
        ids.filter((id) => !known.includes(id)),
        file,
      ).toEqual([]);
    }
  });
});
