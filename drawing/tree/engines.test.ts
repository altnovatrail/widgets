// The bundle of tree in Chromium, WebKit and Firefox, opened by the test host as the platform's host
// opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size; step 2 of
// the lesson's key by taps, every ride grown and nothing of the key's moved; an option chosen,
// another and let go; the fork's two options as a lesson's view plays them, the tree laid anew in
// each order and the options where they stood; the presses the panel takes, the keys, the tutor's
// camera and highlights, a run of leaves one outline, the solver's ways and answer gone at a tap,
// the settings, the brief's sizes on a phone's panel, and a scene of coins laid bare. The scene
// vectors themselves are played by the files of their shares, `vectors-<n>.engines.test.ts`, as
// play.engines.ts splits them. Every message the widget sends is held to the protocol by the test
// host. The engines are those the environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import { orderOf, type State } from "../../kinds/tree/kind.ts";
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
  laysSettings,
  openSegment,
  playedIn,
  pressing,
  type Tab,
  undoKeys,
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
  const grow = { move: { grow: "bus" }, state: {} };
  // Each move is one tap, waited on, and each sequence an opening, beside the first.
  expect(weight({ sequences: [[grow, { move: { choose: "6" } }], []] })).toBe(4);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 180_000 };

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
    "gives every node to grow and every option 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "tree" });
        const read = tree.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene of the kind`);
        const start = ((vector.start as { state?: unknown }).state ?? {}) as State;
        const l = layout(read.scene, 640, orderOf(read.scene, start));
        const at = await parts();
        for (const t of targets(l, read.scene, start)) {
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

  test("lays a scene of coins bare, with no part, until its own panel", slow, async () => {
    const coins = await open(named("tree-coins-key.json").scene);
    expect(coins.result).toMatchObject({ kind: "tree", parts: [] });
    expect(await (await frame()).locator('svg[aria-label="Coins."]').count()).toBe(1);
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (f) =>
      f.locator('svg[aria-label^="Дерево вариантов."]'),
    );
    expect(dark).not.toBe(light);
  });
});
