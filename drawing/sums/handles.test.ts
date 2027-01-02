// The handles of sums through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own, its arguments the kind's schema's; fill, take,
// choose, suppose and throw play every scene vector as the rules do; show_steps, show_answer and
// show_totals give the panel what they read off the scene, or are refused; the brief's hints are
// highlights of parts the panel lays; and on a task's scene in child mode the shell's handles pass
// while the kind's, of the class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { Move, Scene, State } from "../../kinds/sums/kind.ts";
import file from "../../kinds/sums/sums.handles.json" with { type: "json" };
import schema from "../../kinds/sums/sums.schema.json" with { type: "json" };
import { Handles } from "../../shell/handles.ts";
import type { HandleSpec } from "../../shell/widget.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { hiddenOf } from "../panel.ts";
import { spec, sumsHandles } from "./handles.ts";
import { panelLayout } from "./layout.ts";
import { isDrawn, isHandled } from "./sample.ts";
import type { Showing } from "./showings.ts";
import { partsOf } from "./shown.ts";
import { targetParts } from "./targetShown.ts";
import { sumsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const folder = new URL("../../kinds/sums/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the panel's at the test host's width, a figure's or a
// target's, without those the lesson's step hides.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) => {
    const l = panelLayout(view.scene, 640, hiddenOf(view));
    if (l.alone !== null) return l.alone.parts({ state: view.state, lang: "en" });
    return l.target === null
      ? partsOf(l, view.scene, view.state, "en")
      : targetParts(l.target, view.scene, view.state, "en");
  });

const widget = () => sumsWidget(stand);

const opened = (params: Record<string, unknown>) => openStand(sumsWidget, stand, params);

const scene = (name: string): Json =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: Json }).scene;

// The handle that plays a move, its arguments the move's; what is no move — two operations in one,
// or one the kind lacks —, no handle makes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  if (typeof move !== "object" || move === null) return { name: "", args: {} };
  const m = move as { readonly [op: string]: Json };
  const [op, more] = Object.keys(m);
  if (more !== undefined) return { name: "", args: {} };
  if (op === "fill" || op === "take" || op === "suppose" || op === "throw") {
    return { name: op, args: m[op] as Json };
  }
  if (op === "weights" || op === "window" || op === "tally") {
    return { name: op, args: m[op] as Json };
  }
  if (op === "choose") return { name: op, args: { number: m.choose as Json } };
  if (op === "take-apart") return { name: "take_apart", args: {} };
  return { name: "", args: {} };
}

fileOfHandles("sums", file, new Handles(widget()).list(), sumsHandles, { spec });

describe("the arguments of the handles of sums", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const moves = schema.$defs.move.oneOf as unknown as readonly {
    properties: { [op: string]: Node };
  }[];
  const move = (op: string) =>
    moves.find((m) => op in m.properties)?.properties[op] as { properties?: Node } & Node;

  test("name a place and a number as the kind's schema of moves does", () => {
    const place = move("fill").properties?.at as Node;
    const number = move("fill").properties?.number as Node;
    for (const handle of ["fill", "take", "suppose"]) {
      expect(props(handle).at).toMatchObject({ type: "string", pattern: place.pattern });
      expect(props(handle).number).toMatchObject({
        type: "integer",
        minimum: number.minimum,
        maximum: number.maximum,
      });
    }
    const chosen = move("choose");
    expect(props("choose").number).toMatchObject({
      type: "integer",
      minimum: chosen.minimum,
      maximum: chosen.maximum,
    });
    const thrown = move("throw").properties as { [name: string]: Node };
    expect(props("throw").board).toMatchObject({
      type: "string",
      pattern: (thrown.board as Node).pattern,
    });
    expect(props("throw").ring).toMatchObject({
      type: "integer",
      minimum: (thrown.ring as Node).minimum,
      maximum: (thrown.ring as Node).maximum,
    });
  });

  test("are of a picture of its own the kind's very moves of it", () => {
    const specs = file.handles as readonly {
      readonly name: string;
      readonly inputSchema: unknown;
    }[];
    for (const name of ["weights", "window", "tally"]) {
      expect(specs.find((one) => one.name === name)?.inputSchema, name).toEqual(move(name));
    }
  });

  test("are nine moves and three showings, all of the class solve", () => {
    expect(sumsHandles.map((h) => [h.name, h.class])).toEqual([
      ["fill", "solve"],
      ["take", "solve"],
      ["choose", "solve"],
      ["suppose", "solve"],
      ["take_apart", "solve"],
      ["throw", "solve"],
      ["weights", "solve"],
      ["window", "solve"],
      ["tally", "solve"],
      ["show_steps", "solve"],
      ["show_answer", "solve"],
      ["show_totals", "solve"],
    ]);
  });
});

describe("the handles of sums through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const vectors = vectorsWithStart<Scene, State, Move>(folder).filter(
      ({ vector }) => isDrawn(vector) && isHandled(vector),
    );
    expect(vectors.some(({ vector }) => JSON.stringify(vector).includes('"throw"'))).toBe(true);
    expect(await playEveryVector(vectors, widget, handleOf)).toBeGreaterThan(60);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("number-puzzles-priya-wall"), mode: "child" });
    const args: { [handle: string]: Json } = {
      fill: { at: "brick-2-1", number: 8 },
      take: { at: "brick-2-1", number: 8 },
      choose: { number: 17 },
      suppose: { at: "brick-3-1", number: 17 },
      throw: { board: "a", ring: 1 },
      weights: { take: "A" },
      window: { slide: "on" },
      tally: { count: 1 },
    };
    for (const handle of sumsHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["brick-2-1", "brick-2-2"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().highlighted.at(-1)).toEqual(["brick-2-1", "brick-2-2"]);
    expect(task.stand().shown).toEqual([]);
  });

  test("show the steps and the answer, each at the version it is made at", async () => {
    const key = await opened({ scene: scene("sums-key") });
    expect(await key.call("fill", { at: "brick-1-2", number: 5 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { filled: { "brick-1-2": 5 }, chosen: null },
    });
    for (const handle of ["show_steps", "show_answer"]) {
      expect(await key.call(handle, {}, 1), handle).toMatchObject({ outcome: "done", version: 1 });
    }
    expect(key.stand().shown).toMatchObject([
      { showing: { steps: ["brick-1-2", "brick-2-1", "brick-2-2"], framed: [] }, version: 1 },
      { showing: { steps: [], framed: ["brick-1-2"] }, version: 1 },
    ]);
    expect(key.stand().shown[1]?.showing.numbers.get("brick-1-2")).toBe(3);
  });

  test("throw darts and show the totals they can score, whatever darts are thrown", async () => {
    const nadia = await opened({ scene: scene("number-puzzles-nadia-two-darts") });
    expect(await nadia.call("throw", { board: "nadia", ring: 3 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { darts: { nadia: [3] }, chosen: null },
    });
    expect(await nadia.call("show_totals", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    const shown = nadia.stand().shown.at(-1);
    expect(shown?.version).toBe(1);
    expect(shown?.showing.totals?.board).toBe("board-nadia");
    expect(shown?.showing.totals?.rows.map((row) => row.total)).toEqual([2, 5, 7, 8, 10, 12]);
    expect(await nadia.call("throw", { board: "nadia", ring: 1 }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { darts: { nadia: [1, 3] } },
    });
    expect(await nadia.call("choose", { number: 9 }, 2)).toMatchObject({
      outcome: "done",
      version: 3,
      state: { darts: { nadia: [1, 3] }, chosen: 9 },
    });
  });

  test("refuse a showing with nothing to show, a move the rules refuse, and arguments past their schema", async () => {
    const refused = async (name: string, handle: string, reason: string, args: Json = {}) => {
      const w = await opened({ scene: scene(name) });
      expect(await w.call(handle, args, 0), `${name} ${handle}`).toMatchObject({
        outcome: "refused",
        reason,
      });
      expect(w.stand().shown).toEqual([]);
    };
    await refused("cases", "show_steps", "no-steps");
    await refused("cases", "show_answer", "no-answer");
    await refused("number-puzzles-darts-score", "show_steps", "no-figure");
    await refused("number-puzzles-darts-score", "show_answer", "no-figure");
    await refused("sums-key", "fill", "given", { at: "brick-1-1", number: 5 });
    await refused("sums-key", "fill", "not-in-box", { at: "brick-1-2", number: 11 });
    await refused("sums-key", "fill", "no-place", { at: "slot-1", number: 5 });
    await refused("sums-riddle", "choose", "not-in-box", { number: 11 });
    await refused("digits-3-key", "fill", "first-zero", { at: "place-3", number: 0 });
    await refused("sums-number-look", "show_steps", "no-steps");
    await refused("sums-key", "choose", "op-not-in-scene", { number: 5 });
    await refused("sums-key", "suppose", "given", { at: "brick-3-1", number: 5 });
    await refused("sums-key", "fill", "bad-arguments", { at: "brick-5-1", number: 5 });
    await refused("sums-key", "fill", "bad-arguments", { at: "brick-1-2", number: 10_001 });
    await refused("sums-key", "choose", "bad-arguments", { number: 10_001 });
    await refused("number-puzzles-darts-score", "fill", "op-not-in-scene", {
      at: "brick-1-1",
      number: 5,
    });
    await refused("sums-key", "show_totals", "no-darts");
    await refused("number-puzzles-most-points", "show_totals", "no-darts");
    await refused("number-puzzles-darts-score", "show_totals", "no-darts");
    await refused("number-puzzles-most-points", "throw", "op-not-in-scene", {
      board: "aiko",
      ring: 1,
    });
    await refused("number-puzzles-nadia-two-darts", "throw", "no-board", { board: "kai", ring: 1 });
    await refused("number-puzzles-nadia-two-darts", "throw", "bad-arguments", {
      board: "nadia",
      ring: 4,
    });
    await refused("number-puzzles-nadia-two-darts", "throw", "bad-arguments", { ring: 1 });
    const full = await opened({ scene: scene("number-puzzles-nadia-two-darts") });
    await full.call("throw", { board: "nadia", ring: 1 }, 0);
    await full.call("throw", { board: "nadia", ring: 1 }, 1);
    expect(await full.call("throw", { board: "nadia", ring: 2 }, 2)).toMatchObject({
      outcome: "refused",
      reason: "no-dart",
    });
  });

  test("lay the brief's hints as highlights of the parts the panel lays", async () => {
    for (const [name, ids] of [
      ["sums-key", ["brick-3-1"]],
      ["sums-key", ["brick-1-2"]],
      ["sums-key", ["brick-2-2"]],
      ["sums-fork", ["line-left"]],
      ["sums-riddle", ["brick-3-1"]],
    ] as const) {
      const w = await opened({ scene: scene(name), mode: "child" });
      expect(await w.call("highlight", { parts: [...ids] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(ids);
    }
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("sums-fork") },
        steps: [{ scene: "fork", moves: [] }],
      },
    });
    expect(await lesson.call("suppose", { at: "slot-2", number: 4 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { filled: {}, chosen: null, supposed: { at: "slot-2", number: 4 } },
    });
    expect(await lesson.call("show_steps", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(lesson.stand().shown.at(-1)).toMatchObject({
      showing: { steps: ["slot-5", "slot-3", "slot-2"] },
      version: 1,
    });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { filled: {}, chosen: null },
    });
  });

  test("refuse a number among the options whose every card the lesson's step hides, or an option it hides", async () => {
    const step = (json: Json, hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { s: json }, steps: [{ scene: "s", moves: [], hidden }] },
      });
    const refused = { outcome: "refused", reason: "bad-arguments" };
    const key = await step(scene("sums-key"), ["box-5"]);
    expect(await key.call("choose", { number: 5 }, 0)).toMatchObject(refused);
    expect(await key.call("fill", { at: "brick-1-2", number: 5 }, 0)).toMatchObject(refused);
    expect(await key.call("fill", { at: "brick-1-2", number: 2 }, 0)).toMatchObject({
      outcome: "done",
    });
    // A number the box lacks is the rules' to refuse, as with nothing hidden.
    expect(await key.call("fill", { at: "brick-2-1", number: 8 }, 1)).not.toMatchObject(refused);
    // Of two cards of one number, one shown is enough.
    const twice = { ...(scene("sums-key") as object), box: [2, 2, 3, 4, 5, 7, 9] } as Json;
    const one = await step(twice, ["box-2"]);
    expect(await one.call("fill", { at: "brick-1-2", number: 2 }, 0)).toMatchObject({
      outcome: "done",
    });
    const both = await step(twice, ["box-2", "box-2-2"]);
    expect(await both.call("fill", { at: "brick-1-2", number: 2 }, 0)).toMatchObject(refused);
    // A fork's step hides the box, and its suppositions play on the figure.
    const fork = await step(scene("sums-fork"), ["box"]);
    expect(await fork.call("suppose", { at: "slot-2", number: 4 }, 0)).toMatchObject({
      outcome: "done",
    });
    expect(await fork.call("fill", { at: "slot-3", number: 4 }, 1)).toMatchObject(refused);
    const darts = await step(scene("number-puzzles-darts-score"), ["option-4"]);
    expect(await darts.call("choose", { number: 4 }, 0)).toMatchObject(refused);
    expect(await darts.call("choose", { number: 7 }, 0)).toMatchObject({ outcome: "done" });
  });
});
