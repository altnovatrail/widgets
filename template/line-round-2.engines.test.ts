// Grade 2's lesson of circles on line, in the engines, as the platform's host plays it, on an iPad's
// panel and on a phone's: its stages laid by view, every part a step taps or hints reported where
// the step shows it and none it hides, no part of a stage moving from step to step; the frame of a
// gap, along which the platform draws its hop, outside the seats; the panel as low
// as the ring, no bar over it; the guess of the riddle by a tap; and the fork's options as jumps in
// a row, each drawn with its number, one after another in the widget's own motion. A file apart from
// the other scenarios of line, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import type { Point } from "../shell/messages.ts";
import { engines, type Placed, parts, played, quiet, widgetFrame } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const [riddle, key, fork] = ["riddle", "key", "fork"].map((name) =>
  vectorScene("line", `round-2-${name}`),
);

const jumps = (times: number): Move => ({ jump: { times } });
/** The fork's options in the lesson's order: the hoop it starts in counted, 9 + 5, and the right one. */
const tries = [4, 1, 5];
const places = (count: number) => Array.from({ length: count }, (_, i) => String(i + 1));
const gaps = (count: number) => places(count).map((n) => `${n}-${(Number(n) % count) + 1}`);
/** The middle of two parts' boxes together, of one's own where they are the same. */
const middle = (a: Placed, b: Placed): Point => ({
  x: (a.x + a.width / 2 + b.x + b.width / 2) / 2,
  y: (a.y + a.height / 2 + b.y + b.height / 2) / 2,
});
const half = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const away = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const cards = ["box-n4", "box-n7", "box-n9", "box-n12", "box-n18"];

/** The lesson's steps: the parts the step taps or names, those it hides, and the one it hints. */
const steps: readonly {
  readonly scene: string;
  readonly names: readonly string[];
  readonly hides?: readonly string[];
  readonly hint: string;
  readonly fork?: true;
}[] = [
  { scene: "riddle", names: cards, hint: "9" },
  { scene: "key", names: ["9"], hint: "9" },
  { scene: "key", names: gaps(12), hint: "9-10" },
  { scene: "key", names: places(12), hint: "9" },
  { scene: "key", names: gaps(12), hint: "8-9" },
  { scene: "fork", names: ["9", "jumper"], hint: "9", fork: true },
  { scene: "fork", names: places(10), hint: "9-10" },
  { scene: "riddle", names: places(11), hides: ["box", ...cards], hint: "9" },
  { scene: "riddle", names: [...places(11), ...cards], hint: "9" },
];
const segment = {
  scenes: { riddle, key, fork },
  steps: steps.map((step) => ({
    scene: step.scene,
    moves: [],
    ...(step.hides === undefined ? {} : { hidden: ["box"] }),
    ...(step.fork === true
      ? { fork: tries.map((times, option) => ({ option, move: jumps(times) })) }
      : {}),
  })),
};

describe.each(engines())("grade 2's lesson of circles on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words, learnerMoves, undo } = scenarios(
    "line",
    engine,
  );
  const version = async () =>
    ((await states()).at(-1)?.params as { version?: number } | undefined)?.version ?? 0;

  test.each([
    ["an iPad's panel", "630px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts and moves none of a stage's on %s", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    const stood = new Map<string, string>();
    for (const [step, { scene, names, hides = [], hint: shown }] of steps.entries()) {
      if (step > 0) await view({ step });
      await learnerMoves(step === 0);
      await quiet(tab());
      const laid = await parts(tab());
      for (const id of names) {
        const part = laid.get(id);
        expect(part, `${step} ${id}`).toBeDefined();
        // A gap's turned frame is narrower along the ring: the sheet grows it for the finger.
        const least = id.includes("-") && !id.startsWith("box") ? 18 : 24;
        expect(Math.min(part?.width ?? 0, part?.height ?? 0)).toBeGreaterThanOrEqual(least);
      }
      for (const id of hides) expect(laid.has(id), `${step} ${id}`).toBe(false);
      for (const id of [...places(10), ...(scene === "key" ? gaps(12) : [])]) {
        const { x, y } = laid.get(id) as { x: number; y: number };
        const where = `${Math.round(x)} ${Math.round(y)}`;
        expect(stood.get(`${scene} ${id}`) ?? where, `${step} ${id}`).toBe(where);
        stood.set(`${scene} ${id}`, where);
      }
      // The platform draws a hop along a gap's frame, from the middle of its side at one seat to the
      // middle of its side at the next: farther out of the ring than the seats, and clear of both.
      for (const id of scene === "key" ? gaps(12) : []) {
        const centre = middle(laid.get("12") as Placed, laid.get("6") as Placed);
        const [frame, ...more] = laid.get(id)?.outline ?? [];
        expect([frame?.length, more.length], `${step} ${id}`).toEqual([4, 0]);
        const [a, b, c, d] = frame as readonly [Point, Point, Point, Point];
        const seats = id.split("-").map((n) => laid.get(n) as Placed);
        const [from, to] = seats.map((seat) => middle(seat, seat)) as [Point, Point];
        const ends = [half(a, d), half(b, c)] as const;
        const top = half(...ends);
        expect(away(top, centre), `${step} ${id}`).toBeGreaterThan(away(half(from, to), centre));
        expect(away(ends[0], from)).toBeLessThan(away(ends[0], to));
        // A seat's thing is 30 across on a phone and 48 on an iPad.
        const thing = width === "298px" ? 15 : 22;
        for (const [i, seat] of [from, to].entries()) {
          expect(away(ends[i] as Point, seat), `${step} ${id}`).toBeGreaterThan(thing);
        }
      }
      // No bar stands over the ring, and no button whose moves are not the child's.
      expect(laid.has("forward"), String(step)).toBe(false);
      const now = await version();
      expect(await hint([shown], now, step + 1)).toEqual({ outcome: "done", version: now });
    }
  });

  test("keeps the phone's panel as low as the ring and its options", slow, async () => {
    await open({ mode: "child", language: "ru", segment });
    await frameWidth(tab(), "298px");
    const high = async () => {
      await quiet(tab());
      const root = await widgetFrame(tab());
      return (await root.locator("main.line").boundingBox())?.height ?? 0;
    };
    expect(await high()).toBeLessThanOrEqual(310);
    await learnerMoves(false);
    for (const [step, most] of [
      [1, 240],
      [5, 300],
      [7, 240],
    ] as const) {
      await view({ step });
      expect(await high(), String(step)).toBeLessThanOrEqual(most);
    }
  });

  test("takes the guess, and draws each option's jumps with their numbers", slow, async () => {
    await open({ mode: "child", language: "ru", segment });
    await frameWidth(tab(), "298px");
    await quiet(tab());
    expect(await drawn("path.round-way")).toBe(1);
    expect(await drawn("circle.round-start")).toBe(1);
    await tapOn("box-n12");
    const guess = read(riddle);
    expect((await states()).at(-1)?.params).toMatchObject({
      state: played(line, guess, line.start(guess), { choose: "n12" }, at(0)),
      event: { by: "learner", move: { choose: "n12" } },
    });

    await view({ step: 5 });
    await learnerMoves(false);
    // No jump is drawn before the pick, and none to come.
    expect(await drawn("path.trail")).toBe(0);
    expect(await drawn("path.preview")).toBe(0);
    expect(await drawn("circle.start")).toBe(1);
    const ring = read(fork);
    for (const [option, times] of tries.entries()) {
      await view({ step: 5, option });
      expect(await drawn("path.trail"), String(option)).toBe(times);
      expect(await words("text.trail-number >> nth=-1")).toBe(String(times));
      expect((await states()).at(-1)?.params).toMatchObject({
        state: played(line, ring, line.start(ring), jumps(times), at(0)),
      });
    }
    // The hoop is asked with the counter back beside Romi.
    await view({ step: 6 });
    expect(await drawn("path.trail")).toBe(0);
    expect((await states()).at(-1)?.params).toMatchObject({ state: line.start(ring) });
  });

  test("hops an option's jumps one after another, each number as it lands", slow, async () => {
    await open({ mode: "child", segment, reduced_motion: false });
    await view({ step: 5 });
    const root = await widgetFrame(tab());
    // The numbers written, as the jumper lands: every count from none to five.
    await root.evaluate(() => {
      const page = globalThis as unknown as {
        document: {
          querySelector(s: string): object | null;
          querySelectorAll(s: string): ArrayLike<object>;
        };
        MutationObserver: new (seen: () => void) => { observe(on: object, how: object): void };
        numbers: number[];
      };
      page.numbers = [0];
      new page.MutationObserver(() => {
        const count = page.document.querySelectorAll("text.trail-number").length;
        if (page.numbers.at(-1) !== count) page.numbers.push(count);
      }).observe(page.document.querySelector("svg") as object, { childList: true });
    });
    await view({ step: 5, option: 2 });
    await expect.poll(() => root.locator("text.trail-number").count(), { timeout: 20_000 }).toBe(5);
    await quiet(tab());
    expect(
      await root.evaluate(() => (globalThis as unknown as { numbers: number[] }).numbers),
    ).toEqual([0, 1, 2, 3, 4, 5]);
    expect((await parts(tab())).has("jumper")).toBe(true);

    // A jump the learner takes back leaves the option's as they are, and hops none again.
    await learnerMoves(true);
    await tapOn("forward");
    await expect.poll(() => root.locator("text.trail-number").count()).toBe(6);
    await quiet(tab());
    await undo();
    await expect.poll(() => root.locator("text.trail-number").count()).toBe(5);
    await quiet(tab());
    expect(
      await root.evaluate(() => (globalThis as unknown as { numbers: number[] }).numbers),
    ).toEqual([0, 1, 2, 3, 4, 5, 6, 5]);
  });
});
