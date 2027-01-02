// The handles of expr through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own, its arguments the kind's schema's; fill, choose
// and suppose play every chain's scene vector as the rules do; show_run, show_turned and
// show_answer give the panel what they read off the chain, or are refused; a hint is a highlight of
// a part the step lays; a step that hides the turned boxes and the operations refuses a move that
// names one and lays the turned machine in their room; and on a task's scene in child mode the
// shell's handles pass while the kind's, of the class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/expr/expr.handles.json" with { type: "json" };
import schema from "../../kinds/expr/expr.schema.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/expr/kind.ts";
import { letterPart } from "../../kinds/expr/letterSchema.ts";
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
import type { Showing } from "./answer.ts";
import { exprHandles, spec } from "./handles.ts";
import { layout, panelParts } from "./layout.ts";
import { letterLayout } from "./letterLayout.ts";
import { letterPartsOf } from "./letterShown.ts";
import { isDrawn } from "./sample.ts";
import { exprWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const folder = new URL("../../kinds/expr/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the layout's at the test host's width, with what the
// lesson's step hides left out.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) =>
    view.scene.mode === "letter"
      ? letterPartsOf(
          { scene: view.scene, state: view.state },
          letterLayout(view.scene, 640, hiddenOf(view)),
          { lang: "en", chosen: undefined, showing: null, moves: true, refusal: "" },
        )
      : panelParts(view.scene, layout(view.scene, 640, hiddenOf(view)), "en"),
  );

const widget = () => exprWidget(stand);

const opened = (params: Record<string, unknown>) => openStand(exprWidget, stand, params);

const scene = (name: string): Json =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: Json }).scene;

const isNumbers = (put: Json | undefined): put is { number: number } =>
  typeof put === "object" && put !== null && "number" in put;

// The handle that plays a move of a chain, its arguments the move's; a move of rule cards or of a
// walk no handle makes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const m = move as { readonly [op: string]: Json };
  const [op] = Object.keys(m);
  if (op === "fill" || op === "suppose") return { name: op, args: m[op] as Json };
  if (op === "name" || op === "build") return { name: op, args: { at: m[op] as Json } };
  if (op === "add") return { name: op, args: { parts: m.add as Json } };
  if (op === "put" && isNumbers(m.put)) return { name: op, args: m.put };
  if (op === "choose") return { name: op, args: { card: m.choose as Json } };
  return { name: "", args: {} };
}

// The key's steps 1 to 3: the turned boxes and the operations hidden.
const keyHidden = {
  scenes: { key: scene("expr-lesson-key") },
  steps: [
    {
      scene: "key",
      moves: [],
      hidden: ["turn-op-1", "turn-op-2", "box-add-3", "box-take-3", "box-take-5"],
    },
  ],
};

fileOfHandles("expr", file, new Handles(widget()).list(), exprHandles, { spec });

describe("the arguments of the handles of expr", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const defs = schema.$defs;

  test("name a place, a card and a number as the kind's schema does", () => {
    const [signed, factor, word] = defs.op.anyOf as readonly Node[];
    const card = [
      { type: "integer", minimum: defs.number.minimum, maximum: defs.number.maximum },
      { type: "string", pattern: signed?.pattern },
      { type: "string", pattern: factor?.pattern },
      { enum: word?.enum },
    ];
    expect(props("fill").at).toMatchObject({ type: "string", pattern: defs.place.pattern });
    expect(props("fill").card?.oneOf).toMatchObject(card);
    expect(props("choose").card?.oneOf).toMatchObject(card);
    expect(props("suppose").number).toMatchObject(card[0] as Node);
  });

  test("name a box and a number beside a letter as the kind's schema does", () => {
    expect(props("name").at?.pattern).toBe(letterPart);
    expect(props("add").parts).toMatchObject({
      items: { pattern: letterPart },
      minItems: 2,
      maxItems: 2,
    });
    const moves = defs.move.oneOf as unknown as readonly { properties: { [name: string]: Node } }[];
    const build = moves.find((move) => "build" in move.properties)?.properties.build;
    expect(props("build").at?.pattern).toBe(build?.pattern);
    const put = moves.find((move) => "put" in move.properties)?.properties.put as unknown as {
      oneOf: readonly { properties: { number?: Node } }[];
    };
    const { minimum, maximum } = put.oneOf[1]?.properties.number ?? {};
    expect(props("put").number).toMatchObject({ type: "integer", minimum, maximum });
  });

  test("are three moves of a chain, four beside a letter and three showings, all of the class solve", () => {
    expect(exprHandles.map((h) => [h.name, h.class])).toEqual([
      ["fill", "solve"],
      ["choose", "solve"],
      ["suppose", "solve"],
      ["name", "solve"],
      ["add", "solve"],
      ["build", "solve"],
      ["put", "solve"],
      ["show_run", "solve"],
      ["show_turned", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of expr through the shell", () => {
  test("play every chain's scene vector as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const vectors = vectorsWithStart<Scene, State, Move>(folder).filter(({ vector }) =>
      isDrawn(vector),
    );
    expect(await playEveryVector(vectors, widget, handleOf)).toBeGreaterThan(40);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({
      scene: scene("rules-machine-what-went-in-take-four"),
      mode: "child",
    });
    const args: { [handle: string]: Json } = {
      fill: { at: "tile-1", card: 15 },
      choose: { card: 15 },
      suppose: { number: 15 },
      name: { at: "tile-2" },
      add: { parts: ["tile-1", "tile-2"] },
      build: { at: "tile-1-2" },
      put: { number: 15 },
    };
    for (const handle of exprHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["tile-2", "op-1"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().highlighted.at(-1)).toEqual(["tile-2", "op-1"]);
    expect(task.stand().shown).toEqual([]);
  });

  test("show the run, the machine turned round and the answer, each at the version it is made at", async () => {
    const key = await opened({ scene: scene("expr-lesson-key") });
    expect(await key.call("fill", { at: "tile-2", card: 9 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { filled: { "tile-2": 9 }, chosen: null },
    });
    for (const handle of ["show_run", "show_turned", "show_answer"]) {
      expect(await key.call(handle, {}, 1), handle).toMatchObject({ outcome: "done", version: 1 });
    }
    expect(key.stand().shown).toEqual([
      { showing: { run: new Map([["tile-2", 15]]), turned: null, answer: null }, version: 1 },
      { showing: { run: new Map(), turned: [-5, 3], answer: null }, version: 1 },
      {
        showing: { run: new Map(), turned: null, answer: { part: "tile-1", card: 10 } },
        version: 1,
      },
    ]);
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
    await refused("rules-machine-what-went-in-take-four", "show_run", "no-run");
    await refused("rules-machine-lost-sticker", "show_turned", "no-turned");
    await refused("expr-cases", "show_answer", "no-asked");
    for (const handle of ["show_run", "show_turned", "show_answer"]) {
      await refused("rules-two-cards-two-steps", handle, "no-chain");
    }
    await refused("expr-lesson-key", "fill", "given", { at: "tile-3", card: 12 });
    await refused("expr-lesson-key", "fill", "not-in-box", { at: "turn-op-1", card: "+5" });
    await refused("expr-lesson-key", "fill", "wrong-card", { at: "tile-1", card: "+3" });
    await refused("expr-lesson-key", "fill", "no-place", { at: "tile-4", card: 12 });
    await refused("expr-lesson-key", "choose", "not-in-box", { card: 11 });
    await refused("expr-lesson-key", "suppose", "op-not-in-scene", { number: 10 });
    await refused("rules-mouse-eight-runs", "fill", "op-not-in-scene", { at: "tile-1", card: 1 });
    await refused("expr-lesson-fork", "suppose", "bad-arguments", { number: 10_001 });
    await refused("expr-lesson-3-fork", "suppose", "not-a-number", { number: 100 });
    await refused("expr-lesson-key", "fill", "bad-arguments", { at: "box-10", card: 10 });
    await refused("expr-lesson-key", "choose", "bad-arguments", { card: "+10001" });
    await refused("expr-lesson-3-key", "choose", "bad-arguments", { card: "×13" });
    await refused("expr-lesson-3-key", "fill", "not-in-box", { at: "turn-op-1", card: "÷4" });
    await refused("expr-lesson-key", "choose", "bad-arguments", { card: "triple" });
    await refused("expr-double-key", "fill", "wrong-card", { at: "turn-op-1", card: 14 });
  });

  test("show what every box holds and the answer beside a letter, and refuse what is a chain's", async () => {
    const key = await opened({ scene: scene("name-the-unknown-6-own-row") });
    for (const handle of ["show_run", "show_answer"]) {
      expect(await key.call(handle, {}, 0), handle).toMatchObject({ outcome: "done", version: 0 });
    }
    const [run, answer] = key.stand().shown.map(({ showing }) => showing.letter);
    expect(run?.exprs.get("tile-6")).toEqual({ ones: 12, letters: 5 });
    expect(answer).toEqual({ exprs: new Map(), numbers: new Map([["tile-2", 7]]), card: "box-7" });
    expect(await key.call("show_turned", {}, 0)).toMatchObject({ reason: "no-chain" });
    expect(await key.call("put", { number: 7 }, 0)).toMatchObject({ reason: "no-letter" });
    expect(await key.call("choose", { card: 7 }, 0)).toMatchObject({ reason: "op-not-in-scene" });
    const chain = await opened({ scene: scene("expr-lesson-key") });
    expect(await chain.call("name", { at: "tile-1" }, 0)).toMatchObject({
      reason: "op-not-in-scene",
    });
  });

  test("put no number beside a letter whose card the lesson's step hides", async () => {
    const row = scene("name-the-unknown-6-own-row");
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { row },
        steps: [{ scene: "row", moves: [{ name: "tile-2" }], hidden: ["box-9"] }],
      },
    });
    expect(await widget.call("put", { number: 9 }, 0)).toMatchObject({ reason: "bad-arguments" });
    expect(await widget.call("put", { number: 7 }, 0)).toMatchObject({
      outcome: "done",
      state: { named: "tile-2", built: {}, put: 7 },
    });
  });

  test("lay a hint as a highlight of a part the step lays, and refuse one it does not lay", async () => {
    const key = await opened({ scene: scene("expr-lesson-key") });
    expect(await key.call("highlight", { parts: ["op-2"] }, 0)).toMatchObject({ outcome: "done" });
    expect(key.stand().highlighted.at(-1)).toEqual(["op-2"]);
    expect(await key.call("highlight", { parts: ["turn-op-2"] }, 0)).toMatchObject({
      outcome: "done",
    });
    // The turned row is laid from the key's fourth step on.
    const first = await opened({ mode: "child", segment: keyHidden });
    expect(await first.call("highlight", { parts: ["turn-op-2"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on a step that hides the turned boxes and the operations, refuse a move that names one and lay the turned machine in their room", async () => {
    const widget = await opened({ mode: "child", segment: keyHidden });
    const ids = widget
      .stand()
      .parts()
      .map((part) => part.id);
    expect(ids.filter((id) => id.startsWith("turn-op") || id.startsWith("box-take"))).toEqual([]);
    expect(ids).toContain("box-15");
    for (const [handle, args] of [
      ["fill", { at: "turn-op-1", card: "-5" }],
      ["fill", { at: "turn-op-2", card: 15 }],
      ["fill", { at: "tile-1", card: "+3" }],
      ["choose", { card: "-3" }],
    ] as const) {
      expect(await widget.call(handle, args, 0), `${handle} ${JSON.stringify(args)}`).toMatchObject(
        {
          outcome: "refused",
          reason: "bad-arguments",
        },
      );
    }
    // What the step lays plays as ever, and a card the box lacks is the rules' to refuse.
    expect(await widget.call("fill", { at: "tile-2", card: 15 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
    });
    expect(await widget.call("choose", { card: 11 }, 1)).toMatchObject({
      outcome: "refused",
      reason: "not-in-box",
    });
    // The turned machine is the scene's to show, in the room the hidden boxes keep.
    expect(await widget.call("show_turned", {}, 1)).toMatchObject({ outcome: "done" });
    expect(widget.stand().shown.at(-1)?.showing.turned).toEqual([-5, 3]);
  });

  test("on a step that hides the row of options, refuse a move that names any card of it", async () => {
    const widget = await opened({
      mode: "child",
      segment: { ...keyHidden, steps: [{ scene: "key", moves: [], hidden: ["box"] }] },
    });
    const ids = widget
      .stand()
      .parts()
      .map((part) => part.id);
    expect(ids.filter((id) => id === "box" || id.startsWith("box-"))).toEqual([]);
    for (const [handle, args] of [
      ["fill", { at: "tile-2", card: 15 }],
      ["choose", { card: 9 }],
      ["choose", { card: "+3" }],
    ] as const) {
      expect(await widget.call(handle, args, 0), `${handle} ${JSON.stringify(args)}`).toMatchObject(
        { outcome: "refused", reason: "bad-arguments" },
      );
    }
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("expr-lesson-fork") },
        steps: [{ scene: "fork", moves: [] }],
      },
    });
    expect(await lesson.call("suppose", { number: 15 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { filled: {}, chosen: null, supposed: 15 },
    });
    expect(await lesson.call("show_answer", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(lesson.stand().shown.at(-1)).toMatchObject({
      showing: { answer: { part: "tile-1", card: 11 } },
      version: 1,
    });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { filled: {}, chosen: null, supposed: null },
    });
  });
});
