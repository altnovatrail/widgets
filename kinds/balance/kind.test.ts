import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { pictures } from "../line/things.ts";
import handles from "./balance.handles.json" with { type: "json" };
import { balance, limit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { type Scene as Given, maxOptions, readScene } from "./scene.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";
import { answerOf, extremeOf, problemOf, stepsOf, toldBy } from "./weights.ts";

const pic = (picture: string) => ({ picture });
const one = (thing: string, count?: number) => (count === undefined ? { thing } : { thing, count });
const weigh = (left: string, right: string, tilt: string) => ({
  left: [one(left)],
  right: [one(right)],
  tilt,
});

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const given = (input: unknown): Given => {
  const r = readScene(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = balance.read(input);
  return r.ok ? [] : r.errors;
};

const fruit = { pear: pic("pear"), apple: pic("apple"), banana: pic("banana") };
const band = {
  things: { trumpet: pic("trumpet"), guitar: pic("guitar"), drum: pic("drum") },
  balances: [weigh("trumpet", "guitar", "right"), weigh("drum", "guitar", "left")],
  options: ["guitar", "drum", "trumpet", "same", "untold"],
  goal: { which: "heaviest" },
};

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

const rabbit = {
  things: { rabbit: pic("rabbit"), carrot: pic("carrot") },
  balances: [{ left: [one("rabbit"), one("carrot")], right: [one("carrot", 5)], tilt: "level" }],
  moves: ["off", "swap", "share"],
  goal: { count: "carrot", as: [one("rabbit")] },
};
const books = {
  things: { book: pic("book"), notebook: pic("notebook") },
  balances: [{ left: [one("book")], right: [one("notebook", 3)], tilt: "level" }],
  moves: ["off", "swap", "share"],
  goal: { count: "notebook", as: [one("book", 2), one("notebook")] },
};
// A row of shapes and numbers, star + 8 = 5 + 5 + 5 and two stars + a heart = 20, asked the heart.
const row = {
  things: { star: { shape: "star", color: "green" }, heart: { shape: "heart", color: "pink" } },
  balances: [
    {
      left: [one("star"), { number: 8 }],
      right: [5, 5, 5].map((number) => ({ number })),
      tilt: "level",
    },
    { left: [one("star", 2), one("heart")], right: [{ number: 20 }], tilt: "level" },
  ],
  moves: ["off", "swap", "share"],
  goal: { weight: [one("heart")] },
};
// The row with its pans given.
const rowWith = (left: unknown[], right: unknown[]) => ({
  ...row,
  balances: [{ left, right, tilt: "level" }],
});
const balls = {
  things: { a: { bead: "red" }, b: { bead: "red" }, c: { bead: "red" }, d: { bead: "red" } },
  balances: [weigh("a", "b", "level"), weigh("c", "d", "right")],
  options: ["a", "b", "c", "d", "untold"],
  goal: { odd: "heavier" },
};

// A scene of eight balls, the most things, each a bead, with the balances given.
const eight = (balances: readonly unknown[]) =>
  given({
    things: Object.fromEntries(
      ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => [id, { bead: "red" }]),
    ),
    balances,
  });

describe("the scene", () => {
  test("reads things, balances with counts, options and a goal", () => {
    const scene = read({
      things: { ...fruit, cherry: { shape: "circle", color: "red" } },
      balances: [
        { left: [one("pear")], right: [one("apple"), one("banana", 2)], tilt: "left" },
        { left: [one("cherry", 9)], right: [one("apple")], tilt: "level" },
      ],
      options: ["pear", "untold", "same"],
      goal: { which: "heaviest" },
    });
    expect([...scene.things.keys()]).toEqual(["pear", "apple", "banana", "cherry"]);
    expect(scene.balances[0]?.right).toEqual([
      { thing: "apple", count: 1 },
      { thing: "banana", count: 2 },
    ]);
    expect(scene.options).toEqual(["pear", "untold", "same"]);
    expect(scene.goal).toEqual({ which: "heaviest" });
  });

  test("reads a scene with no goal and no options, only to look at", () => {
    const scene = read({ things: fruit, balances: [weigh("pear", "apple", "level")] });
    expect(scene.options).toEqual([]);
    expect(scene.goal).toBeNull();
    expect(scene.answer).toBeNull();
  });

  test("refuses a thing's ID that names a copy of another on a pan", () => {
    expect(
      errorsOf({
        things: { ball: pic("basketball"), "ball-2": pic("basketball"), "ball-b": pic("kite") },
        balances: [{ left: [one("ball", 2)], right: [one("ball-b")], tilt: "left" }],
      }),
    ).toEqual([
      { path: "/things/ball-2", message: "an ID other than another thing's and a number" },
    ]);
  });

  test("names every error of a scene it refuses", () => {
    expect(errorsOf(1)).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({ things: fruit })).toEqual([
      { path: "", message: 'the member "balances" is missing' },
    ]);
    expect(
      errorsOf({
        things: { pear: pic("pear"), "Apple!": pic("apple"), untold: pic("bus") },
        balances: [
          { left: [], right: [one("pear", 0)], tilt: "level" },
          { left: [1], right: [{ thing: "pear", weight: 2 }], tilt: "level" },
          "level",
        ],
        options: ["pear", 3],
        goal: { which: "heaviest", too: 1 },
      }),
    ).toEqual([
      { path: "/things/Apple!", message: "an ID in kebab-case, at most 12 characters" },
      { path: "/things/untold", message: "an ID other than same and untold, the options' words" },
      { path: "/balances/0/left", message: "an array of 1 to 4 items" },
      { path: "/balances/0/right/0/count", message: "a whole number from 1 to 20" },
      { path: "/balances/1/left/0", message: "an object" },
      { path: "/balances/1/right/0/weight", message: "no member of this name is allowed here" },
      { path: "/balances/2", message: "an object" },
      { path: "/options/1", message: "a thing by its ID, same or untold" },
      { path: "/goal/too", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ things: [], balances: [], options: "pear", goal: 1 })).toEqual([
      { path: "/things", message: "an object" },
      { path: "/balances", message: "an array of 1 to 6 items" },
      { path: "/options", message: "an array of 2 to 10 items" },
      { path: "/goal", message: "an object" },
    ]);
    const pear = { things: { pear: pic("pear") }, balances: [weigh("pear", "pear", "level")] };
    expect(errorsOf(pear)).toEqual([]);
    expect(errorsOf({ ...pear, options: ["pear", "same"] })).toEqual([
      { path: "/things", message: "2 things at least, for a tap to choose" },
    ]);
    expect(errorsOf({ ...pear, things: {}, balances: [] })).toEqual([
      { path: "/things", message: "1 to 8 things" },
      { path: "/balances", message: "an array of 1 to 6 items" },
    ]);
  });

  test("draws the line's pictures, the things the topic weighs among them, and no other", () => {
    const weighed = [
      ...["egg", "cake", "pie", "apple", "banana", "peach", "strawberry", "hat", "boot", "scarf"],
      ...["rocket", "nesting-doll", "guitar", "basketball", "brick", "cat", "mouse"],
      ...["alarm-clock", "paperclip", "key", "pencil", "crayon", "ruler"],
      ...["carrot", "pineapple", "teapot", "cup", "spoon", "basket", "melon", "potato"],
      ...["cucumber", "onion", "book", "notebook"],
    ];
    expect(weighed.filter((picture) => !(pictures as readonly string[]).includes(picture))).toEqual(
      [],
    );
    expect(
      errorsOf({ things: { a: pic("egg"), b: pic("girl") }, balances: [weigh("a", "b", "level")] }),
    ).toEqual([]);
    expect(
      errorsOf({
        things: { a: pic("comet"), b: pic("girl") },
        balances: [weigh("a", "b", "level")],
      }),
    ).not.toEqual([]);
  });
});

describe("the steps", () => {
  const steps = (balances: readonly unknown[]) =>
    stepsOf(given({ things: { ...fruit, cherry: pic("apple") }, balances }));

  test("a thing alone on the lower pan is heavier than each thing of the other", () => {
    expect(steps([weigh("pear", "apple", "right"), { ...weigh("pear", "apple", "left") }])).toEqual(
      [
        { balance: 1, heavier: "apple", than: ["pear"] },
        { balance: 2, heavier: "pear", than: ["apple"] },
      ],
    );
    expect(
      steps([{ left: [one("apple"), one("banana")], right: [one("pear")], tilt: "right" }]),
    ).toEqual([{ balance: 1, heavier: "pear", than: ["apple", "banana"] }]);
  });

  test("so many of a thing on the lower pan are heavier than as many or more of another", () => {
    expect(
      steps([
        { left: [one("pear", 2)], right: [one("apple", 3), one("banana")], tilt: "left" },
        { left: [one("pear", 2)], right: [one("apple")], tilt: "left" },
      ]),
    ).toEqual([{ balance: 1, heavier: "pear", than: ["apple"] }]);
  });

  test("a level balance tells only of a thing against more than as many of another", () => {
    expect(
      steps([
        { left: [one("pear")], right: [one("apple"), one("banana")], tilt: "level" },
        { left: [one("pear")], right: [one("apple", 2)], tilt: "level" },
        weigh("pear", "apple", "level"),
        { left: [one("pear", 2)], right: [one("apple", 2)], tilt: "level" },
      ]),
    ).toEqual([
      { balance: 1, heavier: "pear", than: ["apple", "banana"] },
      { balance: 2, heavier: "pear", than: ["apple"] },
    ]);
  });

  test("a pan of two things, a higher pan and a pan left empty tell nothing", () => {
    expect(
      steps([
        { left: [one("pear"), one("apple")], right: [one("banana")], tilt: "left" },
        { left: [one("pear")], right: [one("apple", 2)], tilt: "right" },
        { left: [one("pear")], right: [one("pear"), one("apple")], tilt: "left" },
      ]),
    ).toEqual([]);
  });

  test("what lies on both pans is taken off both first", () => {
    expect(
      steps([
        { left: [one("pear", 2)], right: [one("pear"), one("apple")], tilt: "left" },
        {
          left: [one("pear", 3), one("apple")],
          right: [one("banana", 2), one("pear")],
          tilt: "level",
        },
      ]),
    ).toEqual([
      { balance: 1, heavier: "pear", than: ["apple"] },
      { balance: 2, heavier: "banana", than: ["pear"] },
    ]);
  });

  test("a chain of steps makes a thing the heaviest or the lightest, or none", () => {
    const scene = given(band);
    const found = stepsOf(scene);
    expect(toldBy(scene, found, "heaviest")).toBe("drum");
    expect(toldBy(scene, found, "lightest")).toBe("trumpet");
    expect(toldBy(scene, found.slice(1), "heaviest")).toBeUndefined();
    expect(toldBy(scene, found.slice(1), "lightest")).toBeUndefined();
  });
});

describe("the weights", () => {
  test("are a sum with factors for each balance, a thing on both pans once", () => {
    const scene = given({
      things: fruit,
      balances: [
        {
          left: [one("pear", 2), one("apple")],
          right: [one("banana"), one("apple")],
          tilt: "left",
        },
        { left: [one("pear")], right: [one("banana", 3)], tilt: "level" },
        { left: [one("pear"), one("apple")], right: [one("apple"), one("pear")], tilt: "level" },
      ],
    });
    expect(problemOf(scene)?.constraints).toEqual([
      {
        kind: "linear",
        terms: [
          { variable: 0, factor: -2 },
          { variable: 2, factor: 1 },
        ],
        relation: "less",
        total: 0,
      },
      {
        kind: "linear",
        terms: [
          { variable: 0, factor: 1 },
          { variable: 2, factor: -3 },
        ],
        relation: "equal",
        total: 0,
      },
    ]);
    expect(problemOf(scene)?.domains[0]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const same = { left: [one("pear")], right: [one("pear")], tilt: "right" };
    expect(problemOf(given({ things: fruit, balances: [same] }))).toBeUndefined();
  });

  test("give the one heaviest or lightest of a solution, -1 where two share it", () => {
    expect(extremeOf([3, 1, 2], "heaviest")).toBe(0);
    expect(extremeOf([3, 1, 2], "lightest")).toBe(1);
    expect(extremeOf([3, 3, 2], "heaviest")).toBe(-1);
  });

  test("give two weights that answer apart, past a thing a step rules out", () => {
    // h is heavier than a, so a is never the heaviest: b and c are.
    const scene = eight([weigh("h", "a", "left")]);
    const answer = answerOf(scene, "heaviest");
    expect(answer).toEqual({
      untold: [
        [1, 3, 1, 1, 1, 1, 1, 2],
        [1, 1, 3, 1, 1, 1, 1, 2],
      ],
    });
    // h is heavier than a, so h is never the lightest.
    expect(answerOf(eight([weigh("a", "h", "right")]), "lightest")).toMatchObject({
      untold: [
        [1, 2, 2, 2, 2, 2, 2, 2],
        [2, 1, 2, 2, 2, 2, 2, 3],
      ],
    });
  });

  test("past the core's limit of work, at the first search or a later one, refuse the scene", () => {
    const within = "balances the core of constraints decides within its limit of work";
    // Balances that disagree on the last two of eight things are searched to the end.
    expect(answerOf(eight([weigh("h", "g", "left"), weigh("h", "g", "right")]), null)).toEqual({
      path: "/balances",
      message: within,
    });
    // a weighs as h does, which leaves a no weight as the one heaviest, found at h alone.
    expect(answerOf(eight([weigh("a", "h", "level")]), "heaviest")).toEqual({
      path: "/goal",
      message: within,
    });
  });

  test("refuse balances no weights fit, and an answer neither steps nor weights give", () => {
    const disagree = {
      things: fruit,
      balances: [weigh("pear", "apple", "left"), weigh("apple", "pear", "left")],
    };
    const none = { path: "/balances", message: "balances that some weights from 1 to 12 fit" };
    expect(answerOf(given(disagree), "heaviest")).toEqual(none);
    expect(answerOf(given(disagree), null)).toEqual(none);
    expect(errorsOf(disagree)).toEqual([none]);
    const level = {
      things: { pear: pic("pear"), apple: pic("apple") },
      balances: [weigh("pear", "apple", "level")],
    };
    expect(answerOf(given(level), null)).toBeNull();
    expect(answerOf(given(level), "lightest")).toEqual({
      path: "/goal",
      message:
        "balances whose steps tell the lightest thing, or two sets of weights that answer apart",
    });
  });
});

describe("the kind", () => {
  const scene = read(band);

  test("taps an option, another in its place, the one chosen again lets it go", () => {
    const at = { version: 0, seed: "0" };
    const start = balance.start(scene);
    expect(start).toEqual({ chosen: null });
    const guitar = balance.play(scene, start, { choose: "guitar" }, at);
    expect(guitar).toEqual({ ok: true, state: { chosen: "guitar" } });
    const drum = balance.play(scene, { chosen: "guitar" }, { choose: "drum" }, at);
    expect(drum).toEqual({ ok: true, state: { chosen: "drum" } });
    expect(balance.play(scene, { chosen: "drum" }, { choose: "drum" }, at)).toEqual({
      ok: true,
      state: { chosen: null },
    });
    expect(balance.play(scene, start, { choose: "bell" }, at)).toEqual({
      ok: false,
      reason: "not-an-option",
    });
    for (const move of [null, { choose: 1 }, { choose: "drum", too: 1 }] as unknown as Move[]) {
      expect(balance.play(scene, start, move, at)).toEqual({ ok: false, reason: "not-a-move" });
    }
    expect(balance.moves(scene, start)).toEqual(band.options.map((id) => ({ choose: id })));
  });

  test("meets the goal where the answer's option is chosen, and a state from outside counts as none", () => {
    expect(balance.meets(scene, { chosen: "drum" })).toBe(true);
    expect(balance.meets(scene, { chosen: "guitar" })).toBe(false);
    expect(balance.meets(scene, { chosen: 3 } as unknown as State)).toBe(false);
    expect(balance.meets(scene, null as unknown as State)).toBe(false);
    const look = read({ things: band.things, balances: band.balances, options: band.options });
    expect(balance.hasGoal(look)).toBe(false);
    expect(balance.meets(look, { chosen: "drum" })).toBe(false);
    expect(balance.asks?.(look)).toEqual({ key: "fewest" });
  });

  test("proves the drum the heaviest by the steps, and an open lightest untold", () => {
    expect(proofJson(prove(balance, band, "0"))).toEqual({
      key: ["option-drum"],
      asks: "parts",
      witness: {
        steps: [
          { balance: 1, heavier: "guitar", than: ["trumpet"] },
          { balance: 2, heavier: "drum", than: ["guitar"] },
        ],
      },
    });
    const open = { ...band, balances: [band.balances[0]], goal: { which: "lightest" } };
    expect(proofJson(prove(balance, open, "0"))).toEqual({
      key: "untold",
      witness: {
        weights: [
          { trumpet: 1, guitar: 2, drum: 2 },
          { trumpet: 2, guitar: 3, drum: 1 },
        ],
      },
    });
    expect(balance.meets(read(open), { chosen: "untold" })).toBe(true);
  });

  test("refuses a goal whose answer the options lack", () => {
    expect(errorsOf({ ...band, options: ["guitar", "trumpet"] })).toEqual([
      { path: "/options", message: "options that hold the goal's answer" },
    ]);
    const untold = { ...band, balances: [band.balances[0]], options: ["guitar", "trumpet"] };
    expect(errorsOf(untold)).toEqual([
      { path: "/options", message: "options that hold the goal's answer" },
    ]);
  });

  test("lays every state of the most options within its limit", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const many = {
      things: Object.fromEntries(ids.map((id) => [id, { bead: "red" }])),
      balances: [weigh("a", "b", "left")],
      options: [...ids, "same", "untold"],
      goal: { which: "heaviest" },
    };
    expect(many.options).toHaveLength(maxOptions);
    const graph = stateGraph(balance, many, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(maxOptions + 1);
    expect(maxOptions + 1).toBeLessThanOrEqual(limit);
  });
});

describe("the schema", () => {
  test("is the file kinds/balance/balance.schema.json", async () => {
    const text = `${JSON.stringify(balanceSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./balance.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(balanceSchema().$id).toBe(schemaId(version));
    expect(conventions(balanceSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(balanceSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a thing the scene lacks, balances no weights fit —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the band's balances", band, true, true],
    ["balances only to look at", { things: band.things, balances: band.balances }, true, true],
    [
      "every look of a thing and a count",
      {
        things: {
          b: { bead: "blue" },
          s: { shape: "star", color: "red" },
          n: { card: 3, dots: true },
        },
        balances: [{ left: [one("b", 9)], right: [one("s"), one("n")], tilt: "left" }],
        options: ["b", "s"],
      },
      true,
      true,
    ],
    [
      "a goal with no options",
      { things: band.things, balances: band.balances, goal: band.goal },
      false,
      false,
    ],
    ["a thing named same", { ...band, things: { ...band.things, same: pic("bus") } }, false, false],
    [
      "a picture of no set",
      { ...band, things: { ...band.things, drum: pic("dragon") } },
      false,
      false,
    ],
    ["a tilt of no pan", { ...band, balances: [weigh("drum", "guitar", "up")] }, false, false],
    [
      "a count of 21",
      { ...band, balances: [{ ...weigh("drum", "guitar", "left"), left: [one("drum", 21)] }] },
      false,
      false,
    ],
    ["an option twice", { ...band, options: ["drum", "drum"] }, false, false],
    ["a goal of the tallest", { ...band, goal: { which: "tallest" } }, false, false],
    ["a member more", { ...band, title: "x" }, false, false],
    [
      "a thing the scene lacks",
      { ...band, balances: [weigh("drum", "bell", "left")] },
      true,
      false,
    ],
    [
      "a thing twice on a pan",
      {
        ...band,
        balances: [{ ...weigh("drum", "guitar", "left"), right: [one("guitar"), one("guitar")] }],
      },
      true,
      false,
    ],
    [
      "balances that disagree",
      { ...band, balances: [weigh("drum", "guitar", "left"), weigh("drum", "guitar", "right")] },
      true,
      false,
    ],
    ["a count with moves", rabbit, true, true],
    ["moves only to try", without(rabbit, "goal"), true, true],
    ["a count with no moves", without(rabbit, "moves"), false, false],
    [
      "a count with options",
      { ...without(rabbit, "moves"), options: ["rabbit", "carrot"] },
      false,
      false,
    ],
    ["options and moves", { ...band, moves: ["off"] }, false, false],
    [
      "the heaviest with moves and no options",
      { ...without(band, "options"), moves: ["off"] },
      false,
      false,
    ],
    ["a move of no name", { ...rabbit, moves: ["fly"] }, false, false],
    ["a move twice", { ...rabbit, moves: ["off", "off"] }, false, false],
    ["two goals in one", { ...balls, goal: { odd: "heavier", which: "heaviest" } }, false, false],
    ["a count with no things asked", { ...rabbit, goal: { count: "carrot" } }, false, false],
    ["the ball apart", balls, true, true],
    ["the ball apart heavier or lighter only", { ...balls, goal: { odd: "apart" } }, false, false],
    [
      "a count of a thing the scene lacks",
      { ...rabbit, goal: { count: "onion", as: [one("rabbit")] } },
      true,
      false,
    ],
    [
      "a count whose things asked are the thing counted",
      { ...rabbit, goal: { count: "carrot", as: [one("carrot", 2)] } },
      true,
      false,
    ],
    ["a row of shapes and numbers", row, true, true],
    [
      "numbers with options",
      {
        ...band,
        balances: [{ ...weigh("drum", "guitar", "left"), right: [one("guitar"), { number: 2 }] }],
      },
      false,
      false,
    ],
    [
      "one thing to choose",
      {
        things: { drum: pic("drum") },
        balances: [weigh("drum", "drum", "level")],
        options: ["drum", "same"],
      },
      false,
      false,
    ],
    [
      "one thing and moves",
      {
        ...rowWith([one("star", 2)], [{ number: 14 }]),
        things: { star: row.things.star },
        goal: { weight: [one("star")] },
      },
      true,
      true,
    ],
    ["a number of 0", rowWith([one("star"), { number: 0 }], [{ number: 9 }]), false, false],
    ["a number of 100", rowWith([one("star")], [{ number: 100 }]), false, false],
    [
      "a thing and a number in one",
      rowWith([{ thing: "star", number: 2 }], [{ number: 9 }]),
      false,
      false,
    ],
    [
      "numbers past 99 on a pan",
      rowWith([one("star", 2)], [{ number: 50 }, { number: 50 }]),
      true,
      false,
    ],
    [
      "a number beside the things asked",
      { ...row, goal: { weight: [one("heart"), { number: 2 }] } },
      true,
      true,
    ],
    ["a number alone asked", { ...row, goal: { weight: [{ number: 2 }] } }, false, false],
    [
      "a number among the things a count asks",
      { ...rabbit, goal: { count: "carrot", as: [one("rabbit"), { number: 2 }] } },
      false,
      false,
    ],
    [
      "a number asked with options",
      {
        ...without(row, "moves"),
        balances: band.balances,
        things: band.things,
        options: ["drum", "guitar"],
        goal: { weight: [one("drum")] },
      },
      false,
      false,
    ],
    [
      "a number the rows leave open",
      rowWith([one("star"), one("heart")], [{ number: 10 }]),
      true,
      false,
    ],
    ["a number past the weights that fit", rowWith([one("star", 2)], [{ number: 7 }]), true, false],
    [
      "balls weighed unlike balls",
      { ...balls, balances: [{ left: [one("a")], right: [one("b"), one("c")], tilt: "left" }] },
      true,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(balance.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys the kind makes, and no other", () => {
    const scene = read(band);
    for (const move of balance.moves(scene, balance.start(scene)))
      expect(moveValid(move)).toBe(true);
    for (const state of [{ chosen: null }, { chosen: "untold" }, { chosen: "drum" }]) {
      expect(stateValid(state)).toBe(true);
    }
    const weighed = read(books);
    const graph = stateGraph(balance, books, "0");
    for (const node of graph.ok ? graph.graph.nodes : []) {
      expect(stateValid(node.state), JSON.stringify(node.state)).toBe(true);
      for (const move of balance.moves(weighed, node.state)) expect(moveValid(move)).toBe(true);
    }
    expect(graph.ok && graph.graph.nodes.length).toBeGreaterThan(1);
    const rows = read(row);
    const rowGraph = stateGraph(balance, row, "0");
    for (const node of rowGraph.ok ? rowGraph.graph.nodes : []) {
      expect(stateValid(node.state), JSON.stringify(node.state)).toBe(true);
      for (const move of balance.moves(rows, node.state)) expect(moveValid(move)).toBe(true);
    }
    expect(rowGraph.ok && rowGraph.graph.nodes.length).toBeGreaterThan(4);
    expect(moveValid({ off: 14, balance: 1 })).toBe(true);
    expect(moveValid({ off: 0, balance: 1 })).toBe(false);
    expect(moveValid({ off: 100, balance: 1 })).toBe(false);
    expect(stateValid({ balances: [{ left: [{ number: 0 }], right: [{ number: 1 }] }] })).toBe(
      false,
    );
    expect(keyValid(["option-drum"])).toBe(true);
    expect(keyValid("untold")).toBe(true);
    expect(keyValid([7])).toBe(true);
    expect(keyValid("unreachable")).toBe(true);
    expect(moveValid({ choose: "Drum" })).toBe(false);
    expect(moveValid({ swap: "book", balance: "!", by: 1 })).toBe(false);
    expect(moveValid({ share: 1, balance: 1 })).toBe(false);
    expect(moveValid({ off: "book", balance: 7 })).toBe(false);
    expect(stateValid({ chosen: ["drum"] })).toBe(false);
    expect(stateValid({ chosen: null, balances: [] })).toBe(false);
    expect(stateValid({ balances: [{ left: [{ thing: "book" }], right: [] }] })).toBe(false);
    for (const key of [
      [],
      ["drum"],
      ["option-drum", "option-guitar"],
      [7, 1],
      [-1],
      "same",
      -1,
      1.5,
    ] as Json[]) {
      expect(keyValid(key), JSON.stringify(key)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
