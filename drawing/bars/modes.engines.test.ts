// The bundle of bars over a ratio and over percents in Chromium, WebKit and Firefox, opened by the
// test host as the platform's host opens it: every target a finger's size on a phone's panel; the
// parts of a ratio cut by taps, the change with them, and the answer the tutor shows; a number
// raised and then lowered by its percents, a tap refused in words and one taken back; a number
// supposed by the tutor and let go; the keys, whose cursor stays on the button; the settings; and a
// lesson's segment whose steps lay either mode in turn. The scene vectors themselves are played by
// the files of their shares.
import { beforeAll, expect, test } from "vitest";
import { bars } from "../../kinds/bars/index.ts";
import { isPercent, isRatio } from "../../kinds/bars/modes.ts";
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
import { percentPanel } from "./percentShown.ts";
import { named, vectors } from "./play.engines.ts";
import { ratioPanel } from "./ratioShown.ts";
import { SAMPLE } from "./sample.ts";
import { LEAST } from "./strips.ts";

const slow = { timeout: 60_000 };

/** The width of the widget's panel on a phone, in CSS pixels. */
const PHONE = 298;

const beads = () => named("ratio-sharing-5-key-all.json").scene;
const price = () => named("percents-5-key-last.json").scene;
const sale = () => named("percents-5-fork.json").scene;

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

  test("gives every target of a ratio and of percents a finger's size on a phone's panel", {
    timeout: 120_000,
  }, async () => {
    for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
      const read = bars.read(vector.scene);
      if (!read.ok) continue;
      const { scene } = read;
      const lang = { lang: "en" } as const;
      let targets: readonly { readonly id: string }[];
      if (isRatio(scene)) targets = ratioPanel.targets(ratioPanel.layout(scene, {}, PHONE, lang));
      else if (isPercent(scene)) {
        targets = percentPanel.targets(percentPanel.layout(scene, {}, PHONE, lang));
      } else continue;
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

  test("cuts every part of a row by a tap, the number that came with it", slow, async () => {
    await open(beads());
    const before = (await parts()).get("split-before-2");
    await tapOn("split-before-2");
    expect(await stateAt(1)).toEqual({ split: { before: 2, after: 1 }, chosen: null });
    await quiet(tab);
    expect((await parts()).get("split-before-2")).toEqual(before);
    const sent = (await states()).length;
    await tapOn("split-before-2");
    await quiet(tab);
    expect(await states()).toHaveLength(sent);
    expect(await call("show_answer", {}, 1, 1)).toMatchObject({ result: { outcome: "done" } });
    const answer = (await frame()).locator("text.brace-number.answer");
    await answer.waitFor();
    expect(await answer.textContent()).toBe("80");
    expect(await count("rect.mark.answer")).toBe(1);
    await tapOn("option-80");
    expect(await stateAt(2)).toEqual({ split: { before: 2, after: 1 }, chosen: "80" });
  });

  test(
    "raises a number and lowers what came, refuses in words and takes one back",
    slow,
    async () => {
      await open(price());
      await tapOn("shift");
      await expect.poll(said).not.toBe("");
      expect(await states()).toHaveLength(0);
      const button = (await parts()).get("shift");
      for (const id of ["divide-5", "shift", "divide-10", "shift"]) await tapOn(id);
      expect(await stateAt(4)).toMatchObject({
        steps: [
          { into: 5, parts: 1 },
          { into: 10, parts: 1 },
        ],
      });
      await expect.poll(said).toBe("");
      const at = await parts();
      expect(at.get("shift")).toEqual(button);
      expect(at.has("strip-3")).toBe(true);
      await undoKeys(tab);
      expect((await stateAt(5)) as object).toMatchObject({ steps: [{ into: 5 }, { parts: 0 }] });
    },
  );

  test("draws a number supposed and what it breaks, let go by the next move", slow, async () => {
    await open(sale());
    expect(await call("suppose", { of: "asked", number: 288 }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await quiet(tab);
    expect(await count("rect.strip-broken")).toBe(1);
    await tapOn("option-300");
    expect(await stateAt(2)).toMatchObject({ supposed: null, chosen: "300" });
    await quiet(tab);
    expect(await count("rect.strip-broken")).toBe(0);
  });

  test("plays by keys, the cursor staying on the button", slow, async () => {
    await open(price());
    await (await frame()).locator("main.bars > svg").focus();
    await tab.keyboard.press("Home");
    for (let i = 0; i < 2; i++) await tab.keyboard.press("ArrowRight");
    await tab.keyboard.press("Enter");
    expect(await stateAt(1)).toMatchObject({ steps: [{ into: 5, parts: 0 }] });
    expect(await count("rect.mark.cursor")).toBe(1);
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    for (const [scene, name] of [
      [beads(), "Два количества в равных частях"],
      [price(), "Число полоской и его перемены"],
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
        scenes: { beads: beads(), price: price() },
        steps: [
          { scene: "beads", moves: [] },
          { scene: "price", moves: [{ divide: 5 }], hidden: ["number-1"] },
          { scene: "beads", moves: [{ split: { row: "before", into: 2 } }] },
        ],
      },
      { mode: "child" },
    );
    await viewStep(tab, 1);
    await quiet(tab);
    const laid = await parts();
    expect([laid.has("strip-1-5"), laid.has("strip-1-6"), laid.has("number-1")]).toEqual([
      true,
      false,
      false,
    ]);
    await tapOn("shift");
    await quiet(tab);
    expect((await states()).at(-1)?.params?.state).toMatchObject({
      steps: [{ into: 5, parts: 1 }],
    });
    await viewStep(tab, 2);
    await quiet(tab);
    expect((await parts()).has("before-red")).toBe(true);
    expect((await parts()).has("strip-1")).toBe(false);
  });
});
