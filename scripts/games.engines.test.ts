// The core of games in the engines: a bag of the course's tasks, the largest bag a scene holds and
// the bags past the core's limits end as in Node, at the same states and work — a count, not a
// clock, so a module's build and a device agree on what passes the limits. Node runs the bag's source
// here, as Vitest imports it, and each engine the bundle.
import { describe, expect, test } from "vitest";
import { gameLimits } from "../cores/games.ts";
import { engines } from "../template/harness.ts";
import { inEvery, SOURCE, scenes } from "./games.ts";

const measured = scenes().filter((scene) =>
  [
    "sure-to-get-basket-three-green-bibs",
    "3 colours of 8, 1 of each",
    "4 colours of 12, 13 red, never",
    "9 colours of 2, 3 red, never",
  ].includes(scene.name),
);

describe.each(engines())("the core of games in %s", (engine) => {
  test("ends each bag's game where Node does, at the same work", { timeout: 60_000 }, async () => {
    const [node, browser] = await inEvery(
      [{ label: engine, engine, slowdown: 1 }],
      measured,
      1,
      gameLimits,
      SOURCE,
    );
    const ends = (timings: readonly { ends: string; states?: number; work: number }[]) =>
      timings.map(({ ends, states, work }) => [ends, states, work]);
    expect(browser?.label).toMatch(new RegExp(`^${engine} `));
    expect(ends(browser?.result ?? [])).toEqual(ends(node?.result ?? []));
    expect(node?.result.map(({ ends }) => ends)).toEqual([
      "13",
      "17",
      "past the limit of states",
      "past the limit of work",
    ]);
  });
});
