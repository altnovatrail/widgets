// The panel of cutting of cells in Chromium, WebKit and Firefox, opened by the test host as the
// platform's host opens it, played by touch on the parts the widget reports: the bar with its
// nuts and the four cuts of the key's options under it, a small copy each with its letter, which
// take no tap there and are chosen by a tap where a scene's options take one; step 4 of the key cut by taps to the brief's state — a slit on each side, a side cut
// taken back by a second tap, a finger's bounce left out, the undo's chord, no box and no height changed —; the brief's sizes on
// a phone's panel; a task for practice seen flat with a sketch, its holes and its five cuts; and a
// part of the mat laid over another by a lesson's step, faded, the squares that differ ringed.
// The scene vectors themselves are played by the files of their shares. Every message the widget
// sends is held to the protocol by the test host. The engines are those the environment's ENGINES
// names, all three without it.
import { beforeAll, expect, test } from "vitest";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  openSegment,
  type Tab,
  undoKeys,
  viewStep,
} from "../play.engines.ts";
import { PANEL, written } from "./flat.fixture.ts";
import { SIDE_REST } from "./flatCuts.ts";
import { named } from "./play.engines.ts";

const slow = { timeout: 90_000 };

/** The sides of the answer's cut, B, in the order the learner taps them. */
const TAPS = ["h2:2", "v2:B", "h1:4", "h2:1", "h1:3"];

bundleInEngines("cells", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state").length;
  const sizes = async () => (await sentBy(tab)).filter((m) => m.method === "size").length;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const key = () => named("cutting-key.json").scene;
  const at = async (version: number) =>
    (await stateAt(version)) as { cut?: unknown; option?: unknown };

  test(
    "lays the bar with its nuts, a part for each side, and the four cuts in one line of copies at 28 a cell, which take no tap until a scene's options take one",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const ids = [...(await parts()).keys()];
      expect(ids.slice(0, 12)).toEqual([
        ...["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4"],
      ]);
      expect(ids.filter((id) => /^[vh]\d:/.test(id))).toHaveLength(17);
      expect(ids.slice(-4)).toEqual(["a", "b", "c", "d"].map((id) => `option-${id}`));
      // Each copy is the bar's twelve cells tinted by its two parts, its cut a thick line.
      expect(await frame.locator("rect.flat-copy").count()).toBe(4 * 12);
      expect(await frame.locator("rect.flat-copy-cut").count()).toBe(3 + 5 + 5 + 5);
      // The two parts take two tones of the look, never the default black of a shape unstyled.
      const fills = await frame
        .locator("rect.flat-copy")
        .evaluateAll((rects) =>
          rects.map((r) => r.ownerDocument.defaultView?.getComputedStyle(r).fill ?? ""),
        );
      expect(new Set(fills).size).toBe(2);
      expect(fills).not.toContain("rgb(0, 0, 0)");
      expect(await frame.locator("text.flat-piece-name").allTextContents()).toEqual([..."ABCD"]);
      const at640 = await parts();
      const [a, d] = [at640.get("option-a") as Box, at640.get("option-d") as Box];
      expect(a.y).toBeCloseTo(d.y);
      expect(a.width).toBeCloseTo(4 * 28 + 16);
      // The key's copies are pictures the finger follows: a tap on one chooses nothing.
      await tapOn("option-b");
      await quiet(tab);
      expect(await states()).toBe(0);
      const { options_tap: _, ...tappable } = key() as Record<string, unknown>;
      await open(tappable);
      await tapOn("option-b");
      expect((await at(1)).option).toBe("b");
      await (await widgetFrame(tab)).locator("rect.flat-chosen").waitFor();
      await tapOn("option-b");
      expect((await at(2)).option).toBeNull();
    },
  );

  test(
    "cuts step 4 of the key by taps to the brief's state, a slit on each side, a side cut taken back by a second tap, its bounce left out, and the undo cutting it again, no box and no height changed",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const before = await parts();
      const asked = await sizes();
      let version = 0;
      for (const side of TAPS) {
        await tapOn(side);
        version += 1;
        await at(version);
      }
      expect((await at(5)).cut).toEqual(["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"]);
      expect(await frame.locator("rect.flat-slit").count()).toBe(5);
      // The same side again at once is a bounce of the finger, and mends nothing; later it does.
      const { x, y, width, height } = before.get("v2:B") as Box;
      await tab.waitForTimeout(SIDE_REST);
      await tab.mouse.dblclick(x + width / 2, y + height / 2);
      expect((await at(6)).cut).toEqual(["h1:3", "h1:4", "h2:1", "h2:2"]);
      await tab.waitForTimeout(SIDE_REST);
      expect(await states()).toBe(6);
      await tapOn("v2:B");
      expect((await at(7)).cut).toEqual(["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"]);
      await tapOn("h1:3");
      expect((await at(8)).cut).toEqual(["v2:B", "h1:4", "h2:1", "h2:2"]);
      await quiet(tab);
      expect(await frame.locator("rect.flat-slit").count()).toBe(4);
      await undoKeys(tab);
      expect((await at(9)).cut).toEqual(["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"]);
      await quiet(tab);
      expect(await frame.locator("rect.flat-slit").count()).toBe(5);
      expect(await parts()).toEqual(before);
      expect(await sizes()).toBe(asked);
    },
  );

  test(
    "lays the brief's sizes on a phone's panel — cells of 40, the cuts at 14 a cell in one line, each 62 by 64, 278 wide — and cuts a side there",
    slow,
    async () => {
      await open(key());
      const wide = await frameWidth(tab, `${PANEL}px`);
      try {
        await quiet(tab);
        const got = await parts();
        const [first, last] = [got.get("A1") as Box, got.get("C4") as Box];
        expect(first.width).toBeCloseTo(40);
        expect(last.x + last.width - first.x).toBeCloseTo(160);
        const [a, d] = ["a", "d"].map((id) => got.get(`option-${id}`) as Box);
        expect((d?.x ?? 0) + (d?.width ?? 0) - (a?.x ?? 0)).toBeCloseTo(278);
        expect(d?.y).toBeCloseTo(a?.y ?? 0);
        expect([a?.width, a?.height]).toEqual([62, 64]);
        const side = got.get("v2:B") as Box;
        expect(Math.min(side.width, side.height)).toBeGreaterThanOrEqual(24);
        await tapOn("v2:B");
        expect((await at(1)).cut).toEqual(["v2:B"]);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays a task for practice seen flat with a sketch: no square on a hole, a copy for each of its five cuts, a side cut and an option chosen",
    slow,
    async () => {
      await open({
        ...written("cutting-arch-biscuit-share"),
        view: "flat",
        operations: { cut: { sketch: true } },
      });
      const frame = await widgetFrame(tab);
      expect(await frame.locator("rect.flat-cell").count()).toBe(6);
      expect(await frame.locator("rect.flat-copy").count()).toBe(5 * 6);
      const ids = [...(await parts()).keys()];
      expect(ids.filter((id) => /^[vh]\d:/.test(id))).toEqual([
        "v1:A",
        "v2:A",
        "v3:A",
        "h1:1",
        "h1:4",
      ]);
      await tapOn("v2:A");
      expect((await at(1)).cut).toEqual(["v2:A"]);
      await tapOn("option-e");
      expect((await at(2)).option).toBe("e");
    },
  );

  test(
    "lays a part of the mat over another by a lesson's step, faded where it covers the most, the square left over and the one left bare ringed, and none where it covers it",
    slow,
    async () => {
      const fork = written("cutting-fork");
      const over = (part: string) => ({ scene: "fork", moves: [{ lay_on: { part, on: "a" } }] });
      await openSegment(tab, { scenes: { fork }, steps: [over("c"), over("b")] });
      const frame = await widgetFrame(tab);
      const before = await parts();
      expect(await frame.locator("rect.flat-over").count()).toBe(3);
      expect(await frame.locator("rect.flat-left").count()).toBe(2);
      await viewStep(tab, 1);
      await frame.locator("rect.flat-left").first().waitFor({ state: "detached" });
      expect(await frame.locator("rect.flat-over").count()).toBe(3);
      await quiet(tab);
      expect(await parts()).toEqual(before);
    },
  );
});
