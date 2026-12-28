// The lesson of percents and what they are of, grade 5, on the panel of bars over percents, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's part; the
// price raised by one part of five and the new strip lowered by one of ten, with every wrong state
// a step answers in words of its own reached by the buttons and given back by the arrow; the three
// strips in their places through the key's five steps; the fork's three suppositions, the 440
// ringed by the two that do not come to it; Шкатулка's two halves, each of a strip of its own; and
// the tasks of Сам laid, the first strip alone. Every state is held to what the kind's rules give
// in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { PercentMove, PercentState } from "../kinds/bars/percent.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `percents-5-${name}`);

const given = {
  riddle: lesson("riddle"),
  rise: lesson("rise"),
  drop: lesson("drop"),
  tenth: lesson("tenth"),
  last: lesson("last"),
  globe: lesson("globe"),
  share: lesson("share"),
  stickers: lesson("stickers"),
  left: lesson("left"),
};

/** The tasks of Сам, with the parts each lays before any move. */
const own = [
  ["percents-puzzle-still-to-do", ["strip-1", "number-1", "number-2", "change-1"]],
  ["percents-lemon-tree-sale", ["strip-1", "number-2", "asked", "change-1"]],
  ["percents-bicycle-park", ["strip-1", "number-1", "number-3", "change-1", "change-2"]],
  ["percents-potter-three-months", ["strip-1", "number-1", "number-3", "change-1", "change-2"]],
] as const;

const buttons = ["divide-2", "divide-4", "divide-5", "divide-10", "shift", "undo"];
const raised: readonly PercentMove[] = [{ divide: 5 }, { shift: 1 }];
const tries = [528, 460, 550];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    // The key: 20 percent on, of what the 10 percent is, 10 percent off, how many coins, the price now.
    { scene: "rise", moves: [], hidden: ["divide-10"] },
    { scene: "drop", moves: raised, hidden: buttons.slice(0, -1) },
    { scene: "drop", moves: raised },
    { scene: "tenth", moves: [] },
    { scene: "last", moves: [] },
    {
      scene: "globe",
      moves: [],
      fork: tries.map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
    { scene: "share", moves: [] },
    { scene: "stickers", moves: [], hidden: ["divide-4", "divide-10"] },
    { scene: "left", moves: [] },
  ],
};

/** A state's cuts, each as how many parts it makes and how many of them are moved. */
type Cuts = readonly (readonly [number, number])[];

describe.each(engines())("the lesson of percents on their strips in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as {
      version: number;
      state?: PercentState;
    };
  const last = async () => (await newest()).state;
  let batch = 0;
  const hinted = async (part: string) => {
    const { version } = await newest();
    batch += 1;
    expect(await hint([part], version, batch), part).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), part).toBe(1);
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
  /** Where the parts named lie, those a step hides or no move has laid as none. */
  const places = async (...ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  const stand = async (...ids: readonly string[]) =>
    (await places(...ids)).map((place) => place !== undefined);
  /** Taps the buttons named in turn, each to the cuts it leaves. */
  const taps = async (...each: readonly (readonly [string, Cuts])[]) => {
    for (const [part, cuts] of each) {
      await tapOn(part);
      const steps = cuts.map(([into, moved]) => ({ into, parts: moved }));
      expect(await last(), `${part} ${JSON.stringify(cuts)}`).toEqual({ steps });
    }
  };
  /** Taps the options by their numbers in turn, each to the state with it chosen. */
  const chooses = async (...each: readonly number[]) => {
    for (const n of each) {
      await tapOn(`option-${n}`);
      expect(await last()).toEqual({ chosen: String(n) });
    }
  };

  test("chooses the riddle's guess by a tap on a number, and lets it go", slow, async () => {
    await opened();
    await hinted("stickers");
    await chooses(0, 20, 10);
    await tapOn("option-10");
    expect(await last()).toEqual({ chosen: null });
  });

  test("raises the price by one part of five, past every wrong cut", slow, async () => {
    await opened();
    await view({ step: 1 });
    expect(await stand(...buttons)).toEqual([true, true, true, false, true, true]);
    const shown = ["divide-2", "divide-4", "divide-5", "shift", "undo"];
    const stood = await places(...shown);
    await hinted("divide-5");
    await taps(["divide-5", [[5, 0]]]);
    expect(await stand("strip-1-5", "strip-1-6", "strip-2")).toEqual([true, false, false]);
    // One part and no more; two to five of them, each given back.
    await taps(["shift", [[5, 1]]]);
    expect(await stand("strip-2")).toEqual([true]);
    for (const more of [2, 3, 4, 5]) await taps(["shift", [[5, more]]]);
    for (const less of [4, 3, 2, 1, 0]) await taps(["undo", [[5, less]]]);
    // Parts of 50 and of 25 percent, whatever is on.
    await taps(["divide-2", [[2, 0]]], ["shift", [[2, 1]]], ["shift", [[2, 2]]]);
    await taps(["undo", [[2, 1]]], ["undo", [[2, 0]]], ["divide-4", [[4, 0]]]);
    for (const more of [1, 2, 3, 4]) await taps(["shift", [[4, more]]]);
    // The second change begun, which the step answers by its last words.
    await taps([
      "divide-5",
      [
        [4, 4],
        [5, 0],
      ],
    ]);
    // No move moves the buttons; the first strip is drawn shorter where the next one is longer.
    expect(await places(...shown)).toEqual(stood);
  });

  test("lowers the new strip by one part of ten, past every wrong cut", slow, async () => {
    await opened();
    await view({ step: 2 });
    const strips = ["strip-1", "strip-2", "number-1", "number-2", "number-3"];
    const stood = await places(...strips);
    expect(stood).not.toContain(undefined);
    expect(await stand(...buttons)).toEqual(buttons.map(() => false));
    await hinted("number-2");
    await view({ step: 3 });
    expect(await places(...strips)).toEqual(stood);
    expect(await stand("strip-3")).toEqual([false]);
    await hinted("divide-10");
    // Nothing the step's view laid is taken back by the arrow.
    const { version } = await newest();
    await tapOn("undo");
    expect((await newest()).version).toBe(version);
    const first = (...rest: Cuts): Cuts => [[5, 1], ...rest];
    for (const more of [2, 3, 4, 5]) await taps(["shift", [[5, more]]]);
    // A second part on the first strip, and then the cut of ten: the step's last words.
    await taps([
      "divide-10",
      [
        [5, 5],
        [10, 0],
      ],
    ]);
    await taps(["undo", [[5, 5]]]);
    for (const less of [4, 3, 2, 1]) await taps(["undo", [[5, less]]]);
    // Parts of 50, 25 and 20 percent, whatever is off but the last.
    for (const into of [2, 4, 5]) {
      await taps([`divide-${into}`, first([into, 0])]);
      for (let off = 1; off < into; off += 1) await taps(["shift", first([into, off])]);
      for (let off = into - 2; off >= 0; off -= 1) await taps(["undo", first([into, off])]);
      await taps(["undo", first()]);
    }
    await taps(["divide-10", first([10, 0])], ["shift", first([10, 1])]);
    expect(await stand("strip-3")).toEqual([true]);
    for (let off = 2; off < 10; off += 1) await taps(["shift", first([10, off])]);
    expect(await places(...strips)).toEqual(stood);
  });

  test("asks the coins and the price on the strips laid already", slow, async () => {
    await opened();
    await view({ step: 3 });
    const strips = await places("strip-1", "strip-2");
    for (const [step, part, each] of [
      [4, "strip-2-7", [60, 10, 120, 72]],
      [5, "strip-3", [660, 710, 792, 648]],
    ] as const) {
      await view({ step });
      expect(await places("strip-1", "strip-2"), String(step)).toEqual(strips);
      expect(await stand("strip-2-10", "strip-3", "shift", "undo")).toEqual([
        true,
        true,
        false,
        false,
      ]);
      await hinted(part);
      await chooses(...each);
    }
  });

  test(
    "supposes each way back of the fork, and rings the 440 the wrong ones miss",
    slow,
    async () => {
      await opened();
      await view({ step: 6 });
      expect(await stand("strip-1", "strip-2", "strip-1-5")).toEqual([true, true, true]);
      await hinted("strip-2");
      for (const [option, broken] of [1, 1, 0].entries()) {
        await view({ step: 6, option });
        expect(await last()).toEqual({ supposed: { asked: tries[option] } });
        expect(await drawn("rect.strip-broken")).toBe(broken);
      }
      await view({ step: 7 });
      expect(await drawn("rect.strip-broken")).toBe(0);
      await hinted("strip-1");
      await chooses(100, 20, 120, 80);
    },
  );

  test("takes half off twice in Шкатулка, then asks how many are left", slow, async () => {
    await opened();
    await view({ step: 8 });
    expect(await stand(...buttons)).toEqual([true, false, true, false, true, true]);
    const stood = await places("strip-1", "number-1", "number-3");
    await hinted("divide-2");
    const half = [2, 1] as const;
    await taps(["divide-5", [[5, 0]]], ["shift", [[5, 1]]], ["undo", [[5, 0]]], ["undo", []]);
    await taps(["divide-2", [[2, 0]]], ["shift", [half]], ["divide-2", [half, [2, 0]]]);
    await taps(["shift", [half, half]]);
    expect(await stand("strip-3")).toEqual([true]);
    expect(await places("strip-1", "number-1", "number-3")).toEqual(stood);
    await view({ step: 9 });
    expect(await places("strip-1", "number-1", "number-3")).toEqual(stood);
    await hinted("strip-2");
    await chooses(0, 20, 30, 10);
  });

  test.each(own)(
    "lays the task of Сам %s, its first strip alone and uncut",
    slow,
    async (name, laid) => {
      await open({ scene: vectorScene("bars", name), mode: "child" });
      await narrowed();
      expect(await places(...laid)).not.toContain(undefined);
      expect(await stand("strip-1-1", "strip-2", "strip-3")).toEqual([false, false, false]);
      await tapOn(...laid);
      expect(await states()).toEqual([]);
    },
  );
});
