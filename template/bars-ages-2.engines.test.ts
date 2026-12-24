// The lesson of ages, grade 2, on the panel of bars in its rows in bands of ten, in the engines, as
// the platform's host plays it at a phone's width, in Russian: the lesson's stages laid by view,
// each hint of its data a call of highlight on its step's part; no candle of the key moved from the
// step that crosses them out now to the one that does so four years on; the years passed by taps to
// the state a step awaits and to each it answers in words, and refused at both ends in one line
// under the panel; the fork's three years by each of its options, its buttons hidden and its time
// written; the options hidden until the step that rings one; and the tasks of Сам, whose years go
// back or on to the time they ask. Every state is held to what the kind's rules give in Node, and
// every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as bars } from "../kinds/bars/index.ts";
import type { Move, State } from "../kinds/bars/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "ages-2-riddle"),
  now: vectorScene("bars", "ages-2-key"),
  years: vectorScene("bars", "ages-2-key-years"),
  fork: vectorScene("bars", "ages-2-fork"),
  until: vectorScene("bars", "ages-2-fork-until"),
  box: vectorScene("bars", "ages-2-box"),
};

const own = {
  "ages-tortoise-tup-six-years": 6,
  "ages-ama-ravi-gap-back-then": -4,
  "ages-three-children-sum-back": -3,
  "ages-rafe-eli-sum-years-ago": -7,
} as const;

const year = (count: number): Move => ({ year: { count } });
const options = (...labels: readonly number[]) => labels.map((label) => `option-${label}`);
const gaps = options(2, 6, 10, 15);
const ages = options(5, 13, 18, 21);

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "now", moves: [], hidden: gaps },
    { scene: "years", moves: [], hidden: gaps },
    { scene: "years", moves: [year(4)], hidden: gaps },
    { scene: "years", moves: [year(4)] },
    {
      scene: "fork",
      moves: [],
      hidden: ["year", "year-back"],
      fork: [0, 1, 2].map((option) => ({ option, move: year(3) })),
    },
    { scene: "until", moves: [] },
    { scene: "box", moves: [], hidden: ages },
    { scene: "box", moves: [year(5)] },
  ],
};

describe.each(engines())("the lesson of ages on bars in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: State };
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
    await open({ mode: "child", language: "ru", segment });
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
  /** How high all the panel takes is, the line under it too. */
  const height = async () =>
    (await widgetFrame(tab())).locator("main").evaluate((m) => m.scrollHeight);
  const some = (who: string, count: number) =>
    Array.from({ length: count }, (_, i) => `${who}-${i + 1}`);
  const candles = [...some("mia", 11), ...some("tom", 5)];

  test("chooses the riddle's answer by a tap, the rows as they are now", slow, async () => {
    await opened();
    await tapOn("option-13", "option-18");
    expect(await last()).toEqual({ chosen: "18" });
    await hinted("nora");
  });

  test("passes the key's four years by taps, no candle moved between its steps", slow, async () => {
    await opened();
    await view({ step: 1 });
    const laid = await places(candles);
    expect(laid).not.toContain(undefined);
    expect(await places([...gaps, "year"])).toEqual(Array(5).fill(undefined));
    await hinted("mia-1");

    await view({ step: 2 });
    expect(await places(candles)).toEqual(laid);
    expect(await places(gaps)).toEqual(Array(4).fill(undefined));
    await hinted("year");
    const buttons = await places(["year", "year-back"]);
    const low = await height();
    for (const years of [1, 2, 3, 4, 5]) {
      await tapOn("year");
      expect(await last()).toEqual({ years, chosen: null });
    }
    expect(await words("text.time")).toBe("через 5 лет");
    // The refusal takes the line kept for it, and moves nothing.
    await tapOn("year");
    expect(await words(".bar-said")).toBe("Вперёд можно только на 5 лет.");
    expect(await height()).toBe(low);
    await tapOn("year-back");
    expect(await last()).toEqual({ years: 4, chosen: null });
    expect(await words(".bar-said")).toBe("");
    expect(await words(".status")).toBe("Через 4 года. Mia, вещей: 15. Tom, вещей: 9.");
    for (let n = 0; n < 8; n++) await tapOn("year-back");
    expect(await last()).toEqual({ years: -4, chosen: null });
    await tapOn("year-back");
    expect(await words(".bar-said")).toBe("Тогда кто-то ещё не родился.");
    expect(await height()).toBe(low);
    expect(await places(["year", "year-back"])).toEqual(buttons);

    // Step 3 lays the four years, their candles over and under the ones that stood there.
    await view({ step: 3 });
    expect(await last()).toEqual({ years: 4, chosen: null });
    expect(await places(candles)).toEqual(laid);
    expect(await drawn("rect.came.added")).toBe(8);
    expect(await places(["mia-15", "tom-9"])).not.toContain(undefined);
    await hinted("mia-6");

    // Step 4 lays the numbers under all of it.
    await view({ step: 4 });
    expect(await places(candles)).toEqual(laid);
    expect(await places(["year", "year-back"])).toEqual(buttons);
    expect(await places(gaps)).not.toContain(undefined);
    await hinted("mia-10");
  });

  test("passes the fork's three years by any option, its buttons hidden", slow, async () => {
    await opened();
    await view({ step: 5 });
    expect(await words("text.time")).toBe("сейчас");
    expect(await places(["year", "year-back"])).toEqual([undefined, undefined]);
    const rows = await places(["rosa", "ned"]);
    const low = await height();
    await hinted("ned");
    for (const option of [0, 1, 2]) {
      await view({ step: 5, option });
      expect(await last()).toEqual({ years: 3 });
      expect(await words("text.time")).toBe("через 3 года");
      expect(await drawn("rect.came.added")).toBe(6);
      expect(await places(["rosa", "ned"])).toEqual(rows);
      expect(await height()).toBe(low);
    }
    await view({ step: 6 });
    expect(await places(["rosa", "ned"])).toEqual(rows);
    expect(await places(options(4, 5, 8, 12))).not.toContain(undefined);
    await hinted("rosa");
  });

  test("passes Шкатулка's years to Max's 13 by taps, then lays the numbers", slow, async () => {
    await opened();
    await view({ step: 7 });
    expect(await places(ages)).toEqual(Array(4).fill(undefined));
    const buttons = await places(["year", "year-back"]);
    await hinted("year");
    for (let years = 1; years <= 7; years++) {
      await tapOn("year");
      expect(await last()).toEqual({ years, chosen: null });
    }
    expect(await places(["year", "year-back"])).toEqual(buttons);
    await tapOn("year-back", "year-back");
    expect(await last()).toEqual({ years: 5, chosen: null });
    await view({ step: 8 });
    expect(await last()).toEqual({ years: 5, chosen: null });
    expect(await places(["year", "year-back"])).toEqual(buttons);
    expect(await places(ages)).not.toContain(undefined);
    await hinted("nora-11");
  });

  test.each(Object.entries(own))(
    "takes the task of Сам %s to the time it asks by taps",
    slow,
    async (name, count) => {
      const scene = vectorScene("bars", name);
      await open({ scene, mode: "child" });
      await narrowed();
      const button = count > 0 ? "year" : "year-back";
      const before = await places(["year", "year-back"]);
      // The wrong way first, by one: the buttons stay under the finger there too.
      await tapOn(count > 0 ? "year-back" : "year");
      expect(await places(["year", "year-back"])).toEqual(before);
      await tapOn(button);
      for (let n = 0; n < Math.abs(count); n++) await tapOn(button);
      const read = sceneOf(bars, scene);
      const [reached] = statesOf(bars, read, [year(count)]);
      expect(await last()).toEqual(reached);
      expect(bars.meets(read, reached as State)).toBe(true);
      expect(await places(["year", "year-back"])).toEqual(before);
    },
  );
});
