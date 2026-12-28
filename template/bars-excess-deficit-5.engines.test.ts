// The lesson of two plans, grade 5, on the panel of bars, in the engines, as the platform's host
// plays it at a phone's width: the riddle's guess, a number, by a tap; the lesson's stages laid by
// view, each hint of its data a call of highlight on its step's parts; the pieces left over and
// missing in their places while the key's first three steps ask how many more for one and for all;
// children laid by the buttons till both strips end alike, past it and back, a frame round what is
// missing no wider than the piece; the sweets asked with the children laid; the fork's two numbers
// supposed, the wrong one ringed; Шкатулка's two steps on the riddle's apples; and the tasks of Сам
// laid, where nothing takes a tap. Every state is held to what the kind's rules give in Node, and
// every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `excess-deficit-5-${name}`);

const given = {
  riddle: lesson("riddle"),
  key_each: lesson("key-each"),
  key_gap: lesson("key-gap"),
  key_children: lesson("key-children"),
  key_sweets: lesson("key-sweets"),
  fork: lesson("fork"),
  box: lesson("box"),
};

/** The tasks of Сам, with the parts each lays. */
const own = [
  ["excess-deficit-buns-on-trays", ["plan-1", "plan-1-1", "left-1", "plan-2", "asked"]],
  ["excess-deficit-squirrel-hides-nuts", ["plan-1", "left-1", "plan-2", "short-2", "asked"]],
  ["excess-deficit-masks-from-a-purse", ["purse", "four", "seven", "brace-1", "brace-3"]],
  ["excess-deficit-wax-for-ten-candles", ["three", "wax", "eight", "ten", "brace-3"]],
] as const;

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key_each", moves: [] },
    { scene: "key_each", moves: [], hidden: ["option-6", "option-10"] },
    { scene: "key_gap", moves: [] },
    { scene: "key_children", moves: [], hidden: ["asked"] },
    { scene: "key_sweets", moves: [{ group: 6 }], hidden: ["fewer", "more"] },
    {
      scene: "fork",
      moves: [],
      fork: [9, 8].map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
    { scene: "fork", moves: [{ suppose: { asked: 8 } }] },
    { scene: "box", moves: [], hidden: ["option-1", "option-3", "option-5", "option-7"] },
    { scene: "box", moves: [] },
  ],
};

describe.each(engines())("the lesson of two plans in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: unknown };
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
  const places = async (...ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  const stand = async (...ids: readonly string[]) =>
    (await places(...ids)).map((place) => place !== undefined);
  /** Taps the options by their numbers in turn, each to the state with it chosen beside the rest. */
  const chooses = async (rest: object, ...each: readonly number[]) => {
    for (const n of each) {
      await tapOn(`option-${n}`);
      expect(await last()).toEqual({ ...rest, chosen: String(n) });
    }
  };
  const wide = async (look: string) =>
    Number(await (await widgetFrame(tab())).locator(look).getAttribute("width"));

  test("chooses the riddle's guess by a tap on a number, and lets it go", slow, async () => {
    await opened();
    await hinted("plan-1", "plan-2");
    await chooses({}, 6, 5);
    await tapOn("option-5");
    expect(await last()).toEqual({ chosen: null });
  });

  test("asks the key for one and for all on two plans that stay in place", slow, async () => {
    await opened();
    const pieces = ["plan-1", "plan-1-1", "plan-1-2", "left-1", "plan-2-1", "plan-2-2", "short-2"];
    await view({ step: 1 });
    const laid = await places(...pieces);
    expect(laid).not.toContain(undefined);
    await hinted("plan-1", "plan-2");
    await chooses({}, 6, 10, 2);
    await view({ step: 2 });
    expect(await places(...pieces)).toEqual(laid);
    expect(await stand("option-2", "option-6", "option-10")).toEqual([true, false, false]);
    await hinted("plan-2");
    await view({ step: 3 });
    expect(await places(...pieces)).toEqual(laid);
    await hinted("left-1", "short-2");
    await chooses({}, 8, 11, 14);
  });

  test("lays children till both strips end alike, past it and back", slow, async () => {
    await opened();
    await view({ step: 4 });
    expect(await stand("asked", "count", "fewer", "more")).toEqual([false, true, true, true]);
    await hinted("more");
    for (const laid of [2, 3, 4, 5, 6, 7, 8]) {
      await tapOn("more");
      expect(await last()).toEqual({ laid });
      expect(await drawn("path.plan-even")).toBe(laid === 7 ? 1 : 0);
    }
    await tapOn("fewer");
    expect(await last()).toEqual({ laid: 7 });
    await hinted("short-2");
    // The frame stands 2 out of the piece at either side, not out of the finger it is tapped by.
    expect(await wide("rect.mark.highlight")).toBeCloseTo((await wide("rect.strip-missing")) + 4);
    expect((await places("short-2"))[0]?.[2]).toBeCloseTo(24, 0);
  });

  test("asks the sweets with the seven children laid", slow, async () => {
    await opened();
    await view({ step: 5 });
    expect(await stand("plan-1-7", "count", "fewer", "more")).toEqual([true, true, false, false]);
    expect(await drawn("path.plan-even")).toBe(1);
    await hinted("plan-1");
    await chooses({ laid: 7 }, 42, 28, 45, 39);
  });

  test("supposes the fork's two numbers, and rings where the wrong one parts", slow, async () => {
    await opened();
    await view({ step: 6 });
    await hinted("left-2");
    for (const [option, asked] of [9, 8].entries()) {
      await view({ step: 6, option });
      expect(await last()).toEqual({ supposed: { asked } });
      expect(await drawn("rect.strip-broken")).toBe(asked === 9 ? 1 : 0);
      expect(await drawn("path.plan-even")).toBe(asked === 9 ? 0 : 1);
    }
    await view({ step: 7 });
    expect(await last()).toEqual({ supposed: { asked: 8 } });
    await hinted("left-1", "left-2");
  });

  test("asks Шкатулка's apples again, the strips in place as the numbers come", slow, async () => {
    await opened();
    await view({ step: 8 });
    const pieces = ["plan-1", "plan-1-1", "left-1", "plan-2", "plan-2-1", "short-2"];
    const laid = await places(...pieces);
    expect(laid).not.toContain(undefined);
    expect(await stand("option-1", "option-5")).toEqual([false, false]);
    await hinted("plan-2");
    await view({ step: 9 });
    expect(await places(...pieces)).toEqual(laid);
    await hinted("left-1", "short-2");
    await chooses({}, 1, 3, 7, 5);
  });

  test.each(own)("lays the task of Сам %s, where nothing takes a tap", slow, async (name, laid) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    expect(await places(...laid)).not.toContain(undefined);
    expect(await drawn("text.brace-number.asked")).toBe(1);
    await tapOn(...laid);
    expect(await states()).toEqual([]);
  });
});
