// The lesson of crossings of grade 4 by the kind's rules: every state a step of the lesson expects
// or has a word for is reached from where the step begins; the state a step waits for meets the
// step's own goal or the scene's in the fewest crossings, and no other state the step names does;
// the fork's two ways and its keys; the box; and the keys of the four tasks solved alone, each among
// the numbers its task offers.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import type { Aboard } from "./boat.ts";
import { moves } from "./index.ts";
import type { State } from "./kind.ts";
import type { BoatScene } from "./scene.ts";

const given = (name: string): object =>
  (
    JSON.parse(readFileSync(new URL(`vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: object;
    }
  ).scene;
const sceneOf = (input: unknown): BoatScene => {
  const read = moves.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene as BoatScene;
};
const keyOf = (input: unknown) => (proofJson(prove(moves, input, "0")) as { key?: unknown }).key;

const played = (scene: BoatScene, made: readonly Aboard[], from = moves.start(scene)): State =>
  made.reduce((state: State, aboard) => {
    const next = moves.play(scene, state, { cross: aboard }, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(aboard)}: ${next.reason}`);
    return next.state;
  }, from);

describe("the key", () => {
  const key = given("pouring-4-key");
  const scene = sceneOf(key);
  const bear = { bear: 1 };
  const one = { rabbit: 1 };
  const two = { rabbit: 2 };
  const way = [two, one, bear, one, two, one, two];
  const at = (bears: number, rabbits: number, boat: "near" | "far") => ({
    far: { bear: bears, rabbit: rabbits },
    boat,
  });
  const stands = (far: object, boat: string) => ({ ...key, goal: { stands: { far, boat } } });

  // Of each step tapped: the crossings before it, its own, its scene with its goal, the fewest
  // crossings to it from the start, the state it waits for, and the states it has words for.
  const steps = [
    {
      step: 2,
      before: 0,
      after: 1,
      input: stands({ rabbit: 2 }, "far"),
      right: at(0, 2, "far"),
      wrong: [at(0, 0, "near"), at(0, 1, "far"), at(1, 0, "far"), at(0, 1, "near")],
    },
    {
      step: 3,
      before: 1,
      after: 2,
      input: stands({ rabbit: 1 }, "near"),
      right: at(0, 1, "near"),
      wrong: [at(0, 2, "far"), at(0, 0, "near"), at(1, 1, "far")],
    },
    {
      step: 4,
      before: 2,
      after: 4,
      input: stands({ bear: 1 }, "near"),
      right: at(1, 0, "near"),
      wrong: [
        ...[at(0, 1, "near"), at(1, 1, "far"), at(0, 0, "near")],
        ...[at(1, 2, "far"), at(1, 3, "far")],
      ],
    },
    {
      step: 5,
      before: 4,
      after: 7,
      input: key,
      right: at(1, 3, "far"),
      wrong: [
        ...[at(1, 0, "near"), at(1, 2, "far"), at(1, 1, "near"), at(1, 1, "far")],
        ...[at(0, 0, "near"), at(1, 2, "near")],
      ],
    },
  ];

  test.each(steps)("step $step waits for its state by its goal, in $after crossings", (told) => {
    const asked = sceneOf(told.input);
    const from = played(scene, way.slice(0, told.before));
    expect(played(scene, way.slice(told.before, told.after), from)).toEqual(told.right);
    expect(moves.meets(asked, told.right)).toBe(true);
    expect(moves.meets(asked, from)).toBe(false);
    expect(keyOf(told.input)).toBe(told.after);
  });

  test.each(steps)("step $step reaches each state it has words for, none of them right", (told) => {
    const asked = sceneOf(told.input);
    const graph = stateGraph(moves, key, "0");
    if (!graph.ok) throw new Error("no graph");
    const reached = graph.graph.nodes.map(({ state }) => state);
    expect(told.wrong[0]).toEqual(played(scene, way.slice(0, told.before)));
    for (const state of told.wrong) {
      expect(reached).toContainEqual(state);
      expect(moves.meets(asked, state), JSON.stringify(state)).toBe(false);
    }
  });

  test("says what is true of its wrong states, whatever way led to them", () => {
    const next = (state: State) =>
      moves.moves(scene, state).map((move) => (move as { cross: Aboard }).cross);
    // Alone over there, who went first has to row back.
    expect(next(at(1, 0, "far"))).toEqual([bear]);
    expect(next(at(0, 1, "far"))).toEqual([one]);
    // A crossing goes both ways, so all but one rabbit over, with the boat here, comes only of all
    // over there and one who rowed back.
    expect(next(at(1, 2, "near"))).toEqual([one]);
  });
});

test("the fork's right way is the fewest crossings, and the boat of the other comes back alone", () => {
  const fork = given("moves-boat-fork") as { boat: object };
  expect(keyOf({ boat: fork.boat, moves: ["cross"], goal: { across: true } })).toBe(3);
  const ways = sceneOf(fork).ways ?? [];
  expect(ways.map(({ id, moves: told }) => [id, told])).toEqual([
    ["alone", [{ friend: 3 }, {}, { friend: 2 }]],
    ["back", [{ friend: 3 }, { friend: 1 }, { friend: 3 }]],
  ]);
  expect(ways.map(({ lines }) => lines.at(-1))).toEqual([
    { far: [5], boat: "far" },
    { far: [5], boat: "far" },
  ]);
});

test("the box takes three over in 3, and comes to each state it has a word for", () => {
  const scene = sceneOf(given("moves-boat-riddle"));
  const friends = (...made: number[]) =>
    played(
      scene,
      made.map((friend) => ({ friend })),
    );
  expect(keyOf(given("moves-boat-riddle"))).toBe(3);
  expect(moves.meets(scene, friends(2, 1, 2))).toBe(true);
  for (const [made, friend, boat] of [
    [[], 0, "near"],
    [[2], 2, "far"],
    [[2, 1], 1, "near"],
    [[1], 1, "far"],
    [[2, 1, 2, 1], 2, "near"],
  ] as const) {
    expect(friends(...made)).toEqual({ far: { friend }, boat });
    expect(moves.meets(scene, friends(...made))).toBe(false);
  }
});

test.each([
  ["penguin-raft", 5, [3, 5, 6, 7, 9]],
  ["camel-sheep", 9, [3, 4, 7, 8, 9]],
  ["cows-pigs", 7, [3, 4, 6, 7, 9]],
  ["panda-monkey", 11, [4, 7, 8, 10, 11]],
])("the task %s has the key %i, one of the numbers it offers", (name, key, offered) => {
  const scene = given(`pouring-4-${name}`);
  expect(keyOf(scene)).toBe(key);
  expect(offered).toContain(key);
  // Its log is as long as the others', so that it tells nothing of the answer.
  expect(sceneOf(scene).log).toBe(5);
});
