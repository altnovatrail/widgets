// Half circles on a figure of squared paper and on a line: what an area and a length come to, exact
// and with π its sign; what a scene is refused for, each at its place; what a learner's hand does
// and is refused; the length that stays wherever the dividing points go; what an option reads; the
// moves the solver gives next, within its limit; and a state from outside, whose marks the scene
// has no place for count as none.
import { describe, expect, test } from "vitest";
import { fraction } from "../../cores/arith.ts";
import { prove, stateGraph } from "../../cores/search.ts";
import type { Arcs } from "./arcs.ts";
import { arcsOf, type Halves, ordersOf, wayText } from "./halves.ts";
import { dots } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { piText, withPi, withPiText } from "./pi.ts";
import { answerText, type RoundsGoal, turnsOn } from "./rounds.ts";
import fork from "./vectors/circles-6-fork.json" with { type: "json" };
import first from "./vectors/circles-6-key-first.json" with { type: "json" };
import second from "./vectors/circles-6-key-second.json" with { type: "json" };
import moons from "./vectors/circles-6-moons.json" with { type: "json" };
import four from "./vectors/dots-arcs-four.json" with { type: "json" };
import more from "./vectors/dots-arcs-more.json" with { type: "json" };
import line from "./vectors/wheels-6-fork.json" with { type: "json" };
import shifted from "./vectors/wheels-6-key-shift.json" with { type: "json" };
import small from "./vectors/wheels-6-key-small.json" with { type: "json" };

type Members = Record<string, unknown>;

const read = (raw: unknown): Scene => {
  const one = dots.read(raw);
  if (!one.ok) throw new Error(JSON.stringify(one.errors));
  return one.scene;
};
const errorsOf = (raw: unknown) => {
  const one = dots.read(raw);
  return one.ok ? [] : one.errors.map(({ path, message }) => [path, message]);
};
const ctx = { version: 0, seed: "0" };
const played = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => {
    const one = dots.play(scene, state, move, ctx);
    if (!one.ok) throw new Error(`${JSON.stringify(move)}: ${one.reason}`);
    return one.state;
  }, dots.start(scene));
const reasonOf = (scene: Scene, move: unknown, state: State = dots.start(scene)) => {
  const one = dots.play(scene, state, move as Move, ctx);
  return one.ok ? undefined : one.reason;
};
const goalOf = (scene: Scene): RoundsGoal => (scene.goal as { rounds: RoundsGoal }).rounds;
const sumOfWay = (raw: unknown): string | null => {
  const scene = read(raw);
  return answerText(scene.rounds as Arcs | Halves, goalOf(scene));
};

const part = (side: string, at: number, radius: number, way: string) => ({ side, at, radius, way });
const arcs = (told: Members, scene: Members = {}) => ({
  arcs: { sheet: [6, 4], parts: [part("left", 2, 1, "in"), part("right", 2, 1, "out")], ...told },
  ...scene,
});
const halves = (told: Members, scene: Members = {}) => ({
  halves: { length: 12, above: [4], ...told },
  ...scene,
});

describe("a number with π in it", () => {
  test("is written with the sign, whole or as a fraction, and never as a decimal", () => {
    expect(piText(fraction(1))).toBe("π");
    expect(piText(fraction(6))).toBe("6π");
    expect(piText(fraction(3, 2))).toBe("3π/2");
    expect(piText(fraction(-1, 2))).toBe("−π/2");
    expect(piText(fraction(0))).toBe("0");
    expect(withPiText(withPi(fraction(36), fraction(-2)))).toBe("36 − 2π");
    expect(withPiText(withPi(fraction(0), fraction(9)))).toBe("9π");
    expect(withPiText(withPi(fraction(24), fraction(0)))).toBe("24");
  });
});

describe("a figure with half circles", () => {
  test("has the area of its plain figure where its round parts cancel", () => {
    expect(sumOfWay(fork.scene)).toBe("6 × 6 = 36");
    expect(sumOfWay(moons.scene)).toBe("5 × 12 ÷ 2 = 30");
  });

  test("says what an area asked leaves of π, and which of the two figures is larger", () => {
    const odd = arcs({ parts: [part("left", 2, 2, "in"), part("top", 3, 1, "out")] });
    expect(errorsOf({ ...odd, goal: { area: {} } })).toEqual([
      ["/goal/area", "half circles that cancel and leave a whole number: it comes to 24 − 3π/2"],
    ]);
    expect(sumOfWay(more.scene)).toBe("40 − π/2 + 9π/2 = 40 + 4π");
  });

  test.each([
    ["no member", {}, "/arcs"],
    ["a sheet too wide", arcs({ sheet: [9, 4] }).arcs, "/arcs/sheet/0"],
    ["no half circle", arcs({ parts: [] }).arcs, "/arcs/parts"],
    ["a side of no name", arcs({ parts: [part("up", 2, 1, "in")] }).arcs, "/arcs/parts/0/side"],
    ["a way of no name", arcs({ parts: [part("left", 2, 1, "on")] }).arcs, "/arcs/parts/0/way"],
    [
      "a radius too great",
      arcs({ parts: [part("top", 3, 4, "out")] }).arcs,
      "/arcs/parts/0/radius",
    ],
    ["a middle off the grid", arcs({ parts: [part("top", 0, 1, "out")] }).arcs, "/arcs/parts/0/at"],
    ["a leg of no length", { triangle: [0, 4] }, "/arcs/triangle/0"],
    ["a triangle and a sheet", { triangle: [3, 4], sheet: [6, 4] }, "/arcs/sheet"],
  ])("refuses %s", (_, value, path) => {
    expect(errorsOf({ arcs: value }).map(([at]) => at)).toContain(path);
  });

  test("lets two hollows of two sides meet at a corner by none of their ground", () => {
    const near = [part("left", 2, 2, "in"), part("top", 2, 2, "in")];
    expect(errorsOf(arcs({ parts: near })).map(([at]) => at)).toEqual(["/arcs/parts/1"]);
    const clear = [part("left", 2, 1, "in"), part("top", 4, 1, "in")];
    expect(errorsOf(arcs({ parts: clear }))).toEqual([]);
  });
});

describe("a bulge moved", () => {
  const scene = read(second.scene);

  test("fills a hollow of its own radius alone, and goes back", () => {
    expect(reasonOf(scene, { fit: { bulge: 1, hollow: 2 } })).toBe("other-radius");
    const moved = played(scene, { fit: { bulge: 1, hollow: 1 } });
    expect(moved.fitted).toEqual([1, null]);
    expect(reasonOf(scene, { fit: { bulge: 1, hollow: 2 } }, moved)).toBe("moved");
    expect(reasonOf(scene, { fit: { bulge: 2, hollow: 1 } }, moved)).toBe("filled");
    expect(reasonOf(scene, { back: 2 }, moved)).toBe("not-moved");
    expect(reasonOf(scene, { back: 3 }, moved)).toBe("no-bulge");
    expect(reasonOf(scene, { back: "1" }, moved)).toBe("not-a-move");
    const back = dots.play(scene, moved, { back: 1 }, ctx);
    expect(back.ok && back.state.fitted).toEqual([null, null]);
  });

  test("answers once every hollow asked is filled, by any bulge of its radius", () => {
    const both = read(four.scene);
    const crossed = played(
      both,
      { fit: { bulge: 2, hollow: 1 } },
      { fit: { bulge: 1, hollow: 2 } },
    );
    expect(dots.meets(both, crossed)).toBe(true);
    expect(dots.meets(both, played(both, { fit: { bulge: 2, hollow: 1 } }))).toBe(false);
    const turned = { fitted: [null, null], dots: { above: null, below: null }, arcs: [] };
    expect(turnsOn(both.rounds as Arcs, turned, goalOf(both))).toHaveLength(4);
  });

  test("counts as none where a state from outside names what fits no hollow", () => {
    const start = dots.start(scene);
    for (const fitted of [[2, null], [9, null], ["1"], "1", [null, 1]]) {
      const from = { ...start, fitted } as unknown as State;
      expect(reasonOf(scene, { back: 1 }, from), JSON.stringify(fitted)).toBe("not-moved");
    }
    const twice = { ...start, fitted: [1, 1] } as unknown as State;
    const back = dots.play(scene, twice, { back: 1 }, ctx);
    expect(back.ok && back.state.fitted).toEqual([null, null]);
  });
});

describe("a bulge astray", () => {
  const parts = [part("left", 4, 2, "in"), part("right", 4, 2, "in"), part("top", 4, 2, "out")];
  const scene = read(
    arcs({ sheet: [8, 8], parts }, { operations: { fit: {} }, goal: { fitted: [1] } }),
  );
  const next = (...moves: Move[]) => {
    const { fitted } = played(scene, ...moves);
    const turned = { fitted: fitted as number[], dots: { above: null, below: null }, arcs: [] };
    return turnsOn(scene.rounds as Arcs, turned, goalOf(scene));
  };

  test("in a hollow not asked, is taken back before it fills the one asked", () => {
    expect(next({ fit: { bulge: 1, hollow: 2 } })).toEqual([{ back: 1 }]);
    expect(next({ fit: { bulge: 1, hollow: 2 } }, { back: 1 })).toEqual([
      { fit: { bulge: 1, hollow: 1 } },
    ]);
    expect(next({ fit: { bulge: 1, hollow: 1 } })).toEqual([]);
  });
});

describe("a line with half circles", () => {
  test.each([
    ["no half circles", { length: 12 }, "/halves"],
    ["a line too short", { length: 3, above: [] }, "/halves/length"],
    ["a line too long", { length: 25, above: [] }, "/halves/length"],
    ["a point at its end", { length: 12, above: [12] }, "/halves/above/0"],
    ["five points", { length: 12, above: [1, 2, 3, 4, 5] }, "/halves/above"],
    ["points out of order", { length: 12, below: [5, 3] }, "/halves/below/1"],
    ["a sum of false", { length: 12, above: [4], sum: false }, "/halves/sum"],
    [
      "a length told of no half circle",
      { length: 12, above: [4], told: ["above-3"] },
      "/halves/told/0",
    ],
    [
      "a length told twice",
      { length: 12, above: [4], told: ["above-1", "above-1"] },
      "/halves/told/1",
    ],
    ["a unit that is no word", { length: 12, above: [4], unit: "m2" }, "/halves/unit"],
  ])("refuses %s", (_, value, path) => {
    expect(errorsOf({ halves: value }).map(([at]) => at)).toEqual([path]);
  });

  test("is as long round wherever its points stand, and each side as the other", () => {
    for (let length = 4; length <= 24; length += 1) {
      const whole = wayText([fraction(length, 2)]);
      for (let a = 1; a < length - 1; a += 1) {
        for (let b = a + 1; b < length; b += 3) {
          const one = read(halves({ length, above: [a, b], below: [] })).rounds as Halves;
          const sides = (["above", "below"] as const).map((side) =>
            wayText(arcsOf(one, one.dots, side).map(({ pi }) => pi)),
          );
          expect(sides[0]?.endsWith(` = ${whole}`), sides[0]).toBe(true);
          expect(sides[1]).toBe(whole);
        }
      }
    }
  });

  test("asks a way of a whole number of π: a side, a piece, or there and back", () => {
    const asked = (way: string, told: Members = {}) => halves(told, { goal: { way } });
    expect(sumOfWay(asked("above"))).toBe("2π + 4π = 6π");
    expect(sumOfWay(asked("above-2"))).toBe("4π");
    expect(sumOfWay(asked("both", { below: [3] }))).toBe("2π + 4π + 3π/2 + 9π/2 = 12π");
    expect(errorsOf(asked("below-1", { below: [3] }))).toEqual([
      ["/goal/way", "a whole number of π: it comes to 3π/2"],
    ]);
    expect(errorsOf(asked("both")).map(([at]) => at)).toEqual(["/goal/way"]);
    expect(errorsOf(asked("below")).map(([at]) => at)).toEqual(["/goal/way"]);
  });
});

describe("a dividing point moved", () => {
  const scene = read(shifted.scene);

  test("goes between its neighbours, and answers at any order of the pieces asked", () => {
    expect(reasonOf(scene, { shift: { dot: "dot-above-1", to: 6 } })).toBe("past-dot");
    expect(reasonOf(scene, { shift: { dot: "dot-above-1", to: 12 } })).toBe("no-place");
    const done = (...places: [number, number]) => {
      const [one, two] = places;
      const state = played(
        scene,
        { shift: { dot: "dot-above-2", to: two } },
        { shift: { dot: "dot-above-1", to: one } },
      );
      return dots.meets(scene, state);
    };
    for (const [one, two] of ordersOf([3, 4, 5]) as [number, number][]) {
      expect(done(one, two), `${one}, ${two}`).toBe(true);
    }
    expect(done(3, 8)).toBe(true);
    expect(done(4, 8)).toBe(false);
  });

  test("leads to an order from every place of the points, by moves that the rules take", () => {
    const rounds = scene.rounds as Halves;
    for (let a = 1; a < 11; a += 1) {
      for (let b = a + 1; b < 12; b += 1) {
        let state = { ...dots.start(scene), dots: { above: [a, b], below: [] } } as State;
        for (let step = 0; !dots.meets(scene, state); step += 1) {
          expect(step, `from ${a} and ${b}`).toBeLessThan(4);
          const turned = { fitted: [], arcs: [], dots: state.dots as Halves["dots"] };
          const [move] = turnsOn(rounds, turned, goalOf(scene));
          const one = dots.play(scene, state, move as Move, ctx);
          if (!one.ok) throw new Error(one.reason);
          state = one.state;
        }
      }
    }
  });

  test("stands as the scene began where a state from outside puts it at no place", () => {
    const start = dots.start(scene);
    for (const above of [[6, 2], [0, 6], [2, 12], [2], [2.5, 6], "2,6"]) {
      const from = { ...start, dots: { above, below: [] } } as unknown as State;
      expect(reasonOf(scene, { shift: { dot: "dot-above-1", to: 2 } }, from)).toBe("there");
    }
  });

  test("counts every order of the pieces, whichever of them leads on to which", () => {
    for (const [length, above] of [
      [5, [1, 2]],
      [9, [4, 5]],
      [8, [1, 2, 3]],
    ] as const) {
      for (let a = 1; a < length; a += 1) {
        for (let b = a; b < length - a; b += 1) {
          const rest = length - a - b;
          const pieces = above.length === 2 ? [a, b, rest] : [a, b, 1, rest - 1];
          const raw = halves({ length, above }, { operations: { shift: {} }, goal: { pieces } });
          if (!dots.read(raw).ok) continue;
          const proof = prove(dots, raw, "0");
          if (!("key" in proof)) throw new Error(JSON.stringify(proof));
          expect(proof.key, `${length}: ${pieces}`).toBe(ordersOf(pieces).length);
        }
      }
    }
  });

  test("has every order of the most pieces within the limit of states", { timeout: 60_000 }, () => {
    const graphOf = (length: number, above: number[], pieces: number[]) =>
      stateGraph(
        dots,
        { halves: { length, above }, operations: { shift: {} }, goal: { pieces } },
        "0",
      );
    // Two pieces alike among five: sixty orders, as many as a goal may ask.
    for (const [above, pieces] of [
      [
        [1, 2, 3, 4],
        [3, 4, 5, 6, 6],
      ],
      [
        [20, 21, 22, 23],
        [1, 2, 3, 9, 9],
      ],
      [
        [4, 9, 14, 19],
        [1, 1, 6, 7, 9],
      ],
    ] as const) {
      const graph = graphOf(24, [...above], [...pieces]);
      if (!graph.ok) throw new Error(JSON.stringify(graph));
      expect(graph.graph.nodes.length).toBeLessThan(dots.limit / 2);
    }
    expect(
      errorsOf({
        halves: { length: 20, above: [1, 2, 3, 4] },
        operations: { shift: {} },
        goal: { pieces: [2, 3, 4, 5, 6] },
      }),
    ).toEqual([["/goal/pieces", "pieces of at most 60 orders, each of which answers"]]);
  });
});

describe("a half circle's length written", () => {
  const scene = read(small.scene);
  const write = (at: string, pi: number): Move => ({ arc: { at, pi } });

  test("is kept in the picture's order, in place of another, and let go by the very same", () => {
    const state = played(scene, write("above-3", 3), write("above-1", 4), write("above-1", 1));
    expect(state.arcs).toEqual([
      { at: "above-1", pi: 1 },
      { at: "above-3", pi: 3 },
    ]);
    expect(dots.meets(scene, state)).toBe(false);
    const all = dots.play(scene, state, write("above-2", 2), ctx);
    expect(all.ok && dots.meets(scene, all.state)).toBe(true);
    const gone = dots.play(scene, state, write("above-3", 3), ctx);
    expect(gone.ok && gone.state.arcs).toEqual([{ at: "above-1", pi: 1 }]);
  });

  test("counts as none where a state from outside writes what the scene has no place for", () => {
    const start = dots.start(scene);
    const arcs = [{ at: "below-1", pi: 6 }, { at: "above-1", pi: 5 }, { at: "above-9", pi: 1 }, 7];
    const one = dots.play(scene, { ...start, arcs } as unknown as State, write("above-2", 2), ctx);
    expect(one.ok && one.state.arcs).toEqual([{ at: "above-2", pi: 2 }]);
  });
});

describe("how an option reads half circles", () => {
  test("is the lengths it takes, each side whole, in halves of π", () => {
    const scene = read(line.scene);
    const taken = (value: unknown) => reasonOf(scene, { suppose: { taken: value } });
    expect(taken({ above: ["4"], below: ["3/2", "5/2"] })).toBeUndefined();
    expect(taken({ above: ["8/2"] })).toBe("not-a-move");
    expect(taken({ below: ["3"] })).toBe("no-arc");
    expect(taken({ above: ["1/3"] })).toBe("not-a-move");
    expect(taken({ above: ["0"] })).toBe("not-a-move");
    expect(taken({ above: ["49"] })).toBe("not-a-move");
    expect(taken({ above: [4] })).toBe("not-a-move");
    expect(taken({})).toBe("not-a-move");
    expect(taken([])).toBe("not-a-move");
    expect(reasonOf(scene, { suppose: { counted: { bulges: [1], hollows: [] } } })).toBe(
      "not-a-move",
    );
  });

  test("is the half circles of a figure it counts, each once", () => {
    const scene = read(fork.scene);
    const counted = (bulges: unknown, hollows: unknown) =>
      reasonOf(scene, { suppose: { counted: { bulges, hollows } } });
    expect(counted([1], [1, 2])).toBeUndefined();
    expect(counted([1, 1], [])).toBe("no-bulge");
    expect(counted([], [3])).toBe("no-hollow");
    expect(counted([], [])).toBe("not-a-move");
    expect(counted("1", [])).toBe("not-a-move");
    expect(
      reasonOf(read(first.scene), { suppose: { counted: { bulges: [1], hollows: [] } } }),
    ).toBe("op-not-in-scene");
  });
});

describe("what a goal and an operation need of half circles", () => {
  test.each([
    [
      "hollows of the figure",
      arcs({}, { operations: { fit: {} }, goal: { fitted: [2] } }),
      "/goal/fitted",
    ],
    ["hollows named", arcs({}, { operations: { fit: {} }, goal: { fitted: [] } }), "/goal/fitted"],
    ["fit under it", arcs({}, { goal: { fitted: [1] } }), "/goal/fitted"],
    ["arc under it", halves({}, { goal: { written: {} } }), "/goal/written"],
    ["nothing in written", halves({}, { goal: { written: { all: true } } }), "/goal/written/all"],
    ["a figure for its area", halves({}, { goal: { area: {} } }), "/goal/area"],
    ["a line for its way", arcs({}, { goal: { way: "above" } }), "/goal/way"],
    [
      "as many pieces as the line has",
      halves({}, { operations: { shift: {} }, goal: { pieces: [12] } }),
      "/goal/pieces",
    ],
    [
      "pieces that are numbers",
      halves({}, { operations: { shift: {} }, goal: { pieces: [0, 12] } }),
      "/goal/pieces/0",
    ],
    [
      "a point with room",
      halves({ length: 4, above: [1, 2, 3] }, { operations: { shift: {} } }),
      "/operations/shift",
    ],
    [
      "a way of more than one half circle whose point moves",
      halves({}, { operations: { shift: {}, choose: {} }, box: [2, 4], goal: { way: "above-1" } }),
      "/operations/shift",
    ],
    [
      "no number to choose beside pieces to make",
      halves({}, { operations: { shift: {}, choose: {} }, box: [2, 4], goal: { pieces: [5, 7] } }),
      "/operations/choose",
    ],
    [
      "no number to choose beside hollows to fill",
      arcs({}, { operations: { fit: {}, choose: {} }, box: [2, 4], goal: { fitted: [1] } }),
      "/operations/choose",
    ],
    ["a line to move points of", arcs({}, { operations: { shift: {} } }), "/operations/shift"],
    ["a line to write on", arcs({}, { operations: { arc: {} }, box: [1] }), "/operations/arc"],
    ["a box to write from", halves({}, { operations: { arc: {} } }), "/operations/arc"],
    [
      "a tap of the box for arc alone",
      halves({}, { operations: { arc: {}, choose: {} }, box: [2, 4] }),
      "/operations/arc",
    ],
    [
      "a half circle left to write",
      halves({ above: [3] }, { operations: { arc: {} }, box: [2, 4] }),
      "/operations/arc",
    ],
  ])("is %s", (_, raw, path) => {
    expect(errorsOf(raw).map(([at]) => at)).toContain(path);
  });
});
