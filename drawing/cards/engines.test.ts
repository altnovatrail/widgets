// The bundle of cards in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size, a tap that
// chooses and one that lets go, the ring and the tag of the card chosen, a card no tap chooses,
// the keys, the tutor's camera, highlights and handles, the settings, and the table at a phone's
// width. The scene vectors themselves are played by the files of their shares,
// `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every message the widget sends
// is held to the protocol by the test host. The engines are those the environment's ENGINES
// names, all three without it.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import { type Bundle, bundle } from "../../scripts/bundle.ts";
import {
  type Box,
  conformance,
  engines,
  launch,
  parts as partsOf,
  quiet,
  messages as sentBy,
  settled,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import { click, open as openOn, stateAt as stateAtOn } from "../cells/play.engines.ts";
import { ROOM, TARGET } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  expect(
    weight({ sequences: [[{ move: { choose: "A" }, state: {} }, { move: { choose: "B" } }], []] }),
  ).toBe(4);
});

let built: Bundle;

// Built beside the other files' browsers, under whose load it can pass a hook's ten seconds.
beforeAll(async () => {
  built = await bundle("cards");
}, 60_000);

const slow = { timeout: 60_000 };

describe.each(engines())("the bundle of cards in %s", (engine) => {
  let host: TestHost;
  let tab: import("playwright").Page;

  beforeAll(async () => {
    host = await launch(engine, built);
    tab = host.tab;
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  afterEach(async () => {
    expect(await conformance(tab, "cards")).toEqual([]);
  });

  const open = (scene: unknown, options: Record<string, unknown> = {}) =>
    openOn(tab, scene, options);
  const parts = () => partsOf(tab);
  const stateAt = (version: number, made = "") => stateAtOn(tab, version, made);
  const status = async () => (await widgetFrame(tab)).locator(".status").textContent();
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const call = (handle: string, args: Record<string, unknown>, version: number, batch: number) =>
    tab.evaluate((params) => (globalThis as unknown as Page).host.request("call", params), {
      handle,
      arguments: args,
      version,
      batch,
    });
  const width = (to: string) =>
    tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
      const was = el.style.width;
      el.style.width = to;
      return was;
    }, to);

  test(
    "gives every card and option a tap chooses a finger's size, on every scene vector",
    slow,
    async () => {
      for (const { file, vector } of vectors) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "cards", version: 0 });
        const read = cards.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        for (const id of read.scene.choosable) {
          const box = at.get(id);
          expect(box?.width, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
          expect(box?.height, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
        }
      }
    },
  );

  test(
    "chooses a card by a tap, rings it with its tag, moves the choice, and lets it go",
    slow,
    async () => {
      await open(named("riddle.json").scene);
      const frame = await widgetFrame(tab);
      await click(tab, (await parts()).get("A"));
      expect(await stateAt(1)).toEqual({ chosen: ["A"] });
      expect(await frame.locator("g.card.chosen").count()).toBe(1);
      expect(await frame.locator("g.tag text").textContent()).toBe("my choice");
      await click(tab, (await parts()).get("C"));
      expect(await stateAt(2)).toEqual({ chosen: ["C"] });
      await click(tab, (await parts()).get("C"));
      expect(await stateAt(3)).toEqual({ chosen: [] });
      expect(await frame.locator("g.tag").count()).toBe(0);
      await click(tab, (await parts()).get("unsure"));
      expect(await stateAt(4)).toEqual({ chosen: ["unsure"] });
      expect(await frame.locator("g.option.chosen").count()).toBe(1);
      // A Bip no tap chooses takes none, nor a hairline between the cards.
      await click(tab, (await parts()).get("b1"));
      await settled(tab);
      expect(await states()).toHaveLength(4);
    },
  );

  test("chooses nothing by a tap on a scene only for the pen, a cell neither", slow, async () => {
    await open(named("key.json").scene);
    await click(tab, (await parts()).get("B"));
    await click(tab, (await parts()).get("cell:B:horns"));
    await settled(tab);
    expect(await states()).toHaveLength(0);
    const frame = await widgetFrame(tab);
    expect(await frame.locator("main.cards > svg").getAttribute("role")).toBe("img");
  });

  test(
    "plays by keys: the arrows move along what a tap chooses, Enter chooses, Ctrl and Z undo",
    slow,
    async () => {
      await open(named("riddle.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.cards > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("B: blue, spots, two eyes, no horns, no hat, two legs");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ chosen: ["B"] });
      await tab.keyboard.press("End");
      await tab.keyboard.press(" ");
      expect(await stateAt(2)).toEqual({ chosen: ["unsure"] });
      // Ctrl and Z undo under a Russian layout too, which no engine here types in: the key comes as
      // its Cyrillic letter and its place.
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(3)).toEqual({ chosen: ["B"] });
    },
  );

  test("turns its camera to a card, takes a tap through it, and back", slow, async () => {
    await open(named("riddle.json").scene);
    const before = (await parts()).get("E") as Box;
    expect(await call("camera", { parts: ["E"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("E") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ chosen: ["E"] });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("E") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "marks the parts the tutor highlights, a card with «Pip shows»: a group, a card, an option and a cell",
    slow,
    async () => {
      await open(named("riddle.json").scene);
      expect(await call("highlight", { parts: ["bips", "C", "unsure"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const frame = await widgetFrame(tab);
      await frame.locator("rect.mark.highlight").first().waitFor();
      expect(await frame.locator("rect.mark.highlight").count()).toBe(3);
      expect(await frame.locator("g.tag.pip text").allTextContents()).toEqual(["Pip shows"]);
      await open(named("key.json").scene);
      expect(await call("highlight", { parts: ["cell:A:horns", "row:B"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const again = await widgetFrame(tab);
      await again.locator("rect.mark.highlight").first().waitFor();
      expect(await again.locator("rect.mark.highlight").count()).toBe(2);
    },
  );

  test(
    "shows the answer with the table's ticks and crosses, and takes it away at clear",
    slow,
    async () => {
      await open(named("key.json").scene);
      expect(await call("show_answer", {}, 0, 1)).toMatchObject({
        result: { outcome: "done", version: 0 },
      });
      const frame = await widgetFrame(tab);
      await frame.locator("rect.mark.answer").first().waitFor();
      expect(await frame.locator("rect.mark.answer").count()).toBe(1);
      expect(await frame.locator("g.table path.tick").count()).toBe(5);
      expect(await frame.locator("g.table path.cross").count()).toBe(5);
      expect(await call("clear", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.answer").waitFor({ state: "detached" });
      expect(await frame.locator("g.table path").count()).toBe(0);
      expect(await states()).toHaveLength(0);
    },
  );

  test("chooses by the tutor's handle as by a tap, in grown-up mode", slow, async () => {
    await open(named("riddle.json").scene);
    expect(await call("choose", { part: "C" }, 0, 1)).toMatchObject({
      result: { outcome: "done", version: 1 },
    });
    expect(await stateAt(1)).toEqual({ chosen: ["C"] });
    const frame = await widgetFrame(tab);
    expect(await frame.locator("g.tag text").textContent()).toBe("my choice");
  });

  test("lays the table at a phone's width as the mockup's, 30 + 76 + 76 by 28", slow, async () => {
    await open(named("key.json").scene);
    const wide = await width("390px");
    try {
      // The parts the widget last sent may still be those of the wider panel: wait until it has
      // taken the new width and sent nothing more.
      await quiet(tab);
      const at = await parts();
      const room = ROOM.phone.table;
      const cell = at.get("cell:A:horns") as Box;
      expect(cell.width).toBeCloseTo(room.column);
      expect(cell.height).toBeCloseTo(room.row);
      const row = at.get("row:A") as Box;
      expect(row.width).toBeCloseTo(room.first + 2 * room.column);
      expect((at.get("A") as Box).width).toBeGreaterThanOrEqual(TARGET);
    } finally {
      await width(wide);
      await settled(tab);
    }
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("riddle.json").scene);
    await click(tab, (await parts()).get("C"));
    await stateAt(1);
    const frame = await widgetFrame(tab);
    const background = () =>
      frame.evaluate(() => {
        const page = globalThis as unknown as {
          getComputedStyle(element: unknown): { backgroundColor: string };
          document: { body: unknown };
        };
        return page.getComputedStyle(page.document.body).backgroundColor;
      });
    const light = await background();
    await tab.evaluate(() =>
      (globalThis as unknown as Page).host.notify("settings", { theme: "dark", language: "ru" }),
    );
    await frame.locator("g.tag text", { hasText: "мой выбор" }).waitFor();
    expect(await background()).not.toBe(light);
  });
});
