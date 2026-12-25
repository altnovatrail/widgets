import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { dots, limit, workLimit } from "./index.ts";
import {
  isRound,
  type Move,
  pushedOf,
  type Scene,
  type State,
  walkedOf,
  walkFirst,
  writtenOf,
} from "./kind.ts";
import { parts } from "./parts.ts";
import {
  edgePart,
  facingsOf,
  type Plane,
  perimeterOf,
  pushedSide,
  pushes,
  readPlane,
  stepsOf,
  told,
  wayOf,
} from "./plane.ts";
import { dotsSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = dots.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = dots.read(input);
  return r.ok ? [] : r.errors;
};

const plane = (value: unknown): Plane => {
  const errors: SceneError[] = [];
  const read = readPlane(value, errors);
  if (read === undefined) throw new Error(JSON.stringify(errors));
  return read;
};

const vector = (name: string) =>
  JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
    scene: Record<string, unknown>;
  };

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = dots.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const rectangle = (sides: readonly object[]) => ({
  corners: [
    [0, 0],
    [8, 0],
    [8, 4],
    [0, 4],
  ],
  sides,
});

// The staircase of the lesson's fork, its long and tall sides alone marked.
const stairs = vector("dots-plane-staircase").scene.plane;

describe("a plane figure", () => {
  test("is read with its sides from its first corner, the way each runs and the side asked", () => {
    const figure = plane({ ...rectangle([{ length: 8 }, { length: "?" }, {}, {}]), unit: "cm" });
    expect(figure.unit).toBe("cm");
    expect(figure.square).toBe(true);
    expect(figure.asked).toBe(2);
    expect(figure.sides.map((side) => [side.number, side.length, side.ticks])).toEqual([
      [1, 8, 0],
      [2, "?", 0],
      [3, null, 0],
      [4, null, 0],
    ]);
    expect(figure.sides.map(wayOf)).toEqual(["across", "down", "across", "down"]);
    const slant = plane({
      corners: [
        [0, 8],
        [5, 0],
        [10, 8],
      ],
      sides: [{}, {}, {}],
    });
    expect(slant.square).toBe(false);
    expect(slant.unit).toBeNull();
    expect(slant.asked).toBeNull();
    expect(wayOf(slant.sides[0] as Plane["sides"][number])).toBeNull();
  });

  test('refuses a unit of a digit, a space or a "?", and of more than four letters', () => {
    for (const unit of ["c3", "c m", "?", "metre", "", 1]) {
      expect(errorsOf({ plane: { ...rectangle([{}, {}, {}, {}]), unit } })).toEqual([
        { path: "/plane/unit", message: "a unit of 1 to 4 letters" },
      ]);
    }
    for (const unit of ["cm", "m", "см", "мм", "km."]) {
      expect(errorsOf({ plane: { ...rectangle([{}, {}, {}, {}]), unit } })).toEqual([]);
    }
  });

  test("names its parts, the figure and then its sides", () => {
    const scene = read({ plane: rectangle([{}, {}, {}, {}]), box: [2, 3] });
    expect(parts(scene).map((part) => [part.id, part.of])).toEqual([
      ["plane", "plane"],
      ["side-1", "edge"],
      ["side-2", "edge"],
      ["side-3", "edge"],
      ["side-4", "edge"],
      ["box", "box"],
      ["box-2", "item"],
      ["box-3", "item"],
    ]);
    expect(edgePart(12)).toBe("side-12");
  });
});

describe("what the lengths given tell", () => {
  test("takes a side of ticks from its twin, in the sides' order", () => {
    const badge = vector("dots-plane-no-goal").scene.plane;
    const read = told(plane(badge), null);
    expect(read).toEqual({
      lengths: [6, 4, 4, 6, 4, 4],
      steps: [
        { side: 2, length: 4, by: "ticks", from: [6] },
        { side: 3, length: 4, by: "ticks", from: [2] },
        { side: 4, length: 6, by: "ticks", from: [1] },
        { side: 5, length: 4, by: "ticks", from: [2] },
      ],
    });
    expect(perimeterOf(plane(badge), read as never)).toEqual({
      value: 28,
      across: null,
      down: null,
    });
  });

  test("takes the one side of a way left from what the sides going back add up to", () => {
    const figure = plane(rectangle([{ length: 8 }, { length: 4 }, {}, {}]));
    expect(told(figure, null)).toEqual({
      lengths: [8, 4, 8, 4],
      steps: [
        { side: 3, length: 8, by: "across", from: [1] },
        { side: 4, length: 4, by: "down", from: [2] },
      ],
    });
  });

  test("goes on while a rule tells more: a side told across gives its twin of ticks", () => {
    const figure = plane({
      corners: [
        [0, 0],
        [4, 0],
        [4, 3],
        [8, 3],
        [8, 6],
        [0, 6],
      ],
      sides: [{ length: 5 }, {}, { ticks: 1 }, { length: 3 }, { length: 12 }, { ticks: 1 }],
    });
    expect(told(figure, null)).toEqual({
      lengths: [5, 4, 7, 3, 12, 7],
      steps: [
        { side: 3, length: 7, by: "across", from: [1, 5] },
        { side: 6, length: 7, by: "ticks", from: [3] },
        { side: 2, length: 4, by: "down", from: [4, 6] },
      ],
    });
  });

  test("takes the one side left from the perimeter given, and refuses one the sides cannot make", () => {
    const wire = plane({
      corners: [
        [0, 8],
        [5, 0],
        [10, 8],
      ],
      sides: [{ length: 9 }, { length: 7 }, { length: "?" }],
    });
    expect(told(wire, 25)).toEqual({
      lengths: [9, 7, 9],
      steps: [{ side: 3, length: 9, by: "perimeter", from: [1, 2] }],
    });
    expect(told(wire, null)).toEqual({ lengths: [9, 7, null], steps: [] });
    expect(told(wire, 16)).toBe("a perimeter the sides fit: side 3 would be 0");
    const whole = plane({
      corners: [
        [0, 8],
        [5, 0],
        [10, 8],
      ],
      sides: [{ length: 9 }, { length: 7 }, { length: 5 }],
    });
    expect(told(whole, 25)).toBe("a perimeter the sides fit: they add up to 21");
  });

  test("refuses lengths that do not fit, one way or the other", () => {
    expect(
      errorsOf({ plane: rectangle([{ length: 8 }, { length: 4 }, { length: 9 }, {}]) }),
    ).toEqual([
      {
        path: "/plane/sides",
        message: "lengths that fit the figure: the sides going right add up to 8, the others 9",
      },
    ]);
    expect(errorsOf({ plane: rectangle([{}, { length: 4 }, {}, { length: 5 }]) })).toEqual([
      {
        path: "/plane/sides",
        message: "lengths that fit the figure: the sides going down add up to 4, the others 5",
      },
    ]);
    // The step's top would be the floor less a longer side.
    const garden = vector("dots-plane-garden").scene;
    const sides = [{ length: 31 }, {}, {}, {}, { length: 30 }, {}];
    expect(errorsOf({ plane: { ...(garden.plane as object), sides } })).toEqual([
      { path: "/plane/sides", message: "lengths that fit the figure: side 3 would be -1" },
    ]);
  });

  test("gives the perimeter of a staircase from its long and tall sides, and none from less", () => {
    const figure = plane(stairs);
    const read = told(figure, null);
    expect(perimeterOf(figure, read as never)).toEqual({ value: 42, across: 24, down: 18 });
    const tall = { ...(stairs as object), sides: [{}, {}, {}, {}, {}, {}, { length: 12 }, {}] };
    expect(perimeterOf(plane(tall), told(plane(tall), null) as never)).toBeUndefined();
    expect(
      perimeterOf(
        plane({
          corners: [
            [0, 8],
            [5, 0],
            [10, 8],
          ],
          sides: [{ length: 3 }, {}, {}],
        }),
        { lengths: [3, null, null], steps: [] },
      ),
    ).toBeUndefined();
  });
});

describe("a staircase pushed out", () => {
  test("knows which side of its box each side faces, either way round", () => {
    expect(facingsOf(plane(stairs))).toEqual([
      "top",
      "right",
      "top",
      "right",
      "top",
      "right",
      "bottom",
      "left",
    ]);
    const back = { ...(stairs as { corners: number[][] }) };
    const corners = [...back.corners].reverse();
    expect(facingsOf(plane({ corners, sides: corners.map(() => ({})) }))).toEqual([
      "bottom",
      "right",
      "top",
      "right",
      "top",
      "right",
      "top",
      "left",
    ]);
    expect(
      facingsOf(
        plane({
          corners: [
            [0, 8],
            [5, 0],
            [10, 8],
          ],
          sides: [{}, {}, {}],
        }),
      ),
    ).toBe(null);
  });

  test("pushes out where the sides facing each side of its box lie end to end", () => {
    expect(pushes(plane(stairs))).toBe(true);
    expect(pushes(plane(vector("dots-plane-garden").scene.plane))).toBe(true);
    expect(pushes(plane(vector("dots-plane-playground").scene.plane))).toBe(true);
    expect(pushes(plane(vector("dots-plane-push-u").scene.plane))).toBe(false);
    expect(pushes(plane(vector("dots-plane-no-goal").scene.plane))).toBe(false);
  });

  test("lays each side on the side of the box it faces", () => {
    const figure = plane(stairs);
    const facings = facingsOf(figure) ?? [];
    const laid = figure.sides.map((side, i) => pushedSide(figure, side, facings[i] ?? "top"));
    expect(laid).toEqual([
      [
        { x: 0, y: 0 },
        { x: 4, y: 0 },
      ],
      [
        { x: 12, y: 0 },
        { x: 12, y: 3 },
      ],
      [
        { x: 4, y: 0 },
        { x: 8, y: 0 },
      ],
      [
        { x: 12, y: 3 },
        { x: 12, y: 6 },
      ],
      [
        { x: 8, y: 0 },
        { x: 12, y: 0 },
      ],
      [
        { x: 12, y: 6 },
        { x: 12, y: 9 },
      ],
      [
        { x: 12, y: 9 },
        { x: 0, y: 9 },
      ],
      [
        { x: 0, y: 9 },
        { x: 0, y: 0 },
      ],
    ]);
  });
});

describe("the steps of a staircase", () => {
  const waysOf = (name: string) => stepsOf(plane(vector(name).scene.plane));

  test("are its short sides, by the way a push takes each, and no long or tall one", () => {
    const [a, d] = ["across", "down"];
    expect(stepsOf(plane(stairs))).toEqual([a, d, a, d, a, d, null, null]);
    expect(waysOf("lengths-2-fork")).toEqual([a, null, null, d, a, d, a, d]);
    expect(waysOf("lengths-2-riddle")).toEqual([a, d, a, d, a, d, null, null]);
  });

  test("are none on a rectangle, and no slanting side is one", () => {
    expect(waysOf("lengths-2-key").slice(1, 3)).toEqual([null, null]);
    expect(stepsOf(plane(rectangle([{}, {}, {}, {}]))).every((way) => way === null)).toBe(true);
  });
});

describe("the walk round a plane figure", () => {
  const key = read(vector("lengths-2-key").scene);
  const none = [null, null, null, null, null];
  const round = [1, 2, 3, 4, 5];
  const walks = (count: number): Move[] => round.slice(0, count).map((walk) => ({ walk }));
  const refused = (state: State, move: unknown) => {
    const played = dots.play(key, state, move as Move, at);
    return played.ok ? undefined : played.reason;
  };

  test("starts at the first corner and takes the side that leads on, until every side is walked", () => {
    const start = dots.start(key);
    expect(start).toEqual({ walked: [], written: none });
    expect(refused(start, { walk: 2 })).toBe("not-next");
    expect(refused(start, { walk: 6 })).toBe("no-side");
    expect(refused(start, { walk: "1" })).toBeDefined();
    const two = play(key, start, ...walks(2));
    expect(two).toEqual({ walked: [1, 2], written: none });
    expect(refused(two, { walk: 2 })).toBe("not-next");
    const all = play(key, two, ...walks(5).slice(2));
    expect(refused(all, { walk: 1 })).toBe("walked-round");
    expect(walkFirst(key, walkedOf(key, two))).toBe(true);
    expect(walkFirst(key, walkedOf(key, all))).toBe(false);
    expect(isRound(key, round)).toBe(true);
    expect(isRound(read({ paper: { across: 1, down: 1 } }), [])).toBe(false);
  });

  test("goes before every length: none is written until she is back, nor read from outside", () => {
    const write = { write: { side: 3, length: 7 } };
    expect(refused(dots.start(key), write)).toBe("walk-first");
    expect(refused(play(key, dots.start(key), ...walks(4)), write)).toBe("walk-first");
    expect(play(key, dots.start(key), ...walks(5), write)).toEqual({
      walked: round,
      written: [null, null, 7, null, null],
    });
    const early = { walked: [1, 2], written: [null, null, 7, 15, null] };
    expect(writtenOf(key, early)).toEqual(none);
    expect(dots.meets(key, early)).toBe(false);
    // A scene without the walk waits for none.
    expect(walkFirst(read(vector("dots-plane-key").scene), [])).toBe(false);
  });

  test("reads a state from outside as far as its sides follow one another from the first", () => {
    expect(walkedOf(key, { walked: round })).toEqual(round);
    expect(walkedOf(key, { walked: [1, 2, 4] })).toEqual([1, 2]);
    expect(walkedOf(key, { walked: [2, 3] })).toEqual([]);
    expect(walkedOf(key, { walked: [...round, 1] })).toEqual(round);
    expect(walkedOf(key, { walked: "12" } as never)).toEqual([]);
    expect(walkedOf(key, null as never)).toEqual([]);
    expect(walkedOf(read(vector("dots-plane-key").scene), { walked: [1] })).toEqual([]);
  });

  test("leads the solver to the goal round, and then to the lengths", () => {
    const own = read(vector("lengths-2-key-round").scene);
    expect(dots.moves(own, dots.start(own))).toEqual([{ walk: 1 }]);
    const graph = stateGraph(dots, vector("lengths-2-key-round").scene, "0");
    // The start and a state for each side walked: no length is one of the walk's.
    expect(graph.ok && graph.graph.nodes.length).toBe(6);
    const all = play(key, dots.start(key), ...walks(5));
    expect(dots.moves(key, all)).toEqual([{ write: { side: 3, length: 7 } }]);
  });
});

describe("the wrong states of the lesson's steps", () => {
  const round = [1, 2, 3, 4, 5];
  const cases: [string, State, readonly State[]][] = [
    [
      "lengths-2-key-round",
      { walked: round, written: [null, null, null, null, null] },
      [{ walked: [] }, { walked: [1, 2, 3] }, { walked: [1, 2, 3, 4] }],
    ],
    [
      "lengths-2-key",
      { walked: round, written: [null, null, 7, 15, null] },
      [
        { walked: round, written: [null, null, null, null, null] },
        { walked: round, written: [null, null, 15, 7, null] },
        { walked: round, written: [null, null, 7, null, null] },
        { walked: round, written: [null, null, null, 15, null] },
      ],
    ],
    [
      "lengths-2-box-rectangle",
      { pushed: ["across", "down"] },
      [{ pushed: [] }, { pushed: ["across"] }, { pushed: ["down"] }],
    ],
    ["lengths-2-riddle", { chosen: 56 }, [{}, { chosen: 28 }, { chosen: 44 }]],
  ];

  test.each(cases)(
    "%s: none of them meets its goal, and the step's own state does",
    (name, right, wrong) => {
      const scene = read(vector(name).scene);
      expect(dots.meets(scene, right)).toBe(true);
      for (const state of wrong) {
        expect(dots.meets(scene, state), JSON.stringify(state)).toBe(false);
      }
    },
  );

  test("push the steps of the solver by the fewest ways, whichever first", () => {
    const scene = read(vector("lengths-2-box-rectangle").scene);
    const start = dots.start(scene);
    expect(dots.moves(scene, start)).toEqual([{ push: "across" }, { push: "down" }]);
    const down = play(scene, start, { push: "down" });
    expect(dots.moves(scene, down)).toEqual([{ push: "across" }]);
    // Where the goal is the perimeter, the pushes are the learner's alone and no search lists them.
    const box = read(vector("lengths-2-box").scene);
    expect(dots.moves(box, dots.start(box))).toEqual([]);
  });
});

describe("the moves of a plane figure", () => {
  const key = read(vector("dots-plane-key").scene);

  test("read a state from outside: a length the box holds on a side not given, the ways known", () => {
    expect(writtenOf(key, { written: [7, 7, 9, 12, 9] })).toEqual([null, 7, null, null, 9]);
    expect(writtenOf(key, { written: [null, 5, "9", 9.5, 9] } as never)).toEqual([
      null,
      null,
      null,
      null,
      9,
    ]);
    expect(writtenOf(key, { written: 7 } as never)).toEqual([null, null, null, null, null]);
    // A 0 the box holds is no length a side is written with.
    const zero = read({ ...vector("dots-plane-key").scene, box: [0, 7, 9, 12, 44] });
    expect(writtenOf(zero, { written: [null, 0, null, null, 9] })).toEqual([
      null,
      null,
      null,
      null,
      9,
    ]);
    expect(writtenOf(key, null as never)).toEqual([null, null, null, null, null]);
    const stairsScene = read(vector("dots-plane-staircase").scene);
    expect(pushedOf(stairsScene, { pushed: ["down", "across", "up"] } as never)).toEqual([
      "across",
      "down",
    ]);
    expect(pushedOf(stairsScene, { pushed: "down" } as never)).toEqual([]);
    expect(pushedOf(key, { pushed: ["down"] } as never)).toEqual([]);
    expect(writtenOf(stairsScene, { written: [1] } as never)).toEqual([]);
  });

  test("lead the solver by the sides written in order, the first not yet written first", () => {
    const start = dots.start(key);
    expect(dots.moves(key, start)).toEqual([{ write: { side: 2, length: 7 } }]);
    const wrong = play(key, start, { write: { side: 2, length: 9 } });
    expect(dots.moves(key, wrong)).toEqual([{ write: { side: 2, length: 7 } }]);
    const one = play(key, start, { write: { side: 2, length: 7 } });
    expect(dots.moves(key, one)).toEqual([{ write: { side: 5, length: 9 } }]);
    const both = play(key, one, { write: { side: 5, length: 9 } });
    expect(dots.moves(key, both)).toEqual([]);
    expect(dots.meets(key, both)).toBe(true);
    const graph = stateGraph(dots, vector("dots-plane-key").scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(3);
    // A box that lacks a length to write leaves the goal out of reach, and is refused.
    expect(dots.read({ ...vector("dots-plane-key").scene, box: [9, 12] })).toEqual({
      ok: false,
      errors: [{ path: "/box", message: "a box that holds each length to write: side 2 takes 7" }],
    });
  });

  test("are refused where the figure tells no side to write, and meet nothing with no goal of lengths", () => {
    const playground = vector("dots-plane-playground").scene;
    expect(dots.read({ ...playground, operations: { write: {} } })).toEqual({
      ok: false,
      errors: [
        {
          path: "/operations/write",
          message: "sides whose lengths the figure tells: side 2 is not told",
        },
      ],
    });
    // A scene with no goal of lengths holds a state to no side.
    const noGoal = read({ ...vector("dots-plane-key").scene, goal: undefined });
    expect(dots.moves(noGoal, dots.start(noGoal))).toEqual([]);
    expect(dots.meets(noGoal, dots.start(noGoal))).toBe(false);
  });
});

describe("the perimeter of a sheet of squared paper", () => {
  test("is its cells' sides all round, with the runs from the top left corner", () => {
    expect(
      proofJson(prove(dots, { paper: { across: 3, down: 1 }, goal: { perimeter: {} } }, "0")),
    ).toEqual({
      key: 8,
      asks: "value",
      witness: { corners: ["A0", "A3", "B3", "B0"], runs: [3, 1, 3, 1] },
    });
  });

  test("refuses cells apart and cells that touch at a corner alone", () => {
    const message = {
      path: "/paper",
      message:
        "cells that make one shape: no part apart, no hole, no cell touching another at a corner alone",
    };
    expect(
      errorsOf({ paper: { across: 3, down: 1, out: [[1, 0]] }, goal: { perimeter: {} } }),
    ).toEqual([message]);
    expect(
      errorsOf({
        paper: {
          across: 2,
          down: 2,
          out: [
            [1, 0],
            [0, 1],
          ],
        },
        goal: { perimeter: {} },
      }),
    ).toEqual([message]);
  });
});

describe("the limits of lengths and rectangles", () => {
  test("hold a sheet of 3 by 2 cells that keeps its 18 rectangles on copies", () => {
    // Twenty copies is the most the lesson keeps on a phone: 18 rectangles of six cells, the
    // picks of 64 sets again for each count of copies kept in order.
    const graph = stateGraph(dots, vector("dots-rectangles-six").scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 6 * 19);
    expect(2 ** 6 * 19).toBeLessThanOrEqual(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 5);
  });

  test("hold a staircase of twelve sides with a box of six, its states a handful", () => {
    const steps = [
      [0, 0],
      [2, 0],
      [2, 2],
      [4, 2],
      [4, 4],
      [6, 4],
      [6, 6],
      [8, 6],
      [8, 8],
      [10, 8],
      [10, 10],
      [0, 10],
    ];
    const sides = [{}, {}, {}, {}, {}, {}, {}, {}, {}, {}, { length: 30 }, { length: 20 }];
    const scene = {
      plane: { corners: steps, sides },
      box: [100, 50, 60, 70, 80, 90],
      operations: { push: {}, choose: {} },
      goal: { perimeter: {} },
    };
    const graph = stateGraph(dots, scene, "0");
    // The choice alone moves the solver: the box's numbers and none, the pushes listed to no search.
    expect(graph.ok && graph.graph.nodes.length).toBe(7);
    expect(proofJson(prove(dots, scene, "0"))).toMatchObject({ key: 100 });
  });
});

describe("the schema of a plane figure", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(dotsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });

  const figure = rectangle([{ length: 8 }, { length: 4 }, {}, {}]);
  const samples: [string, unknown, boolean, boolean][] = [
    ["a figure", { plane: figure }, true, true],
    [
      "a figure with a unit and ticks",
      {
        plane: {
          ...rectangle([{ length: 8, ticks: 1 }, { length: 4 }, { ticks: 1 }, {}]),
          unit: "cm",
        },
      },
      true,
      true,
    ],
    [
      "a figure of two corners",
      {
        plane: {
          corners: [
            [0, 0],
            [4, 0],
          ],
          sides: [{}, {}],
        },
      },
      false,
      false,
    ],
    [
      "a corner of 25",
      {
        plane: {
          corners: [
            [0, 0],
            [25, 0],
            [4, 4],
          ],
          sides: [{}, {}, {}],
        },
      },
      false,
      false,
    ],
    [
      "a corner twice",
      {
        plane: {
          corners: [
            [0, 0],
            [4, 0],
            [0, 0],
          ],
          sides: [{}, {}, {}],
        },
      },
      false,
      false,
    ],
    ["a length of 0", { plane: rectangle([{ length: 0 }, {}, {}, {}]) }, false, false],
    ["a length of 10001", { plane: rectangle([{ length: 10001 }, {}, {}, {}]) }, false, false],
    ["a length in words", { plane: rectangle([{ length: "8" }, {}, {}, {}]) }, false, false],
    ["ticks of four", { plane: rectangle([{ ticks: 4 }, {}, {}, {}]) }, false, false],
    ["a side's member more", { plane: rectangle([{ more: 1 }, {}, {}, {}]) }, false, false],
    ["a unit with a digit", { plane: { ...figure, unit: "c3" } }, false, false],
    ["no sides", { plane: { corners: figure.corners } }, false, false],
    [
      "a figure beside points",
      { plane: figure, points: { A: [0, 0] }, lines: [["A", "A"]] },
      false,
      false,
    ],
    ["a figure beside a sheet", { plane: figure, paper: { across: 1, down: 1 } }, false, false],
    ["fewer sides than corners", { plane: { ...figure, sides: [{}, {}, {}] } }, true, false],
    [
      "a corner on a straight side",
      {
        plane: {
          corners: [
            [0, 0],
            [4, 0],
            [8, 0],
            [8, 4],
          ],
          sides: [{}, {}, {}, {}],
        },
      },
      true,
      false,
    ],
    ["the perimeter", { plane: figure, goal: { perimeter: {} } }, true, true],
    [
      "the perimeter beside a box",
      { plane: figure, box: [12, 24], operations: { choose: {} }, goal: { perimeter: {} } },
      true,
      true,
    ],
    ["a perimeter's member", { plane: figure, goal: { perimeter: { of: 1 } } }, false, false],
    [
      "the side asked",
      {
        plane: rectangle([{ length: 8 }, { length: 4 }, { length: "?" }, {}]),
        goal: { "side-length": {} },
      },
      true,
      true,
    ],
    [
      "the side asked by a perimeter",
      {
        plane: rectangle([{ length: 8 }, { length: 4 }, { length: "?" }, {}]),
        goal: { "side-length": { perimeter: 24 } },
      },
      true,
      true,
    ],
    [
      "a perimeter given of 0",
      { plane: figure, goal: { "side-length": { perimeter: 0 } } },
      false,
      false,
    ],
    ["no side asked", { plane: figure, goal: { "side-length": {} } }, false, false],
    [
      "a side asked of a sheet",
      { paper: { across: 2, down: 1 }, goal: { "side-length": {} } },
      false,
      false,
    ],
    [
      "the perimeter of a sheet",
      { paper: { across: 2, down: 1 }, goal: { perimeter: {} } },
      true,
      true,
    ],
    [
      "the perimeter of a drawing of lines",
      { points: { A: [0, 0], B: [4, 0] }, lines: [["A", "B"]], goal: { perimeter: {} } },
      false,
      false,
    ],
    ["a count on a figure", { plane: figure, goal: { count: { of: "square" } } }, false, false],
    [
      "a write",
      { plane: figure, box: [4, 8], operations: { write: {} }, goal: { perimeter: {} } },
      true,
      true,
    ],
    ["a write with no box", { plane: figure, operations: { write: {} } }, false, false],
    [
      "a write beside choose",
      { plane: figure, box: [4, 8], operations: { write: {}, choose: {} } },
      false,
      false,
    ],
    [
      "a write on a drawing",
      {
        points: { A: [0, 0], B: [4, 0] },
        lines: [["A", "B"]],
        box: [1, 2],
        operations: { write: {} },
      },
      false,
      false,
    ],
    ["a push", { plane: figure, operations: { push: {} } }, true, true],
    [
      "a walk with its goal",
      { plane: figure, operations: { walk: {} }, goal: { round: {} } },
      true,
      true,
    ],
    [
      "a walk before a write",
      { plane: figure, box: [4, 8], operations: { walk: {}, write: {} }, goal: { perimeter: {} } },
      true,
      true,
    ],
    ["a walk's member", { plane: figure, operations: { walk: { from: 1 } } }, false, false],
    [
      "a walk on a sheet",
      { paper: { across: 2, down: 1 }, operations: { walk: {} } },
      false,
      false,
    ],
    ["round with no walk", { plane: figure, goal: { round: {} } }, false, false],
    [
      "round by a side",
      { plane: figure, operations: { walk: {} }, goal: { round: { from: 1 } } },
      false,
      false,
    ],
    [
      "the rectangle of the steps",
      { plane: stairs, operations: { push: {} }, goal: { rectangle: {} } },
      true,
      true,
    ],
    [
      "the rectangle of a figure with no step",
      { plane: figure, operations: { push: {} }, goal: { rectangle: {} } },
      true,
      false,
    ],
    [
      "the rectangle beside a walk",
      { plane: stairs, operations: { push: {}, walk: {} }, goal: { rectangle: {} } },
      false,
      false,
    ],
    [
      "the rectangle beside a write",
      { plane: stairs, box: [4, 8], operations: { push: {}, write: {} }, goal: { rectangle: {} } },
      false,
      false,
    ],
    ["the rectangle with no push", { plane: stairs, goal: { rectangle: {} } }, false, false],
    [
      "a push on a sheet",
      { paper: { across: 2, down: 1 }, operations: { push: {} } },
      false,
      false,
    ],
    ["a pick on a figure", { plane: figure, operations: { pick: {} } }, false, false],
    [
      "rectangles on sticks",
      {
        lattice: { across: 2, down: 2 },
        sticks: ["0.0-1.0"],
        goal: { count: { of: "rectangle" } },
      },
      false,
      false,
    ],
    [
      "first pieces",
      { paper: { across: 4, down: 1 }, goal: { count: { of: "rectangle", first: [1, 2] } } },
      true,
      true,
    ],
    [
      "a first piece twice",
      { paper: { across: 4, down: 1 }, goal: { count: { of: "rectangle", first: [1, 1] } } },
      false,
      false,
    ],
    [
      "a first piece of no figure",
      { paper: { across: 4, down: 1 }, goal: { count: { of: "rectangle", first: [5] } } },
      true,
      false,
    ],
    [
      "first pieces of sticks",
      {
        lattice: { across: 2, down: 2 },
        sticks: ["0.0-1.0"],
        goal: { count: { of: "sticks", first: [1] } },
      },
      false,
      false,
    ],
    [
      "first pieces on bands",
      {
        lattice: { across: 4, down: 4, look: "pegs" },
        bands: [
          {
            id: "a",
            color: "red",
            corners: [
              [0, 0],
              [2, 0],
              [2, 2],
            ],
          },
        ],
        goal: { count: { of: "square", in: "bands", first: [1] } },
      },
      false,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(dots.read(scene).ok).toBe(kind);
  });

  test("takes the moves and states of a plane figure, and no other", () => {
    for (const move of [
      { write: { side: 1, length: 1 } },
      { write: { side: 12, length: 100 } },
      { walk: 1 },
      { walk: 12 },
      { push: "across" },
      { push: "down" },
      { choose: 100 },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { write: { side: 0, length: 1 } },
      { write: { side: 13, length: 1 } },
      { write: { side: 1, length: 0 } },
      { write: { side: 1, length: 10001 } },
      { write: { side: 1 } },
      { write: { side: 1, length: 2, more: 1 } },
      { write: [1, 2] },
      { walk: 0 },
      { walk: 13 },
      { walk: "1" },
      { walk: 1, push: "down" },
      { push: "up" },
      { push: ["across"] },
      { push: "across", choose: 2 },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { written: [null, null, null] },
      { written: [null, 7, null, null, 9] },
      { walked: [] },
      { walked: [1, 2, 3], written: [null, null, null] },
      { pushed: [] },
      { pushed: ["across", "down"], chosen: 42 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { written: [null, null] },
      { written: [0, null, null] },
      { written: [10001, null, null] },
      { written: ["7", null, null] },
      { walked: [0] },
      { walked: [13] },
      { walked: 3 },
      { pushed: ["up"] },
      { pushed: ["down", "down"] },
      { pushed: "down" },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
  });
});

describe("the errors of reading a plane figure", () => {
  test("stop at the first side the schema refuses, and at the corners before the sides", () => {
    expect(errorsOf({ plane: { corners: [[0, 0]], sides: [{}] } })).toEqual([
      { path: "/plane/corners", message: "an array of 3 to 12 items" },
    ]);
    expect(
      errorsOf({
        plane: {
          corners: [
            [0, 0],
            [4, 0],
            [4, 4],
          ],
          sides: {},
        },
      }),
    ).toEqual([{ path: "/plane/sides", message: "an array of 3 to 12 items" }]);
    expect(
      errorsOf({
        plane: {
          corners: [
            [0, 0],
            [4, 0],
            [4, "4"],
          ],
          sides: [{}, {}, {}],
        },
      }),
    ).toEqual([{ path: "/plane/corners/2/1", message: "a whole number from 0 to 24" }]);
    expect(errorsOf({ plane: { corners: [[0, 0], [4, 0], 4], sides: [{}, {}, {}] } })).toEqual([
      { path: "/plane/corners/2", message: "an array of exactly 2 items" },
    ]);
    expect(
      errorsOf({
        plane: {
          corners: [
            [0, 0],
            [4, 0],
            [4, 4],
          ],
          sides: [1, {}, {}],
        },
      }),
    ).toEqual([{ path: "/plane/sides/0", message: "an object" }]);
    expect(errorsOf({ plane: [] })).toEqual([{ path: "/plane", message: "an object" }]);
  });
});

describe("a plane figure made of several joined at their sides", () => {
  // Two squares of 4 in a row, the side between them inside.
  const row = {
    corners: [
      [0, 0],
      [4, 0],
      [8, 0],
      [8, 4],
      [4, 4],
      [0, 4],
    ],
    inner: [
      [
        [4, 0],
        [4, 4],
      ],
    ],
    equal: true,
  };
  const sided = (first: object, more = 5) => [first, ...Array.from({ length: more }, () => ({}))];
  const walks = (figure: object) => ({
    plane: figure,
    operations: { walk: {} },
    goal: { perimeter: {} },
  });
  const messagesOf = (figure: object) => errorsOf(walks(figure)).map((e) => e.message);

  test("has its inner sides as parts, in no walk and no perimeter", () => {
    const scene = read(walks({ ...row, sides: sided({ length: 7 }) }));
    expect(parts(scene).map((part) => part.id)).toContain("inner-1");
    expect(
      proofJson(prove(dots, walks({ ...row, sides: sided({ length: 7 }) }), "0")),
    ).toMatchObject({ key: 42 });
    const start = dots.start(scene);
    const all = play(scene, start, ...[1, 2, 3, 4, 5, 6].map((walk): Move => ({ walk })));
    expect(walkedOf(scene, all)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(dots.play(scene, start, { walk: 7 } as Move, at)).toEqual({
      ok: false,
      reason: "no-side",
    });
  });

  test("shares a perimeter among its equal sides, by the ticks they have or as the scene says", () => {
    const figure = plane({ ...row, sides: sided({ length: "?" }) });
    const read = told(figure, 42);
    expect(read).toMatchObject({ lengths: [7, 7, 7, 7, 7, 7] });
    expect(typeof read === "string" ? [] : read.steps.slice(0, 2)).toEqual([
      { side: 1, length: 7, by: "perimeter", from: [], among: 6 },
      { side: 2, length: 7, by: "equal", from: [1] },
    ]);
    expect(told(figure, 40)).toBe("a perimeter the sides fit: 6 equal sides would share 40");
    const ticked = plane(rectangle([{ length: 5 }, { length: "?", ticks: 1 }, {}, { ticks: 1 }]));
    expect(told(ticked, null)).toMatchObject({ lengths: [5, null, 5, null] });
  });

  test("has a length told of several sides along one line, which its equal sides share", () => {
    const along = plane({
      ...row,
      sides: sided({ length: "?" }),
      runs: [{ from: 1, to: 2, length: 18 }],
    });
    expect(told(along, null)).toMatchObject({
      lengths: [9, 9, 9, 9, 9, 9],
      steps: expect.arrayContaining([{ side: 1, length: 9, by: "run", from: [], among: 2 }]),
    });
    // The rest of a run is what its sides told leave of it, and a run told by its sides is held to them.
    const part = plane({
      corners: row.corners,
      inner: row.inner,
      sides: [{ length: 5 }, {}, { length: 4 }, {}, {}, {}],
      runs: [{ from: 1, to: 2, length: 12 }],
    });
    expect(told(part, null)).toMatchObject({
      lengths: [5, 7, 4, null, null, 4],
      steps: expect.arrayContaining([{ side: 2, length: 7, by: "run", from: [1] }]),
    });
    // Neither of the two sides below has a length, and the perimeter needs none of them.
    expect(perimeterOf(part, told(part, null) as never)).toMatchObject({ value: 32 });
    const off = (length: number, second: object) =>
      messagesOf({
        corners: row.corners,
        inner: row.inner,
        sides: [{ length: 5 }, second, { length: 4 }, {}, {}, {}],
        runs: [{ from: 1, to: 2, length }],
      });
    expect(off(12, { length: 8 })).toEqual(["a run its sides fit: sides 1 to 2 add up to 13"]);
    expect(off(5, {})).toEqual(["a run its sides fit: side 2 would be 0"]);
  });

  test("reads a run into the perimeter of a figure with slanting sides, and into the side it leaves", () => {
    // Three triangles in a row: the base parted in two, of which only the whole is told.
    const trapezoid = (last: object) => ({
      corners: [
        [0, 6],
        [6, 6],
        [12, 6],
        [9, 0],
        [3, 0],
      ],
      inner: [
        [
          [3, 0],
          [6, 6],
        ],
        [
          [6, 6],
          [9, 0],
        ],
      ],
      sides: [{}, {}, { length: 5 }, { length: 6 }, last],
      runs: [{ from: 1, to: 2, length: 12 }],
    });
    expect(proofJson(prove(dots, walks(trapezoid({ length: 5 })), "0"))).toMatchObject({ key: 28 });
    expect(told(plane(trapezoid({ length: "?" })), 29)).toMatchObject({
      lengths: [null, null, 5, 6, 6],
      steps: [{ side: 5, length: 6, by: "perimeter", from: [1, 2, 3, 4] }],
    });
    expect(told(plane(trapezoid({ length: 5 })), 30)).toBe(
      "a perimeter the sides fit: they add up to 28",
    );
  });

  test("is refused where an inner side is none, a run no straight line, or equal sides differ", () => {
    const sides = sided({ length: 4 });
    const inner = (...list: number[][][]) => ({ ...row, sides, inner: list });
    expect(
      messagesOf(
        inner([
          [4, 0],
          [4, 0],
        ]),
      ),
    ).toEqual(["a side between two places"]);
    expect(messagesOf({ ...row, sides, inner: [[[4, 0]]] })).toEqual([
      "an array of exactly 2 items",
    ]);
    // Laid along the edge: it shares more than an end with a side of it.
    expect(
      messagesOf({
        ...row,
        sides,
        inner: [
          [
            [4, 0],
            [4, 4],
          ],
          [
            [0, 0],
            [8, 0],
          ],
        ],
      }),
    ).toEqual(["a side that meets the others at its ends alone"]);
    expect(messagesOf({ ...row, sides, equal: false })).toEqual(["true, or left out"]);
    expect(messagesOf({ ...row, sides: [{ length: 4 }, { length: 5 }, {}, {}, {}, {}] })).toEqual([
      "the length of the sides equal to it, 4",
    ]);
    const run = (from: number, to: number) => ({
      ...row,
      sides,
      runs: [{ from, to, length: 8 }],
    });
    expect(messagesOf(run(1, 1))).toEqual(["two sides or more: the length of one is its own"]);
    expect(messagesOf(run(2, 1))).toHaveLength(1);
    expect(messagesOf(run(1, 7))).toEqual(["a whole number from 1 to 6"]);
    // Sides all round the figure end where they begin: no line.
    expect(messagesOf({ ...row, sides, runs: [{ from: 1, to: 6, length: 36 }] })).toEqual([
      "sides one after another along one straight line, the first before the last",
    ]);
    expect(messagesOf({ ...row, sides, runs: [7] })).toEqual(["an object"]);
    expect(messagesOf({ ...row, sides, runs: [] })).toHaveLength(1);
  });

  test("lets two inner sides meet inside it, as the corners of four squares do", () => {
    const four = {
      corners: [
        [0, 0],
        [4, 0],
        [8, 0],
        [8, 4],
        [8, 8],
        [4, 8],
        [0, 8],
        [0, 4],
      ],
      inner: [
        [
          [4, 0],
          [4, 4],
        ],
        [
          [4, 4],
          [4, 8],
        ],
        [
          [0, 4],
          [4, 4],
        ],
        [
          [4, 4],
          [8, 4],
        ],
      ],
      sides: sided({ length: 2 }, 7),
      equal: true,
    };
    expect(proofJson(prove(dots, walks(four), "0"))).toMatchObject({ key: 16 });
  });
});
