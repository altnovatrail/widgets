// The bundle of solids in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size, the key's
// grid painted by taps to the brief's state, the plan written on by a square and a card, a card no
// tower is as high as, a cube put on a wall by a tap on its tower's faces and on an empty place,
// the towers and cubes with their faces in sight as their outline and no part for a cube hidden, a
// painted block sawn and a die rolled by their buttons, which a host with no moves of the learner's
// leaves out, cubes taken off while their button stays pressed, the fork's look and the dice's supposition on a widget resumed at them, the keys, the
// tutor's camera and highlights, the brief's sizes at a phone's width, and the settings. The scene
// vectors themselves are played by the files of their shares, `vectors-<n>.engines.test.ts`, as
// play.engines.ts splits them. Every message the widget sends is held to the protocol by the test
// host. The engines are those the environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import diceFork from "../../kinds/solids/vectors/solids-dice-fork.json" with { type: "json" };
import fork from "../../kinds/solids/vectors/solids-lesson-fork.json" with { type: "json" };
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
  leavesButtons,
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
  expect(
    weight({ sequences: [[{ move: { choose: "a" }, state: {} }, { move: { choose: "b" } }], []] }),
  ).toBe(4);
});

const slow = { timeout: 60_000 };
// Opens every scene vector in Chromium and taps each target of it: about a minute there on a
// lightly loaded host, so the minute of the file's other slow tests would fail it on a busy one.
const everyVector = { timeout: 300_000 };
const start = { painted: {}, chosen: null, eye: null };

bundleInEngines("solids", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;

  choosing(on, {
    panel: "solids",
    scene: named("solids-cubes-plan.json").scene,
    part: "plan-back-2",
    mark: "rect.plan-chosen",
    next: { part: "box-2", state: null },
  });
  leavesButtons(on, named("views-4-key.json").scene, /^saw$/, ".button");
  leavesButtons(on, named("nets-4-key.json").scene, /^roll/, ".button");
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const width = (to: string) =>
    tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
      const was = el.style.width;
      el.style.width = to;
      return was;
    }, to);

  test(
    "gives every square, place and thing a tap makes a move on 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "solids", version: 0 });
        const read = solids.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        for (const t of targets(read.scene, layout(read.scene, 640, "en"))) {
          // A cut or a layer whose face in sight is smaller takes a touch near it.
          const part = at.get(t.id);
          expect(part, `${file}: ${t.id}`).toBeDefined();
          const box = t.faces === undefined ? part : t.box;
          expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "paints the key's grid by taps to the brief's state, and empties a square",
    slow,
    async () => {
      await open(named("solids-lesson-key.json").scene);
      for (const square of ["1-1", "1-2", "1-3", "2-1", "3-1"]) await tapOn(`view-front-${square}`);
      expect(await stateAt(5)).toEqual({
        ...start,
        painted: { front: ["1-1", "1-2", "1-3", "2-1", "3-1"] },
      });
      const frame = await widgetFrame(tab);
      expect(await frame.locator("rect.square.filled:not(.small)").count()).toBe(5);
      await tapOn("view-front-2-1");
      expect(await stateAt(6)).toEqual({
        ...start,
        painted: { front: ["1-1", "1-2", "1-3", "3-1"] },
      });
    },
  );

  test(
    "writes on the plan by a square and a card; says under the panel a card no tower is as high as, and a square first",
    slow,
    async () => {
      await open(named("solids-cubes-plan.json").scene);
      const frame = await widgetFrame(tab);
      const bar = frame.locator("p.bar-said");
      expect(await bar.isVisible()).toBe(true);
      expect(await bar.textContent()).toBe("");
      const kept = (await bar.boundingBox())?.height ?? 0;
      expect(kept).toBeGreaterThanOrEqual(30);
      await tapOn("box-2");
      await settled(tab);
      expect(await status()).toBe("A square of the plan first, then a card.");
      expect(await bar.textContent()).toBe("A square of the plan first, then a card.");
      await tapOn("plan-back-2");
      await frame.locator("rect.plan-chosen").waitFor();
      expect(await status()).toBe(
        "Back row, place 2: none: tap a card among the options to write its number there.",
      );
      expect(await bar.textContent()).toBe("");
      await tapOn("box-6");
      await settled(tab);
      expect(await status()).toBe("No tower is over 4 cubes: pick a smaller card.");
      expect(await bar.textContent()).toBe("No tower is over 4 cubes: pick a smaller card.");
      expect((await bar.boundingBox())?.height).toBe(kept);
      expect(await states()).toHaveLength(0);
      await tapOn("box-2");
      expect(await stateAt(1)).toEqual({ ...start, filled: { "back-2": 2 } });
      expect(await bar.textContent()).toBe("");
      await frame.locator("rect.plan-chosen").waitFor({ state: "detached" });
      expect(await frame.locator("text.plan-number").allTextContents()).toEqual(["2"]);
      await tapOn("plan-front-1");
      await settled(tab);
      expect(await frame.locator("rect.plan-chosen").count()).toBe(0);
    },
  );

  test(
    "puts a cube on a wall by a tap on its tower's faces and on an empty place; says a tower is full",
    slow,
    async () => {
      await open(named("cubes-and-dice-wall-one-longer.json").scene);
      const at = await parts();
      expect(at.get("front-2")?.outline?.length).toBeGreaterThan(0);
      expect(at.get("front-4")?.outline).toBeUndefined();
      await tapOn("front-2");
      expect(await stateAt(1)).toEqual({ ...start, added: { "front-2": 1 } });
      await tapOn("front-4");
      expect(await stateAt(2)).toEqual({ ...start, added: { "front-2": 1, "front-4": 1 } });
      expect((await parts()).get("front-4")?.outline?.length).toBeGreaterThan(0);
      await tapOn("front-1");
      await settled(tab);
      expect(await status()).toBe("That tower is as high as the wall already.");
      expect(await (await widgetFrame(tab)).locator("p.bar-said").textContent()).toBe(
        "That tower is as high as the wall already.",
      );
      expect(await states()).toHaveLength(2);
    },
  );

  test(
    "reports the faces in sight of towers and cubes, and no part for a cube hidden",
    slow,
    async () => {
      await open(named("solids-cubes-key.json").scene);
      const at = await parts();
      expect(at.has("back-2-1")).toBe(false);
      for (const id of ["back-1", "back-2", "back-2-2", "front-3-1"]) {
        expect(at.get(id)?.outline?.length, id).toBeGreaterThan(0);
      }
    },
  );

  test(
    "lays the fork's look and its ring on a widget resumed at it, the building turned",
    slow,
    async () => {
      await open(fork.scene, { resume: { state: { ...start, eye: "front" }, version: 1 } });
      const frame = await widgetFrame(tab);
      expect((await parts()).has("eye")).toBe(true);
      expect(await frame.locator("rect.ring").count()).toBe(2);
      await open(fork.scene, { resume: { state: { ...start, eye: "back" }, version: 1 } });
      expect(await (await widgetFrame(tab)).locator("rect.ring").count()).toBe(0);
      expect((await parts()).has("arrow")).toBe(false);
    },
  );

  test(
    "lays a supposition faded on the flat face and rings the face that breaks it, resumed",
    slow,
    async () => {
      await open(diceFork.scene, {
        resume: { state: { ...start, supposed: { face: "bottom", dots: 3 } }, version: 1 },
      });
      const frame = await widgetFrame(tab);
      expect(await frame.locator(".die-dot.faded").count()).toBe(3);
      expect(await frame.locator(".ring").count()).toBe(2);
    },
  );

  test(
    "saws a painted block by its button and puts it together, each word on the button as the state has it",
    slow,
    async () => {
      await open(named("views-4-key.json").scene);
      const frame = await widgetFrame(tab);
      const face = frame.locator(".button-face");
      expect(await face.textContent()).toBe("Saw apart");
      expect((await parts()).has("cube-2-2-1")).toBe(false);
      await tapOn("saw");
      expect(await stateAt(1)).toEqual({ ...start, supposed: null, sawn: true });
      expect(await face.textContent()).toBe("Put together");
      expect((await parts()).has("cube-2-2-1")).toBe(true);
      await tapOn("saw");
      expect(await stateAt(2)).toEqual({ ...start, supposed: null, sawn: false });
    },
  );

  test(
    "rolls the die on and back by two buttons, the one with no square before it faded and dead",
    slow,
    async () => {
      await open(named("nets-4-key.json").scene);
      const frame = await widgetFrame(tab);
      expect(await frame.locator("rect.button.off").count()).toBe(1);
      await tapOn("roll-back");
      await settled(tab);
      expect(await states()).toHaveLength(0);
      await tapOn("roll");
      expect(await stateAt(1)).toEqual({ ...start, supposed: null, square: 2 });
      expect(await frame.locator("rect.button.off").count()).toBe(0);
      await tapOn("roll-back");
      expect(await stateAt(2)).toEqual({ ...start, supposed: null, square: 1 });
    },
  );

  test(
    "keeps the keys' cursor on the button that rolls, and at the track's end on the one that rolls back",
    slow,
    async () => {
      await open(named("nets-4-key.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.solids > svg").focus();
      await tab.keyboard.press("Home");
      for (const square of [2, 3, 4, 3, 2, 1, 2]) {
        const sent = (await states()).length;
        await tab.keyboard.press("Enter");
        expect(await stateAt(sent + 1)).toEqual({ ...start, supposed: null, square });
      }
    },
  );

  test(
    "moves the keys' cursor from the button of the line to the pair of faces an undo lays back",
    slow,
    async () => {
      await open(named("views-6-key.json").scene);
      const frame = await widgetFrame(tab);
      const box = { ...start, opened: ["front-top"], shown: "front-top" };
      await frame.locator("main.solids > svg").focus();
      await tab.keyboard.press("Home");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ ...box, way: false });
      for (const _ of ["front-right", "left-top", "way"]) await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      expect(await stateAt(2)).toEqual({ ...box, way: true });
      for (const _ of ["the line", "the faces"]) await tab.keyboard.press("Control+z");
      expect(await stateAt(4)).toEqual({ ...start, opened: [], shown: null, way: false });
      await tab.keyboard.press("Enter");
      expect(await stateAt(5)).toEqual({ ...box, way: false });
    },
  );

  test(
    "plays by keys: the arrows move along the squares and things, Enter taps, Escape lets a square go, Ctrl and Z undo",
    slow,
    async () => {
      await open(named("solids-plan-cases.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.solids > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Back row, place 3: none");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      await frame.locator("rect.plan-chosen").waitFor();
      await tab.keyboard.press("Escape");
      await frame.locator("rect.plan-chosen").waitFor({ state: "detached" });
      await tab.keyboard.press("End");
      expect(await status()).toBe("9");
      await tab.keyboard.press(" ");
      expect(await stateAt(1)).toEqual({ ...start, filled: {}, chosen: "9" });
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(2)).toEqual({ ...start, filled: {} });
    },
  );

  test(
    "turns its camera to a thing of the box, takes a tap through it, and back",
    slow,
    async () => {
      await open(named("solids-lesson-riddle.json").scene);
      const before = (await parts()).get("box-b") as Box;
      expect(await call("camera", { parts: ["box-b"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await settled(tab);
      const framed = (await parts()).get("box-b") as Box;
      expect(framed.width).toBeGreaterThan(before.width);
      await click(tab, framed);
      expect(await stateAt(1)).toEqual({ ...start, chosen: "b" });
      expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      expect(((await parts()).get("box-b") as Box).width).toBeCloseTo(before.width);
    },
  );

  test("marks the parts the tutor highlights: a tower, a square and a thing", slow, async () => {
    await open(named("solids-lesson-key.json").scene);
    expect(
      await call("highlight", { parts: ["front-1", "view-front-2-1", "box-a"] }, 0, 1),
    ).toMatchObject({ result: { outcome: "done" } });
    const frame = await widgetFrame(tab);
    await frame.locator("rect.mark.highlight").first().waitFor();
    expect(await frame.locator("rect.mark.highlight").count()).toBe(3);
  });

  test(
    "says on one line under the panel, at a phone's width, why a card wrote nothing; Escape takes it away",
    slow,
    async () => {
      await open(named("solids-cubes-plan.json").scene);
      const wide = await width("298px");
      try {
        await quiet(tab);
        const bar = (await widgetFrame(tab)).locator("p.bar-said");
        const kept = (await bar.boundingBox())?.height ?? 0;
        expect(kept).toBeCloseTo(30, 0);
        await tapOn("plan-back-2");
        await tapOn("box-6");
        await settled(tab);
        expect(await bar.textContent()).toBe("No tower is over 4 cubes: pick a smaller card.");
        expect((await bar.boundingBox())?.height).toBeCloseTo(kept, 0);
        await (await widgetFrame(tab)).locator("main.solids > svg").press("Escape");
        await expect.poll(() => bar.textContent()).toBe("");
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays the brief's sizes at a phone's width: squares of 26, cells of 64, the grid right of the building",
    slow,
    async () => {
      await open(named("solids-lesson-key.json").scene);
      const wide = await width("298px");
      try {
        await quiet(tab);
        const at = await parts();
        expect(at.get("view-front-1-1")?.width).toBeCloseTo(26);
        expect(at.get("box-a")?.width).toBeCloseTo(64);
        expect(at.get("box-a")?.height).toBeCloseTo(64);
        const tower = at.get("front-1") as Box;
        expect(at.get("view-front")?.x).toBeGreaterThan(tower.x + tower.width);
        await tapOn("view-front-1-1");
        expect(await stateAt(1)).toEqual({ ...start, painted: { front: ["1-1"] } });
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test(
    "takes cubes off a place while its button is pressed, and says why a tap there plays nothing",
    slow,
    async () => {
      await open(named("views-5-three-views-built.json").scene);
      const bar = (await widgetFrame(tab)).locator("p.bar-said");
      await tapOn("place-1-1");
      await tapOn("place-1-1");
      await tapOn("take-off");
      await tapOn("place-1-1");
      // The button stays pressed past the state each tap makes.
      await tapOn("place-1-1");
      await settled(tab);
      expect(await stateAt(4)).toMatchObject({
        stands: [
          [0, 0, 0],
          [0, 0, 0],
        ],
      });
      await tapOn("place-1-1");
      await settled(tab);
      expect(await bar.textContent()).toBe("No cube stands there.");
      // An undo between two taps lets nothing go: the next tap still takes a cube off.
      await undoKeys(tab);
      await settled(tab);
      await tapOn("place-1-1");
      await settled(tab);
      expect(await stateAt(6)).toMatchObject({
        stands: [
          [0, 0, 0],
          [0, 0, 0],
        ],
      });
      await tapOn("take-off");
      for (let cubes = 0; cubes < 4; cubes++) await tapOn("place-1-1");
      await settled(tab);
      expect(await bar.textContent()).toBe("The views show no taller tower.");
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("solids-lesson-key.json").scene);
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator("main.solids > svg[aria-label^='Постройка']"),
    );
    expect(dark).not.toBe(light);
  });
});
