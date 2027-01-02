import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { constraintsLimit, solve } from "../../cores/constraints.ts";
import type { Json, SceneError } from "../../cores/kind.ts";
import { stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { clueHeld } from "../line/clues.ts";
import { clueConstraint } from "../line/queue.ts";
import { limit, logic } from "./index.ts";
import { chosenOf, type Move, pairsIn, type Scene, type State } from "./kind.ts";
import handles from "./logic.handles.json" with { type: "json" };
import { answerOf, matchOf, pairsOf } from "./match.ts";
import { readScene } from "./scene.ts";
import { logicSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = logic.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = logic.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = logic.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = logic.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

// The key of the lesson who has what.
const key = {
  who: [
    { id: "kit", name: "Kit" },
    { id: "remy", name: "Remy" },
    { id: "zuri", name: "Zuri" },
  ],
  what: [
    { id: "drum", picture: "drum" },
    { id: "kite", picture: "kite" },
    { id: "robot", picture: "robot" },
  ],
  clues: [
    { id: "zuri-kite", who: "zuri", has: "kite" },
    { id: "kit-no-robot", who: "kit", not: "robot" },
  ],
  table: true,
  box: ["kit", "remy", "zuri"],
  operations: { fill: { into: "what" } },
  goal: { match: { whose: "robot" } },
};

// The treats of the topic, which the clues leave open.
const treats = {
  who: [
    { id: "jada", name: "Jada" },
    { id: "rafe", name: "Rafe" },
    { id: "cleo", name: "Cleo" },
  ],
  what: [
    { id: "cupcake", picture: "cupcake" },
    { id: "doughnut", picture: "doughnut" },
    { id: "lollipop", picture: "lollipop" },
  ],
  clues: [
    { id: "rafe-no-doughnut", who: "rafe", not: "doughnut" },
    { id: "cleo-no-doughnut", who: "cleo", not: "doughnut" },
  ],
  words: { untold: "It cannot be told", none: "Nobody" },
  box: ["untold", "rafe", "jada", "cleo", "none"],
  goal: { match: { whose: "cupcake" } },
};

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

describe("the reading", () => {
  test("reads the groups, the clues, the box and its words, the fill and the question", () => {
    const scene = read({
      ...treats,
      given: { jada: "doughnut" },
      operations: { fill: { into: "what" } },
    });
    expect(scene.who.map((n) => n.name)).toEqual(["Jada", "Rafe", "Cleo"]);
    expect(scene.what[0]).toEqual({ id: "cupcake", picture: "cupcake" });
    expect([...scene.given]).toEqual([["jada", "doughnut"]]);
    // A clue is line's of names on places, the thing by its index in what.
    expect(scene.clues[0]).toEqual({
      id: "rafe-no-doughnut",
      form: "not",
      name: "rafe",
      places: [1],
    });
    expect(scene.row).toBeNull();
    expect(scene.table).toBe(false);
    expect(scene.boxGroup).toBe("who");
    expect([...scene.words]).toEqual([
      ["untold", "It cannot be told"],
      ["none", "Nobody"],
    ]);
    expect(scene.fill).toBe("what");
    expect(scene.question).toEqual({ whose: "cupcake" });
  });

  test("takes a name with a picture and a thing of any look, the topic's treats among its pictures", () => {
    const scene = read({
      ...key,
      who: [
        { id: "kit", name: "Kit", picture: "boy" },
        { id: "remy", name: "Remy" },
        { id: "zuri", name: "Zuri" },
      ],
      what: [
        { id: "drum", bead: "red" },
        { id: "kite", shape: "star", color: "blue" },
        { id: "robot", card: 3, dots: true },
      ],
    });
    expect(scene.who[0]).toEqual({ id: "kit", name: "Kit", picture: "boy" });
    expect(scene.what.map((t) => t.id)).toEqual(["drum", "kite", "robot"]);
    const sweets = [
      { id: "drum", picture: "cupcake" },
      { id: "kite", picture: "lollipop" },
      { id: "robot", picture: "yo-yo" },
    ];
    expect(read({ ...key, what: sweets }).what).toEqual(sweets);
  });

  test("refuses each member at its place, and reads the rest", () => {
    const errors = errorsOf({
      who: [{ id: "Kit", name: " " }, { id: "untold", name: "Remy", picture: "dragon" }, 3],
      what: [{ id: "drum", picture: "drum" }, { id: "kite" }, { id: "robot", hat: "red" }],
      clues: [],
      box: [],
      table: 1,
      words: { untold: "", more: "x" },
    });
    const paths = errors.map((e: SceneError) => e.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        "/who/0/id",
        "/who/0/name",
        "/who/1/id",
        "/who/1/picture",
        "/who/2",
        "/what/1",
        "/table",
        "/words/more",
        "/words/untold",
      ]),
    );
    expect(errorsOf(null)).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({ ...key, what: "drum" })).toEqual([
      { path: "/what", message: "an array of things, a row of places, or cards of creatures" },
    ]);
  });

  test("refuses pairs given, clues, words, a box, a fill and a goal it cannot read", () => {
    expect(errorsOf({ ...key, given: [] })).toEqual([{ path: "/given", message: "an object" }]);
    expect(errorsOf({ ...key, given: { kit: "bell", remy: "drum", zuri: "drum" } })).toEqual([
      { path: "/given/kit", message: "the ID of a thing of what, or a place of the row" },
      { path: "/given/zuri", message: "a thing given to one name at most" },
    ]);
    expect(
      errorsOf({
        ...key,
        clues: [
          { id: "given", who: "kit", has: "drum" },
          { id: "a", who: "zed", not: "drum" },
          { id: "a", who: "kit", has: "drum" },
          { id: "b", who: "kit" },
        ],
      }).map((e) => e.path),
    ).toEqual(["/clues/0/id", "/clues/1/who", "/clues/2/id", "/clues/3"]);
    expect(errorsOf({ ...key, box: ["kit", "kit", "untold"] })).toEqual([
      { path: "/box/1", message: "an item named once" },
      {
        path: "/box/2",
        message: "the ID of a member of who or what, or of words the scene's words name",
      },
    ]);
    expect(errorsOf({ ...key, words: { none: "Nobody" } })).toEqual([
      { path: "/box", message: `the row of options, holding "none", whose words the scene names` },
    ]);
    expect(errorsOf({ ...key, words: { untold: " " }, box: [...key.box, "untold"] })).toEqual([
      { path: "/words/untold", message: "words of 1 to 32 characters, not only spaces" },
    ]);
    expect(errorsOf({ ...key, words: { none: "Nobody" }, box: ["none"] })).toEqual([
      { path: "/box", message: "members of one group, who or what, beside its words" },
    ]);
    expect(errorsOf({ ...key, operations: { fill: { into: "all" } } })).toEqual([
      { path: "/operations/fill/into", message: "who or what" },
    ]);
    expect(errorsOf({ ...key, operations: { fill: {} } })).toEqual([
      { path: "/operations/fill", message: 'the member "into" is missing' },
    ]);
    expect(read({ ...key, operations: {} }).fill).toBeNull();
    expect(errorsOf({ ...key, goal: { match: {} } })).toEqual([
      {
        path: "/goal/match",
        message: 'what the goal asks of a table: "whose" a thing is, or "what" a name has',
      },
    ]);
    expect(errorsOf({ ...key, goal: { match: { whose: "kit" } } })).toEqual([
      { path: "/goal/match/whose", message: "the ID of a thing of what" },
    ]);
    expect(errorsOf({ ...key, goal: { match: { what: "drum" } } })).toEqual([
      { path: "/goal/match/what", message: "the ID of a name of who" },
    ]);
    expect(errorsOf({ ...key, goal: {} })).toEqual([
      { path: "/goal", message: 'the member "match" is missing' },
    ]);
  });

  test("leaves the core of constraints to the goal, so that the scene's reading reaches no solver", () => {
    const contradiction = {
      ...key,
      clues: [...key.clues, { id: "zuri-no-kite", who: "zuri", not: "kite" }],
    };
    expect(readScene(contradiction).ok).toBe(true);
    expect(errorsOf(contradiction)).toEqual([
      { path: "/clues", message: "clues that some match fits" },
    ]);
    expect(read(without(contradiction, "goal")).answer).toBeNull();
  });
});

describe("the match", () => {
  test("is a variable for each name, a constraint for each pair given, each clue and each pair of names", () => {
    const scene = read({ ...key, given: { remy: "robot" } });
    const match = matchOf(scene);
    expect(match.problem.domains).toEqual([
      [0, 1, 2],
      [0, 1, 2],
      [0, 1, 2],
    ]);
    expect(match.clues).toEqual([
      "given",
      "zuri-kite",
      "kit-no-robot",
      "one-each",
      "one-each",
      "one-each",
    ]);
    expect(match.problem.constraints.slice(0, 3)).toEqual([
      { kind: "in", variable: 1, values: [2] },
      { kind: "in", variable: 2, values: [1] },
      { kind: "out", variable: 0, values: [2] },
    ]);
  });

  test("answers whose a thing is and what a name has, or untold with two matches", () => {
    const errors: SceneError[] = [];
    expect(answerOf(read(key), errors)).toMatchObject({ told: "remy" });
    const asked = read({
      ...key,
      box: ["drum", "kite", "robot"],
      operations: { fill: { into: "who" } },
      goal: { match: { what: "kit" } },
    });
    expect(asked.answer).toMatchObject({ told: "drum" });
    const open = read(treats);
    expect(open.answer).toMatchObject({
      untold: [
        [1, 0, 2],
        [1, 2, 0],
      ],
    });
    expect(pairsOf(open, [2, 1, 0])).toEqual({
      cleo: "cupcake",
      jada: "lollipop",
      rafe: "doughnut",
    });
    expect(errors).toEqual([]);
  });
});

describe("the moves", () => {
  const scene = read(key);
  const start = logic.start(scene);

  test("start with no pair and nothing chosen; a scene with no fill keeps no pairs", () => {
    expect(start).toEqual({ pairs: {}, chosen: null });
    const riddle = read(without(key, "operations"));
    expect(logic.start(riddle)).toEqual({ chosen: null });
    expect(refusal(riddle, logic.start(riddle), { fill: { at: "drum", thing: "kit" } })).toBe(
      "op-not-in-scene",
    );
  });

  test("fill a slot, one to one: a name leaves its slot, and a thing the name that had it", () => {
    const one = play(scene, start, { fill: { at: "drum", thing: "kit" } });
    expect(one).toEqual({ pairs: { kit: "drum" }, chosen: null });
    expect(play(scene, one, { fill: { at: "drum", thing: "kit" } })).toEqual(one);
    expect(play(scene, one, { fill: { at: "kite", thing: "kit" } })).toEqual({
      pairs: { kit: "kite" },
      chosen: null,
    });
    expect(play(scene, one, { fill: { at: "drum", thing: "zuri" } })).toEqual({
      pairs: { zuri: "drum" },
      chosen: null,
    });
  });

  test("choose an item, another in its place, and let the one chosen go", () => {
    const chosen = play(scene, start, { choose: "kit" }, { choose: "remy" });
    expect(chosen).toEqual({ pairs: {}, chosen: "remy" });
    expect(play(scene, chosen, { choose: "remy" })).toEqual(start);
    expect(refusal(scene, start, { choose: "drum" })).toBe("not-in-box");
    expect(refusal(scene, start, { choose: 1 })).toBe("not-a-move");
  });

  test("refuse what is no move, no slot, a member the box lacks, a pair given and the words", () => {
    const given = read({
      ...treats,
      given: { jada: "doughnut" },
      box: ["cupcake", "doughnut", "lollipop", "untold"],
      words: { untold: "It cannot be told" },
      operations: { fill: { into: "who" } },
      goal: undefined,
    });
    const s = logic.start(given);
    for (const [move, reason] of [
      [null, "not-a-move"],
      [{ fill: 1 }, "not-a-move"],
      [{ fill: { at: "rafe", thing: "cupcake", more: 1 } }, "not-a-move"],
      [{ swap: {} }, "not-a-move"],
      [{ suppose: { pairs: { rafe: "cupcake" } } }, "op-not-in-scene"],
      [{ fill: { at: "cupcake", thing: "cupcake" } }, "no-slot"],
      [{ fill: { at: "jada", thing: "cupcake" } }, "given"],
      [{ fill: { at: "rafe", thing: "doughnut" } }, "given"],
      [{ fill: { at: "rafe", thing: "bell" } }, "not-in-box"],
      [{ fill: { at: "rafe", thing: "untold" } }, "untold"],
    ] as const) {
      expect(refusal(given, s, move), JSON.stringify(move)).toBe(reason);
    }
  });

  test("read a state from outside, a pair given, of no member, of a member the box lacks or twice counting as none", () => {
    const given = read({ ...key, given: { zuri: "kite" }, box: ["kit", "remy"] });
    const outside = {
      pairs: { zuri: "drum", kit: "kite", remy: 3, zed: "drum", kip: "robot", abe: "x" },
      chosen: "zuri",
    } as unknown as State;
    expect([...pairsIn(given, outside)]).toEqual([]);
    const twice = { pairs: { kit: "drum", remy: "drum" }, chosen: null } as unknown as State;
    expect([...pairsIn(given, twice)]).toEqual([["kit", "drum"]]);
    expect(chosenOf(given, outside)).toBeNull();
    expect(pairsIn(given, null as unknown as State).size).toBe(0);
    expect(chosenOf(given, null as unknown as State)).toBeNull();
    expect(play(given, twice, { fill: { at: "drum", thing: "kit" } })).toEqual({
      pairs: { kit: "drum" },
      chosen: null,
    });
    expect(play(given, twice, { choose: "kit" })).toEqual({
      pairs: { kit: "drum" },
      chosen: "kit",
    });
  });

  test("list each slot with each member but the one there and the words, then each item chosen", () => {
    const filled = play(scene, start, { fill: { at: "drum", thing: "kit" } });
    const moves = logic.moves(scene, filled);
    expect(moves.slice(0, 3)).toEqual([
      { fill: { at: "drum", thing: "remy" } },
      { fill: { at: "drum", thing: "zuri" } },
      { fill: { at: "kite", thing: "kit" } },
    ]);
    expect(moves).toHaveLength(2 + 3 + 3 + 3);
    const into = read({
      ...treats,
      given: { jada: "doughnut" },
      box: ["cupcake", "doughnut", "untold", "none"],
      operations: { fill: { into: "who" } },
      goal: undefined,
    });
    expect(logic.moves(into, logic.start(into))).toEqual([
      { fill: { at: "rafe", thing: "cupcake" } },
      { fill: { at: "cleo", thing: "cupcake" } },
      { choose: "cupcake" },
      { choose: "doughnut" },
      { choose: "untold" },
      { choose: "none" },
    ]);
    const riddle = read(without(key, "operations"));
    expect(logic.moves(riddle, logic.start(riddle))).toHaveLength(3);
  });
});

describe("the goal", () => {
  test("of a told answer: met by the answer chosen, or by every name with its thing and every clue held", () => {
    const scene = read(key);
    const start = logic.start(scene);
    expect(logic.hasGoal(scene)).toBe(true);
    expect(logic.meets(scene, play(scene, start, { choose: "remy" }))).toBe(true);
    expect(logic.meets(scene, play(scene, start, { choose: "kit" }))).toBe(false);
    const filled = play(
      scene,
      start,
      { fill: { at: "drum", thing: "kit" } },
      { fill: { at: "kite", thing: "zuri" } },
    );
    expect(logic.meets(scene, filled)).toBe(false);
    const whole = play(scene, filled, { fill: { at: "robot", thing: "remy" } });
    expect(logic.meets(scene, whole)).toBe(true);
    // The pairs speak whatever is chosen, but "It cannot be told", which is the learner's answer.
    expect(logic.meets(scene, play(scene, whole, { choose: "kit" }))).toBe(true);
    const words = read({
      ...key,
      words: { untold: "It cannot be told" },
      box: [...key.box, "untold"],
    });
    expect(logic.meets(words, play(words, whole, { choose: "untold" }))).toBe(false);
    const asks = logic.asks?.(scene);
    expect(asks).toMatchObject({ key: "parts", parts: ["box-remy"] });
  });

  test('of an untold answer: met by "It cannot be told" chosen alone, two matches its witness', () => {
    const scene = read(treats);
    const start = logic.start(scene);
    expect(logic.meets(scene, play(scene, start, { choose: "untold" }))).toBe(true);
    expect(logic.meets(scene, play(scene, start, { choose: "rafe" }))).toBe(false);
    expect(logic.asks?.(scene)).toEqual({
      key: "untold",
      witness: {
        matches: [
          { cleo: "lollipop", jada: "doughnut", rafe: "cupcake" },
          { cleo: "cupcake", jada: "doughnut", rafe: "lollipop" },
        ],
      },
    });
  });

  test("none: nothing meets, nothing to prove", () => {
    const scene = read(without(key, "goal"));
    expect(logic.hasGoal(scene)).toBe(false);
    expect(logic.meets(scene, { pairs: {}, chosen: "remy" })).toBe(false);
    expect(logic.asks?.(scene)).toEqual({ key: "fewest" });
  });
});

// The four houses of the lesson's fork: Una given at the right end, Mae not next to Una, Teo not
// next to Mae; who lives in house 3, Teo.
const houses = {
  who: [
    { id: "lio", name: "Lio" },
    { id: "mae", name: "Mae" },
    { id: "teo", name: "Teo" },
    { id: "una", name: "Una" },
  ],
  what: { row: { picture: "house", count: 4 } },
  given: { una: "4" },
  clues: [
    { id: "mae-not-next-una", who: "mae", "not-next-to": "una" },
    { id: "teo-not-next-mae", who: "teo", "not-next-to": "mae" },
  ],
  box: ["lio", "mae", "teo"],
  operations: { fill: { into: "what" } },
  goal: { match: { at: "3" } },
};

// Ola, Jin and Ravi's castles: Jin's in the middle, Ravi's not at the left end; Ravi's place, 3.
const castles = {
  who: [
    { id: "ola", name: "Ola" },
    { id: "jin", name: "Jin" },
    { id: "ravi", name: "Ravi" },
  ],
  what: { row: { picture: "castle", count: 3 } },
  clues: [
    { id: "jin-middle", who: "jin", at: ["2"] },
    { id: "ravi-not-left", who: "ravi", "not-at": ["1"] },
  ],
  words: { untold: "It cannot be told" },
  box: ["1", "2", "untold", "4", "3"],
  goal: { match: { "place-of": "ravi" } },
};

describe("a row of places", () => {
  test("is what, its places 1 to its count from the left, its clues line's of names on places", () => {
    const scene = read(houses);
    expect(scene.row).toEqual({ picture: "house", count: 4 });
    expect(scene.what.map((m) => m.id)).toEqual(["1", "2", "3", "4"]);
    expect(scene.what[0]).toEqual({ id: "1", picture: "house" });
    expect([...scene.given]).toEqual([["una", "4"]]);
    expect(scene.clues).toEqual([
      { id: "mae-not-next-una", form: "not-next-to", name: "mae", other: "una" },
      { id: "teo-not-next-mae", form: "not-next-to", name: "teo", other: "mae" },
    ]);
    expect(scene.question).toEqual({ at: "3" });
    const ends = read({
      ...houses,
      clues: [
        { id: "lio-end", who: "lio", at: ["4", "1"] },
        { id: "mae-not-end", who: "mae", "not-at": ["1", "4"] },
        { id: "teo-next-lio", who: "teo", "next-to": "lio" },
      ],
      given: {},
      goal: { match: { "place-of": "teo" } },
      words: { untold: "It cannot be told" },
      box: ["1", "2", "3", "4", "untold"],
      operations: {},
    });
    expect(ends.clues).toEqual([
      { id: "lio-end", form: "at", name: "lio", places: [0, 3] },
      { id: "mae-not-end", form: "not", name: "mae", places: [0, 3] },
      { id: "teo-next-lio", form: "next-to", name: "teo", other: "lio" },
    ]);
    expect(ends.boxGroup).toBe("card");
    expect(ends.question).toEqual({ "place-of": "teo" });
  });

  test("refuses a row it cannot read, the clues and the goal of a table, and a box or a fill a row cannot take", () => {
    expect(errorsOf({ ...houses, what: { row: { picture: "dragon", count: 6 } } })).toEqual([
      { path: "/what/row/picture", message: "a picture of the set" },
      { path: "/what/row/count", message: "a whole number from 2 to 5" },
    ]);
    expect(errorsOf({ ...houses, what: { row: { picture: "house", count: 3 } } })).toContainEqual({
      path: "/what",
      message: "as many places as names, 4",
    });
    expect(
      errorsOf({
        ...houses,
        clues: [
          { id: "a", who: "lio", has: "1" },
          { id: "b", who: "lio", at: ["5", "2", "2"] },
          { id: "c", who: "lio", "next-to": "lio" },
          { id: "d", who: "lio", "not-next-to": "zed" },
        ],
      }),
    ).toEqual([
      {
        path: "/clues/0",
        message:
          'a clue of one form on a row: "at" or "not-at" places, "next-to", "not-next-to", "right-after" or "after" a name, or an "if" with its "then"',
      },
      { path: "/clues/1/at/0", message: "a place of the row, by its number" },
      { path: "/clues/1/at/2", message: "a place named twice" },
      { path: "/clues/2/next-to", message: "another name than the clue's" },
      { path: "/clues/3/not-next-to", message: "the ID of a name of who" },
    ]);
    expect(errorsOf({ ...key, clues: [{ id: "a", who: "kit", at: ["1"] }] })).toEqual([
      {
        path: "/clues/0",
        message:
          'a clue of one form on a table: "has" or "not" a thing, "one-of" several, or an "if" with its "then"',
      },
    ]);
    expect(errorsOf({ ...houses, goal: { match: { whose: "3" } } })).toEqual([
      {
        path: "/goal/match",
        message: 'what the goal asks of a row: who is "at" a place, or the "place-of" a name',
      },
    ]);
    expect(errorsOf({ ...houses, goal: { match: { at: "5" } } })).toEqual([
      { path: "/goal/match/at", message: "a place of the row, by its number" },
    ]);
    expect(errorsOf({ ...houses, goal: { match: { "place-of": "3" } } })).toEqual([
      { path: "/goal/match/place-of", message: "the ID of a name of who" },
    ]);
    expect(errorsOf({ ...key, goal: { match: { at: "drum" } } })).toEqual([
      {
        path: "/goal/match",
        message: 'what the goal asks of a table: "whose" a thing is, or "what" a name has',
      },
    ]);
    expect(errorsOf({ ...houses, box: ["lio", "1", "10"] })).toEqual([
      {
        path: "/box/2",
        message:
          "the ID of a name of who, a card of a number from 1 to 9, or words the scene's words name",
      },
    ]);
    expect(errorsOf({ ...houses, box: ["lio", "1"] })).toEqual([
      { path: "/box", message: "names or cards of numbers, one or the other, beside the words" },
    ]);
    expect(errorsOf({ ...key, box: ["kit", "1"] })).toEqual([
      {
        path: "/box/1",
        message: "the ID of a member of who or what, or of words the scene's words name",
      },
    ]);
    expect(errorsOf({ ...castles, operations: { fill: { into: "what" } } })).toEqual([
      {
        path: "/operations/fill",
        message: "a box of names to fill the row's places with: a card of a number is no member",
      },
    ]);
  });

  test("is a problem of the core by line's code: a clue of neighbours adjacent or apart", () => {
    const match = matchOf(read(houses));
    expect(match.clues).toEqual([
      "given",
      "mae-not-next-una",
      "teo-not-next-mae",
      ...Array<string>(6).fill("one-each"),
    ]);
    expect(match.problem.constraints.slice(0, 3)).toEqual([
      { kind: "in", variable: 3, values: [3] },
      { kind: "apart", a: 1, b: 3 },
      { kind: "apart", a: 2, b: 1 },
    ]);
    expect(
      clueConstraint({ id: "a", form: "next-to", name: "x", other: "y" }, (n) => +(n === "y")),
    ).toEqual({ kind: "adjacent", a: 0, b: 1 });
  });

  test("answers who is at a place by the name's part, and a name's place by its number", () => {
    const scene = read(houses);
    expect(scene.answer).toMatchObject({ told: "teo" });
    expect(logic.asks?.(scene)).toMatchObject({ key: "parts", parts: ["box-teo"] });
    const place = read(castles);
    expect(place.answer).toMatchObject({ told: "3" });
    expect(logic.asks?.(place)).toMatchObject({ key: "value", value: 3 });
    expect(errorsOf({ ...castles, box: ["1", "2", "untold"] })).toEqual([
      { path: "/box", message: "the row of options, holding the answer the clues give" },
    ]);
    const open = read({ ...castles, clues: [castles.clues[0]] });
    expect(open.answer).toMatchObject({
      untold: [
        [0, 1, 2],
        [2, 1, 0],
      ],
    });
    expect(logic.asks?.(open)).toMatchObject({
      key: "untold",
      witness: {
        matches: [
          { jin: "2", ola: "1", ravi: "3" },
          { jin: "2", ola: "3", ravi: "1" },
        ],
      },
    });
  });

  test("is met by the card of the place chosen, or by every name on a place and every clue held", () => {
    const place = read(castles);
    expect(logic.meets(place, { chosen: "4" })).toBe(false);
    expect(logic.meets(place, { chosen: "3" })).toBe(true);
    const scene = read(houses);
    const filled = play(
      scene,
      logic.start(scene),
      { fill: { at: "1", thing: "mae" } },
      { fill: { at: "2", thing: "lio" } },
    );
    expect(logic.meets(scene, filled)).toBe(false);
    const right = play(scene, filled, { fill: { at: "3", thing: "teo" } });
    expect(right).toEqual({ pairs: { lio: "2", mae: "1", teo: "3" }, chosen: null });
    expect(logic.meets(scene, right)).toBe(true);
    // Mae next to Una breaks the first clue, Teo next to Mae the second.
    const wrong = play(
      scene,
      right,
      { fill: { at: "3", thing: "mae" } },
      { fill: { at: "1", thing: "teo" } },
    );
    expect(wrong).toEqual({ pairs: { lio: "2", mae: "3", teo: "1" }, chosen: null });
    expect(logic.meets(scene, wrong)).toBe(false);
    expect(refusal(scene, right, { fill: { at: "4", thing: "lio" } })).toBe("given");
  });

  test("holds a clue of each form of names on places, with the places it names", () => {
    const at = (name: string) => ({ a: 1, b: 2, c: 4 })[name] as number;
    expect(clueHeld({ id: "x", form: "next-to", name: "a", other: "b" }, at)).toEqual([
      true,
      [1, 2],
    ]);
    expect(clueHeld({ id: "x", form: "next-to", name: "c", other: "a" }, at)).toEqual([
      false,
      [1, 4],
    ]);
    expect(clueHeld({ id: "x", form: "not-next-to", name: "b", other: "a" }, at)).toEqual([
      false,
      [1, 2],
    ]);
    expect(clueHeld({ id: "x", form: "not-next-to", name: "a", other: "c" }, at)).toEqual([
      true,
      [1, 4],
    ]);
    expect(clueHeld({ id: "x", form: "at", name: "c", places: [1, 4] }, at)).toEqual([true, [4]]);
    expect(clueHeld({ id: "x", form: "not", name: "c", places: [4] }, at)).toEqual([false, [4]]);
    expect(clueHeld({ id: "x", form: "before", front: "c", back: "a" }, at)).toEqual([
      false,
      [1, 4],
    ]);
    expect(clueHeld({ id: "x", form: "just-before", front: "a", back: "b" }, at)).toEqual([
      true,
      [1, 2],
    ]);
  });
});

describe("the limits", () => {
  test("hold four names filled into four things, with every item of a box of six chosen or none", () => {
    const four = {
      who: ["ana", "ben", "cal", "dot"].map((id) => ({ id, name: id })),
      what: ["cat", "dog", "fish", "hen"].map((id) => ({ id, picture: id })),
      clues: [{ id: "ana-cat", who: "ana", has: "cat" }],
      words: { untold: "It cannot be told", none: "Nobody" },
      box: ["ana", "ben", "cal", "dot", "untold", "none"],
      operations: { fill: { into: "what" } },
      goal: { match: { whose: "cat" } },
    };
    const graph = stateGraph(logic, four, "0");
    // The ways of pairing some of four names with some of four things, each with an item chosen or none.
    expect(graph.ok && graph.graph.nodes.length).toBe(209 * 7);
    expect(209 * 7).toBeLessThanOrEqual(limit);
  });

  test("hold six clues on four names, every match of them searched at a thousandth of the core's work", () => {
    const pairs = ["ana", "ben", "cal", "dot"].map((id) => ({ id, name: id }));
    // Clues that refuse as little as they can, so that the search goes as far as it does.
    const clues = [0, 1, 2, 3, 0, 1].map((i, n) => {
      const who = pairs[i]?.id;
      const all = ["cat", "dog", "fish", "hen"];
      return n < 4
        ? { id: `c${n}`, who, not: all[3 - i] }
        : { id: `c${n}`, who, "one-of": all.slice(0, 3) };
    });
    const { problem } = matchOf(
      read({
        who: pairs,
        what: ["cat", "dog", "fish", "hen"].map((id) => ({ id, picture: id })),
        clues,
        box: ["ana"],
      }),
    );
    const solved = solve(problem, constraintsLimit, true);
    expect("outcome" in solved && solved.outcome).toBe("many");
    expect(solved.work).toBeLessThan(constraintsLimit / 1000);
  });
});

describe("the schema", () => {
  test("is the file kinds/logic/logic.schema.json", async () => {
    const text = `${JSON.stringify(logicSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./logic.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(logicSchema().$id).toBe(schemaId(version));
    expect(conventions(logicSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(logicSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // The key's clues told over, each by an ID of its own; and Kit's thing one of several.
  const sixClues = [0, 1, 2].flatMap((n) => key.clues.map((c) => ({ ...c, id: `${c.id}-${n}` })));
  const oneOf = (things: readonly string[]) => ({ id: "kit-one-of", who: "kit", "one-of": things });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — groups of different sizes, clues no match fits —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key of the lesson", key, true, true],
    ["the treats, untold", treats, true, true],
    ["no goal", without(key, "goal"), true, true],
    ["a pair given", { ...key, given: { remy: "robot" } }, true, true],
    ["one name", { ...key, who: [key.who[0]] }, false, false],
    ["six clues", { ...key, clues: sixClues }, true, true],
    ["seven clues", { ...key, clues: [...sixClues, key.clues[0]] }, false, false],
    ["one of two things", { ...key, clues: [...key.clues, oneOf(["drum", "kite"])] }, true, true],
    ["one of every thing", { ...key, clues: [oneOf(["drum", "kite", "robot"])] }, true, false],
    ["one of one thing", { ...key, clues: [oneOf(["drum"])] }, false, false],
    ["one of a thing twice", { ...key, clues: [oneOf(["drum", "drum"])] }, false, false],
    ["one of several on a row", { ...houses, clues: [oneOf(["1", "2"])] }, false, false],
    ["no clue", { ...key, clues: [] }, false, false],
    ["no box", without(key, "box"), false, false],
    ["a member more", { ...key, more: 1 }, false, false],
    [
      "a name's member more",
      { ...key, who: [{ ...key.who[0], more: 1 }, ...key.who.slice(1)] },
      false,
      false,
    ],
    ["a thing of no look", { ...key, what: [{ id: "drum" }, ...key.what.slice(1)] }, false, false],
    [
      "a picture of no set",
      { ...key, what: [{ id: "drum", picture: "dragon" }, ...key.what.slice(1)] },
      false,
      false,
    ],
    [
      "an ID of the words",
      { ...key, who: [{ id: "none", name: "N" }, ...key.who.slice(1)] },
      false,
      false,
    ],
    [
      "a clue of both forms",
      { ...key, clues: [{ id: "a", who: "kit", has: "drum", not: "kite" }] },
      false,
      false,
    ],
    [
      "a clue's ID kept",
      { ...key, clues: [{ id: "one-each", who: "kit", has: "drum" }] },
      false,
      false,
    ],
    ["untold in the box with no words", { ...key, box: ["kit", "untold"] }, false, false],
    ["words with no box of them", { ...key, words: { untold: "It cannot be told" } }, false, false],
    ["a fill into all", { ...key, operations: { fill: { into: "all" } } }, false, false],
    ["two questions", { ...key, goal: { match: { whose: "robot", what: "kit" } } }, false, false],
    ["a table of yes", { ...key, table: "yes" }, false, false],
    ["groups of two sizes", { ...key, what: key.what.slice(0, 2) }, true, false],
    ["a box of both groups", { ...key, box: ["kit", "drum"] }, true, false],
    ["a fill into the box's group", { ...key, operations: { fill: { into: "who" } } }, true, false],
    [
      "clues no match fits",
      { ...key, clues: [{ id: "a", who: "zuri", not: "kite" }, key.clues[0]] },
      true,
      false,
    ],
    ["a box that lacks the answer", { ...key, box: ["kit", "zuri"] }, true, false],
    ["the houses of the fork, filled", houses, true, true],
    ["the castles, a place's number", castles, true, true],
    [
      "the fork, suppose with no goal",
      { ...without(houses, "goal"), operations: { fill: { into: "what" }, suppose: {} } },
      true,
      true,
    ],
    [
      "suppose beside a goal",
      { ...houses, operations: { fill: { into: "what" }, suppose: {} } },
      false,
      false,
    ],
    [
      "a fork whose clues no match fits",
      {
        ...without(houses, "goal"),
        clues: [{ id: "una-not-right", who: "una", "not-at": ["4"] }],
        operations: { suppose: {} },
      },
      true,
      false,
    ],
    [
      "suppose with a parameter",
      { ...without(houses, "goal"), operations: { suppose: { pairs: {} } } },
      false,
      false,
    ],
    [
      "a row of no picture",
      { ...houses, what: { row: { picture: "dragon", count: 4 } } },
      false,
      false,
    ],
    ["a row of six", { ...houses, what: { row: { picture: "house", count: 6 } } }, false, false],
    ["a row with no count", { ...houses, what: { row: { picture: "house" } } }, false, false],
    [
      "a row's member more",
      { ...houses, what: { row: { picture: "house", count: 4 }, more: 1 } },
      false,
      false,
    ],
    [
      "a clue of a table on a row",
      { ...houses, clues: [{ id: "a", who: "lio", has: "1" }] },
      false,
      false,
    ],
    [
      "a clue of a row on a table",
      { ...key, clues: [{ id: "a", who: "kit", "next-to": "remy" }] },
      false,
      false,
    ],
    ["a goal of a table on a row", { ...houses, goal: { match: { whose: "3" } } }, false, false],
    ["a goal of a row on a table", { ...key, goal: { match: { at: "1" } } }, false, false],
    ["a card in a table's box", { ...key, box: ["kit", "remy", "zuri", "1"] }, false, false],
    ["a place past five", { ...houses, given: { una: "6" } }, false, false],
    [
      "places not as many as the names",
      { ...houses, what: { row: { picture: "house", count: 3 } } },
      true,
      false,
    ],
    ["names and cards in a box", { ...houses, box: ["lio", "mae", "teo", "1"] }, true, false],
    [
      "a place past the row",
      { ...castles, clues: [{ id: "a", who: "jin", at: ["4"] }] },
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(logic.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of the kind, and no other", () => {
    for (const move of [
      { fill: { at: "drum", thing: "kit" } },
      { choose: "kit" },
      { choose: "untold" },
      { fill: { at: "3", thing: "teo" } },
      { choose: "3" },
      { suppose: { pairs: { mae: "2" } } },
      { suppose: { pairs: { kit: "drum", zuri: "kite" } } },
      { suppose: { case: "lie-5" } },
      { assume: { at: "5" } },
      { drop: {} },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { fill: { at: "drum" } },
      { fill: { at: "drum", thing: "untold" } },
      { choose: 3 },
      { choose: "kit", more: 1 },
      { choose: "10" },
      { fill: { at: "6", thing: "teo" } },
      { assume: {} },
      { assume: { at: "kit" } },
      { drop: { at: "1" } },
      {},
      { suppose: { pairs: {} } },
      { suppose: { pairs: { mae: 2 } } },
      { suppose: { pairs: { mae: "2" }, more: 1 } },
      { suppose: {} },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { chosen: null },
      { pairs: {}, chosen: "none" },
      { pairs: { kit: "drum", remy: "robot", zuri: "kite" }, chosen: null },
      { pairs: { lio: "2", mae: "1" }, chosen: "3" },
      { pairs: {}, chosen: null, supposed: null },
      { pairs: {}, chosen: null, supposed: { pairs: { mae: "1" } } },
      { pairs: { ana: "1" }, chosen: null, assumed: ["ana"], crossed: ["2"] },
      { pairs: {}, chosen: null, assumed: null, crossed: [] },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { pairs: {} },
      { pairs: { kit: 3 }, chosen: null },
      { chosen: null, more: 1 },
      { chosen: null, supposed: { pairs: {} } },
      { chosen: null, supposed: { pairs: { mae: "1" }, more: 1 } },
      { chosen: null, assumed: [], crossed: [] },
      { chosen: null, assumed: null, crossed: ["6"] },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [["box-remy"], 0, 3, "untold"] as Json[]) expect(keyValid(k)).toBe(true);
    for (const k of [-1, 198, "unreachable", ["box-a", "box-b"], ["remy"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
