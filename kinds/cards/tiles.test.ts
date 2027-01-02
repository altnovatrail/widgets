import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { stateGraph } from "../../cores/search.ts";
import { things as cards } from "./index.ts";
import { lying, type Move, type Scene, type State, shows, tried } from "./kind.ts";
import { hiddenBox, parts } from "./parts.ts";
import { cardsSchema, schemaId, version } from "./schema.ts";
import { joints } from "./tiles.ts";

type H = number | "?" | "cloud";
const t = (id: string, a: H, b: H) => ({ id, tile: [a, b] });
const snake = {
  id: "snake",
  layout: "chain",
  cards: [t("t1", 1, 3), t("gap", "?", "?"), t("t3", 3, 4), t("t4", 4, 6)],
};
const tiles = { id: "box", cards: [t("A", 3, 1), t("B", 4, 3), t("C", 3, 3)] };
const tries = ["A", "B", "C"].map((card) => ({ id: `try-${card}`, label: card, try: card }));

function read(input: unknown): Scene {
  const r = cards.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errorsOf = (input: unknown) => {
  const r = cards.read(input);
  return r.ok ? [] : r.errors;
};

function play(scene: Scene, moves: readonly Json[]): State {
  let state = cards.start(scene);
  moves.forEach((move, version) => {
    const played = cards.play(scene, state, move as Move, { version, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  });
  return state;
}

describe("tiles", () => {
  test("reads tiles, their layouts, a box to lay from and the tiles the options try", () => {
    const scene = read({
      groups: [snake, { ...tiles, upright: true }],
      options: tries,
      goal: { domino: "fits" },
    });
    expect(scene.signs).toEqual([]);
    expect(scene.groups.map((g) => [g.layout, g.upright])).toEqual([
      ["chain", false],
      ["row", true],
    ]);
    expect(scene.groups[0]?.cards[1]?.tile).toEqual(["?", "?"]);
    expect(scene.gaps).toEqual(["gap"]);
    expect(scene.tries).toEqual(["A", "B", "C"]);
    expect(scene.choosable).toEqual([]);
    expect(scene.goal).toEqual({ domino: { form: "fits" }, among: ["box"] });
    const laid = read({ groups: [snake, tiles], place: { box: "box" } });
    expect(laid.box).toEqual(["A", "B", "C"]);
    expect(laid.place).toEqual({ box: "box" });
  });

  test("names a half, a joint and a ring's closing joint as parts", () => {
    const ring = read({
      groups: [{ id: "ring", layout: "ring", cards: [t("a", 1, 2), t("b", 2, 3), t("c", 3, 1)] }],
    });
    expect(parts(ring).map((p) => p.id)).toEqual([
      "ring",
      "a",
      "half:a:1",
      "half:a:2",
      "b",
      "half:b:1",
      "half:b:2",
      "c",
      "half:c:1",
      "half:c:2",
      "join:a:b",
      "join:b:c",
      "join:c:a",
    ]);
    expect(joints({ ...(ring.groups[0] as Scene["groups"][number]), layout: "row" })).toEqual([]);
  });

  test("leaves out the row of options a step hides, whole by its ID or every tile of it, or a tile of it with its halves", () => {
    const unsure = [{ id: "unsure", label: "?" }];
    const scene = read({ groups: [snake, tiles], options: unsure, place: { box: "box" } });
    const ids = (hidden: readonly string[]) => parts(scene, hidden).map((p) => p.id);
    const box = ["box", "A", "half:A:1", "half:A:2", "B", "half:B:1", "half:B:2"];
    const rest = ids([]).filter(
      (id) => !box.includes(id) && !id.startsWith("half:C") && id !== "C",
    );
    expect(ids(["box"])).toEqual(rest);
    expect(ids(["A", "B", "C"])).toEqual(rest);
    expect(ids(["box", "unsure"])).toEqual(rest.filter((id) => id !== "unsure"));
    // A tile alone goes with its halves; the box and the other tiles keep their order.
    expect(ids(["B"])).toEqual(ids([]).filter((id) => id !== "B" && !id.startsWith("half:B")));
    expect(hiddenBox(scene, ["B", "snake"])).toEqual({ whole: false, members: new Set(["B"]) });
    // The chain, its tiles and an ID of no part hide nothing; a scene that lays no tile has no box.
    expect(ids(["snake", "t1", "gap", "join:t1:gap", "none"])).toEqual(ids([]));
    const unlaid = read({ groups: [snake, tiles], options: tries });
    expect(parts(unlaid, ["box", "A"])).toEqual(parts(unlaid));
  });

  test("names what is wrong with a group of tiles, a box, a try and a goal of tiles", () => {
    expect(
      errorsOf({ groups: [{ id: "g", layout: "loop", upright: 1, cards: [t("a", 1, 2)] }] }),
    ).toEqual([
      { path: "/groups/0/layout", message: "row, chain or ring" },
      { path: "/groups/0/upright", message: "true or false" },
    ]);
    expect(errorsOf({ groups: [{ id: "g", layout: "row", cards: [{ id: "a" }] }] })).toEqual([
      { path: "/groups/0", message: "a layout of tiles only in a group of tiles" },
    ]);
    expect(
      errorsOf({
        signs: [{ id: "colour", label: "colour", values: [{ id: "blue", label: "blue" }] }],
        groups: [{ id: "g", cards: [t("a", 1, 2)] }],
      }),
    ).toEqual([{ path: "/groups/0/cards/0/signs", message: 'the sign "colour" is missing' }]);
    expect(
      errorsOf({ groups: [{ id: "c", layout: "chain", cards: [t("a", 1, 9), t("b", 2, 3)] }] }),
    ).toEqual([{ path: "/groups/0/cards/0/tile/1", message: '0 to 6 dots, "?" or "cloud"' }]);
    expect(
      errorsOf({
        groups: [snake, tiles],
        options: [{ id: "o", label: "x", sign: "zz", try: "A" }],
      }),
    ).toEqual([
      { path: "/options/0", message: 'the members "sign" and "values" together' },
      { path: "/options/0", message: 'nothing beside the member "try"' },
    ]);
    expect(
      errorsOf({
        groups: [
          { id: "c", layout: "chain", cards: [t("a", 1, 2), t("b", "?", 3)] },
          { id: "d", cards: [{ id: "x", text: "A task" }] },
        ],
        goal: { domino: "half" },
      }),
    ).toEqual([{ path: "/goal", message: "a range of tiles" }]);
    expect(errorsOf({ groups: [snake, tiles], place: { box: "nobody" } })).toEqual([
      { path: "/place/box", message: "a row of tiles that show their dots" },
    ]);
    expect(
      errorsOf({ groups: [snake, tiles], options: [{ id: "x", label: "x", try: "A", number: 2 }] }),
    ).toEqual([{ path: "/options/0", message: 'nothing beside the member "try"' }]);
    expect(
      errorsOf({
        groups: [snake, { id: "box", cards: [t("D", 1, "cloud")] }],
        options: [{ id: "x", label: "x", try: "D" }],
      }),
    ).toEqual([
      { path: "/options/0/try", message: "a tile of a row of tiles that show their dots" },
    ]);
    expect(
      errorsOf({
        groups: [{ id: "row", cards: [t("a", 1, 2)] }, tiles],
        options: [{ id: "x", label: "x", try: "A" }],
      }),
    ).toEqual([{ path: "/options/0/try", message: "one gap in a chain or a ring to try it in" }]);
    expect(errorsOf({ groups: [tiles], goal: { domino: "cloud" } })).toEqual([
      { path: "/goal", message: 'the member "total" is missing' },
    ]);
    expect(errorsOf({ groups: [tiles], goal: { domino: "most", total: 3 } })).toEqual([
      { path: "/goal/total", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ groups: [tiles], goal: { domino: "cloud", total: 3, same: 1 } })).toEqual([
      { path: "/goal/same", message: "true or false" },
    ]);
    expect(errorsOf({ groups: [tiles], goal: { domino: "least", among: ["nobody"] } })).toEqual([
      { path: "/goal/domino", message: "a goal of tiles" },
      { path: "/goal/among/0", message: "a group of the scene" },
    ]);
    expect(
      errorsOf({ groups: [snake, tiles], goal: { domino: "fits", among: ["snake"] } }),
    ).toEqual([{ path: "/goal", message: "a range of tiles that show their dots" }]);
    expect(
      errorsOf({ groups: [snake, tiles], goal: { domino: "fits", among: ["box", "snake"] } }),
    ).toEqual([{ path: "/goal", message: "a range of tiles that show their dots" }]);
    expect(
      errorsOf({
        groups: [{ ...snake, cards: [t("a", 1, "?"), t("b", "cloud", 2)] }],
        goal: { domino: "half" },
      }),
    ).toEqual([{ path: "/goal", message: 'one hidden half in the range, a "?" or a cloud' }]);
    expect(
      errorsOf({ groups: [{ id: "g", cards: [t("a", 1, "?")] }], goal: { domino: "half" } }),
    ).toEqual([
      { path: "/goal", message: "a hidden half that touches a half that shows its dots" },
    ]);
    expect(
      errorsOf({
        groups: [
          { id: "g", cards: [t("a", 1, "?")] },
          { id: "o", cards: [{ id: "x" }] },
        ],
        goal: { domino: "cloud", total: 3 },
      }),
    ).toEqual([{ path: "/goal", message: "a range of tiles" }]);
    expect(
      errorsOf({
        groups: [{ id: "g", cards: [t("a", 1, "?")] }],
        goal: { domino: "cloud", total: 3 },
      }),
    ).toEqual([{ path: "/goal", message: 'no "?" beside the clouds' }]);
    expect(
      errorsOf({
        groups: [{ id: "g", cards: [t("a", 1, 2)] }],
        goal: { domino: "cloud", total: 3 },
      }),
    ).toEqual([{ path: "/goal", message: "a cloud in the range" }]);
    expect(
      errorsOf({
        groups: [{ id: "g", cards: [t("a", 1, "cloud")] }],
        goal: { domino: "cloud", total: 0 },
      }),
    ).toEqual([{ path: "/goal", message: "a total the clouds make up, 0 to 6 dots under each" }]);
  });

  test("answers the most, the fewest and the odd total with every tile that ties", () => {
    const row = { id: "row", cards: [t("a", 1, 2), t("b", 2, 1), t("c", 0, 6), t("d", 3, 3)] };
    const key = (domino: string) => cards.read({ groups: [row], goal: { domino } });
    for (const [domino, parts] of [
      ["most", ["c", "d"]],
      ["fewest", ["a", "b"]],
      ["odd-total", []],
    ] as const) {
      const r = key(domino);
      expect(r.ok && r.scene.answer?.parts).toEqual(parts);
    }
  });

  test("fits a gap at a chain's end by its one side, and a tile either way round", () => {
    const scene = read({
      groups: [
        { id: "chain", layout: "chain", cards: [t("gap", "?", "?"), t("t2", 2, 5)] },
        { id: "box", cards: [t("a", 2, 4), t("b", 4, 2), t("c", 3, 3)] },
      ],
      goal: { domino: "fits" },
    });
    expect(scene.answer?.parts).toEqual(["a", "b"]);
    expect(scene.answer?.witness).toEqual({
      gap: "gap",
      left: null,
      right: 2,
      rows: [
        { card: "a", fits: true, turned: true },
        { card: "b", fits: true },
        { card: "c", fits: false },
      ],
    });
  });

  test("tries a tile the way round it meets the left, and rings each joint that breaks", () => {
    const scene = read({ groups: [snake, tiles], options: tries, goal: { domino: "fits" } });
    expect(tried(scene, cards.start(scene))).toBeNull();
    expect(tried(scene, play(scene, [{ try: { card: "A" } }]))).toEqual({
      gap: "gap",
      card: "A",
      turned: false,
      rings: ["join:gap:t3"],
    });
    const b = play(scene, [{ try: { card: "B" } }]);
    expect(tried(scene, b)).toEqual({
      gap: "gap",
      card: "B",
      turned: true,
      rings: ["join:gap:t3"],
    });
    expect(
      shows(scene, b)(scene.groups[0]?.cards[1] as Scene["groups"][number]["cards"][number]),
    ).toEqual([3, 4]);
    expect(tried(scene, play(scene, [{ try: { card: "C" } }]))?.rings).toEqual([]);
    // Tried with nothing on the gap's left, a tile lies as it is.
    const open = read({
      groups: [{ id: "chain", layout: "chain", cards: [t("gap", "?", "?"), t("t2", 2, 5)] }, tiles],
      options: [{ id: "x", label: "x", try: "B" }],
    });
    expect(tried(open, play(open, [{ try: { card: "B" } }]))).toEqual({
      gap: "gap",
      card: "B",
      turned: false,
      rings: ["join:gap:t2"],
    });
    // A state from outside the kind that tries a tile no option names tries none.
    expect(tried(scene, { chosen: [], tried: "t1" })).toBeNull();
  });

  test("lays a tile in a gap, turns it, moves it to another gap, and reads a state from outside", () => {
    const two = read({
      groups: [
        {
          id: "chain",
          layout: "chain",
          cards: [t("t1", 1, 2), t("g1", "?", "?"), t("t3", 3, 4), t("g2", "?", "?")],
        },
        { id: "box", cards: [t("a", 2, 3), t("b", 4, 5)] },
      ],
      place: { box: "box" },
    });
    const state = play(two, [
      { place: { at: "g1", card: "a" } },
      { place: { at: "g2", card: "b" } },
      { turn: { at: "g2" } },
      { place: { at: "g2", card: "a" } },
    ]);
    expect(state).toEqual({ chosen: [], laid: { g2: { card: "a", turned: false } } });
    const g2 = two.groups[0]?.cards[3] as Scene["groups"][number]["cards"][number];
    expect(
      shows(two, play(two, [{ place: { at: "g2", card: "b" } }, { turn: { at: "g2" } }]))(g2),
    ).toEqual([5, 4]);
    expect([
      ...lying(two, {
        chosen: [],
        laid: {
          g1: { card: "t1", turned: false },
          g2: { card: "b", turned: "yes" },
          t3: { card: "a", turned: false },
        } as unknown as State["laid"],
      }),
    ]).toEqual([]);
    expect([...lying(two, { chosen: [], laid: [] as unknown as State["laid"] })]).toEqual([]);
    expect([
      ...lying(two, {
        chosen: [],
        laid: { g1: { card: "a", turned: false }, g2: { card: "a", turned: true } },
      }),
    ]).toEqual([["g1", { card: "a", turned: false }]]);
    expect(cards.moves(two, cards.start(two))).toEqual([
      { place: { at: "g1", card: "a" } },
      { place: { at: "g1", card: "b" } },
      { turn: { at: "g1" } },
      { place: { at: "g2", card: "a" } },
      { place: { at: "g2", card: "b" } },
      { turn: { at: "g2" } },
    ]);
  });

  test("keeps a tile laid while a tap chooses and a count is laid", () => {
    const scene = read({
      groups: [snake, tiles],
      options: [{ id: "n", label: "n", count: { by: "things" } }],
      choose: { from: ["box"] },
      place: { box: "box" },
    });
    expect(
      play(scene, [
        { place: { at: "gap", card: "C" } },
        { choose: "A" },
        { count: { by: "things" } },
        { count: { by: "things" } },
      ]),
    ).toEqual({ chosen: ["A"], laid: { gap: { card: "C", turned: false } } });
  });

  test("meets the gap's goal by the tile laid the right way round, and a hidden half by its number", () => {
    const input = {
      groups: [
        { ...snake, cards: [t("t1", 3, 5), t("gap", "?", "?"), t("t3", 2, 6)] },
        { id: "box", cards: [t("A", 3, 2), t("C", 2, 5)] },
      ],
      place: { box: "box" },
      goal: { domino: "fits" },
    };
    const scene = read(input);
    const graph = stateGraph(cards, input, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(5);
    expect(cards.meets(scene, play(scene, [{ place: { at: "gap", card: "C" } }]))).toBe(false);
    expect(
      cards.meets(
        scene,
        play(scene, [{ place: { at: "gap", card: "C" } }, { turn: { at: "gap" } }]),
      ),
    ).toBe(true);
    const half = read({
      groups: [{ id: "chain", layout: "chain", cards: [t("a", 6, 2), t("b", "?", 1)] }],
      options: [
        { id: "n1", label: "1", number: 1 },
        { id: "n2", label: "2", number: 2 },
      ],
      choose: {},
      goal: { domino: "half" },
    });
    expect(half.answer?.witness).toEqual({
      half: "half:b:1",
      touches: "half:a:2",
      dots: 2,
      option: "n2",
    });
    expect(cards.meets(half, play(half, [{ choose: "n2" }]))).toBe(true);
    expect(cards.meets(half, play(half, [{ choose: "n1" }]))).toBe(false);
    expect(
      errorsOf({
        groups: [{ id: "chain", layout: "chain", cards: [t("a", 6, 2), t("b", "?", 1)] }],
        options: [{ id: "n1", label: "1", number: 1 }],
        goal: { domino: "half" },
      }),
    ).toEqual([{ path: "/goal", message: "an option that names the answer" }]);
  });
});

describe("the schema of tiles", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cardsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });
  const base = { groups: [snake, tiles] };
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["a chain and a box", base, true, true],
    ["a box to lay from", { ...base, place: { box: "box" } }, true, true],
    ["a try", { ...base, options: tries }, true, true],
    ["a cloud's goal", { groups: [tiles], goal: { domino: "most" } }, true, true],
    [
      "a cloud's goal with its total",
      { groups: [{ id: "g", cards: [t("a", 1, "cloud")] }], goal: { domino: "cloud", total: 4 } },
      true,
      true,
    ],
    ["a cloud's goal with no total", { groups: [tiles], goal: { domino: "cloud" } }, false, false],
    [
      "a total beside another goal of tiles",
      { groups: [tiles], goal: { domino: "most", total: 3 } },
      false,
      false,
    ],
    ["same with no total", { groups: [tiles], goal: { domino: "most", same: true } }, false, false],
    [
      "a goal of tiles the kind lacks",
      { groups: [tiles], goal: { domino: "least" } },
      false,
      false,
    ],
    ["a half of seven dots", { groups: [{ id: "g", cards: [t("a", 7, 1)] }] }, false, false],
    [
      "a tile of one half",
      { groups: [{ id: "g", cards: [{ id: "a", tile: [1] }] }] },
      false,
      false,
    ],
    [
      "a tile with a picture",
      { groups: [{ id: "g", cards: [{ id: "a", tile: [1, 2], picture: "apple" }] }] },
      false,
      false,
    ],
    [
      "a chain of one tile",
      { groups: [{ id: "g", layout: "chain", cards: [t("a", 1, 2)] }] },
      false,
      false,
    ],
    [
      "a ring of seven tiles",
      {
        groups: [
          { id: "g", layout: "ring", cards: [1, 2, 3, 4, 5, 6, 7].map((n) => t(`a${n}`, 1, 1)) },
        ],
      },
      false,
      false,
    ],
    ["a chain upright", { groups: [{ ...snake, upright: true }] }, false, false],
    ["a layout the kind lacks", { groups: [{ ...tiles, layout: "loop" }] }, false, false],
    [
      "a try beside a number",
      { ...base, options: [{ id: "x", label: "x", try: "A", number: 1 }] },
      false,
      false,
    ],
    ["a box with no group", { ...base, place: {} }, false, false],
    [
      "a group of a tile and a creature",
      { groups: [{ id: "g", cards: [t("a", 1, 2), { id: "b" }] }] },
      false,
      false,
    ],
    [
      "a layout of no tiles",
      { groups: [{ id: "g", layout: "row", cards: [{ id: "a", text: "x" }] }] },
      false,
      false,
    ],
    [
      "a try where a tap lays tiles",
      { ...base, options: tries, place: { box: "box" } },
      false,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cards.read(scene).ok).toBe(kind);
  });

  test("takes the moves and states of tiles, and a key of tiles", () => {
    const scene = read({ ...base, choose: { from: ["box"] }, place: { box: "box" } });
    const state = play(scene, [{ place: { at: "gap", card: "A" } }, { turn: { at: "gap" } }]);
    expect(stateValid(state)).toBe(true);
    for (const move of cards.moves(scene, state)) expect(moveValid(move)).toBe(true);
    const fork = read({ ...base, options: tries });
    const trying = play(fork, [{ try: { card: "B" } }]);
    expect(stateValid(trying)).toBe(true);
    for (const move of cards.moves(fork, trying)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ place: { at: "gap" } })).toBe(false);
    expect(moveValid({ turn: { at: "gap", card: "A" } })).toBe(false);
    expect(moveValid({ try: "A" })).toBe(false);
    expect(stateValid({ chosen: [], laid: {} })).toBe(false);
    expect(stateValid({ chosen: [], laid: { gap: { card: "A" } } })).toBe(false);
    expect(keyValid(["C"])).toBe(true);
    expect(keyValid(4)).toBe(true);
  });
});
