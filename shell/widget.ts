// What a widget kind gives the shell, and what the shell gives the kind's drawing. A kind is
// written against these and never touches the port: the shell reads the messages, keeps the
// state, its version and its history, plays the learner's moves by the kind's rules, and tells
// the host. No type of the DOM stands here: the drawing holds its own document.
import type { Ask, Json, Kind } from "../cores/kind.js";
import type { Box, Mode, Polygon, Size, Theme } from "./messages.js";

/** The interface's settings, as init gives them and the notification settings changes them. */
export interface Settings {
  /**
   * The language of the drawing's own words, its parts' labels and its lines: the text language,
   * that of the module's texts around the widget, and the interface language where the host gives
   * none.
   */
  readonly language: string;
  readonly theme: Theme;
  /** The widget lays each change without its animation. */
  readonly reducedMotion: boolean;
  /**
   * Whether the learner makes moves on the widget: false where the host takes every touch over it.
   * A drawing then shows none of its own buttons of undo and reset, keeping their room so that no
   * part moves, and the shell takes no undo or reset of the learner's.
   */
  readonly learnerMoves: boolean;
}

/** A part as the drawing lays it: the shell adds the version at which it last changed. */
export interface DrawnPart {
  /** Its ID, which the kind derives from the scene and the state alone. */
  readonly id: string;
  /** Its name for a screen reader, in the language of the settings. */
  readonly label: string;
  /** Where it is drawn now, in the widget's CSS pixels. */
  readonly box: Box;
  /**
   * Its faces in sight, where the kind draws it in depth and its box overlaps its neighbours', or
   * its shape, where it is a piece of a figure that is no rectangle: polygons within the box, each
   * of an area above 0 and overlapping none of the others, as the protocol asks. The host then reads
   * a mark against them, not the box; the shell sends them as they are and checks nothing of them.
   */
  readonly outline?: readonly Polygon[];
  /**
   * What it shows of the state, as text: the shell takes the part for changed at a version where
   * this differs from what it was at the version before. The camera and the layout change only
   * its box.
   */
  readonly look: string;
}

/** The scene and the state the drawing lays, at the state's version. */
export interface View<Scene, State extends Json, Move extends Json = Json> {
  readonly scene: Scene;
  readonly state: State;
  readonly version: number;
  /**
   * For a kind whose drawing writes the moves made, `trail` of `WidgetKind`: how the learner and
   * the tutor came to the state. Missing for any other.
   */
  readonly trail?: Trail<State, Move>;
  /**
   * On a scene outside a lesson, the parts not laid, by their IDs, while the host takes every touch
   * in a child's mode: the options the kind says a task's own buttons say already. Missing where there are none; in a
   * lesson the step's view names what it hides.
   */
  readonly hidden?: readonly string[];
  /**
   * True on a scene outside a lesson in a child's mode while the host takes every touch: the
   * learner makes no move there, so the drawing lays no button that makes one and keeps no room for
   * it. In a lesson and in grown-up mode such buttons are only unseen, their room kept.
   */
  readonly hosted?: true;
  /** In a lesson's segment, the step's view shown and what depends on where the learner is. */
  readonly lesson?: Lesson<State, Move>;
}

/** A move and the state it leads to. */
export interface Stage<State extends Json, Move extends Json> {
  readonly move: Move;
  readonly state: State;
}

/**
 * The moves that led to the state now, an undo taking its own back: from the scene's own state, a
 * step's moves and its fork's option first, or, in a widget resumed, from the state it was resumed
 * at, as the moves before it are not kept.
 */
export interface Trail<State extends Json, Move extends Json> {
  readonly from: State;
  readonly moves: readonly Stage<State, Move>[];
}

/**
 * What a move does to the distance to the goal: brings it closer, leaves it as far, takes it
 * farther, or leads where the goal cannot be reached.
 */
export type Outcome = "closer" | "same" | "farther" | "unreachable";

/** A move from a state with where it leads, its distance to the goal, and the move's outcome. */
export interface Next<State extends Json, Move extends Json> extends Stage<State, Move> {
  /** The fewest moves from the state it leads to to the goal; null where none can be reached. */
  readonly distance: number | null;
  readonly outcome: Outcome;
}

/** A state of a scene's state graph with its distance to the goal, null where it cannot be reached. */
export interface Placed<State extends Json> {
  readonly state: State;
  readonly distance: number | null;
}

/** What a step's view asks the drawing to show of the solver, on a scene with a goal. */
export type Showing = "best_path" | "graph" | "distance";

/** What the solver computes at the current state, on a scene with a goal, from its whole state graph. */
export interface Answers<State extends Json, Move extends Json> {
  /**
   * What the scene's key asks, which the distances serve: on a count they lead to the nearest
   * state counted, on a maximum or a minimum to a state of the extreme measure.
   */
  readonly asks: Ask<State>["key"];
  /**
   * The fewest moves from the current state to the goal — on a maximum or a minimum, to its
   * extreme measure —; null where none can be reached.
   */
  readonly distance: number | null;
  /**
   * The fewest moves from the current state to any state that meets the goal, whatever its
   * measure; null where none can be reached. It differs from the distance only on a maximum or a
   * minimum, where the goal can be met short of its extreme.
   */
  readonly nearest: number | null;
  /** Every move the rules take from the current state, in the kind's order, with its outcome. */
  readonly next: readonly Next<State, Move>[];
  /** The best path from the current state to the goal: none at the goal or where it cannot be reached. */
  readonly best: readonly Stage<State, Move>[];
  /** The whole state graph by layers of moves from the scene, the scene's own state alone first. */
  readonly layers: readonly (readonly Placed<State>[])[];
}

/**
 * What the solver computes at the current state of a step's scene with a goal. The drawing shows
 * of it what the view's showings name, and may mark a move of the learner's whose outcome is no
 * closer.
 */
export interface Solver<State extends Json, Move extends Json> extends Answers<State, Move> {
  readonly shows: readonly Showing[];
}

/**
 * The solver's answers at the current state for a handle of class solve, or why there are none:
 * no-goal, the scene has no goal; no-graph, the scene's graph passes one of the kind's limits or
 * does not hold the state, as a state resumed may lie outside it; call-over, the hand is asked after
 * its call.
 */
export type Solved<State extends Json, Move extends Json> =
  | { readonly ok: true; readonly answers: Answers<State, Move> }
  | { readonly ok: false; readonly reason: "no-goal" | "no-graph" | "call-over" };

/** A move of an option of the step's fork, from the step's position. */
export interface ForkStage<State extends Json, Move extends Json> extends Stage<State, Move> {
  /** The option's place among the fork's options. */
  readonly option: number;
  /** On a scene with a goal, what the option's move does to the distance from the position. */
  readonly outcome?: Outcome;
}

/** A step's view of a lesson's walkthrough as the drawing shows it, at the current state. */
export interface Lesson<State extends Json, Move extends Json> {
  /** The step's place among the segment's steps. */
  readonly step: number;
  /** The scene's name in the segment. */
  readonly scene: string;
  /** The fork's option the view played, if one was. */
  readonly option?: number;
  /** The step's position: its moves played from the scene. */
  readonly position: State;
  /** The author's moves, each with the state it leads to, played in turn from the position. */
  readonly path: readonly Stage<State, Move>[];
  /** The moves of the fork's options that are moves, each from the position. */
  readonly fork: readonly ForkStage<State, Move>[];
  /** The parts the view highlights, whenever the state is the one the view laid; none at another. */
  readonly parts: readonly string[];
  /**
   * The parts the view hides, by their IDs, at whatever state while it stands; none where it hides
   * none. Which of them the kind can hide, and what goes with one, the kind says, and it lays a
   * part it cannot hide. A part hidden is none of the drawing's parts, and no part shown moves for
   * it: each lies where it would with nothing hidden, the drawing asking a smaller size only by the
   * room left empty at its bottom.
   */
  readonly hidden: readonly string[];
  /**
   * On a scene with a goal, what the solver computes at the current state; none on a scene with
   * no goal, or at a state the scene's graph does not hold, as one resumed may be.
   */
  readonly solver?: Solver<State, Move>;
}

/** What the drawing lays, and how: a new state is drawn as it changed, or at once. */
export interface Change<Move extends Json> {
  /** The learner's move that led to the state; none for an undo, a reset or a state laid anew. */
  readonly move?: Move;
  /** Whether to animate it: never with reduced motion. */
  readonly animate: boolean;
}

/** A learner's move as the shell took it, or the rules' refusal with the kind's short code. */
export type Taken = { readonly ok: true; readonly version: number } | Refused;
export type Refused = { readonly ok: false; readonly reason: string };

/** What the shell gives the drawing: the learner's acts, and what the drawing tells of itself. */
export interface Surface<Move extends Json> {
  /** The learner made a move: the shell plays it by the kind's rules and draws where it leads. */
  play(move: Move): Taken;
  /** The learner undid the last change: false where there is none. */
  undo(): boolean;
  /** The learner laid the scene again: false where the state is the scene's already. */
  reset(): boolean;
  /** The parts have stopped moving — an animation ended, the camera turned, the layout settled. */
  settled(): void;
  /** The drawing wants another size. */
  resized(): void;
}

/** The drawing of a kind: what the learner sees and touches. */
export interface Drawing<Scene, State extends Json, Move extends Json> {
  /** Lays the first frame; the shell answers init once it is drawn. */
  start(view: View<Scene, State, Move>, settings: Settings): void | Promise<void>;
  /**
   * Lays a new state, the version grown already, while the drawing may still animate it; or, the
   * state and its version as they were, a lesson's step whose view lays the state shown already,
   * where it may hide or show parts: the shell then asks the parts again, and the drawing tells
   * of a new size by `resized`.
   */
  show(view: View<Scene, State, Move>, change: Change<Move>): void;
  /** Lays the settings anew. */
  settings(settings: Settings): void;
  /** Each part where it is drawn now, or undefined while the parts move. */
  parts(): readonly DrawnPart[] | undefined;
  /** The size the widget wants. */
  size(): Size;
  /**
   * Lays the tutor's highlights: exactly the parts named, none where the list is empty. The shell
   * keeps them, and drops a part's highlight once the part has changed since the version the call
   * stood on.
   */
  highlight(parts: readonly string[]): void;
  /** Takes away every showing the kind's handles laid; the highlights go by highlight. */
  clear(): void;
  /** Frames the parts named, or the whole widget where none are: for a kind whose camera turns. */
  camera?(parts: readonly string[]): void;
}

/**
 * A handle's class of rights: show leaves the state and asks nothing of the solver; rewind brings
 * the state back to one of its history; solve is every other.
 */
export type HandleClass = "show" | "rewind" | "solve";

/** A handle as its file lists it, in the form of a tool of the Model Context Protocol. */
export interface HandleSpec {
  /** Its name, in snake_case, none given twice among a widget's handles. */
  readonly name: string;
  /** What it does, in English, for the model. */
  readonly description: string;
  /** The JSON Schema of its arguments: an object, closed, that carries no free text. */
  readonly inputSchema: { readonly [keyword: string]: Json };
  readonly class: HandleClass;
}

/** A call's arguments, which the shell has held to the handle's schema before it runs. */
export type Arguments = { readonly [name: string]: Json };

/** What a handle gives back: done, with a value where it has one, or refused with its code. */
export type Answer = { readonly ok: true; readonly value?: Json } | Refused;

/**
 * What a handle acts with while its call runs, and only then: a change it makes is the tutor's,
 * taken back whole where the call is refused, and the changes of the calls of one batch by one
 * undo of the learner after it. A refusal puts back what the shell holds — the state, its
 * history, the highlights —, never the kind's own showings: a handle lays them, or clears, only
 * on its way to done.
 */
export interface Hand<Scene, State extends Json, Move extends Json, D> {
  readonly scene: Scene;
  /** The state now: after the changes of the call and of its batch so far. */
  readonly state: State;
  /** For a kind whose drawing writes the moves made, how the state was come to, as its view has it. */
  readonly trail?: Trail<State, Move> | undefined;
  readonly version: number;
  /**
   * The version the call stands on: the version now, its own changes and its batch's counted, or
   * for a show call made for an older version, that one. A highlight made now holds while its
   * part changed at most then.
   */
  readonly made: number;
  /** The IDs of the widget's parts, as it last laid them. */
  readonly parts: readonly string[];
  /** The kind's drawing, for the kind's own showings. */
  readonly drawing: D;
  /** Plays a move by the kind's rules, as the tutor's. */
  play(move: Move): Taken;
  /** Brings back the state before the last change: false where there is none. */
  undo(): boolean;
  /** Lays the scene's own state again: false where the state is that already. */
  reset(): boolean;
  /** Highlights the parts named: false, and none of them, where a part is none the widget has. */
  highlight(parts: readonly string[]): boolean;
  /** Takes away the highlights and the kind's showings. */
  clear(): void;
  /**
   * What the solver computes at the state now, from the whole state graph of the scene, built once
   * for the widget's life. Only a handle of class solve may ask: any other that does throws, and
   * fails the widget, since what a show or rewind handle lays the learner may see where the
   * solver must stay hidden.
   */
  solver(): Solved<State, Move>;
}

/** A handle with its code: what it does when a call names it. */
export interface Handle<Scene, State extends Json, Move extends Json, D> extends HandleSpec {
  run(args: Arguments, hand: Hand<Scene, State, Move, D>): Answer;
}

/** A widget kind as the shell takes it. */
export interface WidgetKind<
  Scene,
  State extends Json,
  Move extends Json,
  D extends Drawing<Scene, State, Move> = Drawing<Scene, State, Move>,
> {
  /** The kind's name, in snake_case. */
  readonly name: string;
  /** The version of the kind's scene schema, MAJOR.MINOR. */
  readonly version: string;
  /** The kind's rules, its solver's interface. */
  readonly rules: Kind<Scene, State, Move>;
  /** Makes the kind's drawing, which tells the shell of the learner's acts by the surface. */
  drawing(surface: Surface<Move>): D;
  /** Whether its drawing has a camera: the shell then gives it the handle camera. */
  readonly camera?: boolean;
  /**
   * Whether its drawing writes the moves that led to the state, as a log does: the shell then gives
   * them with each view, and takes a way that came back to the state it left for a change, which
   * undo and reset take back.
   */
  readonly trail?: boolean;
  /**
   * The parts of a scene that offer its options in words or numbers: on a task whose touches the
   * host takes, its own buttons say them, so the drawing lays none of them, as a step's hidden
   * parts. An option that is a picture is none of these. Missing for a kind whose options are all
   * pictures.
   */
  offered?(scene: Scene): readonly string[];
  /** The kind's own handles, beside the shell's; a show handle comes from a module show.ts. */
  readonly handles?: readonly Handle<Scene, State, Move, D>[];
}

/** The mode the widget stands in, as init gives it and the notification mode changes it. */
export type { Mode };
