import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { addsOf, floorOf, hiddenOf, towersOf } from "./count.ts";
import { breaksOf, dotsOf, isDie, outOfSight, seenOf, unseenOf } from "./dice.ts";
import { limit, solids } from "./index.ts";
import { eyeView, type Move, type Scene, type State, supposition } from "./kind.ts";
import { schemaId, solidsSchema, version } from "./schema.ts";
import handles from "./solids.handles.json" with { type: "json" };
import {
  bySquare,
  gridOf,
  makersOf,
  ringOf,
  sideView,
  squaresOf,
  topView,
  towerPart,
} from "./views.ts";

const read = (input: unknown): Scene => {
  const r = solids.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = solids.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

// A building of two rows, the back row 1, 2 and 0, the front row 3, 0 and 1: its low tower at the
// back left stands behind the tower of three and beside one of two.
const rows = [
  [1, 2, 0],
  [3, 0, 1],
];
const key = {
  building: { rows },
  views: [{ id: "front", from: "front", paint: true }],
  box: [
    { id: "a", shows: [1, 2, 3] },
    { id: "b", shows: [3, 2, 1] },
    {
      id: "c",
      top: [
        [1, 1, 0],
        [1, 0, 1],
      ],
    },
  ],
  words: { arrow: "Front", front: "From the front" },
  room: ["top"],
  goal: { view: "back" },
};

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

describe("the views of a building", () => {
  test("from each side, each column as high as its tallest tower, as the eye meets them", () => {
    expect(sideView(rows, "front")).toEqual([3, 2, 1]);
    expect(sideView(rows, "back")).toEqual([1, 2, 3]);
    expect(sideView(rows, "left")).toEqual([2, 3]);
    expect(sideView(rows, "right")).toEqual([3, 2]);
    expect(topView(rows)).toEqual([
      [1, 1, 0],
      [1, 0, 1],
    ]);
    expect(sideView([[2, 1, 3]], "back")).toEqual([3, 1, 2]);
    expect(sideView([[2, 1, 3]], "right")).toEqual([3]);
  });

  test("names a tower by its row and place, the front row alone on a building of one row", () => {
    expect(towerPart(rows, 0, 0)).toBe("back-1");
    expect(towerPart(rows, 1, 2)).toBe("front-3");
    expect(towerPart([[2, 1, 3]], 0, 1)).toBe("front-2");
  });

  test("names the tower that makes each column, the nearest of the tallest, and the others", () => {
    // From the front, the tower at the back left hides behind the tall one, as Tom cannot see it.
    expect(makersOf(rows, "front")).toEqual({
      columns: ["front-1", "back-2", "front-3"],
      others: ["back-1"],
    });
    // Two towers alike in a line: the one nearer the eye makes the column, from either side.
    const twins = [
      [2, 0],
      [2, 1],
    ];
    expect(makersOf(twins, "front")).toEqual({
      columns: ["front-1", "front-2"],
      others: ["back-1"],
    });
    expect(makersOf(twins, "back")).toEqual({
      columns: ["front-2", "back-1"],
      others: ["front-1"],
    });
    expect(makersOf(twins, "left")).toEqual({
      columns: ["back-1", "front-1"],
      others: ["front-2"],
    });
    expect(makersOf(twins, "right")).toEqual({
      columns: ["front-1", "back-1"],
      others: ["front-2"],
    });
    expect(makersOf(twins, "top")).toEqual({
      rows: [
        ["back-1", null],
        ["front-1", "front-2"],
      ],
    });
  });

  test("lays a grid as wide as the side's places or rows and as high as the tallest tower", () => {
    expect(gridOf(rows, "front")).toEqual({ columns: 3, levels: 3 });
    expect(gridOf(rows, "left")).toEqual({ columns: 2, levels: 3 });
    expect(gridOf(rows, "top")).toEqual({ columns: 3, levels: 2 });
    expect(squaresOf(rows, "front")).toEqual(["1-1", "1-2", "1-3", "2-1", "2-2", "3-1"]);
    expect(squaresOf(rows, "top")).toEqual(["1-1", "1-2", "2-2", "3-1"]);
    expect(squaresOf(rows, "right")).toEqual(["1-1", "1-2", "1-3", "2-1", "2-2"]);
  });
});

describe("the rules", () => {
  const scene = read(key);
  const start = solids.start(scene);

  test("start with nothing painted, nothing chosen and no eye, the building drawn from the front", () => {
    expect(start).toEqual({ painted: { front: [] }, chosen: null, eye: null });
    expect(solids.start(read(without(key, "views")))).toEqual({
      painted: {},
      chosen: null,
      eye: null,
    });
  });

  test("refuse a state that is none of the scene's, and it meets nothing", () => {
    const states: unknown[] = [
      null,
      { ...start, eye: "back" },
      { ...start, chosen: "z" },
      { ...start, painted: [] },
      { ...start, painted: { front: [], top: [] } },
      { ...start, painted: { front: ["2-1", "1-1"] } },
      { ...start, painted: { front: ["1-1", "1-1"] } },
      { ...start, painted: { front: ["4-1"] } },
      { ...start, painted: { front: [1] } },
      { ...start, painted: { front: "1-1" } },
      { ...start, more: 1 },
    ];
    for (const state of states) {
      const played = solids.play(scene, state as State, { choose: "a" }, at);
      expect(played, JSON.stringify(state)).toEqual({ ok: false, reason: "not-a-state" });
      expect(solids.meets(scene, state as State)).toBe(false);
    }
  });

  test("list every square of each grid to paint, then every picture of the box", () => {
    expect(solids.moves(scene, start)).toEqual([
      ...["1-1", "1-2", "1-3", "2-1", "2-2", "2-3", "3-1", "3-2", "3-3"].map((s) => ({
        paint: `view-front-${s}`,
      })),
      { choose: "a" },
      { choose: "b" },
      { choose: "c" },
    ]);
  });

  test("meet a goal of a side by a grid of that side painted as the view shows, and no other", () => {
    const fromBehind = read({
      ...key,
      views: [
        { id: "front", from: "front", paint: true },
        { id: "behind", from: "back", paint: true },
      ],
      words: { ...key.words, back: "From behind" },
    });
    let state = solids.start(fromBehind);
    for (const square of ["1-1", "2-1", "2-2", "3-1", "3-2", "3-3"]) {
      const played = solids.play(fromBehind, state, { paint: `view-behind-${square}` }, at);
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(solids.meets(fromBehind, state)).toBe(true);
    // The same squares on the grid from the front, the picture from the front, meet nothing.
    const front = { ...state, painted: { front: state.painted.behind ?? [], behind: [] } };
    expect(solids.meets(fromBehind, front)).toBe(false);
  });

  test("ask no key of a scene with no goal, and the picture's part of one with a goal", () => {
    expect(solids.hasGoal(read(without(key, "goal")))).toBe(false);
    expect(solids.asks?.(read(without(key, "goal")))).toEqual({ key: "fewest" });
    expect(proofJson(prove(solids, key, "0"))).toEqual({
      key: ["box-a"],
      asks: "parts",
      witness: { columns: ["front-3", "back-2", "front-1"], others: ["back-1"] },
    });
  });
});

describe("the reading", () => {
  test("refuses a view given from a side that is not the building's, and a goal no picture answers", () => {
    expect(
      errorsOf({ ...key, views: [{ id: "v", from: "left", shows: [3, 2], label: "Ann's" }] }),
    ).toEqual([{ path: "/views/0", message: "the building's view from the left" }]);
    expect(
      errorsOf({
        ...key,
        views: [
          {
            id: "v",
            top: [
              [1, 1, 1],
              [1, 0, 1],
            ],
            label: "Ann's",
          },
        ],
      }),
    ).toEqual([{ path: "/views/0", message: "the building's view from above" }]);
    expect(errorsOf({ ...key, goal: { view: "top" }, box: key.box.slice(0, 2) })).toEqual([
      { path: "/box", message: "a picture of the building's view from above" },
    ]);
    expect(errorsOf(without(key, "box"))).toEqual([
      { path: "", message: 'the member "box" is missing: a goal\'s answer is a thing of it' },
    ]);
  });

  test("takes a view given with no side named, whatever it shows", () => {
    const ben = read({
      ...without(key, "goal"),
      views: [{ id: "ben", shows: [2, 3, 1], label: "Ben's picture" }],
    });
    expect(ben.views).toEqual([
      { id: "ben", shows: [2, 3, 1], from: null, label: "Ben's picture" },
    ]);
  });
});

// The fork of the lesson of views: the back row 1, 0 and 2 cubes, the front row 0, 3 and 1, and
// Ben's picture beside it, the view the eye's view is laid beside.
const fork = {
  building: {
    rows: [
      [1, 0, 2],
      [0, 3, 1],
    ],
  },
  views: [{ id: "ben", shows: [2, 3, 1], label: "Ben's picture" }],
  words: { arrow: "Front" },
  look: "ben",
};

describe("the eye", () => {
  const scene = read(fork);
  const start = solids.start(scene);
  const look = (side: string) => {
    const played = solids.play(scene, start, { look: side } as Move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  };

  test("rings the first column that differs, or the place of a column one view lacks", () => {
    expect(ringOf([1, 3, 2], [2, 3, 1])).toBe(1);
    expect(ringOf([3, 2], [2, 3, 1])).toBe(3);
    expect(ringOf([2, 3, 1, 1], [2, 3, 1])).toBe(4);
    expect(ringOf([2, 3, 1], [2, 3, 1])).toBeNull();
  });

  test("lays nothing before a look, and the eye's view beside Ben's after one", () => {
    expect(start.eye).toBeNull();
    expect(eyeView(scene, start)).toBeNull();
    expect(eyeView(scene, look("front"))).toEqual({ view: "ben", shows: [1, 3, 2], ring: 1 });
    expect(eyeView(scene, look("right"))).toEqual({ view: "ben", shows: [3, 2], ring: 3 });
    expect(eyeView(scene, look("back"))).toEqual({ view: "ben", shows: [2, 3, 1], ring: null });
    expect(eyeView(scene, look("left"))).toEqual({ view: "ben", shows: [2, 3], ring: 3 });
  });

  test("lists the four sides after the box, and refuses a look where the scene names no view", () => {
    expect(solids.moves(scene, start)).toEqual(
      ["front", "back", "left", "right"].map((side) => ({ look: side })),
    );
    const plain = read(key);
    expect(solids.play(plain, solids.start(plain), { look: "back" }, at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(
      solids.play(scene, { ...start, eye: "back" }, { look: "top" } as unknown as Move, at),
    ).toEqual({ ok: false, reason: "no-side" });
    // An eye on a scene that names no view to look at is none of its states.
    expect(
      solids.play(plain, { ...solids.start(plain), eye: "back" }, { choose: "a" }, at),
    ).toEqual({ ok: false, reason: "not-a-state" });
    expect(eyeView(plain, { ...solids.start(plain), eye: "back" })).toBeNull();
  });

  test("refuses a view to look at that is no view given from a side", () => {
    expect(errorsOf({ ...fork, look: "q" })).toEqual([
      { path: "/look", message: "a view given from a side, of the building laid" },
    ]);
    const asked = {
      ...fork,
      views: [{ id: "q", from: "front", ask: true, label: "?" }],
      look: "q",
    };
    expect(errorsOf(asked)).toEqual([
      { path: "/look", message: "a view given from a side, of the building laid" },
    ]);
    expect(errorsOf({ ...fork, look: "Ben" })).toEqual([
      { path: "/look", message: "an ID in kebab-case, at most 12 characters" },
    ]);
  });
});

// The task views-hana-draws-a-side: Hana's drawing of two columns, from the left.
const hana = {
  building: {
    rows: [
      [0, 1, 3],
      [2, 1, 0],
    ],
  },
  views: [{ id: "hana", shows: [3, 2], label: "Hana's drawing" }],
  box: [
    { id: "front", side: "front" },
    { id: "right", side: "right", label: "right" },
    { id: "top", side: "top" },
    { id: "left", side: "left" },
  ],
  words: { arrow: "Front", front: "front", top: "top", left: "left" },
  goal: { side: "hana" },
};

describe("the goal of a side", () => {
  test("is the side of the box whose view is the one given, met where it is chosen", () => {
    const scene = read(hana);
    expect(scene.answer?.thing).toBe("left");
    const chosen = (id: string) => ({ ...solids.start(scene), chosen: id });
    expect(solids.meets(scene, chosen("left"))).toBe(true);
    expect(solids.meets(scene, chosen("right"))).toBe(false);
    expect(proofJson(prove(solids, hana, "0"))).toMatchObject({ key: ["box-left"] });
  });

  test("refuses a box with no side that answers, or two, and a view whose side is named", () => {
    expect(errorsOf({ ...hana, box: hana.box.slice(0, 3) })).toEqual([
      { path: "/box", message: 'the side the view "hana" is seen from' },
    ]);
    const row = {
      ...hana,
      building: { rows: [[1, 2, 1]] },
      views: [{ id: "hana", shows: [1, 2, 1], label: "x" }],
    };
    expect(
      errorsOf({ ...row, box: [...hana.box, { id: "back", side: "back", label: "back" }] }),
    ).toEqual([
      { path: "/box", message: "one thing alone that answers the goal, not front and back" },
    ]);
    expect(errorsOf({ ...hana, views: [{ id: "hana", from: "left", shows: [3, 2] }] })).toEqual([
      { path: "/goal/side", message: "a view given from a side the scene does not name" },
    ]);
    expect(errorsOf({ ...hana, goal: { side: "nobody" } })).toEqual([
      { path: "/goal/side", message: "a view given from a side the scene does not name" },
    ]);
  });

  test("refuses a goal of no member, of two, and of a building that is not true", () => {
    expect(errorsOf({ ...hana, goal: {} })).toEqual([
      {
        path: "/goal",
        message:
          "one member: view, side, building, count, plan, complete, opposite, seen, hidden, left, missing, lifted, most, net, cube, folded, painted, sawn, lands, prints, square, lying, edge, wrapped, fewest, built, layer, water, stone, rises, depth, sunk, out, cubes, fits, apart, laid, surface, outside, shortest, over, best, opened",
      },
    ]);
    expect(errorsOf({ ...hana, goal: { side: "hana", view: "left" } })).toEqual([
      {
        path: "/goal",
        message:
          "one member: view, side, building, count, plan, complete, opposite, seen, hidden, left, missing, lifted, most, net, cube, folded, painted, sawn, lands, prints, square, lying, edge, wrapped, fewest, built, layer, water, stone, rises, depth, sunk, out, cubes, fits, apart, laid, surface, outside, shortest, over, best, opened",
      },
    ]);
    expect(errorsOf({ ...without(hana, "building"), goal: { building: 1 } })).toContainEqual({
      path: "/goal/building",
      message: "true",
    });
    expect(errorsOf({ ...hana, goal: { side: "Hana" } })).toContainEqual({
      path: "/goal/side",
      message: "an ID in kebab-case, at most 12 characters",
    });
    // A building that is not true is that error alone: the scene's building is still its own.
    expect(errorsOf({ ...hana, goal: { building: false } })).toEqual([
      { path: "/goal/building", message: "true" },
    ]);
    expect(errorsOf({ ...hana, goal: { side: "a".repeat(13) } })).toEqual([
      { path: "/goal/side", message: "an ID in kebab-case, at most 12 characters" },
    ]);
    // A view the reading refused is said once, not again where the goal or the look names it.
    const bad = { ...hana, views: [{ id: "hana", shows: [3, 9], label: "Hana's drawing" }] };
    expect(errorsOf(bad)).toEqual([
      { path: "/views/0/shows/1", message: "a whole number from 0 to 5" },
    ]);
    expect(errorsOf({ ...bad, look: "hana" })).toEqual([
      { path: "/views/0/shows/1", message: "a whole number from 0 to 5" },
    ]);
  });
});

// The task views-front-and-left-two-rows: Leila's views from the front and from the left.
const leila = {
  views: [
    { id: "front", from: "front", shows: [2, 1, 3] },
    { id: "left", from: "left", shows: [3, 2] },
  ],
  box: [
    {
      id: "a",
      rows: [
        [1, 0, 3],
        [2, 1, 0],
      ],
      front: "left",
    },
    { id: "d", rows: [[1, 0, 3]] },
  ],
  words: { arrow: "Front", front: "From the front", left: "From the left" },
  goal: { building: true },
};

describe("the goal of a building", () => {
  test("lays no building, and is the building of the box that gives every view", () => {
    const scene = read(leila);
    expect(scene.rows).toBeNull();
    expect(scene.box[0]).toEqual({ id: "a", rows: leila.box[0]?.rows, front: "left" });
    expect(scene.answer?.thing).toBe("a");
    expect(solids.start(scene)).toEqual({ painted: {}, chosen: null, eye: null });
    expect(solids.meets(scene, { painted: {}, chosen: "a", eye: null })).toBe(true);
    expect(solids.meets(scene, { painted: {}, chosen: "d", eye: null })).toBe(false);
  });

  test("refuses a building beside it, a view it cannot read, no views, and no building that fits", () => {
    expect(errorsOf({ ...leila, building: { rows: [[1]] } })).toEqual([
      { path: "/building", message: "no building: the goal asks which building it is" },
    ]);
    expect(errorsOf({ ...leila, views: [{ id: "ben", shows: [3, 2], label: "Ben's" }] })).toEqual([
      { path: "/views/0", message: "a view given from a side named or from above" },
    ]);
    expect(errorsOf(without(leila, "views"))).toEqual([
      { path: "", message: 'the member "views" is missing: the building gives them' },
    ]);
    expect(errorsOf({ ...leila, box: leila.box.slice(1) })).toEqual([
      { path: "/box", message: "a building that gives every view" },
    ]);
    expect(errorsOf({ ...leila, look: "front" })).toContainEqual({
      path: "/look",
      message: "a view given from a side, of the building laid",
    });
    expect(errorsOf(without(without(leila, "goal"), "box"))).toEqual([
      { path: "", message: 'the member "building" is missing' },
    ]);
  });

  test("refuses things alike — the same side twice, the same building twice — and a front not left", () => {
    expect(
      errorsOf({ ...leila, box: [...leila.box, { id: "e", rows: [[1, 0, 3]], front: "left" }] }),
    ).toEqual([{ path: "/box/2", message: "a thing unlike every other of the box" }]);
    expect(
      errorsOf({ ...hana, box: [...hana.box, { id: "f", side: "front", label: "front" }] }),
    ).toEqual([{ path: "/box/4", message: "a thing unlike every other of the box" }]);
    expect(
      errorsOf({ ...leila, box: [{ ...leila.box[0], front: "right" }, leila.box[1]] }),
    ).toEqual([{ path: "/box/0/front", message: "left" }]);
    expect(errorsOf({ ...hana, box: [{ id: "x", side: "front", label: " " }] })).toContainEqual({
      path: "/box/0/label",
      message: "words of 1 to 32 characters, not only spaces",
    });
  });
});

// The riddle of the lesson of cubes and dice: two in front and two behind, the back left tower's
// bottom cube hidden.
const riddle = {
  building: {
    rows: [
      [2, 2],
      [1, 1],
    ],
  },
  ground: ["back-1", "back-2", "front-1", "front-2"],
  box: [{ number: 4 }, { number: 5 }, { number: 6 }],
  goal: { count: true },
};

// The key of the lesson of cubes and dice, its fourth step: the plan of five squares to fill.
const plan = {
  building: {
    rows: [
      [2, 2, 1],
      [0, 1, 1],
    ],
  },
  ground: ["back-1", "back-2", "back-3", "front-2", "front-3"],
  plan: true,
  box: [1, 2, 3, 5, 6, 7].map((number) => ({ number })),
  goal: { plan: true },
};

// The task cubes-and-dice-wall-of-four: towers of 2 and 1 made a wall two long and four high.
const wall = {
  building: { rows: [[2, 1]] },
  box: [{ number: 3 }, { number: 5 }],
  goal: { complete: { length: 2, height: 4 } },
};

describe("the count", () => {
  test("hides a back cube with cubes in front of it, at its right and on top of it", () => {
    expect(hiddenOf(riddle.building.rows)).toEqual(["back-1-1"]);
    expect(
      hiddenOf([
        [2, 2, 1],
        [0, 1, 1],
      ]),
    ).toEqual(["back-2-1"]);
    expect(hiddenOf([[4, 4, 2]])).toEqual([]);
    expect(
      hiddenOf(
        [
          [3, 2],
          [2, 1],
        ],
        "a-",
      ),
    ).toEqual(["a-back-1-1", "a-back-1-2"]);
  });

  test("hides a cube that shows no face behind taller towers with none beside it as high", () => {
    // The top cube of a low tower, behind a tower of two and beside one of two.
    expect(
      hiddenOf([
        [1, 2],
        [2, 0],
      ]),
    ).toEqual(["back-1-1"]);
    // A bottom cube behind a low tower, a tower of two diagonal in front of it.
    expect(
      hiddenOf([
        [0, 3, 0],
        [1, 1, 2],
      ]),
    ).toEqual(["back-2-1"]);
    // The low tower's top shows its corner past a tower of two in front and one at its right.
    expect(
      hiddenOf([
        [1, 1],
        [2, 0],
      ]),
    ).toEqual([]);
  });

  test("refuses a count whose hidden cube holds up no cube in sight", () => {
    const top = {
      ...riddle,
      building: {
        rows: [
          [1, 2],
          [2, 0],
        ],
      },
      ground: ["back-1", "back-2", "front-1"],
    };
    expect(errorsOf(top)).toEqual([
      { path: "/building/rows", message: "a hidden cube that holds up a cube in sight" },
    ]);
  });

  test("refuses a count where a cube more could stand unseen, on an empty place or on a tower", () => {
    const unseen = [
      { path: "/building/rows", message: "no place where a cube more would stand unseen" },
    ];
    const empty = {
      ...riddle,
      building: {
        rows: [
          [0, 2],
          [2, 0],
        ],
      },
      ground: ["back-2", "front-1"],
    };
    expect(errorsOf(empty)).toEqual(unseen);
    // On the low tower at the back left a second cube would hide behind the towers of three.
    const tower = {
      ...riddle,
      building: {
        rows: [
          [1, 3],
          [3, 0],
        ],
      },
      ground: ["back-1", "back-2", "front-1"],
    };
    expect(errorsOf(tower)).toEqual([
      { path: "/building/rows", message: "a hidden cube that holds up a cube in sight" },
      ...unseen,
    ]);
  });

  test("counts every cube, the hidden one too, its witness each tower and the hidden cube", () => {
    const scene = read(riddle);
    expect(solids.asks?.(scene)).toEqual({
      key: "value",
      value: 6,
      witness: {
        towers: { "back-1": 2, "back-2": 2, "front-1": 1, "front-2": 1 },
        hidden: ["back-1-1"],
      },
    });
    const five = solids.play(scene, solids.start(scene), { choose: "5" }, at);
    expect(five.ok && solids.meets(scene, five.state)).toBe(false);
    const six = solids.play(scene, solids.start(scene), { choose: "6" }, at);
    expect(six.ok && solids.meets(scene, six.state)).toBe(true);
  });

  test("lays the floor's squares, the ground's towers and the cubes a wall needs", () => {
    expect(floorOf(plan.building.rows)).toEqual([
      "back-1",
      "back-2",
      "back-3",
      "front-1",
      "front-2",
      "front-3",
    ]);
    expect(towersOf([[1, 0, 2]], "leo-")).toEqual({ "leo-front-1": 1, "leo-front-3": 2 });
    expect(addsOf([[2, 1]], { length: 3, height: 2 })).toEqual({
      "front-1": 0,
      "front-2": 1,
      "front-3": 2,
    });
  });

  test("refuses a count with no ground, a ground the floor does not tell, and no card of it", () => {
    expect(errorsOf(without(riddle, "ground"))).toEqual([
      { path: "", message: 'the member "ground" is missing: the count rests on it' },
    ]);
    expect(errorsOf({ ...riddle, ground: ["back-1", "back-1"] })).toEqual([
      { path: "/ground/1", message: "this square is given twice" },
    ]);
    expect(errorsOf({ ...riddle, ground: ["back-1", "back-2", "front-1", "front-3"] })).toEqual([
      { path: "/ground/3", message: "a square of the floor that holds a cube" },
      { path: "/ground", message: "every square that holds a cube" },
    ]);
    expect(errorsOf({ ...riddle, box: [{ number: 5 }] })).toEqual([
      { path: "/box", message: "a card of the count, 6" },
    ]);
    expect(errorsOf({ ...riddle, box: [{ number: 5 }, { number: 5 }] })).toEqual([
      { path: "/box/1", message: "a thing unlike every other of the box" },
    ]);
  });

  test("reads a building beside, refusing an ID that begins as another part does", () => {
    const zara = {
      building: { rows: [[2, 2, 2]], label: "Zara" },
      beside: [{ id: "leo", rows: [[1, 3]], label: "Leo" }],
      ground: "row",
      box: [{ number: 10 }],
      goal: { count: true },
    };
    expect(read(zara)).toMatchObject({ label: "Zara", beside: [{ id: "leo", label: "Leo" }] });
    for (const id of ["view", "box-a", "plan"]) {
      expect(errorsOf({ ...zara, beside: [{ id, rows: [[1, 3]] }] })).toEqual([
        { path: "/beside/0/id", message: "an ID that begins with no view, box or plan" },
      ]);
    }
    expect(read({ ...zara, beside: [{ id: "boxer", rows: [[1, 3]] }] }).beside).toHaveLength(1);
    expect(errorsOf({ ...zara, ground: ["front-1", "front-2", "front-3"] })).toEqual([
      { path: "/ground", message: '"row", where a building stands beside' },
    ]);
    expect(errorsOf({ ...zara, room: ["plan", "plan"] })).toEqual([
      { path: "/room/1", message: "the plan is given twice" },
    ]);
    expect(errorsOf({ ...zara, plan: false, goal: { building: true } })).toEqual([
      { path: "/building", message: "no building: the goal asks which building it is" },
      { path: "/beside", message: "no building: the goal asks which building it is" },
      { path: "/ground", message: "no building: the goal asks which building it is" },
      { path: "/plan", message: "no building: the goal asks which building it is" },
      { path: "/plan", message: 'true, or "given"' },
      { path: "", message: 'the member "views" is missing: the building gives them' },
    ]);
  });
});

describe("the plan", () => {
  test("writes a card's number on a square of the ground, in the floor's order", () => {
    const scene = read(plan);
    const start = solids.start(scene);
    expect(start).toEqual({ painted: {}, chosen: null, eye: null, filled: {} });
    const one = solids.play(scene, start, { fill: { at: "front-3", number: 1 } }, at);
    const two = one.ok && solids.play(scene, one.state, { fill: { at: "back-1", number: 2 } }, at);
    const filled = two !== false && two.ok ? two.state.filled : undefined;
    expect(JSON.stringify(filled)).toBe('{"back-1":2,"front-3":1}');
  });

  test("meets the goal where each square holds its tower's height, the key the fewest moves", () => {
    const scene = read(plan);
    expect(solids.asks?.(scene)).toEqual({ key: "fewest" });
    const filled = { "back-1": 2, "back-2": 2, "back-3": 1, "front-2": 1, "front-3": 1 };
    expect(solids.meets(scene, { painted: {}, chosen: null, eye: null, filled })).toBe(true);
    const off = { ...filled, "back-2": 1 };
    expect(solids.meets(scene, { painted: {}, chosen: null, eye: null, filled: off })).toBe(false);
    // Every way of writing the cards a tower of grade 1 may be high, 1, 2 and 3, or none, on five
    // squares: 5 is past grade 1's tallest tower, 4.
    const proof = prove(solids, plan, "0");
    expect(proofJson(proof)).toMatchObject({ key: 5 });
    expect("graph" in proof && proof.graph.nodes.length).toBe(4 ** 5);
    // A tower of five makes 5 a height the plan takes.
    const tall = read({
      ...plan,
      building: {
        rows: [
          [5, 2, 1],
          [0, 1, 1],
        ],
      },
    });
    expect(
      solids.play(tall, solids.start(tall), { fill: { at: "back-1", number: 5 } }, at),
    ).toMatchObject({ ok: true });
    expect(
      solids.play(scene, solids.start(scene), { fill: { at: "back-1", number: 5 } }, at),
    ).toEqual({ ok: false, reason: "not-a-height" });
  });

  test("refuses what no fill is, and a state whose squares are out of order or off the plan", () => {
    const scene = read(plan);
    const start = solids.start(scene);
    for (const move of [{ fill: { at: "back-1", number: 2, more: 1 } }, { fill: [] }]) {
      expect(solids.play(scene, start, move as unknown as Move, at)).toEqual({
        ok: false,
        reason: "not-a-move",
      });
    }
    const chosen = { painted: {}, chosen: "2", eye: null, filled: {} };
    expect(solids.play(scene, chosen, { fill: { at: "back-1", number: 2 } }, at)).toEqual({
      ok: false,
      reason: "not-a-state",
    });
    for (const filled of [
      { "front-3": 1, "back-1": 2 },
      { "front-1": 1 },
      { "back-1": 4 },
      { "back-1": 1.5 },
      [],
    ]) {
      const state = { painted: {}, chosen: null, eye: null, filled } as unknown as State;
      expect(solids.play(scene, state, { add: "front-1" }, at)).toEqual({
        ok: false,
        reason: "not-a-state",
      });
    }
    const noPlan = read(without(plan, "goal"));
    expect(solids.play(noPlan, start, { choose: "2" }, at)).toMatchObject({ ok: true });
    expect(
      solids.play(
        read(riddle),
        solids.start(read(riddle)),
        { fill: { at: "back-1", number: 2 } },
        at,
      ),
    ).toEqual({ ok: false, reason: "op-not-in-scene" });
  });

  test("refuses a plan with no ground, a goal of the plan with none laid, and no card of a height", () => {
    expect(errorsOf(without(plan, "ground"))).toEqual([
      { path: "", message: 'the member "ground" is missing: the plan frames it' },
    ]);
    expect(errorsOf(without(plan, "plan"))).toEqual([
      { path: "", message: 'the member "plan" is missing: the goal asks it filled' },
    ]);
    expect(errorsOf({ ...plan, box: [{ number: 1 }, { number: 3 }] })).toEqual([
      { path: "/box", message: "a card of each tower's height, 2" },
    ]);
  });
});

describe("the wall", () => {
  test("is the cubes each tower needs up to the wall, met by the card or by the cubes added", () => {
    const scene = read(wall);
    expect(scene.wall).toEqual({ length: 2, height: 4 });
    expect(solids.asks?.(scene)).toEqual({
      key: "value",
      value: 5,
      witness: { adds: { "front-1": 2, "front-2": 3 } },
    });
    const state = { painted: {}, chosen: null, eye: null, added: { "front-1": 2, "front-2": 3 } };
    expect(solids.meets(scene, state)).toBe(true);
    expect(solids.meets(scene, { ...state, added: { "front-1": 2 } })).toBe(false);
    expect(solids.play(scene, state, { add: "front-2" }, at)).toEqual({
      ok: false,
      reason: "full",
    });
    expect(
      solids.play(scene, { ...state, added: { "front-1": 3 } }, { add: "front-1" }, at),
    ).toEqual({
      ok: false,
      reason: "not-a-state",
    });
  });

  test("refuses a wall shorter than the row, lower than a tower, past twenty cubes, or no wall beside", () => {
    expect(errorsOf({ ...wall, goal: { complete: { length: 1, height: 4 } } })).toEqual([
      {
        path: "/goal/complete",
        message: "a wall at least as long as the row and as high as its tallest tower",
      },
    ]);
    expect(errorsOf({ ...wall, goal: { complete: { length: 2, height: 1 } } })).toHaveLength(1);
    expect(errorsOf({ ...wall, goal: { complete: { length: 5, height: 5 } } })).toEqual([
      { path: "/goal/complete", message: "a wall of 20 cubes at most" },
    ]);
    expect(errorsOf({ ...wall, box: [{ number: 4 }] })).toEqual([
      { path: "/box", message: "a card of the cubes the wall needs, 5" },
    ]);
    const to = { ...wall, goal: { complete: { to: "eli" } } };
    for (const rows of [[[2, 1, 2]], [[2], [2]]]) {
      expect(errorsOf({ ...to, beside: [{ id: "eli", rows }] })).toEqual([
        { path: "/goal/complete/to", message: "a building beside, one row of towers as high each" },
      ]);
    }
    expect(errorsOf(to)).toHaveLength(1);
    expect(read({ ...to, beside: [{ id: "eli", rows: [[4, 4]] }] }).wall).toEqual({
      length: 2,
      height: 4,
    });
    expect(errorsOf({ ...wall, goal: { complete: { to: "Eli" } } })).toHaveLength(1);
    expect(errorsOf({ ...wall, goal: { complete: { length: 6, height: 0 } } })).toHaveLength(2);
    expect(errorsOf({ ...wall, goal: { complete: {} } })).toHaveLength(2);
    expect(errorsOf({ ...wall, goal: { count: false } })).toEqual([
      { path: "/goal/count", message: "true" },
    ]);
  });
});

// The fork of the lesson of cubes and dice: a die with 6 on top, 4 in front and 5 on the right, its
// bottom flat with "?", and the row of options of 2, 3 and 5 for the circle after it.
const dieFork = {
  dice: [{ id: "die", top: 6, front: 4, right: 5 }],
  faces: [{ id: "bottom", of: "die", face: "bottom", label: "bottom" }],
  box: [{ number: 2 }, { number: 3 }, { number: 5 }],
  suppose: true,
};

// The task cubes-and-dice-die-bottom: the bottom across from a top of 4.
const dieBottom = {
  dice: [{ id: "die", top: 4, front: 2, right: 1 }],
  faces: [{ id: "bottom", of: "die", face: "bottom", label: "bottom" }],
  box: [{ number: 3 }, { number: 4 }],
  goal: { opposite: "bottom" },
};

describe("the dice", () => {
  const die = { id: "die", label: null, shows: { top: 6, front: 4, right: 2 } };

  test("read a face out of sight off the one across, and a die's faces by no two alike or across", () => {
    expect(outOfSight.map((face) => dotsOf(die, face))).toEqual([1, 3, 5]);
    expect(dotsOf(die, "front")).toBe(4);
    expect(isDie(6, 4, 2)).toBe(true);
    expect(isDie(6, 1, 2)).toBe(false);
    expect(isDie(3, 3, 2)).toBe(false);
    expect(seenOf([die, { id: "b", label: null, shows: { top: 5 } }])).toEqual({
      "die-top": 6,
      "die-front": 4,
      "die-right": 2,
      "b-top": 5,
    });
    expect(unseenOf([die])).toEqual({ "die-bottom": 1, "die-back": 3, "die-left": 5 });
  });

  test("ring the face across that makes no 7 with the dots supposed, and a face of the same dots", () => {
    expect(breaksOf(die, "bottom", 3)).toEqual(["die-top"]);
    expect(breaksOf(die, "bottom", 6)).toEqual(["die-top"]);
    expect(breaksOf(die, "bottom", 4)).toEqual(["die-top", "die-front"]);
    expect(breaksOf(die, "bottom", 1)).toEqual([]);
    expect(breaksOf(die, "left", 5)).toEqual([]);
  });

  // The rules read no hand, so this holds the scenes: a die whose 1, 2 and 3 meet round a corner
  // the other way is the mirror of every real one, and a child turning a real die beside the
  // picture would find its faces elsewhere. A face's pair, 1 and 6, 2 and 5 or 3 and 4, is its axis,
  // the lower one its sign; the axes' order and the three signs give the hand.
  test("lay every die of the scene vectors as a real die lies: 1, 2 and 3 as top, front and right", {
    timeout: 60_000,
  }, () => {
    const hand = (faces: readonly number[]) => {
      const axes = faces.map((n) => Math.min(n, 7 - n));
      const sign = faces.reduce((s, n) => (n <= 3 ? s : -s), 1);
      const turns = axes.join() === "1,2,3" || axes.join() === "2,3,1" || axes.join() === "3,1,2";
      return turns ? sign : -sign;
    };
    expect(hand([1, 2, 3])).toBe(1);
    expect(hand([4, 1, 2])).toBe(-1);
    const dir = new URL("./vectors/", import.meta.url);
    let dice = 0;
    for (const file of readdirSync(dir)) {
      const vector = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as {
        scene: { dice?: { top: number; front?: number; right?: number }[] };
      };
      for (const d of vector.scene.dice ?? []) {
        if (d.front === undefined || d.right === undefined) continue;
        const faces = [d.top, d.front, d.right];
        // A refusal vector's die past 1 to 6, or of two faces alike or across, is no die.
        if (!faces.every((n) => n >= 1 && n <= 6) || !isDie(d.top, d.front, d.right)) continue;
        expect(hand(faces), `${file} ${JSON.stringify(d)}`).toBe(1);
        dice += 1;
      }
    }
    expect(dice).toBeGreaterThanOrEqual(12);
  });

  test("lay each option of the fork on the bottom, the next move clearing it", () => {
    const scene = read(dieFork);
    const start = solids.start(scene);
    expect(start).toEqual({ painted: {}, chosen: null, eye: null, supposed: null });
    expect(supposition(scene, start)).toBeNull();
    const laid = (dots: number) => {
      const played = solids.play(scene, start, { suppose: { face: "bottom", dots } }, at);
      return played.ok ? supposition(scene, played.state) : undefined;
    };
    expect(laid(3)).toEqual({ face: "face-bottom", dots: 3, breaks: ["die-top"] });
    expect(laid(6)).toEqual({ face: "face-bottom", dots: 6, breaks: ["die-top"] });
    expect(laid(1)).toEqual({ face: "face-bottom", dots: 1, breaks: [] });
    const supposed = { ...start, supposed: { face: "bottom", dots: 3 } };
    expect(solids.play(scene, supposed, { choose: "3" }, at)).toEqual({
      ok: true,
      state: { ...start, chosen: "3" },
    });
    expect(solids.moves(scene, start)).toEqual([
      { choose: "2" },
      { choose: "3" },
      { choose: "5" },
      ...[1, 2, 3, 4, 5, 6].map((dots) => ({ suppose: { face: "bottom", dots } })),
    ]);
    const graph = stateGraph(solids, dieFork, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(7 * 4);
  });

  test("refuse a state whose supposition is none the scene may lay", () => {
    const scene = read(dieFork);
    const start = solids.start(scene);
    for (const supposed of [
      { face: "top", dots: 3 },
      { face: "bottom", dots: 7 },
      { dots: 3, face: "bottom" },
      { face: "bottom", dots: 3, more: 1 },
      "bottom",
    ]) {
      expect(
        solids.play(scene, { ...start, supposed } as unknown as State, { choose: "2" }, at),
      ).toEqual({ ok: false, reason: "not-a-state" });
    }
    const plain = read(dieBottom);
    expect(
      solids.play(plain, { ...solids.start(plain), supposed: null }, { choose: "3" }, at),
    ).toEqual({ ok: false, reason: "not-a-state" });
    expect(supposition(plain, solids.start(plain))).toBeNull();
  });

  test("ask the dots across, in sight or out of it, as a card's number", () => {
    const scene = read(dieBottom);
    expect(solids.asks?.(scene)).toEqual({
      key: "value",
      value: 3,
      witness: { faces: { "die-top": 4 } },
    });
    expect(solids.meets(scene, { ...solids.start(scene), chosen: "3" })).toBe(true);
    expect(errorsOf({ ...dieBottom, box: [{ number: 4 }] })).toEqual([
      { path: "/box", message: "a card of the dots, 3" },
    ]);
    expect(errorsOf({ ...dieBottom, goal: { opposite: "top" } })).toEqual([
      { path: "/goal/opposite", message: "a flat face of the scene" },
    ]);
  });

  test("refuse dice beside a building, and a goal, a flat face or a supposition without what it needs", () => {
    expect(errorsOf({ ...riddle, goal: { seen: true } })).toEqual([
      { path: "", message: 'the member "dice" is missing: the goal reads their faces' },
    ]);
    expect(errorsOf({ ...riddle, goal: undefined, faces: dieBottom.faces })).toEqual([
      { path: "", message: 'the member "dice" is missing: a flat face is a die\'s' },
    ]);
    expect(errorsOf({ ...without(dieFork, "faces") })).toEqual([
      { path: "", message: 'the member "faces" is missing: a supposition lays dots on one' },
    ]);
    expect(errorsOf({ ...dieBottom, room: ["plan"], look: "q", goal: { building: true } })).toEqual(
      [
        { path: "/look", message: "no building, views or room: the scene lays dice" },
        { path: "/room", message: "no building, views or room: the scene lays dice" },
        { path: "/goal", message: "a goal of dice: opposite, seen, hidden" },
      ],
    );
    expect(
      errorsOf({
        ...dieBottom,
        dice: [
          { id: "die", top: 4, front: 1, right: 2 },
          { id: "c", face: 1 },
        ],
        faces: [{ ...dieBottom.faces[0], of: "c" }],
      }),
    ).toEqual([{ path: "/faces/0/of", message: "a die in view, its three faces in sight" }]);
    expect(errorsOf({ ...dieBottom, plan: 1, goal: { side: "x" } })).toEqual([
      { path: "/plan", message: "no building, views or room: the scene lays dice" },
      { path: "/goal", message: "a goal of dice: opposite, seen, hidden" },
    ]);
    expect(errorsOf({ ...dieBottom, dice: [{ id: "box", face: 1 }], faces: undefined })).toEqual([
      {
        path: "/dice/0/id",
        message: "an ID that begins with no face or box and ends in no face's name",
      },
      { path: "/goal/opposite", message: "a flat face of the scene" },
    ]);
  });
});

describe("the limits", () => {
  test("hold a task's grid of nine squares beside five pictures, and refuse a second grid", () => {
    const task = {
      building: {
        rows: [
          [0, 3, 0],
          [1, 1, 2],
        ],
      },
      views: [
        { id: "q", from: "front", ask: true },
        { id: "front", from: "front", paint: true },
      ],
      box: [[1, 1, 2], [2, 3, 1], [1, 3, 2], [1, 3, 3], [3]].map((shows, i) => ({
        id: "abcde"[i] as string,
        shows,
      })),
      words: { arrow: "Front", front: "From the front" },
      goal: { view: "front" },
    };
    const graph = stateGraph(solids, task, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 9 * 6);
    expect(2 ** 9 * 6).toBeLessThanOrEqual(limit);
    const two = { ...task, views: [...task.views, { id: "top", from: "top", paint: true }] };
    expect(
      proofJson(prove(solids, { ...two, words: { ...task.words, top: "From above" } }, "0")),
    ).toEqual({
      undecided: "limit",
    });
  });
});

// The key of grade 2's lesson of views: a plan of three rows by three places given in place of
// the building, eighteen cubes, a tower of five; the grid from the left three columns by five squares.
const given = {
  building: {
    rows: [
      [2, 4, 1],
      [3, 0, 2],
      [1, 5, 0],
    ],
  },
  plan: "given",
  views: [{ id: "left", from: "left", paint: true }],
  box: [
    { id: "a", shows: [4, 3, 5] },
    { id: "b", shows: [5, 3, 4] },
    { id: "c", shows: [7, 5, 6] },
  ],
  words: { arrow: "Front", left: "From the left" },
  goal: { view: "left" },
};

describe("grade 2", () => {
  test("names the rows of three back, middle and front, and reads a building of twenty cubes", () => {
    const three = given.building.rows;
    expect([0, 1, 2].map((r) => towerPart(three, r, 0))).toEqual(["back-1", "middle-1", "front-1"]);
    expect(sideView(three, "left")).toEqual([4, 3, 5]);
    expect(sideView(three, "right")).toEqual([5, 3, 4]);
    expect(sideView(three, "back")).toEqual([2, 5, 3]);
    expect(gridOf(three, "left")).toEqual({ columns: 3, levels: 5 });
    expect(gridOf(three, "top")).toEqual({ columns: 3, levels: 3 });
    const twenty = [
      [5, 5, 0],
      [0, 5, 0],
      [0, 0, 5],
    ];
    expect(read({ building: { rows: twenty } }).rows).toEqual(twenty);
    expect(errorsOf({ building: { rows: [...twenty.slice(0, 2), [1, 0, 5]] } })).toEqual([
      { path: "/building/rows", message: "1 to 20 cubes in all" },
    ]);
  });

  test("reads the plan given, a box's column of stacks added, and refuses what stands for a building", () => {
    const scene = read(given);
    expect(scene.planGiven).toBe(true);
    expect(scene.plan).toBe(false);
    expect(read({ ...given, box: [...given.box, { id: "d", shows: [15] }] }).box).toHaveLength(4);
    expect(errorsOf({ ...given, box: [...given.box, { id: "d", shows: [16] }] })).toEqual([
      { path: "/box/3/shows/0", message: "a whole number from 0 to 15" },
    ]);
    expect(errorsOf({ ...given, plan: "drawn" })).toEqual([
      { path: "/plan", message: 'true, or "given"' },
    ]);
    const none = "none: the plan given stands for the building drawn";
    expect(errorsOf({ ...given, ground: ["back-1"] })).toEqual([
      { path: "/ground", message: none },
    ]);
    expect(errorsOf({ ...given, beside: [{ id: "bo", rows: [[1]] }] })).toEqual([
      { path: "/beside", message: none },
    ]);
    expect(
      errorsOf({ ...given, views: [{ id: "ben", shows: [4, 3, 5], label: "Ben" }], look: "ben" }),
    ).toEqual([{ path: "/look", message: none }]);
    expect(errorsOf({ ...given, room: ["plan"] })).toEqual([
      { path: "/room", message: "no room for the plan: the plan given lays it" },
    ]);
    expect(errorsOf({ ...given, box: [{ number: 18 }], goal: { count: true } })).toEqual([
      { path: "", message: 'the member "ground" is missing: the count rests on it' },
      { path: "/goal", message: "a goal of a view or a side, beside the plan given" },
    ]);
    expect(errorsOf({ ...given, goal: { plan: true } })).toEqual([
      { path: "/goal", message: "a goal of a view or a side, beside the plan given" },
    ]);
  });

  test("paints a grid past nine squares toward its view alone, the goal met on the state", () => {
    const scene = read(given);
    const start = solids.start(scene);
    expect(solids.moves(scene, start)).toEqual([
      { paint: "view-left-1-1" },
      { choose: "a" },
      { choose: "b" },
      { choose: "c" },
    ]);
    // The view's twelve squares a step each, every one of them with each picture chosen or none.
    const graph = stateGraph(solids, given, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(13 * 4);
    expect(proofJson(prove(solids, given, "0"))).toMatchObject({ key: ["box-a"] });
    const view = squaresOf(given.building.rows, "left");
    expect(view).toHaveLength(12);
    const painted = { ...start, painted: { left: view } };
    expect(solids.meets(scene, painted)).toBe(true);
    expect(solids.moves(scene, painted)).toHaveLength(3);
    // A square painted out of the way is still a move of the rules; the graph lists its emptying.
    const off = solids.play(scene, start, { paint: "view-left-3-5" }, at);
    expect(off).toEqual({ ok: true, state: { ...start, painted: { left: ["3-5"] } } });
    if (off.ok) expect(solids.moves(scene, off.state)[0]).toEqual({ paint: "view-left-1-1" });
    const wrong = { ...painted, painted: { left: [...view, "2-5"].sort(bySquare) } };
    expect(solids.meets(scene, wrong)).toBe(false);
    expect(solids.moves(scene, wrong)[0]).toEqual({ paint: "view-left-2-5" });
    // A grid of no side the goal asks is painted by taps alone: the graph is the choices.
    const right = { ...given, box: [{ id: "a", shows: [5, 3, 4] }], goal: { view: "right" } };
    const choices = stateGraph(solids, right, "0");
    expect(choices.ok && choices.graph.nodes.length).toBe(2);
  });

  test("paints every way a grid past nine squares whose every painting keeps within the limit", () => {
    // A row of five towers two high: a grid of ten squares beside two pictures, 3,072 states.
    const row = {
      building: { rows: [[2, 1, 2, 1, 2]] },
      views: [{ id: "front", from: "front", paint: true }],
      box: [
        { id: "a", shows: [2, 1, 2, 1, 2] },
        { id: "b", shows: [2, 2, 2, 1, 1] },
      ],
      words: { arrow: "Front", front: "From the front" },
      goal: { view: "front" },
    };
    const scene = read(row);
    expect(solids.moves(scene, solids.start(scene))).toHaveLength(10 + 2);
    const graph = stateGraph(solids, row, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 10 * 3);
  });

  test("counts a building of three rows that hides two cubes", () => {
    const kofi = {
      building: {
        rows: [
          [4, 3, 3],
          [2, 0, 0],
          [1, 0, 0],
        ],
      },
      ground: ["back-1", "back-2", "back-3", "middle-1", "front-1"],
      box: [5, 11, 12, 13, 14].map((number) => ({ number })),
      goal: { count: true },
    };
    expect(hiddenOf(kofi.building.rows)).toEqual(["back-1-1", "back-1-2"]);
    expect(solids.asks?.(read(kofi))).toMatchObject({ key: "value", value: 13 });
  });
});

// Grade 2's lesson of views: the scenes of its vectors, and the states its steps of painting judge,
// each as the heights of the grid's columns.
describe("the lesson of views of grade 2", () => {
  const scene = (name: string): Scene =>
    read(
      (
        JSON.parse(
          readFileSync(new URL(`vectors/views-2-${name}.json`, import.meta.url), "utf8"),
        ) as { scene: unknown }
      ).scene,
    );
  // The state a learner paints by taps, column by column from the right, each from its top.
  const painted = (given: Scene, view: string, heights: readonly number[]): State => {
    let state = solids.start(given);
    for (let column = heights.length; column >= 1; column--) {
      for (let level = heights[column - 1] ?? 0; level >= 1; level--) {
        const move = { paint: `view-${view}-${column}-${level}` };
        const played = solids.play(given, state, move, at);
        if (!played.ok) throw new Error(played.reason);
        state = played.state;
      }
    }
    return state;
  };
  const listed = (heights: readonly number[]) =>
    heights.flatMap((h, i) => Array.from({ length: h }, (_, l) => `${i + 1}-${l + 1}`));

  for (const { name, view, right, wrong } of [
    {
      name: "key",
      view: "left",
      right: [4, 3, 5],
      wrong: [
        [0, 0, 0],
        [5, 5, 5],
        [5, 3, 4],
        [3, 5, 4],
        [1, 3, 2],
        [4, 3, 4],
      ],
    },
    {
      name: "key-from-the-right",
      view: "right",
      right: [5, 3, 4],
      wrong: [
        [0, 0, 0],
        [4, 3, 5],
        [4, 5, 3],
        [5, 5, 5],
      ],
    },
  ]) {
    test(`meets the goal of ${name} by its view painted in any order, and by no wrong state`, () => {
      const given = scene(name);
      const met = painted(given, view, right);
      expect(met).toEqual({ painted: { [view]: listed(right) }, chosen: null, eye: null });
      expect(solids.meets(given, met)).toBe(true);
      for (const heights of wrong) {
        const state = painted(given, view, heights);
        expect(state.painted[view]).toEqual(listed(heights));
        expect(solids.meets(given, state), heights.join()).toBe(false);
      }
    });
  }

  test("gives the fork's looks the views its options name, the first column ringed but from behind", () => {
    const fork = scene("fork");
    const looked = (side: string) =>
      eyeView(fork, { painted: {}, chosen: null, eye: side as "front" });
    expect(looked("front")).toEqual({ view: "ben", shows: [3, 5, 2], ring: 1 });
    expect(looked("left")).toEqual({ view: "ben", shows: [5, 2, 3], ring: 1 });
    expect(looked("back")).toEqual({ view: "ben", shows: [2, 5, 3], ring: null });
  });
});

describe("the schema", () => {
  test("is the file kinds/solids/solids.schema.json", async () => {
    const text = `${JSON.stringify(solidsSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./solids.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(solidsSchema().$id).toBe(schemaId(version));
    expect(conventions(solidsSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(solidsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — rows of unlike lengths, eleven cubes, two pictures alike —, never the
  // reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key of the lesson", key, true, true],
    ["a building alone", { building: { rows }, words: { arrow: "Front" } }, true, true],
    [
      "every form of a view",
      {
        ...key,
        views: [
          { id: "front", from: "front", paint: true },
          { id: "q", from: "top", ask: true, label: "?" },
          { id: "ben", shows: [2, 3, 1], label: "Ben's picture" },
          {
            id: "top",
            top: [
              [1, 1, 0],
              [1, 0, 1],
            ],
          },
        ],
        words: { ...key.words, top: "From above" },
      },
      true,
      true,
    ],
    [
      "a building of five places, ten cubes",
      {
        ...without(key, "views"),
        building: { rows: [[4, 1, 3, 1, 1]] },
        goal: { view: "front" },
        box: [{ id: "a", shows: [4, 1, 3, 1, 1] }],
      },
      true,
      true,
    ],
    ["a fourth row", { ...key, building: { rows: [...rows, [1, 1, 1], [1, 1, 1]] } }, false, false],
    [
      "a tower of six",
      {
        ...key,
        building: {
          rows: [
            [6, 0, 0],
            [1, 1, 1],
          ],
        },
      },
      false,
      false,
    ],
    ["six places", { ...key, building: { rows: [[1, 1, 1, 1, 1, 1]] } }, false, false],
    ["a goal with no box", without(key, "box"), false, false],
    ["no words, the building drawn with no arrow", without(key, "words"), true, false],
    ["words with no arrow", { ...key, words: { front: "From the front" } }, true, true],
    [
      "words of a side of no name",
      { ...key, words: { ...key.words, under: "Under" } },
      false,
      false,
    ],
    ["a goal of no side", { ...key, goal: { view: "below" } }, false, false],
    ["a view to paint from no side", { ...key, views: [{ id: "v", paint: true }] }, false, false],
    [
      "a view given from above by a side",
      { ...key, views: [{ id: "v", from: "top", shows: [1] }] },
      false,
      false,
    ],
    [
      "a view of two forms",
      { ...key, views: [{ id: "v", from: "front", paint: true, ask: true }] },
      false,
      false,
    ],
    [
      "a view to paint that is not",
      { ...key, views: [{ id: "v", from: "front", paint: false }] },
      false,
      false,
    ],
    ["a picture of no column", { ...key, box: [{ id: "a", shows: [] }] }, false, false],
    ["a picture from above of a 2", { ...key, box: [{ id: "a", top: [[2]] }] }, false, false],
    [
      "seven pictures",
      { ...key, box: [1, 2, 3, 4, 0, 1, 2].map((n, i) => ({ id: `p${i}`, shows: [n] })) },
      false,
      false,
    ],
    ["an ID in capitals", { ...key, box: [{ id: "A", shows: [1] }] }, false, false],
    ["room for a side twice", { ...key, room: ["top", "top"] }, false, false],
    ["a member more", { ...key, title: "x" }, false, false],
    [
      "rows of unlike lengths",
      {
        ...key,
        building: {
          rows: [
            [1, 2, 0],
            [3, 0],
          ],
        },
      },
      true,
      false,
    ],
    ["eleven cubes", { ...key, building: { rows: [[4, 4, 3]] } }, true, false],
    ["no cube", { ...key, building: { rows: [[0, 0, 0]] } }, true, false],
    ["two pictures alike", { ...key, box: [key.box[0], { ...key.box[0], id: "d" }] }, true, false],
    ["a view's ID twice", { ...key, views: [key.views[0], key.views[0]] }, true, false],
    ["a view with no caption", { ...key, words: { arrow: "Front" } }, true, false],
    [
      "a view from above of rows of unlike lengths",
      { ...key, views: [{ id: "v", top: [[1, 1, 0], [1]], label: "x" }] },
      true,
      false,
    ],
    ["no picture of the side asked", { ...key, goal: { view: "left" } }, true, false],
    [
      "a view whose part would be another's square",
      { ...key, views: [key.views[0], { id: "front-1-2", shows: [3, 2, 1], from: "front" }] },
      false,
      false,
    ],
    [
      "a view's ID that ends in one number",
      { ...key, views: [key.views[0], { id: "front-1", shows: [3, 2, 1], from: "front" }] },
      true,
      true,
    ],
    [
      "a view given with no side and no label",
      { ...key, views: [{ id: "ben", shows: [2, 3, 1] }] },
      false,
      false,
    ],
    ["the fork, a view to look at", fork, true, true],
    ["a view to look at with no building", { ...without(fork, "building") }, false, false],
    [
      "a view to look at that is asked",
      { ...fork, look: "ben", views: [{ id: "ben", from: "front", ask: true, label: "?" }] },
      true,
      false,
    ],
    ["the goal of a side", hana, true, true],
    ["a side of no name", { ...hana, box: [{ id: "a", side: "below" }] }, false, false],
    [
      "a side with words of a building",
      { ...hana, box: [{ id: "a", side: "left", rows: [[1]] }] },
      false,
      false,
    ],
    [
      "a goal of a side whose view names its side",
      { ...hana, views: [{ id: "hana", from: "left", shows: [3, 2] }] },
      true,
      false,
    ],
    [
      "a side with no caption",
      { ...hana, box: [...hana.box, { id: "back", side: "back" }] },
      true,
      false,
    ],
    ["the goal of a building", leila, true, true],
    ["a goal of a building beside a building", { ...leila, building: { rows } }, false, false],
    ["a goal of a building with no views", without(leila, "views"), false, false],
    [
      "a goal of a building with a view to paint",
      { ...leila, views: [{ id: "v", from: "top", paint: true }] },
      false,
      false,
    ],
    [
      "a goal of a building with a view of no side",
      { ...leila, views: [{ id: "v", shows: [3, 2], label: "Ann's" }] },
      false,
      false,
    ],
    [
      "a goal of a building and of a side",
      { ...leila, goal: { building: true, side: "front" } },
      false,
      false,
    ],
    [
      "a goal of a building that is not true",
      { ...leila, goal: { building: false } },
      false,
      false,
    ],
    [
      "a building of the box drawn with its front at the right",
      { ...leila, box: [{ id: "a", rows: [[1]], front: "right" }] },
      false,
      false,
    ],
    [
      "a building of the box of a fourth row",
      { ...leila, box: [{ id: "a", rows: [[1], [1], [1], [1]] }] },
      false,
      false,
    ],
    ["no building and no goal", without(key, "building"), false, false],
    ["the goal of the count", riddle, true, true],
    ["the count with no ground", without(riddle, "ground"), false, false],
    ["a ground of a row", { ...riddle, building: { rows: [[2, 4]] }, ground: "row" }, true, true],
    ["a ground of no form", { ...riddle, ground: "rows" }, false, false],
    ["a ground of no square", { ...riddle, ground: ["back-6"] }, false, false],
    ["a ground with no building", { ...without(leila, "views"), ground: "row" }, false, false],
    ["a card of 10 001", { ...riddle, box: [{ number: 10_001 }] }, false, false],
    ["a card with an ID", { ...riddle, box: [{ id: "six", number: 6 }] }, false, false],
    ["a card of no count", { ...riddle, box: [{ number: 7 }] }, true, false],
    [
      "two buildings counted",
      {
        ...riddle,
        building: { rows: [[2, 4]] },
        ground: "row",
        beside: [{ id: "leo", rows: [[1]] }],
        box: [{ number: 7 }],
      },
      true,
      true,
    ],
    [
      "two buildings beside",
      { ...riddle, beside: [1, 2].map((n) => ({ id: `b${n}`, rows: [[n]] })) },
      false,
      false,
    ],
    [
      "a building beside named as a view's part",
      { ...riddle, beside: [{ id: "view-a", rows: [[1]] }] },
      false,
      false,
    ],
    ["a building beside of no ID", { ...riddle, beside: [{ rows: [[1]] }] }, false, false],
    [
      "two hidden cubes",
      {
        ...riddle,
        building: {
          rows: [
            [3, 2],
            [2, 1],
          ],
        },
      },
      true,
      false,
    ],
    ["the goal of the plan", plan, true, true],
    ["the goal of the plan with no plan", without(plan, "plan"), false, false],
    ["a plan with no ground", without(without(plan, "ground"), "goal"), false, false],
    ["a plan that is not", { ...plan, plan: false }, false, false],
    ["a plan given", given, true, true],
    ["a plan given and its ground", { ...given, ground: ["back-1"] }, false, false],
    ["a plan given and a look", { ...given, look: "left" }, false, false],
    ["a plan given and room for the plan", { ...given, room: ["plan"] }, false, false],
    [
      "a plan given and a wall",
      { ...given, goal: { complete: { length: 3, height: 5 } } },
      false,
      false,
    ],
    [
      "a plan given and the count",
      { ...given, box: [{ number: 18 }], goal: { count: true } },
      false,
      false,
    ],
    [
      "a box's column of 15",
      { ...given, box: [...given.box, { id: "d", shows: [15] }] },
      true,
      true,
    ],
    ["a box's column of 16", { ...given, box: [{ id: "a", shows: [16] }] }, false, false],
    ["room for the plan", { ...riddle, room: ["plan", "top"] }, true, true],
    ["the goal of a wall", wall, true, true],
    [
      "a wall of a building beside",
      { ...wall, beside: [{ id: "eli", rows: [[4, 4]] }], goal: { complete: { to: "eli" } } },
      true,
      true,
    ],
    ["a wall of six high", { ...wall, goal: { complete: { length: 2, height: 6 } } }, false, false],
    ["a wall of no height", { ...wall, goal: { complete: { length: 2 } } }, false, false],
    [
      "a wall of a length and a building",
      { ...wall, goal: { complete: { length: 2, height: 4, to: "eli" } } },
      false,
      false,
    ],
    [
      "a wall past ten cubes",
      { ...wall, goal: { complete: { length: 3, height: 4 } } },
      true,
      false,
    ],
    [
      "two buildings alike",
      { ...leila, box: [leila.box[1], { ...leila.box[1], id: "e" }] },
      true,
      false,
    ],
    [
      "a building of the box of eleven cubes",
      { ...leila, box: [{ id: "a", rows: [[4, 4, 3]] }] },
      true,
      false,
    ],
    ["the fork of dice", dieFork, true, true],
    ["the dots across", dieBottom, true, true],
    [
      "dice seen from above alone, the dots in sight",
      {
        dice: [
          { id: "a", face: 5 },
          { id: "b", face: 6, label: "B" },
        ],
        box: [{ number: 11 }],
        goal: { seen: true },
      },
      true,
      true,
    ],
    ["a die alone", { dice: [{ id: "die", top: 1, front: 2, right: 3 }] }, true, true],
    ["dice and a building", { ...dieBottom, building: { rows: [[1]] } }, false, false],
    [
      "dice and a view",
      { ...dieBottom, views: [{ id: "q", from: "front", ask: true }] },
      false,
      false,
    ],
    ["dice and room", { ...dieBottom, room: ["plan"] }, false, false],
    ["dice and the goal of a building", { ...dieBottom, goal: { building: true } }, false, false],
    ["dice and the count", { ...dieBottom, goal: { count: true } }, false, false],
    ["a goal of dice with no dice", { ...riddle, goal: { hidden: true } }, false, false],
    [
      "a flat face with no dice",
      { ...riddle, goal: undefined, faces: dieBottom.faces },
      false,
      false,
    ],
    ["a supposition with no flat face", without(dieFork, "faces"), false, false],
    ["a supposition that is not", { ...dieFork, suppose: false }, false, false],
    ["three dice", { dice: [1, 2, 3].map((face) => ({ id: `d${face}`, face })) }, false, false],
    ["a die of a face and a front", { dice: [{ id: "a", face: 1, front: 2 }] }, false, false],
    ["a die of two faces", { dice: [{ id: "a", top: 1, front: 2 }] }, false, false],
    ["a die whose ID begins as a face's", { dice: [{ id: "face-a", face: 1 }] }, false, false],
    [
      "a die whose ID is another's face",
      {
        dice: [
          { id: "a", top: 1, front: 2, right: 3 },
          { id: "a-top", face: 5 },
        ],
      },
      false,
      false,
    ],
    [
      "the dots out of sight of a die seen from above alone",
      { dice: [{ id: "a", face: 5 }], box: [{ number: 16 }], goal: { hidden: true } },
      false,
      false,
    ],
    [
      "a flat face in sight",
      { ...dieBottom, faces: [{ ...dieBottom.faces[0], face: "top" }] },
      false,
      false,
    ],
    [
      "a flat face of no caption",
      { ...dieBottom, faces: [without(dieBottom.faces[0] as object, "label")] },
      false,
      false,
    ],
    [
      "a die of two faces across",
      { ...dieBottom, dice: [{ id: "die", top: 4, front: 3, right: 2 }] },
      true,
      false,
    ],
    [
      "a flat face given twice",
      { ...dieBottom, faces: [dieBottom.faces[0], { ...dieBottom.faces[0], id: "b" }] },
      true,
      false,
    ],
    [
      "the dots of a face laid asked",
      { ...dieBottom, faces: [{ ...dieBottom.faces[0], dots: true }] },
      true,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(solids.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys the kind makes, and no other", () => {
    const scene = read(key);
    const graph = stateGraph(solids, key, "0");
    for (const node of graph.ok ? graph.graph.nodes : []) {
      expect(stateValid(node.state), JSON.stringify(node.state)).toBe(true);
    }
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 9 * 4);
    for (const input of [plan, wall, riddle, dieFork, dieBottom]) {
      const counted = stateGraph(solids, input, "0");
      for (const node of counted.ok ? counted.graph.nodes : []) {
        expect(stateValid(node.state), JSON.stringify(node.state)).toBe(true);
      }
      const s = read(input);
      for (const move of solids.moves(s, solids.start(s))) {
        expect(moveValid(move), JSON.stringify(move)).toBe(true);
      }
    }
    for (const move of solids.moves(scene, solids.start(scene))) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { fill: { at: "back-1" } },
      { fill: { at: "back-6", number: 1 } },
      { fill: { at: "back-1", number: 41 } },
      { fill: { at: "back-1", number: 1, more: 1 } },
      { add: "back-1" },
      { choose: "06" },
      { paint: "view-front-6-1" },
      { paint: "front-1-1" },
      { choose: "A" },
      { look: "top" },
      { choose: "a", paint: "view-front-1-1" },
      { choose: "a", more: 1 },
      { paint: `view-${"a".repeat(13)}-1-1` },
      { suppose: { face: "bottom", dots: 0 } },
      { suppose: { face: "bottom", dots: 1, more: 1 } },
      { suppose: { dots: 1 } },
      { suppose: "bottom" },
    ] as Move[]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { painted: {}, chosen: null },
      { painted: { front: ["1-6"] }, chosen: null, eye: "front" },
      { painted: { front: ["1-1", "1-1"] }, chosen: null, eye: "front" },
      { painted: {}, chosen: null, eye: "top" },
      { painted: {}, chosen: null, eye: null, filled: { "back-1": 6 } },
      { painted: {}, chosen: null, eye: null, filled: { "back-9": 1 } },
      { painted: {}, chosen: null, eye: null, added: { "front-1": 0 } },
      { painted: {}, chosen: null, eye: null, added: { "back-1": 1 } },
      { painted: {}, chosen: null, eye: null, supposed: { face: "bottom", dots: 7 } },
      { painted: {}, chosen: null, eye: null, supposed: { face: "bottom" } },
      { painted: {}, chosen: null, eye: null, supposed: { face: "bottom", dots: 1, more: 1 } },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    expect(keyValid(["box-a"])).toBe(true);
    for (const k of [6, 0, "unreachable"] as Json[]) expect(keyValid(k)).toBe(true);
    for (const k of [[], ["a"], ["box-a", "box-b"], ["box-A"], "untold", -1] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
