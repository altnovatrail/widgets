// The bundle of bars over the four modes of grade 6 — pieces that double, a point moved, the least
// there can be, a store that is refilled — in Chromium, WebKit and Firefox, opened by the test host as
// the platform's host opens it: every target a finger's size on a phone's panel; a tap refused in
// words; one taken back; a number supposed by the tutor, ringed and let go, and the answer it shows;
// the keys; and the settings. The scene vectors themselves are played by the files of their shares.
import { beforeAll, expect, test } from "vitest";
import { bars } from "../../kinds/bars/index.ts";
import { isDoubling, isLeast, isStore, isTenfold } from "../../kinds/bars/modes.ts";
import { quiet, messages as sentBy, settled, widgetFrame } from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  laysSettings,
  playedIn,
  type Tab,
  undoKeys,
} from "../play.engines.ts";
import { doublingPanel } from "./doublingShown.ts";
import { leastPanel } from "./leastShown.ts";
import { named, vectors } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";
import { storePanel } from "./storeShown.ts";
import { LEAST } from "./strips.ts";
import { tenfoldPanel } from "./tenfoldShown.ts";

const slow = { timeout: 60_000 };

/** The width of the widget's panel on a phone, in CSS pixels. */
const PHONE = 298;

const of = (name: string) => named(`${name}.json`).scene;

/** The targets of a scene of one of the four modes at its start, or null for any other. */
function targetsOf(input: unknown): readonly { readonly id: string }[] | null {
  const read = bars.read(input);
  if (!read.ok) return null;
  const { scene } = read;
  const look = { lang: "en" } as const;
  if (isDoubling(scene)) return doublingPanel.targets(doublingPanel.layout(scene, {}, PHONE, look));
  if (isTenfold(scene)) return tenfoldPanel.targets(tenfoldPanel.layout(scene, {}, PHONE, look));
  if (isLeast(scene)) return leastPanel.targets(leastPanel.layout(scene, {}, PHONE, look));
  if (isStore(scene)) return storePanel.targets(storePanel.layout(scene, {}, PHONE, look));
  return null;
}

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

  test("gives every target of the four modes a finger's size on a phone's panel", {
    timeout: 180_000,
  }, async () => {
    for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
      const targets = targetsOf(vector.scene);
      if (targets === null) continue;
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

  test("says in words why a tap is refused, and sends no state", slow, async () => {
    for (const [name, id, why] of [
      ["clever-counting-6-key", "close-1", "First put a helper in front."],
      ["whole-only-6-key", "shorter-1", "It is too short as it is."],
      ["work-rate-6-key", "growth-less", "There are none to take back."],
    ] as const) {
      await open(of(name));
      // A strip may be a unit under where it began, and no more.
      if (id === "shorter-1") {
        await tapOn(id);
        await stateAt(1);
      }
      const { length } = await states();
      await tapOn(id);
      await expect.poll(said, { message: name }).toBe(why);
      expect((await states()).length, name).toBe(length);
    }
  });

  test("takes a move back", slow, async () => {
    for (const [name, id, before, after] of [
      ["clever-counting-6-key", "help-5", { helper: null }, { helper: 5 }],
      ["decimals-6-key", "ten-2", { marked: 0 }, { marked: 9 }],
      ["whole-only-6-key", "longer-3", { lengths: [3, 6, 12] }, { lengths: [3, 6, 13] }],
      ["work-rate-6-key", "growth-more", { growth: 0 }, { growth: 1 }],
    ] as const) {
      await open(of(name));
      await tapOn(id);
      expect(await stateAt(1), name).toMatchObject(after);
      await undoKeys(tab);
      expect(await stateAt(2), name).toMatchObject(before);
    }
  });

  test(
    "draws a number supposed and what it breaks, and the answer the tutor shows",
    slow,
    async () => {
      for (const [name, number, answer] of [
        ["clever-counting-6-fork", 192, "186"],
        ["decimals-6-fork", 198, "1.8"],
        ["work-rate-6-fork", 4, "6"],
      ] as const) {
        await open(of(name));
        expect(await call("suppose", { of: "asked", number }, 0, 1), name).toMatchObject({
          result: { outcome: "done" },
        });
        await quiet(tab);
        expect(await count("rect.strip-broken"), name).toBe(1);
        expect(await call("show_answer", {}, 1, 2), name).toMatchObject({
          result: { outcome: "done" },
        });
        const green = (await frame()).locator("text.brace-number.answer");
        await green.waitFor();
        expect(await green.textContent(), name).toBe(answer);
      }
    },
  );

  test("lays every strip at once for the tutor", slow, async () => {
    await open(of("whole-only-6-fork"));
    expect(await call("lay", { lengths: [5, 24] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    expect(await stateAt(1)).toMatchObject({ lengths: [5, 24] });
    await quiet(tab);
    expect(await count("rect.strip-gone")).toBe(0);
  });

  test("plays by keys, the cursor staying on the button", slow, async () => {
    await open(of("work-rate-6-key-growth"));
    await (await frame()).locator("main.bars > svg").focus();
    await tab.keyboard.press("End");
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("Enter");
    expect(await stateAt(2)).toMatchObject({ growth: 2 });
    expect(await count("rect.mark.cursor")).toBe(1);
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    for (const [name, label] of [
      ["clever-counting-6-key", "Куски, каждый вдвое больше прошлого"],
      ["decimals-6-key", "Число одной долей"],
      ["whole-only-6-key", "Полоски, каждая больше прошлой"],
      ["work-rate-6-key", "Сколько взяли из запаса"],
    ] as const) {
      await open(of(name));
      const { light, dark } = await laysSettings(tab, (f) =>
        f.locator(`svg[aria-label^="${label}"]`),
      );
      expect(dark).not.toBe(light);
    }
  });
});
