// The bundle of games in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size; a game won
// and a game lost, the opponent answering each take in the same move, the log written, the undo
// taking a take back with its answer; the opponent's own first take; numbers marked and let go; the
// tutor's showings; the presses and the keys, the tutor's camera and highlights, a phone's panel,
// the buttons a hosted task lays none of, the theme and the language. The scene vectors themselves
// are played by the files of their shares, `vectors-<n>.engines.test.ts`. Every message the widget
// sends is held to the protocol by the test host. The engines are those the environment's ENGINES
// names, all three without it.
import { beforeAll, expect, test } from "vitest";
import { games } from "../../kinds/games/index.ts";
import type { State } from "../../kinds/games/kind.ts";
import { isPlaces } from "../../kinds/games/modes.ts";
import type { PlacesState } from "../../kinds/games/placesKind.ts";
import { type Box, quiet, settled, widgetFrame } from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  laysHostMoves,
  laysSettings,
  leavesButtons,
  playedIn,
  pressing,
  type Tab,
  undoKeys,
} from "../play.engines.ts";
import { layout } from "./layout.ts";
import { placesLayout } from "./placesLayout.ts";
import { placesTargets } from "./placesShown.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { PLAYED_AT, SAMPLE } from "./sample.ts";
import { targetsOf } from "./shown.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  // A take is one tap, its answer in it; each sequence is an opening, and the vector one more.
  expect(weight({ sequences: [[{ move: { take: 2 }, state: {} }], []] })).toBe(4);
});

const slow = { timeout: 60_000 };
/** A test that opens every scene vector the engine plays, one after another. */
const everyVector = { timeout: 300_000 };

const key = () => named("games-heap-8.json").scene;

bundleInEngines("games", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;
  const tapOn = async (...ids: string[]) => {
    for (const id of ids) await click(tab, (await parts()).get(id));
  };
  const frame = () => widgetFrame(tab);
  const count = async (selector: string) => (await frame()).locator(selector).count();
  const texts = async (selector: string) => (await frame()).locator(selector).allTextContents();

  pressing(on, { panel: "games", scene: key(), part: "number-3", mark: ".number.bad" });

  leavesButtons(on, key(), /^(take-\d|answer)$/, ".button");

  test(
    "gives every target 24 by 24, on every scene vector the engine plays",
    everyVector,
    async () => {
      for (const { file, vector } of playedIn(on.engine, vectors, SAMPLE)) {
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "games" });
        const read = games.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene of the kind`);
        const at = await parts();
        const { scene } = read;
        const state = games.start(scene);
        const targets = isPlaces(scene)
          ? placesTargets({ scene, state: state as PlacesState }, placesLayout(scene, PLAYED_AT))
          : targetsOf({ scene, state: state as State }, layout(scene, PLAYED_AT));
        for (const t of targets) {
          expect(at.get(t.id)?.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(at.get(t.id)?.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test(
    "wins the game of the key by taps, the opponent answering each take in the same move",
    slow,
    async () => {
      await open(key());
      await tapOn("take-2");
      expect(await stateAt(1)).toEqual({ left: 5, turn: "child", bad: [] });
      expect(await status()).toBe("The other took 1. Your turn.");
      await tapOn("take-2", "take-2");
      expect(await stateAt(3)).toEqual({ left: 0, turn: "other", bad: [] });
      await settled(tab);
      expect(await texts("text.turn")).toEqual(["The last move is yours. You win!"]);
      expect(await texts("text.num")).toEqual(["2", "6", "1", "5", "2", "3", "1", "2", "2", "0"]);
      expect(await count("rect.button.off")).toBe(2);
      // A dimmed button takes nothing.
      await click(tab, (await parts()).get("take-1"));
      await quiet(tab);
      expect(await stateAt(3)).toEqual({ left: 0, turn: "other", bad: [] });
      expect(await count("text.num")).toBe(10);
    },
  );

  test("takes a take back with its answer by an undo, and the game by a reset", slow, async () => {
    await open(key());
    await tapOn("take-1", "take-2");
    expect(await stateAt(2)).toEqual({ left: 3, turn: "child", bad: [] });
    const f = await frame();
    await f.getByRole("button", { name: "Undo" }).click();
    expect(await stateAt(3)).toEqual({ left: 6, turn: "child", bad: [] });
    await settled(tab);
    expect(await count("text.num")).toBe(4);
    await f.getByRole("button", { name: "Start again" }).click();
    expect(await stateAt(4)).toEqual({ left: 8, turn: "child", bad: [] });
    await settled(tab);
    expect(await count("text.num")).toBe(0);
    await laysHostMoves(on, key(), ["take-1", "take-2"]);
  });

  test("takes from one of two heaps the things tapped, by the one button", slow, async () => {
    await open(named("games-heaps-named.json").scene);
    // A thing whose take the rule does not allow chooses nothing, nor does the button take then.
    await tapOn("heap-2.thing-2", "take");
    await quiet(tab);
    expect(await count("rect.picked")).toBe(0);
    await tapOn("heap-2.thing-4");
    expect(await status()).toBe("Take 2");
    await settled(tab);
    expect(await count("rect.picked")).toBe(1);
    await tapOn("heap-2.thing-4");
    expect(await status()).toBe("Choose what to take, not now");
    await call("show_next", {}, 0, 1);
    await settled(tab);
    expect(await count("rect.mark.answer")).toBe(2);
    await tapOn("heap-1.thing-3", "heap-2.thing-5", "take");
    const state = await stateAt(1);
    expect(state).toMatchObject({ turn: "child" });
    await settled(tab);
    expect(await count("rect.picked")).toBe(0);
    expect((await texts("text.num")).slice(0, 3)).toEqual(["1", "4", "4"]);
  });

  test("lets the opponent begin by its button, in the room of the learner's", slow, async () => {
    await open(named("games-other-starts.json").scene);
    const answer = (await parts()).get("answer") as Box;
    await tapOn("answer");
    expect(await stateAt(1)).toEqual({ left: 5, turn: "child", bad: [] });
    await settled(tab);
    const at = await parts();
    expect(at.has("answer")).toBe(false);
    expect(at.get("take-1")?.y).toBeCloseTo(answer.y);
  });

  test("marks the bad numbers, and lets one go", slow, async () => {
    await open(named("games-bad-8.json").scene);
    await tapOn("number-3", "number-4", "number-6", "number-4");
    expect(await stateAt(4)).toEqual({ bad: [3, 6] });
    expect(await status()).toBe("4");
    await settled(tab);
    expect(await texts(".number-face.bad")).toEqual(["3", "6"]);
    // A mark goes by its own tap: no undo stands over the panel.
    expect(await count(".bar:not([hidden])")).toBe(0);
    await click(tab, (await parts()).get("number-0"));
    await quiet(tab);
    expect(await texts(".number-face.bad")).toEqual(["3", "6"]);
  });

  test("shows the next move, the way to the win and a number, gone at clear", slow, async () => {
    await open(key());
    await call("show_next", {}, 0, 1);
    await settled(tab);
    expect(await count("rect.mark.answer")).toBe(1);
    await call("show_answer", {}, 0, 2);
    await settled(tab);
    expect(await texts("text.num.answer")).toHaveLength(10);
    await call("show_number", { number: 4 }, 0, 3);
    await settled(tab);
    expect(await count("rect.mark.leads")).toBe(2);
    await call("clear", {}, 0, 4);
    await settled(tab);
    expect((await count(".answer")) + (await count(".leads"))).toBe(0);
  });

  test(
    "plays by keys: the arrows walk the buttons and the numbers, Ctrl and Z undo",
    slow,
    async () => {
      await open(key());
      const f = await frame();
      await f.locator("main.games > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("Take 1");
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ left: 5, turn: "child", bad: [] });
      await undoKeys(tab);
      expect(await stateAt(2)).toEqual({ left: 8, turn: "child", bad: [] });
      await tab.keyboard.press("End");
      expect(await status()).toBe("8");
      await tab.keyboard.press("Enter");
      expect(await stateAt(3)).toEqual({ left: 8, turn: "child", bad: [8] });
    },
  );

  test(
    "turns its camera to the table, takes a tap through it, and marks what the tutor highlights",
    slow,
    async () => {
      await open(key());
      const before = (await parts()).get("number-3") as Box;
      expect(await call("camera", { parts: ["number-3", "number-4"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await settled(tab);
      expect((await parts()).get("number-3")?.width).toBeGreaterThan(before.width);
      expect(await (await frame()).locator(".bar button.undo").isVisible()).toBe(false);
      await tapOn("number-3");
      expect(await stateAt(1)).toEqual({ left: 8, turn: "child", bad: [3] });
      await call("clear", {}, 1, 2);
      await settled(tab);
      expect(((await parts()).get("number-3") as Box).width).toBeCloseTo(before.width);
      await call("highlight", { parts: ["turn", "take-2", "log.1"] }, 1, 3);
      const f = await frame();
      await f.locator(".mark.highlight").first().waitFor();
      expect(await f.locator("rect.mark.highlight").count()).toBe(3);
    },
  );

  test(
    "plays on places: covers answered at once, an undo, the showings and the keys",
    slow,
    async () => {
      await open(named("games-6-key.json").scene);
      await call("show_answer", {}, 0, 1);
      await settled(tab);
      expect(await count("rect.mark.answer")).toBe(2);
      expect(await count("rect.mark.leads")).toBe(1);
      await call("clear", {}, 0, 2);
      await tapOn("square-7");
      const covered = { child: [7], other: [1, 3], turn: "child", pair: [] };
      expect(await stateAt(1)).toEqual(covered);
      expect(await status()).toBe("The other covered 1. Your turn.");
      // A square beside a covered one takes nothing.
      await click(tab, (await parts()).get("square-6"));
      await quiet(tab);
      expect(await stateAt(1)).toEqual(covered);
      await undoKeys(tab);
      expect(await stateAt(2)).toEqual({ child: [], other: [3], turn: "child", pair: [] });
      await (await frame()).locator("main.games > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("square 1");
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      expect(await stateAt(3)).toMatchObject({ child: [5], other: [3, 8] });
      await laysHostMoves(on, named("games-places-other-starts.json").scene, ["answer"]);
    },
  );

  test("keeps every part within a phone's panel of 298, twelve cells in a row", slow, async () => {
    for (const file of [
      ...["games-strip-12.json", "games-heap-36.json", "games-heaps-largest.json"],
      ...["games-places-row-partners.json", "games-6-own-ring.json"],
    ]) {
      await open(named(file).scene);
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
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    }
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(key());
    const { light, dark } = await laysSettings(tab, (f) => f.getByText("Взять 2"));
    expect(dark).not.toBe(light);
  });
});
