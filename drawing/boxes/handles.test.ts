// The handles of boxes through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own, its arguments the kind's schema's; the moves
// play every scene vector as the rules do; the worst luck and the answer give the panel what
// they read off the bag's line, or are refused; a hint is a highlight of a part the panel lays, by
// the brief of the lesson; and on a task's scene in child mode the shell's handles pass while the
// kind's, of the class solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/boxes/boxes.handles.json" with { type: "json" };
import schema from "../../kinds/boxes/boxes.schema.json" with { type: "json" };
import type { AnyMove, AnyScene, AnyState } from "../../kinds/boxes/modes.ts";
import { Handles } from "../../shell/handles.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { hiddenOf } from "../panel.ts";
import { boxesHandles, spec } from "./handles.ts";
import { laidFor, partsAt } from "./modes.ts";
import { answerShown, type Showing, unluckyShown } from "./showings.ts";
import { named } from "./vectors.fixture.ts";
import { boxesWidget } from "./widget.ts";

const folder = new URL("../../kinds/boxes/vectors/", import.meta.url);

// A panel that lays nothing: its parts are those of the state at the test host's width, without
// those the lesson's step hides.
const stand = () =>
  new Stand<AnyScene, AnyState, AnyMove, Showing>((view) =>
    partsAt(laidFor(view.scene, 640, hiddenOf(view), false, "en"), view.scene, view.state, "en"),
  );
const widget = () => boxesWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(boxesWidget, stand, params);
const vectors = vectorsWithStart<Json, AnyState, AnyMove>(folder);
const scene = (name: string): Json =>
  (vectors.find((v) => v.name === `${name}.json`)?.vector.scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes.
function handleOf(move: AnyMove): { readonly name: string; readonly args: Json } {
  if (typeof move !== "object" || move === null || Object.keys(move).length !== 1) {
    return { name: "", args: {} };
  }
  if ("out" in move) {
    const [color = "", hand] = String(move.out).split("-");
    return { name: "out", args: { color, ...(hand === undefined ? {} : { hand }) } };
  }
  if ("round" in move) return { name: "round", args: { count: move.round } };
  if ("put" in move) return { name: "put", args: { count: move.put } };
  if ("give" in move) return { name: "give", args: { ...move.give } };
  if ("take" in move) return { name: "take", args: { ...move.take } };
  if ("suppose" in move) return { name: "suppose", args: { ...move.suppose } };
  if ("draw" in move) return { name: "draw", args: { count: move.draw } };
  if ("choose" in move) return { name: "choose", args: { option: move.choose } };
  return { name: "", args: {} };
}

fileOfHandles("boxes", file, new Handles(widget()).list(), boxesHandles, { spec });

describe("the arguments of the handles of boxes", () => {
  const handles = new Handles(widget());

  test("take every colour and option of every scene, any draw the kind takes, and nothing past the schema", {
    timeout: 60_000,
  }, () => {
    for (const color of schema.$defs.color.enum) {
      expect(handles.fits("out", { color }), color).toBe(true);
    }
    for (const { name, vector } of vectors) {
      const s = vector.scene as { options?: { id: string }[] };
      for (const option of s.options ?? []) {
        expect(handles.fits("choose", { option: option.id }), name).toBe(true);
      }
    }
    for (const args of [{}, { count: 1 }, { count: 24 }]) {
      expect(handles.fits("draw", args), JSON.stringify(args)).toBe(true);
    }
    for (const [handle, args] of [
      ["out", { color: "black", hand: "left" }],
      ["round", {}],
      ["round", { count: 5 }],
      ["put", { count: 4 }],
      ["give", { box: 1 }],
      ["give", { box: 10, count: 5 }],
      ["take", { box: 2, count: 1 }],
      ["suppose", { fullest: 7 }],
      ["suppose", { emptiest: 6 }],
    ] as const) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(true);
    }
    const past: [string, unknown][] = [
      ["out", { color: "black", hand: "both" }],
      ["round", { count: 0 }],
      ["put", { count: 61 }],
      ["give", {}],
      ["give", { box: 0 }],
      ["give", { box: 11 }],
      ["take", { box: 1, count: 2 }],
      ["suppose", { fullest: 0 }],
      ["suppose", { middle: 3 }],
      ["out", {}],
      ["out", { color: "grey" }],
      ["out", { color: "red", count: 2 }],
      ["draw", { count: 0 }],
      ["draw", { count: 25 }],
      ["draw", { count: 1.5 }],
      ["choose", {}],
      ["choose", { option: "Seven" }],
      ["choose", { option: "abcdefghijklm" }],
      ["show_unlucky", { from: "start" }],
      ["show_answer", { option: "7" }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are the moves of every mode and two showings, all of the class solve", () => {
    expect(boxesHandles.map((h) => h.name)).toEqual([
      ...["out", "draw", "round", "put", "give", "take", "suppose", "choose"],
      ...["show_unlucky", "show_answer"],
    ]);
    expect(boxesHandles.every((h) => h.class === "solve")).toBe(true);
  });
});

describe("the handles of boxes through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", async () => {
    const all = vectorsWithStart<AnyScene, AnyState, AnyMove>(folder);
    expect(all.length).toBeGreaterThan(30);
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(100);
  }, 60_000);

  test("take the key's unluckiest handful out and show the worst luck and the answer at the version", async () => {
    const key = await opened({ scene: scene("boxes-sure-lucky") });
    const out = ["red", "red", "red", "red", "yellow", "yellow"];
    for (const [i, color] of out.entries()) {
      expect(await key.call("out", { color }, i)).toMatchObject({
        outcome: "done",
        version: i + 1,
      });
    }
    const state = { out: { red: 4, yellow: 2 } };
    expect(await key.call("show_unlucky", {}, 6)).toMatchObject({ outcome: "done", version: 6 });
    expect(await key.call("show_answer", {}, 6)).toMatchObject({ outcome: "done", version: 6 });
    const read = named("boxes-sure-lucky");
    expect(key.stand().shown).toEqual([
      { showing: unluckyShown(read, state), version: 6 },
      { showing: answerShown(read, state), version: 6 },
    ]);
  });

  test("draw the key's seven balls at once and play the fork's options and a choice", async () => {
    const bag = await opened({ scene: scene("boxes-sure-key") });
    expect(await bag.call("draw", { count: 7 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { out: { red: 4, blue: 1, yellow: 2 } },
    });
    expect(await bag.call("draw", {}, 1)).toMatchObject({
      outcome: "done",
      state: { out: { red: 4, blue: 2, yellow: 2 } },
    });
    const fork = await opened({ scene: scene("boxes-sure-fork") });
    expect(await fork.call("choose", { option: "4" }, 0)).toMatchObject({
      outcome: "done",
      state: { out: {}, chosen: "4" },
    });
    expect(await fork.call("draw", { count: 4 }, 1)).toMatchObject({
      outcome: "done",
      state: { out: { red: 2, green: 1, white: 1 }, chosen: "4" },
    });
    expect(await fork.call("show_answer", {}, 2)).toMatchObject({ outcome: "done" });
    expect(fork.stand().shown.at(-1)?.showing.framed).toEqual(["box-red.2", "option-4"]);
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
    await refused("boxes-look", "show_unlucky", "no-goal");
    await refused("boxes-look", "show_answer", "no-goal");
    await refused("boxes-sure-lucky", "out", "no-colour", { color: "green" });
    await refused("boxes-sure-lucky", "draw", "op-not-in-scene");
    await refused("boxes-sure-lucky", "choose", "op-not-in-scene", { option: "7" });
    await refused("boxes-sure-key", "out", "op-not-in-scene", { color: "red" });
    await refused("boxes-sure-key", "draw", "empty", { count: 10 });
    await refused("boxes-sure-fork", "choose", "no-option", { option: "5" });
    await refused("boxes-sure-fork", "out", "bad-arguments", { color: "grey" });
    const lucky = await opened({ scene: scene("boxes-sure-lucky") });
    await lucky.call("out", { color: "blue" }, 0);
    expect(await lucky.call("show_unlucky", {}, 1)).toMatchObject({ reason: "no-answer" });
    expect(await lucky.call("show_answer", {}, 1)).toMatchObject({ reason: "other-handful" });
  });

  test("lay the brief's hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
    // The riddle, Ключ's four steps, Развилка and the box after it, Шкатулка.
    for (const [name, parts] of [
      ["boxes-sure-riddle", ["in-green"]],
      ["boxes-sure-lucky", ["in-blue"]],
      ["boxes-sure-lucky", ["in-red"]],
      ["boxes-sure-lucky", ["bag"]],
      ["boxes-sure-lucky", ["box-red"]],
      ["boxes-lesson-sure-to-get-fork", ["bag"]],
      ["boxes-lesson-sure-to-get-fork", ["box-green"]],
      ["boxes-lesson-sure-to-get-box", ["in-green"]],
      // The button, which no hint of the brief shows.
      ["boxes-lesson-sure-to-get-fork", ["draw"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
    // The key taken out by taps lays no button.
    const key = await opened({ scene: scene("boxes-sure-lucky") });
    expect(await key.call("highlight", { parts: ["draw"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on the task of Сам in child mode pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("sure-to-get-jar-orange-pumpkin"), mode: "child" });
    const args: { [handle: string]: Json } = {
      out: { color: "green" },
      draw: {},
      give: { box: 1 },
      take: { box: 1 },
      suppose: { fullest: 4 },
      choose: { option: "9" },
    };
    for (const handle of boxesHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["in-green"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().shown).toEqual([]);
  });

  test("on a step that hides options, refuse a choice of one and take a choice of one shown", async () => {
    const step = (hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: {
          scenes: { s: scene("boxes-sure-riddle") },
          steps: [{ scene: "s", moves: [], hidden }],
        },
      });
    const refusal = { outcome: "refused", reason: "bad-arguments" };
    const one = await step(["option-5"]);
    const ids = one
      .stand()
      .parts()
      .map((p) => p.id);
    expect(ids).not.toContain("option-5");
    expect(await one.call("choose", { option: "5" }, 0)).toMatchObject(refusal);
    expect(await one.call("choose", { option: "6" }, 0)).toMatchObject({ outcome: "done" });
    const all = await step(["option-1", "option-2", "option-5", "option-6"]);
    expect(await all.call("choose", { option: "1" }, 0)).toMatchObject(refusal);
  });

  test("play and show in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { riddle: scene("boxes-sure-riddle"), bag: scene("boxes-sure-key") },
        steps: [
          { scene: "riddle", moves: [] },
          { scene: "bag", moves: [] },
        ],
      },
    });
    expect(await lesson.call("out", { color: "green" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { out: { green: 1 }, chosen: null },
    });
    expect(await lesson.call("show_unlucky", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
  });
});
