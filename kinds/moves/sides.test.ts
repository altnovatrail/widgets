// The river and the things turned over: their rules, what a scene of theirs may say and what it may
// not, by the schema and by the kind, the fewest moves the solver proves for the lessons of grade 4,
// and how few states they have.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { type Aboard, atStart, type Boat, cross } from "./boat.ts";
import { limit, moves, workLimit } from "./index.ts";
import { type Move, type State, standingOf, upOf } from "./kind.ts";
import { columns, parts, wayLines } from "./parts.ts";
import type { BoatScene, Scene, ThingsScene } from "./scene.ts";
import { movesSchema, schemaId, version } from "./schema.ts";
import { reached, type Things, turnOver, turns } from "./things.ts";

const read = (input: unknown): Scene => {
  const r = moves.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = moves.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};
const at = { version: 0, seed: "0" };
const refusal = (scene: Scene, state: State, move: unknown) => {
  const r = moves.play(scene, state, move as Move, at);
  return r.ok ? null : r.reason;
};
const keyOf = (input: object) => proofJson(prove(moves, input as never, "0")) as { key?: unknown };

const rider = (id: string, count = 1, more: object = {}) => ({
  id,
  picture: "goat",
  count,
  ...more,
});
const river = (boat: object, more: object = {}) => ({
  boat,
  moves: ["cross"],
  goal: { across: true },
  ...more,
});
const heavy = { seats: 2, riders: [rider("bear", 1, { takes: 2 }), rider("hare", 2)] };
const loaded = {
  seats: 2,
  carries: 60,
  riders: [rider("bear", 2, { weighs: 60 }), rider("fox", 2, { weighs: 30 })],
};
const family = { seats: 2, riders: [rider("girl"), rider("cat", 3, { rows: false })] };
const farmed = {
  seats: 2,
  riders: [rider("girl"), rider("fox", 1, { rows: false }), rider("hen", 1, { rows: false })],
};
const row = (count: number, turn: number, more: object = {}) => ({
  things: { look: "cup", count, turn },
  moves: ["turn"],
  goal: { up: count },
  ...more,
});

describe("the boat", () => {
  const boat = (input: object): Boat => (read(river(input)) as BoatScene).boat;
  const go = (b: Boat, ...all: Aboard[]) =>
    all.reduce<ReturnType<typeof cross>>(
      (s, aboard) => (typeof s === "string" ? s : cross(b, s, aboard)),
      atStart(b),
    );

  test("takes riders to the other bank, from the one it stands at", () => {
    expect(go(boat(heavy), { hare: 2 })).toEqual({ far: [0, 2], boat: "far" });
    expect(go(boat(heavy), { hare: 2 }, { hare: 1 }, { bear: 1 })).toEqual({
      far: [1, 1],
      boat: "far",
    });
  });

  test("goes for nobody who breaks a rule, and says which", () => {
    expect(go(boat(heavy), {})).toBe("nobody");
    expect(go(boat(heavy), { cow: 1 })).toBe("no-rider");
    expect(go(boat(heavy), { hare: 3 })).toBe("not-there");
    expect(go(boat(heavy), { hare: 2 }, { bear: 1 })).toBe("not-there");
    expect(go(boat(heavy), { bear: 1, hare: 1 })).toBe("too-many");
    expect(go(boat(loaded), { bear: 1, fox: 1 })).toBe("too-heavy");
    expect(go(boat(family), { cat: 1 })).toBe("no-rower");
    expect(go(boat(family), { girl: 1, cat: 1 })).toEqual({ far: [1, 1], boat: "far" });
  });

  test("leaves no two who may not be left together on a bank where nobody who rows stays", () => {
    const farm = (seats: number, last: object = rider("corn", 1, { rows: false })) =>
      boat({
        seats,
        riders: [rider("girl"), ...["fox", "hen"].map((id) => rider(id, 1, { rows: false })), last],
        apart: [["fox", "hen"]],
      });
    const two = farm(2);
    expect(go(two, { girl: 1, corn: 1 })).toBe("left-together");
    expect(go(two, { girl: 1, hen: 1 }, { girl: 1 }, { girl: 1, fox: 1 })).toEqual({
      far: [1, 1, 1, 0],
      boat: "far",
    });
    // The far bank keeps the rule as the near one does.
    expect(go(two, { girl: 1, hen: 1 }, { girl: 1 }, { girl: 1, fox: 1 }, { girl: 1 })).toBe(
      "left-together",
    );
    // Together aboard they do no harm, and beside one who rows neither.
    expect(go(farm(3), { girl: 1, fox: 1, hen: 1 })).toMatchObject({ boat: "far" });
    expect(go(farm(2, rider("boy")), { girl: 1 })).toMatchObject({ boat: "far" });
    // Another rule broken is told first.
    expect(go(two, { fox: 1 })).toBe("no-rower");
  });

  test("plays every crossing the rules take and no other", () => {
    const scene = read(river(family));
    const first = moves.moves(scene, moves.start(scene));
    expect(first).toEqual([{ cross: { girl: 1 } }, { cross: { girl: 1, cat: 1 } }]);
    for (const move of [{ cross: 1 }, { cross: { girl: 0 } }, { cross: { girl: 1.5 } }]) {
      expect(refusal(scene, moves.start(scene), move)).toBe("not-a-move");
    }
    expect(refusal(scene, moves.start(scene), { turn: { up: 0, down: 1 } })).toBe("not-a-move");
  });

  test("reads a state from outside, what is no standing as the start", () => {
    const scene = read(river(heavy)) as BoatScene;
    const start = { far: [0, 0], boat: "near" };
    for (const state of [
      null,
      {},
      { far: { bear: 1 }, boat: "far" },
      { far: { bear: 2, hare: 0 }, boat: "far" },
      { far: { bear: 0, hare: 0 }, boat: "here" },
    ]) {
      expect(standingOf(scene, state as State)).toEqual(start);
    }
    expect(standingOf(scene, { far: { bear: 1, hare: 0 }, boat: "far" })).toEqual({
      far: [1, 0],
      boat: "far",
    });
  });

  test("crosses in the fewest moves the lessons of grade 4 ask for", () => {
    const alike = (count: number, seats: number) => river({ seats, riders: [rider("a", count)] });
    expect(keyOf(river(heavy)).key).toBe(5);
    expect(keyOf(alike(3, 2)).key).toBe(3);
    expect(keyOf(alike(5, 3)).key).toBe(3);
    expect(keyOf(alike(6, 2)).key).toBe(9);
    expect(keyOf(river(loaded)).key).toBe(9);
    expect(keyOf(river(family)).key).toBe(5);
    expect(keyOf(river({ seats: 1, riders: [rider("a", 2)] })).key).toBe("unreachable");
    // One who rows and two kept apart, a seat for one of them: there, back and there again.
    expect(keyOf(river({ ...farmed, apart: [["fox", "hen"]] })).key).toBe(3);
    expect(keyOf(river({ ...farmed, seats: 3, apart: [["fox", "hen"]] })).key).toBe(1);
  });

  test("is asked for a place on the way, or for the first crossing that breaks a rule", () => {
    const one = river(heavy, { goal: { stands: { far: { hare: 1 }, boat: "near" } } });
    expect(keyOf(one)).toMatchObject({ key: 2 });
    const breaks = (...told: Aboard[]) => ({
      boat: loaded,
      goal: { breaks: { moves: told.map((aboard) => ({ cross: aboard })) } },
    });
    expect(keyOf(breaks({ fox: 2 }, { fox: 1 }, { bear: 1, fox: 1 }))).toMatchObject({ key: 3 });
    expect(keyOf(breaks({ fox: 2 }, {}))).toMatchObject({ key: 2 });
    expect(errorsOf(breaks({ fox: 2 }))).toEqual([
      "/goal/breaks/moves: a crossing among them that breaks a rule",
    ]);
    expect(errorsOf(breaks({ fox: 3 }))).toEqual([
      "/goal/breaks/moves/0: riders who stand where the boat is",
    ]);
    // Past the crossing that breaks a rule too, as the log shows who goes in each.
    expect(errorsOf(breaks({ bear: 2 }, { fox: 1 }))).toEqual([
      "/goal/breaks/moves/1: riders who stand where the boat is",
    ]);
    expect(keyOf(breaks({ bear: 2 }, { bear: 1 }))).toMatchObject({ key: 1 });
  });
});

describe("the things turned over", () => {
  const things = (count: number, turn: number, ...up: number[]): Things => ({
    look: "cup",
    count,
    turn,
    up,
  });

  test("turn exactly so many of those that stand so", () => {
    expect(turnOver(things(5, 2), 0, { up: 0, down: 2 })).toBe(2);
    expect(turnOver(things(5, 2), 2, { up: 1, down: 1 })).toBe(2);
    expect(turnOver(things(5, 2), 0, { up: 0, down: 3 })).toBe("not-so-many");
    expect(turnOver(things(5, 2), 0, { up: 1, down: 1 })).toBe("not-there");
    expect(turnOver(things(5, 2), 4, { up: 0, down: 2 })).toBe("not-there");
    expect(turns(things(5, 2), 1)).toEqual([
      { up: 0, down: 2 },
      { up: 1, down: 1 },
    ]);
  });

  test("reach some numbers after so many moves, and some never", () => {
    const afterwards = (t: Things, n: number | null) =>
      [...reached(t, n).keys()].sort((a, b) => a - b);
    expect(afterwards(things(5, 2), null)).toEqual([0, 2, 4]);
    expect(afterwards(things(4, 3), null)).toEqual([0, 1, 2, 3, 4]);
    expect(afterwards(things(6, 3), 3)).toEqual([1, 3, 5]);
    expect(afterwards(things(3, 3, 1), null)).toEqual([1, 2]);
    expect(reached(things(4, 3), null).get(4)).toHaveLength(4);
  });

  test("agree with the solver on what can stand up, in every row a scene may have", () => {
    for (let count = 2; count <= 12; count++) {
      for (let turn = 1; turn <= count; turn++) {
        const can = reached(things(count, turn), null);
        for (const up of [0, 1, count]) {
          const key = keyOf(row(count, turn, { goal: { up } })).key;
          expect(key, `${count} by ${turn} to ${up}`).toBe(can.get(up)?.length ?? "unreachable");
        }
      }
    }
  });

  test("ask which number can come, and which never can, one alone among those told", () => {
    const asks = (goal: object) => ({ ...row(5, 2), goal });
    expect(keyOf(asks({ comes: { among: [1, 3, 4] } })).key).toBe(4);
    expect(keyOf(asks({ never: { among: [0, 2, 5] } })).key).toBe(5);
    expect(errorsOf(asks({ comes: { among: [1, 3] } }))).toEqual([
      "/goal/comes/among: exactly one number that can stand up",
    ]);
    expect(errorsOf(asks({ never: { among: [1, 3] } }))).toEqual([
      "/goal/never/among: exactly one number that never can stand up",
    ]);
    const scene = read(asks({ comes: { among: [1, 3, 4] } }));
    expect(moves.meets(scene, { up: 4 })).toBe(true);
    expect(moves.meets(read(asks({ never: { among: [0, 2, 5] } })), { up: 0 })).toBe(false);
  });

  test("read a state from outside, and refuse what is no move", () => {
    const scene = read(row(5, 2, { things: { look: "cup", count: 5, turn: 2, up: [3] } }));
    for (const state of [null, {}, { up: 6 }, { up: -1 }, { up: 1.5 }, { up: "2" }]) {
      expect(upOf(scene as ThingsScene, state as never)).toBe(1);
    }
    for (const move of [{ turn: 2 }, { turn: { up: 1 } }, { turn: { up: 1, down: "1" } }]) {
      expect(refusal(scene, moves.start(scene), move)).toBe("not-a-move");
    }
    expect(refusal(scene, { up: 1 }, { cross: {} })).toBe("not-a-move");
  });
});

describe("the parts", () => {
  const ids = (input: object, hidden: string[] = []) =>
    parts(read(input), hidden).map(({ id }) => id);

  test("of a river are its banks, the boat, each rider and the lines of who went where", () => {
    expect(ids(river(heavy, { log: 1 }))).toEqual([
      ...["near", "far", "boat", "rider-bear-1", "rider-hare-1", "rider-hare-2", "cross", "log"],
      ...["log.0", "log.0.near", "log.0.boat", "log.0.far"],
      ...["log.1", "log.1.near", "log.1.boat", "log.1.far"],
    ]);
    expect(ids(river(heavy, { log: 1 }), ["log.1"])).not.toContain("log.1.far");
  });

  test("of a row are its things, and each line's row and number", () => {
    expect(ids(row(2, 1, { log: 1 }))).toEqual([
      ...["thing-1", "thing-2", "turn", "log", "log.0", "log.0.row", "log.0.up"],
      ...["log.1", "log.1.row", "log.1.up"],
    ]);
  });

  test("of crossings told are who was aboard alone", () => {
    const scene = read({
      boat: heavy,
      ways: [
        { id: "a", label: "A", moves: [{ cross: { hare: 2 } }, { cross: {} }] },
        { id: "b", label: "B", moves: [{ cross: { bear: 1 } }] },
      ],
    });
    expect([columns(scene), wayLines(scene)]).toEqual([["boat"], 3]);
    expect(moves.play(scene, moves.start(scene), { lay: "a" }, at)).toMatchObject({
      state: { far: { bear: 0, hare: 2 }, boat: "near", laid: ["a"] },
    });
  });
});

describe("the schema and the kind", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(movesSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const ways = (...all: object[][]) =>
    all.map((told, i) => ({ id: `w${i}`, label: "Way", moves: told }));
  const t = (up: number, down: number) => ({ turn: { up, down } });
  const samples: readonly [string, object, boolean, boolean][] = [
    ["a river", river(heavy), true, true],
    ["a river of weights", river(loaded), true, true],
    [
      "pictures dealt",
      river({ seats: 2, riders: [{ id: "a", picture: ["girl", "boy"] }] }),
      true,
      true,
    ],
    ["a river to look at", { boat: heavy }, true, true],
    ["a raft", river({ ...heavy, look: "raft" }), true, true],
    ["a ship", river({ ...heavy, look: "ship" }), false, false],
    ["two kept apart", river({ ...farmed, apart: [["fox", "hen"]] }), true, true],
    ["no pair", river({ ...farmed, apart: [] }), false, false],
    ["one alone", river({ ...farmed, apart: [["fox"]] }), false, false],
    ["one apart from itself", river({ ...farmed, apart: [["fox", "fox"]] }), false, false],
    [
      "a pair told twice",
      river({
        ...farmed,
        apart: [
          ["fox", "hen"],
          ["hen", "fox"],
        ],
      }),
      true,
      false,
    ],
    ["a pair of nobody's", river({ ...farmed, apart: [["fox", "cow"]] }), true, false],
    ["a pair with one who rows", river({ ...farmed, apart: [["fox", "girl"]] }), true, false],
    ["a row", row(5, 2), true, true],
    ["a row to look at", { things: { look: "lamp", count: 3, turn: 1, up: [2] } }, true, true],
    ["ways of a row", { things: row(4, 3).things, ways: ways([t(0, 3)], [t(0, 3)]) }, true, true],
    ["four seats", river({ ...heavy, seats: 4 }), false, false],
    ["no riders", river({ seats: 1, riders: [] }), false, false],
    ["no weight told", river({ ...heavy, carries: 60 }), false, false],
    [
      "a weight and no load",
      river({ seats: 1, riders: [rider("a", 1, { weighs: 5 })] }),
      false,
      false,
    ],
    [
      "nobody who rows",
      river({ seats: 1, riders: [rider("a", 1, { rows: false })] }),
      false,
      false,
    ],
    ["seven riders", river({ seats: 1, riders: [rider("a", 6), rider("b")] }), true, true],
    ["eight riders", river({ seats: 1, riders: [rider("a", 7), rider("b")] }), true, false],
    ["eight of a sort", river({ seats: 1, riders: [rider("a", 8)] }), false, false],
    [
      "a place of too many",
      river(heavy, { goal: { stands: { far: { hare: 3 }, boat: "far" } } }),
      true,
      false,
    ],
    [
      "a place of nobody's",
      river(heavy, { goal: { stands: { far: { cow: 1 }, boat: "far" } } }),
      true,
      false,
    ],
    [
      "a bank of no name",
      river(heavy, { goal: { stands: { far: {}, boat: "left" } } }),
      false,
      false,
    ],
    ["across false", river(heavy, { goal: { across: false } }), false, false],
    ["across with no tap", { boat: heavy, goal: { across: true } }, false, false],
    [
      "breaks beside a tap",
      river(heavy, { goal: { breaks: { moves: [{ cross: {} }] } } }),
      false,
      false,
    ],
    ["a river with a row", { ...river(heavy), things: row(3, 1).things }, false, false],
    ["a row of doors", row(5, 2, { things: { look: "door", count: 5, turn: 2 } }), false, false],
    ["thirteen things", row(13, 2), false, false],
    ["more turned than stand", row(3, 4), true, false],
    ["up past the row", row(3, 2, { goal: { up: 4 } }), true, false],
    ["up with no tap", { things: row(3, 2).things, goal: { up: 1 } }, false, false],
    [
      "nine beside ways",
      { things: row(9, 1).things, ways: ways([t(0, 1)], [t(0, 1)]) },
      false,
      false,
    ],
    [
      "ways with a goal",
      { things: row(4, 3).things, ways: ways([t(0, 3)], [t(0, 3)]), goal: { up: 4 } },
      false,
      false,
    ],
    ["a way of no move", { things: row(4, 3).things, ways: ways([{}], [t(0, 3)]) }, false, false],
    [
      "a way that is a river's",
      { boat: heavy, ways: ways([t(0, 1)], [{ cross: { hare: 1 } }]) },
      false,
      false,
    ],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, inSchema, inKind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(inSchema);
    expect(moves.read(scene).ok, errorsOf(scene).join("; ")).toBe(inKind);
  });

  test("take the states and the moves the kind plays", () => {
    const of = (name: string) =>
      ajv.compile({ $ref: `${id}#/$defs/${name}`, unevaluatedProperties: false });
    const [stateValid, moveValid] = [of("state"), of("move")];
    for (const input of [river(heavy), row(5, 2)]) {
      const scene = read(input);
      for (const move of moves.moves(scene, moves.start(scene))) {
        const played = moves.play(scene, moves.start(scene), move, at);
        expect(moveValid(move), JSON.stringify(move)).toBe(true);
        expect(played.ok && stateValid(played.state), JSON.stringify(move)).toBe(true);
      }
    }
    for (const move of [{ cross: { a: 0 } }, { cross: { a: 8 } }, { turn: { up: 1 } }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
  });
});

test("the largest rivers and rows keep far within the limits of states and of work", () => {
  const long = { log: 12, goal: { across: true } };
  const graphs = [
    river(
      { seats: 3, riders: ["a", "b", "c", "d"].map((id, i) => rider(id, i < 3 ? 2 : 1)) },
      long,
    ),
    river({ seats: 3, riders: [rider("a", 3), rider("b", 2), rider("c", 2)] }, long),
    row(12, 5),
  ].map((input) => stateGraph(moves, input, "0"));
  for (const graph of graphs) {
    // Every place of the riders on two banks, with the boat at either: 3 · 3 · 3 · 2 · 2.
    expect(graph.ok && graph.graph.nodes.length).toBeLessThanOrEqual(108);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 50);
  }
  expect(limit).toBeGreaterThan(40 * 108);
  expect(graphs[2]?.ok && graphs[2].graph.nodes.length).toBe(13);
});
