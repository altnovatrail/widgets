// The handles of line through the shell, in Node with a drawing that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; a handle plays each operation's moves as
// the rules do, every scene vector's moves among them; the solver's showings and the count reach
// the drawing; and on a task's scene in child mode every handle of the class solve is refused.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import type { Move, Scene } from "../../kinds/line/kind.ts";
import file from "../../kinds/line/line.handles.json" with { type: "json" };
import type { State } from "../../kinds/line/line.ts";
import { registry } from "../../kinds/line/registry.ts";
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
import type { Shown } from "../solver.ts";
import { lineHandles } from "./handles.ts";
import { layout } from "./layout.ts";
import { picture, stageParts } from "./picture.ts";
import * as show from "./show.ts";
import type { Counting, Showings } from "./showing.ts";
import { lineWidget } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const read = (url: URL): Node => JSON.parse(readFileSync(url, "utf8")) as Node;
const handlesSchema = read(new URL("../../cores/handles.schema.json", import.meta.url));
const kindSchema = read(new URL("../../kinds/line/line.schema.json", import.meta.url));
const specs = file.handles as readonly unknown[] as readonly HandleSpec[];

// A drawing that lays nothing: its parts are the stage's, and it records the showings.
class Stand implements Drawing<Scene, State, Move>, Showings {
  view?: View<Scene, State, Move>;
  readonly counted: Counting[] = [];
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
    const shown = picture(view.scene, view.state);
    return stageParts(shown, layout(view.scene.line, 640), "en").map((part) => ({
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
    lineWidget((_surface: Surface<Move>) => {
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

// The handle that plays a move, and its arguments: a jump's way is its argument direction.
function handleOf(move: Move): { readonly name: string; readonly args: Json } {
  const operations = Object.keys(move);
  // A move of no operation, or of two, no handle makes.
  if (operations.length !== 1) return { name: "", args: {} };
  const operation = operations[0] as string;
  const inner = move[operation] as Json;
  if (operation === "jump") return { name: "jump", args: { direction: inner } };
  return { name: operation, args: inner };
}

type Step = { move: Move; state?: State; refused?: string };
type Vector = { scene: Scene; seed: string; start?: unknown; sequences: Step[][] };
const folder = new URL("../../kinds/line/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .sort()
  .map((name) => ({ name, vector: read(new URL(name, folder)) as unknown as Vector }))
  .filter(({ vector }) => vector.start !== undefined);
const vector = (name: string) => vectors.find((v) => v.name === name)?.vector as Vector;

describe("the file of handles of line", () => {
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
    const run = new Handles(lineWidget(() => new Stand())).list();
    const spec = ({ name, description, inputSchema, class: c }: HandleSpec) => ({
      name,
      description,
      inputSchema,
      class: c,
    });
    expect(run.map(spec)).toEqual(specs);
    expect(run.slice(shellFile.handles.length)).toEqual(lineHandles);
  });

  test("takes its show handles from the module of show handles", () => {
    const exported = new Set<unknown>(Object.values(show));
    for (const handle of lineHandles) {
      expect(exported.has(handle), handle.name).toBe(handle.class === "show");
    }
    expect(() => show.spec("fly")).toThrow(/no handle fly/);
  });

  test("names a place as the kind's schema does, and a jump by the kind's ways", () => {
    const defs = kindSchema.$defs as { place: { minimum: number; maximum: number } };
    const argument = (handle: string, name: string) =>
      (specs.find((h) => h.name === handle)?.inputSchema.properties as Node | undefined)?.[name];
    for (const name of ["post", "cut"]) {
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
  });

  test("has a handle for the moves of every operation of the registry", () => {
    const moved = new Set(
      vectors.flatMap(({ vector }) =>
        vector.sequences.flat().map((step) => Object.keys(step.move)[0]),
      ),
    );
    const operations = registry.operations.map((operation) => operation.name);
    for (const operation of operations) expect(moved, operation).toContain(operation);
    const moveHandles = lineHandles.filter(
      (handle) => handle.class === "solve" && !handle.name.startsWith("show_"),
    );
    expect(moveHandles.map((handle) => handle.name)).toEqual(operations);
  });
});

describe("the handles of line through the shell", () => {
  test("play every scene vector's moves as the rules do, in grown-up mode", async () => {
    let played = 0;
    for (const { name, vector: v } of vectors) {
      for (const sequence of v.sequences) {
        const widget = await opened({ scene: v.scene as unknown as Json, seed: v.seed });
        const handles = new Handles(lineWidget(() => new Stand()));
        let version = 0;
        for (const step of sequence) {
          const { name: handle, args } = handleOf(step.move);
          // A move no handle's arguments can carry — no move at all, an unknown operation, a jump
          // neither forward nor back — is the rules' to refuse, never the tutor's to make.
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
    const widget = await opened({
      scene: vector("cases.json").scene as unknown as Json,
      mode: "child",
    });
    const args: Record<string, Json> = {
      post: { at: 2 },
      cut: { at: 2 },
      jump: { direction: "forward" },
      show_count: { of: "gaps" },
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
});
