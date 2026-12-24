import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { things as bars, limit, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { columnPairs, crosses, joined, pairMoves, pairsJson, pairsOf, placeIn } from "./pairing.ts";

const read = (input: unknown): Scene => {
  const r = bars.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = bars.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = bars.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = bars.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const pair = (x: string, y: string): Move => ({ pair: { things: [x, y] } });

// Three cups over five saucers, as two rows of groups that pair.
const table = (members: object = {}, goal?: unknown, operations: object = { pair: {} }) => ({
  bars: {
    things: { cup: { picture: "cup" }, saucer: { picture: "saucer" } },
    groups: [
      { id: "cups", items: { cup: 3 } },
      { id: "saucers", items: { saucer: 5 } },
    ],
    rows: "aligned",
    ...members,
  },
  operations,
  ...(goal === undefined ? {} : { goal }),
});

// Fourteen shells over six, a shell paired only with the one in its place.
const shells = (options = 4, by: unknown = "place", lower = 6) => ({
  bars: {
    things: { shell: { picture: "shell" } },
    groups: [
      { id: "ann", items: { shell: 14 } },
      { id: "ben", items: { shell: lower } },
    ],
    rows: "bands",
    options: Array.from({ length: options }, (_, i) => ({ id: String(i), label: String(i) })),
  },
  operations: { pair: { by } },
});

describe("pair by place", () => {
  test("joins the two of one place in either order and parts them, and refuses two of two places", () => {
    const scene = read(shells());
    const one = play(scene, bars.start(scene), pair("ben-2", "ann-2"));
    expect(one).toEqual({ pairs: { "ben-2": "ann-2" }, chosen: null });
    expect(play(scene, one, pair("ann-2", "ben-2"))).toEqual({ pairs: {}, chosen: null });
    expect(refusal(scene, one, pair("ben-1", "ann-2"))).toBe("place");
    expect(refusal(scene, one, pair("ann-14", "ben-6"))).toBe("place");
    expect(refusal(scene, one, pair("ann-7", "ben-7"))).toBe("not-in-scene");
    expect(refusal(scene, one, pair("ann-1", "ann-2"))).toBe("same-row");
  });

  test("lists a move for each thing of the shorter row, and counts none of two places from outside", () => {
    const scene = read(shells());
    expect(pairMoves(scene, [])).toEqual([1, 2, 3, 4, 5, 6].map((n) => [`ann-${n}`, `ben-${n}`]));
    expect(pairsOf(scene, { pairs: { "ben-1": "ann-2", "ben-3": "ann-3" } })).toEqual([
      { upper: 3, lower: 3 },
    ]);
  });

  test("is proved where lines that never cross are too many, and refused past the same limit", () => {
    const graph = stateGraph(bars, shells(), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 6 * 5);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
    const crossing = shells();
    expect(errorsOf({ ...crossing, operations: { pair: {} } })).toMatchObject([
      { path: "/operations/pair" },
    ]);
    // Nine of the shorter row and two options are 1,536 states; four options pass the limit.
    expect(errorsOf(shells(2, "place", 9))).toEqual([]);
    expect(errorsOf(shells(4, "place", 9))).toMatchObject([{ path: "/operations/pair" }]);
    expect(errorsOf(shells(4, "column"))).toContainEqual({
      path: "/operations/pair/by",
      message: "place",
    });
  });
});

describe("pair", () => {
  test("joins a thing of one row to one of the other in either order, and parts them by the same two", () => {
    const scene = read(table());
    const start = bars.start(scene);
    expect(start).toEqual({ pairs: {} });
    const one = play(scene, start, pair("saucers-2", "cups-1"));
    expect(one).toEqual({ pairs: { "saucers-2": "cups-1" } });
    expect(play(scene, one, pair("cups-1", "saucers-2"))).toEqual({ pairs: {} });
    expect(play(scene, one, pair("cups-3", "saucers-5"), pair("cups-2", "saucers-3"))).toEqual({
      pairs: { "saucers-2": "cups-1", "saucers-3": "cups-2", "saucers-5": "cups-3" },
    });
  });

  test("lets a thing paired leave its pair for the new one, from either row", () => {
    const scene = read(table());
    const one = play(scene, bars.start(scene), pair("cups-1", "saucers-1"));
    expect(play(scene, one, pair("cups-1", "saucers-3"))).toEqual({
      pairs: { "saucers-3": "cups-1" },
    });
    expect(play(scene, one, pair("cups-2", "saucers-1"))).toEqual({
      pairs: { "saucers-1": "cups-2" },
    });
  });

  test("refuses two things of one row, a thing the scene lacks, a line that crosses, and no move", () => {
    const scene = read(table());
    const one = play(scene, bars.start(scene), pair("cups-2", "saucers-2"));
    expect(refusal(scene, one, pair("cups-1", "cups-3"))).toBe("same-row");
    expect(refusal(scene, one, pair("saucers-1", "saucers-3"))).toBe("same-row");
    expect(refusal(scene, one, pair("cups-4", "saucers-1"))).toBe("not-in-scene");
    expect(refusal(scene, one, pair("cups-1", "plates-1"))).toBe("not-in-scene");
    expect(refusal(scene, one, pair("cups-1", "saucers-3"))).toBe("crossing");
    expect(refusal(scene, one, pair("cups-3", "saucers-1"))).toBe("crossing");
    for (const move of [
      { pair: { things: ["cups-1"] } },
      { pair: { things: ["cups-1", "cups-1"] } },
      { pair: { things: ["cups-1", 2] } },
      { pair: { things: "cups-1" } },
      { pair: { things: ["cups-1", "saucers-1"], more: 1 } },
      { pair: null },
    ]) {
      expect(refusal(scene, one, move), JSON.stringify(move)).toBe("not-a-move");
    }
    const plain = read({ ...table(), operations: {} });
    expect(refusal(plain, bars.start(plain), pair("cups-1", "saucers-1"))).toBe("op-not-in-scene");
  });

  test("keeps the pairs when an option is chosen, and the choice when a pair is made", () => {
    const scene = read(
      table({
        options: [
          { id: "cups", label: "Cups" },
          { id: "saucers", label: "Saucers" },
        ],
      }),
    );
    const start = bars.start(scene);
    expect(start).toEqual({ pairs: {}, chosen: null });
    expect(play(scene, start, pair("cups-1", "saucers-1"), { choose: "cups" })).toEqual({
      pairs: { "saucers-1": "cups-1" },
      chosen: "cups",
    });
    expect(play(scene, start, { choose: "cups" }, pair("cups-1", "saucers-1"))).toEqual({
      pairs: { "saucers-1": "cups-1" },
      chosen: "cups",
    });
  });

  test("lists each pair a learner can join or part, and none that crosses", () => {
    const scene = read(table());
    const start = bars.start(scene);
    expect(bars.moves(scene, start)).toHaveLength(15);
    const one = play(scene, start, pair("cups-2", "saucers-3"));
    const moves = bars.moves(scene, one);
    expect(moves).toContainEqual(pair("cups-2", "saucers-3"));
    expect(moves).toContainEqual(pair("cups-1", "saucers-3"));
    expect(moves).not.toContainEqual(pair("cups-1", "saucers-4"));
    expect(moves).not.toContainEqual(pair("cups-3", "saucers-2"));
    for (const move of moves) expect(refusal(scene, one, move), JSON.stringify(move)).toBeNull();
  });

  test("reads from outside only the pairs of the two rows, each upper thing once, no line crossing", () => {
    const scene = read(table());
    expect(pairsOf(scene, { pairs: { "saucers-1": "cups-1", "saucers-9": "cups-2" } })).toEqual([
      { upper: 1, lower: 1 },
    ]);
    expect(pairsOf(scene, { pairs: { "saucers-1": "cups-2", "saucers-2": "cups-2" } })).toEqual([
      { upper: 2, lower: 1 },
    ]);
    expect(pairsOf(scene, { pairs: { "saucers-3": "cups-1", "saucers-1": "cups-2" } })).toEqual([
      { upper: 2, lower: 1 },
    ]);
    expect(pairsOf(scene, { pairs: { "cups-1": "saucers-1" } })).toEqual([]);
    expect(pairsOf(scene, { pairs: [] })).toEqual([]);
    expect(pairsOf(scene, null)).toEqual([]);
    expect(
      pairsOf(read({ ...table(), operations: {} }), { pairs: { "saucers-1": "cups-1" } }),
    ).toEqual([]);
  });

  test("names a thing's place in its row, none past the row or of another group", () => {
    const [cups] = read(table()).groups;
    if (cups === undefined) throw new Error("no group");
    expect(placeIn(cups, "cups-3")).toBe(3);
    expect(placeIn(cups, "cups-4")).toBeNull();
    expect(placeIn(cups, "cups-0")).toBeNull();
    expect(placeIn(cups, "cups-01")).toBeNull();
    expect(placeIn(cups, "cupsx-1")).toBeNull();
    expect(placeIn(cups, 1)).toBeNull();
  });

  test("crosses where one line's ends lie on either side of the other's", () => {
    expect(crosses({ upper: 1, lower: 3 }, { upper: 2, lower: 1 })).toBe(true);
    expect(crosses({ upper: 1, lower: 1 }, { upper: 2, lower: 2 })).toBe(false);
    expect(crosses({ upper: 1, lower: 1 }, { upper: 1, lower: 2 })).toBe(false);
  });

  test("on no scene that plays pair, joins nothing and lists nothing", () => {
    const plain = read({ ...table(), operations: {} });
    expect(joined(plain, [], ["cups-1", "saucers-1"])).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(pairMoves(plain, [])).toEqual([]);
    expect(pairsJson(plain, [{ upper: 1, lower: 1 }])).toEqual({});
    expect(columnPairs(plain)).toEqual({ pairs: [], over: [] });
  });
});

describe("the reading of pair", () => {
  test("refuses pair beside another operation", () => {
    expect(
      errorsOf(table({}, undefined, { pair: {}, add: [{ to: "cups", thing: "cup" }] })),
    ).toEqual([{ path: "/operations", message: "pair alone, beside no add, grow or move" }]);
    expect(
      errorsOf(table({}, undefined, { pair: {}, move: [{ from: "cups", to: "saucers" }] })),
    ).toContainEqual({ path: "/operations", message: "pair alone, beside no add, grow or move" });
    expect(errorsOf(table({}, undefined, { pair: { more: 1 } }))).not.toEqual([]);
  });

  test("refuses pair with no rows, in rows by kind, or of other than two groups", () => {
    const message = {
      path: "/operations/pair",
      message: "two rows of groups to pair things between",
    };
    const { rows: _, ...flat } = table().bars;
    expect(errorsOf({ bars: flat, operations: { pair: {} } })).toContainEqual(message);
    expect(errorsOf(table({ by: "kind" }))).toContainEqual(message);
    expect(
      errorsOf(
        table({
          groups: [
            { id: "cups", items: { cup: 3 } },
            { id: "saucers", items: { saucer: 5 } },
            { id: "more", items: { cup: 1 } },
          ],
        }),
      ),
    ).toContainEqual(message);
    expect(errorsOf(table({ groups: [{ id: "cups", items: { cup: 3 } }] }))).toContainEqual(
      message,
    );
  });

  test("refuses pair where a fence hides a row's things", () => {
    expect(
      errorsOf(
        table({
          groups: [
            { id: "cups", items: { cup: 3 } },
            { id: "saucers", holder: "fence", items: { saucer: 5 } },
          ],
        }),
      ),
    ).toContainEqual({ path: "/operations/pair", message: "rows no fence hides" });
  });

  test("refuses, in rows by kind, a thing whose ID is a group's, as each names a row", () => {
    expect(
      errorsOf({
        bars: {
          things: { cup: { picture: "cup" } },
          groups: [
            { id: "cup", items: { cup: 3 } },
            { id: "b", items: { cup: 1 } },
          ],
          rows: "aligned",
          by: "kind",
        },
      }),
    ).toContainEqual({
      path: "/bars/things/cup",
      message: "no ID of another part, as its row is a part",
    });
    for (const id of ["b-1", "option-x", "add-cup", "grow-b"]) {
      expect(
        errorsOf({
          bars: {
            things: { [id]: { picture: "cup" } },
            groups: [
              { id: "a", items: { [id]: 1 } },
              { id: "b", items: { [id]: 1 } },
            ],
            rows: "aligned",
            by: "kind",
          },
        }),
        id,
      ).toContainEqual({
        path: `/bars/things/${id}`,
        message: "no ID of another part, as its row is a part",
      });
    }
    expect(
      errorsOf({
        bars: {
          things: { "b-x": { picture: "cup" } },
          groups: [
            { id: "a", items: { "b-x": 1 } },
            { id: "b", items: { "b-x": 1 } },
          ],
          rows: "aligned",
          by: "kind",
        },
      }),
    ).toEqual([]);
  });
});

describe("the goal paired", () => {
  test("keys the longer row's things left over, met by the pairs column by column with none chosen", () => {
    const scene = read(table({}, { paired: { a: "cups", b: "saucers" } }));
    expect(proofJson(prove(bars, table({}, { paired: { a: "saucers", b: "cups" } }), "0"))).toEqual(
      {
        key: ["saucers-4", "saucers-5"],
        asks: "parts",
        witness: { pairs: { "saucers-1": "cups-1", "saucers-2": "cups-2", "saucers-3": "cups-3" } },
      },
    );
    const start = bars.start(scene);
    expect(bars.meets(scene, start)).toBe(false);
    const columns = play(
      scene,
      start,
      pair("cups-1", "saucers-1"),
      pair("cups-2", "saucers-2"),
      pair("cups-3", "saucers-3"),
    );
    expect(bars.meets(scene, columns)).toBe(true);
    expect(bars.meets(scene, play(scene, columns, pair("cups-3", "saucers-5")))).toBe(false);
    expect(bars.meets(scene, play(scene, columns, pair("cups-3", "saucers-3")))).toBe(false);
  });

  test("keys the upper row's things where it is the longer", () => {
    const scene = table(
      {
        groups: [
          { id: "cups", items: { cup: 4 } },
          { id: "saucers", items: { saucer: 2 } },
        ],
      },
      { paired: { a: "cups", b: "saucers" } },
    );
    expect(proofJson(prove(bars, scene, "0"))).toMatchObject({ key: ["cups-3", "cups-4"] });
  });

  test("meets nothing with an option chosen, and no option answers it", () => {
    const scene = read(
      table(
        {
          options: [
            { id: "cups", label: "Cups" },
            { id: "saucers", label: "Saucers" },
          ],
        },
        { paired: { a: "cups", b: "saucers" } },
      ),
    );
    const columns = play(
      scene,
      bars.start(scene),
      pair("cups-1", "saucers-1"),
      pair("cups-2", "saucers-2"),
      pair("cups-3", "saucers-3"),
    );
    expect(bars.meets(scene, columns)).toBe(true);
    expect(bars.meets(scene, play(scene, columns, { choose: "saucers" }))).toBe(false);
  });

  test("refuses a scene that plays no pair, rows that hold as many, and one group twice", () => {
    expect(
      errorsOf({ ...table({}, { paired: { a: "cups", b: "saucers" } }), operations: {} }),
    ).toEqual([{ path: "/goal/paired", message: "a scene that plays pair" }]);
    expect(
      errorsOf(
        table(
          {
            groups: [
              { id: "cups", items: { cup: 3 } },
              { id: "saucers", items: { saucer: 3 } },
            ],
          },
          { paired: { a: "cups", b: "saucers" } },
        ),
      ),
    ).toEqual([{ path: "/goal/paired", message: "two rows that do not hold as many" }]);
    expect(errorsOf(table({}, { paired: { a: "cups", b: "cups" } }))).not.toEqual([]);
    expect(errorsOf(table({}, { paired: { a: "cups" } }))).not.toEqual([]);
  });
});

describe("take", () => {
  // Two cupcakes on a plate under four guests, the button that bakes one.
  const plate = read({
    bars: {
      things: { rabbit: { picture: "rabbit" }, cupcake: { picture: "cupcake" } },
      groups: [
        { id: "guests", items: { rabbit: 4 } },
        { id: "cupcakes", holder: "plate", items: { cupcake: 2 }, room: 4 },
      ],
      rows: "aligned",
    },
    operations: { add: [{ to: "cupcakes", thing: "cupcake" }] },
  });
  const bake = { add: { to: "cupcakes", thing: "cupcake", count: 1 } } as const;
  const back = (count: number) =>
    ({ take: { from: "cupcakes", thing: "cupcake", count } }) as const;

  test("takes back the last added, never one the scene gave", () => {
    const start = bars.start(plate);
    expect(refusal(plate, start, back(1))).toBe("none-added");
    const two = play(plate, start, bake, bake);
    expect(play(plate, two, back(1))).toEqual(play(plate, start, bake));
    expect(play(plate, two, back(2))).toEqual(start);
    expect(refusal(plate, two, back(3))).toBe("none-added");
  });

  test("is listed where a thing was added, after the adds", () => {
    const start = bars.start(plate);
    expect(bars.moves(plate, start)).toEqual([bake]);
    expect(bars.moves(plate, play(plate, start, bake))).toEqual([bake, back(1)]);
  });

  test("refuses a pair the scene does not add, no count, and a scene that plays no add or plays move", () => {
    const start = play(plate, bars.start(plate), bake);
    expect(refusal(plate, start, { take: { from: "guests", thing: "rabbit", count: 1 } })).toBe(
      "not-in-scene",
    );
    for (const move of [
      back(0),
      back(101),
      { take: { from: "cupcakes", thing: "cupcake" } },
      { take: { from: "cupcakes", thing: "cupcake", count: 1, more: 1 } },
      { take: { from: 1, thing: "cupcake", count: 1 } },
      { take: null },
    ]) {
      expect(refusal(plate, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    const moving = read({
      ...table(
        {
          things: { cup: { picture: "cup" } },
          groups: [
            { id: "cups", items: { cup: 3 } },
            { id: "saucers", items: { cup: 2 } },
          ],
        },
        undefined,
        { add: [{ to: "cups", thing: "cup" }], move: [{ from: "cups", to: "saucers" }] },
      ),
    });
    expect(
      refusal(moving, bars.start(moving), { take: { from: "cups", thing: "cup", count: 1 } }),
    ).toBe("op-not-in-scene");
    const plain = read({ ...table(), operations: {} });
    expect(
      refusal(plain, bars.start(plain), { take: { from: "cups", thing: "cup", count: 1 } }),
    ).toBe("op-not-in-scene");
  });
});

describe("the limits of pair", () => {
  // No crossing keeps the pairings of rows of m and n things at the ways to choose m among m + n,
  // under the kind's limits for the lesson's rows.
  test.each([
    ["the key of the lesson, seven over four, with four options", 7, 4, 4, 330 * 5],
    ["Шкатулка of the lesson, six over seven, with no option", 6, 7, 0, 1716],
  ])("%s", (_, up, down, options, states) => {
    const scene = table({
      groups: [
        { id: "cups", items: { cup: up } },
        { id: "saucers", items: { saucer: down } },
      ],
      ...(options === 0
        ? {}
        : { options: Array.from({ length: options }, (_, i) => ({ id: `${i + 1}`, label: "x" })) }),
    });
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(states);
    expect(states).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
  });

  test("refuse at the reading the pairings past those of six and seven, times the choices", () => {
    const message = {
      path: "/operations/pair",
      message: "two rows whose pairings, times the options' choices, are 1716 at most",
    };
    const sized = (up: number, down: number, members: object = {}) =>
      table({
        groups: [
          { id: "cups", items: { cup: up } },
          { id: "saucers", items: { saucer: down } },
        ],
        ...members,
      });
    expect(errorsOf(sized(6, 7))).toEqual([]);
    expect(errorsOf(sized(7, 7))).toEqual([message]);
    expect(errorsOf(sized(5, 9))).toEqual([message]);
    // Rows of seven and seven pass the kind's limit of work, which the reading keeps clear of.
    expect(stateGraph(bars, sized(7, 7), "0")).toEqual({
      ok: false,
      undecided: "invalid",
      errors: [message],
    });
    const options = { options: [1, 2, 3, 4].map((n) => ({ id: `${n}`, label: `${n}` })) };
    expect(errorsOf(sized(7, 4, options))).toEqual([]);
    expect(errorsOf(sized(6, 7, options))).toEqual([message]);
  });
});
