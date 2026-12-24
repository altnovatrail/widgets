import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { boxesOf, countsJson, countsOf, mostRounds, packedOf, standing } from "./counts.ts";
import { things as bars, limit, workLimit } from "./index.ts";
import { chosenOf, type Move, type Scene, type State } from "./kind.ts";
import { parts } from "./parts.ts";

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

const played = (scene: Scene, moves: readonly Move[]) => {
  let state: State = bars.start(scene);
  for (const move of moves) {
    const r = bars.play(scene, state, move, { version: 0, seed: "0" });
    if (!r.ok) return r.reason;
    state = r.state;
  }
  return state;
};

// A basket of 58 lemons and one of 23, in packs of ten and ones.
const lemons = {
  bars: {
    things: { lemon: { picture: "lemon", packs: true } },
    groups: [
      { id: "a", holder: "basket", items: { lemon: 58 } },
      { id: "b", holder: "basket", items: { lemon: 23 } },
    ],
    rows: "aligned",
  },
};

describe("packs of ten", () => {
  test("lay a kind as its packs, then its ones, and count each pack as ten", () => {
    const scene = read({ ...lemons, goal: { difference: { a: { in: "a" }, b: { in: "b" } } } });
    const stood = standing(scene, countsOf(scene, {}));
    expect(stood.filter((one) => one.group === "a").map((one) => one.part)).toEqual([
      ...["a-p1", "a-p2", "a-p3", "a-p4", "a-p5"],
      ...Array.from({ length: 8 }, (_, i) => `a-${i + 1}`),
    ]);
    expect(stood.filter((one) => one.ten).length).toBe(7);
    expect(scene.answer).toBe(35);
    const ids = parts(scene).map((p) => [p.id, p.of]);
    expect(ids).toContainEqual(["a-p5", "pack"]);
    expect(ids).toContainEqual(["a-9", "thing"]);
    expect(ids).not.toContainEqual(["a-10", "thing"]);
    expect(ids).not.toContainEqual(["a-p6", "pack"]);
    // Moved lemons may bring the second basket the first's: 81 lie as eight packs and one.
    const moving = read({ ...lemons, operations: { move: [{ from: "a", to: "b" }] } });
    const kinds = parts(moving).map((p) => p.id);
    expect(kinds).toContain("b-p8");
    expect(kinds).not.toContain("b-p9");
  });

  test("move a pack as ten things of its kind, and let a group lay 24 at most, a pack as one", () => {
    const scene = read({ ...lemons, operations: { move: [{ from: "a", to: "b" }] } });
    const state = played(scene, [{ move: { from: "a", to: "b", count: 10, thing: "lemon" } }]);
    expect(state).toEqual({ counts: { a: { lemon: 48 }, b: { lemon: 33 } } });
    // Ninety-nine lemons lay as nine packs and nine ones: eighteen.
    expect(
      errorsOf({
        bars: { ...lemons.bars, groups: [{ id: "a", items: { lemon: 99 } }] },
      }),
    ).toEqual([]);
    const ducks = {
      bars: {
        things: { duck: { picture: "duck" } },
        groups: [{ id: "a", items: { duck: 25 } }],
        rows: "aligned",
      },
    };
    const five = ["a", "b", "c", "d", "e"].map((id) => ({ id, items: { duck: 24 } }));
    expect(errorsOf({ bars: { ...ducks.bars, groups: five } })).toEqual([
      { path: "/bars/groups", message: "at most 100 things in all" },
    ]);
    expect(errorsOf(ducks)).toEqual([
      {
        path: "/bars/groups/0/items",
        message: "at most 24 things a group lays, a pack of ten as one",
      },
    ]);
  });

  test("refuse packs of a thing with parts, out of rows of groups, beside pair or beside a kind", () => {
    expect(
      errorsOf({
        bars: { ...lemons.bars, things: { lemon: { picture: "lemon", packs: true, parts: 2 } } },
      })[0],
    ).toMatchObject({ path: "/bars/things/lemon/packs" });
    expect(errorsOf({ bars: { ...lemons.bars, by: "kind" } })).toEqual([
      { path: "/bars/things/lemon/packs", message: "packs in rows of groups" },
    ]);
    const few = [
      { id: "a", items: { lemon: 3 } },
      { id: "b", items: { lemon: 2 } },
    ];
    expect(errorsOf({ bars: { ...lemons.bars, groups: few }, operations: { pair: {} } })).toEqual([
      { path: "/operations/pair", message: "rows of things not in packs" },
    ]);
    expect(
      errorsOf({
        bars: {
          ...lemons.bars,
          things: { ...lemons.bars.things, pear: { picture: "pear" } },
          groups: [{ id: "a", items: { lemon: 12, pear: 2 } }, lemons.bars.groups[1]],
        },
      }),
    ).toEqual([{ path: "/bars/groups/0", message: "a kind in packs of ten alone in its group" }]);
  });
});

// A basket of 21 pears dealt out into three plates, a pear each round.
const pears = {
  bars: {
    things: { pear: { picture: "pear" } },
    groups: [
      { id: "basket", holder: "basket", items: { pear: 21 } },
      ...["x", "y", "z"].map((id) => ({ id, holder: "plate", items: {} })),
    ],
    rows: "aligned",
  },
  operations: { deal: { to: ["x", "y", "z"] } },
};

describe("the operation deal", () => {
  test("gives a thing to each holder a round, from the groups that hold them, to the last", () => {
    const scene = read({ ...pears, goal: { "in-each": { into: 3 } } });
    expect(scene.deal).toEqual({ to: ["x", "y", "z"], from: ["basket"], thing: "pear" });
    expect(scene.answer).toBe(7);
    expect(scene.witness).toEqual({ things: 21, into: 3, each: 7, left: 0 });
    expect(bars.start(scene)).toEqual({ dealt: 0 });
    const state = played(scene, [{ deal: { count: 2 } }]);
    expect(state).toEqual({ dealt: 2 });
    expect(countsJson(countsOf(scene, state))).toEqual({
      basket: { pear: 15 },
      x: { pear: 2 },
      y: { pear: 2 },
      z: { pear: 2 },
    });
    expect(played(scene, [{ deal: { count: 8 } }])).toBe("none-left");
    expect(played(scene, [{ deal: { count: 0 } }])).toBe("not-a-move");
    expect(played(scene, [{ deal: { count: 1, to: "x" } }] as unknown as Move[])).toBe(
      "not-a-move",
    );
    expect(played(scene, [{ pack: { count: 1 } }])).toBe("op-not-in-scene");
    expect(bars.moves(scene, bars.start(scene))).toEqual([{ deal: { count: 1 } }]);
    expect(keyOf({ ...pears, goal: { "in-each": { into: 3 } } })).toMatchObject({ key: 7 });
    // A state from outside past the rounds the things make counts as none dealt.
    expect(countsJson(countsOf(scene, { dealt: 8 }))).toMatchObject({ x: { pear: 0 } });
    expect(parts(scene).map((p) => p.id)).toEqual(
      expect.arrayContaining(["x-7", "deal", "basket-21"]),
    );
    expect(parts(scene).map((p) => p.id)).not.toContain("x-8");
  });

  test("keeps a holder to 24 things, and measures its states by the rounds alone", () => {
    const many = {
      ...pears,
      bars: {
        ...pears.bars,
        groups: [
          { id: "a", items: { pear: 24 } },
          { id: "b", items: { pear: 24 } },
          { id: "c", items: { pear: 24 } },
          { id: "x", items: {} },
          { id: "y", items: {} },
        ],
      },
      operations: { deal: { to: ["x", "y"] } },
    };
    const scene = read(many);
    expect(mostRounds(scene)).toBe(24);
    expect(played(scene, [{ deal: { count: 25 } }])).toBe("too-many");
    const graph = stateGraph(bars, many, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(25);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
  });

  test("answers in-each over the things and leaves the counts alone where the holders differ", () => {
    const four = read({ ...pears, goal: { "in-each": { into: 4 } } });
    expect(four.answer).toBe(5);
    expect(four.witness).toEqual({ things: 21, into: 4, each: 5, left: 1 });
    expect(four.made).toBeNull();
    expect(errorsOf({ ...pears, goal: { "in-each": { into: 30 } } })[0]).toMatchObject({
      path: "/goal/in-each/into",
    });
  });

  test("refuses holders that hold things, given twice or of no group, two kinds, or another operation", () => {
    const deal = (to: unknown, groups = pears.bars.groups) =>
      errorsOf({ ...pears, bars: { ...pears.bars, groups }, operations: { deal: { to } } });
    expect(deal(["x", "w"])).toEqual([
      { path: "/operations/deal/to/1", message: "a group of the scene" },
    ]);
    expect(deal(["x", "x"])).toEqual([
      { path: "/operations/deal/to/1", message: "a holder of its own" },
    ]);
    expect(deal(["x", "basket"])).toEqual([
      { path: "/operations/deal/to/1", message: "a holder given nothing" },
    ]);
    const two = errorsOf({
      ...pears,
      bars: {
        ...pears.bars,
        things: { pear: { picture: "pear" }, apple: { picture: "apple" } },
        groups: [...pears.bars.groups, { id: "w", items: { apple: 3 } }],
      },
    });
    expect(two).toEqual([
      { path: "/operations/deal", message: "things of one kind to deal, no fence hiding them" },
    ]);
    expect(
      errorsOf({
        ...pears,
        operations: { ...pears.operations, add: [{ to: "x", thing: "pear" }] },
      }),
    ).toEqual([{ path: "/operations", message: "deal alone, beside no other operation" }]);
    expect(errorsOf({ ...pears, bars: { ...pears.bars, by: "kind" } })).toEqual([
      { path: "/operations/deal", message: "rows of groups to deal" },
    ]);
  });
});

// Twenty-two eggs in a basket, packed in boxes of six.
const eggs = {
  bars: {
    things: { egg: { picture: "egg" } },
    groups: [{ id: "a", holder: "basket", items: { egg: 22 } }],
    rows: "aligned",
  },
  operations: { pack: { thing: "egg", size: 6 } },
};

/** The eggs with the last box let be short. */
const rest = { ...eggs, operations: { pack: { thing: "egg", size: 6, rest: true } } };

const three = [
  { id: "3", label: "3" },
  { id: "4", label: "4" },
];

const boxes = (scene: Scene, hidden?: readonly string[]) =>
  parts(scene, hidden)
    .filter((p) => p.of === "box" || p.of === "button")
    .map((p) => p.id);

describe("the operation pack", () => {
  test("draws a box round a line a tap, no thing moved, the full boxes alone", () => {
    const scene = read(eggs);
    expect(scene.pack).toEqual({ thing: "egg", size: 6, group: "a", rest: false });
    // The group lies in lines of a box's worth, whether or not the scene says so.
    expect(scene.groups[0]?.line).toBe(6);
    expect(mostRounds(scene)).toBe(3);
    expect(bars.start(scene)).toEqual({ packed: 0 });
    const state = played(scene, [{ pack: { count: 3 } }]);
    expect(state).toEqual({ packed: 3 });
    expect(countsJson(countsOf(scene, state))).toEqual({ a: { egg: 22 } });
    expect(packedOf(scene, state)).toBe(3);
    expect(boxesOf(scene, 3)).toEqual([6, 6, 6]);
    expect(played(scene, [{ pack: { count: 4 } }])).toBe("short");
    expect(played(scene, [{ pack: { size: 6 } }] as unknown as Move[])).toBe("not-a-move");
    expect(played(scene, [{ deal: { count: 1 } }])).toBe("op-not-in-scene");
    expect(boxes(scene)).toEqual(["packed-1", "packed-2", "packed-3", "pack", "undo"]);
    const graph = stateGraph(bars, eggs, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(4);
  });

  test("lets the last box be short where the scene does, and then finds nothing to pack", () => {
    const scene = read(rest);
    expect(mostRounds(scene)).toBe(4);
    expect(boxesOf(scene, 4)).toEqual([6, 6, 6, 4]);
    expect(played(scene, [{ pack: { count: 4 } }])).toEqual({ packed: 4 });
    expect(played(scene, [{ pack: { count: 5 } }])).toBe("empty");
    // Things that fill every box leave nothing either, though no box may be short.
    const full = read({
      ...eggs,
      bars: { ...eggs.bars, groups: [{ id: "a", items: { egg: 12 } }] },
    });
    expect(played(full, [{ pack: { count: 3 } }])).toBe("empty");
  });

  test("packs no box on a scene that plays none", () => {
    const scene = read({ bars: eggs.bars });
    expect(packedOf(scene, { packed: 2 })).toBe(0);
    expect(boxesOf(scene, 2)).toEqual([]);
    expect(mostRounds(scene)).toBe(0);
  });

  test("lays its options as parts that no tap chooses, as deal does", () => {
    const packing = read({ ...eggs, bars: { ...eggs.bars, options: three } });
    const dealing = read({ ...pears, bars: { ...pears.bars, options: three } });
    for (const [scene, start] of [
      [packing, { packed: 0 }],
      [dealing, { dealt: 0 }],
    ] as const) {
      expect(bars.start(scene)).toEqual(start);
      expect(chosenOf(scene, { ...start, chosen: "3" })).toBeNull();
      expect(played(scene, [{ choose: "3" }])).toBe("op-not-in-scene");
      expect(bars.moves(scene, bars.start(scene)).some((move) => "choose" in move)).toBe(false);
      expect(parts(scene).map((p) => p.id)).toContain("option-3");
    }
  });

  test("hides its buttons, and deal's, on a step that names them", () => {
    expect(boxes(read(eggs), ["pack"])).toEqual(["packed-1", "packed-2", "packed-3"]);
    expect(boxes(read(pears), ["deal"])).toEqual([]);
    expect(boxes(read(pears), ["pack"])).toEqual(["deal"]);
  });

  test("answers groups rounding down or up, and meets it by the boxes of its size", () => {
    const met = (input: unknown) => {
      const scene = read(input);
      return Array.from({ length: mostRounds(scene) + 1 }, (_, packed) => packed).filter((packed) =>
        bars.meets(scene, { packed }),
      );
    };
    const down = { ...eggs, goal: { groups: { size: 6, round: "down" } } };
    expect(read(down).answer).toBe(3);
    expect(read(down).witness).toEqual({ things: 22, size: 6, full: 3, left: 4 });
    expect(met(down)).toEqual([3]);
    const up = { ...rest, goal: { groups: { size: 6, round: "up", of: "egg" } } };
    expect(keyOf(up)).toMatchObject({ key: 4 });
    expect(met(up)).toEqual([4]);
    // The full boxes alone are none of the count for every egg.
    expect(met({ ...eggs, goal: { groups: { size: 6, round: "up" } } })).toEqual([]);
    const five = { ...rest, goal: { groups: { size: 5, round: "down" } } };
    expect(read(five).answer).toBe(4);
    expect(met(five)).toEqual([]);
    expect(
      errorsOf({
        bars: { ...eggs.bars, groups: [{ id: "a", items: { egg: 3 } }] },
        goal: { groups: { size: 6, round: "down" } },
      }),
    ).toEqual([{ path: "/goal/groups", message: "things that fill a box, at least" }]);
  });

  test("refuses what it cannot draw a box round", () => {
    const pack = (value: unknown, bars: object = eggs.bars) =>
      errorsOf({ bars, operations: { pack: value } });
    const six = { thing: "egg", size: 6 };
    const path = "/operations/pack";
    expect(pack({ thing: "egg", size: 11 })[0]).toMatchObject({ path: `${path}/size` });
    expect(pack({ thing: "egg", size: 1 })[0]).toMatchObject({ path: `${path}/size` });
    expect(pack({ ...six, rest: 1 })).toEqual([{ path: `${path}/rest`, message: "true or false" }]);
    expect(pack(six, { ...eggs.bars, things: { egg: { picture: "egg", packs: true } } })).toEqual([
      { path: `${path}/thing`, message: "a thing not in packs of ten" },
    ]);
    const things = { ...eggs.bars.things, hen: { picture: "hen" } };
    const alone = [
      {
        path: `${path}/thing`,
        message: "a thing one group holds, and nothing else, no fence hiding it",
      },
    ];
    expect(pack({ thing: "hen", size: 6 }, { ...eggs.bars, things })).toEqual(alone);
    for (const groups of [
      [
        { id: "a", items: { egg: 12 } },
        { id: "b", items: { egg: 10 } },
      ],
      [{ id: "a", items: { egg: 12, hen: 1 } }],
      [{ id: "a", holder: "fence", items: { egg: 12 } }],
    ]) {
      expect(pack(six, { ...eggs.bars, things, groups })).toEqual(alone);
    }
    const four = { ...eggs.bars, groups: [{ id: "a", items: { egg: 4 } }] };
    expect(pack(six, four)).toEqual([
      { path: `${path}/size`, message: "things that fill a box, at least" },
    ]);
    expect(pack({ ...six, rest: true }, four)).toEqual([]);
    const lined = { ...eggs.bars, groups: [{ id: "a", items: { egg: 22 }, line: 5 }] };
    expect(pack(six, lined)).toEqual([{ path, message: "a box's size that is the group's line" }]);
    expect(pack(six, { ...eggs.bars, rows: "bands" })).toEqual([
      { path, message: "aligned rows of groups to pack" },
    ]);
  });
});

describe("a group's own line", () => {
  const lined = (bars: object, line: unknown = 5) =>
    errorsOf({
      bars: { ...eggs.bars, groups: [{ id: "a", items: { egg: 12 }, line }], ...bars },
    });

  test("holds 2 to 10 things of an aligned row", () => {
    expect(read({ bars: eggs.bars }).groups[0]?.line).toBeNull();
    expect(lined({})).toEqual([]);
    for (const line of [1, 11, 2.5]) {
      expect(lined({}, line)[0]).toMatchObject({ path: "/bars/groups/0/line" });
    }
  });

  test("is refused out of aligned rows of groups, and of things in packs of ten", () => {
    const wrong = [
      {
        path: "/bars/groups/0/line",
        message: "a line of an aligned row of a group, of things not in packs",
      },
    ];
    expect(lined({ rows: "bands" })).toEqual(wrong);
    expect(lined({ rows: undefined })).toEqual(wrong);
    expect(lined({ by: "kind" })).toEqual(wrong);
    expect(lined({ things: { egg: { picture: "egg", packs: true } } })).toEqual(wrong);
  });
});

// Five plates of three cakes, and one of two.
const plates = {
  bars: {
    things: { cake: { picture: "cupcake" } },
    groups: [
      { id: "a", holder: "plate", items: { cake: 3 }, copies: 5 },
      { id: "b", holder: "plate", items: { cake: 2 } },
    ],
    rows: "aligned",
  },
};

describe("copies and total", () => {
  test("count a group as many times as the copies it stands for", () => {
    const scene = read({ ...plates, goal: { total: {} } });
    expect(scene.groups[0]?.copies).toBe(5);
    expect(scene.answer).toBe(17);
    expect(scene.witness).toEqual({ groups: ["a", "b"], counts: [3, 2], copies: [5, 1] });
    expect(read({ ...plates, goal: { total: { in: "a" } } }).answer).toBe(15);
    expect(keyOf({ ...plates, goal: { total: {} } })).toMatchObject({ key: 17 });
  });

  test("refuse copies out of rows of groups, beside an operation, or under another goal", () => {
    expect(errorsOf({ bars: { ...plates.bars, by: "kind" } })).toEqual([
      { path: "/bars/groups/0/copies", message: "copies in rows of groups" },
    ]);
    expect(errorsOf({ ...plates, operations: { add: [{ to: "b", thing: "cake" }] } })).toEqual([
      { path: "/operations", message: "copies beside no operation" },
    ]);
    expect(errorsOf({ ...plates, goal: { most: {} } })).toEqual([
      { path: "/goal", message: "total, where a group stands for copies" },
    ]);
    expect(
      errorsOf({
        bars: { ...plates.bars, groups: [{ id: "a", items: { cake: 11 }, copies: 10 }] },
        goal: { total: {} },
      }),
    ).toEqual([{ path: "/goal", message: "an answer of 100 at most" }]);
    expect(errorsOf({ ...plates, goal: { total: { of: "cake", in: "a" } } })).toEqual([]);
  });
});

// Three ponds of 21, 5 and 10 ducks, and ducks may swim from the first to the others.
const ponds = {
  bars: {
    things: { duck: { picture: "duck" } },
    groups: [
      { id: "a", holder: "pond", items: { duck: 21 } },
      { id: "b", holder: "pond", items: { duck: 5 } },
      { id: "c", holder: "pond", items: { duck: 10 } },
    ],
    rows: "aligned",
  },
};

describe("even-out and to-reach", () => {
  test("even-out passes the things past the share, along the ways where the scene gives them", () => {
    const goal = { "even-out": {} };
    const scene = read({ ...ponds, goal });
    expect(scene.answer).toBe(9);
    expect(scene.witness).toEqual({
      groups: ["a", "b", "c"],
      counts: [21, 5, 10],
      each: 12,
      by: [{ move: { from: "a", to: "b", count: 7 } }, { move: { from: "a", to: "c", count: 2 } }],
    });
    expect(scene.made).toBeNull();
    const moving = {
      ...ponds,
      goal,
      operations: {
        move: [
          { from: "a", to: "b" },
          { from: "a", to: "c" },
        ],
      },
    };
    const made = read(moving);
    expect(made.made && countsJson(made.made)).toEqual({
      a: { duck: 12 },
      b: { duck: 12 },
      c: { duck: 12 },
    });
    expect(keyOf(moving)).toMatchObject({ key: 9 });
    const meets = (state: unknown) => bars.meets(made, state as State);
    expect(meets({ counts: { a: { duck: 12 }, b: { duck: 12 }, c: { duck: 12 } } })).toBe(true);
    expect(meets({ counts: { a: { duck: 13 }, b: { duck: 11 }, c: { duck: 12 } } })).toBe(false);
  });

  test("even-out asks of things in packs of ten where nothing moves, and refuses them where they do", () => {
    const boxes = {
      bars: {
        things: { lemon: { picture: "lemon", packs: true } },
        groups: [
          { id: "a", items: { lemon: 45 } },
          { id: "b", items: { lemon: 25 } },
          { id: "c", items: { lemon: 29 } },
        ],
        rows: "bands",
      },
      goal: { "even-out": {} },
    };
    expect(proofJson(prove(bars, boxes, "0"))).toMatchObject({ key: 12, witness: { each: 33 } });
    const operations = { move: [{ from: "a", to: "b" }] };
    expect(errorsOf({ ...boxes, operations })).toEqual([
      {
        path: "/goal/even-out",
        message: "things not in packs of ten, where the scene moves them",
      },
    ]);
  });

  test("even-out refuses one group, things that share out unevenly, or groups already even", () => {
    const groups = (...counts: number[]) => ({
      bars: {
        ...ponds.bars,
        groups: counts.map((duck, i) => ({ id: "abc"[i] as string, items: { duck } })),
      },
      goal: { "even-out": {} },
    });
    expect(errorsOf(groups(4))).toEqual([
      { path: "/goal/even-out", message: "two groups or more" },
    ]);
    expect(errorsOf(groups(4, 5))).toEqual([
      { path: "/goal/even-out", message: "things that share out evenly" },
    ]);
    expect(errorsOf(groups(4, 4))).toEqual([
      { path: "/goal/even-out", message: "groups that do not hold as many" },
    ]);
  });

  test("to-reach counts what a group lacks of the target, added where the scene adds it", () => {
    const goal = { "to-reach": { in: "b", target: 15 } };
    expect(read({ ...ponds, goal }).answer).toBe(10);
    const adding = { ...ponds, goal, operations: { add: [{ to: "b", thing: "duck" }] } };
    const scene = read(adding);
    expect(scene.made && countsJson(scene.made)).toMatchObject({ b: { duck: 15 } });
    expect(keyOf(adding)).toMatchObject({ key: 10 });
    expect(
      read({
        ...ponds,
        goal: {
          "to-reach": { in: "b", target: 15, after: [{ move: { from: "a", to: "b", count: 4 } }] },
        },
      }).answer,
    ).toBe(6);
    expect(errorsOf({ ...ponds, goal: { "to-reach": { in: "b", target: 5 } } })).toEqual([
      { path: "/goal/to-reach", message: "a target past what the group holds" },
    ]);
  });
});

describe("ways past one and its way back", () => {
  test("go round three groups of one kind, their states measured", () => {
    const round = {
      bars: {
        ...ponds.bars,
        groups: [
          { id: "a", items: { duck: 12 } },
          { id: "b", items: { duck: 12 } },
          { id: "c", items: { duck: 12 } },
        ],
      },
      operations: {
        move: [
          { from: "a", to: "b" },
          { from: "b", to: "c" },
          { from: "c", to: "a" },
        ],
      },
    };
    // The counts of 36 ducks in three ponds of 24 at most: 703 ways to lay 36, less those past 24.
    const graph = stateGraph(bars, round, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(469);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
    expect(469).toBeLessThan(limit);
  });

  test("refuse past 5000 states with the options' choices", () => {
    const groups = ["a", "b", "c", "d", "e"].map((id) => ({ id, items: { duck: 12 } }));
    const ways = groups.slice(1).map((g) => ({ from: "a", to: g.id }));
    expect(errorsOf({ bars: { ...ponds.bars, groups }, operations: { move: ways } })).toEqual([
      {
        path: "/operations/move",
        message: "ways whose counts, times the options' choices, are 5000 at most",
      },
    ]);
  });
});

describe("what touch makes, the kind makes", () => {
  test("a kind in packs dealt into holders or added before a way lays packs there", () => {
    const dealt = read({
      bars: {
        things: { lemon: { picture: "lemon", packs: true } },
        groups: [
          { id: "a", items: { lemon: 60 } },
          { id: "x", items: {} },
          { id: "y", items: {} },
        ],
        rows: "aligned",
      },
      operations: { deal: { to: ["x", "y"] } },
    });
    const ids = parts(dealt).map((p) => p.id);
    expect(ids).toContain("x-p3");
    expect(ids).not.toContain("x-p4");
    const added = errorsOf({
      bars: {
        things: { lemon: { picture: "lemon", packs: true } },
        groups: [
          { id: "a", items: {} },
          { id: "b", items: {} },
        ],
        rows: "aligned",
      },
      operations: { add: [{ to: "a", thing: "lemon", most: 30 }], move: [{ from: "a", to: "b" }] },
    });
    // Things in packs added name their most, which a scene that moves things gives none.
    expect(added).toContainEqual({
      path: "/operations",
      message: "an add's most where nothing moves",
    });
  });

  test("a pack moves whole and a loose thing alone, never a pack opened", () => {
    const moving = { ...lemons, operations: { move: [{ from: "a", to: "b" }] } };
    const scene = read(moving);
    expect(bars.moves(scene, bars.start(scene))).toContainEqual({
      move: { from: "a", to: "b", count: 10, thing: "lemon" },
    });
    expect(played(scene, [{ move: { from: "a", to: "b", count: 8 } }])).toMatchObject({
      counts: { a: { lemon: 50 } },
    });
    expect(played(scene, [{ move: { from: "a", to: "b", count: 9 } }])).toBe("none-left");
    expect(played(scene, [{ move: { from: "a", to: "b", count: 18 } }])).toMatchObject({
      counts: { a: { lemon: 40 } },
    });
    // Forty against thirty: five to move, but the first basket holds no loose lemon.
    const whole = {
      bars: {
        ...lemons.bars,
        groups: [
          { id: "a", items: { lemon: 40 } },
          { id: "b", items: { lemon: 30 } },
        ],
      },
      operations: { move: [{ from: "a", to: "b" }] },
      goal: { same: { a: "a", b: "b" } },
    };
    expect(errorsOf(whole)).toEqual([
      {
        path: "/goal/same",
        message: "as many made within 24 things a group lays, a pack of ten whole",
      },
    ]);
  });

  test("a statement's moves and same keep a group within 24 things", () => {
    const ducks = (a: number, b: number) => ({
      things: { duck: { picture: "duck" } },
      groups: [
        { id: "a", items: { duck: a } },
        { id: "b", items: { duck: b } },
      ],
      rows: "aligned",
    });
    const after = [{ move: { from: "b", to: "a", count: 8 } }];
    expect(
      errorsOf({
        bars: ducks(20, 10),
        operations: { move: [{ from: "b", to: "a" }] },
        goal: { difference: { a: { in: "a" }, b: { in: "b" }, after } },
      }),
    ).toEqual([
      {
        path: "/goal/difference/after/0/move",
        message: "a group that lays at most 24 things then, a pack of ten as one",
      },
    ]);
    const mixed = {
      bars: {
        things: { lemon: { picture: "lemon", packs: true }, duck: { picture: "duck" } },
        groups: [
          { id: "a", items: { lemon: 40 } },
          { id: "b", items: { duck: 1 } },
        ],
        rows: "aligned",
      },
      operations: { add: [{ to: "b", thing: "duck" }] },
      goal: { same: { a: "a", b: "b" } },
    };
    expect(errorsOf(mixed)).toEqual([
      {
        path: "/goal/same",
        message: "as many made within 24 things a group lays, a pack of ten whole",
      },
    ]);
  });

  test("even-out passes things along chains of ways", () => {
    const ponded = (counts: Record<string, number>, move: object[]) => ({
      bars: {
        ...ponds.bars,
        groups: Object.entries(counts).map(([id, duck]) => ({
          id,
          items: duck > 0 ? { duck } : {},
        })),
      },
      operations: { move },
      goal: { "even-out": {} },
    });
    const crossed = read(
      ponded({ a: 4, b: 4, c: 0, d: 0 }, [
        { from: "a", to: "d" },
        { from: "b", to: "c" },
      ]),
    );
    expect(crossed.made && countsJson(crossed.made)).toEqual({
      a: { duck: 2 },
      b: { duck: 2 },
      c: { duck: 2 },
      d: { duck: 2 },
    });
    const chain = ponded({ a: 6, b: 3, c: 0 }, [
      { from: "a", to: "b" },
      { from: "b", to: "c" },
    ]);
    const scene = read(chain);
    expect(scene.answer).toBe(3);
    expect(scene.witness?.by).toEqual([
      { move: { from: "a", to: "b", count: 3 } },
      { move: { from: "b", to: "c", count: 3 } },
    ]);
    expect(bars.meets(scene, { counts: { a: { duck: 3 }, b: { duck: 3 }, c: { duck: 3 } } })).toBe(
      true,
    );
    expect(keyOf(chain)).toMatchObject({ key: 3 });
    // A taker that only another giver reaches is served by a path that reroutes the first.
    const rerouted = read(
      ponded({ a: 6, b: 6, c: 0, d: 0, e: 6, f: 0 }, [
        { from: "a", to: "c" },
        { from: "a", to: "d" },
        { from: "b", to: "c" },
        { from: "e", to: "f" },
      ]),
    );
    expect(rerouted.made && countsJson(rerouted.made)).toMatchObject({
      c: { duck: 3 },
      d: { duck: 3 },
    });
  });

  test("adds of things in packs name their most, and their counts keep within 5000 states", () => {
    const adding = (most?: number) => ({
      bars: {
        things: { lemon: { picture: "lemon", packs: true } },
        groups: [
          { id: "a", items: {} },
          { id: "b", items: {} },
        ],
        rows: "aligned",
      },
      operations: {
        add: ["a", "b"].map((to) => ({
          to,
          thing: "lemon",
          ...(most === undefined ? {} : { most }),
        })),
      },
    });
    expect(errorsOf(adding())).toEqual([
      { path: "/operations/add", message: "a most for each add of things in packs" },
    ]);
    expect(errorsOf(adding(80))).toEqual([
      {
        path: "/operations/add",
        message:
          "adds of things in packs whose counts, times the options' choices, are 5000 at most",
      },
    ]);
    expect(errorsOf(adding(40))).toEqual([]);
  });

  test("ways whose states times their moves pass the limit of work are refused as read", () => {
    const groups = ["a", "b", "c", "d", "e"].map((id, i) => ({
      id,
      items: i === 0 ? { duck: 15 } : {},
    }));
    const move = groups.flatMap((g) =>
      groups.filter((h) => h !== g).map((h) => ({ from: g.id, to: h.id })),
    );
    expect(errorsOf({ bars: { ...ponds.bars, groups }, operations: { move } })).toEqual([
      {
        path: "/operations/move",
        message: "ways whose states, times the moves from each, are 50000 at most",
      },
    ]);
  });

  test("to-reach takes the first add whose most takes the answer", () => {
    const scene = read({
      bars: {
        things: { egg: { picture: "egg" }, pear: { picture: "pear" } },
        groups: [{ id: "a", items: { egg: 2 } }],
        rows: "aligned",
      },
      operations: {
        add: [
          { to: "a", thing: "egg", most: 2 },
          { to: "a", thing: "pear" },
        ],
      },
      goal: { "to-reach": { in: "a", target: 7 } },
    });
    expect(scene.made && countsJson(scene.made)).toEqual({ a: { egg: 2, pear: 5 } });
  });

  test("groups counts the packing only where it packs all the goal counts", () => {
    const scene = (goal: object) =>
      read({
        bars: {
          things: { egg: { picture: "egg" }, pear: { picture: "pear" } },
          groups: [
            { id: "a", items: { egg: 12 } },
            { id: "b", items: { pear: 12 } },
          ],
          rows: "aligned",
        },
        operations: { pack: { thing: "egg", size: 6 } },
        goal: { groups: { size: 6, round: "down", ...goal } },
      });
    const ways = [
      [{ of: "egg" }, 2, true],
      [{ of: "pear" }, 2, false],
      [{}, 4, false],
    ] as const;
    for (const [goal, answer, met] of ways) {
      expect(scene(goal).answer).toBe(answer);
      expect(bars.meets(scene(goal), { packed: 2 })).toBe(met);
    }
  });
});
