// The handles of bars through the shell, in Node with a panel that lays nothing: the file keeps the
// schema of handles and leads with the shell's own, its arguments the kind's schema's; the
// moves play every scene vector of every mode as the rules do; the count in steps, the answer, the
// pairs of two rows and a row numbered give the panel what they read off the scene, or are refused;
// a hint is a highlight of a part the panel lays, by the briefs of the lessons of legs and ears and
// of comparing groups; and on a task's scene in child mode the shell's handles and the kind's of
// the class show pass while the kind's of the class solve are refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/bars/bars.handles.json" with { type: "json" };
import schema from "../../kinds/bars/bars.schema.json" with { type: "json" };
import { countsOf } from "../../kinds/bars/counts.ts";
import type { DoublingState } from "../../kinds/bars/doubling.ts";
import type { JobState } from "../../kinds/bars/job.ts";
import { chosenOf, type Move, type State } from "../../kinds/bars/kind.ts";
import type { LeastState } from "../../kinds/bars/least.ts";
import {
  type AnyMove,
  type AnyScene,
  type AnyState,
  isDoubling,
  isJob,
  isLeast,
  isPercent,
  isPlans,
  isPoints,
  isRatio,
  isStore,
  isStrips,
  isTenfold,
} from "../../kinds/bars/modes.ts";
import type { PercentState } from "../../kinds/bars/percent.ts";
import type { PlansState } from "../../kinds/bars/plans.ts";
import type { PointsState } from "../../kinds/bars/points.ts";
import type { RatioState } from "../../kinds/bars/ratio.ts";
import type { StoreState } from "../../kinds/bars/store.ts";
import type { StripsState } from "../../kinds/bars/stripsKind.ts";
import type { TenfoldState } from "../../kinds/bars/tenfold.ts";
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
import { doublingPanel } from "./doublingShown.ts";
import { barsHandles } from "./handles.ts";
import { jobPanel } from "./jobShown.ts";
import { leastPanel } from "./leastShown.ts";
import type { ModeShowing } from "./modePanel.ts";
import { percentLayout } from "./percent.ts";
import { percentReported } from "./percentShown.ts";
import { plansPanel } from "./plansShown.ts";
import { pointsLayout } from "./points.ts";
import { type PointsShowing, pointsReported } from "./pointsShown.ts";
import { ratioLayout } from "./ratio.ts";
import { ratioReported } from "./ratioShown.ts";
import { panelLayout } from "./rows.ts";
import * as show from "./show.ts";
import { answerShown, pairsShown, type Showing, stepsShown } from "./showings.ts";
import { partsOf as shownParts } from "./shown.ts";
import { storePanel } from "./storeShown.ts";
import { stripsLayout } from "./strips.ts";
import { type StripsShowing, stripsReported } from "./stripsShown.ts";
import { tenfoldPanel } from "./tenfoldShown.ts";
import { named, namedRows, rowVectors, stripsVectors, vectors } from "./vectors.fixture.ts";
import { barsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of the state at the test host's width, without
// those the lesson's step hides.
const partsOf = (scene: AnyScene, of: AnyState, hidden: readonly string[] = []) => {
  if (isStrips(scene)) {
    const state = of as StripsState;
    const laid = stripsLayout(scene, state, 640, { lang: "en", hidden });
    return stripsReported(laid, scene, state, undefined, "en");
  }
  if (isPoints(scene)) {
    const laid = pointsLayout(scene, of as PointsState, 640, { lang: "en", hidden });
    return pointsReported(laid, undefined, "en");
  }
  if (isRatio(scene)) {
    const laid = ratioLayout(scene, of as RatioState, 640, { lang: "en", hidden });
    return ratioReported(laid, scene, undefined, "en");
  }
  if (isPercent(scene)) {
    const laid = percentLayout(scene, of as PercentState, 640, { lang: "en", hidden });
    return percentReported(laid, scene, undefined, "en");
  }
  if (isPlans(scene)) {
    const laid = plansPanel.layout(scene, of as PlansState, 640, { lang: "en", hidden });
    return plansPanel.reported(laid, scene, undefined, "en");
  }
  if (isJob(scene)) {
    const laid = jobPanel.layout(scene, of as JobState, 640, { lang: "en", hidden });
    return jobPanel.reported(laid, scene, undefined, "en");
  }
  if (isDoubling(scene)) {
    const laid = doublingPanel.layout(scene, of as DoublingState, 640, { lang: "en", hidden });
    return doublingPanel.reported(laid, scene, undefined, "en");
  }
  if (isTenfold(scene)) {
    const laid = tenfoldPanel.layout(scene, of as TenfoldState, 640, { lang: "en", hidden });
    return tenfoldPanel.reported(laid, scene, undefined, "en");
  }
  if (isLeast(scene)) {
    const laid = leastPanel.layout(scene, of as LeastState, 640, { lang: "en", hidden });
    return leastPanel.reported(laid, scene, undefined, "en");
  }
  if (isStore(scene)) {
    const laid = storePanel.layout(scene, of as StoreState, 640, { lang: "en", hidden });
    return storePanel.reported(laid, scene, undefined, "en");
  }
  const state = of as State;
  return shownParts(
    panelLayout(scene, 640, countsOf(scene, state), [], [], hidden),
    scene,
    chosenOf(scene, state),
    "en",
  );
};
const stand = () =>
  new Stand<AnyScene, AnyState, AnyMove, Showing & StripsShowing & PointsShowing & ModeShowing>(
    (view) => partsOf(view.scene, view.state, hiddenOf(view)),
  );
const widget = () => barsWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(barsWidget, stand, params);
const folder = new URL("../../kinds/bars/vectors/", import.meta.url);
const scene = (name: string): Json =>
  (vectorsWithStart<Json, State, Move>(folder).find((v) => v.name === `${name}.json`)?.vector
    .scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes.
function handleOf(move: AnyMove): { readonly name: string; readonly args: Json } {
  if (typeof move !== "object" || move === null || Object.keys(move).length !== 1) {
    return { name: "", args: {} };
  }
  if ("add" in move) return { name: "add", args: move.add as unknown as Json };
  if ("grow" in move) return { name: "grow", args: move.grow as unknown as Json };
  if ("move" in move) return { name: "move", args: move.move as unknown as Json };
  if ("take" in move) {
    const bar = move.take !== null && typeof move.take === "object" && "bar" in move.take;
    return { name: bar ? "take_parts" : "take", args: move.take as unknown as Json };
  }
  if ("swap" in move) return { name: "swap", args: move.swap as unknown as Json };
  if ("split" in move) return { name: "split", args: move.split as unknown as Json };
  if ("divide" in move) return { name: "divide", args: { into: move.divide } };
  if ("shift" in move) return { name: "shift", args: { count: move.shift } };
  if ("group" in move) return { name: "group", args: { count: move.group } };
  if ("slice" in move) return { name: "slice", args: { into: move.slice } };
  if ("hour" in move) return { name: "hour", args: { count: move.hour } };
  if ("help" in move) return { name: "help", args: { number: move.help } };
  if ("close" in move) return { name: "close", args: { piece: move.close } };
  if ("mark" in move) return { name: "mark", args: { count: move.mark } };
  if ("lengthen" in move) return { name: "lengthen", args: move.lengthen as unknown as Json };
  if ("lay" in move) return { name: "lay", args: { lengths: move.lay as unknown as Json } };
  if ("growth" in move) return { name: "growth", args: { count: move.growth } };
  if ("takers" in move) return { name: "takers", args: { count: move.takers } };
  if ("cut" in move) return { name: "cut", args: move.cut as unknown as Json };
  if ("write" in move) return { name: "write", args: { number: move.write } };
  if ("suppose" in move) {
    // A move that supposes two numbers is none the handle plays.
    const [one, ...more] = Object.entries(move.suppose);
    if (one === undefined || more.length > 0) return { name: "", args: {} };
    return { name: "suppose", args: { of: one[0], number: one[1] } };
  }
  if ("pair" in move) return { name: "pair", args: move.pair as unknown as Json };
  if ("deal" in move) return { name: "deal", args: move.deal as unknown as Json };
  if ("pack" in move) return { name: "pack", args: move.pack as unknown as Json };
  if ("year" in move) return { name: "year", args: move.year as unknown as Json };
  if ("choose" in move) return { name: "choose", args: { option: move.choose } };
  return { name: "", args: {} };
}

fileOfHandles("bars", file, new Handles(widget()).list(), barsHandles, show);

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
    for (const named of [props("add").to, props("grow").in, props("move").from, props("move").to]) {
      expect(named).toMatchObject({
        type: "string",
        pattern: group.pattern,
        maxLength: group.maxLength,
        not: { enum: group.not.enum },
      });
    }
    for (const thing of [
      props("add").thing,
      props("move").thing,
      props("show_count").row,
      (props("show_pairs").rows as { items: Node }).items,
    ]) {
      expect(thing).toMatchObject({
        pattern: schema.$defs.thing.pattern,
        maxLength: schema.$defs.thing.maxLength,
      });
    }
    expect(schema.$defs.thing.pattern).toBe("^[a-z][a-z0-9]*(-[a-z0-9]+)*$");
    expect("fence").toMatch(new RegExp(schema.$defs.group.pattern));
    const moved = schema.$defs.moved.properties as unknown as { [name: string]: Node };
    expect(props("move").count).toMatchObject({
      type: "integer",
      minimum: moved.count?.minimum,
      maximum: moved.count?.maximum,
    });
    for (const [name, member] of [
      ["add", "count"],
      ["grow", "count"],
      ["deal", "count"],
      ["pack", "count"],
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

  test("take every pair the scene lets join, its heads and its options, and nothing past the schema", {
    timeout: 60_000,
  }, () => {
    for (const { file: name, scene: s } of vectors) {
      for (const add of s.adds) {
        expect(handles.fits("add", { to: add.to, thing: add.thing, count: 20 }), name).toBe(true);
      }
      for (const group of s.groups) {
        if (group.heads !== null) {
          expect(handles.fits("grow", { in: group.id, count: 10 }), name).toBe(true);
          expect(handles.fits("grow", { in: group.id, count: -12 }), name).toBe(true);
        }
      }
      for (const option of s.options ?? []) {
        expect(handles.fits("choose", { option: option.id }), name).toBe(true);
      }
      for (const way of s.ways) {
        for (const thing of s.things.keys()) {
          const args = { from: way.from, to: way.to, count: 20, thing };
          expect(handles.fits("move", args), name).toBe(true);
        }
      }
      if (s.rows !== null) {
        const rows = s.by === "kind" ? [...s.things.keys()] : s.groups.map((g) => g.id);
        for (const row of rows) expect(handles.fits("show_count", { row }), name).toBe(true);
        expect(handles.fits("show_pairs", { rows: rows.slice(0, 2) }), name).toBe(true);
      }
    }
    const past: [string, unknown][] = [
      ["add", { to: "fence", thing: "duck", count: 0 }],
      ["add", { to: "fence", thing: "duck", count: 101 }],
      ["add", { to: "fence", thing: "duck" }],
      ["add", { to: "whole", thing: "duck", count: 1 }],
      ["add", { to: "fence", thing: "Duck", count: 1 }],
      ["add", { to: "fence", thing: "duck", count: 1, more: 1 }],
      ["grow", { in: "fence", count: 13 }],
      ["grow", { in: "fence", count: -13 }],
      ["grow", { in: "fence", count: 0 }],
      ["year", { count: 0 }],
      ["year", { count: 51 }],
      ["year", {}],
      ["grow", { in: "fence", count: 1.5 }],
      ["grow", { in: "a-b", count: 1 }],
      ["choose", { option: "" }],
      ["choose", { option: "abcdefghijklm" }],
      ["choose", {}],
      ["show_steps", { group: "fence" }],
      ["show_answer", { option: "5" }],
      ["move", { from: "a", to: "b" }],
      ["move", { from: "a", to: "b", count: 101 }],
      ["move", { from: "deal", to: "b", count: 1 }],
      ["deal", { count: 0 }],
      ["deal", { count: 101 }],
      ["deal", {}],
      ["pack", { count: 1, size: 6 }],
      ["move", { from: "add", to: "b", count: 1 }],
      ["move", { from: "a", to: "b", count: 1, thing: "Bird" }],
      ["show_pairs", { rows: ["a"] }],
      ["show_pairs", { rows: ["a", "a"] }],
      ["show_pairs", { rows: ["a", "b", "c"] }],
      ["show_count", {}],
      ["show_count", { row: "A" }],
    ];
    for (const { file: name, scene: s } of stripsVectors) {
      for (const { id } of s.strips) {
        expect(handles.fits("cut", { bar: id, count: 1 }), name).toBe(true);
        expect(handles.fits("take_parts", { bar: id, count: -1 }), name).toBe(true);
      }
      for (const number of s.numbers ?? []) {
        expect(handles.fits("write", { number }), name).toBe(true);
      }
    }
    expect(handles.fits("suppose", { of: "unit", number: 9 })).toBe(true);
    for (const count of [-24, -1, 1, 24]) expect(handles.fits("swap", { count })).toBe(true);
    for (const count of [-25, 0, 1.5, 25]) expect(handles.fits("swap", { count })).toBe(false);
    expect(handles.fits("suppose", { of: "asked", number: 10_000 })).toBe(true);
    for (const into of [1, 5]) expect(handles.fits("split", { row: "after", into })).toBe(true);
    for (const into of [2, 4, 5, 10]) expect(handles.fits("divide", { into })).toBe(true);
    for (const count of [1, 10]) expect(handles.fits("shift", { count })).toBe(true);
    for (const count of [-11, 11]) expect(handles.fits("group", { count })).toBe(true);
    for (const into of [2, 36]) expect(handles.fits("slice", { into })).toBe(true);
    for (const count of [-24, 24]) expect(handles.fits("hour", { count })).toBe(true);
    for (const count of [-10, 10]) {
      expect(handles.fits("take_parts", { bar: "beads", count })).toBe(true);
    }
    past.push(
      ["cut", { bar: "beads", count: 0 }],
      ["cut", { bar: "beads", count: 10_001 }],
      ["cut", { count: 1 }],
      ["take_parts", { bar: "beads", count: 0 }],
      ["take_parts", { bar: "beads", count: 11 }],
      ["split", { row: "now", into: 2 }],
      ["split", { row: "before", into: 6 }],
      ["split", { into: 2 }],
      ["divide", { into: 3 }],
      ["divide", {}],
      ["shift", { count: 0 }],
      ["shift", { count: 11 }],
      ["group", { count: 0 }],
      ["group", { count: 12 }],
      ["slice", { into: 1 }],
      ["slice", { into: 37 }],
      ["hour", { count: 0 }],
      ["hour", { count: 25 }],
      ["take_parts", { bar: "brace", count: 1 }],
      ["write", { number: 0 }],
      ["write", { number: 10_001 }],
      ["suppose", { of: "all", number: 9 }],
      ["suppose", { of: "unit", number: 10_001 }],
      ["suppose", { number: 9 }],
    );
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are twenty-seven moves and three showings of the class solve, and a row numbered of the class show", () => {
    expect(barsHandles.map((h) => [h.name, h.class])).toEqual([
      ["add", "solve"],
      ["take", "solve"],
      ["grow", "solve"],
      ["move", "solve"],
      ["pair", "solve"],
      ["deal", "solve"],
      ["pack", "solve"],
      ["year", "solve"],
      ["cut", "solve"],
      ["take_parts", "solve"],
      ["write", "solve"],
      ["suppose", "solve"],
      ["swap", "solve"],
      ["split", "solve"],
      ["divide", "solve"],
      ["shift", "solve"],
      ["group", "solve"],
      ["slice", "solve"],
      ["hour", "solve"],
      ["help", "solve"],
      ["close", "solve"],
      ["mark", "solve"],
      ["lengthen", "solve"],
      ["lay", "solve"],
      ["growth", "solve"],
      ["takers", "solve"],
      ["choose", "solve"],
      ["show_steps", "solve"],
      ["show_answer", "solve"],
      ["show_pairs", "solve"],
      ["show_count", "show"],
    ]);
  });
});

describe("the handles of bars through the shell", () => {
  test("play every scene vector of every mode as the rules do, in grown-up mode", async () => {
    const all = vectorsWithStart<AnyScene, AnyState, AnyMove>(folder);
    expect(all.filter(({ name }) => vectors.some((v) => v.file === name)).length).toBeGreaterThan(
      25,
    );
    expect(
      all.filter(({ name }) => rowVectors.some((v) => v.file === name)).length,
    ).toBeGreaterThan(25);
    expect(
      all.filter(({ name }) => stripsVectors.some((v) => v.file === name)).length,
    ).toBeGreaterThan(10);
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(150);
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
    expect(await notebook.call("add", { to: "fence", thing: "duck", count: 3 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { counts: { yard: { dog: 1 }, fence: { duck: 3 } }, chosen: null },
    });
    expect(await notebook.call("choose", { option: "3" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { counts: { yard: { dog: 1 }, fence: { duck: 3 } }, chosen: "3" },
    });
    expect(await notebook.call("show_answer", {}, 2)).toMatchObject({ outcome: "done" });
    expect(notebook.stand().shown.at(-1)?.showing).toMatchObject({
      faded: [],
      framed: ["option-3"],
    });
    // The button's most: two ducks more past the three, and no third.
    expect(await notebook.call("add", { to: "fence", thing: "duck", count: 3 }, 2)).toMatchObject({
      outcome: "refused",
      reason: "too-many",
    });
    expect(await notebook.call("add", { to: "fence", thing: "duck", count: 2 }, 2)).toMatchObject({
      outcome: "done",
      version: 3,
      state: { counts: { yard: { dog: 1 }, fence: { duck: 5 } }, chosen: "3" },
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
    await refused("bars-compare-fork", "show_answer", "no-answer");
    await refused("bars-lesson-key", "show_pairs", "no-rows");
    await refused("bars-lesson-key", "show_count", "no-rows", { row: "yard" });
    await refused("compare-groups-most-chestnuts", "show_pairs", "name-rows");
    await refused("bars-compare-key", "show_pairs", "no-row", { rows: ["guests", "plates"] });
    await refused("bars-compare-key", "show_count", "no-row", { row: "plates" });
    await refused("bars-rows-kinds", "show_count", "no-row", { row: "a" });
    await refused("bars-compare-fork", "move", "none-left", { from: "a", to: "b", count: 7 });
    await refused("bars-compare-fork", "move", "not-in-scene", {
      from: "a",
      to: "b",
      count: 1,
      thing: "duck",
    });
    await refused("compare-groups-ducks-swim-across", "move", "not-in-scene", {
      from: "a",
      to: "b",
      count: 1,
    });
    await refused("bars-compare-key", "move", "op-not-in-scene", { from: "a", to: "b", count: 1 });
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
    await refused("bars-lesson-fork", "grow", "none-grown", { in: "fence", count: -1 });
    await refused("bars-lesson-fork", "grow", "not-in-scene", { in: "yard", count: 1 });
    await refused("bars-lesson-notebook", "grow", "op-not-in-scene", { in: "fence", count: 1 });
    await refused("bars-lesson-fork", "choose", "op-not-in-scene", { option: "2" });
    await refused("bars-lesson-key", "choose", "no-option", { option: "7" });
    await refused("bars-lesson-key", "choose", "bad-arguments", { option: "Six" });
  });

  test("lay the briefs' hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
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
    for (const [name, parts] of [
      ["bars-compare-key", ["guests-1"]],
      ["bars-compare-key", ["guests-5"]],
      ["bars-compare-key", ["guests"]],
      ["bars-compare-notebook", ["add-cupcakes-cupcake"]],
      ["bars-compare-fork", ["a"]],
      ["bars-compare-riddle", ["cups-1"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
    }
    // The key's first steps keep the button's room but lay no button.
    const key = await opened({ scene: scene("bars-lesson-key") });
    expect(await key.call("highlight", { parts: ["add-fence-duck"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on the task of Сам in child mode pass the shell's handles and refuse the kind's of the class solve", async () => {
    const task = await opened({
      scene: scene("legs-and-ears-ducks-and-hidden-cows"),
      mode: "child",
    });
    const args: { [handle: string]: Json } = {
      add: { to: "fence", thing: "cow", count: 1 },
      grow: { in: "fence", count: 1 },
      move: { from: "fence", to: "pond", count: 1 },
      take: { from: "fence", thing: "cow", count: 1 },
      pair: { things: ["fence-1", "pond-1"] },
      deal: { count: 1 },
      pack: { count: 1 },
      year: { count: 1 },
      cut: { bar: "fence", count: 1 },
      take_parts: { bar: "fence", count: 1 },
      write: { number: 9 },
      suppose: { of: "unit", number: 9 },
      swap: { count: 1 },
      split: { row: "before", into: 2 },
      divide: { into: 5 },
      shift: { count: 1 },
      group: { count: 1 },
      slice: { into: 12 },
      hour: { count: 1 },
      help: { number: 1 },
      close: { piece: 1 },
      mark: { count: 3 },
      lengthen: { row: 1, count: 1 },
      lay: { lengths: [1, 2] },
      growth: { count: 1 },
      takers: { count: 1 },
      choose: { option: "3" },
    };
    for (const handle of barsHandles.filter((h) => h.class === "solve")) {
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
    const ducks = await opened({ scene: scene("compare-groups-ducks-swim-across"), mode: "child" });
    expect(await ducks.call("show_pairs", {}, 0)).toMatchObject({ reason: "not-allowed" });
    expect(await ducks.call("show_count", { row: "b" }, 0)).toMatchObject({ outcome: "done" });
    expect(ducks.stand().shown.at(-1)?.showing.counts).toHaveLength(9);
  });

  test("move the fork's birds, pair the rows, number one, and show the notebook's answer", async () => {
    const fork = await opened({ scene: scene("bars-compare-fork") });
    expect(await fork.call("show_pairs", {}, 0)).toMatchObject({ outcome: "done" });
    expect(fork.stand().shown.at(-1)?.showing).toMatchObject({
      pairs: [1, 2, 3, 4].map((n) => [`b-${n}`, `a-${n}`]),
      over: ["a-5", "a-6"],
    });
    expect(
      await fork.call("move", { from: "a", to: "b", count: 2, thing: "bird" }, 0),
    ).toMatchObject({
      outcome: "done",
      version: 1,
      state: { counts: { a: { bird: 4 }, b: { bird: 6 } } },
    });
    expect(await fork.call("show_pairs", { rows: ["a", "b"] }, 1)).toMatchObject({
      outcome: "done",
    });
    expect(fork.stand().shown.at(-1)).toEqual({
      showing: pairsShown(
        namedRows("bars-compare-fork"),
        { counts: { a: { bird: 4 }, b: { bird: 6 } } },
        ["a", "b"],
      ),
      version: 1,
    });
    expect(fork.stand().shown.at(-1)?.showing.over).toEqual(["b-5", "b-6"]);
    expect(await fork.call("move", { from: "b", to: "a", count: 1 }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { counts: { a: { bird: 5 }, b: { bird: 5 } } },
    });
    expect(await fork.call("show_count", { row: "a" }, 2)).toMatchObject({ outcome: "done" });
    expect(
      fork
        .stand()
        .shown.at(-1)
        ?.showing.counts.map((c) => c.count),
    ).toEqual([1, 2, 3, 4, 5]);
    const notebook = await opened({ scene: scene("bars-compare-notebook") });
    expect(await notebook.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(notebook.stand().shown.at(-1)?.showing).toMatchObject({
      faded: [{ group: "cupcakes", thing: "cupcake", count: 3 }],
      framed: ["option-3"],
    });
  });

  test("on a step that hides options, refuse a choice of one and take a choice of one shown", async () => {
    const step = (name: string, hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
      });
    const refusal = { outcome: "refused", reason: "bad-arguments" };
    const key = await step("bars-lesson-key", ["option-3", "option-5", "option-6"]);
    expect(
      key
        .stand()
        .parts()
        .some((p) => p.id.startsWith("option-")),
    ).toBe(false);
    expect(await key.call("choose", { option: "3" }, 0)).toMatchObject(refusal);
    const rows = await step("bars-compare-key", ["option-4"]);
    expect(await rows.call("choose", { option: "4" }, 0)).toMatchObject(refusal);
    expect(await rows.call("choose", { option: "3" }, 0)).toMatchObject({
      outcome: "done",
      state: { chosen: "3" },
    });
  });

  test("on a step that hides the button of pack, of deal or of heads, refuse its handle too", {
    timeout: 60_000,
  }, async () => {
    const heads = { counts: { fence: { hen: 8, rabbit: 2 } }, chosen: null };
    for (const [name, handle, state, button, args] of [
      ["equal-groups-2-key", "pack", { packed: 2 }, "pack", {}],
      ["equal-groups-2-fork", "deal", { dealt: 2 }, "deal", {}],
      ["legs-and-ears-2-key", "grow", heads, "grow-fence", { in: "fence" }],
    ] as const) {
      const step = (hidden: object) =>
        opened({
          mode: "child",
          segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], ...hidden }] },
        });
      const bare = await step({ hidden: [button] });
      expect(await bare.call(handle, { ...args, count: 2 }, 0)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
      const shown = await step({});
      expect(await shown.call(handle, { ...args, count: 2 }, 0)).toMatchObject({
        outcome: "done",
        state,
      });
    }
    // So with the button that passes a year.
    const ages = (hidden: object) =>
      opened({
        mode: "child",
        segment: {
          scenes: { s: scene("ages-2-fork") },
          steps: [{ scene: "s", moves: [], ...hidden }],
        },
      });
    const aged = await ages({ hidden: ["year"] });
    expect(await aged.call("year", { count: 3 }, 0)).toMatchObject({ reason: "bad-arguments" });
    const passing = await ages({});
    expect(await passing.call("year", { count: 3 }, 0)).toMatchObject({
      outcome: "done",
      state: { years: 3 },
    });
    // A scene that plays neither says so, as before.
    const none = await opened({
      mode: "child",
      segment: { scenes: { s: scene("bars-compare-key") }, steps: [{ scene: "s", moves: [] }] },
    });
    expect(await none.call("pack", { count: 1 }, 0)).toMatchObject({ reason: "op-not-in-scene" });
  });

  test("cut a strip, take its parts, suppose a number and show the answer on strips", async () => {
    const beads = await opened({ scene: scene("fractions-3-beads") });
    expect(await beads.call("cut", { bar: "beads", count: 1 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { cuts: { beads: [0] } },
    });
    expect(await beads.call("cut", { bar: "beads", count: 1 }, 1)).toMatchObject({
      outcome: "refused",
      reason: "take-first",
    });
    expect(await beads.call("take_parts", { bar: "beads", count: 1 }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { cuts: { beads: [1] } },
    });
    const fork = await opened({ scene: scene("equal-groups-3-fork") });
    expect(await fork.call("suppose", { of: "asked", number: 64 }, 0)).toMatchObject({
      outcome: "done",
      state: { supposed: { asked: 64 } },
    });
    expect(await fork.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(fork.stand().shown.at(-1)?.showing.number).toBe(140);
    for (const [handle, args, reason] of [
      ["show_steps", {}, "no-steps"],
      ["show_pairs", {}, "no-rows"],
      ["show_count", { row: "three" }, "no-rows"],
      ["grow", { in: "three", count: 1 }, "op-not-in-scene"],
      ["cut", { bar: "three", count: 1 }, "op-not-in-scene"],
    ] as const) {
      expect(await fork.call(handle, args as Json, 1), handle).toMatchObject({
        outcome: "refused",
        reason,
      });
    }
    // A move of strips is none of the things' mode, and the other way about.
    const key = await opened({ scene: scene("bars-lesson-key") });
    expect(await key.call("cut", { bar: "yard", count: 1 }, 0)).toMatchObject({
      reason: "op-not-in-scene",
    });
  });

  test("swap heads and show the answer on points, and none of the other modes' showings", async () => {
    const quiz = await opened({ scene: scene("points-quiz-left-out") });
    expect(await quiz.call("swap", { count: 3 }, 0)).toMatchObject({
      outcome: "done",
      state: { swapped: 3, chosen: null },
    });
    expect(await quiz.call("show_answer", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    for (const [handle, args, reason] of [
      ["swap", { count: 8 }, "no-heads"],
      ["swap", { count: -4 }, "none-swapped"],
      ["swap", { count: 5 }, "below-zero"],
      ["show_steps", {}, "no-steps"],
      ["show_pairs", {}, "no-rows"],
      ["show_count", { row: "right" }, "no-rows"],
      ["year", { count: 1 }, "op-not-in-scene"],
      ["write", { number: 3 }, "op-not-in-scene"],
    ] as const) {
      expect(await quiz.call(handle, args as Json, 1), handle).toMatchObject({
        outcome: "refused",
        reason,
      });
    }
    const told = await opened({ scene: scene("points-told") });
    expect(await told.call("show_answer", {}, 0)).toMatchObject({ reason: "no-goal" });
    const hidden = await opened({
      mode: "child",
      segment: {
        scenes: { s: scene("points-quiz-left-out") },
        steps: [{ scene: "s", moves: [], hidden: ["option-6"] }],
      },
    });
    expect(await hidden.call("choose", { option: "6" }, 0)).toMatchObject({
      reason: "bad-arguments",
    });
  });

  test("cut a ratio's row, a strip of percents and its parts, and show the answer on either", async () => {
    const beads = await opened({ scene: scene("ratio-sharing-5-key-part") });
    expect(await beads.call("split", { row: "before", into: 2 }, 0)).toMatchObject({
      outcome: "done",
      state: { split: { before: 2, after: 1 } },
    });
    expect(await beads.call("show_answer", {}, 1)).toMatchObject({ outcome: "done" });
    expect(beads.stand().shown.at(-1)?.showing).toEqual({ number: 8, framed: [] });
    const price = await opened({ scene: scene("percents-5-key-last") });
    expect(await price.call("divide", { into: 5 }, 0)).toMatchObject({ outcome: "done" });
    expect(await price.call("shift", { count: 1 }, 1)).toMatchObject({
      outcome: "done",
      state: { steps: [{ into: 5, parts: 1 }], supposed: null },
    });
    expect(await price.call("suppose", { of: "asked", number: 660 }, 2)).toMatchObject({
      outcome: "done",
      state: { steps: [{ into: 5, parts: 1 }], supposed: { asked: 660 } },
    });
    expect(await price.call("show_answer", {}, 3)).toMatchObject({ outcome: "done" });
    expect(price.stand().shown.at(-1)?.showing.number).toBe(648);
    for (const [stand, version, handle, args, reason] of [
      [beads, 1, "split", { row: "before", into: 2 }, "cut-so"],
      [beads, 1, "divide", { into: 2 }, "op-not-in-scene"],
      [beads, 1, "show_steps", {}, "no-steps"],
      [beads, 1, "show_count", { row: "before" }, "no-rows"],
      [price, 3, "shift", { count: 5 }, "none-left"],
      [price, 3, "suppose", { of: "unit", number: 9 }, "not-in-scene"],
      [price, 3, "split", { row: "before", into: 2 }, "op-not-in-scene"],
      [price, 3, "show_pairs", {}, "no-rows"],
    ] as const) {
      expect(await stand.call(handle, args as Json, version), handle).toMatchObject({
        outcome: "refused",
        reason,
      });
    }
    // On a step that hides a button, its handle is refused too, and the answer with its place.
    for (const [name, hidden, handle, args] of [
      ["ratio-sharing-5-key-part", ["split-before-2"], "split", { row: "before", into: 2 }],
      ["percents-5-key-last", ["divide-5"], "divide", { into: 5 }],
      ["percents-5-key-last", ["shift"], "shift", { count: 1 }],
    ] as const) {
      const step = await opened({
        mode: "child",
        segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
      });
      expect(await step.call(handle, args as Json, 0), handle).toMatchObject({
        reason: "bad-arguments",
      });
    }
    const bare = await opened({
      mode: "child",
      segment: {
        scenes: { s: scene("ratio-sharing-5-key-part") },
        steps: [{ scene: "s", moves: [], hidden: ["asked"] }],
      },
    });
    expect(await bare.call("show_answer", {}, 0)).toMatchObject({ reason: "no-answer" });
  });

  test("on a step that hides a cut's button or a number, refuse the handle that plays it", async () => {
    const step = (name: string, hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
      });
    const refusal = { outcome: "refused", reason: "bad-arguments" };
    const beads = await step("fractions-3-beads", ["cut-beads"]);
    expect(await beads.call("cut", { bar: "beads", count: 1 }, 0)).toMatchObject(refusal);
    // The answer has no place left on a step that hides the "?", with no option beside it.
    const key = await step("compare-groups-3-key", ["brace-2"]);
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ reason: "no-answer" });
    const more = await step("compare-groups-3-more", ["number-9"]);
    expect(await more.call("write", { number: 9 }, 0)).toMatchObject(refusal);
    expect(await more.call("write", { number: 27 }, 0)).toMatchObject({ outcome: "done" });
    expect(await more.call("write", { number: 10 }, 1)).toMatchObject({ reason: "no-number" });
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
