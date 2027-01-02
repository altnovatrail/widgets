// The bundle of line in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size, the
// jumper's hop and its parts while it runs, a refusal and a stroke said in the bar, the keys, the
// bar's undo, the tutor's camera and highlights, and the settings. The scene vectors themselves
// are played by the files of their shares, `vectors-<n>.engines.test.ts`, as play.engines.ts splits
// them. Every message the widget sends is held to the protocol by the test host. The engines are
// those the environment's ENGINES names, all three without it.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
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
  drag,
  focusOutline,
  laysHostMoves,
  laysSettings,
  leavesButtons,
  leavesOptions,
  type Message,
  mainPress,
  noHintTag,
  oneHintTag,
  POLL,
  playedIn,
  stateAt as stateAtOn,
  stood,
  type Tab,
  wordsMoveNothing,
} from "../play.engines.ts";

import { HOP_MS, TARGET } from "./layout.ts";
import { named, openPaused, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  expect(weight({ sequences: [[{ move: {}, state: {} }, { move: {} }], []] })).toBe(3);
});

const slow = { timeout: 60_000 };
// Chromium opens every scene vector, and their number grows with each mode of line: each part of
// them is a test of its own, a minute and less of a busy host.
const SWEEPS = 6;
const everyVector = { timeout: 120_000 };

bundleInEngines("line", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;

  const scene = (name: string) => named(`${name}.json`).scene;
  wordsMoveNothing(on, ".status", [
    { name: "gears", scene: scene("line-lesson-alternation-riddle"), taps: ["1", "3"] },
    { name: "a pattern", scene: scene("alternation-lemons-pears-row"), taps: ["5", "6"] },
    { name: "a card first", scene: scene("ordering-trophy-line-first"), taps: ["box-ned"] },
    { name: "a queue", scene: scene("ordering-box"), taps: ["2", "3"] },
    { name: "a cut", scene: scene("gaps-34-d1-2"), taps: ["0"] },
    { name: "a post", scene: scene("line-lesson-posts-key"), taps: ["1"] },
    {
      name: "a jump",
      scene: scene("alternation-frog-lands-from-one"),
      taps: Array.from({ length: 6 }, () => "forward"),
    },
  ]);

  test.each(Array.from({ length: SWEEPS }, (_, i) => i + 1))(
    `gives every target a finger's size, on every scene vector the engine plays, part %i of ${SWEEPS}`,
    everyVector,
    async (part) => {
      const played = playedIn(on.engine, vectors, SAMPLE);
      for (const { file, vector } of played.filter((_, i) => i % SWEEPS === part - 1)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "line", version: 0 });
        const at = await parts();
        const ops = vector.scene.operations;
        const tapped = ["post", "cut", "fill", "change", "turn"].some((op) =>
          Object.hasOwn(ops, op),
        );
        for (const [id, box] of at) {
          const place = /^[0-9]+$/.test(id);
          if (
            /^[0-9]+-[0-9]+$/.test(id) &&
            (vector.scene.line.holds !== undefined || vector.scene.line.things !== undefined)
          ) {
            // The frame of a gap between places is at least 12 px along the line.
            expect(Math.max(box.width, box.height), `${file}: ${id}`).toBeGreaterThanOrEqual(12);
          }
          const cell = id.startsWith("box-") || id.startsWith("way-");
          if ((place && tapped) || id === "forward" || id === "back" || cell) {
            expect(box.width, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
            expect(box.height, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
          }
        }
      }
    },
  );

  test(
    "says a refusal in the bar, and how to cut where a stroke misses the line",
    slow,
    async () => {
      const { scene } = named("cases.json");
      await open(scene);
      await click(tab, (await parts()).get("5"));
      expect(await status()).toBe("A post stands there already.");
      const at = await parts();
      await drag(tab, at.get("2"), at.get("3"));
      expect(await status()).toBe("To cut the line, draw across it at a place.");
      expect((await sentBy(tab)).filter((m) => m.method === "state")).toHaveLength(0);
    },
  );

  test(
    "plays by keys: the arrows move along the places, Enter puts a post, Shift and Enter cut",
    slow,
    async () => {
      await open(named("cases.json").scene);
      const frame = await widgetFrame(tab);
      await frame.locator("svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Place 2");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ posts: [2, 5], cuts: [], at: 1 });
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Shift+Enter");
      expect(await stateAt(2)).toEqual({ posts: [2, 5], cuts: [3], at: 1 });
      await frame.getByRole("button", { name: "Jump forward" }).press("Enter");
      expect(await stateAt(3)).toEqual({ posts: [2, 5], cuts: [3], at: 3 });
    },
  );

  leavesOptions(on, named("patterns-key-notebook.json").scene, /^box/);
  leavesButtons(
    on,
    named("alternation-2-hopscotch.json").scene,
    /^(forward|back)$/,
    ".jumps button",
  );

  mainPress(on, {
    panel: ".stage svg",
    scene: named("patterns-key-notebook.json").scene,
    part: "9",
    mark: "svg circle.picked",
    ends: ["pointercancel"],
  });

  test("lays the keys' cursor once a key moves it, and takes it away at a tap", slow, async () => {
    await open(named("patterns-key-notebook.json").scene);
    const frame = await widgetFrame(tab);
    const stage = frame.locator(".stage svg");
    const cursor = stage.locator(".cursor");
    await stage.focus();
    await tab.keyboard.press("ArrowRight");
    await expect.poll(() => cursor.count()).toBe(1);
    // The stage keeps the keys' focus through a press, and the tap takes the cursor away.
    await click(tab, (await parts()).get("9"));
    expect(await status()).toBe("Place 9: ?. Now tap a thing among the options.");
    await expect.poll(() => cursor.count()).toBe(0);
    await stage.focus();
    await tab.keyboard.press("ArrowRight");
    expect(await status()).toBe("Place 10: empty");
    await expect.poll(() => cursor.count()).toBe(1);
  });

  test(
    "fills by touch and keys: a place, then a thing among the options; the box alone says to tap a place first",
    slow,
    async () => {
      await open(named("patterns-key-notebook.json").scene);
      await click(tab, (await parts()).get("box-blue"));
      expect(await status()).toBe("Tap a place first, then a thing among the options.");
      await click(tab, (await parts()).get("9"));
      expect(await status()).toBe("Place 9: ?. Now tap a thing among the options.");
      const frame = await widgetFrame(tab);
      expect(await frame.locator("svg circle.picked").count()).toBe(1);
      // A press takes the pointer and focuses no stage, so no outline of the engine's stands.
      expect(await focusOutline(tab)).toBe("");
      await click(tab, (await parts()).get("box-blue"));
      expect(await stateAt(1)).toEqual({ posts: [], filled: { "9": "blue" } });
      expect(await frame.locator("svg circle.picked").count()).toBe(0);
      // The keys: Up from the box back to the place left, Enter on a place, Down to the box and
      // Enter on a thing; End goes to the box's last thing.
      await frame.locator("svg").focus();
      await tab.keyboard.press("ArrowUp");
      expect(await status()).toBe("Place 9: blue");
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("Place 10: empty");
      await tab.keyboard.press("Enter");
      expect(await status()).toBe("Place 10: empty. Now tap a thing among the options.");
      await tab.keyboard.press("ArrowDown");
      expect(await status()).toBe("Options: red");
      await tab.keyboard.press("Enter");
      expect(await stateAt(2)).toEqual({ posts: [], filled: { "9": "blue", "10": "red" } });
      await tab.keyboard.press("End");
      expect(await status()).toBe("Options: yellow");
      // The shell's undo takes the last fill back.
      await frame.getByRole("button", { name: "Undo" }).click();
      expect(await stateAt(3)).toEqual({ posts: [], filled: { "9": "blue" } });
      // A choice by a tap on the box, where no place is chosen.
      await open(named("patterns-riddle.json").scene);
      await click(tab, (await parts()).get("box-yellow"));
      expect(await stateAt(1)).toEqual({ posts: [], chosen: "yellow" });
      expect((await parts()).get("box-yellow")).toBeDefined();
      expect(await (await widgetFrame(tab)).locator("svg circle.chosen").count()).toBe(1);
    },
  );

  test(
    "takes the learner's undo from its bar and by Ctrl and Z, and turns its camera to a place and back",
    slow,
    async () => {
      await open(named("gaps-12-d1-1.json").scene);
      await click(tab, (await parts()).get("3"));
      await stateAt(1);
      const frame = await widgetFrame(tab);
      await frame.getByRole("button", { name: "Undo" }).click();
      expect(await stateAt(2)).toEqual({ posts: [] });
      const before = (await parts()).get("3") as Box;
      expect(await call("camera", { parts: ["3"] }, 2, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await settled(tab);
      const framed = (await parts()).get("3") as Box;
      expect(framed.width).toBeGreaterThan(before.width);
      // A tap goes to the place the camera shows under it.
      await click(tab, framed);
      expect(await stateAt(3)).toEqual({ posts: [3] });
      // A new width frames the same place again, closer than the whole line at that width.
      const width = (to: string) =>
        tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
          const was = el.style.width;
          el.style.width = to;
          return was;
        }, to);
      const wide = await width("390px");
      await quiet(tab);
      const narrowFramed = ((await parts()).get("3") as Box).width;
      expect(await call("clear", {}, 3, 1)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      expect(narrowFramed).toBeGreaterThan(((await parts()).get("3") as Box).width);
      await width(wide);
      await quiet(tab);
      expect(((await parts()).get("3") as Box).width).toBeCloseTo(before.width);
      // Ctrl and Z undo under a Russian layout too, which no engine here types in: the key comes as
      // its Cyrillic letter and its place.
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(4)).toEqual({ posts: [] });
    },
  );

  test(
    "marks the parts the tutor highlights: a place, a gap, a counter and the jumper",
    slow,
    async () => {
      await open(named("cases.json").scene);
      const highlighted = { parts: ["3", "posts", "forward", "jumper"] };
      expect(await call("highlight", highlighted, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const frame = await widgetFrame(tab);
      await frame.locator(".counter.marked").waitFor();
      expect(await frame.locator(".counter.marked").getAttribute("data-counter")).toBe("posts");
      expect(await frame.locator("button.jump.marked").count()).toBe(1);
      expect(await frame.locator("svg circle.mark").count()).toBe(2);
      await oneHintTag(tab);
      expect(await call("clear", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
      await noHintTag(tab);
    },
  );

  test("lays the tutor's showings of the solver and its count, and clears them", slow, async () => {
    await open(named("gaps-12-d1-1.json").scene);
    expect(await call("post", { at: 2 }, 0, 1)).toMatchObject({ result: { outcome: "done" } });
    for (const handle of ["show_best_path", "show_outcomes", "show_distance"]) {
      expect(await call(handle, {}, 1, 2), handle).toMatchObject({
        result: { outcome: "done" },
      });
    }
    expect(await call("show_count", { of: "posts" }, 1, 2)).toMatchObject({
      result: { outcome: "done" },
    });
    const frame = await widgetFrame(tab);
    const svg = frame.locator("svg");
    // Six places, one post: five posts are left to the most gaps, each free place a move closer.
    expect(await frame.locator(".solver").textContent()).toBe("Moves left to the best: 5");
    expect(await svg.locator("circle.mark.path").count()).toBe(5);
    expect(await svg.locator("text.step").count()).toBe(5);
    expect(await svg.locator("circle.mark.outcome.closer").count()).toBe(5);
    expect(await svg.locator("text.count").allTextContents()).toEqual(["1"]);
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    expect(await frame.locator(".solver").isHidden()).toBe(true);
    expect(await svg.locator("circle.mark, text.step, text.count").count()).toBe(0);
  });

  test(
    "lays a queue: names within their slots, no numbers, the option's words within its cell, a queue tried",
    slow,
    async () => {
      const svg = async () => (await widgetFrame(tab)).locator("svg");
      // The words a face lays fit their room: a name its slot, the option's words their cell.
      type Laid = {
        readonly textContent: string | null;
        readonly dataset: { readonly room?: string };
        getBBox(): { readonly width: number };
      };
      const widths = async () =>
        (await svg()).evaluate((stage) =>
          [...(stage.querySelectorAll("text[data-room]") as unknown as Iterable<Laid>)].map(
            (t) => ({
              text: t.textContent,
              width: t.getBBox().width,
              room: Number(t.dataset.room),
            }),
          ),
        );
      await open(named("ordering-key.json").scene);
      expect(await (await svg()).locator("text.label").count()).toBe(0);
      expect(await (await svg()).locator("text.thing-name").allTextContents()).toEqual([
        "Lia",
        "Nia",
        "Rio",
        "Ben",
      ]);
      const words = await widths();
      expect(words.map((w) => w.text)).toContain("It cannot be told");
      for (const w of words) expect(w.width, w.text ?? "").toBeLessThanOrEqual(w.room + 0.5);
      // The option chosen by a tap, as the answer of a task that leaves the queue open.
      await open(named("ordering-youngest-open.json").scene);
      await click(tab, (await parts()).get("box-untold"));
      expect(await stateAt(1)).toEqual({ posts: [], chosen: "untold" });
      expect(await (await svg()).locator("path.chosen").count()).toBe(1);
      // A queue tried by the handle: its names faded on the "?" and the clue it breaks ringed.
      await open(named("ordering-fork.json").scene);
      const queue = { queue: ["kai", "ema", "jon"] };
      expect(await call("suppose", queue, 0, 1)).toMatchObject({ result: { outcome: "done" } });
      await stateAt(1);
      const stage = await svg();
      expect(await stage.locator("g.thing.tried").count()).toBe(3);
      expect(await stage.locator("text.thing-name.tried").allTextContents()).toEqual([
        "Kai",
        "Ema",
        "Jon",
      ]);
      expect(await stage.locator("circle.break").count()).toBe(2);
    },
  );

  test(
    "marks gears by touch and keys: a gear, then its way; a refusal said; ways supposed faded and ringed",
    slow,
    async () => {
      await open(named("line-lesson-alternation-key.json").scene);
      const frame = await widgetFrame(tab);
      const stage = frame.locator("svg");
      // A way with no gear chosen says to tap a gear first.
      await click(tab, (await parts()).get("way-clockwise"));
      expect(await status()).toBe("Tap a gear first, then the way it turns.");
      await click(tab, (await parts()).get("2"));
      expect(await status()).toBe("Gear 2. Now tap the way it turns.");
      expect(await stage.locator("circle.picked").count()).toBe(1);
      await click(tab, (await parts()).get("way-anticlockwise"));
      expect(await stateAt(1)).toEqual({ posts: [], turns: { "2": "anticlockwise" } });
      expect(await stage.locator("circle.picked").count()).toBe(0);
      expect(await stage.locator(".turn-mark").count()).toBeGreaterThan(0);
      // The driver whose way is given is chosen as any gear, and its mark refused, the bar saying why.
      await click(tab, (await parts()).get("1"));
      await click(tab, (await parts()).get("way-clockwise"));
      expect(await status()).toBe("The way this gear turns is given.");
      // The keys: from the panel back up to the gear last tapped, along the gears, down to the
      // panel, Enter as a tap.
      await stage.focus();
      await tab.keyboard.press("ArrowUp");
      expect(await status()).toBe("Gear 1: turns clockwise, as given");
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      expect(await status()).toBe("Gear 3. Now tap the way it turns.");
      await tab.keyboard.press("ArrowDown");
      expect(await status()).toBe("Clockwise");
      await tab.keyboard.press("Enter");
      expect(await stateAt(2)).toEqual({
        posts: [],
        turns: { "2": "anticlockwise", "3": "clockwise" },
      });
      await tab.keyboard.press("ArrowUp");
      expect(await status()).toBe("Gear 3: marked clockwise");
      // Undo takes the last mark back.
      await frame.getByRole("button", { name: "Undo" }).click();
      expect(await stateAt(3)).toEqual({ posts: [], turns: { "2": "anticlockwise" } });
      // The fork's ways supposed by the handle: faded on every gear, the first that breaks ringed.
      await open(named("line-lesson-alternation-fork.json").scene);
      const ways = ["clockwise", "clockwise", "clockwise", "clockwise", "clockwise", "clockwise"];
      expect(await call("suppose", { ways }, 0, 1)).toMatchObject({ result: { outcome: "done" } });
      await stateAt(1);
      const fork = (await widgetFrame(tab)).locator("svg");
      expect(await fork.locator("path.turn-supposed").count()).toBe(6);
      expect(await fork.locator("circle.break").count()).toBe(1);
      expect((await parts()).has("2")).toBe(true);
    },
  );

  test(
    "changes a queue by touch and keys: a pass, the button of leaving, a joining, a refusal said",
    slow,
    async () => {
      await open(named("queue-changes.json").scene);
      const frame = await widgetFrame(tab);
      const leave = frame.locator("button.leave");
      // The button's row keeps its height while no name is chosen, so the stage does not move.
      const height = async () => (await frame.locator(".changes").boundingBox())?.height;
      const before = await height();
      expect(await leave.isVisible()).toBe(false);
      await click(tab, (await parts()).get("3"));
      expect(await status()).toBe(
        "Cy. Now tap the one just in front to pass, or the button to leave the line.",
      );
      expect(await frame.locator("svg circle.picked").count()).toBe(1);
      await click(tab, (await parts()).get("2"));
      expect(await stateAt(1)).toEqual({ posts: [], queue: ["ama", "cy", "bo"] });
      expect(await frame.locator("svg circle.picked").count()).toBe(0);
      // The first empty place behind the queue, then a name among the options.
      await click(tab, (await parts()).get("4"));
      await click(tab, (await parts()).get("box-dee"));
      expect(await stateAt(2)).toEqual({ posts: [], queue: ["ama", "cy", "bo", "dee"] });
      // A name chosen shows the button, a part of a finger's size; it makes the name leave.
      await click(tab, (await parts()).get("1"));
      await leave.waitFor();
      expect(await height()).toBe(before);
      // The button's part follows the button by a frame: until then the last parts, already
      // still, are those laid before it.
      await expect.poll(async () => (await parts()).has("leaves")).toBe(true);
      await settled(tab);
      const button = (await parts()).get("leaves") as Box;
      expect(button.width).toBeGreaterThanOrEqual(TARGET);
      expect(button.height).toBeGreaterThanOrEqual(36);
      expect(await leave.getAttribute("aria-label")).toBe("Ama leaves the line");
      await click(tab, button);
      expect(await stateAt(3)).toEqual({ posts: [], queue: ["cy", "bo", "dee"] });
      expect(await leave.isVisible()).toBe(false);
      // The first passing what stands before it is made and refused, the bar saying why.
      await frame.locator("svg").focus();
      await tab.keyboard.press("Home");
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      await tab.keyboard.press("ArrowLeft");
      await tab.keyboard.press("Enter");
      expect(await status()).toBe("The first in the line passes nobody.");
      // The keys make the button leave too, once Tab reaches it.
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      await leave.press("Enter");
      expect(await stateAt(4)).toEqual({ posts: [], queue: ["bo", "dee"] });
      // The button gone, the keys are the stage's again.
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Place 0: bus");
      // Undo takes the last change back.
      await frame.getByRole("button", { name: "Undo" }).click();
      expect(await stateAt(5)).toEqual({ posts: [], queue: ["cy", "bo", "dee"] });
    },
  );

  test(
    "hides its undo and reset where the moves are the host's, and moves no part",
    slow,
    async () => {
      await laysHostMoves(on, named("gaps-12-d1-1.json").scene);
      // The jumps' buttons too, their row kept.
      const jumps = named("ring-jump.json").scene;
      await open(jumps);
      const learner = await parts();
      await open(jumps, { learner_moves: false });
      const frame = await widgetFrame(tab);
      expect(await frame.getByRole("button", { name: "Jump forward" }).count()).toBe(0);
      expect(await frame.locator(".jumps button").count()).toBeGreaterThan(0);
      expect(await parts()).toEqual(learner);
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("ring-jump.json").scene);
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.getByRole("button", { name: "Прыжок вперёд" }),
    );
    expect(dark).not.toBe(light);
  });

  // The hop run by Playwright's clock, in a browser of its own, since the clock once installed
  // stays for the page's life.
  describe("with the clock", () => {
    let clocked: TestHost;
    let page: import("playwright").Page;

    beforeAll(async () => {
      clocked = await on.launch();
      page = clocked.tab;
      await page.clock.install({ time: 1_000_000 });
    }, 60_000);

    afterAll(async () => {
      await clocked?.browser.close();
    });

    afterEach(async () => {
      expect(await conformance(page, "line")).toEqual([]);
    });

    const lastParts = async () =>
      ((await sentBy(page)) as Message[])
        .filter((m) => m.method === "parts" || Array.isArray(m.result?.parts))
        .at(-1);

    test("hops the jumper in its time, its parts moving until it lands", async () => {
      await openPaused(page, named("gaps-12-d1-5.json").scene);
      const before = (await partsOf(page)).get("jumper") as Box;
      await click(page, (await partsOf(page)).get("forward"));
      await stateAtOn(page, 1, "the hop", POLL);
      expect((await lastParts())?.params?.moving).toBe(true);
      await page.clock.runFor(HOP_MS - 150);
      expect((await lastParts())?.params?.moving).toBe(true);
      await page.clock.runFor(400);
      await stood(page);
      const after = (await partsOf(page)).get("jumper") as Box;
      expect(after.y).toBeLessThan(before.y);
    });
  });
});
