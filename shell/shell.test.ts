// The shell over a port the test holds: what it answers, what it sends of the state, its version
// and its parts, and what it drops. Every message it sends is checked against the protocol's
// schema of what the host receives, by Ajv.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Json, Kind } from "../cores/kind.ts";
import { place, placeAt } from "../cores/random.ts";
import { balance } from "../kinds/balance/index.ts";
import { version as balanceVersion } from "../kinds/balance/schema.ts";
import { bars } from "../kinds/bars/index.ts";
import { version as barsVersion } from "../kinds/bars/schema.ts";
import { boxes } from "../kinds/boxes/index.ts";
import { version as boxesVersion } from "../kinds/boxes/schema.ts";
import { cards } from "../kinds/cards/index.ts";
import { version as cardsVersion } from "../kinds/cards/schema.ts";
import { cells } from "../kinds/cells/index.ts";
import { registry } from "../kinds/cells/registry.ts";
import { cipher } from "../kinds/cipher/index.ts";
import { version as cipherVersion } from "../kinds/cipher/schema.ts";
import { cycle } from "../kinds/cycle/index.ts";
import { version as cycleVersion } from "../kinds/cycle/schema.ts";
import { dots } from "../kinds/dots/index.ts";
import { version as dotsVersion } from "../kinds/dots/schema.ts";
import { expr } from "../kinds/expr/index.ts";
import { version as exprVersion } from "../kinds/expr/schema.ts";
import { games } from "../kinds/games/index.ts";
import { version as gamesVersion } from "../kinds/games/schema.ts";
import { line } from "../kinds/line/index.ts";
import { registry as lineRegistry } from "../kinds/line/registry.ts";
import { logic } from "../kinds/logic/index.ts";
import { version as logicVersion } from "../kinds/logic/schema.ts";
import { moves as movesRules } from "../kinds/moves/index.ts";
import { version as movesVersion } from "../kinds/moves/schema.ts";
import { solids } from "../kinds/solids/index.ts";
import { version as solidsVersion } from "../kinds/solids/schema.ts";
import { sums } from "../kinds/sums/index.ts";
import { version as sumsVersion } from "../kinds/sums/schema.ts";
import { tree } from "../kinds/tree/index.ts";
import { version as treeVersion } from "../kinds/tree/schema.ts";
import type { Port } from "./channel.ts";
import { allowed } from "./handles.ts";
import type { InitParams, ToHost } from "./messages.ts";
import { protocolVersion, takes } from "./protocol.ts";
import { errorCodes, failures, Shell } from "./shell.ts";
import type {
  Answer,
  Arguments,
  Drawing,
  DrawnPart,
  Hand,
  Handle,
  Settings,
  Surface,
  Taken,
  View,
  WidgetKind,
} from "./widget.ts";

const read = (url: URL): unknown => JSON.parse(readFileSync(url, "utf8"));
const ajv = new Ajv2020({
  strict: true,
  strictTypes: false,
  strictRequired: false,
  allErrors: true,
});
for (const stem of ["envelope", "common", "to-widget", "to-host"]) {
  ajv.addSchema(
    read(new URL(`../widget-protocol/schemas/${stem}.schema.json`, import.meta.url)) as object,
  );
}
const toHost = ajv.getSchema(
  `https://altnovatrail.github.io/spec/widget-protocol/${protocolVersion}/to-host.schema.json`,
);

// A kind for the tests: a counter up to the scene's most, by one or two at a move; a part for the
// count and one for the most. It draws nothing at random.
type Counter = { readonly most: number };
type Count = { readonly count: number };
type Add = { readonly add: number };
const counter: Kind<Counter, Count, Add> = {
  limit: 100,
  workLimit: 100_000,
  read(input) {
    const most = (input as { most?: unknown } | null)?.most;
    return Number.isSafeInteger(most)
      ? { ok: true, scene: { most: most as number } }
      : { ok: false, errors: [{ path: "/most", message: "the most is a whole number" }] };
  },
  start: () => ({ count: 0 }),
  play(scene, state, move) {
    if (move.add !== 1 && move.add !== 2) return { ok: false, reason: "not-a-move" };
    if (state.count + move.add > scene.most) return { ok: false, reason: "past-most" };
    return { ok: true, state: { count: state.count + move.add } };
  },
  moves: () => [{ add: 1 }, { add: 2 }],
  hasGoal: () => false,
  meets: () => false,
};

// What a test's kind draws of a state: each part's ID and look, and its outline where it has one.
type Looked = Pick<DrawnPart, "id" | "look" | "outline">;

// A drawing that lays nothing, and records what the shell asks of it. It hides the parts a
// lesson's step hides, or the options a task's host offers, and wants another size while it hides any.
class Sheet<Scene, State extends Json, Move extends Json> implements Drawing<Scene, State, Move> {
  readonly shown: { view: View<Scene, State>; animate: boolean }[] = [];
  readonly settingsLaid: Settings[] = [];
  moving = false;
  shift = 0;
  readonly surface: Surface<Move>;
  readonly look: (state: State) => readonly Looked[];
  constructor(surface: Surface<Move>, look: (state: State) => readonly Looked[]) {
    this.surface = surface;
    this.look = look;
  }
  view: View<Scene, State> | undefined;
  start(view: View<Scene, State>, settings: Settings): void | Promise<void> {
    this.view = view;
    this.settingsLaid.push(settings);
  }
  show(view: View<Scene, State>, change: { animate: boolean }): void {
    const hid = this.#hidden();
    this.view = view;
    this.shown.push({ view, animate: change.animate });
    if (this.#hidden() !== hid) this.surface.resized();
  }
  #hidden(): string {
    return (this.view?.lesson?.hidden ?? this.view?.hidden ?? []).join(" ");
  }
  settings(settings: Settings): void {
    this.settingsLaid.push(settings);
  }
  parts(): readonly DrawnPart[] | undefined {
    if (this.moving || this.view === undefined) return undefined;
    const hidden = new Set(this.view.lesson?.hidden ?? this.view.hidden);
    const shown = this.look(this.view.state).filter(({ id }) => !hidden.has(id));
    return shown.map(({ id, look, outline }, i) => ({
      id,
      label: `part ${id}`,
      box: { x: i * 10 + this.shift, y: 0, width: 10, height: 10 },
      ...(outline === undefined ? {} : { outline }),
      look,
    }));
  }
  size() {
    return { ratio: this.#hidden() === "" ? 2 : 3 };
  }
  // The tutor's highlights as the shell laid them each time, the kind's showings taken away, and
  // the parts the camera framed.
  readonly highlighted: string[][] = [];
  cleared = 0;
  readonly framed: string[][] = [];
  highlight(parts: readonly string[]): void {
    this.highlighted.push([...parts]);
  }
  clear(): void {
    this.cleared += 1;
  }
  camera(parts: readonly string[]): void {
    this.framed.push([...parts]);
  }
}

type Harness<Scene, State extends Json, Move extends Json> = {
  readonly shell: Shell<Scene, State, Move>;
  readonly sent: ToHost[];
  readonly drawing: () => Sheet<Scene, State, Move>;
  readonly send: (message: unknown) => Promise<ToHost[]>;
};

// The shell over a port whose messages the test reads at once, each checked by the schema.
function harness<Scene, State extends Json, Move extends Json>(
  kind: Omit<WidgetKind<Scene, State, Move>, "drawing">,
  look: (state: State) => readonly Looked[],
  start?: (sheet: Sheet<Scene, State, Move>) => void | Promise<void>,
): Harness<Scene, State, Move> {
  const sent: ToHost[] = [];
  let drawing: Sheet<Scene, State, Move> | undefined;
  const port: Port = {
    postMessage(message) {
      const copy = structuredClone(message) as ToHost;
      expect(toHost?.(copy), JSON.stringify([copy, toHost?.errors])).toBe(true);
      sent.push(copy);
    },
    addEventListener() {},
    start() {},
    close() {},
  };
  const shell = new Shell(port, {
    ...kind,
    drawing(surface) {
      drawing = new Sheet(surface, look);
      if (start !== undefined) {
        const sheet = drawing;
        drawing.start = (view, settings) => {
          Sheet.prototype.start.call(sheet, view, settings);
          return start(sheet);
        };
      }
      return drawing;
    },
  });
  return {
    shell,
    sent,
    drawing: () => drawing as Sheet<Scene, State, Move>,
    async send(message) {
      const before = sent.length;
      await shell.receive(message);
      return sent.slice(before);
    },
  };
}

const counterKind = { name: "counter", version: "1.0", rules: counter };
const counterParts = (state: Count) => [
  { id: "count", look: String(state.count) },
  { id: "most", look: "" },
];

const init = (
  params: Partial<InitParams> & Record<string, unknown> = {},
  id: number | string = 1,
) => ({
  jsonrpc: "2.0",
  id,
  method: "init",
  params: {
    protocol: protocolVersion,
    scene: { most: 5 },
    mode: "child",
    seed: "42",
    language: "en",
    theme: "light",
    reduced_motion: false,
    ...params,
  },
});

async function started(params: Partial<InitParams> = {}) {
  const h = harness(counterKind, counterParts);
  await h.send(init(params));
  return h;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("init", () => {
  test("is answered by ready once the first frame is drawn", async () => {
    const h = harness(counterKind, counterParts);
    expect(await h.send(init())).toEqual([
      {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocol: protocolVersion,
          kind: "counter",
          kind_version: "1.0",
          version: 0,
          parts: [
            {
              id: "count",
              label: "part count",
              box: { x: 0, y: 0, width: 10, height: 10 },
              changed: 0,
            },
            {
              id: "most",
              label: "part most",
              box: { x: 10, y: 0, width: 10, height: 10 },
              changed: 0,
            },
          ],
          size: { ratio: 2 },
        },
      },
    ]);
    expect(h.drawing().view).toEqual({ scene: { most: 5 }, state: { count: 0 }, version: 0 });
    expect(h.drawing().settingsLaid).toEqual([
      { language: "en", theme: "light", reducedMotion: false, learnerMoves: true },
    ]);
    expect(h.shell.mode).toBe("child");
  });

  test("of another version is answered by an error that names the widget's own", async () => {
    for (const protocol of ["2.0", "1.0", "1.5", "1.7", "0.3", "0.0"]) {
      const h = harness(counterKind, counterParts);
      // A host of another version may send what this widget's schema refuses: its version decides.
      expect(await h.send(init({ protocol, seed: "x" } as Partial<InitParams>))).toEqual([
        {
          jsonrpc: "2.0",
          id: 1,
          error: {
            code: errorCodes.protocol,
            message: `the widget takes protocol ${protocolVersion}, not ${protocol}`,
            data: { protocol: protocolVersion },
          },
        },
      ]);
      expect(await h.send(init())).toMatchObject([{ result: { version: 0 } }]);
    }
  });

  test("goes on with an attempt from the state and the version it brings back", async () => {
    const h = await started({ resume: { state: { count: 3 }, version: 7 } });
    expect(h.sent).toMatchObject([
      { result: { version: 7, parts: [{ changed: 7 }, { changed: 7 }] } },
    ]);
    expect(h.drawing().surface.play({ add: 1 })).toEqual({ ok: true, version: 8 });
    expect(h.sent.at(-2)).toMatchObject({
      method: "state",
      params: { version: 8, state: { count: 4 } },
    });
    // Nothing before the resumed state is held: there is nothing to undo past it.
    expect(h.drawing().surface.undo()).toBe(true);
    expect(h.drawing().surface.undo()).toBe(false);
  });

  test("is taken once", async () => {
    const h = await started();
    expect(await h.send(init({}, 2))).toMatchObject([
      { id: 2, error: { code: errorCodes.invalidRequest } },
    ]);
  });

  test("that fails its schema is answered by an error that names where", async () => {
    const h = harness(counterKind, counterParts);
    const { seed: _, ...params } = init().params;
    expect(await h.send({ ...init(), params })).toEqual([
      {
        jsonrpc: "2.0",
        id: 1,
        error: { code: errorCodes.invalidParams, message: "required at #/params" },
      },
    ]);
    expect(await h.send(init({ seed: "18446744073709551616" }))).toMatchObject([
      { error: { code: errorCodes.invalidParams, message: "pattern at #/params/seed" } },
    ]);
  });

  test("with a scene the kind refuses is answered by an error with the kind's reason", async () => {
    const h = harness(counterKind, counterParts);
    expect(await h.send(init({ scene: { most: "five" } }))).toMatchObject([
      {
        error: {
          code: errorCodes.invalidParams,
          message:
            "the scene fails the kind's schema: the most is a whole number at #/params/scene/most",
        },
      },
    ]);
  });

  test("whose drawing cannot start is answered by an error, and the widget takes no more", async () => {
    const h = harness(counterKind, counterParts, () => {
      throw new Error("no canvas");
    });
    expect(await h.send(init())).toMatchObject([
      {
        id: 1,
        error: { code: errorCodes.internal, message: "the kind could not start: Error: no canvas" },
      },
    ]);
    expect(await h.send(init({}, 2))).toEqual([
      { jsonrpc: "2.0", id: 2, error: { code: errorCodes.internal, message: "the widget failed" } },
    ]);
  });

  test("holds the next messages until the first frame is drawn", async () => {
    let draw = (): void => {};
    const h = harness(
      counterKind,
      counterParts,
      () =>
        new Promise<void>((done) => {
          draw = done;
        }),
    );
    const first = h.send(init());
    const call = h.send({
      jsonrpc: "2.0",
      id: 2,
      method: "call",
      params: { handle: "highlight", arguments: {}, version: 0, batch: 1 },
    });
    await Promise.resolve();
    expect(h.sent).toEqual([]);
    draw();
    await first;
    await call;
    expect(h.sent.map((m) => ("id" in m ? m.id : undefined))).toEqual([1, 2]);
  });
});

describe("a protocol version", () => {
  test("is taken where it is the widget's own alone", () => {
    expect(protocolVersion).toBe("1.6");
    expect(takes("1.6", "1.6")).toBe(true);
    expect(takes("1.6", "1.5")).toBe(false);
    expect(takes("1.5", "1.6")).toBe(false);
    expect(takes("1.6", "2.1")).toBe(false);
    expect(takes("1.6", "0.3")).toBe(false);
  });
});

describe("a message the widget cannot take", () => {
  test("is answered with an error where it is a request, and dropped where it is not", async () => {
    const h = await started();
    expect(await h.send({ jsonrpc: "1.0", id: 5, method: "call" })).toMatchObject([
      { id: 5, error: { code: errorCodes.invalidRequest, message: "const at #/jsonrpc" } },
    ]);
    expect(await h.send({ jsonrpc: "2.0", id: { n: 1 }, method: "call" })).toMatchObject([
      { id: null, error: { code: errorCodes.invalidRequest } },
    ]);
    expect(
      await h.send({ jsonrpc: "2.0", id: 6, method: "call", params: { at: new Date(0) } }),
    ).toMatchObject([{ id: 6, error: { code: errorCodes.invalidRequest, message: "type at #" } }]);
    expect(await h.send({ jsonrpc: "2.0", id: 7, method: "fold", params: {} })).toMatchObject([
      { id: 7, error: { code: errorCodes.noMethod } },
    ]);
    expect(
      await h.send({ jsonrpc: "2.0", id: 8, method: "call", params: { handle: "x" } }),
    ).toMatchObject([
      { id: 8, error: { code: errorCodes.invalidParams, message: "required at #/params" } },
    ]);
    for (const dropped of [
      "connect",
      null,
      [1],
      { jsonrpc: "2.0", method: 5 },
      { jsonrpc: "2.0", id: 9, result: {} },
      { jsonrpc: "2.0", id: 9, result: {}, extra: 1 },
      { jsonrpc: "2.0", id: 9, error: { code: 1, message: "no" } },
      { jsonrpc: "2.0", method: "connect" },
      { jsonrpc: "2.0", method: "view", params: { step: 0 } },
      { jsonrpc: "2.0", method: "unknown" },
    ]) {
      expect(await h.send(dropped), JSON.stringify(dropped)).toEqual([]);
    }
  });

  test("never throws, and a call before init is refused as out of order", async () => {
    const h = harness(counterKind, counterParts);
    expect(
      await h.send({
        jsonrpc: "2.0",
        id: 1,
        method: "call",
        params: { handle: "undo", arguments: {}, version: 0, batch: 0 },
      }),
    ).toMatchObject([{ id: 1, error: { code: errorCodes.invalidRequest } }]);
    expect(await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "grown_up" } })).toEqual(
      [],
    );
    expect(h.shell.mode).toBe("child");
  });
});

// A counter with handles of each class, for the calls: some keep their class, some break it.
type CounterHand = Hand<Counter, Count, Add, Drawing<Counter, Count, Add>>;
type CounterHandle = Handle<Counter, Count, Add, Drawing<Counter, Count, Add>>;
const noArguments = { type: "object", unevaluatedProperties: false } as const;
const handle = (
  name: string,
  handleClass: CounterHandle["class"],
  run: (args: Arguments, hand: CounterHand) => Answer,
  inputSchema: CounterHandle["inputSchema"] = noArguments,
): CounterHandle => ({ name, description: name, inputSchema, class: handleClass, run });
const played = (taken: Taken): Answer => (taken.ok ? { ok: true } : taken);
let kept: CounterHand | undefined;
const counterHandles: CounterHandle[] = [
  handle("add", "solve", (args, hand) => played(hand.play({ add: args.by as number })), {
    type: "object",
    properties: { by: { enum: [1, 2] } },
    required: ["by"],
    unevaluatedProperties: false,
  }),
  // Two moves of one call: refused whole where the second is.
  handle("add_twice", "solve", (_args, hand) => {
    hand.play({ add: 2 });
    return played(hand.play({ add: 2 }));
  }),
  handle("peek", "show", (_args, hand) => played(hand.play({ add: 1 }))),
  handle("count", "show", (_args, hand) => ({ ok: true, value: hand.state.count })),
  handle("back", "rewind", (_args, hand) => played(hand.play({ add: 1 }))),
  handle("back_home", "rewind", (_args, hand) => {
    hand.play({ add: 1 });
    return hand.reset() ? { ok: true } : { ok: false, reason: "home" };
  }),
  handle("boom", "solve", () => {
    throw new Error("the handle broke");
  }),
  handle("loud", "solve", () => ({ ok: false, reason: "Not A Code" })),
  handle("mute", "solve", () => undefined as unknown as Answer),
  handle("vague", "solve", (_args, hand) => {
    hand.play({ add: 1 });
    return { ok: false } as unknown as Answer;
  }),
  // A move, then a highlight of what it changed.
  handle("add_mark", "solve", (_args, hand) => {
    hand.play({ add: 1 });
    return hand.highlight(["count"]) ? { ok: true } : { ok: false, reason: "no-part" };
  }),
  // Back a step and forth again: it ends at the state it began from.
  handle("again", "rewind", (_args, hand) => {
    hand.undo();
    return played(hand.play({ add: 1 }));
  }),
  handle("keep", "show", (_args, hand) => {
    kept = hand;
    return { ok: true, value: hand.made };
  }),
];
const callingKind = { ...counterKind, camera: true, handles: counterHandles };

async function calling(params: Partial<InitParams> = {}) {
  const h = harness(callingKind, counterParts);
  await h.send(init(params));
  return h;
}

let callId = 100;
const call = (
  h: Harness<Counter, Count, Add>,
  name: string,
  args: Record<string, Json> = {},
  version = 0,
  batch = 1,
) =>
  h.send({
    jsonrpc: "2.0",
    id: ++callId,
    method: "call",
    params: { handle: name, arguments: args, version, batch },
  });
const outcome = (messages: ToHost[]) => {
  const last = messages.at(-1);
  return last !== undefined && "result" in last ? last.result : last;
};
const statesOf = (messages: ToHost[]) =>
  messages.flatMap((m) => ("method" in m && m.method === "state" ? [m.params] : []));

describe("the rights of a handle's class", () => {
  // Every cell of the table: the class, the mode, the place, and whether a call passes.
  const table = [
    ["show", "child", "task", true],
    ["rewind", "child", "task", true],
    ["solve", "child", "task", false],
    ["show", "grown_up", "task", true],
    ["rewind", "grown_up", "task", true],
    ["solve", "grown_up", "task", true],
    ["show", "child", "segment", true],
    ["rewind", "child", "segment", true],
    ["solve", "child", "segment", true],
    ["show", "grown_up", "segment", true],
    ["rewind", "grown_up", "segment", true],
    ["solve", "grown_up", "segment", true],
  ] as const;
  test.each(table)("%s in %s mode on a %s's scene: %s", (handleClass, mode, place, passes) => {
    expect(allowed(handleClass, mode, place)).toBe(passes);
  });

  test("on a task's scene refuse solve in child mode, with the reason, and pass the others", async () => {
    const h = await calling();
    expect(outcome(await call(h, "add", { by: 1 }))).toEqual({
      outcome: "refused",
      version: 0,
      reason: "not-allowed",
    });
    expect(outcome(await call(h, "highlight", { parts: ["count"] }))).toEqual({
      outcome: "done",
      version: 0,
    });
    expect(outcome(await call(h, "reset"))).toEqual({ outcome: "done", version: 0 });
  });

  test("follow the mode the grown-ups' PIN opens and closes", async () => {
    const h = await calling({ mode: "grown_up" });
    expect(outcome(await call(h, "add", { by: 1 }))).toEqual({ outcome: "done", version: 1 });
    await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "child" } });
    expect(outcome(await call(h, "add", { by: 1 }, 1))).toMatchObject({ reason: "not-allowed" });
    await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "grown_up" } });
    expect(outcome(await call(h, "add", { by: 1 }, 1))).toEqual({ outcome: "done", version: 2 });
  });
});

describe("a call", () => {
  test("of a handle the widget lacks, or with arguments that fail, is refused", async () => {
    const h = await calling({ mode: "grown_up" });
    expect(outcome(await call(h, "fold"))).toMatchObject({ reason: "no-handle" });
    expect(outcome(await call(h, "add", { by: 3 }))).toMatchObject({ reason: "bad-arguments" });
    expect(outcome(await call(h, "add"))).toMatchObject({ reason: "bad-arguments" });
    expect(outcome(await call(h, "highlight", { parts: ["nowhere"] }))).toMatchObject({
      reason: "bad-arguments",
    });
    expect(outcome(await call(h, "camera", { parts: ["nowhere"] }))).toMatchObject({
      reason: "bad-arguments",
    });
    const plain = harness(counterKind, counterParts);
    await plain.send(init());
    expect(outcome(await call(plain, "camera"))).toMatchObject({ reason: "no-handle" });
    expect(h.drawing().view?.version).toBe(0);
  });

  test("that changes the state sends it with the tutor's event, then the parts", async () => {
    const h = await calling({ mode: "grown_up" });
    const sent = await call(h, "add", { by: 2 });
    expect(sent.map((m) => ("method" in m ? m.method : "result"))).toEqual([
      "state",
      "parts",
      "result",
    ]);
    expect(statesOf(sent)).toEqual([
      { version: 1, state: { count: 2 }, event: { by: "tutor", move: { add: 2 } } },
    ]);
    expect(outcome(await call(h, "undo", {}, 1, 2))).toEqual({ outcome: "done", version: 2 });
    expect(statesOf(h.sent).at(-1)?.event).toEqual({ by: "tutor", rewind: "undo" });
    expect(outcome(await call(h, "count", {}, 2, 3))).toEqual({
      outcome: "done",
      version: 2,
      value: 0,
    });
  });

  test("is stale where the learner moved since the version the reply answered", async () => {
    const h = await calling({ mode: "grown_up" });
    h.drawing().surface.play({ add: 1 });
    expect(outcome(await call(h, "add", { by: 1 }))).toEqual({ outcome: "stale", version: 1 });
    expect(outcome(await call(h, "undo"))).toEqual({ outcome: "stale", version: 1 });
    // A show call is never stale: it stands on the version the reply answered.
    expect(outcome(await call(h, "keep"))).toEqual({ outcome: "done", version: 1, value: 0 });
    expect(outcome(await call(h, "add", { by: 1 }, 1, 2))).toEqual({
      outcome: "done",
      version: 2,
    });
  });

  test("of one batch runs on the version the calls before it left, until the learner moves", async () => {
    const h = await calling({ mode: "grown_up" });
    expect(outcome(await call(h, "add", { by: 1 }, 0, 7))).toEqual({ outcome: "done", version: 1 });
    expect(outcome(await call(h, "add", { by: 1 }, 0, 7))).toEqual({ outcome: "done", version: 2 });
    expect(outcome(await call(h, "keep", {}, 0, 7))).toMatchObject({ value: 2 });
    h.drawing().surface.play({ add: 1 });
    expect(outcome(await call(h, "add", { by: 1 }, 0, 7))).toEqual({
      outcome: "stale",
      version: 3,
    });
    // The host gives no batch twice, so a later reply is another number.
    expect(outcome(await call(h, "add", { by: 1 }, 0, 8))).toEqual({
      outcome: "stale",
      version: 3,
    });
  });

  test("refused leaves nothing: its changes are put back and none of them is sent", async () => {
    const h = await calling({ mode: "grown_up", scene: { most: 3 } });
    for (const [name, reason] of [
      ["add_twice", "past-most"],
      ["peek", "changed-state"],
      ["back", "not-in-history"],
    ] as const) {
      const shown = h.drawing().shown.length;
      const sent = await call(h, name);
      expect(sent).toEqual([
        { jsonrpc: "2.0", id: callId, result: { outcome: "refused", version: 0, reason } },
      ]);
      expect(h.drawing().view).toMatchObject({ state: { count: 0 }, version: 0 });
      expect(h.drawing().shown.slice(shown).at(-1)).toMatchObject({ animate: false });
    }
    expect(outcome(await call(h, "undo"))).toMatchObject({ reason: "not-in-history" });
    // A rewind that comes back to a state of the history passes, though it moved on the way.
    expect(outcome(await call(h, "back_home"))).toEqual({ outcome: "done", version: 2 });
    h.drawing().surface.play({ add: 1 });
    expect(h.drawing().surface.undo()).toBe(true);
    expect(h.drawing().surface.undo()).toBe(false);
  });

  test("of a batch is one step of the learner's undo, a reset or an undo of the tutor's among it", async () => {
    const h = await calling({ mode: "grown_up", scene: { most: 9 } });
    const surface = h.drawing().surface;
    surface.play({ add: 1 });
    surface.play({ add: 1 });
    // The reply undoes the learner's last move twice over and plays twice.
    await call(h, "undo", {}, 2, 1);
    await call(h, "undo", {}, 2, 1);
    await call(h, "add", { by: 2 }, 2, 1);
    await call(h, "add", { by: 2 }, 2, 1);
    expect(h.drawing().view?.state).toEqual({ count: 4 });
    expect(surface.undo()).toBe(true);
    expect(h.drawing().view?.state).toEqual({ count: 2 });
    expect(surface.undo()).toBe(true);
    expect(h.drawing().view?.state).toEqual({ count: 1 });
    // A reply that resets is taken back whole by one undo; one that comes back to where it began
    // leaves no step at all.
    await call(h, "add", { by: 2 }, 8, 2);
    await call(h, "reset", {}, 8, 2);
    await call(h, "add", { by: 1 }, 10, 3);
    await call(h, "undo", {}, 10, 3);
    expect(h.drawing().view).toMatchObject({ state: { count: 0 }, version: 12 });
    expect(surface.undo()).toBe(true);
    expect(h.drawing().view?.state).toEqual({ count: 1 });
    expect(surface.undo()).toBe(true);
    expect(h.drawing().view?.state).toEqual({ count: 0 });
    expect(statesOf(h.sent).at(-1)?.event).toEqual({ by: "learner", rewind: "undo" });
  });

  test("of the shell's show handles lays highlights that hold on to their parts by version", async () => {
    const h = await calling();
    const drawing = h.drawing();
    expect(outcome(await call(h, "highlight", { parts: ["count", "most"] }))).toMatchObject({
      outcome: "done",
    });
    expect(drawing.highlighted.at(-1)).toEqual(["count", "most"]);
    // The count changes with the learner's move; the most does not.
    drawing.surface.play({ add: 1 });
    expect(drawing.highlighted.at(-1)).toEqual(["most"]);
    // Made for version 0, a highlight of a part changed since lays nothing.
    await call(h, "highlight", { parts: ["count"] });
    expect(drawing.highlighted.at(-1)).toEqual(["most"]);
    await call(h, "camera", { parts: ["most"] });
    await call(h, "camera");
    expect(drawing.framed).toEqual([["most"], []]);
    const cleared = drawing.cleared;
    await call(h, "clear");
    expect(drawing.highlighted.at(-1)).toEqual([]);
    expect(drawing.cleared).toBe(cleared + 1);
    // The next reply takes away what the one before showed.
    await call(h, "highlight", { parts: ["most"] }, 1, 2);
    await call(h, "keep", {}, 1, 3);
    expect(drawing.highlighted.at(-1)).toEqual([]);
    expect(drawing.cleared).toBe(cleared + 3);
  });

  test("whose handle throws or answers what the protocol cannot carry fails the widget", async () => {
    for (const name of ["boom", "loud", "mute", "vague"]) {
      const h = await calling({ mode: "grown_up" });
      const sent = await call(h, name);
      expect(sent).toMatchObject([
        { method: "failed", params: { version: 0, code: "kind-error" } },
        { id: callId, error: { code: errorCodes.internal } },
      ]);
    }
  });

  test("of a reply that is over, or for a version the widget never had, is stale", async () => {
    const h = await calling();
    await call(h, "highlight", { parts: ["most"] }, 0, 4);
    await call(h, "highlight", { parts: ["count"] }, 0, 5);
    expect(outcome(await call(h, "highlight", { parts: ["most"] }, 0, 4))).toEqual({
      outcome: "stale",
      version: 0,
    });
    expect(outcome(await call(h, "keep", {}, 3, 5))).toEqual({ outcome: "stale", version: 0 });
    expect(h.drawing().highlighted.at(-1)).toEqual(["count"]);
  });

  test("stays in its reply while the learner's undo or reset changes nothing", async () => {
    const h = await calling({ mode: "grown_up" });
    const surface = h.drawing().surface;
    await call(h, "add", { by: 1 });
    await call(h, "reset");
    expect(surface.reset()).toBe(false);
    expect(outcome(await call(h, "add", { by: 2 }))).toEqual({ outcome: "done", version: 3 });
    expect(surface.undo()).toBe(true);
    expect(surface.undo()).toBe(false);
    expect(h.drawing().view?.state).toEqual({ count: 0 });
  });

  test("highlights what its own move changed, and a rewind may come back to where it began", async () => {
    const h = await calling({ mode: "grown_up" });
    await call(h, "add_mark");
    expect(h.drawing().highlighted.at(-1)).toEqual(["count"]);
    h.drawing().surface.settled();
    expect(h.drawing().highlighted.at(-1)).toEqual(["count"]);
    expect(outcome(await call(h, "again", {}, 1, 2))).toEqual({ outcome: "done", version: 3 });
    expect(h.drawing().view?.state).toEqual({ count: 1 });
  });

  test("leaves a hand that acts no more once it is over", async () => {
    const h = await calling({ mode: "grown_up" });
    await call(h, "keep");
    const hand = kept as CounterHand;
    expect(hand.play({ add: 1 })).toEqual({ ok: false, reason: "call-over" });
    expect(hand.undo()).toBe(false);
    expect(hand.reset()).toBe(false);
    expect(hand.highlight(["count"])).toBe(false);
    hand.clear();
    expect(h.drawing().view?.version).toBe(0);
    expect(hand).toMatchObject({ scene: { most: 5 }, state: { count: 0 }, version: 0 });
    expect(hand.parts).toEqual(["count", "most"]);
  });

  test("before the kind's handles are whole answers init with an error", async () => {
    const broken: CounterHandle[][] = [
      [handle("undo", "rewind", () => ({ ok: true }))],
      [handle("Fold", "solve", () => ({ ok: true }))],
      [handle("fold", "move" as "solve", () => ({ ok: true }))],
      [handle("fold", "solve", () => ({ ok: true }), { type: "object" })],
      [
        handle("fold", "solve", () => ({ ok: true }), {
          type: "object",
          if: {},
          unevaluatedProperties: false,
        }),
      ],
    ];
    for (const handles of broken) {
      const h = harness({ ...counterKind, handles }, counterParts);
      expect(await h.send(init())).toMatchObject([{ error: { code: errorCodes.internal } }]);
    }
    // A kind that says it has a camera, and whose drawing turns none.
    const sent: unknown[] = [];
    const port: Port = {
      postMessage: (message) => sent.push(message),
      addEventListener() {},
      start() {},
      close() {},
    };
    const shell = new Shell(port, {
      ...counterKind,
      camera: true,
      drawing: () => ({
        start() {},
        show() {},
        settings() {},
        parts: () => [],
        size: () => ({ ratio: 1 }),
        highlight() {},
        clear() {},
      }),
    });
    await shell.receive(init());
    expect(sent).toMatchObject([{ error: { code: errorCodes.internal } }]);
  });
});

describe("the notifications", () => {
  test("mode changes the mode, and one that fails its schema is dropped", async () => {
    const h = await started();
    expect(await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "grown_up" } })).toEqual(
      [],
    );
    expect(h.shell.mode).toBe("grown_up");
    await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "adult" } });
    expect(h.shell.mode).toBe("grown_up");
  });

  test("settings lays the settings that changed, the others kept", async () => {
    const h = await started();
    await h.send({ jsonrpc: "2.0", method: "settings", params: { theme: "dark" } });
    await h.send({ jsonrpc: "2.0", method: "settings", params: {} });
    await h.send({
      jsonrpc: "2.0",
      method: "settings",
      params: { reduced_motion: true, language: "ru" },
    });
    // Each that changes a setting sends the parts again: their labels follow the language.
    expect(h.sent.slice(1).map((m) => ("method" in m ? m.method : undefined))).toEqual([
      "parts",
      "parts",
    ]);
    expect(h.drawing().settingsLaid.slice(1)).toEqual([
      { language: "en", theme: "dark", reducedMotion: false, learnerMoves: true },
      { language: "ru", theme: "dark", reducedMotion: true, learnerMoves: true },
    ]);
    h.drawing().surface.play({ add: 1 });
    expect(h.drawing().shown.at(-1)?.animate).toBe(false);
  });

  test("a task's scene whose touches the host takes lays none of the options the kind offers in words, and lays them once the moves are the learner's", async () => {
    const offering = { ...counterKind, offered: () => ["most"] };
    const ids = (message: ToHost | undefined) =>
      ((message as { params: { parts: { id: string }[] } }).params.parts ?? []).map((p) => p.id);
    const h = harness(offering, counterParts);
    expect(await h.send(init({ learner_moves: false }))).toMatchObject([
      { result: { version: 0, parts: [{ id: "count" }], size: { ratio: 3 } } },
    ]);
    // The learner's move keeps it out, and a call that names the part is refused.
    h.drawing().surface.play({ add: 1 });
    expect(h.drawing().shown.at(-1)?.view).toMatchObject({ hidden: ["most"], hosted: true });
    expect(outcome(await call(h, "highlight", { parts: ["most"] }))).toMatchObject({
      reason: "bad-arguments",
    });
    const laid = h.drawing().shown.length;
    await h.send({ jsonrpc: "2.0", method: "settings", params: { theme: "dark" } });
    expect(h.drawing().shown).toHaveLength(laid);
    const back = await h.send({
      jsonrpc: "2.0",
      method: "settings",
      params: { learner_moves: true },
    });
    expect(ids(back.filter((m) => "method" in m && m.method === "parts").at(-1))).toEqual([
      "count",
      "most",
    ]);
    expect(h.drawing().shown.at(-1)).toMatchObject({ view: { version: 1 }, animate: false });
    expect(h.drawing().shown.at(-1)?.view).not.toHaveProperty("hidden");
    expect(h.drawing().shown.at(-1)?.view).not.toHaveProperty("hosted");
    expect(statesOf(back)).toEqual([]);
    // The moves the learner's from the start, as a task answered on the widget, every part is laid.
    const own = harness(offering, counterParts);
    expect(await own.send(init())).toMatchObject([
      { result: { parts: [{ id: "count" }, { id: "most" }] } },
    ]);
  });

  test("in grown-up mode the options stay under the host's touches, where the tutor chooses on them, and go and come with the mode", async () => {
    const h = harness({ ...counterKind, offered: () => ["most"] }, counterParts);
    const laid = [{ id: "count" }, { id: "most" }];
    expect(await h.send(init({ learner_moves: false, mode: "grown_up" }))).toMatchObject([
      { result: { parts: laid } },
    ]);
    const mode = (to: string) =>
      h.send({ jsonrpc: "2.0", method: "mode", params: { mode: to } } as never);
    const child = await mode("child");
    expect(child).toMatchObject([
      { method: "size" },
      { method: "parts", params: { version: 0, parts: [{ id: "count" }] } },
    ]);
    expect(h.drawing().shown.at(-1)).toMatchObject({ view: { hidden: ["most"] }, animate: false });
    expect(h.drawing().shown.at(-1)?.view.hosted).toBe(true);
    expect(await mode("child")).toEqual([]);
    expect(await mode("grown_up")).toMatchObject([
      { method: "size" },
      { method: "parts", params: { parts: laid } },
    ]);
  });

  test("learner_moves of init and of settings is laid, and while false no undo or reset of the learner's is taken", async () => {
    const h = await started({ learner_moves: false });
    expect(h.drawing().settingsLaid).toEqual([
      { language: "en", theme: "light", reducedMotion: false, learnerMoves: false },
    ]);
    const surface = h.drawing().surface;
    // A move still plays: the host gives the widget no pointer then, and a move it gets is the
    // learner's all the same.
    expect(surface.play({ add: 1 })).toEqual({ ok: true, version: 1 });
    expect(surface.undo()).toBe(false);
    expect(surface.reset()).toBe(false);
    expect(h.sent.filter((m) => "method" in m && m.method === "state")).toHaveLength(1);
    // One that is no boolean is dropped, as a notification that fails.
    await h.send({ jsonrpc: "2.0", method: "settings", params: { learner_moves: "yes" } });
    expect(h.drawing().settingsLaid).toHaveLength(1);
    await h.send({ jsonrpc: "2.0", method: "settings", params: { learner_moves: true } });
    expect(h.drawing().settingsLaid.at(-1)).toEqual({
      language: "en",
      theme: "light",
      reducedMotion: false,
      learnerMoves: true,
    });
    expect(surface.reset()).toBe(true);
    expect(surface.undo()).toBe(true);
    expect(h.sent.filter((m) => "method" in m && m.method === "state")).toHaveLength(3);
    // A setting of another kind keeps it.
    await h.send({ jsonrpc: "2.0", method: "settings", params: { learner_moves: false } });
    await h.send({ jsonrpc: "2.0", method: "settings", params: { theme: "dark" } });
    expect(h.drawing().settingsLaid.at(-1)?.learnerMoves).toBe(false);
    expect(surface.undo()).toBe(false);
  });

  test("the drawing's words are in the text language of init and of settings, else in the interface language", async () => {
    const h = await started({ language: "ru", text_language: "en" });
    expect(h.drawing().settingsLaid.at(-1)?.language).toBe("en");
    // A new interface language leaves the words in the text language.
    await h.send({ jsonrpc: "2.0", method: "settings", params: { language: "de" } });
    expect(h.drawing().settingsLaid.at(-1)?.language).toBe("en");
    // One in the wrong letter case is dropped, as a notification that fails.
    await h.send({ jsonrpc: "2.0", method: "settings", params: { text_language: "RU" } });
    expect(h.drawing().settingsLaid).toHaveLength(2);
    await h.send({ jsonrpc: "2.0", method: "settings", params: { text_language: "ru" } });
    expect(h.drawing().settingsLaid.at(-1)?.language).toBe("ru");
    expect(h.sent.filter((m) => "method" in m && m.method === "parts")).toHaveLength(2);
    // With no text language, the words follow the interface language.
    const without = await started({ language: "ru" });
    expect(without.drawing().settingsLaid.at(-1)?.language).toBe("ru");
    await without.send({ jsonrpc: "2.0", method: "settings", params: { language: "en" } });
    expect(without.drawing().settingsLaid.at(-1)?.language).toBe("en");
  });
});

describe("the state", () => {
  test("grows a version with each move the rules take, sent whole with the learner's event", async () => {
    const h = await started();
    const surface = h.drawing().surface;
    expect(surface.play({ add: 2 })).toEqual({ ok: true, version: 1 });
    expect(h.sent.slice(1)).toEqual([
      {
        jsonrpc: "2.0",
        method: "state",
        params: { version: 1, state: { count: 2 }, event: { by: "learner", move: { add: 2 } } },
      },
      {
        jsonrpc: "2.0",
        method: "parts",
        params: {
          version: 1,
          parts: [
            {
              id: "count",
              label: "part count",
              box: { x: 0, y: 0, width: 10, height: 10 },
              changed: 1,
            },
            {
              id: "most",
              label: "part most",
              box: { x: 10, y: 0, width: 10, height: 10 },
              changed: 0,
            },
          ],
        },
      },
    ]);
    expect(h.drawing().shown).toEqual([
      { view: { scene: { most: 5 }, state: { count: 2 }, version: 1 }, animate: true },
    ]);
  });

  test("keeps its version on a move the rules refuse, and tells the drawing why", async () => {
    const h = await started();
    expect(h.drawing().surface.play({ add: 9 })).toEqual({ ok: false, reason: "not-a-move" });
    h.drawing().surface.play({ add: 2 });
    h.drawing().surface.play({ add: 2 });
    expect(h.drawing().surface.play({ add: 2 })).toEqual({ ok: false, reason: "past-most" });
    expect(h.sent.filter((m) => "method" in m && m.method === "state")).toHaveLength(2);
  });

  test("keeps its version when the camera turns or the widget is resized", async () => {
    const h = await started();
    const surface = h.drawing().surface;
    surface.play({ add: 1 });
    const before = h.sent.length;
    h.drawing().moving = true;
    h.drawing().shift = 50;
    surface.settled();
    h.drawing().moving = false;
    surface.settled();
    surface.resized();
    expect(h.sent.slice(before)).toEqual([
      { jsonrpc: "2.0", method: "parts", params: { version: 1, moving: true } },
      {
        jsonrpc: "2.0",
        method: "parts",
        params: {
          version: 1,
          parts: [
            {
              id: "count",
              label: "part count",
              box: { x: 50, y: 0, width: 10, height: 10 },
              changed: 1,
            },
            {
              id: "most",
              label: "part most",
              box: { x: 60, y: 0, width: 10, height: 10 },
              changed: 0,
            },
          ],
        },
      },
      { jsonrpc: "2.0", method: "size", params: { version: 1, size: { ratio: 2 } } },
    ]);
  });

  test("carry the outline the drawing gives a part, and none where it gives none", async () => {
    const faces = [
      [
        { x: 0, y: 3 },
        { x: 7, y: 3 },
        { x: 7, y: 10 },
        { x: 0, y: 10 },
      ],
      [
        { x: 0, y: 3 },
        { x: 3, y: 0 },
        { x: 10, y: 0 },
        { x: 7, y: 3 },
      ],
    ];
    // The drawing's own points carry a level, which the schema's closed corner refuses.
    const drawn = faces.map((face) => face.map((p) => ({ ...p, level: 1 })));
    const h = harness(counterKind, (state: Count) => [
      { id: "count", look: String(state.count), outline: drawn },
      { id: "most", look: "" },
    ]);
    const [ready] = await h.send(init());
    expect(
      (ready as { result: { parts: { outline?: unknown }[] } }).result.parts[0]?.outline,
    ).toEqual(faces);
    expect([ready]).toMatchObject([
      {
        result: {
          parts: [
            { id: "count", box: { x: 0, y: 0, width: 10, height: 10 }, outline: faces },
            expect.not.objectContaining({ outline: expect.anything() }),
          ],
        },
      },
    ]);
  });

  test("tells that the parts are moving while the drawing animates a change", async () => {
    const h = await started();
    h.drawing().moving = true;
    h.drawing().surface.play({ add: 1 });
    expect(h.sent.at(-1)).toEqual({
      jsonrpc: "2.0",
      method: "parts",
      params: { version: 1, moving: true },
    });
  });

  test("goes back by the learner's undo and reset, each a new version", async () => {
    const h = await started();
    const surface = h.drawing().surface;
    expect(surface.undo()).toBe(false);
    expect(surface.reset()).toBe(false);
    surface.play({ add: 1 });
    surface.play({ add: 2 });
    expect(surface.undo()).toBe(true);
    expect(surface.reset()).toBe(true);
    expect(surface.reset()).toBe(false);
    expect(surface.undo()).toBe(true);
    const states = h.sent.flatMap((m) => ("method" in m && m.method === "state" ? [m.params] : []));
    expect(states).toEqual([
      { version: 1, state: { count: 1 }, event: { by: "learner", move: { add: 1 } } },
      { version: 2, state: { count: 3 }, event: { by: "learner", move: { add: 2 } } },
      { version: 3, state: { count: 1 }, event: { by: "learner", rewind: "undo" } },
      { version: 4, state: { count: 0 }, event: { by: "learner", rewind: "reset" } },
      { version: 5, state: { count: 1 }, event: { by: "learner", rewind: "undo" } },
    ]);
  });

  test("resumes no state that holds a number the kind's rules cannot hold exactly", async () => {
    const h = harness(counterKind, counterParts);
    expect(await h.send(init({ resume: { state: { count: 1.5 }, version: 2 } }))).toMatchObject([
      { id: 1, error: { code: errorCodes.invalidParams } },
    ]);
    expect(await h.send(init({}, 2))).toMatchObject([{ id: 2, result: { version: 0 } }]);
  });

  test("takes no move before init is answered", async () => {
    const h = harness(counterKind, counterParts, () => new Promise<void>(() => {}));
    void h.send(init());
    await vi.waitFor(() => expect(h.drawing()).toBeDefined());
    const surface = h.drawing().surface;
    expect(surface.play({ add: 1 })).toEqual({ ok: false, reason: "not-ready" });
    expect(surface.undo()).toBe(false);
    surface.settled();
    surface.resized();
    expect(h.sent).toEqual([]);
  });
});

describe("a kind that throws", () => {
  test("fails the widget once, and the widget then takes nothing", async () => {
    const h = harness(
      {
        ...counterKind,
        rules: {
          ...counter,
          play: () => {
            throw new Error("broken rules");
          },
        },
      },
      counterParts,
    );
    await h.send(init());
    expect(h.drawing().surface.play({ add: 1 })).toEqual({ ok: false, reason: failures.kind });
    expect(h.sent.at(-1)).toEqual({
      jsonrpc: "2.0",
      method: "failed",
      params: { version: 0, code: failures.kind, message: "Error: broken rules" },
    });
    expect(await h.send(init({}, 2))).toEqual([
      { jsonrpc: "2.0", id: 2, error: { code: errorCodes.internal, message: "the widget failed" } },
    ]);
    expect(h.drawing().surface.play({ add: 1 })).toEqual({ ok: false, reason: "not-ready" });
    h.drawing().surface.settled();
    h.drawing().surface.resized();
    expect(h.sent.filter((m) => "method" in m && m.method === "failed")).toHaveLength(1);
    expect(h.sent.at(-1)).toMatchObject({ id: 2, error: { code: errorCodes.internal } });
  });

  test("on what a message brought fails the widget as well", async () => {
    const h = await started();
    h.drawing().settings = () => {
      throw new Error("no theme");
    };
    expect(
      await h.send({ jsonrpc: "2.0", method: "settings", params: { theme: "dark" } }),
    ).toMatchObject([{ method: "failed", params: { code: failures.kind } }]);
  });

  test("whose start throws answers init with an error, never throwing", async () => {
    const h = harness(
      {
        ...counterKind,
        rules: {
          ...counter,
          start: () => {
            throw new Error("no start");
          },
        },
      },
      counterParts,
    );
    expect(await h.send(init())).toMatchObject([
      {
        id: 1,
        error: { code: errorCodes.internal, message: "the kind could not start: Error: no start" },
      },
    ]);
  });

  test("whose parts throw on the first frame answers init with an error", async () => {
    const h = harness(counterKind, () => {
      throw new Error("no parts");
    });
    expect(await h.send(init())).toMatchObject([{ id: 1, error: { code: errorCodes.internal } }]);
    expect(h.drawing().surface.play({ add: 1 })).toEqual({ ok: false, reason: "not-ready" });
  });

  test("answers a request after it failed, and drops a notification", async () => {
    const h = harness(counterKind, () => {
      throw new Error("no parts");
    });
    await h.send(init());
    expect(await h.send({ jsonrpc: "2.0", id: { a: 1 }, method: "call" })).toMatchObject([
      { id: null, error: { code: errorCodes.internal } },
    ]);
    expect(await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "child" } })).toEqual([]);
  });
});

describe("a port the host closed", () => {
  test("takes nothing, and the shell does not throw", async () => {
    const port: Port = {
      postMessage() {
        throw new Error("closed");
      },
      addEventListener() {},
      start() {},
      close() {},
    };
    const shell = new Shell(port, { ...counterKind, drawing: (s) => new Sheet(s, counterParts) });
    await expect(shell.receive(init())).resolves.toBeUndefined();
  });
});

// A kind that draws at random: a die rolled at each move, its face from the place of the seed that
// the version of the move names.
type Rolls = { readonly rolls: readonly number[] };
const dice: Kind<null, Rolls, { roll: Record<string, never> }> = {
  limit: 10,
  workLimit: 10_000,
  read: () => ({ ok: true, scene: null }),
  start: () => ({ rolls: [] }),
  play: (_, state, __, at) => ({
    ok: true,
    state: { rolls: [...state.rolls, Number(placeAt(at, ["dice", "roll"]).below(6n)) + 1] },
  }),
  moves: () => [{ roll: {} }],
  hasGoal: () => false,
  meets: () => false,
};

describe("the seed", () => {
  const diceKind = { name: "dice", version: "1.0", rules: dice };
  const look = (state: Rolls) => [{ id: "die", look: String(state.rolls.at(-1)) }];
  const seed = "18446744073709551615";

  test("draws a kind's randomness from the place the version of each move names", async () => {
    const h = harness(diceKind, look);
    await h.send(init({ scene: {}, seed }));
    for (let i = 0; i < 4; i += 1) h.drawing().surface.play({ roll: {} });
    const rolls = (h.drawing().view?.state as Rolls | undefined)?.rolls;
    expect(rolls).toEqual(
      [0, 1, 2, 3].map((v) => Number(place(seed, ["dice", "roll", String(v)]).below(6n)) + 1),
    );
  });

  test("gives a widget resumed at a version the numbers a repeat from the scene draws", async () => {
    const repeat = harness(diceKind, look);
    await repeat.send(init({ scene: {}, seed }));
    for (let i = 0; i < 5; i += 1) repeat.drawing().surface.play({ roll: {} });

    const first = harness(diceKind, look);
    await first.send(init({ scene: {}, seed }));
    first.drawing().surface.play({ roll: {} });
    first.drawing().surface.play({ roll: {} });
    const resumed = harness(diceKind, look);
    const state = first.drawing().view?.state as Rolls;
    await resumed.send(
      init({ scene: {}, seed, resume: { state: { rolls: [...state.rolls] }, version: 2 } }),
    );
    for (let i = 0; i < 3; i += 1) resumed.drawing().surface.play({ roll: {} });

    expect(resumed.drawing().view).toEqual(repeat.drawing().view);
    expect(resumed.drawing().view?.version).toBe(5);
  });
});

// Every kind of kinds/, as the shell takes it, with the version of its scene schema.
// biome-ignore lint/suspicious/noExplicitAny: a table of kinds of every scene, state and move.
const kinds: Readonly<Record<string, { rules: Kind<any, Json, Json>; version: string }>> = {
  balance: { rules: balance, version: balanceVersion },
  bars: { rules: bars, version: barsVersion },
  boxes: { rules: boxes, version: boxesVersion },
  cards: { rules: cards, version: cardsVersion },
  cells: { rules: cells, version: registry.version },
  cipher: { rules: cipher, version: cipherVersion },
  cycle: { rules: cycle, version: cycleVersion },
  dots: { rules: dots, version: dotsVersion },
  expr: { rules: expr, version: exprVersion },
  games: { rules: games, version: gamesVersion },
  line: { rules: line, version: lineRegistry.version },
  logic: { rules: logic, version: logicVersion },
  moves: { rules: movesRules, version: movesVersion },
  solids: { rules: solids, version: solidsVersion },
  sums: { rules: sums, version: sumsVersion },
  tree: { rules: tree, version: treeVersion },
};

describe("every kind", () => {
  const folders = readdirSync(new URL("../kinds/", import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  test("of kinds/ is a kind of this table", () => {
    expect(folders).toEqual(Object.keys(kinds).sort());
  });

  // A kind's rules call no Math.random, no crypto and no clock: through the shell they reach the
  // states of the kind's vectors with every one of them made to throw.
  test.each(folders)(
    "%s plays its vectors through the shell with no clock and no chance",
    { timeout: 60_000 },
    async (name) => {
      const kind = kinds[name] as (typeof kinds)[string];
      const forbid = (what: string) => () => {
        throw new Error(`a kind's rules called ${what}`);
      };
      const dir = new URL(`../kinds/${name}/vectors/`, import.meta.url);
      for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
        const vector = read(new URL(file, dir)) as {
          scene: InitParams["scene"];
          seed: string;
          start?: { state: Json };
          sequences: { move: Json; state?: Json; refused?: string }[][];
        };
        if (vector.start === undefined) continue;
        for (const sequence of vector.sequences) {
          const h = harness({ name, version: kind.version, rules: kind.rules }, () => []);
          await h.send(init({ scene: vector.scene, seed: vector.seed }));
          vi.spyOn(Math, "random").mockImplementation(forbid("Math.random"));
          vi.spyOn(Date, "now").mockImplementation(forbid("Date.now"));
          vi.spyOn(performance, "now").mockImplementation(forbid("performance.now"));
          vi.spyOn(crypto, "getRandomValues").mockImplementation(forbid("crypto.getRandomValues"));
          let version = 0;
          for (const step of sequence) {
            const taken = h.drawing().surface.play(step.move);
            if (step.refused !== undefined) {
              expect(taken).toEqual({ ok: false, reason: step.refused });
            } else {
              version += 1;
              expect(taken).toEqual({ ok: true, version });
              expect(h.drawing().view?.state).toEqual(step.state);
            }
          }
          vi.restoreAllMocks();
        }
      }
    },
  );
});

describe("a lesson's segment", () => {
  // The counter with a goal, the count at the most: from 0 to 4 the best path adds 2 twice.
  const aimed: Kind<Counter, Count, Add> = {
    ...counter,
    hasGoal: () => true,
    meets: (scene, state) => state.count === scene.most,
  };
  const lessonKind = { ...callingKind, rules: aimed };
  const segment = {
    scenes: { four: { most: 4 }, two: { most: 2 } },
    steps: [
      { scene: "four", moves: [] },
      {
        scene: "four",
        moves: [{ add: 1 }],
        fork: [
          { option: 0, move: { add: 1 } },
          { option: 2, move: { add: 2 } },
        ],
        solver: ["distance", "best_path"],
        parts: ["count"],
      },
      { scene: "two", moves: [], path: [{ add: 1 }, { add: 1 }] },
      { scene: "four", moves: [] },
    ],
  };
  const inLesson = (params: Record<string, unknown> = {}) => {
    const message = init({ segment, ...params } as Partial<InitParams>);
    const { scene: _, ...rest } = message.params;
    return { ...message, params: rest };
  };
  async function lesson(params: Record<string, unknown> = {}) {
    const h = harness(lessonKind, counterParts);
    await h.send(inLesson(params));
    return h;
  }
  const view = (h: Harness<Counter, Count, Add>, step: number, option?: number) =>
    h.send({
      jsonrpc: "2.0",
      method: "view",
      params: option === undefined ? { step } : { step, option },
    });
  const shown = (h: Harness<Counter, Count, Add>) => h.drawing().view?.lesson;

  test("lays its first step's view at version 0, with what the solver computes there", async () => {
    const h = harness(lessonKind, counterParts);
    expect(await h.send(inLesson())).toMatchObject([{ id: 1, result: { version: 0 } }]);
    expect(h.drawing().view).toMatchObject({ scene: { most: 4 }, state: { count: 0 }, version: 0 });
    expect(shown(h)).toEqual({
      step: 0,
      scene: "four",
      position: { count: 0 },
      path: [],
      fork: [],
      parts: [],
      hidden: [],
      solver: {
        shows: [],
        asks: "fewest",
        distance: 2,
        nearest: 2,
        next: [
          { move: { add: 1 }, state: { count: 1 }, distance: 2, outcome: "same" },
          { move: { add: 2 }, state: { count: 2 }, distance: 1, outcome: "closer" },
        ],
        best: [
          { move: { add: 2 }, state: { count: 2 } },
          { move: { add: 2 }, state: { count: 4 } },
        ],
        layers: [
          [{ state: { count: 0 }, distance: 2 }],
          [
            { state: { count: 1 }, distance: 2 },
            { state: { count: 2 }, distance: 1 },
          ],
          [
            { state: { count: 3 }, distance: 1 },
            { state: { count: 4 }, distance: 0 },
          ],
        ],
      },
    });
  });

  test("lays a step's view by view: a new version, the walkthrough's event, then the parts", async () => {
    const h = await lesson();
    const sent = await view(h, 1);
    expect(sent).toEqual([
      {
        jsonrpc: "2.0",
        method: "state",
        params: { version: 1, state: { count: 1 }, event: { by: "walkthrough", step: 1 } },
      },
      expect.objectContaining({ method: "parts", params: expect.objectContaining({ version: 1 }) }),
    ]);
    expect(shown(h)).toMatchObject({
      step: 1,
      parts: ["count"],
      fork: [
        { option: 0, state: { count: 2 }, outcome: "closer" },
        { option: 2, state: { count: 3 }, outcome: "closer" },
      ],
      solver: { shows: ["distance", "best_path"], distance: 2 },
    });
    expect(statesOf(await view(h, 1, 2))).toEqual([
      { version: 2, state: { count: 3 }, event: { by: "walkthrough", step: 1, option: 2 } },
    ]);
    expect(shown(h)).toMatchObject({ option: 2, parts: ["count"], solver: { distance: 1 } });
    // The learner plays on from the view: its highlights go, and the solver follows.
    expect(h.drawing().surface.play({ add: 1 })).toEqual({ ok: true, version: 3 });
    expect(shown(h)).toMatchObject({ parts: [], solver: { distance: 0, best: [], next: [] } });
  });

  test("lays another scene as a change, though its state is the same", async () => {
    const h = await lesson();
    const sent = await view(h, 2);
    expect(statesOf(sent)).toEqual([
      { version: 1, state: { count: 0 }, event: { by: "walkthrough", step: 2 } },
    ]);
    // Its parts are other parts, though their IDs and looks are the same: they changed now.
    const parts = sent.flatMap((m) => ("method" in m && m.method === "parts" ? [m.params] : []));
    expect(parts).toMatchObject([
      {
        version: 1,
        parts: [
          { id: "count", changed: 1 },
          { id: "most", changed: 1 },
        ],
      },
    ]);
    expect(h.drawing().view?.scene).toEqual({ most: 2 });
    expect(shown(h)?.path).toEqual([
      { move: { add: 1 }, state: { count: 1 } },
      { move: { add: 1 }, state: { count: 2 } },
    ]);
  });

  test("whose view lays the state shown changes no version, and the drawing lays the step", async () => {
    const h = await lesson();
    const sent = await view(h, 3);
    expect(sent).toEqual([
      expect.objectContaining({ method: "parts", params: expect.objectContaining({ version: 0 }) }),
    ]);
    expect(h.drawing().shown.at(-1)).toMatchObject({ view: { version: 0 }, animate: false });
    expect(shown(h)?.step).toBe(3);
  });

  test("names what it hides itself: the options the kind offers in words stay on a step whose touches the host takes", async () => {
    const h = harness({ ...lessonKind, offered: () => ["most"] }, counterParts);
    const message = init({
      segment: { scenes: { four: { most: 4 } }, steps: [{ scene: "four", moves: [] }] },
      learner_moves: false,
    } as Partial<InitParams>);
    const { scene: _, ...params } = message.params;
    expect(await h.send({ ...message, params })).toMatchObject([
      { result: { parts: [{ id: "count" }, { id: "most" }] } },
    ]);
  });

  test("whose view hides a part changes no version: the part is none of the widget's, and the parts and size go again", async () => {
    const hiding = {
      scenes: { four: { most: 4 } },
      steps: [
        { scene: "four", moves: [], hidden: ["most"] },
        { scene: "four", moves: [], hidden: ["most"], parts: ["count"] },
        { scene: "four", moves: [] },
      ],
    };
    const h = harness(lessonKind, counterParts);
    const message = init({ segment: hiding } as Partial<InitParams>);
    const { scene: _, ...params } = message.params;
    expect(await h.send({ ...message, params })).toMatchObject([
      {
        id: 1,
        result: {
          version: 0,
          parts: [{ id: "count", changed: 0 }],
          size: { ratio: 3 },
        },
      },
    ]);
    expect(shown(h)?.hidden).toEqual(["most"]);
    // A call that names the part hidden is refused; the learner's moves keep it hidden.
    expect(outcome(await call(h, "highlight", { parts: ["most"] }))).toMatchObject({
      reason: "bad-arguments",
    });
    expect(outcome(await call(h, "camera", { parts: ["most"] }))).toMatchObject({
      reason: "bad-arguments",
    });
    expect(await view(h, 1)).toEqual([
      expect.objectContaining({ method: "parts", params: expect.objectContaining({ version: 0 }) }),
    ]);
    expect(h.drawing().surface.play({ add: 1 })).toEqual({ ok: true, version: 1 });
    expect(shown(h)?.hidden).toEqual(["most"]);
    expect(
      h
        .drawing()
        .parts()
        ?.map((p) => p.id),
    ).toEqual(["count"]);
    // The step that shows it lays its own state, a change; one on the state shown is none.
    const back = await view(h, 2);
    expect(statesOf(back)).toEqual([
      { version: 2, state: { count: 0 }, event: { by: "walkthrough", step: 2 } },
    ]);
    expect(await view(h, 0)).toEqual([
      { jsonrpc: "2.0", method: "size", params: { version: 2, size: { ratio: 3 } } },
      {
        jsonrpc: "2.0",
        method: "parts",
        params: { version: 2, parts: [expect.objectContaining({ id: "count", changed: 2 })] },
      },
    ]);
    expect(await view(h, 2)).toEqual([
      { jsonrpc: "2.0", method: "size", params: { version: 2, size: { ratio: 2 } } },
      {
        jsonrpc: "2.0",
        method: "parts",
        params: {
          version: 2,
          parts: [
            expect.objectContaining({ id: "count", changed: 2 }),
            expect.objectContaining({ id: "most", changed: 2 }),
          ],
        },
      },
    ]);
    expect(outcome(await call(h, "highlight", { parts: ["most"] }, 2, 2))).toEqual({
      outcome: "done",
      version: 2,
    });
  });

  test("whose drawing throws as the view clears what the tutor showed fails, and lays nothing", async () => {
    const h = await lesson();
    h.drawing().clear = () => {
      throw new Error("no canvas");
    };
    expect(await view(h, 1)).toEqual([
      {
        jsonrpc: "2.0",
        method: "failed",
        params: { version: 0, code: failures.kind, message: "Error: no canvas" },
      },
    ]);
  });

  test("drops a view of no step, of an option with no move, or before ready", async () => {
    const h = await lesson();
    for (const [step, option] of [[9], [1, 1], [0, 0]] as const) {
      expect(await view(h, step, option)).toEqual([]);
    }
    expect(shown(h)?.step).toBe(0);
    const task = await started();
    expect(await view(task, 0)).toEqual([]);
    const early = harness(lessonKind, counterParts);
    expect(await view(early, 1)).toEqual([]);
  });

  test("keeps the learner's undo and reset within the step's view", async () => {
    const h = await lesson();
    const surface = () => h.drawing().surface;
    surface().play({ add: 1 });
    await view(h, 1, 0);
    expect(surface().undo()).toBe(false);
    expect(surface().reset()).toBe(false);
    surface().play({ add: 1 });
    expect(surface().reset()).toBe(true);
    expect(h.drawing().view?.state).toEqual({ count: 2 });
    expect(surface().undo()).toBe(true);
    expect(h.drawing().view?.state).toEqual({ count: 3 });
    expect(surface().undo()).toBe(true);
    expect(h.drawing().view?.state).toEqual({ count: 2 });
    expect(surface().undo()).toBe(false);
  });

  test("passes a call of every class in child mode, through the shell", async () => {
    const h = await lesson();
    expect(h.shell.mode).toBe("child");
    expect(outcome(await call(h, "add", { by: 2 }))).toEqual({ outcome: "done", version: 1 });
    expect(outcome(await call(h, "highlight", { parts: ["count"] }, 1))).toEqual({
      outcome: "done",
      version: 1,
    });
    expect(outcome(await call(h, "undo", {}, 1))).toEqual({ outcome: "done", version: 2 });
  });

  test("keeps the tutor's rewind within the step's view, and ends the reply before it", async () => {
    const h = await lesson();
    expect(outcome(await call(h, "add", { by: 1 }))).toEqual({ outcome: "done", version: 1 });
    await view(h, 1, 2);
    expect(h.drawing().highlighted.at(-1)).toEqual([]);
    // The reply before the view is over: its calls are stale.
    expect(outcome(await call(h, "add", { by: 1 }, 2))).toEqual({ outcome: "stale", version: 2 });
    expect(outcome(await call(h, "undo", {}, 2, 2))).toEqual({
      outcome: "refused",
      version: 2,
      reason: "not-in-history",
    });
    expect(outcome(await call(h, "add", { by: 1 }, 2, 3))).toEqual({ outcome: "done", version: 3 });
    expect(outcome(await call(h, "reset", {}, 3, 3))).toEqual({ outcome: "done", version: 4 });
    expect(h.drawing().view?.state).toEqual({ count: 3 });
    // The learner's undo after the reply brings back the state from before it, and no further.
    expect(h.drawing().surface.undo()).toBe(false);
  });

  test("goes on from a state resumed on the step's view it names", async () => {
    const h = harness(lessonKind, counterParts);
    const resume = { state: { count: 3 }, version: 7, view: { step: 1, option: 0 } };
    expect(await h.send(inLesson({ resume }))).toMatchObject([{ result: { version: 7 } }]);
    expect(h.drawing().view).toMatchObject({ state: { count: 3 }, version: 7 });
    expect(shown(h)).toMatchObject({ step: 1, option: 0, parts: [], solver: { distance: 1 } });
    expect(h.drawing().surface.undo()).toBe(false);
    expect(h.drawing().surface.reset()).toBe(true);
    expect(h.drawing().view).toMatchObject({ state: { count: 2 }, version: 8 });
    // A state the scene's graph does not hold has no solver.
    const far = harness(lessonKind, counterParts);
    await far.send(inLesson({ resume: { state: { count: 9 }, version: 1, view: { step: 0 } } }));
    expect(far.drawing().view?.lesson?.solver).toBeUndefined();
  });

  test("the kind refuses, or resumed out of its place, is answered by an error", async () => {
    const answer = async (params: Record<string, unknown>, kind = lessonKind) => {
      const h = harness(kind, counterParts);
      const [sent] = await h.send(inLesson(params));
      return sent !== undefined && "error" in sent ? sent.error : sent;
    };
    expect(await answer({ segment: { ...segment, scenes: { four: { most: "x" } } } })).toEqual({
      code: errorCodes.invalidParams,
      message:
        "the scene four fails the kind's schema: the most is a whole number at #/params/segment/scenes/four/most",
    });
    expect(
      await answer({
        segment: { scenes: { four: { most: 1 } }, steps: [{ scene: "four", moves: [{ add: 2 }] }] },
      }),
    ).toEqual({
      code: errorCodes.invalidParams,
      message: "the kind's rules refuse the move, past-most, at #/params/segment/steps/0/moves/0",
    });
    expect(
      await answer(
        {
          segment: {
            scenes: { a: { most: 1 } },
            steps: [{ scene: "a", moves: [], solver: ["graph"] }],
          },
        },
        callingKind,
      ),
    ).toMatchObject({ code: errorCodes.invalidParams });
    expect(
      await answer({
        segment: { scenes: { a: { most: 500 } }, steps: [{ scene: "a", moves: [] }] },
      }),
    ).toEqual({
      code: errorCodes.invalidParams,
      message:
        "the scene a passes the kind's limit of states or of work at #/params/segment/scenes/a",
    });
    expect(await answer({ resume: { state: { count: 0 }, version: 0 } })).toEqual({
      code: errorCodes.invalidParams,
      message:
        "a segment's state is resumed without the step's view it stands on at #/params/resume",
    });
    expect(
      await answer({ resume: { state: { count: 0 }, version: 0, view: { step: 1, option: 1 } } }),
    ).toEqual({
      code: errorCodes.invalidParams,
      message: "the view resumed is no step's view of the segment at #/params/resume/view",
    });
    const task = harness(counterKind, counterParts);
    expect(
      await task.send(init({ resume: { state: { count: 0 }, version: 0, view: { step: 0 } } })),
    ).toMatchObject([
      {
        error: {
          code: errorCodes.invalidParams,
          message: "a scene's state is resumed with a step's view at #/params/resume/view",
        },
      },
    ]);
    // The widget takes init again once it has refused one.
    const h = harness(lessonKind, counterParts);
    await h.send(inLesson({ resume: { state: { count: 0 }, version: 0 } }));
    expect(await h.send(inLesson())).toMatchObject([{ result: { version: 0 } }]);
  });
});

describe("the solver a handle asks", () => {
  // The counter with a goal, the count at the most; a handle of each class asks the solver.
  const aimed: Kind<Counter, Count, Add> = {
    ...counter,
    hasGoal: (scene) => scene.most > 0,
    meets: (scene, state) => state.count === scene.most,
  };
  const asking = (handleClass: CounterHandle["class"]) =>
    handle(`ask_${handleClass}`, handleClass, (_args, hand) => {
      const solved = hand.solver();
      return solved.ok
        ? {
            ok: true,
            value: { distance: solved.answers.distance, best: solved.answers.best.length },
          }
        : solved;
    });
  const askingKind = {
    ...counterKind,
    rules: aimed,
    handles: [
      asking("solve"),
      asking("show"),
      asking("rewind"),
      handle("keep_solve", "solve", (_args, hand) => {
        keptSolver = hand;
        return { ok: true };
      }),
    ],
  };
  let keptSolver: CounterHand | undefined;
  async function asked(params: Record<string, unknown> = {}) {
    const h = harness(askingKind, counterParts);
    await h.send(init({ mode: "grown_up", ...params } as Partial<InitParams>));
    return h;
  }

  test("answers a solve handle on a task's scene, from the state now", async () => {
    const h = await asked();
    expect(outcome(await call(h, "ask_solve"))).toEqual({
      outcome: "done",
      version: 0,
      value: { distance: 3, best: 3 },
    });
    await h.drawing().surface.play({ add: 2 });
    expect(outcome(await call(h, "ask_solve", {}, 1, 2))).toMatchObject({
      value: { distance: 2, best: 2 },
    });
  });

  test("answers a solve handle in a lesson's segment, from the graph of the view's scene", async () => {
    const h = harness(askingKind, counterParts);
    const message = init({
      mode: "child",
      segment: { scenes: { four: { most: 4 } }, steps: [{ scene: "four", moves: [{ add: 1 }] }] },
    } as Partial<InitParams>);
    const { scene: _, ...rest } = message.params;
    await h.send({ ...message, params: rest });
    expect(outcome(await call(h, "ask_solve"))).toMatchObject({ value: { distance: 2 } });
  });

  test("refuses where the scene has no goal, or its graph lacks the state", async () => {
    expect(outcome(await call(await asked({ scene: { most: 0 } }), "ask_solve"))).toEqual({
      outcome: "refused",
      version: 0,
      reason: "no-goal",
    });
    const past = await asked({ scene: { most: 500 } });
    expect(outcome(await call(past, "ask_solve"))).toMatchObject({ reason: "no-graph" });
    const resumed = await asked({ resume: { state: { count: 9 }, version: 4 } });
    expect(outcome(await call(resumed, "ask_solve", {}, 4))).toMatchObject({
      reason: "no-graph",
    });
  });

  test.each(["show", "rewind"])("fails the widget where a %s handle asks it", async (c) => {
    const h = await asked();
    expect(await call(h, `ask_${c}`)).toMatchObject([
      { method: "failed", params: { version: 0, code: failures.kind } },
      { error: { code: errorCodes.internal } },
    ]);
  });

  test("answers no more once the call is over", async () => {
    const h = await asked();
    expect(outcome(await call(h, "keep_solve"))).toMatchObject({ outcome: "done" });
    expect(keptSolver?.solver()).toEqual({ ok: false, reason: "call-over" });
  });

  test("leaves nothing the tutor showed on a task's scene once child mode comes back", async () => {
    const h = await asked();
    await call(h, "highlight", { parts: ["count"] });
    const cleared = h.drawing().cleared;
    await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "grown_up" } });
    expect(h.drawing().cleared).toBe(cleared);
    await h.send({ jsonrpc: "2.0", method: "mode", params: { mode: "child" } });
    expect(h.drawing().cleared).toBe(cleared + 1);
    expect(h.drawing().highlighted.at(-1)).toEqual([]);
    // In a lesson's segment child mode allows every class, and what was shown stays.
    const lesson = harness(askingKind, counterParts);
    const message = init({
      mode: "grown_up",
      segment: { scenes: { four: { most: 4 } }, steps: [{ scene: "four", moves: [] }] },
    } as Partial<InitParams>);
    const { scene: _, ...rest } = message.params;
    await lesson.send({ ...message, params: rest });
    const before = lesson.drawing().cleared;
    await lesson.send({ jsonrpc: "2.0", method: "mode", params: { mode: "child" } });
    expect(lesson.drawing().cleared).toBe(before);
  });
});

describe("the trail of a kind that writes its moves", () => {
  // The counter on a ring of four, so that a way may come back to where it began.
  const ring: Kind<Counter, Count, Add> = {
    ...counter,
    play: (_scene, state, { add }) => ({ ok: true, state: { count: (state.count + add) % 4 } }),
  };
  const ringKind = { ...callingKind, rules: ring, trail: true };
  async function ringed(params: Partial<InitParams> = {}) {
    const h = harness(ringKind, counterParts);
    await h.send(init({ mode: "grown_up", ...params }));
    return h;
  }
  type Ringed = Harness<Counter, Count, Add>;
  const added = (h: Ringed) => h.drawing().view?.trail?.moves.map(({ move }) => (move as Add).add);

  test("is each move made with the state it left, and none for a kind that does not ask", async () => {
    const h = await ringed();
    expect(h.drawing().view?.trail).toEqual({ from: { count: 0 }, moves: [] });
    h.drawing().surface.play({ add: 1 });
    await call(h, "add", { by: 2 }, 1);
    expect(h.drawing().view?.trail).toEqual({
      from: { count: 0 },
      moves: [
        { move: { add: 1 }, state: { count: 1 } },
        { move: { add: 2 }, state: { count: 3 } },
      ],
    });
    const plain = await calling();
    plain.drawing().surface.play({ add: 1 });
    expect(plain.drawing().view).not.toHaveProperty("trail");
  });

  test("gives its last move back with an undo, whoever undoes", async () => {
    const h = await ringed();
    const { surface } = h.drawing();
    for (const add of [1, 2, 2]) surface.play({ add });
    expect(surface.undo()).toBe(true);
    expect(added(h)).toEqual([1, 2]);
    await call(h, "undo", {}, 4);
    expect(added(h)).toEqual([1]);
    // The learner's undo takes the tutor's whole reply back: its undo with the move after it.
    await call(h, "add", { by: 1 }, 4);
    expect(added(h)).toEqual([1, 1]);
    expect(surface.undo()).toBe(true);
    expect(added(h)).toEqual([1, 2]);
    expect(h.drawing().view?.version).toBe(7);
  });

  test("is emptied by a reset, a way that came back to where it began too, and an undo brings it back", async () => {
    const h = await ringed();
    const { surface } = h.drawing();
    surface.play({ add: 2 });
    surface.play({ add: 2 });
    expect(h.drawing().view?.state).toEqual({ count: 0 });
    expect(surface.reset()).toBe(true);
    expect(added(h)).toEqual([]);
    expect(surface.reset()).toBe(false);
    expect(surface.undo()).toBe(true);
    expect(added(h)).toEqual([2, 2]);
  });

  test("keeps nothing of a call that is refused", async () => {
    const kind = {
      ...ringKind,
      handles: [
        handle("half", "solve", (_args, hand) => {
          hand.play({ add: 1 });
          return { ok: false, reason: "no-more" };
        }),
      ],
    };
    const half = harness(kind, counterParts);
    await half.send(init({ mode: "grown_up" }));
    expect(outcome(await call(half, "half"))).toMatchObject({
      outcome: "refused",
      reason: "no-more",
    });
    expect(added(half)).toEqual([]);
  });

  test("brings back the learner's own moves where the tutor's came to the same state by as many", async () => {
    const h = await ringed();
    const { surface } = h.drawing();
    for (const add of [1, 2]) surface.play({ add });
    for (const [name, args] of [
      ["undo", {}],
      ["undo", {}],
      ["add", { by: 2 }],
      ["add", { by: 1 }],
    ] as const) {
      await call(h, name, args, 2);
    }
    expect(added(h)).toEqual([2, 1]);
    expect(surface.undo()).toBe(true);
    expect(added(h)).toEqual([1, 2]);
  });

  test("is what a handle of the tutor's reads, and nothing for a kind that does not ask", async () => {
    const tells = handle("tell", "solve", (_args, hand) => ({
      ok: true,
      value: hand.trail === undefined ? null : hand.trail.moves.length,
    }));
    const value = async (kind: typeof callingKind) => {
      const h = harness({ ...kind, handles: [...counterHandles, tells] }, counterParts);
      await h.send(init({ mode: "grown_up" }));
      h.drawing().surface.play({ add: 1 });
      return outcome(await call(h, "tell", {}, 1));
    };
    expect(await value(ringKind)).toMatchObject({ value: 1 });
    expect(await value(callingKind)).toMatchObject({ value: null });
  });

  test("starts anew at the state a widget is resumed at", async () => {
    const h = await ringed({ resume: { state: { count: 3 }, version: 5 } });
    expect(h.drawing().view?.trail).toEqual({ from: { count: 3 }, moves: [] });
    h.drawing().surface.play({ add: 2 });
    expect(h.drawing().view?.trail).toEqual({
      from: { count: 3 },
      moves: [{ move: { add: 2 }, state: { count: 1 } }],
    });
  });

  test("is in a lesson the moves of the step's view and of its fork's option, the learner's after them", async () => {
    const message = init({
      segment: {
        scenes: { four: { most: 4 } },
        steps: [
          { scene: "four", moves: [] },
          {
            scene: "four",
            moves: [{ add: 1 }, { add: 1 }],
            fork: [{ option: 0, move: { add: 2 } }],
          },
        ],
      },
    } as Partial<InitParams>);
    const { scene: _, ...rest } = message.params;
    const h = harness(ringKind, counterParts);
    await h.send({ ...message, params: rest });
    const view = (step: number, option?: number) =>
      h.send({
        jsonrpc: "2.0",
        method: "view",
        params: option === undefined ? { step } : { step, option },
      });
    // Resumed at the very state a step lays, a widget has the step's moves.
    const again = harness(ringKind, counterParts);
    const resume = { state: { count: 2 }, version: 4, view: { step: 1 } };
    await again.send({ ...message, params: { ...rest, resume } });
    expect(added(again)).toEqual([1, 1]);
    const { surface } = h.drawing();
    // The learner comes to the state of the step's view by a move of its own: the view changes no
    // version, and the moves are the step's.
    surface.play({ add: 2 });
    expect(added(h)).toEqual([2]);
    await view(1);
    expect(h.drawing().view?.version).toBe(1);
    expect(added(h)).toEqual([1, 1]);
    surface.play({ add: 1 });
    expect(added(h)).toEqual([1, 1, 1]);
    surface.reset();
    expect(added(h)).toEqual([1, 1]);
    await view(1, 0);
    expect(added(h)).toEqual([1, 1, 2]);
  });
});
