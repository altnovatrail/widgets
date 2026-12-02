// The bundle of cells in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look
// alone run —, played by touch: each move of every scene vector the kind takes is a tap or a drag
// on the parts the widget reports, and each state the widget then sends is the vector's; a scene
// the canvas draws is played from both places of its eye, and with its motion run by Playwright's
// clock. Every message the widget sends is held to the protocol by the test host. The engines are
// those the environment's ENGINES names, all three without it.
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import { type Bundle, bundle } from "../../scripts/bundle.ts";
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

type Part = { id: string; label: string; box: Box; changed: number };
type Message = {
  method?: string;
  id?: number;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
};
type Step = { move: Record<string, Record<string, unknown>>; state?: Json; refused?: string };
type Vector = {
  scene: { operations: Record<string, unknown> };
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

// The scenes the canvas draws: a sheet that folds and is painted, with no number on it and no goal
// of symmetry.
const canvasFiles = new Set([
  "empty-fold.json",
  "fold-2x6-hole.json",
  "fold-4x4-a1.json",
  "hole.json",
  "limit.json",
  "unreachable.json",
]);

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

let built: Bundle;

beforeAll(async () => {
  built = await bundle("cells");
});

// Each engine starts once for its tests, which wait on the widget's messages.
const slow = { timeout: 60_000 };

describe.each(engines())("the bundle of cells in %s", (engine) => {
  let host: TestHost;
  let tab: import("playwright").Page;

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

  const centre = (box: Box | undefined) => {
    if (box === undefined) throw new Error("the widget reports no such part");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  async function click(box: Box | undefined): Promise<void> {
    const { x, y } = centre(box);
    await tab.mouse.click(x, y);
  }

  async function drag(from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
    await tab.mouse.move(from.x, from.y);
    await tab.mouse.down();
    await tab.mouse.move(to.x, to.y, { steps: 8 });
    await tab.mouse.up();
  }

  // A move of the kind as the learner makes it on the widget.
  async function touch(scene: Vector["scene"], move: Step["move"]): Promise<void> {
    const at = await parts();
    const [op] = Object.keys(move) as [string];
    const inner = move[op] as Record<string, unknown>;
    const pieces = Object.keys(scene.operations).filter(
      (o) => !["fold", "paint", "paper"].includes(o),
    );
    if (op === "fold") return click(at.get(inner.line as string));
    if (op === "paint") return click(at.get(inner.cell as string));
    if (op === "paper") {
      const punch = inner.punch as { cell: string } | undefined;
      if (punch !== undefined) return click(at.get(punch.cell));
      const fold = inner.fold as { line: string; lay: string };
      const a1 = at.get("A1") as Box;
      const size = a1.width;
      const k = Number(fold.line.slice(1));
      const rows = [...at.keys()].filter((id) => /^[A-Z]1$/.test(id)).length;
      const cols = [...at.keys()].filter((id) => /^A[0-9]+$/.test(id)).length;
      const first = fold.lay === "left" || fold.lay === "top" ? -0.5 : 0.5;
      if (fold.line.startsWith("v")) {
        const x = a1.x + k * size;
        const y = a1.y + (rows * size) / 2;
        return drag({ x: x + first * size, y }, { x: x - first * size, y });
      }
      const y = a1.y + k * size;
      const x = a1.x + (cols * size) / 2;
      return drag({ x, y: y + first * size }, { x, y: y - first * size });
    }
    if (pieces.length > 1 || Object.hasOwn(scene.operations, "paint")) await click(at.get(op));
    return click(at.get(inner.to as string));
  }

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

  test("plays every vector's moves by touch, from both places on the canvas, and reports the vectors' states", async () => {
    for (const { file, vector } of vectors) {
      const places = canvasFiles.has(file) ? [false, true] : [false];
      for (const [sequence, turned] of vector.sequences.flatMap((q) =>
        places.map((p) => [q, p] as const),
      )) {
        await open(vector.scene, { seed: vector.seed });
        expect(await (await switcher()).isVisible(), file).toBe(canvasFiles.has(file));
        if (turned) await other();
        let version = 0;
        for (const step of sequence) {
          if (step.state === undefined) continue;
          await touch(vector.scene, step.move);
          version += 1;
          const state = await stateAt(version, `${file}: ${JSON.stringify(step.move)}`);
          await quiet();
          expect(canonicalKey(state), `${file}: ${JSON.stringify(step.move)}`).toBe(
            canonicalKey(step.state),
          );
        }
      }
    }
  }, 480_000);

  test("animates a fold, its parts moving until it settles", slow, async () => {
    await open(vectors.find((v) => v.file === "fold-4x4-a1.json")?.vector.scene, {
      reduced_motion: false,
    });
    await click((await parts()).get("v2"));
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
    await click((await parts()).get("v2"));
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
      await click((await parts()).get("h1"));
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

  test(
    "lays the tutor's showings, the solver's and the cells' names, and clears them, in SVG",
    slow,
    async () => {
      await open({
        sheet: { rows: 4, cols: 4, marks: { A1: { color: "red", number: 1 } } },
        operations: { fold: { color: "red" } },
        goal: { all_painted: { color: "red" } },
      });
      const frame = await widgetFrame(tab);
      const count = (selector: string) =>
        frame.evaluate(
          (s) =>
            (
              globalThis as unknown as {
                document: { querySelectorAll(s: string): ArrayLike<unknown> };
              }
            ).document.querySelectorAll(s).length,
          selector,
        );
      const call = (handle: string, batch: number) =>
        tab.evaluate((params) => (globalThis as unknown as Page).host.request("call", params), {
          handle,
          arguments: {},
          version: 0,
          batch,
        });
      for (const handle of ["show_names", "show_best_path", "show_outcomes", "show_distance"]) {
        expect(await call(handle, 1), handle).toMatchObject({ result: { outcome: "done" } });
      }
      expect(await count(".cellname")).toBe(16);
      expect(await count("circle.path")).toBe(4);
      // Each number of the path, on a vertical line's tab or a horizontal one's, lies in the drawing.
      const inside = await frame.evaluate(() => {
        type Box = { left: number; right: number; top: number; bottom: number };
        const doc = (
          globalThis as unknown as {
            document: {
              querySelector(s: string): { getBoundingClientRect(): Box };
              querySelectorAll(s: string): ArrayLike<{ getBoundingClientRect(): Box }>;
            };
          }
        ).document;
        const svg = doc.querySelector("svg").getBoundingClientRect();
        return Array.from(doc.querySelectorAll(".step-number")).map((t) => {
          const b = t.getBoundingClientRect();
          return (
            b.left >= svg.left && b.right <= svg.right && b.top >= svg.top && b.bottom <= svg.bottom
          );
        });
      });
      expect(inside).toEqual([true, true, true, true]);
      expect(await count(".outcome")).toBeGreaterThan(0);
      expect(await frame.locator(".solver").textContent()).toBe("Moves to the goal: 4");
      expect(await call("clear", 1)).toMatchObject({ result: { outcome: "done" } });
      expect(await count(".cellname")).toBe(0);
      expect(await count(".path")).toBe(0);
      expect(await frame.locator(".solver").isHidden()).toBe(true);
    },
  );

  test("keeps its words to their least size on the largest sheet", slow, async () => {
    await open({ sheet: { rows: 26, cols: 26 }, operations: { step: { cell: "A1" } } });
    const frame = await widgetFrame(tab);
    // Each row's and column's name, its font's size in CSS pixels as the sheet is laid.
    const sizes = await frame.evaluate(() => {
      type Text = object;
      const page = globalThis as unknown as {
        getComputedStyle(t: Text): { fontSize: string };
        document: {
          querySelector(s: string): {
            getBoundingClientRect(): { width: number; height: number };
            viewBox: { baseVal: { width: number; height: number } };
          };
          querySelectorAll(s: string): ArrayLike<Text>;
        };
      };
      const svg = page.document.querySelector("svg");
      // The viewBox is laid whole in the element's box, at the smaller of its two scales.
      const box = svg.getBoundingClientRect();
      const view = svg.viewBox.baseVal;
      const scale = Math.min(box.width / view.width, box.height / view.height);
      return Array.from(page.document.querySelectorAll("text.name")).map(
        (t) => Number.parseFloat(page.getComputedStyle(t).fontSize) * scale,
      );
    });
    expect(sizes).toHaveLength(52);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(10.99);
  });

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
      await click((await parts()).get("v1"));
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
      "plays the folds and paint of the canvas's vectors with their motion, %s",
      async (_, turned) => {
        for (const file of canvasFiles) {
          const vector = named(file);
          for (const sequence of vector.sequences) {
            await openPaused(vector.scene, turned);
            let version = 0;
            for (const step of sequence) {
              if (step.state === undefined) continue;
              const [op] = Object.keys(step.move) as [string];
              const inner = step.move[op] as Record<string, string>;
              const at = await partsOf(page);
              const box = at.get((inner.line ?? inner.cell) as string) as Box;
              await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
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
