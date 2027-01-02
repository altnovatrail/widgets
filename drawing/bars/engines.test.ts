// The bundle of bars in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size; step 4 of
// the lesson's key by taps to the brief's state, the bar filled in the groups' tints with its
// counts in steps and nothing of the key's moved, a duck too many past the end and taken back by a
// tap, the button's most; a refusal said under the panel; an option chosen and let go; the presses
// the panel takes, the keys, the tutor's camera and highlights, the settings, the brief's sizes on
// a phone's panel; in rows, step 4 of the key of compare-groups by taps, the fork's tries by taps
// and keys — a thing chosen, let go and moved —, and the brief's sizes on a phone; and the bar
// filling a cell at a time by Playwright's clock. The scene vectors themselves are played by the
// files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every
// message the widget sends is held to the protocol by the test host. The engines are those the
// environment's ENGINES names, all three without it.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { isObject } from "../../cores/json.ts";
import { countsOf } from "../../kinds/bars/counts.ts";
import { things as bars } from "../../kinds/bars/index.ts";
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
  leavesButtons,
  type Message,
  noHintTag,
  oneHintTag,
  openPaused,
  POLL,
  playedIn,
  pressing,
  stateAt as stateAtOn,
  stood,
  type Tab,
  undoKeys,
  wordsMoveNothing,
} from "../play.engines.ts";
import { targets } from "./gesture.ts";
import { CELL_MS } from "./motion.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { panelLayout } from "./rows.ts";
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
const everyVector = { timeout: 300_000 };

const key = () => named("bars-lesson-key.json").scene;
const notebook = () => named("bars-lesson-notebook.json").scene;
const fork = () => named("bars-lesson-fork.json").scene;
const heads = () => named("legs-and-ears-2-notebook.json").scene;
const rowsKey = () => named("bars-compare-key.json").scene;
const rowsNotebook = () => named("bars-compare-notebook.json").scene;
const rowsFork = () => named("bars-compare-fork.json").scene;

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
  /** A part as the widget last reported it, with its label and its look. */
  const told = async (id: string) => {
    const last = [...(await sentBy(tab))]
      .reverse()
      .find((m) => Array.isArray(m.params?.parts) || Array.isArray(m.result?.parts));
    const list = (last?.params?.parts ?? last?.result?.parts ?? []) as {
      id: string;
      label: string;
      look: string;
    }[];
    return list.find((part) => part.id === id);
  };

  pressing(on, { panel: "bars", scene: key(), part: "option-5", mark: null });

  leavesButtons(
    on,
    named("legs-and-ears-ducks-and-hidden-cows.json").scene,
    /^add-/,
    ".button-icon",
  );
  leavesButtons(on, named("ages-tortoise-tup-six-years.json").scene, /^year/, ".button");
  wordsMoveNothing(on, ".bar-said", [
    {
      name: "a line across another",
      scene: named("bars-compare-box.json").scene,
      taps: ["cups-1", "saucers-2", "cups-2", "saucers-1"],
    },
  ]);

  test(
    "gives every target 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        // Every mode but that of things lies on a panel of its own, tried by its file.
        if (!isObject(vector.scene) || !("bars" in vector.scene)) continue;
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "bars" });
        const read = bars.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene of the kind`);
        const start = (vector.start as { state?: unknown }).state;
        const reach = targets(
          panelLayout(read.scene, 640, countsOf(read.scene, start)),
          read.scene,
        );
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
      const ducks = (duck: number) => ({
        counts: { yard: { dog: 1 }, fence: { duck } },
        chosen: null,
      });
      for (let i = 1; i <= 3; i++) await tapOn("add-fence-duck");
      expect(await stateAt(3)).toEqual(ducks(3));
      await settled(tab);
      const f = await frame();
      expect(await f.locator("text.step").allTextContents()).toEqual(["2", "4", "6"]);
      expect(await f.locator("rect.tint-1").count()).toBe(4);
      expect(await f.locator("rect.tint-2").count()).toBe(6);
      expect(await status()).toBe("Fence, things: 3. Filled: 10 of 10.");
      expect(boxesOf(await parts(), laid)).toEqual(before);
      // A fourth duck runs past the bar's end, dashed, and moves nothing; a tap on a duck takes
      // the last added back.
      await tapOn("add-fence-duck");
      expect(await stateAt(4)).toEqual(ducks(4));
      await settled(tab);
      expect(await f.locator("rect.cell.over").count()).toBe(2);
      expect(await f.locator("text.step").last().textContent()).toBe("8");
      expect((await parts()).get("12")).toBeDefined();
      expect(
        boxesOf(await parts(), laid).filter(([id]) => !["11", "12"].includes(String(id))),
      ).toEqual(before);
      await tapOn("fence-1");
      expect(await stateAt(5)).toEqual(ducks(3));
      expect(await status()).toBe("Fence, things: 3. Filled: 10 of 10.");
      // The button puts five at most, which keep the bar's line: a sixth tap is refused.
      await tapOn("add-fence-duck");
      await tapOn("add-fence-duck");
      expect(await stateAt(7)).toEqual(ducks(5));
      await tapOn("add-fence-duck");
      await expect.poll(said).toBe("This button puts no more than 5.");
      expect(await states()).toHaveLength(7);
      const past = ["11", "12", "13", "14"];
      expect(boxesOf(await parts(), (id) => laid(id) && !past.includes(id))).toEqual(before);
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
      await tapOn("option-6");
      expect(await stateAt(2)).toEqual({ chosen: "6" });
      expect(await status()).toBe("6, chosen");
      await f.locator("rect.option-chosen").waitFor();
      await tapOn("option-6");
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
      expect(await status()).toBe("Fence, things: 1. Filled: 6 of 10.");
      // The duck added stands first in the keys' order; the cursor stays on «+», Enter adds again.
      await tab.keyboard.press("Enter");
      expect(await stateAt(2)).toMatchObject({ counts: { fence: { duck: 2 } } });
      await tab.keyboard.press("ArrowLeft");
      expect(await status()).toBe("duck, 2 legs");
      // Enter on the last duck takes it back, and the cursor goes to the duck now last.
      await tab.keyboard.press("Enter");
      expect(await stateAt(3)).toMatchObject({ counts: { fence: { duck: 1 } } });
      await tab.keyboard.press("Enter");
      expect(await stateAt(4)).toMatchObject({ counts: { fence: { duck: 0 } } });
      expect(await status()).toBe("Fence, things: 0. Filled: 4 of 10.");
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("3");
      await tab.keyboard.press(" ");
      expect(await stateAt(5)).toMatchObject({ chosen: "3" });
      await undoKeys(tab);
      expect(await stateAt(6)).toMatchObject({ chosen: null });
    },
  );

  test("keeps the keys' cursor on its target as heads grown change in number", slow, async () => {
    await open(heads());
    const f = await frame();
    await f.locator("main.bars > svg").focus();
    await tab.keyboard.press("Home");
    const grown = (n: number) => ({ counts: { fence: { hen: 10 - n, rabbit: n } }, chosen: null });
    await tab.keyboard.press("Enter");
    await tab.keyboard.press("Enter");
    expect(await stateAt(2)).toEqual(grown(2));
    // Both heads' targets go or stay before «+2»: Enter after an undo grows, and chooses nothing.
    await undoKeys(tab);
    expect(await stateAt(3)).toEqual(grown(1));
    await tab.keyboard.press("Enter");
    expect(await stateAt(4)).toEqual(grown(2));
    // On the second head, which the undo makes plain, the cursor goes to the one still grown.
    await tab.keyboard.press("ArrowLeft");
    await undoKeys(tab);
    expect(await stateAt(5)).toEqual(grown(1));
    await tab.keyboard.press("Enter");
    expect(await stateAt(6)).toEqual(grown(0));
    // And to «+2» where none is.
    await tab.keyboard.press("Enter");
    expect(await stateAt(7)).toEqual(grown(1));
  });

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
      await oneHintTag(tab);
      expect(await call("clear", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
      await noHintTag(tab);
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

  test(
    "plays step 4 of the rows' key by taps: three cupcakes added under the guests that waited, nothing of the key's moved",
    slow,
    async () => {
      await open(rowsKey());
      const laid = (id: string) =>
        /^(guests|cupcakes|guests-[0-9]+|cupcakes-[1-4]|option-.*)$/.test(id);
      const before = boxesOf(await parts(), laid);
      await open(rowsNotebook());
      expect(boxesOf(await parts(), laid)).toEqual(before);
      for (let i = 1; i <= 3; i++) await tapOn("add-cupcakes-cupcake");
      expect(await stateAt(3)).toEqual({
        counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: 7 } },
        chosen: null,
      });
      await settled(tab);
      expect(await status()).toBe("Plate, things: 7.");
      expect(await (await frame()).locator("rect.came.added").count()).toBe(3);
      const at = await parts();
      expect((await told("cupcakes-7"))?.label).toBe("cupcake, added");
      // Each cupcake added stands under the guest that waited for it.
      for (const n of [5, 6, 7]) {
        expect(at.get(`cupcakes-${n}`)?.x).toBeCloseTo(at.get(`guests-${n}`)?.x ?? 0);
      }
      expect(boxesOf(at, laid)).toEqual(before);
    },
  );

  test(
    "plays the fork's tries by taps: a bird chosen, let go, and moved to the other tree, its place left",
    slow,
    async () => {
      await open(rowsFork());
      const f = await frame();
      await tapOn("a-6");
      await f.locator(".picked").first().waitFor();
      expect(await status()).toBe("bird, chosen");
      await tapOn("a-6");
      await f.locator(".picked").first().waitFor({ state: "detached" });
      expect(await status()).toBe("bird");
      expect(await states()).toHaveLength(0);
      // A tap on the row while nothing is chosen moves nothing.
      await tapOn("b");
      await quiet(tab);
      expect(await states()).toHaveLength(0);
      for (const v of [1, 2]) {
        await tapOn("a-1");
        await tapOn("b");
        await stateAt(v);
      }
      expect(await stateAt(2)).toEqual({ counts: { a: { bird: 4 }, b: { bird: 6 } } });
      await settled(tab);
      expect(await status()).toBe("A, things: 4. B, things: 6.");
      expect(await f.locator(".picked").count()).toBe(0);
      expect(await f.locator("circle.place-left").count()).toBe(2);
      expect(await f.locator("rect.came.moved").count()).toBe(2);
      expect((await told("b-6"))?.label).toBe("bird, moved");
      // The undo's chord takes a move back; the other way, B to A, by two taps.
      await undoKeys(tab);
      expect(await stateAt(3)).toEqual({ counts: { a: { bird: 5 }, b: { bird: 5 } } });
      await tapOn("b-5");
      await tapOn("a");
      expect(await stateAt(4)).toEqual({ counts: { a: { bird: 6 }, b: { bird: 4 } } });
      // Two birds added at B's end.
      for (const v of [5, 6]) {
        await tapOn("add-b-bird");
        await stateAt(v);
      }
      expect(await stateAt(6)).toEqual({ counts: { a: { bird: 6 }, b: { bird: 6 } } });
      expect(await f.locator("rect.came.added").count()).toBe(2);
    },
  );

  test(
    "moves a bird by keys: the arrows walk the birds, Enter chooses one, Escape lets it go, Enter on the row moves it",
    slow,
    async () => {
      await open(rowsFork());
      const f = await frame();
      await f.locator("main.bars > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("bird");
      await tab.keyboard.press("Enter");
      expect(await status()).toBe("bird, chosen");
      await tab.keyboard.press("Escape");
      await f.locator(".picked").first().waitFor({ state: "detached" });
      await tab.keyboard.press("Enter");
      // The row the bird may go to stands past the birds of its own row.
      for (let i = 0; i < 6; i++) await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("B");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ counts: { a: { bird: 5 }, b: { bird: 5 } } });
      // A bird of the lower row chosen: the row above becomes one target, and the cursor stays on
      // the bird, so Enter again lets it go and Escape leaves it where it stood.
      await tab.keyboard.press("End");
      for (let i = 0; i < 2; i++) await tab.keyboard.press("ArrowLeft");
      expect(await status()).toBe("bird");
      await tab.keyboard.press("Enter");
      expect(await status()).toBe("bird, chosen");
      await tab.keyboard.press("Enter");
      await f.locator(".picked").first().waitFor({ state: "detached" });
      expect(await status()).toBe("bird");
      await tab.keyboard.press("Enter");
      await tab.keyboard.press("Escape");
      await f.locator(".picked").first().waitFor({ state: "detached" });
      await tab.keyboard.press("Enter");
      expect(await status()).toBe("bird, chosen");
      // The bird chosen is still of the lower row: the row above leads the targets.
      await tab.keyboard.press("Home");
      expect(await status()).toBe("A");
    },
  );

  test(
    "lays the rows at the brief's sizes on a phone's panel of 298: things 24, rows 40 apart, buttons and options 44 by 36",
    slow,
    async () => {
      await open(rowsNotebook());
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        const guest = at.get("guests-1") as Box;
        expect(guest.width).toBeCloseTo(24, 0);
        expect(guest.height).toBeCloseTo(24, 0);
        expect((at.get("cupcakes-1") as Box).y - guest.y).toBeCloseTo(40, 0);
        for (const id of ["add-cupcakes-cupcake", "option-3"]) {
          expect((at.get(id) as Box).width, id).toBeGreaterThanOrEqual(43.5);
          expect((at.get(id) as Box).height, id).toBeCloseTo(36, 0);
        }
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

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
