import { describe, expect, test } from "vitest";
import type { JugScene, RoadScene } from "../../kinds/moves/scene.ts";
import {
  followed,
  inSight,
  minuteRows,
  repeated,
  rowsOf,
  toldRows,
  wayRows,
  written,
} from "./rows.ts";
import { plain as named, seenOf } from "./vectors.fixture.ts";

const pour = (from: string, to: string) => ({ pour: { from, to } });
const key = named("moves-pouring-key");
const told = named("moves-pouring-followed") as JugScene;
const toldMoves = told.goal?.asks === "after" ? told.goal.moves : [];
const cells = (rows: readonly { readonly cells: readonly number[] | null }[]) =>
  rows.map((row) => row.cells);

describe("the lines of jugs", () => {
  test("are the state the trail starts from and one a move, with the move that led to each", () => {
    const seen = seenOf(key, [{ fill: "big" }, pour("big", "small"), { empty: "small" }]);
    const rows = rowsOf(seen);
    expect(cells(rows)).toEqual([
      [0, 0],
      [0, 8],
      [3, 5],
      [0, 5],
    ]);
    expect(rows.map((row) => row.n)).toEqual([0, 1, 2, 3]);
    expect(rows[0]?.move).toBeNull();
    expect(rows[2]?.move).toEqual(pour("big", "small"));
    expect(written(seen)).toBe(4);
  });

  test("start at the state a widget is resumed at, and are the state alone with no trail", () => {
    const resumed = seenOf(key, [pour("big", "small")], { holds: { small: 0, big: 5 } });
    expect(cells(rowsOf(resumed))).toEqual([
      [0, 5],
      [3, 2],
    ]);
    expect(cells(rowsOf({ scene: key, state: resumed.state }))).toEqual([[3, 2]]);
  });

  test("find the line the log held already, whatever line it is, and none where the last is new", () => {
    const back = [{ fill: "big" }, pour("big", "small"), pour("small", "big")];
    expect(repeated(seenOf(key, back))).toBe(1);
    expect(repeated(seenOf(key, back.slice(0, 2)))).toBeUndefined();
    expect(repeated(seenOf(key))).toBeUndefined();
  });
});

describe("the lines of the moves told", () => {
  test("stand blank under those made while the learner keeps to them", () => {
    const seen = seenOf(told, [{ fill: "ten" }]);
    const rows = rowsOf(seen);
    expect(followed(seen)).toBe(1);
    expect(rows.map((row) => row.made)).toEqual(["made", "made", "told", "told", "told"]);
    expect(cells(rows).slice(1, 3)).toEqual([[10, 0], null]);
    expect(rows.map((row) => row.n)).toEqual([0, 1, 2, 3, 4]);
    expect(written(seen)).toBe(2);
    // A line of the told moves may come back; it is theirs, not the learner's.
    expect(repeated(seen)).toBeUndefined();
  });

  test("go once a move is another than the one told, and come back with an undo", () => {
    const off = seenOf(told, [{ fill: "ten" }, { empty: "ten" }]);
    expect(followed(off)).toBeUndefined();
    expect(rowsOf(off)).toHaveLength(3);
    expect(repeated(off)).toBe(0);
    const past = seenOf(told, [...toldMoves, { empty: "ten" }]);
    expect(followed(past)).toBeUndefined();
  });

  test("find the place of a state among them where the trail does not start with the scene", () => {
    const from = { holds: { ten: 6, four: 4 } };
    const numbers = (moves: Parameters<typeof seenOf>[1]) =>
      rowsOf(seenOf(told, moves, from)).map((row) => row.n);
    expect(followed(seenOf(told, [], from))).toBe(2);
    expect(numbers([])).toEqual([2, 3, 4]);
    expect(numbers([{ empty: "four" }])).toEqual([2, 3, 4]);
    // Emptied both, the jugs stand as at the start, and the list is left all the same.
    expect(numbers([{ empty: "ten" }, { empty: "four" }])).toEqual([2, 3, 4]);
    expect(followed(seenOf(told, [{ empty: "ten" }, { empty: "four" }], from))).toBeUndefined();
    const { state } = seenOf(told, [{ empty: "four" }], from);
    expect(followed({ scene: told, state })).toBe(3);
    expect(followed(seenOf(told, [], { holds: { ten: 5, four: 0 } }))).toBeUndefined();
    expect(followed(seenOf(key))).toBeUndefined();
  });

  test("carry the answer's numbers where they are asked, and are none on another goal", () => {
    expect(cells(toldRows(told, 3, "answer"))).toEqual([
      [6, 0],
      [2, 4],
    ]);
    expect(toldRows(key as JugScene, 1, "told")).toEqual([]);
  });
});

describe("the lines of a road and of a way", () => {
  test("are one a minute from 0, the metres each has gone and the gap", () => {
    const road = named("moves-motion-key") as RoadScene;
    const seen = seenOf(road, [{ minute: 2 }]);
    expect(cells(rowsOf(seen))).toEqual([
      [0, 0, 84],
      [7, 5, 72],
      [14, 10, 60],
    ]);
    expect(repeated(seen)).toBeUndefined();
    expect(followed(seen)).toBeUndefined();
    expect(minuteRows(road, 3, 2, "answer")).toEqual([]);
  });

  test("of a way are its first alone, and every one once it is laid", () => {
    const fork = named("moves-pouring-fork") as JugScene;
    const [second, first] = fork.ways ?? [];
    if (first === undefined || second === undefined) throw new Error("two ways");
    const { state } = seenOf(fork, [{ lay: "big-first" }]);
    expect(wayRows(fork, state, first)).toHaveLength(7);
    expect(cells(wayRows(fork, state, first)).at(-1)).toEqual([3, 4]);
    expect(cells(wayRows(fork, state, second))).toEqual([[0, 0]]);
  });

  test("in sight are the last, once they are more than the log has room for", () => {
    expect(inSight([0, 1, 2, 3], 3)).toEqual([1, 2, 3]);
    expect(inSight([0, 1], 3)).toEqual([0, 1]);
  });
});
