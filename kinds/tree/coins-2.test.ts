// Grade 2's lesson of coins on its scene vectors, step by step: each state a step expects, the very
// JSON the lesson writes, met by the goal it is judged by and reached by no other coins of the till;
// each wrong state the lesson has words for, reached by taps and met by nothing; the views its
// steps open with and the fork's move; the parts its taps mark and its hints name, with what a step
// hides; and the four tasks of Сам, each with its key and none with an option of the scene's.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { paidBy, type Taken } from "./coins.ts";
import { tree } from "./index.ts";
import { type Move, type Scene, type State, takenIn } from "./kind.ts";
import { parts } from "./parts.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/coins-2-${name}.json`, import.meta.url), "utf8"),
    ) as {
      scene: unknown;
    }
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

/** Coins of the till taken by its taps, in turn, then coins of Ravi's hand. */
const till = (...values: number[]): Move[] => values.map((value) => ({ take: `strip-${value}` }));
const ravi = (...places: number[]): Move[] => places.map((place) => ({ take: `ravi.${place}` }));

/** Every payment the scene can reach that makes a money with no coin of the hand. */
function making(name: string, money: number): State[] {
  const built = stateGraph(tree, given(name), "0");
  if (!built.ok) throw new Error("no graph");
  const { coins } = sceneOf(name);
  const taken = (state: State): Taken => takenIn(coins as NonNullable<typeof coins>, state);
  return built.graph.nodes
    .map(({ state }) => state)
    .filter((state) => paidBy(taken(state)) === money && !taken(state).has("ravi"));
}

const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);

const key = sceneOf("key");
const ten = sceneOf("key-ten");
const fork = sceneOf("fork");
const box = sceneOf("box");

describe("Ключ", () => {
  const forty = { taken: { strip: [2, 2] } };
  const fifty = { taken: { strip: [10, 2, 2] } };

  test("step 2 expects 2 and 2, the one way to 40, which meets the step's own goal and not the scene's", () => {
    expect(play(key, till(2, 2))).toEqual(forty);
    expect(tree.meets(ten, forty)).toBe(true);
    expect(tree.meets(key, forty)).toBe(false);
    expect(making("key", 4)).toEqual([forty]);
    expect(proofJson(prove(tree, given("key-ten"), "0"))).toMatchObject({ key: 2 });
    // The step's goal stands on the key's own scene.
    expect({ ...(given("key-ten") as object), goal: null }).toEqual({
      ...(given("key") as object),
      goal: null,
    });
  });

  test("step 3 opens on that state and expects 10 more, the one way to 50, the scene's goal", () => {
    expect(play(key, [...till(2, 2), ...till(10)])).toEqual(fifty);
    expect(tree.meets(key, fifty)).toBe(true);
    expect(making("key", 14)).toEqual([fifty]);
  });

  test.each([
    ["nothing taken", [], { taken: {} }],
    ["38", till(2), { taken: { strip: [2] } }],
    ["46", till(10), { taken: { strip: [10] } }],
    ["56", till(20), { taken: { strip: [20] } }],
    ["42", till(2, 2, 2), { taken: { strip: [2, 2, 2] } }],
    ["60", till(2, 2, 20), { taken: { strip: [20, 2, 2] } }],
    ["Ravi's coin", ravi(1), { taken: { ravi: [50] } }],
    ["Ravi's coin after 40", [...till(2, 2), ...ravi(1)], { taken: { ravi: [50], strip: [2, 2] } }],
  ] as const)(
    "a wrong state with words of its own, %s, meets neither step's goal",
    (_, moves, state) => {
      expect(play(key, moves)).toEqual(state);
      expect(tree.meets(ten, state as State)).toBe(false);
      expect(tree.meets(key, state as State)).toBe(false);
    },
  );

  test("the whole change on step 2 meets its goal not, though it is the scene's", () => {
    expect(tree.meets(ten, fifty)).toBe(false);
  });

  test("lays the parts its taps mark and its hints name, the numbers hidden until step 4", () => {
    const numbers = [3, 14, 26, 50, 86].map((n) => `option-${n}`);
    const seen = ids(key, numbers);
    expect(seen).toEqual(
      expect.arrayContaining([
        ...["good-drum", "tag-drum", "holder-ravi", "ravi.1", "strip-20", "strip-10", "strip-2"],
        ...["tray", "tray.1", "tray.5"],
      ]),
    );
    expect(seen.filter((id) => numbers.includes(id))).toEqual([]);
    expect(ids(key)).toEqual(expect.arrayContaining(numbers));
    expect(key.answering).toBe("14");
  });
});

describe("Загадка, Развилка and Шкатулка", () => {
  test("the riddle takes a number and no coin, and asks nothing", () => {
    const riddle = sceneOf("riddle");
    expect(play(riddle, [{ choose: "36" }])).toEqual({ chosen: "36" });
    expect(tree.play(riddle, tree.start(riddle), { take: "ravi.1" }, at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(tree.hasGoal(riddle)).toBe(false);
  });

  test("the fork's right option lays one coin of 2, the count at 20, and its number is 32", () => {
    expect(play(fork, till(2))).toEqual({ taken: { strip: [2] } });
    expect(fork.answering).toBe("32");
    expect(ids(fork)).toEqual(
      expect.arrayContaining([
        "ravi.1",
        "tray",
        "option-30",
        "option-32",
        "option-48",
        "option-68",
      ]),
    );
  });

  test("the box expects 2, 2 and 20, the one way to 40 from the till", () => {
    const change = { taken: { strip: [20, 2, 2] } };
    expect(play(box, till(2, 2, 20))).toEqual(change);
    expect(tree.meets(box, change)).toBe(true);
    expect(making("box", 24)).toEqual([change]);
    expect(box.answering).toBe("24");
  });

  test.each([
    ["nothing taken", [], { taken: {} }],
    ["18", till(2), { taken: { strip: [2] } }],
    ["20", till(2, 2), { taken: { strip: [2, 2] } }],
    ["21", till(5), { taken: { strip: [5] } }],
    ["36", till(20), { taken: { strip: [20] } }],
    ["38", till(20, 2), { taken: { strip: [20, 2] } }],
    ["56", till(20, 20), { taken: { strip: [20, 20] } }],
    ["a coin of Ravi's", ravi(1), { taken: { ravi: [20] } }],
    [
      "40 with a coin of Ravi's",
      [...till(2, 2), ...ravi(2)],
      { taken: { ravi: [20], strip: [2, 2] } },
    ],
    ["both coins of Ravi's", ravi(1, 2), { taken: { ravi: [20, 20] } }],
  ] as const)(
    "a wrong state of the box with words of its own, %s, meets nothing",
    (_, moves, state) => {
      expect(play(box, moves)).toEqual(state);
      expect(tree.meets(box, state as State)).toBe(false);
    },
  );
});

describe("Сам", () => {
  test.each([
    ["own-yo-yo", 7],
    ["own-two-purses", 15],
    ["own-kite", 22],
    ["own-ola-and-sven", 13],
  ])("%s: %i, a number no part of the panel says", (name, answer) => {
    expect(proofJson(prove(tree, given(name), "0"))).toMatchObject({ key: answer, asks: "value" });
    const scene = sceneOf(name);
    expect(scene.options).toBeNull();
    expect(scene.coins?.holders.flatMap((holder) => holder.coins)).not.toContain(answer);
  });
});
