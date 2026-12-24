import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { moved } from "./counts.ts";
import { things as bars, limit, workLimit } from "./index.ts";
import type { Scene } from "./kind.ts";

const read = (input: unknown): Scene => {
  const r = bars.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = bars.read(input);
  return r.ok ? [] : r.errors;
};

const keyOf = (input: unknown) => proofJson(prove(bars, input, "0"));

const opts = (...ids: string[]) => ids.map((id) => ({ id, label: id }));

// Pond A of three ducks and a swan, pond B of two ducks, laid as rows.
const ponds = {
  bars: {
    things: { duck: { picture: "duck" }, swan: { picture: "swan" } },
    groups: [
      { id: "a", holder: "pond", items: { duck: 3, swan: 1 } },
      { id: "b", holder: "pond", items: { duck: 2 } },
    ],
    rows: "aligned",
  },
};

const moving = (move: unknown, members: object = {}) => ({
  ...ponds,
  bars: { ...ponds.bars, ...members },
  operations: { move },
});

const asking = (goal: unknown, operations?: unknown) => ({
  ...ponds,
  goal,
  ...(operations === undefined ? {} : { operations }),
});

const told = (...moves: unknown[]) => moves.map((move) => ({ move }));

describe("the operation move", () => {
  test("reads one way, or one and its way back, and lets each kind of the group it leaves join", () => {
    const scene = read(moving([{ from: "b", to: "a" }]));
    expect(scene.ways).toEqual([{ from: "b", to: "a" }]);
    expect(bars.start(scene)).toEqual({ counts: { a: { duck: 3, swan: 1 }, b: { duck: 2 } } });
    const both = read(
      moving([
        { from: "a", to: "b" },
        { from: "b", to: "a" },
      ]),
    );
    expect(bars.start(both)).toEqual({
      counts: { a: { duck: 3, swan: 1 }, b: { duck: 2, swan: 0 } },
    });
    expect(bars.moves(both, bars.start(both))).toEqual([
      { move: { from: "a", to: "b", count: 1, thing: "duck" } },
      { move: { from: "a", to: "b", count: 1, thing: "swan" } },
      { move: { from: "b", to: "a", count: 1, thing: "duck" } },
      { move: { from: "b", to: "a", count: 1, thing: "swan" } },
    ]);
  });

  test("refuses a way of a group the scene lacks or to itself, a third way or another, no rows", () => {
    expect(errorsOf(moving([{ from: "a", to: "pond" }]))).toEqual([
      { path: "/operations/move/0/to", message: "a group of the scene" },
    ]);
    expect(errorsOf(moving([{ from: 1, to: "a" }]))).toEqual([
      { path: "/operations/move/0/from", message: "a group of the scene" },
    ]);
    expect(errorsOf(moving([{ from: "a", to: "a" }]))).toEqual([
      { path: "/operations/move/0", message: "two groups apart" },
    ]);
    expect(
      errorsOf(
        moving([
          { from: "a", to: "b" },
          { from: "b", to: "a" },
          { from: "a", to: "b" },
        ]),
      ),
    ).toEqual([{ path: "/operations/move/2", message: "a way of its own" }]);
    // Ways past a way and its way back carry things of one kind alone: the ponds hold two.
    expect(
      errorsOf(
        moving(
          [
            { from: "a", to: "b" },
            { from: "a", to: "c" },
          ],
          { groups: [...ponds.bars.groups, { id: "c", holder: "pond", items: {} }] },
        ),
      ),
    ).toEqual([
      {
        path: "/operations/move",
        message: "one way, or one and its way back, but for things of one kind and no add",
      },
    ]);
    expect(errorsOf(moving([{ from: "a", to: "b", by: 1 }]))).toEqual([
      { path: "/operations/move/0/by", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf(moving([{ from: "a", to: "b" }], { rows: undefined }))).toEqual([
      { path: "/operations/move", message: "rows of groups to move things between" },
    ]);
    expect(errorsOf(moving([{ from: "a", to: "b" }], { by: "kind" }))).toEqual([
      { path: "/operations/move", message: "rows of groups to move things between" },
    ]);
  });

  test("refuses a group given a kind past its most, and add beside it of two kinds or elsewhere", () => {
    const three = {
      things: { ...ponds.bars.things, hen: { picture: "hen" } },
      groups: [ponds.bars.groups[0], { id: "b", items: { hen: 1 } }],
    };
    expect(errorsOf(moving([{ from: "a", to: "b" }], three))).toEqual([
      {
        path: "/operations/move",
        message: "at most 2 kinds of things in a group, those moved in among them",
      },
    ]);
    expect(
      errorsOf({
        ...moving([{ from: "a", to: "b" }]),
        operations: { add: [{ to: "b", thing: "duck" }], move: [{ from: "a", to: "b" }] },
      }),
    ).toEqual([
      {
        path: "/operations",
        message: "beside add, things of one kind, added only to the groups they move between",
      },
    ]);
    const birds = {
      bars: {
        things: { bird: { picture: "bird" } },
        groups: [
          { id: "a", items: { bird: 2 } },
          { id: "b", items: { bird: 1 } },
          { id: "c", items: {} },
        ],
        rows: "aligned",
      },
    };
    expect(
      errorsOf({
        ...birds,
        operations: { add: [{ to: "c", thing: "bird" }], move: [{ from: "a", to: "b" }] },
      }),
    ).toEqual([
      {
        path: "/operations",
        message: "beside add, things of one kind, added only to the groups they move between",
      },
    ]);
    expect(
      errorsOf({
        ...birds,
        operations: { add: [{ to: "a", thing: "bird" }], move: [{ from: "a", to: "b" }] },
      }),
    ).toEqual([]);
    // A bird moved in is told from one added by no count, so no most stands beside move.
    expect(
      errorsOf({
        ...birds,
        operations: { add: [{ to: "a", thing: "bird", most: 2 }], move: [{ from: "a", to: "b" }] },
      }),
    ).toEqual([{ path: "/operations", message: "an add's most where nothing moves" }]);
  });

  test("moves the last things of a row where it names no kind, and joins a kind in its order", () => {
    const counts = [
      ["a", [["duck", 3] as const, ["swan", 1] as const]],
      ["b", [["hen", 2] as const]],
    ] as const;
    expect(moved(counts, "a", "b", 2, null)).toEqual([
      [
        "a",
        [
          ["duck", 2],
          ["swan", 0],
        ],
      ],
      [
        "b",
        [
          ["duck", 1],
          ["hen", 2],
          ["swan", 1],
        ],
      ],
    ]);
    expect(moved(counts, "a", "b", 2, "duck")).toEqual([
      [
        "a",
        [
          ["duck", 1],
          ["swan", 1],
        ],
      ],
      [
        "b",
        [
          ["duck", 2],
          ["hen", 2],
        ],
      ],
    ]);
    expect(moved(counts, "a", "b", 2, "swan")).toBeNull();
    expect(moved(counts, "a", "b", 5, null)).toBeNull();
    expect(moved(counts, "c", "b", 1, null)).toBeNull();
  });

  test("a way and its way back over two kinds, and six options, stay within the limits", () => {
    const scene = {
      bars: {
        things: { duck: { picture: "duck" }, swan: { picture: "swan" } },
        groups: [
          { id: "a", items: { duck: 10 } },
          { id: "b", items: { swan: 10 } },
        ],
        rows: "aligned",
        options: opts("1", "2", "3", "4", "5", "6"),
      },
      operations: {
        move: [
          { from: "a", to: "b" },
          { from: "b", to: "a" },
        ],
      },
    };
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(11 * 11 * 7);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
  });

  test("a way and its way back beside add of one kind, and six options, stay within the limits", () => {
    const scene = {
      bars: {
        things: { bird: { picture: "bird" } },
        groups: [
          { id: "a", items: {} },
          { id: "b", items: {} },
        ],
        rows: "aligned",
        options: opts("1", "2", "3", "4", "5", "6"),
      },
      operations: {
        add: [
          { to: "a", thing: "bird" },
          { to: "b", thing: "bird" },
        ],
        move: [
          { from: "a", to: "b" },
          { from: "b", to: "a" },
        ],
      },
    };
    // Each pond takes 0 to 24 birds, the most a group lays, whichever way they came.
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(25 * 25 * 7);
    expect(25 * 25 * 7).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
  });
});

describe("the moves a statement tells", () => {
  test("make the counts a difference, the most and the fewest are read at", () => {
    expect(
      keyOf(
        asking({
          difference: {
            a: { in: "b" },
            b: { in: "a" },
            after: told({ from: "a", to: "b", count: 3 }),
          },
        }),
      ),
    ).toEqual({
      key: 4,
      asks: "value",
      witness: { a: ["b-1", "b-2", "b-3", "b-4", "b-5"], b: ["a-1"] },
    });
    expect(
      keyOf(asking({ most: { of: "swan", after: told({ from: "a", to: "b", count: 1 }) } })),
    ).toEqual({ key: ["b"], asks: "parts", witness: { groups: ["a", "b"], counts: [0, 1] } });
    expect(
      keyOf(asking({ fewest: { after: told({ from: "b", to: "a", count: 1, thing: "duck" }) } })),
    ).toMatchObject({ key: ["b"], witness: { counts: [5, 1] } });
  });

  test("are met where the scene plays their ways, by the totals and the kinds the goal names", () => {
    const goal = {
      difference: {
        a: { in: "b" },
        b: { in: "a" },
        after: told({ from: "a", to: "b", count: 3 }),
      },
    };
    const plain = read(asking(goal, { add: [{ to: "b", thing: "duck" }] }));
    expect(plain.made).toBeNull();
    expect(read(asking(goal, { move: [{ from: "b", to: "a" }] })).made).toBeNull();
    const played = read(asking(goal, { move: [{ from: "a", to: "b" }] }));
    expect(
      bars.meets(played, { counts: { a: { duck: 1, swan: 0 }, b: { duck: 4, swan: 1 } } }),
    ).toBe(true);
    // The goal reads the groups whole, so which kind went is no matter.
    expect(
      bars.meets(played, { counts: { a: { duck: 0, swan: 1 }, b: { duck: 5, swan: 0 } } }),
    ).toBe(true);
    expect(
      bars.meets(played, { counts: { a: { duck: 1, swan: 1 }, b: { duck: 4, swan: 0 } } }),
    ).toBe(false);
    const swans = read(
      asking(
        { ...goal, difference: { ...goal.difference, b: { in: "a", of: "duck" } } },
        { move: [{ from: "a", to: "b" }] },
      ),
    );
    expect(
      bars.meets(swans, { counts: { a: { duck: 1, swan: 0 }, b: { duck: 4, swan: 1 } } }),
    ).toBe(true);
    expect(
      bars.meets(swans, { counts: { a: { duck: 0, swan: 1 }, b: { duck: 5, swan: 0 } } }),
    ).toBe(false);
  });

  test("refuse a group the scene lacks or one of heads, a group to itself, a thing it lacks", () => {
    const fewest = (...moves: unknown[]) => errorsOf(asking({ fewest: { after: told(...moves) } }));
    expect(fewest({ from: "c", to: 1, count: 1 })).toEqual([
      { path: "/goal/fewest/after/0/move/from", message: "a group of the scene" },
      { path: "/goal/fewest/after/0/move/to", message: "a group of the scene" },
    ]);
    expect(fewest({ from: "a", to: "a", count: 1 })).toEqual([
      { path: "/goal/fewest/after/0/move", message: "two groups apart" },
    ]);
    expect(fewest({ from: "a", to: "b", count: 1, thing: "hen" })).toEqual([
      { path: "/goal/fewest/after/0/move/thing", message: "a thing of the scene" },
    ]);
    expect(fewest({ from: "a", to: "b", count: 101 })).toEqual([
      { path: "/goal/fewest/after/0/move/count", message: "a whole number from 1 to 100" },
    ]);
    expect(errorsOf(asking({ fewest: { after: [{ add: {} }] } }))).toEqual([
      { path: "/goal/fewest/after/0", message: 'the member "move" is missing' },
      { path: "/goal/fewest/after/0/add", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf(asking({ fewest: { of: "hen", after: [] } }))).toEqual([
      { path: "/goal/fewest/of", message: "a thing of the scene" },
      { path: "/goal/fewest/after", message: "an array of 1 to 4 items" },
    ]);
    const heads = {
      bars: {
        things: {
          hen: { picture: "hen", parts: 2, part: "leg" },
          cat: { picture: "cat", parts: 4, part: "leg" },
        },
        groups: [
          { id: "yard", items: { hen: 1 } },
          { id: "fence", holder: "fence", items: {}, heads: { count: 3, kinds: ["hen", "cat"] } },
        ],
      },
    };
    expect(
      errorsOf({
        ...heads,
        goal: {
          difference: {
            a: { in: "yard" },
            b: { of: "cat" },
            after: told({ from: "fence", to: "yard", count: 1 }),
          },
        },
      }),
    ).toEqual([
      { path: "/goal/difference/after/0/move/from", message: "a group that shows no heads" },
    ]);
  });

  test("refuse more things than a group holds then, and a kind too many for the group they join", () => {
    expect(
      errorsOf(
        asking({
          most: {
            after: told({ from: "b", to: "a", count: 2 }, { from: "b", to: "a", count: 1 }),
          },
        }),
      ),
    ).toEqual([{ path: "/goal/most/after/1/move", message: "things the group holds then" }]);
    const three = {
      bars: {
        ...ponds.bars,
        things: { ...ponds.bars.things, hen: { picture: "hen" } },
        groups: [ponds.bars.groups[0], { id: "b", items: { hen: 1 } }],
      },
    };
    expect(
      errorsOf({
        ...three,
        goal: { most: { after: told({ from: "a", to: "b", count: 2 }) } },
      }),
    ).toEqual([
      { path: "/goal/most/after/0/move", message: "a group of at most 2 kinds of things" },
    ]);
    expect(
      errorsOf({ ...three, goal: { most: { after: told({ from: "a", to: "b", count: 1 }) } } }),
    ).toEqual([]);
  });
});

describe("same", () => {
  test("moves half the difference where things go from the group of more, else adds it all", () => {
    expect(keyOf(asking({ same: { a: "b", b: "a" } }, { move: [{ from: "a", to: "b" }] }))).toEqual(
      {
        key: 1,
        asks: "value",
        witness: {
          a: ["b-1", "b-2"],
          b: ["a-1", "a-2", "a-3", "a-4"],
          by: [{ move: { from: "a", to: "b", count: 1 } }],
        },
      },
    );
    expect(
      keyOf(asking({ same: { a: "a", b: "b" } }, { add: [{ to: "b", thing: "swan" }] })),
    ).toMatchObject({ key: 2, witness: { by: [{ add: { to: "b", thing: "swan", count: 2 } }] } });
    // An odd difference: one added, then one moved.
    const odd = {
      bars: {
        ...ponds.bars,
        groups: [
          { id: "a", items: { duck: 5 } },
          { id: "b", items: { duck: 2 } },
        ],
      },
      operations: { add: [{ to: "b", thing: "duck" }], move: [{ from: "a", to: "b" }] },
      goal: { same: { a: "a", b: "b" } },
    };
    expect(
      keyOf({ ...odd, bars: { ...odd.bars, things: { duck: { picture: "duck" } } } }),
    ).toMatchObject({
      key: 2,
      witness: {
        by: [
          { add: { to: "b", thing: "duck", count: 1 } },
          { move: { from: "a", to: "b", count: 1 } },
        ],
      },
    });
    const one = {
      ...odd,
      bars: {
        ...odd.bars,
        things: { duck: { picture: "duck" } },
        groups: [
          { id: "a", items: { duck: 3 } },
          { id: "b", items: { duck: 2 } },
        ],
      },
    };
    expect(keyOf(one)).toMatchObject({
      key: 1,
      witness: { by: [{ add: { to: "b", thing: "duck", count: 1 } }] },
    });
    expect(read(one).made).toEqual([
      ["a", [["duck", 3]]],
      ["b", [["duck", 3]]],
    ]);
  });

  test("is met where the two hold as many, whatever kinds moved, and by the option of its number", () => {
    const scene = read({
      ...asking({ same: { a: "a", b: "b" } }, { move: [{ from: "a", to: "b" }] }),
      bars: { ...ponds.bars, options: opts("1", "2") },
    });
    expect(scene.made).toEqual([
      [
        "a",
        [
          ["duck", 3],
          ["swan", 0],
        ],
      ],
      [
        "b",
        [
          ["duck", 2],
          ["swan", 1],
        ],
      ],
    ]);
    expect(
      bars.meets(scene, {
        counts: { a: { duck: 2, swan: 1 }, b: { duck: 3, swan: 0 } },
        chosen: null,
      }),
    ).toBe(true);
    expect(
      bars.meets(scene, {
        counts: { a: { duck: 3, swan: 1 }, b: { duck: 2, swan: 0 } },
        chosen: null,
      }),
    ).toBe(false);
    expect(bars.meets(scene, { chosen: "1" })).toBe(true);
    expect(bars.meets(scene, { chosen: "2" })).toBe(false);
  });

  test("refuses a group the scene lacks, one group twice, two that hold as many, and no way", () => {
    expect(errorsOf(asking({ same: { a: "c", b: 2 } }))).toEqual([
      { path: "/goal/same/a", message: "a group of the scene" },
      { path: "/goal/same/b", message: "a group of the scene" },
    ]);
    expect(errorsOf(asking({ same: { a: "a", b: "a" } }))).toEqual([
      { path: "/goal/same", message: "two groups apart" },
    ]);
    expect(
      errorsOf({
        ...asking({ same: { a: "a", b: "b" } }),
        bars: { ...ponds.bars, groups: [ponds.bars.groups[0], { id: "b", items: { duck: 4 } }] },
      }),
    ).toEqual([{ path: "/goal/same", message: "two groups that do not hold as many" }]);
    expect(errorsOf(asking({ same: { a: "a", b: "b" } }))).toEqual([
      {
        path: "/goal/same",
        message: "a scene that lets things join the group of fewer or go to it",
      },
    ]);
    expect(
      errorsOf(asking({ same: { a: "a", b: "b" } }, { move: [{ from: "b", to: "a" }] })),
    ).toEqual([
      {
        path: "/goal/same",
        message: "a scene that lets things join the group of fewer or go to it",
      },
    ]);
    const many = {
      bars: {
        ...ponds.bars,
        groups: [
          { id: "a", items: { duck: 24 } },
          { id: "b", items: { duck: 4 } },
          ...["c", "d", "e"].map((id) => ({ id, items: { duck: 24 } })),
        ],
      },
    };
    expect(
      errorsOf({
        ...many,
        goal: { same: { a: "a", b: "b" } },
        operations: { add: [{ to: "b", thing: "duck" }] },
      }),
    ).toEqual([{ path: "/goal/same", message: "as many made within 100 things in all" }]);
    // Six ducks apart within a hundred, and the pond of fewer takes five at most.
    expect(
      errorsOf({
        bars: {
          ...many.bars,
          groups: [
            { id: "a", items: { duck: 10 } },
            { id: "b", items: { duck: 4 } },
          ],
        },
        goal: { same: { a: "a", b: "b" } },
        operations: { add: [{ to: "b", thing: "duck", most: 5 }] },
      }),
    ).toEqual([
      { path: "/goal/same", message: "as many made within 100 things in all and the add's most" },
    ]);
    expect(
      keyOf({
        ...many,
        bars: {
          ...many.bars,
          groups: [
            { id: "a", items: { duck: 8 } },
            { id: "b", items: { duck: 4 } },
          ],
        },
        goal: { same: { a: "a", b: "b" } },
        operations: { add: [{ to: "b", thing: "duck", most: 4 }] },
      }),
    ).toMatchObject({ key: 4 });
    // Of two pairs into the pond of fewer, the one whose most takes the whole difference.
    expect(
      keyOf({
        bars: {
          things: { duck: { picture: "duck" }, hen: { picture: "hen" } },
          groups: [
            { id: "a", items: { duck: 10 } },
            { id: "b", items: { duck: 4 } },
          ],
          rows: "aligned",
        },
        goal: { same: { a: "a", b: "b" } },
        operations: {
          add: [
            { to: "b", thing: "duck", most: 2 },
            { to: "b", thing: "hen" },
          ],
        },
      }),
    ).toMatchObject({ key: 6 });
    // An odd difference within 99 things leaves room for the one added before the moves.
    expect(
      keyOf({
        bars: {
          ...many.bars,
          things: { duck: { picture: "duck" } },
          groups: [{ id: "a", items: { duck: 23 } }, ...many.bars.groups.slice(1)],
        },
        goal: { same: { a: "a", b: "b" } },
        operations: { add: [{ to: "b", thing: "duck" }], move: [{ from: "a", to: "b" }] },
      }),
    ).toMatchObject({ key: 10 });
  });
});
