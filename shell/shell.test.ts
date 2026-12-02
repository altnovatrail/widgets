// The shell over a port the test holds: what it answers, what it sends of the state, its version
// and its parts, and what it drops. Every message it sends is checked against the protocol's
// schema of what the host receives, by Ajv.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Json, Kind } from "../cores/kind.ts";
import { place, placeAt } from "../cores/random.ts";
import { cells } from "../kinds/cells/index.ts";
import { registry } from "../kinds/cells/registry.ts";
import type { InitParams, ToHost } from "../protocol/messages.ts";
import type { Port } from "./channel.ts";
import { protocolVersion, takes } from "./protocol.ts";
import { errorCodes, failures, Shell } from "./shell.ts";
import type { Drawing, DrawnPart, Settings, Surface, View, WidgetKind } from "./widget.ts";

const read = (url: URL): unknown => JSON.parse(readFileSync(url, "utf8"));
const ajv = new Ajv2020({
  strict: true,
  strictTypes: false,
  strictRequired: false,
  allErrors: true,
});
for (const stem of ["envelope", "common", "to-widget", "to-host"]) {
  ajv.addSchema(
    read(new URL(`../protocol/schemas/${stem}.schema.json`, import.meta.url)) as object,
  );
}
const toHost = ajv.getSchema(
  `https://altnovatrail.github.io/widgets/protocol/${protocolVersion}/to-host.schema.json`,
);

// A kind for the tests: a counter up to the scene's most, by one or two at a move; a part for the
// count and one for the most. It draws nothing at random.
type Counter = { readonly most: number };
type Count = { readonly count: number };
type Add = { readonly add: number };
const counter: Kind<Counter, Count, Add> = {
  limit: 100,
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

// A drawing that lays nothing, and records what the shell asks of it.
class Sheet<Scene, State extends Json, Move extends Json> implements Drawing<Scene, State, Move> {
  readonly shown: { view: View<Scene, State>; animate: boolean }[] = [];
  readonly settingsLaid: Settings[] = [];
  moving = false;
  shift = 0;
  readonly surface: Surface<Move>;
  readonly look: (state: State) => readonly { id: string; look: string }[];
  constructor(
    surface: Surface<Move>,
    look: (state: State) => readonly { id: string; look: string }[],
  ) {
    this.surface = surface;
    this.look = look;
  }
  view: View<Scene, State> | undefined;
  start(view: View<Scene, State>, settings: Settings): void | Promise<void> {
    this.view = view;
    this.settingsLaid.push(settings);
  }
  show(view: View<Scene, State>, change: { animate: boolean }): void {
    this.view = view;
    this.shown.push({ view, animate: change.animate });
  }
  settings(settings: Settings): void {
    this.settingsLaid.push(settings);
  }
  parts(): readonly DrawnPart[] | undefined {
    if (this.moving || this.view === undefined) return undefined;
    return this.look(this.view.state).map(({ id, look }, i) => ({
      id,
      label: `part ${id}`,
      box: { x: i * 10 + this.shift, y: 0, width: 10, height: 10 },
      look,
    }));
  }
  size() {
    return { ratio: 2 };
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
  look: (state: State) => readonly { id: string; look: string }[],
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
      { language: "en", theme: "light", reducedMotion: false },
    ]);
    expect(h.shell.mode).toBe("child");
  });

  test("of another major version is answered by an error that names the widget's own", async () => {
    for (const protocol of ["1.0", "0.2", "0.0"]) {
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
          message: "the scene fails the kind's schema: the most is a whole number at #/most",
        },
      },
    ]);
  });

  test("with a lesson's segment is refused until the shell takes lessons", async () => {
    const h = harness(counterKind, counterParts);
    const segment = { scenes: { a: { most: 3 } }, steps: [{ scene: "a", moves: [] }] };
    const { scene: _, ...params } = init({ segment }).params;
    expect(await h.send({ ...init(), params })).toMatchObject([
      { error: { code: errorCodes.internal } },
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
  test("is taken by its major version, and while that is 0 by its minor version too", () => {
    expect(takes("1.2", "1.0")).toBe(true);
    expect(takes("1.0", "2.0")).toBe(false);
    expect(takes("0.1", "0.1")).toBe(true);
    expect(takes("0.1", "0.2")).toBe(false);
    expect(takes("0.1", "1.1")).toBe(false);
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

describe("a call", () => {
  test("is refused while neither the shell nor the kind has handles, and changes nothing", async () => {
    const h = await started();
    const params = { handle: "highlight", arguments: { parts: ["count"] }, version: 0, batch: 1 };
    expect(await h.send({ jsonrpc: "2.0", id: "c1", method: "call", params })).toEqual([
      { jsonrpc: "2.0", id: "c1", result: { outcome: "refused", version: 0, reason: "no-handle" } },
    ]);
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
      { language: "en", theme: "dark", reducedMotion: false },
      { language: "ru", theme: "dark", reducedMotion: true },
    ]);
    h.drawing().surface.play({ add: 1 });
    expect(h.drawing().shown.at(-1)?.animate).toBe(false);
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
        params: { version: 1, state: { count: 2 }, events: [{ by: "learner", move: { add: 2 } }] },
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
      { version: 1, state: { count: 1 }, events: [{ by: "learner", move: { add: 1 } }] },
      { version: 2, state: { count: 3 }, events: [{ by: "learner", move: { add: 2 } }] },
      { version: 3, state: { count: 1 }, events: [{ by: "learner", rewind: "undo" }] },
      { version: 4, state: { count: 0 }, events: [{ by: "learner", rewind: "reset" }] },
      { version: 5, state: { count: 1 }, events: [{ by: "learner", rewind: "undo" }] },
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
  cells: { rules: cells, version: registry.version },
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
