// The handles of games through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own; the moves play every scene vector as the rules
// do; the showings give the panel what they read off the game, or are refused; a hint is a highlight
// of a part the panel lays; and on a task's scene in child mode the shell's handles pass while the
// kind's, of the class solve, are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/games/games.handles.json" with { type: "json" };
import type { State } from "../../kinds/games/kind.ts";
import { type AnyMove, type AnyScene, type AnyState, isPlaces } from "../../kinds/games/modes.ts";
import type { PlacesState } from "../../kinds/games/placesKind.ts";
import { Handles } from "../../shell/handles.ts";
import {
  fileOfHandles,
  openStand,
  playEveryVector,
  Stand,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { hiddenOf } from "../panel.ts";
import { gamesHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { placesLayout } from "./placesLayout.ts";
import { placesPartsOf } from "./placesShown.ts";
import { NOTHING, type Showing } from "./showings.ts";
import { partsOf } from "./shown.ts";
import { PLAIN } from "./vectors.fixture.ts";
import { gamesWidget } from "./widget.ts";

const folder = new URL("../../kinds/games/vectors/", import.meta.url);

// A panel that lays nothing: its parts are those of the view at the test host's width.
const stand = () =>
  new Stand<AnyScene, AnyState, AnyMove, Showing>((view) => {
    const hidden = hiddenOf(view);
    const over = { ...PLAIN, hidden: new Set(hidden) };
    const { scene } = view;
    return isPlaces(scene)
      ? placesPartsOf(
          { scene, state: view.state as PlacesState },
          placesLayout(scene, 640, hidden),
          over,
        )
      : partsOf({ scene, state: view.state as State }, layout(scene, 640, hidden), over);
  });
const widget = () => gamesWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(gamesWidget, stand, params);
const vectors = vectorsWithStart<Json, AnyState, AnyMove>(folder);
const scene = (name: string): Json =>
  (vectors.find((v) => v.name === `${name}.json`)?.vector.scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes.
function handleOf(move: AnyMove): { readonly name: string; readonly args: Json } {
  if (Object.keys(move).length !== 1) return { name: "", args: {} };
  if ("take" in move) {
    const { take } = move;
    return { name: "take", args: typeof take === "object" ? { ...take } : { count: take } };
  }
  if ("mark" in move) return { name: "mark", args: { number: move.mark } };
  if ("suppose" in move) {
    const { suppose } = move;
    if (typeof suppose !== "object") return { name: "suppose", args: { take: suppose } };
    return { name: "suppose", args: { take: suppose.count, heap: suppose.heap } };
  }
  if ("cover" in move) return { name: "cover", args: { square: move.cover } };
  if ("partner" in move) {
    const { of, ...how } = move.partner;
    return { name: "partner", args: { square: of, ...how } };
  }
  return move.answer === 1 ? { name: "answer", args: {} } : { name: "", args: {} };
}

fileOfHandles("games", file, new Handles(widget()).list(), gamesHandles, { spec });

test("the arguments take what the kind takes, and nothing past the schema", () => {
  const handles = new Handles(widget());
  const taken: [string, Json][] = [
    ["take", { count: 20, heap: 2 }],
    ["answer", {}],
    ["mark", { number: 36 }],
    ["suppose", { take: 1 }],
    ["show_number", { number: 1 }],
    ["cover", { square: 16 }],
    ["partner", { square: 2, by: "level" }],
    ["partner", { square: 2, to: 7 }],
  ];
  for (const [handle, args] of taken) expect(handles.fits(handle, args), handle).toBe(true);
  const past: [string, Json][] = [
    ["take", {}],
    ["take", { count: 0 }],
    ["take", { count: 21, heap: 1 }],
    ["take", { count: 1, heap: 3 }],
    ["answer", { count: 1 }],
    ["mark", { number: 37 }],
    ["suppose", { take: 1.5 }],
    ["show_number", {}],
    ["show_answer", { from: "start" }],
    ["cover", { square: 17 }],
    ["cover", {}],
    ["partner", { square: 2, by: "side" }],
  ];
  for (const [handle, args] of past) {
    expect(handles.fits(handle, args), `${handle} ${JSON.stringify(args)}`).toBe(false);
  }
});

describe("the handles of games through the shell", () => {
  test("play every scene vector as the rules do, in grown-up mode", async () => {
    const all = vectorsWithStart<AnyScene, AnyState, AnyMove>(folder);
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(70);
  }, 60_000);

  test("write the trail of the moves made, and an undo takes a take back with its answer", async () => {
    const key = await opened({ scene: scene("games-heap-8") });
    expect(await key.call("take", { count: 2 }, 0)).toMatchObject({ state: { left: 5 } });
    await key.call("take", { count: 1 }, 1);
    expect(key.stand().view?.trail?.moves.map(({ move }) => move)).toEqual([
      { take: 2 },
      { take: 1 },
    ]);
    expect(await key.call("undo", {}, 2)).toMatchObject({ state: { left: 5, turn: "child" } });
    expect(key.stand().view?.trail?.moves.map(({ move }) => move)).toEqual([{ take: 2 }]);
  });

  test("show the next move, the answer and a number from the state now", async () => {
    const key = await opened({ scene: scene("games-heap-8") });
    await key.call("take", { count: 2 }, 0);
    expect(await key.call("show_next", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(await key.call("show_answer", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(await key.call("show_number", { number: 4 }, 1)).toMatchObject({ outcome: "done" });
    const [next, answer, number] = key.stand().shown;
    expect(next).toEqual({ showing: { ...NOTHING, next: ["take-2"] }, version: 1 });
    expect(answer?.showing.line.map(({ take }) => take)).toEqual([2, 1, 2]);
    expect(number?.showing.number?.leads).toEqual(["number-3", "number-2"]);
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
    await refused("games-look", "show_next", "no-goal");
    await refused("games-win-unreachable", "show_answer", "no-answer");
    await refused("games-riddle-4", "show_number", "no-table", { number: 3 });
    await refused("games-heap-8", "take", "not-allowed", { count: 3 });
    await refused("games-heap-8", "take", "not-a-move", { count: 1, heap: 2 });
    await refused("games-heaps-named", "take", "not-a-move", { count: 1 });
    await refused("games-heaps-named", "take", "not-allowed", { count: 3, heap: 2 });
    await refused("games-heaps-named", "show_number", "no-table", { number: 3 });
    await refused("games-heap-8", "answer", "your-turn");
    await refused("games-heap-8", "suppose", "op-not-in-scene", { take: 1 });
    await refused("games-other-starts", "take", "other-turn", { count: 1 });
    await refused("games-bad-8", "mark", "no-number", { number: 9 });
    await refused("games-places-look", "show_next", "no-goal");
    await refused("games-places-unreachable", "show_answer", "no-answer");
    await refused("games-6-key", "show_number", "no-table", { number: 3 });
    await refused("games-6-key", "cover", "beside", { square: 4 });
    await refused("games-6-key", "cover", "covered", { square: 3 });
    await refused("games-6-key", "answer", "your-turn");
    await refused("games-6-key", "take", "op-not-in-scene", { count: 1 });
    await refused("games-6-key-partner", "partner", "no-partner", { square: 3, by: "level" });
    await refused("games-6-key", "partner", "not-a-move", { square: 3 });
    await refused("games-6-key", "partner", "not-a-move", { square: 3, by: "turn", to: 7 });
    await refused("games-places-other-starts", "cover", "other-turn", { square: 8 });
    await refused("games-heap-8", "cover", "op-not-in-scene", { square: 1 });
  });

  test("refuse a showing and a mark on what the lesson's step hides", async () => {
    const step = (name: string, hidden: readonly string[]) =>
      opened({
        mode: "grown_up",
        segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
      });
    const key = await step("games-heap-8", ["log", "table"]);
    const refused = (reason: string) => ({ outcome: "refused", reason });
    expect(await key.call("show_answer", {}, 0)).toMatchObject(refused("log-hidden"));
    expect(await key.call("show_number", { number: 4 }, 0)).toMatchObject(refused("table-hidden"));
    expect(await key.call("mark", { number: 3 }, 0)).toMatchObject(refused("table-hidden"));
    expect(await key.call("show_next", {}, 0)).toMatchObject({ outcome: "done" });
    const bad = await step("games-bad-8", ["table"]);
    expect(await bad.call("show_next", {}, 0)).toMatchObject(refused("table-hidden"));
    expect(await bad.call("show_answer", {}, 0)).toMatchObject(refused("table-hidden"));
    const cells = await step("games-strip-bad", ["table"]);
    expect(await cells.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
  });

  test("refuse a take, the opponent's turn and a showing on a button the lesson's step hides", async () => {
    const step = (name: string, hidden: readonly string[]) =>
      opened({
        mode: "grown_up",
        segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
      });
    const refused = { outcome: "refused", reason: "button-hidden" };
    const key = await step("games-4-key", ["take-1"]);
    expect(await key.call("show_next", {}, 0)).toMatchObject(refused);
    expect(await key.call("take", { count: 1 }, 0)).toMatchObject(refused);
    // A number the rule does not take has no button to hide: the rules say why.
    expect(await key.call("take", { count: 3 }, 0)).toMatchObject({ reason: "not-allowed" });
    expect(await key.call("mark", { number: 3 }, 0)).toMatchObject({ outcome: "done" });
    expect(await key.call("take", { count: 2 }, 1)).toMatchObject({ state: { left: 3 } });
    const first = await step("games-4-tulips", ["take-2"]);
    expect(await first.call("show_answer", {}, 0)).toMatchObject(refused);
    const other = await step("games-other-starts", ["answer"]);
    expect(await other.call("answer", {}, 0)).toMatchObject(refused);
    const heaps = await step("games-heaps-named", ["take"]);
    expect(await heaps.call("take", { count: 1, heap: 2 }, 0)).toMatchObject(refused);
    expect(await heaps.call("show_next", {}, 0)).toMatchObject(refused);
    // Its button laid, the opponent takes, and the learner's hidden ones stay so.
    const places = await step("games-places-other-starts", ["answer"]);
    expect(await places.call("answer", {}, 0)).toMatchObject(refused);
    expect(await places.call("show_next", {}, 0)).toMatchObject(refused);
    const takes = await step("games-other-starts", ["take-1", "take-2"]);
    expect(await takes.call("answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(await takes.call("take", { count: 1 }, 1)).toMatchObject(refused);
  });

  test("lay a hint as a highlight of parts the panel lays, and refuse one it does not lay", async () => {
    for (const [name, parts] of [
      ["games-heap-8", ["turn", "left", "take-2", "number-3"]],
      ["games-heap-8", ["heap", "thing-8", "log.1.other-took"]],
      ["games-other-starts", ["answer"]],
      ["games-strip-12", ["cell-4", "counter"]],
      ["games-6-key", ["turn", "square-3", "square-7", "out"]],
      ["games-places-other-starts", ["answer", "square-1"]],
      ["games-heaps-named", ["left-1", "heap-2", "heap-2.thing-5", "take", "log.1.child-left-2"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
    const none = await opened({ scene: scene("games-heap-8") });
    expect(await none.call("highlight", { parts: ["answer"] }, 0)).toMatchObject({
      reason: "bad-arguments",
    });
  });

  test("on a task in child mode pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("games-heap-8"), mode: "child" });
    const args: { [handle: string]: Json } = {
      take: { count: 2 },
      mark: { number: 3 },
      suppose: { take: 2 },
      show_number: { number: 3 },
      cover: { square: 1 },
      partner: { square: 1, to: 2 },
    };
    for (const handle of gamesHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["number-3"] }, 0)).toMatchObject({
      outcome: "done",
    });
  });
});
