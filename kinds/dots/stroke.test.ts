// A figure drawn in one stroke, held to a search that knows no rule of odd points: over every
// figure of four points and of five, each set of lines drawn and each point the pencil stands at is
// found by drawing line after line, and lifting the pencil costs a stroke.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { dots } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import type { Drawing } from "./pieces.ts";
import { dotsSchema, schemaId, version } from "./schema.ts";
import {
  type Drawn,
  drawTo,
  isWhole,
  nextPoint,
  oddPoints,
  partOf,
  readDrawn,
  readFigure,
  restOf,
  strokeThrough,
  undrawnYet,
} from "./stroke.ts";

type Points = Record<string, [number, number]>;

// No three of them on one line, so any two may be joined.
const places: Points = { A: [6, 0], B: [12, 4], C: [10, 11], D: [2, 11], E: [0, 4] };

const house = {
  points: { A: [3, 0], B: [0, 3], C: [6, 3], D: [6, 9], E: [0, 9] },
  lines: [
    ["B", "A"],
    ["A", "C"],
    ["B", "C"],
    ["C", "D"],
    ["E", "D"],
    ["B", "E"],
    ["B", "D"],
    ["C", "E"],
  ],
};
const squares = {
  points: { A: [0, 0], B: [4, 0], C: [8, 0], D: [8, 4], E: [4, 4], F: [0, 4] },
  lines: [
    ["A", "B", "C"],
    ["F", "E", "D"],
    ["A", "F"],
    ["B", "E"],
    ["C", "D"],
  ],
};

function figureOf(scene: { points: unknown; lines: unknown }): Drawing {
  const errors: SceneError[] = [];
  const figure = readFigure(scene.points, scene.lines, true, errors);
  if (figure === undefined) throw new Error(JSON.stringify(errors));
  return figure;
}

/** The scenes of every figure of the first points that hangs together. */
function* figures(count: number) {
  const names = Object.keys(places).slice(0, count);
  const pairs = names.flatMap((a, i) => names.slice(i + 1).map((b): [string, string] => [a, b]));
  const points = Object.fromEntries(names.map((name) => [name, places[name]]));
  for (let mask = 1; mask < 1 << pairs.length; mask++) {
    const lines = pairs.filter((_, i) => mask & (1 << i));
    const led = new Set([names[0]]);
    for (const at of led) {
      for (const [a, b] of lines) {
        if (a === at) led.add(b);
        if (b === at) led.add(a);
      }
    }
    if (led.size === count) yield { points, lines };
  }
}

/** The fewest strokes that come to each set of lines drawn, by the point the pencil is at then. */
function searched(figure: Drawing): Map<string, number> {
  const strokes = new Map<string, number>();
  const { stretches, points } = figure;
  let layer = points.map(({ name }) => ({ mask: 0, at: name }));
  for (let count = 1; layer.length > 0; count++) {
    const next: { mask: number; at: string }[] = [];
    for (const { mask, at } of layer) {
      const key = `${mask} ${at}`;
      if (strokes.has(key)) continue;
      strokes.set(key, count);
      stretches.forEach(({ from, to }, i) => {
        if (mask & (1 << i)) return;
        if (from === at) layer.push({ mask: mask | (1 << i), at: to });
        if (to === at) layer.push({ mask: mask | (1 << i), at: from });
      });
      for (const { name } of points) next.push({ mask, at: name });
    }
    layer = next.filter(({ mask, at }) => !strokes.has(`${mask} ${at}`));
  }
  return strokes;
}

const keyOf = (scene: unknown): unknown => {
  const proof = proofJson(prove(dots, scene, "0"));
  return "key" in proof ? proof.key : proof;
};

describe("a figure drawn in one stroke", () => {
  test.each([4, 5])(
    "is, of every figure of %i points, the one a search draws, with its strokes and its ends",
    { timeout: 60_000 },
    (count) => {
      for (const scene of figures(count)) {
        const figure = figureOf(scene);
        const all = (1 << figure.stretches.length) - 1;
        const strokes = searched(figure);
        const names = figure.points.map(({ name }) => name);
        const fewest = Math.min(...names.map((at) => strokes.get(`${all} ${at}`) as number));
        const told = JSON.stringify(scene.lines);
        expect(keyOf({ ...scene, goal: { strokes: {} } }), told).toBe(fewest);
        // One stroke takes two of the points of an odd number of lines, or none, for its ends.
        const met = names.filter(
          (at) => scene.lines.filter((line) => line.includes(at)).length % 2 === 1,
        );
        expect(keyOf({ ...scene, goal: { odd: {} } }), told).toBe(met.length);
        expect(
          keyOf({ ...scene, operations: { draw: {} }, goal: { "one-stroke": {} } }),
          told,
        ).toBe(fewest === 1 ? figure.stretches.length : "unreachable");
        // Where the stroke ends; begun there, it ends where this one began.
        const ends = names.filter((at) => strokes.get(`${all} ${at}`) === 1);
        if (ends.length === 2) {
          expect(keyOf({ ...scene, goal: { ends: {} } }), told).toEqual(
            ends.map((name) => `point:${name}`),
          );
        } else {
          expect(keyOf({ ...scene, goal: { ends: {} } }), told).toHaveProperty("undecided");
        }
      }
    },
  );

  test.each([
    ["the house", house],
    ["two squares", squares],
  ])("holds of %s what one stroke draws, and nothing else", (_, scene) => {
    const figure = figureOf(scene);
    const strokes = searched(figure);
    const parts = figure.stretches.map(partOf);
    for (let mask = 0; mask < 1 << parts.length; mask++) {
      const lines = parts.filter((_part, i) => mask & (1 << i));
      for (const { name } of figure.points) {
        const drawn = { lines, pencil: name };
        // Of the figure drawn whole the state holds no pencil.
        const held = strokes.get(`${mask} ${name}`) === 1 && lines.length < parts.length;
        expect(readDrawn(figure, lines, name)).toEqual(held ? drawn : undrawnYet);
        if (!held) continue;
        // The rest is drawn from here just where a search from here comes to every line.
        const rest = restOf(figure, drawn);
        const left = searchedFrom(figure, mask, name);
        expect(rest !== undefined, `${lines} at ${name}`).toBe(left);
        if (rest === undefined) continue;
        let at: Drawn | string = drawn;
        for (const point of rest.slice(1)) at = drawTo(figure, at as Drawn, point);
        expect(isWhole(figure, at as Drawn)).toBe(true);
        expect(at).toEqual({ lines: parts, pencil: null });
      }
    }
    expect(readDrawn(figure, parts, null)).toEqual({ lines: parts, pencil: null });
  });

  test("reads from outside no line it lacks, none twice, and no pencil off its points", () => {
    const figure = figureOf(squares);
    expect(readDrawn(figure, ["seg:B-C", "seg:A-B", "seg:A-B", "seg:A-E"], "A")).toEqual({
      lines: ["seg:A-B", "seg:B-C"],
      pencil: "A",
    });
    expect(readDrawn(figure, ["seg:A-B"], null)).toEqual(undrawnYet);
    expect(readDrawn(figure, ["seg:A-B"], "Z")).toEqual(undrawnYet);
    expect(readDrawn(figure, "seg:A-B", "A")).toEqual(undrawnYet);
    const envelope = figureOf({
      points: { A: [0, 0], B: [4, 0], C: [4, 4], D: [0, 4] },
      lines: [..."AB BC CD DA AC BD".split(" ").map((line) => [...line])],
    });
    expect(readDrawn(envelope, envelope.stretches.map(partOf), null)).toEqual(undrawnYet);
    expect(readDrawn(figure, ["seg:A-B"], "E")).toEqual(undrawnYet);
  });

  test("says why the pencil goes to no point", () => {
    const figure = figureOf(squares);
    const at = strokeThrough(figure, ["A", "B"]) as Drawn;
    expect(drawTo(figure, at, "Z")).toBe("no-point");
    expect(drawTo(figure, at, 2)).toBe("no-point");
    expect(drawTo(figure, at, "B")).toBe("here");
    expect(drawTo(figure, at, "D")).toBe("no-line");
    expect(drawTo(figure, at, "A")).toBe("drawn");
    expect(strokeThrough(figure, ["A", "B", "A", "Z"])).toBe("drawn");
    const whole = strokeThrough(figure, [..."BAFEDCBE"]) as Drawn;
    for (const point of ["A", "B", "E"]) expect(drawTo(figure, whole, point)).toBe("whole");
    expect(drawTo(figure, whole, "Z")).toBe("no-point");
    expect(nextPoint(figure, whole)).toBeUndefined();
  });

  test("begins, for the solver, at a point of an odd number of lines, or at any where none is", () => {
    const figure = figureOf(squares);
    expect(oddPoints(figure)).toEqual(["B", "E"]);
    expect(nextPoint(figure, undrawnYet)).toBe("B");
    expect(nextPoint(figure, strokeThrough(figure, ["A", "B"]) as Drawn)).toBeUndefined();
    const ring = figureOf({
      ...squares,
      lines: [
        ["A", "B", "C"],
        ["F", "E", "D"],
        ["A", "F"],
        ["C", "D"],
      ],
    });
    expect(oddPoints(ring)).toEqual([]);
    expect(restOf(ring, undrawnYet)).toEqual(["A", "B", "C", "D", "E", "F", "A"]);
  });
});

/** Whether a stroke from a point draws every line a set leaves. */
function searchedFrom(figure: Drawing, mask: number, at: string): boolean {
  if (mask === (1 << figure.stretches.length) - 1) return true;
  return figure.stretches.some(({ from, to }, i) => {
    if (mask & (1 << i) || (from !== at && to !== at)) return false;
    return searchedFrom(figure, mask | (1 << i), from === at ? to : from);
  });
}

describe("the scene of a figure to draw", () => {
  const read = (scene: unknown): Scene => {
    const found = dots.read(scene);
    if (!found.ok) throw new Error(JSON.stringify(found.errors));
    return found.scene;
  };
  const drawn = (scene: Scene, stroke: string) => {
    let state = dots.start(scene);
    for (const point of stroke) {
      const played = dots.play(scene, state, { draw: point }, { version: 0, seed: "0" });
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    return state;
  };
  const key = { ...squares, operations: { draw: {} }, goal: { "one-stroke": {} } };

  test("holds one state for a figure drawn whole, whichever way and from whichever point", () => {
    const scene = read(key);
    const ways = ["BAFEDCBE", "BAFEBCDE", "BCDEFABE", "BEDCBAFE", "BEFABCDE", "EBAFEDCB"];
    const states = ways.map((way) => drawn(scene, way));
    for (const state of states) {
      expect(state).toEqual(states[0]);
      expect(dots.meets(scene, state)).toBe(true);
    }
    expect(states[0]).toHaveProperty("pencil", null);
  });

  test("plays a state from outside the kind as one with nothing drawn where no stroke makes it", () => {
    const scene = read(key);
    const odd = { drawn: ["seg:A-B", "seg:C-D"], pencil: "A" } as State;
    expect(dots.play(scene, odd, { draw: "C" }, { version: 0, seed: "0" })).toEqual({
      ok: true,
      state: { drawn: [], pencil: "C" },
    });
    expect(dots.meets(scene, null as unknown as State)).toBe(false);
  });

  test("takes no line that passes a point nearer than a third of the way between two points", () => {
    const passed = (y: number) => ({
      points: { A: [0, 0], B: [24, 0], C: [12, y], D: [12, 12 + y], E: [0, 12] },
      lines: [
        ["A", "B"],
        ["C", "D"],
        ["D", "E"],
        ["E", "A"],
        ["B", "D"],
      ],
      operations: { draw: {} },
    });
    expect(dots.read(passed(5)).ok).toBe(true);
    expect(dots.read(passed(3))).toEqual({
      ok: false,
      errors: [
        {
          path: "/points",
          message:
            "C further from the line from A to B, which passes it by: a third at least of the way between the two nearest points",
        },
      ],
    });
  });

  test("lists no line where the goal is a number, nor where none is asked", () => {
    for (const goal of [{ strokes: {} }, { odd: {} }, undefined]) {
      const scene = read({ ...squares, operations: { draw: {} }, ...(goal && { goal }) });
      expect(dots.moves(scene, dots.start(scene))).toEqual([]);
    }
    const ends = read({ ...squares, goal: { ends: {} } });
    expect(dots.moves(ends, dots.start(ends))).toEqual([]);
    expect(dots.meets(ends, dots.start(ends))).toBe(false);
  });

  test("is met by how many points an odd number of lines meets at, chosen, and by no figure drawn", () => {
    const scene = read({
      ...squares,
      box: [1, 2],
      operations: { draw: {}, choose: {} },
      goal: { odd: {} },
    });
    const chosen = (choose: number) => {
      const played = dots.play(scene, dots.start(scene), { choose }, { version: 0, seed: "0" });
      if (!played.ok) throw new Error(played.reason);
      return dots.meets(scene, played.state);
    };
    expect([1, 2].map(chosen)).toEqual([false, true]);
    expect(dots.meets(scene, drawn(scene, "BAFEDCBE"))).toBe(false);
  });

  test("is of points and lines alone: a count of figures on them reads the pieces as it did", () => {
    const counted = read({ ...squares, goal: { count: { of: "square" } } });
    expect([counted.stroke, counted.drawing.pieces.length]).toEqual([false, 2]);
    const figure = read(key);
    expect([figure.stroke, figure.drawing.pieces.length]).toEqual([true, 0]);
  });
});

describe("the schema of a figure to draw", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  const sceneValid = ajv.compile(dotsSchema());
  const id = schemaId(version);
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });
  const draw = { draw: {} };

  test.each<[string, object, boolean]>([
    ["a figure to draw", { ...squares, operations: draw, goal: { "one-stroke": {} } }, true],
    ["lines that cross where no point is", { ...house, operations: draw }, true],
    ["its ends asked with nothing played", { ...squares, goal: { ends: {} } }, true],
    ["its odd points asked with nothing played", { ...squares, goal: { odd: {} } }, true],
    ["odd points asked of a text", { text: "19", goal: { odd: {} } }, false],
    ["an option's stroke", { ...squares, operations: { suppose: {} } }, true],
    ["a stroke on a sheet", { paper: { across: 2, down: 1 }, operations: draw }, false],
    ["strokes asked of a text", { text: "19", goal: { strokes: {} } }, false],
    ["the whole asked with no draw", { ...squares, goal: { "one-stroke": {} } }, false],
    ["draw beside suppose", { ...squares, operations: { draw: {}, suppose: {} } }, false],
    ["pieces shaded", { ...squares, operations: { draw: {}, pick: {} } }, false],
    [
      "a count of squares",
      { ...squares, operations: draw, goal: { count: { of: "square" } } },
      false,
    ],
    [
      "three points",
      {
        points: { A: [0, 0], B: [4, 0], C: [0, 4] },
        lines: [
          ["A", "B"],
          ["B", "C"],
        ],
        operations: draw,
      },
      false,
    ],
  ])("and the reading agree on %s", (_, scene, valid) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(valid);
    expect(dots.read(scene).ok).toBe(valid);
  });

  test("takes its moves, its states and its key, and no other", () => {
    const good: Move[] = [{ draw: "A" }, { suppose: { stroke: ["A", "B"] } }];
    for (const move of good) expect(moveValid(move), JSON.stringify(move)).toBe(true);
    for (const move of [{ draw: "a" }, { draw: 1 }, { suppose: { stroke: ["A"] } }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    expect(stateValid({ drawn: [], pencil: null })).toBe(true);
    expect(stateValid({ drawn: ["seg:A-B"], pencil: "B" })).toBe(true);
    expect(stateValid({ drawn: ["A-B"], pencil: "B" })).toBe(false);
    expect(keyValid(["point:B", "point:E"])).toBe(true);
    expect(keyValid(["point:B"])).toBe(false);
  });
});
