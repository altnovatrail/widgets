// Grade 6's lessons of angles and of isosceles triangles on the panel of dots, in the engines, as the
// platform's host plays them, on an iPad's panel and on a phone's: the learner leads a side on,
// carries an angle, ticks two sides and writes a number on an angle, each by taps; and the options of
// the two Forks lay their angles in the one asked and tick their sides, gone at the step after.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", name);
const widths = [
  ["an iPad's panel", "640px"],
  ["a phone's panel", "288px"],
] as const;

/** Each lesson's Fork: what an option's mistake and its answer lay, and how many of it. */
const forks = [
  {
    fork: "angles-6-fork",
    options: [
      { suppose: { laid: { in: "BCD", degrees: [48, 163] } } },
      { suppose: { laid: { in: "BCD", degrees: [48, 67] } } },
    ],
    lays: ".angle-sector.supposed",
  },
  {
    fork: "isosceles-6-fork",
    options: [{ suppose: { equal: ["AB", "AC"] } }, { suppose: { equal: ["AB", "BC"] } }],
    lays: ".tick.own",
  },
] as const;

describe.each(engines())("grade 6's lessons of angles on dots in %s", (engine) => {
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
    const laid: number[] = [await drawn(lesson.lays)];
    for (const option of lesson.options.keys()) {
      await view({ step: 0, option });
      laid.push(await drawn(lesson.lays));
    }
    await view({ step: 1 });
    laid.push(await drawn(lesson.lays));
    expect(laid).toEqual([0, 2, 2, 0]);
  });

  test.each(widths)("plays each picture by the learner's taps on %s", slow, async (_, width) => {
    const played = [
      ["angles-6-key-led", ["seg:B-D"], ["prolong"]],
      ["isosceles-6-key-carry", ["angle:EAD", "angle:BEA"], ["carry"]],
      ["isosceles-6-key-sides", ["seg:A-B", "seg:B-E"], ["tick", "tick"]],
      ["angles-6-letters-filled", ["angle:BAC", "box-24"], ["fill"]],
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
      const laid = await parts(tab());
      for (const id of taps) expect(laid.get(id), `${name} ${id}`).toBeDefined();
    }
  });
});
