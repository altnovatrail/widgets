// The lesson of grade 5 of what two numbers share, by the kind's rules: the riddle's ribbons, the
// key's planks, the fork's lighthouses, the ribbons again, each answer proven and one option alone
// right; the lists of a stage the same from step to step; every state a step expects or names as a
// mistake; and the keys of the four tasks solved alone, each among the options of its task.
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
      readFileSync(new URL(`vectors/gcd-lcm-5-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = line.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const proofOf = (name: string) => proofJson(prove(line, given(name), "0"));
const listsOf = (name: string) => sceneOf(name).line.lists ?? [];
const options = (name: string) =>
  sceneOf(name).line.box.map((id) => numberOf(sceneOf(name).line.things.get(id))?.number ?? 0);
/** In which of the scene's lists a number stands. */
const standing = (name: string, number: number) =>
  listsOf(name).map((list) => indexIn(list, number) !== null);
const played = (name: string) => sceneOf(name).operations.map(({ op }) => op.name);

describe("the lesson of what two numbers share", () => {
  test("proves each answer, one option alone right", () => {
    for (const [name, key, among] of [
      ["riddle", 4, [2, 4, 12 * 2]],
      // 72 by pieces of 24; one piece too many; what the first cut leaves.
      ["key-plank", 72 / 24, [3, 4, 72 - 24]],
      ["key", 72 / 24 + 48 / 24, [2, 3, 5, 24]],
      ["fork-next", 60, [4, 40, 60, 12 * 20]],
      ["box", 4, [2, 4, 24]],
    ] as const) {
      expect(proofOf(name), name).toMatchObject({ key });
      expect(options(name), name).toEqual(among);
      expect(among.filter((option) => option === key)).toHaveLength(1);
    }
    for (const [name, key] of [
      ["key-lists", 24],
      ["key-ring", 24],
      ["box-lists", 4],
    ] as const) {
      expect(proofOf(name), name).toMatchObject({ key });
    }
    for (const name of ["key-first", "fork"]) {
      expect(proofOf(name), name).toEqual({ undecided: "no-goal" });
    }
  });

  test("keeps the numbers of a stage from step to step, and says no divisors before they are found", () => {
    const told = (name: string) => {
      const { lists, places } = sceneOf(name).line;
      return { places, first: (lists ?? []).map((list) => numberIn(list, 0)) };
    };
    const words = (name: string) => listsOf(name).map(({ label }) => label);
    for (const [stage, ...steps] of [
      ["key", "key-first", "key-lists", "key-ring", "key-plank"],
      ["fork", "fork-next"],
      ["riddle", "box-lists", "box"],
    ] as const) {
      for (const step of steps) expect(told(step), step).toEqual(told(stage));
    }
    for (const name of ["riddle", "key-first"]) {
      expect(words(name).join(), name).not.toMatch(/divisor/i);
    }
    for (const name of ["key-ring", "key-plank", "key"]) {
      expect(words(name), name).toEqual(words("key-lists"));
    }
    // The options of the key's last two steps are other things: no ring passes from 3 to 3.
    const box = (name: string) => sceneOf(name).line.box;
    expect(box("key").filter((id) => box("key-plank").includes(id))).toEqual([]);
  });

  test("gives a step of marks no move", () => {
    for (const name of ["key-first", "key-ring", "key-plank", "key", "fork-next", "box"]) {
      expect(played(name), name).toEqual([]);
    }
    expect(["riddle", "key-lists", "fork", "box-lists"].map(played)).toEqual([
      ["choose"],
      ["next"],
      ["suppose"],
      ["next"],
    ]);
  });

  test("rings 24 once in each list, the third card above and the second below", () => {
    const cards = listsOf("key-ring").flatMap((list) =>
      Array.from({ length: list.given }, (_, i) => numberIn(list, i)),
    );
    expect(cards).toEqual([72, 36, 24, 18, 48, 24, 16, 12]);
    expect(cards.flatMap((n, i) => (n === 24 ? [String(i + 1)] : []))).toEqual(["3", "6"]);
    const ids = parts(sceneOf("key-ring")).map(({ id }) => id);
    expect(ids).toEqual([...cards.map((_, i) => String(i + 1)), "list-1", "list-2"]);
  });

  test.each(["key-lists", "box-lists"])("ends %s on both lists full, in any order", (name) => {
    const scene = sceneOf(name);
    const laid = (moves: readonly number[]): State => {
      let state = line.start(scene);
      for (const next of moves) {
        const after = line.play(scene, state, { next }, { version: 0, seed: "0" });
        if (!after.ok) throw new Error(after.reason);
        state = after.state;
      }
      return state;
    };
    expect(line.start(scene)).toEqual({ posts: [], lengths: [1, 1] });
    for (const order of [
      [1, 1, 1, 2, 2, 2],
      [2, 2, 2, 1, 1, 1],
      [1, 2, 1, 2, 1, 2],
    ]) {
      const full = laid(order);
      expect(full).toEqual({ posts: [], lengths: [4, 4] });
      expect(line.meets(scene, full)).toBe(true);
      expect(line.moves(scene, full)).toEqual([]);
    }
    // The states a step names as mistakes: none laid, and one list alone.
    for (const [moves, lengths] of [
      [[], [1, 1]],
      [
        [1, 1, 1],
        [4, 1],
      ],
      [
        [2, 2, 2],
        [1, 4],
      ],
    ] as const) {
      expect(laid(moves)).toEqual({ posts: [], lengths });
      expect(line.meets(scene, laid(moves))).toBe(false);
    }
  });

  test("offers in the fork the product in both lists, a number before them, and one of one list", () => {
    expect(standing("fork-next", 240)).toEqual([true, true]);
    expect(standing("fork-next", 40)).toEqual([false, true]);
    expect(standing("fork-next", 4)).toEqual([false, false]);
    expect(listsOf("fork").every((list) => numberIn(list, 0) > 4)).toBe(true);
    // The first question is how to find the number, by options beside the panel.
    expect(options("fork")).toEqual([]);
  });
});

describe("the tasks solved alone", () => {
  test.each([
    ["two-box-towers", 180, 180, [120, 12, 180, 2160, 96]],
    ["discs-and-ribbons", 270, 9, [9, 270, 6, 54, 5]],
    ["vegetable-beds", 14, 20, [14, 12, 20, 40, 280]],
    ["wall-of-posters", 210, 35, [12, 210, 5, 35, 140]],
  ])("%s shares %i, and its answer is %i, once among its options", (name, shared, key, among) => {
    expect(proofOf(name)).toMatchObject({ key });
    expect(among.filter((option) => option === key)).toHaveLength(1);
    expect(standing(name, shared)).not.toContain(false);
    expect(options(name)).toEqual([]);
    expect(played(name)).toEqual([]);
    // One card a list to begin with, and it is not the number shared.
    for (const list of listsOf(name)) {
      expect(list.given).toBe(1);
      expect(numberIn(list, 0)).not.toBe(shared);
    }
  });
});
