// The mode of strips of bars: what its reading refuses and why, each on a scene of the tests' own;
// the numbers it works out and those a supposition makes; the moves' refusals past those of the
// scene vectors; the states of its graph against the count the reading holds to the limit; the
// parts and what a step hides of them; and the two modes as one kind.
import { describe, expect, test } from "vitest";
import { fractionText } from "../../cores/arith.ts";
import type { SceneError } from "../../cores/kind.ts";
import { prove, stateGraph } from "../../cores/search.ts";
import { tried } from "./amounts.ts";
import { bars, limit, things } from "./index.ts";
import { type AnyMove, isStrips, isThings } from "./modes.ts";
import { offered, parts } from "./parts.ts";
import {
  played,
  type StripsScene,
  type StripsState,
  statesOf,
  stripsGraphState,
  supposedIn,
} from "./stripsKind.ts";

type Json = Record<string, unknown>;

const beads = {
  strips: {
    bars: [{ id: "beads", into: [{ parts: 2 }, { parts: 3 }] }],
    braces: [
      { over: "beads", number: 42 },
      { left: "beads", number: "?" },
    ],
  },
  operations: { cut: {}, take: {} },
  goal: { value: {} },
};

const shells = {
  strips: {
    bars: [
      { id: "ben", units: 1 },
      { id: "mia", units: 4 },
    ],
    braces: [
      { more: "mia", than: "ben", number: 27 },
      { over: "mia", number: "?" },
    ],
  },
  operations: { write: { numbers: [3, 9] }, suppose: {} },
  goal: { value: {} },
};

/** Two strips of equal parts, each with the part that is the same in both. */
const parcels = {
  strips: {
    bars: [
      { id: "mia", units: 3, more: "same" },
      { id: "leo", units: 5, more: "same" },
    ],
    braces: [
      { over: "mia", number: 50 },
      { over: "leo", number: 70 },
      { same: "mia", number: "?" },
    ],
  },
  operations: { suppose: {} },
  goal: { value: {} },
};

const buns = {
  strips: { bars: [{ id: "buns", by: 5 }], braces: [{ over: "buns", number: 36 }] },
  operations: { cut: {} },
  goal: { pieces: { bar: "buns" } },
};

function read(scene: unknown): StripsScene {
  const done = bars.read(scene);
  if (!done.ok || !isStrips(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

const errorsOf = (scene: unknown): readonly SceneError[] => {
  const done = bars.read(scene);
  return done.ok ? [] : done.errors;
};

/** A scene with a member of its strips, or of its root, in place of its own. */
const withStrips = (scene: Json, members: Json): Json => ({
  ...scene,
  strips: { ...(scene.strips as Json), ...members },
});

const play = (scene: StripsScene, state: StripsState, ...moves: unknown[]) => {
  let now: unknown = state;
  for (const move of moves) {
    const done = bars.play(scene, now as StripsState, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};

const plays = (scene: StripsScene, ...moves: unknown[]) =>
  play(scene, bars.start(scene) as StripsState, ...moves);

describe("a scene of strips is refused", () => {
  test.each<[string, Json, string, RegExp]>([
    ["with no strip", withStrips(buns, { bars: [] }), "/strips/bars", /1 to 4/],
    ["with a member of no name", withStrips(buns, { rows: 1 }), "/strips/rows", /no member/],
    ["that is no object", { strips: 5 }, "/strips", /object/],
    [
      "with a strip of a word of the parts",
      withStrips(buns, { bars: [{ id: "undo", units: 2 }], unit: 2, braces: undefined }),
      "/strips/bars/0/id",
      /no word of a part/,
    ],
    [
      "with two strips of one ID",
      withStrips(shells, {
        bars: [
          { id: "ben", units: 1 },
          { id: "ben", units: 4 },
        ],
      }),
      "/strips/bars/1/id",
      /its own/,
    ],
    [
      "with a strip of no form",
      withStrips(buns, { bars: [{ id: "buns" }] }),
      "/strips/bars/0",
      /one of the three/,
    ],
    [
      "with a strip of two forms",
      withStrips(buns, { bars: [{ id: "buns", by: 5, units: 2 }] }),
      "/strips/bars/0",
      /one of the three/,
    ],
    [
      "with a colour the panel has none of",
      withStrips(shells, {
        bars: [
          { id: "ben", units: 1, color: "pink" },
          { id: "mia", units: 4 },
        ],
      }),
      "/strips/bars/0/color",
      /one of red, blue, green, yellow/,
    ],
    [
      "with a colour on a strip of no units",
      withStrips(buns, { bars: [{ id: "buns", by: 5, color: "red" }] }),
      "/strips/bars/0/color",
      /units alone/,
    ],
    [
      "with a cut that takes every part",
      withStrips(beads, { bars: [{ id: "beads", into: [{ parts: 2, taken: 2 }] }] }),
      "/strips/bars/0/into/0/taken",
      /1 to 1/,
    ],
    [
      "with cuts too thin",
      withStrips(beads, { bars: [{ id: "beads", into: [{ parts: 5 }, { parts: 5 }] }] }),
      "/strips/bars/0/into",
      /24 at most/,
    ],
    [
      "with a cut into eleven",
      withStrips(beads, { bars: [{ id: "beads", into: [{ parts: 11 }] }] }),
      "/strips/bars/0/into/0/parts",
      /2 to 10/,
    ],
    [
      "with a share over what no cut makes",
      withStrips(beads, { braces: [{ over: "beads", number: "share" }] }),
      "/strips/braces/0/number",
      /or "\?"$/,
    ],
    [
      "with a word for a number",
      withStrips(beads, { braces: [{ taken: "beads", cut: 1, number: "half" }] }),
      "/strips/braces/0/number",
      /or "share"/,
    ],
    [
      "with one part of a cut it lacks",
      withStrips(beads, { braces: [{ one: "beads", cut: 3, number: 7 }] }),
      "/strips/braces/0/cut",
      /1 to 2/,
    ],
    [
      "with a brace over a same part the strip lacks",
      withStrips(shells, { braces: [{ same: "mia", number: 7 }] }),
      "/strips/braces/0/same",
      /the part that is the same/,
    ],
    [
      "with a same part and one brace for two unknowns",
      withStrips(parcels, { braces: [{ over: "leo", number: 70 }] }),
      "/strips/bars/0",
      /./,
    ],
    [
      "with a brace over nothing",
      withStrips(buns, { braces: [{ number: 36 }] }),
      "/strips/braces/0",
      /one of the seven/,
    ],
    [
      "with a brace over two things",
      withStrips(beads, { braces: [{ over: "beads", left: "beads", number: 42 }] }),
      "/strips/braces/0",
      /one of the seven/,
    ],
    [
      "with a member of another form in a brace",
      withStrips(beads, { braces: [{ over: "beads", after: 1, number: 42 }] }),
      "/strips/braces/0/after",
      /no member/,
    ],
    [
      "with a brace over a strip it lacks",
      withStrips(buns, { braces: [{ over: "rolls", number: 36 }] }),
      "/strips/braces/0/over",
      /a strip of the scene/,
    ],
    [
      "with a brace over the units of a whole",
      withStrips(beads, { braces: [{ over: "beads", from: 1, to: 2, number: 42 }] }),
      "/strips/braces/0/over",
      /a strip of units/,
    ],
    [
      "with a run past the units",
      withStrips(shells, { braces: [{ over: "mia", from: 2, to: 5, number: 27 }] }),
      "/strips/braces/0/to",
      /2 to 4/,
    ],
    [
      "with a brace over what a strip has more than itself",
      withStrips(shells, { braces: [{ more: "mia", than: "mia", number: 27 }] }),
      "/strips/braces/0",
      /two strips/,
    ],
    [
      "with a brace by all of one strip",
      withStrips(buns, { braces: [{ all: true, number: 36 }] }),
      "/strips/braces/0",
      /two strips or more/,
    ],
    [
      "with all of something else",
      withStrips(shells, { braces: [{ all: "mia", number: 45 }] }),
      "/strips/braces/0/all",
      /true/,
    ],
    [
      "with what is left of units",
      withStrips(shells, { braces: [{ left: "mia", number: 27 }] }),
      "/strips/braces/0/left",
      /cut into parts/,
    ],
    [
      "with what is taken past its cuts",
      withStrips(beads, { braces: [{ taken: "beads", cut: 3, number: 7 }] }),
      "/strips/braces/0/cut",
      /1 to 2/,
    ],
    [
      "with two braces over one thing",
      withStrips(beads, {
        braces: [
          { left: "beads", number: 14 },
          { left: "beads", after: 2, number: 14 },
        ],
      }),
      "/strips/braces/1",
      /no other stands over/,
    ],
    [
      "that asks twice",
      withStrips(shells, {
        braces: [
          { more: "mia", than: "ben", number: 27 },
          { over: "mia", number: "?" },
          { over: "ben", number: "?" },
        ],
      }),
      "/strips/braces/2/number",
      /at most/,
    ],
    [
      "with a brace of no number",
      withStrips(buns, { braces: [{ over: "buns", number: "36" }] }),
      "/strips/braces/0/number",
      /or "\?"/,
    ],
    ["that cuts units", { ...shells, operations: { cut: {} } }, "/operations/cut", /by a size/],
    [
      "that cuts a whole and takes nothing",
      { ...beads, operations: { cut: {} } },
      "/operations/cut",
      /take beside it/,
    ],
    [
      "that takes from pieces",
      { ...buns, operations: { cut: {}, take: {} } },
      "/operations/take",
      /cut into parts/,
    ],
    [
      "that takes from a whole cut twice and never cuts",
      { ...beads, operations: { take: {} } },
      "/operations/take",
      /cut beside it/,
    ],
    [
      "that writes in no unit",
      { ...buns, operations: { write: { numbers: [5] } } },
      "/operations/write",
      /not told/,
    ],
    [
      "that writes one number twice",
      { ...shells, operations: { write: { numbers: [9, 9] } } },
      "/operations/write/numbers/1",
      /its own/,
    ],
    [
      "that supposes nothing",
      { ...buns, operations: { suppose: {} } },
      "/operations/suppose",
      /or a "\?"/,
    ],
    ["that plays add", { ...buns, operations: { add: [] } }, "/operations/add", /no member/],
    ["with two goals", { ...beads, goal: { value: {}, pieces: {} } }, "/goal", /one goal/],
    ["that asks no number", { ...buns, goal: { value: {} } }, "/goal/value", /a brace/],
    [
      "that asks the pieces of a whole",
      { ...beads, goal: { pieces: { bar: "beads" } } },
      "/goal/pieces/bar",
      /by a size/,
    ],
    [
      "that counts what is left over by a word",
      { ...buns, goal: { pieces: { bar: "buns", rest: "yes" } } },
      "/goal/pieces/rest",
      /true or false/,
    ],
    ["that tells a unit of none", withStrips(buns, { unit: 5 }), "/strips/unit", /strip of units/],
    [
      "of parts that are no whole number",
      withStrips(beads, { braces: [{ over: "beads", number: 40 }], options: undefined }),
      "/strips/bars/0/into",
      /whole numbers/,
    ],
    [
      "of a unit that is no whole number",
      withStrips(shells, { braces: [{ over: "mia", number: 27 }] }),
      "/strips/bars/0",
      /whole numbers/,
    ],
    [
      "of a run told with no whole amount",
      withStrips(shells, {
        braces: [
          { over: "mia", number: 36 },
          { more: "ben", than: "mia", number: "?" },
        ],
      }),
      "/strips/braces/1",
      /whole number/,
    ],
    [
      "of a size past the strip",
      withStrips(buns, { bars: [{ id: "buns", by: 40 }] }),
      "/strips/bars/0/by",
      /holds/,
    ],
    [
      "of more pieces than a panel shows",
      withStrips(buns, { bars: [{ id: "buns", by: 2 }] }),
      "/strips/bars/0",
      /at most 12 parts/,
    ],
    [
      "of units too thin beside the longest strip",
      withStrips(shells, {
        bars: [
          { id: "ben", units: 1 },
          { id: "mia", units: 4, more: 200 },
        ],
        braces: [{ over: "ben", number: 9 }],
      }),
      "/strips/bars/0",
      /12th/,
    ],
    [
      "of a whole too short beside the longest strip",
      withStrips(beads, {
        bars: [
          { id: "beads", into: [{ parts: 2 }, { parts: 3 }] },
          { id: "more", more: 200 },
        ],
        braces: [{ over: "beads", number: 42 }],
      }),
      "/strips/bars/0",
      /24th/,
    ],
  ])("%s", (_what, scene, path, message) => {
    const { goal, ...rest } = scene as { goal?: unknown };
    // A scene refused for its strips may lose the "?" its goal reads: the goal is left out then.
    const own = path.startsWith("/goal") || goal === undefined ? scene : rest;
    const errors = errorsOf(JSON.parse(JSON.stringify(own)));
    expect(errors.map((error) => error.path)).toContain(path);
    expect(errors.find((error) => error.path === path)?.message).toMatch(message);
  });

  test("with more states than the kind proves", () => {
    const strip = (id: string) => ({ id, into: [{ parts: 4 }, { parts: 3 }, { parts: 2 }] });
    const told = (id: string) => ({ over: id, number: 48 });
    const scene = {
      strips: { bars: [strip("a"), strip("b"), strip("c")], braces: ["a", "b", "c"].map(told) },
      operations: { cut: {}, take: {} },
    };
    expect(errorsOf(scene)).toEqual([
      { path: "/operations", message: `at most ${limit} states of the scene` },
    ]);
    const two = { ...scene.strips, bars: scene.strips.bars.slice(0, 2) };
    expect(errorsOf({ ...scene, strips: { ...two, braces: two.braces.slice(0, 2) } })).toEqual([]);
  });
});

describe("what the numbers of a scene come to", () => {
  test("is found through what every brace tells, one from another", () => {
    const { amounts } = read({
      strips: {
        bars: [
          { id: "ann", units: 2, more: 5 },
          { id: "bo", into: [{ parts: 4, taken: 3 }] },
        ],
        braces: [
          { all: true, number: 45 },
          { left: "bo", number: 5 },
          { taken: "bo", number: 15 },
          { over: "ann", number: "?" },
        ],
      },
      goal: { value: {} },
    });
    expect(amounts.unit).toBe(10);
    expect(Object.fromEntries(amounts.whole)).toEqual({ ann: 25, bo: 20 });
    expect(amounts.braces).toEqual([45, 5, 15, 25]);
  });

  test("is each part of a rest cut to tenths, against a count of the whole", () => {
    let asked = 0;
    for (const [parts, taken] of [
      [8, 3],
      [10, 7],
      [9, 4],
      [6, 1],
      [7, 6],
    ] as const) {
      for (const next of [2, 3]) {
        if (parts * next > 24) continue;
        // One part of the second cut of the rest holds as many things as there are parts first.
        const [each, whole] = [parts - taken, parts * next];
        const scene = (brace: Json) => ({
          strips: {
            bars: [{ id: "w", into: [{ parts, taken }, { parts: next }] }],
            braces: [
              // No two braces stand over one thing.
              ...("taken" in brace ? [] : [{ taken: "w", cut: 1, number: "share" }]),
              { left: "w", number: each * (next - 1) },
              { ...brace, number: "?" },
            ],
          },
          goal: { value: {} },
        });
        for (const [brace, answer] of [
          [{ over: "w" }, whole],
          [{ one: "w", cut: 1 }, next],
          [{ one: "w", cut: 2 }, each],
          [{ taken: "w", cut: 1 }, taken * next],
          [{ left: "w", after: 1 }, each * next],
        ] as const) {
          asked += 1;
          expect(prove(bars, scene(brace), "0"), JSON.stringify(brace)).toMatchObject({
            key: answer,
          });
        }
      }
    }
    expect(asked).toBe(40);
  });

  test("is the part that is the same, against every split of the two numbers told", () => {
    let asked = 0;
    for (const [a, b] of [
      [1, 2],
      [3, 5],
      [0, 3],
      [2, 7],
    ] as const) {
      for (const unit of [4, 5, 10]) {
        for (const same of [5, 12, 20]) {
          const strip = (id: string, units: number) => ({
            id,
            more: "same",
            ...(units === 0 ? {} : { units }),
          });
          const told = [a * unit + same, b * unit + same];
          const scene = {
            strips: {
              bars: [strip("mia", a), strip("leo", b)],
              braces: [
                { over: "mia", number: told[0] },
                { over: "leo", number: told[1] },
                { same: "leo", number: "?" },
              ],
            },
            goal: { value: {} },
          };
          const found = [];
          for (let one = 1; one <= 100; one++) {
            const left = (told[0] as number) - a * one;
            if (left > 0 && left === (told[1] as number) - b * one) found.push(left);
          }
          expect(found).toEqual([same]);
          expect(prove(bars, scene, "0"), JSON.stringify(scene)).toMatchObject({ key: same });
          asked += 1;
        }
      }
    }
    expect(asked).toBe(36);
    expect(read(parcels).amounts).toMatchObject({ unit: 10, same: 20, braces: [50, 70, 20] });
  });

  const shown = (scene: Json, supposed: Parameters<typeof tried>[1]) => {
    const { unit, braces, broken } = tried(read(scene), supposed);
    return {
      unit: unit === null ? null : fractionText(unit),
      braces: braces.map(fractionText),
      broken,
    };
  };

  test("under a number supposed is worked out, and the brace it breaks named", () => {
    expect(shown(shells, { unit: 9 })).toEqual({ unit: "9", braces: ["27", "36"], broken: null });
    expect(shown(shells, { unit: 7 })).toEqual({ unit: "7", braces: ["21", "28"], broken: 0 });
    expect(shown(shells, { asked: 31 })).toEqual({
      unit: "31/4",
      braces: ["93/4", "31"],
      broken: 0,
    });
    expect(shown(beads, { asked: 14 }).broken).toBeNull();
    expect(shown(beads, { asked: 7 })).toEqual({ unit: null, braces: ["21", "7"], broken: 0 });
    // The part that is the same settles the unit by the first number told, and breaks the second.
    expect(shown(parcels, { asked: 20 })).toMatchObject({ unit: "10", broken: null });
    expect(shown(parcels, { asked: 5 })).toMatchObject({ unit: "15", broken: 1 });
    expect(shown(parcels, { unit: 10 })).toMatchObject({ unit: "10", broken: null });
  });

  test('under a number the others leave nothing of names the "?" itself', () => {
    const more = withStrips(shells, {
      bars: [
        { id: "ben", units: 3 },
        { id: "mia", units: 3, more: 6 },
      ],
      braces: [
        { over: "ben", number: 27 },
        { more: "mia", than: "ben", number: "?" },
      ],
    });
    expect(shown(more, { asked: 6 })).toEqual({ unit: "9", braces: ["27", "6"], broken: null });
    expect(shown(more, { asked: 9 })).toEqual({ unit: "9", braces: ["27", "9"], broken: 1 });
    // The unit told settles the "?" too, and a sum that leaves less than one in a unit breaks it.
    const trays = {
      strips: {
        bars: [{ id: "trays", units: 4 }],
        unit: 9,
        braces: [{ over: "trays", number: "?" }],
      },
      operations: { suppose: {} },
    };
    expect(shown(trays, { asked: 36 })).toEqual({ unit: "9", braces: ["36"], broken: null });
    expect(shown(trays, { asked: 13 })).toEqual({ unit: "9", braces: ["13"], broken: 0 });
    const parts = {
      strips: {
        bars: [{ id: "w", into: [{ parts: 4 }] }],
        braces: [
          { left: "w", number: 12 },
          { over: "w", number: "?" },
        ],
      },
      operations: { suppose: {} },
    };
    expect(shown(parts, { asked: 16 }).broken).toBeNull();
    expect(shown(parts, { asked: 15 }).broken).toBe(0);
  });

  test("refuse a part beside the equal ones too thin for its number", () => {
    const more = (n: number, unit: number) => ({
      strips: { bars: [{ id: "a", units: 3, more: n }], unit },
    });
    expect(errorsOf(more(2, 12))).toEqual([]);
    expect(errorsOf(more(1, 12))).toEqual([
      {
        path: "/strips/bars/0/more",
        message: "a part no thinner than a 24th of the longest strip",
      },
    ]);
    expect(errorsOf(more(10, 30))).toEqual([]);
    expect(errorsOf(more(10, 40))[0]?.message).toMatch(/12th/);
  });

  test("refuse parts too thin for a number of four figures", () => {
    const units = (count: number, whole: number, more: object = {}) => ({
      strips: {
        bars: [{ id: "a", units: count }],
        braces: [
          { over: "a", number: whole },
          { over: "a", from: 1, to: 1, number: "?" },
        ],
      },
      ...more,
    });
    const thin = (most: number) => ({
      path: "/strips/bars/0",
      message: `equal parts no thinner than a ${most}th of the longest strip`,
    });
    expect(errorsOf(units(9, 9900))).toEqual([]);
    expect(errorsOf(units(10, 10_000))).toEqual([thin(9)]);
    // Parts of three figures go on to twelve, but not where the learner may write four in them.
    const write = (n: number) => ({ operations: { write: { numbers: [800, n] } } });
    expect(errorsOf(units(12, 9600, write(700)))).toEqual([]);
    for (const n of [1000, 1200]) {
      expect(errorsOf(units(12, 9600, write(n)))).toEqual([thin(9)]);
    }
    // Beside a brace by all the strips, whose number takes of their width, fewer.
    const beside = (count: number) => ({
      strips: {
        bars: [
          { id: "a", units: count },
          { id: "b", more: 1100 },
        ],
        unit: 1100,
        braces: [{ all: true, number: "?" }],
      },
    });
    expect(errorsOf(beside(7))).toEqual([]);
    expect(errorsOf(beside(8))[0]).toEqual(thin(7));
    // So are the pieces of a size and a part beside the units.
    const by = (size: number) => ({
      strips: { bars: [{ id: "a", by: size }], braces: [{ over: "a", number: 10_000 }] },
    });
    expect(errorsOf(by(1200))).toEqual([]);
    expect(errorsOf(by(1000))).toEqual([thin(9)]);
    const more = (n: number) => ({
      strips: { bars: [{ id: "a", units: 1, more: n }], unit: 8900 },
    });

    expect(errorsOf(more(1100))[0]).toMatchObject({ path: "/strips/bars/0/more" });
    expect(errorsOf({ strips: { bars: [{ id: "a", units: 1, more: 1100 }], unit: 8800 } })).toEqual(
      [],
    );
  });
});

describe("the moves on strips", () => {
  test("refuse what is no move and an operation of the other mode", () => {
    const scene = read(beads);
    for (const move of [{}, null, { hop: 1 }, { cut: { bar: "beads" } }, { take: {} }]) {
      expect(plays(scene, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(plays(scene, { take: { from: "beads", thing: "bead", count: 1 } })).toBe(
      "op-not-in-scene",
    );
    expect(plays(scene, { pack: { count: 1 } })).toBe("op-not-in-scene");
    expect(plays(scene, { choose: "14" })).toBe("op-not-in-scene");
    expect(plays(scene, { suppose: { asked: 14 } })).toBe("op-not-in-scene");
    expect(plays(read(shells), { suppose: 9 })).toBe("not-a-move");
  });

  test("refuse a count past what is left by what is left, each reason only where it holds", () => {
    const [by, into] = [read(buns), read(beads)];
    const cut = (bar: string, count: number) => ({ cut: { bar, count } });
    expect(plays(by, cut("buns", 2), cut("buns", 9))).toBe("too-many");
    expect(plays(by, cut("buns", 7), cut("buns", 9))).toBe("short");
    expect(plays(into, cut("beads", 2))).toBe("too-many");
    expect(plays(into, cut("beads", 3))).toBe("too-many");
    expect(plays(into, cut("beads", 1), cut("beads", 2))).toBe("take-first");
  });

  test("take a supposition away with the next move, and hold it beside no number written", () => {
    const scene = read(shells);
    expect(plays(scene, { write: 3 }, { suppose: { unit: 9 } })).toEqual({
      written: null,
      supposed: { unit: 9 },
    });
    expect(plays(scene, { suppose: { unit: 9 } }, { write: 9 })).toEqual({
      written: 9,
      supposed: null,
    });
    expect(supposedIn(scene, { written: 3, supposed: { unit: 9 } })).toBeNull();
    const supposed = { written: null, supposed: { unit: 9 } };
    expect(stripsGraphState(scene, supposed)).toEqual({ written: null, supposed: null });
    expect(bars.meets(scene, supposed)).toBe(false);
  });

  test("read a state no move reaches as the start", () => {
    const scene = read(beads);
    const start = { cuts: { beads: [] } };
    for (const cuts of [{ beads: [3] }, { beads: [2, 0] }, { beads: "2" }, { beads: [0, 0] }, 7]) {
      const state = { cuts } as unknown as StripsState;
      expect(
        bars.play(scene, state, { cut: { bar: "beads", count: 1 } }, { version: 0, seed: "0" }),
      ).toMatchObject({ ok: true, state: { cuts: { beads: [0] } } });
    }
    expect(bars.start(scene)).toEqual(start);
    const some = { cuts: { buns: 9 } };
    expect(play(read(buns), some, { cut: { bar: "buns", count: 1 } })).toEqual({
      cuts: { buns: 1 },
    });
  });
});

describe("the graph of a scene of strips", () => {
  const named = (cuts: number[], numbers: number[] = []) => ({
    strips: {
      bars: [
        { id: "beads", into: cuts.map((parts) => ({ parts })) },
        ...(numbers.length > 0 ? [{ id: "ben", units: 1 }] : []),
      ],
      braces: [
        { over: "beads", number: 48 },
        ...(numbers.length > 0 ? [{ over: "ben", number: 48 }] : []),
        { left: "beads", number: "?" },
      ],
    },
    operations: {
      cut: {},
      take: {},
      ...(numbers.length > 0 ? { write: { numbers } } : {}),
    },
    goal: { value: {} },
  });

  // The measure the limit's comment gives: three cuts the scene names, and numbers to write.
  test.each([
    ["one cut", named([4]), 6],
    ["two cuts", named([4, 3]), 18],
    ["three cuts", named([4, 3, 2]), 36],
    ["three cuts and eight numbers", named([4, 3, 2], [48, 1, 2, 3, 4, 5, 6, 7]), 324],
    ["pieces of a size", buns, 8],
  ])("holds as many states as the reading counts: %s", (_what, scene, states) => {
    const at = read(scene);
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(states);
    const counted = played(at).reduce((n, strip) => n * statesOf(at, strip), 1);
    expect(counted * ((at.numbers?.length ?? 0) + 1)).toBe(states);
  });

  test("proves the number asked by the numbers it comes from", () => {
    expect(prove(bars, shells, "0")).toMatchObject({
      key: 36,
      witness: { unit: 9, bars: { ben: 9, mia: 36 } },
    });
    const told = { strips: { bars: [{ id: "ann", units: 2 }], unit: 4 } };
    expect(prove(bars, told, "0")).toEqual({ undecided: "no-goal" });
    expect(bars.asks?.(read(told))).toEqual({ key: "fewest" });
    expect(bars.meets(read(told), {})).toBe(false);
  });
});

describe("the parts of a scene of strips", () => {
  const scene = read({
    strips: {
      bars: [
        { id: "ben", units: 2, more: 6 },
        { id: "buns", by: 5 },
        { id: "cards", into: [{ parts: 2 }] },
      ],
      braces: [
        { over: "ben", number: 26 },
        { over: "buns", number: 12 },
        { over: "cards", number: 30 },
        { left: "cards", number: "?" },
      ],
      options: [
        { id: "15", label: "15" },
        { id: "28", label: "28" },
      ],
    },
    operations: { cut: {}, take: {}, write: { numbers: [10, 13] } },
    goal: { value: {} },
  });
  const ids = (hidden: readonly string[] = []) => parts(scene, hidden).map((part) => part.id);

  test("are the strips with their pieces, the braces, the buttons, the numbers and the options", () => {
    expect(ids()).toEqual([
      ...["ben", "ben-1", "ben-2", "ben-more"],
      ...["buns", "buns-1", "buns-2", "buns-rest"],
      ...["cards", "cards-1-1", "cards-1-2"],
      ...["brace-1", "brace-2", "brace-3", "brace-4"],
      ...["cut-buns", "cut-cards", "undo", "number-10", "number-13", "option-15", "option-28"],
    ]);
    expect(offered(scene)).toEqual(["option-15", "option-28"]);
  });

  test("lose what a step hides: an option, a number, a brace, a button, and undo with the last button", () => {
    const less = (...gone: string[]) => ids().filter((id) => !gone.includes(id));
    expect(ids(["option-15"])).toEqual(less("option-15"));
    expect(ids(["number-10"])).toEqual(less("number-10"));
    expect(ids(["cut-buns"])).toEqual(less("cut-buns"));
    expect(ids(["cut-buns", "cut-cards"])).toEqual(less("cut-buns", "cut-cards", "undo"));
    expect(ids(["brace-2"])).toEqual(less("brace-2"));
    const braces = ["brace-1", "brace-2", "brace-3", "brace-4"];
    expect(ids(braces)).toEqual(less(...braces));
    expect(ids(["ben", "ben-1", "brace-5", "undo"])).toEqual(ids());
  });
});

describe("the two modes as one kind", () => {
  const rows = {
    bars: {
      things: { duck: { picture: "duck" } },
      groups: [
        { id: "a", items: { duck: 3 } },
        { id: "b", items: { duck: 1 } },
      ],
      rows: "aligned",
    },
    goal: { total: {} },
  };

  test("answer a scene of things as its own kind does", () => {
    const one = bars.read(rows);
    expect(one).toEqual(things.read(rows));
    if (!one.ok || !isThings(one.scene)) throw new Error("a scene of things");
    const { scene } = one;
    const start = things.start(scene);
    expect(bars.start(scene)).toEqual(start);
    expect(bars.moves(scene, start)).toEqual(things.moves(scene, start));
    expect(bars.graphState?.(scene, start)).toBe(start);
    expect(bars.hasGoal(scene)).toBe(true);
    expect(bars.meets(scene, start)).toBe(things.meets(scene, start));
    expect(bars.asks?.(scene)).toEqual(things.asks?.(scene));
    const at = { version: 0, seed: "0" };
    for (const move of [
      { write: 3 },
      { cut: { bar: "a", count: 1 } },
      { take: { bar: "a", count: 1 } },
      { swap: { count: 1 } },
    ]) {
      expect(bars.play(scene, start, move as AnyMove, at)).toEqual({
        ok: false,
        reason: "op-not-in-scene",
      });
    }
    expect(bars.play(scene, start, null as unknown as AnyMove, at)).toEqual({
      ok: false,
      reason: "not-a-move",
    });
  });
});
