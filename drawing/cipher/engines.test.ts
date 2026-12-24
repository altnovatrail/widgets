// The bundle of cipher in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every line, slot and thing a finger's
// size; steps 2 and 4 of the lesson's key filled by taps, a slot and then a line; a line tapped
// with no slot chosen, a slot let go by a second tap, a thing chosen with a slot chosen, another
// and let go; the line under the panel, its room kept, saying what comes first at a line or at a
// strip of a box that takes no tap; a strip's letter before it on a task; the fork's supposition
// laid faded with its ring on a widget resumed at it; the presses the panel takes, the keys, the tutor's camera and highlights, the
// brief's sizes on a phone's panel and the settings. The scene vectors themselves are played by the
// files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every
// message the widget sends is held to the protocol by the test host. The engines are those the
// environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { cipher } from "../../kinds/cipher/index.ts";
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
  openSegment,
  playedIn,
  type Tab,
  undoKeys,
} from "../play.engines.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  const choose = { move: { choose: "sun" }, state: {} };
  // Each move is waited on once, a fill's two taps too, and each sequence an opening, beside the
  // first.
  expect(weight({ sequences: [[choose, { move: { choose: "nus" } }], []] })).toBe(4);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 300_000 };

const cases = () => named("cipher-cases.json").scene;
const read = () => named("cipher-key-read.json").scene;
const write = () => named("cipher-key-write.json").scene;
const fork = () => named("cipher-fork-top.json").scene;

bundleInEngines("cipher", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  /** A slot and then a line: the fill of the slot with the line. */
  const fill = async (at: string, line: string) => {
    await tapOn(at);
    await tapOn(line);
  };

  choosing(on, {
    panel: "cipher",
    scene: named("cipher-cases.json").scene,
    part: "read-1",
    mark: "rect.mark.picked",
    next: { part: "box-ant", state: { read: {}, written: {}, chosen: "ant" } },
  });

  test(
    "gives every line, slot and thing 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "cipher" });
        const scene = cipher.read(vector.scene);
        if (!scene.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        for (const t of targets(layout(scene.scene, 640), scene.scene)) {
          const box = at.get(t.id);
          expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "fills step 2 of the key by taps, a slot under a code and then a line, to the state the step expects",
    slow,
    async () => {
      await open(read());
      const f = await frame();
      await tapOn("read-1");
      await f.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe("Slot under code 1: tap a line of the key to fill it.");
      await tapOn("key-1");
      expect(await stateAt(1)).toEqual({ read: { "1": "key-1" } });
      await f.locator("rect.mark.picked").waitFor({ state: "detached" });
      expect(await status()).toBe("Slot under code 1, F");
      await fill("read-2", "key-2");
      await fill("read-3", "key-3");
      await fill("read-4", "key-4");
      expect(await stateAt(4)).toEqual({
        read: { "1": "key-1", "2": "key-2", "3": "key-3", "4": "key-4" },
      });
      expect(await f.locator("text.value.filled").allTextContents()).toEqual(["F", "I", "S", "H"]);
    },
  );

  test(
    "fills step 4 of the key by taps, a slot under a letter and then a line, to the state the step expects",
    slow,
    async () => {
      await open(write());
      const f = await frame();
      const signs = await f.locator("g.thing").count();
      await fill("write-4", "key-1");
      await fill("write-1", "key-3");
      await fill("write-2", "key-4");
      await fill("write-3", "key-2");
      // The red heart under P mended to the pink one, in place of it.
      await fill("write-4", "key-6");
      expect(await stateAt(5)).toEqual({
        read: {},
        written: { "1": "key-3", "2": "key-4", "3": "key-2", "4": "key-6" },
        chosen: null,
      });
      expect(await status()).toBe("Slot under letter 4, pink heart");
      expect(await f.locator("g.thing").count()).toBe(signs + 4);
    },
  );

  test(
    "says a slot comes first at a line tapped with none, lets a slot go by a second tap, and chooses a thing with a slot chosen, another and lets it go",
    slow,
    async () => {
      await open(cases());
      const f = await frame();
      await tapOn("key-3");
      await quiet(tab);
      expect(await status()).toBe("Line 3: dash = T: tap a slot first, then a line of the key.");
      expect(await states()).toHaveLength(0);
      await tapOn("write-2");
      await f.locator("rect.mark.picked").waitFor();
      await tapOn("write-2");
      await f.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tapOn("read-3");
      await f.locator("rect.mark.picked").waitFor();
      await tapOn("box-ant");
      expect(await stateAt(1)).toEqual({ read: {}, written: {}, chosen: "ant" });
      await f.locator("rect.mark.picked").waitFor({ state: "detached" });
      await f.locator("rect.option-chosen").waitFor();
      expect(await status()).toBe("Options: ANT, chosen");
      await tapOn("box-tan");
      expect(await stateAt(2)).toEqual({ read: {}, written: {}, chosen: "tan" });
      await tapOn("box-tan");
      expect(await stateAt(3)).toEqual({ read: {}, written: {}, chosen: null });
      await f.locator("rect.option-chosen").waitFor({ state: "detached" });
      expect(await status()).toBe("Options: TAN");
    },
  );

  test(
    "says on the line under the panel, its room kept, that a slot comes first at a line or a strip of a box that takes no tap, and a line next with a slot chosen",
    slow,
    async () => {
      await open(write());
      const f = await frame();
      const bar = f.locator("p.bar-said");
      expect(await bar.isVisible()).toBe(true);
      expect(await bar.textContent()).toBe("");
      const kept = (await bar.boundingBox())?.height ?? 0;
      expect(kept).toBeGreaterThanOrEqual(28);
      // A line of the key before a slot: nothing played, the line says a slot comes first.
      await tapOn("key-3");
      await quiet(tab);
      expect(await bar.textContent()).toBe("Tap a slot first.");
      expect(await status()).toBe(
        "Line 3: green triangle = S: tap a slot first, then a line of the key.",
      );
      expect((await bar.boundingBox())?.height).toBe(kept);
      // A slot chosen takes the words away; a strip then plays nothing, keeps the slot chosen, and
      // the line says a line of the key comes next.
      await tapOn("write-1");
      await f.locator("rect.mark.picked").waitFor();
      expect(await bar.textContent()).toBe("");
      await tapOn("box-a");
      await quiet(tab);
      expect(await bar.textContent()).toBe("Now tap a line of the key.");
      expect(await f.locator("rect.mark.picked").count()).toBe(1);
      expect(await f.locator("rect.option-chosen").count()).toBe(0);
      expect(await states()).toHaveLength(0);
      // The fill the slot waited for, and the words gone with it.
      await tapOn("key-3");
      expect(await stateAt(1)).toEqual({ read: {}, written: { "1": "key-3" }, chosen: null });
      expect(await bar.textContent()).toBe("");
      // A strip with no slot chosen: a slot comes first, until a touch off every part.
      await tapOn("box-b");
      await quiet(tab);
      expect(await bar.textContent()).toBe("Tap a slot first.");
      expect(await states()).toHaveLength(1);
      const panel = (await f.locator("main.cipher > svg").boundingBox()) as Box;
      await click(tab, { x: panel.x + 1, y: panel.y + 1, width: 2, height: 2 });
      await quiet(tab);
      expect(await bar.textContent()).toBe("");
      expect((await bar.boundingBox())?.height).toBe(kept);
    },
  );

  test(
    "writes each strip's letter before it on a task, 12 px or more on a phone's panel, and none in a lesson",
    slow,
    async () => {
      const bus = named("ciphers-label-bus.json").scene as { box: readonly unknown[] };
      // The host's buttons may stand in any order: so may the strips, and each keeps its letter.
      const scene = { ...bus, box: [...bus.box].reverse() };
      await open(scene, { mode: "child", learner_moves: false });
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const f = await frame();
        const at = await parts();
        const host = (await tab.locator("#widget iframe").boundingBox()) as Box;
        const written = f.locator("text.strip-letter");
        expect(await written.allTextContents()).toEqual(["E", "D", "C", "B", "A"]);
        for (const face of await written.all()) {
          const id = `box-${(await face.textContent())?.toLowerCase()}`;
          const strip = at.get(id) as Box;
          const box = (await face.boundingBox()) as Box;
          const size = await face.evaluate((el) =>
            Number.parseFloat(
              (
                globalThis as unknown as {
                  getComputedStyle(element: unknown): { fontSize: string };
                }
              ).getComputedStyle(el).fontSize,
            ),
          );
          expect(size, id).toBeGreaterThanOrEqual(12);
          expect(box.x, id).toBeGreaterThanOrEqual(strip.x - 1);
          expect(box.x + box.width, id).toBeLessThanOrEqual(strip.x + 14 + 1);
          expect(box.x, id).toBeGreaterThanOrEqual(host.x);
        }
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
      await openSegment(tab, { scenes: { bus: scene }, steps: [{ scene: "bus", moves: [] }] });
      expect(await (await frame()).locator("rect.strip").count()).toBe(5);
      expect(await (await frame()).locator("text.strip-letter").count()).toBe(0);
    },
  );

  test("keeps no line under the panel where no tap comes to nothing", slow, async () => {
    await open(named("cipher-riddle.json").scene);
    const f = await frame();
    await f.locator("main.cipher > svg").waitFor();
    expect(await f.locator("p.bar-said:visible").count()).toBe(0);
  });

  test(
    "lays a supposition's codes faded under the note and rings the code it does not fit, on a widget resumed at it",
    slow,
    async () => {
      await open(fork(), {
        resume: { state: { chosen: null, supposed: "top" }, version: 1 },
      });
      const f = await frame();
      expect(await f.locator("g.thing.faded").count()).toBe(3);
      expect(await f.locator("rect.supposed-ring").count()).toBe(1);
      // The ring lies round the first code, a heart supposed under the triangle.
      const ring = (await f.locator("rect.supposed-ring").boundingBox()) as Box;
      const code = (await parts()).get("note-1") as Box;
      expect(ring.x).toBeLessThan(code.x);
      expect(ring.x + ring.width).toBeGreaterThan(code.x + code.width);
      expect(ring.y).toBeLessThan(code.y);
      expect(ring.y + ring.height).toBeGreaterThan(code.y + code.height);
    },
  );

  test(
    "plays by keys: the arrows move along the lines, the slots and the things, Enter taps, Escape lets a slot go, Ctrl and Z undo",
    slow,
    async () => {
      await open(cases());
      const f = await frame();
      await f.locator("main.cipher > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Line 1: dot, dash = A");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      for (let i = 0; i < 3; i += 1) await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Slot under code 1, empty");
      await tab.keyboard.press("Enter");
      await f.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Escape");
      await f.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tab.keyboard.press("Enter");
      await f.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Home");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ read: { "1": "key-1" }, written: {}, chosen: null });
      await tab.keyboard.press("End");
      expect(await status()).toBe("Options: TAN");
      await tab.keyboard.press(" ");
      expect(await stateAt(2)).toEqual({ read: { "1": "key-1" }, written: {}, chosen: "tan" });
      await undoKeys(tab);
      expect(await stateAt(3)).toEqual({ read: { "1": "key-1" }, written: {}, chosen: null });
    },
  );

  test("turns its camera to a word, takes a tap through it, and back", slow, async () => {
    await open(cases());
    const before = (await parts()).get("box-tan") as Box;
    expect(await call("camera", { parts: ["box-tan"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("box-tan") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ read: {}, written: {}, chosen: "tan" });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("box-tan") as Box).width).toBeCloseTo(before.width);
  });

  test("marks the parts the tutor highlights: a line, a code and a word", slow, async () => {
    await open(fork());
    expect(await call("highlight", { parts: ["key-2", "note-2", "box-pot"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    const f = await frame();
    await f.locator("rect.mark.highlight").first().waitFor();
    expect(await f.locator("rect.mark.highlight").count()).toBe(3);
  });

  test(
    "lays the brief's sizes on a phone's panel of 298: lines of 140 by 36 in two columns, signs of 32, slots of 36, pills of 80 by 36, the line under the panel 28 high",
    slow,
    async () => {
      await open(write());
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        const line = at.get("key-1") as Box;
        expect(line.width).toBeCloseTo(140);
        expect(line.height).toBeCloseTo(36);
        expect((at.get("key-4") as Box).y).toBeCloseTo(line.y);
        expect((at.get("note-1-1") as Box).width).toBeCloseTo(32);
        const slot = at.get("read-1") as Box;
        expect(slot.width).toBeGreaterThanOrEqual(36);
        expect(slot.height).toBeCloseTo(36);
        expect((at.get("box-a") as Box).width).toBeCloseTo(92);
        // The line under the panel keeps its room, 28 high on a phone.
        const bar = (await frame()).locator("p.bar-said");
        expect((await bar.boundingBox())?.height).toBeCloseTo(28, 0);
        await fill("write-1", "key-3");
        expect(await stateAt(1)).toEqual({ read: {}, written: { "1": "key-3" }, chosen: null });
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
      await open(fork());
      await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const pill = (await parts()).get("box-top") as Box;
        expect(pill.width).toBeCloseTo(80);
        expect(pill.height).toBeCloseTo(36);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(cases());
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('main.cipher > svg[aria-label^="Ключ шифра."]'),
    );
    expect(dark).not.toBe(light);
  });
});
