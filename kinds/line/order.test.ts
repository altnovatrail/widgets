import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { GIVEN, ONE_EACH } from "./clues.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { queueOf } from "./queue.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { maxName } from "./things.ts";

const at = { version: 0, seed: "0" };
const kid = (picture: string, name: string) => ({ picture, name });

// The task ordering-drum-not-first: a drum at the front, Max and Ida hidden, Tam and Liv given.
const drumLine = {
  places: 5,
  things: {
    drum: { picture: "drum" },
    tam: kid("boy", "Tam"),
    liv: kid("girl", "Liv"),
    max: kid("boy", "Max"),
    ida: kid("girl", "Ida"),
    seven: { card: 2 },
  },
  holds: ["drum", "?", "?", "tam", "liv"],
  box: ["max", "ida", "tam", "liv", "seven"],
  clues: [{ id: "max-not-first", name: "max", not: [1] }],
};
const drum = (goal: Json, operations: Json = { fill: {}, choose: {} }) => ({
  line: drumLine,
  operations,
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
const fill = (place: number, thing: string): Move => ({ fill: { at: place, thing } });

describe("a name", () => {
  test("is read with its picture, in the module's language", () => {
    const l = read({ line: { places: 2, things: { eva: kid("girl", "Ева") } }, operations: {} });
    expect(l.line.things.get("eva")).toEqual({ picture: "girl", name: "Ева" });
  });

  test("is a text of 1 to its most characters", () => {
    const named = (name: unknown) => ({
      line: { places: 2, things: { a: { picture: "girl", name } } },
      operations: {},
    });
    expect(errorsOf(named("Э".repeat(maxName)))).toEqual([]);
    for (const name of ["", "  ", "a".repeat(maxName + 1), 7]) {
      expect(errorsOf(named(name))).toEqual([
        {
          path: "/line/things/a/name",
          message: `a name of 1 to ${maxName} characters, not only spaces`,
        },
      ]);
    }
  });
});

describe("the queue of a line", () => {
  test("has the names given in place order, then those hidden in the box's", () => {
    const queue = queueOf(read(drum({ who: 2 })).line, []);
    if (typeof queue === "string") throw new Error(queue);
    expect(queue.names).toEqual(["tam", "liv", "max", "ida"]);
    expect(queue.given).toEqual([3, 4]);
    expect(queue.asked).toEqual([1, 2]);
    expect(queue.places).toEqual([1, 2, 3, 4]);
    expect(queue.problem.domains).toEqual([
      [1, 2, 3, 4],
      [1, 2, 3, 4],
      [1, 2],
      [1, 2],
    ]);
    // Each name given, then two names never on one place, a constraint for each pair.
    expect(queue.clues).toEqual([GIVEN, GIVEN, ...Array.from({ length: 6 }, () => ONE_EACH)]);
  });

  test("is no queue with a name on two places, none hidden, or not one hidden for each ?", () => {
    const frame = (holds: unknown[], box: string[]) =>
      read({
        line: { places: 3, things: { a: kid("girl", "A"), b: kid("boy", "B") }, holds, box },
        operations: {},
      }).line;
    expect(queueOf(frame(["a", "a", "?"], ["b"]), [])).toBe(
      "a name on one place of the line at most",
    );
    expect(queueOf(frame(["a", "?", "?"], ["a"]), [])).toBe(
      'a name hidden in the row of options, which a "?" of the line stands for',
    );
    expect(queueOf(frame(["?", "?", "?"], ["a", "b"]), [])).toBe(
      'one "?" on the line for each name among the options that no place holds: 3 for 2',
    );
  });
});

describe("the clues", () => {
  test("are read in the scene's order, a place's list ascending", () => {
    const l = read({
      line: {
        ...drumLine,
        clues: [
          { id: "a", name: "max", at: [2, 1] },
          { id: "b", before: ["ida", "max"] },
          { id: "c", "just-before": ["max", "tam"] },
        ],
      },
      operations: {},
    }).line;
    expect(l.clues).toEqual([
      { id: "a", form: "at", name: "max", places: [1, 2] },
      { id: "b", form: "before", front: "ida", back: "max" },
      { id: "c", form: "just-before", front: "max", back: "tam" },
    ]);
  });

  test("name what is wrong with them", () => {
    const clues = (value: unknown, more: object = {}) =>
      errorsOf({ line: { ...drumLine, clues: value, ...more }, operations: {} });
    expect(clues([])).toEqual([{ path: "/line/clues", message: "an array of 1 to 12 items" }]);
    expect(clues([{ id: "a", name: "max", at: [] }])).toEqual([
      { path: "/line/clues/0/at", message: "an array of 1 to 5 items" },
    ]);
    expect(clues([{ id: "a", name: "max", not: [1, 1] }])).toEqual([
      { path: "/line/clues/0/not/1", message: "a place named twice" },
    ]);
    expect(clues([{ id: "Abc", name: "max", at: [1] }])).toEqual([
      { path: "/line/clues/0/id", message: "an ID in kebab-case" },
    ]);
    expect(clues([{ id: `a${"-b".repeat(12)}`, name: "max", at: [1] }])).toEqual([
      { path: "/line/clues/0/id", message: "an ID of at most 24 characters" },
    ]);
    expect(clues([{ id: ONE_EACH, before: ["max", "drum"] }])).toEqual([
      { path: "/line/clues/0/id", message: "an ID other than given and one-each" },
      {
        path: "/line/clues/0/before/1",
        message: "a name of the queue: a thing with a name, on a place or in the row of options",
      },
    ]);
    expect(clues([{ id: "a", before: ["max"] }])).toEqual([
      { path: "/line/clues/0/before", message: "an array of exactly 2 items" },
    ]);
    expect(clues([{ id: "a", at: [1] }])).toEqual([
      { path: "/line/clues/0", message: 'the member "name" is missing' },
    ]);
    const open = drumLine.holds.map((held, i) => (i === 0 ? null : held));
    expect(clues([{ id: "a", name: "max", at: [1] }], { closed: true, holds: open })).toEqual([
      {
        path: "/line/clues",
        message:
          'one "?" or empty place of the ring for each name among the options that no place holds: 3 for 2',
      },
    ]);
    expect(clues([{ id: "a", before: ["max", "ida"] }], { closed: true })).toEqual([
      {
        path: "/line/clues/0/before",
        message: "a clue of an open line: round a ring no name stands in front of another",
      },
    ]);
    expect(clues([{ id: "a", name: "max", at: [1] }], { box: ["max"] })).toEqual([
      {
        path: "/line/clues",
        message: 'one "?" on the line for each name among the options that no place holds: 2 for 1',
      },
    ]);
  });
});

describe("the goal of a queue", () => {
  test("asks who stands on a place, or where a name stands", () => {
    expect(proofJson(prove(line, drum({ who: 2 }), "0"))).toMatchObject({
      key: ["box-max"],
      asks: "parts",
    });
    expect(proofJson(prove(line, drum({ where: "ida" }), "0"))).toMatchObject({
      key: 1,
      asks: "value",
    });
    expect(proofJson(prove(line, drum({ who: 4 }), "0"))).toMatchObject({
      key: ["box-liv"],
      asks: "parts",
    });
  });

  test("names what it cannot ask", () => {
    expect(errorsOf(drum({}))).toEqual([
      {
        path: "/goal/order",
        message: 'what the goal asks: "who" on a place, or "where" a name is',
      },
    ]);
    expect(errorsOf(drum({ who: 0 }))).toEqual([
      {
        path: "/goal/order/who",
        message: 'a place of the queue: a "?" or the place of a name given',
      },
    ]);
    expect(errorsOf(drum({ who: 9 }))).toEqual([
      {
        path: "/goal/order/who",
        message: 'a place of the queue: a "?" or the place of a name given',
      },
    ]);
    expect(errorsOf(drum({ where: "drum" }))).toEqual([
      { path: "/goal/order/where", message: "a name of the queue" },
    ]);
    const clued = (clues: Json, more: object = {}) => ({
      ...drum({ who: 1 }),
      line: { ...drumLine, clues, ...more },
    });
    expect(errorsOf(clued([{ id: "a", name: "max", at: [3] }]))).toEqual([
      { path: "/goal/order", message: "clues that some queue fits" },
    ]);
    expect(errorsOf(clued(null, { clues: undefined, holds: undefined }))).toEqual([
      {
        path: "/goal/order",
        message: 'one "?" on the line for each name among the options that no place holds: 0 for 4',
      },
    ]);
  });

  test("is met by the names put on the ?, every clue met, whatever the box has chosen", () => {
    const scene = read(drum({ who: 2 }));
    const meets = (moves: readonly Move[]) => line.meets(scene, play(scene, moves));
    expect(meets([fill(1, "ida"), fill(2, "max")])).toBe(true);
    expect(meets([fill(1, "ida"), fill(2, "max"), { choose: "liv" }])).toBe(true);
    expect(meets([fill(1, "max"), fill(2, "ida")])).toBe(false);
    expect(meets([fill(1, "ida")])).toBe(false);
    expect(meets([fill(1, "ida"), { choose: "max" }])).toBe(false);
    expect(meets([fill(1, "tam"), fill(2, "max")])).toBe(false);
    expect(meets([fill(1, "max"), fill(2, "max")])).toBe(false);
  });

  test("is met, with no name put on a ?, by the answer chosen: a name, or a card of a place", () => {
    const who = read(drum({ who: 2 }));
    expect(line.meets(who, play(who, [{ choose: "max" }]))).toBe(true);
    expect(line.meets(who, play(who, [{ choose: "ida" }]))).toBe(false);
    expect(line.meets(who, line.start(who))).toBe(false);
    const where = read(drum({ where: "max" }));
    expect(line.meets(where, play(where, [{ choose: "seven" }]))).toBe(true);
    expect(line.meets(where, play(where, [{ choose: "max" }]))).toBe(false);
  });

  test("is met where a queue it cannot tell has the option chosen, and by nothing else", () => {
    const untold = { words: "It cannot be told" };
    const open = {
      line: {
        ...drumLine,
        things: { ...drumLine.things, untold },
        box: [...drumLine.box, "untold"],
        clues: undefined,
      },
      operations: { fill: {}, choose: {} },
      goal: { order: { who: 1 } },
    };
    const scene = read(open);
    expect(proofJson(prove(line, open, "0"))).toEqual({
      key: "untold",
      witness: {
        rows: [
          ["drum", "max", "ida", "tam", "liv"],
          ["drum", "ida", "max", "tam", "liv"],
        ],
      },
    });
    expect(line.meets(scene, play(scene, [fill(1, "max"), fill(2, "ida")]))).toBe(false);
    expect(line.meets(scene, play(scene, [{ choose: "max" }]))).toBe(false);
    // One queue that fits does not show that another fits too: the option alone answers.
    expect(line.meets(scene, play(scene, [{ choose: "untold" }]))).toBe(true);
    const both = play(scene, [fill(1, "max"), fill(2, "ida"), { choose: "untold" }]);
    expect(line.meets(scene, both)).toBe(true);
    expect(line.meets(scene, play(scene, [{ choose: "untold" }, { choose: "untold" }]))).toBe(
      false,
    );
    // The option is no thing of a place, and no move the search tries puts it on one.
    expect(line.play(scene, play(scene, []), fill(1, "untold"), at)).toEqual({
      ok: false,
      reason: "untold",
    });
    expect(line.moves(scene, play(scene, []))).not.toContainEqual({
      fill: { at: 1, thing: "untold" },
    });
    // Its key needs the option in the box, so that some state meets it.
    expect(errorsOf({ ...open, line: { ...drumLine, clues: undefined } })).toEqual([
      {
        path: "/goal/order",
        message:
          'the row of options, holding "untold", the answer where two queues that fit the clues answer apart',
      },
    ]);
  });

  test("is met by no told answer where the option is chosen", () => {
    const told = {
      ...drum({ who: 2 }),
      line: {
        ...drumLine,
        things: { ...drumLine.things, untold: { words: "It cannot be told" } },
        box: [...drumLine.box, "untold"],
      },
    };
    const scene = read(told);
    const right = [fill(1, "ida"), fill(2, "max")];
    expect(line.meets(scene, play(scene, right))).toBe(true);
    expect(line.meets(scene, play(scene, [...right, { choose: "untold" }]))).toBe(false);
    expect(line.meets(scene, play(scene, [{ choose: "untold" }]))).toBe(false);
  });
});

describe("the schema of a queue", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });
  const keyValid = ajv.compile({ $ref: `${schemaId(registry.version)}#/$defs/key` });
  const clued = (clues: unknown, more: object = {}) => ({
    line: { ...drumLine, clues, ...more },
    operations: {},
  });

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some the
  // schema takes — a name the queue lacks, clues no queue fits —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the queue of the drum", drum({ who: 2 }), true, true],
    ["a goal of who and where", drum({ who: 2, where: "max" }), false, false],
    [
      "a name of no text",
      clued([{ id: "a", name: "max", at: [1] }], { things: { a: { picture: "boy", name: "" } } }),
      false,
      false,
    ],
    ["a clue of two forms", clued([{ id: "a", name: "max", at: [1], not: [2] }]), false, false],
    [
      "a clue with a member more",
      clued([{ id: "a", before: ["max", "ida"], name: "max" }]),
      false,
      false,
    ],
    ["a clue named given", clued([{ id: GIVEN, name: "max", at: [2] }]), false, false],
    ["a clue of three names", clued([{ id: "a", before: ["max", "ida", "tam"] }]), false, false],
    ["clues on a ring", clued([{ id: "a", name: "max", at: [2] }], { closed: true }), true, true],
    [
      "a clue of who stands in front on a ring",
      clued([{ id: "a", before: ["max", "ida"] }], { closed: true }),
      false,
      false,
    ],
    ["a clue of neighbours on a row", clued([{ id: "a", "next-to": ["ida", "tam"] }]), true, true],
    [
      "a clue of who is apart on a row",
      clued([{ id: "a", "not-next-to": ["max", "tam"] }]),
      true,
      true,
    ],
    ["a name the queue lacks", clued([{ id: "a", before: ["max", "drum"] }]), true, false],
    [
      "clues no queue fits",
      { ...clued([{ id: "a", name: "max", at: [3] }]), goal: { order: { who: 1 } } },
      true,
      false,
    ],
    [
      "a name of spaces",
      clued(undefined, { things: { ...drumLine.things, tam: { picture: "boy", name: " " } } }),
      false,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  test("declares the key untold", () => {
    expect(keyValid("untold")).toBe(true);
    expect(keyValid("told")).toBe(false);
  });
});
