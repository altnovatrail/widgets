// The fifth year's lesson of ways on tree: places filled one after another, one branch drawn for all
// like it, the choices multiplied, and the orders of one set where a new order is nothing new.
// Of every state the key's two state steps can reach one alone meets the goal; each part a step
// takes a tap on, frames or hints at is a part of its scene at the state the step's view lays; no
// number an earlier step ringed stands under its ID on a later question; and each number asked is a
// count made one by one.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

const at = { version: 0, seed: "0" };
const open = { open: true } as Move;
const same = { same: true } as Move;

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/enumeration-5-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;

function scene(name: string): Scene {
  const read = tree.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}

/** The state moves reach on a scene, as a step's view or a learner plays them. */
function stateAfter(on: Scene, ...moves: readonly Move[]): State {
  return moves.reduce<State>((state, move) => {
    const played = tree.play(on, state, move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, tree.start(on));
}

/** The parts of a scene once the moves are played. */
const laid = (name: string, ...moves: readonly Move[]) => {
  const on = scene(name);
  return parts(on, [], stateAfter(on, ...moves)).map((part) => part.id);
};
const options = (name: string) => laid(name).filter((id) => id.startsWith("option-"));

/** Every state the moves reach, each with whether it meets the scene's goal. */
function reached(name: string, moves: readonly Move[]) {
  const on = scene(name);
  const seen = new Map<string, boolean>();
  const todo = [tree.start(on)];
  for (let state = todo.pop(); state !== undefined; state = todo.pop()) {
    const id = JSON.stringify(state);
    if (seen.has(id)) continue;
    seen.set(id, tree.meets(on, state));
    for (const move of moves) {
      const played = tree.play(on, state, move, at);
      if (played.ok) todo.push(played.state);
    }
  }
  return Object.fromEntries(seen);
}

describe("the key", () => {
  test("step 2 expects every place open, and neither state before it meets the goal", () => {
    expect(reached("key-open", [open])).toEqual({
      '{"open":1}': false,
      '{"open":2}': false,
      '{"open":3}': true,
    });
  });

  test("step 4 expects the frame, and neither its start nor a place still closed meets the goal", () => {
    expect(reached("key-frame", [open, same])).toEqual({
      '{"open":1,"same":false}': false,
      '{"open":2,"same":false}': false,
      '{"open":3,"same":false}': false,
      '{"open":3,"same":true}': true,
    });
  });

  test("its steps tap and point at parts they lay", () => {
    expect(laid("key-first")).toEqual(expect.arrayContaining(["place-1", "place-1.red", "open"]));
    expect(laid("key-open")).toContain("open");
    expect(laid("key", open, open)).toEqual(expect.arrayContaining(["place-1", "place-2"]));
    expect(laid("key-frame", open, open)).toContain("same");
    expect(laid("key-orders", open, open, same)).toEqual(
      expect.arrayContaining(["set", "order-1", "order-2", "order-6"]),
    );
  });

  test("no option a step rings stands on a later question", () => {
    expect(options("key-first")).toEqual(["option-3", "option-4", "option-5"]);
    expect(options("key")).toEqual(["option-12", "option-20", "option-60", "option-125"]);
    expect(options("key-orders")).toEqual(["option-3", "option-6", "option-9", "option-sixty"]);
    // The numbers ringed when right: 4, 60 and 6.
    expect(options("key")).not.toContain("option-4");
    for (const ringed of ["option-4", "option-60"])
      expect(options("key-orders")).not.toContain(ringed);
  });
});

test("the fork plays each of its options, and none of them says it is the answer", () => {
  const fork = scene("fork");
  for (const suppose of ["ends", "sets", "added"]) {
    const state = stateAfter(fork, { suppose } as Move);
    expect(state).toEqual({ supposed: suppose });
    expect(tree.meets(fork, state)).toBe(false);
  }
  expect(laid("fork", { suppose: "sets" } as Move)).toEqual(
    expect.arrayContaining(["place-1.red", "place-2.green", "place-3.blue", "order-1"]),
  );
});

test("the riddle takes a guess, and the box, on the same covers, no move at all", () => {
  expect(stateAfter(scene("riddle"), { choose: "7" })).toEqual({ chosen: "7" });
  expect(options("box")).toEqual(options("riddle"));
  expect(laid("box")).toContain("place-1.fox");
  for (const move of [open, { choose: "12" } as Move])
    expect(tree.play(scene("box"), tree.start(scene("box")), move, at).ok).toBe(false);
});

describe("the number asked", () => {
  /** Every way to fill places of so many choices, written out. */
  const ways = (places: readonly number[], once: boolean): number[][] =>
    places.reduce<number[][]>(
      (all, n) =>
        all.flatMap((way) =>
          Array.from({ length: n }, (_, i) => i)
            .filter((i) => !once || !way.includes(i))
            .map((i) => [...way, i]),
        ),
      [[]],
    );
  const sets = (all: readonly number[][]) =>
    new Set(all.map((way) => [...way].sort((a, b) => a - b).join())).size;
  const wagons = Array.from({ length: 4000 }, (_, i) => String(4000 + i));

  test.each([
    ["riddle", 12, ways([3, 4], false).length],
    ["key", 60, ways([5, 5, 5], true).length],
    ["key-orders", 6, ways([3, 3, 3], true).length],
    ["fork", 10, sets(ways([5, 5, 5], true))],
    ["box", 12, ways([3, 4], false).length],
    ["cut-page-creatures", 1296, ways([6, 6, 6, 6], false).length],
    ["sailing-club-flags", 360, ways([6, 6, 6, 6], true).length],
    ["railway-wagon-numbers", 2016, wagons.filter((n) => new Set(n).size === 4).length],
    ["ship-lamp-signals", 84, sets(ways([9, 9, 9], true))],
  ] as const)("of %s is %i", (name, key, counted) => {
    expect(counted).toBe(key);
    expect(proofJson(prove(tree, given(name), "0"))).toMatchObject({ key });
  });

  test("of the key's first step is the count of its second place, and no goal asks it", () => {
    expect(proofJson(prove(tree, given("key-first"), "0"))).toEqual({ undecided: "no-goal" });
    expect(proofJson(prove(tree, given("key"), "0"))).toMatchObject({
      witness: { choices: [5, 4, 3] },
    });
  });
});
