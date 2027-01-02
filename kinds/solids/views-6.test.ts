// Grade 6's lesson of views on the kind, by its scene vectors: the states the steps ask are those
// their moves reach, the numbers the lesson writes are those of its boxes, and the tasks of Сам come
// to the answers of the topic.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { layings, legsOf, squaresOver } from "./cuboid.ts";
import { solids } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { played, read } from "./play.fixture.ts";

const inputOf = (name: string) =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/views-6-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: object }
  ).scene;
const sceneOf = (name: string): Scene => read(inputOf(name));
const proofOf = (name: string) =>
  proofJson(prove(solids, inputOf(name), "0")) as unknown as {
    readonly key: Json;
    readonly ends?: readonly Json[];
  };
const boxOf = (name: string) => {
  const { cuboid } = sceneOf(name);
  if (cuboid === null) throw new Error(`${name} lays no box`);
  return cuboid;
};

describe("grade 6's lesson of views", () => {
  test("the riddle's box only stands, and the last stage lays the same one flat", () => {
    expect(boxOf("riddle")).toMatchObject({ long: 3, wide: 2, high: 2, flat: false });
    expect(solids.moves(sceneOf("riddle"), solids.start(sceneOf("riddle")))).toHaveLength(3);
    expect({ ...boxOf("box"), flat: false }).toEqual(boxOf("riddle"));
    expect(proofOf("riddle").key).toBe(5);
    expect(proofOf("box").key).toBe(5);
  });

  test("the key lays two faces, reads 6 and 8 and 100, then lays the other two pairs", () => {
    const key = boxOf("key");
    for (const step of ["key-laid", "key-square", "key-others"]) expect(boxOf(step)).toEqual(key);
    expect(legsOf(key, "front-top")).toEqual([6, 8]);
    expect(squaresOver(key)).toEqual({ "front-top": 100, "left-top": 106, "front-right": 130 });
    expect(proofOf("key-laid").key).toBe(2);
    expect(proofOf("key-square").key).toBe(100);
    expect(proofOf("key-others").key).toBe(4);
    // Whichever pair a learner lays last, the step is met: three states the lesson lists.
    const input = inputOf("key-others");
    const laid = layings.map((last) => {
      const moves: Move[] = [
        ...layings.filter((laying) => laying !== last).map((flat) => ({ flat })),
        { flat: last },
        { way: true },
      ];
      const state = played(input, moves);
      if (typeof state === "string") throw new Error(state);
      expect(solids.meets(read(input), state)).toBe(true);
      return state;
    });
    expect(new Set(laid.map(({ shown }) => shown)).size).toBe(3);
    expect(laid).toContainEqual(proofOf("key-others").ends?.[0]);
    expect(proofOf("key").key).toBe(10);
  });

  test("the fork's 35 goes along the edges, its 29 over the front, and 25 straight", () => {
    const { long, wide, high } = boxOf("fork");
    expect(long + wide + high).toBe(35);
    expect(Math.hypot(long, high) + wide).toBe(29);
    expect(squaresOver(boxOf("fork"))).toEqual({
      "front-top": 625,
      "left-top": 673,
      "front-right": 793,
    });
    expect(proofOf("fork").key).toBe(25);
    expect(sceneOf("fork").suppose).toBe(true);
  });

  test("the tasks of the topic come to 10, 17, 24 squares and 54 dots", () => {
    const own = ["own-box", "own-room", "own-towers", "own-dice"];
    expect(own.map((name) => proofOf(name).key)).toEqual([10, 17, 24, 54]);
  });
});
