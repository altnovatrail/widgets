// The core of constraints in the engines: a scene of the course's tasks and the scenes past the
// core's limit of work end each call as in Node, at the same work — a count, not a clock, so a
// module's build and a device agree on what passes the limit.
import { describe, expect, test } from "vitest";
import { constraintsLimit } from "../cores/constraints.ts";
import { engines } from "../template/harness.ts";
import { inEvery, scenes } from "./constraints.ts";

const measured = scenes().filter((scene) =>
  [
    "who-has-what-four-islands-bisi",
    "a square of 6 × 6, 5 numbers given",
    "8 names on 7 places",
  ].includes(scene.name),
);

describe.each(engines())("the core of constraints in %s", (engine) => {
  test("ends each call where Node does, at the same work", { timeout: 60_000 }, async () => {
    const [node, browser] = await inEvery(
      [{ label: engine, engine, slowdown: 1 }],
      measured,
      1,
      constraintsLimit,
    );
    const ends = (timings: readonly { call: string; outcome: string; work: number }[]) =>
      timings.map(({ call, outcome, work }) => [call, outcome, work]);
    expect(browser?.label).toMatch(new RegExp(`^${engine} `));
    expect(ends(browser?.result ?? [])).toEqual(ends(node?.result ?? []));
    expect(node?.result.map(({ outcome }) => outcome)).toEqual([
      "one",
      "solved",
      "told",
      "limit",
      "limit",
      "untold",
      "none",
      "contradiction",
      "none",
    ]);
  });
});
