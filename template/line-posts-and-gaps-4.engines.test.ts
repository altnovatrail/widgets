// Grade 4's lesson of posts and gaps on line, in the engines, as the platform's host plays it, on an
// iPad's panel and on a phone's: its stages laid by view, every part a step taps or hints reported
// where the step shows it, each a target; the side of the road that stands still through the key, its
// gaps edge to edge for the hops, while the learner puts its trees by touch and takes one down; the
// fork's options as cuts supposed on one pole; and the tasks solved alone, one row drawn and nothing
// said of the others. The program puts the steps' marks. A file apart from the other scenarios of
// line, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { Move } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("line", `posts-and-gaps-4-${name}`);
const scenes = {
  riddle: scene("riddle"),
  key: scene("key"),
  key_side: scene("key-side"),
  key_all: scene("key-all"),
  fork: scene("fork"),
  fork_answer: scene("fork-answer"),
  box_side: scene("box-side"),
  box: scene("box"),
};
const suppose = (cuts: number): Move => ({ suppose: { cuts } });
const cards = (letter: string, ...numbers: number[]) => numbers.map((n) => `box-${letter}${n}`);
const gaps = (places: number) => Array.from({ length: places - 1 }, (_, i) => `${i + 1}-${i + 2}`);
const places = Array.from({ length: 10 }, (_, i) => String(i + 1));

/** The lesson's steps: what the view lays, the parts the step names, those it hides and its hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly moves?: readonly Move[];
  readonly names: readonly string[];
  readonly hidden?: readonly string[];
  readonly hint?: string;
}[] = [
  { scene: "riddle", names: cards("n", 10, 20, 22, 24), hint: "1-2" },
  { scene: "key", names: gaps(10), hint: "1-2" },
  { scene: "key", names: places, hint: "2" },
  { scene: "key_side", names: [...gaps(10), ...cards("n", 7, 8, 9)], hint: "1" },
  { scene: "key_all", names: [...gaps(10), ...cards("a", 8, 14, 15, 16, 18)] },
  { scene: "fork", names: [], hidden: ["box"] },
  { scene: "fork_answer", moves: [suppose(7)], names: cards("n", 7, 35, 39, 40) },
  { scene: "box_side", names: cards("s", 5, 10, 12), hint: "1-2" },
  { scene: "box", names: cards("n", 10, 20, 22, 24) },
];
const TREES = 2;
const FORK = 5;
const segment = {
  scenes,
  steps: steps.map(({ scene, moves = [], hidden }) => ({
    scene,
    moves,
    ...(hidden === undefined ? {} : { hidden }),
    ...(scene === "fork"
      ? { fork: [7, 8].map((cuts, option) => ({ option, move: suppose(cuts) })) }
      : {}),
  })),
};

describe.each(engines())("grade 4's lesson of posts and gaps on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  const state = async () => ((await states()).at(-1)?.params as { state?: unknown })?.state;

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    let road: (Placed | undefined)[] | undefined;
    for (const [step, { scene, names, hidden = [], hint: shown }] of steps.entries()) {
      if (step > 0) await view({ step });
      const laid = await parts(tab());
      for (const id of names) {
        const part = laid.get(id);
        expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      for (const id of hidden) expect(laid.has(id), `${step} ${id}`).toBe(false);
      if (scene.startsWith("key")) {
        const now = [...gaps(10), ...places].map((id) => laid.get(id));
        road ??= now;
        expect(now, String(step)).toEqual(road);
      }
      if (shown === undefined) continue;
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      expect(await hint([shown], version, step + 1)).toEqual({ outcome: "done", version });
    }
  });

  test("lets the learner put the side's trees by touch, and take one down", slow, async () => {
    await open({ mode: "child", language: "ru", segment });
    await frameWidth(tab(), "298px");
    await view({ step: TREES });
    await learnerMoves(true);
    for (const place of places.slice(1, 9)) await tapOn(place);
    expect(await state()).toEqual({ posts: [1, 2, 3, 4, 5, 6, 7, 8, 9] });
    await tapOn("9");
    expect(await state()).toEqual({ posts: [1, 2, 3, 4, 5, 6, 7, 8] });
  });

  test("lays the cuts the fork's options suppose on one pole", slow, async () => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), "298px");
    for (const [option, [cuts, rings]] of (
      [
        [7, 0],
        [8, 1],
      ] as const
    ).entries()) {
      await view({ step: FORK, option });
      expect(await drawn("line.saw-line.supposed"), String(option)).toBe(cuts);
      expect(await drawn("path.break"), String(option)).toBe(rings);
    }
    await view({ step: FORK + 1 });
    expect(await drawn("line.saw-line.supposed")).toBe(7);
    expect(await drawn("path.break")).toBe(0);
  });

  test("lays one row of a task solved alone, with no counter", slow, async () => {
    for (const name of ["baskets", "lighthouse", "white-posts", "sawmill"]) {
      await open({ scene: scene(name), mode: "child" });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      expect((await parts(tab())).has("box"), name).toBe(false);
      expect(await tab().frameLocator("#widget iframe").locator(".counter").count(), name).toBe(0);
    }
  });
});
