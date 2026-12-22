// Grade 2's lesson of posts and gaps on line, in the engines, as the platform's host plays it, on
// an iPad's panel and on a phone's: its stages laid by view, every part a step taps, saws, expects
// or hints reported where the step shows it and none it hides, each a target; the log the learner
// saws, whose stage keeps its height through every cut and refusal; and the fork's options as cuts
// supposed. The steps that wait on the program's marks lay the state of their views.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const scene = (name: string) => vectorScene("line", `posts-and-gaps-2-${name}`);
const [riddle, key, back, fork, answer] = ["riddle", "key", "key-back", "fork", "fork-answer"].map(
  scene,
);

const cut = (...places: number[]): Move[] => places.map((at) => ({ cut: { at } }));
const suppose = (cuts: number): Move => ({ suppose: { cuts } });
/** The fork's options in the lesson's order, each with the rings and the lines it leaves. */
const tries = [
  { cuts: 7, rings: 1, lines: 0 },
  { cuts: 6, rings: 0, lines: 0 },
  { cuts: 5, rings: 1, lines: 1 },
];
const places = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
const cards = (...numbers: number[]) => numbers.map((n) => `box-n${n}`);
const gaps = places(1, 10).map((n) => `${n}-${Number(n) + 1}`);
const keyCards = cards(7, 8, 11, 21, 24);
const forkCards = cards(6, 11, 20, 24, 28);
const riddleCards = cards(10, 16, 50, 55);

/** The lesson's steps: what the view lays, the parts the step names, and those it hides. */
const steps: readonly {
  readonly scene: string;
  readonly moves?: readonly Move[];
  readonly names: readonly string[];
  readonly hides?: readonly string[];
  readonly hint: string;
}[] = [
  { scene: "riddle", names: riddleCards, hint: "1-2" },
  { scene: "key", names: places(0, 8), hides: keyCards, hint: "1" },
  { scene: "key", moves: cut(1, 2, 3, 4, 5, 6, 7), names: keyCards, hint: "1" },
  { scene: "back", names: places(0, 8), hides: keyCards, hint: "1" },
  { scene: "fork", names: places(1, 6), hides: forkCards, hint: "1" },
  { scene: "answer", moves: cut(1, 2, 3, 4, 5, 6), names: forkCards, hint: "1" },
  { scene: "riddle", names: gaps, hides: riddleCards, hint: "1-2" },
  { scene: "riddle", names: [...gaps, ...riddleCards], hint: "1-2" },
];
const FORK = 4;
const segment = {
  scenes: { riddle, key, back, fork, answer },
  steps: steps.map(({ scene, moves = [], hides }) => ({
    scene,
    moves,
    ...(hides === undefined ? {} : { hidden: ["box"] }),
    ...(scene === "fork"
      ? { fork: tries.map(({ cuts }, option) => ({ option, move: suppose(cuts) })) }
      : {}),
  })),
};

describe.each(engines())("grade 2's lesson of posts and gaps on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words, undo } = scenarios("line", engine);

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    for (const [step, { names, hides = [], hint: shown }] of steps.entries()) {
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
      // No number stands on the panel to count the posts or the cuts by.
      expect(await drawn("text.label"), String(step)).toBe(0);
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      expect(await hint([shown], version, step + 1)).toEqual({ outcome: "done", version });
    }
  });

  test("saws the log at a tap, refuses its end, and moves nothing", slow, async () => {
    await open({ mode: "child", language: "ru", segment });
    await frameWidth(tab(), "298px");
    await view({ step: 1 });
    const stage = async () => {
      await quiet(tab());
      const frame = await widgetFrame(tab());
      const under = await frame.locator(".status").boundingBox();
      return [await frame.locator(".stage").boundingBox(), under?.y, under?.height];
    };
    const before = await stage();
    const laid = await parts(tab());
    expect(await drawn("path.bark")).toBe(1);
    expect(await drawn("line.saw-line")).toBe(7);

    await tapOn("8");
    expect(await words(".status")).toBe("Это конец бревна: отпиливать здесь нечего.");
    expect(await stage()).toEqual(before);
    const sawn = cut(3, 5);
    await tapOn("3", "5");
    const scene = read(key);
    expect((await states()).slice(-2).map((message) => message.params)).toMatchObject(
      reports(line, scene, line.start(scene), 0, sawn).map(({ state, event }) => ({
        state,
        event,
      })),
    );
    expect(await drawn("path.bark")).toBe(3);
    expect(await drawn("line.saw-line")).toBe(5);
    expect(await stage()).toEqual(before);
    for (const id of places(0, 8)) {
      expect((await parts(tab())).get(id), id).toEqual(laid.get(id));
    }
    await undo();
    expect((await states()).at(-1)?.params).toMatchObject({
      state: statesOf(line, scene, sawn)[0],
    });
  });

  test("lays each count of cuts the fork's options suppose", slow, async () => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), "298px");
    await view({ step: FORK });
    expect(await drawn("line.saw-line.supposed")).toBe(0);
    const row = read(fork);
    for (const [option, { cuts, rings, lines }] of tries.entries()) {
      await view({ step: FORK, option });
      expect(await drawn("line.saw-line.supposed"), String(option)).toBe(cuts);
      expect(await drawn("line.saw-line:not(.supposed)"), String(option)).toBe(lines);
      expect(await drawn("path.break"), String(option)).toBe(rings);
      expect(await drawn("path.bark"), String(option)).toBe(1);
      expect((await states()).at(-1)?.params).toMatchObject({
        state: statesOf(line, row, [suppose(cuts)])[0],
      });
    }
  });
});
