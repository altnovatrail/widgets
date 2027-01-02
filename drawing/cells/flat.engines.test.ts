// The flat panel of cells in Chromium, WebKit and Firefox, opened by the test host as the
// platform's host opens it, played by touch on the parts the widget reports: a scene seen flat laid
// as one SVG in place of the canvas, at the height of its sheet; every target a finger's size; a
// thing chosen by a tap; step 4 of the lesson's key written and walked by taps to the brief's
// state, no box and no height changed on the way; the undo's chord; the keys; the camera; what the
// tutor shows — the highlights, the names, the way and the answer of a goal of things, the solver's
// line —; a count from an end by its handle and by a lesson's fork; the settings; the brief's sizes
// on a phone's panel; a way — a strip of a task's options chosen by a tap on its row, the walker
// stepped by taps on cells, the walls of rooms, a strip with a frame walked by ▶, and their sizes
// on a phone's panel —; what the tutor shows of a way — a frame's arrow, ▶ and an option's row
// outlined, a strip's way and end, an option chosen by its handle, its strip tried and the answer's
// row ringed —; a strip only shown, with no ▶ in the room it keeps; and a lesson's segment whose
// views lay the flat panel and the table in turn.
// The scene vectors themselves are played by the files of their shares. Every message the widget
// sends is held to the protocol by the test host. The engines are those the environment's ENGINES
// names, all three without it.
import { beforeAll, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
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
  focusOutline,
  frameWidth,
  laysSettings,
  openSegment,
  POLL,
  playedIn,
  type Tab,
  undoKeys,
  viewStep,
} from "../play.engines.ts";
import { PANEL } from "./flat.fixture.ts";
import { flatLayout } from "./flat.ts";
import { targets } from "./flatGesture.ts";
import { optionPictures } from "./flatPictures.ts";
import { named, vectors } from "./play.engines.ts";
import { isFlat, PLAYED_AT, SAMPLE } from "./sample.ts";

const slow = { timeout: 60_000 };

/** The state the brief's step 4 of the key compares, written and walked. */
const STEP_4 = { marks: {}, strip_at: 2, strip_filled: { "1": "down", "2": "left" } };

bundleInEngines("cells", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const sent = async (method: string) => (await sentBy(tab)).filter((m) => m.method === method);
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const undo = () => undoKeys(tab);
  const width = (to: string) => frameWidth(tab, to);
  const key = () => named("positions-key.json").scene;
  const riddle = () => named("positions-riddle.json").scene;

  choosing(on, {
    panel: "flat",
    scene: key(),
    part: "arrow-1",
    mark: "rect.mark.picked",
    next: { part: "box-down", state: null },
  });

  test(
    "lays a scene seen flat as one panel of SVG in place of the canvas, at the height of its sheet, a box for each cell and thing",
    slow,
    async () => {
      const ready = await open(riddle());
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      // Cells of 64 under the room above the sheet and over the room under it.
      expect(ready.result?.size).toEqual({ width: PLAYED_AT, height: 12 + 64 + 14 });
      const frame = await widgetFrame(tab);
      expect(await frame.locator("main.flat > svg").count()).toBe(1);
      expect(await frame.locator("canvas, button.view, .bar").count()).toBe(0);
      const at = await parts();
      expect([...at.keys()]).toEqual([
        ...["A1", "A2", "A3", "A4", "A5", "A6"],
        ...["fox", "bear", "owl", "hedgehog", "rabbit", "mouse"].map((id) => `thing-${id}`),
      ]);
      const first = at.get("A1") as Box;
      expect(first.width).toBeCloseTo(64);
      expect(first.height).toBeCloseTo(64);
      expect(at.get("thing-owl")).toEqual(at.get("A3"));
      expect(await frame.locator("g.thing").count()).toBe(6);
    },
  );

  // It opens every such vector, and each new scene adds one: in shares, so that none nears its limit.
  test.each([1, 2, 3, 4, 5, 6])(
    "gives every cell, arrow, ▶ and row of an option a tap makes a move on 24 by 24, on every scene vector seen flat the engine plays: share %i of 6",
    {
      timeout: 120_000,
    },
    async (share) => {
      const flat = playedIn(on.engine, vectors, SAMPLE)
        .filter(({ vector }) => isFlat(vector.scene))
        .filter((_, i) => i % 6 === share - 1);
      expect(flat.length).toBeGreaterThan(2);
      for (const { file, vector } of flat) {
        await open(vector.scene, { seed: vector.seed });
        const read = cells.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const at = await parts();
        const aimed = targets(read.scene, flatLayout(read.scene, PLAYED_AT));
        // A count from an end, a lay of one piece or part over another, a walk of an option's strip and a cell's candidates are
        // the moves no tap makes, and a strip only shown has no move at all: a scene that plays
        // these alone, as the mat of the lesson of cutting, has no target. The paper takes a tap at
        // a state alone, but for the button that opens its folds, and of the options that take no tap a picture alone is a target, refused.
        const tapped = Object.entries(vector.scene.operations).filter(
          ([op, set]) =>
            (!["count_from", "lay_on", "walk_option", "candidates", "paper"].includes(op) ||
              (set as { unfold?: boolean }).unfold === true) &&
            (set as { shown?: boolean }).shown !== true &&
            // A triangle of small ones with no paint and no diamonds to lay is only looked at.
            (op !== "triangles" || "paint" in (set as object) || "lay" in (set as object)),
        );
        const refused = read.scene.options?.untapped === true;
        const offered =
          refused && optionPictures(read.scene) === undefined
            ? []
            : (read.scene.options?.ids ?? []);
        expect(aimed.length > 0, file).toBe(tapped.length + offered.length > 0);
        for (const t of aimed) {
          const box = at.get(t.id);
          expect(box?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(box?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "lays no prime to split by while the host takes every touch, and lays the row again with the learner's moves",
    slow,
    async () => {
      const { scene } = named("primes-and-factors-5-key.json");
      await open(scene);
      const learner = await parts();
      await open(scene, { learner_moves: false, mode: "child" });
      expect([...(await parts()).keys()]).toEqual(["number", "A1", "A2"]);
      const frame = await widgetFrame(tab);
      const split = frame.locator(".flat-split");
      expect(await split.count()).toBe(6);
      expect(await split.first().isVisible()).toBe(false);
      await tab.evaluate(() =>
        (
          globalThis as unknown as { host: { notify(method: string, params: object): void } }
        ).host.notify("settings", { learner_moves: true }),
      );
      await expect.poll(async () => (await parts()).size, POLL).toBe(learner.size);
      expect(await parts()).toEqual(learner);
    },
  );

  test(
    "chooses a thing by a tap on its cell, rings it, lets it go by a second tap, and takes no tap on an empty cell",
    slow,
    async () => {
      await open({
        sheet: {
          rows: 1,
          cols: 3,
          things: { fox: { picture: "fox" }, owl: { picture: "owl" } },
          holds: { A1: "fox", A3: "owl" },
        },
        view: "flat",
        operations: { choose: {} },
      });
      const frame = await widgetFrame(tab);
      await tapOn("A2");
      await settled(tab);
      expect(await sent("state")).toHaveLength(0);
      await tapOn("A3");
      expect(await stateAt(1)).toEqual({ marks: {}, chosen: "A3" });
      await frame.locator("rect.flat-chosen").waitFor();
      // The panel the click focused shows no outline of the engine's, and no keys' cursor.
      expect(await focusOutline(tab)).toBe("none");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(0);
      await tapOn("A1");
      expect(await stateAt(2)).toEqual({ marks: {}, chosen: "A1" });
      expect(await frame.locator("rect.flat-chosen").count()).toBe(1);
      await tapOn("A1");
      expect(await stateAt(3)).toEqual({ marks: {}, chosen: null });
      await frame.locator("rect.flat-chosen").waitFor({ state: "detached" });
    },
  );

  test(
    "writes and walks step 4 of the lesson's key by taps to the brief's state, no box but the figure's and no height changed",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const before = await parts();
      const sizes = (await sent("size")).length;
      // ▶ plays nothing while an arrow is empty, and a box's arrow nothing with no arrow chosen.
      await tapOn("strip-play");
      await settled(tab);
      expect(await status()).toBe("An arrow is still empty.");
      await tapOn("box-down");
      await settled(tab);
      expect(await status()).toBe("Tap an empty arrow of the strip first.");
      expect(await sent("state")).toHaveLength(0);
      await tapOn("arrow-1");
      await frame.locator("rect.mark.picked").waitFor();
      expect(await status()).toBe("arrow 1: tap an arrow among the options to put it there.");
      await tapOn("box-down");
      expect(await stateAt(1)).toEqual({ marks: {}, strip_at: 0, strip_filled: { "1": "down" } });
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tapOn("arrow-2");
      await tapOn("box-left");
      expect(await stateAt(2)).toEqual({ ...STEP_4, strip_at: 0 });
      expect(await frame.locator("g.strip-arrow.put").count()).toBe(2);
      await tapOn("strip-play");
      expect(await stateAt(3)).toEqual({ ...STEP_4, strip_at: 1 });
      await tapOn("strip-play");
      expect(await stateAt(4)).toEqual(STEP_4);
      await quiet(tab);
      // The finger stands on the teddy bear, and ▶ has no arrow left.
      const after = await parts();
      const [figure, bear] = [after.get("figure") as Box, after.get("B2") as Box];
      expect(figure.x).toBeGreaterThanOrEqual(bear.x);
      expect(figure.x + figure.width).toBeLessThanOrEqual(bear.x + bear.width);
      expect(figure.y).toBeGreaterThanOrEqual(bear.y);
      expect(await frame.locator("g.strip-play.off").count()).toBe(1);
      await tapOn("strip-play");
      await settled(tab);
      expect(await status()).toBe("Every arrow is done.");
      expect(await sent("state")).toHaveLength(4);
      for (const [id, box] of before) {
        if (id !== "figure") expect(after.get(id), id).toEqual(box);
      }
      expect(await sent("size")).toHaveLength(sizes);
    },
  );

  test("takes the last arrow played and the last fill back by Ctrl and Z", slow, async () => {
    await open(key());
    for (const id of ["arrow-1", "box-down", "arrow-2", "box-left", "strip-play"]) await tapOn(id);
    expect(await stateAt(3)).toEqual({ ...STEP_4, strip_at: 1 });
    await undo();
    expect(await stateAt(4)).toEqual({ ...STEP_4, strip_at: 0 });
    await undo();
    expect(await stateAt(5)).toEqual({ marks: {}, strip_at: 0, strip_filled: { "1": "down" } });
    await quiet(tab);
    expect(await sent("state")).toHaveLength(5);
  });

  test(
    "plays by keys: the arrows move along the strip's arrows, ▶ and the row of options, Enter taps, Escape lets an arrow go",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const panel = frame.locator("main.flat > svg");
      expect(await panel.getAttribute("role")).toBe("application");
      expect(await panel.getAttribute("aria-label")).toContain("A sheet of 3 by 4 cells");
      await panel.focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("arrow 2, empty");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      await tab.keyboard.press("Escape");
      await frame.locator("rect.mark.picked").waitFor({ state: "detached" });
      await tab.keyboard.press("Home");
      await tab.keyboard.press("Enter");
      await frame.locator("rect.mark.picked").waitFor();
      for (let i = 0; i < 4; i += 1) await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("down");
      await tab.keyboard.press(" ");
      expect(await stateAt(1)).toEqual({ marks: {}, strip_at: 0, strip_filled: { "1": "down" } });
      await tab.keyboard.press("End");
      expect(await status()).toBe("right");
    },
  );

  test("turns its camera to an arrow, takes a tap through it, and back", slow, async () => {
    await open(key());
    const frame = await widgetFrame(tab);
    const before = (await parts()).get("arrow-1") as Box;
    expect(await call("camera", { parts: ["arrow-1"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("arrow-1") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    await frame.locator("rect.mark.picked").waitFor();
    expect(await call("clear", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("arrow-1") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "lays the brief's sizes on a phone's panel — cells of 40, things of 32, arrows and ▶ of 40 — and plays step 4 there",
    slow,
    async () => {
      await open(key());
      const wide = await width(`${PANEL}px`);
      try {
        await quiet(tab);
        const frame = await widgetFrame(tab);
        const at = await parts();
        const [first, last] = [at.get("A1") as Box, at.get("C4") as Box];
        expect(first.width).toBeCloseTo(40);
        expect(first.height).toBeCloseTo(40);
        expect(last.x + last.width - first.x).toBeCloseTo(160);
        expect(last.y + last.height - first.y).toBeCloseTo(120);
        const thing = (await frame.locator("g.thing").first().boundingBox()) as Box;
        // A thing's figures fill its square of 32 but for their own margins, a stroke's width over.
        expect(Math.max(thing.width, thing.height)).toBeGreaterThan(20);
        expect(Math.max(thing.width, thing.height)).toBeLessThanOrEqual(34);
        for (const id of ["arrow-1", "arrow-2", "strip-play"]) {
          const box = at.get(id) as Box;
          expect(box.width, id).toBeCloseTo(40);
          expect(box.height, id).toBeCloseTo(40);
        }
        for (const arrow of ["up", "down", "left", "right"]) {
          const box = at.get(`box-${arrow}`) as Box;
          expect(box.width, arrow).toBeGreaterThanOrEqual(40);
          expect(box.height, arrow).toBeGreaterThanOrEqual(40);
        }
        for (const id of ["arrow-1", "box-down", "arrow-2", "box-left"]) await tapOn(id);
        await stateAt(2);
        for (const _ of [1, 2]) await tapOn("strip-play");
        expect(await stateAt(4)).toEqual(STEP_4);
        await quiet(tab);
        const after = await parts();
        for (const [id, box] of at) {
          if (id !== "figure") expect(after.get(id), id).toEqual(box);
        }
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays what the tutor shows — a run of cells and the row of options outlined, the names, the way and the answer of the goal, the solver's line under the panel — with no box moved, takes it away by clear, and refuses the eye's turn",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const laid = (selector: string) => frame.locator(selector).count();
      const before = await parts();
      const done = { result: { outcome: "done", version: 0 } };
      const shelf = ["A1", "A2", "A3", "A4"];
      expect(await call("highlight", { parts: [...shelf, "box"] }, 0, 1)).toMatchObject(done);
      await frame.locator("rect.mark.highlight").first().waitFor();
      expect(await laid("rect.mark.highlight")).toBe(2);
      // One outline round the shelf, on the sides of its first and last cells, a stroke's width over.
      const run = (await frame.locator("rect.mark.highlight").first().boundingBox()) as Box;
      const [first, last] = [before.get("A1") as Box, before.get("A4") as Box];
      expect(Math.abs(run.x - first.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(run.x + run.width - (last.x + last.width))).toBeLessThanOrEqual(2);
      expect(Math.abs(run.height - first.height)).toBeLessThanOrEqual(4);
      // The row of options a little out of its own.
      const out = (await frame.locator("rect.mark.highlight").nth(1).boundingBox()) as Box;
      expect(out.width).toBeGreaterThan((before.get("box") as Box).width);
      for (const handle of ["show_names", "show_way", "show_answer", "show_distance"]) {
        expect(await call(handle, {}, 0, 1), handle).toMatchObject(done);
      }
      await frame.locator("p.solver").waitFor();
      expect(await laid("text.flat-name")).toBe(12);
      expect(await laid("rect.mark.way")).toBe(2);
      expect(await frame.locator("text.way-number").allTextContents()).toEqual(["1", "2"]);
      expect(await laid("rect.mark.answer")).toBe(1);
      expect(await frame.locator("p.solver").textContent()).toBe(
        "No move here gives the answer: it is read off the sheet.",
      );
      // The line lies under the strip: the widget asks its height, and no part moves.
      await quiet(tab);
      expect(await parts()).toEqual(before);
      expect(await call("turn_camera", { place: "above" }, 0, 1)).toMatchObject({
        result: { outcome: "refused", reason: "seen-flat" },
      });
      // A fill keeps the tutor's highlights and lets the showings of the version before it go.
      await tapOn("arrow-1");
      await tapOn("box-down");
      await stateAt(1);
      await frame.locator("rect.mark.way").first().waitFor({ state: "detached" });
      expect(await laid("rect.mark.answer, text.way-number")).toBe(0);
      expect(await laid("rect.mark.highlight")).toBe(2);
      expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.highlight").first().waitFor({ state: "detached" });
      expect(await laid("text.flat-name, p.solver:not([hidden])")).toBe(0);
      await quiet(tab);
      expect(await parts()).toEqual(before);
      // On a strip written whole the path is ▶ pressed for each arrow: its ring and its places lie
      // over ▶, which would hide them.
      await open(named("paths-key-strip.json").scene);
      expect(await call("show_best_path", {}, 0, 1)).toMatchObject(done);
      const strip = await widgetFrame(tab);
      await strip.locator("rect.step-pill").waitFor();
      expect(await strip.locator("g.strip-play ~ rect.mark.path").count()).toBe(1);
      expect(await strip.locator("g.strip-play ~ rect.step-pill").count()).toBe(1);
      expect(await strip.locator("text.step-number").textContent()).toBe("1–5");
    },
  );

  test(
    "numbers the tower from the end a count's handle names, each number in its cell, and lays a lesson step's parts dashed and the solver's answer where the state counts",
    slow,
    async () => {
      const tower = named("positions-fork.json").scene;
      const ready = await openSegment(
        tab,
        {
          scenes: { tower },
          steps: [
            {
              scene: "tower",
              moves: [],
              parts: ["E1"],
              solver: ["distance"],
              fork: [{ option: 0, move: { count_from: { end: "bottom" } } }],
            },
          ],
        },
        { mode: "child" },
      );
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      const frame = await widgetFrame(tab);
      const said = "No move here gives the answer: it is read off the sheet.";
      expect(await frame.locator("rect.mark.lesson").count()).toBe(1);
      expect(await frame.locator("p.solver").textContent()).toBe(said);
      const at = await parts();
      await viewStep(tab, 0, 0);
      await frame.locator("rect.count-pill").first().waitFor();
      expect(await frame.locator("text.count-number").allTextContents()).toEqual([
        "1",
        "2",
        "3",
        "4",
        "5",
      ]);
      // The solver answers at the state that counts as at the one that does not.
      expect(await frame.locator("p.solver").textContent()).toBe(said);
      expect(await call("count_from", { end: "top" }, 1, 1)).toMatchObject({
        result: { outcome: "done", version: 2 },
      });
      expect(await stateAt(2)).toEqual({ marks: {}, counted_from: "top" });
      expect(await call("show_graph", {}, 2, 1)).toMatchObject({ result: { outcome: "done" } });
      await quiet(tab);
      expect(await frame.locator("rect.count-pill").count()).toBe(5);
      expect(await parts()).toEqual(at);
    },
  );

  /** Holds that a walker's part lies within a cell's, once the widget reports it there. */
  const walkerOn = (cell: string, part = "figure") =>
    expect
      .poll(async () => {
        const at = await parts();
        const [walker, on] = [at.get(part), at.get(cell)];
        return (
          walker !== undefined &&
          on !== undefined &&
          walker.x >= on.x &&
          walker.y >= on.y &&
          walker.x + walker.width <= on.x + on.width &&
          walker.y + walker.height <= on.y + on.height
        );
      }, POLL)
      .toBe(true);

  test(
    "chooses a strip of a task's options by a tap on its row, rings it, lets it go by a second tap, the walker on the cell the strips start from",
    slow,
    async () => {
      const ready = await open(named("paths-riddle.json").scene);
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      const frame = await widgetFrame(tab);
      const at = await parts();
      expect([...at.keys()].slice(-4)).toEqual(["option-a", "option-b", "option-c", "figure"]);
      expect(await frame.locator("g.option-letter text").allTextContents()).toEqual([
        "A",
        "B",
        "C",
      ]);
      // At the test host's width an option's arrow is 40: a row is its letter and five arrows.
      const [a, b, c] = ["a", "b", "c"].map((id) => at.get(`option-${id}`) as Box);
      expect(a?.width).toBeCloseTo(6 * 40 + 6);
      expect(a?.height).toBeCloseTo(46);
      expect(c?.x).toBeCloseTo(a?.x ?? 0);
      expect(c?.width).toBeCloseTo(5 * 40 + 6);
      await walkerOn("C1");
      expect(await frame.locator("g.thing.flat-figure").count()).toBe(1);
      await tapOn("option-b");
      expect(await stateAt(1)).toEqual({ marks: {}, option: "b" });
      await frame.locator("rect.flat-chosen").waitFor();
      const ring = (await frame.locator("rect.flat-chosen").boundingBox()) as Box;
      expect(Math.abs(ring.width - (b?.width ?? 0))).toBeLessThanOrEqual(6);
      expect(Math.abs(ring.height - (b?.height ?? 0))).toBeLessThanOrEqual(6);
      await tapOn("option-c");
      expect(await stateAt(2)).toEqual({ marks: {}, option: "c" });
      expect(await frame.locator("rect.flat-chosen").count()).toBe(1);
      await tapOn("option-c");
      expect(await stateAt(3)).toEqual({ marks: {}, option: null });
      await frame.locator("rect.flat-chosen").waitFor({ state: "detached" });
      await quiet(tab);
      // No tap moved a row, a cell or the walker.
      const after = await parts();
      for (const [id, box] of at) expect(after.get(id), id).toEqual(box);
    },
  );

  test(
    "steps the walker by a tap on a cell, says why the rules refuse a step, and moves no box but the walker's",
    slow,
    async () => {
      await open(named("paths-fork.json").scene);
      const frame = await widgetFrame(tab);
      const before = await parts();
      await walkerOn("B1");
      expect(await frame.locator("g.thing.flat-figure").count()).toBe(1);
      await tapOn("C1");
      expect(await stateAt(1)).toEqual({ marks: {}, step_at: "C1", step_trail: ["B1", "C1"] });
      await walkerOn("C1");
      // The hedgehog leaves its trail, a band from cell to cell over its dot on the start.
      expect(await frame.locator("path.flat-way").count()).toBe(1);
      expect(await frame.locator("circle.flat-way-start").count()).toBe(1);
      // A rock takes the tap, and so does a cell too far: the rules say why the walker stays.
      await tapOn("C2");
      await settled(tab);
      expect(await status()).toBe("Nothing steps on a stone.");
      await tapOn("A3");
      await settled(tab);
      expect(await status()).toBe("The piece does not move there.");
      expect(await sent("state")).toHaveLength(1);
      await tapOn("B1");
      // A step onto the cell before the last takes the step back, the trail the start alone.
      expect(await stateAt(2)).toEqual({ marks: {}, step_at: "B1", step_trail: ["B1"] });
      await walkerOn("B1");
      expect(await frame.locator("path.flat-way").count()).toBe(0);
      await quiet(tab);
      const after = await parts();
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
    },
  );

  test(
    "draws the walls of rooms, a door a side with none, and refuses a step through a wall",
    slow,
    async () => {
      await open(named("paths-frog-toy-rooms.json").scene);
      const frame = await widgetFrame(tab);
      // A sheet of 3 by 3 has twelve sides between cells, and the rooms six doors.
      expect(await frame.locator("rect.flat-wall").count()).toBe(6);
      const band = (await frame.locator("rect.flat-wall").first().boundingBox()) as Box;
      // An eighth of a cell of 64.
      expect(Math.min(band.width, band.height)).toBeCloseTo(8, 0);
      expect(Math.max(band.width, band.height)).toBeGreaterThanOrEqual(64);
      await walkerOn("A1");
      await tapOn("B1");
      await settled(tab);
      expect(await status()).toBe("A wall is in the way.");
      expect(await sent("state")).toHaveLength(0);
      await tapOn("A2");
      expect(await stateAt(1)).toEqual({ marks: {}, step_at: "A2" });
      await walkerOn("A2");
    },
  );

  test(
    "outlines a frame's arrow, ▶ and an option's row, shows a strip's way and end, chooses an option by its handle, tries its strip and rings the answer's row, no box moved",
    slow,
    async () => {
      const done = (version: number) => ({ result: { outcome: "done", version } });
      // An outline or a ring lies on its part's sides, or a few pixels inside them.
      const on = (mark: Box | null, part: Box | undefined, inset: number) => {
        expect(mark).not.toBeNull();
        expect(Math.abs((mark?.x ?? 0) - ((part?.x ?? 0) + inset))).toBeLessThanOrEqual(2);
        expect(Math.abs((mark?.y ?? 0) - ((part?.y ?? 0) + inset))).toBeLessThanOrEqual(2);
        expect(Math.abs((mark?.width ?? 0) - ((part?.width ?? 0) - 2 * inset))).toBeLessThanOrEqual(
          4,
        );
      };
      await open(named("paths-robot-frame-three-times.json").scene);
      let frame = await widgetFrame(tab);
      let at = await parts();
      const robot = { parts: ["arrow-1-2", "strip-play"] };
      expect(await call("highlight", robot, 0, 1)).toMatchObject(done(0));
      await frame.locator("rect.mark.highlight").first().waitFor();
      expect(await frame.locator("rect.mark.highlight").count()).toBe(2);
      on(await frame.locator("rect.mark.highlight").first().boundingBox(), at.get("arrow-1-2"), 0);
      // The robot's seven arrows reach seven cells, numbered by their arrows; it lands on the last.
      expect(await call("show_way", {}, 0, 1)).toMatchObject(done(0));
      expect(await call("show_answer", {}, 0, 1)).toMatchObject(done(0));
      await frame.locator("rect.mark.answer").waitFor();
      expect(await frame.locator("rect.mark.way").count()).toBe(7);
      expect(await frame.locator("text.way-number").allTextContents()).toEqual(
        [1, 2, 3, 4, 5, 6, 7].map(String),
      );
      on(await frame.locator("rect.mark.answer").boundingBox(), at.get("B5"), 5);
      await quiet(tab);
      expect(await parts()).toEqual(at);

      await open(named("paths-riddle.json").scene);
      frame = await widgetFrame(tab);
      at = await parts();
      expect(await call("highlight", { parts: ["option-c"] }, 0, 1)).toMatchObject(done(0));
      await frame.locator("rect.mark.highlight").waitFor();
      on(await frame.locator("rect.mark.highlight").boundingBox(), at.get("option-c"), 0);
      expect(await call("option", { id: "b" }, 0, 2)).toMatchObject(done(1));
      expect(await stateAt(1)).toEqual({ marks: {}, option: "b" });
      await frame.locator("rect.flat-chosen").waitFor();
      // B tried: its row in dashes, the one cell it reaches numbered and ringed as its stop; then
      // the answer, A's row. The trying chooses nothing: B stays the option chosen.
      expect(await call("show_way", { option: "b" }, 1, 3)).toMatchObject(done(1));
      expect(await call("show_answer", {}, 1, 3)).toMatchObject(done(1));
      await frame.locator("rect.mark.answer").waitFor();
      on(await frame.locator("rect.mark.way").boundingBox(), at.get("option-b"), 3);
      on(await frame.locator("rect.mark.stop").boundingBox(), at.get("C2"), 5);
      expect(await frame.locator("text.way-number").allTextContents()).toEqual(["1"]);
      on(await frame.locator("rect.mark.answer").boundingBox(), at.get("option-a"), 3);
      expect(await call("show_way", { option: "z" }, 1, 3)).toMatchObject({
        result: { outcome: "refused", reason: "not-an-option" },
      });
      await quiet(tab);
      expect(await parts()).toEqual(at);
      expect(await sent("state")).toHaveLength(1);
    },
  );

  test(
    "lays a strip only shown with no ▶ in the room it keeps, each arrow where the strip played has it, and refuses to play it",
    slow,
    async () => {
      const first = await open(named("paths-key-strip.json").scene);
      const played = await parts();
      const ready = await open(named("paths-key-strip-shown.json").scene);
      expect(ready.result?.size).toEqual(first.result?.size);
      const shown = await parts();
      expect(shown.has("strip-play")).toBe(false);
      expect(shown.size).toBe(played.size - 1);
      for (const [id, box] of shown) expect(played.get(id), id).toEqual(box);
      const frame = await widgetFrame(tab);
      expect(await frame.locator("g.strip-play").count()).toBe(0);
      expect(await frame.locator("g.strip-arrow").count()).toBe(5);
      expect(await call("strip", {}, 0, 1)).toMatchObject({
        result: { outcome: "refused", reason: "shown" },
      });
      expect(await sent("state")).toHaveLength(0);
    },
  );

  test(
    "walks a strip with a frame by ▶, the frame a bracket with its count and a part for each of its arrows",
    slow,
    async () => {
      await open(named("paths-robot-frame-three-times.json").scene);
      const frame = await widgetFrame(tab);
      const at = await parts();
      expect(await frame.locator("rect.strip-frame").count()).toBe(1);
      expect(await frame.locator("text.strip-count").allTextContents()).toEqual(["×3"]);
      // The frame's part holds its two arrows' and the room of its count; the next arrow follows it.
      const [whole, first, second, next] = ["arrow-1", "arrow-1-1", "arrow-1-2", "arrow-2"].map(
        (id) => at.get(id) as Box,
      );
      expect(first?.width).toBeCloseTo(48);
      expect(first?.x).toBeCloseTo(whole?.x ?? 0);
      expect(second?.x).toBeCloseTo((first?.x ?? 0) + 48);
      expect(whole?.width).toBeGreaterThan(2 * 48 + 20);
      expect(next?.x).toBeCloseTo((whole?.x ?? 0) + (whole?.width ?? 0));
      await walkerOn("E1");
      // Up and right three times, then right: seven presses of ▶.
      for (let done = 1; done <= 7; done += 1) {
        await tapOn("strip-play");
        expect(await stateAt(done)).toEqual({ marks: {}, strip_at: done });
      }
      await frame.locator("g.strip-play.off").waitFor();
      await walkerOn("B5");
      await quiet(tab);
      const after = await parts();
      for (const [id, box] of at) {
        if (id !== "figure") expect(after.get(id), id).toEqual(box);
      }
    },
  );

  test(
    "lays the brief's sizes of a way on a phone's panel — an option's arrows of 32, a strip of eight arrows of 40 in two lines — and plays there",
    slow,
    async () => {
      await open(named("paths-riddle.json").scene);
      const wide = await width(`${PANEL}px`);
      try {
        await quiet(tab);
        const rows = await parts();
        const [a, c] = [rows.get("option-a") as Box, rows.get("option-c") as Box];
        expect(a.width).toBeCloseTo(6 * 32 + 6);
        expect(a.height).toBeCloseTo(32 + 6);
        expect(c.x).toBeCloseTo(a.x);
        expect(c.width).toBeCloseTo(5 * 32 + 6);
        expect((rows.get("A1") as Box).width).toBeCloseTo(40);
        await tapOn("option-a");
        expect(await stateAt(1)).toEqual({ marks: {}, option: "a" });
        // A widget opened anew stands at the test host's width again.
        await open(named("paths-crab-eight-arrows.json").scene);
        await width(`${PANEL}px`);
        await quiet(tab);
        const at = await parts();
        const [first, seventh, eighth, play] = ["arrow-1", "arrow-7", "arrow-8", "strip-play"].map(
          (id) => at.get(id) as Box,
        );
        expect(first?.width).toBeCloseTo(40);
        expect(first?.height).toBeCloseTo(40);
        expect(seventh?.y).toBeCloseTo(first?.y ?? 0);
        expect((seventh?.x ?? 0) + 40 - (first?.x ?? 0)).toBeCloseTo(7 * 40);
        expect(eighth?.y).toBeGreaterThanOrEqual((first?.y ?? 0) + 40);
        expect(play?.y).toBeCloseTo(eighth?.y ?? 0);
        expect(play?.width).toBeCloseTo(40);
        for (let done = 1; done <= 8; done += 1) {
          await tapOn("strip-play");
          expect(await stateAt(done)).toEqual({ marks: {}, strip_at: done });
        }
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator('svg[aria-label^="Лист клеток 3 на 4"]'),
    );
    expect(dark).not.toBe(light);
    const frame = await widgetFrame(tab);
    expect(await frame.locator("main.flat > svg").getAttribute("aria-label")).toContain(
      "Лист клеток 3 на 4",
    );
  });

  test(
    "lays the flat panel and the table in turn as a lesson's views bring scenes of either, each drawing gone with its listening",
    slow,
    async () => {
      const last = async () => (await sent("state")).at(-1)?.params;
      const choose = (cell: string) => ({ choose: { cell } });
      await openSegment(
        tab,
        {
          scenes: { row: riddle(), paper: named("fold-4x4-a1.json").scene },
          steps: [
            { scene: "row", moves: [] },
            { scene: "paper", moves: [] },
            { scene: "row", moves: [choose("A4")] },
          ],
        },
        { mode: "child" },
      );
      const frame = await widgetFrame(tab);
      expect(await frame.locator("main.flat > svg").count()).toBe(1);
      const sizes = (await sent("size")).length;
      const focused = () =>
        frame.evaluate(() => {
          const page = globalThis as unknown as {
            document: { activeElement: { tagName: string } | null };
          };
          return page.document.activeElement?.tagName.toLowerCase();
        });
      // The table in place of the panel, at its own ratio, its tabs to fold by; a learner at the
      // keys stays at them.
      await frame.locator("main.flat > svg").focus();
      await viewStep(tab, 1);
      expect(await frame.locator("main.flat").count()).toBe(0);
      expect(await frame.locator("main.cells canvas").count()).toBe(1);
      expect(await frame.locator("button.view").isVisible()).toBe(true);
      expect(await focused()).toBe("canvas");
      const asked = (await sent("size")).slice(sizes).at(-1)?.params?.size;
      expect(asked).toHaveProperty("height");
      expect((asked as { height: number }).height).toBeGreaterThan(200);
      await tapOn("v1");
      await quiet(tab);
      expect(await last()).toMatchObject({ version: 2, event: { by: "learner" } });
      // The panel again, at its step's position, and its own taps.
      await viewStep(tab, 2);
      expect(await frame.locator("canvas").count()).toBe(0);
      await frame.locator("rect.flat-chosen").waitFor();
      expect(await focused()).toBe("svg");
      expect(await last()).toMatchObject({ version: 3, state: { marks: {}, chosen: "A4" } });
      await tapOn("A3");
      await tapOn("A2");
      await quiet(tab);
      expect(await last()).toMatchObject({ version: 5, state: { marks: {}, chosen: "A2" } });
      // One undo, by the one drawing that listens: the table's bar and the first panel are gone.
      await undo();
      await quiet(tab);
      expect(await last()).toMatchObject({ version: 6, state: { marks: {}, chosen: "A3" } });
      expect(await sent("state")).toHaveLength(6);
    },
  );
});
