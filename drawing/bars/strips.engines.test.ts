// The bundle of bars over strips in Chromium, WebKit and Firefox, opened by the test host as the
// platform's host opens it and played by touch on the parts the widget reports: every target a
// finger's size on a phone's panel; the bags of the lesson of equal groups cut by taps, a cut past
// the last full one refused in words, the undo's button and the option; the keys, whose cursor
// stays on what does the same; a number supposed by its handle, the brace it breaks ringed, and the
// answer the tutor shows; the settings; and a lesson's segment whose steps lay strips and things in
// turn. The scene vectors themselves are played by the files of their shares. The engines are those
// the environment's ENGINES names, all three without it.
import { beforeAll, expect, test } from "vitest";
import { bars } from "../../kinds/bars/index.ts";
import { isStrips } from "../../kinds/bars/modes.ts";
import type { StripsState } from "../../kinds/bars/stripsKind.ts";
import { quiet, messages as sentBy, settled, widgetFrame } from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  laysSettings,
  openSegment,
  playedIn,
  type Tab,
  undoKeys,
  viewStep,
} from "../play.engines.ts";
import { named, vectors } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";
import { LEAST, stripsLayout } from "./strips.ts";
import { stripsTargets } from "./stripsGesture.ts";

const slow = { timeout: 60_000 };
// A test that opens every vector of strips in turn takes longer with each new one.
const everyVector = { timeout: 300_000 };

/** The width of the widget's panel on a phone, in CSS pixels. */
const PHONE = 298;

const bags = () => named("equal-groups-3-bags.json").scene;
const beads = () => named("fractions-3-beads.json").scene;
const fork = () => named("equal-groups-3-fork.json").scene;

bundleInEngines("bars", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const said = async () => (await widgetFrame(tab)).locator("p.bar-said").textContent();

  test("gives every target of strips a finger's size on a phone's panel", everyVector, async () => {
    for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
      const read = bars.read(vector.scene);
      if (!read.ok || !isStrips(read.scene)) continue;
      await open(vector.scene, { seed: vector.seed });
      const wide = await frameWidth(tab, `${PHONE}px`);
      try {
        await quiet(tab);
        const at = await parts();
        const start = (vector.start as { state: StripsState }).state;
        for (const { id } of stripsTargets(
          stripsLayout(read.scene, start, PHONE, { lang: "en" }),
        )) {
          expect(at.get(id)?.width, `${file}: ${id}`).toBeGreaterThanOrEqual(LEAST - 0.5);
          expect(at.get(id)?.height, `${file}: ${id}`).toBeGreaterThanOrEqual(LEAST - 0.5);
        }
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    }
  });

  test(
    "cuts the buns into bags by taps, refuses a bag past the last full one in words, and takes a cut back by the button",
    slow,
    async () => {
      await open(bags());
      const before = (await parts()).get("buns");
      for (let n = 1; n <= 7; n++) {
        await tapOn("cut-buns");
        expect(await stateAt(n)).toEqual({ cuts: { buns: n }, chosen: null });
      }
      expect((await parts()).get("buns-rest")).toBeDefined();
      expect((await parts()).get("buns")).toEqual(before);
      await tapOn("cut-buns");
      await expect.poll(said).toBe("Only 1 is left: a piece holds 5.");
      expect(await states()).toHaveLength(7);
      await tapOn("option-8");
      expect(await stateAt(8)).toEqual({ cuts: { buns: 7 }, chosen: "8" });
      await expect.poll(said).toBe("");
      await tapOn("undo");
      expect(await stateAt(9)).toEqual({ cuts: { buns: 7 }, chosen: null });
      await tapOn("undo");
      expect(await stateAt(10)).toEqual({ cuts: { buns: 6 }, chosen: null });
    },
  );

  test(
    "cuts and crosses out by keys, the cursor staying on what does the same after a move",
    slow,
    async () => {
      await open(beads());
      const frame = await widgetFrame(tab);
      await frame.locator("main.bars > svg").focus();
      // With nothing cut the button leads the targets; a cut's parts then stand before it.
      await tab.keyboard.press("Home");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ cuts: { beads: [0] }, chosen: null });
      await tab.keyboard.press("Enter");
      await expect.poll(said).toBe("First cross out a part that is taken.");
      await tab.keyboard.press("Home");
      await tab.keyboard.press(" ");
      expect(await stateAt(2)).toEqual({ cuts: { beads: [1] }, chosen: null });
      await expect.poll(said).toBe("");
      await undoKeys(tab);
      expect(await stateAt(3)).toEqual({ cuts: { beads: [0] }, chosen: null });
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
    },
  );

  test(
    "rings the brace that a number supposed breaks, and shows the answer at the one that asks",
    slow,
    async () => {
      await open(fork());
      const frame = await widgetFrame(tab);
      expect(await call("suppose", { of: "asked", number: 64 }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await frame.locator("rect.strip-broken").waitFor();
      expect(await stateAt(1)).toMatchObject({ supposed: { asked: 64 } });
      expect(await call("suppose", { of: "unit", number: 20 }, 1, 2)).toMatchObject({
        result: { outcome: "done" },
      });
      await frame.locator("rect.strip-broken").waitFor({ state: "detached" });
      expect(await call("show_answer", {}, 2, 3)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("text.brace-number.answer").waitFor();
      expect(await frame.locator("text.brace-number.answer").textContent()).toBe("140");
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(bags());
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('svg[aria-label^="Полоски из равных частей."]'),
    );
    expect(dark).not.toBe(light);
  });

  test(
    "lays strips and things in turn as a lesson's views bring scenes of either, each panel gone with its listening",
    slow,
    async () => {
      await openSegment(
        tab,
        {
          scenes: { bags: bags(), key: named("bars-lesson-key.json").scene },
          steps: [
            { scene: "bags", moves: [] },
            { scene: "key", moves: [] },
            { scene: "bags", moves: [{ cut: { bar: "buns", count: 2 } }] },
          ],
        },
        { mode: "child" },
      );
      const frame = await widgetFrame(tab);
      const last = async () => (await states()).at(-1)?.params?.state;
      await frame.locator("main.bars > svg").focus();
      await viewStep(tab, 1);
      expect(await frame.locator("main.bars > svg").count()).toBe(1);
      expect(await frame.locator("rect.strip-whole").count()).toBe(0);
      expect((await parts()).get("yard-1")).toBeDefined();
      await tapOn("option-5");
      await quiet(tab);
      expect(await last()).toEqual({ chosen: "5" });
      await viewStep(tab, 2);
      expect(await frame.locator("main.bars > svg").count()).toBe(1);
      await frame.locator("rect.strip-whole").waitFor();
      expect(await last()).toEqual({ cuts: { buns: 2 }, chosen: null });
      const count = (await states()).length;
      await tapOn("cut-buns");
      await quiet(tab);
      expect(await last()).toEqual({ cuts: { buns: 3 }, chosen: null });
      // One undo, by the one panel that listens.
      await undoKeys(tab);
      await quiet(tab);
      expect(await last()).toEqual({ cuts: { buns: 2 }, chosen: null });
      expect(await states()).toHaveLength(count + 2);
      expect(await status()).toBeDefined();
    },
  );
});
