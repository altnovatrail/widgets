// The wheel of days in the bundle of cycle, in Chromium, WebKit and Firefox, opened by the test host
// as the platform's host opens it and played by touch on the parts the widget reports: step 4 of the
// lesson's key by «+7» and three taps of «+1» to the brief's state, its hops numbered from today
// and the strip Sun 1 to Tue 10, no day, gap, sheet or button moved; a hop past twenty days said
// under the panel; the fork's hop onto today, drawn and not numbered; the dates the peg reaches; a
// day chosen and let go, and by the keys; the tutor's highlights; the brief's sizes on a phone's
// panel; the theme and the language; and the peg's motion run by Playwright's clock, a day a hop and
// a week once round in one motion. The vectors of the wheel are played by the shares beside the
// dial's. Every message the widget sends is held to the protocol by the test host. The engines are
// those the environment's ENGINES names, all three without it.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import {
  type Box,
  conformance,
  parts as partsOf,
  quiet,
  messages as sentBy,
  settled,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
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
import { named } from "./play.engines.ts";

type Said = { readonly id: string; readonly label: string };

/** What the widget last reported of each part: its label. */
async function saidOf(page: Tab): Promise<Map<string, Said>> {
  const last = [...(await sentBy(page))]
    .reverse()
    .find((m) => Array.isArray(m.params?.parts) || Array.isArray(m.result?.parts));
  const list = (last?.params?.parts ?? last?.result?.parts ?? []) as Said[];
  return new Map(list.map((part) => [part.id, part]));
}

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
  const hops = async () => (await frame()).locator("text.hop").allTextContents();
  const said = async () => (await frame()).locator("p.bar-said").textContent();

  test(
    "hops the key's peg by «+7» and three «+1» to the brief's state: 1 to 10 from today, the strip Sun 1 to Tue 10, nothing else moved",
    slow,
    async () => {
      await open(named("cycle-wheel-key.json").scene);
      const before = await parts();
      await tapOn("week");
      expect(await stateAt(1)).toEqual({ hops: 7, chosen: null });
      for (let i = 0; i < 3; i++) await tapOn("on");
      expect(await stateAt(4)).toEqual({ hops: 10, chosen: null });
      await settled(tab);
      expect(await hops()).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
      expect(await (await frame()).locator("circle.peg.start").count()).toBe(1);
      expect(await status()).toBe("Pip's peg, Tuesday");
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
      expect(await stateAt(2)).toEqual({ hops: 14, chosen: null });
      await tapOn("week");
      await expect.poll(said).toBe("Twenty days from the start is as far as the peg goes.");
      expect(await status()).toBe("Twenty days from the start is as far as the peg goes.");
      await tapOn("back");
      expect(await stateAt(3)).toEqual({ hops: 13, chosen: null });
      await expect.poll(said).toBe("");
      // A scene that plays no hop keeps no line.
      await open(named("cycle-wheel-riddle.json").scene);
      expect(await (await frame()).locator("p.bar-said:visible").count()).toBe(0);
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
      expect(await status()).toBe("Pip's peg, Tuesday");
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
      expect(await status()).toBe("Pip's peg, Friday, 13");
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
    "lays the brief's sizes on a phone's panel of 298: the pills a finger's target, the buttons 44 by 36, the cells 28 by 32",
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
        // Smaller as a whole, its sheet by Saturday at its side.
        expect(sat.width).toBeCloseTo(56 * 0.905, 0);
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

  // The peg's motion run by Playwright's clock, in a browser of its own, since the clock once
  // installed stays for the page's life.
  describe("with the clock", () => {
    let clocked: TestHost;
    let page: Tab;

    beforeAll(async () => {
      clocked = await on.launch();
      page = clocked.tab;
      await page.clock.install({ time: 1_000_000 });
    }, 60_000);

    afterAll(async () => {
      await clocked?.browser.close();
    });

    afterEach(async () => {
      expect(await conformance(page, "cycle")).toEqual([]);
    });

    const peg = async () => {
      const f = await widgetFrame(page);
      const disc = f.locator("circle.peg:not(.start)");
      return [await disc.getAttribute("cx"), await disc.getAttribute("cy")].map(Number);
    };
    const numbers = async () => (await widgetFrame(page)).locator("text.hop").allTextContents();

    test(
      "hops the peg a day in a hop's time, its number written as it lands, the parts reported where they stand",
      slow,
      async () => {
        await openPaused(page, named("cycle-wheel-key.json").scene);
        const start = await peg();
        await click(page, (await partsOf(page)).get("on"));
        await stateAtOn(page, 1, "the hop", POLL);
        const landing = (await partsOf(page)).get("peg");
        await page.clock.runFor(HOP_MS / 2);
        const half = await peg();
        expect(half).not.toEqual(start);
        expect(await numbers()).toEqual([]);
        await page.clock.runFor(HOP_MS);
        await stood(page);
        expect(await numbers()).toEqual(["1"]);
        expect(await peg()).not.toEqual(half);
        expect((await partsOf(page)).get("peg")).toEqual(landing);
      },
    );

    test(
      "runs «+7» once round in one hop's time, its seven numbers written together as it lands",
      slow,
      async () => {
        await openPaused(page, named("cycle-wheel-key.json").scene);
        const start = await peg();
        await click(page, (await partsOf(page)).get("week"));
        await stateAtOn(page, 1, "the week", POLL);
        await page.clock.runFor(HOP_MS / 2);
        expect(await peg()).not.toEqual(start);
        expect(await numbers()).toEqual([]);
        await page.clock.runFor(HOP_MS);
        await stood(page);
        expect(await numbers()).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
        const [x, y] = await peg();
        expect(x).toBeCloseTo(start[0] as number);
        expect(y).toBeCloseTo(start[1] as number);
      },
    );
  });
});
