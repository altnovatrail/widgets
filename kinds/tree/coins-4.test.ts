// The fourth year's lesson of coins on its scene vectors, step by step: the ways the key, the fork
// and Шкатулка ask, one option of each their number; the table a step expects, met whatever order
// its ways were kept in, and each wrong state the lesson has words for, reached by taps, another
// state; the lines the view keeps or leaves in the tray; the ways the fork's options suppose; the
// parts its taps mark and its hints name, with what a step hides, the 4 of the first step under an ID
// of its own; and the four tasks of Сам, each with its key.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import type { Coins } from "./coins.ts";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { offered, parts } from "./parts.ts";
import { heldOf } from "./table.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/coins-4-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = tree.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, moves: readonly Move[]): State =>
  moves.reduce((state, move) => {
    const played = tree.play(scene, state, move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, tree.start(scene));
const refused = (scene: Scene, state: State, move: Move) => {
  const played = tree.play(scene, state, move, at);
  return played.ok ? null : played.reason;
};

const KEEP: Move = { keep: true };
const strip = (...values: readonly number[]): Move[] =>
  values.map((value) => ({ take: `strip-${value}` }));
const purse = (...places: number[]): Move[] => places.map((place) => ({ take: `purse.${place}` }));
/** The coins of a way, the big ones first. */
const coinsOf = (kinds: readonly [number, number], way: readonly number[]): number[] =>
  way.flatMap((n, i) => Array.from({ length: n }, () => kinds[i] as number));
/** Ways paid by the strip and kept, in turn. */
const keeping = (kinds: readonly [number, number], ways: readonly (readonly number[])[]): Move[] =>
  ways.flatMap((way) => [...strip(...coinsOf(kinds, way)), KEEP]);

const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);
const numbersOf = (scene: Scene) => (scene.options ?? []).map((option) => `option-${option.id}`);

const key = sceneOf("key");
const next = sceneOf("key-next");
const lines = sceneOf("key-lines");
const fork = sceneOf("fork");
const box = sceneOf("box");
const candle = [
  [4, 1],
  [3, 3],
  [2, 5],
  [1, 7],
  [0, 9],
] as const;
const magnet = [
  [2, 1],
  [1, 3],
  [0, 5],
] as const;
const TENS = [10, 5] as const;
const TWENTIES = [20, 10] as const;
const without = <T>(ways: readonly T[], ...left: number[]) =>
  ways.filter((_, i) => !left.includes(i));

test.each([
  ["riddle", 3, "3"],
  ["key-lines", 5, "5"],
  ["fork", 2, "2"],
  ["box", 3, "3"],
  ["own-benches", 8, "8"],
  ["own-cactus", 4, "4"],
  ["own-radio", 7, "7"],
] as const)("%s asks %i ways, and one option alone is their number", (name, ways, option) => {
  expect(proofJson(prove(tree, given(name), "0"))).toMatchObject({ key: ways, asks: "value" });
  expect(sceneOf(name).answering).toBe(option);
});

describe("Ключ", () => {
  test("its three scenes lay one strip, one tray and one table, and differ in their numbers alone", () => {
    const laid = (scene: Scene) => parts(scene, numbersOf(scene));
    for (const name of ["key-next", "key-lines"])
      expect({ ...(given(name) as object), options: null }).toEqual({
        ...(given("key") as object),
        options: null,
      });
    for (const scene of [next, lines]) expect(laid(scene)).toEqual(laid(key));
    expect(laid(key).filter(({ id }) => /^way-/.test(id)).length).toBeGreaterThan(candle.length);
  });

  test("lays the numbers its taps mark and the parts its hints name, the first 4 under an ID of its own", () => {
    expect(numbersOf(key)).toEqual(["option-3", "option-most", "option-5", "option-9"]);
    expect(key.options?.[1]?.label).toBe("4");
    expect(numbersOf(next)).toEqual(["option-1", "option-2", "option-3", "option-5"]);
    expect(numbersOf(lines)).toEqual(["option-4", "option-5", "option-7", "option-9"]);
    const hinted = ["strip-10", "strip-5", "tray", "keep", "ways"];
    expect(ids(lines, numbersOf(lines))).toEqual(expect.arrayContaining(hinted));
    // The rings of steps 1 and 2 stand on parts the last scene does not lay, or on a number it asks no
    // more: the 5 of step 4 is no ring of a step before.
    for (const ringed of ["option-most", "option-3"]) expect(ids(lines)).not.toContain(ringed);
  });

  test("step 2 opens with the first way kept and three tens in the tray, which three fives pay", () => {
    const opened = play(next, [...keeping(TENS, [candle[0]]), ...strip(10, 10, 10)]);
    expect(opened).toEqual({ taken: { strip: [10, 10, 10] }, kept: [[4, 1]] });
    const paid = [1, 2, 3, 4, 5].filter(
      (fives) =>
        refused(next, play(next, strip(10, 10, 10, ...coinsOf(TENS, [0, fives]))), KEEP) === null,
    );
    expect(paid).toEqual([3]);
  });

  test("step 3 expects the whole table and an empty tray, whatever order the ways were kept in", () => {
    const whole = { taken: {}, kept: candle };
    for (const ways of [candle, [...candle].reverse()]) {
      const state = play(lines, keeping(TENS, ways));
      expect(state).toEqual(whole);
      expect(tree.meets(lines, state)).toBe(true);
    }
  });

  test.each([
    ["the view's own", candle.slice(0, 2), []],
    ["the third way not kept", candle.slice(0, 2), candle[2]],
    ["the fourth not kept", candle.slice(0, 3), candle[3]],
    ["the last not kept", candle.slice(0, 4), candle[4]],
    ["the third alone added", candle.slice(0, 3), []],
    ["no way without a ten", candle.slice(0, 4), []],
    ["no way with one ten", without(candle, 3), []],
    ["no way with two", without(candle, 2), []],
  ] as const)("a wrong state with words of its own, %s, is no whole table", (_, ways, tray) => {
    const left = coinsOf(TENS, tray);
    const state = play(lines, [...keeping(TENS, ways), ...strip(...left)]);
    expect(state).toEqual({ taken: left.length === 0 ? {} : { strip: left }, kept: ways });
    expect(tree.meets(lines, state)).toBe(false);
  });

  test("a coin in the tray beside the whole table is not the state step 3 expects", () => {
    const state = play(lines, [...keeping(TENS, candle), ...strip(5)]);
    expect(state).toEqual({ taken: { strip: [5] }, kept: candle });
  });
});

describe("Загадка, Развилка and Шкатулка", () => {
  test("the riddle takes a number and no coin, the magnet's tag its hint", () => {
    const riddle = sceneOf("riddle");
    expect(play(riddle, [{ choose: "4" }])).toEqual({ chosen: "4" });
    expect(refused(riddle, tree.start(riddle), { take: "strip-20" })).toBe("op-not-in-scene");
    expect(ids(riddle)).toEqual(expect.arrayContaining(["good-magnet", "tag-magnet"]));
    for (const id of ["tray", "ways"]) expect(ids(riddle)).not.toContain(id);
  });

  test("the fork's options suppose a way the purse cannot pay and two it can", () => {
    expect(fork.payments).toEqual([
      [3, 0],
      [2, 2],
    ]);
    for (const [line, held] of [
      [[1, 4], false],
      [[2, 2], true],
      [[3, 0], true],
    ] as const) {
      const state = play(fork, [{ suppose: line }]);
      expect(state).toEqual({ taken: {}, kept: [], supposed: line });
      expect(heldOf(fork.coins as Coins, line).every(Boolean)).toBe(held);
      expect(refused(fork, state, KEEP)).toBe("not-price");
    }
  });

  test("its second step opens with three tens kept, its numbers beside the purse", () => {
    const state = play(fork, [...purse(1, 2, 3), KEEP]);
    expect(state).toEqual({ taken: {}, kept: [[3, 0]], supposed: null });
    expect(numbersOf(fork)).toEqual(["option-1", "option-2", "option-3", "option-4"]);
    expect(ids(fork)).toEqual(expect.arrayContaining(["holder-purse", "tray", "ways"]));
  });

  test("the box asks the riddle's question with the riddle's numbers, and is met by its whole table", () => {
    const riddle = sceneOf("riddle");
    expect(box.payments).toEqual(riddle.payments);
    expect(numbersOf(box)).toEqual(numbersOf(riddle));
    for (const ways of [magnet, [...magnet].reverse()]) {
      const state = play(box, keeping(TWENTIES, ways));
      expect(state).toEqual({ taken: {}, kept: magnet });
      expect(tree.meets(box, state)).toBe(true);
    }
  });

  test.each([
    ["nothing kept", [], []],
    ["the first way not kept", [], magnet[0]],
    ["the second not kept", magnet.slice(0, 1), magnet[1]],
    ["the last not kept", magnet.slice(0, 2), magnet[2]],
    ["the first way alone", magnet.slice(0, 1), []],
    ["no way without a twenty", magnet.slice(0, 2), []],
    ["no way with one twenty", without(magnet, 1), []],
    ["no way with two", without(magnet, 0), []],
  ] as const)("a wrong state of the box with words of its own, %s", (_, ways, tray) => {
    const left = coinsOf(TWENTIES, tray);
    const state = play(box, [...keeping(TWENTIES, ways), ...strip(...left)]);
    expect(state).toEqual({ taken: left.length === 0 ? {} : { strip: left }, kept: ways });
    expect(tree.meets(box, state)).toBe(false);
  });
});

describe("Сам", () => {
  test("the ways of the benches, the cactus and the radio have a table of more lines and no tray", () => {
    for (const name of ["own-benches", "own-cactus", "own-radio"]) {
      const own = sceneOf(name);
      expect(own.coins).toMatchObject({ tray: null });
      expect(own.coins?.table).toBeGreaterThan(own.payments.length);
      expect(ids(own).filter((id) => /^(tray|keep)/.test(id))).toEqual([]);
      expect(ids(own)).toContain("ways");
      expect(offered(own)).toEqual(numbersOf(own));
    }
  });

  test("the lantern is paid by four coins, one 90 and three of 60, and by six with both 90s", () => {
    const lantern = sceneOf("own-lantern");
    expect(proofJson(prove(tree, given("own-lantern"), "0"))).toMatchObject({ key: 4 });
    for (const places of [
      [1, 3, 4, 5],
      [1, 2, 3, 6, 7, 8],
    ])
      expect(tree.meets(lantern, play(lantern, purse(...places)))).toBe(true);
    expect(lantern.options).toBeNull();
  });
});
