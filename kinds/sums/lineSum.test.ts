// Lines of one untold sum off a grid, on a triangle, a cross and a star: the largest and the
// smallest sum the cards make, against every laying of small sets of cards; any laying that reaches
// it meets the goal; what a number supposed lays of a pool; the solver's steps; the circles of a
// star; what the kind refuses; and the bound of the work and of the states.
import { describe, expect, test } from "vitest";
import { constraintsLimit } from "../../cores/constraints.ts";
import { stateGraph } from "../../cores/search.ts";
import { limit, sums, workLimit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { extremeSum } from "./lineSum.ts";
import { type Outline, star } from "./magic.ts";
import { answer, solvingSteps } from "./showings.ts";
import { supposition } from "./suppose.ts";

const read = (input: unknown): Scene => {
  const r = sums.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = sums.read(input);
  return r.ok ? [] : r.errors;
};

const empty = (count: number): null[] => Array.from({ length: count }, () => null);

/** Every shape off a grid of equal lines, by its name, with its circles. */
const shapes: readonly (readonly [string, object, number])[] = [
  ["a triangle of three", { shape: "triangle" }, 6],
  ["a triangle of four", { shape: "triangle", side: 4 }, 9],
  ["a cross of one", { shape: "cross" }, 5],
  ["a cross of two", { shape: "cross", arm: 2 }, 9],
  ["a star of five", { shape: "star" }, 10],
  ["a star of six", { shape: "star", points: 6 }, 12],
];

const triangle = (box: readonly number[], goal?: object) => ({
  magic: { shape: "triangle", slots: empty(6), equal: true },
  box,
  once: true,
  ...(goal === undefined ? {} : { goal }),
});

const cross = (box: readonly number[], goal: object) => ({
  magic: { shape: "cross", slots: [null, null, "?", null, null], equal: true },
  box,
  once: true,
  goal,
});

const play = (scene: Scene, moves: readonly Move[]) =>
  moves.reduce((state, move) => {
    const played = sums.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, sums.start(scene));

const lay = (scene: Scene, numbers: readonly number[]) =>
  play(
    scene,
    numbers.map((number, i) => ({ fill: { at: `slot-${i + 1}`, number } })),
  );

/** Every order of some numbers. */
function* orders(numbers: readonly number[]): Generator<readonly number[]> {
  if (numbers.length === 0) yield [];
  for (const [i, first] of numbers.entries()) {
    for (const rest of orders(numbers.filter((_, k) => k !== i))) yield [first, ...rest];
  }
}

/** The sums every line of a scene's shape can make, each card laid once, by every order of them. */
function everySum(scene: Scene): number[] {
  const lines = scene.magic?.lines ?? [];
  const found = new Set<number>();
  for (const laid of orders(scene.box ?? [])) {
    const [sum, ...others] = lines.map(({ slots }) =>
      slots.reduce((all, at) => all + (laid[at] as number), 0),
    ) as [number, ...number[]];
    if (others.every((other) => other === sum)) found.add(sum);
  }
  return [...found].sort((a, b) => a - b);
}

describe("the largest and the smallest sum of equal lines", () => {
  test("of the numbers from 2 to 7 on a triangle are 15 and 12, the cards on two sides told", () => {
    const largest = read(triangle([2, 3, 4, 5, 6, 7], { largest: true }));
    expect(sums.asks?.(largest)).toEqual({
      key: "value",
      value: 15,
      witness: {
        all: 27,
        shared: ["slot-1", "slot-3", "slot-5"],
        bound: 18,
        lost: [],
        places: ["slot-1", "slot-3", "slot-5", "slot-2", "slot-4", "slot-6"],
        example: [5, 6, 7, 4, 2, 3],
      },
    });
    const smallest = read(triangle([2, 3, 4, 5, 6, 7], { smallest: true }));
    expect(sums.asks?.(smallest)).toMatchObject({ value: 12, witness: { bound: 9 } });
  });

  test("agree with every laying of the cards, on a triangle and a cross", {
    timeout: 60_000,
  }, () => {
    let none = 0;
    for (const [shape, count] of [
      ["triangle", 6],
      ["cross", 5],
    ] as const) {
      for (let k = 0; k < 24; k++) {
        const box = Array.from(
          { length: count },
          (_, i) => 1 + ((i * (k + 1) + ((i * i * k) % 5)) % 9),
        );
        const magic = { shape, slots: empty(count), equal: true };
        const all = everySum(read({ magic, box, once: true }));
        for (const to of ["largest", "smallest"] as const) {
          const asked = sums.read({ magic, box, once: true, goal: { [to]: true } });
          const key = to === "largest" ? all.at(-1) : all[0];
          if (!asked.ok) none += 1;
          expect(asked.ok ? sums.asks?.(asked.scene) : undefined, `${box} ${to}`).toEqual(
            key === undefined ? undefined : expect.objectContaining({ value: key }),
          );
        }
      }
    }
    // Some sets make no equal lines at all, and some do.
    expect(none).toBeGreaterThan(0);
    expect(none).toBeLessThan(96);
  });

  test("pass over a sum that shares out evenly and that no laying reaches", () => {
    const scene = read(triangle([1, 2, 3, 4, 6, 7], { largest: true }));
    expect(sums.asks?.(scene)).toMatchObject({ value: 12, witness: { bound: 17, lost: [13] } });
  });

  test("count the numbers given too", () => {
    const magic = { shape: "triangle", slots: [7, null, null, null, null, 2], equal: true };
    const scene = read({ magic, box: [3, 4, 5, 6], once: true, goal: { largest: true } });
    expect(sums.asks?.(scene)).toMatchObject({ value: 15 });
    expect(sums.meets(scene, sums.start(scene))).toBe(false);
  });

  test("are met by any laying that reaches them, and by no other", () => {
    const scene = read(triangle([2, 3, 4, 5, 6, 7], { largest: true }));
    expect(sums.meets(scene, sums.start(scene))).toBe(false);
    expect(sums.meets(scene, lay(scene, [5, 4, 6, 2, 7, 3]))).toBe(true);
    expect(sums.meets(scene, lay(scene, [7, 3, 5, 4, 6, 2]))).toBe(true);
    // 14 a side is equal, and less.
    const less = [...orders([2, 3, 4, 5, 6, 7])].find(([a, b, c, d, e, f]) => {
      const [x, y, z] = [a, c, e] as [number, number, number];
      return (
        x + (b as number) + y === 14 && y + (d as number) + z === 14 && z + (f as number) + x === 14
      );
    });
    expect(less).toBeDefined();
    expect(sums.meets(scene, lay(scene, less as readonly number[]))).toBe(false);
  });

  test("are laid by the solver, the places on two lines first, then what a line tells", () => {
    const scene = read(triangle([2, 3, 4, 5, 6, 7], { largest: true }));
    expect(solvingSteps(scene)?.map(({ at, number, by }) => [at, number, by])).toEqual([
      ["slot-1", 5, null],
      ["slot-3", 6, null],
      ["slot-5", 7, null],
      ["slot-2", 4, "line-right"],
      ["slot-4", 2, "line-bottom"],
      ["slot-6", 3, "line-left"],
    ]);
    expect(answer(scene)).toEqual({
      numbers: { "slot-1": 5, "slot-2": 4, "slot-3": 6, "slot-4": 2, "slot-5": 7, "slot-6": 3 },
      asked: null,
    });
    const moves = sums.moves(scene, sums.start(scene));
    expect(moves[0]).toEqual({ fill: { at: "slot-1", number: 5 } });
  });

  // Scenes of every shape off a grid whose places a box of ten cards fills, the lamps of grade 5's lesson with numbers given and a side
  // whole from the start among them.
  const laidOnes: readonly (readonly [object, readonly (number | null)[], readonly number[]])[] = [
    ...shapes.slice(0, -1).map(
      ([name, shape, count]) =>
        [
          shape,
          empty(count),
          // The numbers from 1 to 10 make no star of five equal lines.
          name === "a star of five"
            ? [2, 8, 9, 10, 11, 12, 16, 17, 22, 23]
            : Array.from({ length: count }, (_, i) => i + 1),
        ] as const,
    ),
    [
      { shape: "triangle", side: 4 },
      [2, 19, null, null, null, null, null, 14, null],
      [5, 6, 7, 8, 11, 13],
    ],
    [{ shape: "triangle" }, [5, null, 6, null, 7, null], [2, 3, 4]],
    [{ shape: "triangle" }, [5, 4, 6, null, null, null], [2, 3, 7]],
    [{ shape: "cross", arm: 2 }, empty(9), [5, 7, 8, 11, 12, 15, 19, 20, 22]],
  ];

  test("tell a place by a line only once the sum of a line is known, and leave it to that place", () => {
    let told = 0;
    for (const [shape, slots, box] of laidOnes) {
      const scene = read({
        magic: { ...shape, slots, equal: true },
        box,
        once: true,
        goal: { largest: true },
      });
      const lines = scene.magic?.lines ?? [];
      const laid = new Set(slots.flatMap((holds, at) => (holds === null ? [] : [at])));
      const counts = scene.places.map((_, at) => lines.filter((l) => l.slots.includes(at)).length);
      const shared = counts.flatMap((count, at) => (count > Math.min(...counts) ? [at] : []));
      for (const { at, by, ring } of solvingSteps(scene) ?? []) {
        const place = scene.places.findIndex(({ id }) => id === at);
        if (by !== null) {
          told += 1;
          const whole = lines.some((line) => line.slots.every((slot) => laid.has(slot)));
          expect(whole || shared.every((slot) => laid.has(slot)), `${at} by ${by}`).toBe(true);
          const line = lines.find(({ id }) => id === by);
          expect(line?.slots.filter((slot) => !laid.has(slot))).toEqual([place]);
        }
        expect(ring).toEqual(by === null ? [] : [by]);
        laid.add(place);
      }
      expect(laid.size).toBe(scene.places.length);
    }
    expect(told).toBeGreaterThan(laidOnes.length);
  });

  test("are searched along the very fills the steps lay, in their order", () => {
    for (const [shape, slots, box] of laidOnes) {
      const magic = { ...shape, slots, equal: true };
      const scene = read({ magic, box, once: true, choose: false, goal: { largest: true } });
      const steps = (solvingSteps(scene) ?? []).map(({ at, number }) => ({ fill: { at, number } }));
      let state = sums.start(scene);
      for (const step of steps) {
        expect(sums.moves(scene, state).filter((move) => "fill" in move)).toEqual([step]);
        state = play(scene, steps.slice(0, steps.indexOf(step) + 1));
      }
      expect(sums.meets(scene, state)).toBe(true);
    }
  });

  test("on a grid are told by a line from the first, for its rows share all the numbers", () => {
    const scene = read({
      magic: {
        shape: "grid",
        slots: [
          [2, null, null],
          [null, 5, null],
          [null, null, null],
        ],
        equal: true,
        diagonals: true,
      },
      box: [1, 3, 4, 6, 7, 8, 9],
      once: true,
      goal: { largest: true },
    });
    const steps = solvingSteps(scene) ?? [];
    expect(steps[0]).toEqual({
      at: "slot-9",
      number: 8,
      by: "line-diagonal-1",
      ring: ["line-diagonal-1"],
    });
    expect(steps.filter(({ by }) => by === null)).toHaveLength(1);
  });

  test('leave the "?" to its own fills and go on to the other places', () => {
    const scene = read({ ...cross([1, 2, 3, 4, 5], { largest: true }), choose: false });
    const fills = sums.moves(scene, sums.start(scene));
    expect(new Set(fills.map((move) => JSON.stringify(move))).size).toBe(fills.length);
    expect(fills.some((move) => "fill" in move && move.fill.at !== "slot-3")).toBe(true);
  });

  test("are refused beside no pool, a card too many or too few, a word, and another goal", () => {
    const largest = { largest: true };
    const box = [2, 3, 4, 5, 6, 7];
    const bad = [
      { ...triangle(box, largest), once: false },
      triangle([...box, 8], largest),
      triangle(box.slice(1), largest),
      triangle(box, { largest: "odd" }),
    ];
    for (const input of bad) {
      expect(errorsOf(input)).toEqual([
        {
          path: "/goal/largest",
          message:
            'true, beside a pool of cards, "once": true, with one for each of the 6 places to fill',
        },
      ]);
    }
    expect(errorsOf(triangle([1, 1, 1, 1, 1, 9], largest))).toMatchObject([
      { path: "/goal/largest" },
    ]);
    expect(errorsOf(triangle(box, { largest: true, smallest: true }))).toMatchObject([
      { path: "/goal" },
    ]);
    expect(errorsOf(triangle(box, { largest: true, most: true }))).not.toEqual([]);
    // Lines that tell their sum ask no largest one.
    const told = { shape: "triangle", slots: empty(6), sum: 12 };
    expect(errorsOf({ ...triangle(box, largest), magic: told })).not.toEqual([]);
  });
});

describe("a number supposed where a pool's cards fill equal lines", () => {
  const scene = read(cross([1, 3, 4, 5, 7], { value: "slot-3" }));
  const supposed = (number: number) =>
    supposition(scene, play(scene, [{ suppose: { at: "slot-3", number } }]));

  test("lays the cards left where the lines come out equal", () => {
    const laid = supposed(4);
    expect(laid?.ring).toBeNull();
    const numbers = new Map(laid?.forced.map(({ at, number }) => [at, number]));
    expect([...numbers.keys()]).toEqual(["slot-1", "slot-2", "slot-4", "slot-5"]);
    expect((numbers.get("slot-1") ?? 0) + (numbers.get("slot-5") ?? 0)).toBe(8);
    expect((numbers.get("slot-2") ?? 0) + (numbers.get("slot-4") ?? 0)).toBe(8);
  });

  test("rings itself where no laying of them does", () => {
    for (const number of [7, 5, 3, 1]) {
      const fits = supposed(number)?.ring === null;
      // 1 and 7, and 3 and 5, beside the 4 alone: 13, 15, 17 and 19 have no half.
      expect(fits, String(number)).toBe(false);
      expect(supposed(number)).toEqual({ at: "slot-3", number, forced: [], ring: "slot-3" });
    }
  });

  test("with no pool holds two lines against each other, as on a grid", () => {
    const magic = { shape: "star", slots: ["?", 3, 5, 8, 12, null, 9, 4, 6, 10], equal: true };
    const five = read({ magic, box: [1, 2, 4], goal: { value: "slot-1" } });
    expect(sums.asks?.(five)).toMatchObject({ value: 1 });
    expect(supposition(five, play(five, [{ suppose: { at: "slot-1", number: 4 } }]))).toMatchObject(
      {
        ring: "line-star-1",
        also: ["line-star-5"],
        against: { lines: [{ sum: 27 }, { sum: 24 }] },
      },
    );
  });
});

describe("a star", () => {
  test("has two circles for each point, each on two lines, and a line for each point", () => {
    for (const count of [5, 6]) {
      const { slots, lines }: Outline = star(count);
      expect([slots, lines.length]).toEqual([2 * count, count]);
      for (let at = 1; at <= slots; at++) {
        expect(lines.filter(([, on]) => on.includes(at)).length, `${count} ${at}`).toBe(2);
      }
      for (const [, on] of lines) {
        // From a point to the next but one: a point at either end, two corners between.
        expect(on.map((at) => at % 2)).toEqual([1, 0, 0, 1]);
        expect(((on[3] as number) - (on[0] as number) + slots) % slots).toBe(4);
      }
    }
  });

  test("of six points takes the numbers from 1 to 12, 26 a line, half of them laid", () => {
    const magic = {
      shape: "star",
      points: 6,
      slots: [1, null, 5, "?", 12, null, 6, null, 7, null, 9, null],
      sum: 26,
    };
    const scene = read({ magic, box: [2, 3, 4, 8, 10, 11], once: true, goal: { value: "slot-4" } });
    expect(sums.asks?.(scene)).toMatchObject({ value: 11 });
    expect(errorsOf({ magic: { ...magic, points: 7 } })).toMatchObject([{ path: "/magic/points" }]);
    expect(errorsOf({ magic: { ...magic, side: 3 } })).toMatchObject([{ path: "/magic/side" }]);
  });
});

describe("the bound", () => {
  test("of the work: every shape decides far within the core's limit, and past it is undecided", () => {
    for (const [name, shape, count] of shapes) {
      const { places, magic } = read({ magic: { ...shape, slots: empty(count), equal: true } });
      const box = Array.from({ length: count }, (_, i) => i + 1);
      for (const to of ["largest", "smallest"] as const) {
        const figure = { places, box, equal: magic?.lines ?? [] };
        const found = extremeSum(figure, to);
        expect("end" in found && found.end, name).not.toBe("undecided");
        expect(found.work, name).toBeLessThan(constraintsLimit / 2);
        expect(extremeSum(figure, to, 10), name).toMatchObject({ end: "undecided" });
      }
    }
  });

  test("of the states: the laying the goal asks is one path, its graph far within the limit", () => {
    for (const [name, shape, count] of shapes) {
      const box = Array.from({ length: count }, (_, i) => i + 1);
      const magic = { ...shape, slots: empty(count), equal: true };
      const input = { magic, box, once: true, goal: { largest: true } };
      if (!sums.read(input).ok) continue;
      const graph = stateGraph(sums, input, "0");
      if (!graph.ok) throw new Error(`${name}: ${graph.undecided}`);
      expect(graph.graph.nodes.length, name).toBeLessThan(limit / 20);
      expect(graph.graph.work, name).toBeLessThan(workLimit / 20);
      expect(
        graph.graph.nodes.some((node) => node.goal),
        name,
      ).toBe(true);
    }
  });
});
