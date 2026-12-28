// The bundle of dots in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size and every
// piece and band with its outline, step 4 of the lesson's key kept by taps to the brief's state
// with the copies in the count's order, the copies' refusals said under the panel, a touch that is
// no tap, the presses the panel takes, the keys, the tutor's camera and highlights, the solver's
// figures and answer the tutor shows and what lets them go, the settings, and the brief's sizes at a phone's width with a second line of copies on the brief's panel; the
// fork's options by their view, a band checked and let go by taps and the keys, and the fork's pegs
// on the brief's panel; the key of sticks laid by taps with its tally, a place laid refused, the
// empty places walked by the keys, and the brief's sticks on its panel; the fork's 3 made a 5 by a
// stick lifted and put down, a stick put back with no move and one let go by Escape, the fork's
// first part by taps, the undo and reset over the 3, hidden where the moves are the host's, and
// the brief's digits and sum on its panel. The scene vectors themselves are played
// by the files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits them.
// Every message the widget sends is held to the protocol by the test host. The engines are those
// the environment's ENGINES names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { State } from "../../kinds/dots/kind.ts";
import {
  type Box,
  pointIn,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  focusOutline,
  frameWidth,
  laysHostMoves,
  laysSettings,
  POLL,
  playedIn,
  pressing,
  type Tab,
  wordsMoveNothing,
} from "../play.engines.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";
import { heldOf, stateLaid } from "./showing.ts";
import { jsonOf, keyChoosingJson } from "./vectors.fixture.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  expect(
    weight({ sequences: [[{ move: { pick: 1 }, state: {} }, { move: { pick: 9 } }], []] }),
  ).toBe(4);
});

const slow = { timeout: 60_000 };
// Chromium opens every scene vector, and their number grows with each lesson: each part of them is a
// test of its own, a minute and less of a busy host.
const SWEEPS = 5;
const everyVector = { timeout: 120_000 };

/** The six triangles of the key, as the brief's fourth step keeps them. */
const SIX = [[1], [1, 2], [1, 2, 3], [2], [2, 3], [3]];

bundleInEngines("dots", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const panel = async () =>
    (await (await widgetFrame(tab)).locator("main.dots > svg").boundingBox()) as Box;
  const said = async () => (await widgetFrame(tab)).locator("p.bar-said").textContent();
  /** Shades the pieces of a copy and keeps it, by taps, and waits for the state at its version. */
  const keepBy = async (pieces: readonly number[], version: number) => {
    for (const piece of pieces) await tapOn(`piece-${piece}`);
    await tapOn("copy-new");
    return stateAt(version + pieces.length);
  };

  const scene = (name: string) => named(`${name}.json`).scene;
  wordsMoveNothing(on, ".bar-said", [
    { name: "a copy of no piece", scene: scene("dots-rectangles-six"), taps: ["copy-new"] },
    { name: "a length first", scene: scene("dots-plane-key"), taps: ["box-7"] },
    { name: "a walk", scene: scene("lengths-2-key"), taps: ["side-2"] },
    { name: "a step", scene: scene("dots-plane-staircase"), taps: ["side-8"] },
  ]);

  pressing(on, {
    panel: "dots",
    scene: named("dots-lesson-key-copies.json").scene,
    part: "piece-2",
    mark: null,
  });

  test.each(Array.from({ length: SWEEPS }, (_, i) => i + 1))(
    `gives every piece, number and copy a tap makes a move on 24 by 24, every piece its outline, on every scene vector the engine plays, part %i of ${SWEEPS}`,
    everyVector,
    async (part) => {
      const played = playedIn(on.engine, vectors, SAMPLE);
      for (const { file, vector } of played.filter((_, i) => i % SWEEPS === part - 1)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "dots", version: 0 });
        const read = dots.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        const scene = read.scene;
        const l = layout(scene, 640);
        const held = heldOf(scene, dots.start(scene) as State);
        const copies = stateLaid(l, held).copies;
        const lying = held.text.map((symbol) => symbol.held);
        const at = await parts();
        for (const t of targets(scene, l, copies, lying)) {
          const box = at.get(t.id);
          // A piece is tapped in the square it holds, which the panel lays at the scale of its layout.
          const size = t.shape === undefined ? box : t.box;
          expect(size?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(size?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
        for (const piece of l.pieces) {
          const part = at.get(`piece-${piece.number}`);
          expect(part?.width, `${file}: piece ${piece.number}`).toBeCloseTo(piece.box.width, 1);
          expect(part?.outline?.length, `${file}: piece ${piece.number}`).toBe(
            piece.outline.length,
          );
        }
        for (const b of l.lattice?.bands ?? []) {
          expect(at.get(`band-${b.id}`)?.outline?.[0], `${file}: band ${b.id}`).toHaveLength(
            b.corners.length,
          );
        }
        for (const p of l.sticks?.places ?? []) {
          expect(at.get(p.name)?.outline?.[0], `${file}: place ${p.name}`).toHaveLength(8);
        }
        for (const p of l.text?.spots ?? []) {
          expect(at.get(p.part)?.outline, `${file}: place ${p.part}`).toHaveLength(
            p.outline.length,
          );
        }
      }
    },
  );

  test(
    "keeps the six triangles of the key's step 4 by taps, to the brief's state, the copies in the count's order",
    slow,
    async () => {
      await open(named("dots-lesson-key-copies.json").scene);
      const frame = await widgetFrame(tab);
      const before = await parts();
      await tapOn("piece-2");
      expect(await stateAt(1)).toEqual({ picked: [2], kept: [] });
      await frame.locator("path.shaded").waitFor();
      // The panel the click focused shows no outline of the engine's, and no keys' cursor.
      expect(await focusOutline(tab)).toBe("none");
      expect(await frame.locator(".mark.cursor").count()).toBe(0);
      await tapOn("copy-new");
      expect(await stateAt(2)).toEqual({ picked: [], kept: [[2]] });
      expect(await status()).toBe("Copies, kept: 1");
      let version = 2;
      for (const copy of [[1, 2, 3], [3], [1], [2, 3], [1, 2]]) {
        await keepBy(copy, version);
        version += copy.length + 1;
      }
      expect(await stateAt(version)).toEqual({ picked: [], kept: SIX });
      await settled(tab);
      const after = await parts();
      // The places read as the count in order, whatever order the copies were kept in.
      const places = ["copy:1", "copy:2", "copy:3", "copy:1.2", "copy:2.3", "copy:1.2.3"];
      const xs = places.map((id) => (after.get(id) as Box).x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
      expect((after.get("copy-new") as Box).x).toBeLessThan(xs[0] as number);
      expect(await frame.locator("path.copy-shade").count()).toBe(6);
      // No state moves a part of the drawing or of the box.
      for (const [id, box] of before) {
        if (id.startsWith("copy")) continue;
        expect(after.get(id), id).toEqual(box);
      }
    },
  );

  test(
    "says under the panel why a copy is refused — no piece shaded, or kept already — and takes it away at the next state",
    slow,
    async () => {
      await open(named("dots-lesson-key-copies.json").scene);
      const high = async () => (await panel()).height;
      const bare = await high();
      expect(await said()).toBe("");
      await tapOn("copy-new");
      await expect.poll(said).toBe("Shade the pieces of a figure first, then tap the empty copy.");
      expect(await status()).toBe("Shade the pieces of a figure first, then tap the empty copy.");
      expect(await states()).toHaveLength(0);
      await keepBy([1], 0);
      await expect.poll(said).toBe("");
      await tapOn("piece-1");
      await stateAt(3);
      await tapOn("copy-new");
      await expect.poll(said).toBe("That copy is kept already.");
      expect(await states()).toHaveLength(3);
      // The tap on the copy lets it go, a new state: the line is taken away, the panel as high.
      await tapOn("copy:1");
      expect(await stateAt(4)).toEqual({ picked: [1], kept: [] });
      await expect.poll(said).toBe("");
      expect(await high()).toBeCloseTo(bare, 0);
    },
  );

  test(
    "takes a touch across two pieces for no tap, and keeps the keys' cursor where it stood",
    slow,
    async () => {
      await open(named("dots-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.dots > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Piece 2");
      const at = await parts();
      const [one, three] = [pointIn(at.get("piece-1")), pointIn(at.get("piece-3"))];
      await tab.mouse.move(one.x, one.y);
      await tab.mouse.down();
      await tab.mouse.move(three.x, three.y);
      await tab.mouse.up();
      await quiet(tab);
      expect(await states()).toHaveLength(0);
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ picked: [2], chosen: null });
    },
  );

  test(
    "plays by keys: the arrows walk the pieces, the box and the copies, Enter and Space tap, Ctrl and Z undo",
    slow,
    async () => {
      await open(keyChoosingJson);
      const frame = await widgetFrame(tab);
      await frame.locator("main.dots > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Piece 1");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ picked: [1], kept: [], chosen: null });
      expect(await status()).toBe("Piece 1, shaded");
      await tab.keyboard.press("End");
      expect(await status()).toBe("Empty copy");
      await tab.keyboard.press(" ");
      expect(await stateAt(2)).toEqual({ picked: [], kept: [[1]], chosen: null });
      await tab.keyboard.press("End");
      expect(await status()).toBe("Copy: piece 1");
      await tab.keyboard.press("ArrowLeft");
      await tab.keyboard.press("ArrowLeft");
      expect(await status()).toBe("Options: 7");
      await tab.keyboard.press("Enter");
      expect(await stateAt(3)).toEqual({ picked: [], kept: [[1]], chosen: 7 });
      await frame.locator("rect.mark.chosen").waitFor();
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(4)).toEqual({ picked: [], kept: [[1]], chosen: null });
      // The last copy let go by Enter: the cursor stays on the empty copy, the last target left.
      await tab.keyboard.press("End");
      await tab.keyboard.press("Enter");
      expect(await stateAt(5)).toEqual({ picked: [], kept: [], chosen: null });
      await tab.keyboard.press("Enter");
      await expect
        .poll(() => frame.locator("p.bar-said").textContent())
        .toBe("Shade the pieces of a figure first, then tap the empty copy.");
    },
  );

  test("turns its camera to a piece, takes a tap through it, and back", slow, async () => {
    await open(named("dots-lesson-key.json").scene);
    const before = (await parts()).get("piece-3") as Box;
    expect(await call("camera", { parts: ["piece-3"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("piece-3");
    expect(framed?.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ picked: [3], chosen: null });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("piece-3") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "marks the parts the tutor highlights: a piece along its shape, a stretch along its band, a number and the empty copy",
    slow,
    async () => {
      await open(named("dots-lesson-key-copies.json").scene);
      const hinted = ["piece-1", "seg:T-P", "box-6", "copy-new"];
      expect(await call("highlight", { parts: hinted }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const frame = await widgetFrame(tab);
      await frame.locator(".mark.highlight").first().waitFor();
      expect(await frame.locator("path.mark.highlight").count()).toBe(2);
      expect(await frame.locator("rect.mark.highlight").count()).toBe(2);
    },
  );

  test(
    "lays the figures the tutor shows in a line under the copies, the panel taller and nothing moved, frames the answer, and lets them go at the next state and at clear",
    slow,
    async () => {
      await open(named("dots-lesson-key-copies.json").scene);
      const frame = await widgetFrame(tab);
      const shown = () => frame.locator("rect.copy.shown").count();
      await settled(tab);
      const before = await parts();
      const high = (await panel()).height;
      expect(await call("show_figures", { size: 1 }, 0, 1)).toMatchObject({
        result: { outcome: "done", version: 0 },
      });
      await expect.poll(shown).toBe(3);
      expect(await call("show_answer", {}, 0, 1)).toMatchObject({ result: { outcome: "done" } });
      await expect.poll(shown).toBe(6);
      expect(await frame.locator("rect.mark.answer").count()).toBe(1);
      await settled(tab);
      const after = await parts();
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      const line = after.get("shown") as Box;
      expect(line.y).toBeGreaterThan((after.get("copy-new") as Box).y);
      await expect.poll(async () => (await panel()).height).toBeGreaterThan(high + 40);
      // The learner's tap is a new state: the showing goes, and the panel is as high as it was.
      await tapOn("piece-1");
      await stateAt(1);
      await expect.poll(shown).toBe(0);
      await expect.poll(async () => (await panel()).height).toBeCloseTo(high, 0);
      expect((await parts()).has("shown")).toBe(false);
      expect(await call("show_answer", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
      await expect.poll(shown).toBe(6);
      expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
      await expect.poll(shown).toBe(0);
      expect(await frame.locator(".mark.answer").count()).toBe(0);
    },
  );

  test("rings the bands of the answer on the fork, and refuses its figures", slow, async () => {
    await open(named("dots-lesson-fork.json").scene);
    const frame = await widgetFrame(tab);
    expect(await call("show_answer", {}, 0, 1)).toMatchObject({ result: { outcome: "done" } });
    await expect.poll(() => frame.locator("path.mark.answer").count()).toBe(2);
    expect(await call("show_figures", {}, 0, 2)).toMatchObject({
      result: { outcome: "refused", reason: "no-drawing" },
    });
  });

  test(
    "lays the brief's sizes at a phone's width, and on the brief's panel of 298 a seventh place on a second line, the panel a line higher and nothing above moved",
    slow,
    async () => {
      await open(named("dots-lesson-key-copies.json").scene);
      const wide = await frameWidth(tab, "390px");
      try {
        await quiet(tab);
        const at = await parts();
        const whole = ["piece-1", "piece-3"].map((id) => at.get(id) as Box);
        const [left, right] = whole as [Box, Box];
        expect(right.x + right.width - left.x).toBeCloseTo(260, 0);
        expect(left.height).toBeCloseTo(195, 0);
        const empty = at.get("copy-new") as Box;
        expect(empty.width).toBeCloseTo(44, 1);
        expect(empty.height).toBeCloseTo(36, 1);
        await frameWidth(tab, "298px");
        await quiet(tab);
        let version = 0;
        for (const copy of SIX.filter((c) => c.length < 3)) {
          await keepBy(copy, version);
          version += copy.length + 1;
        }
        await settled(tab);
        await expect.poll(async () => (await parts()).has("copy:3"), POLL).toBe(true);
        const before = await parts();
        const high = (await panel()).height;
        // Five copies and the empty one fill the line of six; the sixth copy starts a second line.
        await keepBy([1, 2, 3], version);
        await settled(tab);
        // The parts reach the page of the host after the frame has settled: they alone say it.
        await expect.poll(async () => (await parts()).has("copy:1.2.3"), POLL).toBe(true);
        const after = await parts();
        const seventh = after.get("copy:1.2.3") as Box;
        expect(seventh.y).toBeCloseTo((after.get("copy-new") as Box).y + 40, 0);
        await expect.poll(async () => (await panel()).height).toBeCloseTo(high + 40, 0);
        for (const id of ["piece-1", "piece-2", "piece-3", "box", "box-6", "copy-new"]) {
          expect(after.get(id), id).toEqual(before.get(id));
        }
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays each option of the fork as its view gives it: A and C square, no ring; B ringed at its second side",
    slow,
    async () => {
      const fork = named("dots-lesson-fork.json");
      await open(fork.scene, { resume: { state: { checked: ["a", "c"] }, version: 1 } });
      let frame = await widgetFrame(tab);
      const count = (look: string) => frame.locator(`.${look}`).count();
      await frame.locator(".steps").first().waitFor();
      expect(await count("square-corner")).toBe(8);
      expect(await count("breaks")).toBe(0);
      // A's four sides of 2, C's four of one step across over one down.
      expect(await count("steps")).toBe(12);
      expect(await frame.locator("text.steps", { hasText: "1↔" }).count()).toBe(4);
      const before = await parts();
      await open(fork.scene, { resume: { state: { checked: ["b"] }, version: 1 } });
      frame = await widgetFrame(tab);
      await frame.locator("path.breaks").waitFor();
      expect(await count("square-corner")).toBe(4);
      expect(await frame.locator("text.steps").allTextContents()).toEqual(["3", "1", "3", "1"]);
      // A check moves no part.
      const after = await parts();
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
    },
  );

  test(
    "checks a band by a tap in its shape and lets it go by another, and says it",
    slow,
    async () => {
      await open(named("figure-counting-bands-leaning-squares.json").scene);
      const frame = await widgetFrame(tab);
      await tapOn("band-green");
      expect(await stateAt(1)).toEqual({ checked: ["green"], chosen: null });
      await frame.locator("circle.breaks").waitFor();
      expect(await status()).toBe("Band: green, checked; corner 1 ringed");
      await tapOn("band-red");
      expect(await stateAt(2)).toEqual({ checked: ["red"], chosen: null });
      await tapOn("band-red");
      expect(await stateAt(3)).toEqual({ checked: [], chosen: null });
      await frame.locator(".steps").first().waitFor({ state: "detached" });
      await frame.locator("main.dots > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Band: red");
      await tab.keyboard.press("Enter");
      expect(await stateAt(4)).toEqual({ checked: ["red"], chosen: null });
    },
  );

  test(
    "lays the fork's pegs near 28 apart at a phone's width, every band a finger's target",
    slow,
    async () => {
      await open(named("dots-lesson-fork.json").scene);
      const wide = await frameWidth(tab, "298px");
      try {
        await quiet(tab);
        const at = await parts();
        const a = at.get("band-a") as Box;
        expect(a.width / 2).toBeGreaterThan(27.5);
        expect(a.width / 2).toBeLessThanOrEqual(29);
        expect((at.get("band-c") as Box).width).toBeCloseTo(a.width, 0);
        await tapOn("band-c");
        expect(await stateAt(1)).toEqual({ checked: ["c"] });
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays squares 3 and 4 of the key's step 4 by taps on their empty places, to the brief's state, the tally written under each square, a place laid refused and nothing moved",
    slow,
    async () => {
      await open(named("matchsticks-lesson-key-notebook.json").scene);
      const frame = await widgetFrame(tab);
      const tally = () => frame.locator("text.tally").allTextContents();
      expect(await tally()).toEqual(["4", "7"]);
      expect(await frame.locator("rect.empty-place").count()).toBe(6);
      await settled(tab);
      const before = await parts();
      const six = ["2.0-3.0", "2.1-3.1", "3.0-3.1", "3.0-4.0", "3.1-4.1", "4.0-4.1"];
      for (const [i, place] of six.entries()) {
        await tapOn(place);
        await stateAt(i + 1);
      }
      expect(await stateAt(6)).toEqual({ laid: six });
      expect(await status()).toBe("Place 4.0-4.1, stick laid");
      await expect.poll(tally).toEqual(["4", "7", "10", "13"]);
      expect(await frame.locator("rect.empty-place").count()).toBe(0);
      expect(await frame.locator("circle.stick-head").count()).toBe(13);
      await tapOn("3.0-4.0");
      await expect.poll(said).toBe("A stick lies there already.");
      expect(await states()).toHaveLength(6);
      await settled(tab);
      const after = await parts();
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      // The undo is a new state: the refusal's line goes, and square 4's number with it.
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "z", code: "KeyZ", ctrlKey: true });
      await stateAt(7);
      await expect.poll(said).toBe("");
      await expect.poll(tally).toEqual(["4", "7", "10"]);
    },
  );

  test(
    "walks the empty places by the keys, top to bottom, and lays one by Enter",
    slow,
    async () => {
      await open(named("matchsticks-lesson-key.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("main.dots > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Place 2.0-3.0, empty");
      expect(await frame.locator("path.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Place 3.0-3.1, empty");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ laid: ["3.0-3.1"] });
    },
  );

  test(
    "lays the brief's sticks on its panel of 298: the key's step 64, bands 24 by 48, the riddle's step 96",
    slow,
    async () => {
      /** The parts of a scene opened and laid on the brief's panel. */
      const narrow = async (file: string) => {
        await open(named(file).scene);
        const wide = await frameWidth(tab, "298px");
        try {
          await quiet(tab);
          return await parts();
        } finally {
          await frameWidth(tab, wide);
          await settled(tab);
        }
      };
      const key = await narrow("matchsticks-lesson-key.json");
      const upright = key.get("1.0-1.1") as Box;
      expect(upright.width).toBeCloseTo(24, 0);
      expect(upright.height).toBeCloseTo(48, 0);
      expect((key.get("cell-1.0") as Box).width).toBeCloseTo(40, 0);
      const riddle = await narrow("matchsticks-lesson-riddle.json");
      expect((riddle.get("cell-0.0") as Box).width).toBeCloseTo(72, 0);
      expect((riddle.get("0.0-1.0") as Box).width).toBeCloseTo(80, 0);
    },
  );

  test(
    "makes the fork's 3 a 5: a stick lifted on its disc, its number's empty places dashed, one put back with no move, one let go by Escape, one put down to the brief's state, nothing moved",
    slow,
    async () => {
      await open(named("matchsticks-lesson-fork-five.json").scene);
      const frame = await widgetFrame(tab);
      await settled(tab);
      const before = await parts();
      expect(await frame.locator("rect.stick").count()).toBe(5);
      expect(await frame.locator("rect.empty-place").count()).toBe(0);
      await tapOn("s1:upper-right");
      await frame.locator("circle.lifted").waitFor();
      expect(await frame.locator("rect.empty-place").count()).toBe(2);
      expect(await status()).toBe("Stick s1:upper-right, lifted");
      // A tap on the stick lifted puts it back: no move, no state.
      await tapOn("s1:upper-right");
      await frame.locator("circle.lifted").waitFor({ state: "detached" });
      expect(await status()).toBe("Stick s1:upper-right");
      // Escape lets a stick lifted go.
      await tapOn("s1:lower-right");
      await frame.locator("circle.lifted").waitFor();
      await tab.keyboard.press("Escape");
      await frame.locator("circle.lifted").waitFor({ state: "detached" });
      expect(await states()).toHaveLength(0);
      await tapOn("s1:upper-right");
      await tapOn("s1:upper-left");
      expect(await stateAt(1)).toEqual({
        symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-left"] },
        moves: 1,
      });
      expect(await status()).toBe("Digit 1, reads 5");
      expect(await frame.locator("rect.empty-place").count()).toBe(0);
      await settled(tab);
      const after = await parts();
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
    },
  );

  test(
    "plays the fork's first part by taps: the 2's lower left stick to the lower right reads 3, its middle there no digit",
    slow,
    async () => {
      await open(jsonOf("matchsticks-lesson-fork"));
      await tapOn("s1:lower-left");
      await tapOn("s1:lower-right");
      expect(await stateAt(1)).toEqual({
        symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-right"] },
        moves: 1,
      });
      expect(await status()).toBe("Digit 1, reads 3");
      await (await widgetFrame(tab))
        .locator("body")
        .dispatchEvent("keydown", { key: "z", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(2)).toEqual({
        symbols: { s1: ["bottom", "lower-left", "middle", "top", "upper-right"] },
        moves: 0,
      });
      await tapOn("s1:middle");
      await tapOn("s1:lower-right");
      await stateAt(3);
      expect(await status()).toBe("Digit 1, no digit");
    },
  );

  test(
    "lays undo and reset over the fork's 3: a wrong move taken back to the 3, the 5 made in one move, the 3 laid again; none over a lattice",
    slow,
    async () => {
      const five = named("matchsticks-lesson-fork-five.json").scene;
      await open(five);
      const frame = await widgetFrame(tab);
      const three = {
        symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-right"] },
        moves: 0,
      };
      const undo = frame.getByRole("button", { name: "Undo" });
      const reset = frame.getByRole("button", { name: "Start again" });
      // The lower right stick to the lower left makes a 2, the wrong move; undo takes it back.
      await tapOn("s1:lower-right");
      await tapOn("s1:lower-left");
      expect(await stateAt(1)).toMatchObject({ moves: 1 });
      await undo.click();
      expect(await stateAt(2)).toEqual(three);
      await tapOn("s1:upper-right");
      await tapOn("s1:upper-left");
      expect(await stateAt(3)).toEqual({
        symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-left"] },
        moves: 1,
      });
      await reset.click();
      expect(await stateAt(4)).toEqual(three);
      // The fork's first part, its moves the options': the buttons hidden, their room kept.
      await laysHostMoves(on, five);
      await open(named("matchsticks-lesson-key.json").scene);
      expect(await (await widgetFrame(tab)).locator(".bar").isHidden()).toBe(true);
    },
  );

  test(
    "lays the brief's digits on its panel of 298: one digit 112 by 200, a sum of five every band 24 across",
    slow,
    async () => {
      const narrow = async (file: string) => {
        await open(named(file).scene);
        const wide = await frameWidth(tab, "298px");
        try {
          await quiet(tab);
          return await parts();
        } finally {
          await frameWidth(tab, wide);
          await settled(tab);
        }
      };
      const one = await narrow("matchsticks-lesson-fork-five.json");
      expect((one.get("s1") as Box).width).toBeCloseTo(112, 0);
      expect((one.get("s1") as Box).height).toBeCloseTo(200, 0);
      const sum = await narrow("matchsticks-two-plus-five-fix.json");
      const upright = sum.get("s1:upper-right") as Box;
      expect(upright.width).toBeCloseTo(24, 0);
      expect(upright.height).toBeCloseTo(24, 0);
      expect((sum.get("s2") as Box).width).toBeCloseTo(32, 0);
      expect((sum.get("box-s1") as Box).width).toBeGreaterThanOrEqual(24);
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("dots-lesson-key.json").scene);
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator('svg[aria-label^="Фигуры на рисунке."]'),
    );
    expect(dark).not.toBe(light);
  });
});
