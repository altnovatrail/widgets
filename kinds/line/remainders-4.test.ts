// The lesson of remainders of grade 4 by the kind's rules: a number that fits two clues found on
// two lists one under the other — the riddle's boats, the key's rows of 5 and of 6, the fork's days
// at a rink —, each answer proven, one option alone right, the wrong ones the product, the sum and a
// number of one list alone; the lists of a stage the same from step to step; every state a step
// expects or names as a mistake; and the keys of the four tasks solved alone, each at the options of
// its task.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { indexIn, numberIn } from "./lists.ts";
import { parts } from "./parts.ts";
import { numberOf } from "./pattern.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/remainders-4-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = line.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const proofOf = (name: string) => proofJson(prove(line, given(name), "0"));
const options = (name: string) =>
  sceneOf(name).line.box.map((id) => numberOf(sceneOf(name).line.things.get(id))?.number ?? 0);
/** In which of the scene's lists each option stands. */
const standing = (name: string) =>
  Object.fromEntries(
    options(name).map((n) => [
      n,
      (sceneOf(name).line.lists ?? []).map((list) => indexIn(list, n) !== null),
    ]),
  );

describe("the lesson of a number that fits two clues", () => {
  test("proves the first number of both lists, one option alone right", () => {
    for (const [name, key] of [
      ["riddle", 24],
      ["key", 13],
      ["fork-next", 18],
      ["box", 24],
      ["laid-and-chosen", 13],
      ["three-lists", 31],
      ["thousands", 2000],
    ] as const) {
      expect(proofOf(name), name).toMatchObject({ key });
      expect(options(name).filter((option) => option === key)).toHaveLength(1);
    }
    expect(proofOf("key-lists")).toMatchObject({ key: 13 });
    expect(proofOf("box-lists")).toMatchObject({ key: 24 });
    for (const name of ["key-pick", "key-ring", "fork"]) {
      expect(proofOf(name), name).toEqual({ undecided: "no-goal" });
    }
  });

  test("keeps the lists of a stage from step to step, and gives a step of marks no move", () => {
    const lists = (name: string) =>
      sceneOf(name).line.lists?.map(({ label, first, step }) => ({ label, first, step }));
    for (const [stage, ...steps] of [
      ["key", "key-pick", "key-lists", "key-ring"],
      ["fork", "fork-next"],
      ["riddle", "box-lists", "box"],
    ] as const) {
      for (const step of steps) {
        expect(lists(step), step).toEqual(lists(stage));
        expect(sceneOf(step).line.places, step).toBe(sceneOf(stage).line.places);
      }
    }
    expect(options("box")).toEqual(options("riddle"));
    const played = (name: string) => sceneOf(name).operations.map(({ op }) => op.name);
    for (const name of ["key-pick", "key-ring", "key", "fork-next", "box"]) {
      expect(played(name), name).toEqual([]);
    }
    expect([played("riddle"), played("key-lists"), played("box-lists"), played("fork")]).toEqual([
      ["choose"],
      ["next"],
      ["next"],
      ["suppose"],
    ]);
  });

  test("rings one number twice in the key, once in each list, among the cards laid", () => {
    const scene = sceneOf("key-ring");
    const { lists, places } = scene.line;
    const cards = (lists ?? []).flatMap((list) =>
      Array.from({ length: list.given }, (_, i) => numberIn(list, i)),
    );
    expect(cards).toEqual([3, 8, 13, 18, 1, 7, 13, 19]);
    expect(cards).toHaveLength(places);
    expect(cards.flatMap((n, i) => (n === 13 ? [String(i + 1)] : []))).toEqual(["3", "7"]);
    const ids = parts(scene).map(({ id }) => id);
    expect(ids).toEqual([...cards.map((_, i) => String(i + 1)), "list-1", "list-2"]);
  });

  test("ends a step that lays the lists on both full, in any order, never on one alone", () => {
    const start = (name: string) => line.start(sceneOf(name));
    const laid = (name: string, moves: readonly number[]): State => {
      let state = start(name);
      for (const next of moves) {
        const played = line.play(sceneOf(name), state, { next }, { version: 0, seed: "0" });
        if (!played.ok) throw new Error(played.reason);
        state = played.state;
      }
      return state;
    };
    const meets = (name: string, moves: readonly number[]) =>
      line.meets(sceneOf(name), laid(name, moves));
    for (const [name, given, room] of [
      ["key-lists", 1, 4],
      ["box-lists", 2, 5],
    ] as const) {
      const upper = Array.from({ length: room - given }, () => 1);
      const lower = upper.map(() => 2);
      const full = { posts: [], lengths: [room, room] };
      expect(start(name), name).toEqual({ posts: [], lengths: [given, given] });
      for (const order of [
        [...upper, ...lower],
        [...lower, ...upper],
        upper.flatMap((one) => [one, 2]),
      ]) {
        expect(laid(name, order), name).toEqual(full);
        expect(meets(name, order), name).toBe(true);
      }
      expect(line.moves(sceneOf(name), laid(name, [...upper, ...lower]))).toEqual([]);
      // The states a step names as mistakes: none laid, and one list alone.
      expect(laid(name, upper)).toEqual({ posts: [], lengths: [room, given] });
      expect(laid(name, lower)).toEqual({ posts: [], lengths: [given, room] });
      for (const wrong of [[], upper, lower]) expect(meets(name, wrong), name).toBe(false);
    }
  });

  test("leaves the time both start at out of the answer", () => {
    const { lists } = sceneOf("riddle").line;
    expect(lists?.map(({ first }) => first)).toEqual([0, 0]);
    expect(proofOf("riddle")).toMatchObject({ key: 24 });
  });

  test("offers in the fork the product in both, the sum in neither, and the first in both", () => {
    expect(standing("fork-next")).toEqual({
      9: [false, true],
      15: [false, false],
      18: [true, true],
      54: [true, true],
    });
    // The first step asks how to find the day, by options beside the panel.
    expect(options("fork")).toEqual([]);
  });

  test("offers in the key and in the last stage a number of one list, of none, and one too large", () => {
    expect(standing("key")).toEqual({
      8: [true, false],
      13: [true, true],
      30: [false, false],
      43: [true, true],
    });
    expect(standing("box")).toEqual({
      14: [false, false],
      24: [true, true],
      48: [true, true],
    });
  });
});

describe("the tasks solved alone", () => {
  test.each([
    ["lake-and-peak-cars", 20, [20, 10, 16, 40, 14]],
    ["books-on-shelves", 51, [43, 40, 46, 51, 44]],
    ["sweeping-robots", 52, [38, 168, 40, 84, 52]],
    ["tin-of-buttons", 297, [57, 717, 297, 300, 17]],
  ])("%s has %i among its options once", (name, key, among) => {
    expect(proofOf(name)).toMatchObject({ key });
    expect(among.filter((option) => option === key)).toHaveLength(1);
    // The scene shows the options where the answer lies past the lists, and no other way.
    const { lists, places } = sceneOf(name).line;
    const room = places / (lists?.length ?? 1);
    const inSight = lists?.every((list) => (indexIn(list, key) ?? room) < room);
    expect(options(name)).toEqual(inSight ? [] : among);
  });

  test("start from cards that do not show the answer", () => {
    const names = ["lake-and-peak-cars", "books-on-shelves", "sweeping-robots", "tin-of-buttons"];
    for (const name of names) {
      const { key } = proofOf(name) as { key: number };
      for (const list of sceneOf(name).line.lists ?? []) {
        expect(numberIn(list, list.given - 1), name).toBeLessThan(key);
      }
    }
  });
});
