// The handles of balance through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; choose, order, swap, take and suppose play
// every scene vector's taps and the box's moves as the rules do; show_steps, show_values and
// show_answer give the panel what they read off the scene, or are refused; and on a task's scene in
// child mode the shell's handles pass while the kind's, of the class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { maxAlike } from "../../kinds/balance/alike.ts";
import file from "../../kinds/balance/balance.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import { ends, maxGroup, maxMean } from "../../kinds/balance/lever.ts";
import { maxBalances, maxCount, maxPlaces, maxRowNumber } from "../../kinds/balance/scene.ts";
import { places } from "../../kinds/balance/trial.ts";
import { idPattern, maxIdLength } from "../../kinds/line/things.ts";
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
import type { Showing } from "./answer.ts";
import { balanceHandles, spec } from "./handles.ts";
import { layout, panelParts } from "./layout.ts";
import { isDrawn } from "./sample.ts";
import { balanceWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
const folder = new URL("../../kinds/balance/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the layout's at the test host's width, without those
// the lesson's step hides.
const stand = () =>
  new Stand<Scene, State, Move, Showing>((view) =>
    panelParts(view.scene, layout(view.scene, 640, "en", hiddenOf(view)), "en"),
  );

const opened = (params: Record<string, unknown>) => openStand(balanceWidget, stand, params);

// The handle that plays a tap or a move of the box or the balances: choose, order, swap, take,
// suppose, off, share, join or halve, or on a beam distance, shift or place, its arguments the move's. A move on the rows of moves no handle makes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const m = move as Readonly<Record<string, unknown>>;
  if (typeof m.off === "string") {
    const { off, ...rest } = m;
    return { name: "off", args: { thing: off, ...rest } as Json };
  }
  if (typeof m.share === "number") {
    return { name: "share", args: { into: m.share, balance: m.balance as Json } };
  }
  if (typeof m.swap === "string") {
    return { name: "swap", args: { thing: m.swap, balance: m.balance as Json, by: m.by as Json } };
  }
  if ("put" in m) return { name: "put", args: { thing: m.put as Json, on: m.on as Json } };
  if (Object.keys(m).length !== 1) return { name: "", args: {} };
  if (typeof m.join === "number") return { name: "join", args: { row: m.join } };
  if (m.halve === true) return { name: "halve", args: {} };
  if (m.share === true) return { name: "share", args: {} };
  if (typeof m.place === "number") return { name: "place", args: { at: m.place } };
  if ("weigh" in m) return { name: "weigh", args: m.weigh === true ? {} : (m.weigh as Json) };
  if (typeof m.choose === "string") return { name: "choose", args: { option: m.choose } };
  if (typeof m.choose === "number") return { name: "choose", args: { number: m.choose } };
  for (const name of ["order", "swap", "take", "suppose", "distance", "shift"]) {
    if (name in m && typeof m[name] === "object") return { name, args: m[name] as Json };
  }
  return { name: "", args: {} };
}

const scene = (name: string): Json =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: Json }).scene;

const sceneNumbers = (name: string): string[] =>
  ((scene(name) as { box: number[] }).box ?? []).map((n) => `number-${n}`);

fileOfHandles("balance", file, new Handles(balanceWidget(stand)).list(), balanceHandles, { spec });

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

  test("name a shape as the kind's IDs, a number of the box within the kind's, and a row within its most", () => {
    const id = { type: "string", pattern: idPattern.source, maxLength: maxIdLength };
    const number = { type: "integer", minimum: 1, maximum: maxRowNumber };
    const row = { type: "integer", minimum: 1, maximum: maxBalances };
    expect(props("choose").number).toMatchObject(number);
    expect(props("swap").shape).toMatchObject(id);
    expect(props("swap").number).toMatchObject(number);
    expect(props("take").thing).toMatchObject(id);
    expect(props("take").row).toMatchObject(row);
    expect(props("suppose").take?.oneOf).toMatchObject([id, number]);
    expect(props("suppose").from).toMatchObject({ enum: ["left", "right"] });
    expect(props("suppose").row).toMatchObject(row);
    expect(props("join").row).toMatchObject(row);
  });

  test('name a thing on the balances, a balance or the "?", and a share within the kind\'s count', () => {
    const id = { type: "string", pattern: idPattern.source, maxLength: maxIdLength };
    const at = { type: "integer", minimum: 1, maximum: maxBalances };
    expect(props("swap").thing).toMatchObject(id);
    expect(props("swap").balance?.oneOf).toMatchObject([at, { const: "?" }]);
    expect(props("swap").by).toMatchObject(at);
    expect(props("off").thing).toMatchObject(id);
    expect(props("off").balance).toMatchObject(at);
    expect(props("share").into).toMatchObject({ type: "integer", minimum: 2, maximum: maxCount });
    expect(props("share").balance).toMatchObject(at);
  });

  test("name a thing alike by its place among the letters, and at most half of them on a pan", () => {
    const thing = { type: "integer", minimum: 1, maximum: maxAlike };
    expect(props("put").thing).toMatchObject(thing);
    expect(props("put").on).toMatchObject({ enum: [...places] });
    for (const pan of ["left", "right"]) {
      expect(props("weigh")[pan]).toMatchObject({ items: thing, maxItems: maxAlike / 2 });
    }
  });

  test("name a group, a number and a mean of a beam within the kind's", () => {
    const number = { type: "integer", minimum: 1, maximum: maxMean };
    expect(props("distance").group).toMatchObject({ enum: [...ends] });
    expect(props("distance").number).toMatchObject(number);
    expect(props("shift").group).toMatchObject({ enum: [...ends] });
    expect(props("shift").by).toMatchObject({ minimum: -maxGroup, maximum: maxGroup });
    expect(props("shift").to).toMatchObject({ minimum: 0, maximum: maxGroup });
    expect(props("place").at).toMatchObject({ minimum: 1, maximum: maxMean - 1 });
  });

  test("are fourteen moves and three showings, all of the class solve", () => {
    expect(balanceHandles.map((h) => [h.name, h.class])).toEqual([
      ["choose", "solve"],
      ["order", "solve"],
      ["swap", "solve"],
      ["take", "solve"],
      ["off", "solve"],
      ["share", "solve"],
      ["join", "solve"],
      ["halve", "solve"],
      ["suppose", "solve"],
      ["put", "solve"],
      ["weigh", "solve"],
      ["distance", "solve"],
      ["shift", "solve"],
      ["place", "solve"],
      ["show_steps", "solve"],
      ["show_values", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of balance through the shell", () => {
  test("play every scene vector's taps and the box's moves as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const vectors = vectorsWithStart<Scene, State, Move>(folder).filter(({ vector }) =>
      isDrawn(vector),
    );
    const played = await playEveryVector(vectors, () => balanceWidget(stand), handleOf);
    expect(played).toBeGreaterThan(60);
  });

  test("on a beam, play what the step shows alone, and lay no showing of what it hides", async () => {
    const beam = async (name: string, hidden: readonly string[]) => {
      const steps = [{ scene: "beam", moves: [], hidden }];
      const segment = { scenes: { beam: scene(name) }, steps };
      const widget = await opened({ segment, mode: "grown_up" });
      return (handle: string, args: Json) => widget.call(handle, args, 0);
    };
    const refused = { outcome: "refused", reason: "bad-arguments" };
    const sizes = ["size-left", "size-right"];
    const first = await beam("averages-6-key-distances", [...sizes, "number-3"]);
    expect(await first("shift", { group: "left", by: 5 })).toMatchObject(refused);
    expect(await first("distance", { group: "left", number: 3 })).toMatchObject(refused);
    expect(await first("distance", { group: "left", number: 5 })).toMatchObject({
      reason: "not-in-box",
    });
    expect(await first("shift", { group: "left", by: 1, to: 2 })).toMatchObject(refused);
    expect(await first("show_answer", {})).toMatchObject({ outcome: "done" });
    const hides = await beam("averages-6-key", [...sizes, "distance-left"]);
    expect(await hides("distance", { group: "left", number: 2 })).toMatchObject(refused);
    expect(await hides("show_answer", {})).toMatchObject(refused);
    expect(await hides("show_values", {})).toMatchObject(refused);
    // A fork's step hides the buttons, and its option's move is played all the same.
    const fork = await beam("averages-6-fork", ["to-left-5", "to-left-1", "to-right-1"]);
    expect(await fork("distance", { group: "left", number: 2 })).toMatchObject({
      reason: "op-not-in-scene",
    });
    expect(await fork("place", { at: 9 })).toMatchObject({ reason: "op-not-in-scene" });
    expect(await fork("show_steps", {})).toMatchObject({ reason: "no-steps" });
    expect(await fork("shift", { group: "right", to: 8 })).toMatchObject({ outcome: "done" });
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const widget = await opened({ scene: scene("balance-lesson-own"), mode: "child" });
    const args: Record<string, Json> = {
      choose: { option: "robot" },
      order: { at: 1, thing: "robot" },
      suppose: { thing: "robot" },
      swap: { shape: "robot", number: 4 },
      take: { thing: "robot", row: 1 },
      off: { thing: "robot", balance: 1 },
      share: { into: 2, balance: 1 },
      join: { row: 1 },
      put: { thing: 1, on: "left" },
      distance: { group: "left", number: 2 },
      shift: { group: "left", by: 1 },
      place: { at: 2 },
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
    await refused("balance-lesson-own", "choose", "not-an-option", { option: "kite" });
    await refused("balance-lesson-key", "choose", "op-not-in-scene", { option: "bell" });
    await refused("balance-lesson-riddle", "order", "op-not-in-scene", { at: 1, thing: "bus" });
    await refused("balance-lesson-riddle", "suppose", "op-not-in-scene", { thing: "bus" });
    await refused("balance-lesson-key", "order", "bad-arguments", { at: 4, thing: "bell" });
  });

  test("show on rows each shape's number and the number asked, and refuse the box's moves the rules refuse", async () => {
    const widget = await opened({ scene: scene("shape-sums-lesson-key") });
    const shown = [];
    for (const handle of ["show_values", "show_answer"]) {
      expect(await widget.call(handle, {}, 0), handle).toMatchObject({ outcome: "done" });
      shown.push(widget.stand().shown.at(-1)?.showing);
    }
    expect(shown).toEqual([
      { pans: [], options: [], row: [], values: { circle: 4, star: 7 } },
      { pans: [], options: [], row: [], asked: 7 },
    ]);
    // Rows that tell no shape alone tell each by the three added and shared.
    const joining = await opened({ scene: scene("shape-sums-3-key") });
    expect(await joining.call("show_values", {}, 0)).toMatchObject({ outcome: "done" });
    expect(joining.stand().shown.at(-1)?.showing.values).toEqual({
      square: 8,
      circle: 5,
      triangle: 12,
    });
    const step = await opened({ scene: scene("shape-sums-3-key-one-of-each") });
    expect(await step.call("show_answer", {}, 0)).toMatchObject({ reason: "no-option" });
    const refused = async (name: string, handle: string, reason: string, args: Json = {}) => {
      const w = await opened({ scene: scene(name) });
      expect(await w.call(handle, args, 0), `${name} ${handle}`).toMatchObject({
        outcome: "refused",
        reason,
      });
    };
    await refused("shape-sums-lesson-key", "show_steps", "no-steps");
    await refused("balance-lesson-key", "show_values", "no-values");
    await refused("shape-sums-lesson-key", "choose", "op-not-in-scene", { number: 4 });
    await refused("shape-sums-lesson-riddle", "choose", "not-in-box", { number: 5 });
    await refused("shape-sums-lesson-key", "swap", "no-shape", { shape: "heart", number: 4 });
    await refused("shape-sums-lesson-key", "take", "no-row", { thing: "circle", row: 3 });
    await refused("shape-sums-lesson-key", "suppose", "op-not-in-scene", {
      take: "circle",
      from: "left",
      row: 1,
    });
    await refused("shape-sums-lesson-fork", "suppose", "bad-arguments", {
      take: "square",
      from: "left",
    });
  });

  test("weigh what lies on the pans or the things named, but while the step hides the button or on another scene", async () => {
    const key = scene("weighings-4-key");
    const widget = await opened({ scene: key });
    const call = (name: string, args: Json, version: number) => widget.call(name, args, version);
    expect(await call("weigh", {}, 0)).toMatchObject({ reason: "pans-empty" });
    expect(await call("put", { thing: 9, on: "right" }, 0)).toMatchObject({ outcome: "done" });
    expect(await call("weigh", { left: [1, 2, 3] }, 1)).toMatchObject({ reason: "bad-arguments" });
    const three = { left: [1, 2, 3], right: [4, 5, 6] };
    expect(await call("weigh", three, 1)).toMatchObject({ outcome: "done", version: 2 });
    expect(await call("show_answer", {}, 2)).toMatchObject({ reason: "no-option" });
    const step = await opened({
      mode: "child",
      segment: { scenes: { key }, steps: [{ scene: "key", moves: [], hidden: ["weigh"] }] },
    });
    for (const args of [{}, three]) {
      expect(await step.call("weigh", args, 0)).toMatchObject({ reason: "bad-arguments" });
    }
    expect(await step.call("put", { thing: 1, on: "left" }, 0)).toMatchObject({ outcome: "done" });
    const other = await opened({ scene: scene("balance-lesson-key") });
    expect(await other.call("weigh", {}, 0)).toMatchObject({ outcome: "refused" });
    expect(await other.call("put", { thing: 1, on: "left" }, 0)).toMatchObject({
      outcome: "refused",
    });
  });

  test("on a step that hides the row, refuse a thing put on it and lay no chain on it", async () => {
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { key: scene("balance-lesson-key") },
        steps: [{ scene: "key", moves: [], hidden: ["order-2-3"] }],
      },
    });
    const ids = widget
      .stand()
      .parts()
      .map((part) => part.id);
    expect(ids.filter((id) => id.startsWith("order-"))).toEqual([]);
    expect(ids).toContain("b2-right-teddy-bear");
    expect(await widget.call("order", { at: 1, thing: "drum" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "row-hidden",
    });
    expect(widget.stand().shown).toEqual([]);
    // What the balances tell is the lower pans alone while the row is hidden.
    expect(await widget.call("show_steps", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(widget.stand().shown.at(-1)?.showing).toEqual({
      pans: ["b1-left", "b2-right"],
      options: [],
      row: [],
    });
    // An answer that is an option lays as it is beside a row hidden.
    const own = await opened({
      mode: "child",
      segment: {
        scenes: { own: scene("balance-lesson-own") },
        steps: [{ scene: "own", moves: [], hidden: ["order-1"] }],
      },
    });
    expect(await own.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(own.stand().shown.at(-1)?.showing).toEqual({
      pans: [],
      options: ["option-robot"],
      row: [],
    });
  });

  test("on a step that hides options or numbers of the box, refuse a call that names one", async () => {
    const step = (name: string, hidden: readonly string[]) => ({
      mode: "child",
      segment: { scenes: { s: scene(name) }, steps: [{ scene: "s", moves: [], hidden }] },
    });
    const refusal = { outcome: "refused", reason: "bad-arguments" };
    const own = await opened(step("balance-lesson-riddle", ["option-bus", "option-same"]));
    expect(await own.call("choose", { option: "bus" }, 0)).toMatchObject(refusal);
    expect(await own.call("choose", { option: "same" }, 0)).toMatchObject(refusal);
    expect(await own.call("choose", { option: "kite" }, 0)).toMatchObject({ outcome: "done" });
    const fork = await opened(step("balance-lesson-fork", ["option-car"]));
    expect(await fork.call("suppose", { thing: "car" }, 0)).toMatchObject(refusal);
    expect(await fork.call("suppose", { thing: "tractor" }, 0)).toMatchObject({ outcome: "done" });
    const chain = await opened(step("balance-lesson-key", ["option-drum"]));
    expect(await chain.call("order", { at: 1, thing: "drum" }, 0)).toMatchObject(refusal);
    expect(await chain.call("order", { at: 1, thing: "bell" }, 0)).toMatchObject({
      outcome: "done",
    });
    const sums = await opened(step("shape-sums-lesson-key", ["number-7"]));
    expect(await sums.call("swap", { shape: "circle", number: 7 }, 0)).toMatchObject(refusal);
    expect(await sums.call("swap", { shape: "circle", number: 4 }, 0)).toMatchObject({
      outcome: "done",
    });
    const guess = await opened(
      step("shape-sums-lesson-key", sceneNumbers("shape-sums-lesson-key")),
    );
    expect(
      guess
        .stand()
        .parts()
        .some((p) => p.id.startsWith("number-")),
    ).toBe(false);
    expect(await guess.call("swap", { shape: "circle", number: 3 }, 0)).toMatchObject(refusal);
  });

  test("add rows, take half and take a row off it, each refused by why, and half refused while its button is hidden", async () => {
    const widget = await opened({ scene: scene("shape-sums-3-key") });
    const call = (name: string, args: Json, version: number) => widget.call(name, args, version);
    expect(await call("halve", {}, 0)).toMatchObject({ reason: "nothing-joined" });
    for (const n of [1, 2, 3])
      expect(await call("join", { row: n }, n - 1)).toMatchObject({ outcome: "done" });
    expect(await call("halve", {}, 3)).toMatchObject({ outcome: "done", version: 4 });
    expect(await call("join", { row: 4 }, 4)).toMatchObject({ reason: "no-row" });
    expect(await call("join", { row: 1 }, 4)).toMatchObject({
      outcome: "done",
      state: { chosen: null, joined: { rows: [1, 2, 3], halves: 1, off: [1] } },
    });
    expect(await call("halve", {}, 5)).toMatchObject({ reason: "row-off" });
    const plain = await opened({ scene: scene("shape-sums-3-riddle") });
    expect(await plain.call("halve", {}, 0)).toMatchObject({ reason: "op-not-in-scene" });
    const step = await opened({
      mode: "child",
      segment: {
        scenes: { s: scene("shape-sums-3-key") },
        steps: [{ scene: "s", moves: [{ join: 1 }, { join: 2 }, { join: 3 }], hidden: ["halve"] }],
      },
    });
    expect(await step.call("halve", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("take a row off a row and share what is left, with no arguments, refused by why and while the button is hidden", async () => {
    const widget = await opened({ scene: scene("shape-sums-4-key") });
    const call = (name: string, args: Json, version: number) => widget.call(name, args, version);
    expect(await call("share", {}, 0)).toMatchObject({ reason: "nothing-joined" });
    expect(await call("join", { row: 2 }, 0)).toMatchObject({ outcome: "done" });
    expect(await call("share", {}, 1)).toMatchObject({ reason: "two-shapes" });
    expect(await call("halve", {}, 1)).toMatchObject({ reason: "op-not-in-scene" });
    expect(await call("join", { row: 1 }, 1)).toMatchObject({ outcome: "done" });
    for (const args of [{ into: 4 }, { balance: 1 }] as Json[]) {
      expect(await call("share", args, 2)).toMatchObject({ reason: "bad-arguments" });
    }
    expect(await call("share", { into: 4, balance: 1 }, 2)).toMatchObject({ outcome: "refused" });
    expect(await call("share", {}, 2)).toMatchObject({
      outcome: "done",
      state: { chosen: null, joined: { rows: [2], off: [1], shared: 4 } },
    });
    expect(await call("join", { row: 1 }, 3)).toMatchObject({ reason: "row-shared" });
    const step = await opened({
      mode: "child",
      segment: {
        scenes: { s: scene("shape-sums-4-key") },
        steps: [{ scene: "s", moves: [{ join: 2 }, { join: 1 }], hidden: ["share"] }],
      },
    });
    expect(await step.call("share", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("share the sum of the rows and suppose what one of each comes to, each refused by why", async () => {
    const widget = await opened({ scene: scene("shape-sums-5-fork") });
    const call = (name: string, args: Json, version: number) => widget.call(name, args, version);
    expect(await call("suppose", { together: 30 }, 0)).toMatchObject({ reason: "not-in-box" });
    for (const args of [{ together: 75, thing: "pencil" }, { together: 0 }] as Json[]) {
      expect(await call("suppose", args, 0)).toMatchObject({ outcome: "refused" });
    }
    expect(await call("suppose", { together: 75 }, 0)).toMatchObject({ outcome: "done" });
    expect(await call("join", { row: 1 }, 1)).toMatchObject({ outcome: "done" });
    expect(await call("share", {}, 2)).toMatchObject({ reason: "unlike-counts" });
    expect(await call("join", { row: 2 }, 2)).toMatchObject({ outcome: "done" });
    expect(await call("share", {}, 3)).toMatchObject({
      outcome: "done",
      state: {
        chosen: null,
        joined: { rows: [1, 2], off: [], shared: 3 },
        supposed: { together: 75 },
      },
    });
  });

  test("suppose a shape's number while the step hides the row of options, held to the scene's box", async () => {
    const name = "shape-sums-2-fork";
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { s: scene(name) },
        steps: [{ scene: "s", moves: [], hidden: sceneNumbers(name) }],
      },
    });
    expect(await widget.call("suppose", { shape: "circle", number: 12 }, 0)).toMatchObject({
      outcome: "refused",
      reason: "not-in-box",
    });
    expect(await widget.call("suppose", { shape: "circle", number: 11 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: null, supposed: { shape: "circle", number: 11 } },
    });
    expect(await widget.call("choose", { number: 21 }, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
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
