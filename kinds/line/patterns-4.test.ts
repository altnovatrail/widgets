// The lesson of patterns of grade 4 by the kind's rules: a long row of numbers added up in pairs
// from its ends — the riddle's, the key's eight cards and the fork's five with a middle —, each
// answer proven, one option alone right and the others what a child may get wrong; each step's
// row the same, joined as its view joins it; every state a step expects or names as a mistake; and
// the keys of the four tasks solved alone, each at the options of its task.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { type Pair, pairsOfEnds, pairsSupposition, sumOf } from "./pairs.ts";
import { boxPart, parts } from "./parts.ts";
import { numberOf } from "./pattern.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/patterns-4-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = line.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const proofOf = (name: string) => proofJson(prove(line, given(name), "0"));
const options = (name: string) =>
  sceneOf(name).line.box.map((id) => numberOf(sceneOf(name).line.things.get(id))?.number);
/** The numbers of a scene's options, by their parts. */
const offered = (name: string) =>
  sceneOf(name).line.box.map((id, i) => [boxPart(id), options(name)[i]]);
/** The state of a scene once the pairs are joined in turn. */
const joined = (name: string, pairs: readonly Pair[]): State => {
  let state = line.start(sceneOf(name));
  for (const pair of pairs) {
    const played = line.play(sceneOf(name), state, { pair: [...pair] }, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};
const meets = (name: string, pairs: readonly Pair[]) =>
  line.meets(sceneOf(name), joined(name, pairs));
const total = (numbers: readonly number[]) => numbers.reduce((sum, n) => sum + n, 0);

describe("the lesson of a long sum", () => {
  test("proves the sum of the riddle, the key and the fork, one option alone right", () => {
    for (const [name, numbers] of [
      ["riddle", [6, 10, 14, 18, 22, 26]],
      ["key", [4, 7, 10, 13, 16, 19, 22, 25]],
      ["fork-next", [5, 8, 11, 14, 17]],
      ["box", [6, 10, 14, 18, 22, 26]],
    ] as const) {
      const key = total(numbers);
      expect(proofOf(name), name).toMatchObject({ key });
      expect(options(name).filter((option) => option === key)).toHaveLength(1);
    }
  });

  test("gives every pair of the key one sum, and the row of its first step the same places", () => {
    const { line: key } = sceneOf("key");
    expect(pairsOfEnds(key).map((pair) => sumOf(key, pair))).toEqual([29, 29, 29, 29]);
    const { line: join } = sceneOf("key-join");
    expect(proofOf("key-join")).toMatchObject({ key: 116 });
    for (const name of ["key-ends", "key-next", "key-pairs"]) {
      expect(sceneOf(name).line.holds, name).toEqual(key.holds);
      expect(proofOf(name), name).toEqual({ undecided: "no-goal" });
    }
    expect(join.holds).toEqual(key.holds);
    // The arcs come with the state: no part of the scene names one.
    expect(parts(sceneOf("key")).filter(({ id }) => id.startsWith("pair"))).toEqual([]);
  });

  test("asks each step of the key by options of its own, named apart, one of them right", () => {
    const [first, last] = [4, 25];
    expect(offered("key-ends")).toEqual([
      ["box-e21", last - first],
      ["box-e28", last + first - 1],
      ["box-e29", last + first],
    ]);
    expect(offered("key-next")).toEqual([
      ["box-i26", first + last - 3],
      ["box-i29", first + 3 + (last - 3)],
      ["box-i32", last + first + 3],
    ]);
    expect(offered("key-pairs")).toEqual([
      ["box-p4", pairsOfEnds(sceneOf("key").line).length],
      ["box-p7", 7],
      ["box-p8", sceneOf("key").line.places],
    ]);
    expect(offered("key")).toEqual([
      ["box-c58", 2 * 29],
      ["box-c87", 3 * 29],
      ["box-c116", 4 * 29],
      ["box-c232", 8 * 29],
    ]);
    const cards = [
      ["box-c64", 2 * 32],
      ["box-c96", 3 * 32],
      ["box-c192", 6 * 32],
    ];
    expect(offered("riddle")).toEqual(cards);
    expect(offered("box")).toEqual(cards);
    // The step's marks judge the option tapped: no scene takes a choice on the panel, and the
    // first, whose arc would say the sum, joins nothing.
    const played = (name: string) => sceneOf(name).operations.map(({ op }) => op.name);
    expect(played("key-ends")).toEqual([]);
    for (const name of ["key-next", "key-join", "key-pairs", "key", "fork-next", "box"]) {
      expect(played(name), name).toEqual(["pair"]);
    }
  });

  test("ends a step that joins on every pair from the ends, in any order, and on no other state", () => {
    const [outer, second, third, inner]: readonly Pair[] = [
      [1, 8],
      [2, 7],
      [3, 6],
      [4, 5],
    ];
    if (!outer || !second || !third || !inner) throw new Error("four pairs");
    expect(meets("key-join", [outer, second, third, inner])).toBe(true);
    expect(meets("key-join", [inner, second, outer, third])).toBe(true);
    const mistakes: readonly (readonly Pair[])[] = [
      [outer, second],
      [outer, second, third],
      [outer, second, inner],
      // Neighbours, every other card, and a good pair parted while every arc left still says 29.
      [outer, second, [3, 4], [5, 6]],
      [outer, second, [3, 5], [4, 6]],
      [outer, second, third, inner, second],
    ];
    for (const pairs of mistakes) expect(meets("key-join", pairs), String(pairs)).toBe(false);
    const box = [
      [1, 6],
      [2, 5],
      [3, 4],
    ] as const;
    expect(sceneOf("box-join").line.holds).toEqual(sceneOf("riddle").line.holds);
    expect(proofOf("box-join")).toMatchObject({ key: 96 });
    expect(meets("box-join", box)).toBe(true);
    for (const count of [0, 1, 2]) expect(meets("box-join", box.slice(0, count))).toBe(false);
    const neighbours: readonly Pair[] = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    expect(meets("box-join", neighbours)).toBe(false);
  });

  test("offers in the fork what each count of pairs comes to", () => {
    const { line: fork } = sceneOf("fork");
    const comes = (pairs: number, alone = false) => {
      const of = pairsSupposition(fork, { pairs, alone });
      const middle = [
        ...(of.doubled === null ? [] : [of.doubled, of.doubled]),
        ...(of.alone === null ? [] : [of.alone]),
      ].map((place) => 5 + 3 * (place - 1));
      return total([...of.joined.map((pair) => sumOf(fork, pair)), ...middle]);
    };
    expect([comes(2), comes(2, true), comes(3)]).toEqual([44, 55, 66]);
    // Beside them one pair and the middle; the fork's own row, on the same places, offers no sum.
    expect(options("fork-next")).toEqual([22 + 11, 44, 55, 66]);
    expect(options("fork")).toEqual([]);
    expect(sceneOf("fork").line.holds).toEqual(sceneOf("fork-next").line.holds);
  });

  test("adds up a row past its last card, to the hundredth number", () => {
    expect(proofOf("hundred")).toMatchObject({ key: 5050 });
    expect(proofOf("figures-total")).toMatchObject({ key: 36 });
  });
});

describe("the tasks solved alone", () => {
  test.each([
    ["garlands", 152, [33, 119, 152, 189, 264], [5, 4, 8]],
    ["cans", 95, [95, 90, 99, 105, 140], [14, -1, 10]],
    ["round-hall", 352, [57, 295, 320, 352, 384], [7, 5, 11]],
    ["rope-jumps", 1800, [84, 1716, 1800, 1886, 3360], [6, 2, 40]],
  ])("%s has %i among its options once", (name, key, among, [first = 0, step = 0, length = 0]) => {
    expect(proofOf(name)).toMatchObject({ key, witness: { rule: { step } } });
    expect(among.filter((option) => option === key)).toHaveLength(1);
    expect(total(Array.from({ length }, (_, i) => first + step * i))).toBe(key);
  });
});
