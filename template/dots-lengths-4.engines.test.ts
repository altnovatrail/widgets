// The fourth year's lesson of lengths on the panel of dots, in the engines, as the platform's host
// plays it, on an iPad's panel and on a phone's: every part a step taps or hints reported where the
// step shows it and none it hides; a strip's sides said by the short ones by taps, a side the strip
// has not and a number with no side before it refused in words, a wrong number put right; the
// numbers on their sides to the end of the stage; the fork's options as the sides each counts; and
// the way round a part, written in it.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import type { Move } from "../kinds/dots/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `lengths-4-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key: vector("key"),
  key_round: vector("key-round"),
  key_short: vector("key-short"),
  key_side: vector("key-side"),
  key_square: vector("key-square"),
  fork: vector("fork"),
  box: vector("box"),
  box_square: vector("box-square"),
  mats: vector("six-mats-square-carpet"),
};

const numbered = (kind: string, ...numbers: readonly number[]) =>
  numbers.map((n) => `${kind}-${n}`);
const say = (side: string, shorts: number): Move => ({ measure: { side, shorts } });
const count = (...sides: string[]): Move => ({ suppose: { sides } });
const strip = ["side-1", "inner-1", "side-7", "side-8"];
const edge = numbered("side", 1, 2, 3, 4, 5, 6, 7, 8);

/** The fork's options in the lesson's order, by the sides each counts. */
const options = [["side-1", "side-7", "side-8"], edge, strip];
const threes = [say("side-1", 1), say("inner-1", 3), say("side-7", 1), say("side-8", 3)];
const twos = [say("side-1", 1), say("inner-1", 2), say("side-5", 1), say("side-6", 2)];
const ends = numbered("box", 1, 3);

/** The lesson's steps: what the view lays, the parts the step names, those it hides and its hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly moves?: readonly Move[];
  readonly names: readonly string[];
  readonly hidden?: readonly string[];
  readonly hint: readonly string[];
}[] = [
  { scene: "riddle", names: numbered("box", 28, 42, 56, 84), hint: ["inner-1"] },
  { scene: "key", names: [], hidden: ["box"], hint: numbered("side", 1, 2, 3) },
  {
    scene: "key",
    moves: [say("inner-1", 3)],
    names: numbered("box", 1, 2, 3, 4),
    hint: ["side-8"],
  },
  {
    scene: "key_round",
    moves: threes,
    names: numbered("box", 4, 6, 8, 12),
    hidden: ends,
    hint: ["part"],
  },
  {
    scene: "key_short",
    moves: threes,
    names: numbered("box", 7, 14, 28, 48),
    hidden: ends,
    hint: ["side-1"],
  },
  {
    scene: "key_side",
    moves: threes,
    names: numbered("box", 14, 21, 24, 28),
    hidden: ends,
    hint: ["side-4"],
  },
  {
    scene: "key_square",
    moves: threes,
    names: numbered("box", 42, 84, 168, 441),
    hidden: ends,
    hint: ["side-4"],
  },
  { scene: "fork", names: [], hidden: ["box"], hint: ["inner-1"] },
  {
    scene: "fork",
    moves: [count(...strip)],
    names: numbered("box", 24, 36, 48, 72),
    hint: ["inner-1"],
  },
  { scene: "box", names: numbered("box", 1, 2, 3), hint: numbered("side", 1, 2) },
  {
    scene: "box_square",
    moves: twos,
    names: numbered("box", 28, 42, 56, 84),
    hidden: numbered("box", 1, 2),
    hint: ["side-1"],
  },
  { scene: "mats", names: [], hint: ["part"] },
];
const [PICK, SIDES, SQUARE, FORK] = [1, 2, 6, 7];
const segment = {
  scenes,
  steps: steps.map(({ scene, moves = [], hidden }, step) => ({
    scene,
    moves,
    ...(hidden === undefined ? {} : { hidden }),
    ...(step === PICK
      ? { fork: [2, 3, 4].map((n, option) => ({ option, move: say("inner-1", n) })) }
      : {}),
    ...(step === FORK
      ? { fork: options.map((sides, option) => ({ option, move: count(...sides) })) }
      : {}),
  })),
};

describe.each(engines())("the lesson of a side in parts on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("dots", engine, "keys");

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts, its numbers as targets, on %s", slow, async (_, width) => {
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
      expect(await hint([...shown], version, step + 1)).toEqual({ outcome: "done", version });
    }
  });

  test(
    "says the strip's sides by taps on a phone, what is no side of it refused",
    slow,
    async () => {
      await open({ mode: "child", language: "ru", segment });
      await frameWidth(tab(), "298px");
      await view({ step: SIDES });
      const before = (await states()).length;
      await tapOn("box-1");
      expect(await words(".status")).toContain("Сначала нажми на сторону, потом на число.");
      await tapOn("side-3");
      expect(await words(".status")).toContain("Нажми на сторону закрашенной части.");
      expect(await states()).toHaveLength(before);
      await tapOn("side-1", "box-2", "side-1", "box-1", "side-7", "box-1", "side-8", "box-3");
      const sent = (await states()).slice(before).map((m) => m.params as { version: number });
      const key = sceneOf(dots, scenes.key);
      const viewed = { ...(dots.start(key) as object), measured: [null, 3, null, null] };
      const moves = [say("side-1", 2), say("side-1", 1), say("side-7", 1), say("side-8", 3)];
      const from = (sent[0]?.version as number) - 1;
      expect(sent).toEqual([...reports(dots, key, viewed, from, moves)]);
      // The last step lays the same numbers over a row of its own.
      await view({ step: SQUARE });
      expect(await drawn(".place-length.written-in")).toBe(4);
    },
  );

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
    expect(counted).toEqual([3, 8, 4, 4]);
  });

  test("writes the way round a mat within it, on two lines", slow, async () => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), "298px");
    await view({ step: steps.length - 1 });
    expect(await drawn("text.length")).toBe(2);
  });
});
