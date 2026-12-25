// The lesson of patterns of grade 4 by the kind's rules: a long row of numbers added up in pairs
// from its ends — the riddle's, the key's eight cards and the fork's five with a middle —, each
// answer proven, one option alone right, and the fork's options what a child may get wrong.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { pairsOfEnds, pairsSupposition, sumOf } from "./pairs.ts";
import { parts } from "./parts.ts";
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
const total = (numbers: readonly number[]) => numbers.reduce((sum, n) => sum + n, 0);

describe("the lesson of a long sum", () => {
  test("proves the sum of the riddle, the key and the fork, one option alone right", () => {
    for (const [name, numbers] of [
      ["riddle", [6, 10, 14, 18, 22, 26]],
      ["key", [4, 7, 10, 13, 16, 19, 22, 25]],
      ["fork-next", [5, 8, 11, 14, 17]],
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
    expect(join.holds).toEqual(key.holds);
    expect(proofOf("key-join")).toMatchObject({ key: 116 });
    // The arcs come with the state: no part of the scene names one.
    expect(parts(sceneOf("key")).filter(({ id }) => id.startsWith("pair"))).toEqual([]);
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
    expect([...options("fork")].sort()).toEqual([44, 55, 66]);
  });

  test("adds up a row past its last card, to the hundredth number", () => {
    expect(proofOf("hundred")).toMatchObject({ key: 5050 });
    expect(proofOf("figures-total")).toMatchObject({ key: 36 });
  });
});
