// The kind tree in its mode of places: what a scene of places may give and what it refuses, one
// branch drawn for all like it, a place opened, the ends of one set framed, the ends counted as a
// fork's option has it, the numbers and the positions its goals ask, and the schema beside it.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { type Choices, claimed, maxEnds, ordersOf, waysIn } from "./choices.ts";
import { type ChoicesScene, openOf } from "./choicesPlay.ts";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { schemaId, treeSchema, version } from "./schema.ts";

const read = (input: unknown): Scene & ChoicesScene => {
  const r = tree.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene as Scene & ChoicesScene;
};
const errorsOf = (input: unknown) => {
  const r = tree.read(input);
  return r.ok ? [] : r.errors.map((e) => `${e.path}: ${e.message}`);
};
const at = { version: 0, seed: "0" };
const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = tree.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};
const play = (scene: Scene, ...moves: Move[]) =>
  moves.reduce((state, move) => {
    const played = tree.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, tree.start(scene));
const keyOf = (input: unknown) => proofJson(prove(tree, input, "0"));
const ids = (list: readonly { readonly id: string }[]) => list.map(({ id }) => id);
const opts = (...n: number[]) => n.map((id) => ({ id: String(id), label: String(id) }));

const colors = ["red", "white", "green", "blue", "yellow"];
const things = Object.fromEntries(colors.map((c) => [c, { shape: "square", color: c }]));
const flag = {
  things,
  choices: { from: colors, once: true, places: [{ label: "Top" }, {}, {}] },
};
const counts = (...n: number[]) => ({ choices: { places: n.map((count) => ({ count })) } });

describe("the places", () => {
  test("lay one branch, each place without the choices taken above it", () => {
    const { places, ends, orders } = read(flag).choices;
    expect(places.map((p) => [p.label, p.count, p.takes, p.gone])).toEqual([
      ["Top", 5, 0, []],
      [null, 4, 1, [0]],
      [null, 3, 2, [0, 1]],
    ]);
    expect([ends, orders]).toEqual([60, 6]);
    expect(ordersOf(read(flag).choices)[0]).toEqual(["red", "white", "green"]);
    expect(new Set(ordersOf(read(flag).choices).map(String)).size).toBe(6);
  });

  test("keep every choice where none is used up, and count players by their numbers", () => {
    const scene = read(counts(4, 5));
    expect(scene.choices.places.map((p) => p.row.length)).toEqual([4, 5]);
    expect(scene.choices.places[1]?.row).toEqual(["1", "2", "3", "4", "5"]);
    expect([scene.choices.ends, scene.choices.orders]).toEqual([20, 1]);
  });

  test("take a place with a rule of its own first, as a number's first digit", () => {
    const cards = Object.fromEntries([0, 1, 2, 3, 4].map((n) => [`c${n}`, { card: n }]));
    const all = Object.keys(cards);
    const first = { from: all.slice(1) };
    const input = { things: cards, choices: { from: all, once: true, places: [first, {}, {}] } };
    expect(read(input).choices.places.map((p) => p.count)).toEqual([4, 4, 3]);
    const late = { things: cards, choices: { from: all, once: true, places: [{}, first] } };
    expect(errorsOf(late)).toEqual([
      "/choices/places/1: as many choices whatever the places before it took: a place with a rule of its own comes first",
    ]);
  });

  test("are refused for what they may not give, each at its place", () => {
    const of = (choices: object) => errorsOf({ things, choices });
    const two = [{}, {}];
    expect(of({ from: colors, count: 5, places: two })).toEqual([
      "/choices: the choices from or their count, one of them",
    ]);
    expect(of({ from: colors, once: "yes", places: two })).toEqual([
      "/choices/once: true or false",
    ]);
    expect(of({ from: colors, ways: "pairs", places: two })).toEqual([
      "/choices/ways: one of sets, lists",
    ]);
    expect(of({ from: colors, places: [{ from: ["red"] }, { count: 3 }] })).toEqual([
      "/choices/places: things in every place, or a count in each",
      "/choices: choices for every place only where some place has none of its own",
      ...colors.slice(1).map((id) => `/things/${id}: a thing some place may take`),
    ]);
    expect(of({ from: ["red", "white"], places: two })).toEqual([
      "/things/green: a thing some place may take",
      "/things/blue: a thing some place may take",
      "/things/yellow: a thing some place may take",
    ]);
    expect(errorsOf({ choices: { count: 1, once: true, places: two } })).toEqual([
      "/choices/places/1: a choice left once the places before it took theirs",
    ]);
    expect(errorsOf(counts(12, 12, 12, 12))).toEqual([`/choices: at most ${maxEnds} ends`]);
    expect(errorsOf({ choices: 5 })).toHaveLength(1);
    expect(errorsOf({ choices: { places: [5, { from: 5 }] } })).toHaveLength(2);
    expect(errorsOf({ choices: { places: [{ label: "" }, { count: 0 }] } })).toHaveLength(3);
  });

  test("hold five name tags in a place, no more", () => {
    const named = (n: number) => {
      const row = Array.from({ length: n }, (_, i) => `k${i + 1}`);
      const friends = Object.fromEntries(row.map((id) => [id, { name: id }]));
      return { things: friends, choices: { from: row, once: true, places: [{}, {}] } };
    };
    expect(errorsOf(named(5))).toEqual([]);
    expect(errorsOf(named(6))).toEqual(["/choices/from: at most 5 name tags"]);
  });

  test("refuse the moves, the options and the goals no such scene has", () => {
    expect(errorsOf({ ...flag, moves: ["grow", "turn"] })).toEqual([
      "/moves: grow is no move of this mode",
      "/moves: turn is no move of this mode",
    ]);
    expect(errorsOf({ ...flag, moves: ["choose"] })).toEqual([
      "/moves: choose only where the scene lays options",
    ]);
    const four = { choices: { count: 9, once: true, places: [{}, {}, {}, {}] } };
    expect(errorsOf({ ...four, moves: ["same"] })).toHaveLength(1);
    expect(errorsOf({ ...counts(3, 4), goal: { choices: { ask: "orders" } } })).toHaveLength(1);
    const asks = (choices: object, moves?: string[]) =>
      errorsOf({ ...flag, ...(moves ? { moves } : {}), goal: { choices } });
    expect(asks({ ask: "open", places: 2 })).toEqual([
      "/goal/choices/ask: open only where the scene plays it",
    ]);
    expect(asks({ ask: "same" }, ["open"])).toEqual([
      "/goal/choices/ask: same only where the scene plays it",
    ]);
    expect(asks({ ask: "open", places: 4 }, ["open"])).toHaveLength(1);
    expect(asks({ ask: "count", places: 2 })).toEqual([
      "/goal/choices/places: how many places only where open asks",
    ]);
    expect(asks({ ask: "guess" })).toHaveLength(1);
    expect(errorsOf({ ...flag, goal: { choices: 5 } })).toHaveLength(1);
    expect(errorsOf({ ...flag, goal: { ways: { ask: "count" } } }).length).toBeGreaterThan(0);
    // The moves of places stand on no other scene.
    const levels = [{ things: colors.slice(0, 4) }, { things: ["yellow"] }];
    expect(errorsOf({ things, levels, moves: ["open", "same"] })).toEqual([
      "/moves: open only where the scene has places",
      "/moves: same only where the scene has places",
    ]);
  });
});

describe("the moves of places", () => {
  const all = { ...flag, options: opts(12, 60, 10), moves: ["open", "same", "suppose", "choose"] };

  test("open the places one by one, then frame a set and let it go", () => {
    const scene = read(all);
    const start = tree.start(scene);
    expect(start).toEqual({ open: 1, same: false, supposed: null, chosen: null });
    expect(refusal(scene, start, { same: true })).toBe("not-open");
    const open = play(scene, { open: true }, { open: true });
    expect(open).toMatchObject({ open: 3 });
    expect(refusal(scene, open, { open: true })).toBe("open");
    expect(play(scene, { open: true }, { open: true }, { same: true })).toMatchObject({
      same: true,
    });
    const twice = play(scene, { open: true }, { open: true }, { same: true }, { same: true });
    expect(twice).toEqual(open);
    expect(tree.moves(scene, start).slice(0, 1)).toEqual([{ open: true }]);
    expect(tree.moves(scene, open).slice(0, 1)).toEqual([{ same: true }]);
  });

  test("suppose a way to count, which the next tap and the goal leave out", () => {
    const scene = read(all);
    const supposed = play(scene, { suppose: "sets" });
    expect(supposed).toMatchObject({ supposed: "sets" });
    expect(tree.graphState?.(scene, supposed)).toEqual(tree.start(scene));
    expect(play(scene, { suppose: "sets" }, { suppose: "sets" })).toEqual(tree.start(scene));
    expect(play(scene, { suppose: "ends" }, { open: true })).toMatchObject({ supposed: null });
    expect(play(scene, { suppose: "ends" }, { choose: "60" })).toMatchObject({
      supposed: "ends",
      chosen: "60",
    });
    // A frame and a claim are two counts of the same ends: one lets the other go.
    const opened: Move[] = [{ open: true }, { open: true }, { same: true }];
    for (const claim of ["added", "ends", "sets"] as const) {
      const claimed = play(scene, ...opened, { suppose: claim });
      expect(claimed).toMatchObject({ same: false, supposed: claim });
      expect(tree.play(scene, claimed, { same: true }, at)).toMatchObject({
        state: { same: true, supposed: null },
      });
    }
    expect(refusal(scene, supposed, { suppose: "guess" })).toBe("no-claim");
    expect(refusal(scene, supposed, { suppose: [1, 2] })).toBe("not-a-move");
    const none = read({ ...counts(3, 4), moves: ["suppose"] });
    expect(refusal(none, tree.start(none), { suppose: "sets" })).toBe("no-claim");
  });

  test("are refused where the scene plays none, or as no move", () => {
    const bare = read(flag);
    for (const move of [{ open: true }, { same: true }, { suppose: "ends" }, { turn: "a.b" }]) {
      expect(refusal(bare, tree.start(bare), move)).toBe("op-not-in-scene");
    }
    const scene = read(all);
    for (const move of [{ open: 1 }, { same: "yes" }]) {
      expect(refusal(scene, play(scene, { open: true }, { open: true }), move)).toBe("not-a-move");
    }
    expect(refusal(scene, tree.start(scene), { lay: {} })).toBe("op-not-in-scene");
  });

  test("read a state from outside as the scene's where it holds no position of its own", () => {
    const scene = read(all);
    for (const open of [0, 4, 1.5, "2", null]) {
      expect(openOf(scene, { open }), String(open)).toBe(1);
    }
    expect(openOf(read(flag), { open: 1 })).toBe(3);
  });
});

describe("the goals of places", () => {
  test("ask the ways, the ends and the orders of a set, read off the scene", () => {
    const ask = (input: { choices: object }, name: string, ...answers: number[]) =>
      keyOf({
        ...input,
        options: opts(...answers),
        moves: ["choose"],
        goal: { choices: { ask: name } },
      });
    const sets = { ...flag, choices: { ...flag.choices, ways: "sets" } };
    expect(ask(flag, "count", 12, 60)).toMatchObject({ key: 60, asks: "value" });
    expect(ask(sets, "count", 10, 60)).toMatchObject({ key: 10 });
    expect(ask(sets, "ends", 10, 60)).toMatchObject({ key: 60 });
    expect(ask(flag, "orders", 3, 6)).toMatchObject({ key: 6 });
    expect(ask(counts(3, 4), "ends", 7, 11)).toMatchObject({ undecided: "invalid" });
  });

  test("ask the places open or the frame, by the fewest taps", () => {
    const goal = (choices: object) =>
      keyOf({ ...flag, moves: ["open", "same"], goal: { choices } });
    expect(goal({ ask: "open", places: 2 })).toMatchObject({ key: 1 });
    expect(goal({ ask: "open", places: 3 })).toMatchObject({ key: 2 });
    expect(goal({ ask: "same" })).toMatchObject({ key: 3 });
  });

  test("count by the choices added, multiplied and shared as listing the ends does", () => {
    const listed = ({ places }: Choices, once: boolean): string[][] =>
      places.reduce<string[][]>(
        (ends, place) =>
          ends.flatMap((end) =>
            place.row.filter((c) => !(once && end.includes(c))).map((c) => [...end, c]),
          ),
        [[]],
      );
    for (let size = 2; size <= 6; size++) {
      for (let n = 2; n <= Math.min(size, 4); n++) {
        for (const once of [true, false]) {
          const places = Array.from({ length: n }, () => ({}));
          const ways = once ? "sets" : "lists";
          const { choices } = read({ choices: { count: size, once, ways, places } });
          const ends = listed(choices, once);
          expect(claimed(choices, "ends")).toBe(ends.length);
          const kept = new Set(ends.map((end) => String(once ? [...end].sort() : end)));
          expect(waysIn(choices), `${n} of ${size}`).toBe(kept.size);
        }
      }
    }
  });
});

test("the parts of places follow the state: the choices of those open, the button, the set", () => {
  const scene = read({ ...flag, options: opts(6, 60), moves: ["open", "same", "suppose"] });
  expect(ids(parts(scene, [], tree.start(scene)))).toEqual([
    "place-1",
    ...colors.map((c) => `place-1.${c}`),
    "place-2",
    "place-3",
    "open",
    "option-6",
    "option-60",
  ]);
  const framed = play(scene, { open: true }, { open: true }, { same: true });
  const orders = Array.from({ length: 6 }, (_, i) => `order-${i + 1}`);
  expect(ids(parts(scene, ["option-6"], framed)).slice(18)).toEqual([
    "same",
    "set",
    ...orders,
    "option-60",
  ]);
  expect(ids(parts(scene, [], { supposed: "added" }))).not.toContain("set");
  expect(ids(parts(scene, [], { supposed: "ends" }))).toContain("order-6");
  expect(ids(parts(read(flag))).filter((id) => /^(open|same|set)/.test(id))).toEqual([]);
});

describe("the schema of places", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(treeSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const of = (name: string) =>
    ajv.compile({ $ref: `${schemaId(version)}#/$defs/${name}`, unevaluatedProperties: false });
  const playing = { ...flag, options: opts(10, 60), moves: ["open", "same", "suppose", "choose"] };
  const goal = (choices: object) => ({ ...playing, goal: { choices } });
  test.each<[string, unknown, boolean, boolean]>([
    ["the flag", flag, true, true],
    ["every move", playing, true, true],
    ["counts alone", counts(3, 4), true, true],
    ["the count asked", goal({ ask: "ends" }), true, true],
    ["places open asked", goal({ ask: "open", places: 2 }), true, true],
    ["places open with no count", goal({ ask: "open" }), false, false],
    ["a count of places beside another ask", goal({ ask: "same", places: 2 }), false, false],
    ["open with no move", { ...flag, goal: { choices: { ask: "open", places: 2 } } }, false, false],
    ["the frame with no move", { ...flag, goal: { choices: { ask: "same" } } }, false, false],
    ["both from and count", { choices: { count: 3, from: ["a"], places: [{}, {}] } }, false, false],
    ["one place", counts(3), false, false],
    ["five places", counts(1, 1, 1, 1, 1), false, false],
    ["a goal of ways", { ...flag, goal: { ways: { ask: "count" } } }, false, false],
    ["a tree beside it", { ...flag, levels: [{ things: ["red"] }] }, false, false],
    ["a move of a tree", { ...flag, moves: ["grow"] }, false, false],
    ["ends past the most", counts(12, 12, 12, 12), true, false],
    ["same where nothing is used up", { ...counts(3, 3), moves: ["same"] }, true, false],
  ])("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(valid(scene)).toBe(schema);
    expect(tree.read(scene).ok).toBe(kind);
  });

  test("takes the moves and the states of places, and no others", () => {
    const [move, state] = [of("move"), of("state")];
    for (const one of [{ open: true }, { same: true }, { suppose: "sets" }]) {
      expect(move(one)).toBe(true);
    }
    for (const one of [{ open: false }, { suppose: "guess" }, { open: true, same: true }]) {
      expect(move(one)).toBe(false);
    }
    const scene = read(playing);
    expect(state(play(scene, { open: true }, { suppose: "ends" }))).toBe(true);
    expect(state({ open: 0 })).toBe(false);
    expect(state({ supposed: "guess" })).toBe(false);
  });
});
