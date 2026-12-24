// The lesson of how many times as many, grade 3, on the panel of bars over strips, in the engines,
// as the platform's host plays it at a phone's width: the riddle's guess by a tap; the lesson's
// stages laid by view, each hint of its data a call of highlight on its step's parts; the brace over
// the extra parts hidden until the learner has found them, and nothing moved as it comes; a number
// written in every part by a tap, each wrong one a step answers in words of its own; the fork's
// three suppositions, the brace of the 60 ringed by the wrong ones; Шкатулка's parts with the one of
// its own number among them; and the tasks of Сам laid. Every state is held to what the kind's rules
// give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips } from "../kinds/bars/modes.ts";
import type { StripsMove, StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "compare-groups-3-riddle"),
  key: vectorScene("bars", "compare-groups-3-key"),
  shells: vectorScene("bars", "compare-groups-3-shells"),
  fork: vectorScene("bars", "compare-groups-3-fork"),
  cards: vectorScene("bars", "compare-groups-3-cards"),
  box: vectorScene("bars", "compare-groups-3-box"),
  pancakes: vectorScene("bars", "compare-groups-3-pancakes"),
};

const own = [
  "compare-groups-seeds-of-kofi-and-ilse",
  "compare-groups-steps-of-two-staircases",
  "compare-groups-red-and-blue-parcels",
  "compare-groups-points-of-three-players",
] as const;

const numbers = (...ns: readonly number[]) => ns.map((n) => `number-${n}`);
const options = (...ns: readonly number[]) => ns.map((n) => `option-${n}`);
const toKey = numbers(8, 11, 29, 33);
const toBox = numbers(10, 12, 16, 20);
const reasons = options(30, 36, 38, 40);
const tries = [15, 28, 12].map((unit): StripsMove => ({ suppose: { unit } }));

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [], hidden: ["brace-1", ...toKey] },
    { scene: "key", moves: [], hidden: toKey },
    { scene: "key", moves: [] },
    { scene: "shells", moves: [] },
    { scene: "fork", moves: [], fork: tries.map((move, option) => ({ option, move })) },
    { scene: "cards", moves: [] },
    { scene: "box", moves: [], hidden: toBox },
    { scene: "box", moves: [] },
    { scene: "pancakes", moves: [] },
    { scene: "pancakes", moves: [], hidden: reasons },
  ],
};

describe.each(engines())("the lesson of how many times as many on strips in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: StripsState };
  const last = async () => (await newest()).state;
  let batch = 0;
  const hinted = async (...ids: readonly string[]) => {
    const { version } = await newest();
    batch += 1;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBe(ids.length);
  };
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  const opened = async () => {
    batch = 0;
    await open({ mode: "child", segment });
    await narrowed();
  };
  /** Where the parts named lie, those a step hides as none. */
  const places = async (ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  const none = (ids: readonly string[]) => ids.map(() => undefined);

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await tapOn("option-36");
    expect(await last()).toEqual({ chosen: "36" });
    await tapOn("option-36");
    expect(await last()).toEqual({ chosen: null });
    await hinted("big-more");
  });

  test("shows the key's brace once its parts are found, and nothing moves", slow, async () => {
    await opened();
    const units = ["ben-1", "mia-1", "mia-2", "mia-3", "mia-4", "brace-2"];
    await view({ step: 1 });
    const stood = await places(units);
    expect(stood).not.toContain(undefined);
    expect(await places(["brace-1", ...toKey])).toEqual(none(["brace-1", ...toKey]));
    expect(await drawn("path.strip-brace")).toBe(1);
    await hinted("ben");

    await view({ step: 2 });
    expect(await places(units)).toEqual(stood);
    const [brace] = await places(["brace-1"]);
    expect(brace).toBeDefined();
    expect(await places(toKey)).toEqual(none(toKey));
    await hinted("brace-1");

    await view({ step: 3 });
    expect(await places([...units, "brace-1"])).toEqual([...stood, brace]);
    await hinted("mia-2");
    for (const n of [33, 8, 29, 11]) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      expect(await drawn("text.strip-number")).toBe(5);
    }
    await tapOn("number-11");
    expect(await last()).toEqual({ written: null });
    expect(await drawn("text.strip-number")).toBe(0);

    // The options stand where the numbers stood, and the rings of step 1 on their parts.
    await view({ step: 4 });
    expect(await places([...units, "brace-1"])).toEqual([...stood, brace]);
    expect(await drawn("text.strip-number")).toBe(5);
    await hinted("mia");
    for (const id of ["33", "11", "37", "44"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  });

  test("supposes each way of the fork, and rings the 60 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 5 });
    const strips = ["raj", "eva", "brace-1"];
    const laid = await places(strips);
    expect(await drawn("text.brace-number.asked")).toBe(0);
    await hinted("raj", "eva");
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 5, option });
      const move = tries[option] as Extract<StripsMove, { suppose: unknown }>;
      expect(await last()).toEqual({ supposed: move.suppose });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await drawn("text.strip-number.trying")).toBe(5);
      expect(await places(strips)).toEqual(laid);
    }
    await view({ step: 6 });
    expect(await places(strips)).toEqual(laid);
    expect(await drawn("text.strip-number.trying")).toBe(0);
    await hinted("eva");
    for (const id of ["12", "60", "32", "48"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  });

  test("writes Шкатулка's equal part past the 8, and asks for the big dragon's", slow, async () => {
    await opened();
    const units = ["little-1", "big-1", "big-2", "big-3", "big-more", "brace-1", "brace-2"];
    const stood = await places(units);
    await view({ step: 7 });
    expect(await places(units)).toEqual(stood);
    expect(await places(toBox)).toEqual(none(toBox));
    await hinted("big");
    await view({ step: 8 });
    await hinted("little-1");
    for (const n of [12, 16, 20, 10]) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      // The four equal parts and the 8, which keeps its own number.
      expect(await drawn("text.strip-number")).toBe(5);
    }
    await view({ step: 9 });
    expect(await places(units)).toEqual(stood);
    await hinted("big");
    for (const id of ["30", "40", "36", "38"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
    await view({ step: 10 });
    expect(await places(units)).toEqual(stood);
    expect(await places(reasons)).toEqual(none(reasons));
  });

  test.each(own)("lays the task of Сам %s, whose strips take no tap", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    if (!isStrips(scene)) throw new Error("a scene of strips");
    const ids = [...scene.strips.map(({ id }) => id), "brace-1", "brace-2"];
    expect(await places(ids)).not.toContain(undefined);
    await tapOn(...ids);
    expect(await states()).toEqual([]);
  });
});
