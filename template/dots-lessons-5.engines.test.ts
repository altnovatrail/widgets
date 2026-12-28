// Grade 5's lessons of lengths, of area and of paths on the panel of dots, in the engines, as the
// platform's host plays them, on an iPad's panel and on a phone's: every part a step marks or hints
// is reported where the step shows it, each a finger's size, and its picture stays in one place
// through the steps of one scene; the learner pulls the sheet apart, draws the height, slides the
// top and joins the points by taps; and the options of the three Forks lay their cuts, their
// rectangle and their lines, gone at the step after.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", name);
const box = (...numbers: readonly number[]) => numbers.map((number) => `box-${number}`);
const widths = [
  ["an iPad's panel", "640px"],
  ["a phone's panel", "298px"],
] as const;

/** Each lesson: its Key and its Fork, the parts a step marks on them, the Fork's options and what they lay. */
const lessons = [
  {
    name: "lengths",
    key: "lengths-5-key",
    marked: ["sheet", "button-apart", "cut-1", "cut-2", "cut-3", ...box(42, 72, 102, 114)],
    fork: "lengths-5-fork",
    asked: ["cut-1", "cut-2", ...box(10, 20)],
    options: [{ suppose: { cut: 20 } }, { suppose: { cut: 10 } }],
    lays: ".sum-supposed",
    each: [1, 1],
  },
  {
    name: "area",
    key: "area-5-key",
    marked: ["triangle-1", "button-height", "top:0", "top:10", ...box(24, 30, 36, 60)],
    fork: "area-5-fork",
    asked: ["triangle-1", "triangle-2", ...box(42, 84)],
    options: [{ suppose: { area: "rectangle" } }, { slide: 4 }],
    lays: ".plane.supposed",
    each: [2, 0],
  },
  {
    name: "paths",
    key: "paths-5-key",
    marked: ["point:A", "point:C", "point:E", ...box(5, 7, 14)],
    fork: "paths-5-fork",
    asked: ["point:A", "point:G"],
    options: [
      {
        suppose: {
          links: [
            ["A", "B"],
            ["C", "D"],
          ],
        },
      },
      {
        suppose: {
          links: [
            ["A", "B"],
            ["B", "C"],
            ["C", "D"],
          ],
        },
      },
    ],
    lays: ".link.supposed",
    each: [2, 3],
  },
] as const;

describe.each(engines())("grade 5's lessons on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("dots", engine);

  describe.each(lessons)("the lesson of $name", (lesson) => {
    const segment = {
      scenes: { key: vector(lesson.key), fork: vector(lesson.fork) },
      steps: [
        { scene: "key", moves: [] },
        { scene: "key", moves: [], hidden: ["box"] },
        {
          scene: "fork",
          moves: [],
          fork: lesson.options.map((move, option) => ({ option, move })),
        },
        { scene: "fork", moves: [] },
      ],
    };

    test.each(widths)(
      "lays every part a step marks as a target on %s, in one place",
      slow,
      async (_, width) => {
        await open({ mode: "child", segment });
        await frameWidth(tab(), width);
        await quiet(tab());
        const picture = lesson.marked[0];
        const places: unknown[] = [];
        for (const [step, names] of [lesson.marked, lesson.marked, lesson.asked].entries()) {
          if (step > 0) await view({ step });
          const laid = await parts(tab());
          for (const id of names) {
            const part = laid.get(id);
            if (step === 1 && id.startsWith("box-")) {
              expect(part, `${step} ${id}`).toBeUndefined();
              continue;
            }
            expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
            expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
          }
          if (step < 2) {
            const { x, y } = laid.get(picture) ?? {};
            places.push({ x, y });
          }
          const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
          expect(await hint([names[0]], version, step + 1)).toEqual({ outcome: "done", version });
        }
        expect(places[1]).toEqual(places[0]);
      },
    );

    test("lays what each option of the Fork stands for, gone at the step after", slow, async () => {
      await open({ mode: "child", segment });
      await view({ step: 2 });
      const laid: number[] = [await drawn(lesson.lays)];
      for (const option of lesson.options.keys()) {
        await view({ step: 2, option });
        laid.push(await drawn(lesson.lays));
      }
      await view({ step: 3 });
      laid.push(await drawn(lesson.lays));
      expect(laid).toEqual([0, ...lesson.each, 0]);
    });
  });

  test.each(widths)("plays each picture by the learner's taps on %s", slow, async (_, width) => {
    const played = [
      ["lengths-5-key", ["button-apart", "button-apart"], ["apart", "apart"]],
      ["area-5-key", ["button-height", "top:10", "top:0"], ["height", "slide", "slide"]],
      ["paths-5-key", ["point:A", "point:C", "point:A", "point:E"], ["link", "link"]],
    ] as const;
    for (const [name, taps, moves] of played) {
      await open({ scene: vector(name), mode: "child" });
      await frameWidth(tab(), width);
      await quiet(tab());
      const before = (await states()).length;
      await tapOn(...taps);
      const made = (await states()).slice(before).map((sent) => JSON.stringify(sent.params));
      expect(made.length, name).toBe(moves.length);
      for (const [i, move] of moves.entries()) expect(made[i], name).toContain(`"${move}"`);
    }
  });
});
