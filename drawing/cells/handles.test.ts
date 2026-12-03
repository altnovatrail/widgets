// The handles of cells through the shell, in Node with a drawing that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; a handle plays each operation's moves as
// the rules do, every scene vector's moves among them; the solver's showings reach the drawing;
// and on a task's scene in child mode every handle of the class solve is refused.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/cells/cells.handles.json" with { type: "json" };
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { registry } from "../../kinds/cells/registry.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shellFile from "../../shell/handles.json" with { type: "json" };
import { Handles } from "../../shell/handles.ts";
import type { ToHost } from "../../shell/messages.ts";
import { protocolVersion } from "../../shell/protocol.ts";
import { Shell } from "../../shell/shell.ts";
import type {
  Answers,
  Drawing,
  DrawnPart,
  HandleSpec,
  Settings,
  Surface,
  View,
} from "../../shell/widget.ts";
import { cellsHandles } from "./handles.ts";
import { picture } from "./picture.ts";
import * as show from "./show.ts";
import type { Showings, Shown, TurnTo } from "./showing.ts";
import { cellsWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const read = (url: URL): Node => JSON.parse(readFileSync(url, "utf8")) as Node;
const handlesSchema = read(new URL("../../cores/handles.schema.json", import.meta.url));
const kindSchema = read(new URL("../../kinds/cells/cells.schema.json", import.meta.url));
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];

// A drawing that lays nothing: its parts are the sheet's places, and it records the showings.
class Stand implements Drawing<Scene, State, Move>, Showings {
  view?: View<Scene, State, Move>;
  named = 0;
  readonly turned: TurnTo[] = [];
  readonly solved: { shown: Shown; answers: Answers<State, Move>; version: number }[] = [];
  start(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  show(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  settings(_settings: Settings): void {}
  parts(): readonly DrawnPart[] {
    const view = this.view as View<Scene, State, Move>;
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
}

let ids = 0;
async function opened(params: Record<string, unknown>) {
  const sent: ToHost[] = [];
  let stand: Stand | undefined;
  const shell = new Shell(
    {
      postMessage: (message) => sent.push(structuredClone(message) as ToHost),
      addEventListener() {},
      start() {},
      close() {},
    },
    cellsWidget((_surface: Surface<Move>) => {
      stand = new Stand();
      return stand;
    }),
  );
  const send = async (message: unknown) => {
    const before = sent.length;
    await shell.receive(message);
    return sent.slice(before);
  };
  const ready = await send({
    jsonrpc: "2.0",
    id: ++ids,
    method: "init",
    params: {
      protocol: protocolVersion,
      mode: "grown_up",
      seed: "0",
      language: "en",
      theme: "light",
      reduced_motion: true,
      ...params,
    },
  });
  expect(ready.at(-1), JSON.stringify(ready)).toHaveProperty("result");
  let batch = 0;
  return {
    stand: () => stand as Stand,
    /** Calls a handle at the version given, each call a reply of its own; gives its answer. */
    async call(handle: string, args: Json, version: number) {
      const out = await send({
        jsonrpc: "2.0",
        id: ++ids,
        method: "call",
        params: { handle, arguments: args, version, batch: ++batch },
      });
      const last = out.at(-1) as { result?: { outcome: string; version: number; reason?: string } };
      const states = out.flatMap((m) =>
        "method" in m && m.method === "state" ? [m.params.state] : [],
      );
      return { ...last.result, state: states.at(-1) };
    },
  };
}

// The handle that plays a move, and its arguments.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const [operation] = Object.keys(move) as [string];
  const inner = move[operation] as { readonly [name: string]: Json };
  if (operation === "paper" || operation === "polyomino") {
    const parts = Object.keys(inner);
    // A move of paper or of a figure that is not one of its parts no handle makes.
    if (parts.length !== 1) return { name: "", args: {} };
    return { name: `${operation}_${parts[0]}`, args: inner[parts[0] as string] as Json };
  }
  return { name: operation, args: inner };
}

type Step = { move: Move; state?: State; refused?: string };
type Vector = { scene: Scene; seed: string; start?: unknown; sequences: Step[][] };
const folder = new URL("../../kinds/cells/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .sort()
  .map((name) => ({ name, vector: read(new URL(name, folder)) as unknown as Vector }))
  .filter(({ vector }) => vector.start !== undefined);
const vector = (name: string) => vectors.find((v) => v.name === name)?.vector as Vector;

describe("the file of handles of cells", () => {
  test("passes the schema, each name once, each schema of arguments by the conventions", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
    const validate = ajv.compile(handlesSchema);
    expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
    const names = specs.map((handle) => handle.name);
    expect(new Set(names).size).toBe(names.length);
    for (const handle of specs) {
      expect(conventions(handle.inputSchema as Node), handle.name).toEqual([]);
      ajv.compile(handle.inputSchema);
    }
  });

  test("leads with the shell's handles as the shell's file has them", () => {
    expect(specs.slice(0, shellFile.handles.length)).toEqual(shellFile.handles);
  });

  test("is what the widget runs, the shell's handles and the kind's, in its order", () => {
    const run = new Handles(cellsWidget(() => new Stand())).list();
    const spec = ({ name, description, inputSchema, class: c }: HandleSpec) => ({
      name,
      description,
      inputSchema,
      class: c,
    });
    expect(run.map(spec)).toEqual(specs);
    expect(run.slice(shellFile.handles.length)).toEqual(cellsHandles);
  });

  test("takes its show handles from the module of show handles", () => {
    const exported = new Set<unknown>(Object.values(show));
    for (const handle of cellsHandles) {
      expect(exported.has(handle), handle.name).toBe(handle.class === "show");
    }
    expect(() => show.spec("fly")).toThrow(/no handle fly/);
  });

  test("names a cell, a line and a side by the patterns of the kind's schema", () => {
    const defs = kindSchema.$defs as { cell: { pattern: string }; side: { pattern: string } };
    const line = JSON.stringify(kindSchema).match(/"pattern":"(\^\[vh\][^"]*)"/)?.[1];
    const patterns = new Set<string>();
    const walk = (node: unknown): void => {
      if (typeof node !== "object" || node === null) return;
      for (const [key, value] of Object.entries(node)) {
        if (key === "pattern" && typeof value === "string") patterns.add(value);
        else walk(value);
      }
    };
    for (const handle of cellsHandles) walk(handle.inputSchema);
    expect([...patterns].sort()).toEqual([defs.cell.pattern, line, defs.side.pattern].sort());
  });

  test("has a handle for the moves of every operation of the registry", () => {
    const moved = new Set(
      vectors.flatMap(({ vector }) =>
        vector.sequences.flat().map((step) => Object.keys(step.move)[0]),
      ),
    );
    const operations = registry.operations.map((operation) => operation.name);
    for (const operation of operations) expect(moved, operation).toContain(operation);
    const moveHandles = cellsHandles.filter(
      (handle) => handle.class === "solve" && !handle.name.startsWith("show_"),
    );
    expect(moveHandles.map((handle) => handle.name)).toEqual([
      ...operations.filter((name) => name !== "paper" && name !== "polyomino"),
      "polyomino_lay",
      "polyomino_lift",
      "paper_fold",
      "paper_punch",
    ]);
  });
});

describe("the handles of cells through the shell", () => {
  test("play every scene vector's moves as the rules do, in grown-up mode", async () => {
    let played = 0;
    for (const { name, vector: v } of vectors) {
      for (const sequence of v.sequences) {
        const widget = await opened({ scene: v.scene as unknown as Json, seed: v.seed });
        const handles = new Handles(cellsWidget(() => new Stand()));
        let version = 0;
        for (const step of sequence) {
          const { name: handle, args } = handleOf(step.move);
          // A move no handle's arguments can carry — no move at all, an unknown operation — is
          // the rules' to refuse, never the tutor's to make.
          if (handles.get(handle) === undefined || !handles.fits(handle, args)) continue;
          const answer = await widget.call(handle, args, version);
          const what = `${name}: ${JSON.stringify(step.move)}`;
          if (step.refused !== undefined) {
            expect(answer, what).toMatchObject({ outcome: "refused", reason: step.refused });
            continue;
          }
          version += 1;
          expect(answer, what).toMatchObject({ outcome: "done", version });
          expect(canonicalKey(answer.state as Json), what).toBe(canonicalKey(step.state as Json));
          played += 1;
        }
      }
    }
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
      polyomino_lay: { cells: ["A1", "A2"] },
      polyomino_lift: { cell: "A1" },
      paper_fold: { line: "v2", lay: "left" },
      paper_punch: { cell: "A1" },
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
});
