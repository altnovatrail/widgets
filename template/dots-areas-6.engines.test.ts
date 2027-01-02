// Grade 6's lessons of areas on the panel of dots, in the engines, as the platform's host plays them,
// on an iPad's panel and on a phone's: the learner slides a triangle's tip, joins two points by a
// line and passes an area on, each by taps; and the options of the two Forks tint the areas they add
// and take away, gone at the step after.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", name);
const widths = [
  ["an iPad's panel", "640px"],
  ["a phone's panel", "288px"],
] as const;

/** Each lesson's Fork: what an option's mistake and its answer lay, and how many areas each tints. */
const forks = [
  {
    fork: "area-6-fork",
    options: [
      { suppose: { areas: { add: ["ACD"] } } },
      { suppose: { areas: { add: ["ACD"], less: ["COD"] } } },
    ],
    tints: [1, 1],
    bares: [0, 1],
  },
  {
    fork: "area-ratios-6-fork",
    options: [
      { suppose: { areas: { add: ["ABE"] } } },
      { suppose: { areas: { add: ["ACD", "ABE"] } } },
    ],
    tints: [1, 2],
    bares: [0, 0],
  },
] as const;

describe.each(engines())("grade 6's lessons of areas on dots in %s", (engine) => {
  const { tab, open, states, view, drawn, tapOn } = scenarios("dots", engine);

  test.each(forks)("lays what each option of $fork stands for", slow, async (lesson) => {
    const steps = [
      {
        scene: "fork",
        moves: [],
        fork: lesson.options.map((move, option) => ({ option, move })),
      },
      { scene: "fork", moves: [] },
    ];
    await open({ mode: "child", segment: { scenes: { fork: vector(lesson.fork) }, steps } });
    const laid = async () => [
      await drawn(".angle-sector.supposed"),
      await drawn(".area-less"),
      await drawn(".sum-supposed"),
    ];
    expect(await laid()).toEqual([0, 0, 0]);
    for (const option of lesson.options.keys()) {
      await view({ step: 0, option });
      expect(await laid()).toEqual([lesson.tints[option], lesson.bares[option], 1]);
    }
    await view({ step: 1 });
    expect(await laid()).toEqual([0, 0, 0]);
  });

  test.each(widths)("plays each picture by the learner's taps on %s", slow, async (_, width) => {
    const played = [
      ["area-6-riddle", ["top:20", "box-12"], ["top", "chosen"]],
      ["area-6-key-parallel", ["point:C", "point:F"], ["links"]],
      ["area-6-key-slide", ["top:7"], ["top"]],
      ["area-ratios-6-key-pass", ["area:BDE", "area:ABE", "area:ABE", "area:ACD"], ["passed"]],
      ["area-ratios-6-key-line", ["point:C", "point:E"], ["links"]],
      ["area-ratios-6-fork-line", ["point:B", "point:E"], ["links"]],
    ] as const;
    for (const [name, taps, changes] of played) {
      await open({ scene: vector(name), mode: "child" });
      await frameWidth(tab(), width);
      await quiet(tab());
      const before = (await states()).length;
      await tapOn(...taps);
      const made = (await states()).slice(before).map((sent) => JSON.stringify(sent.params));
      expect(made.length, name).toBe(changes.length);
      for (const [i, change] of changes.entries()) expect(made[i], name).toContain(`"${change}"`);
      const laid = await parts(tab());
      for (const id of taps) expect(laid.get(id), `${name} ${id}`).toBeDefined();
    }
  });
});
