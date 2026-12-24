// The lesson of remainders of grade 3 by the kind's rules: every part a step of the lesson takes a
// tap on is one of its scene; the numbers of the steps, worked out apart from the kind; of each
// step's options one alone answers; the fork's three places supposed; the keys of the four tasks
// solved alone, each at one option of its task; and the row that says it goes on.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { boxPart, parts } from "./parts.ts";
import { firstGiven, numberOf } from "./pattern.ts";
import { placeSupposition } from "./suppose.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/remainders-3-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = line.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const proofOf = (name: string) => proofJson(prove(line, given(name), "0"));
const ids = (name: string) => parts(sceneOf(name)).map((part) => part.id);
const box = (name: string) => sceneOf(name).line.box.map(boxPart);
const numbered = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
/** What stands at a far place of a part that repeats, by the places left over alone. */
const left = (part: readonly string[], at: number) =>
  part[(at % part.length || part.length) - 1] as string;

describe("the key", () => {
  const fruit = ["apple", "pear", "lemon", "banana", "kiwi"];

  test("rings a part of five fruit, and has the lemon at place 138 among the five", () => {
    expect(ids("key")).toEqual(expect.arrayContaining([...numbered(1, 10), ...box("key")]));
    expect(proofOf("key")).toMatchObject({
      key: [`box-${left(fruit, 138)}`],
      witness: { rule: { part: fruit, copies: [1, 6] } },
    });
    expect(left(fruit, 138)).toBe("lemon");
    // By the alphabet: the third option is not the third of the part.
    expect(box("key")).toEqual(["apple", "banana", "kiwi", "lemon", "pear"].map(boxPart));
  });

  test("shares its row and its options with the fork's two steps", () => {
    const bare = ({ line: { goesOn: _, ...row } }: Scene) => row;
    for (const name of ["fork", "fork-next", "fork-answer"]) {
      expect(bare(sceneOf(name)), name).toEqual(bare(sceneOf("key")));
    }
  });

  test("goes on in the fork, whose places are supposed, to the kiwi at 140 and the apple at 141", () => {
    const fork = sceneOf("fork");
    expect(fork.goal).toBeNull();
    expect(fork.line.goesOn).toBe(true);
    for (const at of [1, 3, 5]) {
      expect(placeSupposition(fork.line, line.start(fork), at)).toMatchObject({
        place: at,
        laid: [],
      });
    }
    expect(proofOf("fork-answer")).toMatchObject({ key: [`box-${left(fruit, 140)}`] });
    expect(proofOf("fork-next")).toMatchObject({ key: [`box-${left(fruit, 141)}`] });
    expect([left(fruit, 140), left(fruit, 141)]).toEqual(["kiwi", "apple"]);
  });
});

describe("the riddle and the last stage", () => {
  test("count 38 moons in 150 stickers: 37 whole parts and one of the two left over", () => {
    for (const name of ["riddle", "box"]) {
      expect(proofOf(name), name).toMatchObject({ key: 37 + 1 });
      const { things, box: options, holds } = sceneOf(name).line;
      expect(options.map((id) => numberOf(things.get(id))?.number)).toEqual([2, 37, 38, 39, 50]);
      expect(holds?.slice(0, 150 - 4 * 37)).toEqual(["star", "moon"]);
      expect(ids(name)).toEqual(expect.arrayContaining([...numbered(1, 4), "box-n38"]));
    }
  });

  test("takes a guess in the riddle alone", () => {
    const riddle = sceneOf("riddle");
    const played = line.play(
      riddle,
      line.start(riddle),
      { choose: "n50" },
      { version: 0, seed: "0" },
    );
    expect(played).toMatchObject({ ok: true, state: { chosen: "n50" } });
    expect(sceneOf("box").operations).toEqual([]);
  });
});

describe("the tasks solved alone", () => {
  test.each([
    ["album-stamps", ["rocket", "shell", "crown", "bell", "cactus"], 147, "shell", "2"],
    ["animal-prints", ["fox", "owl", "duck", "fox", "bear", "frog"], 228, "frog", "6"],
  ])(
    "%s names its answer by the first place that gives it, with no options on the panel",
    (name, part, at, thing, key) => {
      const scene = sceneOf(name);
      expect(left(part, at)).toBe(thing);
      expect(proofOf(name)).toMatchObject({ key: [key], witness: { rule: { part } } });
      expect(scene.line.box).toEqual([]);
      // The five options of the task are the things of the row, each a key of its own.
      const keys = [...scene.line.things.keys()].map((id) => firstGiven(scene.line, id));
      expect(new Set(keys).size).toBe(5);
      expect(ids(name)).toEqual(expect.arrayContaining(keys.map(String)));
      expect(line.meets(scene, line.start(scene))).toBe(false);
    },
  );

  test("the string has 109 blue beads, two in each of 54 parts and one of the three left", () => {
    expect(proofOf("longest-string")).toMatchObject({ key: 54 * 2 + 1 });
    expect([54, 55, 108, 109, 110].filter((option) => option === 109)).toHaveLength(1);
  });

  test("the bell is with Lola, on place 1, after 15 turns and three passes from Otto", () => {
    const { holds } = sceneOf("story-bell").line;
    expect(holds?.[4 - 1]).toBe("otto");
    expect(4 - (108 % 7)).toBe(1);
    expect(proofOf("story-bell")).toMatchObject({ key: 1 });
    expect(holds?.[0]).toBe("lola");
  });
});

describe("a row that goes on", () => {
  const row = {
    places: 4,
    first: 1,
    things: { a: { bead: "red" }, b: { bead: "blue" }, five: { card: 5 } },
    holds: ["a", "b", "a", "b"],
    goes_on: true,
  };
  const errors = (more: object, scene: object = {}) => {
    const read = line.read({ line: { ...row, ...more }, operations: {}, ...scene });
    return read.ok ? [] : read.errors.map(({ path }) => path);
  };

  test("is an open row of things lying flat, with nothing past its last place", () => {
    expect(errors({})).toEqual([]);
    expect(errors({ goes_on: false, vertical: true })).toEqual([]);
    expect(errors({ goes_on: "yes" })).toEqual(["/line/goes_on"]);
    for (const more of [
      ...[{ closed: true }, { vertical: true }, { end_words: true }, { room: 6 }, { posts: [1] }],
      { holds: undefined },
    ]) {
      expect(errors(more), JSON.stringify(more)).toEqual(["/line/goes_on"]);
    }
  });

  test("stands beside no goal, or one that asks past the row", () => {
    const goal = (pattern: object) => errors({}, { goal: { pattern } });
    expect(goal({ ask: "thing", at: 9 })).toEqual([]);
    expect(goal({ count: "a", length: 30 })).toEqual([]);
    expect(goal({ count: "a" })).toEqual(["/line/goes_on"]);
    const every = { every: { from: 1, to: 2 } };
    expect(errors({}, { operations: { post: {} }, goal: every })).toEqual(["/line/goes_on"]);
  });

  test("names a thing asked past it by a place drawn, not one its lines leave out", () => {
    const things = Object.fromEntries(
      "abcdef".split("").map((id) => [id, { card: id.charCodeAt(0) }]),
    );
    const proof = (places: number, to: number) => {
      const holds = Array.from({ length: places }, (_, i) => "abcdef"[i % 6]);
      const lines = { each: 5, omit: { from: 6, to } };
      const scene = { line: { places, first: 1, things, holds, lines }, operations: {} };
      const goal = { pattern: { ask: "thing", at: 60 } };
      return proofJson(prove(line, { ...scene, goal }, "0"));
    };
    // Every tenth part ends at 60 with f, on place 6 first and on place 18 the first drawn.
    expect(proof(20, 15)).toMatchObject({ key: ["18"] });
    // Places 1 to 5 and 16 to 17: f stands on none of them.
    expect(proof(17, 15)).toMatchObject({ errors: [{ path: "/goal/pattern" }] });
  });

  test("names a thing asked past it by a place only where no option does, never a number", () => {
    const parts = (more: object, pattern: object) => {
      const scene = { line: { ...row, ...more }, operations: {}, goal: { pattern } };
      return proofJson(prove(line, scene, "0"));
    };
    expect(parts({}, { ask: "thing", at: 10 })).toMatchObject({ key: ["2"] });
    expect(parts({ box: ["a", "b"] }, { ask: "thing", at: 10 })).toMatchObject({ key: ["box-b"] });
    const cards = { things: { x: { card: 1 }, y: { card: 3 }, z: { card: 5 }, w: { card: 7 } } };
    const growing = { ...cards, holds: ["x", "y", "z", "w"] };
    expect(parts(growing, { ask: "thing", at: 10 })).toMatchObject({
      errors: [{ path: "/goal/pattern" }],
    });
  });
});
