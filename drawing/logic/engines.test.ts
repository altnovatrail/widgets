// The bundle of logic in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size and every
// word within its room, step 4 of the lesson's key filled by taps to the brief's state, what a tap
// that plays nothing says on the line under the panel — a slot chosen, an item that goes in no
// slot, an item before a slot —, the parts that take no tap, a touch that is no tap, the slot let go at a
// lesson's step, the fork's suppositions with the parts they ring and the bar's line, the solver's
// showings — a step with its line under the panel, the answer, the two matches of an answer that
// cannot be told — and what takes them away, the keys, the tutor's camera and highlights, the
// settings, and the brief's sizes at a phone's width. The scene vectors themselves are played
// by the files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits them.
// Every message the widget sends is held to the protocol by the test host. The engines are those
// the environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  bundleInEngines,
  byHandle,
  choosing,
  click,
  laysSettings,
  openSegment,
  playedIn,
  type Tab,
  viewStep,
} from "../play.engines.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  expect(
    weight({ sequences: [[{ move: { choose: "a" }, state: {} }, { move: { choose: "b" } }], []] }),
  ).toBe(4);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 300_000 };

/** A text of the panel that names its room, as the stage holds it. */
type Roomed = {
  readonly textContent: string | null;
  readonly dataset: { readonly room?: string };
  getComputedTextLength(): number;
};

bundleInEngines("logic", (on) => {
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
  /** The words that name their room, each with the width its face lays it at. */
  const roomed = async () =>
    (await widgetFrame(tab)).locator("main.logic > svg").evaluate((stage) =>
      [...(stage.querySelectorAll("text[data-room]") as unknown as Iterable<Roomed>)].map((t) => ({
        text: t.textContent,
        width: t.getComputedTextLength(),
        room: Number(t.dataset.room),
      })),
    );

  test(
    "gives every slot and item a tap makes a move on 24 by 24, and keeps every word to its room, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "logic", version: 0 });
        const read = logic.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        const laid = layout(read.scene, 640);
        const state = logic.start(read.scene);
        const taken = laid.alone?.targets({ state, lang: "en" }) ?? targets(read.scene, laid);
        for (const t of taken) {
          const box = at.get(t.id);
          expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
        const words = await roomed();
        // A row whose options are the places' numbers alone writes no word; a picture always does.
        expect(words.length > 0, file).toBe(laid.alone !== null || laid.written.length > 0);
        for (const w of words) {
          expect(w.width, `${file}: ${w.text}`).toBeLessThanOrEqual(w.room + 0.5);
        }
      }
    },
  );

  test(
    "fills the line of pairs of the key's step 4 by taps, a slot and then a name, to the brief's state",
    slow,
    async () => {
      await open(named("logic-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      const before = await parts();
      const bar = frame.locator("p.bar-said");
      expect(await bar.isVisible()).toBe(true);
      const kept = (await bar.boundingBox())?.height ?? 0;
      expect(kept).toBeGreaterThanOrEqual(30);
      // A name before a slot plays nothing: the line says a slot comes first.
      await tapOn("box-remy");
      await expect.poll(() => bar.textContent()).toBe("Tap a slot first, then a name or a thing.");
      expect(await status()).toBe("Tap a slot first, then a name or a thing.");
      expect(await states()).toHaveLength(0);
      await tapOn("slot:drum");
      await frame.locator("rect.mark.picked").waitFor();
      expect(await bar.textContent()).toBe("Slot chosen: tap a name among the options.");
      expect(await status()).toBe("Slot: drum. Slot chosen: tap a name among the options.");
      expect((await bar.boundingBox())?.height).toBe(kept);
      // The panel the click focused shows no keys' cursor beside the slot chosen.
      expect(await frame.locator("rect.mark.cursor").count()).toBe(0);
      await tapOn("box-kit");
      expect(await stateAt(1)).toEqual({ pairs: { kit: "drum" }, chosen: null });
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      expect(await bar.textContent()).toBe("");
      await tapOn("slot:kite");
      await tapOn("box-zuri");
      expect(await stateAt(2)).toEqual({ pairs: { kit: "drum", zuri: "kite" }, chosen: null });
      await tapOn("slot:robot");
      await tapOn("box-remy");
      expect(await stateAt(3)).toEqual({
        pairs: { kit: "drum", remy: "robot", zuri: "kite" },
        chosen: null,
      });
      await expect
        .poll(() => frame.locator("text.held.filled").allTextContents())
        .toEqual(["Kit", "Zuri", "Remy"]);
      // No state moves a part: the pen's marks over the table keep their places.
      await settled(tab);
      expect(await parts()).toEqual(before);
    },
  );

  choosing(on, {
    panel: "logic",
    scene: named("logic-lesson-key.json").scene,
    part: "slot:drum",
    mark: "rect.mark.picked",
    next: { part: "box-kit", state: null },
  });

  test(
    "puts no words of an option in a slot and says so under the panel; lets the slot go by a second tap; with no slot chooses the words, an answer, and no thing",
    slow,
    async () => {
      await open(named("logic-cases.json").scene);
      const frame = await widgetFrame(tab);
      await tapOn("slot:ben");
      await frame.locator("rect.mark.picked").waitFor();
      const bar = frame.locator("p.bar-said");
      await tapOn("box-untold");
      await expect.poll(status).toBe("A slot takes a name or a thing, not these words.");
      expect(await bar.textContent()).toBe("A slot takes a name or a thing, not these words.");
      await tapOn("box-cap");
      await expect.poll(status).toBe("That one is given already: it goes in no slot.");
      expect(await bar.textContent()).toBe("That one is given already: it goes in no slot.");
      expect(await frame.locator("rect.mark.picked").count()).toBe(1);
      await tapOn("slot:ben");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await expect.poll(() => bar.textContent()).toBe("");
      await tapOn("box-cup");
      await expect.poll(() => bar.textContent()).toBe("Tap a slot first, then a name or a thing.");
      await quiet(tab);
      expect(await states()).toHaveLength(0);
      // The words of an option are an answer: chosen with no slot, though the scene plays fill.
      await tapOn("box-untold");
      expect(await stateAt(1)).toEqual({ pairs: {}, chosen: "untold" });
      await frame.locator("rect.mark.chosen").waitFor();
      expect(await bar.textContent()).toBe("");
    },
  );

  test(
    "takes the words of a slot chosen off the line under the panel at a lesson's step that lays the state that stood",
    slow,
    async () => {
      const step = { scene: "s", moves: [] };
      await openSegment(tab, {
        scenes: { s: named("logic-lesson-key.json").scene },
        steps: [step, step],
      });
      const bar = (await widgetFrame(tab)).locator("p.bar-said");
      await tapOn("slot:drum");
      await expect.poll(() => bar.textContent()).toBe("Slot chosen: tap a name among the options.");
      await viewStep(tab, 1);
      await expect.poll(() => bar.textContent()).toBe("");
    },
  );

  test(
    "takes no tap on a cell, a head, a place's picture or a slot the scene gives",
    slow,
    async () => {
      await open(named("logic-lesson-key.json").scene);
      for (const id of ["cell:zuri:kite", "head:kit", "head:drum"]) await tapOn(id);
      // The first state a tap makes is the fill's: the taps before it made none.
      await tapOn("slot:drum");
      await tapOn("box-kit");
      expect(await stateAt(1)).toEqual({ pairs: { kit: "drum" }, chosen: null });
      await open(named("logic-row-cases.json").scene);
      const at = await parts();
      const place = at.get("1") as Box;
      await tab.mouse.click(place.x + place.width / 2, place.y + 12);
      await click(tab, at.get("slot:4"));
      const frame = await widgetFrame(tab);
      expect(await frame.locator("rect.mark.picked").count()).toBe(0);
      expect(await states()).toHaveLength(0);
      // The given name stands in its slot, and a tap fills the slot under another house.
      expect(await frame.locator("text.held.given").allTextContents()).toEqual(["Una"]);
      await tapOn("slot:1");
      await tapOn("box-mae");
      expect(await stateAt(1)).toEqual({ pairs: { mae: "1" }, chosen: null });
    },
  );

  test(
    "lays a supposition faded with what follows from it, rings the places of the clue it breaks and names the name left with none, as the tutor's handle supposes",
    slow,
    async () => {
      // No tap supposes: a lesson's fork does by its option, the tutor by its handle.
      await open(named("logic-lesson-fork.json").scene);
      const frame = await widgetFrame(tab);
      const supposed = async (house: string, version: number) => {
        await byHandle(tab, "suppose", { pairs: { mae: house } });
        await stateAt(version);
        await quiet(tab);
      };
      const ringedAt = async () => {
        const marks = await frame.locator("rect.mark.break").all();
        const boxes = await Promise.all(marks.map((mark) => mark.boundingBox()));
        return boxes.map((box) => (box?.x ?? 0) + (box?.width ?? 0) / 2);
      };
      const centres = async (ids: readonly string[]) => {
        const at = await parts();
        return ids.map((id) => {
          const box = at.get(id) as Box;
          return box.x + box.width / 2;
        });
      };
      await supposed("3", 1);
      expect(await frame.locator("text.held.supposed").allTextContents()).toEqual(["Mae"]);
      expect(await frame.locator("text.bar-said").count()).toBe(0);
      const broken = await ringedAt();
      const houses = await centres(["3", "4"]);
      expect(broken).toHaveLength(2);
      broken.forEach((x, i) => {
        expect(x).toBeCloseTo(houses[i] as number, 0);
      });
      await supposed("2", 2);
      expect(await frame.locator("text.bar-said").allTextContents()).toEqual([
        "No place is left for Teo.",
      ]);
      expect(await frame.locator("rect.mark.break").count()).toBe(2);
      for (const w of await roomed())
        expect(w.width, w.text ?? "").toBeLessThanOrEqual(w.room + 0.5);
      await supposed("1", 3);
      expect(await frame.locator("text.held.supposed").allTextContents()).toEqual([
        "Mae",
        "Lio",
        "Teo",
      ]);
      expect(await frame.locator("rect.mark.break").count()).toBe(0);
      expect(await frame.locator("text.bar-said").count()).toBe(0);
    },
  );

  test(
    "on several lists and on tellers of two sentences at a phone's width lays every cell and square a tap's size and every word in its room, and names the child left with nothing under the table it is in",
    slow,
    async () => {
      await open(named("who-has-what-3-fork.json").scene);
      const wide = await width("298px");
      try {
        for (const [file, count] of [
          ["who-has-what-3-fork.json", 18],
          ["logic-lists-four.json", 32],
          ["ordering-4-key.json", 27],
          ["true-and-false-4-key.json", 18],
          ["logic-tellers-pairs-marks.json", 6],
          ["logic-tellers-pairs-four.json", 32],
          ["logic-tellers-pairs-boxes.json", 0],
        ] as const) {
          await open(named(file).scene);
          await width("298px");
          await quiet(tab);
          const taps = [...(await parts())].filter(([id]) => /^(cell|mark):/.test(id));
          expect(taps, file).toHaveLength(count);
          for (const [id, box] of taps) {
            expect(Math.min(box.width, box.height), `${file}: ${id}`).toBeGreaterThanOrEqual(24);
          }
          for (const w of await roomed()) {
            expect(w.width, `${file}: ${w.text}`).toBeLessThanOrEqual(w.room + 0.5);
          }
        }
        await open(named("who-has-what-3-fork.json").scene);
        await width("298px");
        await quiet(tab);
        const frame = await widgetFrame(tab);
        const at = await parts();
        const bar = frame.locator("text.bar-said");
        for (const [thing, said, cell] of [
          ["star", "Nothing is left for Sara.", "cell:sara:green"],
          ["moon", "Nothing is left for Arjun.", "cell:arjun:moon"],
        ] as const) {
          await byHandle(tab, "suppose", { pairs: { sara: thing } });
          await expect.poll(() => bar.allTextContents()).toEqual([said]);
          const ring = (await frame.locator("rect.mark.break").boundingBox()) as Box;
          const ringed = at.get(cell) as Box;
          expect(ring.x + ring.width / 2).toBeCloseTo(ringed.x + ringed.width / 2, 0);
          for (const w of await roomed()) {
            expect(w.width, w.text ?? "").toBeLessThanOrEqual(w.room + 0.5);
          }
        }
      } finally {
        await width(wide);
      }
    },
  );

  test(
    "says a step's line under the panel, which asks its height while the line stands and moves no part, and lets the showing go at the next state and at clear",
    slow,
    async () => {
      await open(named("logic-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      const high = async () => ((await tab.locator("#widget iframe").boundingBox()) as Box).height;
      const before = await parts();
      const bare = await high();
      expect(await call("show_step", { n: 2 }, 0, 1)).toMatchObject({
        result: { outcome: "done", version: 0 },
      });
      const said = frame.locator("p.solver");
      await expect.poll(() => said.textContent()).toBe("Step 2: by clue 1.");
      expect(await frame.locator("path.cross.shown").count()).toBe(2);
      expect(await frame.locator("path.tick.shown").count()).toBe(1);
      await settled(tab);
      expect(await parts()).toEqual(before);
      const line = (await said.boundingBox()) as Box;
      const panel = (await frame.locator("main.logic > svg").boundingBox()) as Box;
      expect(line.y).toBeGreaterThanOrEqual(panel.y + panel.height - 0.5);
      await expect.poll(high).toBeGreaterThanOrEqual(bare + line.height - 1);
      // A new state goes the showing, and the panel is its own height: the tutor's choice, as the
      // panel chooses no item on a scene that plays fill.
      expect(await call("choose", { thing: "kit" }, 0, 2)).toMatchObject({
        result: { outcome: "done" },
      });
      expect(await stateAt(1)).toEqual({ pairs: {}, chosen: "kit" });
      await frame.locator("path.shown").first().waitFor({ state: "detached" });
      expect(await said.isHidden()).toBe(true);
      await expect.poll(high).toBeCloseTo(bare, 0);
      // The answer stands until clear: Remy framed beside the learner's ring round Kit.
      expect(await call("show_answer", {}, 1, 3)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.answer").waitFor();
      expect(await frame.locator("rect.mark.chosen").count()).toBe(1);
      expect(await frame.locator("text.held.shown").allTextContents()).toEqual([
        "Kit",
        "Remy",
        "Zuri",
      ]);
      expect(await call("clear", {}, 1, 4)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.answer").waitFor({ state: "detached" });
      expect(await frame.locator("path.shown").count()).toBe(0);
      expect(await parts()).toEqual(before);
    },
  );

  test(
    "lays one of two matches faded and rings the other where the answer cannot be told, and refuses its steps",
    slow,
    async () => {
      await open(named("who-has-what-treats-undecided.json").scene);
      const frame = await widgetFrame(tab);
      expect(await call("show_step", { n: 1 }, 0, 1)).toMatchObject({
        result: { outcome: "refused", reason: "no-steps" },
      });
      expect(await call("show_answer", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.answer").waitFor();
      expect(await frame.locator("path.tick.shown.tried").count()).toBe(3);
      expect(await frame.locator("rect.mark.other").count()).toBe(2);
      expect(await frame.locator("p.solver").isHidden()).toBe(true);
    },
  );

  test(
    "takes a showing away at a lesson's step of another scene, though its state and version stand",
    slow,
    async () => {
      // The riddle and the task both start with nothing chosen, so the view lays no new version.
      await openSegment(tab, {
        scenes: {
          riddle: named("logic-lesson-riddle.json").scene,
          own: named("who-has-what-park-toys.json").scene,
        },
        steps: [
          { scene: "riddle", moves: [] },
          { scene: "own", moves: [] },
        ],
      });
      const frame = await widgetFrame(tab);
      expect(await call("show_answer", {}, 0, 1)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.answer").waitFor();
      await viewStep(tab, 1);
      await frame.locator("rect.mark.answer").waitFor({ state: "detached" });
      expect(await frame.locator("path.shown").count()).toBe(0);
    },
  );

  test(
    "plays by keys: the arrows move along the slots and the box, Enter taps, Escape lets a slot go and its line, Ctrl and Z undo",
    slow,
    async () => {
      await open(named("logic-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.logic > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Slot: kite, empty");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      const bar = frame.locator("p.bar-said");
      expect(await bar.textContent()).toBe("Slot chosen: tap a name among the options.");
      await tab.keyboard.press("Escape");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      expect(await bar.textContent()).toBe("");
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("End");
      expect(await status()).toBe("Options: Zuri");
      await tab.keyboard.press(" ");
      expect(await stateAt(1)).toEqual({ pairs: { zuri: "kite" }, chosen: null });
      // With no slot chosen, Enter on a name plays nothing on a scene that plays fill.
      await tab.keyboard.press("Enter");
      await expect.poll(() => bar.textContent()).toBe("Tap a slot first, then a name or a thing.");
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(2)).toEqual({ pairs: {}, chosen: null });
    },
  );

  test(
    "turns its camera to an item of the box, takes a tap through it, and back",
    slow,
    async () => {
      await open(named("logic-lesson-riddle.json").scene);
      const before = (await parts()).get("box-suri") as Box;
      expect(await call("camera", { parts: ["box-suri"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await settled(tab);
      const framed = (await parts()).get("box-suri") as Box;
      expect(framed.width).toBeGreaterThan(before.width);
      await click(tab, framed);
      expect(await stateAt(1)).toEqual({ chosen: "suri" });
      expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      expect(((await parts()).get("box-suri") as Box).width).toBeCloseTo(before.width);
    },
  );

  test(
    "marks the parts the tutor highlights: a row, a column, a slot and an item of the box",
    slow,
    async () => {
      await open(named("logic-lesson-key.json").scene);
      const hinted = ["row:zuri", "col:kite", "slot:drum", "box-kit"];
      expect(await call("highlight", { parts: hinted }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const frame = await widgetFrame(tab);
      await frame.locator("rect.mark.highlight").first().waitFor();
      expect(await frame.locator("rect.mark.highlight").count()).toBe(4);
    },
  );

  test(
    "lays the brief's sizes at a phone's width: a table of three with columns of 72 and rows of 40, slots of 56 by 32, the key's panel 280 high",
    slow,
    async () => {
      await open(named("logic-lesson-key.json").scene);
      const wide = await width("390px");
      try {
        await quiet(tab);
        const at = await parts();
        const name = at.get("head:kit") as Box;
        const cell = at.get("cell:kit:drum") as Box;
        const slot = at.get("slot:drum") as Box;
        expect(name.width).toBeCloseTo(64);
        expect(cell.width).toBeCloseTo(72);
        expect(cell.height).toBeCloseTo(40);
        expect(slot.width).toBeCloseTo(56);
        expect(slot.height).toBeCloseTo(32);
        expect(slot.x + slot.width / 2).toBeCloseTo(cell.x + cell.width / 2);
        const frame = await widgetFrame(tab);
        const panel = (await frame.locator("main.logic > svg").boundingBox()) as Box;
        expect(panel.height).toBeCloseTo(280);
        await tapOn("slot:drum");
        await tapOn("box-kit");
        expect(await stateAt(1)).toEqual({ pairs: { kit: "drum" }, chosen: null });
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test(
    "says on one line under the panel, at a phone's width and in Russian, a slot first and a slot chosen; the fork's answer keeps the fork's height",
    slow,
    async () => {
      await open(named("logic-lesson-key.json").scene);
      const wide = await width("298px");
      try {
        await tab.evaluate(() =>
          (globalThis as unknown as Page).host.notify("settings", { language: "ru" }),
        );
        await quiet(tab);
        const frame = await widgetFrame(tab);
        const bar = frame.locator("p.bar-said");
        const kept = (await bar.boundingBox())?.height ?? 0;
        expect(kept).toBeCloseTo(30, 0);
        await tapOn("box-kit");
        await expect
          .poll(() => bar.textContent())
          .toBe("Сначала нажми на ячейку, потом на имя или вещь.");
        expect((await bar.boundingBox())?.height).toBeCloseTo(kept, 0);
        await tapOn("slot:drum");
        await expect
          .poll(() => bar.textContent())
          .toBe("Ячейка выбрана: нажми на имя среди вариантов.");
        expect((await bar.boundingBox())?.height).toBeCloseTo(kept, 0);
        const high = async () =>
          ((await tab.locator("#widget iframe").boundingBox()) as Box).height;
        await open(named("logic-lesson-fork.json").scene);
        await quiet(tab);
        const fork = await high();
        await open(named("logic-lesson-fork-answer.json").scene);
        await quiet(tab);
        expect(await high()).toBeCloseTo(fork, 0);
        await open(named("logic-lesson-riddle.json").scene);
        await quiet(tab);
        expect(await (await widgetFrame(tab)).locator("p.bar-said").isVisible()).toBe(false);
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test(
    "turns the days at the heads of a phone's table on their side, each within its head and its own width",
    slow,
    async () => {
      await open(named("ordering-5-days.json").scene);
      const was = await width("298px");
      await quiet(tab);
      const at = await parts();
      const frame = await tab.locator("#widget iframe").boundingBox();
      const drawn = await (await widgetFrame(tab))
        .locator("text.name[transform]")
        .evaluateAll((all) =>
          all.map((el) => {
            const b = el.getBoundingClientRect();
            return { text: el.textContent, x: b.x, y: b.y, width: b.width, height: b.height };
          }),
        );
      expect(drawn.map((w) => w.text)).toEqual([
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
      ]);
      for (const [i, w] of drawn.entries()) {
        const head = at.get(`head:${["mon", "tue", "wed", "thu", "fri"][i]}`) as Box;
        const [x, y] = [w.x + (frame?.x ?? 0), w.y + (frame?.y ?? 0)];
        expect(w.height, String(w.text)).toBeGreaterThan(w.width);
        expect(x, String(w.text)).toBeGreaterThanOrEqual(head.x);
        expect(x + w.width, String(w.text)).toBeLessThanOrEqual(head.x + head.width);
        expect(y, String(w.text)).toBeGreaterThanOrEqual(head.y - 1);
        expect(y + w.height, String(w.text)).toBeLessThanOrEqual(head.y + head.height + 1);
      }
      await width(was);
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("logic-lesson-key.json").scene);
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator('svg[aria-label^="У кого что."]'),
    );
    expect(dark).not.toBe(light);
  });
});
