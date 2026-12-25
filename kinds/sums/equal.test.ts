// A grid whose lines make one sum nobody tells: its goals and their witness, two lines at a time;
// what a number supposed gives the rest and the two lines that then differ, written out; the
// solver's steps; what the kind refuses; and its verdicts against grids filled at random.
import { describe, expect, test } from "vitest";
import { constraintsLimit } from "../../cores/constraints.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { limit, sums, workLimit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { answer, solvingSteps } from "./showings.ts";
import { type Supposition, supposition } from "./suppose.ts";

type Slot = number | null | "?";

/** The key of the lesson: a gap, 10 and 12 over 8 and the "?". */
const key: Slot[][] = [
  [null, 10, 12],
  [8, null, null],
  ["?", null, null],
];

const scene = (slots: readonly (readonly Slot[])[], more: object = {}, diagonals = true) => ({
  magic: { shape: "grid", slots, equal: true, ...(diagonals ? { diagonals } : {}) },
  box: [13, 14, 17, 22],
  goal: { value: "slot-7" },
  ...more,
});

const read = (input: unknown): Scene => {
  const r = sums.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = sums.read(input);
  return r.ok ? [] : r.errors;
};

const asks = (input: unknown) => sums.asks?.(read(input));

/** What a supposition lays at a scene's start, over the moves played before it. */
function supposed(input: unknown, at: string, number: number, ...before: Move[]): Supposition {
  const s = read(input);
  let state = sums.start(s);
  for (const move of [...before, { suppose: { at, number } }]) {
    const played = sums.play(s, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return supposition(s, state) as Supposition;
}

describe("the goals of a grid of equal lines", () => {
  test('tell the number on the "?" by two lines, the place they share crossed out', () => {
    for (const diagonals of [true, false]) {
      expect(asks(scene(key, {}, diagonals))).toMatchObject({
        value: 14,
        witness: {
          steps: expect.arrayContaining([
            expect.objectContaining({
              place: "slot-7",
              by: ["line-row-1", "line-column-1"],
              shared: ["slot-1"],
              rests: [22, 8],
            }),
          ]),
        },
      });
    }
  });

  test("tell the sum itself, which no state meets", () => {
    const asked = scene(key, { goal: { sum: true } });
    expect(asks(asked)).toMatchObject({ value: 39 });
    const s = read(asked);
    expect(sums.meets(s, sums.start(s))).toBe(false);
    const graph = stateGraph(sums, asked, "0");
    expect(graph.ok && graph.graph.nodes.some((node) => node.goal)).toBe(false);
    // The nine cards 3 to 27, each used once, tell it with no number laid.
    const nine = {
      magic: { shape: "grid", slots: key.map((row) => row.map(() => null)), equal: true },
      box: [3, 6, 9, 12, 15, 18, 21, 24, 27],
      once: true,
      goal: { sum: true },
    };
    expect(asks(nine)).toMatchObject({ value: 45 });
  });

  test("fill the whole square, or one line of it", () => {
    const box = [17, 13, 18, 14, 16, 9];
    const whole = proofJson(prove(sums, scene(key, { box, goal: { fill: true } }), "0"));
    expect(whole).toMatchObject({ key: box });
    const line = scene(key, { box, goal: { fill: "line-column-1" } });
    expect(proofJson(prove(sums, line, "0"))).toMatchObject({ key: [17, 14] });
  });

  test("hold for thousands within a small part of the kind's limits", () => {
    const thousands = scene(
      [
        [null, 1000, 1200],
        [800, null, null],
        ["?", null, null],
      ],
      { box: [1400, 2200, 1300, 3000, 10000, 1, 2, 3, 4, 5] },
    );
    expect(asks(thousands)).toMatchObject({ value: 1400 });
    const graph = stateGraph(sums, thousands, "0");
    if (!graph.ok) throw new Error(graph.undecided);
    expect(graph.graph.nodes.length).toBeLessThan(limit / 20);
    expect(graph.graph.work).toBeLessThan(workLimit / 20);
  });
});

describe("a number supposed in a grid of equal lines", () => {
  test("rings the two lines that differ and says what each comes to past the place they share", () => {
    expect(supposed(scene(key), "slot-7", 22)).toEqual({
      at: "slot-7",
      number: 22,
      forced: [],
      ring: "line-row-1",
      also: ["line-column-1"],
      against: {
        lines: [
          { line: "line-row-1", sum: 22 },
          { line: "line-column-1", sum: 30 },
        ],
        without: "slot-1",
      },
    });
  });

  test("writes the two lines out where they agree too, and gives the rest two lines at a time", () => {
    const right = supposed(scene(key), "slot-7", 14);
    expect(right).toMatchObject({ ring: null, against: { without: "slot-1" } });
    expect(right.also).toBeUndefined();
    expect(right.against?.lines.map((line) => line.sum)).toEqual([22, 22]);
    // The box offers neither 16 nor 18: it is the options of the "?", not what fills the square.
    expect(right.forced.map(({ at, number }) => [at, number])).toEqual([
      ["slot-6", 18],
      ["slot-8", 16],
    ]);
  });

  test("has whole sums where the place shared holds a number, given or put there", () => {
    const given = [
      [15, 12, 3],
      [7, null, null],
      ["?", null, null],
    ] as const;
    const box = { box: [8, 15, 22] };
    expect(supposed(scene(given, box, false), "slot-7", 15).against).toEqual({
      lines: [
        { line: "line-row-1", sum: 30 },
        { line: "line-column-1", sum: 37 },
      ],
      without: null,
    });
    const put = supposed(scene(key), "slot-7", 13, { fill: { at: "slot-1", number: 17 } });
    expect(put.against).toMatchObject({ without: null });
    expect(put.against?.lines.map((line) => line.sum)).toEqual([39, 38]);
  });

  test("breaks where a place would go below 0, and says no sums while a place is open", () => {
    const low = scene(
      [
        [null, 1, 2],
        [20, null, null],
        [null, "?", null],
      ],
      {
        box: [1, 5],
        goal: undefined,
      },
      false,
    );
    const laid = supposed(low, "slot-8", 5);
    expect(laid).toMatchObject({ ring: "line-row-1", also: ["line-column-1"] });
    expect(laid.against).toBeUndefined();
    const bare = scene(
      [
        [null, null, null],
        [null, "?", null],
        [null, null, null],
      ],
      { goal: undefined },
    );
    expect(supposed(bare, "slot-5", 13)).toEqual({
      at: "slot-5",
      number: 13,
      forced: [],
      ring: null,
    });
  });

  test("rings the number itself where only all the lines together tell it wrong", () => {
    const ends = scene(
      [
        [14, null, null],
        [null, "?", null],
        [null, null, 12],
      ],
      {
        box: [13, 14, 26],
        goal: { value: "slot-5" },
      },
    );
    expect(supposed(ends, "slot-5", 13).ring).toBe(null);
    for (const wrong of [14, 26]) {
      expect(supposed(ends, "slot-5", wrong)).toEqual({
        at: "slot-5",
        number: wrong,
        forced: [],
        ring: "slot-5",
      });
    }
    // The nine cards 3 to 27: the middle is 15, and no line of any other is whole yet.
    const nine = scene(
      [
        [null, null, null],
        [null, "?", null],
        [null, null, null],
      ],
      {
        box: [3, 6, 9, 12, 15, 18, 21, 24, 27],
        once: true,
        goal: { value: "slot-5" },
      },
    );
    expect(supposed(nine, "slot-5", 15).ring).toBe(null);
    expect(supposed(nine, "slot-5", 12).ring).toBe("slot-5");
  });

  test("goes by the cards left where the box is a pool, the two lines written out the same", () => {
    const pool = scene(
      [
        [8, 1, "?"],
        [null, 5, null],
        [4, null, 2],
      ],
      {
        box: [3, 6, 7, 9],
        once: true,
        goal: { value: "slot-3" },
      },
    );
    expect(supposed(pool, "slot-3", 6)).toMatchObject({ ring: null });
    const wrong = supposed(pool, "slot-3", 7);
    expect(wrong.ring).toMatch(/^line-/);
    expect(wrong.also).toHaveLength(1);
    const [one, other] = wrong.against?.lines ?? [];
    expect(one?.line).toBe(wrong.ring);
    expect(one?.sum).not.toBe(other?.sum);
  });
});

describe("the solver's showings of a grid of equal lines", () => {
  test("ring both lines of each step, and lay the whole square", () => {
    const s = read(scene(key));
    expect(solvingSteps(s)?.[0]).toEqual({
      at: "slot-7",
      number: 14,
      by: "line-row-1",
      ring: ["line-row-1", "line-column-1"],
    });
    expect(answer(s)).toEqual({
      numbers: {
        "slot-1": 17,
        "slot-5": 13,
        "slot-6": 18,
        "slot-7": 14,
        "slot-8": 16,
        "slot-9": 9,
      },
      asked: "slot-7",
    });
    expect(solvingSteps(s, constraintsLimit / 100)).toHaveLength(6);
  });
});

describe("what the kind refuses of equal lines", () => {
  test("another shape or size, a sum beside them, false, and lines unlike already", () => {
    const only = { path: "/magic/equal", message: "equal lines only of a grid of three by three" };
    const slots = ["?", 1, 2, 3, 4, 5];
    expect(errorsOf({ magic: { shape: "triangle", slots, equal: true } })).toEqual([only]);
    expect(
      errorsOf({
        magic: {
          shape: "grid",
          slots: [
            [1, 2],
            [3, "?"],
          ],
          equal: true,
        },
      }),
    ).toEqual([only]);
    const both = { shape: "grid", slots: key, equal: true, sum: 39 };
    expect(errorsOf({ magic: both })).toMatchObject([{ path: "/magic" }]);
    expect(errorsOf({ magic: { shape: "grid", slots: key, equal: false } })).toMatchObject([
      { path: "/magic/equal" },
    ]);
    const unlike = [
      [1, 2, 3],
      [1, 2, 4],
      ["?", null, null],
    ] as const;
    expect(errorsOf(scene(unlike, { goal: undefined }))).toMatchObject([{ path: "/magic/equal" }]);
  });

  test("a goal the lines leave open, and the sum of lines that tell their own", () => {
    const open = [
      [null, 10, 12],
      [8, null, null],
      [null, "?", null],
    ] as const;
    expect(errorsOf(scene(open, { goal: { value: "slot-8" } }, false))).toMatchObject([
      { path: "/goal/value" },
    ]);
    expect(errorsOf(scene(open, { goal: { sum: true } }, false))).toMatchObject([
      { path: "/goal/sum" },
    ]);
    const told = { magic: { shape: "grid", slots: key, sum: 39 }, box: [14], goal: { sum: true } };
    expect(errorsOf(told)).not.toEqual([]);
  });
});

/** A square whose rows and columns are equal, by four of its numbers and its sum, row by row. */
const square = (a: number, b: number, c: number, d: number, s: number): number[] => [
  ...[a, b, s - a - b],
  ...[c, d, s - c - d],
  ...[s - a - c, s - b - d, a + b + c + d - s],
];
const isMagic = (n: readonly number[], s: number): boolean =>
  (n[0] as number) + (n[4] as number) + (n[8] as number) === s &&
  (n[2] as number) + (n[4] as number) + (n[6] as number) === s;

describe("the verdict against squares filled at random", () => {
  // Every small change that keeps the lines equal: a "?" is told exactly where none that keeps the
  // numbers given moves it.
  const span = Array.from({ length: 7 }, (_, n) => n - 3);
  const changes = span.flatMap((a) =>
    span.flatMap((b) =>
      span.flatMap((c) =>
        span.flatMap((d) =>
          Array.from({ length: 13 }, (_, n) => ({ s: n - 6, n: square(a, b, c, d, n - 6) })),
        ),
      ),
    ),
  );
  const magic = changes.filter(({ s, n }) => isMagic(n, s));
  let seed = 7;
  const random = (below: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };

  test.each([
    ["with its diagonals", true],
    ["without them", false],
  ] as const)("%s, told or left open as the lines have it", (_, diagonals) => {
    let told = 0;
    for (let i = 0; i < 40; i++) {
      const m = 30 + random(20);
      const [p, q] = [random(9) - 4, random(9) - 4];
      const s = 3 * m;
      const full = diagonals
        ? square(m + p, m - p - q, m - p + q, m, s)
        : square(m + p, m + q, m - q, m + random(9), s);
      if (diagonals) expect(isMagic(full, s)).toBe(true);
      const order = [...full.keys()].sort(() => random(3) - 1);
      const asked = order[0] as number;
      const hidden = new Set(order.slice(0, 4 + random(3)));
      const slots = full.map((n, at): Slot => (at === asked ? "?" : hidden.has(at) ? null : n));
      const moves = (diagonals ? magic : changes).some(
        ({ n }) => n[asked] !== 0 && n.every((by, at) => by === 0 || hidden.has(at)),
      );
      const rows = [slots.slice(0, 3), slots.slice(3, 6), slots.slice(6)];
      const box = [full[asked] as number, (full[asked] as number) + 1];
      const goal = { value: `slot-${asked + 1}` };
      const r = sums.read(scene(rows, { box, goal }, diagonals));
      expect(r.ok, JSON.stringify(rows)).toBe(!moves);
      if (!r.ok) continue;
      told++;
      expect(sums.asks?.(r.scene)).toMatchObject({ value: full[asked] });
    }
    expect(told).toBeGreaterThan(5);
  });
});
