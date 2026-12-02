// The bundle of cells in Chromium, WebKit and Firefox, opened by the author's page as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look
// alone run —, played by touch: each move of every scene vector the kind takes is a tap or a drag
// on the parts the widget reports, and each state the widget then sends is the vector's.
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import { type Bundle, bundle } from "../../scripts/bundle.ts";
import { HOST, hostPage, type Page, route, settled, WIDGETS } from "../../scripts/look.ts";

type Box = { x: number; y: number; width: number; height: number };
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

let built: Bundle;

beforeAll(async () => {
  built = await bundle("cells");
});

const engines = ["chromium", "webkit", "firefox"] as const;

// Each engine starts once for its tests, which wait on the widget's messages.
const slow = { timeout: 60_000 };

describe.each(engines)("the bundle of cells in %s", (engine) => {
  let browser: import("playwright").Browser;
  let tab: import("playwright").Page;

  beforeAll(async () => {
    const playwright = await import("playwright");
    browser = await playwright[engine].launch();
    const context = await browser.newContext({ viewport: { width: 700, height: 900 } });
    await route(
      context,
      hostPage({ kind: "cells", widgets: WIDGETS, scenes: [], form: false }),
      built,
    );
    tab = await context.newPage();
    await tab.goto(`${HOST}/`);
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
  });

  const messages = () =>
    tab.evaluate(() => (globalThis as unknown as Page).host.messages) as Promise<Message[]>;

  // Waits until the widget has sent nothing for 300 ms: the host sizes the iframe after a size,
  // and the widget then sends its parts where the new layout lays them, which a slow engine on a
  // runner of CI takes more than a frame or two to do.
  async function quiet(): Promise<void> {
    let count = -1;
    let still = 0;
    while (still < 3) {
      const now = (await messages()).length;
      still = now === count ? still + 1 : 0;
      count = now;
      await tab.waitForTimeout(100);
    }
  }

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

  // The parts the widget last reported, where they lie on the host's page.
  async function parts(): Promise<Map<string, Box>> {
    const frame = (await tab.locator("iframe").boundingBox()) as Box;
    const sent = await messages();
    const last = [...sent]
      .reverse()
      .find((m) => Array.isArray(m.params?.parts) || Array.isArray(m.result?.parts));
    const list = (last?.params?.parts ?? last?.result?.parts) as Part[];
    return new Map(
      list.map((p) => [
        p.id,
        { x: frame.x + p.box.x, y: frame.y + p.box.y, width: p.box.width, height: p.box.height },
      ]),
    );
  }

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

  test("plays every vector's moves by touch, and reports the vectors' states", async () => {
    for (const { file, vector } of vectors) {
      for (const sequence of vector.sequences) {
        await open(vector.scene, { seed: vector.seed });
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
  }, 240_000);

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
        .find((m) => m.method === "parts" && m.params?.version === 0 && m.params?.moving !== true),
    );
    await click((await parts()).get("v2"));
    // The learner's undo while the fold still turns, sent at once, with no wait for the button.
    const frame = tab.frames().find((f) => f.url().startsWith(WIDGETS));
    await frame?.getByRole("button", { name: "Undo" }).dispatchEvent("click");
    await stateAt(2);
    await settled(tab);
    const later = (await messages()).filter(
      (m) => m.method === "parts" && m.params?.version === 2 && m.params?.moving !== true,
    );
    expect(later.length).toBeGreaterThan(0);
    expect(first).toBeDefined();
    for (const m of later) expect(look(m)).toBe(first);
  });

  test(
    "takes the learner's undo from its bar, and turns its camera to a part and back",
    slow,
    async () => {
      await open(vectors.find((v) => v.file === "fold-4x4-a1.json")?.vector.scene);
      await click((await parts()).get("h1"));
      await stateAt(1);
      const frame = tab.frames().find((f) => f.url().startsWith(WIDGETS));
      await frame?.getByRole("button", { name: "Undo" }).click();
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
    "lays the tutor's showings, the solver's and the cells' names, and clears them",
    slow,
    async () => {
      await open(vectors.find((v) => v.file === "fold-4x4-a1.json")?.vector.scene);
      const frame = tab.frames().find((f) => f.url().startsWith(WIDGETS));
      const count = (selector: string) =>
        frame?.evaluate(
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
      const inside = await frame?.evaluate(() => {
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
      expect(await frame?.locator(".solver").textContent()).toBe("Moves to the goal: 4");
      expect(await call("clear", 1)).toMatchObject({ result: { outcome: "done" } });
      expect(await count(".cellname")).toBe(0);
      expect(await count(".path")).toBe(0);
      expect(await frame?.locator(".solver").isHidden()).toBe(true);
    },
  );

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(vectors[0]?.vector.scene);
    const frame = tab.frames().find((f) => f.url().startsWith(WIDGETS));
    const background = () =>
      frame?.evaluate(() => {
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
    await frame?.getByRole("button", { name: "Отменить" }).waitFor();
    expect(await background()).not.toBe(light);
  });
});
