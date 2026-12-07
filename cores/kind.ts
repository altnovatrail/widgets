// The interface every widget kind gives the cores of solvers: its scene read by its schema, its
// rules, its goal and its limits of states and of work. A kind's state and moves are JSON, as the
// widget reports them; its scene may be any form the kind reads its JSON into.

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
  /**
   * The most work a scene's whole state graph may take, the same at a build and on a device: each
   * state counts every move the kind lists from it, each move the length of the state's canonical
   * key, what implied adds to it, and moveWork of cores/search.ts more — a move reads the state and
   * writes the one it leads to, keyed again, and trying it costs something whatever the state. It
   * bounds the time of a graph whose states carry many marks or places or have many moves to try,
   * which a count of states does not.
   */
  readonly workLimit: number;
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
  /**
   * At least how many moves `moves` lists from the state, counted without listing them, so that a
   * state whose moves alone pass the limit of work stops the search before they are made: a kind
   * one of whose states may have tens of thousands of moves gives it. It is a whole number and never
   * more than moves lists: the search throws on a count that is no whole number, and on one above
   * the list where the count alone keeps within the limit, while a count above the list that passes
   * it would stop a scene the list does not. A kind that leaves it out, or gives 0, has its moves
   * counted once listed, and the work and the limit are the same either way.
   */
  leastMoves?(scene: Scene, state: State): number;
  /**
   * What a move from the state reads and writes that its canonical key leaves out, in characters as
   * the key would write it: a place the state keeps by leaving it out, which every move still
   * works on. A kind that leaves it out, or gives 0, keeps nothing so.
   */
  implied?(scene: Scene, state: State): number;
  /**
   * The state the scene's graph holds in place of a state: the same but for a showing made a move —
   * a member no goal reads and no move listed here writes, as a count shown from an end —, set back
   * as the scene starts it, so that the solver answers at a state that holds such a showing as at
   * the one without. It gives the state itself where it holds none; a kind with no such move
   * leaves it out.
   */
  graphState?(scene: Scene, state: State): State;
  hasGoal(scene: Scene): boolean;
  /** Whether the state meets the scene's goal; never true for a scene with no goal. */
  meets(scene: Scene, state: State): boolean;
  /**
   * What the scene's goal asks of its state graph, the key its proof gives; a kind that leaves it
   * out asks the fewest moves, and a scene with no goal asks nothing.
   */
  asks?(scene: Scene): Ask<State>;
}

/**
 * The key a scene's goal asks, over every state the scene reaches:
 * - fewest — the fewest moves to a state that meets the goal;
 * - count — how many states meet it, two of them one where images makes one of the other; images
 *   gives every state the scene's symmetries make of a state, its whole orbit, so that being one
 *   holds both ways;
 * - paths — how many ways of the fewest moves lead to a state that meets it, two moves to one state
 *   two ways; where every move leads one layer on, as moves right and down do, that is every way;
 * - max, min — the greatest or least measure of a state that meets it, a safe integer, since the
 *   rules are exact;
 * - measures — whole numbers measured on a state that meets it, as the sides of a rectangle, the
 *   same on every such state: a key that is no one number, read off the first such state in the
 *   graph's order. A kind refuses, as it reads it, a scene whose states that meet the goal measure
 *   apart, and the search throws on one as a fault of the kind;
 * - parts — which of the scene's parts meet the goal, by their IDs, none where none does, read off
 *   the scene with no search, and the witness that shows it, of the kind's own form: a kind whose
 *   answer is no number gives them, and its states meet the goal where they hold that answer, or,
 *   where a move works the answer out, where they hold its working and no other answer, as a
 *   clock turned by the hours asked. The proof's key gives each ID once, sorted by UTF-16 code
 *   units, whatever order the kind gives;
 * - value — a whole number read off the scene with no search of its graph, as the number a row's
 *   rule puts at its "?", how many of a thing the row holds once its rule fills it, what a box of
 *   a number machine adds, its sign the operation's, or how many figures a drawing holds, which
 *   its kind counts on a graph of its own, and the witness that shows it, of the kind's own form;
 *   its states meet the goal where they hold that answer. The kind's schema bounds it under
 *   $defs/key, from 0 where no goal of the kind asks a sign;
 * - values — whole numbers read off the scene so, at least one, in the order the goal gives them,
 *   as the hour and the minutes of the time a clock shows, and the witness that shows them, of the
 *   kind's own form: an answer that is no one number and that no state need hold. The kind's
 *   schema bounds each under $defs/key;
 * - untold — the scene's clues leave the answer open, as "It cannot be told": two of their
 *   solutions answer apart, read off the scene with no search, and the witness that shows it, of
 *   the kind's own form; its states meet the goal where they hold that answer;
 * - game — the fewest moves to the goal against every answer of an adversary, the value of the
 *   game the kind lays on the core of games from the scene's start, with its line, or
 *   "unreachable" with the game's layers: the kind hands the core's proof over as it is, its end a
 *   state of the kind, and its states meet the goal where they hold what it wants.
 * Where no state meets the goal, the key is "unreachable", whatever the goal asks but parts, value,
 * values, untold and game, whose key is read off the scene or its game whatever states the moves
 * reach.
 */
export type Ask<State> =
  | { readonly key: "fewest" }
  | { readonly key: "count"; images?(state: State): readonly State[] }
  | { readonly key: "paths" }
  | { readonly key: "max" | "min"; measure(state: State): number }
  | { readonly key: "measures"; measures(state: State): readonly number[] }
  | {
      readonly key: "parts";
      readonly parts: readonly string[];
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly key: "value";
      readonly value: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly key: "values";
      readonly values: readonly number[];
      readonly witness: { readonly [member: string]: Json };
    }
  | { readonly key: "untold"; readonly witness: { readonly [member: string]: Json } }
  | { readonly key: "game"; readonly game: GameKey<State> };

/**
 * The key of a game from the scene's start, as the core of games proves it: the fewest moves
 * against every answer, with the unluckiest line and the state it ends in; "unreachable", with the
 * count of the game's states in each of its layers; or a game past the core's limits.
 */
export type GameKey<State> =
  | {
      readonly key: number;
      readonly line: readonly GameStep[];
      readonly end: State;
    }
  | { readonly key: "unreachable"; readonly layers: readonly number[] }
  | { readonly undecided: "limit" };

/**
 * Why a scene gives no proof: limit, its state graph passes the kind's limit of states or of
 * work, or a count of ways passes the safe integers, beyond what the solver takes either way;
 * invalid, the kind refuses it; no-goal, it has no goal to prove.
 */
export type Undecided =
  | { readonly undecided: "limit" }
  | { readonly undecided: "invalid"; readonly errors: readonly SceneError[] }
  | { readonly undecided: "no-goal" };

/** A step of a game's line: the child's move and the adversary's answer to it, as the kind names it. */
export interface GameStep {
  readonly move: Json;
  readonly answer: Json;
}

/**
 * A proof as JSON, as the scene vectors and a module's build take it. The key is a whole number,
 * or "unreachable", whose witness is the whole state graph — of a game against an adversary, the
 * game's graph —, given by the count of states in each of its layers, or "untold", where the
 * scene's clues leave the answer open, with the kind's own witness and no ends. A number with no
 * member asks and a path its witness is the fewest moves to the goal; asks names any other key and its witness: count, a path to each state counted — one of
 * each class where the scene gives symmetries — in the graph's order; paths, the first of the
 * ways counted; max or min, the path to the first state of that measure; measures, the path to the
 * first state that meets the goal, whose measures the key is; parts, the sorted IDs of the parts
 * that meet the goal, value, a whole number read off the scene, and values, whole numbers read off
 * it in the goal's order, each with the kind's own witness and no ends. A number whose witness is
 * a line is the fewest moves against every answer of an adversary, by the core of games: the
 * child's move and the adversary's answer at each step of the unluckiest line. The ends are the
 * states the witness ends in, each meeting the goal. The member witness names its form.
 */
export type ProofJson =
  | {
      readonly key: number;
      readonly witness: { readonly path: readonly Json[] };
      readonly ends: readonly Json[];
    }
  | {
      readonly key: number;
      readonly witness: { readonly line: readonly GameStep[] };
      readonly ends: readonly Json[];
    }
  | {
      readonly key: number;
      readonly asks: "count";
      readonly witness: { readonly paths: readonly (readonly Json[])[] };
      readonly ends: readonly Json[];
    }
  | {
      readonly key: number;
      readonly asks: "paths" | "max" | "min";
      readonly witness: { readonly path: readonly Json[] };
      readonly ends: readonly Json[];
    }
  | {
      readonly key: readonly number[];
      readonly asks: "measures";
      readonly witness: { readonly path: readonly Json[] };
      readonly ends: readonly Json[];
    }
  | {
      readonly key: readonly string[];
      readonly asks: "parts";
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly key: number;
      readonly asks: "value";
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly key: readonly number[];
      readonly asks: "values";
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly key: "unreachable";
      readonly witness: { readonly layers: readonly number[] };
      readonly ends: readonly [];
    }
  | { readonly key: "untold"; readonly witness: { readonly [member: string]: Json } }
  | Undecided;
