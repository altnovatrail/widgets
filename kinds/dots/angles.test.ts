// The angles of points and lines: what the scenes of a lesson come to, from what each tells and
// whatever its drawing; what a scene is refused for, each at its place; what a learner's hand does
// and is refused; what an option lays; the move the solver gives next; and a state from outside,
// whose marks the scene has no place for count as none.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { stateGraph } from "../../cores/search.ts";
import { type Angles, heading, turnTo } from "./angles.ts";
import { nextMark, unmarked } from "./anglesPlay.ts";
import { dots } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import led from "./vectors/angles-6-key-led.json" with { type: "json" };
import outer from "./vectors/angles-6-key-outer.json" with { type: "json" };
import letters from "./vectors/angles-6-letters-filled.json" with { type: "json" };
import riddle from "./vectors/angles-6-riddle.json" with { type: "json" };
import carryLed from "./vectors/dots-angles-carry-led.json" with { type: "json" };
import parallel from "./vectors/dots-angles-parallel.json" with { type: "json" };
import fork from "./vectors/isosceles-6-fork.json" with { type: "json" };
import carry from "./vectors/isosceles-6-key-carry.json" with { type: "json" };
import rest from "./vectors/isosceles-6-key-rest.json" with { type: "json" };
import ticks from "./vectors/isosceles-6-key-sides.json" with { type: "json" };
import tip from "./vectors/isosceles-6-tip.json" with { type: "json" };

type Told = { readonly [member: string]: unknown };

const read = (raw: unknown): Scene => {
  const one = dots.read(raw);
  if (!one.ok) throw new Error(JSON.stringify(one.errors));
  return one.scene;
};
const errorsOf = (raw: unknown) => {
  const one = dots.read(raw);
  return one.ok ? [] : one.errors;
};
const anglesOf = (raw: unknown): Angles => read(raw).angles as Angles;
const ctx = { version: 0, seed: "0" };
const played = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => {
    const one = dots.play(scene, state, move, ctx);
    if (!one.ok) throw new Error(`${JSON.stringify(move)}: ${one.reason}`);
    return one.state;
  }, dots.start(scene));
const reasonOf = (scene: Scene, state: State, move: unknown) => {
  const one = dots.play(scene, state, move as Move, ctx);
  return one.ok ? undefined : one.reason;
};
/** What each angle marked comes to, by its name. */
const degreesOf = (angles: Angles) =>
  Object.fromEntries(angles.corners.map(({ at }, i) => [at, angles.worked[i]?.value.num ?? null]));

// A triangle ABC of 70, 60 and 50 degrees with its side AC led on to D.
const points = { A: [0, 573], B: [209, 0], C: [690, 573], D: [1000, 573] };
const lines = ["AB", "BC", "ACD"];
const triangle = (told: Told) => ({ angles: { points, lines, ...told } });

describe("what the angles come to", () => {
  test("is the third angle of a triangle, and the two angles beside each other on a line", () => {
    const told = [
      { at: "BAC", degrees: 70 },
      { at: "ABC", degrees: 60 },
      { at: "ACB" },
      { at: "DCB" },
    ];
    expect(degreesOf(anglesOf(triangle({ corners: told })))).toEqual({
      BAC: 70,
      ABC: 60,
      ACB: 50,
      DCB: 130,
    });
  });

  test("says which numbers told make it: both far angles, and no half turn", () => {
    const { angles } = read(riddle.scene);
    expect(angles?.worked[2]).toEqual({
      value: { num: 130, den: 1 },
      terms: [
        { of: 70, by: { num: 1, den: 1 } },
        { of: 60, by: { num: 1, den: 1 } },
      ],
      rest: { num: 0, den: 1 },
    });
  });

  test("is null where what is told does not settle it, and the scene stands while no goal asks it", () => {
    const told = [{ at: "BAC", degrees: 70 }, { at: "BCD" }];
    const scene = triangle({ corners: told });
    expect(degreesOf(anglesOf(scene))).toEqual({ BAC: 70, BCD: null });
    expect(errorsOf({ ...scene, goal: { angle: "BCD" } })).toEqual([
      { path: "/goal/angle", message: "an angle that what the scene tells settles" },
    ]);
  });

  test("of letters, is the letter's own number, so many times it", () => {
    const angles = anglesOf(letters.scene);
    expect(degreesOf(angles)).toEqual({ BAC: 24, ABC: 72, BCD: 96 });
  });

  test("is the same whichever way a line is written and an angle named", () => {
    const turned = {
      points,
      lines: ["BA", "CB", "DCA"],
      corners: [{ at: "CAB", degrees: 70 }, { at: "CBA", degrees: 60 }, { at: "DCB" }],
    };
    expect(degreesOf(anglesOf({ angles: turned }))).toMatchObject({ DCB: 130 });
  });

  test("gives two equal angles across from two equal sides, and the other way round", () => {
    const sides = anglesOf(rest.scene).sides;
    expect(sides.find(({ side }) => side === "EC")?.worked.value).toEqual({ num: 4, den: 1 });
    const { angles } = read(ticks.scene);
    const joined = angles?.triangles.find(({ points: all }) => all.join("") === "ABE");
    expect(joined?.equal?.map((side) => [...side].sort().join("")).sort()).toEqual(["AB", "BE"]);
  });

  test("of two regular figures side to side, is the rest of the turn halved", () => {
    expect(anglesOf(tip.scene).worked[0]?.value).toEqual({ num: 30, den: 1 });
  });

  test("names equal angles by the first of them, whatever the numbers are", () => {
    // BPQ equals APM across P, and CQP and DQN at the parallel line; APQ lies beside them.
    expect(anglesOf(parallel.scene).classes).toEqual([0, 0, 0, 0, 4]);
    // 50 and 50 told are one number, and no equal angles by themselves.
    expect(anglesOf(carry.scene).classes).toEqual([0, 1, 1]);
  });
});

describe("a picture is refused", () => {
  const corners = [{ at: "BAC", degrees: 70 }, { at: "ABC", degrees: 60 }, { at: "BCD" }];
  const cases: [string, Told, string, RegExp][] = [
    [
      "a point too near",
      { points: { ...points, E: [10, 573] } },
      "/points/E",
      /at least 80 from A/,
    ],
    ["a point named by two letters", { points: { ...points, AB: [500, 0] } }, "/points/AB", /cap/],
    ["a point past the picture", { points: { ...points, D: [1001, 573] } }, "/points/D/0", /1000/],
    ["a point of one number", { points: { ...points, D: [1000] } }, "/points/D", /2/],
    ["two points", { points: { A: [0, 0], B: [500, 0] } }, "/points", /3 to 9/],
    ["a point on no line", { lines: ["AB", "BC"] }, "/lines", /D is on none/],
    ["a line through a point it lacks", { lines: [...lines, "AE"] }, "/lines/3", /no E/],
    ["a line of one point twice", { lines: ["AB", "BC", "ACA"] }, "/lines/2", /once/],
    ["a line that bends", { lines: ["ABC", "CD"] }, "/lines/0", /straight/],
    ["points out of order on a line", { lines: ["AB", "BC", "ADC"] }, "/lines/2", /straight/],
    ["two lines over each other", { lines: [...lines, "CD"] }, "/lines/3", /one point at the/],
    ["a corner on one line", { corners: [{ at: "ACD" }] }, "/corners/0/at", /two lines/],
    ["a corner of no line", { corners: [{ at: "ABD" }] }, "/corners/0/at", /two lines/],
    ["a corner twice", { corners: [{ at: "BAC" }, { at: "DAB" }] }, "/corners/1", /once/],
    [
      "degrees and a letter",
      { corners: [{ at: "BAC", degrees: 70, letter: "x" }] },
      "/corners/0",
      /not both/,
    ],
    ["times and no letter", { corners: [{ at: "BAC", times: 2 }] }, "/corners/0/times", /letter/],
    ["another width", { corners: [{ at: "BAC", degrees: 50 }] }, "/corners/0", /they draw 70/],
    ["angles drawn apart", { corners, alike: [["BAC", "ABC"]] }, "/alike/0", /alike/],
    ["an angle alike not marked", { corners, alike: [["BAC", "ACB"]] }, "/alike/0/1", /marked/],
    [
      "an angle of two groups",
      {
        corners,
        alike: [
          ["BAC", "ABC"],
          ["ABC", "BCD"],
        ],
      },
      "/alike/1/0",
      /one group/,
    ],
    ["sides drawn apart", { equal: [["AB", "AC"]] }, "/equal/0", /one length/],
    ["a side of no line", { equal: [["AB", "BD"]] }, "/equal/0/1", /two points of one line/],
    ["lines that meet", { parallel: [["AB", "BC"]] }, "/parallel/0", /parallel/],
    ["a stretch in the middle", { ahead: ["AD"] }, "/ahead/0", /first or the last/],
    ["a whole line ahead", { ahead: ["AB"] }, "/ahead/0", /first or the last/],
    [
      "a length to no scale",
      {
        lengths: [
          { side: "AB", length: 6 },
          { side: "AC", length: 9 },
        ],
      },
      "/lengths/1",
      /one scale/,
    ],
    [
      "a length twice",
      {
        lengths: [
          { side: "AB", length: 6 },
          { side: "BA", length: 6 },
        ],
      },
      "/lengths/1",
      /once/,
    ],
    ["a unit of a digit", { unit: "m2" }, "/unit", /unit/],
    ["a figure not closed", { regular: ["ABD"] }, "/regular/0", /all round/],
    ["a figure of uneven sides", { regular: ["ABC"] }, "/regular/0", /equal sides/],
  ];
  test.each(cases)("for %s", (_what, told, at, message) => {
    const [error] = errorsOf(triangle(told));
    expect(error?.path).toBe(`/angles${at}`);
    expect(error?.message).toMatch(message);
  });

  test("for a regular figure whose angles are no whole number", () => {
    const seven = Object.fromEntries(
      [..."ABCDEFG"].map((name, i) => {
        const at = (by: number) => Math.round(500 + 490 * by);
        const turn = (i * 2 * Math.PI) / 7;
        return [name, [at(Math.cos(turn)), at(Math.sin(turn))]];
      }),
    );
    const round = ["AB", "BC", "CD", "DE", "EF", "FG", "GA"];
    const [error] = errorsOf({ angles: { points: seven, lines: round, regular: ["ABCDEFG"] } });
    expect(error).toEqual({
      path: "/angles/regular/0",
      message: "a figure of 3, 4, 5, 6, 8 sides, whose angles are whole",
    });
  });

  test("for numbers that cannot be all at once, where the last of them stands", () => {
    const far = [
      { at: "BAC", degrees: 70 },
      { at: "ABC", degrees: 61 },
      { at: "BCD", degrees: 130 },
    ];
    expect(errorsOf(triangle({ corners: far }))[0]?.path).toBe("/angles/corners/2/degrees");
  });

  test("for an angle or a side drawn far from what it comes to", () => {
    const equal = { A: [0, 866], B: [500, 0], C: [1000, 866] };
    const sides = ["AB", "BC", "AC"];
    const lettered = [
      { at: "BAC", letter: "x" },
      { at: "ABC", letter: "x", times: 2 },
      { at: "ACB", letter: "x", times: 3 },
    ];
    expect(errorsOf({ angles: { points: equal, lines: sides, corners: lettered } })).toEqual([
      {
        path: "/angles/corners/0",
        message: "points that draw BAC near 30 degrees, which it comes to: they draw 60",
      },
    ]);
    // Two angles of one letter are equal, and the sides across from them too, drawn a fifth apart.
    const low = { A: [0, 106], B: [543, 0], C: [1000, 106] };
    const same = [
      { at: "BAC", letter: "x" },
      { at: "ACB", letter: "x" },
    ];
    const lengths = [{ side: "AB", length: 10 }];
    expect(errorsOf({ angles: { points: low, lines: sides, corners: same, lengths } })).toEqual([
      {
        path: "/angles/lengths",
        message: "points that draw BC as long as it comes to, to the scale of AB",
      },
    ]);
  });

  test("for an operation with nothing to act on, or beside one that takes its taps", () => {
    const plays = (operations: Told, more: Told = {}, told: Told = {}) =>
      errorsOf({ ...triangle({ corners, ...told }), operations, ...more });
    expect(plays({ prolong: {} })[0]?.message).toMatch(/a stretch ahead/);
    expect(plays({}, {}, { ahead: ["CD"] })[0]?.path).toBe("/angles/ahead");
    expect(plays({ prolong: {}, tick: {} }, {}, { ahead: ["CD"] })[0]?.message).toMatch(/no tick/);
    expect(plays({ carry: {} })[0]?.message).toMatch(/one not told that are equal/);
    expect(plays({ fill: {} })[0]?.message).toMatch(/box/);
    const told = corners.slice(0, 2);
    const allTold = errorsOf({
      ...triangle({ corners: told }),
      box: [50, 60],
      operations: { fill: {} },
    });
    expect(allTold[0]?.message).toMatch(/degrees are not told/);
  });

  test("for a goal the picture cannot be asked", () => {
    const asked = (goal: Told, told: Told = { corners }) =>
      errorsOf({ ...triangle(told), goal })[0];
    expect(asked({ angle: "ACB" })?.message).toMatch(/corners marked/);
    expect(asked({ angle: "BAC" })?.message).toMatch(/not told/);
    expect(asked({ carry: "BCD" })?.message).toMatch(/equal to one told/);
    expect(asked({ prolong: "AB" })?.message).toMatch(/ahead of it/);
    expect(asked({ prolong: "BD" })?.message).toMatch(/two points of one line/);
    expect(asked({ "equal-sides": "ABC" })?.message).toMatch(/two of whose sides are equal/);
    expect(asked({ side: "AB" })?.message).toBe("a side that what the scene tells settles");
    const lengths = [{ side: "AB", length: 6 }];
    expect(asked({ side: "BA" }, { lengths })?.message).toMatch(/not told/);
    expect(errorsOf({ ...led.scene, operations: undefined })[0]).toBeDefined();
  });

  test("for a goal of a move its scene does not play", () => {
    const { operations: _carry, ...still } = carry.scene;
    expect(errorsOf(still)).toContainEqual({
      path: "/goal/carry",
      message: "the operation carry, which is the move asked",
    });
  });
});

describe("the learner's hand", () => {
  test("leads on every stretch ahead on a side's line, once", () => {
    const scene = read(parallel.scene);
    expect(played(scene, { prolong: "QP" }).led).toEqual(["MP", "QN"]);
    expect(reasonOf(scene, dots.start(scene), { prolong: "PQ1" })).toBe("no-side");
    expect(reasonOf(scene, dots.start(scene), { prolong: 3 })).toBe("no-side");
  });

  test("carries a known angle, whichever is named first, and takes it back", () => {
    const scene = read(carry.scene);
    const there = played(scene, { carry: { from: "BEA", to: "EAD" } });
    expect(there.carried).toEqual([{ from: "EAD", to: "BEA" }]);
    expect(dots.meets(scene, there)).toBe(true);
    const back = played(
      scene,
      { carry: { from: "EAD", to: "BEA" } },
      { carry: { from: "EAD", to: "AEB" } },
    );
    expect(back.carried).toEqual([]);
  });

  test("writes a number in place of one written, and a carried angle takes its place", () => {
    const scene = read(parallel.scene);
    const at = played(
      scene,
      { prolong: "PQ" },
      { fill: { at: "APM", degrees: 115 } },
      { carry: { from: "BPQ", to: "APM" } },
    );
    expect(at).toMatchObject({
      carried: [{ from: "BPQ", to: "APM" }],
      filled: [null, null, null, null, null],
    });
  });

  test("is refused a tick on a side not drawn, or on a whole line", () => {
    const { operations: _prolong, goal: _goal, ...still } = led.scene;
    const scene = read(ticks.scene);
    expect(reasonOf(scene, dots.start(scene), { tick: "BC" })).toBe("no-side");
    expect(errorsOf({ ...still, operations: { tick: {} } })[0]?.path).toBe("/angles/ahead");
  });
});

describe("an option lays", () => {
  test("two sides by their names in the picture's order, and only of a triangle settled", () => {
    const scene = read(fork.scene);
    expect(played(scene, { suppose: { equal: ["CB", "BA"] } }).supposed).toEqual({
      equal: ["AB", "BC"],
    });
    const open = read({
      ...triangle({ corners: [{ at: "BAC", degrees: 70 }] }),
      operations: { suppose: {} },
    });
    const both = { suppose: { equal: ["AB", "AC"] } };
    expect(reasonOf(open, dots.start(open), both)).toBe("no-triangle");
  });

  test("angles that come to a whole turn at the most", () => {
    const scene = read({
      ...triangle({ corners: [{ at: "BAC", degrees: 70 }] }),
      operations: { suppose: {} },
    });
    const laid = (degrees: unknown) => ({ suppose: { laid: { in: "BAC", degrees } } });
    expect(reasonOf(scene, dots.start(scene), laid([120, 120, 120]))).toBeUndefined();
    for (const wrong of [[120, 120, 121], [70, 1.5], [180], "70", [1, 2, 3, 4, 5]]) {
      expect(reasonOf(scene, dots.start(scene), laid(wrong))).toBe("not-a-move");
    }
  });
});

const next = (raw: unknown, ...moves: Move[]) => {
  const scene = read(raw);
  const { angles, goal } = scene;
  if (angles === null || goal === null || !("angles" in goal)) throw new Error("a goal");
  const state = moves.length === 0 ? dots.start(scene) : played(scene, ...moves);
  return nextMark(angles, scene.plays, { ...unmarked(angles), ...(state as object) }, goal.angles);
};

describe("the next move", () => {
  test("leads on from the stretch drawn beside the one ahead, carries, ticks and writes", () => {
    expect(next(led.scene)).toEqual([{ prolong: "BD" }]);
    expect(next(led.scene, { prolong: "BD" })).toEqual([]);
    // The stretch ahead is no part a finger sees, and names the side it leads on all the same.
    expect(next(led.scene, { prolong: "ED" })).toEqual([]);
    expect(next(carryLed.scene)).toEqual([{ prolong: "PQ" }]);
    expect(next(carryLed.scene, { prolong: "PQ" })).toEqual([
      { carry: { from: "BPQ", to: "DQN" } },
    ]);
    expect(next(ticks.scene)).toEqual([{ tick: "AB" }]);
    expect(next(ticks.scene, { tick: "AB" })).toEqual([{ tick: "BE" }]);
    expect(next(letters.scene)).toEqual([{ fill: { at: "BAC", degrees: 24 } }]);
    expect(next(letters.scene, { fill: { at: "BAC", degrees: 24 } })).toEqual([]);
    expect(next(outer.scene)).toEqual([]);
  });

  test("the whole way to each goal of marks meets it", () => {
    for (const raw of [led.scene, carryLed.scene, ticks.scene, letters.scene, parallel.scene]) {
      const scene = read(raw);
      const { angles, goal } = scene;
      if (angles === null || goal === null || !("angles" in goal)) throw new Error("a goal");
      let state = dots.start(scene);
      for (let moves = 0; moves < 4 && !dots.meets(scene, state); moves++) {
        const held = { ...unmarked(angles), ...(state as object) };
        const [move] = nextMark(angles, scene.plays, held, goal.angles);
        const one = dots.play(scene, state, move as Move, ctx);
        if (!one.ok) throw new Error(one.reason);
        state = one.state;
      }
      expect(dots.meets(scene, state)).toBe(true);
    }
  });
});

describe("the way from any state", () => {
  test("lets a side ticked by mistake go", () => {
    expect(next(ticks.scene, { tick: "AE" }, { tick: "AB" }, { tick: "BE" })).toEqual([
      { tick: "AE" },
    ]);
  });

  test("counts a number carried to the angle asked as written there, and a letter as none", () => {
    const both = {
      ...carry.scene,
      box: [50, 60],
      operations: { carry: {}, fill: {} },
      goal: { angle: "BEA" },
    };
    const scene = read(both);
    expect(dots.meets(scene, played(scene, { carry: { from: "EAD", to: "BEA" } }))).toBe(true);
    // The same picture with the equal angle told by a letter, its number by the other half.
    const lettered = structuredClone(both);
    lettered.angles.corners = [
      { at: "BAE", degrees: 50 },
      { at: "EAD", letter: "x" },
      { at: "BEA" },
    ] as typeof lettered.angles.corners;
    (lettered.angles as Record<string, unknown>).alike = [["BAE", "EAD"]];
    const half = read(lettered);
    const letter = played(half, { carry: { from: "EAD", to: "BEA" } });
    expect(dots.meets(half, letter)).toBe(false);
    expect(next(lettered, { carry: { from: "EAD", to: "BEA" } })).toEqual([
      { carry: { from: "EAD", to: "BEA" } },
    ]);
  });

  test("carries another equal angle in the place of the one carried", () => {
    const corners = [{ at: "BPQ", letter: "a" }, { at: "APM", degrees: 65 }, { at: "DQN" }];
    const scene = read({ ...carryLed.scene, angles: { ...carryLed.scene.angles, corners } });
    const first = { carry: { from: "APM", to: "DQN" } };
    const second = { carry: { from: "BPQ", to: "DQN" } };
    const led = { prolong: "PQ" };
    expect(played(scene, led, first).carried).toEqual([first.carry]);
    expect(played(scene, led, first, second).carried).toEqual([second.carry]);
    expect(played(scene, led, second, second).carried).toEqual([]);
  });

  test("leads on only the lines that hide the angles it carries, whichever of the two is hidden", () => {
    const ahead = { ...carryLed.scene.angles, ahead: ["AP", "QN", "MP"] };
    expect(next({ ...carryLed.scene, angles: ahead })).toEqual([{ prolong: "PQ" }]);
    const told = {
      ...carryLed.scene,
      angles: { ...carryLed.scene.angles, corners: [{ at: "BPQ" }, { at: "DQN", letter: "a" }] },
      goal: { carry: "BPQ" },
    };
    expect(next(told)).toEqual([{ prolong: "PQ" }]);
    expect(next(told, { prolong: "PQ" })).toEqual([{ carry: { from: "DQN", to: "BPQ" } }]);
  });
});

describe("the solver", () => {
  test("has a few states of any scene, whatever a hand may mark", () => {
    for (const { scene } of [
      riddle,
      led,
      letters,
      parallel,
      carryLed,
      fork,
      carry,
      rest,
      ticks,
      tip,
    ]) {
      const graph = stateGraph(dots, scene, "0");
      expect(graph.ok && graph.graph.nodes.length).toBeLessThanOrEqual(5);
    }
  });
});

describe("a state from outside", () => {
  test("holds no mark the scene has no place for, and a move from it plays on", () => {
    const scene = read(parallel.scene);
    const outside = {
      led: ["QN", "AB", 3],
      carried: [
        { from: "BPQ", to: "APM" },
        { from: "APM", to: "BPQ" },
        { from: "APQ", to: "CQP" },
        "DQN",
      ],
      filled: [65, 125, 999, "65"],
    } as unknown as State;
    const one = dots.play(scene, outside, { prolong: "PQ" } as Move, ctx);
    expect(one.ok && one.state).toMatchObject({
      led: ["MP", "QN"],
      carried: [{ from: "BPQ", to: "APM" }],
      filled: [null, null, null, null, null],
    });
    for (const state of [{}, { led: 1, carried: null, filled: {} }]) {
      const fresh = dots.play(scene, state as State, { prolong: "PQ" } as Move, ctx);
      expect(fresh.ok && (fresh.state as unknown as Json)).toMatchObject({ led: ["MP", "QN"] });
    }
  });
});

describe("a direction", () => {
  test("is the one the arrow has, in every eighth of the turn", () => {
    for (let i = 0; i < 360; i += 7) {
      const [dx, dy] = [Math.cos((i * Math.PI) / 180), Math.sin((i * Math.PI) / 180)];
      expect(Math.abs(turnTo(heading(dx, dy), i))).toBeLessThan(1e-4);
    }
  });
});
