// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new operation, goal or move with no vector of the sample fails here, and so does a sample
// that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/line/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

describe("what a vector draws", () => {
  const vector = (scene: unknown, sequences: Sampled["sequences"] = []): Sampled => ({
    scene,
    start: { state: { posts: [] } },
    sequences,
  });

  test("reads the line's members beyond the defaults, its shape, the operations and the goal", () => {
    expect([
      ...things(
        vector({
          line: { places: 40, first: 0, spacing: 2, vertical: false, posts: [3] },
          operations: { post: {} },
          goal: { counters: { is: { posts: 4 }, max: "gaps" } },
        }),
      ),
    ]).toEqual([
      "line spacing",
      "line posts",
      "shape row",
      "numbers thinned",
      "operation post",
      "goal counters",
      "goal counters is",
      "goal counters max",
    ]);
    expect([
      ...things(vector({ line: { places: 8, closed: true, sides: [2, 2, 2, 2] }, operations: {} })),
    ]).toEqual(["line closed", "line sides", "shape figure"]);
  });

  test("names the moves played to a state: a jump by its way, a cut beside posts by a stroke", () => {
    const played = (operations: Record<string, unknown>) =>
      things({
        scene: { line: { places: 5 }, operations },
        start: { state: { posts: [] } },
        sequences: [
          [
            { move: { cut: { at: 2 } }, state: {} },
            { move: { jump: "forward" }, state: {} },
            { move: { jump: "back" } },
          ],
        ],
      });
    expect([...played({ cut: {}, jump: { from: 0, step: 1 } })]).toEqual([
      "shape row",
      "operation cut",
      "operation jump",
      "move cut",
      "move jump forward",
    ]);
    expect(played({ post: {}, cut: {} }).has("move cut by a stroke")).toBe(true);
  });

  test("is nothing for a vector the kind does not take, or with no start", () => {
    expect(things({ scene: { line: { places: 5 } }, sequences: [] }).size).toBe(0);
    expect(things(vector({ line: { places: 1 }, operations: {} })).size).toBe(0);
  });

  test("names things by the shape they stand on, and a choice by its operation alone", () => {
    const box = { places: 3, closed: true, things: { red: { bead: "red" } }, box: ["red"] };
    const found = things({
      scene: { line: box, operations: { choose: {} } },
      start: { state: { posts: [], chosen: null } },
      sequences: [[{ move: { choose: "red" }, state: {} }]],
    });
    expect([...found]).toEqual([
      "line closed",
      "line things",
      "line box",
      "shape round",
      "things on a round",
      "operation choose",
      "move choose",
    ]);
  });

  test("names braces by the shape they lie on, and figures of squares", () => {
    const braces = { runs: [{ from: 0, to: 2, worth: 6 }] };
    const drawn = (line: unknown) => [...things(vector({ line, operations: {} }))];
    expect(drawn({ places: 4, braces })).toContain("braces on a row");
    expect(drawn({ places: 4, closed: true, braces })).toContain("braces on a round");
    const figures = { a: { figure: ["#+"] } };
    expect(drawn({ places: 2, things: figures, holds: ["a", null] })).toContain(
      "figures of squares",
    );
  });

  test("takes every operation and member of the line as drawn", () => {
    const queue = {
      places: 3,
      things: { ann: { picture: "girl", name: "Ann" } },
      holds: ["ann", null, null],
    };
    expect(isDrawn({ scene: { line: { places: 3 }, operations: { post: {} } } })).toBe(true);
    // Gears and their marks, a queue's option "It cannot be told", a queue supposed, its story and
    // its changes are drawn.
    const chain = { places: 3, gears: { driver: 1 } };
    expect(isDrawn({ scene: { line: chain, operations: { turn: {} } } })).toBe(true);
    expect(isDrawn({ scene: { line: { ...queue, story: [] }, operations: {} } })).toBe(true);
    expect(isDrawn({ scene: { line: queue, operations: { change: {} } } })).toBe(true);
    const untold = { ...queue, things: { ...queue.things, untold: { words: "No" } } };
    expect(isDrawn({ scene: { line: { ...untold, box: ["untold"] }, operations: {} } })).toBe(true);
    const clued = { ...queue, clues: [] };
    expect(isDrawn({ scene: { line: clued, operations: { suppose: {} } } })).toBe(true);
  });

  test("names a queue's names and its option, and a supposition by its form", () => {
    const line = {
      places: 2,
      things: {
        ann: { picture: "girl", name: "Ann" },
        bob: { picture: "boy", name: "Bob" },
        untold: { words: "It cannot be told" },
      },
      holds: ["?", "?"],
      box: ["ann", "bob", "untold"],
      clues: [{ id: "ann-first", name: "ann", at: [0] }],
    };
    const found = things({
      scene: { line, operations: { suppose: {} } },
      start: { state: { posts: [], supposed: null } },
      sequences: [[{ move: { suppose: { queue: ["bob", "ann"] } }, state: {} }]],
    });
    expect(found.has("names under their pictures")).toBe(true);
    expect(found.has("numbers thinned")).toBe(false);
    expect(found.has("the option untold")).toBe(true);
    expect(found.has("move suppose queue")).toBe(true);
  });

  test("names gears by their shape, a gear apart, a way untold, their looks and their moves", () => {
    const found = things({
      scene: {
        line: { places: 3, first: 1, vertical: true, gears: { driver: 1, apart: [2] } },
        operations: { turn: {}, suppose: {} },
      },
      start: { state: { posts: [], turns: {}, supposed: null } },
      sequences: [
        [
          { move: { turn: { at: 2, way: "clockwise" } }, state: {} },
          { move: { suppose: { ways: ["clockwise", "anticlockwise", "still"] } }, state: {} },
        ],
      ],
    });
    expect([...found].filter((thing) => /gear|driver|turn|ways/.test(thing))).toEqual([
      "line gears",
      "gears on a upright",
      "a gear apart",
      "a driver's way untold",
      "operation turn",
      "move turn",
      "move suppose ways",
    ]);
    const looks = [{ letter: "A" }, { letter: "B" }, { letter: "C" }];
    const told = things(
      vector({
        line: { places: 3, first: 1, gears: { driver: 1, way: "clockwise", looks } },
        operations: { turn: {} },
      }),
    );
    expect([...told].filter((thing) => /gear|driver/.test(thing))).toEqual([
      "line gears",
      "gears on a row",
      "gears' looks",
    ]);
  });

  test("names a picture of its own by how it is played, its goal and the moves of each form", () => {
    const stack = things({
      scene: {
        line: { places: 2 },
        operations: { stack: { length: 4, place: true } },
        goal: { stack_value: { of: "cuts" } },
      },
      start: {},
      sequences: [[{ move: { stack: { at: 2 } }, state: {} }, { move: { stack: { at: 9 } } }]],
    });
    expect([...stack]).toEqual(["picture stack place", "goal stack_value", "move stack at"]);
    const beside = things({
      scene: {
        line: { places: 2 },
        operations: { beside: { cards: [1, 2, 3, 4], rule: { apart: 2 }, play: "lay" } },
      },
      start: {},
      sequences: [[{ move: { beside: { suppose: [1, 2] } }, state: {} }]],
    });
    expect([...beside]).toEqual(["picture beside lay", "move beside suppose"]);
  });

  test("names a change by its form, and a queue's story", () => {
    const line = {
      places: 3,
      things: { ann: { picture: "girl", name: "Ann" }, bob: { picture: "boy", name: "Bob" } },
      holds: ["ann", "bob", null],
      story: [{ passes: "bob" }],
    };
    const found = things({
      scene: { line, operations: { change: {} } },
      start: { state: { posts: [], queue: ["ann", "bob"] } },
      sequences: [
        [
          { move: { change: { passes: "bob" } }, state: {} },
          { move: { change: { leaves: "ann" } }, state: {} },
          { move: { change: { joins: "zed" } } },
        ],
      ],
    });
    expect([...found].filter((thing) => /story|change/.test(thing))).toEqual([
      "line story",
      "operation change",
      "move change passes",
      "move change leaves",
    ]);
  });
});
