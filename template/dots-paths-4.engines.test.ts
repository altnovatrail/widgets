// Grade 4's lesson of the figure in one stroke on the panel of dots, in the engines, as the
// platform's host plays it, on an iPad's panel and on a phone's: every point a step rings or hints
// is a finger's size; the undo and the reset are in sight on the steps that draw alone, and the
// figure stands still as they come and go; a point ringed by a hint takes the pencil all the same;
// a stroke stuck is mended by the reset, and the figure drawn whole is one state from either end;
// the fork's options lay their strokes, gone at the step after; and the tasks of a child's own show
// no undo.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import type { Move } from "../kinds/dots/kind.ts";
import { parts as partsOf } from "../kinds/dots/parts.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `paths-4-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key: vector("key"),
  fork: vector("fork"),
  fork_look: vector("fork-look"),
  box: vector("box"),
};
const points = (names: string) => [...names].map((name) => `point:${name}`);
const draws = (names: string): Move[] => [...names].map((draw) => ({ draw }));
const option = (names: string): Move => ({ suppose: { stroke: [...names] } });

/** The lesson's steps on dots: the scene, whose the moves are, the parts marked and the hint's. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly learner?: true;
  readonly names: readonly string[];
  readonly hint: readonly string[];
  readonly moves?: readonly Move[];
  readonly options?: readonly Move[];
}[] = [
  {
    scene: "riddle",
    learner: true,
    names: [1, 2, 3, 4].map((n) => `box-${n}`),
    hint: points("C"),
  },
  { scene: "key", names: points("A"), hint: points("A") },
  { scene: "key", names: points("ABCDEF"), hint: points("C") },
  { scene: "key", names: points("BE"), hint: points("B") },
  { scene: "key", learner: true, names: points("ABCDEF"), hint: points("E") },
  { scene: "key", names: points("BE"), hint: points("BE"), moves: draws("BAFEDCBE") },
  {
    scene: "fork",
    names: points("BE"),
    hint: points("BE"),
    options: [option("ABCDEFA"), option("AFEBCDE")],
  },
  { scene: "fork_look", names: points("A"), hint: points("A"), options: [option("ABCDAC")] },
  { scene: "box", names: points("ABCDE"), hint: points("C") },
  { scene: "box", learner: true, names: points("ABCDE"), hint: points("A") },
];
const [DRAW, FORK, LOOK] = [4, 6, 7];
const segment = {
  scenes,
  steps: steps.map(({ scene, moves = [], options }) => ({
    scene,
    moves,
    ...(options && { fork: options.map((move, option) => ({ option, move })) }),
  })),
};

describe.each(engines())("grade 4's lesson of one stroke on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, undo, reset, learnerMoves } = scenarios(
    "dots",
    engine,
  );
  const inSight = async () =>
    (await widgetFrame(tab())).locator(".bar button.undo").first().isVisible();
  const last = async () =>
    (await states()).at(-1)?.params as { state: unknown; version: number } | undefined;

  test.each([
    ["an iPad's panel", "630px"],
    ["a phone's panel", "298px"],
  ])(
    "lays every step's points as targets on %s, still while the undo comes and goes",
    slow,
    async (_, width) => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), width);
      await quiet(tab());
      const figures = new Map<string, unknown>();
      for (const [step, { scene, learner = false, names, hint: shown }] of steps.entries()) {
        await learnerMoves(learner);
        if (step > 0) await view({ step });
        const laid = await parts(tab());
        for (const id of [...names, ...shown]) {
          expect(laid.get(id)?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
          expect(laid.get(id)?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        }
        expect(await inSight(), `${step}`).toBe(learner && scene !== "riddle");
        const boxes = [...laid].map(([id, { x, y, width, height }]) => [id, x, y, width, height]);
        if (!figures.has(scene)) figures.set(scene, boxes);
        expect(boxes, `${step}`).toEqual(figures.get(scene));
        const version = (await last())?.version ?? 0;
        expect(await hint([...shown], version, step + 1)).toEqual({ outcome: "done", version });
      }
    },
  );

  test("takes the pencil on a point ringed, and mends a stroke that is stuck", slow, async () => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), "298px");
    await learnerMoves(true);
    await view({ step: DRAW });
    const { version } = (await last()) ?? { version: 0 };
    expect(await hint(points("BE"), version, 1)).toEqual({ outcome: "done", version });
    await tapOn(...points("B"));
    expect((await last())?.state).toEqual({ drawn: [], pencil: "B" });
    await undo();
    await tapOn(...points("AFEBCDE"));
    expect((await last())?.state).toMatchObject({ pencil: "E" });
    await reset();
    expect((await last())?.state).toEqual({ drawn: [], pencil: null });
    const whole: unknown[] = [];
    for (const way of ["BAFEDCBE", "EBCDEFAB"]) {
      await tapOn(...points(way));
      whole.push((await last())?.state);
      await reset();
    }
    expect(whole[0]).toMatchObject({ pencil: null });
    expect(whole[1]).toEqual(whole[0]);
  });

  test("lays each option's stroke, gone at the step after", slow, async () => {
    await open({ mode: "child", segment });
    const laid: number[] = [];
    for (const [step, option] of [
      [FORK, undefined],
      [FORK, 0],
      [FORK, 1],
      [LOOK, undefined],
      [LOOK, 0],
      [LOOK + 1, undefined],
    ] as const) {
      await view(option === undefined ? { step } : { step, option });
      laid.push(await drawn("circle.order.supposed"));
    }
    expect(laid).toEqual([0, 6, 6, 0, 5, 0]);
  });

  test("lays the child's own tasks on a phone's panel with no undo over them", slow, async () => {
    for (const name of [
      "red-beads-on-straws",
      "long-row-of-dominoes",
      "one-more-bridge",
      "wheel-of-wool",
    ]) {
      const scene = vector(name);
      await open({ scene, mode: "child", learner_moves: false });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const given = sceneOf(dots, scene);
      expect([...(await parts(tab())).keys()], name).toEqual(partsOf(given).map(({ id }) => id));
      expect(await inSight(), name).toBe(false);
    }
  });
});
