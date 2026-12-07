// The bundle of sums in Chromium, WebKit and Firefox, opened by the test host as the platform's host
// opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every place and card a finger's size;
// steps 2 and 4 of the lesson's key filled by taps, a place and then a card; the riddle's card
// chosen, another and let go, and a place let go by a second tap; a pool's card moved by a fill and
// a choice of a spent card refused on the line under the panel; a given brick that takes no tap;
// the fork's supposition laid faded with its ring on a widget resumed at it; the presses the panel
// takes, the keys, the tutor's camera and highlights, the brief's sizes on a phone's panel, the
// settings, and a target, which lays its room alone. The scene vectors themselves are played by
// the files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every
// message the widget sends is held to the protocol by the test host. The engines are those the
// environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import {
  bundleInEngines,
  choosing,
  click,
  frameWidth,
  laysSettings,
  playedIn,
  type Tab,
  undoKeys,
} from "../play.engines.ts";
import { targets } from "./gesture.ts";
import { panelLayout } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  const choose = { move: { choose: 5 }, state: {} };
  // Each move is waited on once, a fill's two taps too, and each sequence an opening, beside the
  // first.
  expect(weight({ sequences: [[choose, { move: { choose: 4 } }], []] })).toBe(4);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 180_000 };

const key = () => named("sums-key.json").scene;
const riddle = () => named("sums-riddle.json").scene;
const fork = () => named("sums-fork.json").scene;
const pool = () => named("sums-pool-cases.json").scene;

bundleInEngines("sums", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  /** A place and then a card: the fill of the place with the card's number. */
  const fill = async (at: string, card: string) => {
    await tapOn(at);
    await tapOn(card);
  };

  choosing(on, {
    panel: "sums",
    scene: named("sums-key.json").scene,
    part: "brick-1-2",
    mark: "rect.mark.picked",
    next: { part: "box-5", state: { filled: {}, chosen: 5 } },
  });

  test(
    "gives every place to fill and card 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "sums" });
        const read = sums.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        for (const t of targets(panelLayout(read.scene, 640), read.scene)) {
          const box = at.get(t.id);
          expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "fills steps 2 and 4 of the key by taps, a place and then a card, to the states the steps expect",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      await tapOn("brick-1-2");
      await f.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe("Row 1, brick 2: ?: tap a card of Pip's box to put it there.");
      await tapOn("box-5");
      expect(await stateAt(1)).toEqual({ filled: { "brick-1-2": 5 }, chosen: null });
      await f.locator("rect.mark.picked").waitFor({ state: "detached" });
      expect(await status()).toBe("Row 1, brick 2: ?, 5");
      await fill("brick-2-1", "box-7");
      await fill("brick-2-2", "box-12");
      expect(await stateAt(3)).toEqual({
        filled: { "brick-1-2": 5, "brick-2-1": 7, "brick-2-2": 12 },
        chosen: null,
      });
      expect(await f.locator("text.number.asked").allTextContents()).toEqual(["5"]);
      expect(await f.locator("text.number.filled").allTextContents()).toEqual(["7", "12"]);
      // Step 4: the wall filled again with 3, each fill in place of step 2's.
      await fill("brick-1-2", "box-3");
      await fill("brick-2-1", "box-5");
      await fill("brick-2-2", "box-10");
      expect(await stateAt(6)).toEqual({
        filled: { "brick-1-2": 3, "brick-2-1": 5, "brick-2-2": 10 },
        chosen: null,
      });
      expect(await f.locator("text.asked-sign").count()).toBe(0);
    },
  );

  test(
    "chooses the riddle's card, another in its place and lets it go; lets a place go by a second tap; takes no tap on a given brick",
    slow,
    async () => {
      await open(riddle());
      const f = await frame();
      await tapOn("box-4");
      expect(await stateAt(1)).toEqual({ filled: {}, chosen: 4 });
      await f.locator("circle.chosen").waitFor();
      expect(await status()).toBe("Card 4, chosen");
      await tapOn("box-5");
      expect(await stateAt(2)).toEqual({ filled: {}, chosen: 5 });
      await tapOn("box-5");
      expect(await stateAt(3)).toEqual({ filled: {}, chosen: null });
      await f.locator("circle.chosen").waitFor({ state: "detached" });
      await tapOn("brick-1-2");
      await f.locator("rect.mark.picked").waitFor();
      await tapOn("brick-1-2");
      await f.locator("rect.mark.picked").waitFor({ state: "detached" });
      // With no place chosen a card is chosen.
      await tapOn("box-10");
      expect(await stateAt(4)).toEqual({ filled: {}, chosen: 10 });
      for (const id of ["brick-3-1", "brick-1-1", "brick-1-3"]) await tapOn(id);
      await tapOn("box-10");
      expect(await stateAt(5)).toEqual({ filled: {}, chosen: null });
    },
  );

  test(
    "moves a pool's card by a fill, fades a spent card and says on the line under the panel why a choice of it is refused",
    slow,
    async () => {
      await open(pool());
      const f = await frame();
      expect(await f.locator(".bar-said").isHidden()).toBe(false);
      await fill("slot-1", "box-5");
      await fill("slot-3", "box-5-2");
      expect(await stateAt(2)).toEqual({ filled: { "slot-1": 5, "slot-3": 5 }, chosen: null });
      expect(await f.locator("g.thing.faded").count()).toBe(2);
      await fill("slot-4", "box-5");
      expect(await stateAt(3)).toEqual({ filled: { "slot-3": 5, "slot-4": 5 }, chosen: null });
      await tapOn("box-5");
      await settled(tab);
      expect(await states()).toHaveLength(3);
      const said = "That card is in a place already: choose a place first to move it there.";
      expect(await f.locator(".bar-said").textContent()).toBe(said);
      expect(await status()).toBe(said);
      await tapOn("box-2");
      expect(await stateAt(4)).toEqual({ filled: { "slot-3": 5, "slot-4": 5 }, chosen: 2 });
      expect(await f.locator(".bar-said").textContent()).toBe("");
    },
  );

  test(
    "lays a supposition faded, with what the rules force, and rings the line it breaks, on a widget resumed at it",
    slow,
    async () => {
      await open(fork(), {
        resume: {
          state: { filled: {}, chosen: null, supposed: { at: "slot-2", number: 4 } },
          version: 1,
        },
      });
      const f = await frame();
      expect(await f.locator("text.number.supposed").allTextContents()).toEqual(["4", "3", "6"]);
      expect(await f.locator("polygon.mark.break").count()).toBe(1);
      expect(await f.locator("text.asked-sign").count()).toBe(0);
    },
  );

  test(
    "plays by keys: the arrows move along the places and the cards, Enter taps, Escape lets a place go, Ctrl and Z undo",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      await f.locator("main.sums > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Row 2, brick 1: empty");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      await f.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Escape");
      await f.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tab.keyboard.press("End");
      expect(await status()).toBe("Card 12");
      await tab.keyboard.press(" ");
      expect(await stateAt(1)).toEqual({ filled: {}, chosen: 12 });
      await undoKeys(tab);
      expect(await stateAt(2)).toEqual({ filled: {}, chosen: null });
    },
  );

  test("turns its camera to a card, takes a tap through it, and back", slow, async () => {
    await open(riddle());
    const before = (await parts()).get("box-5") as Box;
    expect(await call("camera", { parts: ["box-5"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("box-5") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ filled: {}, chosen: 5 });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("box-5") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "marks the parts the tutor highlights: a circle, a line by its band and a card",
    slow,
    async () => {
      await open(fork());
      expect(
        await call("highlight", { parts: ["slot-1", "line-left", "box-3"] }, 0, 1),
      ).toMatchObject({ result: { outcome: "done" } });
      const f = await frame();
      await f.locator(".mark.highlight").first().waitFor();
      expect(await f.locator("rect.mark.highlight").count()).toBe(2);
      expect(await f.locator("polygon.mark.highlight").count()).toBe(1);
    },
  );

  test(
    "lays the brief's sizes on a phone's panel of 298: bricks of 64 by 36, the bottom row 192 wide, cells of 46 by 40 in lines of five and four",
    slow,
    async () => {
      await open(key());
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        const brick = at.get("brick-1-1") as Box;
        expect(brick.width).toBeCloseTo(64);
        expect(brick.height).toBeCloseTo(36);
        const end = at.get("brick-1-3") as Box;
        expect(end.x + end.width - brick.x).toBeCloseTo(192);
        const cell = at.get("box-2") as Box;
        expect(cell.width).toBeCloseTo(46);
        expect(cell.height).toBeCloseTo(40);
        expect((at.get("box-6") as Box).y).toBeCloseTo(cell.y);
        expect((at.get("box-7") as Box).y).toBeCloseTo(cell.y + 40);
        await fill("brick-2-1", "box-7");
        expect(await stateAt(1)).toEqual({ filled: { "brick-2-1": 7 }, chosen: null });
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test("lays a target as its room alone, with no part", slow, async () => {
    const ready = await open(named("sums-throw-cases.json").scene);
    expect(ready.result).toMatchObject({ kind: "sums" });
    expect((await parts()).size).toBe(0);
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator("text.caption", { hasText: "Коробка Пипа" }),
    );
    expect(dark).not.toBe(light);
  });
});
