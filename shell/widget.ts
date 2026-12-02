// What a widget kind gives the shell, and what the shell gives the kind's drawing. A kind is
// written against these and never touches the port: the shell reads the messages, keeps the
// state, its version and its history, plays the learner's moves by the kind's rules, and tells
// the host. No type of the DOM stands here: the drawing holds its own document.
import type { Json, Kind } from "../cores/kind.js";
import type { Box, Mode, Size, Theme } from "../protocol/messages.js";

/** The interface's settings, as init gives them and the notification settings changes them. */
export interface Settings {
  readonly language: string;
  readonly theme: Theme;
  /** The widget lays each change without its animation. */
  readonly reducedMotion: boolean;
}

/** A part as the drawing lays it: the shell adds the version at which it last changed. */
export interface DrawnPart {
  /** Its ID, which the kind derives from the scene and the state alone. */
  readonly id: string;
  /** Its name for a screen reader, in the interface language. */
  readonly label: string;
  /** Where it is drawn now, in the widget's CSS pixels. */
  readonly box: Box;
  /**
   * What it shows of the state, as text: the shell takes the part for changed at a version where
   * this differs from what it was at the version before. The camera and the layout change only
   * its box.
   */
  readonly look: string;
}

/** The scene and the state the drawing lays, at the state's version. */
export interface View<Scene, State extends Json> {
  readonly scene: Scene;
  readonly state: State;
  readonly version: number;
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
  start(view: View<Scene, State>, settings: Settings): void | Promise<void>;
  /** Lays a new state, the version grown already, while the drawing may still animate it. */
  show(view: View<Scene, State>, change: Change<Move>): void;
  /** Lays the settings anew. */
  settings(settings: Settings): void;
  /** Each part where it is drawn now, or undefined while the parts move. */
  parts(): readonly DrawnPart[] | undefined;
  /** The size the widget wants. */
  size(): Size;
}

/** A widget kind as the shell takes it. */
export interface WidgetKind<Scene, State extends Json, Move extends Json> {
  /** The kind's name, in snake_case. */
  readonly name: string;
  /** The version of the kind's scene schema, MAJOR.MINOR. */
  readonly version: string;
  /** The kind's rules, its solver's interface. */
  readonly rules: Kind<Scene, State, Move>;
  /** Makes the kind's drawing, which tells the shell of the learner's acts by the surface. */
  drawing(surface: Surface<Move>): Drawing<Scene, State, Move>;
}

/** The mode the widget stands in, as init gives it and the notification mode changes it. */
export type { Mode };
