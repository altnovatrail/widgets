// The lesson of groups and the price of one, grade 4, on the panel of bars over strips, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's parts; the
// brace over the extra parts hidden until the learner has found them, and nothing moved as it comes;
// one part's number written in every part by a tap, each wrong one a step answers in words of its
// own; the fork's three suppositions, the brace of the 120 ringed by the wrong ones and the "?" left
// asking by the right one; the parts and the numbers a tap takes, each a finger's; and the tasks of
// Сам laid. Every state is held to what the kind's rules give in Node, and every message to the
// protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { Supposed } from "../kinds/bars/amounts.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips } from "../kinds/bars/modes.ts";
import type { StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "equal-groups-4-riddle"),
  key: vectorScene("bars", "equal-groups-4-key"),
  pegs: vectorScene("bars", "equal-groups-4-pegs"),
  fork: vectorScene("bars", "equal-groups-4-fork"),
  box: vectorScene("bars", "equal-groups-4-box"),
  notebooks: vectorScene("bars", "equal-groups-4-notebooks"),
};

const own = [
  "equal-groups-sunflower-seeds-for-birds",
  "equal-groups-longer-garden-path",
  "equal-groups-tiles-for-kitchen-and-hall",
  "equal-groups-pages-on-the-train-and-by-the-sea",
] as const;

const numbers = (...ns: readonly number[]) => ns.map((n) => `number-${n}`);
const options = (...ns: readonly number[]) => ns.map((n) => `option-${n}`);
const units = (strip: string, n: number) =>
  Array.from({ length: n }, (_, k) => `${strip}-${k + 1}`);

const toKey = numbers(12, 14, 39, 42);
const cups = options(24, 123, 192, 320);
const coins = options(50, 100, 125, 150);
const tries: readonly Supposed[] = [{ asked: 123 }, { unit: 24 }, { asked: 24 }];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [], hidden: ["brace-1", ...toKey] },
    { scene: "key", moves: [], hidden: toKey },
    { scene: "key", moves: [] },
    { scene: "pegs", moves: [] },
    {
      scene: "fork",
      moves: [],
      hidden: cups,
      fork: tries.map((suppose, option) => ({ option, move: { suppose } })),
    },
    { scene: "fork", moves: [] },
    { scene: "box", moves: [], hidden: ["brace-1"] },
    { scene: "notebooks", moves: [] },
    { scene: "notebooks", moves: [], hidden: coins },
  ],
};

describe.each(engines())("the lesson of the price of one on strips in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("bars", engine, "keys");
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
  /** That each part named is there, a finger wide and high. */
  const fingers = async (ids: readonly string[]) => {
    for (const [i, box] of (await places(ids)).entries()) {
      expect(box?.[2], ids[i]).toBeGreaterThanOrEqual(24);
      expect(box?.[3], ids[i]).toBeGreaterThanOrEqual(24);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await fingers(coins);
    await tapOn("option-50");
    expect(await last()).toEqual({ chosen: "50" });
    await tapOn("option-50");
    expect(await last()).toEqual({ chosen: null });
    await hinted("six");
  });

  test("shows the key's brace once its boxes are found, and nothing moves", slow, async () => {
    await opened();
    const boxes = [...units("four", 4), ...units("seven", 7), "brace-2"];
    await view({ step: 1 });
    const stood = await places(boxes);
    await fingers(boxes.slice(0, -1));
    expect(await places(["brace-1", ...toKey])).toEqual(none(["brace-1", ...toKey]));
    await hinted("four");

    await view({ step: 2 });
    expect(await places(boxes)).toEqual(stood);
    const [brace] = await places(["brace-1"]);
    expect(brace).toBeDefined();
    expect(await places(toKey)).toEqual(none(toKey));
    await hinted("brace-1");

    await view({ step: 3 });
    expect(await places([...boxes, "brace-1"])).toEqual([...stood, brace]);
    await fingers(toKey);
    await hinted("seven-6");
    for (const n of [42, 12, 39, 14]) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      expect(await drawn("text.strip-number")).toBe(11);
    }
    await tapOn("number-14");
    expect(await last()).toEqual({ written: null });
    expect(await drawn("text.strip-number")).toBe(0);

    // The options stand under the boxes with their pegs told, and the rings of step 1 on their parts.
    await view({ step: 4 });
    expect(await places([...boxes, "brace-1"])).toEqual([...stood, brace]);
    expect(await drawn("text.strip-number")).toBe(11);
    await fingers(options(42, 56, 84, 98));
    await hinted("seven");
    for (const id of ["42", "56", "84", "98"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  });

  test("supposes each way of the fork, the right one with the 192 unsaid", slow, async () => {
    await opened();
    await view({ step: 5 });
    const strips = ["five", "eight", "brace-1"];
    const laid = await places(strips);
    expect(await places(cups)).toEqual(none(cups));
    await hinted("eight-6", "eight-7", "eight-8");
    // 24 at the "?" makes 3 of a cup, a whole number, written faint in every one of the 13.
    const seen = [
      { broken: 1, asks: "123", units: 0 },
      { broken: 0, asks: "?", units: 13 },
      { broken: 1, asks: "24", units: 13 },
    ];
    for (const [option, supposed] of tries.entries()) {
      await view({ step: 5, option });
      expect(await last()).toEqual({ supposed, chosen: null });
      const now = seen[option];
      expect(await drawn("rect.strip-broken")).toBe(now?.broken);
      expect(await drawn("text.strip-number.trying")).toBe(now?.units);
      const asks = now?.asks === "?" ? "text.brace-number.asked" : "text.brace-number.trying";
      expect(await words(asks)).toBe(now?.asks);
      expect(await places(strips)).toEqual(laid);
    }
    await view({ step: 6 });
    expect(await places(strips)).toEqual(laid);
    expect(await drawn("text.strip-number.trying")).toBe(0);
    await fingers(cups);
    await hinted("five");
    for (const id of ["123", "24", "320", "192"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ supposed: null, chosen: id });
    }
  });

  test("writes the price of a notebook in Шкатулка, and asks for the 4", slow, async () => {
    await opened();
    const books = [...units("four", 4), ...units("six", 6), "brace-2"];
    const stood = await places(books);
    await view({ step: 7 });
    expect(await places(books)).toEqual(stood);
    expect(await places(["brace-1"])).toEqual([undefined]);
    await fingers(numbers(5, 20, 25, 50));
    await hinted("six-5", "six-6");
    for (const n of [50, 5, 20, 25]) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      expect(await drawn("text.strip-number")).toBe(10);
    }
    await view({ step: 8 });
    expect(await places(books)).toEqual(stood);
    await hinted("four");
    for (const id of ["50", "125", "150", "100"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
    await view({ step: 9 });
    expect(await places(books)).toEqual(stood);
    expect(await places(coins)).toEqual(none(coins));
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
