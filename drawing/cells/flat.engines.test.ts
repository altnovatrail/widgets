// The flat panel of cells in Chromium, WebKit and Firefox, opened by the test host as the
// platform's host opens it, played by touch on the parts the widget reports: a scene seen flat laid
// as one SVG in place of the canvas, at the height of its sheet; every target a finger's size; a
// thing chosen by a tap; step 4 of the lesson's key written and walked by taps to the brief's
// state, no box and no height changed on the way; the undo's chord; the keys; the camera; the
// settings; the brief's sizes on a phone's panel; and a lesson's segment whose views lay the flat
// panel and the table in turn. The scene vectors themselves are played by the files of their
// shares. Every message the widget sends is held to the protocol by the test host. The engines are
// those the environment's ENGINES names, all three without it.
import { beforeAll, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import { bundleInEngines, click, laysSettings, playedIn, type Tab } from "../play.engines.ts";
import { PANEL } from "./flat.fixture.ts";
import { flatLayout } from "./flat.ts";
import { targets } from "./flatGesture.ts";
import { named, vectors } from "./play.engines.ts";
import { isFlat, PLAYED_AT, SAMPLE } from "./sample.ts";

const slow = { timeout: 60_000 };

/** The state the brief's step 4 of the key compares, written and walked. */
const STEP_4 = { marks: {}, strip_at: 2, strip_filled: { "1": "down", "2": "left" } };

bundleInEngines("cells", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const sent = async (method: string) => (await sentBy(tab)).filter((m) => m.method === method);
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const undo = async () =>
    (await widgetFrame(tab))
      .locator("body")
      .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
  const width = (to: string) =>
    tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
      const was = el.style.width;
      el.style.width = to;
      return was;
    }, to);
  const key = () => named("positions-key.json").scene;
  const riddle = () => named("positions-riddle.json").scene;

  test(
    "lays a scene seen flat as one panel of SVG in place of the canvas, at the height of its sheet, a box for each cell and thing",
    slow,
    async () => {
      const ready = await open(riddle());
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      // Cells of 64 under the room above the sheet and over the room under it.
      expect(ready.result?.size).toEqual({ width: PLAYED_AT, height: 12 + 64 + 14 });
      const frame = await widgetFrame(tab);
      expect(await frame.locator("main.flat > svg").count()).toBe(1);
      expect(await frame.locator("canvas, button.view, .bar").count()).toBe(0);
      const at = await parts();
      expect([...at.keys()]).toEqual([
        ...["A1", "A2", "A3", "A4", "A5", "A6"],
        ...["fox", "bear", "owl", "hedgehog", "rabbit", "mouse"].map((id) => `thing-${id}`),
      ]);
      const first = at.get("A1") as Box;
      expect(first.width).toBeCloseTo(64);
      expect(first.height).toBeCloseTo(64);
      expect(at.get("thing-owl")).toEqual(at.get("A3"));
      expect(await frame.locator("g.thing").count()).toBe(6);
    },
  );

  test("gives every cell, arrow and ▶ a tap makes a move on 24 by 24, on every scene vector seen flat the engine plays", {
    timeout: 180_000,
  }, async () => {
    const flat = playedIn(on.engine, vectors, SAMPLE).filter(({ vector }) => isFlat(vector.scene));
    expect(flat.length).toBeGreaterThan(2);
    for (const { file, vector } of flat) {
      await open(vector.scene, { seed: vector.seed });
      const read = cells.read(vector.scene);
      if (!read.ok) throw new Error(`${file} is no scene`);
      const at = await parts();
      const aimed = targets(read.scene, flatLayout(read.scene, PLAYED_AT));
      expect(aimed.length, file).toBeGreaterThan(0);
      for (const t of aimed) {
        const box = at.get(t.id);
        expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test(
    "chooses a thing by a tap on its cell, rings it, lets it go by a second tap, and takes no tap on an empty cell",
    slow,
    async () => {
      await open({
        sheet: {
          rows: 1,
          cols: 3,
          things: { fox: { picture: "fox" }, owl: { picture: "owl" } },
          holds: { A1: "fox", A3: "owl" },
        },
        view: "flat",
        operations: { choose: {} },
      });
      const frame = await widgetFrame(tab);
      await tapOn("A2");
      await settled(tab);
      expect(await sent("state")).toHaveLength(0);
      await tapOn("A3");
      expect(await stateAt(1)).toEqual({ marks: {}, chosen: "A3" });
      await frame.locator("rect.flat-chosen").waitFor();
      // The panel the click focused shows its own cursor, and no outline of the engine's.
      const outline = await frame.evaluate(() => {
        const page = globalThis as unknown as {
          getComputedStyle(element: unknown): { outlineStyle: string };
          document: { activeElement: { tagName: string } | null };
        };
        const focused = page.document.activeElement;
        return focused?.tagName === "svg" ? page.getComputedStyle(focused).outlineStyle : "";
      });
      expect(outline).toBe("none");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tapOn("A1");
      expect(await stateAt(2)).toEqual({ marks: {}, chosen: "A1" });
      expect(await frame.locator("rect.flat-chosen").count()).toBe(1);
      await tapOn("A1");
      expect(await stateAt(3)).toEqual({ marks: {}, chosen: null });
      await frame.locator("rect.flat-chosen").waitFor({ state: "detached" });
    },
  );

  test(
    "writes and walks step 4 of the lesson's key by taps to the brief's state, no box but the figure's and no height changed",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const before = await parts();
      const sizes = (await sent("size")).length;
      // ▶ plays nothing while an arrow is empty, and a box's arrow nothing with no arrow chosen.
      await tapOn("strip-play");
      await settled(tab);
      expect(await status()).toBe("An arrow is still empty.");
      await tapOn("box-down");
      await settled(tab);
      expect(await status()).toBe("Tap an empty arrow of the strip first.");
      expect(await sent("state")).toHaveLength(0);
      await tapOn("arrow-1");
      await frame.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe("arrow 1: tap an arrow of Pip's box to put it there.");
      await tapOn("box-down");
      expect(await stateAt(1)).toEqual({ marks: {}, strip_at: 0, strip_filled: { "1": "down" } });
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tapOn("arrow-2");
      await tapOn("box-left");
      expect(await stateAt(2)).toEqual({ ...STEP_4, strip_at: 0 });
      expect(await frame.locator("g.strip-arrow.put").count()).toBe(2);
      await tapOn("strip-play");
      expect(await stateAt(3)).toEqual({ ...STEP_4, strip_at: 1 });
      await tapOn("strip-play");
      expect(await stateAt(4)).toEqual(STEP_4);
      await quiet(tab);
      // Pip's finger stands on the teddy bear, and ▶ has no arrow left.
      const after = await parts();
      const [figure, bear] = [after.get("figure") as Box, after.get("B2") as Box];
      expect(figure.x).toBeGreaterThanOrEqual(bear.x);
      expect(figure.x + figure.width).toBeLessThanOrEqual(bear.x + bear.width);
      expect(figure.y).toBeGreaterThanOrEqual(bear.y);
      expect(await frame.locator("g.strip-play.off").count()).toBe(1);
      await tapOn("strip-play");
      await settled(tab);
      expect(await status()).toBe("Every arrow is done.");
      expect(await sent("state")).toHaveLength(4);
      for (const [id, box] of before) {
        if (id !== "figure") expect(after.get(id), id).toEqual(box);
      }
      expect(await sent("size")).toHaveLength(sizes);
    },
  );

  test("takes the last arrow played and the last fill back by Ctrl and Z", slow, async () => {
    await open(key());
    for (const id of ["arrow-1", "box-down", "arrow-2", "box-left", "strip-play"]) await tapOn(id);
    expect(await stateAt(3)).toEqual({ ...STEP_4, strip_at: 1 });
    await undo();
    expect(await stateAt(4)).toEqual({ ...STEP_4, strip_at: 0 });
    await undo();
    expect(await stateAt(5)).toEqual({ marks: {}, strip_at: 0, strip_filled: { "1": "down" } });
    await quiet(tab);
    expect(await sent("state")).toHaveLength(5);
  });

  test(
    "plays by keys: the arrows move along the strip's arrows, ▶ and Pip's box, Enter taps, Escape lets an arrow go",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const panel = frame.locator("main.flat > svg");
      expect(await panel.getAttribute("role")).toBe("application");
      expect(await panel.getAttribute("aria-label")).toContain("A sheet of 3 by 4 cells");
      await panel.focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("arrow 2, empty");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Escape");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tab.keyboard.press("Home");
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      for (let i = 0; i < 4; i += 1) await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("down");
      await tab.keyboard.press(" ");
      expect(await stateAt(1)).toEqual({ marks: {}, strip_at: 0, strip_filled: { "1": "down" } });
      await tab.keyboard.press("End");
      expect(await status()).toBe("right");
    },
  );

  test("turns its camera to an arrow, takes a tap through it, and back", slow, async () => {
    await open(key());
    const frame = await widgetFrame(tab);
    const before = (await parts()).get("arrow-1") as Box;
    expect(await call("camera", { parts: ["arrow-1"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("arrow-1") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    await frame.locator("rect.mark.picked").waitFor();
    expect(await call("clear", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("arrow-1") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "lays the brief's sizes on a phone's panel — cells of 40, things of 32, arrows and ▶ of 40 — and plays step 4 there",
    slow,
    async () => {
      await open(key());
      const wide = await width(`${PANEL}px`);
      try {
        await quiet(tab);
        const frame = await widgetFrame(tab);
        const at = await parts();
        const [first, last] = [at.get("A1") as Box, at.get("C4") as Box];
        expect(first.width).toBeCloseTo(40);
        expect(first.height).toBeCloseTo(40);
        expect(last.x + last.width - first.x).toBeCloseTo(160);
        expect(last.y + last.height - first.y).toBeCloseTo(120);
        const thing = (await frame.locator("g.thing").first().boundingBox()) as Box;
        // A thing's figures fill its square of 32 but for their own margins, a stroke's width over.
        expect(Math.max(thing.width, thing.height)).toBeGreaterThan(20);
        expect(Math.max(thing.width, thing.height)).toBeLessThanOrEqual(34);
        for (const id of ["arrow-1", "arrow-2", "strip-play"]) {
          const box = at.get(id) as Box;
          expect(box.width, id).toBeCloseTo(40);
          expect(box.height, id).toBeCloseTo(40);
        }
        for (const arrow of ["up", "down", "left", "right"]) {
          const box = at.get(`box-${arrow}`) as Box;
          expect(box.width, arrow).toBeGreaterThanOrEqual(40);
          expect(box.height, arrow).toBeGreaterThanOrEqual(40);
        }
        for (const id of ["arrow-1", "box-down", "arrow-2", "box-left"]) await tapOn(id);
        await stateAt(2);
        for (const _ of [1, 2]) await tapOn("strip-play");
        expect(await stateAt(4)).toEqual(STEP_4);
        await quiet(tab);
        const after = await parts();
        for (const [id, box] of at) {
          if (id !== "figure") expect(after.get(id), id).toEqual(box);
        }
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator("text.flat-caption", { hasText: "Коробка Пипа" }),
    );
    expect(dark).not.toBe(light);
    const frame = await widgetFrame(tab);
    expect(await frame.locator("main.flat > svg").getAttribute("aria-label")).toContain(
      "Лист клеток 3 на 4",
    );
  });

  test(
    "lays the flat panel and the table in turn as a lesson's views bring scenes of either, each drawing gone with its listening",
    slow,
    async () => {
      const lay = async (method: "open" | "view", params: Record<string, unknown>) => {
        await tab.evaluate(
          async ({ method, params }) => {
            const { host } = globalThis as unknown as Page;
            if (method === "open") await host.open(params);
            else host.notify(method, params);
          },
          { method, params },
        );
        await quiet(tab);
      };
      const last = async () => (await sent("state")).at(-1)?.params;
      const choose = (cell: string) => ({ choose: { cell } });
      await lay("open", {
        mode: "child",
        seed: "0",
        language: "en",
        theme: "light",
        reduced_motion: true,
        segment: {
          scenes: { row: riddle(), paper: named("fold-4x4-a1.json").scene },
          steps: [
            { scene: "row", moves: [] },
            { scene: "paper", moves: [] },
            { scene: "row", moves: [choose("A4")] },
          ],
        },
      });
      const frame = await widgetFrame(tab);
      expect(await frame.locator("main.flat > svg").count()).toBe(1);
      const sizes = (await sent("size")).length;
      const focused = () =>
        frame.evaluate(() => {
          const page = globalThis as unknown as {
            document: { activeElement: { tagName: string } | null };
          };
          return page.document.activeElement?.tagName.toLowerCase();
        });
      // The table in place of the panel, at its own ratio, its tabs to fold by; a learner at the
      // keys stays at them.
      await frame.locator("main.flat > svg").focus();
      await lay("view", { step: 1 });
      expect(await frame.locator("main.flat").count()).toBe(0);
      expect(await frame.locator("main.cells canvas").count()).toBe(1);
      expect(await frame.locator("button.view").isVisible()).toBe(true);
      expect(await focused()).toBe("canvas");
      const asked = (await sent("size")).slice(sizes).at(-1)?.params?.size;
      expect(asked).toHaveProperty("height");
      expect((asked as { height: number }).height).toBeGreaterThan(200);
      await tapOn("v1");
      await quiet(tab);
      expect(await last()).toMatchObject({ version: 2, event: { by: "learner" } });
      // The panel again, at its step's position, and its own taps.
      await lay("view", { step: 2 });
      expect(await frame.locator("canvas").count()).toBe(0);
      await frame.locator("rect.flat-chosen").waitFor();
      expect(await focused()).toBe("svg");
      expect(await last()).toMatchObject({ version: 3, state: { marks: {}, chosen: "A4" } });
      await tapOn("A3");
      await tapOn("A2");
      await quiet(tab);
      expect(await last()).toMatchObject({ version: 5, state: { marks: {}, chosen: "A2" } });
      // One undo, by the one drawing that listens: the table's bar and the first panel are gone.
      await undo();
      await quiet(tab);
      expect(await last()).toMatchObject({ version: 6, state: { marks: {}, chosen: "A3" } });
      expect(await sent("state")).toHaveLength(6);
    },
  );
});
