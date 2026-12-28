// The fifth year's lesson of area on the panel of dots, in the engines, as the platform's host plays
// it, on an iPad's panel and on a phone's: every part a step taps, marks or hints a finger's size
// where the step shows it, the rectangle in one place through the steps of the Key, the top's places
// among them; the state each step waits for reached by taps in either order, and every state the
// lesson answers beside it; what the Fork's options lay; and the four figures of the tasks, each in
// the colour its statement names, the fin with its height dashed.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `area-5-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key_left: vector("key-left"),
  key_left_half: vector("key-left-half"),
  key_right_half: vector("key-right-half"),
  key_triangle: vector("key-triangle"),
  key_slide: vector("key-slide"),
  fork: vector("fork"),
  fin: vector("shark-fin"),
  scarf: vector("yellow-scarf"),
  pond: vector("blue-pond"),
  gem: vector("purple-gem"),
};
const row = (...numbers: readonly number[]) => numbers.map((n) => `box-${n}`);
const height = [{ height: {} }];
const rectangle = { suppose: { area: "rectangle" } };

const steps = [
  { scene: "riddle", names: [...row(6, 10, 12, 24), "rectangle-1"] },
  { scene: "key_left", names: [...row(20, 24, 36, 60), "rectangle-1", "button-height"] },
  { scene: "key_left_half", moves: height, names: [...row(10, 12, 18, 24), "triangle-1"] },
  { scene: "key_right_half", moves: height, names: [...row(12, 18, 24, 36), "triangle-1"] },
  { scene: "key_triangle", moves: height, names: [...row(24, 30, 36, 60), "triangle-1"] },
  { scene: "key_slide", names: [...row(24, 30, 36, 60), "top:0"] },
  { scene: "fork", names: ["triangle-1"], hidden: ["box"], fork: [{ slide: 4 }, rectangle] },
  { scene: "fork", names: [...row(19, 38, 42, 84), "rectangle-1"] },
  { scene: "fin", names: ["triangle-1"] },
  { scene: "scarf", names: ["figure-1"] },
  { scene: "pond", names: ["figure-1"] },
  { scene: "gem", names: ["figure-1"] },
] as const;
const [LEFT, LEFT_HALF, RIGHT_HALF, TRIANGLE, SLIDE, FORK, NUMBER, FIN] = [1, 2, 3, 4, 5, 6, 7, 8];
const segment = {
  scenes,
  steps: steps.map((step) => ({
    scene: step.scene,
    moves: "moves" in step ? step.moves : [],
    ...("hidden" in step ? { hidden: step.hidden } : {}),
    ...("fork" in step ? { fork: step.fork.map((move, option) => ({ option, move })) } : {}),
  })),
};

/** Each step the widget takes: its taps and the state they reach. */
const taken = [
  [LEFT, ["button-height", "box-24"], { height: true, chosen: 24 }],
  [LEFT, ["box-24", "button-height"], { height: true, chosen: 24 }],
  [LEFT, ["button-height"], { height: true, chosen: null }],
  [LEFT, ["button-height", "box-20"], { height: true, chosen: 20 }],
  [LEFT, ["box-60"], { height: false, chosen: 60 }],
  [LEFT_HALF, ["box-24", "box-12"], { height: true, chosen: 12 }],
  [LEFT_HALF, ["button-height", "box-12"], { height: false, chosen: 12 }],
  [RIGHT_HALF, ["box-18"], { height: true, chosen: 18 }],
  [TRIANGLE, ["box-60", "box-30"], { height: true, chosen: 30 }],
  [SLIDE, ["top:0", "box-30"], { top: 0, chosen: 30 }],
  [SLIDE, ["box-30", "top:10", "top:0"], { top: 0, chosen: 30 }],
  [SLIDE, ["box-30"], { top: 4, chosen: 30 }],
] as const;

test("the number each step waits for meets its scene's goal, and no other does", () => {
  const met = (scene: unknown, numbers: readonly number[]) => {
    const read = sceneOf(dots, scene);
    return numbers.filter((chosen) => dots.meets(read, { ...dots.start(read), chosen }));
  };
  expect([
    met(scenes.riddle, [6, 10, 12, 24]),
    met(scenes.key_left, [20, 24, 36, 60]),
    met(scenes.key_left_half, [10, 12, 18, 24]),
    met(scenes.key_right_half, [12, 18, 24, 36]),
    met(scenes.key_triangle, [24, 30, 36, 60]),
    met(scenes.key_slide, [24, 30, 36, 60]),
    met(scenes.fork, [19, 38, 42, 84]),
  ]).toEqual([[12], [24], [12], [18], [30], [30], [42]]);
});

describe.each(engines())("the lesson of a triangle in a frame on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("dots", engine);

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s, the frame in one place", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    const places: unknown[] = [];
    for (const [step, shown] of steps.entries()) {
      if (step > 0) await view({ step });
      const laid = await parts(tab());
      for (const id of shown.names) {
        const part = laid.get(id);
        expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      if ("hidden" in shown) {
        expect([...laid.keys()].filter((id) => id.startsWith("box"))).toEqual([]);
      }
      if (step >= LEFT && step <= SLIDE) places.push(laid.get("rectangle-1"));
      const version = ((await states()).at(-1)?.params as { version?: number })?.version ?? 0;
      const last = shown.names.at(-1) as string;
      expect(await hint([last], version, step + 1)).toEqual({ outcome: "done", version });
    }
    expect(new Set(places.map((place) => JSON.stringify(place))).size).toBe(1);
  });

  test("takes the taps of the Key's steps on a phone, in either order", slow, async () => {
    for (const [step, taps, state] of taken) {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      await view({ step });
      await tapOn(...taps);
      const last = (await states()).at(-1)?.params;
      expect(last, `${step} ${taps}`).toMatchObject({ state });
    }
  });

  test("slides the first top or tints both frames, gone at the next step", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: FORK });
    /** How far from the left of its frame the first triangle's top stands, of its 12. */
    const top = async () => {
      const laid = await parts(tab());
      const frame = laid.get("rectangle-1");
      const tip = laid.get("triangle-1")?.outline?.[0]?.[0];
      return Math.round(((tip?.x ?? 0) - (frame?.x ?? 0)) / ((frame?.width ?? 0) / 12));
    };
    const laid = async () => [await top(), await drawn(".plane.supposed")];
    const said = [await laid()];
    for (const option of [0, 1]) {
      await view({ step: FORK, option });
      said.push(await laid());
    }
    await view({ step: NUMBER });
    said.push(await laid());
    expect(said).toEqual([
      [0, 0],
      [4, 0],
      [0, 2],
      [0, 0],
    ]);
  });

  test("lays each task's figure in the colour its words name", slow, async () => {
    await open({ mode: "child", segment });
    const colours = ["gray", "yellow", "blue", "purple"];
    for (const [i, colour] of colours.entries()) {
      await view({ step: FIN + i });
      expect(await drawn(`.painted.${colour}`)).toBe(1);
      expect(await drawn(".height-line.dashed")).toBe(i === 0 ? 1 : 0);
    }
  });
});
