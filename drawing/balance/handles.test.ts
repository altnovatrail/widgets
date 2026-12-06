// The handles of balance through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; choose, order and suppose play every scene
// vector's taps as the rules do; show_steps and show_answer give the panel what they read off the
// scene, or are refused; and on a task's scene in child mode the shell's handles pass while the
// kind's, of the class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/balance/balance.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import { maxPlaces } from "../../kinds/balance/scene.ts";
import { idPattern, maxIdLength } from "../../kinds/line/things.ts";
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
import { balanceHandles, spec } from "./handles.ts";
import { layout, panelParts } from "./layout.ts";
import { isDrawn } from "./sample.ts";
import { balanceWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
const folder = new URL("../../kinds/balance/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the layout's at the test host's width, and it records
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
    return panelParts(view.scene, layout(view.scene, 640, "en"), "en").map((part) => ({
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
    balanceWidget((_surface: Surface<Move>) => {
      stand = new Stand();
      return stand;
    }),
    params,
  );
  return { ...widget, stand: () => stand as Stand };
}

// The handle that plays a tap: choose, order or suppose, its arguments the move's. A move on the
// balances no handle of the panel makes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const m = move as Readonly<Record<string, unknown>>;
  if (Object.keys(m).length !== 1) return { name: "", args: {} };
  if (typeof m.choose === "string") return { name: "choose", args: { option: m.choose } };
  if ("order" in m) return { name: "order", args: m.order as Json };
  if ("suppose" in m) return { name: "suppose", args: m.suppose as Json };
  return { name: "", args: {} };
}

const scene = (name: string): Json =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: Json }).scene;

fileOfHandles(
  "balance",
  file,
  new Handles(balanceWidget(() => new Stand())).list(),
  balanceHandles,
  { spec },
);

describe("the arguments of the handles of balance", () => {
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as Record<string, Node>;

  test("name an option or a thing as the kind's IDs, and a place of the row within its room", () => {
    const id = { type: "string", pattern: idPattern.source, maxLength: maxIdLength };
    expect(props("choose").option).toMatchObject(id);
    expect(props("order").thing).toMatchObject(id);
    expect(props("suppose").thing).toMatchObject(id);
    expect(props("order").at).toMatchObject({ type: "integer", minimum: 1, maximum: maxPlaces });
  });

  test("are three taps and two showings, all of the class solve", () => {
    expect(balanceHandles.map((h) => [h.name, h.class])).toEqual([
      ["choose", "solve"],
      ["order", "solve"],
      ["suppose", "solve"],
      ["show_steps", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of balance through the shell", () => {
  test("play every scene vector's taps as the rules do, in grown-up mode", async () => {
    // The moves of Pip's box have no handle yet, so its scenes are left out with the scenes of moves.
    const vectors = vectorsWithStart<Scene, State, Move>(folder).filter(
      ({ vector }) => isDrawn(vector) && (vector.scene as { box?: unknown }).box === undefined,
    );
    const played = await playEveryVector(vectors, () => balanceWidget(() => new Stand()), handleOf);
    expect(played).toBeGreaterThan(20);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const widget = await opened({ scene: scene("balance-lesson-own"), mode: "child" });
    const args: Record<string, Json> = {
      choose: { option: "robot" },
      order: { at: 1, thing: "robot" },
      suppose: { thing: "robot" },
    };
    for (const handle of balanceHandles) {
      expect(await widget.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject(
        { outcome: "refused", version: 0, reason: "not-allowed" },
      );
    }
    expect(await widget.call("highlight", { parts: ["b1", "b2-left-robot"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(widget.stand().highlighted.at(-1)).toEqual(["b1", "b2-left-robot"]);
    expect(widget.stand().shown).toEqual([]);
  });

  test("show what the balances tell: the heavier pans, and the chain on a row with a place for each thing", async () => {
    const shown = async (name: string, extra: Record<string, Json> = {}) => {
      const widget = await opened({ scene: { ...(scene(name) as object), ...extra } });
      expect(await widget.call("show_steps", {}, 0), name).toMatchObject({
        outcome: "done",
        version: 0,
      });
      return widget.stand().shown.at(-1);
    };
    expect(await shown("balance-lesson-key")).toEqual({
      showing: { pans: ["b1-left", "b2-right"], options: [], row: ["drum", "teddy-bear", "bell"] },
      version: 0,
    });
    expect((await shown("balance-lesson-own"))?.showing.row).toEqual([
      "robot",
      "basketball",
      "teddy-bear",
    ]);
    expect((await shown("balance-lesson-riddle"))?.showing).toEqual({
      pans: ["b1-right", "b2-right"],
      options: [],
      row: [],
    });
    // A row of two places holds no chain of three things; the fork's balances leave two unordered.
    expect((await shown("balance-order-cases"))?.showing.row).toEqual([]);
    const { suppose: _suppose, ...fork } = scene("balance-lesson-fork") as Record<string, Json>;
    const widget = await opened({ scene: { ...fork, order: { places: 3 } } });
    await widget.call("show_steps", {}, 0);
    expect(widget.stand().shown.at(-1)?.showing).toEqual({
      pans: ["b1-right", "b2-left"],
      options: [],
      row: [],
    });
    // A level balance tells by the boot alone on its pan.
    expect((await shown("balance-hat-boot"))?.showing.pans).toEqual(["b1-left"]);
  });

  test("show the answer: the option that answers, untold too, or the chain the goal of the row asks", async () => {
    const answer = async (name: string) => {
      const widget = await opened({ scene: scene(name) });
      expect(await widget.call("show_answer", {}, 0), name).toMatchObject({
        outcome: "done",
        version: 0,
      });
      return widget.stand().shown.at(-1)?.showing;
    };
    expect(await answer("balance-lesson-riddle")).toEqual({
      pans: [],
      options: ["option-ship"],
      row: [],
    });
    expect((await answer("balance-lesson-fork"))?.options).toEqual(["option-untold"]);
    expect(await answer("balance-lesson-key")).toEqual({
      pans: [],
      options: [],
      row: ["drum", "teddy-bear", "bell"],
    });
  });

  test("refuse a showing with nothing to show, and a tap the rules refuse", async () => {
    const refused = async (name: string, handle: string, reason: string, args: Json = {}) => {
      const widget = await opened({ scene: scene(name) });
      expect(await widget.call(handle, args, 0), `${name} ${handle}`).toMatchObject({
        outcome: "refused",
        reason,
      });
      expect(widget.stand().shown).toEqual([]);
    };
    await refused("balance-cases", "show_answer", "no-goal");
    await refused("balance-carrots-rabbit", "show_answer", "no-option");
    await refused("balance-carrots-rabbit", "show_steps", "no-steps");
    // A bead against a star, level, tells nothing.
    const level = {
      ...(scene("balance-cases") as object),
      balances: [{ left: [{ thing: "bead" }], right: [{ thing: "star" }], tilt: "level" }],
    };
    const widget = await opened({ scene: level });
    expect(await widget.call("show_steps", {}, 0)).toMatchObject({ reason: "no-steps" });
    await refused("balance-lesson-key", "choose", "not-an-option", { option: "kite" });
    await refused("balance-lesson-riddle", "order", "op-not-in-scene", { at: 1, thing: "bus" });
    await refused("balance-lesson-riddle", "suppose", "op-not-in-scene", { thing: "bus" });
    await refused("balance-lesson-key", "order", "bad-arguments", { at: 4, thing: "bell" });
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { fork: scene("balance-lesson-fork") },
        steps: [{ scene: "fork", moves: [] }],
      },
    });
    expect(await widget.call("suppose", { thing: "car" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: null, supposed: "car" },
    });
    expect(await widget.call("show_steps", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(widget.stand().shown.at(-1)?.version).toBe(1);
    expect(await widget.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: null, supposed: null },
    });
  });
});
