// Grade 2's lesson of ordering on line, in the engines, as the platform's host plays it, on an
// iPad's panel and on a phone's: its stages laid by view, every part a step taps, expects, holds
// wrong or hints reported where the step shows it and none it hides, each a target, and the fork's
// options as runs of places supposed. The steps wait on the program's marks, so the state they
// lay is the view's; the guess of the riddle is the learner's tap. A file apart from the other
// scenarios of line, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, parts, played, quiet } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const scene = (name: string) => vectorScene("line", `ordering-2-${name}`);
const [riddle, key, fork, box] = ["riddle", "key", "fork", "box"].map(scene);

const suppose = (from: number, to: number): Move => ({ suppose: { run: [from, to] } });
/** The fork's options in the lesson's order, each with the names its run takes in. */
const tries = [
  { move: suppose(6, 15), named: 1 },
  { move: suppose(6, 14), named: 0 },
  { move: suppose(5, 15), named: 2 },
];
const right = suppose(6, 14);
const places = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
const cards = (...names: string[]) => names.map((name) => `box-${name}`);
const keyCards = cards("six", "seven", "eight", "nine", "eleven");
const forkCards = cards("nine", "ten", "eleven", "fifteen");
const boxCards = cards("six", "twelve", "thirteen", "twentyfour");

/** The lesson's steps: what the view lays, the parts the step names, and those it hides. */
const steps: readonly {
  readonly scene: string;
  readonly moves?: readonly Move[];
  readonly names: readonly string[];
  readonly hides?: readonly string[];
  readonly hint: string;
}[] = [
  { scene: "riddle", names: boxCards, hint: "18" },
  { scene: "key", names: places(1, 15), hides: keyCards, hint: "1" },
  { scene: "key", names: places(1, 15), hides: keyCards, hint: "15" },
  { scene: "key", names: places(1, 15), hides: keyCards, hint: "3" },
  { scene: "key", names: [...places(3, 11), ...keyCards], hint: "4" },
  { scene: "fork", names: ["5", "15"], hides: forkCards, hint: "15" },
  { scene: "fork", moves: [right], names: forkCards, hint: "6" },
  { scene: "box", names: places(1, 18), hides: boxCards, hint: "1" },
  { scene: "box", names: [...places(6, 18), ...boxCards], hint: "6" },
];
const segment = {
  scenes: { riddle, key, fork, box },
  steps: steps.map(({ scene, moves = [], hides }) => ({
    scene,
    moves,
    ...(hides === undefined ? {} : { hidden: ["box"] }),
    ...(scene === "fork" && moves.length === 0
      ? { fork: tries.map(({ move }, option) => ({ option, move })) }
      : {}),
  })),
};

describe.each(engines())("grade 2's lesson of ordering on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("line", engine);

  test.each([
    ["an iPad's panel", "640px", 1],
    ["a phone's panel", "298px", 2],
  ])("lays every step's parts as targets on %s", slow, async (_, width, lines) => {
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
      const rows = new Set([...laid].flatMap(([id, p]) => (/^[0-9]+$/.test(id) ? [p.y] : [])));
      expect(rows.size, String(step)).toBe(lines);
      expect(await drawn("text.end-word"), String(step)).toBe(2);
      expect(await drawn("text.label"), String(step)).toBe(0);
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      expect(await hint([shown], version, step + 1)).toEqual({ outcome: "done", version });
      expect(await drawn("circle.mark.highlight"), String(step)).toBe(1);
    }
  });

  test("takes the guess, and rings each run the fork's options suppose", slow, async () => {
    await open({ mode: "child", language: "ru", segment });
    await frameWidth(tab(), "298px");
    await quiet(tab());
    expect(await words("text.end-word >> nth=0")).toBe("начало");
    expect(await words("text.end-word >> nth=1")).toBe("конец");
    await tapOn("box-twelve");
    const guess = read(riddle);
    expect((await states()).at(-1)?.params).toMatchObject({
      state: played(line, guess, line.start(guess), { choose: "twelve" }, at(0)),
      event: { by: "learner", move: { choose: "twelve" } },
    });

    await view({ step: 5 });
    expect(await drawn("path.supposed-run")).toBe(0);
    const row = read(fork);
    for (const [option, { move, named }] of tries.entries()) {
      await view({ step: 5, option });
      expect(await drawn("path.supposed-run"), String(option)).toBe(1);
      expect(await drawn("circle.break"), String(option)).toBe(named);
      expect((await states()).at(-1)?.params).toMatchObject({
        state: played(line, row, line.start(row), move, at(0)),
      });
    }
    // The count is asked with the right run kept.
    await view({ step: 6 });
    expect(await drawn("path.supposed-run")).toBe(1);
    expect(await drawn("circle.break")).toBe(0);
  });
});
