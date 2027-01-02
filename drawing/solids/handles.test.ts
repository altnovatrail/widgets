// The handles of solids through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; the moves play every scene vector's
// moves as the rules do; show_answer, show_makers, show_hidden and show_count give the panel what
// they read off the scene, or are refused; and on a task's scene in child mode the shell's handles
// pass while the kind's, of the class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { Move, Scene, State } from "../../kinds/solids/kind.ts";
import file from "../../kinds/solids/solids.handles.json" with { type: "json" };
import schema from "../../kinds/solids/solids.schema.json" with { type: "json" };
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
import { none, type Showing } from "./answer.ts";
import { hiddenShown } from "./counting.ts";
import { solidsHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { shown } from "./showing.ts";
import { read } from "./vectors.fixture.ts";
import { solidsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
const folder = new URL("../../kinds/solids/vectors/", import.meta.url);

// A panel that lays nothing: its parts are the panel's at the test host's width, with what the
// lesson's step hides left out.
const stand = () =>
  new Stand<Scene, State, Move, Showing>(
    (view) =>
      shown(view.scene, view.state, layout(view.scene, 640, "en", hiddenOf(view)), "en", null)
        .parts,
  );

const opened = (params: Record<string, unknown>) => openStand(solidsWidget, stand, params);

// The handle that plays a move: its name the move's, its arguments the move's value under the
// handle's name for it, or the value's own members.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const m = move as Readonly<Record<string, unknown>>;
  if (Object.keys(m).length !== 1) return { name: "", args: {} };
  if ("paint" in m) return { name: "paint", args: { at: m.paint as Json } };
  if ("choose" in m) return { name: "choose", args: { thing: m.choose as Json } };
  if ("look" in m) return { name: "look", args: { from: m.look as Json } };
  if ("add" in m) return { name: "add", args: { tower: m.add as Json } };
  if ("fill" in m) return { name: "fill", args: m.fill as Json };
  if ("suppose" in m) return { name: "suppose", args: m.suppose as Json };
  if ("take" in m) return { name: "take", args: { cut: m.take as Json } };
  if ("lift" in m) return { name: "lift", args: { layer: m.lift as Json } };
  if ("fold" in m) return { name: "fold", args: { square: m.fold as Json } };
  if ("saw" in m) return { name: "saw", args: {} };
  if ("roll" in m) return { name: "roll", args: { square: m.roll as Json } };
  for (const name of ["wrap", "sink", "layer"]) if (name in m) return { name, args: {} };
  if ("put" in m) return { name: "put", args: { at: m.put as Json } };
  if ("remove" in m) return { name: "remove", args: { at: m.remove as Json } };
  if ("apart" in m) return { name: "apart", args: { block: m.apart as Json } };
  if ("lay" in m) return { name: "lay", args: { layers: m.lay as Json } };
  if ("flat" in m) return { name: "flat", args: { pair: m.flat as Json } };
  if (m.way === true) return { name: "way", args: {} };
  return { name: "", args: {} };
}

const scene = (name: string): Json =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: Json }).scene;

fileOfHandles("solids", file, new Handles(solidsWidget(stand)).list(), solidsHandles, {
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
    for (const id of ["a", "back", "ben-2", "0", "6", "20", "500", "10000"])
      expect(thing.test(id), id).toBe(true);
    for (const id of ["A", "-a", "06", "010", "10001", "box-"])
      expect(thing.test(id), id).toBe(false);
    expect(props("look").from).toMatchObject({ enum: (ofMove("look") as Node).enum });
    expect(props("show_makers").from).toMatchObject({
      enum: ["front", "back", "left", "right", "top"],
    });
  });

  test("name a square of the plan, a tower of a wall and a face's dots as the kind's moves do", () => {
    const defs = schema.$defs as unknown as Record<string, Node>;
    const fill = (ofMove("fill") as { properties: Record<string, Node> }).properties;
    expect(fill.at).toMatchObject({ $ref: "#/$defs/tower" });
    expect(props("fill").at).toMatchObject({ pattern: defs.tower?.pattern });
    const { minimum, maximum } = fill.number as { minimum: number; maximum: number };
    expect(props("fill").number).toMatchObject({ type: "integer", minimum, maximum });
    expect(props("add").tower).toMatchObject({ pattern: (ofMove("add") as Node).pattern });
    expect(ofMove("suppose")).toMatchObject({ $ref: "#/$defs/supposed" });
    const forms = (defs.supposed as unknown as { oneOf: { properties: Record<string, Node> }[] })
      .oneOf;
    const supposed = forms[0]?.properties as Record<string, Node>;
    expect(supposed.face).toMatchObject({ $ref: "#/$defs/id" });
    expect(props("suppose").face).toMatchObject({
      pattern: defs.id?.pattern,
      maxLength: defs.id?.maxLength,
    });
    expect(supposed.dots).toMatchObject({ $ref: "#/$defs/dots" });
    expect(props("suppose").dots).toMatchObject({
      type: "integer",
      minimum: defs.dots?.minimum,
      maximum: defs.dots?.maximum,
    });
  });

  test("suppose by one of the forms the kind's move has, and roll to its squares", () => {
    const { supposed } = schema.$defs as unknown as Record<
      string,
      { oneOf: { properties: object; required: string[] }[] }
    >;
    const own = specs.find((h) => h.name === "suppose")?.inputSchema as unknown as {
      properties: object;
      oneOf: { properties: object; required: string[] }[];
    };
    expect(own.oneOf.map((form) => form.required)).toEqual(supposed?.oneOf.map((f) => f.required));
    expect(own.oneOf.map((form) => Object.keys(form.properties))).toEqual(
      supposed?.oneOf.map((form) => Object.keys(form.properties)),
    );
    const painted = supposed?.oneOf[1]?.properties as { painted: { items: Node } };
    const { minimum, maximum } = painted.painted.items;
    expect((props("suppose").painted as { items: Node }).items).toMatchObject({ minimum, maximum });
    const roll = ofMove("roll") as Node;
    expect(props("roll").square).toMatchObject({ minimum: roll.minimum, maximum: roll.maximum });
    const more = Object.assign({}, ...(supposed?.oneOf ?? []).map((f) => f.properties));
    const { stands, copies, along } = more as { stands: Node; copies: Node; along: Node };
    expect(props("suppose").along).toMatchObject({ enum: along.enum });
    expect(props("suppose").stands).toMatchObject({
      minItems: stands.minItems,
      maxItems: stands.maxItems,
    });
    expect(props("suppose").copies).toMatchObject({
      minimum: copies.minimum,
      maximum: copies.maximum,
    });
  });

  test("name a place, one of two blocks and the layers of bricks as the kind's moves do", () => {
    for (const name of ["put", "remove"]) {
      expect(props(name).at).toMatchObject({ pattern: (ofMove(name) as Node).pattern });
    }
    expect(props("apart").block).toMatchObject({ enum: (ofMove("apart") as Node).enum });
    const lay = ofMove("lay") as Node;
    expect(props("lay").layers).toMatchObject({ minimum: lay.minimum, maximum: lay.maximum });
  });

  test("name a pair of a box's faces as the kind's move does", () => {
    expect(props("flat").pair).toMatchObject({ enum: (ofMove("flat") as Node).enum });
  });

  test("name a cut, a layer and a square of a net as the kind's moves do", () => {
    const defs = schema.$defs as unknown as Record<string, Node>;
    const id = { pattern: defs.id?.pattern, maxLength: defs.id?.maxLength };
    for (const [name, arg] of [
      ["take", "cut"],
      ["fold", "square"],
    ] as const) {
      expect(ofMove(name)).toMatchObject({ $ref: "#/$defs/id" });
      expect(props(name)[arg]).toMatchObject(id);
    }
    expect(ofMove("lift")).toMatchObject({ $ref: "#/$defs/level" });
    expect(props("lift").layer).toMatchObject({
      type: "integer",
      minimum: defs.level?.minimum,
      maximum: defs.level?.maximum,
    });
  });

  test("are twenty moves and four showings, all of the class solve", () => {
    expect(solidsHandles.map((h) => [h.name, h.class])).toEqual([
      ["paint", "solve"],
      ["choose", "solve"],
      ["look", "solve"],
      ["fill", "solve"],
      ["add", "solve"],
      ["suppose", "solve"],
      ["take", "solve"],
      ["lift", "solve"],
      ["fold", "solve"],
      ["saw", "solve"],
      ["roll", "solve"],
      ["wrap", "solve"],
      ["put", "solve"],
      ["remove", "solve"],
      ["sink", "solve"],
      ["layer", "solve"],
      ["apart", "solve"],
      ["lay", "solve"],
      ["flat", "solve"],
      ["way", "solve"],
      ["show_answer", "solve"],
      ["show_makers", "solve"],
      ["show_hidden", "solve"],
      ["show_count", "solve"],
    ]);
  });
});

describe("the handles of solids through the shell", () => {
  test("play every scene vector's moves as the rules do, in grown-up mode", async () => {
    const vectors = vectorsWithStart<Scene, State, Move>(folder);
    const played = await playEveryVector(vectors, () => solidsWidget(stand), handleOf);
    expect(played).toBeGreaterThan(150);
    // Over 150 moves through the shell: seconds under coverage on a loaded host.
  }, 60_000);

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const widget = await opened({ scene: scene("views-tall-one-at-back"), mode: "child" });
    const args: Record<string, Json> = {
      paint: { at: "view-front-1-1" },
      choose: { thing: "d" },
      look: { from: "back" },
      fill: { at: "back-1", number: 1 },
      add: { tower: "front-1" },
      suppose: { face: "bottom", dots: 3 },
      take: { cut: "front" },
      lift: { layer: 2 },
      fold: { square: "star" },
      saw: {},
      roll: { square: 2 },
      put: { at: "place-1-1" },
      remove: { at: "place-1-1" },
      apart: { block: "first" },
      lay: { layers: 1 },
      flat: { pair: "front-top" },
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
        ...none,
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
    await refused("cubes-and-dice-tower-behind", "show_hidden", "no-hidden");
    await refused("solids-dice-fork", "show_hidden", "no-building");
    await refused("cubes-and-dice-wall-of-four", "show_count", "no-building");
    await refused("solids-cubes-plan", "fill", "not-ground", { at: "front-1", number: 1 });
    await refused("solids-cubes-plan", "fill", "not-in-box", { at: "back-1", number: 4 });
    await refused("solids-cubes-plan", "fill", "bad-arguments", { at: "side-1", number: 1 });
    await refused("solids-cubes-key", "fill", "op-not-in-scene", { at: "back-1", number: 1 });
    await refused("cubes-and-dice-wall-of-four", "add", "no-tower", { tower: "front-3" });
    await refused("solids-cubes-key", "add", "op-not-in-scene", { tower: "front-2" });
    await refused("solids-dice-fork", "suppose", "no-face", { face: "top", dots: 3 });
    await refused("solids-dice-fork", "suppose", "bad-arguments", { face: "bottom", dots: 7 });
    await refused("cubes-and-dice-die-bottom", "suppose", "op-not-in-scene", {
      face: "bottom",
      dots: 3,
    });
    await refused("views-3-fork", "take", "no-cut", { cut: "side-2" });
    await refused("views-3-key", "lift", "bad-arguments", { layer: 1 });
    await refused("views-3-key", "lift", "no-layer", { layer: 3 });
    await refused("views-3-box", "lift", "not-to-lift", { layer: 2 });
    await refused("nets-3-key", "fold", "not-joined", { square: "umbrella" });
    await refused("views-3-key", "show_count", "no-building");
    await refused("nets-3-key", "show_makers", "no-building", { from: "front" });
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

  test("show the hidden cube and the count from the side the eye is at", async () => {
    const widget = await opened({ scene: scene("solids-cubes-key") });
    expect(await widget.call("show_hidden", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(widget.stand().shown.at(-1)).toEqual({
      showing: { ...none, out: ["back-2-1"] },
      version: 0,
    });
    expect(await widget.call("show_count", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    const counted = widget.stand().shown.at(-1)?.showing;
    expect(counted?.out).toEqual(["back-2-1"]);
    expect(counted?.counted).toMatchObject({ "back-1-2": 1, "back-2-1": 4, "front-3-1": 7 });
    // From behind the fork's building hides no cube the front shows: the eye's side is read.
    const fork = await opened({ scene: scene("solids-lesson-fork") });
    await fork.call("look", { from: "back" }, 0);
    const from = (eye: "front" | "back") =>
      hiddenShown(read(scene("solids-lesson-fork")), eye) as Showing | string;
    const turned = await fork.call("show_hidden", {}, 1);
    expect(turned.outcome).toBe(typeof from("back") === "string" ? "refused" : "done");
  });

  test("write the plan's answer, lay the dots asked and play the moves of the plan, the wall and the dice", async () => {
    const plan = await opened({ scene: scene("solids-cubes-plan") });
    expect(await plan.call("fill", { at: "back-2", number: 2 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { filled: { "back-2": 2 } },
    });
    expect(await plan.call("show_answer", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(plan.stand().shown.at(-1)?.showing.plan).toEqual({
      "back-1": 2,
      "back-2": 2,
      "back-3": 1,
      "front-2": 1,
      "front-3": 1,
    });
    const die = await opened({ scene: scene("cubes-and-dice-die-bottom") });
    await die.call("show_answer", {}, 0);
    expect(die.stand().shown.at(-1)?.showing).toMatchObject({
      things: ["box-3"],
      dots: { bottom: 3 },
    });
    const wall = await opened({ scene: scene("cubes-and-dice-wall-of-four") });
    expect(await wall.call("add", { tower: "front-2" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { added: { "front-2": 1 } },
    });
    const fork = await opened({ scene: scene("solids-dice-fork") });
    expect(await fork.call("suppose", { face: "bottom", dots: 3 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { supposed: { face: "bottom", dots: 3 } },
    });
  });

  test("on a step that hides a thing among the options, or the box, refuse a tap's handle that names it", async () => {
    const step = (hidden: string[]) => ({
      mode: "child",
      segment: {
        scenes: { riddle: scene("solids-lesson-riddle"), plan: scene("solids-cubes-plan") },
        steps: [
          { scene: "riddle", moves: [], hidden },
          { scene: "plan", moves: [], hidden },
        ],
      },
    });
    const some = await opened(step(["box-b", "box-3"]));
    const ids = some
      .stand()
      .parts()
      .map((p) => p.id);
    expect(ids).toContain("box-a");
    expect(ids).not.toContain("box-b");
    expect(await some.call("choose", { thing: "b" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    // A thing the box lacks is the rules' to refuse.
    expect(await some.call("choose", { thing: "z" }, 0)).not.toMatchObject({
      reason: "bad-arguments",
    });
    expect(await some.call("choose", { thing: "a" }, 0)).toMatchObject({
      outcome: "done",
      state: { chosen: "a" },
    });
    const whole = await opened(step(["box"]));
    expect(await whole.call("choose", { thing: "a" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on a step that hides a button, refuse the move it makes, and no other", async () => {
    const step = (key: string, hidden: string[], moves: Json[] = []) => ({
      mode: "child",
      segment: { scenes: { key: scene(key) }, steps: [{ scene: "key", moves, hidden }] },
    });
    const refusal = { outcome: "refused", reason: "bad-arguments" };
    const sawn = await opened(step("views-4-key", ["saw"]));
    expect(await sawn.call("saw", {}, 0)).toMatchObject(refusal);
    expect(await sawn.call("suppose", { painted: [2] }, 0)).toMatchObject({ outcome: "done" });
    const back = await opened(step("nets-4-key", ["roll-back"], [{ roll: 2 }]));
    expect(await back.call("roll", { square: 1 }, 0)).toMatchObject(refusal);
    expect(await back.call("roll", { square: 3 }, 0)).toMatchObject({
      outcome: "done",
      state: { square: 3 },
    });
    // On a scene with no such button the rules say why.
    const other = await opened(step("views-3-key", ["saw"]));
    expect(await other.call("saw", {}, 0)).toMatchObject({ reason: "op-not-in-scene" });
  });

  test("on a step that hides a pair of a box's faces, refuse laying it flat, and no other", async () => {
    const step = (hidden: string[]) => ({
      mode: "child",
      segment: {
        scenes: { key: scene("views-6-key") },
        steps: [{ scene: "key", moves: [], hidden }],
      },
    });
    const one = await opened(step(["flat-left-top"]));
    expect(await one.call("flat", { pair: "left-top" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await one.call("way", {}, 0)).toMatchObject({ outcome: "refused", reason: "not-flat" });
    expect(await one.call("flat", { pair: "front-top" }, 0)).toMatchObject({
      outcome: "done",
      state: { shown: "front-top", way: false },
    });
    expect(await one.call("way", {}, 1)).toMatchObject({ outcome: "done", state: { way: true } });
    const button = await opened(step(["way"]));
    await button.call("flat", { pair: "front-top" }, 0);
    expect(await button.call("way", {}, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("on a step of the plan that hides a card, refuse writing its number", async () => {
    const plan = await opened({
      mode: "child",
      segment: {
        scenes: { plan: scene("solids-cubes-plan") },
        steps: [{ scene: "plan", moves: [], hidden: ["box-3"] }],
      },
    });
    expect(await plan.call("fill", { at: "back-1", number: 3 }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await plan.call("fill", { at: "back-1", number: 2 }, 0)).toMatchObject({
      outcome: "done",
    });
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
