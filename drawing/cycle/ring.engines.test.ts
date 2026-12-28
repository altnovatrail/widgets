// A ring of places and two wrong clocks in the bundle of cycle, in Chromium, WebKit and Firefox,
// opened by the test host as the platform's host opens it and played by touch on the parts the
// widget reports: the jumps of a sum on a phone's panel, one taken back by the bar over it, no part
// moved; the last digits written until the ring closes and the count taken on by whole rounds; why
// a count waits for the closed ring said under the panel in its language; a fork's options laid by
// a lesson's step; the token run by Playwright's clock; and seven hours of two wrong clocks to the
// two faces of the goal. Every message the widget sends is held to the protocol by the test host.
// The engines are those the environment's ENGINES names, all three without it.

import { beforeAll, describe, expect, test } from "vitest";
import { type Box, parts as partsOf, quiet, settled, widgetFrame } from "../../template/harness.ts";
import { HOP_MS } from "../line/layout.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  openPaused,
  openSegment,
  POLL,
  stateAt as stateAtOn,
  stood,
  type Tab,
  viewStep,
  wordsMoveNothing,
} from "../play.engines.ts";
import { clocked, named } from "./play.engines.ts";

const slow = { timeout: 60_000 };

const boxesOf = (at: Map<string, Box>) =>
  [...at].map(([id, { x, y, width, height }]) => [id, { x, y, width, height }]);

bundleInEngines("cycle", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const textsOf = async (look: string) =>
    (await widgetFrame(tab)).locator(`text.${look}`).allTextContents();
  const said = async () => (await widgetFrame(tab)).locator("p.bar-said").textContent();

  /** Opens a scene, lays it on a phone's panel and runs a test's body there. */
  const onPhone = async (
    scene: unknown,
    options: Record<string, unknown>,
    body: () => Promise<void>,
  ) => {
    await open(scene, options);
    const wide = await frameWidth(tab, "298px");
    try {
      await quiet(tab);
      await body();
    } finally {
      await frameWidth(tab, wide);
      await settled(tab);
    }
  };

  wordsMoveNothing(on, ".bar-said", [
    {
      name: "a count before the ring is closed",
      scene: named("cycle-digits-key.json").scene,
      taps: ["round"],
    },
    {
      name: "a jump past the room",
      scene: named("cycle-ring-key-sum.json").scene,
      taps: ["jump-7", "jump-7", "jump-7"],
    },
  ]);

  test(
    "jumps by the rests of a sum on a phone's panel, and takes a jump back by the bar",
    slow,
    () =>
      onPhone(named("cycle-ring-key-sum.json").scene, { language: "ru" }, async () => {
        const before = boxesOf(await parts());
        await tapOn("jump-7");
        expect(await stateAt(1)).toMatchObject({ jumps: [7] });
        await tapOn("jump-5");
        expect(await stateAt(2)).toMatchObject({ jumps: [7, 5] });
        await settled(tab);
        expect(await textsOf("place-text.now")).toEqual(["3"]);
        expect(await textsOf("jump-land")).toEqual(["7", "3"]);
        expect(await status()).toBe("остаток 3, счёт стоит здесь");
        expect(boxesOf(await parts())).toEqual(before);
        await (await widgetFrame(tab)).getByRole("button", { name: "Отменить" }).click();
        expect(await stateAt(3)).toMatchObject({ jumps: [7] });
        await settled(tab);
        expect(await textsOf("place-text.now")).toEqual(["7"]);
      }),
  );

  test(
    "writes the last digits until the ring closes, and counts the rest by whole rounds",
    slow,
    async () => {
      await open(named("cycle-digits-key.json").scene, { language: "ru" });
      await tapOn("times");
      await stateAt(1);
      await tapOn("round");
      await expect.poll(said).toBe("Сначала пиши последние цифры, пока первая не повторится.");
      for (let version = 2; version <= 5; version++) {
        await tapOn("times");
        await stateAt(version);
      }
      await settled(tab);
      expect(await textsOf("place-text")).toEqual(["7", "9", "3", "1"]);
      await tapOn("times");
      await expect.poll(said).toBe("Первая цифра повторилась: круг замкнут.");
      for (let version = 6; version <= 13; version++) {
        await tapOn("round");
        await stateAt(version);
      }
      for (let version = 14; version <= 16; version++) {
        await tapOn("on");
        await stateAt(version);
      }
      await settled(tab);
      expect(await textsOf("count-now")).toEqual(["35"]);
      expect(await textsOf("place-text.now")).toEqual(["3"]);
    },
  );

  test("lays each option of a fork beside the count that denies it", slow, async () => {
    await openSegment(tab, {
      scenes: { fork: named("cycle-ring-fork.json").scene },
      steps: [
        {
          scene: "fork",
          moves: [],
          fork: [1, 2, 11].map((answer, option) => ({ option, move: { suppose: { answer } } })),
        },
      ],
    });
    const rims = async () => (await widgetFrame(tab)).locator(".off-rim").count();
    for (const [option, [rim, tag]] of (
      [
        [0, []],
        [1, []],
        [0, ["11"]],
      ] as const
    ).entries()) {
      await viewStep(tab, 0, option);
      expect(await rims(), `${option}`).toBe(rim);
      expect(await textsOf("off-text"), `${option}`).toEqual(tag);
    }
  });

  test("goes the hours two wrong clocks went, told by their two faces", slow, () =>
    onPhone(named("cycle-pair-hours.json").scene, { language: "ru" }, async () => {
      const before = await parts();
      await tapOn("on");
      await stateAt(1);
      await settled(tab);
      expect((await textsOf("table-head")).at(-1)).toBe("Между");
      expect(await status()).toBe("Через 1 ч, 10:04, 9:58, между ними 6 минут");
      expect((await parts()).get("line-1")?.y).toBe(before.get("line-1")?.y);
    }),
  );

  describe("on Playwright's clock", () => {
    const paused = clocked(on);

    test("runs the token along the arc and fills the place as it lands", slow, async () => {
      const page = paused();
      const count = async (look: string) => (await widgetFrame(page)).locator(look).count();
      await openPaused(page, named("cycle-ring-key-sum.json").scene);
      expect(await count(".place.now")).toBe(1);
      await click(page, (await partsOf(page)).get("jump-7"));
      await stateAtOn(page, 1, "the jump", POLL);
      await page.clock.runFor(HOP_MS / 2);
      expect(await count(".token")).toBe(1);
      expect(await count(".place.now")).toBe(0);
      await page.clock.runFor(HOP_MS);
      await stood(page);
      expect(await count(".token")).toBe(0);
      expect(await count(".jump-arc")).toBe(1);
      expect(await count(".place.now")).toBe(1);
    });
  });
});
