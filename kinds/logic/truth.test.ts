// The tellers of a scene of logic: what each term of a sentence says, by the values the core of
// constraints is given; the cases of the table by the rule, and what a case tried gives and breaks;
// the answer of each goal; the moves and the state; and what the reading and the schema refuse.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { type Constraint, constraintsLimit, solve } from "../../cores/constraints.ts";
import type { Json } from "../../cores/kind.ts";
import { stateGraph } from "../../cores/search.ts";
import { caseIn, casesTried, problemOf, tryCase, worldsOf } from "./cases.ts";
import { limit, logic } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { logicSchema, schemaId, version } from "./schema.ts";
import { casesOf, type Truth } from "./truth.ts";

type Members = Record<string, unknown>;

const teller = (id: string, says: unknown, more: Members = {}) => ({
  id,
  label: id.toUpperCase(),
  text: "What it says.",
  says,
  ...more,
});

// Three chests, one with the medal, exactly one sign true: the medal is in B.
const chests = {
  look: "chests",
  tellers: [
    teller("a", { prize: "here" }),
    teller("b", { prize: "not-here" }),
    teller("c", { prize: "not-in", at: "a" }),
  ],
  prize: { picture: "medal" },
  rule: { is: "one-true", text: "Exactly one sign is true." },
};
// Three children: Kai calls Lia a knight, Lia calls Mo a liar, Mo says that no one is a knight.
const kids = {
  look: "people",
  tellers: [
    teller("kai", { is: "knight", of: "lia" }),
    teller("lia", { is: "liar", of: "mo" }),
    teller("mo", { knights: 0 }),
  ],
  rule: { is: "knights-liars", text: "A knight tells the truth, a liar lies." },
};
const scene = (truth: unknown, more: Members = {}) => ({ truth, box: ["a", "b", "c"], ...more });
const kidsScene = (more: Members = {}, truth: Members = {}) => ({
  truth: { ...kids, ...truth },
  box: ["kai", "lia", "mo"],
  ...more,
});

const read = (input: unknown): Scene => {
  const r = logic.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const truthOf = (truth: unknown, box: readonly string[]): Truth =>
  read({ truth, box }).truth as Truth;
const errorsOf = (input: unknown) => {
  const r = logic.read(input);
  return r.ok ? [] : r.errors;
};
const pathsOf = (input: unknown) => errorsOf(input).map((e) => e.path);

const at = { version: 0, seed: "0" };
const play = (s: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((before, move) => {
    const played = logic.play(s, before, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

describe("what a sentence says", () => {
  // The rows of the second of four tellers, the prize then whether its sentence is true.
  const places = (says: unknown): number[] => {
    const plain = { prize: "not-in", at: "d" };
    const truth = truthOf(
      {
        ...chests,
        tellers: [teller("a", plain), teller("b", says), teller("c", plain), teller("d", plain)],
        rule: { is: "knights-liars", text: "Each is one or the other." },
      },
      ["a"],
    );
    const { rows } = problemOf(truth).constraints[1] as Extract<Constraint, { kind: "together" }>;
    expect(rows).toHaveLength(4);
    return rows.flatMap(([place, is]) => (is === 1 ? [place as number] : []));
  };

  test("of the prize is true in the places its term names, from the teller itself", () => {
    expect(places({ prize: "here" })).toEqual([1]);
    expect(places({ prize: "not-here" })).toEqual([0, 2, 3]);
    expect(places({ prize: "left" })).toEqual([0]);
    expect(places({ prize: "right" })).toEqual([2, 3]);
    expect(places({ prize: "next" })).toEqual([0, 2]);
    expect(places({ prize: "in", at: "d" })).toEqual([3]);
    expect(places({ prize: "not-in", at: "d" })).toEqual([0, 1, 2]);
  });

  // The rows of the middle of three, each the liars, 0, and the knights, 1, it is true or false with.
  const worlds = (says: unknown): string[] => {
    // The two beside it say what is so whatever they are, so that some world fits.
    const loose = (id: string) => teller(id, { is: "knight", of: id });
    const truth = truthOf({ ...kids, tellers: [loose("a"), teller("b", says), loose("c")] }, ["a"]);
    const { rows } = problemOf(truth).constraints[1] as Extract<Constraint, { kind: "together" }>;
    return rows.map((row) => row.join(""));
  };

  test("of the tellers is true with those it describes, and its own is one of them", () => {
    expect(worlds({ is: "knight", of: "a" })).toEqual(["00", "11"]);
    expect(worlds({ is: "liar", of: "c" })).toEqual(["01", "10"]);
    expect(worlds({ is: "knight", of: "b" })).toEqual(["0", "1"]);
    expect(worlds({ neighbours: "liars" })).toEqual(["001", "010", "100", "101"]);
    expect(worlds({ neighbours: "knights" })).toEqual(["000", "001", "100", "111"]);
    expect(worlds({ neighbours: "a-liar" })).toEqual(["010", "011", "101", "110"]);
    expect(worlds({ neighbours: "a-knight" })).toEqual(["000", "011", "110", "111"]);
    expect(worlds({ neighbours: "mixed" })).toEqual(["000", "011", "101", "110"]);
    expect(worlds({ knights: 3 })).toEqual(["000", "001", "100", "101", "111"]);
  });

  test("denies itself in no world: I am a liar", () => {
    const tellers = [teller("a", { is: "liar", of: "a" }), teller("b", { knights: 1 })];
    expect(errorsOf({ truth: { ...kids, tellers }, box: ["a"] })).toEqual([
      { path: "/truth/tellers", message: "sentences that some case and the rule fit" },
    ]);
  });
});

describe("the cases of the table", () => {
  const ids = (truth: Truth) => casesOf(truth).map((c) => c.id);

  test("put the prize in each teller, or make each the one the rule counts, or try one both ways", () => {
    expect(ids(truthOf(chests, ["a"]))).toEqual(["in-a", "in-b", "in-c"]);
    expect(ids(truthOf(kids, ["mo"]))).toEqual(["true-kai", "false-kai"]);
    expect(ids(truthOf({ ...kids, try: "mo" }, ["mo"]))).toEqual(["true-mo", "false-mo"]);
    const about = (of: string) => ({ is: "liar", of });
    const one = (rule: string) => ({
      look: "boxes",
      tellers: [teller("a", about("b")), teller("b", about("a"))],
      rule: { is: rule, text: "Exactly one." },
    });
    expect(ids(truthOf(one("one-true"), ["a"]))).toEqual(["true-a", "true-b"]);
    expect(ids(truthOf(one("one-false"), ["a"]))).toEqual(["false-a", "false-b"]);
  });

  test("give each sentence as true or false, and name the rule where its count is another", () => {
    expect(casesTried(truthOf(chests, ["a"])).map((t) => [t.truths, t.breaks])).toEqual([
      [[true, true, false], { rule: true }],
      [[false, false, true], null],
      [[false, true, true], { rule: true }],
    ]);
  });

  test("follow each sentence from the one tried, and name the first that cannot be", () => {
    expect(casesTried(truthOf(kids, ["mo"])).map((t) => [t.truths, t.breaks])).toEqual([
      [[true, true, false], null],
      [[false, false, true], { teller: "mo" }],
    ]);
  });

  test("leave open what a case does not tell", () => {
    const loose = {
      ...kids,
      tellers: [teller("a", { is: "knight", of: "a" }), teller("b", { is: "knight", of: "b" })],
    };
    const truth = truthOf(loose, ["a"]);
    expect(casesTried(truth).map((t) => t.truths)).toEqual([
      [true, null],
      [false, null],
    ]);
    expect(worldsOf(truth)).toHaveLength(4);
  });

  test("make the others the other way where the rule counts one", () => {
    const three = {
      look: "people",
      tellers: [
        teller("ash", { is: "liar", of: "bea" }),
        teller("bea", { is: "liar", of: "cai" }),
        teller("cai", { is: "knight", of: "ash" }),
      ],
      rule: { is: "one-true", text: "One of them tells the truth." },
    };
    const truth = truthOf(three, ["bea"]);
    expect(casesTried(truth).map((t) => [t.truths.indexOf(true), t.breaks])).toEqual([
      [0, { teller: "bea" }],
      [1, null],
      [2, { teller: "ash" }],
    ]);
  });
});

describe("the goal", () => {
  const key = (input: unknown) => {
    const s = read(input);
    const ask = logic.asks?.(s);
    if (ask?.key === "parts") return ask.parts;
    return ask?.key === "value" ? ask.value : ask?.key;
  };
  const sets = [{ id: "both", of: ["lia", "kai"], words: "Kai and Lia" }];

  test("asks where the prize is", () => {
    expect(key(scene(chests, { goal: { where: "prize" } }))).toEqual(["box-b"]);
  });

  test("asks which are of a sort: one, a set of them in any order, or none", () => {
    expect(key(kidsScene({ goal: { which: "liars" } }))).toEqual(["box-mo"]);
    expect(key(kidsScene({ goal: { which: "knights" }, box: ["both", "mo"] }, { sets }))).toEqual([
      "box-both",
    ]);
    // Every sign false: no knight is among them.
    const none = {
      truth: {
        ...chests,
        tellers: [teller("a", { prize: "here" }), teller("b", { prize: "in", at: "a" })],
        rule: { is: "all-false", text: "Every sign is false." },
      },
      box: ["a", "b", "none"],
      words: { none: "None of them" },
      goal: { which: "knights" },
    };
    expect(key(none)).toEqual(["box-none"]);
    expect(key({ ...none, box: ["0", "1", "2"], words: {}, goal: { "how-many": "knights" } })).toBe(
      0,
    );
  });

  test("asks how many are of a sort, a card the answer", () => {
    expect(key(kidsScene({ goal: { "how-many": "knights" }, box: ["0", "1", "2", "3"] }))).toBe(2);
    expect(key(kidsScene({ goal: { "how-many": "liars" }, box: ["0", "1"] }))).toBe(1);
  });

  test("cannot be told where two worlds answer apart, and the witness holds them", () => {
    const open = {
      ...chests,
      tellers: [teller("a", { prize: "here" }), teller("b", { prize: "here" })],
    };
    const s = read({
      truth: open,
      box: ["a", "b", "untold"],
      words: { untold: "It cannot be told" },
      goal: { where: "prize" },
    });
    expect(logic.asks?.(s)).toMatchObject({
      key: "untold",
      witness: {
        cases: [
          { case: "in-a", truths: { a: true, b: false }, breaks: null },
          { case: "in-b", truths: { a: false, b: true }, breaks: null },
        ],
        worlds: [
          { prize: "a", liars: ["b"] },
          { prize: "b", liars: ["a"] },
        ],
      },
    });
    expect(logic.meets(s, { chosen: "untold" })).toBe(true);
    expect(logic.meets(s, { chosen: "a" })).toBe(false);
  });

  test("is refused where the box lacks the answer, a set no option names among them", () => {
    const lacks = {
      path: "/box",
      message: "the row of options, holding the answer the sentences give",
    };
    expect(errorsOf(scene(chests, { box: ["a", "c"], goal: { where: "prize" } }))).toEqual([lacks]);
    expect(errorsOf(kidsScene({ goal: { which: "knights" } }))).toEqual([lacks]);
  });
});

describe("a case supposed", () => {
  const more = { operations: { suppose: {} }, goal: { where: "prize" }, table: true };
  const s = read(scene(chests, more));

  test("is kept beside the choice, meets no goal, and the next takes its place", () => {
    const start = logic.start(s);
    expect(start).toEqual({ chosen: null, supposed: null });
    const supposed = play(s, start, { suppose: { case: "in-b" } });
    expect(supposed).toEqual({ chosen: null, supposed: { case: "in-b" } });
    expect(logic.meets(s, supposed)).toBe(false);
    const chosen = play(s, supposed, { choose: "b" }, { suppose: { case: "in-c" } });
    expect(chosen).toEqual({ chosen: "b", supposed: { case: "in-c" } });
    expect(logic.meets(s, chosen)).toBe(true);
  });

  test("adds no state to the graph, which reads it as none", () => {
    const start = logic.start(s);
    const supposed = play(s, start, { suppose: { case: "in-b" } });
    expect(logic.graphState?.(s, supposed)).toEqual(start);
    expect(logic.graphState?.(s, start)).toBe(start);
    const graph = stateGraph(logic, scene(chests, more), "0");
    // The start, and each of the three options chosen.
    expect(graph.ok && graph.graph.nodes.length).toBe(4);
    expect(limit).toBeGreaterThan(4);
  });

  test("of four tellers with a prize is searched whole at a thousandth of the core's work", () => {
    const loose = ["a", "b", "c", "d"].map((id) => teller(id, { is: "knight", of: id }));
    const truth = truthOf(
      {
        ...chests,
        tellers: loose,
        rule: { is: "knights-liars", text: "Each is one or the other." },
      },
      ["a"],
    );
    const solved = solve(problemOf(truth), constraintsLimit, true);
    // The prize in each of the four, and each sentence true or false.
    expect("solutions" in solved && solved.solutions.length).toBe(4 * 2 ** 4);
    expect(solved.work).toBeLessThan(constraintsLimit / 1000);
  });

  test("counts as none where a state from outside holds no case of the scene", () => {
    for (const supposed of [{ case: "in-d" }, { case: 1 }, { pairs: { a: "b" } }, "in-a", null]) {
      expect(caseIn(s, { chosen: null, supposed })).toBeNull();
    }
    expect(caseIn(read(scene(chests)), { chosen: null, supposed: { case: "in-a" } })).toBeNull();
    expect(caseIn(s, null)).toBeNull();
  });
});

test("the parts of a table of cases are the rule, the tellers and the cells row by row", () => {
  const ids = parts(read(kidsScene({ table: true }))).map((p) => p.id);
  expect(ids.slice(0, 7)).toEqual([
    ...["rule", "teller:kai", "says:kai", "teller:lia", "says:lia", "teller:mo", "says:mo"],
  ]);
  expect(ids.slice(7, 14)).toEqual([
    ...["head:true-kai", "head:false-kai", "row:true-kai", "row:false-kai"],
    ...["col:kai", "col:lia", "col:mo"],
  ]);
  expect(ids.slice(14, 16)).toEqual(["cell:true-kai:kai", "cell:true-kai:lia"]);
});

test("the parts of tellers with squares for the marks are each its teller's, after the sentence", () => {
  const ids = parts(read(kidsScene({}, { marks: true }))).map((p) => p.id);
  expect(ids.slice(0, 7)).toEqual([
    ...["rule", "teller:kai", "says:kai", "mark:kai", "teller:lia", "says:lia", "mark:lia"],
  ]);
});

describe("the reading", () => {
  const over = (more: Members) => scene({ ...chests, ...more });
  const saying = (says: unknown) =>
    over({ tellers: [teller("a", says), ...chests.tellers.slice(1)] });
  const picture = { ...teller("a", { prize: "here" }), picture: "girl" };

  // A scene, whether the schema takes it, and the paths the kind refuses, none where it reads it.
  const samples: readonly (readonly [string, unknown, boolean, readonly string[]])[] = [
    ["the chests", over({}), true, []],
    ["the children", kidsScene(), true, []],
    ["no teller's rule", over({ rule: undefined }), false, ["/truth"]],
    ["a rule of no kind", over({ rule: { is: "two-true", text: "T" } }), false, ["/truth/rule/is"]],
    [
      "a rule too long",
      over({ rule: { is: "one-true", text: "x".repeat(121) } }),
      false,
      ["/truth/rule/text"],
    ],
    ["a look of no figure", over({ look: "jars" }), false, ["/truth/look"]],
    ["one teller", over({ tellers: [chests.tellers[0]] }), false, ["/truth/tellers"]],
    [
      "six tellers",
      over({ tellers: ["a", "b", "c", "d", "e", "f"].map((id) => teller(id, { prize: "here" })) }),
      false,
      ["/truth/tellers"],
    ],
    [
      "a teller of a word's ID",
      over({ tellers: [teller("none", { prize: "here" }), ...chests.tellers] }),
      false,
      ["/truth/tellers/0/id"],
    ],
    [
      "an ID twice",
      over({ tellers: [chests.tellers[0], ...chests.tellers] }),
      true,
      ["/truth/tellers/1/id"],
    ],
    [
      "a sentence too long",
      over({
        tellers: [{ ...teller("a", { prize: "here" }), text: "x".repeat(81) }, chests.tellers[1]],
      }),
      false,
      ["/truth/tellers/0/text"],
    ],
    [
      "a chest's picture",
      over({ tellers: [picture, ...chests.tellers.slice(1)] }),
      true,
      ["/truth/tellers/0/picture"],
    ],
    ["a term of nothing", saying({}), false, ["/truth/tellers/0/says"]],
    ["two terms", saying({ liars: 1, knights: 1 }), false, ["/truth/tellers/0/says"]],
    ["a place of no term", saying({ prize: "above" }), false, ["/truth/tellers/0/says/prize"]],
    ["in with no teller", saying({ prize: "in" }), false, ["/truth/tellers/0/says"]],
    ["in no teller there", saying({ prize: "in", at: "z" }), true, ["/truth/tellers/0/says/at"]],
    [
      "a teller that is no one",
      saying({ is: "liar", of: "z" }),
      true,
      ["/truth/tellers/0/says/of"],
    ],
    ["a spy", saying({ is: "spy", of: "b" }), false, ["/truth/tellers/0/says/is"]],
    [
      "neighbours of no term",
      saying({ neighbours: "all" }),
      false,
      ["/truth/tellers/0/says/neighbours"],
    ],
    ["more liars than tellers", saying({ liars: 4 }), true, ["/truth/tellers/0/says/liars"]],
    [
      "the prize of a scene with none",
      kidsScene({}, { tellers: [teller("kai", { prize: "here" }), ...kids.tellers.slice(1)] }),
      true,
      ["/truth/tellers/0/says"],
    ],
    [
      "every sentence false with no prize",
      kidsScene({}, { rule: { is: "all-false", text: "All lie." } }),
      true,
      ["/truth/prize"],
    ],
    [
      "a prize of no picture",
      over({ prize: { picture: "dragon" } }),
      false,
      ["/truth/prize/picture"],
    ],
    ["a case to try beside a prize", over({ try: "a" }), true, ["/truth/try"]],
    ["no one to try", kidsScene({}, { try: "z" }), true, ["/truth/try"]],
    [
      "sets of one teller, of a stranger, and of another's ID",
      over({
        sets: [
          { id: "one", of: ["a"], words: "A" },
          { id: "far", of: ["a", "z"], words: "A and Z" },
          { id: "a", of: ["a", "b"], words: "A and B" },
        ],
      }),
      false,
      ["/truth/sets/0/of", "/truth/sets/1/of", "/truth/sets/2/id"],
    ],
    [
      "one set twice",
      over({
        sets: [
          { id: "one", of: ["a", "b"], words: "A and B" },
          { id: "two", of: ["b", "a"], words: "B and A" },
        ],
      }),
      true,
      ["/truth/sets/1/of"],
    ],
    ["tellers beside names", { ...scene(chests), who: [] }, false, ["/who"]],
    [
      "a slot to fill",
      scene(chests, { operations: { fill: { into: "who" } } }),
      false,
      ["/operations/fill"],
    ],
    [
      "a goal of a match",
      scene(chests, { goal: { match: { whose: "a" } } }),
      false,
      ["/goal/match"],
    ],
    ["two goals", scene(chests, { goal: { where: "prize", which: "liars" } }), false, ["/goal"]],
    ["a goal of no sort", scene(chests, { goal: { which: "spies" } }), false, ["/goal/which"]],
    ["where nothing is", kidsScene({ goal: { where: "prize" } }), true, ["/goal/where"]],
    ["where the king is", scene(chests, { goal: { where: "king" } }), false, ["/goal/where"]],
    ["tellers and cards in a box", scene(chests, { box: ["a", "1"] }), true, ["/box"]],
    ["a box of a stranger", scene(chests, { box: ["a", "z"] }), true, ["/box/1"]],
    ["a table of yes", scene(chests, { table: "yes" }), false, ["/table"]],
    ["squares for the marks", over({ marks: true }), true, []],
    ["squares of no", over({ marks: false }), false, ["/truth/marks"]],
    [
      "squares beside the table, whose cells take the marks",
      kidsScene({ table: true }, { marks: true }),
      true,
      ["/truth/marks"],
    ],
    [
      "suppose beside a goal",
      scene(chests, { operations: { suppose: {} }, goal: { where: "prize" } }),
      true,
      [],
    ],
    ["no tellers at all", { truth: null, box: ["a"] }, false, ["/truth"]],
  ];

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(logicSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });

  test.each(samples)("%s", (_, input, schema, refused) => {
    const json = JSON.parse(JSON.stringify(input)) as unknown;
    expect(sceneValid(json), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(pathsOf(json)).toEqual(refused);
  });

  test("a card of nought is a count's alone, never a place's", () => {
    const row = JSON.parse(
      readFileSync(new URL("./vectors/logic-lesson-fork-answer.json", import.meta.url), "utf8"),
    ).scene as Members;
    const nought = { ...row, box: ["0", "1"], goal: { match: { "place-of": "mae" } } };
    expect(sceneValid(nought)).toBe(false);
    expect(pathsOf(nought)).toContain("/box/0");
  });

  test("the schema takes a case as a move and a state, and no other", () => {
    const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
    const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
    const takes: readonly (readonly [Json, boolean])[] = [
      [{ case: "in-a" }, true],
      [{ case: "false-kai" }, true],
      [{ case: "a" }, false],
      [{ case: "in-a", pairs: { a: "b" } }, false],
    ];
    for (const [supposed, valid] of takes) {
      expect(moveValid({ suppose: supposed }), JSON.stringify(supposed)).toBe(valid);
      expect(stateValid({ chosen: null, supposed }), JSON.stringify(supposed)).toBe(valid);
    }
  });
});

test("a case is tried alike by itself and among the others", () => {
  const truth = truthOf(chests, ["a"]);
  for (const tried of casesTried(truth)) expect(tryCase(truth, tried.case)).toEqual(tried);
});
