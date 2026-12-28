// The handles of cycle through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own, its arguments the kind's schema's, a
// dial's form and the peg's or a day's; the six moves play every scene vector of a dial, a wheel,
// a page, a strip, two clocks that part and a ring of places as the rules do; the way and the
// answer give the panel what they read off the scene, or are refused; a hint is a highlight of a
// part the panel lays, the lessons of clock times and of the days of the week alike; and on a
// task's scene in child mode the shell's handles pass while the kind's, of the class solve, are
// refused.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/cycle/cycle.handles.json" with { type: "json" };
import schema from "../../kinds/cycle/cycle.schema.json" with { type: "json" };
import { maxDriftHours, minDriftHours } from "../../kinds/cycle/drift.ts";
import { maxApart } from "../../kinds/cycle/driftScene.ts";
import {
  type Move,
  onDrift,
  onPage,
  onRing,
  onWheel,
  type Scene,
  type State,
} from "../../kinds/cycle/kind.ts";
import { minLength } from "../../kinds/cycle/page.ts";
import { maxCounted, maxDigits } from "../../kinds/cycle/ring.ts";
import { maxClaim } from "../../kinds/cycle/ringScene.ts";
import { maxDate } from "../../kinds/cycle/wheel.ts";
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
import { driftLayout } from "./drift.ts";
import { driftHeldOf, driftShownParts } from "./driftShowing.ts";
import { cycleHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { pageAt, pageLayout } from "./page.ts";
import { pageHeldOf, pageShownParts } from "./pageShowing.ts";
import { ringLayout } from "./ring.ts";
import { ringHeldOf, ringShownParts } from "./ringShowing.ts";
import { heldOf, shownParts } from "./showing.ts";
import { answerShown, NOTHING, type Showing, wayShown } from "./shown.ts";
import { drifts, named, pages, rings, vectors, wheels } from "./vectors.fixture.ts";
import { wheelLayout } from "./wheel.ts";
import { wheelHeldOf, wheelShownParts } from "./wheelShowing.ts";
import { cycleWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };

// A panel that lays nothing: its parts are those of the state at the test host's width, in the
// scene's mode, with what the lesson's step hides left out.
const partsOf = (scene: Scene, state: State, hidden: readonly string[] = []) => {
  if (onWheel(scene)) {
    const l = wheelLayout(scene, 640, false, hidden);
    return wheelShownParts(scene, l, wheelHeldOf(scene, state), "en");
  }
  if (onPage(scene)) {
    const l = pageAt(scene, pageLayout(scene, 640), state);
    return pageShownParts(scene, l, pageHeldOf(scene, state), "en");
  }
  if (onDrift(scene))
    return driftShownParts(driftLayout(scene, 640), driftHeldOf(scene, state), "en");
  if (onRing(scene)) return ringShownParts(ringLayout(scene, 640), ringHeldOf(scene, state), "en");
  return shownParts(layout(scene, 640, hidden), heldOf(scene, state), "en");
};
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) => partsOf(view.scene, view.state, hiddenOf(view)));
const widget = () => cycleWidget(stand);
const opened = (params: Record<string, unknown>) => openStand(cycleWidget, stand, params);
const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);
const scene = (name: string): Json =>
  (vectorsWithStart<Json, State, Move>(folder).find((v) => v.name === `${name}.json`)?.vector
    .scene ?? null) as Json;

// The handle that plays a move, its arguments the move's as the vector writes them, which may be
// what no schema takes: a tap on a dial chooses a clock, elsewhere a day.
function handleOf(move: Move, scene: Json): { readonly name: string; readonly args: Json } {
  // A move of two operations at once, or no object, is no move a handle's arguments carry.
  if (typeof move !== "object" || move === null || Object.keys(move).length !== 1) {
    return { name: "", args: {} };
  }
  if ("hop" in move) return { name: "hop", args: move.hop as unknown as Json };
  if ("choose" in move) {
    const day = typeof scene === "object" && scene !== null && !("dial" in scene);
    return { name: "choose", args: day ? { day: move.choose } : { clock: move.choose } };
  }
  // The handle supposes the hour kept and no other, so a move of another is none it carries.
  const supposed = "suppose" in move ? move.suppose : undefined;
  if (
    typeof supposed === "object" &&
    supposed !== null &&
    ("hour" in supposed || "clock" in supposed)
  ) {
    const { hour, ...args } = supposed as { readonly [member: string]: Json };
    const carried = hour === "kept" && "clock" in args;
    return carried ? { name: "suppose", args } : { name: "", args: {} };
  }
  if (supposed !== undefined) return { name: "suppose", args: supposed as unknown as Json };
  if ("begin" in move) return { name: "begin", args: { day: move.begin } };
  if ("jump" in move) return { name: "jump", args: move.jump as unknown as Json };
  if ("times" in move) return { name: "times", args: { digits: move.times } };
  return { name: "", args: {} };
}

fileOfHandles("cycle", file, new Handles(widget()).list(), cycleHandles, { spec });

describe("the arguments of the handles of cycle", () => {
  const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
  const props = (name: string) =>
    specs.find((h) => h.name === name)?.inputSchema.properties as { [name: string]: Node };
  const handles = new Handles(widget());
  // The forms of a handle's arguments, a dial's first.
  const forms = (name: string) =>
    ((specs.find((h) => h.name === name)?.inputSchema.oneOf ?? []) as { properties: Node }[]).map(
      (form) => form.properties as { [name: string]: Node },
    );
  const hopOf = (form: number) =>
    (schema.$defs.move.oneOf[form] as { properties: { hop: { properties: unknown } } }).properties
      .hop.properties as { by: { minimum: number; maximum: number } };

  test("name a clock and its hops, or the peg's days, or a day, as the kind's schema does", () => {
    const [dialHop, pegHop] = forms("hop");
    const [clock, day] = forms("choose");
    for (const named of [dialHop, clock]) {
      expect(named?.clock).toMatchObject({ type: "string", pattern: schema.$defs.clock.pattern });
    }
    for (const [form, by] of [dialHop?.by, pegHop?.by].entries()) {
      expect(by).toMatchObject({
        type: "integer",
        minimum: hopOf(form).by.minimum,
        maximum: hopOf(form).by.maximum,
        not: { const: 0 },
      });
    }
    expect(day?.day).toMatchObject({
      type: "string",
      pattern: schema.$defs.day.pattern,
      not: { enum: schema.$defs.day.not.enum },
    });
    const { by } = schema.$defs.supposed.properties;
    const [kept, wrong, month, pair, ring] = forms("suppose");
    expect(kept?.by).toMatchObject({
      minimum: by.minimum,
      maximum: by.maximum,
      not: { const: 0 },
    });
    expect(kept?.clock).toMatchObject({ pattern: schema.$defs.clock.pattern });
    expect(wrong?.by).toMatchObject({ minimum: minDriftHours, maximum: maxDriftHours });
    expect(wrong?.time).toMatchObject({ pattern: schema.$defs.time.pattern });
    expect(month?.length).toMatchObject({ minimum: minLength, maximum: maxDate });
    expect(pair?.by).toMatchObject({ minimum: minDriftHours, maximum: maxDriftHours });
    expect(pair?.apart).toMatchObject({ minimum: 0, maximum: maxApart });
    expect(ring?.answer).toMatchObject({ minimum: 0, maximum: maxClaim });
    const [places, rounds] = forms("jump");
    expect(places?.by).toMatchObject({ minimum: 1, maximum: maxCounted });
    expect(rounds?.rounds).toMatchObject({ minimum: 1, maximum: maxCounted });
    expect(props("times").digits).toMatchObject({ minimum: 1, maximum: maxDigits + 1 });
    expect(props("begin").day).toMatchObject({ pattern: schema.$defs.day.pattern });
    expect(props("show_best_path")).toBeUndefined();
  });

  test("take every clock that turns and every clock to choose of every dial's vector, every day of every wheel and every page, and nothing past the schema", {
    timeout: 60_000,
  }, () => {
    for (const { file: name, scene: s } of vectors) {
      for (const clock of s.turning ?? []) {
        expect(handles.fits("hop", { clock, by: 1 }), name).toBe(true);
        expect(handles.fits("hop", { clock, by: -s.reach }), name).toBe(true);
        expect(handles.fits("hop", { clock, by: 1, minutes: 60 }), name).toBe(true);
        expect(handles.fits("suppose", { clock, by: s.reach }), name).toBe(true);
      }
      for (const clock of s.among ?? []) {
        expect(handles.fits("choose", { clock }), name).toBe(true);
      }
    }
    for (const { file: name, scene: s } of wheels) {
      for (const day of s.wheel.days) {
        expect(handles.fits("choose", { day: day.id }), name).toBe(true);
      }
    }
    for (const { file: name, scene: s } of pages) {
      for (const day of s.page.days ?? []) {
        expect(handles.fits("begin", { day: day.id }), name).toBe(true);
      }
    }
    for (const args of [
      { by: 4, time: "12:20" },
      { by: 12, time: "1:05" },
      { length: 28 },
      { length: 31 },
    ])
      expect(handles.fits("suppose", args), JSON.stringify(args)).toBe(true);
    for (const args of [{ by: 7 }, { rounds: 32 }]) expect(handles.fits("jump", args)).toBe(true);
    for (const digits of [1, 5]) expect(handles.fits("times", { digits })).toBe(true);
    for (const by of [-365, -31, -20, -7, 1, 7, 20, 31, 365])
      expect(handles.fits("hop", { by })).toBe(true);
    const past: [string, unknown][] = [
      ["hop", { clock: "A", by: 0 }],
      ["hop", { clock: "A", by: 145 }],
      ["hop", { clock: "A", by: 1.5 }],
      ["hop", { clock: "A" }],
      ["hop", { clock: "a-b", by: 1 }],
      ["hop", { clock: "A", by: 1, hours: 1 }],
      ["choose", { clock: "" }],
      ["choose", { clock: "abcdefghijklm" }],
      ["hop", { by: 0 }],
      ["hop", { by: 366 }],
      ["hop", { by: 1, minutes: 60 }],
      ["hop", { clock: "A", by: 1, minutes: 30 }],
      ["suppose", { clock: "T", by: 0 }],
      ["suppose", { clock: "T", by: -145 }],
      ["suppose", { clock: "T" }],
      ["suppose", { by: -6 }],
      ["suppose", { by: 13, time: "12:20" }],
      ["suppose", { by: 4, time: "13:20" }],
      ["suppose", { by: 4, time: "12:20", length: 28 }],
      ["suppose", { clock: "T", by: 4, time: "12:20" }],
      ["suppose", { length: 27 }],
      ["suppose", { time: "12:20" }],
      ["suppose", { by: 7, apart: 481 }],
      ["suppose", { by: 7, apart: 42, time: "4:28" }],
      ["suppose", { apart: 42 }],
      ["suppose", { answer: 1000 }],
      ["suppose", { answer: 3, by: 7 }],
      ["jump", { by: 0 }],
      ["jump", { by: 7, rounds: 1 }],
      ["jump", { rounds: 0 }],
      ["jump", {}],
      ["times", { digits: 6 }],
      ["times", {}],
      ["begin", { day: "peg" }],
      ["begin", {}],
      ["suppose", { clock: "T", by: -6, hour: "kept" }],
      ["hop", { by: 1, day: "sat" }],
      ["choose", { clock: "A", day: "sat" }],
      ["choose", { day: "peg" }],
      ["choose", { day: "1st" }],
      ["choose", {}],
      ["show_best_path", { clock: "A" }],
      ["show_answer", { clock: "A" }],
    ];
    for (const [handle, args] of past) {
      expect(handles.fits(handle, args as Json), `${handle} ${JSON.stringify(args)}`).toBe(false);
    }
  });

  test("are six moves and two showings, all of the class solve", () => {
    expect(cycleHandles.map((h) => [h.name, h.class])).toEqual([
      ["hop", "solve"],
      ["choose", "solve"],
      ["begin", "solve"],
      ["jump", "solve"],
      ["times", "solve"],
      ["suppose", "solve"],
      ["show_best_path", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of cycle through the shell", () => {
  test("play every scene vector of a dial, a wheel, a page, a strip, two clocks that part and a ring as the rules do, in grown-up mode", async () => {
    const all = vectorsWithStart<Scene, State, Move>(folder);
    const read = (list: readonly { readonly file: string }[]) =>
      all.filter(({ name }) => list.some((v) => v.file === name || `${v.file}.json` === name));
    expect(read(vectors).length).toBe(vectors.length);
    expect(read(wheels).length + read(pages).length).toBe(wheels.length + pages.length);
    expect(read(drifts).length + read(rings).length).toBe(drifts.length + rings.length);
    expect(await playEveryVector(all, widget, handleOf)).toBeGreaterThan(300);
  }, 60_000);

  test("show the way and the answer of the key, each at the version it is made at, and hop A to the lesson's state", async () => {
    const key = await opened({ scene: scene("cycle-lesson-key") });
    expect(await key.call("show_best_path", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    const read = named("cycle-lesson-key");
    expect(key.stand().shown).toEqual([
      { showing: wayShown(read), version: 0 },
      { showing: answerShown(read), version: 0 },
    ]);
    expect(wayShown(read)).toMatchObject({
      way: [
        { clock: "A", hour: 10, hop: 1, each: 60 },
        { clock: "A", hour: 11, hop: 2, each: 60 },
        { clock: "A", hour: 12, hop: 3, each: 60 },
        { clock: "A", hour: 1, hop: 4, each: 60 },
      ],
    });
    expect(answerShown(read)).toEqual({
      ...NOTHING,
      hands: { clock: "A", time: [1, 30] },
      framed: ["y"],
    });
    expect(await key.call("hop", { clock: "A", by: 4 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { hops: { A: 4 }, chosen: null },
    });
    expect(await key.call("choose", { clock: "y" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { hops: { A: 4 }, chosen: "y" },
    });
  });

  test("show the way and the answer of the wheel's key and of the fish's page, and hop the peg to the lesson's state", async () => {
    const key = await opened({ scene: scene("cycle-wheel-key") });
    expect(await key.call("show_best_path", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(await key.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(key.stand().shown.map(({ showing }) => [showing.landed.length, showing.framed])).toEqual(
      [
        [10, []],
        [0, ["tue"]],
      ],
    );
    expect(await key.call("hop", { by: 7 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { hops: 7 },
    });
    expect(await key.call("hop", { by: 3 }, 1)).toMatchObject({ version: 2, state: { hops: 10 } });
    const both = await opened({ scene: scene("cycle-wheel-hop-and-choose") });
    expect(await both.call("hop", { by: 10 }, 0)).toMatchObject({
      state: { hops: 10, chosen: null },
    });
    expect(await both.call("choose", { day: "tue" }, 1)).toMatchObject({
      state: { hops: 10, chosen: "tue" },
    });
    const fish = await opened({ scene: scene("calendar-fish-feed-one-row") });
    expect(await fish.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(fish.stand().shown.at(-1)?.showing.framed).toEqual(["18", "head-sun"]);
    expect(await fish.call("hop", { by: 7 }, 0)).toMatchObject({ state: { hops: 7 } });
  });

  test("play the fork of the minutes: the hour kept, then the hops back that meet its goal", async () => {
    const fork = await opened({ scene: scene("cycle-minutes-fork") });
    expect(await fork.call("suppose", { clock: "T", by: -6 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { hops: { T: 0 }, supposed: { clock: "T", by: -6, hour: "kept" } },
    });
    expect(await fork.call("suppose", { clock: "T", by: -1 }, 1)).toMatchObject({
      outcome: "refused",
      reason: "same-hour",
    });
    expect(await fork.call("undo", {}, 1)).toMatchObject({ outcome: "done", version: 2 });
    expect(await fork.call("hop", { clock: "T", by: -6 }, 2)).toMatchObject({
      outcome: "done",
      version: 3,
      state: { hops: { T: -6 }, supposed: null },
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
    await refused("cases", "show_best_path", "no-goal");
    await refused("cases", "show_answer", "no-goal");
    await refused("clocks-read-eight", "show_best_path", "no-hops");
    await refused("cycle-swapped", "show_best_path", "no-hops");
    await refused("cycle-wheel-key", "hop", "not-a-move", { clock: "A", by: 1 });
    await refused("cycle-wheel-hop-and-choose", "choose", "not-a-move", { clock: "mon" });
    await refused("cycle-wheel-hop-and-choose", "choose", "no-day", { day: "fun" });
    await refused("cycle-wheel-key", "choose", "op-not-in-scene", { day: "tue" });
    await refused("cycle-lesson-key", "choose", "not-a-move", { day: "y" });
    await refused("calendar-fish-feed-one-row", "hop", "not-a-move", { clock: "A", by: 1 });
    await refused("cycle-lesson-key", "hop", "not-a-move", { by: 1 });
    await refused("calendar-fish-feed-one-row", "choose", "op-not-in-scene", { day: "thu" });
    await refused("calendar-fish-feed-one-row", "hop", "off-page", { by: -11 });
    await refused("cycle-wheel-riddle", "hop", "op-not-in-scene", { by: 1 });
    await refused("cycle-lesson-riddle", "hop", "op-not-in-scene", { clock: "R", by: 1 });
    await refused("cycle-lesson-key", "hop", "not-turning", { clock: "x", by: 1 });
    await refused("cycle-lesson-key", "hop", "no-clock", { clock: "Q", by: 1 });
    await refused("cycle-lesson-key", "choose", "not-choosable", { clock: "A" });
    await refused("cycle-lesson-fork", "choose", "op-not-in-scene", { clock: "T" });
    await refused("cycle-lesson-key", "hop", "bad-arguments", { clock: "A", by: 0 });
    await refused("cycle-minutes-key", "suppose", "op-not-in-scene", { clock: "A", by: 5 });
    await refused("cycle-wheel-key", "suppose", "not-a-move", { clock: "A", by: 5 });
    await refused("cycle-minutes-key", "hop", "too-far", { clock: "A", by: 25 });
    const far = await opened({ scene: scene("cycle-lesson-fork") });
    expect(await far.call("hop", { clock: "T", by: -12 }, 0)).toMatchObject({ outcome: "done" });
    expect(await far.call("hop", { clock: "T", by: -1 }, 1)).toMatchObject({
      outcome: "refused",
      reason: "too-far",
    });
  });

  test("lay the brief's hints as highlights of parts the panel lays, and refuse one it does not lay", async () => {
    for (const [name, parts] of [
      ["cycle-lesson-key", ["A-short"]],
      ["cycle-lesson-key", ["A-9-10"]],
      ["cycle-lesson-key", ["A-12-1"]],
      ["cycle-lesson-key", ["A-on"]],
      ["cycle-lesson-fork", ["T-short"]],
      ["cycle-lesson-riddle", ["R-short"]],
      ["cycle-minutes-riddle", ["R-long"]],
      ["cycle-minutes-key", ["A-9"]],
      ["cycle-minutes-key", ["A-12-1"]],
      ["cycle-minutes-key", ["A-on"]],
      ["cycle-minutes-fork", ["T-short"]],
      ["cycle-wheel-key", ["sheet-sat"]],
      ["cycle-wheel-key", ["sat-sun"]],
      ["cycle-wheel-key", ["week"]],
      ["cycle-wheel-fork", ["sheet-mon"]],
      ["cycle-wheel-fork", ["peg"]],
      ["cycle-wheel-riddle", ["sheet-fri"]],
      ["cycle-wheel-riddle", ["fri-sat"]],
    ] as const) {
      const w = await opened({ scene: scene(name) });
      expect(await w.call("highlight", { parts: [...parts] }, 0), name).toMatchObject({
        outcome: "done",
      });
      expect(w.stand().highlighted.at(-1)).toEqual(parts);
    }
    // A clock to choose is answered whole: its hours are no parts.
    const key = await opened({ scene: scene("cycle-lesson-key") });
    expect(await key.call("highlight", { parts: ["x-9"] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test.each([
    ["clocks-seeds-water-later", { clock: "A", by: 1 }, { clock: "A" }, "A-short"],
    ["calendar-play-twelve-days", { by: 7 }, { day: "tue" }, "sheet-thu"],
  ] as const)(
    "on a task's scene in child mode, %s, pass the shell's handles and refuse the kind's",
    async (name, hop, choose, part) => {
      const task = await opened({ scene: scene(name), mode: "child" });
      const args: { [handle: string]: Json } = {
        hop,
        choose,
        begin: { day: "mon" },
        suppose: { clock: "A", by: 1 },
        jump: { by: 1 },
        times: { digits: 1 },
      };
      for (const handle of cycleHandles) {
        expect(await task.call(handle.name, args[handle.name] ?? {}, 0), handle.name).toMatchObject(
          {
            outcome: "refused",
            version: 0,
            reason: "not-allowed",
          },
        );
      }
      expect(await task.call("highlight", { parts: [part] }, 0)).toMatchObject({
        outcome: "done",
        version: 0,
      });
      expect(task.stand().shown).toEqual([]);
    },
  );

  test("on a step that hides clocks to choose, refuse a choice of one and take the others", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { key: scene("cycle-lesson-key") },
        steps: [{ scene: "key", moves: [], hidden: ["x", "z"] }],
      },
    });
    const ids = lesson
      .stand()
      .parts()
      .map((part) => part.id);
    expect(ids.filter((id) => ["x", "y", "z"].includes(id))).toEqual(["y"]);
    for (const clock of ["x", "z"]) {
      expect(await lesson.call("choose", { clock }, 0), clock).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    expect(await lesson.call("choose", { clock: "y" }, 0)).toMatchObject({ outcome: "done" });
    // A clock of no choice is the rules' to refuse, and the clock that turns still hops.
    expect(await lesson.call("choose", { clock: "A" }, 1)).toMatchObject({
      reason: "not-choosable",
    });
    expect(await lesson.call("hop", { clock: "A", by: 1 }, 1)).toMatchObject({ outcome: "done" });
  });

  test("on a step that hides a mark of a date reached, point at no mark, and at it on the next", async () => {
    const lesson = async (step: { hidden?: string[] }) =>
      opened({
        mode: "child",
        segment: {
          scenes: { key: scene("cycle-far-key") },
          steps: [{ scene: "key", moves: [], ...step }],
        },
      });
    const highlight = { parts: ["date-fri"] };
    expect(
      await (await lesson({ hidden: ["date-fri"] })).call("highlight", highlight, 0),
    ).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await (await lesson({})).call("highlight", highlight, 0)).toMatchObject({
      outcome: "done",
    });
  });

  test("play, show and take back in a lesson's segment in child mode", async () => {
    const lesson = await opened({
      mode: "child",
      segment: {
        scenes: { key: scene("cycle-lesson-key"), fork: scene("cycle-lesson-fork") },
        steps: [
          { scene: "key", moves: [] },
          { scene: "fork", moves: [] },
        ],
      },
    });
    expect(await lesson.call("hop", { clock: "A", by: 1 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { hops: { A: 1 }, chosen: null },
    });
    expect(await lesson.call("show_best_path", {}, 1)).toMatchObject({ outcome: "done" });
    expect(await lesson.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { hops: { A: 0 }, chosen: null },
    });
  });
});
