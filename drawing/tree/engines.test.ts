// The bundle of tree in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size; step 2 of
// the lesson's key by taps, every ride grown and nothing of the key's moved; an option chosen,
// another and let go; the fork's two options as a lesson's view plays them, the tree laid anew in
// each order and the options where they stood; the presses the panel takes, the keys, the tutor's
// camera and highlights, a run of leaves one outline, the solver's ways and answer gone at a tap,
// the settings, the brief's sizes on a phone's panel; of coins, step 2 of the key paid by taps,
// nothing moved, a wrong coin taken back by the widget's undo and the purse laid again by its
// reset, the buttons hidden with their room kept where the host takes every touch, the fork's coin
// of 2 played on by taps, a purse chosen by its frame, a kind tried on the hidden coins and let go,
// the ways of a table kept by taps, a payment that is not the price or stands already refused in
// the words under the panel, whose room moves nothing, and a line laid on the tray by its handle;
// and the brief's sizes on a phone's panel; and, on the narrower panel of a sheet drawn back, a
// tray of eight whole, a coin taken past its disc, the choices in one line and a card grown by a
// tap above its cell. The scene vectors themselves are played by the files of their shares,
// `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every message the widget sends is
// held to the protocol by the test host. The engines are those the environment's ENGINES names, all
// three without it.

import { beforeAll, expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import type { State } from "../../kinds/tree/kind.ts";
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
  laysHostMoves,
  laysSettings,
  oneHintTag,
  openSegment,
  playedIn,
  pressing,
  type Tab,
  undoKeys,
  viewStep,
} from "../play.engines.ts";
import { reachOf } from "./gesture.ts";
import { laidFor } from "./modes.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  const grow = { move: { grow: "bus" }, state: {} };
  // Each move is one tap, waited on, and each sequence an opening, beside the first.
  expect(weight({ sequences: [[grow, { move: { choose: "6" } }], []] })).toBe(4);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 300_000 };

const key = () => named("tree-lesson-key.json").scene;
const riddle = () => named("tree-lesson-riddle.json").scene;
const fork = () => named("tree-lesson-fork.json").scene;

/** The boxes of the parts as the widget reports them, by their IDs. */
const boxesOf = (at: Map<string, Box>) =>
  new Map([...at].map(([id, { x, y, width, height }]) => [id, { x, y, width, height }]));

bundleInEngines("tree", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const frame = () => widgetFrame(tab);
  /** A part as the widget last reported it, with its label. */
  const told = async (id: string) => {
    const last = [...(await sentBy(tab))]
      .reverse()
      .find((m) => Array.isArray(m.params?.parts) || Array.isArray(m.result?.parts));
    const list = (last?.params?.parts ?? last?.result?.parts ?? []) as {
      id: string;
      label: string;
    }[];
    return list.find((part) => part.id === id);
  };

  pressing(on, { panel: "tree", scene: key(), part: "bus", mark: null });

  test(
    "gives every target 24 by 24 — a node to grow, a coin, a kind, a holder, an option —, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "tree" });
        const read = tree.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene of the kind`);
        const start = ((vector.start as { state?: unknown }).state ?? {}) as State;
        const at = await parts();
        for (const t of reachOf(laidFor(read.scene, 640, start), read.scene, start)) {
          expect(at.get(t.id)?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(at.get(t.id)?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "grows every ride of the key by taps, step 2: six leaves laid, nothing of the key's moved",
    slow,
    async () => {
      await open(key());
      const before = boxesOf(await parts());
      expect(before.has("bus.kite")).toBe(false);
      for (const ride of ["bus", "ship", "car"]) await tapOn(ride);
      expect(await stateAt(3)).toEqual({ grown: ["bus", "car", "root", "ship"] });
      await settled(tab);
      expect(await status()).toBe("car, grown");
      const after = boxesOf(await parts());
      for (const leaf of ["bus.kite", "bus.drum", "ship.kite", "ship.drum", "car.kite", "car.drum"])
        expect(after.has(leaf), leaf).toBe(true);
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      expect(await (await frame()).locator("path.branch").count()).toBe(4);
    },
  );

  test(
    "chooses a number by a tap, another in its place, and lets it go at a second",
    slow,
    async () => {
      await open(riddle());
      const f = await frame();
      await tapOn("option-8");
      expect(await stateAt(1)).toEqual({ chosen: "8" });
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
    "lays the tree anew in the order of each of the fork's options a lesson's view plays, the options where they stood",
    slow,
    async () => {
      const step = {
        scene: "fork",
        moves: [],
        fork: [
          { option: 0, move: { "grow-all": { order: "any" } } },
          { option: 1, move: { "grow-all": { order: "after" } } },
        ],
      };
      await openSegment(tab, { scenes: { fork: fork() }, steps: [step] });
      const options = (at: Map<string, Box>) =>
        [...boxesOf(at)].filter(([id]) => id.startsWith("option-"));
      const start = await parts();
      expect(start.has("ada.bo")).toBe(false);
      const f = await frame();

      await viewStep(tab, 0, 0);
      expect(await stateAt(1)).toEqual({ grown: ["ada", "bo", "cy", "di", "root"], order: "any" });
      await settled(tab);
      const every = await parts();
      expect((await told("bo.ada"))?.label).toBe("same as Ada, Bo");
      expect(await f.locator("g.thing.faded").count()).toBe(6);
      expect(await f.locator("text.same").count()).toBe(6);
      expect(options(every)).toEqual(options(start));

      await viewStep(tab, 0, 1);
      expect(await stateAt(2)).toEqual({ grown: ["ada", "bo", "cy", "root"], order: "after" });
      await settled(tab);
      const after = await parts();
      expect(after.has("bo.ada")).toBe(false);
      expect(after.has("cy.di")).toBe(true);
      expect(await f.locator("g.thing.faded").count()).toBe(0);
      expect(options(after)).toEqual(options(start));
    },
  );

  test(
    "plays by keys: the arrows walk the rides, Enter grows one, Ctrl and Z undo",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      await f.locator("main.tree > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("bus");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("ArrowDown");
      expect(await status()).toBe("ship");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ grown: ["root", "ship"] });
      expect(await status()).toBe("ship, grown");
      await undoKeys(tab);
      expect(await stateAt(2)).toEqual({ grown: ["root"] });
    },
  );

  test("turns its camera to a ride, takes a tap through it, and back", slow, async () => {
    await open(key());
    const before = (await parts()).get("car") as Box;
    expect(await call("camera", { parts: ["car"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("car");
    expect(framed?.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ grown: ["car", "root"] });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("car") as Box).width).toBeCloseTo(before.width);
  });

  test("marks the parts the tutor highlights: a group, a node and an option", slow, async () => {
    await open(key());
    expect(await call("highlight", { parts: ["level-1", "bus", "option-6"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    const f = await frame();
    await f.locator(".mark.highlight").first().waitFor();
    expect(await f.locator("rect.mark.highlight").count()).toBe(3);
  });

  test(
    "lays the tutor's ways and answer over the key's start, a run of leaves one outline, all gone at a tap",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      for (const [batch, handle] of ["show_ways", "show_answer"].entries()) {
        expect(await call(handle, {}, 0, batch + 1)).toMatchObject({
          result: { outcome: "done", version: 0 },
        });
      }
      await settled(tab);
      expect(await f.locator("text.shown-way").allTextContents()).toEqual([
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
      ]);
      expect(await f.locator("g.thing.faded").count()).toBe(6);
      expect(await f.locator("path.branch.faded").count()).toBe(3);
      expect(await f.locator("rect.mark.answer").count()).toBe(1);
      for (const ride of ["bus", "ship", "car"]) await tapOn(ride);
      await settled(tab);
      expect(await f.locator("text.shown-way, rect.mark.answer, g.thing.faded").count()).toBe(0);
      expect(await call("highlight", { parts: ["bus.kite", "bus.drum"] }, 3, 3)).toMatchObject({
        result: { outcome: "done" },
      });
      await f.locator(".mark.highlight").first().waitFor();
      expect(await f.locator("rect.mark.highlight").count()).toBe(1);
      await oneHintTag(tab);
    },
  );

  test(
    "lays the brief's sizes on a phone's panel of 298: a cell 40 by 32, the root's target 24, an option 44 by 36",
    slow,
    async () => {
      await open(key());
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        expect((at.get("bus") as Box).width).toBeCloseTo(40, 0);
        expect((at.get("bus") as Box).height).toBeCloseTo(32, 0);
        expect((at.get("root") as Box).width).toBeCloseTo(24, 0);
        expect((at.get("option-6") as Box).width).toBeCloseTo(44, 0);
        expect((at.get("option-6") as Box).height).toBeCloseTo(36, 0);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "pays the key's boat by taps, step 2: 5, 2 and 1 in the tray, rings where they lay, nothing moved",
    slow,
    async () => {
      await open(named("tree-coins-key.json").scene);
      const f = await frame();
      expect(await f.locator('svg[aria-label^="Coins."]').count()).toBe(1);
      expect(await f.locator("g.holder.purse > *").count()).toBeGreaterThan(1);
      const before = boxesOf(await parts());
      for (const coin of ["purse.1", "purse.3", "purse.4"]) await tapOn(coin);
      expect(await stateAt(3)).toEqual({ taken: { purse: [5, 2, 1] } });
      await settled(tab);
      expect(await status()).toBe("tray, 5, 2, 1");
      expect((await told("tray.3"))?.label).toBe("1");
      expect(boxesOf(await parts())).toEqual(before);
      // A coin taken is a ring where it lay and takes no tap.
      await tapOn("purse.6");
      await tapOn("purse.5");
      expect(await stateAt(4)).toEqual({ taken: { purse: [5, 2, 1, 1] } });
    },
  );

  test(
    "lays undo and reset over the key's purse: 5 and 5 taken back to 5, the boat paid, the purse laid again; none over Шкатулка's hand or a tree of ways",
    slow,
    async () => {
      const coins = named("tree-coins-key.json").scene;
      await open(coins);
      const f = await frame();
      const undo = f.getByRole("button", { name: "Undo" });
      const reset = f.getByRole("button", { name: "Start again" });
      // Two coins of 5 pay 10, the step's trap: undo takes the second back, a coin at a time. The
      // first coin of 5 takes again, the second lying as a ring.
      await tapOn("purse.1");
      await tapOn("purse.1");
      expect(await stateAt(2)).toEqual({ taken: { purse: [5, 5] } });
      await undo.click();
      expect(await stateAt(3)).toEqual({ taken: { purse: [5] } });
      await tapOn("purse.3");
      await tapOn("purse.4");
      expect(await stateAt(5)).toEqual({ taken: { purse: [5, 2, 1] } });
      await reset.click();
      expect(await stateAt(6)).toEqual({ taken: {} });
      // The host's touches: the buttons hidden, their room kept, and the options left to the host.
      await laysHostMoves(on, coins, ["option-2", "option-3", "option-4", "option-6"]);
      // Шкатулка's hand plays nothing, and a tree of ways lays no bar.
      for (const scene of [named("tree-coins-box.json").scene, key()]) {
        await open(scene);
        expect(await (await frame()).locator(".bar").isHidden()).toBe(true);
      }
    },
  );

  test(
    "plays the fork's coin of 2 by a lesson's view, then three more coins of 2 by taps: 8 paid",
    slow,
    async () => {
      const step = {
        scene: "fork",
        moves: [],
        fork: [
          { option: 0, move: { take: "hand.1" } },
          { option: 1, move: { take: "hand.3" } },
        ],
      };
      const fork = named("tree-coins-fork.json").scene;
      await openSegment(tab, { scenes: { fork }, steps: [step] });
      await viewStep(tab, 0, 0);
      expect(await stateAt(1)).toEqual({ taken: { hand: [5] } });
      await viewStep(tab, 0, 1);
      expect(await stateAt(2)).toEqual({ taken: { hand: [2] } });
      await settled(tab);
      for (let tap = 0; tap < 3; tap++) await tapOn("hand.3");
      expect(await stateAt(5)).toEqual({ taken: { hand: [2, 2, 2, 2] } });
    },
  );

  test(
    "chooses a purse by a tap on its frame, ringed with its option, and lets it go at its option",
    slow,
    async () => {
      await open(named("coins-four-purses-most.json").scene);
      const f = await frame();
      await tapOn("holder-B");
      expect(await stateAt(1)).toEqual({ chosen: "B" });
      expect(await status()).toBe("B, chosen");
      await f.locator("rect.option-chosen").nth(1).waitFor();
      await tapOn("option-B");
      expect(await stateAt(2)).toEqual({ chosen: null });
      await f.locator("rect.option-chosen").first().waitFor({ state: "detached" });
    },
  );

  test(
    "tries a kind of the strip on the hidden coins by a tap, and lets it go at a second",
    slow,
    async () => {
      await open(named("coins-guitar-two-hidden.json").scene);
      await tapOn("strip-2");
      expect(await stateAt(1)).toEqual({ guess: 2, chosen: null });
      expect(await status()).toBe("hidden, guess 2");
      await tapOn("strip-2");
      expect(await stateAt(2)).toEqual({ guess: null, chosen: null });
    },
  );

  test(
    "keeps the ways of the key by taps, says why a payment is none, and moves nothing",
    slow,
    async () => {
      await open(named("tree-coins-ways-forty.json").scene);
      const f = await frame();
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const before = boxesOf(await parts());
        const height = await f.locator("main").evaluate((e) => e.getBoundingClientRect().height);
        const said = f.locator(".bar-said");
        // With no coin in the tray the button takes no tap.
        await tapOn("keep");
        expect(await said.textContent()).toBe("");
        await tapOn("strip-10");
        await stateAt(1);
        await tapOn("keep");
        expect(await said.textContent()).toBe("That is not the price. Count the tray again.");
        for (const n of [2, 3, 4]) {
          await tapOn("strip-10");
          await stateAt(n);
        }
        expect(await said.textContent()).toBe("");
        await tapOn("keep");
        expect(await stateAt(5)).toEqual({ taken: {}, kept: [[4, 0]] });
        expect(await status()).toBe("way 1, 10: 4, 5: 0");
        for (const n of [6, 7, 8, 9]) {
          await tapOn("strip-10");
          await stateAt(n);
        }
        await tapOn("keep");
        expect(await said.textContent()).toBe("This way is in the table already.");
        await f.locator("rect.way-again").waitFor();
        await f.locator("button.undo").click();
        await stateAt(10);
        await f.locator("rect.way-again").waitFor({ state: "detached" });
        expect(await said.textContent()).toBe("");
        expect(boxesOf(await parts())).toEqual(before);
        expect(await f.locator("main").evaluate((e) => e.getBoundingClientRect().height)).toBe(
          height,
        );
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays the brief's coins on a phone's panel of 298: a coin and a slot 32, a tag 44 by 24, an option 44 by 36",
    slow,
    async () => {
      await open(named("tree-coins-key.json").scene);
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        for (const id of ["purse.1", "tray.1"]) {
          expect((at.get(id) as Box).width, id).toBeCloseTo(32, 0);
          expect((at.get(id) as Box).height, id).toBeCloseTo(32, 0);
        }
        expect((at.get("tag-boat") as Box).width).toBeCloseTo(44, 0);
        expect((at.get("tag-boat") as Box).height).toBeCloseTo(24, 0);
        expect((at.get("option-6") as Box).width).toBeCloseTo(44, 0);
        expect((at.get("option-6") as Box).height).toBeCloseTo(36, 0);
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  /** A panel as wide as a phone's sheet drawn back gives, for as long as a play takes. */
  const narrow = async (width: number, play: () => Promise<void>) => {
    const wide = await frameWidth(tab, `${width}px`);
    try {
      await quiet(tab);
      await play();
    } finally {
      await frameWidth(tab, wide);
      await settled(tab);
    }
  };
  /** What the page draws past either side of the widget's window, by its look, its text and its edges. */
  const cut = async () =>
    (await frame()).locator("svg *").evaluateAll((all) =>
      all.flatMap((e) => {
        const { left, right, width } = e.getBoundingClientRect();
        const out =
          width > 0 && (left < -0.5 || right > e.ownerDocument.documentElement.clientWidth + 0.5);
        return out ? [`${e.getAttribute("class")} ${left} ${right}`] : [];
      }),
    );

  test.each([246, 287])(
    "lays the whole tray of eight on a panel of %i and pays with a tap beside a coin",
    slow,
    async (width) => {
      await open(named("coins-3-box.json").scene);
      await narrow(width, async () => {
        const at = await parts();
        const tray = at.get("tray") as Box;
        const first = at.get("tray.1") as Box;
        const last = at.get("tray.8") as Box;
        expect(first.x).toBeGreaterThan(tray.x);
        expect(last.x + last.width).toBeLessThan(tray.x + tray.width);
        const coin = at.get("strip-20") as Box;
        // Past the coin's disc, within the 44 it takes a finger on.
        await click(tab, { ...coin, x: coin.x - 5, width: 0 });
        expect(await stateAt(1)).toEqual({ taken: { strip: [20] } });
        await settled(tab);
        expect(await cut()).toEqual([]);
      });
    },
  );

  test(
    "lays the choices of grade 3's shows in one line on a panel of 210, and grows a card by a tap above it",
    slow,
    async () => {
      await open(named("enumeration-3-box.json").scene);
      await narrow(210, async () => {
        const at = await parts();
        const tops = ["level-1", "level-2", "level-3"].map((id) => (at.get(id) as Box).y);
        for (const top of tops) expect(top).toBeCloseTo(tops[0] as number, 1);
        expect(await cut()).toEqual([]);
      });
      await open(named("enumeration-3-key.json").scene);
      await narrow(246, async () => {
        const two = (await parts()).get("two") as Box;
        await click(tab, { ...two, y: two.y - 10, height: 0 });
        expect(await stateAt(1)).toMatchObject({ grown: ["root", "two"] });
      });
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('svg[aria-label^="Дерево вариантов."]'),
    );
    expect(dark).not.toBe(light);
  });
});
