// The third year's lesson of lengths on the panel of dots, in the engines, as the platform's host
// plays it, on an iPad's panel and on a phone's: every part a step taps, expects or hints reported
// where the step shows it and none it hides, each a target; the ladybird led round three squares
// joined by taps, a side inside refused by name and the walk short of the end undone; the fork's
// options as the sides each counts; and the riddle's square crossed out and measured with no move
// of the widget's. The steps that wait on the program's marks lay the state of their views.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import type { Move } from "../kinds/dots/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `lengths-3-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key: vector("key"),
  fork: vector("fork"),
  box: vector("box"),
};

const numbered = (kind: string, ...numbers: readonly number[]) =>
  numbers.map((n) => `${kind}-${n}`);
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const walk = (from: number, to: number): Move[] =>
  upTo(to)
    .slice(from - 1)
    .map((side) => ({ walk: side }));
const count = (...sides: string[]): Move => ({ suppose: { sides } });
const edge = numbered("side", ...upTo(6));

/** The fork's options in the lesson's order, by the sides each counts. */
const options = [["side-1", "side-5", "side-6"], [...edge, "inner-1"], edge];
const all = [...numbered("side", ...upTo(8)), ...numbered("inner", 1, 2)];

/** The lesson's steps: what the view lays, the parts the step names, those it hides and its hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly moves?: readonly Move[];
  readonly names: readonly string[];
  readonly hidden?: readonly string[];
  readonly hint: string;
}[] = [
  { scene: "riddle", names: numbered("box", 24, 36, 48), hint: "inner-3" },
  { scene: "key", names: all, hidden: ["box"], hint: "side-1" },
  { scene: "key", names: all, hidden: ["box"], hint: "side-1" },
  {
    scene: "key",
    moves: walk(1, 8),
    names: numbered("box", 6, 8, 12),
    hidden: numbered("box", 30, 40, 60),
    hint: "side-5",
  },
  { scene: "key", moves: walk(1, 8), names: numbered("box", 8, 30, 40, 60), hint: "side-1" },
  { scene: "fork", names: ["inner-1"], hidden: ["box"], hint: "inner-1" },
  {
    scene: "fork",
    moves: [count("side-1", "side-5", "side-6", "inner-1")],
    names: numbered("box", 11, 33, 44, 66),
    hint: "inner-1",
  },
  {
    scene: "box",
    names: [...numbered("side", ...upTo(8)), ...numbered("inner", 1, 2, 3, 4)],
    hidden: ["box"],
    hint: "side-1",
  },
  { scene: "box", names: numbered("box", 24, 36, 48), hint: "side-1" },
];
const WALK = 2;
const FORK = 5;
const segment = {
  scenes,
  steps: steps.map(({ scene, moves = [], hidden }, step) => ({
    scene,
    moves,
    ...(hidden === undefined ? {} : { hidden }),
    ...(step === FORK
      ? { fork: options.map((sides, option) => ({ option, move: count(...sides) })) }
      : {}),
  })),
};

describe.each(engines())("the lesson of joined figures on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words, undo } = scenarios(
    "dots",
    engine,
    "keys",
  );

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    for (const [step, { names, hidden = [], hint: shown }] of steps.entries()) {
      if (step > 0) await view({ step });
      const laid = await parts(tab());
      for (const id of names) {
        const part = laid.get(id);
        expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      for (const id of hidden) expect(laid.has(id), `${step} ${id}`).toBe(false);
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      expect(await hint([shown], version, step + 1)).toEqual({ outcome: "done", version });
    }
  });

  test("leads the ladybird round the edge by taps, a side inside refused", slow, async () => {
    await open({ mode: "child", language: "ru", segment });
    await frameWidth(tab(), "298px");
    await view({ step: WALK });
    const before = (await states()).length;
    const key = sceneOf(dots, scenes.key);
    await tapOn("side-1", "inner-1");
    expect(await words(".status")).toContain("Эта сторона ушла внутрь: на краю её нет.");
    expect((await states()).slice(before)).toHaveLength(1);
    await tapOn(...numbered("side", 2, 3));
    await undo();
    await tapOn(...numbered("side", 3, 4, 5, 6, 7, 8));
    const sent = (await states()).slice(before).map((m) => m.params as { version: number });
    const from = (sent[0]?.version as number) - 1;
    const third = dots.start(key) as Record<string, unknown>;
    expect(
      sent.filter((one) => !("rewind" in (one as unknown as { event: object }).event)),
    ).toEqual([
      ...reports(dots, key, dots.start(key), from, walk(1, 3)),
      ...reports(dots, key, { ...third, walked: [1, 2] }, from + 4, walk(3, 8)),
    ]);
  });

  test("lays each of the fork's options as the sides it counts", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: FORK });
    const counted: number[] = [];
    for (const option of options.keys()) {
      await view({ step: FORK, option });
      counted.push(await drawn(".side-counted"));
    }
    await view({ step: FORK + 1 });
    counted.push(await drawn(".side-counted"));
    expect(counted).toEqual([3, 7, 6, 4]);
  });

  test("takes no tap on the riddle's square in its last stage", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: 7 });
    await view({ step: 8 });
    const before = (await states()).length;
    await tapOn("inner-1", "side-1", "box-24");
    expect(await states()).toHaveLength(before);
  });
});
