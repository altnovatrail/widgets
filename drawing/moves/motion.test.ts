import { describe, expect, test } from "vitest";
import { LINE_MS, MINUTE_MS, MOST_MS, MOVE_MS, type Motion, momentAt, motion } from "./motion.ts";
import { named, seenOf } from "./vectors.fixture.ts";

const pour = { pour: { from: "big", to: "small" } };
const key = named("moves-pouring-key");
const fork = named("moves-pouring-fork");
const road = named("moves-motion-key");

describe("a motion", () => {
  test("of water goes from the line before to the line after, over one move's time", () => {
    const [one, two] = [seenOf(key, [{ fill: "big" }]), seenOf(key, [{ fill: "big" }, pour])];
    const plays = motion(key, one, two) as Motion;
    expect(plays).toEqual({
      path: [
        [0, 8],
        [3, 5],
      ],
      way: null,
      ms: MOVE_MS,
    });
    expect(momentAt(plays, 0, false)).toEqual({ at: [0, 8], way: null, back: 0 });
    expect(momentAt(plays, 0.5, false).at).toEqual([1.5, 6.5]);
    expect(momentAt(plays, 1, false).at).toEqual([3, 5]);
  });

  test("is none where a change takes a move back, on jugs, on ways and on a road", () => {
    const one = seenOf(key, [{ fill: "big" }]);
    expect(motion(key, one, seenOf(key))).toBeUndefined();
    expect(motion(fork, seenOf(fork, [{ lay: "big-first" }]), seenOf(fork))).toBeUndefined();
    expect(motion(road, seenOf(road, [{ minute: 2 }]), seenOf(road))).toBeUndefined();
  });

  test("of a way goes through every line of it, those not reached not written", () => {
    const plays = motion(fork, seenOf(fork), seenOf(fork, [{ lay: "big-first" }])) as Motion;
    expect(plays.way).toBe("big-first");
    expect(plays.ms).toBe(6 * LINE_MS);
    expect(momentAt(plays, 0, false).back).toBe(5);
    expect(momentAt(plays, 0.5, false)).toMatchObject({ at: [0, 2], back: 2 });
    expect(momentAt(plays, 1, false).back).toBe(0);
  });

  test("of minutes goes at one pace, and takes no longer than the most", () => {
    const plays = motion(road, seenOf(road), seenOf(road, [{ minute: 2 }])) as Motion;
    expect(plays.ms).toBe(2 * MINUTE_MS);
    expect(momentAt(plays, 0.25, true)).toEqual({ at: [0.5], way: null, back: 1 });
    const all = motion(road, seenOf(road), seenOf(road, [{ minute: 7 }])) as Motion;
    expect(all.ms).toBe(MOST_MS);
  });
});
