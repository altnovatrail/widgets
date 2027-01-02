// The handles of logic through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own, its arguments the kind's schema's; choose,
// fill and suppose play every scene vector as the rules do; show_step and show_answer give the
// panel what they read off the scene, or are refused; a hint is a highlight of a part the panel
// lays; on a task's scene in child mode the shell's handles pass while the kind's, of the class
// solve, are refused; and the learner's own supposition is refused with its button hidden, as an item among the options a lesson's step hides is refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { Move, Scene, State } from "../../kinds/logic/kind.ts";
import file from "../../kinds/logic/logic.handles.json" with { type: "json" };
import schema from "../../kinds/logic/logic.schema.json" with { type: "json" };
import { casesOf } from "../../kinds/logic/truth.ts";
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
import { logicHandles, spec } from "./handles.ts";
import { layout, panelParts } from "./layout.ts";
import { answerShown, type Showing, stepShown } from "./told.ts";
import { jsonOf, named, vectors as read } from "./vectors.fixture.ts";
import { logicWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const folder = new URL("../../kinds/logic/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the layout's at the test host's width, without those
// the lesson's step hides.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) => {
    const l = layout(view.scene, 640, hiddenOf(view));
    return l.alone === null
      ? panelParts(view.scene, l, "en")
      : l.alone.parts({ state: view.state, lang: "en" });
  });

const widget = () => logicWidget(stand);

const opened = (params: Record<string, unknown>) => openStand(logicWidget, stand, params);

const scene = (name: string): Json => jsonOf(name) as Json;

// The handle that plays a move, its arguments the move's: an item chosen is named by `thing`.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const m = move as { readonly [op: string]: Json };
  const [op] = Object.keys(m);
  if (op === "fill" || op === "suppose" || op === "assume" || op === "drop")
    return { name: op, args: m[op] as Json };
  if (op === "ties" || op === "heard") return { name: op, args: m[op] as Json };
  if (op === "choose") return { name: op, args: { thing: m.choose as Json } };
  return { name: "", args: {} };
}

fileOfHandles("logic", file, new Handles(widget()).list(), logicHandles, { spec });

describe("the arguments of the handles of logic", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const handles = new Handles(widget());

  test("name a member as the kind's schema does, and a place or a card beside it", () => {
    const { pattern, maxLength } = schema.$defs["member-id"];
    const member = pattern.slice(1, -1);
    expect(props("fill").thing).toMatchObject({ type: "string", pattern, maxLength });
    expect(props("fill").at).toMatchObject({ pattern: `^(${member}|[1-5])$`, maxLength });
    expect(props("assume").at).toMatchObject({ pattern: "^[1-5]$" });
    expect(props("choose").thing).toMatchObject({ pattern: `^(${member}|[0-9])$`, maxLength });
    const pairs = props("suppose").pairs as { [keyword: string]: Node };
    expect(pairs.propertyNames).toMatchObject({ pattern, maxLength });
    expect(pairs.additionalProperties).toMatchObject({ pattern: props("fill").at?.pattern });
    expect(props("suppose").case).toMatchObject({
      pattern: schema.$defs["case-id"].pattern,
      maxLength: schema.$defs["case-id"].maxLength,
    });
    expect(new RegExp(schema.$defs.place.pattern).source).toBe("^(1|2|3|4|5)$");
  });

  test("take every member, place and item of every scene vector, and nothing past the schema", {
    timeout: 60_000,
  }, () => {
    for (const { file: name, scene: s } of read) {
      for (const who of s.who) {
        for (const what of s.what) {
          expect(handles.fits("fill", { at: what.id, thing: who.id }), name).toBe(true);
          // Beside a row the box holds names alone, so a place is a slot, never a member put there.
          expect(handles.fits("fill", { at: who.id, thing: what.id }), name).toBe(s.row === null);
          expect(handles.fits("suppose", { pairs: { [who.id]: what.id } }), name).toBe(true);
        }
        for (const { id } of [...s.second, ...s.third]) {
          expect(handles.fits("suppose", { pairs: { [who.id]: id } }), name).toBe(true);
        }
      }
      for (const { id } of s.truth === null ? [] : casesOf(s.truth)) {
        expect(handles.fits("suppose", { case: id }), name).toBe(true);
      }
      for (const item of s.box) expect(handles.fits("choose", { thing: item }), name).toBe(true);
    }
    const past: [string, Json][] = [
      ["fill", { at: "6", thing: "kit" }],
      ["fill", { at: "drum", thing: "1" }],
      ["fill", { at: "drum", thing: "Kit" }],
      ["fill", { at: "drum", thing: "a-name-too-long" }],
      ["fill", { at: "drum" }],
      ["choose", { thing: "10" }],
      ["choose", { thing: "box-kit", more: 1 }],
      ["suppose", {}],
      ["suppose", { case: "a" }],
      ["suppose", { case: "in-A" }],
      ["suppose", { pairs: {} }],
      ["suppose", { pairs: { Kit: "drum" } }],
      ["suppose", { pairs: { kit: "6" } }],
      ["suppose", { pairs: { kit: 1 } }],
      ["suppose", { case: "lie-6" }],
      ["assume", {}],
      ["assume", { at: "6" }],
      ["drop", { at: "1" }],
      ["show_step", { n: 0 }],
      ["show_step", { n: 101 }],
      ["show_step", { n: 1.5 }],
      ["show_step", {}],
      ["show_answer", { n: 1 }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are of a picture of its own the kind's very moves of it", () => {
    const defs = schema.$defs as unknown as { readonly [name: string]: Node };
    /** A schema of a move with each reference of its kind's written out. */
    const whole = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(whole);
      if (typeof value !== "object" || value === null) return value;
      const { $ref, ...own } = value as Node;
      const of = typeof $ref === "string" ? defs[$ref.split("/").at(-1) as string] : undefined;
      const { description: _, ...referred } = of ?? {};
      return Object.fromEntries(
        Object.entries({ ...own, ...referred }).map(([name, inner]) => [name, whole(inner)]),
      );
    };
    const moves = (defs.move?.oneOf ?? []) as readonly {
      readonly properties: { readonly [name: string]: unknown };
    }[];
    for (const name of ["ties", "heard"]) {
      const move = moves.find(({ properties }) => name in properties)?.properties[name];
      expect(specs.find((h) => h.name === name)?.inputSchema, name).toEqual(whole(move));
    }
  });

  test("are seven moves and two showings, all of the class solve", () => {
    expect(logicHandles.map((h) => [h.name, h.class])).toEqual([
      ["choose", "solve"],
      ["fill", "solve"],
      ["suppose", "solve"],
      ["assume", "solve"],
      ["drop", "solve"],
      ["ties", "solve"],
      ["heard", "solve"],
      ["show_step", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of logic through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const vectors = vectorsWithStart<Scene, State, Move>(folder);
    expect(await playEveryVector(vectors, widget, handleOf)).toBeGreaterThan(60);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("who-has-what-hat-scarf-umbrella"), mode: "child" });
    const args: { [handle: string]: Json } = {
      choose: { thing: "umbrella" },
      fill: { at: "yuki", thing: "hat" },
      suppose: { pairs: { yuki: "hat" } },
      assume: { at: "1" },
      ties: { say: "can" },
      heard: { next: true },
      show_step: { n: 1 },
    };
    for (const handle of logicHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["row:yuki", "col:hat"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().highlighted.at(-1)).toEqual(["row:yuki", "col:hat"]);
    expect(task.stand().shown).toEqual([]);
  });

  test("show a step and the answer, each at the version it is made at", async () => {
    const key = await opened({ scene: scene("logic-lesson-key") });
    expect(await key.call("fill", { at: "kite", thing: "zuri" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { pairs: { zuri: "kite" }, chosen: null },
    });
    expect(await key.call("show_step", { n: 2 }, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(await key.call("show_answer", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    const read = named("logic-lesson-key");
    expect(key.stand().shown).toEqual([
      { showing: stepShown(read, 2), version: 1 },
      { showing: answerShown(read), version: 1 },
    ]);
    expect(key.stand().shown[0]?.showing.step).toEqual({ n: 2, by: [1] });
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
    await refused("logic-no-goal", "show_answer", "no-goal");
    await refused("logic-lesson-fork", "show_answer", "no-goal");
    await refused("logic-lesson-fork", "show_step", "no-goal", { n: 1 });
    await refused("who-has-what-treats-undecided", "show_step", "no-steps", { n: 1 });
    await refused("logic-cases", "show_step", "nothing-to-mark", { n: 1 });
    await refused("logic-lesson-key", "show_step", "no-step", { n: 5 });
    await refused("logic-lesson-key", "show_step", "bad-arguments", { n: 0 });
    await refused("logic-lesson-key", "fill", "no-slot", { at: "kit", thing: "drum" });
    await refused("logic-lesson-key", "fill", "not-in-box", { at: "drum", thing: "abe" });
    await refused("logic-lesson-riddle", "fill", "op-not-in-scene", { at: "cat", thing: "nia" });
    await refused("logic-lesson-fork", "fill", "given", { at: "4", thing: "mae" });
    await refused("logic-lesson-key", "fill", "bad-arguments", { at: "slot:drum", thing: "kit" });
    await refused("logic-lesson-key", "choose", "not-in-box", { thing: "drum" });
    await refused("logic-lesson-key", "choose", "bad-arguments", { thing: "box-kit!" });
    await refused("logic-lesson-key", "suppose", "op-not-in-scene", { pairs: { kit: "drum" } });
    await refused("logic-lesson-fork", "suppose", "given", { pairs: { una: "1" } });
    await refused("logic-lesson-fork", "suppose", "no-member", { pairs: { abe: "1" } });
    await refused("logic-lesson-fork", "suppose", "twice", { pairs: { mae: "1", teo: "1" } });
    await refused("logic-lesson-fork", "suppose", "bad-arguments", { pairs: {} });
  });

  test("lay a hint as a highlight of a part the panel lays, and refuse one it does not lay", async () => {
    const key = await opened({ scene: scene("logic-lesson-key") });
    for (const part of ["row:zuri", "col:kite", "row:kit", "col:drum"]) {
      expect(await key.call("highlight", { parts: [part] }, 0), part).toMatchObject({
        outcome: "done",
      });
      expect(key.stand().highlighted.at(-1)).toEqual([part]);
    }
    expect(await key.call("highlight", { parts: ["3"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    const fork = await opened({ scene: scene("logic-lesson-fork") });
    expect(await fork.call("highlight", { parts: ["3"] }, 0)).toMatchObject({ outcome: "done" });
    const riddle = await opened({ scene: scene("logic-lesson-riddle") });
    expect(await riddle.call("highlight", { parts: ["row:otto"] }, 0)).toMatchObject({
      outcome: "done",
    });
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("logic-lesson-fork"), answer: scene("logic-lesson-fork-answer") },
        steps: [
          { scene: "fork", moves: [] },
          { scene: "answer", moves: [] },
        ],
      },
    });
    expect(await lesson.call("suppose", { pairs: { mae: "2" } }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { pairs: {}, chosen: null, supposed: { pairs: { mae: "2" } } },
    });
    expect(await lesson.call("fill", { at: "1", thing: "mae" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { pairs: { mae: "1" } },
    });
    // The fork's scene asks nothing, so it has no answer to show.
    expect(await lesson.call("show_answer", {}, 2)).toMatchObject({
      outcome: "refused",
      reason: "no-goal",
    });
    expect(await lesson.call("reset", {}, 2)).toMatchObject({
      outcome: "done",
      version: 3,
      state: { pairs: {}, chosen: null, supposed: null },
    });
  });

  test("refuse a choice or a fill of an item among the options that the lesson's step hides", async () => {
    const step = async (name: string, hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
      });
    const refused = { outcome: "refused", reason: "bad-arguments" };
    // The fork's step hides the box: a supposition still plays, and no fill of a member does.
    const fork = await step("logic-lesson-fork", ["box"]);
    expect(await fork.call("fill", { at: "1", thing: "mae" }, 0)).toMatchObject(refused);
    expect(await fork.call("suppose", { pairs: { mae: "2" } }, 0)).toMatchObject({
      outcome: "done",
    });
    const one = await step("logic-lesson-fork", ["box-mae"]);
    expect(await one.call("fill", { at: "1", thing: "mae" }, 0)).toMatchObject(refused);
    expect(await one.call("fill", { at: "1", thing: "lio" }, 0)).toMatchObject({
      outcome: "done",
    });
    // A member the box lacks is the rules' to refuse, as with nothing hidden.
    expect(await one.call("fill", { at: "2", thing: "zed" }, 1)).not.toMatchObject(refused);
    // The learner's own supposition goes with its button, which alone would take it back.
    const key = await step("ordering-5-key", ["assume"]);
    expect(await key.call("assume", { at: "1" }, 0)).toMatchObject(refused);
    expect(await key.call("drop", {}, 0)).toMatchObject(refused);
    const open = await opened({ scene: scene("ordering-5-key") });
    expect(await open.call("drop", {}, 0)).toMatchObject({ reason: "nothing-assumed" });
    expect(await open.call("assume", { at: "1" }, 0)).toMatchObject({ outcome: "done" });
    expect(await open.call("drop", {}, 1)).toMatchObject({ outcome: "done" });
    const riddle = await step("logic-lesson-riddle", ["box-otto"]);
    expect(await riddle.call("choose", { thing: "otto" }, 0)).toMatchObject(refused);
    expect(await riddle.call("choose", { thing: "nia" }, 0)).toMatchObject({ outcome: "done" });
    // Of a picture of its own, the button of an answer and that of the next sentence.
    const ties = await step("true-and-false-6-fork", ["can"]);
    expect(await ties.call("ties", { say: "can" }, 0)).toMatchObject(refused);
    expect(await ties.call("ties", { say: "never" }, 0)).toMatchObject({ outcome: "done" });
    const heard = await step("who-knows-what-6-key", ["next"]);
    expect(await heard.call("heard", { cross: "1:1" }, 0)).toMatchObject({ outcome: "done" });
    expect(await heard.call("heard", { next: true }, 1)).toMatchObject(refused);
  });
});
