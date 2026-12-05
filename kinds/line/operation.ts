// What an operation or a goal of the kind line gives the kind, so that a new one enters by the
// registry alone: its parts of the kind's schema, the reading of its parameters, its rules or its
// test of a state, and the counters it adds — the numbers of a state the widget shows and a goal
// names. The kind reads the line, dispatches a move to the operation it names, and lists the moves
// of the scene's operations in the registry's order.
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import type { Line, State } from "./line.js";

/**
 * A part of the kind's JSON Schema, written by the conventions of the module format's schemas:
 * an object closed by unevaluatedProperties, a description for each member.
 */
export type Schema = { readonly [keyword: string]: Json };

/** A number of a state, a safe integer, by the line and an operation's parameters. */
export interface Counter<Options = unknown> {
  /** What the number counts, for the schema. */
  readonly description: string;
  value(line: Line, options: Options, state: State): number;
  /**
   * Whether the scene has the counter, by its line and the operation's parameters; every scene of
   * the operation where left out. A goal that names a counter the scene lacks is refused.
   */
  has?(line: Line, options: Options): boolean;
  /** Whether the widget shows it only where the scene's goal names it. */
  readonly named?: boolean;
}

/** The counters an operation adds to a scene, by its line and parameters, with their names. */
export function countersOf<Options>(
  op: { readonly counters?: Readonly<Record<string, Counter<Options>>> | undefined },
  line: Line,
  options: Options,
): [string, Counter<Options>][] {
  return Object.entries(op.counters ?? {}).filter(([, c]) => c.has?.(line, options) ?? true);
}

/** A counter bound to a scene: the number of a state. */
export type Count = (state: State) => number;

export interface Operation<Options = unknown> {
  /** The operation's name: its member in a scene's "operations" and in a move. */
  readonly name: string;
  readonly schema: {
    /** The operation's parameters in a scene, under "operations". */
    readonly options: Schema;
    /** What a move of the operation holds, under the operation's name. */
    readonly move: Schema;
    /** The member of the state the operation keeps besides the posts, if it keeps one. */
    readonly state?: { readonly member: string; readonly schema: Schema };
  };
  /** The parameters, read by the line; undefined where they cannot be read, with their errors added. */
  read(value: unknown, line: Line, path: string, errors: SceneError[]): Options | undefined;
  /** The value of the operation's own member of the state at the scene's start. */
  start?(line: Line, options: Options): Json;
  /** A move, given what it holds under the operation's name, or the rules' short reason to refuse it. */
  play(line: Line, options: Options, state: State, move: Json): Played<State>;
  /** What every move of the operation to try from the state holds, in a fixed order. */
  moves(line: Line, options: Options, state: State): readonly Json[];
  /** The counters the operation adds, by their names. */
  readonly counters?: Readonly<Record<string, Counter<Options>>>;
}

export interface Goal<Options = unknown> {
  /** The goal's name: its member in a scene's "goal". */
  readonly name: string;
  /** The goal's parameters in a scene; a counter is named by a $ref to #/$defs/counter. */
  readonly schema: Schema;
  /**
   * The parameters, or undefined with their errors added, by the line and the counters the scene
   * has: the line's own, and each of the scene's operations' that the kind has, by its name, the
   * count undefined where the operation's parameters do not read, or, where the scene's operations
   * are no map, for every operation of the kind, the scene refused either way.
   */
  read(
    value: unknown,
    line: Line,
    path: string,
    errors: SceneError[],
    counters: ReadonlyMap<string, Count | undefined>,
  ): Options | undefined;
  meets(line: Line, options: Options, state: State): boolean;
  /** What the goal asks of the scene's state graph where it is not the fewest moves. */
  asks?(line: Line, options: Options): Ask<State>;
}

/** The operations and goals of the kind, and the version of its schema they make. */
export interface Registry {
  /**
   * The version of the kind's schema, "major.minor": a new operation, goal or counter is the next
   * minor version, and a change of one a scene, a move or a state already uses the next major one.
   */
  readonly version: string;
  /** In the order a state's moves are listed in, and a proof's path with them. */
  readonly operations: readonly Operation[];
  readonly goals: readonly Goal[];
}
