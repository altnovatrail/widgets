// The bundle of expr in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size, step 4 of
// the lesson's key filled by taps to the brief's state, a card a place does not take, a given tile
// or box that takes no tap, the fork's suppositions and the parts they break at on a widget resumed
// at them, the solver's showings — the run, the machine turned round in the row's room and the
// answer —, the keys, the tutor's camera and highlights, the settings, the brief's sizes at a
// phone's width, and a scene of rule cards that lays no part. The scene vectors themselves are played by
// the files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every
// message the widget sends is held to the protocol by the test host. The engines are those the
// environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { expr } from "../../kinds/expr/index.ts";
import fork from "../../kinds/expr/vectors/expr-lesson-fork.json" with { type: "json" };
import rules from "../../kinds/expr/vectors/rules-two-cards-two-steps.json" with { type: "json" };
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
  laysSettings,
  leavesOptions,
  playedIn,
  type Tab,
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
    weight({ sequences: [[{ move: { choose: 1 }, state: {} }, { move: { choose: 2 } }], []] }),
  ).toBe(4);
});

const slow = { timeout: 60_000 };
/** A test that opens every vector the engine plays, whose count grows with the kind's scenes. */
const everyVector = { timeout: 300_000 };

bundleInEngines("expr", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;

  leavesOptions(on, named("rules-machine-hidden-box.json").scene, /^box/);

  choosing(on, {
    panel: "expr",
    scene: named("expr-lesson-key.json").scene,
    part: "turn-op-2",
    mark: "rect.mark.picked",
    next: { part: "box-add-3", state: { filled: {}, chosen: "+3" } },
  });
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const width = (to: string) =>
    tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
      const was = el.style.width;
      el.style.width = to;
      return was;
    }, to);

  test(
    "gives every place and card a tap makes a move on 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "expr", version: 0 });
        const read = expr.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        for (const t of targets(read.scene, layout(read.scene, 640))) {
          const box = at.get(t.id);
          expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "fills the turned machine of the key's step 4 by taps, a box and then a card, as the brief's state",
    slow,
    async () => {
      await open(named("expr-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await tapOn("turn-op-2");
      await frame.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe(
        "Turned box 2: empty: tap a card among the options to put it there.",
      );
      await tapOn("box-add-3");
      expect(await stateAt(1)).toEqual({ filled: { "turn-op-2": "+3" }, chosen: null });
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tapOn("turn-op-1");
      await tapOn("box-take-5");
      expect(await stateAt(2)).toEqual({
        filled: { "turn-op-1": "-5", "turn-op-2": "+3" },
        chosen: null,
      });
      expect(await frame.locator("text.filled").allTextContents()).toEqual(["−5", "+3"]);
    },
  );

  test(
    "puts no card on a place that does not take it and says so; lets the place go by a second tap; chooses a card",
    slow,
    async () => {
      await open(named("expr-cases.json").scene);
      const frame = await widgetFrame(tab);
      await tapOn("tile-2");
      await tapOn("box-take-6");
      await settled(tab);
      const bar = frame.locator("p.bar-said");
      expect(await status()).toBe("A tile takes a number: tap a number.");
      expect(await bar.textContent()).toBe("A tile takes a number: tap a number.");
      expect(await states()).toHaveLength(0);
      await tapOn("tile-2");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      expect(await bar.textContent()).toBe("");
      await tapOn("box-take-6");
      expect(await stateAt(1)).toEqual({ filled: {}, chosen: "-6" });
      expect(await frame.locator("rect.mark.chosen").count()).toBe(1);
    },
  );

  test(
    "says on the line over a letter's picture why a sum is refused, until the next tap",
    slow,
    async () => {
      await open(named("letter-too-large.json").scene);
      const line = (await widgetFrame(tab)).locator("text.line");
      for (const id of ["tile-2", "tile-1", "tile-2", "tile-1", "tile-3"]) await tapOn(id);
      await settled(tab);
      expect(await line.textContent()).toBe("Too large a sum for a box here.");
      expect(await status()).toBe("Too large a sum for a box here.");
      expect(await states()).toHaveLength(2);
      await tapOn("tile-1");
      expect(await line.textContent()).toBe("Tap two boxes to add them.");
    },
  );

  test(
    "keeps the keys on the box named, the targets before it changed, and marks the answer's card then",
    slow,
    async () => {
      await open(named("name-the-unknown-6-own-row.json").scene);
      const frame = await widgetFrame(tab);
      expect(await call("show_answer", {}, 0, 1)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      expect(await frame.locator("rect.mark.answer").count()).toBe(0);
      await frame.locator("main.expr > svg").focus();
      for (let i = 0; i < 2; i++) await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Box 4, empty");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toMatchObject({ named: "tile-4" });
      expect(await call("show_answer", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.answer").waitFor();
      // Before the letter had its box the cards stood nearer the first target: the key now chooses.
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe("Box 4, x, chosen");
      expect(await states()).toHaveLength(1);
    },
  );

  test("takes no tap on a given tile or box", slow, async () => {
    await open(named("expr-lesson-key.json").scene);
    for (const id of ["tile-3", "op-1", "op-2"]) await tapOn(id);
    await settled(tab);
    expect(await states()).toHaveLength(0);
    await tapOn("box-10");
    expect(await stateAt(1)).toEqual({ filled: {}, chosen: 10 });
  });

  test(
    "lays a supposition faded through the chain and rings the part it breaks at, on a widget resumed at it",
    slow,
    async () => {
      // The shares play the fork's suppositions by their handle; a widget resumed lays them too.
      const resumed = async (supposed: number) => {
        await open(fork.scene, {
          resume: { state: { filled: {}, chosen: null, supposed }, version: 1 },
        });
        return widgetFrame(tab);
      };
      let frame = await resumed(3);
      expect(await frame.locator("text.supposed").allTextContents()).toEqual(["3"]);
      expect(await frame.locator("rect.mark.break").count()).toBe(1);
      const op = (await parts()).get("op-1") as Box;
      const mark = await frame.locator("rect.mark.break").boundingBox();
      expect((mark?.x ?? 0) + (mark?.width ?? 0) / 2).toBeCloseTo(op.x + op.width / 2, 0);
      frame = await resumed(11);
      expect(await frame.locator("text.supposed").allTextContents()).toEqual(["11", "7"]);
      expect(await frame.locator("rect.mark.break").count()).toBe(0);
    },
  );

  test(
    "lays the solver's showings in its green — the run, the machine turned round under its boxes, the answer and its card — until the next tap",
    slow,
    async () => {
      // The key's machine turning no machine: the turned machine is laid in the room.
      const { turned: _, ...chain } = named("expr-lesson-key.json").scene as Record<
        string,
        unknown
      >;
      await open(chain);
      const frame = await widgetFrame(tab);
      const before = await parts();
      // One reply, one batch: a call of another batch takes away what the last one showed.
      for (const handle of ["show_run", "show_turned", "show_answer"]) {
        expect(await call(handle, {}, 0, 1), handle).toMatchObject({
          result: { outcome: "done", version: 0 },
        });
      }
      await settled(tab);
      expect(await frame.locator("text.shown.run").allTextContents()).toEqual(["15"]);
      expect(await frame.locator("text.shown.answer").allTextContents()).toEqual(["10"]);
      expect(await frame.locator("text.shown.turned").allTextContents()).toEqual(["−5", "+3"]);
      expect(await frame.locator("text.asked").count()).toBe(0);
      expect(await frame.locator("rect.mark.answer").count()).toBe(1);
      // The turned machine lies in the room under the chain, each frame under its box and above
      // the row of options, and no part has moved for it.
      const laid = frame.locator("rect.op.laid");
      expect(await laid.count()).toBe(2);
      for (const n of [1, 2]) {
        const above = before.get(`op-${n}`) as Box;
        const under = (await laid.nth(n - 1).boundingBox()) as Box;
        expect(under.x + under.width / 2).toBeCloseTo(above.x + above.width / 2, 0);
        expect(under.y).toBeGreaterThan(above.y + above.height);
        expect(under.y + under.height).toBeLessThan((before.get("box") as Box).y);
      }
      expect(await parts()).toEqual(before);
      // The learner's tap lays another version, and the showings go.
      await tapOn("box-10");
      expect(await stateAt(1)).toEqual({ filled: {}, chosen: 10 });
      await frame.locator("rect.mark.chosen").waitFor();
      expect(await frame.locator("text.shown").count()).toBe(0);
      expect(await frame.locator("rect.op.laid").count()).toBe(0);
      expect(await frame.locator("rect.mark.answer").count()).toBe(0);
      expect(await frame.locator("text.asked").count()).toBe(1);
      // Over a wrong card on the tile asked the answer is written, and its card is marked only once
      // that tile is chosen: with no place chosen a tap on the card is a choice, which answers
      // nothing there.
      await tapOn("tile-1");
      await tapOn("box-9");
      // The fill lets the 10 chosen go.
      expect(await stateAt(2)).toEqual({ filled: { "tile-1": 9 }, chosen: null });
      expect(await call("show_answer", {}, 2, 2)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      expect(await frame.locator("text.shown.answer").allTextContents()).toEqual(["10"]);
      expect(await frame.locator("rect.mark.answer").count()).toBe(0);
      await tapOn("tile-1");
      await frame.locator("rect.mark.answer").waitFor();
      expect(await frame.locator("text.shown.answer").allTextContents()).toEqual(["10"]);
    },
  );

  test(
    "plays by keys: the arrows move along the places and the cards, Enter taps, Escape lets a place go, Ctrl and Z undo",
    slow,
    async () => {
      await open(named("expr-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.expr > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Tile 2: empty");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Escape");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tab.keyboard.press("End");
      expect(await status()).toBe("takes away 5");
      await tab.keyboard.press(" ");
      expect(await stateAt(1)).toEqual({ filled: {}, chosen: "-5" });
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(2)).toEqual({ filled: {}, chosen: null });
    },
  );

  test("turns its camera to a box, takes a tap through it, and back", slow, async () => {
    await open(named("expr-lesson-riddle.json").scene);
    const before = (await parts()).get("box-11") as Box;
    expect(await call("camera", { parts: ["box-11"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("box-11") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ filled: {}, chosen: 11 });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("box-11") as Box).width).toBeCloseTo(before.width);
  });

  test("marks the parts the tutor highlights: a tile, a box and a card", slow, async () => {
    await open(named("expr-lesson-key.json").scene);
    expect(await call("highlight", { parts: ["tile-3", "op-2", "box-15"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    const frame = await widgetFrame(tab);
    await frame.locator("rect.mark.highlight").first().waitFor();
    expect(await frame.locator("rect.mark.highlight").count()).toBe(3);
  });

  test(
    "lays the brief's sizes at a phone's width: tiles of 40, boxes of 52, the turned row under its boxes",
    slow,
    async () => {
      await open(named("expr-lesson-key.json").scene);
      const wide = await width("390px");
      try {
        await quiet(tab);
        const at = await parts();
        const tile = at.get("tile-1") as Box;
        const op = at.get("op-1") as Box;
        expect(tile.width).toBeCloseTo(40);
        expect(tile.height).toBeCloseTo(40);
        expect(op.width).toBeCloseTo(52);
        const end = at.get("tile-3") as Box;
        expect(end.x + end.width - tile.x).toBeCloseTo(288);
        const turned = at.get("turn-op-1") as Box;
        expect(turned.x).toBeCloseTo(op.x);
        expect(turned.width).toBeCloseTo(52);
        expect(turned.y).toBeGreaterThan(op.y + op.height);
        await tapOn("turn-op-1");
        await tapOn("box-take-5");
        expect(await stateAt(1)).toEqual({ filled: { "turn-op-1": "-5" }, chosen: null });
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test("lays a scene of rule cards as its room alone, with no part", slow, async () => {
    const ready = await open(rules.scene);
    expect(ready.result).toMatchObject({ kind: "expr", version: 0 });
    expect((await parts()).size).toBe(0);
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("expr-lesson-key.json").scene);
    await tapOn("tile-2");
    await tapOn("box-add-3");
    const bar = (await widgetFrame(tab)).locator("p.bar-said");
    expect(await bar.textContent()).toBe("A tile takes a number: tap a number.");
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator('svg[aria-label^="Числовая машина."]'),
    );
    expect(dark).not.toBe(light);
    // A refusal told in the language before goes.
    expect(await bar.textContent()).toBe("");
  });
});
