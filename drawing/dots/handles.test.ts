// The handles of dots through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own, its arguments the kind's schema's; the
// five moves play every scene vector as the rules do; the two showings give the panel what they
// read off the scene, or are refused; no handle shows a state's distance, a move's outcome or the
// best path; a hint is a highlight of a part the panel lays; and on a task's scene in child mode
// the shell's handles pass while the kind's, of the class solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/dots/dots.handles.json" with { type: "json" };
import schema from "../../kinds/dots/dots.schema.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { Handles } from "../../shell/handles.ts";
import type { HandleSpec } from "../../shell/widget.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { dotsHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { answerShown, figuresShown, type Showing } from "./shown.ts";
import { bandVectors, jsonOf, named, vectors } from "./vectors.fixture.ts";
import { dotsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of the view's state at the test host's width,
// the line of copies among them.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) => {
    const l = layout(view.scene, 640);
    const held = heldOf(view.scene, view.state);
    return shownParts(l, held, stateLaid(l, held), "en");
  });
const widget = () => dotsWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(dotsWidget, stand, params);
const scene = (name: string): Json => jsonOf(name) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes; a stick's move has no handle yet.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  // A move of two operations at once is no move a handle's arguments carry.
  if (Object.keys(move).length !== 1) return { name: "", args: {} };
  if ("pick" in move) return { name: "pick", args: { piece: move.pick } };
  if ("keep" in move) return { name: "keep", args: move.keep as Json };
  if ("drop" in move) return { name: "drop", args: { copy: move.drop as unknown as Json } };
  if ("check" in move) return { name: "check", args: { bands: move.check as unknown as Json } };
  if ("choose" in move) return { name: "choose", args: { thing: move.choose } };
  return { name: "", args: {} };
}

fileOfHandles("dots", file, new Handles(widget()).list(), dotsHandles, { spec });

describe("the arguments of the handles of dots", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const handles = new Handles(widget());
  const { piece, number, band, thing, copy } = schema.$defs;
  const bounds = ({ minimum, maximum }: { minimum: number; maximum: number }) => ({
    minimum,
    maximum,
  });

  test("name a piece, a copy, a band and a thing of the box as the kind's schema does", () => {
    expect(props("pick").piece).toMatchObject({ type: "integer", ...bounds(piece) });
    expect(props("drop").copy).toMatchObject({
      minItems: copy.minItems,
      maxItems: copy.maxItems,
      uniqueItems: true,
      items: { type: "integer", ...bounds(piece) },
    });
    expect(props("check").bands).toMatchObject({
      items: { pattern: band.pattern, maxLength: band.maxLength },
    });
    expect(props("choose").thing).toMatchObject({
      oneOf: [
        { type: "integer", ...bounds(number) },
        { type: "string", pattern: thing.pattern, maxLength: thing.maxLength },
      ],
    });
    expect(props("show_figures").size).toMatchObject({ type: "integer", ...bounds(piece) });
  });

  test("take every piece, copy, band and thing of every scene vector, and nothing past the schema", () => {
    for (const { file: name, scene: s, states } of vectors) {
      for (const p of s.drawing.pieces) {
        expect(handles.fits("pick", { piece: p.number }), name).toBe(true);
      }
      for (const state of states) {
        for (const kept of state.kept ?? []) {
          expect(handles.fits("drop", { copy: [...kept] }), name).toBe(true);
        }
      }
      for (const n of s.box) expect(handles.fits("choose", { thing: n }), name).toBe(true);
      for (const sum of s.sums) expect(handles.fits("choose", { thing: sum.id }), name).toBe(true);
    }
    for (const { file: name, scene: s } of bandVectors) {
      for (const b of s.bands) expect(handles.fits("check", { bands: [b.id] }), name).toBe(true);
    }
    const past: [string, unknown][] = [
      ["pick", { piece: 0 }],
      ["pick", { piece: 25 }],
      ["pick", { piece: 1.5 }],
      ["pick", {}],
      ["keep", { piece: 1 }],
      ["drop", { copy: [] }],
      ["drop", { copy: [1, 1] }],
      ["drop", { copy: [0] }],
      ["drop", { copy: "1.2" }],
      ["check", { bands: [] }],
      ["check", { bands: ["a", "a"] }],
      ["check", { bands: ["A"] }],
      ["check", { bands: [1] }],
      ["check", {}],
      ["choose", { thing: 21 }],
      ["choose", { thing: -1 }],
      ["choose", { thing: "Sum" }],
      ["choose", { thing: "a-sum-far-too-long" }],
      ["choose", {}],
      ["show_figures", { size: 0 }],
      ["show_figures", { size: 2.5 }],
      ["show_answer", { size: 1 }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are five moves and two showings, all of the class solve, and none shows a distance, an outcome or the best path", () => {
    expect(dotsHandles.map((h) => [h.name, h.class])).toEqual([
      ["pick", "solve"],
      ["keep", "solve"],
      ["drop", "solve"],
      ["check", "solve"],
      ["choose", "solve"],
      ["show_figures", "solve"],
      ["show_answer", "solve"],
    ]);
    // The solver keeps copies in the count's order alone: a distance would read a figure kept out
    // of that order as farther from the goal.
    for (const h of specs) {
      expect(h.name, h.name).not.toMatch(/distance|outcome|best|path|graph|layer/);
      expect(h.description, h.name).not.toMatch(/distance|outcome|best path|fewest/);
    }
  });
});

describe("the handles of dots through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", async () => {
    // A stick laid or moved has no handle yet: each sequence is played up to its first.
    const sticks = (step: { move: Move }) => "lay" in step.move || "move" in step.move;
    const all = vectorsWithStart<Scene, State, Move>(
      new URL("../../kinds/dots/vectors/", import.meta.url),
    ).map(({ name, vector }) => ({
      name,
      vector: {
        ...vector,
        sequences: vector.sequences.map((sequence) => {
          const end = sequence.findIndex(sticks);
          return end === -1 ? sequence : sequence.slice(0, end);
        }),
      },
    }));
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(80);
  });

  test("show the figures of a size and the answer, each at the version it is made at", async () => {
    const key = await opened({ scene: scene("dots-lesson-key-copies") });
    expect(await key.call("pick", { piece: 2 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { picked: [2], kept: [], chosen: null },
    });
    expect(await key.call("keep", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { picked: [], kept: [[2]], chosen: null },
    });
    expect(await key.call("show_figures", { size: 2 }, 2)).toMatchObject({
      outcome: "done",
      version: 2,
    });
    expect(await key.call("show_answer", {}, 2)).toMatchObject({ outcome: "done", version: 2 });
    const read = named("dots-lesson-key-copies");
    expect(key.stand().shown).toEqual([
      { showing: figuresShown(read, 2), version: 2 },
      { showing: answerShown(read), version: 2 },
    ]);
    expect(await key.call("drop", { copy: [2] }, 2)).toMatchObject({
      outcome: "done",
      version: 3,
      state: { picked: [], kept: [], chosen: null },
    });
    expect(await key.call("choose", { thing: 6 }, 3)).toMatchObject({
      outcome: "done",
      version: 4,
      state: { chosen: 6 },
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
    await refused("dots-cases", "show_answer", "no-goal");
    await refused("dots-cases", "show_figures", "no-goal");
    await refused("dots-lesson-fork", "show_figures", "no-drawing");
    await refused("matchsticks-lesson-riddle", "show_answer", "no-drawing");
    await refused("dots-lesson-key-copies", "show_figures", "no-figure", { size: 4 });
    await refused("dots-lesson-key-copies", "keep", "none-picked");
    await refused("dots-lesson-key-copies", "drop", "no-copy", { copy: [1] });
    await refused("dots-lesson-key-copies", "pick", "no-piece", { piece: 9 });
    await refused("dots-lesson-key", "keep", "op-not-in-scene");
    await refused("dots-lesson-riddle", "pick", "op-not-in-scene", { piece: 1 });
    await refused("dots-lesson-riddle", "choose", "not-in-box", { thing: 5 });
    await refused("dots-lesson-fork", "check", "no-band", { bands: ["e"] });
    await refused("dots-lesson-key", "pick", "bad-arguments", { piece: 0 });
  });

  test("lay the brief's hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
    const key = await opened({ scene: scene("dots-lesson-key-copies") });
    for (const parts of [
      ["piece-1"],
      ["seg:T-P"],
      ["piece-1", "piece-2", "piece-3"],
      ["copy-new"],
    ]) {
      expect(await key.call("highlight", { parts }, 0), parts.join()).toMatchObject({
        outcome: "done",
      });
      expect(key.stand().highlighted.at(-1)).toEqual(parts);
    }
    expect(await key.call("highlight", { parts: ["piece-4"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    const fork = await opened({ scene: scene("dots-lesson-fork") });
    expect(await fork.call("highlight", { parts: ["band-c"] }, 0)).toMatchObject({
      outcome: "done",
    });
    const riddle = await opened({ scene: scene("dots-lesson-riddle") });
    expect(await riddle.call("highlight", { parts: ["piece-1"] }, 0)).toMatchObject({
      outcome: "done",
    });
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("figure-counting-house-wall-line"), mode: "child" });
    const args: { [handle: string]: Json } = {
      pick: { piece: 1 },
      drop: { copy: [1] },
      check: { bands: ["a"] },
      choose: { thing: 3 },
      show_figures: { size: 1 },
    };
    for (const handle of dotsHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["piece-1"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().highlighted.at(-1)).toEqual(["piece-1"]);
    expect(task.stand().shown).toEqual([]);
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { key: scene("dots-lesson-key-copies"), fork: scene("dots-lesson-fork") },
        steps: [
          { scene: "key", moves: [] },
          { scene: "fork", moves: [] },
        ],
      },
    });
    expect(await lesson.call("pick", { piece: 1 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { picked: [1], kept: [], chosen: null },
    });
    expect(await lesson.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { picked: [], kept: [], chosen: null },
    });
  });
});
