// The lesson of posts and gaps of grade 4 by the kind's rules: one row worked out to its end and
// then as many as the statement has. The key's trees put place by place, the states its step expects
// and those it names as mistakes; each question's key proved of the rows it asks, one option alone
// right; the fork's cuts, proved on a scene of their own; and the four tasks solved alone.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { boxPart, parts } from "./parts.ts";
import { numberOf } from "./pattern.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/posts-and-gaps-4-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = line.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const keyOf = (name: string) => {
  const proof = proofJson(prove(line, given(name), "0"));
  return "key" in proof ? proof.key : proof;
};
const ids = (name: string) => parts(sceneOf(name)).map((part) => part.id);
const offered = (name: string) =>
  sceneOf(name).line.box.map((id) => numberOf(sceneOf(name).line.things.get(id))?.number);
const to = (last: number) => Array.from({ length: last }, (_, i) => i + 1);

describe("the key", () => {
  test("has every gap of its ten places for a hop, and the same places on all its scenes", () => {
    const gaps = to(9).map((n) => `${n}-${n + 1}`);
    for (const name of ["key", "key-side", "key-all"]) {
      expect(ids(name), name).toEqual(expect.arrayContaining([...gaps, ...to(10).map(String)]));
      const { places, first, spacing, post, unit, hops } = sceneOf(name).line;
      expect({ places, first, spacing, post, unit, hops }).toEqual({
        places: 10,
        first: 1,
        spacing: 56 / 7,
        post: "tree",
        unit: "m",
        hops: true,
      });
    }
  });

  test("meets its goal with eight trees along 56 metres, in any order, and with no other", () => {
    const scene = sceneOf("key");
    const put = (places: readonly number[]) => {
      let state = line.start(scene);
      for (const at of places) {
        const played = line.play(scene, state, { post: { at } }, { version: 0, seed: "0" });
        if (!played.ok) throw new Error(played.reason);
        state = played.state;
      }
      return line.meets(scene, state);
    };
    expect(put([2, 3, 4, 5, 6, 7, 8])).toBe(true);
    expect(put([8, 5, 9, 2, 7, 3, 4, 6, 9])).toBe(true);
    // None put, a tree for each hop, a tree past the road's end, a gap left out.
    for (const places of [[], [2, 3, 4, 5, 6, 7], [2, 3, 4, 5, 6, 7, 8, 9], [2, 3, 4, 6, 7, 8]]) {
      expect(put(places), places.join()).toBe(false);
    }
  });
});

describe("the questions", () => {
  test.each([
    ["riddle", 2 * 5 * 2, [10, 20, 22, 24]],
    ["key-side", 8, [7, 8, 9]],
    ["key-all", 2 * 8, [8, 14, 15, 16, 18]],
    ["box-side", 5 * 2, [5, 10, 12]],
    ["box", 2 * 5 * 2, [10, 20, 22, 24]],
  ])("%s asks %i, one option alone right", (name, key, options) => {
    expect(keyOf(name)).toBe(key);
    expect(offered(name)).toEqual(options);
    expect(options.filter((option) => option === key)).toHaveLength(1);
  });

  test("share no option's part from a step to the next, so that no ring stays on it", () => {
    for (const [one, other] of [
      ["key-side", "key-all"],
      ["box-side", "box"],
    ] as const) {
      const before = new Set(sceneOf(one).line.box.map(boxPart));
      expect(
        sceneOf(other)
          .line.box.map(boxPart)
          .filter((id) => before.has(id)),
      ).toEqual([]);
    }
  });
});

describe("the fork", () => {
  test("supposes seven and eight cuts on one pole, which says nothing of its pieces", () => {
    const fork = sceneOf("fork");
    expect(sceneOf("fork-answer").line).toEqual(fork.line);
    expect(ids("fork").filter((id) => !id.startsWith("box"))).toEqual(["0", "8"]);
    for (const cuts of [7, 8]) {
      expect(
        line.play(fork, line.start(fork), { suppose: { cuts } }, { version: 0, seed: "0" }),
      ).toMatchObject({ ok: true, state: { supposed: { cuts } } });
    }
  });

  test("has its 35 cuts proved on five poles of the same length, among its options once", () => {
    expect(sceneOf("fork-cuts").line).toMatchObject({ places: 9, body: "pole", rows: 5 });
    expect(keyOf("fork-cuts")).toBe(5 * (40 / 5 - 1));
    expect(offered("fork-answer")).toEqual([7, 35, 40 - 1, 40]);
  });
});

describe("the tasks solved alone", () => {
  test.each([
    ["baskets", 56, [14, 28, 56, 60, 64]],
    ["lighthouse", 150, [120, 150, 180, 30, 100]],
    ["white-posts", 14, [14, 7, 12, 13, 16]],
    ["sawmill", 100, [120, 100, 116, 25, 20]],
  ])("%s has %i among its options once", (name, key, options) => {
    expect(keyOf(name)).toBe(key);
    expect(options.filter((option) => option === key)).toHaveLength(1);
    expect(sceneOf(name).line.box).toEqual([]);
  });
});
