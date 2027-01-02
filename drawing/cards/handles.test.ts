// The handles of cards through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; choose and count play every scene vector's
// taps as the rules do; fill writes a number of two circles' box; show_answer gives the panel the
// answer read off the scene, numbered on a goal of counts, the parts' counts on a goal of parts;
// and on a task's scene in child mode the shell's handles pass while the kind's, of the class
// solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/cards/cards.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cards/kind.ts";
import type { AnyMove, AnyScene, AnyState, ModeMove, ModeScene } from "../../kinds/cards/modes.ts";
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
import { hiddenOf } from "../panel.ts";
import { cardsHandles, spec } from "./handles.ts";
import { heapsPanel } from "./heaps.ts";
import { layout } from "./layout.ts";
import type { ModePanel } from "./modePanel.ts";
import { modeText } from "./modeText.ts";
import { placesPanel } from "./places.ts";
import { isDrawn } from "./sample.ts";
import { setPanel } from "./set.ts";
import { type AnswerShown, panelParts, type Showings } from "./showing.ts";
import { cardsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const kindSchema = JSON.parse(
  readFileSync(new URL("../../kinds/cards/cards.schema.json", import.meta.url), "utf8"),
) as Node;
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];

/** The parts a mode's own panel lays at the test host's width. */
function modeParts(view: View<AnyScene, AnyState, AnyMove>): readonly DrawnPart[] {
  const { scene, state } = view as unknown as View<ModeScene, AnyState, AnyMove>;
  const panel = { heaps: heapsPanel, set: setPanel, places: placesPanel }[
    scene.mode
  ] as unknown as ModePanel<ModeScene, AnyState>;
  const look = { says: modeText("en"), hidden: hiddenOf(view), hosted: false };
  return panel.laid(scene, state, 640, look, { taken: null, answered: false })
    .parts as readonly DrawnPart[];
}

// A panel that lays nothing: its parts are the layout's at the test host's width, with the parts
// a lesson's step hides left out, and it records the highlights and the answers shown.
class Stand implements Drawing<AnyScene, AnyState, AnyMove>, Showings {
  view?: View<AnyScene, AnyState, AnyMove>;
  answered = 0;
  readonly highlighted: (readonly string[])[] = [];
  readonly shown: AnswerShown[] = [];
  start(view: View<AnyScene, AnyState, AnyMove>): void {
    this.view = view;
  }
  show(view: View<AnyScene, AnyState, AnyMove>): void {
    this.view = view;
  }
  settings(_settings: Settings): void {}
  parts(): readonly DrawnPart[] {
    const any = this.view as View<AnyScene, AnyState, AnyMove>;
    if ("mode" in any.scene) return modeParts(any);
    const view = any as unknown as View<Scene, State, Move>;
    const laid = layout(view.scene, 640, hiddenOf(view));
    return panelParts(view.scene, view.state, laid, "en").map((part) => ({
      id: part.id,
      label: part.label,
      box: part.box,
      look: part.look,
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
  answer(shown: AnswerShown): void {
    this.shown.push(shown);
  }
  shows(): void {
    this.answered++;
  }
}

async function opened(params: Record<string, unknown>) {
  let stand: Stand | undefined;
  const widget = await openShell(
    cardsWidget((_surface: Surface<AnyMove>) => {
      stand = new Stand();
      return stand;
    }),
    params,
  );
  return { ...widget, stand: () => stand as Stand };
}

/** The key of a value as JSON, none where it is no JSON a key takes. */
function keyOf(value: unknown): string | undefined {
  try {
    return canonicalKey(value as Json);
  } catch {
    return undefined;
  }
}

// The handle that plays a move of a mode with a root member of its own, with the move's own
// arguments by the names a call gives them; none for any other move.
function modeHandleOf(move: ModeMove): { readonly name: string; readonly args: Json } | null {
  if (typeof move !== "object") return null;
  if ("write" in move) return { name: "write", args: { card: move.write } };
  if ("put" in move) {
    // A move of no form names no heap, or none to a call.
    const { card, to } = Object(move.put) as { card?: number; to?: number };
    return card === undefined || to === undefined
      ? { name: "", args: {} }
      : { name: "put", args: { card, heap: to } };
  }
  if ("aside" in move) return { name: "aside", args: { card: move.aside } };
  if ("pick" in move) return { name: "pick", args: { digit: move.pick } };
  if ("orders" in move) return { name: "orders", args: { digits: move.orders } };
  if ("without" in move) return { name: "without", args: { digit: move.without } };
  if ("lay" in move) return { name: "lay", args: move.lay };
  if ("back" in move) return { name: "back", args: { at: move.back } };
  if ("guess" in move) return { name: "guess", args: { digits: move.guess } };
  return "keep" in move ? { name: "keep", args: { what: move.keep } } : null;
}

// The handle that plays a tap: choose, its part the move's; count, its part the scene's option
// that names the move's count; place, turn, try and fill, their arguments the move's own; miss,
// the circle; suppose, the move's counts as one argument.
// A move that is no tap, or a count no option names, no handle makes.
function handleOf(move: AnyMove, scene: Json): { readonly name: string; readonly args: Json } {
  const none = { name: "", args: {} };
  if (Object.keys(move).length !== 1) return none;
  const ofMode = modeHandleOf(move as ModeMove);
  if (ofMode !== null) return ofMode;
  const { choose, count } = move as { readonly choose?: unknown; readonly count?: unknown };
  if (typeof choose === "string") return { name: "choose", args: { part: choose } };
  const { miss, suppose } = move as { readonly miss?: Json; readonly suppose?: Json };
  if (miss !== undefined) return { name: "miss", args: { circle: miss } };
  if (suppose !== undefined) return { name: "suppose", args: { counts: suppose } };
  for (const name of ["place", "turn", "try", "fill"] as const) {
    const args = (move as Readonly<Record<string, unknown>>)[name];
    if (args !== undefined) return { name, args: args as Json };
  }
  if (count === undefined) return none;
  const options = (scene as { readonly options?: readonly { id: string; count?: unknown }[] })
    .options;
  const key = keyOf(count);
  const option = options?.find((o) => key !== undefined && keyOf(o.count) === key);
  return option === undefined ? none : { name: "count", args: { part: option.id } };
}

const vectors = vectorsWithStart<AnyScene, AnyState, AnyMove>(
  new URL("../../kinds/cards/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));
const scene = (name: string): Json => {
  const found = vectors.find((v) => v.name === name);
  if (found === undefined) throw new Error(`no scene vector ${name}`);
  return found.vector.scene as unknown as Json;
};

fileOfHandles("cards", file, new Handles(cardsWidget(() => new Stand())).list(), cardsHandles, {
  spec,
});

describe("the arguments of the handles of cards", () => {
  test("name a card or an option as the kind's schema does", () => {
    const defs = kindSchema.$defs as { id: { pattern: string } };
    for (const [name, members] of [
      ["choose", ["part"]],
      ["count", ["part"]],
      ["place", ["at", "card"]],
      ["turn", ["at"]],
      ["try", ["card"]],
    ] as const) {
      const properties = specs.find((h) => h.name === name)?.inputSchema.properties as Node;
      expect(Object.keys(properties), name).toEqual(members);
      for (const member of members) {
        expect(properties[member], `${name} ${member}`).toMatchObject({
          type: "string",
          pattern: defs.id.pattern,
        });
      }
    }
  });

  test("are a tap, a count, a tile laid, turned and tried, a number filled, those outside a circle written, the parts supposed, the modes' moves, and the answer shown, all of the class solve", () => {
    expect(cardsHandles.map((h) => [h.name, h.class])).toEqual([
      ["choose", "solve"],
      ["count", "solve"],
      ["place", "solve"],
      ["turn", "solve"],
      ["try", "solve"],
      ["fill", "solve"],
      ["miss", "solve"],
      ["suppose", "solve"],
      ["write", "solve"],
      ["put", "solve"],
      ["aside", "solve"],
      ["pick", "solve"],
      ["orders", "solve"],
      ["without", "solve"],
      ["lay", "solve"],
      ["back", "solve"],
      ["guess", "solve"],
      ["keep", "solve"],
      ["show_answer", "solve"],
    ]);
  });

  test("name a slot as the kind's schema does, and a number of its box", () => {
    const defs = kindSchema.$defs as { id: { pattern: string } };
    const properties = specs.find((h) => h.name === "fill")?.inputSchema.properties as Node;
    expect(Object.keys(properties)).toEqual(["at", "number"]);
    expect(properties.at).toMatchObject({ type: "string", pattern: defs.id.pattern });
    expect(properties.number).toMatchObject({ type: "integer", minimum: 0, maximum: 1000 });
  });

  test("name a circle as the kind's schema does", () => {
    const move = (kindSchema.$defs as { move: { properties: { miss: Node } } }).move;
    const properties = specs.find((h) => h.name === "miss")?.inputSchema.properties as Node;
    expect((properties.circle as Node).enum).toEqual(move.properties.miss.enum);
  });

  test("name the parts supposed as the kind's schema does", () => {
    const move = (kindSchema.$defs as { move: { properties: { suppose: Node } } }).move;
    const names = (move.properties.suppose.propertyNames as { enum: string[] }).enum;
    const suppose = specs.find((h) => h.name === "suppose")?.inputSchema as Node;
    const { counts } = suppose.properties as { counts: Node };
    expect(Object.keys(counts.properties as Node)).toEqual(names);
  });
});

describe("the handles of cards on two circles", () => {
  test("fill a part and take the number back, and refuse a slot or a number amiss", async () => {
    const widget = await opened({ scene: scene("circles-key-fill.json") });
    expect(await widget.call("fill", { at: "in-1-2", number: 5 }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: [], filled: { "in-1-2": 5 } },
    });
    expect(await widget.call("fill", { at: "in-1-2", number: 5 }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: [] },
    });
    for (const [args, reason] of [
      [{ at: "circle-1", number: 5 }, "not-fillable"],
      [{ at: "in-1", number: 9 }, "not-in-box"],
    ] as const) {
      expect(await widget.call("fill", args, 2), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
        reason,
      });
    }
  });

  test("on a step that hides the box of numbers, or a number of it, refuse a fill of a number hidden", async () => {
    const circles = scene("circles-key-fill.json");
    const hiding = (hidden: readonly string[]) =>
      opened({
        segment: { scenes: { circles }, steps: [{ scene: "circles", moves: [], hidden }] },
      });
    const whole = await hiding(["box"]);
    const ids = whole
      .stand()
      .parts()
      .map((part) => part.id);
    expect(ids.filter((id) => id === "box" || id.startsWith("number-"))).toEqual([]);
    expect(await whole.call("fill", { at: "in-1", number: 3 }, 0)).toMatchObject({
      reason: "bad-arguments",
    });
    const one = await hiding(["number-3"]);
    expect(await one.call("fill", { at: "in-1", number: 3 }, 0)).toMatchObject({
      reason: "bad-arguments",
    });
    expect(await one.call("fill", { at: "in-1", number: 6 }, 0)).toMatchObject({ outcome: "done" });
    // A number not the box's is the rules' to refuse.
    expect(await one.call("fill", { at: "in-1", number: 9 }, 1)).toMatchObject({
      reason: "not-in-box",
    });
  });

  test("suppose the parts by a way of the scene, take it back, and refuse any other", async () => {
    const widget = await opened({ scene: scene("attributes-2-fork.json") });
    const way = { "in-1": 14, "in-2": 9 };
    expect(await widget.call("suppose", { counts: way }, 0)).toMatchObject({
      outcome: "done",
      state: { chosen: [], supposed: way },
    });
    expect(await widget.call("suppose", { counts: { "in-1": 14, "in-2": 3 } }, 1)).toMatchObject({
      outcome: "refused",
      reason: "not-supposable",
    });
    expect(await widget.call("suppose", { counts: { "in-2": 9, "in-1": 14 } }, 1)).toMatchObject({
      outcome: "done",
      state: { chosen: [] },
    });
  });

  test("write how many are outside a circle, change nothing by a second call, and refuse a circle amiss", async () => {
    const widget = await opened({ scene: scene("attributes-5-box.json") });
    const state = { chosen: [], missed: ["circle-2"] };
    expect(await widget.call("miss", { circle: "circle-2" }, 0)).toMatchObject({
      outcome: "done",
      state,
    });
    expect(await widget.call("miss", { circle: "circle-2" }, 1)).toMatchObject({
      outcome: "done",
      state,
    });
    expect(await widget.call("miss", { circle: "circle-3" }, 2)).toMatchObject({
      outcome: "refused",
      reason: "no-part",
    });
    const untapped = await opened({ scene: scene("attributes-5-riddle.json") });
    expect(await untapped.call("miss", { circle: "circle-1" }, 0)).toMatchObject({
      reason: "not-missable",
    });
  });

  test("show how many are outside each circle, where the goal asks that", async () => {
    const widget = await opened({ scene: scene("attributes-5-key-cannot.json") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect((widget.stand().shown[0] as AnswerShown).regions).toEqual([
      { id: "miss-1", n: 6 },
      { id: "miss-2", n: 8 },
      { id: "miss-3", n: 11 },
    ]);
  });

  test("show the counts of the parts the givens tell, and the option of the answer", async () => {
    const widget = await opened({ scene: scene("attributes-whistle-or-cartwheel.json") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    const shown = widget.stand().shown[0] as AnswerShown;
    expect(shown.parts).toEqual([]);
    expect(shown.regions?.length).toBeGreaterThan(0);
    const chooser = await opened({ scene: scene("circles-choose-part.json") });
    expect(await chooser.call("choose", { part: "in-1-2" }, 0)).toMatchObject({
      outcome: "done",
      state: { chosen: ["in-1-2"] },
    });
  });
});

describe("the handles of cards through the shell", () => {
  test("play every scene vector's taps as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const made = new Map<string, number>();
    const counting = (move: AnyMove, scene: Json) => {
      const handle = handleOf(move, scene);
      made.set(handle.name, (made.get(handle.name) ?? 0) + 1);
      return handle;
    };
    const played = await playEveryVector(vectors, () => cardsWidget(() => new Stand()), counting);
    expect(played).toBeGreaterThan(10);
    // The fork's counts and those of the panel's vectors go through count, and the tiles laid,
    // turned and tried through their handles, none skipped unseen.
    expect(made.get("count")).toBeGreaterThanOrEqual(4);
    for (const name of ["place", "turn", "try", "fill", "suppose"]) {
      expect(made.get(name), name).toBeGreaterThanOrEqual(3);
    }
    const modes = ["write", "put", "aside", "pick", "orders", "without", "lay", "back", "guess"];
    for (const name of [...modes, "keep"]) expect(made.get(name), name).toBeGreaterThanOrEqual(2);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const widget = await opened({ scene: scene("riddle.json"), mode: "child" });
    const argsOf: Readonly<Record<string, Json>> = {
      show_answer: {},
      place: { at: "C", card: "C" },
      turn: { at: "C" },
      try: { card: "C" },
      fill: { at: "in-1", number: 5 },
      miss: { circle: "circle-1" },
      suppose: { counts: { "in-1": 5 } },
      write: { card: 18 },
      put: { card: 18, heap: 1 },
      aside: { card: 0 },
      pick: { digit: 1 },
      orders: { digits: [1, 2] },
      without: { digit: 0 },
      lay: { digit: 1, at: "day-1" },
      back: { at: "day-1" },
      guess: { digits: [1, 2, 3, 4] },
      keep: { what: "one" },
    };
    for (const handle of cardsHandles) {
      const args = argsOf[handle.name] ?? { part: "C" };
      expect(await widget.call(handle.name, args, 0), handle.name).toMatchObject({
        outcome: "refused",
        version: 0,
        reason: "not-allowed",
      });
    }
    expect(await widget.call("highlight", { parts: ["bips", "C"] }, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    expect(widget.stand().highlighted.at(-1)).toEqual(["bips", "C"]);
    for (const name of ["undo", "reset", "camera", "clear"]) {
      const answer = await widget.call(name, {}, 0);
      expect((answer as { reason?: string }).reason, name).not.toBe("not-allowed");
    }
    expect(widget.stand().shown).toEqual([]);
  });

  test("show the answer read off the scene: the cards that meet the goal and the table's signs", async () => {
    const widget = await opened({ scene: scene("key.json") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({
      outcome: "done",
      version: 0,
    });
    const shown = widget.stand().shown[0] as AnswerShown;
    expect(shown.parts).toEqual(["B"]);
    // Horns, and no hat: A has both horns and a hat, B horns alone.
    expect(shown.cells.slice(0, 4)).toEqual([
      { id: "cell:A:horns", fits: true },
      { id: "cell:A:no-hat", fits: false },
      { id: "cell:B:horns", fits: true },
      { id: "cell:B:no-hat", fits: true },
    ]);
    expect(await widget.call("choose", { part: "B" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "not-choosable",
    });
  });

  test("lay the count an option names, take it back by a second count, and refuse a part that names none", async () => {
    const widget = await opened({ scene: scene("lesson-count-fork.json") });
    const kinds = { by: "kinds", sign: "kind", of: { sign: "family", is: "fruit" } };
    expect(await widget.call("count", { part: "kinds" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: [], counted: kinds },
    });
    expect(await widget.call("count", { part: "kinds" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: [] },
    });
    for (const [part, reason] of [
      ["n3", "not-countable"],
      ["g-lemon-2", "not-countable"],
      ["nothing", "no-part"],
    ] as const) {
      expect(await widget.call("count", { part }, 2), part).toMatchObject({
        outcome: "refused",
        reason,
      });
    }
    expect(await widget.call("count", { part: "a:b" }, 2)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("play the fork's counts from a view that hides their options, and refuse a call that names one", async () => {
    const fork = scene("lesson-count-fork.json");
    const hidden = ["every", "strawberries", "kinds"];
    const fruit = { sign: "family", is: "fruit" };
    // Each of the fork's three moves is the step's position, played from a view that hides its
    // option, as the lesson's fork plays it: the count stays the scene's.
    for (const counted of [
      { by: "things", of: fruit },
      { by: "things", of: { sign: "kind", is: "strawberry" } },
      { by: "kinds", sign: "kind", of: fruit },
    ]) {
      const widget = await opened({
        mode: "grown_up",
        segment: {
          scenes: { fork },
          steps: [{ scene: "fork", moves: [{ count: counted }], hidden }],
        },
      });
      const said = widget
        .stand()
        .parts()
        .map((part) => part.id);
      for (const id of hidden) expect(said, id).not.toContain(id);
      expect(said).toEqual(expect.arrayContaining(["n2", "n3", "n4", "n7"]));
      expect(widget.stand().view?.state).toEqual({ chosen: [], counted });
      // The tutor's count of a hidden option, a choice of it or a highlight of it is refused.
      for (const [handle, args] of [
        ["count", { part: "kinds" }],
        ["choose", { part: "every" }],
        ["highlight", { parts: ["strawberries"] }],
      ] as const) {
        expect(await widget.call(handle, args, 0), handle).toMatchObject({
          outcome: "refused",
          reason: "bad-arguments",
        });
      }
      // The numbers to choose, shown, are the pen's, as with nothing hidden.
      expect(await widget.call("choose", { part: "n3" }, 0)).toMatchObject({
        outcome: "refused",
        reason: "not-choosable",
      });
    }
  });

  test("show the answer of a count: the cards it counts numbered in order and the option of its number ringed", async () => {
    const widget = await opened({ scene: scene("lesson-count-key.json") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    const fruits = ["A-apple-1", "A-apple-2", "A-apple-3", "A-banana-1"];
    expect(widget.stand().shown.at(-1)).toEqual({
      parts: ["n7"],
      numbers: [...fruits, "B-pear-1", "B-pear-2", "B-pear-3"].map((id, i) => ({ id, n: i + 1 })),
      cells: [],
    });
    // A count of kinds numbers the first card of each kind and rings the number of kinds.
    const fork = await opened({ scene: scene("lesson-count-fork.json") });
    await fork.call("show_answer", {}, 0);
    expect(fork.stand().shown.at(-1)).toEqual({
      parts: ["n3"],
      numbers: ["g-strawberry-1", "g-lemon-1", "g-pear-1"].map((id, i) => ({ id, n: i + 1 })),
      cells: [],
    });
    // A group with the most counts afresh in each basket and rings the basket's option.
    const riddle = await opened({ scene: scene("lesson-count-riddle.json") });
    await riddle.call("show_answer", {}, 0);
    const b = ["B-apple-1", "B-apple-2", "B-apple-3", "B-lemon-1"];
    expect(riddle.stand().shown.at(-1)).toEqual({
      parts: ["b"],
      numbers: [
        { id: "A-pear-1", n: 1 },
        { id: "A-pear-2", n: 2 },
        ...b.map((id, i) => ({ id, n: i + 1 })),
      ],
      cells: [],
    });
  });

  test("lay, turn and try a tile as the taps do, and refuse a gap, a tile or a try amiss", async () => {
    const widget = await opened({ scene: scene("lesson-dominoes-key.json") });
    expect(await widget.call("place", { at: "gap", card: "C" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: [], laid: { gap: { card: "C", turned: false } } },
    });
    expect(await widget.call("turn", { at: "gap" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: [], laid: { gap: { card: "C", turned: true } } },
    });
    for (const [name, args, reason] of [
      ["place", { at: "t1", card: "C" }, "not-a-gap"],
      ["place", { at: "gap", card: "t3" }, "not-in-box"],
      ["place", { at: "gap", card: "Z" }, "no-part"],
      ["turn", { at: "t1" }, "not-a-gap"],
      ["try", { card: "C" }, "not-triable"],
      ["place", { at: "gap" }, "bad-arguments"],
      ["turn", { at: "a:b" }, "bad-arguments"],
    ] as const) {
      expect(await widget.call(name, args, 2), `${name} ${JSON.stringify(args)}`).toMatchObject({
        outcome: "refused",
        reason,
      });
    }
    const fork = await opened({ scene: scene("lesson-dominoes-fork.json") });
    expect(await fork.call("turn", { at: "gap" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "not-placeable",
    });
    expect(await fork.call("try", { card: "A" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: [], tried: "A" },
    });
    expect(await fork.call("try", { card: "A" }, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: [] },
    });
    // A tile whose option the step hides is no try of the tutor's; another's still is.
    const dominoes = scene("lesson-dominoes-fork.json");
    const hiding = await opened({
      segment: {
        scenes: { dominoes },
        steps: [{ scene: "dominoes", moves: [], hidden: ["try-a"] }],
      },
    });
    expect(await hiding.call("try", { card: "A" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await hiding.call("try", { card: "B" }, 0)).toMatchObject({ outcome: "done" });
  });

  test("on a step that hides the row of options, or a tile of it, refuse a move that names a tile hidden", async () => {
    const dominoes = scene("lesson-dominoes-key.json");
    const hiding = async (hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { dominoes }, steps: [{ scene: "dominoes", moves: [], hidden }] },
      });
    const whole = await hiding(["box"]);
    const ids = whole
      .stand()
      .parts()
      .map((part) => part.id);
    expect(ids.filter((id) => ["box", "A", "B", "C", "D", "E"].includes(id))).toEqual([]);
    for (const [name, args] of [
      ["place", { at: "gap", card: "C" }],
      ["choose", { part: "A" }],
      ["count", { part: "E" }],
    ] as const) {
      expect(await whole.call(name, args, 0), `${name} ${JSON.stringify(args)}`).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    // A gap shown still turns by the rules; a tile shown beside a hidden one still lies in the gap.
    expect(await whole.call("turn", { at: "gap" }, 0)).toMatchObject({ reason: "not-laid" });
    const one = await hiding(["C"]);
    expect(await one.call("place", { at: "gap", card: "C" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await one.call("place", { at: "gap", card: "D" }, 0)).toMatchObject({
      outcome: "done",
    });
  });

  test("show the answer of tiles: the tile that fills the gap laid the right way round, the dots of a hidden half", async () => {
    const widget = await opened({ scene: scene("lesson-dominoes-key.json") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(widget.stand().shown.at(-1)).toEqual({
      parts: ["C"],
      numbers: [],
      cells: [],
      laid: { gap: "gap", card: "C", turned: true },
    });
    const clouds = await opened({ scene: scene("dominoes-two-clouds.json") });
    await clouds.call("show_answer", {}, 0);
    expect(clouds.stand().shown.at(-1)).toEqual({
      parts: [],
      numbers: [],
      cells: [],
      dots: [
        { half: "half:t1:2", dots: 3 },
        { half: "half:t3:1", dots: 3 },
      ],
    });
    const most = await opened({ scene: scene("dominoes-most-dots-fatima.json") });
    await most.call("show_answer", {}, 0);
    expect(most.stand().shown.at(-1)).toEqual({ parts: ["C"], numbers: [], cells: [] });
  });

  test("refuse the answer where the scene has no goal, and a tap on no part", async () => {
    const widget = await opened({ scene: scene("no-goal.json") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "no-goal",
    });
    expect(await widget.call("choose", { part: "nobody" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "no-part",
    });
    for (const args of [{}, { part: "a:b" }, { part: "A", more: 1 }] as readonly Json[]) {
      expect(await widget.call("choose", args, 0), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    expect(widget.stand().shown).toEqual([]);
  });

  test("choose, show and take back in a lesson's segment in child mode", async () => {
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { riddle: scene("riddle.json") },
        steps: [{ scene: "riddle", moves: [] }],
      },
    });
    expect(await widget.call("choose", { part: "C" }, 0)).toMatchObject({
      outcome: "done",
      version: 1,
      state: { chosen: ["C"] },
    });
    expect(await widget.call("show_answer", {}, 1)).toMatchObject({ outcome: "done", version: 1 });
    expect(widget.stand().shown).toEqual([{ parts: ["C"], numbers: [], cells: [] }]);
    expect(await widget.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: [] },
    });
  });
});

describe("the handles of cards on the modes with a member of their own", () => {
  const segmentOf = (name: string, hidden: readonly string[]) => ({
    segment: { scenes: { one: scene(name) }, steps: [{ scene: "one", moves: [], hidden }] },
  });

  test("lay a card in a heap and take it back, and refuse one of no card", async () => {
    const widget = await opened({ scene: scene("primes-and-factors-6-key-heaps.json") });
    expect(await widget.call("put", { card: 18, heap: 2 }, 0)).toMatchObject({
      outcome: "done",
      state: { chosen: [], heaps: [[], [18]] },
    });
    expect(await widget.call("put", { card: 18, heap: 0 }, 1)).toMatchObject({
      outcome: "done",
      state: { chosen: [] },
    });
    expect(await widget.call("put", { card: 7, heap: 1 }, 2)).toMatchObject({ reason: "no-part" });
    expect(await widget.call("count", { part: "card-18" }, 2)).toMatchObject({
      outcome: "refused",
      reason: "op-not-in-scene",
    });
  });

  test("show the answer where it has where to stand, and refuse it where it has not", async () => {
    const shows = async (params: Record<string, unknown>) => {
      const widget = await opened(params);
      const answer = (await widget.call("show_answer", {}, 0)) as { reason?: string };
      return answer.reason ?? widget.stand().answered;
    };
    for (const name of [
      "primes-and-factors-6-key.json",
      "primes-and-factors-6-key-heaps.json",
      "enumeration-6-key.json",
      "where-to-start-6-key.json",
    ]) {
      expect(await shows({ scene: scene(name) }), name).toBe(1);
    }
    expect(await shows({ scene: scene("primes-and-factors-6-key-primes.json") })).toBe("no-goal");
    expect(await shows({ scene: scene("set-told.json") })).toBe("no-answer");
    expect(await shows(segmentOf("enumeration-6-key.json", ["list"]))).toBe("no-answer");
    const heaps = ["heap-1", "heap-2"];
    expect(await shows(segmentOf("primes-and-factors-6-key-heaps.json", heaps))).toBe("no-answer");
    expect(await shows(segmentOf("primes-and-factors-6-key.json", heaps))).toBe(1);
  });

  test("refuse a call that lays what the lesson's step hides", async () => {
    const list = await opened(segmentOf("enumeration-6-key.json", ["list"]));
    expect(await list.call("pick", { digit: 3 }, 0)).toMatchObject({ outcome: "done" });
    expect(await list.call("keep", { what: "all" }, 1)).toMatchObject({ reason: "bad-arguments" });
    const heaps = await opened(segmentOf("heaps-pool-product.json", ["heap-1", "heap-2"]));
    expect(await heaps.call("put", { card: 4, heap: 1 }, 0)).toMatchObject({
      reason: "bad-arguments",
    });
    // So is a supposition that would show in what the step hides alone.
    const fork = await opened(segmentOf("enumeration-6-fork.json", ["list"]));
    expect(await fork.call("without", { digit: 0 }, 0)).toMatchObject({ reason: "bad-arguments" });
    const aside = await opened(segmentOf("primes-and-factors-6-fork.json", ["heap-1", "heap-2"]));
    expect(await aside.call("aside", { card: 6 }, 0)).toMatchObject({ reason: "bad-arguments" });
    // A list the scene has not at all is the rules' to refuse.
    const none = await opened({ scene: scene("set-only-orders.json") });
    expect(await none.call("keep", { what: "one" }, 0)).toMatchObject({
      reason: "op-not-in-scene",
    });
  });
});
