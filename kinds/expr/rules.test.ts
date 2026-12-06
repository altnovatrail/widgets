import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { expr, limit } from "./index.ts";
import { chosenOf, filledOf, type Move, type State, supposition } from "./kind.ts";
import { type RulesScene, rowsOf, stepOf } from "./rules.ts";
import type { Scene } from "./scene.ts";
import { exprSchema, schemaId, version } from "./schema.ts";
import { boxPart, stripLetter } from "./things.ts";
import { hopsOf, type WalkScene, walkOf } from "./walk.ts";

const read = (input: unknown): Scene => {
  const r = expr.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = expr.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = expr.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = expr.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const bead = (color: string) => ({ bead: color });

// Two cards on beads: a red turns blue, a blue into a blue and a red.
const beads = {
  things: { red: bead("red"), blue: bead("blue") },
  rules: {
    cards: [
      { from: "red", to: ["blue"] },
      { from: "blue", to: ["blue", "red"] },
    ],
    row: ["red", "blue"],
  },
  box: ["blue", "red", ["blue", "blue", "red"], ["blue", "red", "blue", "red", "blue"]],
  goal: { after: 2 },
};

// A ring of three with a tail into it.
const ring = {
  things: { cheese: { picture: "cheese" }, cup: { picture: "cup" }, book: { picture: "book" } },
  walk: {
    states: [
      { thing: "cheese", to: "cup" },
      { thing: "cup", to: "book" },
      { thing: "book", to: "cup" },
    ],
    start: "cheese",
  },
  box: ["cup", "book"],
  goal: { after: 4 },
};

const with_ = (scene: object, members: object) => ({ ...scene, ...members });

describe("rule cards", () => {
  test("turn every thing a card names at once and keep the others", () => {
    const cards = [{ from: "a", to: ["a", "b"] }];
    expect(stepOf(cards, ["a", "c", "a"])).toEqual(["a", "b", "c", "a", "b"]);
    const scene = read(beads) as RulesScene;
    expect(scene.rows).toEqual([
      ["blue", "blue", "red"],
      ["blue", "red", "blue", "red", "blue"],
    ]);
    expect(scene.steps).toBe(2);
    expect(scene.choices).toEqual(["blue", "red", "a", "b"]);
    expect((read(with_(beads, { goal: { length: 3 } })) as RulesScene).steps).toBe(3);
    const none = read({ ...beads, goal: undefined }) as RulesScene;
    expect([none.steps, none.goal]).toEqual([1, null]);
  });

  test("name a strip by its letter in the order of the box's strips", () => {
    expect([0, 1, 7].map(stripLetter)).toEqual(["a", "b", "h"]);
    expect(boxPart("b")).toBe("box-b");
  });

  test("write each row thing by thing, a new row once the one above is whole", () => {
    const scene = read(beads);
    const start = expr.start(scene);
    expect(start).toEqual({ rows: [], chosen: null });
    const one = play(scene, start, ...["blue", "red", "red"].map((thing) => ({ put: { thing } })));
    expect(one).toEqual({ rows: [["blue", "red", "red"]], chosen: null });
    expect(play(scene, one, { put: { thing: "blue" } })).toEqual({
      rows: [["blue", "red", "red"], ["blue"]],
      chosen: null,
    });
    expect(play(scene, one, { choose: "b" }, { put: { thing: "red" } })).toEqual({
      rows: [["blue", "red", "red"], ["red"]],
      chosen: "b",
    });
  });

  test("refuse a thing the box lacks, a put once every row is written, and moves of other scenes", () => {
    const scene = read(with_(beads, { goal: { length: 1 } }));
    const start = expr.start(scene);
    expect(refusal(scene, start, { put: { thing: "green" } })).toBe("not-in-box");
    const whole = play(
      scene,
      start,
      ...["blue", "blue", "red"].map((thing) => ({ put: { thing } })),
    );
    expect(refusal(scene, whole, { put: { thing: "red" } })).toBe("written");
    expect(refusal(scene, start, { choose: "c" })).toBe("not-in-box");
    expect(refusal(scene, start, { hop: {} })).toBe("op-not-in-scene");
    expect(refusal(scene, start, { fill: { at: "tile-1", card: 2 } })).toBe("op-not-in-scene");
    expect(refusal(scene, start, { suppose: { number: 2 } })).toBe("op-not-in-scene");
    for (const move of [
      { put: "red" },
      { put: { thing: "red", more: 1 } },
      { put: { thing: 1 } },
    ]) {
      expect(refusal(scene, start, move)).toBe("not-a-move");
    }
  });

  test("read a state from outside, rows that are not rows of the box's things counting as none", () => {
    const scene = read(beads) as RulesScene;
    for (const rows of [
      "x",
      [[]],
      [["green"]],
      [["blue"], ["blue"]],
      [["blue", "blue", "red", "red"]],
      [["blue", "blue", "red"], ["blue"], ["red"]],
    ]) {
      expect(rowsOf(scene, { rows, chosen: null } as unknown as State as never)).toEqual([]);
    }
    expect(rowsOf(scene, null as never)).toEqual([]);
    expect(chosenOf(scene, { rows: [], chosen: "z" })).toBeNull();
    expect(filledOf(scene, { rows: [], chosen: null }).size).toBe(0);
    expect(supposition(scene, { rows: [], chosen: null })).toBeNull();
  });

  test("let the solver put only the thing the cards put next, then choose", () => {
    const scene = read(beads);
    const start = expr.start(scene);
    expect(expr.moves(scene, start)).toEqual([
      { put: { thing: "blue" } },
      { choose: "blue" },
      { choose: "red" },
      { choose: "a" },
      { choose: "b" },
    ]);
    // A box without the thing the cards put next gives the solver no put.
    const short = read(with_(beads, { box: ["red", ["blue", "red", "blue", "red", "blue"]] }));
    expect(expr.moves(short, expr.start(short))).toEqual([{ choose: "red" }, { choose: "a" }]);
  });

  test("meet a strip's goal by the strip chosen, and a length's or a count's by every row written right", () => {
    const strip = read(beads);
    expect(expr.meets(strip, { rows: [], chosen: "b" })).toBe(true);
    expect(expr.meets(strip, { rows: [], chosen: "a" })).toBe(false);
    const count = read(with_(beads, { goal: { count: { thing: "red", after: 1 } } }));
    expect(expr.asks?.(count)).toEqual({
      key: "value",
      value: 1,
      witness: { rows: [["blue", "blue", "red"]] },
    });
    expect(expr.meets(count, { rows: [["blue", "blue", "red"]], chosen: null })).toBe(true);
    expect(expr.meets(count, { rows: [["blue", "blue"]], chosen: null })).toBe(false);
    const none = read({ ...beads, goal: undefined });
    expect(expr.hasGoal(none)).toBe(false);
    expect(expr.meets(none, { rows: [], chosen: null })).toBe(false);
  });

  test("refuse cards, rows, boxes and goals the schema cannot say", () => {
    expect(errorsOf(with_(beads, { goal: { after: 3 } }))).toEqual([
      { path: "/box", message: "a box whose strips hold the row after the steps" },
    ]);
    expect(
      errorsOf(
        with_(beads, {
          rules: {
            cards: [
              { from: "red", to: ["blue"] },
              { from: "red", to: ["red"] },
            ],
            row: ["red"],
          },
        }),
      ),
    ).toEqual([{ path: "/rules/cards/1/from", message: "a thing no other card changes" }]);
    expect(
      errorsOf(
        with_(beads, {
          things: { ...beads.things, a: bead("green") },
          box: ["blue", ["red"], "a"],
        }),
      ),
    ).toEqual([{ path: "/box/2", message: "a thing whose ID is no strip's letter" }]);
    expect(errorsOf(with_(beads, { box: ["blue", "blue"] }))).toEqual([
      { path: "/box/1", message: "an item the box holds once" },
    ]);
    const many = Object.fromEntries(
      ["a1", "b1", "c1", "d1", "e1", "f1", "g1"].map((id) => [id, bead("red")]),
    );
    expect(
      errorsOf(with_(beads, { things: { ...beads.things, ...many }, box: Object.keys(many) })),
    ).toEqual([{ path: "/box", message: "at most 6 things to put" }]);
    expect(errorsOf(with_(beads, { goal: { count: { thing: "green", after: 5 } } }))).toEqual([
      { path: "/goal/count/thing", message: "the ID of a thing the scene's things name" },
      { path: "/goal/count/after", message: "a whole number of steps from 1 to 4" },
    ]);
    expect(errorsOf(with_(beads, { goal: { after: 1, length: 1 } }))).toEqual([
      { path: "/goal", message: "one member of after, length, count" },
    ]);
    expect(errorsOf(with_(beads, { goal: { after: 2, more: 1 } }))).toEqual([
      { path: "/goal/more", message: "no member of this name is allowed here" },
    ]);
    for (const box of [undefined, ["blue"]]) {
      expect(errorsOf(with_(beads, { box, goal: { length: 2 } }))).toEqual([
        { path: "/box", message: "a box that holds every thing the rows hold" },
      ]);
    }
    expect(errorsOf(with_(beads, { goal: { length: 0 } }))).toEqual([
      { path: "/goal/length", message: "a whole number of steps from 1 to 4" },
    ]);
    expect(errorsOf(with_(beads, { goal: { count: 2 } }))).toEqual([
      { path: "/goal/count", message: "an object" },
    ]);
    expect(errorsOf(with_(beads, { rules: { cards: [], row: [] } }))).toEqual([
      { path: "/rules/cards", message: "an array of 1 to 2 items" },
      { path: "/rules/row", message: "an array of 1 to 4 items" },
    ]);
    expect(errorsOf(with_(beads, { rules: { cards: [{ from: "red" }], row: ["red"] } }))).toEqual([
      { path: "/rules/cards/0", message: 'the member "to" is missing' },
    ]);
    expect(errorsOf(with_(beads, { rules: "cards" }))).toEqual([
      { path: "/rules", message: "an object" },
    ]);
  });
});

describe("a walk", () => {
  test("passes its states from the start, round its ring", () => {
    const scene = read(ring) as WalkScene;
    expect(walkOf(scene, 5)).toEqual(["cheese", "cup", "book", "cup", "book", "cup"]);
    expect(expr.asks?.(scene)).toEqual({
      key: "parts",
      parts: ["box-book"],
      witness: { walk: ["cheese", "cup", "book", "cup", "book"] },
    });
  });

  test("hops along the arrows, the hops counted, and meets the goal by the hops or the thing chosen", () => {
    const scene = read(ring);
    const start = expr.start(scene);
    expect(start).toEqual({ hops: 0, chosen: null });
    const four = play(scene, start, { hop: {} }, { hop: {} }, { hop: {} }, { hop: {} });
    expect(four).toEqual({ hops: 4, chosen: null });
    expect(expr.meets(scene, four)).toBe(true);
    expect(expr.meets(scene, play(scene, four, { choose: "cup" }))).toBe(false);
    expect(expr.meets(scene, play(scene, start, { choose: "book" }))).toBe(true);
    expect(expr.moves(scene, start)).toEqual([{ hop: {} }, { choose: "cup" }, { choose: "book" }]);
    expect(expr.moves(scene, { hops: 20, chosen: null })).toEqual([
      { choose: "cup" },
      { choose: "book" },
    ]);
    expect(refusal(scene, start, { put: { thing: "cup" } })).toBe("op-not-in-scene");
    expect(refusal(scene, start, { hop: 1 })).toBe("not-a-move");
    expect(refusal(scene, start, { choose: "cheese" })).toBe("not-in-box");
  });

  test("reads hops from outside, a count past the most counting as none", () => {
    for (const hops of [-1, 21, 1.5, "2"]) expect(hopsOf({ hops, chosen: null } as never)).toBe(0);
    expect(hopsOf(null as never)).toBe(0);
    expect(hopsOf({ hops: 7, chosen: null })).toBe(7);
    const none = read({ ...ring, goal: undefined });
    expect(expr.meets(none, { hops: 4, chosen: null })).toBe(false);
  });

  test("refuses states, arrows, a start and a stop the schema cannot say", () => {
    const states = (list: object[]) => with_(ring, { walk: { ...ring.walk, states: list } });
    expect(
      errorsOf(
        states([
          { thing: "cheese", to: "cheese" },
          { thing: "cup", to: "cheese" },
        ]),
      ),
    ).toEqual([{ path: "/walk/states/0/to", message: "another state" }]);
    expect(
      errorsOf(
        states([
          { thing: "cheese", to: "book" },
          { thing: "cup", to: "cheese" },
        ]),
      ),
    ).toEqual([{ path: "/walk/states/0/to", message: "another state" }]);
    expect(
      errorsOf(
        states([
          { thing: "cheese", to: "cup" },
          { thing: "cheese", to: "cup" },
        ]),
      ),
    ).toEqual([{ path: "/walk/states/1/thing", message: "a thing no other state is" }]);
    expect(errorsOf(states([{ thing: "cheese", to: "cup" }]))).toEqual([
      { path: "/walk/states", message: "an array of 2 to 8 items" },
    ]);
    expect(errorsOf(states([{ thing: "cheese" }, { thing: "dog", to: "cup" }]))).toEqual([
      { path: "/walk/states/0", message: 'the member "to" is missing' },
      { path: "/walk/states/1/thing", message: "the ID of a thing the scene's things name" },
    ]);
    expect(errorsOf(with_(ring, { walk: { ...ring.walk, start: "dog" } }))).toEqual([
      { path: "/walk/start", message: "a state of the walk" },
    ]);
    expect(errorsOf(with_(ring, { box: ["cup"] }))).toEqual([
      { path: "/box", message: "a box that holds the thing the walk stops at" },
    ]);
    expect(errorsOf(with_(ring, { goal: { after: 21 } }))).toEqual([
      { path: "/goal/after", message: "a whole number of hops from 1 to 20" },
    ]);
    expect(errorsOf(with_(ring, { goal: { length: 2 } }))).toEqual([
      { path: "/goal", message: 'the member "after" is missing' },
      { path: "/goal/length", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf(with_(ring, { box: ["cup", ["book"]] }))).toEqual([
      { path: "/box/1", message: "the ID of a thing the scene's things name" },
    ]);
    expect(errorsOf(with_(ring, { walk: [] }))).toEqual([{ path: "/walk", message: "an object" }]);
  });
});

describe("a scene of things", () => {
  test("gives one member of a chain, rule cards or a walk, and things beside rule cards and a walk", () => {
    expect(errorsOf({ ...beads, walk: ring.walk })).toEqual([
      { path: "", message: "one member of chain, rules, walk" },
    ]);
    expect(errorsOf({ ...beads, things: undefined })).toEqual([
      { path: "", message: 'the member "things" is missing' },
    ]);
    expect(errorsOf({ ...ring, turned: [null], suppose: true })).toEqual([
      { path: "/turned", message: "a member of a chain alone" },
      { path: "/suppose", message: "a member of a chain alone" },
    ]);
    expect(errorsOf({ chain: { ops: ["+1"], tiles: [1, null] }, things: beads.things })).toEqual([
      { path: "/things", message: "a member of rule cards or a walk alone" },
    ]);
  });

  test("names its things by IDs of the looks of line, its pictures line's and the topic's", () => {
    expect(errorsOf(with_(ring, { things: [] }))).toEqual([
      { path: "/things", message: "an object" },
    ]);
    expect(errorsOf(with_(ring, { things: {} }))).toEqual([
      { path: "/things", message: "1 to 12 things" },
    ]);
    expect(
      errorsOf(
        with_(ring, {
          things: { ...ring.things, Cup: bead("red"), dragon: { picture: "dragon" }, box: {} },
        }),
      ),
    ).toEqual([
      { path: "/things/Cup", message: "an ID in kebab-case, at most 12 characters" },
      { path: "/things/dragon/picture", message: "a picture of the set" },
      { path: "/things/box", message: "a thing: a bead, a shape, a card or a picture" },
    ]);
    for (const picture of [
      "sun",
      "cloud",
      "log",
      "clover",
      "mushroom",
      "tulip",
      "sunflower",
      "cheese",
      "shoe",
    ]) {
      expect(errorsOf(with_(ring, { things: { ...ring.things, more: { picture } } }))).toEqual([]);
    }
  });

  test("keeps a whole row of cards and a walk within the limits", () => {
    const long = {
      things: { red: bead("red"), blue: bead("blue"), green: bead("green") },
      rules: {
        cards: [
          { from: "red", to: ["red", "blue"] },
          { from: "blue", to: ["green"] },
        ],
        row: ["red", "red", "red", "red"],
      },
      box: ["red", "blue", "green"],
      goal: { length: 4 },
    };
    const rows = (read(long) as RulesScene).rows;
    const puts = rows.reduce((sum, row) => sum + row.length, 0);
    const graph = stateGraph(expr, long, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe((puts + 1) * 4);
    const walked = stateGraph(expr, ring, "0");
    expect(walked.ok && walked.graph.nodes.length).toBe(21 * 3);
    expect((puts + 1) * 4).toBeLessThanOrEqual(limit);
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(exprSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["rule cards", beads, true, true],
    ["a walk", ring, true, true],
    ["rule cards with no things", { ...beads, things: undefined }, false, false],
    ["a walk with no things", { ...ring, things: undefined }, false, false],
    ["rule cards and a walk", { ...beads, walk: ring.walk }, false, false],
    ["rule cards beside a turned machine", { ...beads, turned: [null] }, false, false],
    ["a walk that supposes", { ...ring, suppose: true }, false, false],
    [
      "a chain with things",
      { chain: { ops: ["+1"], tiles: [1, null] }, things: beads.things },
      false,
      false,
    ],
    ["a goal of a tile beside rule cards", { ...beads, goal: { tile: "tile-1" } }, false, false],
    ["a goal of a length on a walk", { ...ring, goal: { length: 2 } }, false, false],
    [
      "a goal after on a chain",
      { chain: { ops: ["+1"], tiles: [1, null] }, box: [1], goal: { after: 1 } },
      false,
      false,
    ],
    ["a goal after with no box", { ...ring, box: undefined }, false, false],
    [
      "a card to four",
      with_(beads, {
        rules: { cards: [{ from: "red", to: ["red", "red", "red", "red"] }], row: ["red"] },
      }),
      false,
      false,
    ],
    [
      "a row of five",
      with_(beads, { rules: { ...beads.rules, row: ["red", "red", "red", "red", "red"] } }),
      false,
      false,
    ],
    [
      "nine states",
      with_(ring, {
        walk: { ...ring.walk, states: Array.from({ length: 9 }, () => ring.walk.states[0]) },
      }),
      false,
      false,
    ],
    [
      "a picture past the set",
      with_(ring, { things: { ...ring.things, more: { picture: "dragon" } } }),
      false,
      false,
    ],
    ["a goal of five steps", with_(beads, { goal: { length: 5 } }), false, false],
    [
      "a thing the scene does not name",
      with_(beads, { rules: { ...beads.rules, row: ["green"] } }),
      true,
      false,
    ],
    ["a strip the box lacks", with_(beads, { goal: { after: 3 } }), true, false],
    ["a state never reached", with_(ring, { walk: { ...ring.walk, start: "book" } }), true, false],
    [
      "a box the rows lack a thing of",
      with_(beads, { box: ["blue"], goal: { length: 2 } }),
      true,
      false,
    ],
    ["a length with no box", { ...beads, box: undefined, goal: { length: 2 } }, false, false],
    ["rule cards after five steps", with_(beads, { goal: { after: 5 } }), false, false],
    ["a walk's box of a strip", with_(ring, { box: ["cup", ["book"]] }), false, false],
    [
      "a chain's box of a thing",
      { chain: { ops: ["+1"], tiles: [1, null] }, box: ["red"] },
      false,
      false,
    ],
    [
      "a chain's box of a strip",
      { chain: { ops: ["+1"], tiles: [1, null] }, box: [[2]] },
      false,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(expr.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of rule cards and walks, and no other", () => {
    for (const move of [
      { put: { thing: "red" } },
      { hop: {} },
      { choose: "a" },
      { choose: "blue" },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { put: {} },
      { put: { thing: "Red" } },
      { hop: { to: "cup" } },
      { hop: 1 },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { rows: [], chosen: null },
      { rows: [["blue", "red"]], chosen: "a" },
      { hops: 3, chosen: "cup" },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { rows: [[]], chosen: null },
      { rows: [], hops: 1, chosen: null },
      { rows: [], filled: {}, chosen: null },
      { hops: 21, chosen: null },
      { hops: 1, chosen: null, supposed: 3 },
      { chosen: null },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [["box-a"], ["box-leaf"], 6]) expect(keyValid(k)).toBe(true);
    for (const k of [["box-10"], ["box-a", "box-b"], [], ["a"]]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});
