// The bundle of cells in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look
// alone run —, played by touch on the parts the widget reports: a fold's motion and its spring,
// the eye's move and turn, the bar, the keys, the tutor's showings and the settings, from both
// places of the canvas's eye and with the motion run by Playwright's clock. The scene vectors
// themselves are played by the files of their shares, `vectors-<n>.engines.test.ts`, as
// play.engines.ts splits them. Every message the widget sends is held to the protocol by the test
// host. The engines are those the environment's ENGINES names, all three without it.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import { TURN } from "../../scripts/look-gallery.ts";
import {
  type Box,
  conformance,
  parts as partsOf,
  quiet as quietOn,
  messages as sentBy,
  settled,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
import { PAGE_WIDTH, type Page, PHONE_WIDTH } from "../../template/host.ts";
import {
  bundleInEngines,
  centre,
  click,
  deal,
  drag,
  laysHostMoves,
  laysSettings,
  type Message,
  mainPress,
  noHintTag,
  oneHintTag,
  POLL,
  stateAt as stateAtOn,
  stood as stoodOn,
  type Tab,
  weightOf,
} from "../play.engines.ts";
import { gridLines } from "./geometry.ts";
import {
  drawnTabs,
  named,
  openMoving as openMovingOn,
  openPaused as openPausedOn,
  other as otherOn,
  type Part,
  shares,
  switcher as switcherOn,
  touch,
  vectors,
} from "./play.engines.ts";
import { advance, folding, type Turn } from "./spring.ts";
import {
  cameraOf,
  eyeOf,
  fitOf,
  flapTransform,
  inset,
  centre as middle,
  PRESETS,
  project,
  sheetBox,
  type Vec2,
  type Vec3,
} from "./table.ts";
import { TARGET } from "./tableEye.ts";

// How long a fold's flap takes to lay over, be pressed and open again, frame by frame at 60 a
// second, in milliseconds.
function foldTime(): number {
  let turn: Turn | undefined = folding();
  let frames = 0;
  while (turn !== undefined) {
    turn = advance(turn, 1 / 60).turn;
    frames += 1;
  }
  return (frames * 1000) / 60;
}

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
});

test("deals the vectors among the shares by weight, the heaviest first to the lightest share", () => {
  const items = [5, 1, 4, 3, 3, 2].map((w, i) => ({ file: `v${i}`, w }));
  const dealt = deal(items, 2, (item) => item.w);
  expect(dealt.map((share) => share.map((item) => item.file))).toEqual([
    ["v0", "v1", "v4"],
    ["v2", "v3", "v5"],
  ]);
  expect(deal(items, 3, (item) => item.w).flat()).toHaveLength(items.length);
  // A move each, and an opening each of its two sequences, from both places.
  const vector = {
    scene: { sheet: {}, operations: {} },
    seed: "0",
    sequences: [
      [
        { move: {}, state: {} },
        { move: {}, refused: "x" },
      ],
      [{ move: {}, state: {} }],
    ],
  };
  expect(weightOf(vector, 2)).toBe(8);
});

// Each engine starts once for its tests, which wait on the widget's messages.
const slow = { timeout: 60_000 };

bundleInEngines("cells", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt } = on;

  const messages = () => sentBy(tab) as Promise<Message[]>;

  const quiet = () => quietOn(tab);

  const openMoving = (scene: unknown, turned = false) => openMovingOn(tab, scene, turned);

  const switcher = () => switcherOn(tab);

  const other = () => otherOn(tab);

  // What the canvas shows, as a sum of its pixels' channels, each weighted by its place.
  const pixels = async () =>
    (await widgetFrame(tab)).evaluate(() => {
      type Canvas = {
        width: number;
        height: number;
        getContext(kind: "2d"): {
          getImageData(x: number, y: number, w: number, h: number): { data: ArrayLike<number> };
        };
      };
      const page = globalThis as unknown as {
        document: { querySelector(s: string): Canvas; activeElement: { blur?(): void } | null };
      };
      page.document.activeElement?.blur?.();
      const canvas = page.document.querySelector("canvas");
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let sum = 0;
      for (let i = 0; i < data.length; i++)
        sum = (sum + (data[i] as number) * ((i % 9973) + 1)) % 1e15;
      return sum;
    });

  test("is ready with its parts, a box for each cell", slow, async () => {
    const ready = await open(vectors[0]?.vector.scene);
    expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
    const at = await parts();
    expect(at.get("A1")?.width).toBeGreaterThan(10);
  });

  test("animates a fold, its parts moving until it settles", slow, async () => {
    await openMoving(named("fold-4x4-a1.json").scene);
    await click(tab, (await parts()).get("v2"));
    expect(await stateAt(1)).toEqual({ marks: { A1: { color: "red" }, A4: { color: "red" } } });
    const sent = await messages();
    expect(sent.some((m) => m.method === "parts" && m.params?.moving === true)).toBe(true);
    await settled(tab);
    expect((await parts()).get("A4")).toBeDefined();
  });

  test("cut short by a new state, reports the new state's parts alone", slow, async () => {
    await openMoving(named("fold-4x4-a1.json").scene);
    const look = (m: Message | undefined) =>
      ((m?.params?.parts ?? m?.result?.parts) as Part[] | undefined)?.find((p) => p.id === "A4")
        ?.label;
    const first = look(
      [...(await messages())]
        .reverse()
        .find(
          (m) =>
            (m.method === "parts" && m.params?.version === 0 && m.params?.moving !== true) ||
            (m.result?.version === 0 && Array.isArray(m.result.parts)),
        ),
    );
    await click(tab, (await parts()).get("v2"));
    // The learner's undo while the fold still turns, sent at once, with no wait for the button.
    const frame = await widgetFrame(tab);
    await frame.getByRole("button", { name: "Undo" }).dispatchEvent("click");
    await stateAt(2);
    await settled(tab);
    const later = (await messages()).filter(
      (m) => m.method === "parts" && m.params?.version === 2 && m.params?.moving !== true,
    );
    expect(later.length).toBeGreaterThan(0);
    expect(first).toBeDefined();
    for (const m of later) expect(look(m)).toBe(first);
  });

  test.each([
    ["on the table", false],
    ["from above", true],
  ])(
    "takes the learner's undo from its bar, and turns its camera to a part and back, %s",
    slow,
    async (_, turned) => {
      await open(named("fold-4x4-a1.json").scene);
      if (turned) await other();
      await click(tab, (await parts()).get("h1"));
      await stateAt(1);
      const frame = await widgetFrame(tab);
      await frame.getByRole("button", { name: "Undo" }).click();
      expect(await stateAt(2)).toEqual({ marks: { A1: { color: "red" } } });
      const before = (await parts()).get("A1") as Box;
      const call = (handle: string, args: Record<string, unknown>, batch: number) =>
        tab.evaluate((params) => (globalThis as unknown as Page).host.request("call", params), {
          handle,
          arguments: args,
          version: 2,
          batch,
        });
      expect(await call("camera", { parts: ["A1"] }, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      await settled(tab);
      expect(((await parts()).get("A1") as Box).width).toBeGreaterThan(before.width);
      expect(await call("clear", {}, 1)).toMatchObject({ result: { outcome: "done" } });
      await settled(tab);
      expect(((await parts()).get("A1") as Box).width).toBeCloseTo(before.width);
    },
  );

  test.each([
    ["on the table", false],
    ["from above", true],
  ])(
    "leaves no part of a fold behind once it settles, on a fold over a hole, %s",
    slow,
    async (_, turned) => {
      const { scene } = named("empty-fold.json");
      await openMoving(scene, turned);
      await click(tab, (await parts()).get("v1"));
      const state = await stateAt(1);
      await settled(tab);
      await tab.mouse.move(0, 0);
      await quiet();
      const folded = await pixels();
      await open(scene, { resume: { state, version: 1 } });
      if (turned) await other();
      expect(await pixels()).toBe(folded);
    },
  );

  // Turns the eye by a drag begun off the sheet, as the screenshots turn it; waits for the parts
  // it moved.
  async function turnByDrag(): Promise<void> {
    const before = (await messages()).length;
    const canvas = (await (await widgetFrame(tab)).locator("canvas").boundingBox()) as Box;
    const [x, y] = TURN.from(canvas);
    await tab.mouse.move(x, y);
    await tab.mouse.down();
    await tab.mouse.move(x + TURN.by[0], y + TURN.by[1], { steps: 8 });
    await tab.mouse.up();
    await tab.waitForFunction(
      (n) => (globalThis as unknown as Page).host.messages.length > n,
      before,
    );
    await settled(tab);
    await quiet();
  }

  test.each([
    "fold-4x4-a1.json",
    "path-maze.json",
    "cut-cases.json",
    "polyomino-grid-56-d3-4.json",
  ])(
    "turns its camera by a drag off the sheet, and plays %s's moves by touch as before",
    slow,
    async (file) => {
      const vector = named(file);
      await open(vector.scene, { seed: vector.seed });
      const before = (await parts()).get("A1") as Box;
      const frame = await widgetFrame(tab);
      const place = await frame.locator("canvas").getAttribute("data-view");
      await turnByDrag();
      expect(await frame.locator("canvas").getAttribute("data-view")).toBe("turned");
      // Turned, the switch names the place it brings the eye back to.
      expect(await (await switcher()).textContent()).toBe(
        place === "table" ? "View on the table" : "View from above",
      );
      expect((await parts()).get("A1")).not.toEqual(before);
      let version = 0;
      for (const step of vector.sequences[0] ?? []) {
        if (step.state === undefined) continue;
        await touch(tab, vector.scene, step.move);
        version += 1;
        const state = await stateAt(version, `${file}: ${JSON.stringify(step.move)}`);
        await quiet();
        expect(canonicalKey(state), `${file}: ${JSON.stringify(step.move)}`).toBe(
          canonicalKey(step.state),
        );
      }
      expect(await frame.locator("canvas").getAttribute("data-view")).toBe("turned");
      // The switch brings the eye back to its place.
      await other();
      expect(await frame.locator("canvas").getAttribute("data-view")).toBe(place);
    },
  );

  test(
    "with its camera turned, a drag across a line folds and a drag from the path's end draws it",
    slow,
    async () => {
      await open(named("fold-4x4-a1.json").scene);
      await turnByDrag();
      let at = await parts();
      await drag(tab, at.get("A1"), at.get("A2"));
      expect(await stateAt(1)).toEqual({ marks: { A1: { color: "red" }, A2: { color: "red" } } });
      await open(named("path-maze.json").scene);
      await turnByDrag();
      at = await parts();
      await drag(tab, at.get("path"), at.get("B1"));
      expect(await stateAt(1)).toEqual({ marks: {}, path: ["A1", "B1"] });
    },
  );

  // The mean brightness, 0 to 255, of what the canvas shows over its stage, over a square of five
  // pixels round each point, given in the canvas's CSS pixels.
  const brightness = async (points: readonly Vec2[]) =>
    (await widgetFrame(tab)).evaluate((at) => {
      type Canvas = {
        width: number;
        getBoundingClientRect(): { width: number };
        getContext(kind: "2d"): {
          getImageData(x: number, y: number, w: number, h: number): { data: ArrayLike<number> };
        };
      };
      const page = globalThis as unknown as {
        document: { querySelector(s: string): Canvas; body: unknown };
        getComputedStyle(element: unknown): { backgroundColor: string };
      };
      const canvas = page.document.querySelector("canvas");
      const stage = (page.getComputedStyle(page.document.body).backgroundColor.match(/\d+/g) ?? [])
        .slice(0, 3)
        .map(Number);
      const k = canvas.width / canvas.getBoundingClientRect().width;
      const weights = [0.2126, 0.7152, 0.0722];
      return at.map(([x, y]) => {
        const { data } = canvas
          .getContext("2d")
          .getImageData(Math.round(x * k) - 2, Math.round(y * k) - 2, 5, 5);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) {
          const alpha = (data[i + 3] ?? 0) / 255;
          weights.forEach((w, c) => {
            sum += w * ((data[i + c] ?? 0) * alpha + (stage[c] ?? 0) * (1 - alpha));
          });
        }
        return sum / (data.length / 4);
      });
    }, points);

  // Whether a point lies inside a convex shape.
  const inside = ([x, y]: Vec2, shape: readonly Vec2[]) => {
    const sides = shape.map(([ax, ay], n) => {
      const [bx, by] = shape[(n + 1) % shape.length] as Vec2;
      return Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    });
    return sides.every((s) => s >= 0) || sides.every((s) => s <= 0);
  };

  // How much brighter the flap is than the paper it shades and than the table it left, at least. On
  // the dark stage, as in the prototype, the table sets the flap apart, and it keeps near the
  // shaded paper's tone; on the light one both have to.
  test.each([
    ["light", 30, 15],
    ["dark", -10, 120],
  ] as const)(
    "sets a flap held up by a drag apart from the paper it shades and the table it left, in the %s theme",
    slow,
    async (theme, overShade, overTable) => {
      await open(named("fold-4x4-a1.json").scene, { theme });
      const r = (await (await widgetFrame(tab)).locator("canvas").boundingBox()) as Box;
      const eye = eyeOf(4, 4, PRESETS.table);
      const camera = cameraOf(
        eye,
        fitOf(eye, sheetBox(4, 4), r.width, r.height),
        r.width,
        r.height,
      );
      const on = (p: Vec3) => project(camera, p);
      const v1 = gridLines(4, 4).find((l) => l.name === "v1");
      if (v1 === undefined) throw new Error("no line v1");
      // Column 1 held a third of the way over v1, by a drag from A1's middle along row A.
      const phi = Math.PI / 3;
      const turned = flapTransform(4, 4, v1, "a", phi);
      const page = ([x, y]: Vec2) => [r.x + x, r.y + y] as const;
      await tab.mouse.move(...page(on([-1.5, 1.5, 0])));
      await tab.mouse.down();
      await tab.mouse.move(...page(on([-1.5 + phi / Math.PI, 1.5, 0])), { steps: 8 });
      // C1 on the flap; C2 under it, shaded; the table near D1's far corner, which column 1 left.
      const flap = on(turned(middle(4, 4, 8)));
      const shaded = on(middle(4, 4, 9));
      const table = on([-1.85, -1.6, 0]);
      const quads = [0, 4, 8, 12].map((i) => inset(4, 4, i, 0).map(turned).map(on));
      expect(quads.some((q) => inside(flap, q))).toBe(true);
      for (const p of [shaded, table]) expect(quads.some((q) => inside(p, q))).toBe(false);
      const [f, s, t] = (await brightness([flap, shaded, table])) as [number, number, number];
      await tab.mouse.up();
      expect(f - s, `the flap ${f} over the paper it shades ${s}`).toBeGreaterThan(overShade);
      expect(f - t, `the flap ${f} over the table it left ${t}`).toBeGreaterThan(overTable);
    },
  );

  test(
    "switches the view by its button, the eye first where the sheet's size puts it",
    slow,
    async () => {
      await open(named("fold-4x4-a1.json").scene);
      const view = await switcher();
      expect(await view.textContent()).toBe("View from above");
      const before = (await parts()).get("A1") as Box;
      const sized = (await messages()).filter((m) => m.method === "size").length;
      await other();
      expect(await view.textContent()).toBe("View on the table");
      const after = (await parts()).get("A1") as Box;
      expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeGreaterThan(5);
      // A square cell seen straight down.
      expect(after.width).toBeCloseTo(after.height, 0);
      expect((await messages()).filter((m) => m.method === "size")).toHaveLength(sized);
      await open(named("limit.json").scene);
      expect(await (await switcher()).textContent()).toBe("View on the table");
    },
  );

  // Where the canvas says the eye stands.
  const view = async () => (await widgetFrame(tab)).locator("canvas").getAttribute("data-view");

  // Opens the sheet of 4 a side in an iframe as wide as given; where the eye first stands.
  const at = async (width: number) => {
    await tab.evaluate(
      ({ params, width }) => (globalThis as unknown as Page).host.open(params, { width }),
      {
        params: {
          scene: named("fold-4x4-a1.json").scene,
          mode: "grown_up",
          seed: "0",
          language: "en",
          theme: "light",
          reduced_motion: true,
        },
        width,
      },
    );
    await quiet();
    return view();
  };

  test(
    "stands the eye first above a small sheet at a phone's width, where the table lays its cells under a finger's size",
    slow,
    async () => {
      expect(await at(PHONE_WIDTH)).toBe("above");
      expect(await (await switcher()).textContent()).toBe("View on the table");
      const cell = ((await parts()).get("A1") as Box).width;
      expect(cell).toBeGreaterThanOrEqual(TARGET);
      expect(await at(PAGE_WIDTH)).toBe("table");
    },
  );

  test(
    "stands the eye again at each width the host lays after the document loads, until the learner touches the widget",
    slow,
    async () => {
      // The host lays the iframe at another width, and the widget asks the height it then wants.
      const widen = async (width: number) => {
        const before = (await messages()).length;
        await tab.evaluate((width) => {
          const { host } = globalThis as unknown as {
            host: { width: number; frame: { style: { width: string } } };
          };
          host.width = width;
          host.frame.style.width = `${width}px`;
        }, width);
        await tab.waitForFunction(
          ({ before, width }) =>
            (globalThis as unknown as Page).host.messages
              .slice(before)
              .some(
                (m) =>
                  (m as { params?: { size?: { width?: number } } }).params?.size?.width === width,
              ),
          { before, width },
          POLL,
        );
        await quiet();
        return view();
      };
      expect(await at(PHONE_WIDTH)).toBe("above");
      expect(await widen(PAGE_WIDTH)).toBe("table");
      expect(await (await switcher()).textContent()).toBe("View from above");
      const table = ((await parts()).get("A1") as Box).width;
      expect(await widen(PHONE_WIDTH)).toBe("above");
      expect(((await parts()).get("A1") as Box).width).toBeGreaterThanOrEqual(TARGET);
      // A tap on the table off the sheet asks nothing, but the learner has seen the sheet so.
      const canvas = (await (await widgetFrame(tab)).locator("canvas").boundingBox()) as Box;
      await tab.mouse.click(canvas.x + 4, canvas.y + 4);
      expect(await widen(PAGE_WIDTH)).toBe("above");
      expect(((await parts()).get("A1") as Box).width).toBeGreaterThan(table);
      // As a key does, and the switch, whose place no width undoes either.
      expect(await at(PHONE_WIDTH)).toBe("above");
      await (await widgetFrame(tab)).locator("canvas").press("Shift");
      expect(await widen(PAGE_WIDTH)).toBe("above");
      await other();
      expect(await widen(PHONE_WIDTH)).toBe("table");
    },
  );

  test("lays the tutor's showings on the canvas and clears them", slow, async () => {
    await open(named("fold-4x4-a1.json").scene);
    const blank = await pixels();
    const call = (handle: string, args: Record<string, unknown> = {}) =>
      tab.evaluate((params) => (globalThis as unknown as Page).host.request("call", params), {
        handle,
        arguments: args,
        version: 0,
        batch: 1,
      });
    for (const handle of ["show_names", "show_best_path", "show_outcomes", "show_distance"]) {
      expect(await call(handle), handle).toMatchObject({ result: { outcome: "done" } });
    }
    expect(await call("highlight", { parts: ["B2"] })).toMatchObject({
      result: { outcome: "done" },
    });
    await quiet();
    const frame = await widgetFrame(tab);
    expect(await frame.locator(".solver").textContent()).toBe("Moves to the goal: 4");
    expect(await pixels()).not.toBe(blank);
    await oneHintTag(tab);
    expect(await call("clear")).toMatchObject({ result: { outcome: "done" } });
    await quiet();
    await noHintTag(tab);
    expect(await frame.locator(".solver").isHidden()).toBe(true);
    expect(await pixels()).toBe(blank);
  });

  test(
    "takes a fold by the keyboard on a tab's button, and a cell's paint by the arrows",
    slow,
    async () => {
      await open(named("limit.json").scene);
      await (await widgetFrame(tab)).locator("canvas").focus();
      await tab.keyboard.press("ArrowRight");
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ marks: { A2: { color: "red" } } });
      await open(named("fold-4x4-a1.json").scene);
      const button = (await widgetFrame(tab)).getByRole("button", {
        name: "Fold line between columns 2 and 3",
      });
      await button.focus();
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ marks: { A1: { color: "red" }, A4: { color: "red" } } });
      // Space folds too, and once.
      await (await widgetFrame(tab))
        .getByRole("button", { name: "Fold line between rows A and B" })
        .focus();
      await tab.keyboard.press(" ");
      await stateAt(2);
      await quiet();
      expect((await messages()).filter((m) => m.method === "state")).toHaveLength(2);
    },
  );

  test(
    "cuts a side by a tap near it and by Shift and an arrow, from both places, and says how where a tap names no side",
    slow,
    async () => {
      const scene = { sheet: { rows: 3, cols: 3 }, operations: { cut: {} } };
      for (const turned of [false, true]) {
        await open(scene);
        if (turned) await other();
        const b2 = (await parts()).get("B2") as Box;
        // Near B2's right side, a fifth of the cell in from it.
        await tab.mouse.click(b2.x + b2.width * 0.8, b2.y + b2.height / 2);
        expect(await stateAt(1), `${turned}`).toEqual({ marks: {}, cut: ["v2:B"] });
        await quiet();
        const frame = await widgetFrame(tab);
        await tab.mouse.click(b2.x + b2.width / 2, b2.y + b2.height / 2);
        expect(await frame.locator(".status").textContent()).toMatch(/^To cut a side/);
        await frame.locator("canvas").focus();
        // The cursor stands on the cell tapped last: Shift and down cut B2's bottom side.
        await tab.keyboard.press("Shift+ArrowDown");
        expect(await stateAt(2), `${turned}`).toEqual({ marks: {}, cut: ["v2:B", "h2:2"] });
        expect(await frame.locator(".status").textContent()).toBe("B2, cut: right, below");
        await quiet();
      }
    },
  );

  test.each([
    ["the first place", false],
    ["the other place", true],
  ])(
    "on a sheet of 26 by 26, from %s, folds by a drawn tab, and along a line whose tab is left out by its button and by a drag",
    slow,
    async (_, turned) => {
      const scene = {
        sheet: { rows: 26, cols: 26, marks: { A1: { color: "red" } } },
        operations: { fold: { color: "red" } },
      };
      await open(scene);
      if (turned) await other();
      const at = await parts();
      const drawn = drawnTabs(at);
      expect(drawn.has("v13")).toBe(true);
      expect(drawn.has("v12")).toBe(false);
      await click(tab, at.get("v13"));
      expect(await stateAt(1)).toEqual({
        marks: { A1: { color: "red" }, A26: { color: "red" } },
      });
      await quiet();
      const button = (await widgetFrame(tab)).getByRole("button", {
        name: "Fold line between columns 12 and 13",
      });
      await button.focus();
      await tab.keyboard.press("Enter");
      expect(await stateAt(2)).toEqual({
        marks: { A1: { color: "red" }, A24: { color: "red" }, A26: { color: "red" } },
      });
      await open(scene);
      if (turned) await other();
      const fresh = await parts();
      await drag(tab, fresh.get("M12"), fresh.get("M13"));
      expect(await stateAt(1)).toEqual({
        marks: { A1: { color: "red" }, A24: { color: "red" } },
      });
      await quiet();
    },
  );

  test(
    "draws a path by a drag from its end, from both places, and drawn back takes back the drag's own step",
    slow,
    async () => {
      const scene = named("route-par-56-d3-3.json").scene;
      for (const turned of [false, true]) {
        await open(scene);
        if (turned) await other();
        const at = await parts();
        const [a1, a3, b3] = [centre(at.get("A1")), centre(at.get("A3")), centre(at.get("B3"))];
        await tab.mouse.move(a1.x, a1.y);
        await tab.mouse.down();
        await tab.mouse.move(a3.x, a3.y, { steps: 8 });
        await tab.mouse.move(b3.x, b3.y, { steps: 8 });
        await tab.mouse.move(a3.x, a3.y, { steps: 8 });
        await tab.mouse.up();
        // A2, A3 and B3 drawn, then B3 taken back by the shell's undo.
        expect(await stateAt(4), `${turned}`).toEqual({ marks: {}, path: ["A1", "A2", "A3"] });
        await quiet();
        expect((await messages()).filter((m) => m.method === "state")).toHaveLength(4);
      }
    },
  );

  test(
    "lays a figure by taps, carries it by a drag and off the sheet, and turns it by a key in either layout, from both places",
    slow,
    async () => {
      // An S of four cells, turned but never turned over.
      const scene = {
        sheet: { rows: 3, cols: 3 },
        operations: { polyomino: { shapes: [["A1", "B1", "B2", "C2"]], flip: false } },
      };
      for (const turned of [false, true]) {
        await open(scene);
        if (turned) await other();
        const at = await parts();
        const frame = await widgetFrame(tab);
        await click(tab, at.get("A1"));
        expect(await frame.locator(".status").textContent()).toMatch(/^Tap the figure's other/);
        for (const cell of ["B1", "B2", "C2", "A1"]) await click(tab, at.get(cell));
        expect(await stateAt(1), `${turned}`).toEqual({
          marks: {},
          polyomino: [["A1", "B1", "B2", "C2"]],
        });
        await quiet();
        // Carried from B1 to B2: lifted, then laid a column to the right.
        await drag(tab, at.get("B1"), at.get("B2"));
        expect(await stateAt(3), `${turned}`).toEqual({
          marks: {},
          polyomino: [["A2", "B2", "B3", "C3"]],
        });
        await quiet();
        // From the other place the keys come as under a Russian layout, which no engine here
        // types in: the Cyrillic letter of the key and the key's place.
        const letter = async (latin: string, cyrillic: string, ctrlKey = false) => {
          if (!turned) return tab.keyboard.press(ctrlKey ? `Control+${latin}` : latin);
          const code = `Key${latin.toUpperCase()}`;
          await frame.locator("canvas").dispatchEvent("keydown", { key: cyrillic, code, ctrlKey });
        };
        // Turned a quarter clockwise about B2 by R, the cursor taken there from A1, tapped last.
        await frame.locator("canvas").focus();
        await tab.keyboard.press("ArrowDown");
        await tab.keyboard.press("ArrowRight");
        await letter("r", "к");
        expect(await stateAt(5), `${turned}`).toEqual({
          marks: {},
          polyomino: [["B2", "B3", "C1", "C2"]],
        });
        await quiet();
        // F turns it over, which the scene does not allow: said, and nothing played.
        await letter("f", "а");
        expect(await frame.locator(".status").textContent()).toBe(
          "Those cells make no figure of the shapes here.",
        );
        // Carried off the sheet, past its left edge and still on the canvas, it is lifted.
        const { x, y } = centre(at.get("B2"));
        const a1 = at.get("A1") as Box;
        await tab.mouse.move(x, y);
        await tab.mouse.down();
        await tab.mouse.move(a1.x - a1.width * 0.8, y, { steps: 8 });
        await tab.mouse.up();
        expect(await stateAt(6), `${turned}`).toEqual({ marks: {}, polyomino: [] });
        await quiet();
        // Ctrl and Z undoes the lift.
        await letter("z", "я", true);
        expect(await stateAt(7), `${turned}`).toEqual({
          marks: {},
          polyomino: [["B2", "B3", "C1", "C2"]],
        });
        await quiet();
        expect((await messages()).filter((m) => m.method === "state")).toHaveLength(7);
      }
    },
  );

  test("lays a figure by Shift and Enter beside paint, which Enter makes", slow, async () => {
    await open({
      sheet: { rows: 2, cols: 3 },
      operations: { paint: { color: "red" }, polyomino: { shapes: [["A1", "A2"]] } },
    });
    const frame = await widgetFrame(tab);
    const canvas = frame.locator("canvas");
    expect(await canvas.getAttribute("aria-label")).toContain(
      "Shift and Enter on free cells draw a figure",
    );
    await canvas.focus();
    // Held down, the key repeats, which lays nothing.
    await tab.keyboard.down("Shift");
    await tab.keyboard.down("Enter");
    await tab.keyboard.down("Enter");
    await tab.keyboard.up("Enter");
    await tab.keyboard.up("Shift");
    expect(await frame.locator(".status").textContent()).toMatch(/^Press Shift and Enter on the/);
    await tab.keyboard.press("ArrowRight");
    await tab.keyboard.press("Shift+Enter");
    await tab.keyboard.press("Shift+Enter");
    expect(await stateAt(1)).toEqual({ marks: {}, polyomino: [["A1", "A2"]] });
    await tab.keyboard.press("ArrowRight");
    await tab.keyboard.press("Enter");
    expect(await stateAt(2)).toEqual({
      marks: { A3: { color: "red" } },
      polyomino: [["A1", "A2"]],
    });
    await quiet();
    expect((await messages()).filter((m) => m.method === "state")).toHaveLength(2);
  });

  mainPress(on, {
    panel: "canvas",
    scene: { sheet: { rows: 2, cols: 3 }, operations: { paint: { color: "red" } } },
    part: "A2",
    mark: null,
    ends: ["pointercancel"],
  });

  test(
    "draws a rectangle by a drag, by two taps and by the keys, from both places, and on a trap says to draw it again",
    slow,
    async () => {
      const scene = named("rectangle-grid-56-d5-1.json").scene;
      const rectangle = (from: string, to: string) => ({ marks: {}, rectangle: { from, to } });
      for (const turned of [false, true]) {
        await open(scene);
        if (turned) await other();
        const at = await parts();
        const frame = await widgetFrame(tab);
        await drag(tab, at.get("C6"), at.get("A1"));
        expect(await stateAt(1), `${turned}`).toEqual(rectangle("A1", "C6"));
        await quiet();
        await click(tab, at.get("F6"));
        expect(await frame.locator(".status").textContent()).toMatch(/^Tap the opposite corner/);
        // The words lie in the room the bar keeps for them: the opposite corner is where it was.
        await quiet();
        await click(tab, at.get("D4"));
        expect(await stateAt(2), `${turned}`).toEqual(rectangle("D4", "F6"));
        await quiet();
        // From D4, the cell tapped last: Enter there, the arrows up and left to A1, Enter again.
        await frame.locator("canvas").focus();
        await tab.keyboard.press("Enter");
        for (const key of ["ArrowUp", "ArrowUp", "ArrowUp", "ArrowLeft", "ArrowLeft", "ArrowLeft"])
          await tab.keyboard.press(key);
        await tab.keyboard.press("Enter");
        expect(await stateAt(3), `${turned}`).toEqual(rectangle("A1", "D4"));
        await quiet();
        expect(await on.call("show_distance", {}, 3, 1), `${turned}`).toMatchObject({
          result: { outcome: "done" },
        });
        await quiet();
        expect(await frame.locator(".solver").textContent()).toBe(
          "This rectangle does not meet the goal: draw it again.",
        );
        expect((await messages()).filter((m) => m.method === "state")).toHaveLength(3);
      }
    },
  );

  // Opens a scene in Russian, whose words run longest, in an iframe as wide as given.
  const openAt = async (scene: unknown, width: number) => {
    await tab.evaluate(
      ({ params, width }) => (globalThis as unknown as Page).host.open(params, { width }),
      {
        params: {
          scene,
          mode: "grown_up",
          seed: "0",
          language: "ru",
          theme: "light",
          reduced_motion: true,
        },
        width,
      },
    );
    await quiet();
  };

  // The iframe's height and where a cell lies, as the host lays them.
  const laid = async (cell: string) => ({
    height: ((await tab.locator("#widget iframe").boundingBox()) as Box).height,
    cell: (await parts()).get(cell) as Box,
  });

  test(
    "keeps room for its longest words at a phone's width, so a figure's taps and a rectangle's corners land where the first tap found them",
    slow,
    async () => {
      for (const [name, first, next, state] of [
        [
          "rectangle-grid-56-d5-1.json",
          "F6",
          ["D4"],
          { marks: {}, rectangle: { from: "D4", to: "F6" } },
        ],
        [
          "polyomino-grid-56-d3-4.json",
          "A1",
          ["A2", "B1", "B1"],
          { marks: {}, polyomino: [["A1", "A2", "B1"]] },
        ],
      ] as const) {
        await openAt(named(name).scene, PHONE_WIDTH);
        const before = await laid(next[0]);
        const at = await parts();
        await click(tab, at.get(first));
        await quiet();
        const status = await (await widgetFrame(tab)).locator(".status").textContent();
        expect(status, name).toMatch(/^Нажми/);
        expect(await laid(next[0]), name).toEqual(before);
        // The taps after the first go where the first found the sheet.
        for (const cell of next) await click(tab, at.get(cell));
        expect(await stateAt(1), name).toEqual(state);
      }
    },
  );

  test(
    "says on a sheet with no operation that it is only to look at, and says it again at a tap",
    slow,
    async () => {
      await openAt(named("beside-grid-56-d2-3.json").scene, PHONE_WIDTH);
      const frame = await widgetFrame(tab);
      const still = "Этот лист — только чтобы смотреть: считать будешь ты.";
      expect(await frame.locator(".status").textContent()).toBe(still);
      const before = await laid("B2");
      await frame.locator("canvas").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await frame.locator(".status").textContent()).toMatch(/^A2/);
      await click(tab, before.cell);
      await quiet();
      expect(await frame.locator(".status").textContent()).toBe(still);
      expect(await laid("B2")).toEqual(before);
      expect((await messages()).filter((m) => m.method === "state")).toHaveLength(0);
    },
  );

  test(
    "hides its undo and reset where the moves are the host's, and moves no part",
    slow,
    async () => {
      await laysHostMoves(on, named("fold-4x4-a1.json").scene);
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(vectors[0]?.vector.scene);
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.getByRole("button", { name: "Отменить" }),
    );
    expect(dark).not.toBe(light);
  });
  // The motion run by Playwright's clock, which fakes the widget's frames and timers too, in a
  // browser of its own, since the clock once installed stays for the page's life. The page's own
  // waits on rAF stop with the clock paused: these tests wait by the clock and by polling.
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
      expect(await conformance(page, "cells")).toEqual([]);
    });

    const sent = () => sentBy(page) as Promise<Message[]>;
    const lastParts = async () =>
      (await sent()).filter((m) => m.method === "parts" || Array.isArray(m.result?.parts)).at(-1);
    const openPaused = (scene: unknown) => openPausedOn(page, scene);
    const stood = () => stoodOn(page);
    const waitState = (version: number) => stateAtOn(page, version, "", POLL);

    test(
      "lays a fold by the prototype's spring: it settles in the spring's time, not before",
      slow,
      async () => {
        await openPaused(named("fold-4x4-a1.json").scene);
        const at = await partsOf(page);
        const v2 = at.get("v2") as Box;
        await page.mouse.click(v2.x + v2.width / 2, v2.y + v2.height / 2);
        await waitState(1);
        expect((await lastParts())?.params?.moving).toBe(true);
        const time = foldTime();
        await page.clock.runFor(Math.round(time - 150));
        expect((await lastParts())?.params?.moving).toBe(true);
        await page.clock.runFor(400);
        await stood();
      },
    );

    test(
      "moves the eye to the other place in half a second, and reports the parts once it stands",
      slow,
      async () => {
        await openPaused(named("fold-4x4-a1.json").scene);
        const before = (await partsOf(page)).get("A1") as Box;
        const count = (await sent()).length;
        await (await widgetFrame(page)).locator("button.view").click();
        await page.clock.runFor(400);
        expect((await sent()).length).toBe(count);
        await page.clock.runFor(1500);
        await page.waitForFunction(
          (n) => (globalThis as unknown as Page).host.messages.length > n,
          count,
          POLL,
        );
        const after = (await partsOf(page)).get("A1") as Box;
        expect(Math.abs(after.y - before.y)).toBeGreaterThan(5);
      },
    );

    test("folds by a drag past half, and lets a drag short of half spring back", slow, async () => {
      await openPaused(named("fold-4x4-a1.json").scene);
      const at = await partsOf(page);
      const a1 = at.get("A1") as Box;
      const a2 = at.get("A2") as Box;
      const from = { x: a1.x + a1.width / 2, y: a1.y + a1.height / 2 };
      // Short of half: from A1's middle most of the way to the line v1.
      const short = { x: a1.x + a1.width * 0.9, y: a1.y + a1.height / 2 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(short.x, short.y, { steps: 8 });
      await page.mouse.up();
      await page.clock.runFor(3000);
      expect((await sent()).some((m) => m.method === "state")).toBe(false);
      // Past half: from A1's middle across v1 nearly to A2's far side, laying column 1 over column 2.
      const far = { x: a2.x + a2.width * 0.9, y: a2.y + a2.height / 2 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(far.x, far.y, { steps: 8 });
      await page.mouse.up();
      expect(await waitState(1)).toEqual({ marks: { A1: { color: "red" }, A2: { color: "red" } } });
      await page.clock.runFor(4000);
    });
  });
});
