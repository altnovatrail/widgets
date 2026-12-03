// The bundle of cells in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look
// alone run —, played by touch: each move of a scene vector the kind takes is a tap or a drag on
// the parts the widget reports, and each state the widget then sends is the vector's; a scene is
// played from both places of the canvas's eye, and with its motion run by Playwright's clock.
// Chromium plays every vector; WebKit and Firefox play the sample of sample.ts, whose vectors
// between them draw each thing any vector draws, at a fraction of the time. Every message the
// widget sends is held to the protocol by the test host. The engines are those the environment's
// ENGINES names, all three without it.
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import { type Bundle, bundle } from "../../scripts/bundle.ts";
import { TURN } from "../../scripts/look-gallery.ts";
import {
  type Box,
  conformance,
  engines,
  launch,
  parts as partsOf,
  quiet as quietOn,
  messages as sentBy,
  settled,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import { gridLines } from "./geometry.ts";
import { SAMPLE } from "./sample.ts";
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
  TAB,
  tabsShown,
  type Vec2,
  type Vec3,
} from "./table.ts";

type Tab = import("playwright").Page;
type Part = { id: string; label: string; box: Box; changed: number };
type Message = {
  method?: string;
  id?: number;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
};
type Step = { move: Record<string, Record<string, unknown>>; state?: Json; refused?: string };
type Vector = {
  scene: { sheet: unknown; operations: Record<string, unknown> };
  seed: string;
  start?: unknown;
  sequences: Step[][];
};

const folder = new URL("../../kinds/cells/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .map((file) => ({
    file,
    vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) as Vector,
  }))
  .filter(({ vector }) => vector.start !== undefined);

const named = (file: string) => vectors.find((v) => v.file === file)?.vector as Vector;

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

const centre = (box: Box | undefined) => {
  if (box === undefined) throw new Error("the widget reports no such part");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

async function click(page: Tab, box: Box | undefined): Promise<void> {
  const { x, y } = centre(box);
  await page.mouse.click(x, y);
}

async function drag(page: Tab, from: Box | undefined, to: Box | undefined): Promise<void> {
  const [a, b] = [centre(from), centre(to)];
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.mouse.up();
}

/** A drag through the boxes in turn, each from the one before to its centre. */
async function trace(page: Tab, boxes: readonly (Box | undefined)[]): Promise<void> {
  const [first, ...rest] = boxes.map(centre);
  if (first === undefined) return;
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  for (const next of rest) await page.mouse.move(next.x, next.y, { steps: 8 });
  await page.mouse.up();
}

/**
 * A walk through every cell of a figure that never leaves it: from its first cell, on to a cell
 * beside the last that it has not passed, else back the way it came.
 */
function walk(cells: readonly string[]): string[] {
  const near = (a: string, b: string) =>
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) +
      Math.abs(Number(a.slice(1)) - Number(b.slice(1))) ===
    1;
  const [start] = cells as [string];
  const route = [start];
  const back = [start];
  const passed = new Set(route);
  while (passed.size < cells.length) {
    const here = back[back.length - 1] as string;
    const next = cells.find((cell) => !passed.has(cell) && near(here, cell));
    if (next === undefined) back.pop();
    else {
      passed.add(next);
      back.push(next);
    }
    const now = back[back.length - 1];
    if (now === undefined) throw new Error(`the cells of a figure are not joined: ${cells}`);
    route.push(now);
  }
  return route;
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * The lines whose tabs the widget draws, by its own rule from the boxes of the lines' parts it
 * reports, which stand where each tab stands, drawn or left out: along each edge, the vertical
 * lines' and the horizontal ones'.
 */
function drawnTabs(at: ReadonlyMap<string, Box>): Set<string> {
  const drawn = new Set<string>();
  for (const pattern of [/^v[0-9]+$/, /^h[0-9]+$/]) {
    const lines = [...at.keys()].filter((id) => pattern.test(id));
    const shown = tabsShown(
      lines.map((id) => {
        const { x, y } = centre(at.get(id));
        return [x, y] as Vec2;
      }),
      2 * TAB.radius + TAB.gap,
    );
    lines.forEach((id, i) => {
      if (shown[i]) drawn.add(id);
    });
  }
  return drawn;
}

/**
 * A move of the kind as the learner makes it on the widget: a drawn tab or a cell tapped, the cell
 * of a width's number to count the table out by it, a piece tapped and then its cell, a fold along a
 * line whose tab is left out dragged across the line in the sheet's middle row or column, or a fold
 * of paper dragged across its line there, from the cell beside the line on the side laid over to the
 * cell across it, or a cut dragged from a cell beside its side onto the cell across it, or a figure
 * laid by a drag through each of its cells, and lifted by a tap on one.
 */
async function touch(page: Tab, scene: Vector["scene"], move: Step["move"]): Promise<void> {
  const at = await partsOf(page);
  const [op] = Object.keys(move) as [string];
  const inner = move[op] as Record<string, unknown>;
  const pieces = Object.keys(scene.operations).filter(
    (o) => !["fold", "paint", "paper"].includes(o),
  );
  const rows = [...at.keys()].filter((id) => /^[A-Z]1$/.test(id)).length;
  const cols = [...at.keys()].filter((id) => /^A[0-9]+$/.test(id)).length;
  const cell = (row: number, col: number) => at.get(`${letters[row]}${col + 1}`);
  if (op === "fold") {
    const line = inner.line as string;
    if (drawnTabs(at).has(line)) return click(page, at.get(line));
    // A line whose tab crowded tabs leave out: a drag across it in the middle row or column.
    const k = Number(line.slice(1));
    if (line.startsWith("v")) {
      const row = Math.floor(rows / 2);
      return drag(page, cell(row, k - 1), cell(row, k));
    }
    const col = Math.floor(cols / 2);
    return drag(page, cell(k - 1, col), cell(k, col));
  }
  if (op === "paint") return click(page, at.get(inner.cell as string));
  if (op === "cut") {
    // "v2:B" lies between B2 and B3, "h1:3" between A3 and B3.
    const [line, place] = (inner.side as string).split(":") as [string, string];
    const k = Number(line.slice(1));
    if (line.startsWith("v")) {
      const row = letters.indexOf(place);
      return drag(page, cell(row, k - 1), cell(row, k));
    }
    return drag(page, cell(k - 1, Number(place) - 1), cell(k, Number(place) - 1));
  }
  if (op === "polyomino") {
    const lift = inner.lift as { cell: string } | undefined;
    if (lift !== undefined) return click(page, at.get(lift.cell));
    const { cells } = inner.lay as { cells: string[] };
    return trace(
      page,
      walk(cells).map((name) => at.get(name)),
    );
  }
  if (op === "sieve") {
    // The cell that holds the width's number.
    const { cols, numbers } = scene.sheet as { cols: number; numbers: { first: number } };
    const index = (inner.by as number) - numbers.first;
    return click(page, at.get(`${letters[Math.floor(index / cols)]}${(index % cols) + 1}`));
  }
  if (op === "paper") {
    const punch = inner.punch as { cell: string } | undefined;
    if (punch !== undefined) return click(page, at.get(punch.cell));
    const fold = inner.fold as { line: string; lay: string };
    const k = Number(fold.line.slice(1));
    const [near, far] = fold.lay === "left" || fold.lay === "top" ? [k - 1, k] : [k, k - 1];
    if (fold.line.startsWith("v")) {
      const row = Math.floor(rows / 2);
      return drag(page, cell(row, near), cell(row, far));
    }
    const col = Math.floor(cols / 2);
    return drag(page, cell(near, col), cell(far, col));
  }
  if (pieces.length > 1 || Object.hasOwn(scene.operations, "paint")) await click(page, at.get(op));
  return click(page, at.get(inner.to as string));
}

let built: Bundle;

beforeAll(async () => {
  built = await bundle("cells");
});

// Each engine starts once for its tests, which wait on the widget's messages.
const slow = { timeout: 60_000 };

describe.each(engines())("the bundle of cells in %s", (engine) => {
  let host: TestHost;
  let tab: import("playwright").Page;

  // Every vector in Chromium, the sample in the other engines.
  const played =
    engine === "chromium" ? vectors : vectors.filter(({ file }) => SAMPLE.includes(file));

  beforeAll(async () => {
    host = await launch(engine, built);
    tab = host.tab;
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  afterEach(async () => {
    expect(await conformance(tab, "cells")).toEqual([]);
  });

  const messages = () => sentBy(tab) as Promise<Message[]>;

  const quiet = () => quietOn(tab);

  async function open(scene: unknown, options: Record<string, unknown> = {}): Promise<Message> {
    const ready = (await tab.evaluate(
      (params) => (globalThis as unknown as Page).host.open(params),
      {
        scene,
        mode: "grown_up",
        seed: "0",
        language: "en",
        theme: "light",
        reduced_motion: true,
        ...options,
      },
    )) as Message;
    await quiet();
    return ready;
  }

  const parts = () => partsOf(tab);

  // The switch of the view in the widget's bar, which a scene the canvas draws alone shows.
  const switcher = async () => (await widgetFrame(tab)).locator("button.view");

  // Sends the eye to the other place, with reduced motion at once, and waits for the parts.
  async function other(): Promise<void> {
    const before = (await messages()).length;
    await (await switcher()).click();
    await tab.waitForFunction(
      (n) => (globalThis as unknown as Page).host.messages.length > n,
      before,
    );
    await settled(tab);
    await quiet();
  }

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

  async function stateAt(version: number, made = ""): Promise<Json> {
    await tab
      .waitForFunction(
        (v) =>
          (globalThis as unknown as Page).host.messages.some(
            (m) => m.method === "state" && m.params?.version === v,
          ),
        version,
        { timeout: 15_000 },
      )
      .catch(async (error: unknown) => {
        const last = (await messages()).slice(-4);
        throw new Error(`no state at version ${version} after ${made}: ${JSON.stringify(last)}`, {
          cause: error,
        });
      });
    const sent = await messages();
    return sent.find((m) => m.method === "state" && m.params?.version === version)?.params
      ?.state as Json;
  }

  test("is ready with its parts, a box for each cell", slow, async () => {
    const ready = await open(vectors[0]?.vector.scene);
    expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
    const at = await parts();
    expect(at.get("A1")?.width).toBeGreaterThan(10);
  });

  // A test of its own for each vector, so that the time allowed holds for one vector, not for all
  // of them, whose count grows with every operation.
  for (const { file, vector } of played) {
    test(`plays ${file}'s moves by touch, from both places of the eye, and reports its states`, async () => {
      for (const [sequence, turned] of vector.sequences.flatMap((q) =>
        [false, true].map((p) => [q, p] as const),
      )) {
        await open(vector.scene, { seed: vector.seed });
        expect(await (await switcher()).isVisible(), file).toBe(true);
        if (turned) await other();
        let version = 0;
        for (const step of sequence) {
          if (step.state === undefined) continue;
          await touch(tab, vector.scene, step.move);
          version += 1;
          const state = await stateAt(version, `${file}: ${JSON.stringify(step.move)}`);
          await quiet();
          expect(canonicalKey(state), `${file}: ${JSON.stringify(step.move)}`).toBe(
            canonicalKey(step.state),
          );
        }
      }
    }, 120_000);
  }

  test("animates a fold, its parts moving until it settles", slow, async () => {
    await open(vectors.find((v) => v.file === "fold-4x4-a1.json")?.vector.scene, {
      reduced_motion: false,
    });
    await click(tab, (await parts()).get("v2"));
    expect(await stateAt(1)).toEqual({ marks: { A1: { color: "red" }, A4: { color: "red" } } });
    const sent = await messages();
    expect(sent.some((m) => m.method === "parts" && m.params?.moving === true)).toBe(true);
    await settled(tab);
    expect((await parts()).get("A4")).toBeDefined();
  });

  test("cut short by a new state, reports the new state's parts alone", slow, async () => {
    await open(vectors.find((v) => v.file === "fold-4x4-a1.json")?.vector.scene, {
      reduced_motion: false,
    });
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
      await open(scene, { reduced_motion: false });
      if (turned) await other();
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
    expect(await call("clear")).toMatchObject({ result: { outcome: "done" } });
    await quiet();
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

  test(
    "on a sheet of 26 by 26, from both places, folds by a drawn tab, and along a line whose tab is left out by its button and by a drag",
    slow,
    async () => {
      const scene = {
        sheet: { rows: 26, cols: 26, marks: { A1: { color: "red" } } },
        operations: { fold: { color: "red" } },
      };
      for (const turned of [false, true]) {
        await open(scene);
        if (turned) await other();
        const at = await parts();
        const drawn = drawnTabs(at);
        expect(drawn.has("v13"), `${turned}`).toBe(true);
        expect(drawn.has("v12"), `${turned}`).toBe(false);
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
      }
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
    "lays a figure by taps, carries it by a drag and off the sheet, and turns it by a key, from both places",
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
        // Turned a quarter clockwise about B2 by R, the cursor taken there from A1, tapped last.
        await frame.locator("canvas").focus();
        await tab.keyboard.press("ArrowDown");
        await tab.keyboard.press("ArrowRight");
        await tab.keyboard.press("r");
        expect(await stateAt(5), `${turned}`).toEqual({
          marks: {},
          polyomino: [["B2", "B3", "C1", "C2"]],
        });
        await quiet();
        // F turns it over, which the scene does not allow: said, and nothing played.
        await tab.keyboard.press("f");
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
        expect((await messages()).filter((m) => m.method === "state")).toHaveLength(6);
      }
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(vectors[0]?.vector.scene);
    const frame = await widgetFrame(tab);
    const background = () =>
      frame.evaluate(() => {
        const page = globalThis as unknown as {
          getComputedStyle(element: unknown): { backgroundColor: string };
          document: { body: unknown };
        };
        return page.getComputedStyle(page.document.body).backgroundColor;
      });
    const light = await background();
    await tab.evaluate(() =>
      (globalThis as unknown as Page).host.notify("settings", { theme: "dark", language: "ru" }),
    );
    await frame.getByRole("button", { name: "Отменить" }).waitFor();
    expect(await background()).not.toBe(light);
  });
  // The motion run by Playwright's clock, which fakes the widget's frames and timers too, in a
  // browser of its own, since the clock once installed stays for the page's life. The page's own
  // waits on rAF stop with the clock paused: these tests wait by the clock and by polling.
  describe("with the clock", () => {
    let clocked: TestHost;
    let page: import("playwright").Page;

    beforeAll(async () => {
      clocked = await launch(engine, built);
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
    const poll = { polling: 50, timeout: 15_000 } as const;

    // Opens a scene with its motion, the clock paused once the widget is ready and has its size.
    async function openPaused(scene: unknown, turned = false): Promise<void> {
      await page.clock.resume();
      await page.evaluate((params) => (globalThis as unknown as Page).host.open(params), {
        scene,
        mode: "grown_up",
        seed: "0",
        language: "en",
        theme: "light",
        reduced_motion: false,
      });
      await quietOn(page);
      if (turned) {
        await (await widgetFrame(page)).locator("button.view").click();
        await page.clock.runFor(2000);
        await quietOn(page);
      }
      // A jump of the clock fires a frame once: the frames that follow it run by runFor.
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
      await page.clock.runFor(2000);
      await stood();
    }

    // Waits until the widget's last parts stand still.
    async function stood(): Promise<void> {
      await page.waitForFunction(
        () => {
          const { host } = globalThis as unknown as Page;
          const last = host.messages
            .filter((m) => m.method === "parts" || Array.isArray(m.result?.parts))
            .at(-1);
          return last !== undefined && last.params?.moving !== true;
        },
        undefined,
        poll,
      );
    }

    async function waitState(version: number, made = ""): Promise<Json> {
      await page
        .waitForFunction(
          (v) =>
            (globalThis as unknown as Page).host.messages.some(
              (m) => m.method === "state" && m.params?.version === v,
            ),
          version,
          poll,
        )
        .catch(async (error: unknown) => {
          const last = (await sent()).slice(-3);
          throw new Error(`no state at version ${version} after ${made}: ${JSON.stringify(last)}`, {
            cause: error,
          });
        });
      return (await sent()).find((m) => m.method === "state" && m.params?.version === version)
        ?.params?.state as Json;
    }

    test.each([
      ["on the table", false],
      ["from above", true],
    ])(
      "plays the vectors' moves with their motion, %s",
      async (_, turned) => {
        for (const { file, vector } of played) {
          for (const sequence of vector.sequences) {
            await openPaused(vector.scene, turned);
            let version = 0;
            for (const step of sequence) {
              if (step.state === undefined) continue;
              await touch(page, vector.scene, step.move);
              version += 1;
              const state = await waitState(version, `${file}: ${JSON.stringify(step.move)}`);
              expect(canonicalKey(state), `${file}: ${JSON.stringify(step.move)}`).toBe(
                canonicalKey(step.state),
              );
              await page.clock.runFor(4000);
              await stood();
            }
          }
        }
      },
      480_000,
    );

    test("lays a fold by the prototype's spring: it settles in the spring's time, not before", async () => {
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
    });

    test("moves the eye to the other place in half a second, and reports the parts once it stands", async () => {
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
        poll,
      );
      const after = (await partsOf(page)).get("A1") as Box;
      expect(Math.abs(after.y - before.y)).toBeGreaterThan(5);
    });

    test("folds by a drag past half, and lets a drag short of half spring back", async () => {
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
