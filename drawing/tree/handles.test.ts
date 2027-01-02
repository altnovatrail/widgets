// The handles of tree through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own, its arguments the kind's schema's; the seventeen
// moves play every scene vector as the rules do; the ways and the answer give the panel what they
// read off the scene, or off the solver's graph of coins, and the counting on what it reads off a
// holder, or are refused; a hint is a highlight of a part the panel lays, by the briefs of the
// lessons of ways and of coins; and on a task's scene in child mode the shell's handles pass while
// the kind's, of the class solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { Move, Scene, State } from "../../kinds/tree/kind.ts";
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
import { hiddenOf } from "../panel.ts";
import { spec, treeHandles } from "./handles.ts";
import { laidFor, partsAt } from "./modes.ts";
import { answerShown, type Showing, waysShown } from "./showings.ts";
import { folder, named } from "./vectors.fixture.ts";
import { treeWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of the state at the test host's width, without
// those the lesson's step hides.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) =>
    partsAt(laidFor(view.scene, 640, view.state, [], hiddenOf(view)), view.scene, view.state, "en"),
  );
const widget = () => treeWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(treeWidget, stand, params);
const vectors = vectorsWithStart<Json, State, Move>(folder);
const scene = (name: string): Json =>
  (vectors.find((v) => v.name === `${name}.json`)?.vector.scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  if (typeof move !== "object" || move === null || Object.keys(move).length !== 1) {
    return { name: "", args: {} };
  }
  if ("grow" in move) return { name: "grow", args: { node: move.grow } };
  if ("grow-all" in move) return { name: "grow_all", args: move["grow-all"] as Json };
  if ("choose" in move) return { name: "choose", args: { option: move.choose } };
  if ("take" in move) return { name: "take", args: { part: move.take } };
  if ("guess" in move) return { name: "guess", args: { value: move.guess } };
  if ("keep" in move && move.keep === true) return { name: "keep", args: {} };
  if ("suppose" in move) {
    const { suppose } = move;
    return {
      name: "suppose",
      args: typeof suppose === "string" ? { count: suppose } : { line: suppose as Json },
    };
  }
  if ("open" in move) return { name: "open", args: {} };
  if ("same" in move) return { name: "same", args: {} };
  if ("turn" in move) return { name: "turn", args: { match: move.turn } };
  if ("lay" in move) return { name: "lay", args: { results: move.lay as Json } };
  if ("swap" in move) return { name: "swap", args: { card: move.swap } };
  if ("all" in move) return { name: "swap_all", args: {} };
  if ("case" in move) return { name: "case", args: { case: move.case } };
  if ("ends" in move) return { name: "ends", args: { count: move.ends } };
  if ("lucky" in move) return { name: "lucky", args: { cell: move.lucky } };
  if ("sum" in move) return { name: "sum", args: { sum: move.sum } };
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
    const [coin, kind] = (props("take").part as { oneOf: Node[] }).oneOf as [Node, Node];
    expect(coin).toMatchObject({ pattern: schema.$defs["coin-part"].pattern });
    expect(kind).toMatchObject({ pattern: schema.$defs["kind-part"].pattern });
    expect(props("guess").value).toMatchObject({
      minimum: moveOf("guess")?.minimum,
      maximum: moveOf("guess")?.maximum,
    });
    const line = schema.$defs.line;
    for (const [name, arg, def] of [
      ["swap", "card", "card"],
      ["case", "case", "case"],
      ["lucky", "cell", "cell"],
    ] as const) {
      expect(props(name)[arg], name).toMatchObject({ pattern: schema.$defs[def].pattern });
    }
    for (const [name, arg] of [
      ["ends", "count"],
      ["sum", "sum"],
    ] as const) {
      const { minimum, maximum } = moveOf(name) as Node;
      expect(props(name)[arg], name).toMatchObject({ minimum, maximum });
    }
    expect(props("suppose").line).toMatchObject({
      minItems: line.minItems,
      maxItems: line.maxItems,
      items: { minimum: line.items.minimum, maximum: line.items.maximum },
    });
    expect(props("suppose").count).toMatchObject({ enum: schema.$defs.claim.enum });
    const { match } = schema.$defs;
    const form = { pattern: match.pattern, maxLength: match.maxLength };
    expect(props("turn").match).toMatchObject(form);
    expect(props("lay").results).toMatchObject({ propertyNames: form });
    expect(props("keep")).toBeUndefined();
    expect(props("open")).toBeUndefined();
    expect(props("same")).toBeUndefined();
    const holder = schema.$defs["holder-id"];
    expect(props("show_count").holder).toMatchObject({
      pattern: holder.pattern,
      maxLength: holder.maxLength,
    });
    expect(props("show_ways")).toBeUndefined();
    expect(props("show_answer")).toBeUndefined();
  });

  test("take every node and option of every scene, and nothing past the schema", {
    timeout: 60_000,
  }, () => {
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
    for (const part of ["purse.3", "A.12", "strip-5"]) {
      expect(handles.fits("take", { part }), part).toBe(true);
    }
    expect(handles.fits("guess", { value: 20 })).toBe(true);
    expect(handles.fits("keep", {})).toBe(true);
    expect(handles.fits("suppose", { line: [1, 4] })).toBe(true);
    expect(handles.fits("suppose", { count: "sets" })).toBe(true);
    expect(handles.fits("turn", { match: "teddy-bear.dog" })).toBe(true);
    expect(handles.fits("lay", { results: { "bee.cat": "draw" } })).toBe(true);
    expect(handles.fits("show_count", {})).toBe(true);
    expect(handles.fits("show_count", { holder: "B" })).toBe(true);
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
      ["take", { part: "tray.1" }],
      ["take", { part: "strip-0" }],
      ["take", { part: "strip-1000" }],
      ["take", { part: "purse" }],
      ["guess", { value: 0 }],
      ["guess", { value: 1000 }],
      ["guess", {}],
      ["keep", { line: [1, 4] }],
      ["suppose", {}],
      ["suppose", { line: [] }],
      ["suppose", { line: [1, 1, 1, 1, 1] }],
      ["suppose", { line: [-1, 4] }],
      ["suppose", { line: [1, 4], count: "sets" }],
      ["suppose", { count: "guess" }],
      ["open", { place: 2 }],
      ["turn", { match: "bee" }],
      ["lay", {}],
      ["lay", { results: { bee: "draw" } }],
      ["show_count", { holder: "Purse" }],
      ["show_ways", { order: "any" }],
      ["show_answer", { option: "6" }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are seventeen moves and three showings, all of the class solve", () => {
    expect(treeHandles.map((h) => [h.name, h.class])).toEqual([
      ["grow", "solve"],
      ["grow_all", "solve"],
      ["choose", "solve"],
      ["take", "solve"],
      ["guess", "solve"],
      ["keep", "solve"],
      ["suppose", "solve"],
      ["open", "solve"],
      ["same", "solve"],
      ["turn", "solve"],
      ["lay", "solve"],
      ["swap", "solve"],
      ["swap_all", "solve"],
      ["case", "solve"],
      ["ends", "solve"],
      ["lucky", "solve"],
      ["sum", "solve"],
      ["show_count", "solve"],
      ["show_ways", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of tree through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", async () => {
    const all = vectorsWithStart<Scene, State, Move>(folder);
    expect(all.length).toBeGreaterThan(50);
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(200);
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
    await refused("tree-places-box", "show_answer", "no-goal");
    await refused("tree-places-key", "same", "op-not-in-scene");
    await refused("tree-places-same", "same", "not-open");
    await refused("tree-places-four", "suppose", "no-claim", { count: "sets" });
    await refused("tree-matches-key", "show_ways", "no-ways");
    await refused("tree-matches-key", "turn", "no-match", { match: "ants.owls" });
    await refused("tree-matches-fill", "turn", "told", { match: "bees.ants" });
    await refused("tree-matches-fork", "lay", "no-result", { results: { "ants.bees": "cats" } });
    await refused("tree-coins-riddle", "show_ways", "no-price");
    await refused("tree-coins-riddle", "show_answer", "no-goal");
    await refused("tree-coins-riddle", "show_count", "no-holder", { holder: "purse" });
    await refused("tree-lesson-key", "show_count", "no-coins");
    await refused("coins-rocket-fewest-any", "show_ways", "too-many");
    await refused("coins-kite-hidden-coin", "show_count", "hidden");
    await refused("tree-coins-key", "take", "no-part", { part: "purse.9" });
    await refused("tree-coins-riddle", "take", "op-not-in-scene", { part: "hand.1" });
    await refused("coins-kite-hidden-coin", "guess", "not-in-strip", { value: 20 });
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
      ["tree-lesson-riddle", ["level-2"], []],
      ["tree-lesson-key", ["bus", "ship", "car"], []],
      ["tree-lesson-key", ["bus"], []],
      ["tree-lesson-key", ["bus.kite", "bus.drum"], ["bus", "ship", "car"]],
      ["tree-lesson-key-rule", ["car"], []],
      ["tree-lesson-fork", ["ada"], []],
      ["tree-lesson-fork", ["ada.bo", "ada.cy", "ada.di"], [{ order: "after" }]],
      ["tree-lesson-box", ["root"], []],
      [
        "tree-lesson-box",
        ["frog.kite", "frog.drum", "frog.balloon", "frog.bell"],
        ["root", "frog", "duck"],
      ],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      for (const [i, move] of grown.entries()) {
        if (typeof move === "string") await w.call("grow", { node: move }, i);
        else await w.call("grow_all", move, i);
      }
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
      take: { part: "hand.1" },
      guess: { value: 5 },
      suppose: { line: [1, 4] },
      turn: { match: "bee.cat" },
      lay: { results: {} },
      swap: { card: "ann.bo.cy" },
      case: { case: "5" },
      ends: { count: 4 },
      lucky: { cell: "cell-4-6" },
      sum: { sum: 10 },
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

  test("on a step that hides options, refuse a choice of one and take a choice of one shown", async () => {
    const step = (name: string, hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
      });
    const refusal = { outcome: "refused", reason: "bad-arguments" };
    const riddle = await step("tree-lesson-riddle", ["option-6"]);
    const ids = riddle
      .stand()
      .parts()
      .map((p) => p.id);
    expect(ids).not.toContain("option-6");
    expect(await riddle.call("choose", { option: "6" }, 0)).toMatchObject(refusal);
    expect(await riddle.call("choose", { option: "4" }, 0)).toMatchObject({ outcome: "done" });
    const coins = await step("tree-coins-key", ["option-2", "option-3", "option-4", "option-6"]);
    expect(await coins.call("choose", { option: "4" }, 0)).toMatchObject(refusal);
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

describe("the handles of tree's coins through the shell", () => {
  test("take the key's payment, try a value on the hidden coin, and show the ways and the answer", async () => {
    const key = await opened({ scene: scene("tree-coins-key") });
    expect(await key.call("show_ways", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(key.stand().shown.map(({ showing }) => [showing.rows, showing.faded])).toEqual([
      [
        [
          [5, 2, 1],
          [5, 1, 1, 1],
        ],
        [],
      ],
      [[], [5, 2, 1]],
    ]);
    for (const [i, part] of ["purse.3", "purse.1", "purse.6"].entries()) {
      expect(await key.call("take", { part }, i)).toMatchObject({
        outcome: "done",
        version: i + 1,
      });
    }
    expect(await key.call("take", { part: "purse.1" }, 3)).toMatchObject({
      outcome: "done",
      state: { taken: { purse: [5, 5, 2, 1] } },
    });
    expect(await key.call("show_answer", {}, 4)).toMatchObject({ reason: "other-payment" });
    const hidden = await opened({ scene: scene("coins-kite-hidden-coin") });
    expect(await hidden.call("guess", { value: 5 }, 0)).toMatchObject({
      outcome: "done",
      state: { guess: 5 },
    });
    expect(await hidden.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(hidden.stand().shown.at(-1)?.showing).toMatchObject({ value: 5, framed: ["option-5"] });
  });

  test("count the riddle's hand, and the most of four purses", async () => {
    const riddle = await opened({ scene: scene("tree-coins-riddle") });
    expect(await riddle.call("show_count", { holder: "hand" }, 0)).toMatchObject({
      outcome: "done",
    });
    expect(riddle.stand().shown.at(-1)?.showing.counted).toEqual(["hand"]);
    const most = await opened({ scene: scene("coins-four-purses-most") });
    expect(await most.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(most.stand().shown.at(-1)?.showing.framed).toEqual(["holder-B", "option-B"]);
  });

  test("lay the brief's hints of coins as highlights of parts the panel lays", async () => {
    for (const [name, parts] of [
      ["tree-coins-key", ["tag-boat"]],
      ["tree-coins-key", ["tray"]],
      ["tree-coins-fork", ["hand.1"]],
      ["tree-coins-box", ["holder-hand"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
  });

  test("play the fork's coin of 2 and show the rest of the fewest, refused after the coin of 5", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("tree-coins-fork") },
        steps: [{ scene: "fork", moves: [] }],
      },
    });
    expect(await lesson.call("take", { part: "hand.3" }, 0)).toMatchObject({
      outcome: "done",
      state: { taken: { hand: [2] } },
    });
    expect(await lesson.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(lesson.stand().shown.at(-1)?.showing).toMatchObject({
      faded: [2, 2, 2],
      framed: ["option-4"],
    });
    expect(await lesson.call("undo", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("take", { part: "hand.1" }, 2)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("show_answer", {}, 3)).toMatchObject({ reason: "other-payment" });
  });
});
