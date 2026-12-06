// The bundle of balance in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size, step 4 of
// the lesson's key filled by taps, a word's option with a place chosen, the fork's suppositions
// and the balances that break them, a thing on a pan that takes no tap, the keys, the tutor's
// camera and highlights, the settings, and the brief's sizes at a phone's width. The scene vectors
// themselves are played by the files of their shares, `vectors-<n>.engines.test.ts`, as
// play.engines.ts splits them. Every message the widget sends is held to the protocol by the test
// host. The engines are those the environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import { bundleInEngines, click, laysSettings, type Tab } from "../play.engines.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  expect(
    weight({ sequences: [[{ move: { choose: "A" }, state: {} }, { move: { choose: "B" } }], []] }),
  ).toBe(4);
});

const slow = { timeout: 60_000 };

bundleInEngines("balance", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const width = (to: string) =>
    tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
      const was = el.style.width;
      el.style.width = to;
      return was;
    }, to);

  test(
    "gives every option and place a tap makes a move on 36 by 36, on every scene vector",
    slow,
    async () => {
      for (const { file, vector } of vectors) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "balance", version: 0 });
        const read = balance.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        for (const t of targets(read.scene, layout(read.scene, 640, "en"))) {
          const box = at.get(t.id);
          expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(36);
          expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(36);
        }
      }
    },
  );

  test(
    "fills the row of the key's step 4 by taps, a place and then a thing, as the brief's state",
    slow,
    async () => {
      await open(named("balance-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await tapOn("order-1");
      await frame.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe("Place 1: tap a thing's option to put it there.");
      await tapOn("option-drum");
      expect(await stateAt(1)).toEqual({ chosen: null, order: { 1: "drum" } });
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tapOn("order-2");
      await tapOn("option-teddy-bear");
      await stateAt(2);
      await tapOn("order-3");
      await tapOn("option-bell");
      expect(await stateAt(3)).toEqual({
        chosen: null,
        order: { 1: "drum", 2: "teddy-bear", 3: "bell" },
      });
      // Four things on the pans, three in the options and the three the row now holds.
      expect(await frame.locator("g.thing").count()).toBe(10);
    },
  );

  test(
    "puts no word on a place and says so; lets the place go by a second tap; chooses a word",
    slow,
    async () => {
      await open(named("balance-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await tapOn("order-2");
      await tapOn("option-untold");
      await settled(tab);
      expect(await status()).toBe("A place takes a thing: tap a thing's option.");
      expect(await states()).toHaveLength(0);
      await tapOn("order-2");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tapOn("option-untold");
      expect(await stateAt(1)).toEqual({ chosen: "untold", order: {} });
      expect(await frame.locator("rect.mark.chosen").count()).toBe(1);
    },
  );

  test("supposes each toy on the fork and rings the balances that break it", slow, async () => {
    await open(named("balance-lesson-fork.json").scene);
    const frame = await widgetFrame(tab);
    await tapOn("option-car");
    expect(await stateAt(1)).toEqual({ chosen: null, supposed: "car" });
    await frame.locator("rect.mark.break").first().waitFor();
    expect(await frame.locator("rect.mark.break").count()).toBe(2);
    expect(await frame.locator("rect.mark.supposed").count()).toBe(1);
    await tapOn("option-tractor");
    expect(await stateAt(2)).toEqual({ chosen: null, supposed: "tractor" });
    await frame.locator("rect.mark.break").first().waitFor({ state: "detached" });
    await tapOn("option-untold");
    expect(await stateAt(3)).toEqual({ chosen: "untold", supposed: "tractor" });
  });

  test("takes no tap on a thing on a pan, a pan or a balance", slow, async () => {
    await open(named("balance-lesson-riddle.json").scene);
    for (const id of ["b1-left-kite", "b1-right", "b2"]) await tapOn(id);
    await settled(tab);
    expect(await states()).toHaveLength(0);
    await tapOn("option-ship");
    expect(await stateAt(1)).toEqual({ chosen: "ship" });
  });

  test(
    "plays by keys: the arrows move along the options and places, Enter taps, Escape lets a place go, Ctrl and Z undo",
    slow,
    async () => {
      await open(named("balance-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.balance > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("teddy bear");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ chosen: "teddy-bear", order: {} });
      await tab.keyboard.press("End");
      await tab.keyboard.press(" ");
      await frame.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Escape");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(2)).toEqual({ chosen: null, order: {} });
    },
  );

  test("turns its camera to a balance, takes a tap through it, and back", slow, async () => {
    await open(named("balance-lesson-riddle.json").scene);
    const before = (await parts()).get("option-kite") as Box;
    expect(await call("camera", { parts: ["option-kite"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("option-kite") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ chosen: "kite" });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("option-kite") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "marks the parts the tutor highlights: a balance, a pan, a thing and a place",
    slow,
    async () => {
      await open(named("balance-lesson-key.json").scene);
      expect(
        await call("highlight", { parts: ["b1", "b2-right", "b1-left-drum", "order-1"] }, 0, 1),
      ).toMatchObject({ result: { outcome: "done" } });
      const frame = await widgetFrame(tab);
      await frame.locator("rect.mark.highlight").first().waitFor();
      expect(await frame.locator("rect.mark.highlight").count()).toBe(4);
    },
  );

  test(
    "lays the brief's sizes at a phone's width: balances side by side, a beam of 130, options and places 36",
    slow,
    async () => {
      await open(named("balance-lesson-key.json").scene);
      const wide = await width("390px");
      try {
        await quiet(tab);
        const at = await parts();
        const [b1, b2] = [at.get("b1") as Box, at.get("b2") as Box];
        expect(b1.y).toBeCloseTo(b2.y);
        expect(b1.width).toBeCloseTo(130);
        expect((at.get("b1-left-drum") as Box).width).toBeCloseTo(26);
        expect((at.get("option-drum") as Box).height).toBeCloseTo(36);
        expect((at.get("order-1") as Box).width).toBeCloseTo(36);
        await tapOn("order-1");
        await tapOn("option-bell");
        expect(await stateAt(1)).toEqual({ chosen: null, order: { 1: "bell" } });
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("balance-band-drum.json").scene);
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator("text.option-words", { hasText: "Сказать нельзя" }),
    );
    expect(dark).not.toBe(light);
  });
});
