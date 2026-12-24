// The wheel of days in the bundle of cycle, in Chromium, WebKit and Firefox, opened by the test host
// as the platform's host opens it and played by touch on the parts the widget reports: step 4 of the
// lesson's key by «+7» and three taps of «+1» to the brief's state, its hops numbered from today
// and the strip Sun 1 to Tue 10, no day, gap, sheet or button moved; a hop past twenty days said
// under the panel; the months hopped past December;
// the fork's hop onto today, drawn and not numbered; the dates the peg reaches; a
// day chosen and let go, and by the keys; the tutor's highlights; the brief's sizes on a phone's
// panel, a sheet with no date writing its tag at 10 among them; the theme and the language; and
// the peg's motion run by Playwright's clock, a day a hop and a week once round in one motion. The
// vectors of the wheel are played by the shares beside the dial's. Every message the widget sends
// is held to the protocol by the test host. The engines are those the environment's ENGINES
// names, all three without it.

import { beforeAll, describe, expect, test } from "vitest";
import { type Box, parts as partsOf, quiet, settled, widgetFrame } from "../../template/harness.ts";
import { HOP_MS } from "../line/layout.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  laysSettings,
  openPaused,
  openSegment,
  POLL,
  stateAt as stateAtOn,
  stood,
  type Tab,
  viewStep,
} from "../play.engines.ts";
import { aDayInAHop, clocked, hopsNow, named, pegNow, saidOf } from "./play.engines.ts";

const slow = { timeout: 60_000 };

/** The parts no hop moves: every one but the peg and the strip's cells. */
const still = (at: Map<string, Box>) =>
  [...at].filter(([id]) => id !== "peg" && !id.startsWith("count-"));

const boxOf = ({ x, y, width, height }: Box) => ({ x, y, width, height });

bundleInEngines("cycle", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const hops = () => hopsNow(tab);
  const said = async () => (await frame()).locator("p.bar-said").textContent();

  test(
    "hops the key's peg by «+7» and three «+1» to the brief's state: 1 to 10 from today, the strip Sun 1 to Tue 10, nothing else moved",
    slow,
    async () => {
      await open(named("cycle-wheel-key.json").scene);
      const before = await parts();
      await tapOn("week");
      expect(await stateAt(1)).toEqual({ hops: 7 });
      for (let i = 0; i < 3; i++) await tapOn("on");
      expect(await stateAt(4)).toEqual({ hops: 10 });
      await settled(tab);
      expect(await hops()).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
      expect(await (await frame()).locator("circle.peg.start").count()).toBe(1);
      expect(await status()).toBe("Peg, Tuesday");
      const after = await parts();
      const strip = await saidOf(tab);
      expect(strip.get("count-1")?.label).toBe("Day 1 on, Sunday");
      expect(strip.get("count-10")?.label).toBe("Day 10 on, Tuesday");
      expect(after.has("count-11")).toBe(false);
      for (const [id, box] of still(before)) {
        expect(boxOf(after.get(id) as Box), id).toEqual(boxOf(box));
      }
      expect(after.get("peg")).not.toEqual(before.get("peg"));
    },
  );

  test(
    "says under the panel why a hop past twenty days is refused, and takes it away at the next state",
    slow,
    async () => {
      await open(named("cycle-wheel-key.json").scene);
      expect(await said()).toBe("");
      for (let i = 0; i < 2; i++) await tapOn("week");
      expect(await stateAt(2)).toEqual({ hops: 14 });
      await tapOn("week");
      await expect.poll(said).toBe("Twenty days from the start is as far as the peg goes.");
      expect(await status()).toBe("Twenty days from the start is as far as the peg goes.");
      await tapOn("back");
      expect(await stateAt(3)).toEqual({ hops: 13 });
      await expect.poll(said).toBe("");
      // A scene that plays no hop keeps no line.
      await open(named("cycle-wheel-riddle.json").scene);
      expect(await (await frame()).locator("p.bar-said:visible").count()).toBe(0);
    },
  );

  test(
    "folds the whole weeks of a count past twenty days: a cell a week, the days left numbered, and 31 days the furthest",
    slow,
    async () => {
      await open(named("cycle-wheel-weeks-key.json").scene);
      await tapOn("on");
      for (let i = 0; i < 3; i++) await tapOn("week");
      for (let i = 0; i < 4; i++) await tapOn("on");
      expect(await stateAt(8)).toEqual({ hops: 26 });
      await settled(tab);
      expect(await hops()).toEqual(["22", "23", "24", "25"]);
      const f = await frame();
      expect(await f.locator("rect.count.week").count()).toBe(3);
      expect(await f.locator("text.count-number").allTextContents()).toEqual([
        "7",
        "14",
        "21",
        "22",
        "23",
        "24",
        "25",
      ]);
      const strip = await saidOf(tab);
      expect(strip.get("count-14")?.label).toBe("Week 2, day 14 on, Friday");
      expect(strip.get("count-25")?.label).toBe("Day 25 on, Tuesday");
      expect(strip.has("count-13")).toBe(false);
      await tapOn("week");
      await expect.poll(said).toBe("No further than 31 days from the start.");
      await tapOn("back");
      expect(await stateAt(9)).toEqual({ hops: 25 });
    },
  );

  test(
    "folds all the whole weeks past a month into one cell, numbers the days left alone, and goes a year",
    slow,
    async () => {
      await open(named("cycle-far-fork.json").scene);
      for (let i = 0; i < 8; i++) await tapOn("week");
      for (let i = 0; i < 2; i++) await tapOn("on");
      expect(await stateAt(10)).toEqual({ hops: 58 });
      await settled(tab);
      const f = await frame();
      expect(await hops()).toEqual(["57", "58"]);
      expect(await f.locator("rect.count.week").count()).toBe(1);
      expect(await f.locator("text.count-weeks").textContent()).toBe("8 × 7");
      expect(await f.locator("text.count-number").allTextContents()).toEqual(["57", "58"]);
      const strip = await saidOf(tab);
      expect(strip.get("count-56")?.label).toBe("Weeks: 8, day 56 on, Friday");
      expect(await call("hop", { by: 304 }, 10, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      expect(await stateAt(11)).toEqual({ hops: 362 });
      await tapOn("week");
      await expect.poll(said).toBe("No further than 365 days from the start.");
    },
  );

  test(
    "keeps the room of a mark of a date reached that a lesson's step hides, and shows it with no part moved",
    slow,
    async () => {
      const { scene } = named("cycle-far-key.json");
      const step = { scene: "key", moves: [] };
      await openSegment(tab, {
        scenes: { key: scene },
        steps: [{ ...step, hidden: ["date-fri"] }, step],
      });
      const before = await parts();
      const tag = async () => (await frame()).locator("text.reached-tag").allTextContents();
      expect(await tag()).toEqual([]);
      expect(before.has("date-fri")).toBe(false);
      await viewStep(tab, 1);
      const after = await parts();
      expect(await tag()).toEqual(["5 April"]);
      expect(after.has("date-fri")).toBe(true);
      for (const [id, box] of before) expect(boxOf(after.get(id) as Box), id).toEqual(boxOf(box));
    },
  );

  test(
    "hops the wheel of the months past December to the badge's month, and refuses the twenty-first",
    slow,
    async () => {
      await open(named("calendar-swim-badge-five-months.json").scene);
      const before = await parts();
      for (let i = 0; i < 5; i++) await tapOn("on");
      expect(await stateAt(5)).toEqual({ hops: 5 });
      await settled(tab);
      expect(await hops()).toEqual(["1", "2", "3", "4", "5"]);
      expect(await status()).toBe("Peg, March");
      expect((await saidOf(tab)).get("count-3")?.label).toBe("Month 3 on, January");
      const after = await parts();
      for (const [id, box] of still(before)) {
        expect(boxOf(after.get(id) as Box), id).toEqual(boxOf(box));
      }
      expect(await call("hop", { by: 15 }, 5, 6)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      await tapOn("on");
      await expect.poll(said).toBe("Twenty months from the start is as far as the peg goes.");
    },
  );

  test(
    "draws the fork's hop onto today and numbers the next, and hops back counted back from today",
    slow,
    async () => {
      await open(named("cycle-wheel-fork.json").scene);
      await tapOn("on");
      expect(await stateAt(1)).toEqual({ hops: 1 });
      await settled(tab);
      expect(await hops()).toEqual([]);
      expect(await status()).toBe("Peg, Tuesday");
      await tapOn("on");
      expect(await stateAt(2)).toEqual({ hops: 2 });
      await settled(tab);
      expect(await hops()).toEqual(["1"]);
      for (let i = 0; i < 4; i++) await tapOn("back");
      expect(await stateAt(6)).toEqual({ hops: -2 });
      await settled(tab);
      // Back from yesterday's sheet: Sunday is 2 days before today, Saturday 3.
      expect(await hops()).toEqual(["2", "3"]);
      expect((await saidOf(tab)).get("count-3")?.label).toBe("Day 3 back, Saturday");
    },
  );

  test(
    "writes the date the peg reaches on it and in the strip, beside the sheet asked",
    slow,
    async () => {
      await open(named("calendar-trip-second-sheet.json").scene);
      await tapOn("week");
      expect(await stateAt(1)).toEqual({ hops: 7 });
      await settled(tab);
      const f = await frame();
      expect(await f.locator("text.peg-date").textContent()).toBe("13");
      expect(await f.locator("text.count-number").allTextContents()).toEqual([
        "7",
        "8",
        "9",
        "10",
        "11",
        "12",
        "13",
      ]);
      const at = await saidOf(tab);
      expect(at.get("sheet-asked")?.label).toBe("Sheet trip, 18");
      expect(await status()).toBe("Peg, Friday, 13");
    },
  );

  test(
    "chooses a day by a tap, another in its place, lets it go, and plays by the keys",
    slow,
    async () => {
      await open(named("cycle-wheel-riddle.json").scene);
      const f = await frame();
      await tapOn("fri");
      expect(await stateAt(1)).toEqual({ chosen: "fri" });
      await tapOn("sat");
      expect(await stateAt(2)).toEqual({ chosen: "sat" });
      expect(await status()).toBe("Saturday, chosen");
      await f.locator("rect.chosen").waitFor();
      await tapOn("sat");
      expect(await stateAt(3)).toEqual({ chosen: null });
      await f.locator("rect.chosen").waitFor({ state: "detached" });
      await f.locator("main.cycle > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Monday");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("End");
      expect(await status()).toBe("Sunday");
      await tab.keyboard.press("Enter");
      expect(await stateAt(4)).toEqual({ chosen: "sun" });
      await f.locator("body").dispatchEvent("keydown", { key: "z", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(5)).toEqual({ chosen: null });
    },
  );

  test(
    "marks the parts the tutor highlights: a day by a pill, a gap along its outline, the peg by a ring, a button",
    slow,
    async () => {
      await open(named("cycle-wheel-key.json").scene);
      const hinted = ["sat", "sat-sun", "peg", "week"];
      expect(await call("highlight", { parts: hinted }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const f = await frame();
      await f.locator(".mark.highlight").first().waitFor();
      expect(await f.locator("rect.mark.highlight").count()).toBe(2);
      expect(await f.locator("path.mark.highlight").count()).toBe(1);
      expect(await f.locator("circle.mark.highlight").count()).toBe(1);
    },
  );

  test(
    "lays the phone's sizes on a panel of 298: the pills a finger's target, the sheet with no date, the buttons 44 by 36, the cells 28 by 32",
    slow,
    async () => {
      await open(named("cycle-wheel-key.json").scene);
      await tapOn("on");
      await stateAt(1);
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        const sat = at.get("sat") as Box;
        // Smaller as a whole, so that the buttons stand in sight with it; the sheet, with no date,
        // writes its tag at 10 in its middle.
        expect(sat.width).toBeCloseTo(56 * 0.86, 0);
        expect((at.get("sheet-sat") as Box).width).toBeCloseTo(38, 0);
        expect(
          Number(await (await frame()).locator("text.sheet-tag").getAttribute("font-size")),
        ).toBe(10);
        expect(sat.height).toBeGreaterThanOrEqual(24);
        expect((at.get("week") as Box).width).toBeCloseTo(44, 0);
        expect((at.get("week") as Box).height).toBeCloseTo(36, 0);
        expect((at.get("count-1") as Box).width).toBeCloseTo(28, 0);
        expect((at.get("count-1") as Box).height).toBeCloseTo(32, 0);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("cycle-wheel-key.json").scene);
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('svg[aria-label^="Дни недели."]'),
    );
    expect(dark).not.toBe(light);
  });

  // The peg's motion run by Playwright's clock.
  describe("with the clock", () => {
    const pageOf = clocked(on);

    test(
      "hops the peg a day in a hop's time, its number written as it lands, the parts reported where they stand",
      slow,
      async () => aDayInAHop(pageOf(), named("cycle-wheel-key.json").scene),
    );

    test(
      "runs «+7» once round in one hop's time, its seven numbers written together as it lands",
      slow,
      async () => {
        const page = pageOf();
        await openPaused(page, named("cycle-wheel-key.json").scene);
        const start = await pegNow(page);
        await click(page, (await partsOf(page)).get("week"));
        await stateAtOn(page, 1, "the week", POLL);
        await page.clock.runFor(HOP_MS / 2);
        expect(await pegNow(page)).not.toEqual(start);
        expect(await hopsNow(page)).toEqual([]);
        await page.clock.runFor(HOP_MS);
        await stood(page);
        expect(await hopsNow(page)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
        const [x, y] = await pegNow(page);
        expect(x).toBeCloseTo(start[0] as number);
        expect(y).toBeCloseTo(start[1] as number);
      },
    );
  });
});
