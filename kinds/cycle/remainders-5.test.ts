// Grade 5's lesson of remainders that stand in place of the numbers on its scene vectors, step by
// step: the parts its steps press and its hints name; the sum of the key, its product and the
// walnuts of the last stage, each state a step expects reached by presses of the jump buttons from
// the jumps its view lays and met there, and each state the lesson has words for beside it; the
// fork's three answers and the step after it; and the four tasks of Сам, bare of any move.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

const given = (name: string): object =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: object;
    }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = cycle.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, from: State, moves: readonly Move[]): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, from);
const jumps = (sizes: readonly number[]): Move[] => sizes.map((by) => ({ jump: { by } }));
const proofOf = (name: string) => proofJson(prove(cycle, given(name), "0"));
const idsOf = (name: string) => parts(sceneOf(name)).map((part) => part.id);

describe("the lesson's parts", () => {
  test("are the places its hints name, the strip and a button for each jump", () => {
    const named = [
      ["cycle-ring-key-sum", ["place-7", "place-0", "jump-7", "jump-5"]],
      ["cycle-ring-key-product", ["jumps", "jump-7"]],
      ["remainders-5-fork", ["place-0", "place-5"]],
      ["remainders-5-box", ["place-4", "jump-4", "jump-3"]],
    ] as const;
    for (const [name, ids] of named) {
      expect(idsOf(name), name).toEqual(expect.arrayContaining([...ids]));
    }
  });
});

type Step = {
  readonly name: string;
  readonly scene: string;
  /** The jumps its view lays, those it expects after them, and the place where they stop. */
  readonly laid: readonly number[];
  readonly more: readonly number[];
  readonly key: number;
  /** The jumps after the view's that the lesson has words for. */
  readonly wrong: readonly (readonly number[])[];
};
const steps: readonly Step[] = [
  {
    name: "the key's sum",
    scene: "cycle-ring-key-sum",
    laid: [7],
    more: [5],
    key: 3,
    wrong: [[], [7]],
  },
  {
    name: "the key's product",
    scene: "cycle-ring-key-product",
    laid: [],
    more: [7, 7, 7, 7, 7],
    key: 8,
    wrong: [[], [7], [7, 7], [7, 7, 7], [7, 7, 7, 7]],
  },
  {
    name: "the walnuts of two baskets",
    scene: "remainders-5-box",
    laid: [4],
    more: [3],
    key: 2,
    wrong: [[], [4]],
  },
];

describe("a step that expects a state", () => {
  test.each(steps)("$name: is met by its jumps alone, and the strip then takes no more", (step) => {
    const scene = sceneOf(step.scene);
    expect(proofOf(step.scene)).toMatchObject({ key: step.key });
    const view = play(scene, cycle.start(scene), jumps(step.laid));
    const reached = play(scene, view, jumps(step.more));
    expect(reached).toEqual({ jumps: [...step.laid, ...step.more] });
    expect(cycle.meets(scene, reached)).toBe(true);
    for (const size of new Set([...step.laid, ...step.more])) {
      expect(cycle.play(scene, reached, { jump: { by: size } }, at)).toMatchObject({
        ok: false,
        reason: "too-far",
      });
    }
    for (const wrong of step.wrong) {
      expect(cycle.meets(scene, play(scene, view, jumps(wrong))), `${wrong}`).toBe(false);
    }
  });
});

describe("the fork", () => {
  test("holds each answer against the same count, and stands on it at the next step", () => {
    const scene = sceneOf("remainders-5-fork");
    expect(proofOf("remainders-5-fork")).toMatchObject({
      key: 5,
      witness: { lands: [7, 3, 5], total: 13, rounds: 1 },
    });
    const start = cycle.start(scene);
    for (const answer of [13, 5, 1]) {
      const supposed = play(scene, start, [{ suppose: { answer } }]);
      expect(supposed).toEqual({ jumps: [7, 4, 2], supposed: answer });
    }
    expect(play(scene, start, jumps([7, 4, 2]))).toEqual({ jumps: [7, 4, 2], supposed: null });
  });
});

describe("the tasks of Сам", () => {
  test.each([
    ["puppet-theatre-benches", 1, { by: 5 }, 5 + 6 + 4, 7],
    ["chairs-after-the-concert", 6, { by: 4 }, 46 * 54, 7],
    ["glass-tiles-for-a-wall", 10, { by: 8 }, 25 * 38 * 52, 11],
  ] as const)("%s leaves what the numbers themselves do", (name, key, jump, all, places) => {
    expect(all % places).toBe(key);
    const task = `remainders-cycle-${name}`;
    expect(proofOf(task)).toMatchObject({ key });
    const scene = sceneOf(task);
    expect(idsOf(task)).toHaveLength(places);
    expect(cycle.play(scene, cycle.start(scene), { jump }, at)).toMatchObject({ ok: false });
  });

  test("the weather station's ship comes on the weekday of the dates themselves", () => {
    const [from, to] = [Date.UTC(2024, 1, 20), Date.UTC(2024, 6, 5)];
    expect((to - from) / 86_400_000).toBe(136);
    expect([new Date(from).getUTCDay(), new Date(to).getUTCDay()]).toEqual([2, 5]);
    const task = "remainders-cycle-weather-station-in-the-ice";
    expect(proofOf(task)).toMatchObject({ key: ["fri"], witness: { from: "tue", by: 136 } });
  });
});
