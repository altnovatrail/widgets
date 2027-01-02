// The game on places held to a solver of the tests' own, which knows nothing of the core: every
// square sure to win, and whether the learner can win at all, on every row, ring and board a scene
// takes, blank and with one square covered; the partner of a square by each rule; a state read from
// outside; what the two halves of the kind refuse of each other; and the limits of the search.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { games } from "./index.ts";
import type { AnyMove, AnyScene, AnyState } from "./modes.ts";
import { type By, barred, beside, countOf, free, type Places, partnerOf } from "./places.ts";
import { nextPlace, type PlacesState, standingOf } from "./placesKind.ts";
import type { PlacesScene } from "./placesScene.ts";

const sceneOf = (input: unknown): AnyScene => {
  const read = games.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const errorsOf = (input: unknown): readonly string[] => {
  const read = games.read(input);
  return read.ok ? [] : read.errors.map(({ path }) => path);
};
const proofOf = (input: unknown) =>
  proofJson(prove(games, input, "0")) as { key?: Json; undecided?: string; witness?: Json };
const play = (scene: AnyScene, state: AnyState, move: unknown) =>
  games.play(scene, state, move as AnyMove, { version: 0, seed: "0" });

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
type Form = { row: number } | { ring: number } | { board: { rows: number; columns: number } };
const forms: readonly Form[] = [
  ...range(3, 11).map((row) => ({ row })),
  ...range(4, 12).map((ring) => ({ ring })),
  ...range(2, 4).flatMap((rows) =>
    range(2, 5)
      .filter((columns) => rows * columns <= 16)
      .map((columns) => ({ board: { rows, columns } })),
  ),
];

// The neighbours written apart from the kind's: a list of the pairs of squares that touch.
function touching(form: Form): { count: number; near: readonly (readonly number[])[] } {
  const near: number[][] = [];
  const pair = (a: number, b: number) => {
    near[a] = [...(near[a] ?? []), b];
    near[b] = [...(near[b] ?? []), a];
  };
  if ("board" in form) {
    const { rows, columns } = form.board;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const n = r * columns + c;
        if (c + 1 < columns) pair(n, n + 1);
        if (r + 1 < rows) pair(n, n + columns);
      }
    }
    return { count: rows * columns, near };
  }
  const count = "row" in form ? form.row : form.ring;
  for (let n = 0; n + 1 < count; n++) pair(n, n + 1);
  if ("ring" in form) pair(count - 1, 0);
  return { count, near };
}

// Who moves now wins, over the squares out of play as bits.
function solver(form: Form) {
  const { count, near } = touching(form);
  const out = (bits: number, n: number) =>
    (near[n] ?? []).reduce((all, m) => all | (1 << m), bits | (1 << n));
  const known = new Map<number, boolean>();
  const open = (bits: number) => range(0, count - 1).filter((n) => (bits & (1 << n)) === 0);
  const wins = (bits: number): boolean => {
    const before = known.get(bits);
    if (before !== undefined) return before;
    const found = open(bits).some((n) => !wins(out(bits, n)));
    known.set(bits, found);
    return found;
  };
  return {
    count,
    wins: (covered: readonly number[]) => wins(covered.reduce((all, n) => out(all, n - 1), 0)),
    sure: (covered: readonly number[]) => {
      const bits = covered.reduce((all, n) => out(all, n - 1), 0);
      return open(bits)
        .filter((n) => !wins(out(bits, n)))
        .map((n) => n + 1);
    },
    left: (covered: readonly number[]) => open(covered.reduce((all, n) => out(all, n - 1), 0)),
  };
}

describe("the keys of places", () => {
  test("are those of a solver of its own on every places a scene takes", {
    timeout: 60_000,
  }, () => {
    let scenes = 0;
    for (const form of forms) {
      const own = solver(form);
      for (const first of range(0, own.count)) {
        const covered = first === 0 ? [] : [first];
        if (own.left(covered).length === 0) continue;
        const scene = { places: form, ...(first === 0 ? {} : { covered }), moves: ["cover"] };
        const at = JSON.stringify(scene);
        const sure = own.sure(covered);
        const asked = proofOf({ ...scene, goal: { sure: true } });
        if (sure.length === 0) expect(asked.undecided, at).toBe("invalid");
        else expect(asked.key, at).toEqual(sure);
        const alone = proofOf({ ...scene, goal: { first: true } });
        if (sure.length === 1) expect(alone.key, at).toBe(sure[0]);
        else expect(alone.undecided, at).toBe("invalid");
        const mine = proofOf({ ...scene, goal: { win: true } }).key;
        expect(mine !== "unreachable", at).toBe(own.wins(covered));
        const theirs = proofOf({ ...scene, starts: "other", goal: { win: true } }).key;
        expect(theirs !== "unreachable", at).toBe(!own.wins(covered));
        scenes += 1;
      }
    }
    expect(scenes).toBeGreaterThan(200);
  });

  test("lead by the next cover to the win counted, against the opponent's best answers", () => {
    for (const form of forms) {
      const scene = sceneOf({ places: form, moves: ["cover"], goal: { win: true } });
      const { key } = proofOf({ places: form, moves: ["cover"], goal: { win: true } });
      let state = games.start(scene);
      let covers = 0;
      while (!games.meets(scene, state)) {
        const move = nextPlace(scene as PlacesScene, state as PlacesState);
        if (move === undefined) break;
        const next = play(scene, state, move);
        if (!next.ok) throw new Error(next.reason);
        state = next.state;
        covers += 1;
      }
      if (key === "unreachable") expect(games.meets(scene, state)).toBe(false);
      else expect(covers, JSON.stringify(form)).toBe(key);
    }
  });

  test("list every right state, and only their number past what a step takes", () => {
    const row = { places: { row: 11 }, moves: ["cover"], goal: { win: true } };
    expect(proofOf(row)).toMatchObject({ key: 3, witness: { ways: 21 } });
    const scene = sceneOf(row);
    const { right } = proofOf(row).witness as { right: AnyState[] };
    expect(right).toHaveLength(21);
    for (const state of right) expect(games.meets(scene, state)).toBe(true);
    const wide = proofOf({
      places: { board: { rows: 3, columns: 5 } },
      moves: ["cover"],
      goal: { win: true },
    }).witness as { ways: number; right?: unknown };
    expect(wide.ways > 64).toBe(wide.right === undefined);
  });
});

describe("the squares", () => {
  const row: Places = { of: "row", count: 7 };
  const ring: Places = { of: "ring", count: 8 };
  const board: Places = { of: "board", rows: 3, columns: 4 };

  test("touch along a side, and a ring's last its first", () => {
    for (const form of forms) {
      const { count, near } = touching(form);
      const scene = sceneOf({ places: form }) as PlacesScene;
      const { places } = scene.ground;
      expect(countOf(places)).toBe(count);
      for (const a of range(1, count)) {
        const all = range(1, count).filter((b) => b !== a && beside(places, a, b));
        expect(all).toEqual((near[a - 1] ?? []).map((n) => n + 1).sort((x, y) => x - y));
      }
    }
    expect(barred(ring, [1])).toEqual([2, 8]);
    expect(free(board, [6])).toEqual([1, 3, 4, 8, 9, 11, 12]);
  });

  test("have partners by half a turn, and on a board over either line", () => {
    const partners = (places: Places, by: By) =>
      range(1, countOf(places)).map((n) => partnerOf(places, n, by));
    expect(partners(row, "turn")).toEqual([7, 6, 5, null, 3, 2, 1]);
    expect(partners(row, "upright")).toEqual(Array(7).fill(null));
    expect(partners(ring, "turn")).toEqual([5, 6, 7, 8, 1, 2, 3, 4]);
    expect(partners(ring, "level")).toEqual(Array(8).fill(null));
    expect(partners({ of: "ring", count: 5 }, "turn")).toEqual(Array(5).fill(null));
    expect(partners(board, "turn")).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(partners(board, "upright")).toEqual([4, 3, 2, 1, 8, 7, 6, 5, 12, 11, 10, 9]);
    expect(partners(board, "level")).toEqual([9, 10, 11, 12, ...Array(4).fill(null), 1, 2, 3, 4]);
  });
});

describe("a scene of places", () => {
  const ring = { places: { ring: 8 }, moves: ["cover"] };

  test("is refused where a member is not one of the schema", () => {
    expect(errorsOf({ places: 8 })).toEqual(["/places"]);
    expect(errorsOf({ places: { ring: 3 } })).toEqual(["/places/ring"]);
    expect(errorsOf({ places: { row: 12 } })).toEqual(["/places/row"]);
    expect(errorsOf({ places: { board: 8 } })).toEqual(["/places/board"]);
    expect(errorsOf({ places: { board: { rows: 1, columns: 6 } } })).toEqual([
      "/places/board/rows",
      "/places/board/columns",
    ]);
    expect(errorsOf({ ...ring, covered: [] })).toEqual(["/covered"]);
    expect(errorsOf({ ...ring, covered: 3 })).toEqual(["/covered"]);
    expect(errorsOf({ ...ring, starts: "me" })).toEqual(["/starts"]);
    expect(errorsOf({ ...ring, moves: ["cover", "cover"] })).toEqual(["/moves/1"]);
    expect(errorsOf({ ...ring, moves: "cover" })).toEqual(["/moves"]);
    expect(errorsOf({ ...ring, moves: ["take"] })).toEqual(["/moves/0"]);
    expect(errorsOf({ ...ring, heap: 7 })).toEqual(["/heap"]);
  });

  test("is refused for a goal it cannot ask", () => {
    expect(errorsOf({ ...ring, goal: 1 })).toEqual(["/goal"]);
    expect(errorsOf({ ...ring, goal: {} })).toEqual(["/goal"]);
    expect(errorsOf({ ...ring, goal: { win: true, sure: true } })).toEqual(["/goal"]);
    expect(errorsOf({ ...ring, goal: { win: 1 } })).toEqual(["/goal/win"]);
    const lit = { places: { ring: 8 }, moves: ["partner"] };
    expect(errorsOf({ ...lit, goal: { partner: 3 } })).toEqual(["/goal/partner"]);
    expect(errorsOf({ ...lit, goal: { partner: { of: 9, by: "side" } } })).toEqual([
      "/goal/partner/of",
      "/goal/partner/by",
    ]);
    expect(errorsOf({ ...ring, goal: { partner: { of: 3, by: "turn" } } })).toEqual([
      "/goal/partner",
    ]);
  });

  test("gives its covered squares to the two in turn, the last to the one who does not move", () => {
    const covered = [1, 4, 6];
    const ring = { places: { ring: 12 }, moves: ["cover"] };
    expect(games.start(sceneOf({ ...ring, covered }))).toEqual({
      child: [4],
      other: [1, 6],
      turn: "child",
    });
    expect(games.start(sceneOf({ ...ring, covered, starts: "other" }))).toEqual({
      child: [1, 6],
      other: [4],
      turn: "other",
    });
  });
});

describe("a state of places", () => {
  const scene = sceneOf({
    places: { ring: 8 },
    covered: [3],
    moves: ["cover", "partner"],
    goal: { win: true },
  }) as PlacesScene;
  const start = games.start(scene) as PlacesState;
  const standing = (state: unknown) => standingOf(scene, state as PlacesState);

  test("is read from outside where the game comes to it", () => {
    const state = { child: [7], other: [3, 1], turn: "child", pair: [7, 3] };
    expect(standing(state)).toEqual({ ...state, other: [1, 3] });
  });

  test("is the start where no game comes to it", () => {
    for (const state of [
      null,
      {},
      { child: 7, other: [3], turn: "child" },
      { child: [7], other: [3, 9], turn: "child" },
      { child: [7, 7], other: [1, 3], turn: "child" },
      { child: [7], other: [1, 3], turn: "me" },
      { child: [7], other: [1, 5], turn: "child" },
      { child: [7], other: [3], turn: "child" },
      { child: [], other: [1, 3], turn: "child" },
      { child: [2], other: [3, 6], turn: "child" },
      { child: [3], other: [3, 6], turn: "child" },
      { child: [7], other: [3], turn: "other", pair: [3] },
    ]) {
      expect(standing(state), JSON.stringify(state)).toEqual(start);
    }
  });

  test("keeps the partners lit out of the game's own question, and the game out of theirs", () => {
    const lit = play(scene, start, { partner: { of: 3, by: "turn" } });
    if (!lit.ok) throw new Error(lit.reason);
    expect(lit.state).toEqual({ ...start, pair: [3, 7] });
    expect(games.graphState?.(scene, lit.state)).toEqual(start);
    const asked = sceneOf({
      places: { row: 5 },
      moves: ["partner"],
      goal: { partner: { of: 1, by: "turn" } },
    });
    expect(games.start(asked)).toEqual({ pair: [] });
    expect(games.meets(asked, { pair: [5, 1] })).toBe(true);
    expect(games.meets(asked, { pair: [1, 4] })).toBe(false);
    expect(games.graphState?.(asked, { pair: [1, 4] })).toEqual({ pair: [1, 4] });
    const free = sceneOf({ places: { row: 5 }, moves: ["partner"] });
    expect(games.graphState?.(free, { pair: [1, 4] })).toEqual({ pair: [1, 4] });
  });

  test("meets the goal of a first cover by that cover alone", () => {
    const first = sceneOf({ places: { row: 9 }, moves: ["cover"], goal: { first: true } });
    expect(games.meets(first, { child: [5], other: [1], turn: "child" })).toBe(true);
    expect(games.meets(first, { child: [5, 7], other: [1, 3], turn: "child" })).toBe(false);
  });
});

describe("the two halves of the kind", () => {
  test("refuse each other's moves, and a game over every move", () => {
    const places = sceneOf({ places: { row: 3 }, moves: ["cover"] });
    for (const move of [{ take: 1 }, { mark: 1 }, { suppose: 1 }]) {
      expect(play(places, games.start(places), move)).toEqual({
        ok: false,
        reason: "op-not-in-scene",
      });
    }
    const won = play(places, games.start(places), { cover: 2 });
    if (!won.ok) throw new Error(won.reason);
    expect(won.state).toEqual({ child: [2], other: [], turn: "other" });
    for (const move of [{ cover: 1 }, { answer: 1 }]) {
      expect(play(places, won.state, move)).toEqual({ ok: false, reason: "over" });
    }
    expect(games.moves(places, won.state)).toEqual([]);
    expect(nextPlace(places as PlacesScene, won.state as PlacesState)).toBeUndefined();
    const heap = sceneOf({ heap: 7, take: [1, 2], moves: ["take"] });
    expect(play(heap, games.start(heap), { cover: 1 })).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
  });
});
