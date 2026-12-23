// The types of the widget protocol's messages, written by scripts/protocol-types.ts from spec's
// schemas in widget-protocol/schemas/ — run `just protocol-types` after `just widget-protocol`;
// never edit this file by hand.

/** Any value of JSON: a kind's scene, move, state or event, by the kind's own schema. */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** The protocol version of these types, as their schemas' $id names it. */
export const protocolVersion = "1.6";

/** Any message of the widget protocol as an envelope of JSON-RPC 2.0, before its method or its answer is read: a request, which is answered; a notification, which is not; a response with its result; or a response with an error. A side checks a message it receives against this schema first, then against the schema of the messages it receives. */
export type Envelope = RpcRequest | RpcNotification | RpcResult | RpcError;

/** The version of JSON-RPC, in every message. */
export type Jsonrpc = "2.0";

/** A request's ID, which its response repeats: a whole number from 0 to 2^53 - 1, or a string. The host chooses it. */
export type RpcId = number | string;

/** The name of a request's or a notification's method. */
export type RpcMethod = string;

/** The parameters of a request or a notification, by name; the protocol never gives them by position. */
export type RpcParams = { [key: string]: Json };

/** A request: a method called with its parameters, which the other side answers with a response of the same ID. */
export type RpcRequest = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The request's ID. */
  id: RpcId;
  /** The method called. */
  method: RpcMethod;
  /** The method's parameters. */
  params?: RpcParams;
};

/** A notification: a method called with its parameters, which nobody answers. It has no ID. */
export type RpcNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** Never present: a notification has no ID, which the keyword not of this definition refuses; the member is declared so that the member not names is one this place has. */
  id?: RpcId;
  /** The method called. */
  method: RpcMethod;
  /** The method's parameters. */
  params?: RpcParams;
} & { id?: never };

/** A response that a request was carried out, with its result. */
export type RpcResult = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The ID of the request answered. */
  id: RpcId;
  /** The result, as the request's method has it. */
  result: Json;
};

/** A response that a request was not carried out, with the error. */
export type RpcError = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The ID of the request answered, or null where the message's ID could not be read. */
  id: RpcId | null;
  /** The error. */
  error: RpcErrorObject;
};

/** An error of JSON-RPC 2.0. Its code is one of JSON-RPC's own — -32600, the message is no request the widget can take: unreadable, or out of its order, as a second init or a call before init; -32601, no such method; -32602, the parameters fail the method's schema, or the scene, the segment or the state to go on from fail the kind's rules; -32603, an error inside the widget, or any request to a widget that has failed — or the protocol's: -32001, the request's protocol version is not one the widget takes, its own in data. */
export type RpcErrorObject = {
  /** The error's code. */
  code: number;
  /** What went wrong, in a sentence for the author of a widget or a host; never shown to a learner. */
  message: string;
  /** With the code -32001, the protocol version of the side that answers. */
  data?: RpcErrorData;
};

/** What an error of a protocol version tells of the side that answers. */
export type RpcErrorData = {
  /** The protocol version of the side that answers. */
  protocol: ProtocolVersion;
};

/** A version of the widget protocol, MAJOR.MINOR, written as a string: "1.0". Its major version 0 was the draft of widgets, which no side of this protocol takes. */
export type ProtocolVersion = string;

/** A version of the widget's state: 0 for the scene as given, and one more with each change of the state a check may read. */
export type StateVersion = number;

/** The widget's seed: an unsigned integer of 64 bits, from 0 to 18446744073709551615, in decimal digits with no leading zero, since a number of JSON read by JavaScript cannot hold it. */
export type Seed = string;

/** The mode the widget stands in: child, the AI's handles held to the learner's rights; or grown_up, behind the grown-ups' PIN. */
export type Mode = "child" | "grown_up";

/** A language as a BCP 47 tag (RFC 5646) of a language subtag, an optional script and an optional region, each in the letter case of the registry: "en", "ru", "pt-BR". */
export type LanguageTag = string;

/** The interface's theme, light or dark. */
export type Theme = "light" | "dark";

/** A name in snake_case: a widget kind's, a handle's, a scene's in a lesson's segment. */
export type Name = string;

/** A version of a widget kind's scene schema, MAJOR.MINOR, as the schema's $id names it: "2.0". */
export type KindVersion = string;

/** A short code in kebab-case for a program to read: why a handle was refused, why a widget failed. */
export type Code = string;

/** A part's ID, which the kind derives from the scene and the state alone, so that a lesson and a handle can name it: for cells a cell, "B3", or a line, "v2". */
export type PartId = string;

/** A part of the widget that the host may mark and a handle may highlight. */
export type Part = {
  /** The part's ID. */
  id: PartId;
  /** The part's name for a screen reader and the log of calls, in the interface language. */
  label: string;
  /** The part's box. */
  box: Box;
  /** Its outline where a box is too coarse — the faces in sight of a part the kind draws in depth, whose box overlaps its neighbours', or a piece of a figure that is no rectangle: one polygon or more in the widget's CSS pixels, within the box, each of an area above 0 and overlapping none of the others. A part with an outline is read against it, not its box: its middle is the centroid of its polygons, their areas taken together, and a point lies on it when it lies within one of them. */
  outline?: Polygon[];
  /** The state's version at which the part last changed; a mark made for version v holds on to it while this is at most v. */
  changed: StateVersion;
};

/** A rectangle in the widget's CSS pixels, from the top left corner of its document. */
export type Box = {
  /** Its left edge. */
  x: number;
  /** Its top edge. */
  y: number;
  /** Its width. */
  width: number;
  /** Its height. */
  height: number;
};

/** A polygon in the widget's CSS pixels: its corners in order round it, the last joined to the first, its sides crossing none of the others. */
export type Polygon = Point[];

/** A point in the widget's CSS pixels, from the top left corner of its document. */
export type Point = {
  /** Its distance from the left edge. */
  x: number;
  /** Its distance from the top edge. */
  y: number;
};

/** The size the widget wants: its proportions, or its height at a given width. */
export type Size = {
  /** The proportions, the width over the height. */
  ratio?: number;
  /** A width in CSS pixels, at which the widget wants the height beside it. */
  width?: number;
  /** The height in CSS pixels the widget wants at that width. */
  height?: number;
} & ({ ratio: unknown; width?: never; height?: never } | { width: unknown; height: unknown; ratio?: never });

/** A file's digest, as the listing of a module's device part names a file: sha256: and the SHA-256 of its bytes in 64 lowercase hexadecimal digits. */
export type FileDigest = string;

/** A message of the widget protocol from the host to the widget: connect on the widget's window, then over the port the requests init and call and the notifications mode, settings and view. A kind's scene, moves and state inside are JSON by the kind's own schema, which this one does not read. */
export type ToWidget = ConnectNotification | InitRequest | ModeNotification | SettingsNotification | ViewNotification | CallRequest;

/** The one message posted to the widget's window, not the port: at the load of the widget's own document, by its parent, with one port of a MessageChannel in its transfer list, over which every other message goes. */
export type ConnectNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "connect";
};

/** The first request over the port: what the widget shows and how. The widget answers it with ready once its first frame is drawn, or with an error: of the protocol version, of a scene, segment or state to go on from that the kind refuses, or of the kind's code failing before the first frame. */
export type InitRequest = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The request's ID. */
  id: RpcId;
  /** The method. */
  method: "init";
  /** The parameters. */
  params: InitParams;
};

/** What init carries: either a scene — a task's, a worked example's or an explanation's, all held to a task's rights — or a lesson's segment interactive, held to its own. */
export type InitParams = {
  /** The protocol version the host speaks to the widget: the bundle's own, as the bundle's file names it. */
  protocol: ProtocolVersion;
  /** The scene, by the kind's schema. */
  scene?: Json;
  /** A lesson's segment interactive: its scenes and the views of its walkthrough's steps. */
  segment?: Segment;
  /** The mode. */
  mode: Mode;
  /** The widget's seed. */
  seed: Seed;
  /** The interface language. */
  language: LanguageTag;
  /** The text language: the language of the module's texts the widget stands among — its scene's words, the statement and the lesson around it. The widget's own words, its parts' labels and any line it lays, are in it, and in the interface language where it is missing. A host sends it to a bundle of 1.5 or later alone. */
  text_language?: LanguageTag;
  /** The theme. */
  theme: Theme;
  /** Whether the learner asked for reduced motion: the widget then lays each change without its animation. */
  reduced_motion: boolean;
  /** Whether the learner makes moves on the widget: false where the host takes every touch over the widget itself — a lesson's step that waits on the learner's marks or on a pick beside the widget, a task whose sheet takes the touch —, and the widget then shows none of its own buttons of the learner's moves, its undo and reset among them, and takes no undo or reset of the learner's; on a scene outside a lesson, in the mode child, it may leave out their room too, and the options it says in words or numbers; true where missing. A host sends it to a bundle of 1.4 or later alone. */
  learner_moves?: boolean;
  /** To go on with an attempt or a segment: the state the widget last reported and its version, and in a segment the step's view it stands on. */
  resume?: Resume;
} & ({ scene: unknown; segment?: never } | { segment: unknown; scene?: never });

/** What the widget takes of a lesson's segment interactive: its scenes and the views of its walkthrough's steps, in order; no text of the lesson. */
export type Segment = {
  /** The segment's scenes by their names, local to the segment. */
  scenes: { [key: string]: Json };
  /** The view of each step of the walkthrough, in the walkthrough's order; view names a step by its place here, from 0. */
  steps: StepView[];
};

/** What a step of the walkthrough lays on the widget. */
export type StepView = {
  /** The scene, by its name in the segment. */
  scene: Name;
  /** The position: the moves, by the kind's schema, played from the scene in order. */
  moves: Json[];
  /** The moves of the step's fork's options that are moves, each by its option's place; an option that is a text has none. */
  fork?: ForkMove[];
  /** The author's moves, by the kind's schema, which the kind's drawing may show played in turn from the position — a greedy path the author warns of, say —: they change no state, and the learner plays from the position. */
  path?: Json[];
  /** What the widget shows of the solver's state graph, on a scene with a goal only: best_path, the best path from the current state; graph, the graph by layers, each state with its distance to the goal; distance, the current state's distance to the goal. */
  solver?: ("best_path" | "graph" | "distance")[];
  /** The parts highlighted, by their IDs. */
  parts?: PartId[];
  /** The parts the step does not lay, by their IDs: which of its parts a kind can hide, and what else goes with one, the kind says. A part hidden is none of the widget's parts while the view stands, and no other part moves for it. */
  hidden?: PartId[];
};

/** The move of an option of a fork of moves. */
export type ForkMove = {
  /** The option's place among the fork's options, from 0. */
  option: number;
  /** The move, by the kind's schema, played from the step's position. */
  move: Json;
};

/** A state to go on from. */
export type Resume = {
  /** The whole state, by the kind's schema. */
  state: Json;
  /** The state's version. */
  version: StateVersion;
  /** In a lesson's segment, the step's view the state stands on, as the last view laid it: its scene is the state's, reset lays the view again, and an undo reaches no further back. The widget refuses a segment's state resumed without it, and a scene's with it. */
  view?: ViewParams;
};

/** The mode changed: the grown-ups' PIN opened grown-up mode, or it was closed. */
export type ModeNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "mode";
  /** The parameters. */
  params: ModeParams;
};

/** The new mode. */
export type ModeParams = {
  /** The mode. */
  mode: Mode;
};

/** A setting of the interface changed, the text language, or whether the learner makes moves on the widget. */
export type SettingsNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "settings";
  /** The parameters. */
  params: SettingsParams;
};

/** The settings that changed, at least one; the others stay as they were. */
export type SettingsParams = {
  /** The interface language. */
  language?: LanguageTag;
  /** The text language now, as init's text_language says. */
  text_language?: LanguageTag;
  /** The theme. */
  theme?: Theme;
  /** Whether to reduce motion. */
  reduced_motion?: boolean;
  /** Whether the learner makes moves on the widget now, as init's learner_moves says. */
  learner_moves?: boolean;
};

/** In a lesson's segment interactive, the step whose view the widget shows now. */
export type ViewNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "view";
  /** The parameters. */
  params: ViewParams;
};

/** The step, and at a fork of moves the option the learner picked, whose move the widget plays from the step's position. */
export type ViewParams = {
  /** The step's place among the segment's steps, from 0. */
  step: number;
  /** The place of the option picked among the step's fork's options, from 0: one that has a move. */
  option?: number;
};

/** One call of a handle from the tutor's reply. The host sends a reply's calls in order and stops at the first that is not done. */
export type CallRequest = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The request's ID. */
  id: RpcId;
  /** The method. */
  method: "call";
  /** The parameters. */
  params: CallParams;
};

/** The handle called, its arguments, the state's version the reply answers and the reply's batch. */
export type CallParams = {
  /** The handle's name, the shell's or the kind's. */
  handle: Name;
  /** The arguments, by the handle's schema of arguments, which the shell checks; {} for a handle that takes none. */
  arguments: { [key: string]: Json };
  /** The state's version the tutor's reply answers. A call of class rewind or solve is stale once the state has left this version by anything but the calls of its own batch before it; a call of any class is stale where the widget never reached this version. */
  version: StateVersion;
  /** The reply's batch, a number the host gives each reply and never twice to one widget: the calls of one batch run in order on the version the one before left, and are one step of the widget's undo. A call of a batch that a later batch has closed is stale. */
  batch: number;
};

/** A message of the widget protocol from the widget to the host, over the port: the answers to init and call, an error, and the notifications state, parts, size and failed, each with the state's version. A kind's state and moves inside are JSON by the kind's own schema, which this one does not read. */
export type ToHost = ReadyResponse | DoneResponse | RefusedResponse | StaleResponse | RpcError | StateNotification | PartsNotification | SizeNotification | FailedNotification;

/** The answer to init, once the widget's first frame is drawn. */
export type ReadyResponse = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The ID of init. */
  id: RpcId;
  /** The widget, ready. */
  result: ReadyResult;
};

/** What the widget tells of itself and of its state as it starts. */
export type ReadyResult = {
  /** The widget's protocol version, the one its bundle's file names. */
  protocol: ProtocolVersion;
  /** The widget kind. */
  kind: Name;
  /** The version of the kind's scene schema. */
  kind_version: KindVersion;
  /** The state's version: 0, or the version init brought back. */
  version: StateVersion;
  /** The widget's parts. */
  parts: Part[];
  /** The size the widget wants. */
  size: Size;
};

/** The answer to a call that was done. */
export type DoneResponse = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The ID of the call. */
  id: RpcId;
  /** The call, done. */
  result: DoneResult;
};

/** A call done, the state's version it left, and what it gives back, if anything. */
export type DoneResult = {
  /** The outcome. */
  outcome: "done";
  /** The state's version after the call: the version before it, raised by one for each change the call made, each sent as a state of its own before this answer. */
  version: StateVersion;
  /** What the handle gives back, if anything: JSON, as the handle's description for the model says; the host keeps it in its log of calls, and nothing of it goes back to the model. */
  value?: Json;
};

/** The answer to a call that was refused: nothing of it stays, and no state or parts of it are sent. */
export type RefusedResponse = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The ID of the call. */
  id: RpcId;
  /** The call, refused. */
  result: RefusedResult;
};

/** A call refused, with its reason. */
export type RefusedResult = {
  /** The outcome. */
  outcome: "refused";
  /** The state's version, the same as before the call. */
  version: StateVersion;
  /** Why: the shell's codes — no-handle, the kind has no such handle; bad-arguments, the arguments fail its schema or name a part the widget has not; not-allowed, its class is not allowed in this mode where the widget runs, a task or a lesson's segment; changed-state, a show handle changed the state; not-in-history, a rewind handle reached no state of the history; no-goal, a solve handle asked the solver on a scene with no goal; no-graph, the solver has no graph that holds the state now — or the kind's own, as why its rules refused a move. */
  reason: Code;
};

/** The answer to a call the widget did not run, since the state moved on: a call of class rewind or solve made for a version the state has left by anything but the calls of its own batch before it, a call of a batch that a later batch has closed, or a call made for a version the widget never reached. */
export type StaleResponse = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The ID of the call. */
  id: RpcId;
  /** The call, stale. */
  result: StaleResult;
};

/** A call not done, since the state moved on. */
export type StaleResult = {
  /** The outcome. */
  outcome: "stale";
  /** The state's version now. */
  version: StateVersion;
};

/** The state changed: the widget sends its whole state at the new version, one more than the last, with the event of the change, then its parts. */
export type StateNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "state";
  /** The parameters. */
  params: StateParams;
};

/** The new version, the whole state, and the event of the change that made it. */
export type StateParams = {
  /** The state's new version. */
  version: StateVersion;
  /** The whole state, by the kind's schema: enough to go on from, as init may bring it back. */
  state: Json;
  /** The change's event, one for each version: the learner's or the tutor's move, undo or reset, or the walkthrough's view laid; no time by a clock, no free text, no strokes. */
  event: MoveEvent | RewindEvent | ViewEvent;
};

/** A move on the widget, the learner's or a call's of the tutor. */
export type MoveEvent = {
  /** Whose it is. */
  by: "learner" | "tutor";
  /** The move, by the kind's schema. */
  move: Json;
};

/** An undo or a reset, the learner's or a call's of the tutor. */
export type RewindEvent = {
  /** Whose it is. */
  by: "learner" | "tutor";
  /** Which. */
  rewind: "undo" | "reset";
};

/** A step's view of a lesson's walkthrough laid, with the fork's option it played. */
export type ViewEvent = {
  /** Whose it is: the walkthrough's. */
  by: "walkthrough";
  /** The step's place among the segment's steps. */
  step: number;
  /** The place of the fork's option played, if one was. */
  option?: number;
};

/** The widget's parts: after each state, and again once its layout settles after the camera turns or the widget is resized; or that the parts are moving, so the host hides its marks over them. */
export type PartsNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "parts";
  /** The parameters. */
  params: PartsParams;
};

/** The state's version, and either the parts or that they are moving. */
export type PartsParams = {
  /** The state's version. */
  version: StateVersion;
  /** Each part, with its box where it has settled. */
  parts?: Part[];
  /** The parts are moving. */
  moving?: true;
} & ({ parts: unknown; moving?: never } | { moving: unknown; parts?: never });

/** The widget wants another size. */
export type SizeNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "size";
  /** The parameters. */
  params: SizeParams;
};

/** The state's version and the size the widget wants. */
export type SizeParams = {
  /** The state's version. */
  version: StateVersion;
  /** The size. */
  size: Size;
};

/** The widget cannot go on: the host shows its panel as failed and closes the port. */
export type FailedNotification = {
  /** The version of JSON-RPC. */
  jsonrpc: Jsonrpc;
  /** The method. */
  method: "failed";
  /** The parameters. */
  params: FailedParams;
};

/** The state's version and the error. */
export type FailedParams = {
  /** The state's version. */
  version: StateVersion;
  /** The error's code: the shell's kind-error, where the kind's rules, drawing or a handle threw, or a handle answered what the protocol cannot carry; or a widget's own. */
  code: Code;
  /** What went wrong, in a sentence for the author of the kind; never shown to a learner. */
  message?: string;
};
