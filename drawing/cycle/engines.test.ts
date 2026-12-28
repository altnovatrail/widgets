// The bundle of cycle in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size and every
// gap with its outline, a wheel's as a dial's; step 4 of the lesson's key turned by taps to the
// brief's state with the start faded and the hops numbered and no hour moved, a refusal said under
// the panel, a clock chosen and let go, the presses the panel takes, the keys, the tutor's camera
// and highlights, the settings, the brief's sizes on a phone's panel, and a hop's motion run by
// Playwright's clock. The wheel's own tests are wheel.engines.test.ts. The scene vectors
// themselves are played by the files of their shares, `vectors-<n>.engines.test.ts`, as
// play.engines.ts splits them. Every message the widget sends is held to the protocol by the test
// host. The engines are those the environment's ENGINES names, all three without it.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { cycle } from "../../kinds/cycle/index.ts";
import { onDial, onWheel, type Scene } from "../../kinds/cycle/kind.ts";
import { gapPart } from "../../kinds/cycle/wheel.ts";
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
  leavesButtons,
  type Message,
  openPaused,
  POLL,
  playedIn,
  pressing,
  stateAt as stateAtOn,
  stood,
  type Tab,
} from "../play.engines.ts";
import { type Target, targets, wheelTargets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";
import { wheelLayout } from "./wheel.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  const hop = { move: { hop: { clock: "A", by: 4 } }, state: {} };
  // A hop of four hours is four taps, each waited on.
  expect(weight({ sequences: [[hop, { move: { choose: "x" } }], []] })).toBe(7);
  // A peg's ten days on are a tap of «+7» and three of «+1» where the scene has «+7», else ten.
  const ten = [[{ move: { hop: { by: 10 } }, state: {} }]];
  expect(weight({ scene: { operations: { hop: { week: true } } }, sequences: ten })).toBe(6);
  expect(weight({ scene: { operations: { hop: {} } }, sequences: ten })).toBe(12);
});

/** The targets of a scene at the test host's width, and its gaps, each reported with its outline. */
function laidAt640(scene: Scene): { reach: readonly Target[]; gaps: string[] } {
  if (onWheel(scene)) {
    const l = wheelLayout(scene, 640);
    return { reach: wheelTargets(scene, l), gaps: l.gaps.map((g) => gapPart(scene.wheel, g.from)) };
  }
  if (!onDial(scene)) return { reach: [], gaps: [] };
  const l = layout(scene, 640);
  const parted = l.clocks.filter((clock) => clock.parted);
  return { reach: targets(l), gaps: parted.map((c) => `${c.clock.id}-12-1`) };
}

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 300_000 };

/** The parts no hop moves: every one but the hands. */
const still = (at: Map<string, Box>) =>
  [...at].filter(([id]) => !id.endsWith("-short") && !id.endsWith("-long"));

bundleInEngines("cycle", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const said = async () => (await frame()).locator("p.bar-said").textContent();

  pressing(on, {
    panel: "cycle",
    scene: named("cycle-lesson-riddle.json").scene,
    part: "p",
    mark: null,
  });

  leavesButtons(on, named("cycle-lesson-key.json").scene, /^A-(back|on)$/, ".button");
  leavesButtons(on, named("cycle-wheel-key.json").scene, /^(back|on|week)$/, ".button-face");
  leavesButtons(on, named("calendar-fish-feed-one-row.json").scene, /^(back|on|week)$/, ".button");
  leavesButtons(
    on,
    named("squares-and-powers-5-key.json").scene,
    /^(times|round(-\d+)?|on)$/,
    ".button, .button-face, .rounds-caption",
  );

  test(
    "gives every clock or day to choose and every button 24 by 24, every gap its outline, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "cycle", version: 0 });
        const read = cycle.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const { reach, gaps } = laidAt640(read.scene);
        const at = await parts();
        for (const t of reach) {
          expect(at.get(t.id)?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(at.get(t.id)?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
        for (const gap of gaps) {
          expect(at.get(gap)?.outline?.[0]?.length, `${file}: ${gap}`).toBe(4);
        }
      }
    },
  );

  test(
    "turns A four hours on by taps, the brief's step 4: the start faded, the hops numbered 1 to 4, no hour moved",
    slow,
    async () => {
      await open(named("cycle-lesson-key.json").scene);
      const before = await parts();
      for (let i = 1; i <= 4; i++) await tapOn("A-on");
      expect(await stateAt(4)).toEqual({ hops: { A: 4 }, chosen: null });
      await settled(tab);
      const f = await frame();
      expect(await f.locator("text.hop").allTextContents()).toEqual(["1", "2", "3", "4"]);
      expect(await f.locator("path.hand-short.start").count()).toBe(1);
      expect(await status()).toBe("Clock A, 9:30, now 1:30");
      const after = await parts();
      for (const [id, box] of still(before)) {
        const { x, y, width, height } = after.get(id) as Box;
        expect({ x, y, width, height }, id).toEqual({
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
        });
      }
      expect(after.get("A-short")).not.toEqual(before.get("A-short"));
    },
  );

  test(
    "says under the panel why a hop past a whole turn is refused, and takes it away at the next state",
    slow,
    async () => {
      await open(named("cycle-lesson-fork.json").scene);
      expect(await said()).toBe("");
      for (let i = 0; i < 12; i++) await tapOn("T-back");
      expect(await stateAt(12)).toEqual({ hops: { T: -12 } });
      await tapOn("T-back");
      await expect.poll(said).toBe("A whole turn from the start is as far as the clock goes.");
      expect(await status()).toBe("A whole turn from the start is as far as the clock goes.");
      expect(await states()).toHaveLength(12);
      await tapOn("T-on");
      expect(await stateAt(13)).toEqual({ hops: { T: -11 } });
      await expect.poll(said).toBe("");
      // A scene with no clock that turns keeps no line.
      await open(named("cycle-lesson-riddle.json").scene);
      expect(await (await frame()).locator("p.bar-said:visible").count()).toBe(0);
    },
  );

  test(
    "chooses a clock by a tap, another in its place, and lets it go at a second",
    slow,
    async () => {
      await open(named("cycle-lesson-riddle.json").scene);
      const f = await frame();
      await tapOn("s");
      expect(await stateAt(1)).toEqual({ chosen: "s" });
      await tapOn("p");
      expect(await stateAt(2)).toEqual({ chosen: "p" });
      expect(await status()).toBe("Clock p, 1:00, chosen");
      await f.locator("circle.chosen").waitFor();
      await tapOn("p");
      expect(await stateAt(3)).toEqual({ chosen: null });
      await f.locator("circle.chosen").waitFor({ state: "detached" });
    },
  );

  test(
    "plays by keys: the arrows walk the buttons and the clocks, Enter and Space tap, Ctrl and Z undo",
    slow,
    async () => {
      await open(named("cycle-lesson-key.json").scene);
      const f = await frame();
      await f.locator("main.cycle > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Clock A, 1 hour back");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Clock A, 1 hour on");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ hops: { A: 1 }, chosen: null });
      expect(await status()).toBe("Clock A, 9:30, now 10:30");
      await tab.keyboard.press("End");
      expect(await status()).toBe("Clock z, 1:00");
      expect(await f.locator("circle.mark.cursor").count()).toBe(1);
      await tab.keyboard.press(" ");
      expect(await stateAt(2)).toEqual({ hops: { A: 1 }, chosen: "z" });
      await f.locator("body").dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(3)).toEqual({ hops: { A: 1 }, chosen: null });
    },
  );

  test(
    "turns A five minutes a tap past 12, the brief's step 4: its hops numbered in minutes, the short hand gone on, and past two hours refused",
    slow,
    async () => {
      await open(named("cycle-minutes-key.json").scene);
      const before = await parts();
      const short = async () =>
        (await frame()).locator("path.hand-short:not(.start)").first().getAttribute("d");
      const started = await short();
      for (let i = 1; i <= 5; i++) await tapOn("A-on");
      expect(await stateAt(5)).toEqual({ hops: { A: 5 }, chosen: null });
      await settled(tab);
      const f = await frame();
      expect(await f.locator("text.hop").allTextContents()).toEqual(["5", "10", "15", "20", "25"]);
      expect(await status()).toBe("Clock A, 2:45, now 3:10");
      expect(await short()).not.toBe(started);
      const after = await parts();
      for (const [id, box] of still(before)) {
        const { x, y, width, height } = after.get(id) as Box;
        expect({ x, y, width, height }, id).toEqual({
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
        });
      }
      for (let i = 6; i <= 25; i++) await tapOn("A-on");
      await expect.poll(said).toBe("The clock goes no further than 2 hours from its start.");
      expect(await stateAt(24)).toEqual({ hops: { A: 24 }, chosen: null });
    },
  );

  test(
    "turns a clock by its four buttons, two hours and three fives back, no hour moved, and refuses the sixth hour and the thirteenth five",
    slow,
    async () => {
      await open(named("cycle-both-key.json").scene);
      const before = await parts();
      const f = await frame();
      expect(await f.locator("text.button-face").allTextContents()).toEqual([
        "◀ 5",
        "5 ▶",
        "◀ 1 h",
        "1 h ▶",
      ]);
      for (let i = 0; i < 2; i++) await tapOn("A-back-hour");
      for (let i = 0; i < 3; i++) await tapOn("A-back");
      expect(await stateAt(5)).toEqual({ hops: { A: { "60": -2, "5": -3 } } });
      await settled(tab);
      expect(await f.locator("text.hours").textContent()).toBe("2 h");
      expect(await f.locator("text.hop").allTextContents()).toEqual(["5", "10", "15"]);
      expect(await status()).toBe("Clock A, 1:15, now 11:00, 2 h back");
      const after = await parts();
      for (const [id, box] of still(before)) {
        const { x, y, width, height } = after.get(id) as Box;
        expect({ x, y, width, height }, id).toEqual({
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
        });
      }
      for (let i = 0; i < 4; i++) await tapOn("A-back-hour");
      await expect.poll(said).toBe("The clock goes no further than 5 hours from its start.");
      expect(await call("hop", { clock: "A", by: -9, minutes: 5 }, 8, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await tapOn("A-back");
      await expect.poll(said).toBe("That is a whole hour in fives: for an hour there is «1 h».");
      expect(await stateAt(9)).toEqual({ hops: { A: { "60": -5, "5": -12 } } });
    },
  );

  test(
    "shows the fork's clock supposed with its hour kept, its rim and tag off, and lets it go at the next hop",
    slow,
    async () => {
      await open(named("cycle-minutes-fork.json").scene);
      const f = await frame();
      expect(await call("suppose", { clock: "T", by: -6 }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      expect(await stateAt(1)).toMatchObject({ supposed: { clock: "T", by: -6 } });
      await settled(tab);
      expect(await f.locator("circle.off-rim").count()).toBe(1);
      expect(await f.locator("text.off-text").textContent()).toBe("doesn’t fit");
      await tapOn("T-back");
      expect(await stateAt(2)).toMatchObject({ hops: { T: -1 }, supposed: null });
      await settled(tab);
      expect(await f.locator("circle.off-rim").count()).toBe(0);
    },
  );

  test("turns its camera to a clock, takes a tap through it, and back", slow, async () => {
    await open(named("cycle-lesson-key.json").scene);
    const before = (await parts()).get("y") as Box;
    expect(await call("camera", { parts: ["y"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("y");
    expect(framed?.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ hops: { A: 0 }, chosen: "y" });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("y") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "marks the parts the tutor highlights: a gap and a hand along their outline, a clock by a ring, a button",
    slow,
    async () => {
      await open(named("cycle-lesson-key.json").scene);
      const hinted = ["A-9-10", "A-short", "y", "A-on"];
      expect(await call("highlight", { parts: hinted }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const f = await frame();
      await f.locator(".mark.highlight").first().waitFor();
      expect(await f.locator("path.mark.highlight").count()).toBe(2);
      expect(await f.locator("circle.mark.highlight").count()).toBe(1);
      expect(await f.locator("rect.mark.highlight").count()).toBe(1);
    },
  );

  test(
    "lays on a phone's panel of 298 clock A 185 across with its buttons at its foot in sight, the three to choose 91, the buttons 44 by 36",
    slow,
    async () => {
      await open(named("cycle-lesson-key.json").scene);
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        expect((at.get("A") as Box).width).toBeCloseTo(185, 0);
        expect((at.get("y") as Box).width).toBeCloseTo(91, 0);
        expect((at.get("A-on") as Box).width).toBeCloseTo(44, 0);
        expect((at.get("A-on") as Box).height).toBeCloseTo(36, 0);
        // At its foot, not under it: no lower than the room of the hops' numbers past its rim.
        const [a, button] = [at.get("A") as Box, at.get("A-on") as Box];
        expect(button.y + button.height).toBeCloseTo(a.y + 1.08 * a.height, 0);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("cycle-lesson-key.json").scene);
    const { light, dark } = await laysSettings(tab, (f) => f.locator('svg[aria-label^="Часы."]'));
    expect(dark).not.toBe(light);
  });

  // The hop run by Playwright's clock, in a browser of its own, since the clock once installed
  // stays for the page's life.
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

    const reported = async () =>
      ((await sentBy(page)) as Message[]).filter(
        (m) => m.method === "parts" || Array.isArray(m.result?.parts),
      );

    test(
      "hops the hands in a hop's time, the parts reported where they stand once it lands, and tells the host at its end",
      slow,
      async () => {
        await openPaused(page, named("cycle-lesson-key.json").scene);
        const f = await widgetFrame(page);
        // A, the clock that turns, is the top row's, laid first.
        const long = () => f.locator("path.hand-long:not(.start)").first().getAttribute("d");
        const start = await long();
        await click(page, (await partsOf(page)).get("A-on"));
        await stateAtOn(page, 1, "the hop", POLL);
        const sent = (await reported()).length;
        const right = await partsOf(page);
        expect((await reported()).at(-1)?.params?.moving).toBeUndefined();
        await page.clock.runFor(HOP_MS / 2);
        const half = await long();
        expect(half).not.toBe(start);
        expect(await f.locator("text.hop").count()).toBe(0);
        await page.clock.runFor(HOP_MS);
        await stood(page);
        expect(await f.locator("text.hop").allTextContents()).toEqual(["1"]);
        // Half past again, an hour on: the long hand stands where it stood.
        expect(await long()).toBe(start);
        expect((await reported()).length).toBeGreaterThan(sent);
        expect((await partsOf(page)).get("A-short")).toEqual(right.get("A-short"));
      },
    );
  });
});
