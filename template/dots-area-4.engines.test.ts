// Grade 4's lesson of the whole without its middle on the panel of dots, in the engines, as the
// platform's host plays it, on an iPad's panel and on a phone's: every part a step marks or hints
// is reported where the step shows it, each a finger's size, the two ends of the path among them;
// the bed stays where it was on every step of the Key; the fork's options lay their outer
// rectangles, gone at the step after; and the tasks of a child's own show no undo.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import type { Move } from "../kinds/dots/kind.ts";
import { parts as partsOf } from "../kinds/dots/parts.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `area-4-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key_side: vector("key-side"),
  key_width: vector("key-width"),
  key_whole: vector("key-whole"),
  key_inside: vector("key-inside"),
  key_path: vector("key"),
  fork: vector("fork"),
};
const box = (...numbers: readonly number[]) => numbers.map((number) => `box-${number}`);
const ends = ["path-left", "path-right"];

/** The lesson's steps on dots: the scene, the parts the step marks, those it hides and its hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly names: readonly string[];
  readonly hidden?: readonly string[];
  readonly hint: readonly string[];
}[] = [
  { scene: "riddle", names: box(12, 23, 35, 47), hint: ["inside-1"] },
  {
    scene: "key_side",
    names: [...ends, "path-top", "path-bottom", "inside-1"],
    hidden: ["box"],
    hint: ["inside-1"],
  },
  { scene: "key_side", names: [...ends, ...box(7, 8, 9, 11)], hint: ["path-right", "path-left"] },
  { scene: "key_width", names: [...ends, ...box(5, 6, 7)], hint: ["path-bottom", "path-top"] },
  { scene: "key_whole", names: [...ends, ...box(30, 54, 63)], hint: ["path-bottom"] },
  { scene: "key_inside", names: [...ends, ...box(22, 28, 35)], hint: ["inside-1"] },
  { scene: "key_path", names: [...ends, ...box(12, 22, 26, 82)], hint: ["inside-1"] },
  { scene: "fork", names: [], hidden: ["box"], hint: ["inside-1"] },
  { scene: "fork", names: box(10, 18, 22, 40), hint: ["inside-1"] },
  { scene: "riddle", names: box(12, 23, 35, 47), hint: ["inside-1"] },
];
const KEY = [1, 2, 3, 4, 5, 6];
const FORK = 7;
const reckoned = (across: number, down: number): Move => ({ suppose: { outer: [across, down] } });
const options = [reckoned(7, 4), reckoned(8, 5), reckoned(6, 3)];
const segment = {
  scenes,
  steps: steps.map(({ scene, hidden }, step) => ({
    scene,
    moves: [],
    ...(hidden === undefined ? {} : { hidden }),
    ...(step === FORK ? { fork: options.map((move, option) => ({ option, move })) } : {}),
  })),
};

describe.each(engines())("grade 4's lesson of area on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn } = scenarios("dots", engine);

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s, the bed in one place", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    const beds: unknown[] = [];
    for (const [step, { names, hidden = [], hint: shown }] of steps.entries()) {
      if (step > 0) await view({ step });
      const laid = await parts(tab());
      for (const id of names) {
        const part = laid.get(id);
        expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      for (const id of hidden) expect(laid.has(id), `${step} ${id}`).toBe(false);
      if (KEY.includes(step)) {
        const { x, y, width, height } = laid.get("inside-1") ?? {};
        beds.push({ x, y, width, height });
      }
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      expect(await hint([...shown], version, step + 1)).toEqual({ outcome: "done", version });
    }
    expect(beds).toEqual(KEY.map(() => beds[0]));
  });

  test("lays each option's outer rectangle, gone at the step after", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: FORK });
    const laid: number[] = [await drawn(".outer")];
    for (const option of options.keys()) {
      await view({ step: FORK, option });
      laid.push(await drawn(".outer"));
    }
    await view({ step: FORK + 1 });
    laid.push(await drawn(".outer"));
    expect(laid).toEqual([0, 1, 1, 1, 0]);
  });

  test("lays the child's own tasks on a phone's panel with no undo over them", slow, async () => {
    for (const name of [
      "green-wall-one-window",
      "stage-gap-for-band",
      "quilt-white-border",
      "side-of-stone-steps",
    ]) {
      const scene = vector(name);
      await open({ scene, mode: "child", learner_moves: false });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const given = sceneOf(dots, scene);
      expect([...(await parts(tab())).keys()], name).toEqual(partsOf(given).map(({ id }) => id));
      const undo = (await widgetFrame(tab())).locator(".bar button.undo").first();
      expect(await undo.isVisible(), name).toBe(false);
    }
  });
});
