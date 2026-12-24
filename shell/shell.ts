// The shell: the widget's side of the protocol for any kind, over the port connect passed. It reads
// each message by the protocol's schemas, answers init with ready once the kind's first frame is
// drawn, keeps the state, its version and its history, plays the learner's moves by the kind's
// rules at the widget's seed, lays a lesson's steps by view, runs the tutor's calls of handles
// within the rights of the mode and the place, and tells the host the state, the parts and the
// size. Nothing it receives makes it throw: a request it cannot take gets an error, a notification
// is dropped.
import { canonicalKey } from "../cores/key.js";
import type { Json } from "../cores/kind.js";
import type { Port } from "./channel.js";
import { allowed, Handles, type Place } from "./handles.js";
import { answersAt, type Graph, type Laid, sceneGraph, Walkthrough } from "./lesson.js";
import type {
  CallParams,
  InitParams,
  Mode,
  ModeParams,
  Part,
  RpcId,
  SettingsParams,
  StateParams,
  ToHost,
  ViewParams,
} from "./messages.js";
import {
  envelopeRef,
  protocolVersion,
  schemas,
  takes,
  toHostRef,
  toWidgetRef,
} from "./protocol.js";
import { refusals } from "./refusals.js";
import type {
  Answer,
  Change,
  Drawing,
  DrawnPart,
  Hand,
  HandleClass,
  Settings,
  Solved,
  Surface,
  Taken,
  Trail,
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
type Event = StateParams["event"];

// A state with the moves that led to it, which an undo brings back together.
interface Held<State extends Json, Move extends Json> {
  readonly state: State;
  readonly trail: Trail<State, Move>;
}

// The tutor's reply whose calls come now. Its calls run in order, each on the version the one
// before left, and are one step of the learner's undo: before is the state and the history from
// before its first change, which the step brings back. It stays open until the learner changes
// the state or another reply comes.
interface Batch<State extends Json, Move extends Json> {
  readonly id: number;
  /** The version its first call came at. */
  readonly from: number;
  open: boolean;
  before?: { readonly at: Held<State, Move>; readonly history: readonly Held<State, Move>[] };
}

// What a call may change, kept to be put back where it is refused.
interface Snapshot<State extends Json, Move extends Json> {
  readonly at: Held<State, Move>;
  readonly version: number;
  readonly history: readonly Held<State, Move>[];
  readonly batch: Batch<State, Move> | undefined;
  readonly marks: ReadonlyMap<string, number>;
  readonly looks: ReadonlyMap<string, { readonly look: string; readonly changed: number }>;
}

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
export class Shell<
  Scene,
  State extends Json,
  Move extends Json,
  D extends Drawing<Scene, State, Move> = Drawing<Scene, State, Move>,
> {
  readonly #port: Port;
  readonly #kind: WidgetKind<Scene, State, Move, D>;
  #phase: Phase = "waiting";
  #queue: Promise<void> = Promise.resolve();
  #drawing: D | undefined;
  #handles: Handles<Scene, State, Move, D> | undefined;
  #scene!: Scene;
  #state!: State;
  // The moves that led to the state, kept for a kind whose drawing writes them, and else none.
  #trail!: Trail<State, Move>;
  // The state reset lays: the scene's own, or in a lesson's segment the one the step's view laid.
  #ground!: Held<State, Move>;
  // A task's scene as init brought it, and its whole state graph once a handle of class solve has
  // asked the solver: null where the graph passes one of the kind's limits.
  #sceneInput: unknown;
  #sceneGraph: Graph<State, Move> | null | undefined;
  // In a lesson's segment, its steps and the view laid now.
  #walkthrough: Walkthrough<Scene, State, Move> | undefined;
  #laid: Laid<Scene, State, Move> | undefined;
  #version = 0;
  #seed = "0";
  #mode: Mode = "child";
  #place: Place = "task";
  #settings: Settings = {
    language: "en",
    theme: "light",
    reducedMotion: false,
    learnerMoves: true,
  };
  // The interface language and the text language as the host last gave them: the drawing's words
  // are in the text language, and in the interface language while the host gives none.
  #interfaceLanguage = "en";
  #textLanguage: string | undefined;
  // The states before each change, the last on top: what an undo brings back.
  #history: Held<State, Move>[] = [];
  #batch: Batch<State, Move> | undefined;
  // The batches before the last: a late call of one is stale, and opens none again.
  readonly #pastBatches = new Set<number>();
  // The tutor's highlights: each part with the version its call stood on.
  #marks = new Map<string, number>();
  // Each part's look and the version it last changed at.
  #looks = new Map<string, { readonly look: string; readonly changed: number }>();
  // While a call runs: what it would send, and what to put back if it is refused.
  #call: { readonly snapshot: Snapshot<State, Move>; readonly outbox: ToHost[] } | undefined;

  constructor(port: Port, kind: WidgetKind<Scene, State, Move, D>) {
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
      if (data.method === "call") return this.#callHandle(id, data);
      return this.#error(
        id,
        errorCodes.noMethod,
        `the widget has no method ${String(data.method)}`,
      );
    }
    if (this.#phase !== "ready") return;
    if (data.method === "mode" && this.#valid("mode_notification", data)) {
      const before = this.#mode;
      const hosted = this.#hosted();
      this.#mode = (data.params as ModeParams).mode;
      // What grown-up mode let the tutor show of the solver on a task's scene, a child may not see.
      if (before !== "child" && this.#mode === "child" && this.#place === "task") {
        this.#guard(() => this.#clearShowings());
      }
      if (this.#relaid(hosted)) this.#sendParts();
    } else if (data.method === "settings" && this.#valid("settings_notification", data)) {
      const changed = data.params as SettingsParams;
      const hosted = this.#hosted();
      this.#interfaceLanguage = changed.language ?? this.#interfaceLanguage;
      this.#textLanguage = changed.text_language ?? this.#textLanguage;
      this.#settings = {
        language: this.#textLanguage ?? this.#interfaceLanguage,
        theme: changed.theme ?? this.#settings.theme,
        reducedMotion: changed.reduced_motion ?? this.#settings.reducedMotion,
        learnerMoves: changed.learner_moves ?? this.#settings.learnerMoves,
      };
      // The labels of the parts are in the words' language, and the layout may change with it.
      this.#drawing?.settings(this.#settings);
      this.#relaid(hosted);
      if (this.#failed()) return;
      this.#sendParts();
    } else if (data.method === "view" && this.#valid("view_notification", data)) {
      this.#lay(data.params as ViewParams);
    }
    // connect counts only on the window, never over the port.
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
    if (
      params.resume !== undefined &&
      (params.resume.view === undefined) !== (params.segment === undefined)
    ) {
      return this.#error(
        id,
        errorCodes.invalidParams,
        params.segment === undefined
          ? "a scene's state is resumed with a step's view at #/params/resume/view"
          : "a segment's state is resumed without the step's view it stands on at #/params/resume",
      );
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
      const refusal =
        params.segment === undefined ? this.#readScene(params.scene) : this.#readSegment(params);
      if (refusal !== undefined) {
        this.#phase = "waiting";
        return this.#error(id, errorCodes.invalidParams, said(refusal));
      }
      this.#handles = new Handles(this.#kind);
      this.#lie(this.#begun(params.resume?.state as State | undefined));
      this.#version = params.resume?.version ?? 0;
      this.#seed = params.seed;
      this.#mode = params.mode;
      this.#interfaceLanguage = params.language;
      this.#textLanguage = params.text_language;
      this.#settings = {
        language: params.text_language ?? params.language,
        theme: params.theme,
        reducedMotion: params.reduced_motion,
        learnerMoves: params.learner_moves ?? true,
      };
      const drawing = this.#kind.drawing(this.#surface());
      if (this.#kind.camera === true && typeof drawing.camera !== "function") {
        throw new Error("the kind has a camera, and its drawing turns none");
      }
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

  // Reads a task's scene: undefined where the kind takes it, else why not.
  #readScene(input: unknown): string | undefined {
    const read = this.#kind.rules.read(input);
    if (!read.ok) {
      const [error] = read.errors;
      const where = error === undefined ? "" : `: ${error.message} at #/params/scene${error.path}`;
      return `the scene fails the kind's schema${where}`;
    }
    this.#scene = read.scene;
    this.#sceneInput = input;
    this.#ground = this.#from(this.#kind.rules.start(read.scene));
    return undefined;
  }

  // Reads a lesson's segment and lays the view the state stands on: its first step's, or the one
  // a state resumed names. Undefined where the kind takes it, else why not.
  #readSegment(params: InitParams): string | undefined {
    const segment = params.segment as NonNullable<InitParams["segment"]>;
    const read = Walkthrough.read(this.#kind.rules, segment, params.seed);
    if (!read.ok) return read.message;
    const view = params.resume?.view ?? { step: 0 };
    const laid = read.value.lay(view.step, view.option);
    if (laid === undefined)
      return "the view resumed is no step's view of the segment at #/params/resume/view";
    this.#walkthrough = read.value;
    this.#place = "segment";
    this.#laid = laid;
    this.#scene = laid.scene;
    this.#ground = laid;
    return undefined;
  }

  // A step's view laid by the notification view: the step's scene, its position and the fork's
  // option played. It is the author's, never the tutor's: the reply before it is over, what it
  // showed goes, and the learner's undo reaches no further back. A view that lays another scene
  // or state is a change, the walkthrough's; one that lays the state shown changes no version.
  #lay(params: ViewParams): void {
    const laid = this.#walkthrough?.lay(params.step, params.option);
    if (laid === undefined) return;
    this.#closeBatch();
    if (this.#batch !== undefined) this.#pastBatches.add(this.#batch.id);
    this.#batch = undefined;
    this.#guard(() => this.#clearShowings());
    if (this.#failed()) return;
    const before = this.#laid as Laid<Scene, State, Move>;
    const another = laid.name !== before.name;
    const moved = another || !this.#same(laid.state, this.#state);
    // A part of another scene is another part, though its ID and look be the same: it changed now,
    // and no mark made on the scene before holds on to it.
    if (another) this.#looks = new Map();
    this.#laid = laid;
    this.#scene = laid.scene;
    this.#ground = laid;
    this.#history = [];
    if (moved) {
      const event = {
        by: "walkthrough",
        step: laid.step,
        ...(laid.option === undefined ? {} : { option: laid.option }),
      } as const;
      this.#change(laid, event, { animate: true }, false);
      return;
    }
    // The moves are the step's now, however the learner came to the same state.
    this.#lie(laid);
    this.#guard(() => {
      (this.#drawing as D).show(this.#view(), { animate: false });
      this.#sendParts();
    });
  }

  // A call of a handle from the tutor's reply. It is refused, with the reason, where the widget
  // has no such handle, its arguments fail, or its class is not allowed in this mode and place;
  // stale where it may change the state and the state has moved since the version the reply
  // answered by anything but the calls of its own batch before it. A call refused leaves nothing:
  // its changes are put back, and nothing it would have sent leaves the shell.
  #callHandle(id: RpcId, message: Message): void {
    const answer = this.#answer(id, message);
    if (answer !== undefined) this.#post(answer);
  }

  #answer(id: RpcId, message: Message): ToHost | undefined {
    if (this.#phase !== "ready") {
      return this.#errorOf(id, errorCodes.invalidRequest, "a call comes after init");
    }
    const errors = schemas.errors(toWidgetRef("call_request"), message, true);
    if (errors.length > 0) return this.#errorOf(id, errorCodes.invalidParams, first(errors));
    const params = message.params as CallParams;
    const stale: ToHost = {
      jsonrpc: "2.0",
      id,
      result: { outcome: "stale", version: this.#version },
    };
    // A reply that is over, or one that answered a version the widget never had, acts no more.
    if (this.#pastBatches.has(params.batch) || params.version > this.#version) return stale;
    if (this.#batch?.id !== params.batch) {
      // Another reply: the one before is one step of undo now, and what it showed goes.
      this.#closeBatch();
      if (this.#batch !== undefined) this.#pastBatches.add(this.#batch.id);
      this.#batch = { id: params.batch, from: this.#version, open: true };
      this.#guard(() => this.#clearShowings());
    }
    const handles = this.#handles as Handles<Scene, State, Move, D>;
    const handle = handles.get(params.handle);
    const refused = (reason: string): ToHost => ({
      jsonrpc: "2.0",
      id,
      result: { outcome: "refused", version: this.#version, reason },
    });
    if (this.#failed()) return this.#errorOf(id, errorCodes.internal, "the widget failed");
    if (handle === undefined) return refused(refusals.noHandle);
    if (!handles.fits(handle.name, params.arguments)) return refused(refusals.badArguments);
    if (!allowed(handle.class, this.#mode, this.#place)) return refused(refusals.notAllowed);
    const batch = this.#batch as Batch<State, Move>;
    const onTime =
      this.#version === params.version || (batch.open && batch.from === params.version);
    // A show call never changes the state, so it is never stale: what it lays holds on to its
    // parts by the version it stood on. The others may change the state, which the shell cannot
    // tell before they run.
    if (!onTime && handle.class !== "show") return stale;
    const snapshot = this.#snapshot();
    this.#call = { snapshot, outbox: [] };
    const { hand, close } = this.#hand(handle.class, onTime ? undefined : params.version);
    let answer: Answer | undefined;
    try {
      answer = handle.run(params.arguments, hand);
      if (
        typeof answer !== "object" ||
        answer === null ||
        !(answer.ok === true || (answer.ok === false && typeof answer.reason === "string"))
      ) {
        throw new Error(`the handle ${handle.name} gave no answer`);
      }
    } catch (error) {
      this.#fail(failures.kind, error);
    }
    close();
    const call = this.#call;
    this.#call = undefined;
    if (this.#failed() || answer === undefined || call === undefined) {
      return this.#errorOf(id, errorCodes.internal, "the widget failed");
    }
    let reason = answer.ok ? undefined : answer.reason;
    if (reason === undefined && this.#version !== snapshot.version) {
      if (handle.class === "show") reason = refusals.changedState;
      else if (handle.class === "rewind" && !this.#inHistory(this.#state, snapshot)) {
        reason = refusals.notInHistory;
      }
    }
    const result: ToHost =
      reason === undefined
        ? {
            jsonrpc: "2.0",
            id,
            result: {
              outcome: "done",
              version: this.#version,
              // A value is JSON by the kind's description of it, read-only as the kind holds it.
              ...(answer.ok && answer.value !== undefined
                ? { value: answer.value as StateParams["state"] }
                : {}),
            },
          }
        : {
            jsonrpc: "2.0",
            id,
            result: { outcome: "refused", version: snapshot.version, reason },
          };
    // A kind's code or value the protocol cannot carry is the kind's failure, not the host's.
    const fits = schemas.errors(
      toHostRef(reason === undefined ? "done_response" : "refused_response"),
      result,
      true,
    );
    if (fits.length > 0) {
      this.#rollback(snapshot);
      this.#fail(
        failures.kind,
        `the handle ${handle.name} answered what the protocol cannot carry`,
      );
      return this.#errorOf(id, errorCodes.internal, "the widget failed");
    }
    if (reason !== undefined) {
      this.#rollback(snapshot);
    } else {
      for (const sent of call.outbox) this.#post(sent);
    }
    return result;
  }

  // The tutor's hand for one call, which acts only until the call is over. A call on time stands
  // on the version now, which its own changes move; a show call for an older version, on that.
  // The solver answers a handle of class solve alone.
  #hand(
    handleClass: HandleClass,
    older: number | undefined,
  ): {
    readonly hand: Hand<Scene, State, Move, D>;
    readonly close: () => void;
  } {
    let live = true;
    const shell = this;
    const hand: Hand<Scene, State, Move, D> = {
      get scene() {
        return shell.#scene;
      },
      get state() {
        return shell.#state;
      },
      get trail() {
        return shell.#kind.trail === true ? shell.#trail : undefined;
      },
      get version() {
        return shell.#version;
      },
      get made() {
        return older ?? shell.#version;
      },
      get parts() {
        return [...shell.#looks.keys()];
      },
      get drawing() {
        return shell.#drawing as D;
      },
      play: (move) => (live ? this.#play(move, "tutor") : { ok: false, reason: "call-over" }),
      undo: () => live && this.#rewind("undo", "tutor"),
      reset: () => live && this.#rewind("reset", "tutor"),
      highlight: (parts) => live && this.#highlight(parts, hand.made),
      clear: () => {
        if (live) this.#guard(() => this.#clearShowings());
      },
      solver: () => {
        if (handleClass !== "solve") {
          throw new Error(`a handle of class ${handleClass} asked the solver`);
        }
        return live ? this.#solver() : { ok: false, reason: "call-over" };
      },
    };
    return {
      hand,
      close: () => {
        live = false;
      },
    };
  }

  // What the solver computes at the state now: in a lesson's segment from the graph of the view's
  // scene, built at init; on a task's scene from its graph, built at the first ask.
  #solver(): Solved<State, Move> {
    if (!this.#kind.rules.hasGoal(this.#scene)) return { ok: false, reason: "no-goal" };
    let graph: Graph<State, Move> | null | undefined;
    if (this.#walkthrough !== undefined) {
      graph = this.#walkthrough.graph(this.#laid as Laid<Scene, State, Move>);
    } else {
      this.#sceneGraph ??= sceneGraph(this.#kind.rules, this.#sceneInput, this.#seed) ?? null;
      graph = this.#sceneGraph;
    }
    const answers = graph ? answersAt(graph, this.#state) : undefined;
    return answers === undefined ? { ok: false, reason: "no-graph" } : { ok: true, answers };
  }

  // Whether the widget has failed: the kind's code a call runs may fail it.
  #failed(): boolean {
    return this.#phase === "failed";
  }

  // The state now with the moves that led to it.
  #held(): Held<State, Move> {
    return { state: this.#state, trail: this.#trail };
  }

  // A state no move is known to have led to.
  #from(state: State): Held<State, Move> {
    return { state, trail: { from: state, moves: [] } };
  }

  // What a widget starts at: the ground, or the state it is resumed at, which the ground's own moves
  // led to where the two are one.
  #begun(resumed: State | undefined): Held<State, Move> {
    if (resumed === undefined || this.#same(resumed, this.#ground.state)) return this.#ground;
    return this.#from(resumed);
  }

  // The state becomes the one held, with its moves.
  #lie({ state, trail }: Held<State, Move>): void {
    this.#state = state;
    this.#trail = trail;
  }

  // Whether two are one state, and for a kind whose drawing writes the moves come to by the same
  // ones: a way that came back to where it began left its lines, which undo and reset take back.
  #sameHeld(a: Held<State, Move>, b: Held<State, Move>): boolean {
    if (!this.#same(a.state, b.state)) return false;
    if (this.#kind.trail !== true) return true;
    const way = ({ trail }: Held<State, Move>) =>
      canonicalKey([trail.from, ...trail.moves.map(({ move }) => move)]);
    return way(a) === way(b);
  }

  #snapshot(): Snapshot<State, Move> {
    const batch = this.#batch;
    return {
      at: this.#held(),
      version: this.#version,
      history: [...this.#history],
      batch: batch === undefined ? undefined : { ...batch },
      marks: new Map(this.#marks),
      looks: this.#looks,
    };
  }

  #restore(snapshot: Snapshot<State, Move>): void {
    this.#lie(snapshot.at);
    this.#version = snapshot.version;
    this.#history = [...snapshot.history];
    this.#batch = snapshot.batch === undefined ? undefined : { ...snapshot.batch };
    this.#marks = new Map(snapshot.marks);
    this.#looks = new Map(snapshot.looks);
  }

  // Puts back what a refused call changed, the drawing too.
  #rollback(snapshot: Snapshot<State, Move>): void {
    const moved = this.#version !== snapshot.version;
    this.#restore(snapshot);
    this.#guard(() => {
      const drawing = this.#drawing as D;
      if (moved) drawing.show(this.#view(), { animate: false });
      drawing.highlight([...this.#marks.keys()]);
    });
  }

  // Whether a state is one of the history a call found — the state it found among them — or the
  // state reset lays.
  #inHistory(state: State, snapshot: Snapshot<State, Move>): boolean {
    const key = canonicalKey(state);
    return [...snapshot.history, snapshot.at, this.#ground].some(
      (other) => canonicalKey(other.state) === key,
    );
  }

  // The batch's changes become one step of undo: the state from before them on top of the
  // history from before them, or that history alone where the state came back to where it was.
  #closeBatch(): void {
    const batch = this.#batch;
    if (batch === undefined || !batch.open) return;
    batch.open = false;
    const before = batch.before;
    if (before === undefined) return;
    this.#history = this.#sameHeld(before.at, this.#held())
      ? [...before.history]
      : [...before.history, before.at];
  }

  // A change of the tutor's: the first of its batch keeps what the step of undo brings back.
  #openStep(): void {
    const batch = this.#batch;
    if (batch?.open === true && batch.before === undefined) {
      batch.before = { at: this.#held(), history: [...this.#history] };
    }
  }

  #highlight(parts: readonly string[], made: number): boolean {
    if (!parts.every((id) => this.#looks.has(id))) return false;
    for (const id of parts) this.#marks.set(id, made);
    this.#prune();
    this.#guard(() => (this.#drawing as D).highlight([...this.#marks.keys()]));
    return true;
  }

  // Drops the highlight of a part gone, or changed since the version its call stood on.
  #prune(): boolean {
    let dropped = false;
    for (const [id, made] of this.#marks) {
      const look = this.#looks.get(id);
      if (look === undefined || look.changed > made) {
        this.#marks.delete(id);
        dropped = true;
      }
    }
    return dropped;
  }

  #clearShowings(): void {
    this.#marks.clear();
    const drawing = this.#drawing as D;
    drawing.highlight([]);
    drawing.clear();
  }

  #view(): View<Scene, State, Move> {
    const view = {
      scene: this.#scene,
      state: this.#state,
      version: this.#version,
      ...(this.#kind.trail === true ? { trail: this.#trail } : {}),
    };
    const walkthrough = this.#walkthrough;
    if (walkthrough === undefined) {
      if (!this.#hosted()) return view;
      const hidden = this.#kind.offered?.(this.#scene as Scene) ?? [];
      return { ...view, hosted: true, ...(hidden.length === 0 ? {} : { hidden }) };
    }
    const laid = this.#laid as Laid<Scene, State, Move>;
    return { ...view, lesson: walkthrough.lesson(laid, this.#state) };
  }

  // Whether the host takes every touch of a child's task outside a lesson: the drawing then leaves
  // out the options the kind says in words or numbers, which the host offers by buttons of its own,
  // and every button that makes a move, which no tap reaches. In grown-up mode they stay laid: the
  // tutor chooses, moves and shows the answer on them there, by handles of class solve, which a
  // child's task never allows. In a lesson each step names what it hides.
  #hosted(): boolean {
    const { learnerMoves } = this.#settings;
    return this.#walkthrough === undefined && !learnerMoves && this.#mode !== "grown_up";
  }

  // Lays the view anew where a mode or a setting changed what it leaves out; whether it did.
  #relaid(before: boolean): boolean {
    if (before === this.#hosted()) return false;
    this.#guard(() => (this.#drawing as D).show(this.#view(), { animate: false }));
    return !this.#failed();
  }

  #surface(): Surface<Move> {
    return {
      play: (move) => this.#play(move, "learner"),
      // While the host takes every touch, its undo is the learner's: a key the widget still holds
      // the focus for undoes nothing here.
      undo: () => this.#settings.learnerMoves && this.#rewind("undo", "learner"),
      reset: () => this.#settings.learnerMoves && this.#rewind("reset", "learner"),
      settled: () => {
        if (this.#phase === "ready") this.#guard(() => this.#sendParts());
      },
      resized: () => {
        if (this.#phase !== "ready") return;
        this.#guard(() => {
          const size = (this.#drawing as D).size();
          this.#post({ jsonrpc: "2.0", method: "size", params: { version: this.#version, size } });
        });
      },
    };
  }

  // A learner's move, played at the version of the state it is made on: a kind draws its
  // randomness from the place of the seed that version names, so a widget resumed there and a
  // repeat from the scene draw the same.
  #play(move: Move, by: "learner" | "tutor"): Taken {
    if (this.#phase !== "ready") return { ok: false, reason: "not-ready" };
    const played = this.#guard(() =>
      this.#kind.rules.play(this.#scene, this.#state, move, {
        version: this.#version,
        seed: this.#seed,
      }),
    );
    if (played === undefined) return { ok: false, reason: failures.kind };
    if (!played.ok) return { ok: false, reason: played.reason };
    // Every move the rules take is a change, one that lays no paint too: someone made it. A move
    // is JSON by the kind's schema, read-only as the kind holds it, and sent as it is.
    const event = { by, move: move as StateParams["state"] } as const;
    const stage = { move, state: played.state };
    const { from, moves } = this.#trail;
    const trail = this.#kind.trail === true ? { from, moves: [...moves, stage] } : this.#trail;
    this.#change({ state: played.state, trail }, event, { move, animate: true });
    return { ok: true, version: this.#version };
  }

  #rewind(rewind: "undo" | "reset", by: "learner" | "tutor"): boolean {
    if (this.#phase !== "ready") return false;
    // The learner's undo after a reply takes back the whole of it; the tutor's within a reply
    // takes back its last change. An undo or a reset that changes nothing leaves the reply open.
    const batch = this.#batch;
    const changes =
      rewind === "undo"
        ? this.#history.length > 0 || (batch?.open === true && batch.before !== undefined)
        : !this.#sameHeld(this.#ground, this.#held());
    if (!changes) return false;
    if (by === "learner") this.#closeBatch();
    else this.#openStep();
    let to: Held<State, Move> | undefined;
    if (rewind === "undo") {
      to = this.#history.pop();
    } else if (!this.#sameHeld(this.#ground, this.#held())) {
      this.#history.push(this.#held());
      to = this.#ground;
    }
    if (to === undefined) return false;
    this.#change(to, { by, rewind }, { animate: true }, false);
    return true;
  }

  #same(a: State, b: State): boolean {
    return canonicalKey(a) === canonicalKey(b);
  }

  // The state changes: the version grows when the change is taken, before any animation ends,
  // and the host hears the whole state, the event, then the parts.
  #change(to: Held<State, Move>, event: Event, change: Change<Move>, remember = true): void {
    const { state } = to;
    if (event.by === "learner") this.#closeBatch();
    else if (event.by === "tutor") this.#openStep();
    if (remember) this.#history.push(this.#held());
    this.#lie(to);
    this.#version += 1;
    this.#post({
      jsonrpc: "2.0",
      method: "state",
      params: { version: this.#version, state: state as StateParams["state"], event },
    });
    this.#guard(() => {
      const drawing = this.#drawing as D;
      drawing.show(this.#view(), {
        ...change,
        animate: change.animate && !this.#settings.reducedMotion,
      });
      this.#sendParts();
    });
  }

  #sendParts(): void {
    const drawing = this.#drawing as D;
    const drawn = drawing.parts();
    this.#post({
      jsonrpc: "2.0",
      method: "parts",
      params:
        drawn === undefined
          ? { version: this.#version, moving: true }
          : { version: this.#version, parts: this.#stamp(drawn) },
    });
    if (drawn !== undefined && this.#prune()) drawing.highlight([...this.#marks.keys()]);
  }

  // Each part with the version it last changed at: the current one where its look differs from
  // the look it had, or it is new.
  #stamp(drawn: readonly DrawnPart[]): Part[] {
    const looks = new Map<string, { readonly look: string; readonly changed: number }>();
    const parts = drawn.map(({ id, label, box, outline, look }) => {
      const before = this.#looks.get(id);
      const changed = before !== undefined && before.look === look ? before.changed : this.#version;
      looks.set(id, { look, changed });
      return outline === undefined
        ? { id, label, box, changed }
        : // A corner is closed in the schema: a drawing's own point may carry more than x and y.
          { id, label, box, outline: outline.map((p) => p.map(({ x, y }) => ({ x, y }))), changed };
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
    // A call that fails the widget sends nothing of its own: the host last knew the state before.
    if (this.#call !== undefined) {
      this.#restore(this.#call.snapshot);
      this.#call = undefined;
    }
    this.#post({
      jsonrpc: "2.0",
      method: "failed",
      params: { version: this.#version, code, message: said(String(error) || code) },
    });
  }

  #error(id: RpcId | null, code: number, message: string): void {
    this.#post(this.#errorOf(id, code, message));
  }

  #errorOf(id: RpcId | null, code: number, message: string): ToHost {
    return { jsonrpc: "2.0", id, error: { code, message: said(message) } };
  }

  #post(message: ToHost): void {
    if (this.#call !== undefined) {
      this.#call.outbox.push(message);
      return;
    }
    try {
      this.#port.postMessage(message);
    } catch {
      // A port the host closed takes nothing more, and the widget has no one else to tell.
    }
  }
}
