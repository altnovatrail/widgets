// The handles of tree through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own, its arguments the kind's schema's; the three
// moves play every scene vector as the rules do; the ways and the answer give the panel what they
// read off the scene, or are refused; a hint is a highlight of a part the panel lays, by the brief
// of the lesson of ways; and on a task's scene in child mode the shell's handles pass while the
// kind's, of the class solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { type Move, orderOf, type Scene, type State } from "../../kinds/tree/kind.ts";
import file from "../../kinds/tree/tree.handles.json" with { type: "json" };
import schema from "../../kinds/tree/tree.schema.json" with { type: "json" };
import { Handles } from "../../shell/handles.ts";
import type { HandleSpec } from "../../shell/widget.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { spec, treeHandles } from "./handles.ts";
import { inWays, layout, unlaid } from "./layout.ts";
import { isDrawn } from "./sample.ts";
import { answerShown, type Showing, waysShown } from "./showings.ts";
import { partsOf } from "./shown.ts";
import { folder, named } from "./vectors.fixture.ts";
import { treeWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of the state at the test host's width.
const stand = () =>
  new Stand<Scene, State, Move, Showing>(({ scene, state }) =>
    inWays(scene)
      ? partsOf(layout(scene, 640, orderOf(scene, state)), scene, state, "en")
      : partsOf(unlaid(640, scene.order), scene, state, "en"),
  );
const widget = () => treeWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(treeWidget, stand, params);
const vectors = vectorsWithStart<Json, State, Move>(folder);
// The vectors of the mode of ways: a scene of coins plays its moves by handles of their own.
const ofWays = vectorsWithStart<Scene, State, Move>(folder).filter(({ vector }) => isDrawn(vector));
const scene = (name: string): Json =>
  (vectors.find((v) => v.name === `${name}.json`)?.vector.scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes; a move of coins has no handle yet.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  if (typeof move !== "object" || move === null || Object.keys(move).length !== 1) {
    return { name: "", args: {} };
  }
  if ("grow" in move) return { name: "grow", args: { node: move.grow } };
  if ("grow-all" in move) return { name: "grow_all", args: move["grow-all"] as Json };
  if ("choose" in move) return { name: "choose", args: { option: move.choose } };
  return { name: "", args: {} };
}

fileOfHandles("tree", file, new Handles(widget()).list(), treeHandles, { spec });

describe("the arguments of the handles of tree", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const handles = new Handles(widget());
  const moveOf = (name: string) =>
    (
      schema.$defs.move.oneOf.find((form) => name in form.properties) as unknown as {
        properties: { [name: string]: Node & { properties?: { [name: string]: Node } } };
      }
    ).properties[name];

  test("name a node, an order and an option as the kind's schema does", () => {
    const node = schema.$defs["node-id"];
    expect(props("grow").node).toMatchObject({ pattern: node.pattern, maxLength: node.maxLength });
    expect(props("grow_all").order).toMatchObject({
      enum: moveOf("grow-all")?.properties?.order?.enum,
    });
    expect(props("choose").option).toMatchObject({
      pattern: moveOf("choose")?.pattern,
      maxLength: moveOf("choose")?.maxLength,
    });
    expect(props("show_ways")).toBeUndefined();
    expect(props("show_answer")).toBeUndefined();
  });

  test("take every node and option of every scene, and nothing past the schema", () => {
    for (const { name, vector } of vectors) {
      const s = vector.scene as { options?: { id: string }[] };
      for (const option of s.options ?? []) {
        expect(handles.fits("choose", { option: option.id }), name).toBe(true);
      }
    }
    for (const node of ["root", "bus", "bus.kite", "t.x.h.c.a.b.d.e", "teddy-bear.drum.kite"]) {
      expect(handles.fits("grow", { node }), node).toBe(true);
    }
    expect(handles.fits("grow_all", {})).toBe(true);
    expect(handles.fits("grow_all", { order: "after" })).toBe(true);
    const past: [string, unknown][] = [
      ["grow", {}],
      ["grow", { node: "Bus" }],
      ["grow", { node: "a.b.c.d.e.f.g.h.i" }],
      ["grow", { node: "bus", more: 1 }],
      ["grow_all", { order: "sideways" }],
      ["grow_all", { order: "after", by: 1 }],
      ["choose", {}],
      ["choose", { option: "Six" }],
      ["choose", { option: "abcdefghijklm" }],
      ["show_ways", { order: "any" }],
      ["show_answer", { option: "6" }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are three moves and two showings, all of the class solve", () => {
    expect(treeHandles.map((h) => [h.name, h.class])).toEqual([
      ["grow", "solve"],
      ["grow_all", "solve"],
      ["choose", "solve"],
      ["show_ways", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of tree through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", async () => {
    expect(ofWays.length).toBeGreaterThan(30);
    expect(await playEveryVector(ofWays, widget, handleOf)).toBeGreaterThan(100);
  }, 60_000);

  test("grow the key's rides and show its ways and answer, each at the version it is made at", async () => {
    const key = await opened({ scene: scene("tree-lesson-key") });
    expect(await key.call("show_ways", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    const read = named("tree-lesson-key");
    expect(key.stand().shown).toEqual([
      { showing: waysShown(read, { grown: ["root"] }), version: 0 },
      { showing: answerShown(read, { grown: ["root"] }), version: 0 },
    ]);
    for (const [i, node] of ["bus", "ship", "car"].entries()) {
      expect(await key.call("grow", { node }, i)).toMatchObject({
        outcome: "done",
        version: i + 1,
      });
    }
    expect(await key.call("reset", {}, 3)).toMatchObject({
      outcome: "done",
      version: 4,
      state: { grown: ["root"] },
    });
  });

  test("lay the fork's tree in either order, the option chosen kept, and show its ways", async () => {
    const fork = await opened({ scene: scene("tree-lesson-fork") });
    expect(await fork.call("grow_all", {}, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { order: "any" },
    });
    expect(await fork.call("grow_all", { order: "after" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { grown: ["ada", "bo", "cy", "root"], order: "after" },
    });
    expect(await fork.call("show_ways", {}, 2)).toMatchObject({ outcome: "done" });
    expect(fork.stand().shown.at(-1)?.showing.numbered).toHaveLength(6);
    const stickers = await opened({ scene: scene("enumeration-two-of-five-stickers") });
    expect(await stickers.call("choose", { option: "10" }, 0)).toMatchObject({
      outcome: "done",
      state: { chosen: "10" },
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
    await refused("tree-look", "show_answer", "no-goal");
    await refused("tree-coins-key", "show_ways", "no-ways");
    await refused("tree-coins-key", "show_answer", "no-ways");
    await refused("tree-rules-cases", "show_ways", "other-order");
    await refused("tree-lesson-key-rule", "grow", "op-not-in-scene", { node: "bus" });
    await refused("tree-lesson-key", "grow", "grown", { node: "root" });
    await refused("tree-lesson-key", "grow", "no-node", { node: "bus.kite" });
    await refused("tree-lesson-key", "grow_all", "op-not-in-scene");
    await refused("tree-lesson-key", "choose", "op-not-in-scene", { option: "6" });
    await refused("tree-lesson-riddle", "choose", "no-option", { option: "7" });
    await refused("tree-lesson-riddle", "grow", "bad-arguments", { node: "Frog" });
    const grown = await opened({ scene: scene("tree-lesson-key-grown") });
    for (const [i, node] of ["bus", "ship", "car"].entries()) await grown.call("grow", { node }, i);
    expect(await grown.call("show_answer", {}, 3)).toMatchObject({ reason: "no-answer" });
  });

  test("lay the brief's hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
    for (const [name, parts, grown] of [
      ["tree-lesson-key", ["level-1"], []],
      ["tree-lesson-key", ["bus"], []],
      ["tree-lesson-key", ["bus.kite", "bus.drum"], ["bus", "ship", "car"]],
      ["tree-lesson-key-rule", ["car"], []],
      ["tree-lesson-fork", ["ada"], []],
      ["tree-lesson-box", ["level-1.frog"], []],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      for (const [i, node] of grown.entries()) await w.call("grow", { node }, i);
      expect(await w.call("highlight", { parts: [...parts] }, grown.length), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
    // The key's start lays no leaf yet.
    const key = await opened({ scene: scene("tree-lesson-key") });
    expect(await key.call("highlight", { parts: ["bus.kite"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on the task of Сам in child mode pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("enumeration-two-of-five-stickers"), mode: "child" });
    const args: { [handle: string]: Json } = {
      grow: { node: "star" },
      grow_all: {},
      choose: { option: "10" },
    };
    for (const handle of treeHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["star"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().shown).toEqual([]);
  });

  test("play and show in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { key: scene("tree-lesson-key"), fork: scene("tree-lesson-fork") },
        steps: [
          { scene: "key", moves: [] },
          { scene: "fork", moves: [] },
        ],
      },
    });
    expect(await lesson.call("grow", { node: "bus" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { grown: ["bus", "root"] },
    });
    expect(await lesson.call("show_ways", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
  });
});
