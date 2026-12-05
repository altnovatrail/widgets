import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { limit, solids } from "./index.ts";
import { eyeView, type Move, type Scene, type State } from "./kind.ts";
import { schemaId, solidsSchema, version } from "./schema.ts";
import handles from "./solids.handles.json" with { type: "json" };
import { gridOf, makersOf, ringOf, sideView, squaresOf, topView, towerPart } from "./views.ts";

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

// The building of the key of the lesson of views: the back row 1, 2 and 0, the front row 3, 0 and 1.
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
    // From the front, the tower at the back left hides behind the tall one, as Pip cannot see it.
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
    // The same squares on the grid from the front, Pip's own picture, meet nothing.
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
      { path: "/goal", message: "one member: view, side or building" },
    ]);
    expect(errorsOf({ ...hana, goal: { side: "hana", view: "left" } })).toEqual([
      { path: "/goal", message: "one member: view, side or building" },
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
      { path: "/views/0/shows/1", message: "a whole number from 0 to 4" },
    ]);
    expect(errorsOf({ ...bad, look: "hana" })).toEqual([
      { path: "/views/0/shows/1", message: "a whole number from 0 to 4" },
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
    ["a third row", { ...key, building: { rows: [...rows, [1, 1, 1]] } }, false, false],
    [
      "a tower of five",
      {
        ...key,
        building: {
          rows: [
            [5, 0, 0],
            [1, 1, 1],
          ],
        },
      },
      false,
      false,
    ],
    ["six places", { ...key, building: { rows: [[1, 1, 1, 1, 1, 1]] } }, false, false],
    ["a goal with no box", without(key, "box"), false, false],
    ["no words", without(key, "words"), false, false],
    ["words with no arrow", { ...key, words: { front: "From the front" } }, false, false],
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
      "six pictures",
      { ...key, box: [1, 2, 3, 4, 0, 1].map((n, i) => ({ id: `p${i}`, shows: [n] })) },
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
      "a building of the box of a third row",
      { ...leila, box: [{ id: "a", rows: [[1], [1], [1]] }] },
      false,
      false,
    ],
    ["no building and no goal", without(key, "building"), false, false],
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
    for (const move of solids.moves(scene, solids.start(scene))) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { paint: "view-front-6-1" },
      { paint: "front-1-1" },
      { choose: "A" },
      { look: "top" },
      { choose: "a", paint: "view-front-1-1" },
      { choose: "a", more: 1 },
      { paint: `view-${"a".repeat(13)}-1-1` },
    ] as Move[]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { painted: {}, chosen: null },
      { painted: { front: ["1-5"] }, chosen: null, eye: "front" },
      { painted: { front: ["1-1", "1-1"] }, chosen: null, eye: "front" },
      { painted: {}, chosen: null, eye: "top" },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    expect(keyValid(["box-a"])).toBe(true);
    for (const k of [[], ["a"], ["box-a", "box-b"], ["box-A"], "untold", 1] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file is the shell's handles, as they are, until the kind's drawing adds its own", () => {
  expect(handles).toEqual(shell);
});
