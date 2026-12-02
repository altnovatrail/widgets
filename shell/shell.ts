// The shell: the widget's side of the protocol for any kind, over the port connect passed. It reads
// each message by the protocol's schemas, answers init with ready once the kind's first frame is
// drawn, keeps the state, its version and its history, plays the learner's moves by the kind's
// rules at the widget's seed, and tells the host the state, the parts and the size. Nothing it
// receives makes it throw: a request it cannot take gets an error, a notification is dropped.
import { canonicalKey } from "../cores/key.js";
import type { Json } from "../cores/kind.js";
import type {
  InitParams,
  Mode,
  ModeParams,
  Part,
  RpcId,
  SettingsParams,
  StateParams,
  ToHost,
} from "../protocol/messages.js";
import type { Port } from "./channel.js";
import { envelopeRef, protocolVersion, schemas, takes, toWidgetRef } from "./protocol.js";
import type {
  Change,
  Drawing,
  DrawnPart,
  Settings,
  Surface,
  Taken,
  View,
  WidgetKind,
} from "./widget.js";

/** The codes of JSON-RPC 2.0's errors and the protocol's own. */
export const errorCodes = {
  /** The message is no request the widget can take: unreadable, or out of its order. */
  invalidRequest: -32600,
  /** The widget has no such method. */
  noMethod: -32601,
  /** The parameters fail the method's schema, or the scene fails the kind's. */
  invalidParams: -32602,
  /** An error inside the widget. */
  internal: -32603,
  /** The request's protocol version is not one the widget takes. */
  protocol: -32001,
} as const;

/** The short codes the shell fails with. */
export const failures = {
  /** The kind's rules or its drawing threw. */
  kind: "kind-error",
} as const;

type Message = { readonly [member: string]: unknown };
type Phase = "waiting" | "starting" | "ready" | "failed";

// A message for the author of a host, within the schema's length.
const said = (text: string): string => (text.length > 500 ? `${text.slice(0, 499)}…` : text);

const first = (errors: readonly string[]): string => errors[0] ?? "the message fails its schema";

// Whether a state is JSON whose every number is a safe integer, as a kind's rules take it.
function exact(state: unknown): boolean {
  try {
    canonicalKey(state as Json);
    return true;
  } catch {
    return false;
  }
}

function isMessage(value: unknown): value is Message {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The widget's side of the protocol for one kind, over one port. */
export class Shell<Scene, State extends Json, Move extends Json> {
  readonly #port: Port;
  readonly #kind: WidgetKind<Scene, State, Move>;
  #phase: Phase = "waiting";
  #queue: Promise<void> = Promise.resolve();
  #drawing: Drawing<Scene, State, Move> | undefined;
  #scene!: Scene;
  #state!: State;
  #version = 0;
  #seed = "0";
  #mode: Mode = "child";
  #settings: Settings = { language: "en", theme: "light", reducedMotion: false };
  // The states before each change, the last on top: what an undo brings back.
  readonly #history: State[] = [];
  // Each part's look and the version it last changed at.
  #looks = new Map<string, { readonly look: string; readonly changed: number }>();

  constructor(port: Port, kind: WidgetKind<Scene, State, Move>) {
    this.#port = port;
    this.#kind = kind;
  }

  /** Starts taking the messages of the port. */
  open(): this {
    this.#port.addEventListener("message", (event) => {
      void this.receive(event.data);
    });
    this.#port.start();
    return this;
  }

  /** The mode the widget stands in now. */
  get mode(): Mode {
    return this.#mode;
  }

  /**
   * Takes a message from the port. Messages are taken one at a time, in order: init holds the
   * next until the kind's first frame is drawn. The promise settles once this one is taken.
   */
  receive(data: unknown): Promise<void> {
    this.#queue = this.#queue.then(() => this.#take(data));
    return this.#queue;
  }

  async #take(data: unknown): Promise<void> {
    if (this.#phase === "failed") {
      // A widget that failed answers each request still, so that no host waits on one.
      if (isMessage(data) && typeof data.method === "string" && Object.hasOwn(data, "id")) {
        const readable = schemas.errors(`${envelopeRef}#/$defs/rpc_id`, data.id).length === 0;
        this.#error(readable ? (data.id as RpcId) : null, errorCodes.internal, "the widget failed");
      }
      return;
    }
    try {
      await this.#read(data);
    } catch (error) {
      // A kind's rules or drawing threw on what the host sent: the widget cannot go on.
      this.#fail(failures.kind, error);
    }
  }

  async #read(data: unknown): Promise<void> {
    const envelope = schemas.errors(envelopeRef, data, true);
    if (envelope.length > 0 || !isMessage(data)) {
      // A message the widget cannot read is answered only where it could be a request: one with
      // an ID, which it repeats where the ID can be read.
      if (isMessage(data) && Object.hasOwn(data, "id") && !("result" in data || "error" in data)) {
        const id = schemas.errors(`${envelopeRef}#/$defs/rpc_id`, data.id).length === 0;
        this.#error(id ? (data.id as RpcId) : null, errorCodes.invalidRequest, first(envelope));
      }
      return;
    }
    if ("result" in data || "error" in data) return; // The widget sends no request.
    if ("id" in data) {
      const id = data.id as RpcId;
      if (data.method === "init") return this.#init(id, data);
      if (data.method === "call") return this.#call(id, data);
      return this.#error(
        id,
        errorCodes.noMethod,
        `the widget has no method ${String(data.method)}`,
      );
    }
    if (this.#phase !== "ready") return;
    if (data.method === "mode" && this.#valid("mode_notification", data)) {
      this.#mode = (data.params as ModeParams).mode;
    } else if (data.method === "settings" && this.#valid("settings_notification", data)) {
      const changed = data.params as SettingsParams;
      this.#settings = {
        language: changed.language ?? this.#settings.language,
        theme: changed.theme ?? this.#settings.theme,
        reducedMotion: changed.reduced_motion ?? this.#settings.reducedMotion,
      };
      // The labels of the parts are in the interface language, and the layout may change with it.
      this.#drawing?.settings(this.#settings);
      this.#sendParts();
    }
    // view lays a lesson's step, and the widget takes no lesson's segment yet; connect counts
    // only on the window, never over the port.
  }

  #valid(definition: string, message: Message): boolean {
    return schemas.errors(toWidgetRef(definition), message, true).length === 0;
  }

  async #init(id: RpcId, message: Message): Promise<void> {
    if (this.#phase !== "waiting") {
      return this.#error(id, errorCodes.invalidRequest, "the widget takes init once");
    }
    // The version is read before the rest, since a host of another version may send an init this
    // widget's schema refuses: the answer names the widget's own version, never a guess at it.
    const theirs = isMessage(message.params) ? message.params.protocol : undefined;
    if (
      typeof theirs === "string" &&
      schemas.errors(`${toWidgetRef("init_params")}/properties/protocol`, theirs).length === 0 &&
      !takes(protocolVersion, theirs)
    ) {
      return this.#post({
        jsonrpc: "2.0",
        id,
        error: {
          code: errorCodes.protocol,
          message: `the widget takes protocol ${protocolVersion}, not ${theirs}`,
          data: { protocol: protocolVersion },
        },
      });
    }
    const errors = schemas.errors(toWidgetRef("init_request"), message, true);
    if (errors.length > 0) return this.#error(id, errorCodes.invalidParams, first(errors));
    const params = message.params as InitParams;
    if (params.segment !== undefined) {
      return this.#error(id, errorCodes.internal, "the widget takes no lesson's segment yet");
    }
    if (params.resume !== undefined && !exact(params.resume.state)) {
      return this.#error(
        id,
        errorCodes.invalidParams,
        "the state resumed holds a number that is no safe integer",
      );
    }
    // The kind's code runs from here: where it throws, init is answered and the widget fails.
    this.#phase = "starting";
    try {
      const read = this.#kind.rules.read(params.scene);
      if (!read.ok) {
        this.#phase = "waiting";
        const [error] = read.errors;
        const where = error === undefined ? "" : `: ${error.message} at #${error.path}`;
        return this.#error(
          id,
          errorCodes.invalidParams,
          said(`the scene fails the kind's schema${where}`),
        );
      }
      this.#scene = read.scene;
      this.#state = params.resume
        ? (params.resume.state as State)
        : this.#kind.rules.start(read.scene);
      this.#version = params.resume?.version ?? 0;
      this.#seed = params.seed;
      this.#mode = params.mode;
      this.#settings = {
        language: params.language,
        theme: params.theme,
        reducedMotion: params.reduced_motion,
      };
      const drawing = this.#kind.drawing(this.#surface());
      this.#drawing = drawing;
      await drawing.start(this.#view(), this.#settings);
      const result = {
        protocol: protocolVersion,
        kind: this.#kind.name,
        kind_version: this.#kind.version,
        version: this.#version,
        parts: this.#stamp(drawing.parts() ?? []),
        size: drawing.size(),
      };
      this.#phase = "ready";
      this.#post({ jsonrpc: "2.0", id, result });
    } catch (error) {
      this.#phase = "failed";
      this.#error(id, errorCodes.internal, said(`the kind could not start: ${String(error)}`));
    }
  }

  #call(id: RpcId, message: Message): void {
    if (this.#phase !== "ready") {
      this.#error(id, errorCodes.invalidRequest, "a call comes after init");
      return;
    }
    const errors = schemas.errors(toWidgetRef("call_request"), message, true);
    if (errors.length > 0) {
      this.#error(id, errorCodes.invalidParams, first(errors));
      return;
    }
    // The kind has no handle yet, nor the shell: every call is refused, and nothing of it stays.
    this.#post({
      jsonrpc: "2.0",
      id,
      result: { outcome: "refused", version: this.#version, reason: "no-handle" },
    });
  }

  #view(): View<Scene, State> {
    return { scene: this.#scene, state: this.#state, version: this.#version };
  }

  #surface(): Surface<Move> {
    return {
      play: (move) => this.#play(move),
      undo: () => this.#rewind("undo"),
      reset: () => this.#rewind("reset"),
      settled: () => {
        if (this.#phase === "ready") this.#guard(() => this.#sendParts());
      },
      resized: () => {
        if (this.#phase !== "ready") return;
        this.#guard(() => {
          const size = (this.#drawing as Drawing<Scene, State, Move>).size();
          this.#post({ jsonrpc: "2.0", method: "size", params: { version: this.#version, size } });
        });
      },
    };
  }

  // A learner's move, played at the version of the state it is made on: a kind draws its
  // randomness from the place of the seed that version names, so a widget resumed there and a
  // repeat from the scene draw the same.
  #play(move: Move): Taken {
    if (this.#phase !== "ready") return { ok: false, reason: "not-ready" };
    const played = this.#guard(() =>
      this.#kind.rules.play(this.#scene, this.#state, move, {
        version: this.#version,
        seed: this.#seed,
      }),
    );
    if (played === undefined) return { ok: false, reason: failures.kind };
    if (!played.ok) return { ok: false, reason: played.reason };
    // Every move the rules take is a change, one that lays no paint too: the learner made it.
    // A move is JSON by the kind's schema, read-only as the kind holds it, and sent as it is.
    const event = { by: "learner", move: move as StateParams["state"] } as const;
    this.#change(played.state, event, { move, animate: true });
    return { ok: true, version: this.#version };
  }

  #rewind(rewind: "undo" | "reset"): boolean {
    if (this.#phase !== "ready") return false;
    let to: State | undefined;
    if (rewind === "undo") {
      to = this.#history.pop();
    } else {
      const start = this.#guard(() => this.#kind.rules.start(this.#scene));
      if (start !== undefined && !this.#same(start, this.#state)) {
        this.#history.push(this.#state);
        to = start;
      }
    }
    if (to === undefined) return false;
    this.#change(to, { by: "learner", rewind }, { animate: true }, false);
    return true;
  }

  #same(a: State, b: State): boolean {
    return canonicalKey(a) === canonicalKey(b);
  }

  // The state changes: the version grows when the change is taken, before any animation ends,
  // and the host hears the whole state, the event, then the parts.
  #change(
    state: State,
    event: StateParams["events"][number],
    change: Change<Move>,
    remember = true,
  ): void {
    if (remember) this.#history.push(this.#state);
    this.#state = state;
    this.#version += 1;
    this.#post({
      jsonrpc: "2.0",
      method: "state",
      params: { version: this.#version, state: state as StateParams["state"], events: [event] },
    });
    this.#guard(() => {
      const drawing = this.#drawing as Drawing<Scene, State, Move>;
      drawing.show(this.#view(), {
        ...change,
        animate: change.animate && !this.#settings.reducedMotion,
      });
      this.#sendParts();
    });
  }

  #sendParts(): void {
    const drawn = (this.#drawing as Drawing<Scene, State, Move>).parts();
    this.#post({
      jsonrpc: "2.0",
      method: "parts",
      params:
        drawn === undefined
          ? { version: this.#version, moving: true }
          : { version: this.#version, parts: this.#stamp(drawn) },
    });
  }

  // Each part with the version it last changed at: the current one where its look differs from
  // the look it had, or it is new.
  #stamp(drawn: readonly DrawnPart[]): Part[] {
    const looks = new Map<string, { readonly look: string; readonly changed: number }>();
    const parts = drawn.map(({ id, label, box, look }) => {
      const before = this.#looks.get(id);
      const changed = before !== undefined && before.look === look ? before.changed : this.#version;
      looks.set(id, { look, changed });
      return { id, label, box, changed };
    });
    this.#looks = looks;
    return parts;
  }

  // Runs the kind's code; where it throws, the widget fails, and undefined is given.
  #guard<T>(run: () => T): T | undefined {
    if (this.#phase === "failed") return undefined;
    try {
      return run();
    } catch (error) {
      this.#fail(failures.kind, error);
      return undefined;
    }
  }

  #fail(code: string, error: unknown): void {
    if (this.#phase === "failed") return;
    this.#phase = "failed";
    this.#post({
      jsonrpc: "2.0",
      method: "failed",
      params: { version: this.#version, code, message: said(String(error) || code) },
    });
  }

  #error(id: RpcId | null, code: number, message: string): void {
    this.#post({ jsonrpc: "2.0", id, error: { code, message: said(message) } });
  }

  #post(message: ToHost): void {
    try {
      this.#port.postMessage(message);
    } catch {
      // A port the host closed takes nothing more, and the widget has no one else to tell.
    }
  }
}
