// The handles of moves through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own; the moves play every scene vector as the rules
// do; the next move, the answer and what a minute does give the panel what they read off the scene
// and the solver, or are refused; a hint is a highlight of a part the panel lays; and on a task's
// scene in child mode the shell's handles pass while the kind's, of the class solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { Move, State } from "../../kinds/moves/kind.ts";
import file from "../../kinds/moves/moves.handles.json" with { type: "json" };
import type { Scene } from "../../kinds/moves/scene.ts";
import { Handles } from "../../shell/handles.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { movesHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { NOTHING, type Showing } from "./showings.ts";
import { partsOf } from "./shown.ts";
import { PLAIN } from "./vectors.fixture.ts";
import { movesWidget } from "./widget.ts";

const folder = new URL("../../kinds/moves/vectors/", import.meta.url);

// A panel that lays nothing: its parts are those of the view at the test host's width.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) => partsOf(view, layout(view.scene, 640), PLAIN));
const widget = () => movesWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(movesWidget, stand, params);
const vectors = vectorsWithStart<Json, State, Move>(folder);
const scene = (name: string): Json =>
  (vectors.find((v) => v.name === `${name}.json`)?.vector.scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  if (Object.keys(move).length !== 1) return { name: "", args: {} };
  if ("fill" in move) return { name: "fill", args: { jug: move.fill } };
  if ("empty" in move) return { name: "empty", args: { jug: move.empty } };
  if ("pour" in move) return { name: "pour", args: move.pour };
  if ("lay" in move) return { name: "lay", args: { way: move.lay } };
  if ("choose" in move) return { name: "choose", args: { number: move.choose } };
  if ("cross" in move) return { name: "cross", args: { riders: move.cross } };
  if ("turn" in move) return { name: "turn", args: move.turn };
  if ("wipe" in move) return { name: "wipe", args: { numbers: move.wipe } };
  if ("minute" in move) return { name: "minute", args: { minutes: move.minute } };
  if ("change" in move) return { name: "change", args: { colors: move.change } };
  if ("rest" in move) return { name: "rest", args: { ...move.rest } };
  if ("meet" in move) return { name: "meet", args: { minutes: move.meet } };
  if ("view" in move) return { name: "view", args: { from: move.view } };
  return { name: "second", args: { seconds: move.second } };
}

fileOfHandles("moves", file, new Handles(widget()).list(), movesHandles, { spec });

test("the arguments take what the kind takes, and nothing past the schema", () => {
  const handles = new Handles(widget());
  const taken: [string, Json][] = [
    ["minute", {}],
    ["minute", { minutes: 60 }],
    ["second", {}],
    ["second", { seconds: 60 }],
    ["pour", { from: "big", to: "small" }],
    ["lay", { way: "small-first" }],
    ["choose", { number: 90 }],
    ["cross", { riders: { rabbit: 2, "big-bear": 1 } }],
    ["turn", { up: 0, down: 12 }],
    ["wipe", { numbers: [0, 20] }],
    ["change", { colors: ["red", "blue"] }],
    ["rest", { gap: 3, is: 0 }],
    ["meet", { minutes: 0 }],
    ["view", { from: "water" }],
  ];
  for (const [handle, args] of taken) expect(handles.fits(handle, args), handle).toBe(true);
  const past: [string, Json][] = [
    ["fill", {}],
    ["fill", { jug: "Big" }],
    ["fill", { jug: "a-very-long-id" }],
    ["pour", { from: "big" }],
    ["minute", { minutes: 0 }],
    ["minute", { minutes: 61 }],
    ["second", { seconds: 0 }],
    ["second", { seconds: 61 }],
    ["show_answer", { from: "start" }],
    ["cross", {}],
    ["wipe", { numbers: [3] }],
    ["wipe", { numbers: [3, 21] }],
    ["cross", { riders: {} }],
    ["cross", { riders: { rabbit: 0 } }],
    ["cross", { riders: { Rabbit: 1 } }],
    ["turn", { up: 1 }],
    ["turn", { up: 13, down: 0 }],
    ["change", { colors: ["red"] }],
    ["rest", { gap: 4, is: 0 }],
    ["rest", { gap: 1 }],
    ["meet", { minutes: 61 }],
    ["view", { from: "bridge" }],
  ];
  for (const [handle, args] of past) {
    expect(handles.fits(handle, args), `${handle} ${JSON.stringify(args)}`).toBe(false);
  }
});

describe("the handles of moves through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", async () => {
    const all = vectorsWithStart<Scene, State, Move>(folder);
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(70);
  }, 60_000);

  test("write the trail of the moves made, and an undo takes its own back", async () => {
    const key = await opened({ scene: scene("moves-pouring-key") });
    await key.call("fill", { jug: "big" }, 0);
    await key.call("pour", { from: "big", to: "small" }, 1);
    expect(key.stand().view?.trail?.moves.map(({ move }) => move)).toEqual([
      { fill: "big" },
      { pour: { from: "big", to: "small" } },
    ]);
    await key.call("undo", {}, 2);
    expect(key.stand().view?.trail?.moves.map(({ move }) => move)).toEqual([{ fill: "big" }]);
  });

  test("show the next move and the answer the solver finds from the state now", async () => {
    const key = await opened({ scene: scene("moves-pouring-key") });
    await key.call("fill", { jug: "big" }, 0);
    expect(await key.call("show_next", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(await key.call("show_answer", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    const [next, answer] = key.stand().shown;
    expect(next).toEqual({
      showing: { ...NOTHING, next: { pour: { from: "big", to: "small" } } },
      version: 1,
    });
    expect(answer?.showing.answer?.path.map(({ state }) => state.holds)).toEqual([
      { small: 3, big: 5 },
      { small: 0, big: 5 },
      { small: 3, big: 2 },
    ]);
    const road = await opened({ scene: scene("moves-motion-fork") });
    expect(await road.call("minute", { minutes: 4 }, 0)).toMatchObject({ state: { minute: 4 } });
    expect(await road.call("show_minute", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await road.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(road.stand().shown.at(-1)?.showing.answer?.path).toHaveLength(10);
    const guess = await opened({ scene: scene("moves-train-riddle") });
    expect(await guess.call("choose", { number: 4 }, 0)).toMatchObject({ state: { chosen: 4 } });
    const train = await opened({ scene: scene("moves-train-key") });
    expect(await train.call("second", { seconds: 6 }, 0)).toMatchObject({ state: { second: 6 } });
    expect(await train.call("show_way", {}, 1)).toMatchObject({ outcome: "done" });
    expect(train.stand().shown.at(-1)?.showing.way).toBe(true);
  });

  test("refuse a showing with nothing to show and a move the rules refuse", async () => {
    const refused = async (name: string, handle: string, reason: string, args: Json = {}) => {
      const w = await opened({ scene: scene(name) });
      expect(await w.call(handle, args, 0), `${name} ${handle}`).toMatchObject({
        outcome: "refused",
        reason,
      });
      expect(w.stand().shown).toEqual([]);
    };
    await refused("moves-jugs-look", "show_next", "no-goal");
    await refused("moves-pouring-fork", "show_answer", "no-goal");
    await refused("moves-pouring-never", "show_answer", "no-answer");
    await refused("moves-motion-past", "show_next", "no-answer");
    await refused("moves-pouring-key", "show_minute", "no-road");
    await refused("moves-pouring-key", "empty", "empty", { jug: "big" });
    await refused("moves-pouring-key", "lay", "op-not-in-scene", { way: "one" });
    await refused("moves-pouring-key", "minute", "not-a-move");
    await refused("moves-motion-key", "minute", "met", { minutes: 8 });
    await refused("moves-boat-key", "cross", "too-many", { riders: { bear: 1, rabbit: 1 } });
    await refused("moves-boat-key", "show_minute", "no-road");
    await refused("moves-train-key", "show_minute", "no-road");
    await refused("moves-train-key", "second", "off", { seconds: 10 });
    await refused("moves-motion-key", "show_way", "no-train");
    await refused("moves-boat-never", "show_next", "no-answer");
    await refused("moves-boat-breaks", "show_next", "no-answer");
    await refused("moves-boat-fork", "show_answer", "no-goal");
    await refused("moves-turned-key", "turn", "not-so-many", { up: 0, down: 3 });
    await refused("moves-turned-never", "show_answer", "no-answer");
  });

  test("lay a hint as a highlight of parts the panel lays, and refuse one it does not lay", async () => {
    for (const [name, parts] of [
      ["moves-pouring-key", ["tap", "jug-big"]],
      ["moves-pouring-key", ["log.0", "level-small"]],
      ["moves-pouring-fork", ["way-small-first"]],
      ["moves-motion-key", ["gap", "log.0.gap", "mover-dog"]],
      ["moves-motion-riddle", ["gap", "number-6"]],
      ["moves-train-riddle", ["train-length", "number-4"]],
      ["moves-train-key", ["place-3", "log.0.rest", "log.1.rest", "log.2.rest"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
    const dry = await opened({ scene: scene("moves-pouring-three-jugs") });
    expect(await dry.call("highlight", { parts: ["tap"] }, 0)).toMatchObject({
      reason: "bad-arguments",
    });
  });

  test("on a task in child mode pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("moves-pouring-measure-4"), mode: "child" });
    const args: { [handle: string]: Json } = {
      fill: { jug: "five" },
      empty: { jug: "five" },
      pour: { from: "five", to: "three" },
      lay: { way: "one" },
      choose: { number: 6 },
      cross: { riders: { rabbit: 1 } },
      turn: { up: 1, down: 0 },
      wipe: { numbers: [9, 6] },
      change: { colors: ["red", "blue"] },
      rest: { gap: 1, is: 0 },
      meet: { minutes: 1 },
      view: { from: "water" },
    };
    for (const handle of movesHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["jug-five"] }, 0)).toMatchObject({
      outcome: "done",
    });
  });
});
