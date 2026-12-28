// The bundle of boxes in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size; step 2 of
// the lesson's key by taps, the unluckiest handful out and nothing moved; the key's box played by
// taps on the button and on the bag until a blue ball comes; a blue ball out by mistake taken back
// by the widget's undo, the box laid again by its reset, a tutor's draw of four taken back whole,
// the buttons hidden with their room kept where the host takes every touch and none over a bag only
// to look at; an option chosen, another and let go; the presses the panel takes, the keys, the
// tutor's camera and highlights, the brief's sizes on a phone's panel with six options in one line,
// the theme and the language. The scene vectors themselves are played by the files of their shares,
// `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every message the widget sends is
// held to the protocol by the test host. The engines are those the environment's ENGINES names, all
// three without it.

import { beforeAll, expect, test } from "vitest";
import { boxes } from "../../kinds/boxes/index.ts";
import type { AnyState } from "../../kinds/boxes/modes.ts";
import { type Box, quiet, settled, widgetFrame } from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  laysHostMoves,
  laysSettings,
  leavesButtons,
  playedIn,
  pressing,
  type Tab,
  undoKeys,
} from "../play.engines.ts";
import { laidFor, reachOf } from "./modes.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { PLAYED_AT, SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  // A draw of three balls is three taps, each waited on, and each sequence an opening.
  const draw = { move: { draw: 3 }, state: {} };
  expect(weight({ sequences: [[draw, { move: { out: "red" } }], []] })).toBe(6);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 300_000 };

const key = () => named("boxes-unlucky-key.json").scene;
const bag = () => named("boxes-sure-key.json").scene;
const cases = () => named("cases.json").scene;
const fork = () => named("boxes-lesson-sure-to-get-fork.json").scene;

/** The boxes of the parts as the widget reports them, by their IDs. */
const boxesOf = (at: Map<string, Box>) =>
  new Map([...at].map(([id, { x, y, width, height }]) => [id, { x, y, width, height }]));

bundleInEngines("boxes", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);

  pressing(on, { panel: "boxes", scene: key(), part: "in-red", mark: null });

  leavesButtons(on, bag(), /^draw$/, ".button-icon");

  test(
    "gives every target 24 by 24 — a row, the bag, the button, an option —, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "boxes" });
        const read = boxes.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene of the kind`);
        const start = ((vector.start as { state?: unknown }).state ?? {}) as AnyState;
        const at = await parts();
        const l = laidFor(read.scene, PLAYED_AT, [], false, "en");
        for (const t of reachOf(l, read.scene, start)) {
          expect(at.get(t.id)?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(at.get(t.id)?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "takes the unluckiest handful out by taps, step 2: every red and yellow ball, nothing moved, an empty row tapped in vain",
    slow,
    async () => {
      await open(key());
      const before = boxesOf(await parts());
      for (const row of ["in-red", "in-red", "in-red", "in-red", "in-yellow", "in-yellow"])
        await tapOn(row);
      expect(await stateAt(6)).toEqual({ out: { red: 4, yellow: 2 } });
      await settled(tab);
      expect(await status()).toBe("yellow box, 2 balls");
      expect(boxesOf(await parts())).toEqual(before);
      // Six balls taken leave six rings in the rows, and three slots of the blue box stay empty.
      expect(await (await frame()).locator("g.thing > .empty").count()).toBe(9);
      await tapOn("in-red");
      await tapOn("in-blue");
      expect(await stateAt(7)).toEqual({ out: { red: 4, blue: 1, yellow: 2 } });
    },
  );

  test(
    "plays the bag's draws on the key's box by taps: the bag, then the button, until a blue ball comes as the seventh",
    slow,
    async () => {
      await open(bag());
      await tapOn("bag");
      expect(await stateAt(1)).toEqual({ out: { red: 1 } });
      expect(await status()).toBe("red box, 1 ball");
      for (let tap = 0; tap < 6; tap++) await tapOn("draw");
      expect(await stateAt(7)).toEqual({ out: { red: 4, blue: 1, yellow: 2 } });
      await settled(tab);
      expect(await status()).toBe("blue box, 1 ball");
    },
  );

  test(
    "lays undo and reset over the key's box: a blue ball out by mistake taken back, the handful laid, the box laid again; a draw of four undone whole; none over a bag to look at",
    slow,
    async () => {
      const lucky = named("boxes-sure-lucky.json").scene;
      await open(lucky);
      const f = await frame();
      const undo = f.getByRole("button", { name: "Undo" });
      const reset = f.getByRole("button", { name: "Start again" });
      // A blue ball out is step 2's trap: undo takes it back, and the handful comes out after it.
      await tapOn("in-red");
      await tapOn("in-blue");
      expect(await stateAt(2)).toEqual({ out: { red: 1, blue: 1 } });
      await undo.click();
      expect(await stateAt(3)).toEqual({ out: { red: 1 } });
      for (const row of ["in-red", "in-red", "in-red", "in-yellow", "in-yellow"]) await tapOn(row);
      expect(await stateAt(8)).toEqual({ out: { red: 4, yellow: 2 } });
      await reset.click();
      expect(await stateAt(9)).toEqual({ out: {} });
      // The host's touches: the buttons hidden, their room kept, and the options left to the host.
      await laysHostMoves(on, lucky, ["option-1", "option-6", "option-7", "option-9"]);
      // The tutor's draw of four on the fork's jar is one move, and undo takes it back whole.
      await open(fork());
      expect(await call("draw", { count: 4 }, 0, 1)).toMatchObject({
        result: { outcome: "done", version: 1 },
      });
      expect(await stateAt(1)).toEqual({ out: { red: 2, green: 1, white: 1 } });
      await (await frame()).getByRole("button", { name: "Undo" }).click();
      expect(await stateAt(2)).toEqual({ out: {} });
      // A bag only to look at plays nothing, and lays no bar.
      await open(named("boxes-look.json").scene);
      expect(await (await frame()).locator(".bar").isHidden()).toBe(true);
    },
  );

  test(
    "chooses an option by a tap, another in its place, and lets it go at a second",
    slow,
    async () => {
      await open(cases());
      const f = await frame();
      await tapOn("option-4");
      expect(await stateAt(1)).toEqual({ out: {}, chosen: "4" });
      await tapOn("option-5");
      expect(await stateAt(2)).toEqual({ out: {}, chosen: "5" });
      expect(await status()).toBe("5, chosen");
      await f.locator("rect.option-chosen").waitFor();
      await tapOn("option-5");
      expect(await stateAt(3)).toEqual({ out: {}, chosen: null });
      await f.locator("rect.option-chosen").waitFor({ state: "detached" });
    },
  );

  test(
    "plays by keys: the arrows walk the rows, Enter takes a ball, Ctrl and Z undo",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      await f.locator("main.boxes > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("red row, 4 balls");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("ArrowDown");
      expect(await status()).toBe("blue row, 3 balls");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ out: { blue: 1 } });
      expect(await status()).toBe("blue box, 1 ball");
      await undoKeys(tab);
      expect(await stateAt(2)).toEqual({ out: {} });
    },
  );

  test("turns its camera to a row, takes a tap through it, and back", slow, async () => {
    await open(key());
    const before = (await parts()).get("in-yellow") as Box;
    expect(await call("camera", { parts: ["in-yellow"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("in-yellow");
    expect(framed?.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ out: { yellow: 1 } });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("in-yellow") as Box).width).toBeCloseTo(before.width);
  });

  test("marks the parts the tutor highlights: the bag, a row and an option", slow, async () => {
    await open(key());
    expect(await call("highlight", { parts: ["bag", "in-red", "option-6"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    const f = await frame();
    await f.locator(".mark.highlight").first().waitFor();
    expect(await f.locator("rect.mark.highlight").count()).toBe(3);
  });

  test(
    "lays the brief's sizes on a phone's panel of 298: a ball and a slot 22, a row 26 high, the button 36, six options 44 by 36 in one line",
    slow,
    async () => {
      await open(cases());
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        for (const id of ["in-red.1", "box-red.1"]) {
          expect((at.get(id) as Box).width, id).toBeCloseTo(22, 0);
          expect((at.get(id) as Box).height, id).toBeCloseTo(22, 0);
        }
        expect((at.get("in-red") as Box).height).toBeCloseTo(26, 0);
        expect((at.get("draw") as Box).height).toBeCloseTo(36, 0);
        expect((at.get("draw") as Box).width).toBeCloseTo(298, 0);
        const options = ["2", "3", "4", "5", "6", "7"].map((id) => at.get(`option-${id}`) as Box);
        for (const o of options) {
          expect(o.width).toBeGreaterThanOrEqual(43.5);
          expect(o.height).toBeCloseTo(36, 0);
          expect(o.y).toBeCloseTo(options[0]?.y ?? 0, 0);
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
      f.locator('svg[aria-label^="Мешок с шарами"]'),
    );
    expect(dark).not.toBe(light);
  });
});
