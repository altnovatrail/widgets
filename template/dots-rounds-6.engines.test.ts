// Grade 6's lessons of half circles on the panel of dots, in the engines, as the platform's host
// plays them, on an iPad's panel and on a phone's: the learner moves a bulge into a hollow, is told
// why one of another radius does not go, writes lengths in π and moves the points of a line, each
// by taps; and the options of the two Forks lay what they count, gone at the step after.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", name);
const widths = [
  ["an iPad's panel", "640px"],
  ["a phone's panel", "288px"],
] as const;

/** Each lesson's Fork: what an option's mistake and its answer lay. */
const forks = [
  {
    fork: "circles-6-fork",
    options: [
      { suppose: { counted: { bulges: [1], hollows: [1, 2] } } },
      { suppose: { counted: { bulges: [1, 2], hollows: [1, 2] } } },
    ],
    look: ".half-joined",
    laid: [1, 2],
  },
  {
    fork: "wheels-6-fork",
    options: [
      { suppose: { taken: { above: ["8"], below: ["3", "5"] } } },
      { suppose: { taken: { above: ["4"], below: ["3/2", "5/2"] } } },
    ],
    look: ".written",
    laid: [3, 3],
  },
] as const;

describe.each(engines())("grade 6's lessons of half circles on dots in %s", (engine) => {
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
    const laid = async () => [await drawn(lesson.look), await drawn(".sum-supposed")];
    expect(await laid()).toEqual([0, 0]);
    for (const option of lesson.options.keys()) {
      await view({ step: 0, option });
      expect(await laid()).toEqual([lesson.laid[option], 1]);
    }
    await view({ step: 1 });
    expect(await laid()).toEqual([0, 0]);
  });

  test.each(widths)("plays each picture by the learner's taps on %s", slow, async (_, width) => {
    const played = [
      ["circles-6-riddle", ["box-16"], ["chosen"]],
      [
        "circles-6-key-second",
        ["bulge-1", "hollow-1", "hollow-2", "bulge-2"],
        ["fitted", "fitted"],
      ],
      ["circles-6-key-second", ["bulge-1", "hollow-1", "hollow-1"], ["fitted", "fitted"]],
      ["wheels-6-key-small", ["above-1", "box-1", "above-3", "box-3"], ["arcs", "arcs"]],
      ["wheels-6-key-shift", ["dot-above-1", "button-right", "button-right"], ["dots", "dots"]],
      ["wheels-6-key-shift", ["dot-above-2", "button-left", "button-left"], ["dots", "dots"]],
      ["dots-halves-one", ["button-right"], ["dots"]],
      ["wheels-6-key-round", ["box-12"], ["chosen"]],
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

  test.each(widths)(
    "says why a bulge of another radius does not go, on %s",
    slow,
    async (_, width) => {
      await open({ scene: vector("circles-6-key-first"), mode: "child" });
      await frameWidth(tab(), width);
      await quiet(tab());
      const before = (await states()).length;
      await tapOn("bulge-2", "hollow-1");
      expect((await states()).length).toBe(before);
      const said = tab().locator("#widget iframe").contentFrame();
      await said.getByText("Radius 1 does not fit a hollow of radius 2.").first().waitFor();
    },
  );
});
