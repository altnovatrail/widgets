// The bundle of cards over the modes with a root member of their own in Chromium, WebKit and
// Firefox, opened by the test host as the platform's host opens it: the answer the tutor shows, let
// go by the next move; the keys, by which a card is taken up, let go and laid; the settings, with
// the words of both languages; and a lesson's segment whose steps lay cards in groups and each mode
// in turn. The scene vectors themselves are played by the files of their shares.
import { beforeAll, expect, test } from "vitest";
import { quiet, messages as sentBy, widgetFrame } from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  laysSettings,
  openSegment,
  type Tab,
  viewStep,
} from "../play.engines.ts";
import { named } from "./play.engines.ts";

const slow = { timeout: 60_000 };

const heaps = () => named("primes-and-factors-6-key-heaps.json").scene;
const set = () => named("enumeration-6-fork.json").scene;
const places = () => named("where-to-start-6-key.json").scene;

bundleInEngines("cards", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, call } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const count = async (look: string) => (await frame()).locator(look).count();

  test("shows the answer of each mode, let go by the next move", slow, async () => {
    for (const [scene, tapped, right] of [
      [heaps(), "card-5", ".play-made.right"],
      [set(), "digit-5", ".play-entry.right"],
      [places(), "digit-1", ".play-entry.right"],
    ] as const) {
      await open(scene);
      expect(await call("show_answer", {}, 0, 1)).toMatchObject({ result: { outcome: "done" } });
      await quiet(tab);
      expect(await count(right)).toBeGreaterThan(0);
      await tapOn(tapped);
      if (tapped === "card-5") await tapOn("heap-1");
      if (tapped === "digit-1") await tapOn("day-1");
      await quiet(tab);
      expect(await states()).toHaveLength(1);
      expect(await count(right)).toBe(0);
    }
  });

  test("takes a card up, lets it go and lays it by keys", slow, async () => {
    await open(heaps());
    await (await frame()).locator("main.cards > svg").focus();
    await tab.keyboard.press("Home");
    await tab.keyboard.press("Enter");
    await quiet(tab);
    expect(await count(".play-card.taken")).toBe(1);
    await tab.keyboard.press("Escape");
    await quiet(tab);
    expect(await count(".play-card.taken")).toBe(0);
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("End");
    await tab.keyboard.press("Enter");
    const state = (await stateAt(1)) as { heaps: number[][] };
    expect(state.heaps).toEqual([[], [2]]);
    // The cursor stays on the heap, though the card laid is a target before it now: Enter there
    // takes nothing back, and the next card goes the same way.
    await tab.keyboard.press("Enter");
    await quiet(tab);
    expect(await states()).toHaveLength(1);
    await tab.keyboard.press("Home");
    await tab.keyboard.press("ArrowRight");
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("End");
    await tab.keyboard.press("Enter");
    expect(await stateAt(2)).toMatchObject({ heaps: [[], [2, 5]] });
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    for (const [scene, name] of [
      [heaps(), "Карточки с числами и кучки."],
      [set(), "Цифры на выбор и число из них."],
      [places(), "Карточки с цифрами и места для них."],
    ] as const) {
      await open(scene);
      const { light, dark } = await laysSettings(tab, (f) =>
        f.locator(`svg[aria-label^="${name}"]`),
      );
      expect(dark).not.toBe(light);
    }
  });

  test(
    "lays cards in groups and every mode in turn as a lesson's views bring them",
    slow,
    async () => {
      const things = named("attributes-3-key.json").scene;
      await openSegment(
        tab,
        {
          scenes: { things, heaps: heaps(), set: set(), places: places() },
          steps: [
            { scene: "things", moves: [] },
            { scene: "heaps", moves: [{ put: { card: 2, to: 1 } }] },
            { scene: "set", moves: [], hidden: ["list"] },
            { scene: "places", moves: [] },
            { scene: "things", moves: [] },
          ],
        },
        { mode: "child" },
      );
      const own = ["heap-1", "slot-1", "day-1"];
      const stood = async () => {
        const all = await parts();
        return own.map((id) => all.has(id));
      };
      expect(await stood()).toEqual([false, false, false]);
      for (const [step, here] of [
        [1, [true, false, false]],
        [2, [false, true, false]],
        [3, [false, false, true]],
        [4, [false, false, false]],
      ] as const) {
        await viewStep(tab, step);
        await quiet(tab);
        expect(await stood(), `${step}`).toEqual(here);
      }
    },
  );
});
