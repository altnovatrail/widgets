// Grade 5's lesson of lines by their two ends on the panel of dots, in the engines, as the
// platform's host plays it, on an iPad's panel and on a phone's: every point a step rings or hints
// a finger's size, the ring in one place through the steps of the Key; the lines of the two steps
// that draw reached by taps, among them those of the Key's other right drawing changed as its words
// say; the lines each option of the Fork stands for, with the children they leave short; and the
// tasks of a child's own, of twelve points at the most.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import { parts as partsOf } from "../kinds/dots/parts.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `paths-5-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key_sum: vector("key-sum"),
  key_lines: vector("key-drawn"),
  key_never: vector("key-never"),
  fork: vector("fork"),
  fork_eight: vector("fork-eight"),
  box: vector("box"),
};
const points = (names: string) => [...names].map((name) => `point:${name}`);
const ends = (lines: string) => lines.split(" ").map((two) => [...two]);
const option = (lines: string) => ({ suppose: { links: ends(lines) } });
const every = (names: string) =>
  [...names].flatMap((a, i) => [...names.slice(i + 1)].map((b) => a + b));
const across = ["AE", "BF", "CG", "DH"];
const laid = [{ link: ["B", "D"] }];

const steps = [
  { scene: "riddle", names: [...points("BC"), "box-2", "box-3", "box-6"] },
  { scene: "key_sum", names: points("C") },
  { scene: "key_lines", moves: laid, names: points("B") },
  { scene: "key_lines", moves: laid, names: points("BD") },
  { scene: "key_lines", moves: laid, names: points("ABCDE") },
  { scene: "key_never", names: points("E") },
  {
    scene: "fork",
    names: points("A"),
    fork: [option("AB BC CD DE EF FG AG AD BE CF"), null, option(every("ABCDEFG").join(" "))],
  },
  {
    scene: "fork_eight",
    names: points("A"),
    fork: [
      option("AB BC CD DE EF FG GH AH AE BF CG DH"),
      option(
        every("ABCDEFGH")
          .filter((line) => !across.includes(line))
          .join(" "),
      ),
      null,
    ],
  },
  { scene: "box", names: points("A") },
  { scene: "box", names: points("ABC") },
] as const;
const [KEY, DRAW, LAST, FORK, EIGHT, BOX] = [1, 4, 5, 6, 7, 9];
const segment = {
  scenes,
  steps: steps.map((step) => ({
    scene: step.scene,
    moves: "moves" in step ? step.moves : [],
    ...("fork" in step
      ? {
          fork: step.fork.flatMap((move, option) => (move === null ? [] : [{ option, move }])),
        }
      : {}),
  })),
};
const lines = (names: string) => names.split(" ").map((two) => `seg:${two[0]}-${two[1]}`);

/** Each step that draws: the lines tapped, one after another, and those they leave drawn. */
const drawnBy = [
  [DRAW, "AB AC AD AE", "AB AC AD AE BD"],
  [DRAW, "EC CB EA DA CA BA", "AB AC AD AE BC BD CE"],
  [DRAW, "BD AB AC AD AE BC BE CD BE CD BD CE", "AB AC AD AE BC BD CE"],
  [BOX, "CB BA AC", "AB AC BC"],
] as const;

describe.each(engines())("grade 5's lesson of the ends of lines on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("dots", engine);

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's points as targets on %s, the ring in one place", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    const places = new Set<string>();
    for (const [step, { names }] of steps.entries()) {
      if (step > 0) await view({ step });
      const there = await parts(tab());
      for (const id of names) {
        expect(there.get(id)?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(there.get(id)?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      if (step >= KEY && step <= LAST) {
        const { x = 0, y = 0 } = there.get("point:C") ?? {};
        places.add(`${Math.round(x)} ${Math.round(y)}`);
      }
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      expect(await hint([...names], version, step + 1)).toEqual({ outcome: "done", version });
    }
    expect(places.size).toBe(1);
  });

  test("draws and takes off lines by taps on a phone", slow, async () => {
    for (const [step, taps, left] of drawnBy) {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      await view({ step });
      await tapOn(...taps.split(" ").flatMap((two) => points(two)));
      const last = (await states()).at(-1)?.params;
      expect(last, `${step} ${taps}`).toMatchObject({ state: { links: lines(left) } });
    }
  });

  test("lays each option's lines, the children they leave wrong in red", slow, async () => {
    await open({ mode: "child", segment });
    const seen: number[][] = [];
    for (const [step, option] of [
      [FORK, 0],
      [FORK, 2],
      [EIGHT, 0],
      [EIGHT, 1],
    ] as const) {
      await view({ step, option });
      seen.push([await drawn(".link.supposed"), await drawn(".length.off")]);
    }
    await view({ step: EIGHT + 1 });
    seen.push([await drawn(".link.supposed"), await drawn(".length.off")]);
    expect(seen).toEqual([
      [10, 1],
      [21, 7],
      [12, 0],
      [24, 8],
      [0, 0],
    ]);
  });

  test("lays the child's own tasks on a phone's panel", slow, async () => {
    for (const name of [
      "globe-of-sticks-and-clay",
      "airline-with-a-big-airport",
      "shining-star-of-glass-tubes",
      "cables-of-the-eighth-robot",
    ]) {
      const scene = vector(name);
      await open({ scene, mode: "child", learner_moves: false });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const given = sceneOf(dots, scene);
      expect([...(await parts(tab())).keys()], name).toEqual(partsOf(given).map(({ id }) => id));
    }
  });
});
