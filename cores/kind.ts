// The interface every widget kind gives the cores of solvers: its scene read by its schema, its
// rules, its goal and its limit of states. A kind's state and moves are JSON, as the widget reports
// them; its scene may be any form the kind reads its JSON into.

/** A JSON value. A number in a state or a move is a safe integer: the rules are exact. */
export type Json =
  | null
  | boolean
  | number
  | string
  | readonly Json[]
  | { readonly [name: string]: Json };

/** One reason a scene does not match the kind's schema. */
export interface SceneError {
  /** Where in the scene's JSON, as a JSON Pointer: "" for the whole scene. */
  readonly path: string;
  readonly message: string;
}

/** A scene read by the kind's schema, or every error it names. */
export type Read<Scene> =
  | { readonly ok: true; readonly scene: Scene }
  | { readonly ok: false; readonly errors: readonly SceneError[] };

/** Where a move is played: the state's version and the widget's seed, a u64 in decimal digits. */
export interface At {
  readonly version: number;
  readonly seed: string;
}

/** The state a move leads to, or the rules' refusal with the kind's short code of its reason. */
export type Played<State> =
  | { readonly ok: true; readonly state: State }
  | { readonly ok: false; readonly reason: string };

export interface Kind<Scene, State extends Json, Move extends Json> {
  /** The most states a scene's whole state graph may hold, the same at a build and on a device. */
  readonly limit: number;
  read(input: unknown): Read<Scene>;
  /** The state of the scene as given, at version 0. */
  start(scene: Scene): State;
  /**
   * A move by the kind's rules. A kind whose moves draw nothing at random reads nothing of at: the
   * solver cannot know the version a widget reaches a state at. A move that changes nothing may
   * give back the very state it was given; a state is never changed in place once made.
   */
  play(scene: Scene, state: State, move: Move, at: At): Played<State>;
  /**
   * Every move the solver tries from the state, in a fixed order, which the order of a proof's
   * path follows. A move listed here that play refuses is skipped.
   */
  moves(scene: Scene, state: State): readonly Move[];
  hasGoal(scene: Scene): boolean;
  /** Whether the state meets the scene's goal; never true for a scene with no goal. */
  meets(scene: Scene, state: State): boolean;
}

/** Why a scene gives no proof. */
export type Undecided =
  | { readonly undecided: "limit" }
  | { readonly undecided: "invalid"; readonly errors: readonly SceneError[] }
  | { readonly undecided: "no-goal" };

/**
 * A proof as JSON, as the scene vectors and a module's build take it. The key is the fewest moves
 * to the goal, or "unreachable", whose witness is the whole state graph, given by the count of
 * states in each of its layers. The member witness names its form, so that a core whose witness is
 * no path adds its own.
 */
export type ProofJson =
  | {
      readonly key: number;
      readonly witness: { readonly path: readonly Json[] };
      readonly ends: readonly Json[];
    }
  | {
      readonly key: "unreachable";
      readonly witness: { readonly layers: readonly number[] };
      readonly ends: readonly [];
    }
  | Undecided;
