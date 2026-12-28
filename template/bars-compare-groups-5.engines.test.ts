// The lesson of undoing moves, grade 5, on the panel of bars over strips of one holder at first,
// after the first move and now, in the engines, as the platform's host plays it at a phone's width:
// the riddle's guess by a tap; the lesson's stages laid by view, each hint of its data a call of
// highlight on its step's parts; how many each holds now written on every strip by a tap, each wrong
// number a step answers in words of its own before the right one, which meets the scene's goal; the
// brace of the first move and the options hidden while a step asks what they would show, nothing
// above the options moving between them; the fork's three suppositions of the amount at first, the
// brace of the 9 ringed by the two that break it; and the tasks of Сам laid. Every state is held to
// what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips } from "../kinds/bars/modes.ts";
import type { StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `compare-groups-5-${name}`);

const given = {
  riddle: lesson("riddle"),
  now: lesson("now"),
  gave: lesson("gave"),
  both: lesson("both"),
  before: lesson("before"),
  fork: lesson("fork"),
  jars: lesson("jars"),
  box: lesson("box"),
  basket: lesson("basket"),
};

const own = [
  "compare-groups-buttons-in-three-jars",
  "compare-groups-lemons-in-three-baskets",
  "compare-groups-lanterns-for-a-garden-party",
  "compare-groups-shells-that-change-hands",
] as const;

const options = (...ns: readonly number[]) => ns.map((n) => `option-${n}`);
const untold = ["brace-1", ...options(26, 32, 46, 60)];
const reasons = options(18, 25, 32, 43);
const tries = [45, 24, 36];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    // The key: how many each holds now, shelf 1, the moves of shelf 2, the last undone, the first, shelf 3.
    { scene: "now", moves: [] },
    { scene: "gave", moves: [] },
    { scene: "both", moves: [], hidden: untold },
    { scene: "both", moves: [], hidden: untold },
    { scene: "both", moves: [] },
    { scene: "before", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
    { scene: "jars", moves: [] },
    { scene: "box", moves: [] },
    { scene: "basket", moves: [] },
    { scene: "basket", moves: [], hidden: reasons },
  ],
};

describe.each(engines())("the lesson of moves undone on strips in %s", (engine) => {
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
  const chosenByTaps = async (...ids: readonly string[]) => {
    for (const id of ids) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  };
  /** The numbers tapped in turn, each written in as many equal parts as the panel lays. */
  const writtenByTaps = async (written: number, ...ns: readonly number[]) => {
    for (const n of ns) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      expect(await drawn("text.strip-number")).toBe(written);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    // The end of the story is drawn and its beginning asked: no ? stands on the panel.
    expect(await drawn("text.brace-number.asked")).toBe(0);
    await hinted("first", "second");
    await chosenByTaps("25");
    await tapOn("option-25");
    expect(await last()).toEqual({ chosen: null });
  });

  test(
    "writes the line now on the key's shelves, and gives shelf 1 its books back",
    slow,
    async () => {
      await opened();
      await view({ step: 1 });
      await hinted("brace-1");
      await writtenByTaps(3, 60, 100, 20, 40);
      await view({ step: 2 });
      await hinted("before-more");
      await chosenByTaps("26", "40", "60", "54");
    },
  );

  test("undoes both moves of shelf 2, and nothing above the options moves", slow, async () => {
    await opened();
    await view({ step: 3 });
    const strips = ["before", "between", "between-1", "between-more", "now", "brace-2"];
    const stood = await places(strips);
    expect(stood).not.toContain(undefined);
    expect(await places(untold)).toEqual(none(untold));
    await hinted("between");
    await view({ step: 4 });
    expect(await places(strips)).toEqual(stood);
    expect(await places(untold)).toEqual(none(untold));
    await hinted("between-more");
    await view({ step: 5 });
    expect(await places(strips)).toEqual(stood);
    expect(await places(untold)).not.toContain(undefined);
    await hinted("brace-1");
    await chosenByTaps("46", "26", "60", "32");
    await view({ step: 6 });
    await hinted("brace-1");
    await chosenByTaps("46", "40", "20", "34");
  });

  test("supposes each way of the fork, and rings the 9 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 7 });
    const strips = ["before", "between", "between-more", "now", "brace-1", "brace-2"];
    const laid = await places(strips);
    expect(laid).not.toContain(undefined);
    await hinted("brace-1", "between-more");
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 7, option });
      expect(await last()).toEqual({ supposed: { asked: tries[option] } });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await places(strips)).toEqual(laid);
    }
    await view({ step: 8 });
    await hinted("brace-1");
    await chosenByTaps("99", "66", "114", "90");
  });

  test("writes the line now in Шкатулка, and undoes the riddle's move", slow, async () => {
    await opened();
    await view({ step: 9 });
    await hinted("brace-1");
    await writtenByTaps(2, 50, 43, 7, 25);
    await view({ step: 10 });
    const strips = ["before", "now", "now-1", "brace-1", "brace-2"];
    const stood = await places(strips);
    expect(stood).not.toContain(undefined);
    await hinted("brace-1");
    await chosenByTaps("32", "25", "43", "18");
    await view({ step: 11 });
    expect(await places(strips)).toEqual(stood);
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
