// The lesson of remainders of grade 4 by the kind's rules: a number that fits two clues found on
// two lists one under the other — the riddle's boats, the key's rows of 5 and of 6, the fork's bells
// —, each answer proven, one option alone right, the wrong ones the product, the sum and a number
// of one list alone.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { indexIn } from "./lists.ts";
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
      ["three-lists", 31],
      ["thousands", 2000],
    ] as const) {
      expect(proofOf(name), name).toMatchObject({ key });
      expect(options(name).filter((option) => option === key)).toHaveLength(1);
    }
    expect(proofOf("key-lists")).toMatchObject({ key: 13 });
  });

  test("leaves the time both start at out of the answer", () => {
    const { lists } = sceneOf("riddle").line;
    expect(lists?.map(({ first }) => first)).toEqual([0, 0]);
    expect(proofOf("riddle")).toMatchObject({ key: 24 });
  });

  test("offers in the fork the product in both, the sum in neither, and the first in both", () => {
    expect(standing("fork")).toEqual({
      15: [false, false],
      18: [true, true],
      54: [true, true],
    });
    expect(sceneOf("fork-next").line).toEqual(sceneOf("fork").line);
  });
});
