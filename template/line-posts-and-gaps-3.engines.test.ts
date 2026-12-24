// Grade 3's lesson of posts and gaps on line, in the engines, as the platform's host plays it, on an
// iPad's panel and on a phone's: its stages laid by view, every part a step taps, expects or hints
// reported where the step shows it and none it hides, each a target; the row of trees that stands
// still through the key, its gaps edge to edge for the hops; the fork's options as cuts supposed on
// the log its answer saws, which tells no number; and the riddle's guess. The program puts the
// steps' marks. A file apart from the other scenarios of line, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const scene = (name: string) => vectorScene("line", `posts-and-gaps-3-${name}`);
const [riddle, key, fork, answer, box] = ["riddle", "key", "fork", "fork-answer", "box"].map(scene);

const suppose = (cuts: number): Move => ({ suppose: { cuts } });
/** The fork's options in the lesson's order, each with the rings and the lines it leaves. */
const tries = [
  { cuts: 6, rings: 1, lines: 1 },
  { cuts: 8, rings: 1, lines: 0 },
  { cuts: 7, rings: 0, lines: 0 },
];
const sawn: Move[] = [1, 2, 3, 4, 5, 6, 7].map((at) => ({ cut: { at } }));
const cards = (...numbers: number[]) => numbers.map((n) => `box-n${n}`);
const gaps = (places: number) => Array.from({ length: places - 1 }, (_, i) => `${i + 1}-${i + 2}`);
const keyCards = cards(4, 9, 11, 12, 90, 99, 108);
const forkCards = cards(4, 21, 24, 28, 32);
const boxCards = cards(8, 40, 48, 56);

/** The lesson's steps: what the view lays, the parts the step names, those it hides and its hint. */
const steps: readonly {
  readonly scene: string;
  readonly moves?: readonly Move[];
  readonly names: readonly string[];
  readonly hides?: readonly string[];
  readonly hint: string;
}[] = [
  { scene: "riddle", names: boxCards, hint: "2-3" },
  { scene: "key", names: gaps(12), hides: keyCards, hint: "1-2" },
  { scene: "key", names: [...gaps(12), ...keyCards], hint: "4-5" },
  { scene: "key", names: [...gaps(12), ...keyCards], hint: "11-12" },
  { scene: "key", names: [...gaps(12), ...keyCards], hint: "11-12" },
  { scene: "fork", names: ["1"], hides: forkCards, hint: "1" },
  { scene: "answer", moves: sawn, names: forkCards, hint: "1" },
  { scene: "box", names: gaps(10), hides: boxCards, hint: "2-3" },
  { scene: "box", names: [...gaps(10), ...boxCards], hint: "4-5" },
];
const KEY = 1;
const FORK = 5;
const segment = {
  scenes: { riddle, key, fork, answer, box },
  steps: steps.map(({ scene, moves = [], hides }) => ({
    scene,
    moves,
    ...(hides === undefined ? {} : { hidden: ["box"] }),
    ...(scene === "fork"
      ? { fork: tries.map(({ cuts }, option) => ({ option, move: suppose(cuts) })) }
      : {}),
  })),
};

describe.each(engines())("grade 3's lesson of posts and gaps on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("line", engine);

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    let trees: (Placed | undefined)[] | undefined;
    for (const [step, { scene, names, hides = [], hint: shown }] of steps.entries()) {
      if (step > 0) await view({ step });
      const laid = await parts(tab());
      for (const id of names) {
        const part = laid.get(id);
        expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      for (const id of [...hides, ...(hides.length > 0 ? ["box"] : [])]) {
        expect(laid.has(id), `${step} ${id}`).toBe(false);
      }
      if (scene === "key") {
        const now = gaps(12).map((id) => laid.get(id));
        trees ??= now;
        expect(now, `${step}, from step ${KEY}`).toEqual(trees);
      }
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      expect(await hint([shown], version, step + 1)).toEqual({ outcome: "done", version });
      // A hint on a gap of a row is the hop over it.
      if (shown.includes("-")) expect(await drawn("path.mark-outline.highlight")).toBe(1);
    }
  });

  test(
    "lays the cuts the fork's options suppose, then the log sawn, with no number",
    slow,
    async () => {
      await open({ mode: "child", language: "ru", segment });
      await frameWidth(tab(), "298px");
      await view({ step: FORK });
      expect(await drawn("line.saw-line.supposed")).toBe(0);
      const log = read(fork);
      for (const [option, { cuts, rings, lines }] of tries.entries()) {
        await view({ step: FORK, option });
        expect(await drawn("line.saw-line.supposed"), String(option)).toBe(cuts);
        expect(await drawn("line.saw-line:not(.supposed)"), String(option)).toBe(lines);
        expect(await drawn("path.break"), String(option)).toBe(rings);
        expect((await states()).at(-1)?.params).toMatchObject({
          state: statesOf(line, log, [suppose(cuts)])[0],
        });
      }
      await view({ step: FORK + 1 });
      expect(await drawn("path.bark")).toBe(8);
      expect(await drawn("text.label")).toBe(0);
      expect((await states()).at(-1)?.params).toMatchObject({
        state: { posts: [], cuts: [1, 2, 3, 4, 5, 6, 7] },
      });
    },
  );

  test(
    "keeps the riddle's guess and lays the tasks solved alone, nothing to tap",
    slow,
    async () => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      await tapOn("box-n56");
      expect((await states()).at(-1)?.params).toMatchObject({
        state: { posts: [], chosen: "n56" },
        event: { by: "learner", move: { choose: "n56" } },
      });
      for (const [name, asked] of [
        ["cacti-gap", "brace-1-2"],
        ["stairs-to-floor-eight", "brace-1-8"],
        ["tulip-row", "brace-6-12"],
        ["round-lake", "brace-9-4"],
      ] as const) {
        await open({ scene: scene(name), mode: "child" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const laid = await parts(tab());
        expect(laid.has(asked), name).toBe(true);
        expect(laid.has("box"), name).toBe(false);
        expect(await drawn("text.label"), name).toBe(0);
      }
    },
  );
});
