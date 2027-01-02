// The triangle of small ones, the table with a ball and the board of shots, by the kind as the
// registry assembles it: every key and every list of right states against a plain count that shares
// nothing with the kind, a walk over every square with them, what a scene may not ask, the states
// from outside the kind, the parts, and how many states the largest scenes reach. The moves and the
// proofs of the lessons' scenes are in the vectors.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { maxRight } from "./boards.ts";
import { bounceOf } from "./bounce.ts";
import { cells, limit } from "./index.ts";
import { parts } from "./parts.ts";
import type { State } from "./sheet.ts";

const scene = (operations: object, goal?: object) => ({
  sheet: { rows: 1, cols: 1 },
  view: "flat",
  operations,
  ...(goal === undefined ? {} : { goal }),
});
const triangles = (options: unknown, of?: unknown) =>
  scene({ triangles: options }, of === undefined ? undefined : { triangles_value: { of } });
const bounce = (options: unknown, of?: unknown) =>
  scene({ bounce: options }, of === undefined ? undefined : { bounce_value: { of } });
const shots = (options: unknown, of?: unknown) =>
  scene({ shots: options }, of === undefined ? undefined : { shots_value: { of } });

const read = (input: unknown) => {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errors = (input: unknown): readonly string[] => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};
type Asked = { readonly value?: Json; readonly witness?: { readonly [name: string]: Json } };
/** What a goal asks, with no search of the graph; undefined where the scene is refused. */
const asked = (input: unknown): Asked | undefined => {
  const r = cells.read(input);
  return r.ok ? (cells.asks?.(r.scene) as Asked) : undefined;
};
const proved = (input: unknown) =>
  proofJson(prove(cells, input, "0")) as { readonly key?: Json; readonly asks?: string };
const states = (input: unknown): number => {
  const graph = stateGraph(cells, input, "0");
  if (!graph.ok) throw new Error("past the limit");
  return graph.graph.nodes.length;
};
const state = (member: string, value: Json): State => ({ marks: {}, [member]: value });
const context = { version: 0, seed: "0" };

describe("the keys of a triangle of small ones", () => {
  /** The small triangles by the middle of each, in halves of a side across and thirds of a row down. */
  const placed = (side: number) =>
    Array.from({ length: side }, (_, row) =>
      Array.from({ length: 2 * row + 1 }, (_p, i) => ({
        name: `${"ABCDE"[row]}${i + 1}`,
        x: i - row,
        y: 3 * row + (i % 2 === 0 ? 2 : 1),
        up: i % 2 === 0,
      })),
    ).flat();

  /** Every set of diamonds, by plain choice triangle after triangle. */
  function layings(side: number): readonly (readonly string[])[] {
    const all = placed(side);
    const pairs = all.flatMap((a) =>
      all.flatMap((b) => {
        const [dx, dy] = [Math.abs(a.x - b.x), b.y - a.y];
        // Two share a side where their middles lie one across and a third down, or two thirds down.
        const beside = (dx === 1 && Math.abs(dy) === 1) || (dx === 0 && Math.abs(dy) === 2);
        return a.up && !b.up && beside ? [[a.name, b.name].sort() as [string, string]] : [];
      }),
    );
    const found: string[][] = [];
    const go = (from: number, taken: ReadonlySet<string>, laid: readonly string[]): void => {
      found.push([...laid]);
      for (let i = from; i < pairs.length; i += 1) {
        const pair = pairs[i] as [string, string];
        if (pair.some((name) => taken.has(name))) continue;
        go(i + 1, new Set([...taken, ...pair]), [...laid, pair.join("-")]);
      }
    };
    go(0, new Set(), []);
    return found;
  }

  test("are the two colours, and the most diamonds any laying has, each such laying listed", () => {
    for (const side of [2, 3, 4]) {
      const small = placed(side);
      const up = small.filter((one) => one.up).length;
      expect(asked(triangles({ side }, "up"))?.value).toBe(up);
      expect(asked(triangles({ side }, "down"))?.value).toBe(small.length - up);
      const all = layings(side);
      const most = Math.max(...all.map((laid) => laid.length));
      const full = all.filter((laid) => laid.length === most);
      const asks = asked(triangles({ side, lay: true }, "most"));
      expect(asks?.value, `side ${side}`).toBe(most);
      expect(states(triangles({ side, lay: true }, "most"))).toBe(all.length);
      if (full.length > maxRight) {
        expect(asks?.witness?.right).toBeUndefined();
        continue;
      }
      expect(asks?.witness?.ways).toBe(full.length);
      const right = ((asks?.witness?.right ?? []) as string[][][]).map((laid) =>
        laid
          .map((pair) => pair.join("-"))
          .sort()
          .join(),
      );
      expect(right.sort()).toEqual(full.map((laid) => [...laid].sort().join()).sort());
    }
  });

  test("hold on a side of 5, where the search goes one way of a laying", () => {
    const five = triangles({ side: 5, lay: true }, "most");
    expect(proved(five)).toMatchObject({ key: 10, asks: "value" });
    expect(states(five)).toBe(11);
    // Five hanging ones left are few enough to try every laying again.
    const laid = [
      ["A1", "B2"],
      ["C1", "C2"],
      ["C4", "C5"],
      ["D1", "D2"],
      ["D6", "D7"],
    ];
    expect(states(triangles({ side: 5, lay: true, laid }, "most"))).toBeGreaterThan(50);
  });

  test("count the diamonds of the scene, and are refused where no laying reaches the colour", () => {
    const corners = [
      ["A1", "B2"],
      ["D1", "D2"],
    ];
    const key = asked(triangles({ side: 4, lay: true, laid: corners }, "most"));
    expect([key?.value, key?.witness?.ways]).toEqual([6, 44]);
    const starved = [
      ["B1", "B2"],
      ["C1", "D2"],
      ["C3", "C4"],
    ];
    expect(errors(triangles({ side: 4, lay: true, laid: starved }, "most"))).toEqual([
      "/goal/triangles_value/of: no laying reaches the 6 diamonds the colours allow",
    ]);
  });
});

describe("the keys of a table with a ball", () => {
  test("are where a ball run square by square ends, on every table and from every corner", () => {
    let tables = 0;
    for (const rows of [1, 2, 3, 4]) {
      for (const cols of [2, 3, 4, 5, 6, 7]) {
        for (const from of ["upper-left", "upper-right", "lower-left", "lower-right"]) {
          // Rows from the upper side down, as a page is read.
          let [x, y] = [from.endsWith("left") ? 0 : cols, from.startsWith("upper") ? 0 : rows];
          let [dx, dy] = [x === 0 ? 1 : -1, y === 0 ? 1 : -1];
          let [squares, bounces] = [0, 0];
          for (;;) {
            x += dx;
            y += dy;
            squares += 1;
            const [side, level] = [x === 0 || x === cols, y === 0 || y === rows];
            if (side && level) break;
            if (side || level) bounces += 1;
            if (side) dx = -dx;
            if (level) dy = -dy;
          }
          const corner = `${y === 0 ? "upper" : "lower"}-${x === 0 ? "left" : "right"}`;
          const of = (what: string) => proved(bounce({ rows, cols, from }, what)).key;
          const said = `${rows} by ${cols} from ${from}`;
          expect(of("corner"), said).toEqual([corner]);
          expect(of("bounces"), said).toBe(bounces);
          expect(of("squares"), said).toBe(squares);
          expect(of("sheets"), said).toEqual([squares / cols, squares / rows]);
          // The field of a straight way is drawn as far as a phone has the room.
          expect(cells.read(bounce({ rows, cols, from, unfold: true })).ok, said).toBe(
            squares <= 15,
          );
          tables += 1;
        }
      }
    }
    expect(tables).toBe(96);
  });

  test("are met in the corner, the sheets only on the straight way, and by a right supposition", () => {
    const meets = (of: string, value: Json) =>
      cells.meets(read(bounce({ rows: 2, cols: 5, unfold: true }, of)), state("bounce", value));
    const bent = { legs: 6, straight: false };
    expect(meets("corner", bent)).toBe(true);
    expect(meets("sheets", bent)).toBe(false);
    expect(meets("sheets", { legs: 6, straight: true })).toBe(true);
    expect(meets("corner", { ...bent, suppose: "upper-left" })).toBe(true);
    expect(meets("corner", { ...bent, suppose: "lower-right" })).toBe(false);
    expect(meets("squares", { ...bent, legs: 5 })).toBe(false);
    expect(meets("squares", null)).toBe(false);
  });
});

describe("the keys of a board of shots", () => {
  type Cell = readonly [number, number];

  /** Every place of a ship, its squares counted off the board by hand. */
  function shipsOn(rows: number, cols: number, ship: number | "corner"): readonly number[][] {
    const shapes: readonly (readonly Cell[])[] =
      ship === "corner"
        ? [
            [[0, 0] as const, [0, 1] as const, [1, 0] as const],
            [[0, 0] as const, [0, 1] as const, [1, 1] as const],
            [[0, 0] as const, [1, 0] as const, [1, 1] as const],
            [[0, 1] as const, [1, 0] as const, [1, 1] as const],
          ]
        : [
            Array.from({ length: ship }, (_, i) => [0, i] as const),
            Array.from({ length: ship }, (_, i) => [i, 0] as const),
          ];
    const on = (row: number, col: number) => row < rows && col < cols;
    return Array.from({ length: rows * cols }, (_, at) => at).flatMap((at) =>
      shapes
        .map((shape) =>
          shape.map(([r, c]) => [Math.floor(at / cols) + r, (at % cols) + c] as const),
        )
        .filter((shape) => shape.every(([r, c]) => on(r, c)))
        .map((shape) => shape.map(([r, c]) => r * cols + c)),
    );
  }

  const bits = (squares: readonly number[]): number =>
    squares.reduce((mask, cell) => mask | (1 << cell), 0);
  const size = (mask: number): number => mask.toString(2).replaceAll("0", "").length;
  const names = (mask: number, rows: number, cols: number): readonly string[] =>
    Array.from({ length: rows * cols }, (_, cell) => cell)
      .filter((cell) => (mask & (1 << cell)) !== 0)
      .map((cell) => `${"ABCDE"[Math.floor(cell / cols)]}${(cell % cols) + 1}`);

  /** The best sets of squares of a board among all, and how large they are. */
  function best(cellsOn: number, holds: (mask: number) => boolean, larger: boolean) {
    let [most, found]: [number, number[]] = [larger ? -1 : 99, []];
    for (let mask = 0; mask < 2 ** cellsOn; mask += 1) {
      const count = size(mask);
      if (larger ? count < most : count > most) continue;
      if (!holds(mask)) continue;
      if (count !== most) [most, found] = [count, []];
      found.push(mask);
    }
    return { most, found };
  }

  const boards = [
    ...([2, 3, 4, 5, 6, 7] as const).map((cols) => [1, cols] as const),
    ...([2, 3, 4, 5, 6, 7] as const).map((cols) => [2, cols] as const),
    ...([2, 3, 4, 5] as const).map((cols) => [3, cols] as const),
    ...([2, 3, 4] as const).map((cols) => [4, cols] as const),
    ...([2, 3] as const).map((cols) => [5, cols] as const),
  ];

  const sameSets = (asks: Asked, found: readonly number[], rows: number, cols: number) => {
    if (found.length > maxRight) {
      expect(asks.witness?.right).toBeUndefined();
      return;
    }
    const right = ((asks.witness?.right ?? []) as string[][]).map((set) => set.join());
    expect(right.sort()).toEqual(found.map((mask) => names(mask, rows, cols).join()).sort());
  };

  test("are the fewest shots that hit every ship, every such set listed", {
    timeout: 60_000,
  }, () => {
    const unproved: string[] = [];
    for (const [rows, cols] of boards) {
      for (const ship of [2, 3, 4, "corner"] as const) {
        const said = `${rows} by ${cols}, ${ship}`;
        const ships = shipsOn(rows, cols, ship).map(bits);
        const asks = asked(shots({ rows, cols, ship, tap: "mark" }, "fewest"));
        if (ships.length === 0) {
          expect(asks, said).toBeUndefined();
          continue;
        }
        if (asks === undefined) {
          unproved.push(said);
          continue;
        }
        const { most, found } = best(
          rows * cols,
          (mask) => ships.every((one) => (one & mask) !== 0),
          false,
        );
        expect(asks.value, said).toBe(most);
        sameSets(asks, found, rows, cols);
        expect(asked(shots({ rows, cols, ship, tap: "box" }, "boxes"))?.value, said).toBe(
          ship === "corner" ? most / 2 : most,
        );
      }
    }
    // Where both sides are odd, blocks of 2 by 2 leave a line of squares that asks for shots of its own.
    expect(unproved).toEqual(["3 by 3, corner", "3 by 5, corner", "5 by 3, corner"]);
  });

  test("are the most pots that keep apart, every such set listed", { timeout: 60_000 }, () => {
    for (const [rows, cols] of boards) {
      const close = (corner: boolean): readonly number[] =>
        Array.from({ length: rows * cols }, (_, a) => a).flatMap((a) =>
          Array.from({ length: a }, (_, b) => b).flatMap((b) => {
            const down = Math.floor(a / cols) - Math.floor(b / cols);
            const across = Math.abs((a % cols) - (b % cols));
            const near = corner ? down <= 1 && across <= 1 : down + across === 1;
            return near ? [bits([a, b])] : [];
          }),
        );
      for (const apart of ["sides", "corners"]) {
        const pairs = close(apart === "corners");
        const { most, found } = best(
          rows * cols,
          (mask) => pairs.every((pair) => (pair & mask) !== pair),
          true,
        );
        const asks = asked(shots({ rows, cols, apart, tap: "mark" }, "most"));
        expect(asks?.value, `${rows} by ${cols}, ${apart}`).toBe(most);
        sameSets(asks as Asked, found, rows, cols);
      }
    }
  });

  test("are met by any right set, and by the boxes that prove it", () => {
    const meets = (input: unknown, value: Json) => cells.meets(read(input), state("shots", value));
    const strip = (tap: string, of: string) => shots({ rows: 1, cols: 6, ship: 3, tap }, of);
    const marks = (...set: string[]) => ({ marks: set, boxes: [] });
    expect(meets(strip("mark", "fewest"), marks("A2", "A5"))).toBe(true);
    expect(meets(strip("mark", "fewest"), { ...marks("A3", "A6"), supposed: true })).toBe(true);
    expect(meets(strip("mark", "fewest"), marks("A1", "A5"))).toBe(false);
    expect(meets(strip("mark", "fewest"), marks("A2", "A4", "A6"))).toBe(false);
    expect(meets(strip("mark", "fewest"), null)).toBe(false);
    const boxes = [
      ["A1", "A2", "A3"],
      ["A4", "A5", "A6"],
    ];
    expect(meets(strip("box", "boxes"), { marks: [], boxes })).toBe(true);
    expect(meets(strip("box", "boxes"), { marks: [], boxes: boxes.slice(1) })).toBe(false);
    const pots = shots({ rows: 2, cols: 3, apart: "corners", tap: "mark" }, "most");
    expect(meets(pots, marks("A1", "B3"))).toBe(true);
    expect(meets(pots, marks("A1", "B2"))).toBe(false);
  });
});

describe("a walk over every square", () => {
  test("is found from a square where a plain walk finds it, and unreachable from the others", () => {
    for (const [rows, cols] of [
      [2, 3],
      [3, 3],
      [3, 4],
    ] as const) {
      for (let start = 0; start < rows * cols; start += 1) {
        const whole = (at: number, seen: ReadonlySet<number>): boolean => {
          if (seen.size === rows * cols) return true;
          const [r, c] = [Math.floor(at / cols), at % cols];
          return [
            [r - 1, c],
            [r + 1, c],
            [r, c - 1],
            [r, c + 1],
          ].some(([row, col]) => {
            const to = (row as number) * cols + (col as number);
            const on = row !== -1 && row !== rows && col !== -1 && col !== cols;
            return on && !seen.has(to) && whole(to, new Set([...seen, to]));
          });
        };
        const from = `${"ABC"[Math.floor(start / cols)]}${(start % cols) + 1}`;
        const input = {
          sheet: { rows, cols },
          view: "flat",
          operations: { path: { from } },
          goal: { path_all: {} },
        };
        expect(proved(input).key, `${rows} by ${cols} from ${from}`).toBe(
          whole(start, new Set([start])) ? rows * cols - 1 : "unreachable",
        );
      }
    }
  });

  test("is asked only where the scene draws a path", () => {
    const sheet = { rows: 2, cols: 2 };
    expect(
      errors({ sheet, view: "flat", operations: { step: { from: "A1" } }, goal: { path_all: {} } }),
    ).not.toEqual([]);
  });
});

describe("the largest scenes", () => {
  test("stay far under the limits of the kind", () => {
    expect(limit).toBe(3000);
    expect(states(triangles({ side: 4, lay: true }, "most"))).toBe(2158);
    expect(states(triangles({ side: 5, paint: "one" }, "up"))).toBe(26);
    expect(states(triangles({ side: 5, paint: "alike" }, "up"))).toBe(4);
    expect(states(shots({ rows: 2, cols: 5, ship: 3, tap: "mark" }, "fewest"))).toBe(1024);
    for (const board of [{ ship: 2 }, { ship: 3 }, { ship: 4 }, { apart: "sides" }] as const) {
      for (const tap of ["mark", "box"]) {
        const of = "ship" in board ? "fewest" : "most";
        const input = shots({ rows: 5, cols: 7, ...board, tap }, tap === "box" ? "boxes" : of);
        expect(states(input), JSON.stringify([board, tap])).toBeLessThan(60);
        expect(typeof proved(input).key).toBe("number");
      }
    }
  });
});

describe("states from outside the kind", () => {
  test("show nothing, take no move and meet no goal", () => {
    const three = triangles({ side: 3, lay: true, laid: [["A1", "B2"]] }, "most");
    const four = shots({ rows: 2, cols: 2, ship: 2, tap: "box" }, "boxes");
    const marked = shots({ rows: 2, cols: 2, ship: 2, tap: "mark" }, "fewest");
    const table = bounce({ rows: 2, cols: 3 }, "corner");
    const cases: readonly (readonly [object, string, object, string, readonly Json[]])[] = [
      [
        ...([three, "triangles", { lay: ["C1", "C2"] }, "no-triangles"] as const),
        [
          ...[null, {}, { painted: [], laid: {} }, { painted: ["A1"], laid: [] }],
          { painted: [], laid: [["B2", "B3"]] },
          { painted: [], laid: [["C2", "C1"]] },
          { painted: [], laid: [["C1", "C3"]] },
          { painted: [], laid: [["C1"]] },
          { painted: [], laid: [], more: 1 },
          { painted: [1.5], laid: [] },
        ],
      ],
      [
        ...([table, "bounce", { run: "on" }, "no-ball"] as const),
        [
          ...[null, { legs: 9, straight: false }, { legs: 1 }, { legs: -1, straight: false }],
          ...[
            { legs: 2, straight: true },
            { legs: 1.5, straight: false },
          ],
          { legs: 1, straight: false, suppose: "upper-left" },
          { legs: 4, straight: false, suppose: "middle" },
        ],
      ],
      [
        ...([four, "shots", { box: "A1" }, "no-board"] as const),
        [
          ...[null, { marks: [] }, { marks: ["A1"], boxes: [] }, { marks: [], boxes: [["A1"]] }],
          { marks: [], boxes: [[]] },
          { marks: [], boxes: [["A1", "B2"]] },
          {
            marks: [],
            boxes: [
              ["A1", "A2"],
              ["A1", "B1"],
            ],
          },
        ],
      ],
      [
        ...([marked, "shots", { mark: "A1" }, "no-board"] as const),
        [
          ...[
            { marks: ["A1", "A1"], boxes: [] },
            { marks: ["B1", "A1"], boxes: [] },
          ],
          ...[
            { marks: ["C1"], boxes: [] },
            { marks: [1], boxes: [] },
          ],
          { marks: [], boxes: [["A1", "A2"]] },
          { marks: [], boxes: [], supposed: 1.5 },
        ],
      ],
    ];
    for (const [input, name, move, reason, values] of cases) {
      const at = read(input);
      for (const value of values) {
        const said = `${name}: ${JSON.stringify(value)}`;
        const now = state(name, value);
        expect(cells.play(at, now, { [name]: move } as never, context), said).toEqual({
          ok: false,
          reason,
        });
        expect(cells.moves(at, now), said).toEqual([]);
        expect(cells.meets(at, now), said).toBe(false);
      }
    }
    // A way of one side is the same way bent and straight, and is held bent.
    const options = { rows: 2, cols: 3, from: "lower-left", unfold: true } as const;
    expect(bounceOf(options, state("bounce", { legs: 1, straight: true }))).toBeUndefined();
  });
});

describe("a scene", () => {
  test("is refused by its numbers, each where it is wrong", () => {
    expect(errors(triangles({ side: 6, paint: "all", count: 1 }))).toHaveLength(3);
    expect(errors(triangles([]))).toHaveLength(1);
    expect(errors(triangles({ side: 3, paint: "one", painted: "up" }))).toEqual([
      "/operations/triangles/painted: beside paint, which leaves it to the learner",
    ]);
    expect(errors(triangles({ side: 3, laid: [["A1", "B2"]] }))).toEqual([
      "/operations/triangles/laid: without lay, which lays the others",
    ]);
    const laid = [["A1", "B2"], ["B2", "B3"], ["B1", "B3"], "C1"];
    expect(errors(triangles({ side: 4, lay: true, laid }))).toEqual([
      "/operations/triangles/laid/1: a small triangle under two diamonds",
      "/operations/triangles/laid/2: two small triangles that share a side",
      "/operations/triangles/laid/3: two small triangles that share a side",
    ]);
    expect(errors(triangles({ side: 3 }, "all"))).toHaveLength(1);
    // A goal no state could meet is refused: what is asked is what a tap lays.
    const tap =
      "/goal/triangles_value/of: most is asked where the learner lays diamonds, a colour where they lay none";
    expect(errors(triangles({ side: 3, paint: "one" }, "most"))).toEqual([tap]);
    expect(errors(triangles({ side: 3, lay: true }, "up"))).toEqual([tap]);

    expect(errors(bounce({ rows: 5, cols: 1, from: "middle", unfold: 1 }))).toHaveLength(4);
    expect(errors(bounce([]))).toHaveLength(1);
    expect(errors(bounce({ rows: 2, cols: 3 }, "sides"))).toHaveLength(1);

    const board = { rows: 3, cols: 3, tap: "mark" };
    expect(errors(shots([]))).toHaveLength(1);
    expect(errors(shots({ ...board, tap: "shoot", ship: 5 }))).toHaveLength(2);
    expect(errors(shots({ ...board, apart: "walls" }))).toHaveLength(1);
    for (const hides of [{}, { ship: 2, apart: "sides" }]) {
      expect(errors(shots({ ...board, ...hides }))).toEqual([
        "/operations/shots: a ship, or how pots keep apart, one of them",
      ]);
    }
    expect(errors(shots({ ...board, apart: "sides", fits: true }))).toEqual([
      "/operations/shots/fits: true beside a ship and its shots, or left out",
    ]);
    const boxes = [["A1", "A2"], ["A2", "A3"], ["A1", "B2"], ["Z1"]];
    expect(errors(shots({ ...board, ship: 2, laid: boxes }))).toEqual([
      "/operations/shots/laid/1: a box over another",
      "/operations/shots/laid/2: the squares of a box of this board",
      "/operations/shots/laid/3: the squares of a box of this board",
    ]);
    expect(errors(shots({ ...board, tap: "box", ship: 2, laid: [["A1", "A2"]] }))).toHaveLength(1);
    // The number a goal asks is of what the board has: shots of a ship, pots of none.
    expect(errors(shots({ ...board, ship: 2 }, "most"))).toHaveLength(1);
    expect(errors(shots({ ...board, apart: "sides" }, "fewest"))).toHaveLength(1);
    expect(errors(shots({ ...board, ship: 2 }, "all"))).toHaveLength(1);
    expect(errors(shots({ ...board, ship: 2 }, "boxes"))).toHaveLength(1);
    expect(errors(shots({ ...board, tap: "box", ship: 2 }, "fewest"))).toHaveLength(1);
    expect(errors(shots({ ...board, tap: "box", apart: "sides" }, "most"))).toHaveLength(1);
    expect(errors(shots({ ...board, ship: 4 }, "fewest"))).toHaveLength(1);

    for (const goal of [
      { triangles_value: { of: "up" } },
      { bounce_value: { of: "corner" } },
      { shots_value: { of: "fewest" } },
    ]) {
      expect(errors(scene({ choose: {} }, goal)).join()).toContain("the scene allows no operation");
      expect(errors(scene({ choose: {} }, { [Object.keys(goal)[0] as string]: 1 }))).not.toEqual(
        [],
      );
    }
  });

  test("has its parts by what it draws and what its learner does", () => {
    const ids = (input: unknown) => parts(read(input), []).map(({ id }) => id);
    expect(ids(triangles({ side: 2, paint: "one" }))).toEqual(["A1", "B1", "B2", "B3"]);
    expect(ids(triangles({ side: 2, lay: true }))).toEqual([
      ...["A1", "B1", "B2", "B3", "side-A1-B2", "side-B1-B2", "side-B2-B3"],
    ]);
    const table = ["ball", "way", "upper-left", "upper-right", "lower-left", "lower-right"];
    expect(ids(bounce({ rows: 2, cols: 3 }))).toEqual([...table, "run", "back"]);
    expect(ids(bounce({ rows: 2, cols: 3, unfold: true }))).toEqual([
      ...[...table, "run", "unfold", "back"],
    ]);
    expect(ids(shots({ rows: 2, cols: 2, ship: 2, tap: "mark" }))).toEqual([
      ...["A1", "A2", "B1", "B2"],
    ]);
  });
});
