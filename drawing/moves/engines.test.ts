// The bundle of moves in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size; the lesson's
// jugs filled, poured and emptied by two taps a move, a line of the log for each, a line it held
// already said and the move standing, a refusal's words; undo and reset, the log going back with
// them; a tutor's way laid whole beside the other; the minutes of a road, the words at the meeting;
// what is chosen, the presses and the keys, the tutor's camera and highlights, the sizes on a phone,
// the button a hosted task lays none of, the words that move nothing, the theme and the language.
// The scene vectors themselves are played by the files of their shares, `vectors-<n>.engines.test.ts`.
// Every message the widget sends is held to the protocol by the test host. The engines are those the
// environment's ENGINES names, all three without it.
import { beforeAll, expect, test } from "vitest";
import { moves } from "../../kinds/moves/index.ts";
import { type Box, quiet, settled, widgetFrame } from "../../template/harness.ts";
import {
  bundleInEngines,
  choosing,
  click,
  frameWidth,
  laysHostMoves,
  laysSettings,
  leavesButtons,
  playedIn,
  type Tab,
  undoKeys,
  wordsMoveNothing,
} from "../play.engines.ts";
import { layout } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { PLAYED_AT, SAMPLE } from "./sample.ts";
import { targetsOf } from "./shown.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  // Three minutes are three taps, each waited on, and each sequence an opening.
  const minutes = { move: { minute: 3 }, state: {} };
  expect(weight({ sequences: [[minutes, { move: { fill: "big" } }], []] })).toBe(6);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 300_000 };

const key = () => named("moves-pouring-key.json").scene;
const fork = () => named("moves-pouring-fork.json").scene;
const road = () => named("moves-motion-key.json").scene;

bundleInEngines("moves", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const tapOn = async (...ids: string[]) => {
    for (const id of ids) await click(tab, (await parts()).get(id));
  };
  const frame = () => widgetFrame(tab);
  const lines = async () => (await frame()).locator("text.log-n").count();
  const said = async () => (await frame()).locator(".bar-said").textContent();

  choosing(on, {
    panel: "moves",
    scene: key(),
    part: "jug-small",
    mark: "rect.option-chosen",
    next: { part: "jug-big", state: null },
  });

  leavesButtons(on, road(), /^minute$/, ".button");
  leavesButtons(on, named("moves-boat-key.json").scene, /^cross$/, ".button");
  leavesButtons(on, named("moves-turned-key.json").scene, /^turn$/, ".button");
  leavesButtons(on, named("moves-train-key.json").scene, /^second$/, ".button");

  wordsMoveNothing(on, ".bar-said", [
    { name: "what to tap next, and a jug empty", scene: key(), taps: ["jug-big", "sink"] },
    {
      name: "which jug to fill, and a line again",
      scene: key(),
      taps: ["tap", "jug-big", "jug-big", "sink"],
    },
    {
      name: "the road's end",
      scene: named("moves-motion-past.json").scene,
      taps: ["minute", "minute", "minute"],
    },
  ]);

  test(
    "gives every target 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "moves" });
        const read = moves.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene of the kind`);
        const at = await parts();
        const { scene } = read;
        for (const t of targetsOf({ scene, state: moves.start(scene) }, layout(scene, PLAYED_AT))) {
          expect(at.get(t.id)?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(at.get(t.id)?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "writes a line for every move of the key, by two taps each, and says one the log held already, the move standing",
    slow,
    async () => {
      await open({ ...(key() as object), log: 6 });
      expect(await lines()).toBe(1);
      await tapOn("tap", "jug-big");
      expect(await stateAt(1)).toEqual({ holds: { small: 0, big: 8 } });
      await tapOn("jug-big", "jug-small", "jug-small", "sink", "jug-big", "jug-small");
      expect(await stateAt(4)).toEqual({ holds: { small: 3, big: 2 } });
      await settled(tab);
      expect(await lines()).toBe(5);
      expect(await status()).toBe("line 4, 8 L jug → 3 L jug: 3 L, 2 L");
      // A pour back brings no line of before; the big jug emptied and filled again does.
      await tapOn("jug-big", "sink", "tap", "jug-big");
      expect(await stateAt(6)).toEqual({ holds: { small: 3, big: 8 } });
      await tapOn("jug-small", "sink");
      expect(await stateAt(7)).toEqual({ holds: { small: 0, big: 8 } });
      await settled(tab);
      expect(await said()).toBe("The log has this line already: #1.");
      expect(await (await frame()).locator(".row-same").count()).toBe(2);
      // The room of the log is seven lines: the earliest are gone.
      expect(await (await frame()).locator("text.log-n").first().textContent()).toBe("1");
    },
  );

  test("says why the rules took no move, and lets the jug go", slow, async () => {
    await open(key());
    await tapOn("jug-big", "sink");
    expect(await said()).toBe("This jug is empty.");
    const f = await frame();
    expect(await f.locator("rect.option-chosen").count()).toBe(0);
    await tapOn("sink");
    expect(await said()).toBe("First tap the jug to empty.");
    await tapOn("jug-big");
    await f.locator("rect.option-chosen").waitFor();
    await tapOn("jug-big");
    await f.locator("rect.option-chosen").waitFor({ state: "detached" });
    expect(await said()).toBe("");
  });

  test(
    "takes the log's last line back with an undo, and the whole log with a reset",
    slow,
    async () => {
      await open(key());
      await tapOn("tap", "jug-big", "jug-big", "jug-small");
      expect(await stateAt(2)).toEqual({ holds: { small: 3, big: 5 } });
      const f = await frame();
      await f.getByRole("button", { name: "Undo" }).click();
      expect(await stateAt(3)).toEqual({ holds: { small: 0, big: 8 } });
      await settled(tab);
      expect(await lines()).toBe(2);
      await f.getByRole("button", { name: "Start again" }).click();
      expect(await stateAt(4)).toEqual({ holds: { small: 0, big: 0 } });
      await settled(tab);
      expect(await lines()).toBe(1);
      await laysHostMoves(on, key());
    },
  );

  test(
    "lays a way whole into its own log beside the other, by the tutor and by a tap",
    slow,
    async () => {
      await open(fork());
      expect(await call("lay", { way: "big-first" }, 0, 1)).toMatchObject({
        result: { outcome: "done", version: 1 },
      });
      await tapOn("way-small-first");
      expect(await stateAt(2)).toEqual({
        holds: { three: 0, five: 4 },
        laid: ["big-first", "small-first"],
      });
      await settled(tab);
      expect(await lines()).toBe(7 + 9);
      expect(await (await frame()).locator("text.way-title").allTextContents()).toEqual([
        "Start with the 3",
        "Start with the 5",
      ]);
    },
  );

  test("runs the minutes of the road until the two meet, and none after", slow, async () => {
    await open(road());
    const [dog, cat] = [(await parts()).get("mover-dog"), (await parts()).get("mover-cat")];
    for (let i = 0; i < 7; i++) await tapOn("minute");
    expect(await stateAt(7)).toEqual({ minute: 7 });
    await settled(tab);
    const at = await parts();
    expect((at.get("mover-dog") as Box).x).toBeGreaterThan((dog as Box).x);
    expect((at.get("mover-cat") as Box).x).toBeLessThan((cat as Box).x);
    expect((at.get("mover-dog") as Box).x).toBeCloseTo((at.get("mover-cat") as Box).x, 0);
    await tapOn("minute");
    expect(await said()).toBe("They are together already.");
    expect(await call("undo", {}, 7, 1)).toMatchObject({ result: { outcome: "done" } });
    expect(await lines()).toBe(4);
  });

  test(
    "keeps the undo beside the button under a camera that shows it all, unseen under a nearer one",
    slow,
    async () => {
      await open(road());
      const undo = (await frame()).locator(".bar button.undo");
      await call("camera", { parts: ["mover-dog", "mover-cat"] }, 0, 1);
      await settled(tab);
      expect(await undo.isVisible()).toBe(true);
      await call("camera", { parts: ["mover-dog"] }, 0, 2);
      await settled(tab);
      expect(await undo.isVisible()).toBe(false);
      await call("clear", {}, 0, 3);
      await settled(tab);
      expect(await undo.isVisible()).toBe(true);
    },
  );

  test("shows the next move, the answer and what a minute does, gone at clear", slow, async () => {
    await open(key());
    const count = async (selector: string) => (await frame()).locator(selector).count();
    await call("show_next", {}, 0, 1);
    await settled(tab);
    expect(await count("rect.mark.answer")).toBe(2);
    await call("show_answer", {}, 0, 2);
    await settled(tab);
    expect(await count("text.num.answer")).toBe(8);
    await call("clear", {}, 0, 3);
    await settled(tab);
    expect(await count(".answer")).toBe(0);
    await open(road());
    await call("show_minute", {}, 0, 1);
    await settled(tab);
    expect(await (await frame()).locator("text.minute-said").textContent()).toBe(
      "Closer by 7 + 5 = 12 m each minute",
    );
  });

  test(
    "plays by keys: the arrows walk the jugs, Enter twice moves water, Ctrl and Z undo",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      await f.locator("main.moves > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("tap");
      expect(await f.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("3 L jug, 0 L");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ holds: { small: 3, big: 0 } });
      await undoKeys(tab);
      expect(await stateAt(2)).toEqual({ holds: { small: 0, big: 0 } });
      await tab.keyboard.press("Enter");
      await f.locator("rect.option-chosen").waitFor();
      await tab.keyboard.press("Escape");
      await f.locator("rect.option-chosen").waitFor({ state: "detached" });
    },
  );

  test(
    "turns its camera to a jug, takes a tap through it, and marks what the tutor highlights",
    slow,
    async () => {
      await open(key());
      const before = (await parts()).get("jug-small") as Box;
      expect(await call("camera", { parts: ["jug-small", "tap"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await settled(tab);
      expect((await parts()).get("jug-small")?.width).toBeGreaterThan(before.width);
      await tapOn("tap", "jug-small");
      expect(await stateAt(1)).toEqual({ holds: { small: 3, big: 0 } });
      expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      expect(((await parts()).get("jug-small") as Box).width).toBeCloseTo(before.width);
      await call("highlight", { parts: ["jug-big", "log.1", "log.1.small"] }, 1, 3);
      const f = await frame();
      await f.locator(".mark.highlight").first().waitFor();
      expect(await f.locator("rect.mark.highlight").count()).toBe(3);
    },
  );

  test("keeps every part within a phone's panel of 298, two logs side by side", slow, async () => {
    await open(fork());
    const wide = await frameWidth(tab, "298px");
    try {
      await quiet(tab);
      const at = await parts();
      const panel = (await tab.locator("#widget iframe").boundingBox()) as Box;
      expect(panel.width).toBeCloseTo(298, 0);
      for (const [id, box] of at) {
        expect(box.x, id).toBeGreaterThanOrEqual(panel.x - 0.5);
        expect(box.x + box.width, id).toBeLessThanOrEqual(panel.x + panel.width + 0.5);
      }
      const [one, two] = [at.get("way-small-first"), at.get("way-big-first")] as [Box, Box];
      expect(one.y).toBeCloseTo(two.y);
      expect(one.width).toBeCloseTo(145, 0);
      expect(two.x).toBeGreaterThan(one.x + one.width);
    } finally {
      await frameWidth(tab, wide);
      await settled(tab);
    }
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(road());
    const { light, dark } = await laysSettings(tab, (f) => f.getByText("Собака: 7 м в минуту →"));
    expect(dark).not.toBe(light);
  });
});
