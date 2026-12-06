// The handles of cards through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; choose plays every scene vector's taps as
// the rules do; show_answer gives the panel the answer read off the scene; and on a task's scene in
// child mode the shell's handles pass while the kind's, of the class solve, are refused.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/cards/cards.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cards/kind.ts";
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
import { cardsHandles, spec } from "./handles.ts";
import { layout } from "./layout.ts";
import { isDrawn } from "./sample.ts";
import { type AnswerShown, panelParts, type Showings } from "./showing.ts";
import { cardsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const kindSchema = JSON.parse(
  readFileSync(new URL("../../kinds/cards/cards.schema.json", import.meta.url), "utf8"),
) as Node;
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];

// A panel that lays nothing: its parts are the layout's at the test host's width, and it records
// the highlights and the answers shown.
class Stand implements Drawing<Scene, State, Move>, Showings {
  view?: View<Scene, State, Move>;
  readonly highlighted: (readonly string[])[] = [];
  readonly shown: AnswerShown[] = [];
  start(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  show(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  settings(_settings: Settings): void {}
  parts(): readonly DrawnPart[] {
    const view = this.view as View<Scene, State, Move>;
    return panelParts(view.scene, view.state, layout(view.scene, 640), "en").map((part) => ({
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
}

async function opened(params: Record<string, unknown>) {
  let stand: Stand | undefined;
  const widget = await openShell(
    cardsWidget((_surface: Surface<Move>) => {
      stand = new Stand();
      return stand;
    }),
    params,
  );
  return { ...widget, stand: () => stand as Stand };
}

// The handle that plays a tap: choose, its part the move's. A move that is no tap no handle makes.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const choose: unknown = (move as { readonly choose?: unknown }).choose;
  if (Object.keys(move).length !== 1 || typeof choose !== "string") return { name: "", args: {} };
  return { name: "choose", args: { part: choose } };
}

// No handle makes a move of tiles — laid, turned or tried —, so a vector that plays one is left out
// of the handles' plays, whose later states would hold it.
const tileMove = (move: unknown) =>
  typeof move === "object" &&
  move !== null &&
  ["place", "turn", "try"].some((name) => Object.hasOwn(move, name));
const vectors = vectorsWithStart<Scene, State, Move>(
  new URL("../../kinds/cards/vectors/", import.meta.url),
).filter(
  ({ vector }) =>
    isDrawn(vector) && !vector.sequences.some((sequence) => sequence.some((s) => tileMove(s.move))),
);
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
    const part = (specs.find((h) => h.name === "choose")?.inputSchema.properties as Node)?.part;
    expect(part).toMatchObject({ type: "string", pattern: defs.id.pattern });
  });

  test("are a tap and the answer shown, both of the class solve", () => {
    expect(cardsHandles.map((h) => [h.name, h.class])).toEqual([
      ["choose", "solve"],
      ["show_answer", "solve"],
    ]);
  });
});

describe("the handles of cards through the shell", () => {
  test("play every scene vector's taps as the rules do, in grown-up mode", async () => {
    const played = await playEveryVector(vectors, () => cardsWidget(() => new Stand()), handleOf);
    expect(played).toBeGreaterThan(10);
  });

  test("on a task's scene in child mode, pass the shell's handles and refuse the kind's", async () => {
    const widget = await opened({ scene: scene("riddle.json"), mode: "child" });
    for (const handle of cardsHandles) {
      const args: Json = handle.name === "choose" ? { part: "C" } : {};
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
    expect(widget.stand().shown).toEqual([{ parts: ["C"], cells: [] }]);
    expect(await widget.call("reset", {}, 1)).toMatchObject({
      outcome: "done",
      version: 2,
      state: { chosen: [] },
    });
  });
});
