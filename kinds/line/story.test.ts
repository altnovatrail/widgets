import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { change, playedForms, queueIn } from "./change.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { Line, State } from "./line.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { changed, type Run, rowOf, runOf } from "./story.ts";

const at = { version: 0, seed: "0" };
const kid = (picture: string, name: string) => ({ picture, name });

// A queue behind a bus: Ama, Bo and Cy, an empty place for one to join, Dee and Eve in the row of options.
const busLine = {
  places: 5,
  things: {
    bus: { picture: "bus" },
    ama: kid("girl", "Ama"),
    bo: kid("boy", "Bo"),
    cy: kid("boy", "Cy"),
    dee: kid("girl", "Dee"),
    eve: kid("girl", "Eve"),
    two: { card: 2 },
  },
  holds: ["bus", "ama", "bo", "cy", null],
  box: ["dee", "ama", "two"],
};
const bus = (more: object = {}, operations: Json = { change: {} }, goal?: Json) => ({
  line: { ...busLine, ...more },
  operations,
  ...(goal === undefined ? {} : { goal: { order: goal } }),
});

// The race of ordering-race-fill-then-pass: Kit, Nur and Ezi hidden, Oz given second.
const raceLine = {
  places: 5,
  things: {
    flag: { picture: "flag" },
    oz: kid("boy", "Oz"),
    kit: kid("boy", "Kit"),
    nur: kid("girl", "Nur"),
    ezi: kid("girl", "Ezi"),
  },
  holds: ["flag", "?", "oz", "?", "?"],
  box: ["kit", "nur", "ezi"],
  clues: [
    { id: "nur-behind-oz", "just-before": ["oz", "nur"] },
    { id: "kit-not-last", name: "kit", not: [4] },
  ],
  story: [{ passes: "ezi" }],
};
const race = (goal: Json, more: object = {}) => ({
  line: { ...raceLine, ...more },
  operations: { fill: {} },
  goal: { order: goal },
});

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown): readonly SceneError[] => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const play = (scene: Scene, moves: readonly Move[]): State => {
  let state = line.start(scene);
  for (const move of moves) {
    const played = line.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};
const lineOf = (more: object = {}): Line => read(bus(more, {})).line;

describe("the queue a line lays", () => {
  test("stands from the first place with a name or a ?, its room the places to the line's end", () => {
    expect(runOf(lineOf())).toEqual({ front: 1, items: ["ama", "bo", "cy"], room: 4 });
    expect(runOf(read(race({ where: "ezi" })).line)).toEqual({
      front: 1,
      items: ["?", "oz", "?", "?"],
      room: 4,
    });
  });

  test("is none round a ring, with no name, with a gap, or with a thing behind it", () => {
    expect(runOf({ ...lineOf(), closed: true })).toBe("names on an open line, never a ring");
    expect(runOf(lineOf({ holds: ["bus", null, null, null, null] }))).toBe(
      'a queue: a name or a "?" on a place of the line',
    );
    const gap =
      'a queue of names and "?" side by side from its front, with only empty places behind it';
    expect(runOf(lineOf({ holds: ["bus", "ama", null, "cy", null] }))).toBe(gap);
    expect(runOf(lineOf({ holds: ["bus", "ama", "bo", "cy", "two"] }))).toBe(gap);
    expect(runOf(lineOf({ holds: ["bus", "ama", "ama", "cy", null] }))).toBe(
      "a name on one place of the line at most",
    );
    expect(errorsOf(bus({ holds: ["bus", "ama", "ama", "cy", null] }))).toEqual([
      { path: "/operations/change", message: "a name on one place of the line at most" },
    ]);
  });

  test("lays each place after a change: before the front as given, then the names, then nothing", () => {
    const l = lineOf();
    const run = runOf(l) as Run;
    expect(rowOf(l, run, ["cy", "dee"])).toEqual(["bus", "cy", "dee", null, null]);
  });
});

describe("a change", () => {
  const l = lineOf();
  const queue = ["ama", "bo", "cy"];
  test("moves those behind a name that leaves up a place", () => {
    expect(changed(l, queue, 4, { form: "leaves", name: "bo" })).toEqual(["ama", "cy"]);
  });
  test("puts a name that joins on the first empty place behind the queue", () => {
    expect(changed(l, queue, 4, { form: "joins", name: "dee" })).toEqual([...queue, "dee"]);
  });
  test("swaps a name that passes with the one just in front of it", () => {
    expect(changed(l, queue, 4, { form: "passes", name: "cy" })).toEqual(["ama", "cy", "bo"]);
  });
  test("names why it cannot be made", () => {
    const cases: readonly [string, string, readonly string[], number, string][] = [
      ["leaves", "dee", queue, 4, "not-in-queue"],
      ["passes", "eve", queue, 4, "not-in-queue"],
      ["passes", "ama", queue, 4, "first"],
      ["joins", "eve", queue, 4, "not-in-box"],
      ["joins", "two", queue, 4, "not-a-name"],
      ["joins", "ama", queue, 4, "in-queue"],
      ["joins", "dee", queue, 3, "full"],
    ];
    for (const [form, name, q, room, code] of cases) {
      expect(changed(l, q, room, { form: form as "leaves", name }), `${form} ${name}`).toBe(code);
    }
  });
});

describe("the story", () => {
  test("is read in the statement's order", () => {
    const l = read(bus({ story: [{ joins: "dee" }, { passes: "dee" }, { leaves: "ama" }] })).line;
    expect(l.story).toEqual([
      { form: "joins", name: "dee" },
      { form: "passes", name: "dee" },
      { form: "leaves", name: "ama" },
    ]);
  });

  test("names each change the queue cannot make at its place", () => {
    expect(errorsOf(bus({ story: [{ leaves: "dee" }] }))).toEqual([
      { path: "/line/story/0/leaves", message: "a name in the queue when the change comes" },
    ]);
    expect(errorsOf(bus({ story: [{ joins: "dee" }, { joins: "ama" }] }))).toEqual([
      { path: "/line/story/1/joins", message: "a name out of the queue when it joins" },
    ]);
    expect(
      errorsOf(bus({ box: ["dee", "eve"], story: [{ joins: "dee" }, { joins: "eve" }] })),
    ).toEqual([
      { path: "/line/story/1/joins", message: "an empty place behind the queue when a name joins" },
    ]);
    expect(errorsOf(bus({ story: [{ joins: "cy" }] }))).toEqual([
      { path: "/line/story/0/joins", message: "a name among the options, where it waits to join" },
    ]);
    expect(errorsOf(bus({ story: [{ passes: "ama" }] }))).toEqual([
      {
        path: "/line/story/0/passes",
        message: "a name behind the first when it passes: the first passes nobody",
      },
    ]);
    expect(errorsOf(bus({ story: [] }))).toEqual([
      { path: "/line/story", message: "an array of 1 to 12 items" },
    ]);
  });

  test("on a queue of ?, keeps a name that joins out of the names hidden", () => {
    const joining = {
      ...raceLine,
      places: 6,
      holds: [...raceLine.holds, null],
      things: { ...raceLine.things, pia: kid("girl", "Pia") },
      box: ["kit", "nur", "pia", "ezi"],
      story: [{ joins: "pia" }, { passes: "pia" }],
    };
    const s = read({ line: joining, operations: {}, goal: { order: { who: 4 } } });
    expect(
      proofJson(prove(line, { line: joining, operations: {}, goal: { order: { who: 4 } } }, "0")),
    ).toMatchObject({
      key: ["box-pia"],
    });
    expect(s.line.story).toHaveLength(2);
  });

  test("on a queue of ?, tells who is in it, and leaves who is first to the goal", () => {
    expect(errorsOf(race({ where: "ezi" }, { story: [{ leaves: "pia" }] }))).toEqual([
      {
        path: "/line/story/0/leaves",
        message: "a name of the queue: a thing with a name, on a place or in the row of options",
      },
    ]);
    expect(
      errorsOf(race({ where: "ezi" }, { story: [{ leaves: "ezi" }, { leaves: "ezi" }] })),
    ).toEqual([
      { path: "/line/story/1/leaves", message: "a name in the queue when the change comes" },
    ]);
    // Kit is first once the clues decide the race: the story the goal plays refuses his pass.
    expect(errorsOf(race({ where: "ezi" }, { story: [{ passes: "kit" }] }))).toEqual([
      {
        path: "/goal/order",
        message:
          "a story the queue of the clues plays: its change 1 wants a name behind the first when it passes: the first passes nobody",
      },
    ]);
  });

  test("on a queue of ?, lets a name hidden there leave and join again", () => {
    const back = { places: 6, holds: [...raceLine.holds, null] };
    const story = [{ leaves: "kit" }, { joins: "kit" }];
    expect(proofJson(prove(line, race({ where: "kit" }, { ...back, story }), "0"))).toMatchObject({
      key: 4,
      witness: {
        story: [
          ["flag", "oz", "nur", "ezi", null, null],
          ["flag", "oz", "nur", "ezi", "kit", null],
        ],
      },
    });
  });

  test("refused, leaves the clues unread, which would count the names that join otherwise", () => {
    expect(
      errorsOf(race({ where: "ezi" }, { story: [{ passes: "ezi" }, { leaves: "zed" }] })),
    ).toEqual([
      {
        path: "/line/story/1/leaves",
        message: "a name of the queue: a thing with a name, on a place or in the row of options",
      },
    ]);
  });

  test("on a queue of ?, wants one name hidden in the box for each ?", () => {
    expect(
      errorsOf(race({ where: "ezi" }, { box: ["kit", "nur"], story: [{ passes: "nur" }] })),
    ).toContainEqual({
      path: "/line/story",
      message: `one "?" on the line for each name among the options that no place holds: 3 for 2`,
    });
  });
});

describe("the operation change", () => {
  test("starts from the queue the line lays and keeps the queue it makes", () => {
    const s = read(bus());
    expect(line.start(s)).toEqual({ posts: [], queue: ["ama", "bo", "cy"] });
    expect(play(s, [{ change: { passes: "bo" } }])).toEqual({
      posts: [],
      queue: ["bo", "ama", "cy"],
    });
  });

  test("lists each name leaving, each of the box joining while a place is empty, each but the first passing", () => {
    const s = read(bus());
    expect(line.moves(s, line.start(s))).toEqual([
      { change: { leaves: "ama" } },
      { change: { leaves: "bo" } },
      { change: { leaves: "cy" } },
      { change: { joins: "dee" } },
      { change: { passes: "bo" } },
      { change: { passes: "cy" } },
    ]);
    const full = play(s, [{ change: { joins: "dee" } }]);
    expect(line.moves(s, full).some((move) => "joins" in (move.change as object))).toBe(false);
  });

  test("wants a queue with no ?", () => {
    expect(errorsOf({ line: raceLine, operations: { change: {} } })).toEqual([
      {
        path: "/operations/change",
        message: 'a queue with no "?": the changes move names the scene gives on places',
      },
    ]);
    expect(errorsOf(bus({ holds: ["bus", null, null, null, null] }))).toEqual([
      { path: "/operations/change", message: 'a queue: a name or a "?" on a place of the line' },
    ]);
    expect(errorsOf(bus({}, { change: { at: 1 } }))[0]?.path).toBe("/operations/change/at");
  });

  test("reads a queue reported from outside the kind, counting what is no name of it as none", () => {
    const l = lineOf();
    const run = runOf(l) as Run;
    expect(queueIn(l, run, { posts: [] })).toEqual(["ama", "bo", "cy"]);
    expect(queueIn(l, run, { posts: [], queue: "ama" })).toEqual(["ama", "bo", "cy"]);
    expect(queueIn(l, run, { posts: [], queue: ["cy", 7, "bus", "cy", "zed", "dee"] })).toEqual([
      "cy",
      "dee",
    ]);
    expect(queueIn(l, run, { posts: [], queue: ["ama", "bo", "cy", "dee", "eve"] })).toEqual([
      "ama",
      "bo",
      "cy",
      "dee",
    ]);
    expect(change.play(l, { ...run, forms: playedForms }, { posts: [] }, "leaves")).toEqual({
      ok: false,
      reason: "not-a-change",
    });
    expect(
      change.play(
        l,
        { ...run, forms: playedForms },
        { posts: [] },
        { leaves: "ama", joins: "dee" },
      ),
    ).toEqual({
      ok: false,
      reason: "not-a-change",
    });
  });

  // Names given behind a flag and names waiting in the box to join, a place for each: every queue
  // of some of them, in any order, is a state.
  const queueOfNames = (given: number, joining: number): Json => {
    const ids = "abcdefg".slice(0, given + joining).split("");
    return {
      line: {
        places: given + joining + 1,
        things: {
          flag: { picture: "flag" },
          ...Object.fromEntries(ids.map((id) => [id, kid("girl", id.toUpperCase())])),
        },
        holds: ["flag", ...ids.slice(0, given), ...ids.slice(given).map(() => null)],
        box: ids.slice(given),
      },
      operations: { change: {} },
    };
  };

  test("keeps a queue of six names within the kind's limits, and passes them with seven", () => {
    // The course's queues hold four names and one or two that join.
    const six = stateGraph(line, queueOfNames(4, 2), "0");
    expect(six.ok && six.graph.nodes.length).toBe(1957);
    expect(stateGraph(line, queueOfNames(5, 2), "0")).toMatchObject({
      ok: false,
      undecided: "limit",
      passes: "states",
    });
  });
});

describe("the goal of a queue that changes", () => {
  test("names what it cannot ask once the story is played", () => {
    expect(errorsOf(bus({ story: [{ leaves: "cy" }] }, {}, { who: 3 }))).toEqual([
      { path: "/goal/order/who", message: "a place the queue holds once its story is played" },
    ]);
    expect(errorsOf(bus({ story: [{ leaves: "cy" }] }, {}, { where: "cy" }))).toEqual([
      { path: "/goal/order/where", message: "a name the queue holds once its story is played" },
    ]);
    expect(errorsOf(bus({ story: [{ leaves: "cy" }] }, {}, { who: 2 }))).toEqual([
      {
        path: "/goal/order",
        message: "the row of options, holding the name the story puts on the place",
      },
    ]);
    expect(errorsOf(bus({ story: [{ leaves: "cy" }] }, {}, { who: 9 }))).toEqual([
      { path: "/goal/order/who", message: "a place of the line" },
    ]);
    expect(errorsOf(bus({ story: [{ leaves: "cy" }] }, {}, { where: 2 }))).toEqual([
      { path: "/goal/order/where", message: "a name of the queue" },
    ]);
  });

  test("wants clues that decide the whole queue before its story", () => {
    const open = [{ id: "nur-behind-oz", "just-before": ["oz", "nur"] }];
    expect(errorsOf(race({ where: "ezi" }, { clues: open }))).toEqual([
      {
        path: "/goal/order",
        message: "clues that decide the whole queue before its story is played",
      },
    ]);
    const none = [...raceLine.clues, { id: "kit-last", name: "kit", at: [4] }];
    expect(errorsOf(race({ where: "ezi" }, { clues: none }))).toEqual([
      { path: "/goal/order", message: "clues that some queue fits" },
    ]);
  });

  test("asks of the queue the story makes of the one the clues decide", () => {
    expect(
      proofJson(prove(line, race({ who: 3 }, { box: ["kit", "nur", "ezi"] }), "0")),
    ).toMatchObject({
      key: ["box-ezi"],
      witness: { story: [["flag", "kit", "oz", "ezi", "nur"]] },
    });
  });

  test("is met by the queue the learner changed where it is the story's, whatever is chosen", () => {
    const s = read(
      bus(
        { box: ["dee", "ama", "bo"], story: [{ leaves: "ama" }] },
        { change: {}, choose: {} },
        { who: 1 },
      ),
    );
    expect(line.meets(s, play(s, [{ change: { leaves: "ama" } }]))).toBe(true);
    // A queue the learner changed otherwise is wrong, though the box's choice be right.
    expect(line.meets(s, play(s, [{ change: { passes: "cy" } }, { choose: "bo" }]))).toBe(false);
    // With the queue as the line lays it, the choice answers.
    expect(line.meets(s, play(s, [{ choose: "bo" }]))).toBe(true);
    expect(line.meets(s, play(s, [{ choose: "ama" }]))).toBe(false);
  });

  test("reads no queue of a state where a ? hides a name: the names put there speak", () => {
    const s = read(race({ where: "ezi" }));
    const filled = { 1: "kit", 3: "nur", 4: "ezi" };
    expect(line.meets(s, { posts: [], filled, queue: [] })).toBe(true);
  });
});

describe("the schema of a story", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });
  const moveValid = ajv.compile({ $ref: `${schemaId(registry.version)}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schemaId(registry.version)}#/$defs/state` });

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some the
  // schema takes — a story the queue cannot play, a queue with a gap —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["a story", bus({ story: [{ leaves: "ama" }, { joins: "dee" }] }), true, true],
    ["a change of two forms", bus({ story: [{ leaves: "ama", joins: "dee" }] }), false, false],
    ["a change of no form", bus({ story: [{ goes: "ama" }] }), false, false],
    ["a story on a ring", bus({ story: [{ leaves: "ama" }], closed: true }), false, false],
    ["the first passing", bus({ story: [{ passes: "ama" }] }), true, false],
    ["a queue with a gap", bus({ holds: ["bus", "ama", null, "cy", null] }), true, false],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  test("declares a change as a move and the queue as a member of the state", () => {
    expect(moveValid({ change: { passes: "cy" } })).toBe(true);
    expect(moveValid({ change: { passes: "cy", leaves: "bo" } })).toBe(false);
    expect(stateValid({ posts: [], queue: ["ama", "bo"] })).toBe(true);
    expect(stateValid({ posts: [], queue: ["ama", "ama"] })).toBe(false);
  });
});
