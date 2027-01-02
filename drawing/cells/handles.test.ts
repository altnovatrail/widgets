// The handles of cells through the shell, in Node with a drawing that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; a handle plays each operation's moves as
// the rules do, every scene vector's moves among them; the solver's showings reach the drawing, at
// a state that shows a count too; the way and the answer of a goal of things and of a strip's end
// are read off a scene seen flat, and refused on the table, as the eye's turn is on the flat panel;
// a task's option is chosen by its handle and its strip tried by the way's; a piece, or a part of
// the sheet, is laid over another, the parts of the sheet are tinted and the copy of the answer's
// cut is ringed; the card is turned and mirrored, the picture of the answer ringed and the card
// laid as the goal asks; a square is filled, its candidates laid, and its lines, candidates and
// answer shown; and on a task's scene in child mode every handle of the class solve is refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/cells/cells.handles.json" with { type: "json" };
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { linePattern } from "../../kinds/cells/line.ts";
import { gridLinePattern } from "../../kinds/cells/lines.ts";
import { OPTION } from "../../kinds/cells/options.ts";
import type { Square } from "../../kinds/cells/polyomino.ts";
import { registry } from "../../kinds/cells/registry.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { Handles } from "../../shell/handles.ts";
import type { Answers, Drawing, DrawnPart, Settings, Surface, View } from "../../shell/widget.ts";
import {
  fileOfHandles,
  openShell,
  playEveryVector,
  type Vector,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { hiddenOf } from "../panel.ts";
import { written } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";
import type { FlatShowing } from "./flatShowing.ts";
import { cellsHandles } from "./handles.ts";
import { picture } from "./picture.ts";
import { isDrawn, isHandled, UNDRAWN, UNHANDLED } from "./sample.ts";
import * as show from "./show.ts";
import type { Showings, Shown, TurnTo } from "./showing.ts";
import { cellsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const read = (url: URL): Node => JSON.parse(readFileSync(url, "utf8")) as Node;
const kindSchema = read(new URL("../../kinds/cells/cells.schema.json", import.meta.url));

// A drawing that lays nothing: its parts are the flat panel's on a scene seen flat, without those
// the lesson's step hides, and the sheet's places on the table; it records the showings.
class Stand implements Drawing<Scene, State, Move>, Showings {
  view?: View<Scene, State, Move>;
  named = 0;
  readonly turned: TurnTo[] = [];
  readonly solved: { shown: Shown; answers: Answers<State, Move>; version: number }[] = [];
  readonly shown: { showing: FlatShowing; version: number }[] = [];
  start(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  show(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  settings(_settings: Settings): void {}
  parts(): readonly DrawnPart[] {
    const view = this.view as View<Scene, State, Move>;
    if (view.scene.view === "flat") {
      const l = flatLayout(view.scene, 640, hiddenOf(view));
      return flatParts(view.scene, view.state, l, "en").map(({ id, label, box, look }) => ({
        id,
        label,
        box,
        look,
      }));
    }
    return picture(view.scene, view.state).places.map((place) => ({
      id: place.name,
      label: place.name,
      box: { x: 0, y: 0, width: 10, height: 10 },
      look: JSON.stringify(place.mark ?? null),
    }));
  }
  size() {
    return { ratio: 1 };
  }
  highlight(): void {}
  clear(): void {}
  camera(): void {}
  names(): void {
    this.named += 1;
  }
  turn(to: TurnTo): void {
    this.turned.push(to);
  }
  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    this.solved.push({ shown, answers, version });
  }
  shows(showing: FlatShowing, version: number): void {
    this.shown.push({ showing, version });
  }
}

async function opened(params: Record<string, unknown>) {
  let stand: Stand | undefined;
  const widget = await openShell(
    cellsWidget((_surface: Surface<Move>) => {
      stand = new Stand();
      return stand;
    }),
    params,
  );
  return { ...widget, stand: () => stand as Stand };
}

// The handle that plays a move, and its arguments.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const [operation] = Object.keys(move) as [string];
  // The tap on a task's option names it by its ID alone.
  if (operation === OPTION) return { name: "option", args: { id: move[operation] as Json } };
  const inner = move[operation] as { readonly [name: string]: Json };
  const parts = Object.keys(inner);
  // The strip's next arrow is the handle of its name, an arrow put the handle of its part.
  if (operation === "strip" && parts.length === 0) return { name: "strip", args: {} };
  // The card's turn takes its quarters alone, its mirror the edge.
  if (operation === "card") {
    const { turn, mirror, ...rest } = inner;
    if (mirror !== undefined) return { name: "mirror", args: { edge: mirror, ...rest } };
    return turn === "clockwise" ? { name: "turn", args: rest } : { name: "", args: {} };
  }
  if (operation === "paper" || operation === "polyomino" || operation === "strip") {
    // A move of paper, of a figure or of the strip that is not one of its parts no handle makes.
    if (parts.length !== 1) return { name: "", args: {} };
    return { name: `${operation}_${parts[0]}`, args: inner[parts[0] as string] as Json };
  }
  return { name: operation, args: inner };
}

// The vectors the drawing draws whose moves all have handles: those of a move played by a tap
// alone would be left out, and none is.
const vectors = vectorsWithStart<Scene, State, Move>(
  new URL("../../kinds/cells/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector) && isHandled(vector));
const vector = (name: string) =>
  vectors.find((v) => v.name === name)?.vector as Vector<Scene, State, Move>;

fileOfHandles(
  "cells",
  file,
  new Handles(cellsWidget(() => new Stand())).list(),
  cellsHandles,
  show,
);

describe("the arguments of the handles of cells", () => {
  test("names a cell, a line, a side, an option and a thing by the patterns of the kind's schema", () => {
    const defs = kindSchema.$defs as {
      cell: { pattern: string };
      side: { pattern: string };
      option: { properties: { id: { pattern: string } } };
      "thing-id": { pattern: string };
    };
    const option = defs.option.properties.id.pattern;
    // A thing's ID is kebab-case as an option's.
    expect(defs["thing-id"].pattern).toBe(option);
    // Paper folds along a slanting line too, a fold of the sheet along the grid's alone.
    const line = JSON.stringify(kindSchema).match(/"pattern":"(\^\(d\[12\][^"]*)"/)?.[1];
    const patterns = new Set<string>();
    const walk = (node: unknown): void => {
      if (typeof node !== "object" || node === null) return;
      for (const [key, value] of Object.entries(node)) {
        if (key === "pattern" && typeof value === "string") patterns.add(value);
        else walk(value);
      }
    };
    for (const handle of cellsHandles) walk(handle.inputSchema);
    expect([...patterns].sort()).toEqual(
      [
        ...[defs.cell.pattern, line, linePattern.source, defs.side.pattern, option],
        gridLinePattern.source,
      ].sort(),
    );
  });

  test("has a handle for the moves of every operation of the registry", { timeout: 60_000 }, () => {
    const moved = new Set(
      vectors.flatMap(({ vector }) =>
        vector.sequences.flat().map((step) => Object.keys(step.move)[0]),
      ),
    );
    const operations = registry.operations
      .map((operation) => operation.name)
      .filter((name) => !UNDRAWN.includes(name) && !UNHANDLED.includes(name));
    for (const operation of operations) expect(moved, operation).toContain(operation);
    const moveHandles = cellsHandles.filter(
      (handle) => handle.class === "solve" && !handle.name.startsWith("show_"),
    );
    // Every move the drawing plays has its handle, the tap on a task's option the last of them.
    expect(UNHANDLED).toEqual([]);
    expect(moveHandles.map((handle) => handle.name)).toEqual([
      ...operations.filter(
        (name) => !["paper", "polyomino", "rectangle", "strip", "card"].includes(name),
      ),
      "rectangle",
      "polyomino_lay",
      "polyomino_lift",
      "paper_fold",
      "paper_punch",
      "paper_unfold",
      "paper_suppose",
      "strip_fill",
      "strip",
      "turn",
      "mirror",
      "option",
    ]);
  });
});

describe("the handles of cells through the shell", () => {
  test("play every scene vector's moves as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const played = await playEveryVector(vectors, () => cellsWidget(() => new Stand()), handleOf);
    expect(played).toBeGreaterThan(20);
  });

  test("refuse every handle of the class solve on a task's scene in child mode", async () => {
    const scene = vector("fold-4x4-a1.json").scene as unknown as Json;
    const widget = await opened({ scene, mode: "child" });
    const args: Record<string, Json> = {
      fold: { line: "v1" },
      paint: { cell: "A2" },
      step: { to: "A2" },
      knight: { to: "B3" },
      bishop: { to: "B2" },
      counter: { to: "A2" },
      sieve: { by: 2 },
      path: { to: "A2" },
      cut: { side: "v1:A" },
      rectangle: { from: "A1", to: "B2" },
      polyomino_lay: { cells: ["A1", "A2"] },
      polyomino_lift: { cell: "A1" },
      paper_fold: { line: "v2", lay: "left" },
      paper_punch: { cell: "A1" },
      paper_suppose: { holes: ["A1"] },
      choose: { cell: "A1" },
      overlay: { card: 2 },
      pile: { leaf: "a" },
      fill: { at: "A1", thing: "owl" },
      candidates: { cell: "A1" },
      count_from: { end: "left" },
      lay_on: { piece: "a" },
      walk_option: { option: "a" },
      factors: { split: 2 },
      lines: { line: "v0" },
      strips: { corner: "on" },
      pinwheel: { lay: "on" },
      pull: { side: "up", by: 10 },
      triangles: { paint: "A1" },
      bounce: { run: "on" },
      shots: { mark: "A1" },
      strip_fill: { at: 1, arrow: "up" },
      mirror: { edge: "right" },
      option: { id: "a" },
      turn_camera: { place: "above" },
    };
    for (const handle of cellsHandles) {
      const answer = await widget.call(handle.name, args[handle.name] ?? {}, 0);
      expect(answer, handle.name).toMatchObject(
        handle.class === "solve"
          ? { outcome: "refused", version: 0, reason: "not-allowed" }
          : { outcome: "done", version: 0 },
      );
    }
    expect(widget.stand().named).toBe(1);
    expect(widget.stand().turned).toEqual([{ place: "above" }]);
    expect(widget.stand().solved).toEqual([]);
    expect(widget.stand().shown).toEqual([]);
  });

  test("show the way and the answer of a goal of things on a scene seen flat, read off the scene", async () => {
    // The way of steps, of a count from an end and of a thing between two; the count's things.
    const shown = async (scene: unknown, handle: string) => {
      const widget = await opened({ scene: scene as Json });
      const answer = await widget.call(handle, {}, 0);
      return answer.outcome === "done" ? widget.stand().shown : answer.reason;
    };
    const key = vector("positions-key.json").scene;
    expect(await shown(key, "show_way")).toEqual([{ showing: { way: [2, 6] }, version: 0 }]);
    expect(await shown(key, "show_answer")).toEqual([{ showing: { answer: [5] }, version: 0 }]);
    const riddle = vector("positions-riddle.json").scene;
    expect(await shown(riddle, "show_way")).toEqual([{ showing: { way: [5, 4, 3] }, version: 0 }]);
    expect(await shown(riddle, "show_answer")).toEqual([{ showing: { answer: [2] }, version: 0 }]);
    const birds = written("positions-birds-between-owl-hen");
    const counted = await shown({ ...birds, view: "flat" }, "show_way");
    expect(counted).toHaveLength(1);
    expect(await shown({ ...birds, view: "flat" }, "show_answer")).toEqual([
      { showing: { answer: (counted as { showing: FlatShowing }[])[0]?.showing.way }, version: 0 },
    ]);
    // On the table no thing is drawn, so nothing is shown there.
    expect(await shown(birds, "show_way")).toBe("not-seen-flat");
    expect(await shown(birds, "show_answer")).toBe("not-seen-flat");
    // No goal, a goal that asks no thing by where it lies, and a goal that names no cell to mark.
    const { goal: _, ...open } = riddle as unknown as Record<string, unknown>;
    expect(await shown(open, "show_way")).toBe("no-goal");
    expect(await shown(vector("paths-fork.json").scene, "show_answer")).toBe("no-position");
    const first = { ...open, goal: { thing_at: { nth: 1, end: "left" } } };
    expect(await shown(first, "show_way")).toBe("nothing-to-show");
    expect(await shown(first, "show_answer")).toEqual([{ showing: { answer: [0] }, version: 0 }]);
    const none = { ...written("thing-count-none"), view: "flat" };
    expect(await shown(none, "show_way")).toBe("nothing-to-show");
    expect(await shown(none, "show_answer")).toBe("nothing-to-show");
  });

  test("play the tap, the strip's moves and the count on a scene seen flat, and refuse the eye's turn there", async () => {
    const key = await opened({ scene: vector("positions-key.json").scene as unknown as Json });
    expect(await key.call("strip", {}, 0)).toMatchObject({ outcome: "refused", reason: "empty" });
    expect(await key.call("strip_fill", { at: 1, arrow: "down" }, 0)).toMatchObject({
      outcome: "done",
      state: { marks: {}, strip_at: 0, strip_filled: { "1": "down" } },
    });
    expect(await key.call("strip_fill", { at: 2, arrow: "left" }, 1)).toMatchObject({
      outcome: "done",
    });
    expect(await key.call("strip", {}, 2)).toMatchObject({
      outcome: "done",
      state: { strip_at: 1 },
    });
    expect(await key.call("strip_fill", { at: 13, arrow: "left" }, 3)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await key.call("choose", { cell: "A1" }, 3)).toMatchObject({
      outcome: "refused",
      reason: "op-not-in-scene",
    });
    expect(await key.call("turn_camera", { place: "above" }, 3)).toMatchObject({
      outcome: "refused",
      reason: "seen-flat",
    });
    expect(key.stand().turned).toEqual([]);
    const riddle = await opened({
      scene: vector("positions-riddle.json").scene as unknown as Json,
    });
    expect(await riddle.call("choose", { cell: "A3" }, 0)).toMatchObject({
      outcome: "done",
      state: { marks: {}, chosen: "A3" },
    });
    expect(await riddle.call("count_from", { end: "right" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "op-not-in-scene",
    });
  });

  test("show the way and the end of a strip, and refuse to play a strip only shown", async () => {
    for (const name of ["paths-key-strip.json", "paths-key-strip-shown.json"]) {
      const key = await opened({ scene: vector(name).scene as unknown as Json });
      expect(await key.call("show_way", {}, 0), name).toMatchObject({ outcome: "done" });
      expect(await key.call("show_answer", {}, 0), name).toMatchObject({ outcome: "done" });
      // The snail's five arrows, A2, A3, B3, C3 and C2, and the tulip it lands on.
      expect(key.stand().shown, name).toEqual([
        { showing: { way: [1, 2, 6, 10, 9] }, version: 0 },
        { showing: { answer: [9] }, version: 0 },
      ]);
      expect(await key.call("show_way", { option: "a" }, 0), name).toMatchObject({
        outcome: "refused",
        reason: "not-an-option",
      });
    }
    const shownOnly = await opened({
      scene: vector("paths-key-strip-shown.json").scene as unknown as Json,
    });
    expect(await shownOnly.call("strip", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "shown",
    });
  });

  test("choose a task's option, try each option's strip off the witness and ring the answer", async () => {
    const riddle = await opened({ scene: vector("paths-riddle.json").scene as unknown as Json });
    expect(await riddle.call("option", { id: "b" }, 0)).toMatchObject({
      outcome: "done",
      state: { marks: {}, option: "b" },
    });
    expect(await riddle.call("option", { id: "z" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "not-an-option",
    });
    expect(await riddle.call("option", { id: "B" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    // B stops on C2 before the rock; with no option named the way is the key's, A's; the trying
    // chooses nothing.
    expect(await riddle.call("show_way", { option: "b" }, 1)).toMatchObject({
      outcome: "done",
      version: 1,
    });
    expect(await riddle.call("show_way", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await riddle.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(riddle.stand().shown.map((s) => s.showing)).toEqual([
      { way: [9], tried: { option: "b", at: 9, fits: false } },
      { way: [4, 0, 1, 2, 3], tried: { option: "a", at: 3, fits: true } },
      { key: "a" },
    ]);
    expect(await riddle.call("show_way", { option: "z" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "not-an-option",
    });
    expect(await riddle.call("show_answer", { option: "b" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    // The fork's piece is stepped by its handle, and the best path leads on from where it stands.
    const fork = await opened({ scene: vector("paths-fork.json").scene as unknown as Json });
    expect(await fork.call("step", { to: "C1" }, 0)).toMatchObject({
      outcome: "done",
      state: { marks: {}, step_at: "C1" },
    });
    expect(await fork.call("show_best_path", {}, 1)).toMatchObject({ outcome: "done" });
    const answers = fork.stand().solved[0]?.answers as Answers<State, Move>;
    expect(answers.distance).toBe(5);
    expect(answers.best.map((stage) => stage.move)).toHaveLength(5);
    expect(answers.best[0]?.move).toEqual({ step: { to: "B1" } });
  });

  test("lay a piece over another or over the hole by its handle, and answer at that state as with none laid", async () => {
    const cases = await opened({ scene: vector("lay-on-cases.json").scene as unknown as Json });
    expect(await cases.call("lay_on", { piece: "b" }, 0)).toMatchObject({
      outcome: "done",
      state: { laid_on: { piece: "b" } },
    });
    expect(await cases.call("lay_on", { piece: "c", on: "b" }, 1)).toMatchObject({
      outcome: "done",
      state: { laid_on: { piece: "c", on: "b" } },
    });
    expect(await cases.call("lay_on", { piece: "z" }, 2)).toMatchObject({
      outcome: "refused",
      reason: "not-a-piece",
    });
    // A part of the sheet is no piece where the scene gives pieces; a form of neither, or of
    // both, the handle does not take.
    expect(await cases.call("lay_on", { part: "a", on: "b" }, 2)).toMatchObject({
      outcome: "refused",
      reason: "not-a-piece",
    });
    const forms: readonly Json[] = [{ on: "b" }, { part: "a" }, { piece: "b", part: "a", on: "c" }];
    for (const args of forms) {
      expect(await cases.call("lay_on", args, 2), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    // The piece laid over is no state of the graph: the solver answers as with none laid.
    expect(await cases.call("show_best_path", {}, 2)).toMatchObject({ outcome: "done" });
    const answers = cases.stand().solved[0]?.answers as Answers<State, Move>;
    expect(answers.distance).toBe(1);
    expect(answers.best.map((stage) => stage.move)).toEqual([
      { polyomino: { lay: { cells: ["B2", "C2", "C3", "C4"] } } },
    ]);
    // Its states are the graph's, as the scene starts the piece laid over.
    expect(answers.best[0]?.state).toMatchObject({ laid_on: null });
    const fork = await opened({ scene: vector("pieces-fork.json").scene as unknown as Json });
    expect(await fork.call("lay_on", { piece: "d", on: "a" }, 0)).toMatchObject({
      outcome: "done",
      state: { laid_on: { piece: "d", on: "a" } },
    });
    expect(await fork.call("show_distance", {}, 1)).toMatchObject({ outcome: "done" });
    expect(fork.stand().solved[0]?.answers.distance).toBe(1);
  });

  test("walk an option's strip by its handle, name its row, and refuse an ID no option has", async () => {
    const fork = await opened({ scene: vector("paths-2-fork.json").scene as unknown as Json });
    expect(await fork.call("walk_option", { option: "b" }, 0)).toMatchObject({
      outcome: "done",
      state: { option_walked: "b" },
    });
    expect(await fork.call("walk_option", { option: "z" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "not-an-option",
    });
    expect(await fork.call("walk_option", {}, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("ring the pieces of the answer and lay a piece faded over the hole, read off the scene", async () => {
    const shown = async (name: string, handle: string, args: Json = {}) => {
      const widget = await opened({ scene: vector(name).scene as unknown as Json });
      const answer = await widget.call(handle, args, 0);
      return answer.outcome === "done" ? widget.stand().shown[0]?.showing : answer.reason;
    };
    // The key's set: C, which fills the hole B2, C2, C3 and C4, by the goal's witness; B tried
    // there leaves a square over and one bare.
    const hole: Square[] = [
      [1, 1],
      [2, 1],
      [2, 2],
      [2, 3],
    ];
    expect(await shown("pieces-key.json", "show_answer")).toEqual({ pieces: ["figure-c"] });
    expect(await shown("pieces-key.json", "show_cover")).toEqual({
      cover: [{ part: "figure-c", squares: hole, over: [], bare: [] }],
    });
    const b = (await shown("pieces-key.json", "show_cover", { piece: "b" })) as FlatShowing;
    expect(b.cover?.map((c) => [c.part, c.over.length, c.bare.length])).toEqual([
      ["figure-b", 1, 1],
    ]);
    expect(await shown("pieces-key.json", "show_cover", { piece: "z" })).toBe("not-a-piece");
    expect(await shown("pieces-key.json", "show_cover", { piece: "B" })).toBe("bad-arguments");
    // The riddle's options: B, turned half round, fills the corner; A leaves one over, one bare.
    expect(await shown("pieces-riddle.json", "show_answer")).toEqual({ pieces: ["option-b"] });
    const fills = (await shown("pieces-riddle.json", "show_cover")) as FlatShowing;
    expect(fills.cover?.map((c) => [c.part, c.squares, c.over, c.bare])).toEqual([
      [
        "option-b",
        [
          [1, 1],
          [1, 2],
          [2, 2],
        ],
        [],
        [],
      ],
    ]);
    const a = (await shown("pieces-riddle.json", "show_cover", { piece: "a" })) as FlatShowing;
    expect(a.cover?.map((c) => [c.over.length, c.bare.length])).toEqual([[1, 1]]);
    // A pair of the set lies where the witness lays each.
    const pair = (await shown("pieces-box-lid-pair.json", "show_cover")) as FlatShowing;
    expect(pair.cover?.map((c) => [c.part, c.squares.length])).toEqual([
      ["figure-c", 4],
      ["figure-e", 2],
    ]);
    // The fork's pieces lie with no board: its answer is the odd piece, and nothing is laid over
    // a hole.
    expect(await shown("pieces-fork.json", "show_answer")).toEqual({ pieces: ["option-d"] });
    expect(await shown("pieces-fork.json", "show_cover")).toBe("no-hole");
    // A count of shapes names no piece; a scene with no pieces, or on the table, shows none.
    expect(await shown("pieces-corner-tiles-rug.json", "show_answer")).toBe("no-position");
    expect(await shown("pieces-corner-tiles-rug.json", "show_cover")).toBe("no-position");
    expect(await shown("pieces-corner-tiles-rug.json", "show_cover", { piece: "a" })).toBe(
      "not-a-piece",
    );
    expect(await shown("paths-riddle.json", "show_cover")).toBe("no-position");
    const table = written("pieces-picture-t-gap");
    const onTable = await opened({ scene: table as Json });
    expect(await onTable.call("show_cover", {}, 0)).toMatchObject({ reason: "not-seen-flat" });
    const { goal: _, ...open } = vector("pieces-key.json").scene as unknown as Record<string, Json>;
    const loose = await opened({ scene: open });
    expect(await loose.call("show_answer", {}, 0)).toMatchObject({ reason: "no-goal" });
    expect(await loose.call("show_cover", { piece: "c" }, 0)).toMatchObject({ outcome: "done" });
  });

  test("lay a part of the mat over another by its handle, tint the parts of the sheet, and ring the copy of the answer's cut", async () => {
    const fork = await opened({ scene: vector("cutting-fork.json").scene as unknown as Json });
    expect(await fork.call("lay_on", { part: "c", on: "a" }, 0)).toMatchObject({
      outcome: "done",
      state: { laid_on: { part: "c", on: "a" } },
    });
    expect(await fork.call("lay_on", { part: "a", on: "a" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "same-part",
    });
    expect(await fork.call("lay_on", { piece: "b", on: "a" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "not-a-part",
    });
    expect(await fork.call("show_parts", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await fork.call("show_answer", {}, 1)).toMatchObject({ reason: "no-goal" });
    expect(fork.stand().shown).toEqual([
      { showing: { tints: [0, 0, 1, 0, 1, 1, 2, 2, 2] }, version: 1 },
    ]);
    // The bar of the key: one part until cut, an option's cut tinted without being made.
    const key = await opened({ scene: vector("cutting-key.json").scene as unknown as Json });
    expect(await key.call("show_parts", {}, 0)).toMatchObject({ reason: "nothing-to-show" });
    expect(await key.call("show_parts", { option: "z" }, 0)).toMatchObject({
      reason: "not-an-option",
    });
    expect(await key.call("show_parts", { option: "B" }, 0)).toMatchObject({
      reason: "bad-arguments",
    });
    expect(await key.call("show_parts", { option: "c" }, 0)).toMatchObject({ outcome: "done" });
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(await key.call("show_way", {}, 0)).toMatchObject({ reason: "no-position" });
    for (const side of ["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"]) {
      await key.call("cut", { side }, key.stand().view?.version ?? 0);
    }
    expect(await key.call("show_parts", {}, 5)).toMatchObject({ outcome: "done", version: 5 });
    const b = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
    expect(key.stand().shown.map((s) => s.showing)).toEqual([
      { tints: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1] },
      { key: "b" },
      { tints: b },
    ]);
    const table = await opened({ scene: written("cutting-ways-zigzag-shape") as Json });
    expect(await table.call("show_parts", {}, 0)).toMatchObject({ reason: "not-seen-flat" });
  });

  test("turn and mirror the card by their handles, ring the picture of the answer and lay the card as the goal asks", {
    timeout: 60_000,
  }, async () => {
    const scene = (name: string) => vector(`mirror-and-turn-${name}.json`).scene as unknown as Json;
    expect(vectors.map((v) => v.name)).toContain("mirror-and-turn-fork.json");
    const fork = await opened({ scene: scene("fork") });
    // The fork's two options: a half turn in one move, and the mirror at the right.
    expect(await fork.call("turn", { quarters: 2 }, 0)).toMatchObject({
      outcome: "done",
      state: { card: { turn: 2, mirrored: false } },
    });
    expect(await fork.call("mirror", { edge: "right" }, 1)).toMatchObject({
      outcome: "done",
      state: { card: { turn: 2, mirrored: true } },
    });
    expect(await fork.call("turn", {}, 2)).toMatchObject({
      state: { card: { turn: 3, mirrored: true } },
    });
    // The scene's mirror stands at the right: another edge is refused, as more quarters are.
    expect(await fork.call("mirror", { edge: "bottom" }, 3)).toMatchObject({ reason: "no-mirror" });
    expect(await fork.call("mirror", {}, 3)).toMatchObject({ reason: "bad-arguments" });
    expect(await fork.call("turn", { quarters: 4 }, 3)).toMatchObject({ reason: "bad-arguments" });
    expect(await fork.call("show_answer", {}, 3)).toMatchObject({ outcome: "done" });
    expect(await fork.call("show_result", {}, 3)).toMatchObject({ outcome: "done" });
    expect(await fork.call("show_way", {}, 3)).toMatchObject({ reason: "no-position" });
    expect(fork.stand().shown.map((s) => s.showing)).toEqual([
      { key: "b" },
      { result: { turn: 0, mirrored: true } },
    ]);
    // The riddle's mirror below lays the card mirrored and half turned; the key's quarter, turned.
    for (const [name, result] of [
      ["riddle", { turn: 2, mirrored: true }],
      ["key", { turn: 1, mirrored: false }],
    ] as const) {
      const widget = await opened({ scene: scene(name) });
      expect(await widget.call("show_result", {}, 0)).toMatchObject({ outcome: "done" });
      expect(widget.stand().shown[0]?.showing, name).toEqual({ result });
    }
    // No goal, a goal that asks the card no lie, and a card on the table show none.
    const { goal: _, ...open } = scene("fork") as Record<string, Json>;
    const loose = await opened({ scene: open });
    expect(await loose.call("show_result", {}, 0)).toMatchObject({ reason: "no-goal" });
    const things = await opened({ scene: vector("positions-key.json").scene as unknown as Json });
    expect(await things.call("show_result", {}, 0)).toMatchObject({ reason: "no-card" });
    const table = await opened({ scene: written("mirror-and-turn-four-part-card-mirror") as Json });
    expect(await table.call("show_result", {}, 0)).toMatchObject({ reason: "not-seen-flat" });
  });

  test("fill a square and lay its candidates by their handles, and show its lines, its candidates and its answer at the state now", async () => {
    const key = await opened({
      scene: vector("rows-and-columns-key.json").scene as unknown as Json,
    });
    expect(await key.call("fill", { at: "A3", thing: "rabbit" }, 0)).toMatchObject({
      outcome: "done",
      state: { filled: { A3: "rabbit" } },
    });
    expect(await key.call("candidates", { cell: "C2" }, 1)).toMatchObject({
      state: { candidates_at: "C2" },
    });
    for (const handle of ["show_lines", "show_candidates", "show_answer"]) {
      expect(await key.call(handle, {}, 2), handle).toMatchObject({ outcome: "done" });
    }
    const [lines, left, answer] = key.stand().shown.map((s) => s.showing);
    expect(lines).toEqual({ lines: [1, 3, 4, 5, 7] });
    // A3 filled: the four cells left bare.
    expect(left?.left?.map(([cell]) => cell)).toEqual([3, 4, 7, 8]);
    expect(answer).toMatchObject({ answer: [4], boxed: "rabbit" });
    expect(answer?.filling).toHaveLength(4);
    // A goal of no square, and a square on the table, show none.
    const positions = await opened({
      scene: vector("positions-key.json").scene as unknown as Json,
    });
    expect(await positions.call("show_lines", {}, 0)).toMatchObject({ reason: "no-square" });
    const { view: _, ...onTable } = written("rows-and-columns-key");
    const table = await opened({ scene: onTable as Json });
    expect(await table.call("show_answer", {}, 0)).toMatchObject({ reason: "not-seen-flat" });
  });

  test("show the solver's answers at a state that shows a count, as at the state without it", async () => {
    const fork = vector("positions-fork.json").scene as unknown as Json;
    const widget = await opened({ scene: fork });
    expect(await widget.call("count_from", { end: "top" }, 0)).toMatchObject({
      outcome: "done",
      state: { marks: {}, counted_from: "top" },
    });
    expect(await widget.call("count_from", { end: "left" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "no-end",
    });
    // The count is no state of the scene's graph, and the solver answers all the same: the key is
    // read off the scene, and no move of the scene leads to a state that meets the goal.
    expect(await widget.call("show_distance", {}, 1)).toMatchObject({ outcome: "done" });
    expect(widget.stand().solved).toHaveLength(1);
    expect(widget.stand().solved[0]?.answers).toMatchObject({ asks: "parts", distance: null });
    expect(await widget.call("show_way", {}, 1)).toMatchObject({ outcome: "done" });
    expect(widget.stand().shown).toEqual([{ showing: { way: [4] }, version: 1 }]);
    // Beside a tap the solver's path leads on from the state that counts.
    const row = { ...written("positions-riddle"), operations: { choose: {}, count_from: {} } };
    const counted = await opened({ scene: row as Json });
    expect(await counted.call("count_from", { end: "right" }, 0)).toMatchObject({
      outcome: "done",
    });
    expect(await counted.call("show_best_path", {}, 1)).toMatchObject({ outcome: "done" });
    const answers = counted.stand().solved[0]?.answers as Answers<State, Move>;
    expect(answers.distance).toBe(1);
    expect(answers.best.map((stage) => stage.move)).toEqual([{ choose: { cell: "A3" } }]);
  });

  test("turn the camera to a place and to angles given in degrees, and refuse none or one out of range", async () => {
    const scene = vector("fold-4x4-a1.json").scene as unknown as Json;
    const widget = await opened({ scene, mode: "child" });
    const given: readonly Json[] = [
      { place: "table" },
      { azimuth: 90 },
      { place: "above", elevation: 45 },
      { azimuth: -180, elevation: 20 },
    ];
    for (const args of given) {
      expect(await widget.call("turn_camera", args, 0), JSON.stringify(args)).toMatchObject({
        outcome: "done",
        version: 0,
      });
    }
    const turned = widget.stand().turned;
    expect(turned.map((to) => Object.keys(to))).toEqual([
      ["place"],
      ["azimuth"],
      ["place", "elevation"],
      ["azimuth", "elevation"],
    ]);
    expect(turned[0]?.place).toBe("table");
    expect(turned[1]?.azimuth).toBeCloseTo(Math.PI / 2, 12);
    expect(turned[2]?.place).toBe("above");
    expect(turned[2]?.elevation).toBeCloseTo(Math.PI / 4, 12);
    expect(turned[3]?.azimuth).toBeCloseTo(-Math.PI, 12);
    expect(turned[3]?.elevation).toBeCloseTo(Math.PI / 9, 12);
    const wrong: readonly Json[] = [{}, { elevation: 10 }, { azimuth: 200 }, { place: "side" }];
    for (const args of wrong) {
      expect(await widget.call("turn_camera", args, 0), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    expect(widget.stand().turned).toHaveLength(4);
  });

  test("show the solver's answers at the state now, in grown-up mode", async () => {
    const scene = vector("fold-4x4-a1.json").scene as unknown as Json;
    const widget = await opened({ scene });
    expect(await widget.call("fold", { line: "v1" }, 0)).toMatchObject({ outcome: "done" });
    const shows = ["best_path", "outcomes", "distance", "graph"] as const;
    for (const shown of shows) {
      expect(await widget.call(`show_${shown}`, {}, 1), shown).toMatchObject({
        outcome: "done",
        version: 1,
      });
    }
    const solved = widget.stand().solved;
    expect(solved.map(({ shown, version }) => [shown, version])).toEqual(
      shows.map((shown) => [shown, 1]),
    );
    const answers = solved[0]?.answers as Answers<State, Move>;
    expect(answers.distance).toBe(3);
    expect(answers.best.map((stage) => stage.move)).toEqual([
      { fold: { line: "v2" } },
      { fold: { line: "h1" } },
      { fold: { line: "h2" } },
    ]);
    expect(
      answers.next.find(
        (next) => canonicalKey(next.move) === canonicalKey(answers.best[0]?.move as Json),
      )?.outcome,
    ).toBe("closer");
  });

  test("refuse a showing of the solver where the scene has no goal, or a move the rules refuse", async () => {
    const widget = await opened({
      scene: { sheet: { rows: 8, cols: 8 }, operations: { knight: { cell: "A1" } } },
    });
    expect(await widget.call("show_best_path", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "no-goal",
    });
    expect(await widget.call("knight", { to: "B2" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "not-its-move",
    });
    expect(await widget.call("fold", { line: "v1" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "op-not-in-scene",
    });
    expect(widget.stand().solved).toEqual([]);
  });

  test("play and show in a lesson's segment in child mode", async () => {
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { square: vector("fold-4x4-a1.json").scene as unknown as Json },
        steps: [{ scene: "square", moves: [] }],
      },
    });
    expect(await widget.call("fold", { line: "v1" }, 0)).toMatchObject({ outcome: "done" });
    expect(await widget.call("show_distance", {}, 1)).toMatchObject({ outcome: "done" });
    expect(widget.stand().solved[0]?.answers.distance).toBe(3);
  });

  test("refuse a thing among the options, an option or a piece that the lesson's step hides", async () => {
    const step = (file: string, hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: {
          scenes: { s: vector(file).scene as unknown as Json },
          steps: [{ scene: "s", moves: [], hidden }],
        },
      });
    const refused = { outcome: "refused", reason: "bad-arguments" };
    const lay = { cells: ["B2", "C2", "C3", "C4"] };
    const pieces = await step("pieces-key.json", ["figure-a", "figure-b", "figure-c", "figure-d"]);
    expect(await pieces.call("polyomino_lay", lay, 0)).toMatchObject(refused);
    const shown = await step("pieces-key.json", ["figure-d"]);
    expect(await shown.call("polyomino_lay", lay, 0)).toMatchObject({ outcome: "done" });
    // A shape of a polyomino with no set, found by the form its cells make, turned as it lies.
    const corner = { cells: ["A1", "A2", "B1"] };
    const shape = await step("pieces-corner-tiles-rug.json", ["shape-1"]);
    expect(await shape.call("polyomino_lay", corner, 0)).toMatchObject(refused);
    const shapeShown = await step("pieces-corner-tiles-rug.json", ["A1"]);
    expect(await shapeShown.call("polyomino_lay", corner, 0)).toMatchObject({ outcome: "done" });
    // A piece laid over the hole, or over another, is refused where either is hidden.
    const over = await step("pieces-fork.json", ["option-a"]);
    expect(await over.call("lay_on", { piece: "a" }, 0)).toMatchObject(refused);
    expect(await over.call("lay_on", { piece: "b", on: "a" }, 0)).toMatchObject(refused);
    expect(await over.call("lay_on", { piece: "b" }, 0)).toMatchObject({ outcome: "done" });
    const strip = await step("positions-key.json", ["box-down"]);
    expect(await strip.call("strip_fill", { at: 1, arrow: "down" }, 0)).toMatchObject(refused);
    expect(await strip.call("strip_fill", { at: 1, arrow: "up" }, 0)).toMatchObject({
      outcome: "done",
    });
    const pile = await step("layers-2-fork.json", ["pile-untold"]);
    expect(await pile.call("pile", { leaf: "untold" }, 0)).toMatchObject(refused);
    expect(await pile.call("pile", { lift: "purple" }, 0)).toMatchObject({
      outcome: "done",
      state: { pile: null, pile_lifted: ["purple"] },
    });
    const told = await step("layers-2-fork.json", ["leaf-red"]);
    expect(await told.call("pile", { leaf: "untold" }, 0)).toMatchObject({ outcome: "done" });
    const options = await step("cutting-key.json", ["option-b"]);
    expect(await options.call("option", { id: "b" }, 0)).toMatchObject(refused);
    // An option shown is the rules' to judge, as with nothing hidden.
    expect(await options.call("option", { id: "a" }, 0)).not.toMatchObject(refused);
    const square = await step("rows-and-columns-fork.json", ["box"]);
    expect(await square.call("fill", { at: "C3", thing: "bell" }, 0)).toMatchObject(refused);
    // The rows and the columns stand, and so does a cell's choice for the pen.
    const said = square
      .stand()
      .parts()
      .map((part) => part.id);
    expect(said).toEqual(expect.arrayContaining(["row-A", "column-1"]));
    expect(said.filter((id) => id.startsWith("box"))).toEqual([]);
  });
});
