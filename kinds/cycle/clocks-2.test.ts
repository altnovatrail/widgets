// Grade 2's lesson of clock times on its scene vectors, step by step: the parts its taps mark and
// its hints name, with what a step hides; the state the key's last step expects, the very JSON the
// lesson writes, and each state the lesson has words for; the fork's options and its second step
// on the clock turned back; and the four tasks of Сам, each turned to its own key.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: unknown;
    }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = cycle.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, cycle.start(scene));
const hop = (clock: string, by: number): Move => ({ hop: { clock, by } });
const choose = (clock: string): Move => ({ choose: clock });
/** So many taps of a button: each a hop on, or back. */
const taps = (clock: string, count: number): Move[] =>
  Array.from({ length: Math.abs(count) }, () => hop(clock, Math.sign(count)));

const hours = (clock: string) => Array.from({ length: 12 }, (_, i) => `${clock}-${i + 1}`);
const gaps = (clock: string) =>
  Array.from({ length: 12 }, (_, i) => `${clock}-${i + 1}-${((i + 1) % 12) + 1}`);
const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);

const riddle = sceneOf("cycle-minutes-riddle");
const key = sceneOf("cycle-minutes-key");
const fork = sceneOf("cycle-minutes-fork");

describe("the lesson's parts", () => {
  test("of the key: A's hours, gaps, hands and buttons, the clocks to choose hidden until step 3", () => {
    const hidden = ids(key, ["x", "y", "z"]);
    expect(hidden).toEqual(
      expect.arrayContaining([...hours("A"), ...gaps("A"), "A-long", "A-short", "A-on", "A-back"]),
    );
    for (const clock of ["x", "y", "z"]) {
      expect(hidden).not.toContain(clock);
      expect(ids(key)).toContain(clock);
    }
  });

  test("of the riddle, whose clocks the box takes again: R's gaps and hands, and three to choose", () => {
    expect(ids(riddle)).toEqual(
      expect.arrayContaining([...gaps("R"), "R-10", "R-long", "p", "q", "s"]),
    );
    expect(ids(riddle, ["p", "q", "s"])).toEqual(ids(riddle).filter((id) => /^R/.test(id)));
  });

  test("of the fork: T's hours and its short hand", () => {
    expect(ids(fork)).toEqual(expect.arrayContaining([...hours("T"), "T-short"]));
  });
});

describe("the key's last step", () => {
  const state = (hops: number, chosen: string | null = null) => ({ hops: { A: hops }, chosen });

  test("expects A five hops on with no clock chosen, by five taps, and the scene's goal takes it", () => {
    const reached = play(key, ...taps("A", 5));
    expect(JSON.stringify(reached)).toBe('{"hops":{"A":5},"chosen":null}');
    expect(cycle.meets(key, reached)).toBe(true);
  });

  test("reaches every state the lesson has words for, none of them the state expected", () => {
    const wrong: readonly (readonly [Move[], object, boolean])[] = [
      [[], state(0), false],
      [taps("A", 4), state(4), false],
      [taps("A", 6), state(6), false],
      [taps("A", -1), state(-1), false],
      [taps("A", -5), state(-5), false],
      // The clock chosen is right, so the goal is met: the step's state is what tells it apart.
      [[...taps("A", 5), choose("y")], state(5, "y"), true],
      [[...taps("A", 5), choose("x")], state(5, "x"), false],
      [[...taps("A", 5), choose("z")], state(5, "z"), false],
    ];
    for (const [moves, expected, meets] of wrong) {
      const reached = play(key, ...moves);
      expect(reached).toEqual(expected);
      expect(cycle.meets(key, reached), JSON.stringify(expected)).toBe(meets);
      expect(reached).not.toEqual(state(5));
    }
  });
});

describe("the fork", () => {
  test("takes its right option alone, and the second step stands on it", () => {
    const options: readonly (readonly [Move, boolean])[] = [
      [{ suppose: { clock: "T", by: -6, hour: "kept" } }, false],
      [hop("T", -5), false],
      [hop("T", -6), true],
    ];
    for (const [move, right] of options) {
      expect(cycle.meets(fork, play(fork, move)), JSON.stringify(move)).toBe(right);
    }
    // The clock then shows 8:35, whose short hand passed 8 last, the number the second step asks.
    expect(proofJson(prove(cycle, given("cycle-minutes-fork"), "0"))).toMatchObject({
      key: [8, 35],
      witness: { short: [8, 9] },
    });
  });
});

describe("the tasks of Сам", () => {
  const turned = [
    ["clocks-kite-went-up", -7, [5, 30]],
    ["clocks-bike-ride-hour-on", 16, [11, 0]],
    ["clocks-woods-walk-how-long", 21, [1, 45]],
  ] as const;

  test.each(turned)("%s is turned to its key by the clock's buttons", (name, count, answer) => {
    const scene = sceneOf(name);
    expect(cycle.meets(scene, play(scene, ...taps("A", count)))).toBe(true);
    expect(cycle.meets(scene, play(scene, ...taps("A", count - Math.sign(count))))).toBe(false);
    expect(proofJson(prove(cycle, given(name), "0"))).toMatchObject({ key: answer });
  });

  test("clocks-pony-rides-row asks the next clock, 3:05, and turns none", () => {
    const name = "clocks-pony-rides-row";
    expect(proofJson(prove(cycle, given(name), "0"))).toMatchObject({ key: [3, 5] });
    expect(ids(sceneOf(name)).filter((id) => /-(on|back)$/.test(id))).toEqual([]);
  });
});
