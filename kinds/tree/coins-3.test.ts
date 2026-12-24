// The third year's lesson of coins on its scene vectors, step by step: the purse of the key pays 80
// in two ways alone, the state step 1 expects and the one step 3 does, and Шкатулка's tray pays 66 in
// one, so that each question has one right answer; each wrong state the lesson has words for, reached
// by taps, is another, and all but a way that pays meet nothing; the counts the words name — 10 and
// 34 coins of the fork's ways, 9 with the 50 — are those of the ways; the parts its taps mark and
// its hints name, with what a step hides, the 7 of the last step under an ID of its own; and the
// four tasks of Сам, each with its key.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { paidBy } from "./coins.ts";
import { tree } from "./index.ts";
import { type Move, type Scene, type State, takenIn } from "./kind.ts";
import { offered, parts } from "./parts.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/coins-3-${name}.json`, import.meta.url), "utf8"),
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
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, tree.start(scene));

/** Coins of the strip, and coins of the purse by their places, taken by taps in turn. */
const strip = (...values: number[]): Move[] => values.map((value) => ({ take: `strip-${value}` }));
const purse = (...places: number[]): Move[] => places.map((place) => ({ take: `purse.${place}` }));

const moneyOf = (scene: Scene, state: State): number =>
  paidBy(takenIn(scene.coins as NonNullable<Scene["coins"]>, state));

/** Every payment the scene can reach that meets its goal. */
function paying(name: string): State[] {
  const built = stateGraph(tree, given(name), "0");
  if (!built.ok) throw new Error("no graph");
  const scene = sceneOf(name);
  return built.graph.nodes.map(({ state }) => state).filter((state) => tree.meets(scene, state));
}

const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);
const numbersOf = (scene: Scene) => (scene.options ?? []).map((option) => `option-${option.id}`);

const first = [50, 20, 2, 2, 2, 2, 2];
const second = [20, 20, 20, 20];
const key = sceneOf("key");
const again = sceneOf("key-again");
const fork = sceneOf("fork");
const box = sceneOf("box");

describe("Ключ", () => {
  test("the purse pays 80 in two ways alone, seven coins and the fewest, four", () => {
    for (const name of ["key", "key-again"]) {
      expect(paying(name)).toHaveLength(2);
      expect(paying(name)).toEqual(
        expect.arrayContaining([{ taken: { purse: first } }, { taken: { purse: second } }]),
      );
      expect(proofJson(prove(tree, given(name), "0"))).toMatchObject({ key: second.length });
    }
  });

  test("its two scenes lay one purse and one tray, and differ in their numbers alone", () => {
    expect({ ...(given("key-again") as object), options: null }).toEqual({
      ...(given("key") as object),
      options: null,
    });
    const laid = (scene: Scene) => parts(scene, numbersOf(scene));
    expect(laid(again)).toEqual(laid(key));
  });

  test("steps 1 and 3 expect the two ways, in whatever order the coins are tapped", () => {
    for (const taps of [purse(1, 2, 6, 7, 8, 9, 10), purse(10, 6, 5, 7, 1, 8, 9)])
      expect(play(key, taps)).toEqual({ taken: { purse: first } });
    expect(play(again, purse(2, 3, 4, 5))).toEqual({ taken: { purse: second } });
  });

  test.each([
    ["nothing taken", key, [], 0, undefined],
    ["the 50", key, purse(1), 50, [50]],
    ["70", key, purse(1, 2), 70, [50, 20]],
    ["90", key, purse(1, 2, 3), 90, [50, 20, 20]],
    ["60 with the 2s", key, purse(1, 6, 7, 8, 9, 10), 60, [50, 2, 2, 2, 2, 2]],
    ["the 50 again", again, purse(1), 50, [50]],
    ["60 without the 50", again, purse(2, 3, 4), 60, [20, 20, 20]],
    ["a full tray", again, purse(2, 3, 4, 6, 7, 8, 9, 10), 70, [20, 20, 20, 2, 2, 2, 2, 2]],
  ] as const)(
    "a wrong state with words of its own, %s, pays another money",
    (_, scene, taps, money, coins) => {
      const state = play(scene, taps);
      expect(state).toEqual({ taken: coins === undefined ? {} : { purse: coins } });
      expect(moneyOf(scene, state)).toBe(money);
      expect(tree.meets(scene, state)).toBe(false);
    },
  );

  test("lays the parts its taps mark, the 7 of the last step beside the ring on the first", () => {
    expect(numbersOf(key)).toEqual(["option-3", "option-7", "option-10", "option-80"]);
    expect(numbersOf(again)).toEqual(["option-1", "option-3", "option-4", "option-first"]);
    expect(again.options?.at(-1)?.label).toBe("7");
    for (const scene of [key, again]) {
      const seen = ids(scene, numbersOf(scene));
      expect(seen).toEqual(
        expect.arrayContaining(["holder-purse", "purse.1", "purse.10", "tray", "tray.8"]),
      );
      expect(seen.filter((id) => id.startsWith("option-"))).toEqual([]);
      expect(ids(scene)).toEqual(expect.arrayContaining(numbersOf(scene)));
    }
  });
});

describe("Загадка, Развилка and Шкатулка", () => {
  test("the riddle takes a number and no coin, and asks nothing", () => {
    const riddle = sceneOf("riddle");
    expect(play(riddle, [{ choose: "9" }])).toEqual({ chosen: "9" });
    expect(tree.play(riddle, tree.start(riddle), strip(20)[0] as Move, at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(tree.hasGoal(riddle)).toBe(false);
    expect(ids(riddle)).toContain("tag-kite");
    expect(ids(riddle)).not.toContain("tray");
  });

  test("the fork's options lay the first coin of ways of 10, 34 and 7 coins, the last the fewest", () => {
    for (const value of [50, 2, 20])
      expect(play(fork, strip(value))).toEqual({ taken: { strip: [value] } });
    const biggest = (kinds: readonly number[]) => {
      let left = 67;
      let coins = 0;
      for (const kind of kinds) {
        coins += Math.floor(left / kind);
        left %= kind;
      }
      return coins;
    };
    expect([biggest([50, 20, 2, 1]), biggest([2, 1]), biggest([20, 2, 1])]).toEqual([10, 34, 7]);
    expect(proofJson(prove(tree, given("fork"), "0"))).toMatchObject({ key: 7 });
    expect(numbersOf(fork)).toEqual(["option-3", "option-7", "option-10", "option-16"]);
    expect(ids(fork)).toEqual(expect.arrayContaining(["tag-rocket", "strip-50", "tray"]));
  });

  test("the box pays 66 in one way of its tray, six coins, on the riddle's kite", () => {
    expect(paying("box")).toEqual([{ taken: { strip: [20, 20, 20, 2, 2, 2] } }]);
    expect(proofJson(prove(tree, given("box"), "0"))).toMatchObject({ key: 6 });
    expect(numbersOf(box)).toEqual(numbersOf(sceneOf("riddle")));
    expect(ids(box, numbersOf(box))).toEqual(expect.arrayContaining(["tag-kite", "tray"]));
  });

  test.each([
    ["nothing taken", [], 0],
    ["the 50", [50], 50],
    ["70", [50, 20], 70],
    ["the 50 and a tray full of 2s", [50, 2, 2, 2, 2, 2, 2, 2], 64],
    ["60", [20, 20, 20], 60],
    ["80", [20, 20, 20, 20], 80],
  ] as const)("a wrong state of the box with words of its own, %s", (_, coins, money) => {
    const state = play(box, strip(...coins));
    expect(state).toEqual({ taken: coins.length === 0 ? {} : { strip: [...coins] } });
    expect(moneyOf(box, state)).toBe(money);
    expect(tree.meets(box, state)).toBe(false);
  });

  test("refuses the ninth coin the way with the 50 needs in the box", () => {
    const full = play(box, strip(50, 2, 2, 2, 2, 2, 2, 2));
    expect(tree.play(box, full, strip(2)[0] as Move, at)).toEqual({ ok: false, reason: "full" });
  });
});

describe("Сам", () => {
  test.each([
    ["own-scooter", 5],
    ["own-tent", 3],
    ["own-train", 2],
    ["own-piggy-bank", 60],
  ])("%s: %i", (name, answer) => {
    expect(proofJson(prove(tree, given(name), "0"))).toMatchObject({ key: answer });
  });

  test("the hidden coins' bank alone has numbers, which a child's task leaves off the panel", () => {
    for (const name of ["own-scooter", "own-tent", "own-train"])
      expect(sceneOf(name).options).toBeNull();
    const bank = sceneOf("own-piggy-bank");
    expect(bank.answering).toBe("60");
    expect(offered(bank)).toEqual(numbersOf(bank));
  });
});
