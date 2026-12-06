// The handles of solids through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; paint, choose and look play every scene
// vector's taps and looks as the rules do; show_answer and show_makers give the panel what they
// read off the scene, or are refused; and on a task's scene in child mode the shell's handles pass
// while the kind's, of the class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { Move, Scene, State } from "../../kinds/solids/kind.ts";
import file from "../../kinds/solids/solids.handles.json" with { type: "json" };
import schema from "../../kinds/solids/solids.schema.json" with { type: "json" };
import { Handles } from "../../shell/handles.ts";
import type {
  Drawing,
  DrawnPart,
  HandleSpec,
  Settings,
  Surface,
  View,
} from "../../shell/widget.ts";
import { fileOfHandles, openShell, playEveryVector, vectorsWithStart } from "../handles.fixture.ts";
import type { Showing, Showings } from "./answer.ts";
import { solidsHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { shown } from "./showing.ts";
import { solidsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
const folder = new URL("../../kinds/solids/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the panel's at the test host's width, and it records
// the highlights and the showings laid, each with its version.
class Stand implements Drawing<Scene, State, Move>, Showings {
  view?: View<Scene, State, Move>;
  readonly highlighted: (readonly string[])[] = [];
  readonly shown: { readonly showing: Showing; readonly version: number }[] = [];
  start(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  show(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  settings(_settings: Settings): void {}
  parts(): readonly DrawnPart[] {
    const view = this.view as View<Scene, State, Move>;
    const l = layout(view.scene, 640, "en");
    return shown(view.scene, view.state, l, "en", null).parts.map((part) => ({
      id: part.id,
      label: part.label,
      box: part.box,
      look: "",
    }));
  }
  size() {
    return { ratio: 2 };
  }
  highlight(parts: readonly string[]): void {
    this.highlighted.push(parts);
  }
  clear(): void {}
  camera(): void {}
  shows(showing: Showing, version: number): void {
    this.shown.push({ showing, version });
  }
}

async function opened(params: Record<string, unknown>) {
  let stand: Stand | undefined;
  const widget = await openShell(
    solidsWidget((_surface: Surface<Move>) => {
      stand = new Stand();
      return stand;
    }),
    params,
  );
  return { ...widget, stand: () => stand as Stand };
}

// The handle that plays a tap or a look: paint, choose or look, its argument the move's. A fill,
// a cube put on or a supposition no handle of these makes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const m = move as Readonly<Record<string, unknown>>;
  if (Object.keys(m).length !== 1) return { name: "", args: {} };
  if ("paint" in m) return { name: "paint", args: { at: m.paint as Json } };
  if ("choose" in m) return { name: "choose", args: { thing: m.choose as Json } };
  if ("look" in m) return { name: "look", args: { from: m.look as Json } };
  return { name: "", args: {} };
}

// The moves of the count, the wall and the dice, which the handles of the lesson of cubes and dice
// will play: a vector that plays one to a state is left out, since its later states stand on it.
const untouched = ["fill", "add", "suppose"];

const scene = (name: string): Json =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: Json }).scene;

fileOfHandles("solids", file, new Handles(solidsWidget(() => new Stand())).list(), solidsHandles, {
  spec,
});

describe("the arguments of the handles of solids", () => {
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as Record<string, Node>;
  // The schema is JSON, which TypeScript reads as a union of its branches.
  const moves = (schema.$defs.move as unknown as { oneOf: { properties: Record<string, Node> }[] })
    .oneOf;
  const ofMove = (name: string) => moves.find((m) => name in m.properties)?.properties[name];

  test("name a square as the kind's move does, a thing as its IDs, a side as its sides", () => {
    const paint = ofMove("paint") as Node;
    expect(props("paint").at).toMatchObject({
      pattern: paint.pattern,
      maxLength: paint.maxLength,
    });
    const thing = new RegExp(props("choose").thing?.pattern as string);
    for (const id of ["a", "back", "ben-2", "0", "6", "20"]) expect(thing.test(id), id).toBe(true);
    for (const id of ["A", "-a", "06", "100", "box-"]) expect(thing.test(id), id).toBe(false);
    expect(props("look").from).toMatchObject({ enum: (ofMove("look") as Node).enum });
    expect(props("show_makers").from).toMatchObject({
      enum: ["front", "back", "left", "right", "top"],
    });
  });

  test("are three moves and two showings, all of the class solve", () => {
    expect(solidsHandles.map((h) => [h.name, h.class])).toEqual([
      ["paint", "solve"],
      ["choose", "solve"],
      ["look", "solve"],
      ["show_answer", "solve"],
      ["show_makers", "solve"],
    ]);
  });
});

describe("the handles of solids through the shell", () => {
  test("play every scene vector's taps and looks as the rules do, in grown-up mode", async () => {
    const vectors = vectorsWithStart<Scene, State, Move>(folder).filter(({ vector }) =>
      vector.sequences.every((sequence) =>
        sequence.every(
          (step) =>
            step.state === undefined ||
            Object.keys(step.move as object).every((op) => !untouched.includes(op)),
        ),
      ),
    );
    const played = await playEveryVector(vectors, () => solidsWidget(() => new Stand()), handleOf);
    expect(played).toBeGreaterThan(60);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const widget = await opened({ scene: scene("views-tall-one-at-back"), mode: "child" });
    const args: Record<string, Json> = {
      paint: { at: "view-front-1-1" },
      choose: { thing: "d" },
      look: { from: "back" },
      show_makers: { from: "front" },
    };
    for (const handle of solidsHandles) {
      expect(await widget.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject(
        { outcome: "refused", version: 0, reason: "not-allowed" },
      );
    }
    expect(await widget.call("highlight", { parts: ["back-2", "view-q"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(widget.stand().highlighted.at(-1)).toEqual(["back-2", "view-q"]);
    expect(widget.stand().shown).toEqual([]);
  });

  test("show the answer and what makes a view, each with the version it was made at", async () => {
    const widget = await opened({ scene: scene("views-tall-one-at-back") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(widget.stand().shown.at(-1)).toMatchObject({
      showing: { things: ["box-d"] },
      version: 0,
    });
    expect(await widget.call("paint", { at: "view-front-1-1" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
    });
    expect(await widget.call("show_makers", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(widget.stand().shown.at(-1)).toEqual({
      showing: {
        things: [],
        squares: {},
        makers: ["front-1", "back-2", "front-3"],
        faded: ["front-2"],
      },
      version: 1,
    });
    await widget.call("show_makers", { from: "top" }, 1);
    expect(widget.stand().shown.at(-1)?.showing.makers).toEqual([
      "back-2",
      "front-1",
      "front-2",
      "front-3",
    ]);
  });

  test("refuse a showing with nothing to show, and a tap or a look the rules refuse", async () => {
    const refused = async (name: string, handle: string, reason: string, args: Json = {}) => {
      const widget = await opened({ scene: scene(name) });
      expect(await widget.call(handle, args, 0), `${name} ${handle}`).toMatchObject({
        outcome: "refused",
        reason,
      });
      expect(widget.stand().shown).toEqual([]);
    };
    await refused("solids-lesson-fork", "show_answer", "no-goal");
    await refused("solids-cubes-plan", "show_answer", "no-thing");
    await refused("solids-lesson-fork", "show_makers", "no-side");
    await refused("cubes-and-dice-die-bottom", "show_makers", "no-building", { from: "front" });
    await refused("solids-lesson-key", "paint", "no-part", { at: "view-front-4-1" });
    await refused("solids-lesson-key-from-above", "paint", "not-to-paint", {
      at: "view-front-1-1",
    });
    await refused("solids-lesson-key", "choose", "not-in-box", { thing: "e" });
    await refused("solids-lesson-key", "look", "op-not-in-scene", { from: "back" });
    await refused("solids-lesson-fork", "look", "bad-arguments", { from: "top" });
    await refused("solids-lesson-key", "show_makers", "bad-arguments", { from: "below" });
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("solids-lesson-fork") },
        steps: [{ scene: "fork", moves: [] }],
      },
    });
    expect(await widget.call("look", { from: "back" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { painted: {}, chosen: null, eye: "back" },
    });
    expect(await widget.call("show_makers", { from: "back" }, 1)).toMatchObject({
      outcome: "done",
      version: 1,
    });
    expect(widget.stand().shown.at(-1)?.showing.makers).toEqual(["back-3", "front-2", "back-1"]);
    expect(await widget.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { painted: {}, chosen: null, eye: null },
    });
  });
});
