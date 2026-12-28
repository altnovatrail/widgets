// The kind tree in its mode of a table of matches: what a table may give and what it refuses, the
// points of a table, a match turned and a table laid, the numbers its goals ask against every table
// listed, a table to fill by the fewest taps, and the schema beside it.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import {
  DRAW,
  drawsIn,
  drawsTold,
  matchAt,
  pointsOf,
  pointsTold,
  type Results,
  tablesTold,
  totalWith,
  unmet,
} from "./matches.ts";
import { type MatchesScene, stillToTurn, tableIn, workingOf } from "./matchesPlay.ts";
import { parts } from "./parts.ts";
import { schemaId, treeSchema, version } from "./schema.ts";

type Table = Scene & MatchesScene;
const read = (input: unknown): Table => {
  const r = tree.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene as Table;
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
const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = tree.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);
const keyOf = (input: unknown) => proofJson(prove(tree, input, "0"));
const ids = (list: readonly { readonly id: string }[]) => list.map(({ id }) => id);
const opts = (...n: number[]) => n.map((id) => ({ id: String(id), label: String(id) }));

const NAMES = ["ants", "bees", "cats", "dogs", "ducks", "foxes"];
const table = (n: number, more: object = {}) => {
  const teams = NAMES.slice(0, n);
  const things = Object.fromEntries(teams.map((id) => [id, { name: id }]));
  return { things, matches: { teams, win: 3, ...more } };
};
const told = { draws: 2, points: { ants: 9, bees: 4, cats: 2 } };
const asks = (n: number, more: object, matches: object, ...answers: number[]) => ({
  ...table(n, more),
  options: opts(...answers),
  moves: ["choose"],
  goal: { matches },
});

/** Every table of a scene, by its results in the matches' order. */
const every = ({ matches }: Table): Results[] =>
  matches.list.reduce<Results[]>(
    (tables, { id, teams }) =>
      tables.flatMap((one) => [...teams, DRAW].map((result) => new Map([...one, [id, result]]))),
    [new Map()],
  );

describe("the table", () => {
  test("holds a match for each two teams, by either cell, and counts its points", () => {
    const { matches } = read(table(4));
    expect(matches.list.map((m) => m.id)).toEqual([
      "ants.bees",
      "ants.cats",
      "ants.dogs",
      "bees.cats",
      "bees.dogs",
      "cats.dogs",
    ]);
    expect(matchAt(matches, "dogs.cats")?.id).toBe("cats.dogs");
    expect(matchAt(matches, "dogs.dogs")).toBeUndefined();
    const some: Results = new Map([
      ["ants.bees", "bees"],
      ["ants.cats", DRAW],
    ]);
    expect(NAMES.slice(0, 4).map((id) => pointsOf(matches, some, id))).toEqual([1, 3, 1, null]);
    expect([pointsOf(matches, some, null), drawsIn(some)]).toEqual([5, 1]);
    expect(pointsOf(matches, new Map(), null)).toBeNull();
  });

  test("comes to the same total by its draws alone, on every table of four teams", () => {
    for (const win of [2, 3]) {
      const scene = read(table(4, { win }));
      for (const one of every(scene)) {
        expect(pointsOf(scene.matches, one, null)).toBe(totalWith(scene.matches, drawsIn(one)));
      }
    }
  });

  test("is refused for what it may not give, each at its place", () => {
    const of = (more: object) => errorsOf(table(3, more));
    expect(of({ win: 1 })).toEqual(["/matches/win: 2 or 3 points"]);
    expect(of({ won: 1 })).toEqual(["/matches/won: true or false"]);
    expect(of({ teams: ["ants", "bees"] })).toHaveLength(1);
    expect(of({ teams: ["ants", "bees", "owls"] })).toEqual([
      "/matches/teams/2: a thing of the scene",
    ]);
    expect(errorsOf({ ...table(4), matches: { teams: NAMES.slice(0, 3), win: 3 } })).toEqual([
      "/things/dogs: a thing that is a team",
    ]);
    expect(of({ results: { "ants.bees": "cats" } })).toEqual([
      "/matches/results/ants.bees: the winner's ID, or draw",
    ]);
    expect(of({ results: { "bees.ants": "bees" } })).toHaveLength(1);
    expect(of({ results: 5 }).length).toBeGreaterThan(0);
    expect(of({ told: { total: 5 } })).toEqual(["/matches/told/total: a whole number from 6 to 9"]);
    expect(of({ told: { total: 9, draws: 1 } })).toEqual([
      "/matches/told/total: the points of all that so many draws leave",
    ]);
    expect(of({ told: { total: 8, draws: 1 } })).toEqual([]);
    expect(of({ told: { points: { owls: 3 } } })).toEqual([
      "/matches/told/points/owls: a team of the table",
    ]);
    expect(of({ told: 5 })).toHaveLength(1);
    expect(errorsOf({ ...table(3), matches: 5 })).toHaveLength(1);
    expect(errorsOf({ ...table(3), moves: ["open"] })).toEqual([
      "/moves: open is no move of this mode",
    ]);
    const coins = { coins: { holders: [{ id: "A", look: "hand", coins: [5] }] } };
    expect(errorsOf({ ...coins, moves: ["turn", "lay"] })).toEqual([
      "/moves: turn only where the scene has matches",
      "/moves: lay only where the scene has matches",
    ]);
  });

  test("is refused where what is told denies itself", () => {
    const denied = ["/matches/told: numbers and results that one table keeps together"];
    const of = (more: object) => errorsOf(table(4, more));
    const drawn = { "ants.bees": DRAW, "cats.dogs": DRAW };
    expect(of({ results: drawn, told: { draws: 1 } })).toEqual(denied);
    expect(of({ results: drawn, told: { total: 17 } })).toEqual(denied);
    expect(of({ results: drawn, told: { total: 16 } })).toEqual([]);
    // No three matches give 8 points, nor do two teams win the match between them.
    expect(of({ told: { points: { ants: 8 } } })).toEqual(denied);
    expect(of({ told: { points: { ants: 9, bees: 9 } } })).toEqual(denied);
    expect(of({ results: { "ants.bees": "bees" }, told: { points: { ants: 9 } } })).toEqual(denied);
  });

  test("holds nine characters of a team that is a name alone", () => {
    const of = (name: string, look: object = {}) =>
      errorsOf({ ...table(3), things: { ...table(3).things, ants: { name, ...look } } });
    expect(of("Черепашки")).toEqual([]);
    expect(of("The old ants")).toEqual([
      "/matches/teams/0: a team that is a name alone has at most 9 characters",
    ]);
    expect(of("The old ants", { picture: "bee" })).toEqual([]);
  });

  test("refuses the goals its members leave open", () => {
    const goal = (matches: unknown, more: object = {}, moves = ["turn"]) =>
      errorsOf({ ...table(3, more), moves, goal: { matches } });
    expect(goal({ ask: "guess" })).toHaveLength(1);
    expect(goal(5)).toHaveLength(1);
    expect(goal({ ask: "matches", team: "ants", draws: 1, total: 8 })).toEqual([
      "/goal/matches/team: only beside points",
      "/goal/matches/draws: only beside total or fill",
      "/goal/matches/total: only beside fill",
      "/goal/matches: the draws or the points of all, one of them",
    ]);
    expect(goal({ ask: "points" })).toEqual(["/goal/matches/team: a team of the table"]);
    expect(goal({ ask: "points", team: "ants" }, { told: { points: { ants: 3 } } })).toEqual([
      "/goal/matches/team: a team whose points are not told",
    ]);
    expect(goal({ ask: "total" })).toHaveLength(1);
    expect(goal({ ask: "draws" })).toHaveLength(1);
    // The draws by the points of every team, not by those of some, nor where a draw takes none off.
    const every = { ants: 4, bees: 3, cats: 1 };
    expect(goal({ ask: "draws" }, { told: { points: every } })).toEqual([]);
    expect(goal({ ask: "draws" }, { told: { points: { ants: 4, bees: 3 } } })).toHaveLength(1);
    expect(goal({ ask: "draws" }, { told: { points: every, draws: 1 } })).toHaveLength(1);
    const two = { win: 2, told: { points: { ants: 3, bees: 2, cats: 1 } } };
    expect(goal({ ask: "draws" }, two)).toHaveLength(1);
    expect(goal({ ask: "fill" }, {}, ["lay"])).toEqual([
      "/goal/matches/ask: fill only where the scene plays turn",
    ]);
    const drawn = { results: { "ants.bees": DRAW } };
    expect(goal({ ask: "fill", draws: 0 }, drawn)).toEqual([
      "/goal/matches: a table that keeps what is asked",
    ]);
    // The points of all by draws the results leave no room for, or that the scene tells already.
    expect(goal({ ask: "total", draws: 0 }, drawn)).toEqual([
      "/goal/matches: draws that the results told leave room for",
    ]);
    const won = { "ants.bees": "ants", "ants.cats": "ants" };
    expect(goal({ ask: "total", draws: 2 }, { results: won })).toHaveLength(1);
    for (const told of [{ total: 8, draws: 1 }, { total: 8 }]) {
      expect(goal({ ask: "total", draws: 1 }, { told })).toEqual([
        "/goal/matches: points of all that the scene does not tell",
      ]);
    }
    expect(goal({ ask: "total", draws: 0 }, { told: { total: 8 } })).toEqual([]);
    expect(goal({ ask: "total" }, { win: 2, told: { total: 6 } })).toHaveLength(1);
  });
});

describe("the moves of matches", () => {
  test("turn a match round, through none on an open table and past it on one won", () => {
    const seen = (won: boolean) => {
      const scene = read({ ...table(3, { won }), moves: ["turn"] });
      const out: (string | undefined)[] = [];
      let state = tree.start(scene);
      for (let i = 0; i < 4; i++) {
        state = play(scene, state, { turn: i % 2 === 0 ? "ants.bees" : "bees.ants" });
        out.push(tableIn(scene, state).get("ants.bees"));
      }
      return out;
    };
    expect(seen(false)).toEqual(["ants", DRAW, "bees", undefined]);
    expect(seen(true)).toEqual([DRAW, "bees", "ants", DRAW]);
  });

  test("lay a whole table, a match left out as the scene begins it", () => {
    const scene = read({
      ...table(3, { won: true, results: { "bees.cats": "cats" } }),
      options: opts(1, 2),
      moves: ["lay", "choose"],
    });
    const laid = play(scene, tree.start(scene), { choose: "1" }, { lay: { "ants.cats": DRAW } });
    expect(laid).toEqual({ results: { "ants.bees": "ants", "ants.cats": DRAW }, chosen: "1" });
    expect([...tableIn(scene, laid)]).toContainEqual(["bees.cats", "cats"]);
  });

  test("are refused as no match, no result, one told, no move, or not played", () => {
    const scene = read({
      ...table(3, { results: { "bees.cats": "cats" } }),
      moves: ["turn", "lay"],
    });
    const start = tree.start(scene);
    const cases: [unknown, string][] = [
      [{ turn: "ants.ants" }, "no-match"],
      [{ turn: 5 }, "not-a-move"],
      [{ turn: "cats.bees" }, "told"],
      [{ lay: { "bees.ants": "ants" } }, "no-match"],
      [{ lay: { "ants.bees": "cats" } }, "no-result"],
      [{ lay: { "bees.cats": "bees" } }, "told"],
      [{ lay: 5 }, "not-a-move"],
      [{ open: true }, "op-not-in-scene"],
    ];
    for (const [move, reason] of cases) expect(refusal(scene, start, move)).toBe(reason);
    const bare = read(table(3));
    for (const move of [{ turn: "ants.bees" }, { lay: {} }]) {
      expect(refusal(bare, tree.start(bare), move)).toBe("op-not-in-scene");
    }
  });

  test("read a state from outside as the scene's where no moves reach it", () => {
    const more = { results: { "bees.cats": "cats" } };
    const scene = read({ ...table(3, more), moves: ["turn"] });
    const given = [...scene.matches.results];
    for (const results of [5, { "ants.bees": "cats" }, { "bees.cats": "bees" }]) {
      expect([...tableIn(scene, { results })]).toEqual(given);
    }
    expect(tableIn(scene, { results: { "ants.bees": "ants" } }).size).toBe(2);
    const won = read({ ...table(3, { won: true }), moves: ["turn"] });
    expect(tableIn(won, { results: {} }).size).toBe(3);
  });
});

describe("the goals of matches", () => {
  test("ask the matches, the points of all and the draws, with their working", () => {
    const cases: [unknown, number, string][] = [
      [asks(5, {}, { ask: "matches" }, 10, 20), 10, "5 × 4 ÷ 2 = 10"],
      [asks(5, {}, { ask: "total", draws: 0 }, 27, 30), 30, "10 × 3 = 30"],
      [asks(5, { told: { draws: 2 } }, { ask: "total" }, 28, 30), 28, "10 × 3 − 2 = 28"],
      [asks(6, { win: 2 }, { ask: "total" }, 15, 30), 30, "15 × 2 = 30"],
      // A draw told leaves the same points of all, where a win gives 2.
      [
        asks(4, { win: 2, results: { "ants.bees": "draw" } }, { ask: "total" }, 6, 12),
        12,
        "6 × 2 = 12",
      ],
      [asks(5, { told: { total: 27 } }, { ask: "draws" }, 3, 10), 3, "10 × 3 − 27 = 3"],
      [
        asks(
          4,
          { told: { points: { ants: 4, bees: 1, cats: 6, dogs: 5 } } },
          { ask: "draws" },
          2,
          4,
        ),
        2,
        "6 × 3 − 16 = 2",
      ],
    ];
    for (const [input, key, working] of cases) {
      expect(keyOf(input)).toMatchObject({ key, asks: "value" });
      expect(workingOf(read(input))).toBe(working);
    }
    expect(workingOf(read(table(3)))).toBeNull();
  });

  test("ask the points of a team, as every table of four teams listed gives them", () => {
    const scene = read(asks(4, { told }, { ask: "points", team: "dogs" }, 0, 1, 3));
    expect(keyOf(asks(4, { told }, { ask: "points", team: "dogs" }, 0, 1, 3))).toMatchObject({
      key: 1,
    });
    const kept = every(scene).filter((one) => unmet(scene.matches, one).length === 0);
    expect(tablesTold(scene.matches)?.map((one) => [...one])).toHaveLength(kept.length);
    expect(new Set(kept.map((one) => pointsOf(scene.matches, one, "dogs")))).toEqual(new Set([1]));
    expect(workingOf(scene)).toBeNull();
    // What is told of one team leaves the others open.
    const open = read(table(4, { told: { points: { ants: 9 } } }));
    expect(pointsTold(open.matches, "dogs")).toBe("untold");
  });

  test("ask the points of the last of five or six teams within the limit of work", () => {
    const last = (n: number, points: object, draws: number) => {
      const team = NAMES[n - 1] as string;
      return pointsTold(read(table(n, { told: { draws, points } })).matches, team);
    };
    expect(last(5, { ants: 12, bees: 7, cats: 2, dogs: 4 }, 2)).toMatchObject({ points: 3 });
    const six = { ants: 15, bees: 10, cats: 7, dogs: 4, ducks: 4 };
    expect(last(6, six, 2)).toMatchObject({ points: 3 });
  });

  test("ask a table to fill, met by any that keeps it, in the fewest taps", () => {
    const fill = (more: object, goal: object = {}) => ({
      ...table(4, more),
      moves: ["turn"],
      goal: { matches: { ask: "fill", ...goal } },
    });
    expect(keyOf(fill({ won: true }, { draws: 1 }))).toMatchObject({ key: 1 });
    expect(keyOf(fill({ won: true }, { total: 15 }))).toMatchObject({ key: 3 });
    expect(keyOf(fill({}, { draws: 1 }))).toMatchObject({ key: 7 });
    expect(keyOf(fill({ win: 2 }))).toMatchObject({ key: 6 });
    // One table keeps what is told: three matches won, two drawn by two taps, one won.
    expect(keyOf(fill({ told }))).toMatchObject({ key: 8 });
    // Six teams with one's points told leave tables by the hundred thousand.
    for (const points of [{ ants: 13 }, { ants: 15 }]) {
      const many = { ...table(6, { told: { points } }), moves: ["turn"] };
      expect(errorsOf({ ...many, goal: { matches: { ask: "fill" } } })).toEqual([
        "/goal/matches: a table whose results are few enough to try",
      ]);
    }
    const scene = read(fill({ won: true }, { draws: 1 }));
    const other = play(scene, tree.start(scene), { turn: "cats.dogs" });
    expect(tree.meets(scene, other)).toBe(true);
    expect(tree.moves(scene, other)).toEqual([]);
    // From two draws the nearest table lets one go, whichever they are.
    const two = play(scene, other, { turn: "bees.dogs" });
    expect(tree.meets(scene, two)).toBe(false);
    expect(stillToTurn(scene, tableIn(scene, two))).toHaveLength(1);
  });

  test("go by the draws told, by their number or by the points of all", () => {
    expect(drawsTold(read(table(4, { told: { total: 16 } })).matches)).toBe(2);
    expect(drawsTold(read(table(4, { told: { draws: 1 } })).matches)).toBe(1);
    const all = { ants: 4, bees: 1, cats: 6, dogs: 5 };
    expect(drawsTold(read(table(4, { told: { points: all } })).matches)).toBe(2);
    expect(drawsTold(read(table(4, { win: 2, told: { total: 12 } })).matches)).toBeNull();
  });
});

test("the parts of matches are the teams' rows, the points and what is told, at every state", () => {
  const scene = read({ ...table(3, { told: { total: 8, draws: 1, points: { cats: 1 } } }) });
  expect(ids(parts(scene))).toEqual([
    ...["team-ants", "ants.bees", "ants.cats", "points-ants"],
    ...["team-bees", "bees.ants", "bees.cats", "points-bees"],
    ...["team-cats", "cats.ants", "cats.bees", "points-cats", "told-cats"],
    ...["total", "told", "draws"],
  ]);
  expect(ids(parts(read(table(3)))).at(-1)).toBe("total");
});

describe("the schema of matches", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(treeSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const of = (name: string) =>
    ajv.compile({ $ref: `${schemaId(version)}#/$defs/${name}`, unevaluatedProperties: false });
  const turning = (matches: object) => ({
    ...table(4, { told }),
    moves: ["turn"],
    goal: { matches },
  });
  test.each<[string, unknown, boolean, boolean]>([
    ["a table", table(3), true, true],
    ["a table of six", table(6, { win: 2, won: true }), true, true],
    ["a table with all told", table(4, { results: { "ants.bees": "ants" }, told }), true, true],
    ["a team's points asked", turning({ ask: "points", team: "dogs" }), true, true],
    ["a table to fill", turning({ ask: "fill" }), true, true],
    ["a table to fill by its draws", turning({ ask: "fill", draws: 1 }), true, true],
    ["a table to fill by its total", turning({ ask: "fill", total: 17 }), true, true],
    ["by both", turning({ ask: "fill", total: 17, draws: 1 }), false, false],
    ["points of no team", turning({ ask: "points" }), false, false],
    ["draws beside matches", turning({ ask: "matches", draws: 1 }), false, false],
    ["fill with no turn", { ...turning({ ask: "fill" }), moves: ["lay"] }, false, false],
    ["two teams", table(2), false, false],
    ["no things", { matches: table(3).matches }, false, false],
    ["coins beside it", { ...table(3), coins: {} }, false, false],
    ["places beside it", { ...table(3), choices: { places: [{}, {}] } }, false, false],
    ["the goal of places", { ...table(3), goal: { choices: { ask: "count" } } }, false, false],
    ["a total past the table", table(3, { told: { total: 40 } }), true, false],
    ["a match in the other order", table(3, { results: { "bees.ants": "ants" } }), true, false],
  ])("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(valid(scene)).toBe(schema);
    expect(tree.read(scene).ok).toBe(kind);
  });

  test("takes the moves and the states of matches, and no others", () => {
    const [move, state] = [of("move"), of("state")];
    for (const one of [{ turn: "bees.ants" }, { lay: {} }, { lay: { "ants.bees": "draw" } }]) {
      expect(move(one)).toBe(true);
    }
    for (const one of [{ turn: "bees" }, { lay: { ants: "draw" } }, { lay: { "a.b": 1 } }]) {
      expect(move(one)).toBe(false);
    }
    const scene = read({ ...table(4, { won: true }), moves: ["turn"] });
    expect(state(play(scene, tree.start(scene), { turn: "ants.bees" }))).toBe(true);
    expect(state({ results: { ants: "bees" } })).toBe(false);
  });
});
