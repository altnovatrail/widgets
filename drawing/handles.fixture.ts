// What every kind's test of its handles does alike: open the shell on the widget in Node and call
// a handle as the tutor does, hold the file of handles to the schema of handles and to what the
// widget runs, read the scene vectors, play every vector's moves through the handles, and stand
// in for a panel whose handles lay showings read off the scene.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { canonicalKey } from "../cores/key.ts";
import type { Json } from "../cores/kind.ts";
import { conventions } from "../scripts/schema-conventions.ts";
import shellFile from "../shell/handles.json" with { type: "json" };
import { Handles } from "../shell/handles.ts";
import type { ToHost } from "../shell/messages.ts";
import { protocolVersion } from "../shell/protocol.ts";
import { Shell } from "../shell/shell.ts";
import type { Drawing, DrawnPart, HandleSpec, View, WidgetKind } from "../shell/widget.ts";
import type { SceneShowings } from "./handles.ts";

type Node = { readonly [keyword: string]: unknown };
const read = (url: URL): Node => JSON.parse(readFileSync(url, "utf8")) as Node;

let ids = 0;

/**
 * The shell opened on the widget with init's parameters beside the defaults — grown-up mode, seed
 * 0, English, the light theme, reduced motion —, failing the test where init is not answered.
 */
export async function openShell<
  Scene,
  State extends Json,
  Move extends Json,
  D extends Drawing<Scene, State, Move>,
>(kind: WidgetKind<Scene, State, Move, D>, params: Record<string, unknown>) {
  const sent: ToHost[] = [];
  const shell = new Shell(
    {
      postMessage: (message) => sent.push(structuredClone(message) as ToHost),
      addEventListener() {},
      start() {},
      close() {},
    },
    kind,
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

/**
 * A panel that lays nothing, for a kind whose handles lay showings read off its scene: its parts
 * are those the kind's test gives for a view, none showing anything of the state, and it records
 * the highlights and the showings laid, each with its version.
 */
export class Stand<Scene, State extends Json, Move extends Json, Showing>
  implements Drawing<Scene, State, Move>, SceneShowings<Showing>
{
  view?: View<Scene, State, Move>;
  readonly highlighted: (readonly string[])[] = [];
  readonly shown: { readonly showing: Showing; readonly version: number }[] = [];
  readonly #parts: (
    view: View<Scene, State, Move>,
  ) => readonly Pick<DrawnPart, "id" | "label" | "box">[];

  constructor(
    parts: (view: View<Scene, State, Move>) => readonly Pick<DrawnPart, "id" | "label" | "box">[],
  ) {
    this.#parts = parts;
  }
  start(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  show(view: View<Scene, State, Move>): void {
    this.view = view;
  }
  settings(): void {}
  parts(): readonly DrawnPart[] {
    return this.#parts(this.view as View<Scene, State, Move>).map(({ id, label, box }) => ({
      id,
      label,
      box,
      look: "",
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
  shows(showing: Showing, version: number): void {
    this.shown.push({ showing, version });
  }
}

/** The shell opened on a kind's widget whose drawing is a stand, with the stand the widget made. */
export async function openStand<Scene, State extends Json, Move extends Json, Showing>(
  widget: (
    drawing: () => Stand<Scene, State, Move, Showing>,
  ) => WidgetKind<Scene, State, Move, Stand<Scene, State, Move, Showing>>,
  stand: () => Stand<Scene, State, Move, Showing>,
  params: Record<string, unknown>,
) {
  let made: Stand<Scene, State, Move, Showing> | undefined;
  const shell = await openShell(
    widget(() => {
      made = stand();
      return made;
    }),
    params,
  );
  return { ...shell, stand: () => made as Stand<Scene, State, Move, Showing> };
}

/** A step of a scene vector's sequence, as the handles' tests read it. */
export type Step<State, Move> = { move: Move; state?: State; refused?: string };

/** A scene vector with a start, as the handles' tests read it. */
export type Vector<Scene, State, Move> = {
  scene: Scene;
  seed: string;
  start?: unknown;
  sequences: Step<State, Move>[][];
};

/** The kind's scene vectors that have a start, by their file names, in order. */
export function vectorsWithStart<Scene, State, Move>(folder: URL) {
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({
      name,
      vector: read(new URL(name, folder)) as unknown as Vector<Scene, State, Move>,
    }))
    .filter(({ vector }) => vector.start !== undefined);
}

/**
 * The tests of a kind's file of handles: it passes the schema of handles, each name once and each
 * schema of arguments by the conventions; it leads with the shell's handles; it is what the widget
 * runs, in its order, the kind's handles after the shell's; and the kind's handles of the class
 * show, and those alone, come from its module of show handles.
 */
export function fileOfHandles(
  kind: string,
  file: { readonly handles: readonly unknown[] },
  run: readonly HandleSpec[],
  kindHandles: readonly HandleSpec[],
  show: { readonly spec: (name: string) => unknown },
): void {
  const handlesSchema = read(
    new URL("../widget-protocol/schemas/handles.schema.json", import.meta.url),
  );
  const specs = file.handles as readonly HandleSpec[];
  describe(`the file of handles of ${kind}`, () => {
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
      const spec = ({ name, description, inputSchema, class: c }: HandleSpec) => ({
        name,
        description,
        inputSchema,
        class: c,
      });
      expect(run.map(spec)).toEqual(specs);
      expect(run.slice(shellFile.handles.length)).toEqual(kindHandles);
    });

    test("takes its show handles from the module of show handles", () => {
      const exported = new Set<unknown>(Object.values(show));
      for (const handle of kindHandles) {
        expect(exported.has(handle), handle.name).toBe(handle.class === "show");
      }
      expect(() => show.spec("fly")).toThrow(/no handle fly/);
    });
  });
}

/**
 * Plays every vector's sequences through the handles, each from a widget opened on the vector's
 * scene and seed in grown-up mode: a move whose handle refuses is held to the vector's reason, a
 * move it plays to the vector's state. A move no handle's arguments can carry is the rules' to
 * refuse, never the tutor's to make, and is skipped; a handle that names a part for a move finds
 * it in the vector's scene. Gives the count of moves played.
 */
export async function playEveryVector<
  Scene,
  State extends Json,
  Move extends Json,
  D extends Drawing<Scene, State, Move>,
>(
  vectors: readonly { readonly name: string; readonly vector: Vector<Scene, State, Move> }[],
  kind: () => WidgetKind<Scene, State, Move, D>,
  handleOf: (move: Move, scene: Json) => { readonly name: string; readonly args: Json },
): Promise<number> {
  let played = 0;
  for (const { name, vector: v } of vectors) {
    const scene = v.scene as unknown as Json;
    for (const sequence of v.sequences) {
      const widget = await openShell(kind(), { scene, seed: v.seed });
      const handles = new Handles(kind());
      let version = 0;
      for (const step of sequence) {
        const { name: handle, args } = handleOf(step.move, scene);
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
  return played;
}
