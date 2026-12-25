import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import {
  formOf,
  placeSupposition,
  queueSupposition,
  supposedAtOf,
  supposedOf,
  supposedQueueOf,
  supposition,
} from "./suppose.ts";
import { ASKED } from "./things.ts";

const at = { version: 0, seed: "0" };
const beads = { red: { bead: "red" }, blue: { bead: "blue" }, yellow: { bead: "yellow" } };

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

// The fork of the lesson of patterns: a necklace of eight read clockwise from the top.
const necklace = read({
  line: {
    places: 8,
    first: 1,
    closed: true,
    things: beads,
    holds: ["red", "blue", "yellow", "yellow", "red", "blue", "yellow", ASKED],
    box: ["red", "blue", "yellow"],
  },
  operations: { fill: {}, suppose: {} },
});
const suppose = (...part: string[]): Move => ({ suppose: { part } });

const play = (scene: Scene, moves: readonly Move[]): State => {
  let state = line.start(scene);
  for (const move of moves) {
    const played = line.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};

const refusal = (move: Json) => {
  const played = line.play(necklace, line.start(necklace), move as Move, at);
  return played.ok ? "taken" : played.reason;
};

describe("a supposition", () => {
  test("starts as none, and keeps the part supposed last, nothing else changed", () => {
    expect(line.start(necklace)).toEqual({ posts: [], filled: {}, supposed: null });
    const filled = play(necklace, [{ fill: { at: 8, thing: "red" } }]);
    expect(play(necklace, [{ fill: { at: 8, thing: "red" } }, suppose("red", "blue")])).toEqual({
      ...filled,
      supposed: { part: ["red", "blue"] },
    });
    expect(play(necklace, [suppose("red", "blue"), suppose("red", "blue", "yellow")])).toEqual({
      posts: [],
      filled: {},
      supposed: { part: ["red", "blue", "yellow"] },
    });
  });

  test("leaves the state as it is where the same part is supposed again", () => {
    const state = play(necklace, [suppose("red", "blue")]);
    const again = line.play(necklace, state, suppose("red", "blue"), at);
    expect(again).toEqual({ ok: true, state });
  });

  test("refuses what names no part of 1 to 6 things, and a thing the line lacks", () => {
    expect(refusal({ suppose: { part: [] } })).toBe("no-part");
    expect(refusal({ suppose: { part: Array(7).fill("red") } })).toBe("no-part");
    expect(refusal({ suppose: { part: "red" } })).toBe("no-part");
    expect(refusal({ suppose: { part: [1] } })).toBe("no-part");
    expect(refusal({ suppose: { part: ["red"], at: 1 } })).toBe("no-part");
    expect(refusal({ suppose: ["red"] })).toBe("no-part");
    expect(refusal({ suppose: { part: ["red", "green"] } })).toBe("no-thing");
  });

  test("is no move the search tries", () => {
    const moves = line.moves(necklace, line.start(necklace));
    expect(moves.some((move) => Object.hasOwn(move, "suppose"))).toBe(false);
  });

  test("needs things the line gives on its places", () => {
    const errors = (lineOf: unknown) => {
      const r = line.read({ line: lineOf, operations: { suppose: {} } });
      return r.ok ? [] : r.errors;
    };
    const message =
      'things the line gives on its places, against which a part is supposed, names hidden on its "?", whose queue is supposed, gears, whose ways are supposed, posts, whose rails are supposed, a log or a pole, whose cuts are supposed, or lists of numbers';
    expect(errors({ places: 3, things: beads })).toEqual([
      { path: "/operations/suppose", message },
    ]);
    expect(errors({ places: 2, things: beads, holds: [ASKED, null] })).toEqual([
      { path: "/operations/suppose", message },
    ]);
    expect(errors({ places: 2, things: beads, holds: [ASKED, "red"] })).toEqual([]);
    expect(line.read({ line: { places: 2 }, operations: { suppose: { part: [] } } }).ok).toBe(
      false,
    );
  });

  test("is refused beside a goal, since the search lists none of its moves", () => {
    const scene = {
      line: {
        places: 5,
        things: beads,
        holds: ["red", "blue", "red", "blue", ASKED],
        box: ["red"],
      },
      operations: { fill: {}, suppose: {} },
      goal: { pattern: { ask: "thing" } },
    };
    const r = line.read(scene);
    expect(r.ok ? [] : r.errors).toEqual([
      {
        path: "/operations/suppose",
        message:
          "an operation the search lists no move of, which a scene with a goal may not allow",
      },
    ]);
    expect(line.read({ ...scene, operations: { fill: {} } }).ok).toBe(true);
  });

  test("reads a state from outside the kind, counting none of what names no part", () => {
    const l = necklace.line;
    expect(supposedOf(l, { posts: [], supposed: { part: ["blue"] } })).toEqual(["blue"]);
    const states: readonly Json[] = [
      null,
      "red",
      { part: [] },
      { part: ["green"] },
      { part: ["red"], x: 1 },
    ];
    for (const supposed of states)
      expect(supposedOf(l, { posts: [], supposed }), JSON.stringify(supposed)).toBeNull();
    expect(supposedOf(l, { posts: [] })).toBeNull();
  });
});

describe("what a supposition gives", () => {
  const l = necklace.line;
  const laid = (part: string[]) => supposition(l, part);

  test("breaks at the first place whose given thing differs, as each wrong option of the fork", () => {
    expect(laid(["red", "blue"])).toEqual({
      laid: [
        { place: 1, thing: "red" },
        { place: 2, thing: "blue" },
        { place: 3, thing: "red" },
      ],
      breaks: 3,
      puts: "red",
    });
    expect(laid(["red", "blue", "yellow"])).toMatchObject({ breaks: 4, puts: "red" });
  });

  test("goes round to the place to fill where every given thing agrees, laying nothing there", () => {
    const right = laid(["red", "blue", "yellow", "yellow"]);
    expect(right.breaks).toBeNull();
    expect(right.puts).toBeNull();
    expect(right.laid.map(({ place }) => place)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(right.laid.at(-1)).toEqual({ place: 7, thing: "yellow" });
  });

  test("skips the places to fill on an open row, and counts the part from the line's first place", () => {
    const row = read({
      line: { places: 5, first: 3, things: beads, holds: [ASKED, "blue", null, "blue", "red"] },
      operations: { suppose: {} },
    }).line;
    expect(supposition(row, ["red", "blue"])).toEqual({
      laid: [
        { place: 4, thing: "blue" },
        { place: 6, thing: "blue" },
        { place: 7, thing: "red" },
      ],
      breaks: null,
      puts: null,
    });
    expect(supposition(row, ["blue"]).breaks).toBe(7);
  });

  test("goes on round a ring past its first place, so a part the ring cannot hold breaks at the join", () => {
    const ring = (holds: readonly (string | null)[]) =>
      read({
        line: { places: holds.length, first: 1, closed: true, things: beads, holds },
        operations: { suppose: {} },
      }).line;
    const seven = supposition(ring(["red", "blue", "red", "blue", "red", "blue", ASKED]), [
      "red",
      "blue",
    ]);
    expect(seven.laid).toHaveLength(6);
    expect(seven).toMatchObject({ breaks: 1, puts: "blue" });
    const six = ring(["red", "blue", "red", "blue", "red", "blue"]);
    expect(supposition(six, ["red", "blue", "red", "blue"])).toMatchObject({
      breaks: null,
      puts: null,
    });
    expect(supposition(six, ["red", "blue", "red"])).toMatchObject({ breaks: 4, puts: "red" });
  });
});

describe("the schema of a supposition", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const id = schemaId(registry.version);
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const sceneValid = ajv.compile({ $ref: id });

  test("takes the moves and states the rules make, and no other", () => {
    const given = { places: 2, things: beads, holds: ["red", ASKED], box: ["red"] };
    expect(sceneValid({ line: given, operations: { suppose: {} } })).toBe(true);
    expect(sceneValid({ line: given, operations: { suppose: { part: [] } } })).toBe(false);
    // What the reading refuses of the rest of the scene, the schema says too.
    expect(sceneValid({ line: { places: 2 }, operations: { suppose: {} } })).toBe(false);
    expect(
      sceneValid({ line: { ...given, holds: [null, null] }, operations: { suppose: {} } }),
    ).toBe(false);
    // A "?" may hide a name of a queue, which the reading alone tells.
    expect(
      sceneValid({ line: { ...given, holds: [ASKED, null] }, operations: { suppose: {} } }),
    ).toBe(true);
    const goal = { pattern: { ask: "thing" } };
    expect(sceneValid({ line: given, operations: { fill: {} }, goal })).toBe(true);
    expect(sceneValid({ line: given, operations: { fill: {}, suppose: {} }, goal })).toBe(false);
    expect(moveValid(suppose("red", "blue", "yellow", "yellow"))).toBe(true);
    expect(stateValid(play(necklace, [suppose("red", "blue")]))).toBe(true);
    expect(stateValid(line.start(necklace))).toBe(true);
    for (const move of [
      { suppose: { part: [] } },
      { suppose: { part: ["a", "b", "c", "d", "e", "f", "g"] } },
      { suppose: { part: ["Red"] } },
      { suppose: { part: ["red"], at: 1 } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    expect(stateValid({ posts: [], supposed: { part: ["red"], at: 1 } })).toBe(false);
    expect(stateValid({ posts: [], supposed: "red" })).toBe(false);
  });
});

// The fork of the lesson of ordering: three "?" from place 1, the tallest first, two clues.
const kid = (picture: string, name: string) => ({ picture, name });
const fork = read({
  line: {
    places: 3,
    first: 1,
    things: {
      ema: kid("girl", "Ema"),
      jon: kid("boy", "Jon"),
      kai: kid("boy", "Kai"),
      untold: { words: "It cannot be told" },
    },
    holds: [ASKED, ASKED, ASKED],
    box: ["ema", "jon", "kai", "untold"],
    clues: [
      { id: "ema-kai", before: ["ema", "kai"] },
      { id: "jon-kai", before: ["jon", "kai"] },
    ],
  },
  operations: { choose: {}, suppose: {} },
});

// The key of the lesson: the bell on place 0, three "?" and Lia on place 4, with clues of each form.
const keyLine = (clues: readonly Json[]) => ({
  places: 5,
  things: {
    bell: { picture: "bell" },
    nia: kid("girl", "Nia"),
    rio: kid("boy", "Rio"),
    ben: kid("boy", "Ben"),
    lia: kid("girl", "Lia"),
  },
  holds: ["bell", ASKED, ASKED, ASKED, "lia"],
  box: ["nia", "rio", "ben"],
  clues,
});
const keyOf = (clues: readonly Json[]) =>
  read({ line: keyLine(clues), operations: { fill: {}, suppose: {} } });
const key = keyOf([
  { id: "rio-behind-nia", "just-before": ["nia", "rio"] },
  { id: "ben-before-nia", "just-before": ["ben", "nia"] },
]);
const queue = (...names: string[]): Move => ({ suppose: { queue: names } });

describe("a supposed queue", () => {
  test("is the form of a line whose names make a queue with names hidden", () => {
    expect(formOf(fork.line)).toBe("queue");
    expect(formOf(key.line)).toBe("queue");
    expect(formOf(necklace.line)).toBe("part");
    // A row of named pictures with a name off the line and no clues is a row whose part repeats.
    const row = read({
      line: {
        places: 3,
        things: { ema: kid("girl", "Ema"), jon: kid("boy", "Jon"), kai: kid("boy", "Kai") },
        holds: ["ema", "jon", ASKED],
        box: ["ema", "kai"],
      },
      operations: { suppose: {} },
    });
    expect(formOf(row.line)).toBe("part");
    expect(play(row, [suppose("ema", "jon")]).supposed).toEqual({ part: ["ema", "jon"] });
  });

  test('keeps the names supposed on the "?", nothing else changed', () => {
    expect(line.start(fork)).toEqual({ posts: [], chosen: null, supposed: null });
    const state = play(fork, [{ choose: "untold" }, queue("kai", "ema", "jon")]);
    expect(state).toEqual({
      posts: [],
      chosen: "untold",
      supposed: { queue: ["kai", "ema", "jon"] },
    });
    expect(line.play(fork, state, queue("kai", "ema", "jon"), at)).toEqual({ ok: true, state });
    expect(play(fork, [queue("kai", "ema", "jon"), queue("ema", "jon", "kai")]).supposed).toEqual({
      queue: ["ema", "jon", "kai"],
    });
  });

  test("lays the fork's three options: two keep both clues, the third breaks Ema's", () => {
    const laid = (...names: string[]) => queueSupposition(fork.line, names);
    expect(laid("ema", "jon", "kai")).toEqual({
      laid: [
        { place: 1, name: "ema" },
        { place: 2, name: "jon" },
        { place: 3, name: "kai" },
      ],
      breaks: null,
    });
    expect(laid("jon", "ema", "kai").breaks).toBeNull();
    expect(laid("kai", "ema", "jon").breaks).toEqual({ clue: "ema-kai", places: [1, 2] });
  });

  test("holds the names given on their places against the clues, in the statement's order", () => {
    const breaks = (...names: string[]) => queueSupposition(key.line, names).breaks;
    expect(breaks("ben", "nia", "rio")).toBeNull();
    expect(breaks("nia", "ben", "rio")).toEqual({ clue: "rio-behind-nia", places: [1, 3] });
    expect(breaks("rio", "ben", "nia")).toEqual({ clue: "rio-behind-nia", places: [1, 3] });
    expect(breaks("ben", "rio", "nia")).toEqual({ clue: "rio-behind-nia", places: [2, 3] });
    expect(breaks("nia", "rio", "ben")).toEqual({ clue: "ben-before-nia", places: [1, 3] });
    const first = keyOf([{ id: "nia-first", name: "nia", at: [1] }]);
    expect(queueSupposition(first.line, ["ben", "nia", "rio"]).breaks).toEqual({
      clue: "nia-first",
      places: [2],
    });
    expect(queueSupposition(first.line, ["nia", "ben", "rio"]).breaks).toBeNull();
    const notLast = keyOf([{ id: "lia-not-last", name: "lia", not: [4] }]);
    expect(queueSupposition(notLast.line, ["ben", "nia", "rio"]).breaks).toEqual({
      clue: "lia-not-last",
      places: [4],
    });
  });

  test('refuses what names no queue of the names hidden, each once on a "?"', () => {
    const refused = (scene: Scene, move: Json) => {
      const played = line.play(scene, line.start(scene), move as Move, at);
      return played.ok ? "taken" : played.reason;
    };
    const moves: readonly Json[] = [
      queue("ema", "jon"),
      queue("ema", "jon", "kai", "kai"),
      queue("ema", "ema", "kai"),
      { suppose: { queue: "ema" } },
      { suppose: { queue: ["ema", "jon", 1] } },
      { suppose: { queue: ["ema", "jon", "kai"], part: ["ema"] } },
      suppose("ema"),
    ];
    for (const move of moves) {
      expect(refused(fork, move), JSON.stringify(move)).toBe("no-queue");
    }
    expect(refused(fork, queue("ema", "jon", "untold"))).toBe("not-hidden");
    expect(refused(key, queue("ben", "nia", "lia"))).toBe("not-hidden");
    expect(refused(key, queue("ben", "nia", "bell"))).toBe("not-hidden");
    expect(refused(necklace, queue("red", "blue"))).toBe("no-part");
  });

  test("reads a state from outside the kind, counting none of what names no queue", () => {
    const l = fork.line;
    const supposed = { queue: ["jon", "ema", "kai"] };
    expect(supposedQueueOf(l, { posts: [], supposed })).toEqual(["jon", "ema", "kai"]);
    expect(supposedOf(l, { posts: [], supposed })).toBeNull();
    expect(supposedOf(l, { posts: [], supposed: { part: ["ema"] } })).toBeNull();
    const states: readonly Json[] = [
      null,
      { queue: ["jon"] },
      { part: ["jon"] },
      { queue: ["a", "b", "c"] },
    ];
    for (const other of states)
      expect(supposedQueueOf(l, { posts: [], supposed: other }), JSON.stringify(other)).toBeNull();
    expect(supposedQueueOf(necklace.line, { posts: [], supposed: { queue: ["red"] } })).toBeNull();
  });

  test("is in the schema beside a part", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
    ajv.addSchema(lineSchema(registry));
    const id = schemaId(registry.version);
    const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
    const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
    const sceneValid = ajv.compile({ $ref: id });
    expect(moveValid(queue("kai", "ema", "jon"))).toBe(true);
    expect(stateValid(play(fork, [queue("kai", "ema", "jon")]))).toBe(true);
    for (const move of [
      queue(),
      queue("ema", "ema"),
      { suppose: { queue: ["ema"], part: ["ema"] } },
      { suppose: { queue: ["ema"], at: 1 } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    expect(stateValid({ posts: [], supposed: { queue: ["ema"], part: ["ema"] } })).toBe(false);
    // A line of "?" alone is taken: the reading tells whether names hide on them.
    const hidden = {
      places: 2,
      things: { ema: kid("girl", "Ema"), jon: kid("boy", "Jon") },
      holds: [ASKED, ASKED],
      box: ["ema", "jon"],
      clues: [{ id: "ema-jon", before: ["ema", "jon"] }],
    };
    expect(sceneValid({ line: hidden, operations: { suppose: {} } })).toBe(true);
    expect(line.read({ line: hidden, operations: { suppose: {} } }).ok).toBe(true);
    // With no clues there is no queue to suppose, and no thing given to hold a part against.
    const bare = { line: { ...hidden, clues: undefined }, operations: { suppose: {} } };
    expect(sceneValid(bare)).toBe(true);
    expect(line.read(bare).ok).toBe(false);
  });
});

describe("a place supposed", () => {
  // Red, blue, yellow on places 1 to 12, places 13 to 18 to fill, lines of three, 4 to 9 left out.
  const copy = ["red", "blue", "yellow"];
  const strip = read({
    line: {
      places: 18,
      first: 1,
      things: beads,
      holds: [...copy, ...copy, ...copy, ...copy, null, null, null, ASKED, null, null],
      box: copy,
      lines: { each: 3, omit: { from: 4, to: 9 } },
    },
    operations: { fill: {}, suppose: {} },
  });
  const place = (at: Json): Move => ({ suppose: { at } });
  const refused = (scene: Scene, move: Json) => {
    const played = line.play(scene, line.start(scene), move as Move, at);
    return played.ok ? "taken" : played.reason;
  };

  test("keeps the place supposed last, the part and the place each taking the other's room", () => {
    const state = play(strip, [suppose(...copy), place(17)]);
    expect(state).toEqual({ posts: [], filled: {}, supposed: { at: 17 } });
    expect(line.play(strip, state, place(17), at)).toEqual({ ok: true, state });
    expect(supposedAtOf(strip.line, state)).toBe(17);
    expect(supposedOf(strip.line, state)).toBeNull();
    expect(play(strip, [place(17), suppose(...copy)]).supposed).toEqual({ part: copy });
  });

  test("lays the part on each place still empty before it, and nothing on the place itself", () => {
    const laid = (moves: readonly Move[], on: number) =>
      placeSupposition(strip.line, play(strip, moves), on);
    expect(laid([], 17)).toEqual({
      place: 17,
      laid: [
        { place: 13, thing: "red" },
        { place: 14, thing: "blue" },
        { place: 15, thing: "yellow" },
        { place: 16, thing: "red" },
      ],
    });
    expect(laid([{ fill: { at: 14, thing: "red" } }], 15).laid.map((on) => on.place)).toEqual([13]);
    expect(laid([], 2)).toEqual({ place: 2, laid: [] });
  });

  test("refuses a place off the row, left out of its lines, or of a row that repeats no part", () => {
    for (const off of [0, 19, 2.5, "17", null]) {
      expect(refused(strip, place(off)), JSON.stringify(off)).toBe("no-place");
    }
    expect(refused(strip, place(4))).toBe("left-out");
    expect(refused(strip, place(9))).toBe("left-out");
    expect(refused(strip, { suppose: { at: 17, part: copy } })).toBe("no-part");
    const once = read({
      line: { places: 4, first: 1, things: beads, holds: ["red", "blue", "yellow", ASKED] },
      operations: { suppose: {} },
    });
    expect(refused(once, place(4))).toBe("no-repeat");
  });

  test("lays the numbers a row's step comes to, where the line has a thing for each", () => {
    const things = Object.fromEntries([4, 7, 10, 13, 16].map((card) => [`c${card}`, { card }]));
    const steps = (holds: readonly (string | null)[]) =>
      read({ line: { places: 6, first: 1, things, holds }, operations: { suppose: {} } });
    const row = steps(["c4", "c7", "c10", null, ASKED, null]);
    expect(placeSupposition(row.line, line.start(row), 5)).toEqual({
      place: 5,
      laid: [{ place: 4, thing: "c13" }],
    });
    expect(play(row, [place(6)]).supposed).toEqual({ at: 6 });
    // Place 6 would hold 19, of which the line has no card: it is none to lay, nor is it needed.
    const longer = read({
      line: { places: 7, first: 1, things, holds: ["c4", "c7", "c10", null, null, null, ASKED] },
      operations: { suppose: {} },
    });
    expect(refused(longer, place(6))).toBe("taken");
    expect(refused(longer, place(7))).toBe("no-repeat");
  });

  test("refuses a part that breaks in the lines left out, where nothing would show it", () => {
    expect(refused(strip, { suppose: { part: ["red", "blue", "yellow", "yellow"] } })).toBe(
      "left-out",
    );
    expect(refused(strip, { suppose: { part: ["red", "red"] } })).toBe("taken");
  });

  test("reads a state from outside the kind, counting none of what names no place to suppose", () => {
    const states: readonly Json[] = [
      null,
      { at: 4 },
      { at: 99 },
      { at: "2" },
      { at: 2, x: 1 },
      "2",
    ];
    for (const supposed of states) {
      expect(
        supposedAtOf(strip.line, { posts: [], supposed }),
        JSON.stringify(supposed),
      ).toBeNull();
    }
    expect(supposedAtOf(fork.line, { posts: [], supposed: { at: 2 } })).toBeNull();
  });

  test("is a move and a state of the schema", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
    ajv.addSchema(lineSchema(registry));
    const id = schemaId(registry.version);
    const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
    const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
    expect(moveValid(place(17))).toBe(true);
    expect(moveValid(place("17"))).toBe(false);
    expect(moveValid({ suppose: { at: 17, part: copy } })).toBe(false);
    expect(stateValid(play(strip, [place(17)]))).toBe(true);
  });
});
