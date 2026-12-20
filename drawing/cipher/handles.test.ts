// The handles of cipher through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own, its arguments the kind's schema's; fill,
// choose and suppose play every scene vector as the rules do; show_lookup and show_answer give the
// panel what they read off the scene, or are refused; the brief's hints are highlights of parts the
// panel lays; and on a task's scene in child mode the shell's handles pass while the kind's, of the
// class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/cipher/cipher.handles.json" with { type: "json" };
import schema from "../../kinds/cipher/cipher.schema.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cipher/kind.ts";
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
import { cipherHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import type { Showing } from "./showings.ts";
import { partsOf } from "./shown.ts";
import { cipherWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const folder = new URL("../../kinds/cipher/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the panel's at the test host's width, with what the
// lesson's step hides left out.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) =>
    partsOf(layout(view.scene, 640, hiddenOf(view)), view.scene, view.state, "en"),
  );

const widget = () => cipherWidget(stand);

const opened = (params: Record<string, unknown>) => openStand(cipherWidget, stand, params);

const scene = (name: string): Json =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: Json }).scene;

// The handle that plays a move, its arguments the move's; what is no move — two operations in one,
// or none —, no handle makes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  if (typeof move !== "object" || move === null) return { name: "", args: {} };
  const m = move as { readonly [op: string]: Json };
  const [op, more] = Object.keys(m);
  if (more !== undefined) return { name: "", args: {} };
  if (op === "fill") return { name: op, args: m[op] as Json };
  if (op === "choose" || op === "suppose") return { name: op, args: { thing: m[op] as Json } };
  return { name: "", args: {} };
}

fileOfHandles("cipher", file, new Handles(widget()).list(), cipherHandles, { spec });

describe("the arguments of the handles of cipher", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const moves = schema.$defs.move.oneOf as unknown as readonly {
    properties: { [op: string]: Node };
  }[];
  const move = (op: string) =>
    moves.find((m) => op in m.properties)?.properties[op] as { properties?: Node } & Node;

  test("name a slot, a line and a thing as the kind's schema of moves does", () => {
    const at = move("fill").properties?.at as Node;
    const line = move("fill").properties?.line as Node;
    expect(props("fill").at).toMatchObject({ type: "string", pattern: at.pattern });
    expect(props("fill").line).toMatchObject({ type: "string", pattern: line.pattern });
    for (const op of ["choose", "suppose"]) {
      expect(props(op).thing).toMatchObject({
        type: "string",
        pattern: move(op).pattern,
        maxLength: move(op).maxLength,
      });
    }
  });

  test("name a code or a letter as the kind's parts are", () => {
    const at = new RegExp(props("show_lookup").at?.pattern as string);
    for (const id of ["note-1", "note-4", "word-1", "word-4"]) expect(at.test(id), id).toBe(true);
    for (const id of ["note-5", "key-1", "read-1", "word"]) expect(at.test(id), id).toBe(false);
  });

  test("are three moves and two showings, all of the class solve", () => {
    expect(cipherHandles.map((h) => [h.name, h.class])).toEqual([
      ["fill", "solve"],
      ["choose", "solve"],
      ["suppose", "solve"],
      ["show_lookup", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of cipher through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const vectors = vectorsWithStart<Scene, State, Move>(folder);
    expect(await playEveryVector(vectors, widget, handleOf)).toBeGreaterThan(40);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("ciphers-note-hen"), mode: "child" });
    const args: { [handle: string]: Json } = {
      fill: { at: "read-1", line: "key-1" },
      choose: { thing: "hen" },
      suppose: { thing: "hen" },
      show_lookup: { at: "note-1" },
    };
    for (const handle of cipherHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["note-1", "key-1"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().highlighted.at(-1)).toEqual(["note-1", "key-1"]);
    expect(task.stand().shown).toEqual([]);
  });

  test("show the lookup, one pair or all, and the answer, each at the version it is made at", async () => {
    const key = await opened({ scene: scene("cipher-key-write") });
    expect(await key.call("fill", { at: "write-1", line: "key-3" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { read: {}, written: { "1": "key-3" }, chosen: null },
    });
    expect(await key.call("show_lookup", { at: "word-4" }, 1)).toMatchObject({
      outcome: "done",
      version: 1,
    });
    for (const handle of ["show_lookup", "show_answer"]) {
      expect(await key.call(handle, {}, 1), handle).toMatchObject({ outcome: "done", version: 1 });
    }
    expect(key.stand().shown).toMatchObject([
      { showing: { pairs: [{ at: "word-4", lines: ["key-6"], n: 8 }] }, version: 1 },
      { showing: { framed: [] }, version: 1 },
      { showing: { pairs: [], framed: [], count: null }, version: 1 },
    ]);
    expect(key.stand().shown[1]?.showing.pairs).toHaveLength(8);
    expect(key.stand().shown[2]?.showing.laid.get("word-4")).toBe("key-6");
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
    await refused("cases", "show_lookup", "no-message");
    await refused("cases", "show_answer", "no-message");
    await refused("cipher-riddle", "show_lookup", "no-pair", { at: "word-1" });
    await refused("cipher-key-read", "fill", "no-slot", { at: "write-1", line: "key-1" });
    await refused("cipher-riddle", "fill", "no-slot", { at: "read-1", line: "key-1" });
    await refused("cipher-cases", "fill", "no-line", { at: "read-1", line: "key-6" });
    await refused("cipher-riddle", "choose", "no-thing", { thing: "bus" });
    await refused("cipher-key-write", "suppose", "not-a-word", { thing: "a" });
    await refused("cases", "suppose", "no-note", { thing: "ant" });
    await refused("cipher-key-read", "fill", "bad-arguments", { at: "read-5", line: "key-1" });
    await refused("cipher-key-read", "fill", "bad-arguments", { at: "read-1", line: "key-7" });
    await refused("cipher-riddle", "choose", "bad-arguments", { thing: "Sun" });
    await refused("cipher-riddle", "show_lookup", "bad-arguments", { at: "key-1" });
  });

  test("lay the brief's hints as highlights of the parts the panel lays", async () => {
    for (const [name, ids] of [
      ["cipher-key-read", ["note-1"]],
      ["cipher-key-read", ["note-3"]],
      ["cipher-key-encode", ["box"]],
      ["cipher-key-write", ["word-4"]],
      ["cipher-fork-top", ["note-2"]],
      ["cipher-riddle", ["note-1"]],
    ] as const) {
      const w = await opened({ scene: scene(name), mode: "child" });
      expect(await w.call("highlight", { parts: [...ids] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(ids);
    }
  });

  test("on a step that hides a thing among the options, or the box, refuse choosing it and play a supposition", async () => {
    const step = (hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: {
          scenes: { fork: scene("cipher-fork-top") },
          steps: [{ scene: "fork", moves: [], hidden }],
        },
      });
    const some = await step(["box-not"]);
    const ids = some
      .stand()
      .parts()
      .map((p) => p.id);
    expect(ids).toContain("box-top");
    expect(ids).not.toContain("box-not");
    expect(await some.call("choose", { thing: "not" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await some.call("suppose", { thing: "not" }, 0)).toMatchObject({
      outcome: "done",
      state: { supposed: "not" },
    });
    expect(await some.call("suppose", { thing: "pot" }, 1)).toMatchObject({
      outcome: "done",
      state: { supposed: "pot" },
    });
    const whole = await step(["box"]);
    expect(
      whole
        .stand()
        .parts()
        .some((p) => p.id.startsWith("box")),
    ).toBe(false);
    expect(await whole.call("choose", { thing: "top" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    // The fork's supposition lays the word under the note, which the step shows.
    expect(await whole.call("suppose", { thing: "top" }, 0)).toMatchObject({
      outcome: "done",
      state: { supposed: "top" },
    });
  });

  test("play a step's own move on a thing it hides: the state keeps it, nothing refused", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("cipher-fork-top") },
        steps: [{ scene: "fork", moves: [{ suppose: "not" }], hidden: ["box"] }],
      },
    });
    expect(lesson.stand().view?.state).toMatchObject({ supposed: "not" });
    expect(
      lesson
        .stand()
        .parts()
        .some((p) => p.id.startsWith("box")),
    ).toBe(false);
  });

  test("suppose, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("cipher-fork-top") },
        steps: [{ scene: "fork", moves: [] }],
      },
    });
    expect(await lesson.call("suppose", { thing: "not" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: null, supposed: "not" },
    });
    expect(await lesson.call("show_lookup", { at: "note-2" }, 1)).toMatchObject({
      outcome: "done",
      version: 1,
    });
    expect(lesson.stand().shown.at(-1)).toMatchObject({
      showing: { pairs: [{ at: "note-2", lines: ["key-2"], n: 2 }] },
      version: 1,
    });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: null },
    });
  });
});
