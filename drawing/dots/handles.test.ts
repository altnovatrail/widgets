// The handles of dots through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own, its arguments the kind's schema's; the
// ten moves play every scene vector as the rules do; the showings give the panel what they read
// off the scene or the solver gives, or are refused; no handle shows a state's distance or a move's
// outcome; a hint is a highlight of a part the panel lays; and on a task's scene in child mode the
// shell's handles pass while the kind's, of the class solve, are refused; a thing among the options a
// lesson's step hides is refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { type Angles, sidesOf } from "../../kinds/dots/angles.ts";
import file from "../../kinds/dots/dots.handles.json" with { type: "json" };
import schema from "../../kinds/dots/dots.schema.json" with { type: "json" };
import { allArcs, dotPart, halvesSides } from "../../kinds/dots/halves.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import type { Regions } from "../../kinds/dots/regions.ts";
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
import { dotsHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { answerShown, figuresShown, type Showing } from "./shown.ts";
import { answerOf, sharedShown, squaresShown } from "./stickShown.ts";
import {
  allVectors,
  bandVectors,
  jsonOf,
  named,
  sticksNamed,
  stickVectors,
  textVectors,
  vectors,
} from "./vectors.fixture.ts";
import { dotsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of the view's state at the test host's width,
// the line of copies among them, without those the lesson's step hides.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) => {
    const l = layout(view.scene, 640, hiddenOf(view));
    const held = heldOf(view.scene, view.state);
    return shownParts(l, held, stateLaid(l, held), "en");
  });
const widget = () => dotsWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(dotsWidget, stand, params);
const scene = (name: string): Json => jsonOf(name) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  // A move of two operations at once is no move a handle's arguments carry.
  if (Object.keys(move).length !== 1) return { name: "", args: {} };
  if ("pick" in move) return { name: "pick", args: { piece: move.pick } };
  if ("keep" in move) return { name: "keep", args: move.keep as Json };
  if ("drop" in move) return { name: "drop", args: { copy: move.drop as unknown as Json } };
  if ("check" in move) return { name: "check", args: { bands: move.check as unknown as Json } };
  if ("lay" in move) return { name: "lay", args: { at: move.lay } };
  if ("move" in move) return { name: "move", args: move.move as unknown as Json };
  if ("walk" in move) return { name: "walk", args: { side: move.walk } };
  if ("write" in move) return { name: "write", args: move.write as unknown as Json };
  if ("push" in move) return { name: "push", args: { steps: move.push } };
  if ("join" in move) return { name: "join", args: { halves: move.join as unknown as Json } };
  if ("draw" in move) return { name: "draw", args: { point: move.draw } };
  if ("slide" in move) return { name: "slide", args: { top: move.slide } };
  if ("link" in move) return { name: "link", args: { points: move.link as unknown as Json } };
  if ("measure" in move) return { name: "measure", args: move.measure as unknown as Json };
  if ("suppose" in move) return { name: "suppose", args: move.suppose as unknown as Json };
  if ("choose" in move) return { name: "choose", args: { thing: move.choose } };
  if ("prolong" in move) return { name: "prolong", args: { side: move.prolong } };
  if ("carry" in move) return { name: "carry", args: move.carry as unknown as Json };
  if ("tick" in move) return { name: "tick", args: { side: move.tick } };
  if ("fill" in move) return { name: "fill", args: move.fill as unknown as Json };
  if ("pass" in move) return { name: "pass", args: move.pass as unknown as Json };
  if ("fit" in move) return { name: "fit", args: move.fit as unknown as Json };
  if ("back" in move) return { name: "back", args: { bulge: move.back } };
  if ("shift" in move) return { name: "shift", args: move.shift as unknown as Json };
  if ("arc" in move) return { name: "arc", args: move.arc as unknown as Json };
  if ("apart" in move) return { name: "apart", args: move.apart as Json };
  if ("height" in move) return { name: "height", args: move.height as Json };
  return { name: "", args: {} };
}

fileOfHandles("dots", file, new Handles(widget()).list(), dotsHandles, { spec });

describe("the arguments of the handles of dots", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const handles = new Handles(widget());
  const { piece, number, band, thing, copy, place, symbolPlace } = schema.$defs;
  const bounds = ({ minimum, maximum }: { minimum: number; maximum: number }) => ({
    minimum,
    maximum,
  });

  test("name a piece, a copy, a band and a thing of the box as the kind's schema does", () => {
    expect(props("pick").piece).toMatchObject({ type: "integer", ...bounds(piece) });
    expect(props("drop").copy).toMatchObject({
      minItems: copy.minItems,
      maxItems: copy.maxItems,
      uniqueItems: true,
      items: { type: "integer", ...bounds(piece) },
    });
    expect(props("check").bands).toMatchObject({
      items: { pattern: band.pattern, maxLength: band.maxLength },
    });
    expect(props("choose").thing).toMatchObject({
      oneOf: [
        { type: "integer", ...bounds(number) },
        { type: "string", pattern: thing.pattern, maxLength: thing.maxLength },
      ],
    });
    expect(props("lay").at).toMatchObject({
      oneOf: [
        { type: "string", pattern: place.pattern },
        { type: "string", pattern: symbolPlace.pattern },
      ],
    });
    for (const end of ["from", "to"]) {
      expect(props("move")[end]).toMatchObject({ type: "string", pattern: symbolPlace.pattern });
    }
    expect(props("show_figures").size).toMatchObject({ type: "integer", ...bounds(piece) });
    expect(props("show_squares").square).toMatchObject({
      type: "integer",
      minimum: 1,
      maximum: 100,
    });
  });

  test("take every piece, copy, band and thing of every scene vector, and nothing past the schema", {
    timeout: 60_000,
  }, () => {
    for (const { file: name, scene: s, states } of vectors) {
      for (const p of s.drawing.pieces) {
        expect(handles.fits("pick", { piece: p.number }), name).toBe(true);
      }
      for (const state of states) {
        for (const kept of state.kept ?? []) {
          expect(handles.fits("drop", { copy: [...kept] }), name).toBe(true);
        }
      }
      for (const n of s.box) expect(handles.fits("choose", { thing: n }), name).toBe(true);
      for (const sum of s.sums) expect(handles.fits("choose", { thing: sum.id }), name).toBe(true);
    }
    for (const { file: name, scene: s } of allVectors.filter((v) => v.scene.plane !== null)) {
      for (const side of s.plane?.sides ?? []) {
        expect(handles.fits("walk", { side: side.number }), name).toBe(true);
        for (const length of s.box) {
          expect(handles.fits("write", { side: side.number, length }), name).toBe(true);
        }
      }
      for (const n of s.box) expect(handles.fits("choose", { thing: n }), name).toBe(true);
    }
    for (const { file: name, scene: s } of bandVectors) {
      for (const b of s.bands) expect(handles.fits("check", { bands: [b.id] }), name).toBe(true);
    }
    for (const { file: name, scene: s } of stickVectors) {
      for (const at of [...(s.sticks?.lying ?? []), ...(s.sticks?.empty ?? [])]) {
        expect(handles.fits("lay", { at }), name).toBe(true);
      }
    }
    for (const { file: name, scene: s } of textVectors) {
      const symbols = s.digits?.symbols ?? [];
      for (const at of symbols.flatMap((m) => m.places.map((one) => `${m.id}:${one}`))) {
        expect(handles.fits("lay", { at }), name).toBe(true);
        expect(handles.fits("move", { from: at, to: at }), name).toBe(true);
      }
    }
    for (const { file: name, scene: s } of allVectors.filter((v) => v.scene.angles !== null)) {
      for (const { at } of s.angles?.corners ?? []) {
        for (const other of [at, [...at].reverse().join("")]) {
          expect(handles.fits("carry", { from: other, to: at }), name).toBe(true);
          for (const degrees of s.box) {
            expect(handles.fits("fill", { at: other, degrees }), name).toBe(true);
          }
        }
      }
      for (const side of sidesOf(s.angles as Angles)) {
        expect(handles.fits("prolong", { side }), name).toBe(true);
        expect(handles.fits("tick", { side }), name).toBe(true);
      }
    }
    for (const { file: name, scene: s } of allVectors) {
      if (s.rounds?.of !== "arcs") continue;
      for (const bulge of s.rounds.bulges.keys()) {
        expect(handles.fits("back", { bulge: bulge + 1 }), name).toBe(true);
        for (const hollow of s.rounds.hollows.keys()) {
          expect(handles.fits("fit", { bulge: bulge + 1, hollow: hollow + 1 }), name).toBe(true);
        }
      }
    }
    for (const { file: name, scene: s } of allVectors) {
      if (s.rounds?.of !== "halves") continue;
      const { length, dots: points } = s.rounds;
      for (const { part } of allArcs(s.rounds, points)) {
        for (const pi of s.box) expect(handles.fits("arc", { at: part, pi }), name).toBe(true);
      }
      for (const side of halvesSides) {
        for (const i of (points[side] ?? []).keys()) {
          expect(handles.fits("shift", { dot: dotPart(side, i + 1), to: 1 }), name).toBe(true);
          expect(handles.fits("shift", { dot: dotPart(side, i + 1), to: length - 1 }), name).toBe(
            true,
          );
        }
      }
    }
    for (const { file: name, scene: s } of allVectors.filter((v) => v.scene.regions !== null)) {
      const { points, shares, slide } = s.regions as Regions;
      const [first] = points as [Regions["points"][number]];
      for (const { name: to } of points.slice(1)) {
        expect(handles.fits("link", { points: [first.name, to] }), name).toBe(true);
      }
      for (const piece of shares?.pieces ?? []) {
        expect(handles.fits("pass", { from: piece, to: piece }), name).toBe(true);
        expect(handles.fits("suppose", { areas: { add: [piece], less: [piece] } }), name).toBe(
          true,
        );
      }
      for (const top of (slide?.triangle?.places ?? []).keys()) {
        expect(handles.fits("slide", { top }), name).toBe(true);
      }
    }
    const past: [string, unknown][] = [
      ["pick", { piece: 0 }],
      ["pick", { piece: 25 }],
      ["pick", { piece: 1.5 }],
      ["pick", {}],
      ["keep", { piece: 1 }],
      ["drop", { copy: [] }],
      ["drop", { copy: [1, 1] }],
      ["drop", { copy: [0] }],
      ["drop", { copy: "1.2" }],
      ["check", { bands: [] }],
      ["check", { bands: ["a", "a"] }],
      ["check", { bands: ["A"] }],
      ["check", { bands: [1] }],
      ["check", {}],
      ["lay", { at: "0.0-0.1-0.2" }],
      ["lay", { at: "13.0-13.1" }],
      ["lay", { at: "s9:top" }],
      ["lay", { at: 3 }],
      ["lay", {}],
      ["move", { from: "s1:top" }],
      ["move", { from: "s1:top", to: "0.0-1.0" }],
      ["move", { from: "s1:top", to: "s1:side" }],
      ["move", { from: "s1:top", to: "s1:middle", by: 1 }],
      ["walk", { side: 0 }],
      ["walk", { side: 13 }],
      ["walk", {}],
      ["write", { side: 0, length: 9 }],
      ["write", { side: 13, length: 9 }],
      ["write", { side: 1, length: 0 }],
      ["write", { side: 1, length: 10_001 }],
      ["write", { side: 1 }],
      ["measure", { side: 1, shorts: 3 }],
      ["measure", { side: "side-0", shorts: 3 }],
      ["measure", { side: "side-1", shorts: 10_001 }],
      ["measure", { side: "side-1" }],
      ["suppose", { outer: [9] }],
      ["suppose", { outer: [9, 0] }],
      ["suppose", { outer: [9, 6], count: 26 }],
      ["suppose", { laid: { in: "BAC", degrees: [] } }],
      ["suppose", { laid: { in: "BA", degrees: [48] } }],
      ["suppose", { equal: ["AB"] }],
      ["suppose", { equal: ["AB", "ABC"] }],
      ["prolong", { side: "ABC" }],
      ["prolong", {}],
      ["carry", { from: "BAC" }],
      ["carry", { from: "BAC", to: "bac" }],
      ["tick", { side: "AB", ticks: 2 }],
      ["tick", { side: 1 }],
      ["fill", { at: "BAC" }],
      ["fill", { at: "BAC", degrees: 0.5 }],
      ["fill", { at: "AB", degrees: 30 }],
      ["pass", { from: "ABE" }],
      ["pass", { from: "ABE", to: "AC" }],
      ["pass", { from: "ABE", to: "acd" }],
      ["fit", { bulge: 1 }],
      ["fit", { bulge: 5, hollow: 1 }],
      ["back", { bulge: 0 }],
      ["back", {}],
      ["shift", { dot: "dot-above-5", to: 3 }],
      ["shift", { dot: "dot-above-1", to: 24 }],
      ["shift", { dot: "above-1", to: 3 }],
      ["arc", { at: "above-6", pi: 3 }],
      ["arc", { at: "above-1", pi: 2.5 }],
      ["suppose", { counted: { bulges: [1] } }],
      ["suppose", { taken: {} }],
      ["suppose", { taken: { above: ["4/2"] } }],
      ["link", { points: ["A", "A"] }],
      ["link", { points: ["A"] }],
      ["slide", { top: 25 }],
      ["suppose", { areas: { add: [] } }],
      ["suppose", { areas: { less: ["ABC"] } }],
      ["push", { steps: "up" }],
      ["push", {}],
      ["choose", { thing: 10_001 }],
      ["choose", { thing: -1 }],
      ["choose", { thing: "Sum" }],
      ["choose", { thing: "a-sum-far-too-long" }],
      ["choose", {}],
      ["show_figures", { size: 0 }],
      ["show_figures", { size: 2.5 }],
      ["show_shared", { stick: "1.0-1.1" }],
      ["show_squares", { square: 0 }],
      ["show_squares", { square: 101 }],
      ["show_move", { from: "s1:top" }],
      ["show_answer", { size: 1 }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are twenty-seven moves and five showings, all of the class solve: none shows a distance or an outcome, and only the move of a text to reach lays the solver's path, with no count", () => {
    expect(dotsHandles.map((h) => [h.name, h.class])).toEqual([
      ["pick", "solve"],
      ["keep", "solve"],
      ["drop", "solve"],
      ["check", "solve"],
      ["lay", "solve"],
      ["move", "solve"],
      ["walk", "solve"],
      ["write", "solve"],
      ["measure", "solve"],
      ["push", "solve"],
      ["join", "solve"],
      ["draw", "solve"],
      ["apart", "solve"],
      ["height", "solve"],
      ["slide", "solve"],
      ["link", "solve"],
      ["prolong", "solve"],
      ["carry", "solve"],
      ["tick", "solve"],
      ["fill", "solve"],
      ["pass", "solve"],
      ["fit", "solve"],
      ["back", "solve"],
      ["shift", "solve"],
      ["arc", "solve"],
      ["suppose", "solve"],
      ["choose", "solve"],
      ["show_figures", "solve"],
      ["show_shared", "solve"],
      ["show_squares", "solve"],
      ["show_move", "solve"],
      ["show_answer", "solve"],
    ]);
    // The solver keeps copies in the count's order alone: a distance would read a figure kept out
    // of that order as farther from the goal. The move of a text to reach lays each stick the
    // solver moves, and no number of moves.
    for (const h of specs) {
      expect(h.name, h.name).not.toMatch(/distance|outcome|best|path|graph|layer/);
      expect(h.description, h.name).not.toMatch(/distance|outcome|best path|fewest/);
    }
  });
});

describe("the handles of dots through the shell", () => {
  // Every vector of the kind through the shell passes the default limit on a busy host.
  test("play every scene vector as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const all = vectorsWithStart<Scene, State, Move>(
      new URL("../../kinds/dots/vectors/", import.meta.url),
    );
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(100);
  });

  test("show the figures of a size and the answer, each at the version it is made at", async () => {
    const key = await opened({ scene: scene("dots-lesson-key-copies") });
    expect(await key.call("pick", { piece: 2 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { picked: [2], kept: [] },
    });
    expect(await key.call("keep", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { picked: [], kept: [[2]] },
    });
    expect(await key.call("show_figures", { size: 2 }, 2)).toMatchObject({
      outcome: "done",
      version: 2,
    });
    expect(await key.call("show_answer", {}, 2)).toMatchObject({ outcome: "done", version: 2 });
    const read = named("dots-lesson-key-copies");
    expect(key.stand().shown).toEqual([
      { showing: figuresShown(read, 2), version: 2 },
      { showing: answerShown(read), version: 2 },
    ]);
    expect(await key.call("drop", { copy: [2] }, 2)).toMatchObject({
      outcome: "done",
      version: 3,
      state: { picked: [], kept: [] },
    });
    // The lesson's key keeps copies and plays no choice.
    expect(await key.call("choose", { thing: 6 }, 3)).toMatchObject({
      outcome: "refused",
      version: 3,
      reason: "op-not-in-scene",
    });
  });

  test("show the sticks shared, the squares and the answer off the scene, and the move the solver finds at the state now", async () => {
    const riddle = await opened({ scene: scene("matchsticks-lesson-riddle") });
    for (const [handle, args] of [
      ["show_shared", {}],
      ["show_squares", { square: 3 }],
      ["show_answer", {}],
    ] as const) {
      expect(await riddle.call(handle, args, 0), handle).toMatchObject({
        outcome: "done",
        version: 0,
      });
    }
    const read = sticksNamed("matchsticks-lesson-riddle");
    const unasked = () => {
      throw new Error("the solver is asked");
    };
    expect(riddle.stand().shown).toEqual([
      { showing: sharedShown(read, dots.start(read)), version: 0 },
      { showing: squaresShown(read, 3), version: 0 },
      { showing: answerOf(read, dots.start(read), unasked), version: 0 },
    ]);

    // The fork's 2: the move to a 3, and none once the tutor lays the stick of the mistake, a state
    // off every way to the 3.
    const fork = await opened({ scene: scene("matchsticks-lesson-fork") });
    expect(await fork.call("show_move", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(fork.stand().shown.at(-1)?.showing).toMatchObject({
      put: ["s1:lower-right"],
      left: ["s1:lower-left"],
    });
    expect(await fork.call("lay", { at: "s1:lower-right" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: {
        symbols: { s1: ["bottom", "lower-left", "lower-right", "middle", "top", "upper-right"] },
        moves: 1,
      },
    });
    for (const handle of ["show_move", "show_answer"]) {
      expect(await fork.call(handle, {}, 1), handle).toMatchObject({
        outcome: "refused",
        reason: "no-graph",
      });
    }
    expect(fork.stand().shown).toHaveLength(1);

    // The 3 made a 5 by the tutor's move, as the brief's state; then no move is left to show.
    const five = await opened({ scene: scene("matchsticks-lesson-fork-five") });
    expect(await five.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(
      await five.call("move", { from: "s1:upper-right", to: "s1:upper-left" }, 0),
    ).toMatchObject({
      outcome: "done",
      version: 1,
      state: {
        symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-left"] },
        moves: 1,
      },
    });
    expect(await five.call("show_move", {}, 1)).toMatchObject({
      outcome: "refused",
      reason: "no-move",
    });

    // The key: the row continued, then square 3 laid by the tutor's handle.
    const key = await opened({ scene: scene("matchsticks-lesson-key") });
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(key.stand().shown.at(-1)?.showing).toMatchObject({ framed: 13 });
    expect(await key.call("lay", { at: "2.0-3.0" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { laid: ["2.0-3.0"] },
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
    await refused("dots-cases", "show_answer", "no-goal");
    await refused("dots-cases", "show_figures", "no-goal");
    await refused("dots-lesson-fork", "show_figures", "no-drawing");
    await refused("matchsticks-lesson-riddle", "show_figures", "no-drawing");
    await refused("matchsticks-lesson-fork", "show_shared", "no-sticks");
    await refused("matchsticks-lesson-fork", "show_squares", "no-sticks");
    await refused("matchsticks-lesson-key", "show_squares", "no-squares");
    await refused("matchsticks-lesson-riddle", "show_squares", "no-square", { square: 4 });
    await refused("matchsticks-lesson-riddle", "show_move", "no-text");
    await refused("matchsticks-shirt-number", "show_move", "no-move");
    await refused("dots-digits-unreachable", "show_answer", "no-move");
    await refused("matchsticks-one-square-to-five", "show_shared", "no-shared");
    await refused("matchsticks-lesson-key", "lay", "taken", { at: "1.0-1.1" });
    await refused("matchsticks-lesson-key", "lay", "no-place", { at: "0.1-0.2" });
    await refused("matchsticks-lesson-fork-five", "lay", "op-not-in-scene", {
      at: "s1:upper-left",
    });
    await refused("matchsticks-lesson-fork-five", "move", "taken", {
      from: "s1:top",
      to: "s1:middle",
    });
    await refused("matchsticks-sum-answer-fix", "move", "other-number", {
      from: "s1:middle",
      to: "s3:upper-right",
    });
    await refused("dots-lesson-key-copies", "show_figures", "no-figure", { size: 4 });
    await refused("dots-lesson-key-copies", "keep", "none-picked");
    await refused("dots-lesson-key-copies", "drop", "no-copy", { copy: [1] });
    await refused("dots-lesson-key-copies", "pick", "no-piece", { piece: 9 });
    await refused("dots-lesson-key", "keep", "op-not-in-scene");
    await refused("dots-lesson-riddle", "pick", "op-not-in-scene", { piece: 1 });
    await refused("dots-lesson-riddle", "choose", "not-in-box", { thing: 5 });
    await refused("dots-lesson-fork", "check", "no-band", { bands: ["e"] });
    await refused("dots-lesson-key", "pick", "bad-arguments", { piece: 0 });
  });

  test("lay the brief's hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
    const key = await opened({ scene: scene("dots-lesson-key-copies") });
    for (const parts of [
      ["piece-1"],
      ["seg:T-P"],
      ["piece-1", "piece-2", "piece-3"],
      ["copy-new"],
    ]) {
      expect(await key.call("highlight", { parts }, 0), parts.join()).toMatchObject({
        outcome: "done",
      });
      expect(key.stand().highlighted.at(-1)).toEqual(parts);
    }
    expect(await key.call("highlight", { parts: ["piece-4"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    const fork = await opened({ scene: scene("dots-lesson-fork") });
    expect(await fork.call("highlight", { parts: ["band-c"] }, 0)).toMatchObject({
      outcome: "done",
    });
    const riddle = await opened({ scene: scene("dots-lesson-riddle") });
    expect(await riddle.call("highlight", { parts: ["piece-1"] }, 0)).toMatchObject({
      outcome: "done",
    });
    // The lesson of matchstick shapes: the key's four steps, the fork and Шкатулка.
    for (const [name, parts] of [
      ["matchsticks-lesson-key", ["cell-0.0", "cell-1.0"]],
      ["matchsticks-lesson-key", ["cell-2.0"]],
      ["matchsticks-lesson-key", ["2.0-3.0", "2.1-3.1", "3.0-3.1"]],
      ["matchsticks-lesson-key-notebook", ["cell-3.0"]],
      ["matchsticks-lesson-fork", ["s1:lower-left"]],
      ["matchsticks-lesson-riddle", ["1.0-1.1"]],
      ["lengths-2-key", ["side-1", "side-4"]],
      ["lengths-2-key", ["side-2", "side-3"]],
      ["lengths-2-box", ["plane"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const task = await opened({ scene: scene("figure-counting-house-wall-line"), mode: "child" });
    const args: { [handle: string]: Json } = {
      pick: { piece: 1 },
      drop: { copy: [1] },
      check: { bands: ["a"] },
      lay: { at: "0.0-1.0" },
      move: { from: "s1:top", to: "s1:middle" },
      walk: { side: 1 },
      write: { side: 1, length: 9 },
      measure: { side: "side-1", shorts: 3 },
      push: { steps: "across" },
      join: { halves: ["cell-0.0", "cell-1.0"] },
      draw: { point: "B" },
      slide: { top: 4 },
      link: { points: ["A", "B"] },
      prolong: { side: "AB" },
      carry: { from: "BAC", to: "ABC" },
      tick: { side: "AB" },
      fill: { at: "BAC", degrees: 30 },
      pass: { from: "ABE", to: "ACD" },
      fit: { bulge: 1, hollow: 1 },
      back: { bulge: 1 },
      shift: { dot: "dot-above-1", to: 3 },
      arc: { at: "above-1", pi: 2 },
      suppose: { halves: "in-twos" },
      choose: { thing: 3 },
      show_figures: { size: 1 },
      show_squares: { square: 1 },
    };
    for (const handle of dotsHandles) {
      expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await task.call("highlight", { parts: ["piece-1"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(task.stand().highlighted.at(-1)).toEqual(["piece-1"]);
    expect(task.stand().shown).toEqual([]);
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { key: scene("dots-lesson-key-copies"), fork: scene("dots-lesson-fork") },
        steps: [
          { scene: "key", moves: [] },
          { scene: "fork", moves: [] },
        ],
      },
    });
    expect(await lesson.call("pick", { piece: 1 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { picked: [1], kept: [] },
    });
    expect(await lesson.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { picked: [], kept: [] },
    });
  });

  test("refuse a choice of a thing among the options that the lesson's step hides, and play one shown", async () => {
    for (const hidden of [["box-6"], ["box"]]) {
      const lesson = await opened({
        mode: "child",
        segment: {
          scenes: { riddle: scene("dots-lesson-riddle") },
          steps: [{ scene: "riddle", moves: [], hidden }],
        },
      });
      const said = lesson
        .stand()
        .parts()
        .map((part) => part.id);
      expect(said).not.toContain("box-6");
      expect(await lesson.call("choose", { thing: 6 }, 0), hidden.join()).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
      // A thing shown plays, and a number the box lacks is the rules' to refuse.
      const other = await lesson.call("choose", { thing: 4 }, 0);
      expect(other).toMatchObject(
        hidden[0] === "box" ? { reason: "bad-arguments" } : { outcome: "done" },
      );
      expect(await lesson.call("choose", { thing: 5 }, 0)).not.toMatchObject({
        reason: "bad-arguments",
      });
    }
  });
});
