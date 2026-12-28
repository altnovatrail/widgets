// The fifth year's lesson of lengths on the panel of dots, in the engines, as the platform's host
// plays it, on an iPad's panel and on a phone's: every part a step taps, marks or hints a finger's
// size where the step shows it, the row gone where a step hides it, and the sheet in one place
// through the steps of the Key; the state each step waits for reached by taps in either order, and
// every state the lesson answers beside it; the lengths the Fork's options lay; and the panes of
// the first task in their two colours.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `lengths-5-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key_round: vector("key-round"),
  key_cut: vector("key-cut-down"),
  key_cuts: vector("key-cuts"),
  key_all: vector("key-all"),
  fork: vector("fork-no-length"),
  panes: vector("two-panes"),
  box: vector("box"),
};
const row = (...numbers: readonly number[]) => numbers.map((n) => `box-${n}`);
const apart = { apart: {} };
const suppose = (cut: number) => ({ suppose: { cut } });
const edges = [1, 2, 3].flatMap((cut) => [`cut-${cut}:1`, `cut-${cut}:2`]);
const sides = ["edge-top", "edge-right", "edge-bottom", "edge-left"];

const steps = [
  { scene: "riddle", names: [...row(20, 24, 28, 40), "cut-1"] },
  { scene: "key_round", names: [...row(21, 42, 48, 108), "sheet"] },
  { scene: "key_cut", names: [...row(9, 12, 21), "button-apart", "cut-1"] },
  { scene: "key_cuts", moves: [apart], names: [...edges, ...sides, "piece-1"], hidden: ["box"] },
  { scene: "key_cuts", moves: [apart], names: [...row(18, 27, 30, 36), "cut-3"] },
  { scene: "key_cuts", moves: [apart], names: ["cut-1"], hidden: ["box"] },
  { scene: "key_all", moves: [apart], names: [...row(60, 72, 102, 252), "sheet"] },
  { scene: "fork", names: ["cut-1", "cut-2"], fork: [suppose(20), suppose(10), suppose(40)] },
  { scene: "fork", moves: [apart, suppose(10)], names: ["piece-2"] },
  { scene: "panes", names: ["piece-1", "piece-2"] },
  { scene: "box", names: [...row(20, 24, 28, 40), "button-apart", "cut-1"] },
] as const;
const [KEY, CUT, LAST, FORK, PANES, BOX] = [1, 2, 6, 7, 9, 10];
const segment = {
  scenes,
  steps: steps.map((step) => ({
    scene: step.scene,
    moves: "moves" in step ? step.moves : [],
    ...("hidden" in step ? { hidden: step.hidden } : {}),
    ...("fork" in step ? { fork: step.fork.map((move, option) => ({ option, move })) } : {}),
  })),
};

/** Each step the widget takes: its taps, the state they reach, and whether it is the one waited for. */
const taken = [
  [CUT, ["button-apart", "box-9"], { apart: true, chosen: 9 }],
  [CUT, ["box-9", "button-apart"], { apart: true, chosen: 9 }],
  [CUT, ["box-9"], { apart: false, chosen: 9 }],
  [CUT, ["button-apart"], { apart: true, chosen: null }],
  [CUT, ["button-apart", "box-12"], { apart: true, chosen: 12 }],
  [CUT, ["box-21"], { apart: false, chosen: 21 }],
  [BOX, ["button-apart", "box-24", "box-28"], { apart: true, chosen: 28 }],
  [BOX, ["box-28", "button-apart"], { apart: true, chosen: 28 }],
  [BOX, ["box-28"], { apart: false, chosen: 28 }],
  [BOX, ["button-apart", "box-24"], { apart: true, chosen: 24 }],
  [BOX, ["box-40"], { apart: false, chosen: 40 }],
] as const;

test("the states the lesson waits for meet their scenes' goals, and no other number does", () => {
  const cut = sceneOf(dots, scenes.key_cut);
  const box = sceneOf(dots, scenes.box);
  const meets = (scene: typeof cut, chosen: number) =>
    [true, false].map((apart) => dots.meets(scene, { ...dots.start(scene), apart, chosen }));
  expect([9, 12, 21].map((n) => meets(cut, n))).toEqual([
    [true, true],
    [false, false],
    [false, false],
  ]);
  expect([20, 24, 28, 40].map((n) => meets(box, n)[0])).toEqual([false, false, true, false]);
});

describe.each(engines())("the lesson of what a cut adds on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("dots", engine);

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s, the sheet in one place", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    const places: unknown[] = [];
    for (const [step, shown] of steps.entries()) {
      if (step > 0) await view({ step });
      const laid = await parts(tab());
      for (const id of shown.names) {
        const part = laid.get(id);
        expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      if ("hidden" in shown) {
        expect([...laid.keys()].filter((id) => id.startsWith("box"))).toEqual([]);
      }
      if (step >= KEY && step <= LAST) {
        const { x, y, width: wide } = laid.get("sheet") ?? {};
        const round = (at = 0) => Math.round(at * 10) / 10;
        places.push({ x: round((x ?? 0) + (wide ?? 0) / 2), y: round(y) });
      }
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      const last = shown.names.at(-1) as string;
      expect(await hint([last], version, step + 1)).toEqual({ outcome: "done", version });
    }
    // Whole or apart, the sheet keeps its middle, and apart it stands where it stood.
    for (const place of places) expect(place).toMatchObject({ x: (places[0] as { x: number }).x });
    expect(new Set(places.slice(2).map((place) => JSON.stringify(place))).size).toBe(1);
  });

  test("takes the taps of its two steps on a phone, in either order", slow, async () => {
    for (const [step, taps, state] of taken) {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      await view({ step });
      await tapOn(...taps);
      const last = (await states()).at(-1)?.params;
      expect(last, `${step} ${taps}`).toMatchObject({ state });
    }
  });

  test("lays each of the Fork's lengths on both cuts, with what they add", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: FORK });
    expect(await drawn(".length")).toBe(0);
    const said: string[] = [];
    for (const option of [0, 1, 2]) {
      await view({ step: FORK, option });
      expect(await drawn(".cut-length.supposed")).toBe(2);
      said.push(String(await words(".sum-supposed")));
    }
    expect(said).toEqual(["4 × 20 = 80", "4 × 10 = 40", "4 × 40 = 160"]);
  });

  test("lays the two panes in their colours", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: PANES });
    expect(await drawn(".piece-colour.green")).toBe(1);
    expect(await drawn(".piece-colour.orange")).toBe(1);
  });
});
