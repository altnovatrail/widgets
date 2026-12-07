// The bundle of bars in Chromium, WebKit and Firefox, opened by the test host as the platform's host
// opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size; step 4 of
// the lesson's key by taps to the brief's state, the bar filled in the groups' tints with its counts
// in steps and nothing of the key's moved, a duck too many past the end; a refusal said under the
// panel; an option chosen and let go; the presses the panel takes, the keys, the tutor's camera and
// highlights, the settings, the brief's sizes on a phone's panel, a scene of rows laid bare, and the
// bar filling a cell at a time by Playwright's clock. The scene vectors themselves are played by the
// files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every
// message the widget sends is held to the protocol by the test host. The engines are those the
// environment's ENGINES names, all three without it.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import { bars } from "../../kinds/bars/index.ts";
import {
  type Box,
  conformance,
  parts as partsOf,
  quiet,
  messages as sentBy,
  settled,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  laysSettings,
  type Message,
  openPaused,
  POLL,
  playedIn,
  pressing,
  stateAt as stateAtOn,
  stood,
  type Tab,
  undoKeys,
} from "../play.engines.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { targets } from "./gesture.ts";
import { inParts, layout } from "./layout.ts";
import { CELL_MS } from "./motion.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  const add = { move: { add: { to: "fence", thing: "duck", count: 3 } }, state: {} };
  // Three ducks are three taps, each waited on.
  expect(weight({ sequences: [[add, { move: { choose: "5" } }], []] })).toBe(6);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 180_000 };

const key = () => named("bars-lesson-key.json").scene;
const notebook = () => named("bars-lesson-notebook.json").scene;
const fork = () => named("bars-lesson-fork.json").scene;

/** The boxes of the parts whose IDs pass, as the widget reports them. */
const boxesOf = (at: Map<string, Box>, ids: (id: string) => boolean) =>
  [...at]
    .filter(([id]) => ids(id))
    .map(([id, { x, y, width, height }]) => [id, { x, y, width, height }]);

bundleInEngines("bars", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const said = async () => (await frame()).locator("p.bar-said").textContent();

  pressing(on, { panel: "bars", scene: key(), part: "option-5", mark: null });

  test(
    "gives every button and option 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "bars" });
        const read = bars.read(vector.scene);
        if (!read.ok || !inParts(read.scene)) throw new Error(`${file} is no scene of parts`);
        const start = (vector.start as { state?: unknown }).state;
        const reach = targets(layout(read.scene, 640, countsOf(read.scene, start)));
        const at = await parts();
        for (const t of reach) {
          expect(at.get(t.id)?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(at.get(t.id)?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "plays step 4 of the key by taps to the brief's state: the bar filled, counted in steps, nothing of the key's moved",
    slow,
    async () => {
      await open(key());
      const laid = (id: string) => /^([0-9]+|option-.*|yard|fence|whole|[0-9]+-[0-9]+)$/.test(id);
      const before = boxesOf(await parts(), laid);
      await open(notebook());
      for (let i = 1; i <= 5; i++) await tapOn("add-fence-duck");
      expect(await stateAt(5)).toEqual({
        counts: { yard: { dog: 1 }, fence: { duck: 5 } },
        chosen: null,
      });
      await settled(tab);
      const f = await frame();
      expect(await f.locator("text.step").allTextContents()).toEqual(["2", "4", "6", "8", "10"]);
      expect(await f.locator("rect.tint-1").count()).toBe(4);
      expect(await f.locator("rect.tint-2").count()).toBe(10);
      expect(await status()).toBe("Fence, things: 5. Filled: 14 of 14.");
      expect(boxesOf(await parts(), laid)).toEqual(before);
      // A sixth duck runs past the bar's end, dashed, and moves nothing; the undo takes it back.
      await tapOn("add-fence-duck");
      expect(await stateAt(6)).toEqual({
        counts: { yard: { dog: 1 }, fence: { duck: 6 } },
        chosen: null,
      });
      await settled(tab);
      expect(await f.locator("rect.cell.over").count()).toBe(2);
      expect(await f.locator("text.step").last().textContent()).toBe("12");
      expect((await parts()).get("16")).toBeDefined();
      expect(
        boxesOf(await parts(), laid).filter(([id]) => !["15", "16"].includes(String(id))),
      ).toEqual(before);
      await undoKeys(tab);
      expect(await stateAt(7)).toEqual({
        counts: { yard: { dog: 1 }, fence: { duck: 5 } },
        chosen: null,
      });
    },
  );

  test(
    "says under the panel why a head past those left plain is refused, and takes it away at the next state",
    slow,
    async () => {
      await open(fork());
      expect(await said()).toBe("");
      for (let i = 0; i < 6; i++) await tapOn("grow-fence");
      expect(await stateAt(6)).toEqual({ counts: { fence: { cat: 6, hen: 0 } } });
      await tapOn("grow-fence");
      await expect.poll(said).toBe("Every head has grown already.");
      expect(await status()).toBe("Every head has grown already.");
      expect(await states()).toHaveLength(6);
      await undoKeys(tab);
      expect(await stateAt(7)).toEqual({ counts: { fence: { cat: 5, hen: 1 } } });
      await expect.poll(said).toBe("");
      // A scene that adds and grows nothing keeps no line.
      await open(key());
      expect(await (await frame()).locator("p.bar-said:visible").count()).toBe(0);
    },
  );

  test(
    "chooses an option by a tap, another in its place, and lets it go at a second",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      await tapOn("option-5");
      expect(await stateAt(1)).toEqual({ chosen: "5" });
      await tapOn("option-7");
      expect(await stateAt(2)).toEqual({ chosen: "7" });
      expect(await status()).toBe("7, chosen");
      await f.locator("rect.option-chosen").waitFor();
      await tapOn("option-7");
      expect(await stateAt(3)).toEqual({ chosen: null });
      await f.locator("rect.option-chosen").waitFor({ state: "detached" });
    },
  );

  test(
    "plays by keys: the arrows walk the buttons and the options, Enter and Space tap, Ctrl and Z undo",
    slow,
    async () => {
      await open(notebook());
      const f = await frame();
      await f.locator("main.bars > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("add: duck");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({
        counts: { yard: { dog: 1 }, fence: { duck: 1 } },
        chosen: null,
      });
      expect(await status()).toBe("Fence, things: 1. Filled: 6 of 14.");
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("5");
      await tab.keyboard.press(" ");
      expect(await stateAt(2)).toMatchObject({ chosen: "5" });
      await undoKeys(tab);
      expect(await stateAt(3)).toMatchObject({ chosen: null });
    },
  );

  test("turns its camera to an option, takes a tap through it, and back", slow, async () => {
    await open(key());
    const before = (await parts()).get("option-5") as Box;
    expect(await call("camera", { parts: ["option-5"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("option-5");
    expect(framed?.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ chosen: "5" });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("option-5") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "marks the parts the tutor highlights: a thing, a cell, a gap, a button and an option",
    slow,
    async () => {
      await open(notebook());
      const hinted = ["yard-1", "5", "4-5", "add-fence-duck", "option-5"];
      expect(await call("highlight", { parts: hinted }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const f = await frame();
      await f.locator("rect.mark.highlight").first().waitFor();
      expect(await f.locator("rect.mark.highlight").count()).toBe(5);
    },
  );

  test(
    "lays the brief's sizes on a phone's panel of 298: things 32, cells 19 by 24, buttons and options 44 by 36",
    slow,
    async () => {
      await open(notebook());
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        expect((at.get("yard-1") as Box).width).toBeCloseTo(32, 0);
        expect((at.get("1") as Box).width).toBeCloseTo(19, 0);
        expect((at.get("1") as Box).height).toBeCloseTo(24, 0);
        for (const id of ["add-fence-duck", "option-5"]) {
          expect((at.get(id) as Box).width, id).toBeGreaterThanOrEqual(43.5);
          expect((at.get(id) as Box).height, id).toBeCloseTo(36, 0);
        }
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('svg[aria-label^="Вещи и их части."]'),
    );
    expect(dark).not.toBe(light);
  });

  test("lays a scene of rows bare, with nothing to tap", slow, async () => {
    const ready = await open(
      jsonIn(new URL("../../kinds/bars/vectors/", import.meta.url), "bars-compare-key"),
    );
    expect(ready.result).toMatchObject({ kind: "bars" });
    expect((await parts()).size).toBe(0);
  });

  // The bar filled by Playwright's clock, in a browser of its own, since the clock once installed
  // stays for the page's life.
  describe("with the clock", () => {
    let clocked: TestHost;
    let page: Tab;

    beforeAll(async () => {
      clocked = await on.launch();
      page = clocked.tab;
      await page.clock.install({ time: 1_000_000 });
    }, 60_000);

    afterAll(async () => {
      await clocked?.browser.close();
    });

    afterEach(async () => {
      expect(await conformance(page, "bars")).toEqual([]);
    });

    const reported = async () =>
      ((await sentBy(page)) as Message[]).filter(
        (m) => m.method === "parts" || Array.isArray(m.result?.parts),
      );

    test(
      "fills a duck's cells one after another, its count in steps written as its last fills, the parts reported once it ends",
      slow,
      async () => {
        await openPaused(page, notebook());
        const f = await widgetFrame(page);
        const tints = () => f.locator("rect.tint-2").count();
        expect(await tints()).toBe(0);
        await click(page, (await partsOf(page)).get("add-fence-duck"));
        await stateAtOn(page, 1, "a duck added", POLL);
        const sent = (await reported()).length;
        await page.clock.runFor(CELL_MS / 2);
        expect(await tints()).toBe(0);
        await page.clock.runFor(CELL_MS);
        expect(await tints()).toBe(1);
        expect(await f.locator("text.step").count()).toBe(0);
        await page.clock.runFor(2 * CELL_MS);
        await stood(page);
        expect(await tints()).toBe(2);
        expect(await f.locator("text.step").allTextContents()).toEqual(["2"]);
        expect((await reported()).length).toBeGreaterThan(sent);
      },
    );
  });
});
