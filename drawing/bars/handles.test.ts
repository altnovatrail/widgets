// The handles of bars through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own, its arguments the kind's schema's; the three
// moves play every scene vector of the mode of parts as the rules do; the count in steps and the
// answer give the panel what they read off the scene, or are refused; a hint is a highlight of a
// part the panel lays, by the brief of the lesson of legs and ears; and on a task's scene in child
// mode the shell's handles pass while the kind's, of the class solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/bars/bars.handles.json" with { type: "json" };
import schema from "../../kinds/bars/bars.schema.json" with { type: "json" };
import { countsOf } from "../../kinds/bars/counts.ts";
import { chosenOf, type Move, type Scene, type State } from "../../kinds/bars/kind.ts";
import { Handles } from "../../shell/handles.ts";
import type { HandleSpec } from "../../shell/widget.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { barsHandles, spec } from "./handles.ts";
import { inParts, layout } from "./layout.ts";
import { answerShown, type Showing, stepsShown } from "./showings.ts";
import { partsOf as shownParts } from "./shown.ts";
import { named, vectors } from "./vectors.fixture.ts";
import { barsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of the state at the test host's width.
const partsOf = (scene: Scene, state: State) =>
  inParts(scene)
    ? shownParts(layout(scene, 640, countsOf(scene, state)), scene, chosenOf(scene, state), "en")
    : [];
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) => partsOf(view.scene, view.state));
const widget = () => barsWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(barsWidget, stand, params);
const folder = new URL("../../kinds/bars/vectors/", import.meta.url);
const scene = (name: string): Json =>
  (vectorsWithStart<Json, State, Move>(folder).find((v) => v.name === `${name}.json`)?.vector
    .scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes; a move of things between rows has no handle yet.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  if (typeof move !== "object" || move === null || Object.keys(move).length !== 1) {
    return { name: "", args: {} };
  }
  if ("add" in move) return { name: "add", args: move.add as unknown as Json };
  if ("grow" in move) return { name: "grow", args: move.grow as unknown as Json };
  if ("choose" in move) return { name: "choose", args: { option: move.choose } };
  return { name: "", args: {} };
}

fileOfHandles("bars", file, new Handles(widget()).list(), barsHandles, { spec });

describe("the arguments of the handles of bars", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const handles = new Handles(widget());
  const moveOf = (name: string) =>
    (
      schema.$defs.move.oneOf.find((form) => name in form.properties) as unknown as {
        properties: { [name: string]: { properties?: { [name: string]: Node } } & Node };
      }
    ).properties[name];

  test("name a group, a thing and an option by the kind's schema, a count within its limits", () => {
    const group = schema.$defs.group;
    for (const named of [props("add").to, props("grow").in]) {
      expect(named).toMatchObject({
        type: "string",
        pattern: group.pattern,
        maxLength: group.maxLength,
        not: { enum: group.not.enum },
      });
    }
    expect(props("add").thing).toMatchObject({ pattern: schema.$defs.thing.pattern });
    for (const [name, member] of [
      ["add", "count"],
      ["grow", "count"],
    ] as const) {
      const count = moveOf(name)?.properties?.[member];
      expect(props(name)[member]).toMatchObject({
        type: "integer",
        minimum: count?.minimum,
        maximum: count?.maximum,
      });
    }
    expect(props("choose").option).toMatchObject({
      pattern: moveOf("choose")?.pattern,
      maxLength: moveOf("choose")?.maxLength,
    });
    expect(props("show_steps")).toBeUndefined();
  });

  test("take every pair the scene lets join, its heads and its options, and nothing past the schema", () => {
    for (const { file: name, scene: s } of vectors) {
      for (const add of s.adds) {
        expect(handles.fits("add", { to: add.to, thing: add.thing, count: 20 }), name).toBe(true);
      }
      for (const group of s.groups) {
        if (group.heads !== null) {
          expect(handles.fits("grow", { in: group.id, count: 10 }), name).toBe(true);
        }
      }
      for (const option of s.options ?? []) {
        expect(handles.fits("choose", { option: option.id }), name).toBe(true);
      }
    }
    const past: [string, unknown][] = [
      ["add", { to: "fence", thing: "duck", count: 0 }],
      ["add", { to: "fence", thing: "duck", count: 21 }],
      ["add", { to: "fence", thing: "duck" }],
      ["add", { to: "whole", thing: "duck", count: 1 }],
      ["add", { to: "fence", thing: "Duck", count: 1 }],
      ["add", { to: "fence", thing: "duck", count: 1, more: 1 }],
      ["grow", { in: "fence", count: 11 }],
      ["grow", { in: "fence", count: 1.5 }],
      ["grow", { in: "a-b", count: 1 }],
      ["choose", { option: "" }],
      ["choose", { option: "abcdefghijklm" }],
      ["choose", {}],
      ["show_steps", { group: "fence" }],
      ["show_answer", { option: "5" }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are three moves and two showings, all of the class solve", () => {
    expect(barsHandles.map((h) => [h.name, h.class])).toEqual([
      ["add", "solve"],
      ["grow", "solve"],
      ["choose", "solve"],
      ["show_steps", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of bars through the shell", () => {
  test("play every scene vector of the mode of parts as the rules do, in grown-up mode", async () => {
    const parts = vectorsWithStart<Scene, State, Move>(folder).filter(({ name }) =>
      vectors.some((v) => v.file === name),
    );
    expect(parts.length).toBeGreaterThan(25);
    expect(await playEveryVector(parts, widget, handleOf)).toBeGreaterThan(100);
  }, 60_000);

  test("show the count in steps and the answer of the key, each at the version it is made at, and add the ducks to the lesson's state", async () => {
    const notebook = await opened({ scene: scene("bars-lesson-notebook") });
    expect(await notebook.call("show_steps", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(await notebook.call("show_answer", {}, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    const read = named("bars-lesson-notebook");
    expect(notebook.stand().shown).toEqual([
      { showing: stepsShown(read), version: 0 },
      {
        showing: answerShown(read, { counts: { yard: { dog: 1 }, fence: { duck: 0 } } }),
        version: 0,
      },
    ]);
    expect(await notebook.call("add", { to: "fence", thing: "duck", count: 5 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { counts: { yard: { dog: 1 }, fence: { duck: 5 } }, chosen: null },
    });
    expect(await notebook.call("choose", { option: "5" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { counts: { yard: { dog: 1 }, fence: { duck: 5 } }, chosen: "5" },
    });
    expect(await notebook.call("show_answer", {}, 2)).toMatchObject({ outcome: "done" });
    expect(notebook.stand().shown.at(-1)?.showing).toMatchObject({
      faded: null,
      framed: ["option-5"],
    });
  });

  test("grow the fork's heads and show its answer, the two heads grown ringed", async () => {
    const fork = await opened({ scene: scene("bars-lesson-fork") });
    expect(await fork.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(fork.stand().shown.at(-1)?.showing.framed).toEqual(["fence-1", "fence-2"]);
    expect(await fork.call("grow", { in: "fence", count: 3 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { counts: { fence: { cat: 3, hen: 3 } } },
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
    await refused("bars-no-goal", "show_steps", "no-goal");
    await refused("bars-no-goal", "show_answer", "no-goal");
    await refused("bars-compare-key", "show_steps", "no-steps");
    await refused("bars-compare-key", "show_answer", "no-answer");
    await refused("bars-read-off", "show_answer", "no-answer");
    await refused("bars-lesson-key", "add", "op-not-in-scene", {
      to: "fence",
      thing: "duck",
      count: 1,
    });
    await refused("bars-lesson-notebook", "add", "not-in-scene", {
      to: "yard",
      thing: "duck",
      count: 1,
    });
    await refused("bars-lesson-notebook", "add", "too-many", {
      to: "fence",
      thing: "duck",
      count: 20,
    });
    await refused("bars-lesson-fork", "grow", "no-heads", { in: "fence", count: 7 });
    await refused("bars-lesson-fork", "grow", "not-in-scene", { in: "yard", count: 1 });
    await refused("bars-lesson-notebook", "grow", "op-not-in-scene", { in: "fence", count: 1 });
    await refused("bars-lesson-fork", "choose", "op-not-in-scene", { option: "2" });
    await refused("bars-lesson-key", "choose", "no-option", { option: "6" });
    await refused("bars-lesson-key", "choose", "bad-arguments", { option: "Six" });
  });

  test("lay the brief's hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
    for (const [name, parts] of [
      ["bars-lesson-key", ["yard-1"]],
      ["bars-lesson-key", ["5"]],
      ["bars-lesson-key", ["5-6"]],
      ["bars-lesson-notebook", ["add-fence-duck"]],
      ["bars-lesson-fork", ["fence-1"]],
      ["bars-lesson-riddle", ["yard-1"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
    // The key's first steps keep the button's room but lay no button.
    const key = await opened({ scene: scene("bars-lesson-key") });
    expect(await key.call("highlight", { parts: ["add-fence-duck"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on the task of Сам in child mode pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({
      scene: scene("legs-and-ears-ducks-and-hidden-cows"),
      mode: "child",
    });
    const args: { [handle: string]: Json } = {
      add: { to: "fence", thing: "cow", count: 1 },
      grow: { in: "fence", count: 1 },
      choose: { option: "3" },
    };
    for (const handle of barsHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["pond-1"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().shown).toEqual([]);
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { notebook: scene("bars-lesson-notebook"), fork: scene("bars-lesson-fork") },
        steps: [
          { scene: "notebook", moves: [] },
          { scene: "fork", moves: [] },
        ],
      },
    });
    expect(await lesson.call("add", { to: "fence", thing: "duck", count: 1 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { counts: { yard: { dog: 1 }, fence: { duck: 1 } }, chosen: null },
    });
    expect(await lesson.call("show_steps", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { counts: { yard: { dog: 1 }, fence: { duck: 0 } }, chosen: null },
    });
  });
});
