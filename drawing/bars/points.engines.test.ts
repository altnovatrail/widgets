// The bundle of bars over points in Chromium, WebKit and Firefox, opened by the test host as the
// platform's host opens it: every target a finger's size on a phone's panel; the throws of the
// lesson of two kinds swapped by taps and given back, the points beside them, and a swap that would
// take them below zero refused in words; the keys, whose cursor stays on a card that does the same;
// the answer the tutor shows; the settings; and a lesson's segment whose steps lay points and
// things in turn. The scene vectors themselves are played by the files of their shares.
import { beforeAll, expect, test } from "vitest";
import { bars } from "../../kinds/bars/index.ts";
import { isPoints } from "../../kinds/bars/modes.ts";
import type { PointsState } from "../../kinds/bars/points.ts";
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
import { pointsLayout, pointsTargets } from "./points.ts";
import { SAMPLE } from "./sample.ts";
import { LEAST } from "./strips.ts";

const slow = { timeout: 60_000 };

/** The width of the widget's panel on a phone, in CSS pixels. */
const PHONE = 298;

const key = () => named("legs-and-ears-4-key.json").scene;
const animals = () => named("legs-and-ears-animal-quiz-four-left-out.json").scene;
const quiz = () => named("points-quiz-left-out.json").scene;

bundleInEngines("bars", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, call } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const said = async () => (await frame()).locator("p.bar-said").textContent();
  const numbers = async () => (await frame()).locator("rect.cell + text").allTextContents();

  test("gives every target of points a finger's size on a phone's panel", slow, async () => {
    for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
      const read = bars.read(vector.scene);
      if (!read.ok || !isPoints(read.scene)) continue;
      await open(vector.scene, { seed: vector.seed });
      const wide = await frameWidth(tab, `${PHONE}px`);
      try {
        await quiet(tab);
        const at = await parts();
        const start = (vector.start as { state: PointsState }).state;
        for (const { id } of pointsTargets(
          pointsLayout(read.scene, start, PHONE, { lang: "en" }),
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
    "swaps throws by taps with their points beside, gives one back, and refuses the one past the last point",
    slow,
    async () => {
      await open(key());
      const before = (await parts()).get("miss");
      await tapOn("hit-7");
      expect(await stateAt(1)).toEqual({ swapped: 1 });
      expect(await numbers()).toEqual(["47"]);
      await tapOn("hit-1");
      await tapOn("miss-1");
      expect(await stateAt(3)).toEqual({ swapped: 1 });
      expect((await parts()).get("miss")).toEqual(before);
      expect(await call("swap", { count: 6 }, 3, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await quiet(tab);
      expect(await numbers()).toEqual(["5"]);
      const count = (await states()).length;
      await tapOn("hit-1");
      await expect.poll(said).toBe("There is not enough left to take away.");
      expect(await states()).toHaveLength(count);
      await undoKeys(tab);
      await expect.poll(said).toBe("");
    },
  );

  test("swaps by keys, the cursor staying on a card that does the same", slow, async () => {
    await open(quiz());
    await (await frame()).locator("main.bars > svg").focus();
    await tab.keyboard.press("Home");
    for (let i = 0; i < 9; i++) await tab.keyboard.press("ArrowRight");
    await tab.keyboard.press("Enter");
    expect(await stateAt(1)).toEqual({ swapped: 1, chosen: null });
    await tab.keyboard.press("Enter");
    expect(await stateAt(2)).toEqual({ swapped: 2, chosen: null });
    expect(await (await frame()).locator("rect.mark.cursor").count()).toBe(1);
    expect(await call("show_answer", {}, 2, 1)).toMatchObject({ result: { outcome: "done" } });
    await (await frame()).locator("text.brace-number.answer").waitFor();
    expect(await (await frame()).locator("text.brace-number.answer").textContent()).toBe("8");
    expect(await (await frame()).locator("rect.mark.answer").count()).toBe(1);
  });

  test("swaps a card of either line of a row, and gives one back by a tap", slow, async () => {
    await open(animals());
    const wide = await frameWidth(tab, `${PHONE}px`);
    try {
      await quiet(tab);
      const kept = (await parts()).get("none-4");
      await tapOn("right-20");
      await tapOn("right-3");
      expect(await stateAt(2)).toEqual({ swapped: 2 });
      expect(await call("swap", { count: 10 }, 2, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await quiet(tab);
      const at = await parts();
      expect([at.has("wrong-12"), at.has("right-9")]).toEqual([true, false]);
      expect(at.get("none-4")).toEqual(kept);
      await tapOn("wrong-12");
      expect(await stateAt(4)).toEqual({ swapped: 11 });
    } finally {
      await frameWidth(tab, wide);
      await settled(tab);
    }
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('svg[aria-label^="Карточки двух видов"]'),
    );
    expect(dark).not.toBe(light);
  });

  test(
    "lays points and things in turn as a lesson's views bring scenes of either",
    slow,
    async () => {
      await openSegment(
        tab,
        {
          scenes: { key: key(), things: named("bars-lesson-key.json").scene },
          steps: [
            { scene: "things", moves: [] },
            { scene: "key", moves: [{ swap: { count: 3 } }], hidden: ["sum"] },
            { scene: "things", moves: [] },
          ],
        },
        { mode: "child" },
      );
      await viewStep(tab, 1);
      await quiet(tab);
      const laid = await parts();
      expect([laid.has("miss-3"), laid.has("miss-4"), laid.has("sum")]).toEqual([
        true,
        false,
        false,
      ]);
      await tapOn("hit-6");
      await quiet(tab);
      expect((await states()).at(-1)?.params?.state).toEqual({ swapped: 4 });
      await viewStep(tab, 2);
      await quiet(tab);
      expect((await parts()).has("yard-1")).toBe(true);
      expect(await (await frame()).locator("rect.point-card").count()).toBe(0);
    },
  );
});
