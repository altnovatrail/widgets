// The bundle of bars over two plans and over a job in Chromium, WebKit and Firefox, opened by the
// test host as the platform's host opens it: every target a finger's size on a phone's panel; those
// who get laid one by one, till both strips end alike, a tap refused in words and one taken back; a
// job cut and played by the hour, and one played before its cut refused by the name of who does no
// whole number of parts; a number supposed by the tutor, ringed and let go; the answer it shows; the
// keys, whose cursor stays on the button; the settings; and a lesson's segment whose steps lay
// either mode in turn. The scene vectors themselves are played by the files of their shares.
import { beforeAll, expect, test } from "vitest";
import { bars } from "../../kinds/bars/index.ts";
import { isJob, isPlans } from "../../kinds/bars/modes.ts";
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
import { jobPanel } from "./jobShown.ts";
import { plansPanel } from "./plansShown.ts";
import { named, vectors } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";
import { LEAST } from "./strips.ts";

const slow = { timeout: 60_000 };

/** The width of the widget's panel on a phone, in CSS pixels. */
const PHONE = 298;

const sweets = () => named("excess-deficit-5-key-children.json").scene;
const fork = () => named("excess-deficit-5-fork.json").scene;
const tank = () => named("work-rate-5-key-hours.json").scene;
const pumps = () => named("work-rate-5-fork.json").scene;

bundleInEngines("bars", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, call } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const said = async () => (await frame()).locator("p.bar-said").textContent();
  const count = async (look: string) => (await frame()).locator(look).count();

  test("gives every target of two plans and of a job a finger's size on a phone's panel", {
    timeout: 120_000,
  }, async () => {
    for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
      const read = bars.read(vector.scene);
      if (!read.ok) continue;
      const { scene } = read;
      const lang = { lang: "en" } as const;
      let targets: readonly { readonly id: string }[];
      if (isPlans(scene)) targets = plansPanel.targets(plansPanel.layout(scene, {}, PHONE, lang));
      else if (isJob(scene)) targets = jobPanel.targets(jobPanel.layout(scene, {}, PHONE, lang));
      else continue;
      await open(vector.scene, { seed: vector.seed });
      const wide = await frameWidth(tab, `${PHONE}px`);
      try {
        await quiet(tab);
        const at = await parts();
        for (const { id } of targets) {
          expect(at.get(id)?.width, `${file}: ${id}`).toBeGreaterThanOrEqual(LEAST - 0.5);
          expect(at.get(id)?.height, `${file}: ${id}`).toBeGreaterThanOrEqual(LEAST - 0.5);
        }
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    }
  });

  test("lays one more who gets by a tap, until both strips end alike", slow, async () => {
    await open(sweets());
    const more = (await parts()).get("more");
    await tapOn("fewer");
    await expect.poll(said).not.toBe("");
    expect(await states()).toHaveLength(0);
    for (let i = 0; i < 6; i++) await tapOn("more");
    expect(await stateAt(6)).toMatchObject({ laid: 7 });
    await quiet(tab);
    const at = await parts();
    expect(at.get("more")).toEqual(more);
    expect([at.has("plan-1-7"), at.has("plan-1-8")]).toEqual([true, false]);
    expect(await count("path.plan-even")).toBe(1);
    await undoKeys(tab);
    expect(await stateAt(7)).toMatchObject({ laid: 6 });
    await quiet(tab);
    expect(await count("path.plan-even")).toBe(0);
  });

  test("cuts a job and plays it by the hour, refused in words before a cut", slow, async () => {
    await open(tank());
    await tapOn("hour");
    await expect.poll(said).toBe("First cut the strip into parts.");
    await tapOn("slice-8");
    await tapOn("hour");
    await expect.poll(said).toMatch(/^Second pump: /);
    expect(await states()).toHaveLength(1);
    await tapOn("slice-12");
    for (let i = 0; i < 3; i++) await tapOn("hour");
    expect(await stateAt(5)).toMatchObject({ cut: 12, hours: 3 });
    await quiet(tab);
    expect((await parts()).has("job-12")).toBe(true);
    // Its name's sample and three hours of one part each.
    expect(await count("rect.job-2")).toBe(1 + 3);
  });

  test("draws a number supposed and what it breaks, let go by the next move", slow, async () => {
    for (const [scene, number, right] of [
      [fork(), 9, "8"],
      [pumps(), 18, "8"],
    ] as const) {
      await open(scene);
      expect(await call("suppose", { of: "asked", number }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await quiet(tab);
      expect(await count("rect.strip-broken")).toBe(1);
      await tapOn(`option-${right}`);
      expect(await stateAt(2)).toMatchObject({ supposed: null, chosen: right });
      await quiet(tab);
      expect(await count("rect.strip-broken")).toBe(0);
      expect(await call("show_answer", {}, 2, 2)).toMatchObject({ result: { outcome: "done" } });
      const answer = (await frame()).locator("text.brace-number.answer");
      await answer.waitFor();
      expect(await answer.textContent()).toBe(right);
    }
  });

  test("plays by keys, the cursor staying on the button", slow, async () => {
    await open(sweets());
    await (await frame()).locator("main.bars > svg").focus();
    await tab.keyboard.press("End");
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("Enter");
    expect(await stateAt(2)).toMatchObject({ laid: 3 });
    expect(await count("rect.mark.cursor")).toBe(1);
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    for (const [scene, name] of [
      [sweets(), "Два способа раздать"],
      [tank(), "Работа одной полоской"],
    ] as const) {
      await open(scene);
      const { light, dark } = await laysSettings(tab, (f) =>
        f.locator(`svg[aria-label^="${name}"]`),
      );
      expect(dark).not.toBe(light);
    }
  });

  test("lays either in turn as a lesson's views bring them", slow, async () => {
    await openSegment(
      tab,
      {
        scenes: { sweets: sweets(), tank: tank() },
        steps: [
          { scene: "sweets", moves: [] },
          { scene: "tank", moves: [{ slice: 12 }], hidden: ["hour-back"] },
          { scene: "sweets", moves: [{ group: 6 }] },
        ],
      },
      { mode: "child" },
    );
    await viewStep(tab, 1);
    await quiet(tab);
    const laid = await parts();
    expect([laid.has("job-12"), laid.has("hour-back"), laid.has("plan-1")]).toEqual([
      ...[true, false, false],
    ]);
    await tapOn("hour");
    await quiet(tab);
    expect((await states()).at(-1)?.params?.state).toMatchObject({ cut: 12, hours: 1 });
    await viewStep(tab, 2);
    await quiet(tab);
    expect((await parts()).has("plan-1-7")).toBe(true);
    expect((await parts()).has("job")).toBe(false);
  });
});
