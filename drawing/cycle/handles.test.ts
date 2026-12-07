// The handles of cycle through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own, its arguments the kind's schema's; the two
// moves play every scene vector of a dial as the rules do; the way and the answer give the panel
// what they read off the scene, or are refused; a hint is a highlight of a part the panel lays;
// and on a task's scene in child mode the shell's handles pass while the kind's, of the class
// solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/cycle/cycle.handles.json" with { type: "json" };
import schema from "../../kinds/cycle/cycle.schema.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cycle/kind.ts";
import { Handles } from "../../shell/handles.ts";
import type { HandleSpec } from "../../shell/widget.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { cycleHandles, spec } from "./handles.ts";
import { layout, onDial } from "./layout.ts";
import { heldOf, shownParts } from "./showing.ts";
import { answerShown, type Showing, wayShown } from "./shown.ts";
import { named, vectors } from "./vectors.fixture.ts";
import { cycleWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of a dial's state at the test host's width, none on
// a wheel's or a page's.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) =>
    onDial(view.scene)
      ? shownParts(layout(view.scene, 640), heldOf(view.scene, view.state), "en")
      : [],
  );
const widget = () => cycleWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(cycleWidget, stand, params);
const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);
const scene = (name: string): Json =>
  (vectorsWithStart<Json, State, Move>(folder).find((v) => v.name === `${name}.json`)?.vector
    .scene ?? null) as Json;

// The handle that plays a dial's move, its arguments the move's as the vector writes them, which
// may be what no schema takes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  // A move of two operations at once, or no object, is no move a handle's arguments carry.
  if (typeof move !== "object" || move === null || Object.keys(move).length !== 1) {
    return { name: "", args: {} };
  }
  if ("hop" in move) return { name: "hop", args: move.hop as unknown as Json };
  if ("choose" in move) return { name: "choose", args: { clock: move.choose } };
  return { name: "", args: {} };
}

fileOfHandles("cycle", file, new Handles(widget()).list(), cycleHandles, { spec });

describe("the arguments of the handles of cycle", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const handles = new Handles(widget());
  const hop = (schema.$defs.move.oneOf[0] as { properties: { hop: { properties: unknown } } })
    .properties.hop.properties as { by: { minimum: number; maximum: number } };

  test("name a clock and the hours as the kind's schema does", () => {
    for (const name of ["hop", "choose"]) {
      expect(props(name).clock).toMatchObject({
        type: "string",
        pattern: schema.$defs.clock.pattern,
      });
    }
    expect(props("hop").by).toMatchObject({
      type: "integer",
      minimum: hop.by.minimum,
      maximum: hop.by.maximum,
      not: { const: 0 },
    });
  });

  test("take every clock that turns and every clock to choose of every dial's vector, and nothing past the schema", () => {
    for (const { file: name, scene: s } of vectors) {
      for (const clock of s.turning ?? []) {
        expect(handles.fits("hop", { clock, by: 1 }), name).toBe(true);
        expect(handles.fits("hop", { clock, by: -12 }), name).toBe(true);
      }
      for (const clock of s.among ?? []) {
        expect(handles.fits("choose", { clock }), name).toBe(true);
      }
    }
    const past: [string, unknown][] = [
      ["hop", { clock: "A", by: 0 }],
      ["hop", { clock: "A", by: 13 }],
      ["hop", { clock: "A", by: 1.5 }],
      ["hop", { clock: "A" }],
      ["hop", { by: 1 }],
      ["hop", { clock: "a-b", by: 1 }],
      ["hop", { clock: "A", by: 1, hours: 1 }],
      ["choose", { clock: "" }],
      ["choose", { clock: "abcdefghijklm" }],
      ["choose", { day: "sat" }],
      ["choose", {}],
      ["show_best_path", { clock: "A" }],
      ["show_answer", { clock: "A" }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are two moves and two showings, all of the class solve", () => {
    expect(cycleHandles.map((h) => [h.name, h.class])).toEqual([
      ["hop", "solve"],
      ["choose", "solve"],
      ["show_best_path", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of cycle through the shell", () => {
  test("play every scene vector of a dial as the rules do, in grown-up mode", async () => {
    const dials = vectorsWithStart<Scene, State, Move>(folder).filter(({ name }) =>
      vectors.some((v) => `${v.file}.json` === name || v.file === name),
    );
    expect(dials.length).toBe(vectors.length);
    expect(await playEveryVector(dials, widget, handleOf)).toBeGreaterThan(100);
  });

  test("show the way and the answer of the key, each at the version it is made at, and hop A to the lesson's state", async () => {
    const key = await opened({ scene: scene("cycle-lesson-key") });
    expect(await key.call("show_best_path", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    const read = named("cycle-lesson-key");
    expect(key.stand().shown).toEqual([
      { showing: wayShown(read), version: 0 },
      { showing: answerShown(read), version: 0 },
    ]);
    expect(wayShown(read)).toMatchObject({
      way: [
        { clock: "A", hour: 10, hop: 1 },
        { clock: "A", hour: 11, hop: 2 },
        { clock: "A", hour: 12, hop: 3 },
        { clock: "A", hour: 1, hop: 4 },
      ],
    });
    expect(answerShown(read)).toEqual({
      way: [],
      hands: { clock: "A", time: [1, 30] },
      framed: ["y"],
    });
    expect(await key.call("hop", { clock: "A", by: 4 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { hops: { A: 4 }, chosen: null },
    });
    expect(await key.call("choose", { clock: "y" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { hops: { A: 4 }, chosen: "y" },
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
    await refused("cases", "show_best_path", "no-goal");
    await refused("cases", "show_answer", "no-goal");
    await refused("clocks-read-eight", "show_best_path", "no-hops");
    await refused("cycle-swapped", "show_best_path", "no-hops");
    await refused("cycle-wheel-key", "show_best_path", "no-dial");
    await refused("cycle-wheel-key", "show_answer", "no-dial");
    await refused("cycle-lesson-riddle", "hop", "op-not-in-scene", { clock: "R", by: 1 });
    await refused("cycle-lesson-key", "hop", "not-turning", { clock: "x", by: 1 });
    await refused("cycle-lesson-key", "hop", "no-clock", { clock: "Q", by: 1 });
    await refused("cycle-lesson-key", "choose", "not-choosable", { clock: "A" });
    await refused("cycle-lesson-fork", "choose", "op-not-in-scene", { clock: "T" });
    await refused("cycle-lesson-key", "hop", "bad-arguments", { clock: "A", by: 0 });
    const far = await opened({ scene: scene("cycle-lesson-fork") });
    expect(await far.call("hop", { clock: "T", by: -12 }, 0)).toMatchObject({ outcome: "done" });
    expect(await far.call("hop", { clock: "T", by: -1 }, 1)).toMatchObject({
      outcome: "refused",
      reason: "too-far",
    });
  });

  test("lay the brief's hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
    for (const [name, parts] of [
      ["cycle-lesson-key", ["A-short"]],
      ["cycle-lesson-key", ["A-9-10"]],
      ["cycle-lesson-key", ["A-12-1"]],
      ["cycle-lesson-key", ["A-on"]],
      ["cycle-lesson-fork", ["T-short"]],
      ["cycle-lesson-riddle", ["R-short"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
    // A clock to choose is answered whole: its hours are no parts.
    const key = await opened({ scene: scene("cycle-lesson-key") });
    expect(await key.call("highlight", { parts: ["x-9"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("clocks-seeds-water-later"), mode: "child" });
    const args: { [handle: string]: Json } = {
      hop: { clock: "A", by: 1 },
      choose: { clock: "A" },
    };
    for (const handle of cycleHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["A-short"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().shown).toEqual([]);
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { key: scene("cycle-lesson-key"), fork: scene("cycle-lesson-fork") },
        steps: [
          { scene: "key", moves: [] },
          { scene: "fork", moves: [] },
        ],
      },
    });
    expect(await lesson.call("hop", { clock: "A", by: 1 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { hops: { A: 1 }, chosen: null },
    });
    expect(await lesson.call("show_best_path", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { hops: { A: 0 }, chosen: null },
    });
  });
});
