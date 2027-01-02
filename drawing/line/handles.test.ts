// The handles of line through the shell, in Node with a drawing that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; a handle plays each operation's moves as
// the rules do, every scene vector's moves among them; the solver's showings, the rule's copies
// and answer, a queue's answer and steps, and the count reach the drawing; and on a task's scene
// in child mode every handle of the class solve is refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { aloneOf } from "../../kinds/line/aloneParts.ts";
import { ways as gearWays } from "../../kinds/line/gears.ts";
import type { Move, Scene } from "../../kinds/line/kind.ts";
import file from "../../kinds/line/line.handles.json" with { type: "json" };
import { maxPlaces, type State } from "../../kinds/line/line.ts";
import { maxPart, type PatternOptions } from "../../kinds/line/pattern.ts";
import { registry } from "../../kinds/line/registry.ts";
import type { RoundOptions } from "../../kinds/line/round.ts";
import { changeForms } from "../../kinds/line/story.ts";
import { maxBox } from "../../kinds/line/things.ts";
import type { GearsOptions } from "../../kinds/line/turn.ts";
import { Handles } from "../../shell/handles.ts";
import type {
  Answers,
  Drawing,
  DrawnPart,
  HandleSpec,
  Settings,
  Surface,
  View,
} from "../../shell/widget.ts";
import {
  fileOfHandles,
  openShell,
  playEveryVector,
  type Vector,
  vectorsWithStart,
} from "../handles.fixture.ts";
import { hiddenOf } from "../panel.ts";
import type { Shown } from "../solver.ts";
import { aloneLayout } from "./alone.ts";
import { lineHandles } from "./handles.ts";
import { firstPlaces, layout } from "./layout.ts";
import { picture, stageParts } from "./picture.ts";
import type { Copy } from "./rule.ts";
import { isDrawn, UNDRAWN } from "./sample.ts";
import * as show from "./show.ts";
import type { Counting, Showings, Told } from "./showing.ts";
import { lineWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const read = (url: URL): Node => JSON.parse(readFileSync(url, "utf8")) as Node;
const kindSchema = read(new URL("../../kinds/line/line.schema.json", import.meta.url));
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];

// A drawing that lays nothing: its parts are the stage's, and it records the showings.
class Stand implements Drawing<Scene, State, Move>, Showings {
  view?: View<Scene, State, Move>;
  readonly counted: Counting[] = [];
  readonly solved: { shown: Shown; answers: Answers<State, Move>; version: number }[] = [];
  readonly copies: (readonly Copy[])[] = [];
  readonly answered: { goal: PatternOptions; version: number }[] = [];
  readonly shownTold: { told: Told; version: number }[] = [];
  readonly chained: { goal: GearsOptions; version: number }[] = [];
  readonly rounded: { goal: RoundOptions; version: number }[] = [];
  start(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  show(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  settings(_settings: Settings): void {}
  parts(): readonly DrawnPart[] {
    const view = this.view as View<Scene, State, Move>;
    if (aloneOf(view.scene) !== undefined) {
      return aloneLayout(view.scene, 640)
        .picture.parts(view.state, "en")
        .map(({ id, label, look, box }) => ({ id, label, look, box }));
    }
    const shown = picture(view.scene, view.state, hiddenOf(view));
    const laid = firstPlaces(
      layout(view.scene.line, 640, undefined, false, false, hiddenOf(view)),
      shown.line.places,
    );
    return stageParts(shown, laid, "en").map((part) => ({
      id: part.id,
      label: part.label,
      box: part.box,
      look: part.look,
    }));
  }
  size() {
    return { ratio: 4 };
  }
  highlight(): void {}
  clear(): void {}
  camera(): void {}
  count(what: Counting): void {
    this.counted.push(what);
  }
  period(copies: readonly Copy[]): void {
    this.copies.push(copies);
  }
  answer(goal: PatternOptions, version: number): void {
    this.answered.push({ goal, version });
  }
  told(told: Told, version: number): void {
    this.shownTold.push({ told, version });
  }
  chain(goal: GearsOptions, version: number): void {
    this.chained.push({ goal, version });
  }
  round(goal: RoundOptions, version: number): void {
    this.rounded.push({ goal, version });
  }
  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    this.solved.push({ shown, answers, version });
  }
}

async function opened(params: Record<string, unknown>) {
  let stand: Stand | undefined;
  const widget = await openShell(
    lineWidget((_surface: Surface<Move>) => {
      stand = new Stand();
      return stand;
    }),
    params,
  );
  return { ...widget, stand: () => stand as Stand };
}

// The handle that plays a move, and its arguments: a jump's way is its argument direction,
// several in a row its times, a choice's thing its argument thing.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const operations = Object.keys(move);
  // A move of no operation, or of two, no handle makes.
  if (operations.length !== 1) return { name: "", args: {} };
  const operation = operations[0] as string;
  const inner = move[operation] as Json;
  if (operation === "jump") {
    return { name: "jump", args: typeof inner === "string" ? { direction: inner } : inner };
  }
  if (operation === "choose") return { name: "choose", args: { thing: inner } };
  if (operation === "pair") return { name: "pair", args: { places: inner } };
  if (operation === "next") return { name: "next", args: { list: inner } };
  if (operation === "step") return { name: "step", args: inner === "next" ? {} : { step: inner } };
  return { name: operation, args: inner };
}

const vectors = vectorsWithStart<Scene, State, Move>(
  new URL("../../kinds/line/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));
const vector = (name: string) =>
  vectors.find((v) => v.name === name)?.vector as Vector<Scene, State, Move>;
/** The scene of any scene vector, by its file name without `.json`, a vector with no start among them. */
const sceneOf = (name: string): Json =>
  read(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url)).scene as Json;

fileOfHandles("line", file, new Handles(lineWidget(() => new Stand())).list(), lineHandles, show);

describe("the arguments of the handles of line", () => {
  test("names a place as the kind's schema does, and a jump by the kind's ways", () => {
    const defs = kindSchema.$defs as { place: { minimum: number; maximum: number } };
    const argument = (handle: string, name: string) =>
      (specs.find((h) => h.name === handle)?.inputSchema.properties as Node | undefined)?.[name];
    for (const name of ["post", "cut", "fill", "turn"]) {
      expect(argument(name, "at"), name).toMatchObject({
        type: "integer",
        minimum: defs.place.minimum,
        maximum: defs.place.maximum,
      });
    }
    // The ways a jump's move takes in the kind's schema are the ways of its handle.
    const ways = JSON.stringify(kindSchema).match(/"enum":(\["forward","back"\])/)?.[1];
    expect(ways).toBeDefined();
    expect(argument("jump", "direction")).toMatchObject({ enum: JSON.parse(ways as string) });
    // A thing of the box, by the kind's pattern and length of a thing's ID.
    const id = (kindSchema.$defs as { "thing-id": Node })["thing-id"];
    for (const name of ["fill", "choose"]) {
      expect(argument(name, "thing"), name).toMatchObject({
        type: "string",
        pattern: id.pattern,
        maxLength: id.maxLength,
      });
    }
    // A part supposed, as long as the kind's move of a supposition takes, of things by their IDs.
    const supposed = argument("suppose", "part") as Node;
    expect(supposed).toMatchObject({ type: "array", minItems: 1, maxItems: maxPart });
    expect(supposed.items).toMatchObject({ pattern: id.pattern, maxLength: id.maxLength });
    // A queue supposed, at most the box's names, each once, as the kind's move takes it.
    const queue = argument("suppose", "queue") as Node;
    expect(queue).toMatchObject({
      type: "array",
      minItems: 1,
      maxItems: maxBox,
      uniqueItems: true,
    });
    expect(queue.items).toMatchObject({ pattern: id.pattern, maxLength: id.maxLength });
    // A run supposed, a pair of places by the bounds the kind's move takes them in.
    const run = argument("suppose", "run") as Node;
    expect(run).toMatchObject({ type: "array", minItems: 2, maxItems: 2 });
    expect(run.items).toMatchObject({
      type: "integer",
      minimum: defs.place.minimum,
      maximum: defs.place.maximum,
    });
    // A gear's way marked and the gears' ways supposed, by the ways the kind's gears turn, a way for
    // each of at most the line's places.
    const way = { type: "string", enum: [...gearWays] };
    expect(argument("turn", "way")).toMatchObject(way);
    const supposedWays = argument("suppose", "ways") as Node;
    expect(supposedWays).toMatchObject({ type: "array", minItems: 1, maxItems: maxPlaces });
    expect(supposedWays.items).toMatchObject(way);
    // A change names a name by its thing's ID, by each form of a change the kind's story takes, a
    // swap two of them.
    for (const form of changeForms) {
      const name = { type: "string", pattern: id.pattern, maxLength: id.maxLength };
      const named = argument("change", form) as Node;
      if (form === "swaps") {
        expect(named).toMatchObject({ type: "array", minItems: 2, maxItems: 2, uniqueItems: true });
        expect(named.items).toMatchObject(name);
      } else {
        expect(named, form).toMatchObject(name);
      }
    }
  });

  test("takes a change as one form of the three", async () => {
    const widget = await opened({ scene: sceneOf("queue-changes"), mode: "grown_up" });
    expect(await widget.call("change", { passes: "cy" }, 0)).toMatchObject({ outcome: "done" });
    const neither: Json = {};
    const both: Json = { passes: "cy", leaves: "ama" };
    for (const args of [neither, both]) {
      expect(await widget.call("change", args, 1), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    expect(await widget.call("change", { passes: "ama" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "first",
    });
  });

  test("takes a supposition as a part or as a queue, one of the two", async () => {
    const widget = await opened({ scene: sceneOf("ordering-fork"), mode: "grown_up" });
    expect(await widget.call("suppose", { queue: ["kai", "ema", "jon"] }, 0)).toMatchObject({
      outcome: "done",
    });
    const neither: Json = {};
    const both: Json = { part: ["ema"], queue: ["kai", "ema", "jon"] };
    for (const args of [neither, both]) {
      expect(await widget.call("suppose", args, 1), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
      });
    }
    expect(await widget.call("suppose", { queue: ["kai", "ema"] }, 1)).toMatchObject({
      outcome: "refused",
      reason: "no-queue",
    });
  });

  test("takes a place supposed, the rules refusing one the lines leave out", async () => {
    const widget = await opened({ scene: sceneOf("patterns-2-fork"), mode: "grown_up" });
    expect(await widget.call("suppose", { at: 52 }, 0)).toMatchObject({
      outcome: "done",
      state: { posts: [], supposed: { at: 52 } },
    });
    expect(await widget.call("suppose", { at: 20 }, 1)).toMatchObject({
      outcome: "refused",
      reason: "left-out",
    });
    expect(await widget.call("suppose", { at: 52, part: ["star"] }, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("takes a run supposed, the rules refusing one out of order", async () => {
    const widget = await opened({ scene: sceneOf("ordering-2-fork"), mode: "grown_up" });
    expect(await widget.call("suppose", { run: [6, 14] }, 0)).toMatchObject({
      outcome: "done",
      state: { posts: [], supposed: { run: [6, 14] } },
    });
    expect(await widget.call("suppose", { run: [14, 6] }, 1)).toMatchObject({
      outcome: "refused",
      reason: "no-run",
    });
    expect(await widget.call("suppose", { run: [6] }, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("takes the gears' ways supposed and a gear's way marked, the rules refusing their own", async () => {
    const widget = await opened({
      scene: sceneOf("line-lesson-alternation-fork"),
      mode: "grown_up",
    });
    const ways: Json = {
      ways: ["clockwise", "anticlockwise", "clockwise", "still", "still", "still"],
    };
    expect(await widget.call("suppose", ways, 0)).toMatchObject({ outcome: "done" });
    expect(await widget.call("suppose", { ways: ["clockwise"] }, 1)).toMatchObject({
      outcome: "refused",
      reason: "no-ways",
    });
    expect(await widget.call("suppose", { ...ways, part: ["red"] }, 1)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await widget.call("turn", { at: 2, way: "anticlockwise" }, 1)).toMatchObject({
      outcome: "done",
      state: { posts: [], turns: { "2": "anticlockwise" }, supposed: ways },
    });
    expect(await widget.call("turn", { at: 1, way: "clockwise" }, 2)).toMatchObject({
      outcome: "refused",
      reason: "given",
    });
    expect(await widget.call("turn", { at: 2, way: "back" }, 2)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("has a handle for the moves of every operation of the registry", { timeout: 60_000 }, () => {
    const moved = new Set(
      vectors.flatMap(({ vector }) =>
        vector.sequences.flat().map((step) => Object.keys(step.move)[0]),
      ),
    );
    const operations = registry.operations
      .map((operation) => operation.name)
      .filter((name) => !UNDRAWN.includes(name));
    for (const operation of operations) expect(moved, operation).toContain(operation);
    const moveHandles = lineHandles.filter(
      (handle) => handle.class === "solve" && !handle.name.startsWith("show_"),
    );
    expect(moveHandles.map((handle) => handle.name)).toEqual(operations);
  });
});

describe("the handles of line through the shell", () => {
  test("play every scene vector's moves as the rules do, in grown-up mode", {
    timeout: 60_000,
  }, async () => {
    const played = await playEveryVector(vectors, () => lineWidget(() => new Stand()), handleOf);
    expect(played).toBeGreaterThan(20);
  });

  test("refuse every handle of the class solve on a task's scene in child mode", async () => {
    const widget = await opened({
      scene: vector("cases.json").scene as unknown as Json,
      mode: "child",
    });
    const args: Record<string, Json> = {
      post: { at: 2 },
      cut: { at: 2 },
      jump: { direction: "forward" },
      fill: { at: 2, thing: "red" },
      choose: { thing: "red" },
      suppose: { part: ["red"] },
      change: { passes: "red" },
      turn: { at: 2, way: "clockwise" },
      cross_out: { at: 2 },
      pair: { places: [1, 2] },
      next: { list: 1 },
      zero: { pair: 1 },
      axes: { turn: 1 },
      stack: { cut: "halves" },
      beside: { lay: 1 },
      show_count: { of: "gaps" },
      show_step: { n: 1 },
    };
    for (const handle of lineHandles) {
      const answer = await widget.call(handle.name, args[handle.name] ?? {}, 0);
      expect(answer, handle.name).toMatchObject(
        handle.class === "solve"
          ? { outcome: "refused", version: 0, reason: "not-allowed" }
          : { outcome: "done", version: 0 },
      );
    }
    expect(widget.stand().counted).toEqual(["gaps"]);
    expect(widget.stand().solved).toEqual([]);
  });

  test("count the posts or the gaps, and refuse a count of anything else", async () => {
    const widget = await opened({
      scene: vector("cases.json").scene as unknown as Json,
      mode: "child",
    });
    expect(await widget.call("show_count", { of: "posts" }, 0)).toMatchObject({ outcome: "done" });
    for (const args of [{}, { of: "places" }, { of: "posts", more: 1 }] as readonly Json[]) {
      expect(await widget.call("show_count", args, 0), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    expect(widget.stand().counted).toEqual(["posts"]);
  });

  test("show the solver's answers at the state now, in grown-up mode", async () => {
    const widget = await opened({ scene: vector("ring-jump.json").scene as unknown as Json });
    expect(await widget.call("jump", { direction: "forward" }, 0)).toMatchObject({
      outcome: "done",
    });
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
    // From 0 the jumper reaches 1 by five jumps of 5 forward, or by seven back: one forward made,
    // four are left.
    expect(answers.distance).toBe(4);
    expect(answers.best.map((stage) => stage.move)).toEqual(Array(4).fill({ jump: "forward" }));
    expect(answers.next.map((next) => [next.move, next.outcome])).toEqual([
      [{ jump: "forward" }, "closer"],
      [{ jump: "back" }, "farther"],
    ]);
  });

  test("show the first number of all the lists, and refuse it while nothing shows it", async () => {
    const boxed = await opened({
      scene: vector("remainders-4-laid-and-chosen.json").scene as unknown as Json,
    });
    expect(await boxed.call("show_answer", {}, 0)).toMatchObject({ outcome: "done" });
    expect(boxed.stand().shownTold).toEqual([
      { told: { laid: [], box: ["n13"], rings: [] }, version: 0 },
    ]);
    const bare = await opened({
      scene: vector("remainders-4-key-lists.json").scene as unknown as Json,
    });
    expect(await bare.call("show_answer", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "no-rule",
    });
    expect(bare.stand().shownTold).toEqual([]);
  });

  test("refuse a showing of the solver where the scene has no goal, or a move the rules refuse", async () => {
    const widget = await opened({ scene: vector("cases.json").scene as unknown as Json });
    expect(await widget.call("show_best_path", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "no-goal",
    });
    expect(await widget.call("post", { at: 5 }, 0)).toMatchObject({
      outcome: "refused",
      reason: "taken",
    });
    expect(await widget.call("jump", { direction: "back" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "no-back",
    });
    expect(await widget.call("jump", { direction: "up" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(widget.stand().solved).toEqual([]);
  });

  test("outline the copies of a row's part, on a row and round a ring, and refuse a row with none", async () => {
    const copies = async (name: string) => {
      const widget = await opened({ scene: sceneOf(name) });
      const answer = await widget.call("show_period", {}, 0);
      return { answer, copies: widget.stand().copies };
    };
    expect(await copies("patterns-key")).toEqual({
      answer: expect.objectContaining({ outcome: "done", version: 0 }),
      copies: [
        [
          [1, 3],
          [4, 6],
          [7, 9],
        ],
      ],
    });
    // A copy that would pass the row's end is none: the riddle's eighth place starts a third.
    expect((await copies("patterns-riddle")).copies).toEqual([
      [
        [1, 3],
        [4, 6],
      ],
    ]);
    // The part is read from place 4, but its copies lie from place 1 round the bracelet.
    expect((await copies("patterns-bracelet-top-bead")).copies).toEqual([
      [
        [1, 3],
        [4, 6],
        [7, 9],
        [10, 12],
      ],
    ]);
    // Cards that grow by a step, and a necklace whose part is shown whole once, repeat no part.
    for (const name of ["patterns-cards-up-by-two", "patterns-fork"]) {
      expect(await copies(name), name).toEqual({
        answer: expect.objectContaining({ outcome: "refused", reason: "no-rule" }),
        copies: [],
      });
    }
  });

  test("show the answer of a goal of patterns, and refuse it with no goal or another", async () => {
    const widget = await opened({ scene: sceneOf("patterns-key") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(widget.stand().answered).toEqual([
      { goal: expect.objectContaining({ ask: "thing", at: 9, thing: "blue" }), version: 0 },
    ]);
    const refused = async (scene: Json, reason: string) => {
      const other = await opened({ scene });
      expect(await other.call("show_answer", {}, 0), reason).toMatchObject({
        outcome: "refused",
        reason,
      });
      expect(other.stand().answered).toEqual([]);
    };
    await refused(sceneOf("patterns-fork"), "no-goal");
    await refused(sceneOf("gaps-12-d1-1"), "no-rule");
  });

  test("show the answer of a goal of gears, and refuse it on the fork's gears with no goal", async () => {
    for (const [name, goal] of [
      ["line-lesson-alternation-key", { like: 1, count: false }],
      ["line-lesson-alternation-riddle", { way: 7 }],
      ["alternation-gears-like-green", { like: 4, count: true }],
    ] as const) {
      const widget = await opened({ scene: sceneOf(name) });
      expect(await widget.call("show_answer", {}, 0), name).toMatchObject({
        outcome: "done",
        version: 0,
      });
      expect(widget.stand().chained, name).toEqual([{ goal, version: 0 }]);
      expect(widget.stand().answered, name).toEqual([]);
      expect(widget.stand().shownTold, name).toEqual([]);
    }
    const fork = await opened({ scene: sceneOf("line-lesson-alternation-fork") });
    expect(await fork.call("show_answer", {}, 0)).toMatchObject({
      outcome: "refused",
      reason: "no-goal",
    });
    expect(fork.stand().chained).toEqual([]);
  });

  test("show the answer of a goal of a ring", async () => {
    const widget = await opened({ scene: sceneOf("round-twelve-seats-opposite-nine") });
    expect(await widget.call("show_answer", {}, 0)).toMatchObject({ outcome: "done", version: 0 });
    expect(widget.stand().rounded).toEqual([
      { goal: { answer: { place: 3 }, witness: { half: 6, across: [9, 3] } }, version: 0 },
    ]);
    expect(widget.stand().shownTold).toEqual([]);
  });

  test("show a queue's answer: the names the clues decide, the queue a story makes, and two queues that fit", async () => {
    const answer = async (name: string) => {
      const widget = await opened({ scene: sceneOf(name) });
      expect(await widget.call("show_answer", {}, 0), name).toMatchObject({ outcome: "done" });
      expect(widget.stand().answered, name).toEqual([]);
      return widget.stand().shownTold.map(({ told, version }) => ({ ...told, version }));
    };
    const laid = (...names: [number, string | null][]) =>
      names.map(([place, name]) => ({ place, name, crossed: false }));
    expect(await answer("ordering-key")).toEqual([
      { laid: laid([1, "ben"], [2, "nia"], [3, "rio"]), box: ["ben"], rings: [], version: 0 },
    ]);
    // After the story, on every place of the queue.
    expect(await answer("ordering-riddle")).toEqual([
      {
        laid: laid([1, "fox"], [2, "rabbit"], [3, "frog"], [4, "owl"]),
        box: ["frog"],
        rings: [],
        version: 0,
      },
    ]);
    // Two queues answer apart: the first laid, the places where the second differs ringed.
    expect(await answer("ordering-fork-answer")).toEqual([
      {
        laid: laid([1, "ema"], [2, "jon"], [3, "kai"]),
        box: ["untold"],
        rings: [1, 2],
        version: 0,
      },
    ]);
  });

  test("show a step of a queue's derivation, and refuse one past the last, on untold or with no goal", async () => {
    const widget = await opened({ scene: sceneOf("ordering-key") });
    expect(await widget.call("show_step", { n: 2 }, 0)).toMatchObject({ outcome: "done" });
    expect(widget.stand().shownTold).toEqual([
      {
        told: {
          laid: [
            { place: 1, name: "nia", crossed: true },
            { place: 3, name: "nia", crossed: true },
          ],
          box: ["nia"],
          rings: [2],
          step: { n: 2, by: [1, 2] },
        },
        version: 0,
      },
    ]);
    const refused = async (scene: Json, n: number, reason: string) => {
      const other = await opened({ scene });
      expect(await other.call("show_step", { n }, 0), reason).toMatchObject({
        outcome: "refused",
        reason,
      });
      expect(other.stand().shownTold).toEqual([]);
    };
    await refused(sceneOf("ordering-key"), 5, "no-step");
    await refused(sceneOf("ordering-fork-answer"), 1, "no-steps");
    await refused(sceneOf("ordering-riddle"), 1, "no-steps");
    await refused(sceneOf("patterns-key"), 1, "no-steps");
    await refused(sceneOf("ordering-fork"), 1, "no-goal");
    for (const args of [{}, { n: 0 }, { n: 1.5 }] as readonly Json[]) {
      expect(await widget.call("show_step", args, 0), JSON.stringify(args)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
  });

  test("play and show in a lesson's segment in child mode", async () => {
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { fence: vector("gaps-12-d1-1.json").scene as unknown as Json },
        steps: [{ scene: "fence", moves: [] }],
      },
    });
    expect(await widget.call("post", { at: 1 }, 0)).toMatchObject({ outcome: "done" });
    expect(await widget.call("show_distance", {}, 1)).toMatchObject({ outcome: "done" });
    expect(widget.stand().solved[0]?.answers.distance).toBe(5);
  });

  test("refuses a fill on a place the step hides, and a call that names a part it hides", async () => {
    const key = sceneOf("patterns-key-notebook");
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { key },
        steps: [
          { scene: "key", moves: [], hidden: ["10", "11", "12", "letters"] },
          { scene: "key", moves: [] },
        ],
      },
    });
    for (const [handle, args] of [
      ["fill", { at: 11, thing: "red" }],
      ["highlight", { parts: ["letters"] }],
      ["highlight", { parts: ["10-11"] }],
    ] as const) {
      expect(await widget.call(handle, args, 0), handle).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    // A place shown fills, and one off the line is the kind's refusal, as with nothing hidden.
    expect(await widget.call("fill", { at: 9, thing: "blue" }, 0)).toMatchObject({
      outcome: "done",
      state: { filled: { "9": "blue" } },
    });
    expect(await widget.call("fill", { at: 13, thing: "blue" }, 1)).toMatchObject({
      outcome: "refused",
      reason: "no-place",
    });
  });

  test("refuses a call that names a thing among the options the step hides, and plays one shown", async () => {
    const key = sceneOf("patterns-key-notebook");
    const step = (hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { key }, steps: [{ scene: "key", moves: [], hidden }] },
      });
    const some = await step(["box-blue"]);
    for (const [handle, args] of [
      ["fill", { at: 9, thing: "blue" }],
      ["highlight", { parts: ["box-blue"] }],
    ] as const) {
      expect(await some.call(handle, args, 0), handle).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });
    }
    expect(await some.call("fill", { at: 9, thing: "red" }, 0)).toMatchObject({
      outcome: "done",
      state: { filled: { "9": "red" } },
    });
    const whole = await step(["box"]);
    expect(await whole.call("fill", { at: 9, thing: "red" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    const garland = sceneOf("patterns-party-garland");
    const choosing = await opened({
      mode: "child",
      segment: {
        scenes: { garland },
        steps: [{ scene: "garland", moves: [], hidden: ["box-bell"] }],
      },
    });
    expect(await choosing.call("choose", { thing: "bell" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await choosing.call("choose", { thing: "kite" }, 0)).toMatchObject({
      outcome: "done",
    });
  });

  test("refuses a supposition of a place the step hides, and plays one of a place shown", async () => {
    const fork = sceneOf("patterns-2-fork");
    const widget = await opened({
      mode: "child",
      segment: { scenes: { fork }, steps: [{ scene: "fork", moves: [], hidden: ["51"] }] },
    });
    expect(await widget.call("suppose", { at: 52 }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await widget.call("suppose", { at: 50 }, 0)).toMatchObject({
      outcome: "done",
      state: { supposed: { at: 50 } },
    });
    expect(
      await widget.call("suppose", { part: ["star", "moon", "moon", "heart"] }, 1),
    ).toMatchObject({ outcome: "done" });
  });

  test("refuses a run supposed up to a place the step hides, and plays one shown whole", async () => {
    const fork = sceneOf("ordering-2-fork");
    const widget = await opened({
      mode: "child",
      segment: { scenes: { fork }, steps: [{ scene: "fork", moves: [], hidden: ["12"] }] },
    });
    expect(await widget.call("suppose", { run: [6, 14] }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await widget.call("suppose", { run: [6, 11] }, 0)).toMatchObject({
      outcome: "done",
      state: { supposed: { run: [6, 11] } },
    });
  });

  test("refuses a thing joining a queue that the step hides in the row of options", async () => {
    const queue = sceneOf("ordering-balloon-queue-joins");
    // The one name of the box that joins the queue; the others are its cards of numbers.
    const joins = "kai";
    const widget = await opened({
      mode: "child",
      segment: {
        scenes: { queue },
        steps: [{ scene: "queue", moves: [], hidden: [`box-${joins}`] }],
      },
    });
    expect(await widget.call("change", { joins }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("refuses marking a way of the panel the step hides, and marks one shown", async () => {
    const gears = sceneOf("alternation-six-gears-row");
    const step = (hidden: readonly string[]) =>
      opened({
        mode: "child",
        segment: { scenes: { gears }, steps: [{ scene: "gears", moves: [], hidden }] },
      });
    const some = await step(["way-still"]);
    expect(await some.call("turn", { at: 2, way: "still" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
    expect(await some.call("turn", { at: 2, way: "anticlockwise" }, 0)).toMatchObject({
      outcome: "done",
    });
    const none = await step(["ways"]);
    expect(await none.call("turn", { at: 2, way: "clockwise" }, 0)).toMatchObject({
      outcome: "refused",
      reason: "bad-arguments",
    });
  });

  test("leaves a fill on a scene that plays none to the kind's refusal, whatever the step hides", async () => {
    const riddle = sceneOf("patterns-riddle");
    const hiding = await opened({
      mode: "grown_up",
      segment: { scenes: { riddle }, steps: [{ scene: "riddle", moves: [], hidden: ["8"] }] },
    });
    const plain = await opened({ scene: riddle, mode: "grown_up" });
    const asked = { at: 8, thing: "blue" };
    const refused = (await plain.call("fill", asked, 0)) as { reason?: string };
    expect(refused).toMatchObject({ outcome: "refused" });
    expect(refused.reason).not.toBe("bad-arguments");
    expect(await hiding.call("fill", asked, 0)).toMatchObject({
      outcome: "refused",
      reason: refused.reason,
    });
  });
});
