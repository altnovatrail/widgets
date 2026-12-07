// A month's page and a strip of dates in the bundle of cycle, in Chromium, WebKit and Firefox,
// opened by the test host as the platform's host opens it and played by touch on the parts the
// widget reports: the fish's week by «+7», one row down onto the blot, its trail numbered 1 to 7
// and no date, heading or button moved; a hop off the dates said under the panel; the names hidden
// behind a "?" and a red day; a strip in one row at the test host's width and in rows of seven on a
// phone's panel, the brief's sizes there; the tutor's highlights; the theme and the language; and
// the peg's motion run by Playwright's clock, a day a hop and «+7» a row down in one. The vectors
// of a page and a strip are played by the shares beside the dial's and the wheel's. Every message
// the widget sends is held to the protocol by the test host. The engines are those the
// environment's ENGINES names, all three without it.

import { beforeAll, describe, expect, test } from "vitest";
import { type Box, parts as partsOf, quiet, settled, widgetFrame } from "../../template/harness.ts";
import { HOP_MS } from "../line/layout.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  laysSettings,
  openPaused,
  POLL,
  stateAt as stateAtOn,
  stood,
  type Tab,
} from "../play.engines.ts";
import { aDayInAHop, clocked, hopsNow, named, pegNow, saidOf } from "./play.engines.ts";

const slow = { timeout: 60_000 };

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
    "hops the fish's peg a week by «+7», one row down onto the blot, the trail 1 to 7, nothing else moved",
    slow,
    async () => {
      await open(named("calendar-fish-feed-one-row.json").scene);
      const before = await parts();
      const f = await frame();
      expect(await f.locator("g.thing").count()).toBe(1);
      expect(await f.locator("g.blot").count()).toBe(3);
      await tapOn("week");
      expect(await stateAt(1)).toEqual({ hops: 7 });
      await settled(tab);
      expect(await hops()).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
      expect(await f.locator("circle.peg.start").count()).toBe(1);
      expect(await status()).toBe("Pip's peg, blot");
      const after = await parts();
      const peg = after.get("peg") as Box;
      const eighteen = after.get("18") as Box;
      expect(peg.x).toBeGreaterThanOrEqual(eighteen.x);
      expect(peg.y).toBeGreaterThanOrEqual(eighteen.y);
      expect((before.get("peg") as Box).x).toBeCloseTo(peg.x, 0);
      for (const [id, box] of before) {
        if (id !== "peg") expect(boxOf(after.get(id) as Box), id).toEqual(boxOf(box));
      }
      expect((await saidOf(tab)).get("12")?.label).toBe("12");
      await tapOn("back");
      expect(await stateAt(2)).toEqual({ hops: 6 });
      expect(await status()).toBe("Pip's peg, blot");
    },
  );

  test(
    "says under the panel that the peg stays on the dates, and takes it away at the next state",
    slow,
    async () => {
      await open(named("cycle-page-cases.json").scene);
      expect(await said()).toBe("");
      for (let i = 0; i < 2; i++) await tapOn("week");
      expect(await stateAt(2)).toEqual({ hops: 14 });
      await tapOn("on");
      await expect.poll(said).toBe("The peg stays on the dates.");
      expect(await status()).toBe("The peg stays on the dates.");
      await tapOn("back");
      expect(await stateAt(3)).toEqual({ hops: 13 });
      await expect.poll(said).toBe("");
      // A page only to look at keeps no line, and takes no tap.
      await open(named("calendar-cousin-red-day.json").scene);
      const f = await frame();
      expect(await f.locator("p.bar-said:visible").count()).toBe(0);
      expect(await f.locator("svg").getAttribute("role")).toBe("img");
    },
  );

  test('hides the names asked behind a "?" and fills the red day', slow, async () => {
    await open(named("calendar-hidden-names-twentieth.json").scene);
    let f = await frame();
    expect(await f.locator("text.head-asked").allTextContents()).toEqual(["?", "?", "?"]);
    const at = await saidOf(tab);
    expect(at.get("head-fri")?.label).toBe("Column 5, ?");
    expect(at.get("head-thu")?.label).toBe("Thursday");
    expect(at.get("week-3")?.label).toBe("Week 3");
    await open(named("calendar-cousin-red-day.json").scene);
    f = await frame();
    expect(await f.locator("rect.date-fill.red").count()).toBe(1);
    expect(await f.locator("text.date-number.on-red").textContent()).toBe("18");
    expect((await saidOf(tab)).get("18")?.label).toBe("18, red");
  });

  test(
    "lays a strip in one row at the host's width, and in rows of seven at the brief's sizes on a phone's panel",
    slow,
    async () => {
      await open(named("calendar-kite-fair-date.json").scene);
      let at = await parts();
      const ys = (m: Map<string, Box>) =>
        new Set(Array.from({ length: 14 }, (_, i) => Math.round((m.get(`${6 + i}`) as Box).y)));
      expect(ys(at).size).toBe(1);
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        at = await parts();
        expect(ys(at).size).toBe(2);
        expect((at.get("6") as Box).width).toBeCloseTo(40, 0);
        expect((at.get("6") as Box).height).toBeCloseTo(32, 0);
        expect((at.get("on") as Box).width).toBeCloseTo(44, 0);
        expect((at.get("on") as Box).height).toBeCloseTo(36, 0);
        await tapOn("on");
        expect(await stateAt(1)).toEqual({ hops: 1 });
        expect(await status()).toBe("Pip's peg, 12");
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "marks the parts the tutor highlights: the peg by a ring, a date, a heading and a button by a rectangle",
    slow,
    async () => {
      await open(named("calendar-fish-feed-one-row.json").scene);
      const hinted = ["peg", "18", "head-thu", "week"];
      expect(await call("highlight", { parts: hinted }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const f = await frame();
      await f.locator(".mark.highlight").first().waitFor();
      expect(await f.locator("rect.mark.highlight").count()).toBe(3);
      expect(await f.locator("circle.mark.highlight").count()).toBe(1);
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("calendar-fish-feed-one-row.json").scene);
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('svg[aria-label^="Страница месяца."]'),
    );
    expect(dark).not.toBe(light);
  });

  // The peg's motion run by Playwright's clock.
  describe("with the clock", () => {
    const pageOf = clocked(on);

    test(
      "hops the peg to the next date in a hop's time, its number written as it lands",
      slow,
      async () => aDayInAHop(pageOf(), named("calendar-fish-feed-one-row.json").scene),
    );

    test(
      "runs «+7» a row down in one hop's time, bent aside on its way, its seven numbers written as it lands",
      slow,
      async () => {
        const page = pageOf();
        await openPaused(page, named("calendar-fish-feed-one-row.json").scene);
        const [x0, y0] = (await pegNow(page)) as [number, number];
        await click(page, (await partsOf(page)).get("week"));
        await stateAtOn(page, 1, "the week", POLL);
        await page.clock.runFor(HOP_MS / 2);
        const [xHalf, yHalf] = (await pegNow(page)) as [number, number];
        expect(xHalf).toBeGreaterThan(x0);
        expect(yHalf).toBeGreaterThan(y0);
        expect(await hopsNow(page)).toEqual([]);
        await page.clock.runFor(HOP_MS);
        await stood(page);
        expect(await hopsNow(page)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
        const [x, y] = (await pegNow(page)) as [number, number];
        expect(x).toBeCloseTo(x0);
        expect(y).toBeGreaterThan(yHalf);
      },
    );
  });
});
