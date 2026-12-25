// The fourth year's lesson of lengths on its scene vectors, by the lesson's brief: the numbers its
// second step and the first of its last stage expect meet their scene's goal, and no other state the
// brief answers does; each part a step taps or hints is one its scene lays, and each it hides one the
// panel then leaves out; the figure stands where it stood from step to step; the numbers the steps
// offer are what the figure proves, beside the traps; the sides an option counts; the four tasks of
// the learner's own, each with the key its solver proves; and the way round a part, written in it.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import type { Drawn } from "../line/shapes.ts";
import { layout, panelParts, TARGET } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { shownLaid } from "./shown.ts";
import { answerOf } from "./stickShown.ts";
import { jsonOf, overlap, PANEL, sceneOf, WIDTHS, within } from "./vectors.fixture.ts";
import { measureFigures } from "./withinPlane.ts";

const jsonAt = (name: string) => jsonOf(`lengths-4-${name}`);
const scene = (name: string): Scene => sceneOf(jsonAt(name));
const keyOfJson = (json: Json) => (proofJson(prove(dots, json, "0")) as { key: number }).key;
const keyOf = (name: string) => keyOfJson(jsonAt(name) as Json);

const numbered = (kind: string, ...numbers: readonly number[]) =>
  numbers.map((n) => `${kind}-${n}`);
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const count = (...sides: string[]): Move => ({ suppose: { sides } });

function stateAfter(on: Scene, moves: readonly Move[]): State {
  let state = dots.start(on);
  for (const move of moves) {
    const played = dots.play(on, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
}

/** The moves that say each side of a scene's part by its number, a side with none left out. */
const saying = (on: Scene, shorts: readonly (number | null)[]): Move[] =>
  (on.plane?.part?.sides ?? []).flatMap((side, i) => {
    const number = shorts[i] ?? null;
    return number === null ? [] : [{ measure: { side, shorts: number } }];
  });

/** Every state of the part's sides, each with a number of the box or none. */
const everySaid = (on: Scene): (number | null)[][] =>
  upTo(4).reduce<(number | null)[][]>(
    (states) => states.flatMap((state) => [null, ...on.box].map((shorts) => [...state, shorts])),
    [[]],
  );

/** The lesson's steps: its scene, the parts it taps or hints, and those it hides. */
const steps: readonly {
  readonly at: string;
  readonly scene: string;
  readonly names: readonly string[];
  readonly hides?: readonly string[];
}[] = [
  { at: "riddle", scene: "riddle", names: [...numbered("box", 28, 42, 56, 84), "inner-1"] },
  { at: "key, the pick", scene: "key", names: numbered("side", 1, 2, 3), hides: ["box"] },
  { at: "key, the sides", scene: "key", names: [...numbered("box", 1, 2, 3, 4), "side-8"] },
  {
    at: "key, the way round",
    scene: "key-round",
    names: [...numbered("box", 4, 6, 8, 12), "part"],
    hides: numbered("box", 1, 3),
  },
  {
    at: "key, a short side",
    scene: "key-short",
    names: [...numbered("box", 7, 14, 28, 48), "side-1"],
    hides: numbered("box", 1, 3),
  },
  {
    at: "key, a side of the square",
    scene: "key-side",
    names: [...numbered("box", 14, 21, 24, 28), "side-4"],
    hides: numbered("box", 1, 3),
  },
  {
    at: "key, the square",
    scene: "key-square",
    names: [...numbered("box", 42, 84, 168, 441), "side-4"],
    hides: numbered("box", 1, 3),
  },
  { at: "fork", scene: "fork", names: ["inner-1"], hides: ["box"] },
  { at: "fork, a strip", scene: "fork", names: [...numbered("box", 24, 36, 48, 72), "inner-1"] },
  {
    at: "box, the sides",
    scene: "box",
    names: [...numbered("box", 1, 2, 3), ...numbered("side", 1, 2)],
  },
  {
    at: "box, the square",
    scene: "box-square",
    names: [...numbered("box", 28, 42, 56, 84), "side-1"],
    hides: numbered("box", 1, 2),
  },
];

describe("each step", () => {
  test.each(steps)("$at: names parts its scene lays and hides the rest", (step) => {
    const on = scene(step.scene);
    for (const width of WIDTHS) {
      const shown = panelParts(layout(on, width, step.hides ?? []), "en");
      for (const id of step.names) {
        const part = shown.find((one) => one.id === id);
        expect(part, `${width} ${id}`).toBeDefined();
        if (!id.startsWith("box-")) continue;
        expect(part?.box.width, `${width} ${id}`).toBeGreaterThanOrEqual(TARGET);
        expect(part?.box.height, `${width} ${id}`).toBeGreaterThanOrEqual(TARGET);
      }
      const hidden = shown.filter((one) => step.hides?.includes(one.id)).map((one) => one.id);
      expect(hidden, `${width}`).toEqual([]);
    }
  });

  test.each([
    ["key", [1, 3, 1, 3], ["key-round", "key-short", "key-side", "key-square"]],
    ["box", [1, 2, 1, 2], ["box-square"]],
  ])(
    "%s: its numbers alone meet the goal, and stay on the figure after it",
    (name, right, later) => {
      const on = scene(name);
      const met = everySaid(on).filter((shorts) =>
        dots.meets(on, stateAfter(on, saying(on, shorts))),
      );
      expect(met).toEqual([right]);
      // The next steps lay the same figure in the same place, the same numbers on it.
      for (const width of WIDTHS) {
        const figure = (of: string) => {
          const at = scene(of);
          const laid = layout(at, width);
          const held = heldOf(at, stateAfter(at, saying(at, right)));
          return {
            height: laid.height,
            foot: laid.box?.box.y,
            corners: laid.plane?.corners,
            numbers: stateLaid(laid, held).lengths,
          };
        };
        for (const next of later) expect(figure(next), `${width} ${next}`).toEqual(figure(name));
      }
    },
  );
});

describe("the numbers the steps offer", () => {
  test("are the figure's, beside those of the traps", () => {
    const { goal: _, operations: __, box: ___, ...figure } = jsonAt("key") as Record<string, Json>;
    const plane = figure.plane as Record<string, Json>;
    const asked = (side: number) => ({
      plane: {
        ...plane,
        sides: upTo(8).map((n) => (n === side ? { length: "?" } : {})),
      } as Json,
      goal: { "side-length": { part: 56 } },
    });
    // 56 round the strip: 8 short sides of 7, a side of the square 21, the square 84.
    expect([keyOf("key"), keyOf("key-round")]).toEqual([8, 8]);
    expect([keyOfJson(asked(1)), keyOfJson(asked(4))]).toEqual([7, 21]);
    expect(keyOfJson({ plane, goal: { perimeter: { part: 56 } } } as Json)).toBe(84);
    expect(scene("key-round").box).toContain(8);
    expect(scene("key-short").box).toEqual([1, 7, 56 / 4, 56 / 2, 56 - 8, 3]);
    expect(scene("key-side").box).toEqual([1, 2 * 7, 3 * 7, 3 * 8, 21 + 7, 3]);
    expect(scene("key-square").box).toEqual([1, 2 * 21, 4 * 21, 3 * 56, 21 * 21, 3]);
    expect([keyOf("riddle"), keyOf("box"), keyOf("fork")]).toEqual([56, 6, 48]);
    expect(scene("box-square").box).toEqual([1, 28, 42, 56, 2 * 42, 2]);
  });

  test("and no row offers the right number of a step before it, which may still be ringed", () => {
    const rows = ["key-round", "key-short", "key-side", "key-square"].map(
      (name) => scene(name).box,
    );
    for (const [step, right] of [8, 7, 21].entries()) {
      for (const row of rows.slice(step + 1)) expect(row).not.toContain(right);
    }
  });

  test("and the sides an option of the fork counts lie as bands: three, all the edge, the strip's four", () => {
    const fork = scene("fork");
    const laid = layout(fork, PANEL, ["box"]);
    const options = [
      ["side-1", "side-7", "side-8"],
      numbered("side", ...upTo(8)),
      ["side-1", "inner-1", "side-7", "side-8"],
    ];
    const bands = options.map((sides) => {
      const state = stateAfter(fork, [count(...sides)]);
      expect(dots.meets(fork, state)).toBe(false);
      const { shaded } = stateLaid(laid, heldOf(fork, state));
      return shaded.filter((one) => one.look === "side-counted").length;
    });
    expect(bands).toEqual([3, 8, 4]);
  });
});

test("the tasks of the learner's own are proved at their keys and offer no tap", () => {
  const keys = {
    "run-round-four-courts": 320,
    "fence-round-flower-bed": 62,
    "walk-round-school-hall": 98,
    "six-mats-square-carpet": 720,
  };
  for (const [name, key] of Object.entries(keys)) {
    expect(keyOf(name), name).toBe(key);
    const on = scene(name);
    expect([on.box.length, on.plays.size], name).toEqual([0, 0]);
  }
});

describe("the way round written in a part", () => {
  const lines = (on: Scene, width: number) =>
    layout(on, width).figures.flatMap((one) => (one.el === "text" ? [one.text] : []));

  test("stands on one line, or on two where the part is narrow", () => {
    for (const width of WIDTHS) {
      expect(lines(scene("run-round-four-courts"), width)).toEqual(["P = 160 m"]);
      expect(lines(scene("six-mats-square-carpet"), width)).toEqual(["P =", "300 cm"]);
    }
  });

  test("is what the part says to a screen reader", () => {
    const on = scene("six-mats-square-carpet");
    const l = layout(on, PANEL);
    const held = heldOf(on, dots.start(on));
    const part = shownParts(l, held, stateLaid(l, held), "ru").find(({ id }) => id === "part");
    expect(part).toMatchObject({ label: "Часть", look: "P = 300 cm" });
  });

  test("lies within its part, clear of every length, wherever the reading takes it", {
    timeout: 60_000,
  }, () => {
    let taken = 0;
    for (const [across, down] of [
      [2, 1],
      [3, 1],
      [2, 2],
      [3, 2],
      [1, 3],
      [2, 3],
      [4, 2],
    ] as const) {
      for (const [wide, high] of [
        [2, 3],
        [3, 2],
        [5, 3],
        [4, 4],
        [6, 2],
        [2, 6],
      ] as const) {
        for (const unit of ["m", "cm", "мм", "дюйм"]) {
          for (const each of [1, 10, 125, 1500]) {
            const round = 2 * (wide + high) * each;
            for (const form of ["bare", "boxed", "asked"]) {
              const laid = tiles(across, down, wide, high);
              const sides = laid.sides.map((side, i) => (i === across ? { length: "?" } : side));
              const read = dots.read({
                plane: { ...laid, ...(form === "asked" ? { sides } : {}), told: true, unit },
                ...(form === "boxed" ? { box: [1, 2], operations: { choose: {} } } : {}),
                goal:
                  form === "asked"
                    ? { "side-length": { part: round } }
                    : { perimeter: { part: round } },
              });
              if (!read.ok) continue;
              taken += 1;
              for (const width of WIDTHS) {
                const { plane } = layout(read.scene, width);
                const at = `${across}x${down} of ${wide}x${high} ${round} ${unit} ${width} ${form}`;
                expect(plane?.within.told?.fits, at).toBe(true);
                for (const { label } of plane?.edges ?? []) {
                  if (label.width === 0) continue;
                  expect(overlap(label, plane?.within.told?.box ?? label), at).toBe(false);
                }
              }
            }
          }
        }
      }
    }
    expect(taken).toBeGreaterThan(100);
  });
});

/** Equal tiles laid in rows, the first of them the part. */
function tiles(across: number, down: number, wide: number, high: number) {
  const [xs, ys] = [upTo(across).map((n) => n * wide), upTo(down).map((n) => n * high)];
  const [right, foot] = [across * wide, down * high];
  const corners = [
    [0, 0],
    ...xs.map((x) => [x, 0]),
    ...ys.map((y) => [right, y]),
    ...[...xs]
      .reverse()
      .slice(1)
      .map((x) => [x, foot]),
    [0, foot],
    ...[...ys]
      .reverse()
      .slice(1)
      .map((y) => [0, y]),
  ];
  const upright = xs.slice(0, -1).flatMap((x) =>
    ys.map((y) => [
      [x, y - high],
      [x, y],
    ]),
  );
  const level = ys.slice(0, -1).flatMap((y) =>
    xs.map((x) => [
      [x - wide, y],
      [x, y],
    ]),
  );
  return {
    corners,
    sides: corners.map(() => ({})),
    inner: [...upright, ...level],
    scaled: true,
    part: [
      "side-1",
      across > 1 ? "inner-1" : "side-2",
      down > 1 ? `inner-${upright.length + 1}` : `side-${2 * across + down}`,
      `side-${corners.length}`,
    ],
  };
}

describe("the tutor's answer", () => {
  test("covers a longer number the learner put on a side", () => {
    const on = scene("key-square");
    const l = layout(on, PANEL);
    const state = stateAfter(on, saying(on, [441, 441, 441, 441]));
    const rects = (all: readonly Drawn[]) => all.flatMap((one) => (one.el === "rect" ? [one] : []));
    const wrote = rects(stateLaid(l, heldOf(on, state)).lengths);
    const told = rects(
      measureFigures(l.plane?.within.measures ?? [], [1, 3, 1, 3], 15, undefined, "told"),
    );
    expect(wrote).toHaveLength(4);
    for (const [i, room] of wrote.entries()) {
      expect(within(room, told[i] as (typeof told)[number])).toBe(true);
    }
  });

  const shown = (name: string, width: number) => {
    const on = scene(name);
    const l = layout(on, width);
    const start = dots.start(on);
    const showing = answerOf(on, start, () => {
      throw new Error("no graph is asked");
    });
    if (typeof showing === "string") throw new Error(showing);
    const { over } = shownLaid(l, stateLaid(l, heldOf(on, start)).height, showing);
    return { l, over };
  };

  test("covers no length the picture gives: an equal side in a narrow notch says none", () => {
    for (const name of ["fence-round-flower-bed", "walk-round-school-hall"]) {
      for (const width of WIDTHS) {
        const { l, over } = shown(name, width);
        const given = (l.plane?.edges ?? []).filter((edge) => edge.length !== null);
        const rooms = over.flatMap((one) => (one.el === "rect" ? [one] : []));
        expect(rooms.length, `${name} ${width}`).toBeGreaterThan(0);
        for (const room of rooms) {
          for (const { label, number } of given) {
            expect(overlap(room, label), `${name} ${width} ${number}`).toBe(false);
          }
        }
      }
    }
  });

  test("tells a short side and a long one beside the way round the part", () => {
    for (const width of WIDTHS) {
      const { l, over } = shown("six-mats-square-carpet", width);
      expect(over.flatMap((one) => (one.el === "text" ? [one.text] : []))).toEqual([
        "60 cm",
        "90 cm",
      ]);
      for (const room of over.flatMap((one) => (one.el === "rect" ? [one] : []))) {
        expect(within(room, { x: 0, y: 0, width, height: l.height }), `${width}`).toBe(true);
      }
    }
  });
});
