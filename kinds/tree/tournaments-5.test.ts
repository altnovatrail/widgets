// The fifth year's lesson of tournaments on tree's table of matches. Of every table one tap makes on
// the key, ten meet the goal of its step on one draw, and the one the step expects is among them; the
// goal of its check is met by the three draws it names, in any order, and by no two of them; each
// option of the fork lays a table whose rings are what its words say; one table alone fills the
// fork's second step; each part a step taps, frames or hints at is a part of its scene; and each
// number asked is counted anew over every table there is.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { DRAW, drawsIn, pointsOf, unmet } from "./matches.ts";
import { type MatchesScene, tableIn, workingOf } from "./matchesPlay.ts";
import { parts } from "./parts.ts";

type Table = Scene & MatchesScene;
type Ends = Readonly<Record<string, string>>;

const at = { version: 0, seed: "0" };
const given = (name: string): { goal?: { matches: { team?: string } } } =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/tournaments-5-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: object }
  ).scene;

function scene(name: string): Table {
  const read = tree.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene as Table;
}

/** The state moves reach on a scene, as a step's view or a learner plays them. */
function stateAfter(on: Scene, ...moves: readonly Move[]): State {
  return moves.reduce<State>((state, move) => {
    const played = tree.play(on, state, move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, tree.start(on));
}

const turns = (...ids: readonly string[]) => ids.map((turn) => ({ turn }) as Move);
const meets = (on: Scene, ...ids: readonly string[]) =>
  tree.meets(on, stateAfter(on, ...turns(...ids)));
const partsOf = (name: string) => {
  const on = scene(name);
  return parts(on, [], tree.start(on)).map((part) => part.id);
};

/** Every table the matches the statement leaves open can come to, with what it tells. */
function tables({ matches }: Table): Map<string, string>[] {
  let all: Map<string, string>[] = [new Map(matches.results)];
  for (const { id, teams } of matches.list) {
    if (matches.results.has(id)) continue;
    all = all.flatMap((one) => [...teams, DRAW].map((end) => new Map(one).set(id, end)));
  }
  return all;
}

describe("the key", () => {
  test("step 3 is met by any one draw, and by no match turned to its other team", () => {
    const on = scene("key-one-draw");
    const ids = on.matches.list.map(({ id }) => id);
    expect(ids).toHaveLength(10);
    expect(tree.meets(on, tree.start(on))).toBe(false);
    for (const id of ids) expect(meets(on, id), id).toBe(true);
    expect(meets(on, "foxes.bees", "foxes.bees")).toBe(false);
  });

  test("a draw takes a point off all of them, and the other team's win gives it back", () => {
    const on = scene("key");
    const all = (...ids: string[]) =>
      pointsOf(on.matches, tableIn(on, stateAfter(on, ...turns(...ids))), null);
    expect(all()).toBe(30);
    expect(all("foxes.bees")).toBe(29);
    expect(all("bees.foxes", "foxes.bees")).toBe(30);
    expect(all("foxes.bees", "cats.dogs")).toBe(28);
    expect(all("foxes.bees", "cats.dogs", "dogs.ducks")).toBe(27);
  });

  test("step 5 is met by the three draws it names in any order, by no two, and by three others", () => {
    const on = scene("key-checked");
    expect(meets(on, "foxes.bees")).toBe(false);
    expect(meets(on, "foxes.bees", "foxes.cats")).toBe(false);
    expect(meets(on, "foxes.bees", "foxes.dogs")).toBe(false);
    expect(meets(on, "foxes.bees", "foxes.cats", "foxes.dogs")).toBe(true);
    expect(meets(on, "foxes.bees", "dogs.foxes", "cats.foxes")).toBe(true);
    expect(meets(on, "foxes.bees", "foxes.cats", "bees.cats")).toBe(true);
  });

  test("its steps tap and point at parts they lay, and its options are no move", () => {
    const table = ["foxes.bees", "bees.foxes", "team-foxes", "team-dogs", "total", "told"];
    for (const [name, options] of [
      ["count", ["10", "15", "20", "25"]],
      ["suppose", ["20", "27", "30", "60"]],
      ["key", ["2", "3", "7", "9"]],
    ] as const) {
      const laid = partsOf(name);
      expect(laid).toEqual(expect.arrayContaining(table));
      expect(laid.filter((id) => id.startsWith("option-"))).toEqual(
        options.map((id) => `option-${id}`),
      );
      const on = scene(name);
      expect(tree.play(on, tree.start(on), { choose: options[0] } as Move, at).ok).toBe(false);
    }
  });
});

describe("the fork", () => {
  const laid = (ends: Ends) => {
    const on = scene("fork");
    const table = tableIn(on, stateAfter(on, { lay: ends } as Move));
    return { dogs: pointsOf(on.matches, table, "dogs"), broken: unmet(on.matches, table) };
  };
  const foxes = { "foxes.bees": "foxes", "foxes.cats": DRAW, "foxes.dogs": "foxes" };

  test("lays each option's table, ringed where the option's words say", () => {
    const four = { ...foxes, "bees.cats": DRAW, "bees.dogs": "dogs", "cats.dogs": DRAW };
    expect(laid(four)).toEqual({ dogs: 4, broken: ["bees"] });
    const none = { ...foxes, "bees.cats": DRAW, "bees.dogs": "bees", "cats.dogs": "cats" };
    expect(laid(none)).toEqual({ dogs: 0, broken: ["cats", "draws"] });
    // The right one lays the Foxes' matches alone, and no ring before the table is full.
    expect(laid(foxes)).toEqual({ dogs: 0, broken: [] });
    expect(partsOf("fork")).toEqual(expect.arrayContaining(["draws", "told-cats", "team-dogs"]));
  });

  test("step 2 has one table that fits, of the 27 the three open matches can come to", () => {
    const on = scene("fill");
    const all = tables(on);
    expect(all).toHaveLength(27);
    const kept = all.filter((one) => unmet(on.matches, one).length === 0);
    const only = { "bees.cats": DRAW, "bees.dogs": "bees", "cats.dogs": DRAW };
    expect(kept.map((one) => Object.fromEntries(one))).toEqual([{ ...foxes, ...only }]);
    const met = stateAfter(on, ...turns("bees.cats", "bees.cats", "bees.dogs"));
    expect(tree.meets(on, met)).toBe(false);
    expect(
      stateAfter(on, ...turns("bees.cats", "bees.cats", "bees.dogs", "cats.dogs", "dogs.cats")),
    ).toEqual({
      results: only,
    });
    expect(tree.play(on, met, { turn: "foxes.bees" } as Move, at)).toMatchObject({
      reason: "told",
    });
  });
});

test("the riddle takes a guess, and the box, on the same table, no move at all", () => {
  expect(stateAfter(scene("riddle"), { choose: "18" })).toEqual({ chosen: "18" });
  expect(partsOf("box")).toEqual(partsOf("riddle"));
  expect(partsOf("why").filter((id) => id.startsWith("option-"))).toEqual([]);
  const why = scene("why");
  expect(pointsOf(why.matches, tableIn(why, tree.start(why)), null)).toBe(9);
  for (const name of ["box", "why"]) {
    const on = scene(name);
    for (const move of [...turns("bees.cats"), { choose: "9" } as Move])
      expect(tree.play(on, tree.start(on), move, at).ok, name).toBe(false);
  }
});

describe("the number asked", () => {
  test.each([
    ["riddle", 9],
    ["count", 10],
    ["suppose", 30],
    ["key", 3],
    ["fork", 1],
    ["box", 9],
    ["beach-football-points-of-the-otters", 5],
    ["chess-afternoon-count-the-draws", 2],
    ["snowball-cup-champion-without-a-draw", 6],
    ["washed-out-number-of-the-marbles-cup", 4],
  ] as const)("of %s is %i", (name, key) => {
    expect(proofJson(prove(tree, given(name), "0"))).toMatchObject({ key });
  });

  test.each([
    ["fork", 1],
    ["beach-football-points-of-the-otters", 5],
    ["snowball-cup-champion-without-a-draw", 6],
    ["washed-out-number-of-the-marbles-cup", 4],
  ] as const)("of %s is what every table that keeps what is told gives the team", (name, key) => {
    const on = scene(name);
    const team = given(name).goal?.matches.team as string;
    const kept = tables(on).filter((one) => unmet(on.matches, one).length === 0);
    expect(new Set(kept.map((one) => pointsOf(on.matches, one, team)))).toEqual(new Set([key]));
  });

  test("of the chess is the draws of every table with those points, whose sum no part tells", () => {
    const on = scene("chess-afternoon-count-the-draws");
    const kept = tables(on).filter((one) => unmet(on.matches, one).length === 0);
    expect(new Set(kept.map(drawsIn))).toEqual(new Set([2]));
    expect(workingOf(on)).toBe("6 × 3 − 16 = 2");
    expect(partsOf("chess-afternoon-count-the-draws")).not.toContain("told");
  });
});
