// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs. Beside it, a handle for every move the panel plays.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";
import { jsonOf } from "./vectors.fixture.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/dots/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

const drawn = (scene: unknown, sequences: Sampled["sequences"] = [], start: unknown = {}) => [
  ...things({ scene, start, sequences }),
];

describe("what a vector draws", () => {
  test("reads the drawing or the sheet, a point on no piece's outline, the box, the copies and the goal", () => {
    expect(drawn(jsonOf("dots-lesson-key-copies"))).toEqual([
      "a drawing of lines",
      "Options",
      "the line of copies",
      "goal count of triangle",
    ]);
    expect(drawn(jsonOf("figure-counting-paper-cross"))).toEqual([
      "a sheet of squared paper",
      "the line of copies",
      "goal count of square",
    ]);
    expect(drawn(jsonOf("dots-loose-lines"))).toContain("a point on no piece's outline");
    expect(drawn(jsonOf("dots-no-operations"))).toEqual([
      "a drawing of lines",
      "goal count of triangle",
    ]);
  });

  test("names the taps played to a state", () => {
    const state = (picked: number[], kept: number[][], chosen: number | null) => ({
      picked,
      kept,
      chosen,
    });
    // A task of the topic keeps copies and chooses its answer; the lesson's key plays no choice.
    const played = drawn(
      jsonOf("figure-counting-green-strip"),
      [
        [
          { move: { pick: 1 }, state: state([1], [], null) },
          { move: { pick: 1 }, state: state([], [], null) },
          { move: { pick: 2 }, state: state([2], [], null) },
          { move: { keep: {} }, state: state([], [[2]], null) },
          { move: { keep: {} } },
          { move: { drop: [2] }, state: state([], [], null) },
          { move: { choose: 6 }, state: state([], [], 6) },
          { move: { choose: 5 }, state: state([], [], 5) },
          { move: { choose: 5 }, state: state([], [], null) },
        ],
      ],
      state([], [], null),
    );
    for (const tap of [
      "pick",
      "a pick let go",
      "keep",
      "drop",
      "choose",
      "choose in place of another",
      "a choice let go",
    ]) {
      expect(played, tap).toContain(tap);
    }
    // A scene that plays no pick holds no choice in its start: the first is no choice in another's place.
    const riddle = drawn(
      jsonOf("dots-lesson-riddle"),
      [[{ move: { choose: 8 }, state: { chosen: 8 } }]],
      {},
    );
    expect(riddle).toContain("choose");
    expect(riddle).not.toContain("choose in place of another");
  });

  test("reads a lattice by its look, and a band checked by a tap, let go and several at once", () => {
    const fork = jsonOf("dots-lesson-fork");
    const state = (checked: string[]) => ({ checked });
    expect(
      drawn(
        fork,
        [
          [
            { move: { check: ["b"] }, state: state(["b"]) },
            { move: { check: ["b"] }, state: state([]) },
            { move: { check: ["a", "c"] }, state: state(["a", "c"]) },
          ],
        ],
        state([]),
      ),
    ).toEqual([
      "a lattice of pegs",
      "goal count of square",
      "a check by a tap",
      "a check let go",
      "a check of several bands",
    ]);
    expect(drawn(jsonOf("figure-counting-dot-paper-triangles"))).toEqual([
      "a lattice of dots",
      "Options",
      "goal count of triangle",
    ]);
  });

  test("reads a lattice of sticks, its empty places and the tally, and a stick laid", () => {
    const notebook = jsonOf("matchsticks-lesson-key-notebook");
    expect(
      drawn(notebook, [[{ move: { lay: "2.0-3.0" }, state: { laid: ["2.0-3.0"] } }]], {
        laid: [],
      }),
    ).toEqual([
      "a lattice of sticks",
      "empty places",
      "the tally",
      "Options",
      "goal count of sticks",
      "lay",
    ]);
    // A lay refused reaches no state, and a scene that gives every stick has no empty place.
    expect(
      drawn(jsonOf("matchsticks-pair-of-squares-sticks"), [[{ move: { lay: "0.0-1.0" } }]]),
    ).toEqual(["a lattice of sticks", "Options", "goal count of sticks"]);
  });

  test("reads a text of digits, its signs, a box of sums and a stick moved", () => {
    const fix = jsonOf("matchsticks-sum-answer-fix");
    expect(
      drawn(
        fix,
        [
          [
            {
              move: { move: { from: "s5:lower-left", to: "s5:upper-right" } },
              state: { symbols: {}, moves: 1, chosen: null },
            },
            { move: { move: { from: "s2:upright", to: "s1:top" } } },
          ],
        ],
        { symbols: {}, moves: 0, chosen: null },
      ),
    ).toEqual(["a text of digits", "a sign", "a box of sums", "Options", "move"]);
    expect(drawn(jsonOf("matchsticks-shirt-number"))).toEqual([
      "a text of digits",
      "Options",
      "goal count of sticks",
    ]);
  });

  test("reads a stick laid on a text apart from one laid on a lattice", () => {
    const lays = [[{ move: { lay: "s1:lower-right" }, state: { symbols: {}, moves: 1 } }]];
    expect(drawn(jsonOf("matchsticks-lesson-fork"), lays)).toEqual([
      "a text of digits",
      "a stick laid on a text",
    ]);
  });

  test("reads a figure to draw, the pencil set down and a line drawn", () => {
    const draws = [
      [
        { move: { draw: "E" }, state: { drawn: [], pencil: "E" } },
        { move: { draw: "B" }, state: { drawn: ["seg:B-E"], pencil: "B" } },
      ],
    ];
    const start = { drawn: [], pencil: null };
    expect(drawn(jsonOf("paths-4-box"), draws, start)).toEqual([
      "a figure to draw in one stroke",
      "goal one-stroke",
      "the pencil set down",
      "a line drawn",
    ]);
  });

  test("reads a figure on squared paper, its halves joined, and an option's reading laid and let go", () => {
    const joins = [
      [
        {
          move: { join: ["cell-3.1", "cell-4.2"] },
          state: { joined: ["cell-3.1", "cell-4.2"] },
        },
      ],
    ];
    expect(drawn(jsonOf("area-3-key-pairs"), joins)).toEqual([
      "a figure on squared paper",
      "Options",
      "goal pairs",
      "join",
    ]);
    const halves = { move: { suppose: { halves: "in-twos" } } };
    const laid = [
      [
        { ...halves, state: { supposed: { halves: "in-twos" } } },
        { ...halves, state: { supposed: null } },
      ],
    ];
    expect(drawn(jsonOf("area-3-fork"), laid)).toEqual([
      "a figure on squared paper",
      "Options",
      "goal area",
      "a reading by halves",
      "a reading let go",
    ]);
    expect(drawn(jsonOf("area-3-corners"))).toEqual(
      expect.arrayContaining(["another slope", "a letter"]),
    );
  });

  test("reads the sides inside a plane figure, equal ones and a length of several", () => {
    expect(drawn(jsonOf("lengths-3-run"))).toEqual(
      expect.arrayContaining(["a side inside", "sides said to be equal", "a run of sides"]),
    );
  });

  test("reads a stick moved to another symbol apart from one moved within its own", () => {
    const state = { symbols: {}, moves: 1 };
    const move = (to: string) => [[{ move: { move: { from: "s1:upper-left", to } }, state }]];
    const key = jsonOf("matchsticks-3-key");
    expect(drawn(key, move("s2:upright"))).toContain("move to another symbol");
    expect(drawn(key, move("s1:lower-left"))).toContain("move");
  });

  test("reads a picture of angles by what it tells, and the marks made and let go", () => {
    const plays = (move: unknown, name: string, held: unknown[]) => ({
      move,
      state: { [name]: held },
    });
    const ticks = [
      [
        plays({ tick: "AB" }, "ticked", ["AB"]),
        plays({ tick: "AB" }, "ticked", []),
        { move: { tick: "AC" } },
      ],
    ];
    expect(drawn(jsonOf("isosceles-6-key-sides"), ticks, { ticked: [] })).toEqual([
      "a picture of angles",
      "parallel lines",
      "goal equalSides of angles",
      "a side ticked",
      "a tick let go",
    ]);
    const carries = [
      [
        plays({ carry: { from: "EAD", to: "BEA" } }, "carried", ["BEA"]),
        plays({ carry: { from: "EAD", to: "BEA" } }, "carried", []),
      ],
    ];
    expect(drawn(jsonOf("isosceles-6-key-carry"), carries, { carried: [] })).toEqual(
      expect.arrayContaining(["an angle carried", "an angle taken back"]),
    );
    const fills = [
      [
        plays({ fill: { at: "BAC", degrees: 24 } }, "filled", [24, null, null]),
        plays({ fill: { at: "BAC", degrees: 24 } }, "filled", [null, null, null]),
      ],
    ];
    expect(drawn(jsonOf("angles-6-letters-filled"), fills)).toEqual(
      expect.arrayContaining(["a number on an angle", "an angle's number let go"]),
    );
    expect(drawn(jsonOf("isosceles-6-rectangle"))).toEqual(
      expect.arrayContaining(["a square corner", "angles alike", "a length beside a side"]),
    );
  });

  test("reads a picture of areas by what it draws, and a tip slid, a line drawn and an area passed on", () => {
    const plays = (move: unknown, state: unknown) => ({ move, state });
    expect(drawn(jsonOf("area-6-riddle"), [[plays({ slide: 5 }, { top: 5 })]])).toEqual([
      "a picture of areas by lengths",
      "a triangle with its tip",
      "a height of areas",
      "a length of areas",
      "Options",
      "goal area of areas",
      "a tip slid",
    ]);
    const lines = [
      [
        plays({ link: ["C", "E"] }, { links: ["seg:C-E"] }),
        plays({ link: ["E", "C"] }, { links: [] }),
      ],
    ];
    expect(drawn(jsonOf("area-ratios-6-key-line"), lines, { links: [] })).toEqual([
      "a picture of areas by shares",
      "equal parts of a line",
      "goal line of areas",
      "link on a picture of areas",
      "a line parted on a picture of areas",
    ]);
    const passes = [[plays({ pass: { from: "ABE", to: "ACD" } }, { passed: ["ACD"] })]];
    expect(drawn(jsonOf("area-ratios-6-key-pass"), passes)).toContain("an area passed on");
  });

  test("is nothing for a vector the kind does not take, or with no start", () => {
    const key = jsonOf("dots-lesson-key");
    expect(things({ scene: key, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});

describe("the handles of the moves", () => {
  test("name every move the panel plays, so no move waits for its handle", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/dots/dots.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual([]);
    for (const move of [
      "pick",
      "keep",
      "drop",
      "check",
      "lay",
      "move",
      "walk",
      "write",
      "push",
      "join",
      "prolong",
      "carry",
      "tick",
      "fill",
      "slide",
      "link",
      "pass",
      "fit",
      "back",
      "shift",
      "arc",
      "suppose",
      "choose",
    ]) {
      expect(names, move).toContain(move);
    }
  });
});
