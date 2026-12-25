// Two clocks that part, and a month whose 1st a learner lays, in the bundle of cycle, in Chromium,
// WebKit and Firefox, opened by the test host as the platform's host opens it and played by touch
// on the parts the widget reports: the key's five hours on a phone's panel, a line of the table
// each, the buttons and the clocks unmoved; an hour before the start said under the panel in the
// panel's language; the fork's options laid by a lesson's step; both clocks' motion run by
// Playwright's clock; the 1st laid by a tap on a heading and on the cell under it; and a month
// supposed shorter by the fork's option. Every message the widget sends is held to the protocol by
// the test host. The engines are those the environment's ENGINES names, all three without it.

import { beforeAll, describe, expect, test } from "vitest";
import { type Box, parts as partsOf, quiet, settled, widgetFrame } from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import { HOP_MS } from "../line/layout.ts";
import {
  bundleInEngines,
  byHandle,
  click,
  frameWidth,
  openPaused,
  openSegment,
  POLL,
  stateAt as stateAtOn,
  stood,
  type Tab,
  viewStep,
} from "../play.engines.ts";
import { clocked, named, saidOf } from "./play.engines.ts";

const slow = { timeout: 60_000 };

const boxOf = ({ x, y, width, height }: Box) => ({ x, y, width, height });

/** The parts no state moves: every one but the hands and the dates. */
const still = (at: Map<string, Box>) =>
  [...at].filter(([id]) => !/-(?:short|long)$|^\d+$/.test(id)).map(([id, box]) => [id, boxOf(box)]);

bundleInEngines("cycle", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const textsOf = async (look: string) =>
    (await widgetFrame(tab)).locator(`text.${look}`).allTextContents();
  const said = async () => (await widgetFrame(tab)).locator("p.bar-said").textContent();

  /** Opens a scene, lays it on a phone's panel and runs a test's body there. */
  const onPhone = async (
    scene: unknown,
    options: Record<string, unknown>,
    body: () => Promise<void>,
  ) => {
    await open(scene, options);
    const wide = await frameWidth(tab, "298px");
    try {
      await quiet(tab);
      await body();
    } finally {
      await frameWidth(tab, wide);
      await settled(tab);
    }
  };

  test("hops both clocks to the key's five hours on a phone's panel, a line each", slow, () =>
    onPhone(named("cycle-drift-key.json").scene, { language: "ru" }, async () => {
      const before = await parts();
      expect(await textsOf("label")).toEqual(["Верные", "Неверные"]);
      for (let i = 0; i < 5; i++) await tapOn("on");
      expect(await stateAt(5)).toEqual({ hops: 5 });
      await settled(tab);
      expect((await textsOf("table-text")).slice(-3)).toEqual(["5", "4:00", "4:50"]);
      expect(await status()).toBe("Неверные часы, сейчас 4:50");
      expect(still(await parts())).toEqual(still(before));
      await tapOn("back");
      expect(await stateAt(6)).toEqual({ hops: 4 });
    }),
  );

  test(
    "says under the panel why no hour comes before the start, and takes the next tap",
    slow,
    async () => {
      await open(named("cycle-drift-riddle.json").scene, { language: "ru" });
      await tapOn("back");
      await expect.poll(said).toBe("Раньше начала часы не идут.");
      await tapOn("on");
      expect(await stateAt(1)).toEqual({ hops: 1 });
    },
  );

  test(
    "lays each option of a lesson's fork on the wrong clock, and the next step's hours true",
    slow,
    async () => {
      const suppose = (time: string) => ({ suppose: { by: 4, time } });
      await openSegment(tab, {
        scenes: { fork: named("cycle-drift-fork.json").scene },
        steps: [
          {
            scene: "fork",
            moves: [],
            fork: ["11:55", "11:40", "12:20"].map((time, option) => ({
              option,
              move: suppose(time),
            })),
          },
          { scene: "fork", moves: [{ hop: { by: 4 } }] },
        ],
      });
      for (const [option, off] of [["11:55"], [], ["12:20"]].entries()) {
        await viewStep(tab, 0, option);
        expect(await textsOf("off-text"), `${option}`).toEqual(off);
      }
      await viewStep(tab, 1);
      expect(await textsOf("off-text")).toEqual([]);
      expect((await textsOf("table-text")).slice(-3)).toEqual(["4", "12:00", "11:40"]);
    },
  );

  test(
    "lays the 1st under a day by a tap on its heading, and moves it by one on the cell under another",
    slow,
    () =>
      onPhone(named("cycle-month-key.json").scene, {}, async () => {
        const before = await parts();
        expect(before.has("1")).toBe(false);
        await tapOn("head-mon");
        expect(await stateAt(1)).toEqual({ first: "mon" });
        await settled(tab);
        expect(await status()).toBe("Monday, the 1st");
        const laid = await parts();
        expect(laid.get("30")?.x).toBe(before.get("head-tue")?.x);
        expect(still(laid)).toEqual(still(before));
        // The 7th lies under Sunday's heading, in the cell its tap takes too.
        await tapOn("7");
        expect(await stateAt(2)).toEqual({ first: "sun" });
        await settled(tab);
        expect((await parts()).get("1")?.x).toBe(before.get("head-sun")?.x);
      }),
  );

  test(
    "lays the 1st by no key while the host takes every touch, its headings still parts",
    slow,
    async () => {
      const { scene } = named("cycle-month-key-dates.json");
      await open(scene, { learner_moves: false });
      const before = await parts();
      expect(before.has("head-mon")).toBe(true);
      const svg = (await widgetFrame(tab)).locator("svg").first();
      await svg.focus();
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      await quiet(tab);
      expect((await parts()).get("1")).toEqual(before.get("1"));
      // Once the learner makes the moves the same keys lay it.
      await tab.evaluate(() =>
        (globalThis as unknown as Page).host.notify("settings", { learner_moves: true }),
      );
      await quiet(tab);
      await svg.focus();
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toHaveProperty("first");
    },
  );

  test("leaves out the 29th of a month a fork's option takes for 28 days", slow, async () => {
    await openSegment(tab, {
      scenes: { fork: named("cycle-month-fork.json").scene },
      steps: [
        {
          scene: "fork",
          moves: [],
          fork: [28, 29].map((length, option) => ({ option, move: { suppose: { length } } })),
        },
      ],
    });
    await viewStep(tab, 0, 0);
    expect(await textsOf("missing")).toEqual(["29"]);
    expect((await saidOf(tab)).has("29")).toBe(true);
    // The answer, the five Fridays, takes the 29th back.
    await byHandle(tab, "show_answer", {});
    await settled(tab);
    expect(await textsOf("missing")).toEqual([]);
    await viewStep(tab, 0, 1);
    expect(await textsOf("missing")).toEqual([]);
  });

  describe("on Playwright's clock", () => {
    const paused = clocked(on);

    test("runs both hands on through the hour and writes its line as it lands", slow, async () => {
      const page = paused();
      const lines = async () =>
        (await widgetFrame(page)).locator("text.table-text").allTextContents();
      const hand = async (n: number) =>
        (await widgetFrame(page)).locator(".hand-long").nth(n).getAttribute("d");
      await openPaused(page, named("cycle-drift-key.json").scene);
      const start = [await hand(0), await hand(1)];
      await click(page, (await partsOf(page)).get("on"));
      await stateAtOn(page, 1, "the hour", POLL);
      await page.clock.runFor(HOP_MS / 2);
      expect(await hand(0)).not.toEqual(start[0]);
      expect(await hand(1)).not.toEqual(start[1]);
      expect(await lines()).toHaveLength(3);
      await page.clock.runFor(HOP_MS);
      await stood(page);
      expect((await lines()).slice(-3)).toEqual(["1", "12:00", "12:10"]);
    });
  });
});
