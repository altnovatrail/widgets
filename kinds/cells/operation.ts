// What an operation or a goal of the kind cells gives the kind, so that a new one enters by the
// registry alone: its parts of the kind's schema, the reading of its parameters in a scene, and
// its rules or its test of a state. The kind reads the sheet, dispatches a move to the operation
// it names, and lists the moves of the scene's operations in the registry's order.
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import type { Sheet, State } from "./sheet.js";

/**
 * A part of the kind's JSON Schema, written by the conventions of the module format's schemas:
 * an object closed by unevaluatedProperties, a description for each member.
 */
export type Schema = { readonly [keyword: string]: Json };

/** What an operation that reads more of the scene than its own parameters is bound by. */
export interface Beside {
  readonly sheet: Sheet;
  /** Whether the scene is seen flat; left out on the table. */
  readonly flat?: true;
  /** The scene's own operations, each by its name with its parameters as read. */
  readonly operations: ReadonlyMap<string, unknown>;
  /**
   * The scene's options in its order, each by its ID with the operations the option itself sets,
   * never the scene's it stands beside, their parameters as read; none where the scene gives no
   * options.
   */
  readonly options?: readonly {
    readonly id: string;
    readonly operations: ReadonlyMap<string, unknown>;
  }[];
}

export interface Operation<Options = unknown> {
  /** The operation's name: its member in a scene's "operations" and in a move. */
  readonly name: string;
  readonly schema: {
    /** The operation's parameters in a scene, under "operations". */
    readonly options: Schema;
    /**
     * Parameters only a scene seen flat gives, as a schema they pass: the operation refuses them on
     * the table by its checkBeside, and the kind's schema says the same of the scene's own.
     */
    readonly flatOptions?: Schema;
    /** What a move of the operation holds, under the operation's name. */
    readonly move: Schema;
    /**
     * The member of the state the operation keeps besides the cells' marks, if it keeps one, and a
     * second member beside it, which a state holds only where the scene's parameters ask for it.
     */
    readonly state?: {
      readonly member: string;
      readonly schema: Schema;
      readonly beside?: { readonly member: string; readonly schema: Schema };
      /** More members beside it, each a state holds only where the scene's parameters ask. */
      readonly more?: readonly { readonly member: string; readonly schema: Schema }[];
    };
  };
  /**
   * The operations of the kind a scene may not allow beside this one, each by its name with why a
   * learner could not play both: the kind refuses such a scene at this operation, and its schema
   * says the same.
   */
  readonly apart?: readonly { readonly name: string; readonly why: string }[];
  /**
   * The operations of the kind a scene allows beside this one whenever it allows this one, each by
   * its name with why: this one's moves read the other's parameters, as the candidates of a cell
   * are things of the box of fill. The kind refuses a scene without one at this operation, and its
   * schema says the same of the scene's own operations.
   */
  readonly needs?: readonly { readonly name: string; readonly why: string }[];
  /**
   * Whether a scene seen flat may allow the operation: the flat panel lays only the operations a
   * lesson has laid on it, so the kind refuses any other beside the view, at the operation, and its
   * schema says the same.
   */
  readonly flat?: true;
  /**
   * The operations a scene seen flat may not allow beside this one, each by its name with why: a
   * tap on the flat panel would be a move of both. The kind refuses such a scene at this operation,
   * and its schema says the same; on the table they stand together.
   */
  readonly flatApart?: readonly { readonly name: string; readonly why: string }[];
  /**
   * Whether the operation's move is a showing made a move, as a fork's option is: its member of the
   * state changes nothing a goal reads, and it lists no move for the search to try, so a state that
   * holds one is no state of the scene's graph. The kind gives the solver such a state with the
   * member as the scene starts it.
   */
  readonly showing?: true;
  /**
   * Whether the operation is such a showing by its parameters, where only some scenes make it one,
   * as a cut that is a sketch: the kind then sets its member back for the solver as it does a
   * showing's, and gives the search none of the moves the operation lists.
   */
  shows?(options: Options): boolean;
  /**
   * The parameters, read as schema.options has them, by the sheet the scene has; undefined where
   * they cannot be read, with their errors added, so the parameters themselves are never undefined.
   */
  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]): Options | undefined;
  /**
   * The parameters the rules take, where the operation reads more of the scene than its own
   * parameters and the sheet — the scene's other operations, its options' —, as the pieces laid
   * over one another are a set's figures or the options' own: given the parameters as read once
   * the whole scene has read with no error, or undefined with its errors added. Such an operation
   * is the scene's own: an option's are never played, so the kind refuses it among them, and its
   * schema says the same.
   */
  bind?(options: Options, scene: Beside, path: string, errors: SceneError[]): Options | undefined;
  /**
   * A check of the parameters against the scene's other operations, once the whole scene has read
   * with no error, its errors added. Unlike bind it takes nothing of the scene into the rules, so
   * the operation stays one an option may set, where it is not checked.
   */
  checkBeside?(options: Options, scene: Beside, path: string, errors: SceneError[]): void;
  /** The value of the operation's own member of the state at the scene's start. */
  start?(sheet: Sheet, options: Options): Json;
  /** The value of the second member at the scene's start, or undefined where the state holds none. */
  startBeside?(sheet: Sheet, options: Options): Json | undefined;
  /** The members of more the scene's start holds, by their names: those its parameters ask. */
  startMore?(sheet: Sheet, options: Options): Readonly<Record<string, Json>>;
  /** A move, given what it holds under the operation's name, or the rules' short reason to refuse it. */
  play(sheet: Sheet, options: Options, state: State, move: Json): Played<State>;
  /** What every move of the operation to try from the state holds, in a fixed order. */
  moves(sheet: Sheet, options: Options, state: State): readonly Json[];
  /**
   * At least how many moves the operation lists from the state, counted without listing them, as
   * the kind's leastMoves has it: an operation one of whose states may have tens of thousands of
   * moves gives it, never more than moves lists.
   */
  leastMoves?(sheet: Sheet, options: Options, state: State): number;
  /**
   * What a move from the state reads and writes of the operation's member that the member leaves
   * out, in characters as the state's canonical key would write it, as the kind's implied has it.
   */
  implied?(sheet: Sheet, options: Options, state: State): number;
}

export interface Goal<Options = unknown> {
  /** The goal's name: its member in a scene's "goal". */
  readonly name: string;
  /** The goal's parameters in a scene. */
  readonly schema: Schema;
  /**
   * The form of its key, where the goal asks a key that is no one number — measures, or the part
   * of a thing —: one more form of the kind's key beside the search core's.
   */
  readonly key?: Schema;
  /**
   * The parameters, or undefined with their errors added, as an operation's are read, by the sheet
   * and by the operations the scene allows that the kind has, each by its name with its parameters
   * as read: undefined where they do not read, and for every operation the kind has where the
   * scene's operations are no map, the scene refused either way. So a goal which reads an
   * operation's member of the state refuses a scene without that operation, and one that needs
   * the operation's parameters reads them; a goal that reads the marks alone ignores them. Beside
   * options that are pictures, the goal is read once with each option, `shown` its ID and the
   * sheet it shows, so a goal that names an option may take the picture of the one it names.
   */
  read(
    value: unknown,
    sheet: Sheet,
    path: string,
    errors: SceneError[],
    operations: ReadonlyMap<string, unknown>,
    shown?: ShownOption,
  ): Options | undefined;
  meets(sheet: Sheet, options: Options, state: State): boolean;
  /**
   * Why the goal, as read, stands beside a task's options alone, as a statement no state of the
   * scene's operations can show: the kind refuses it at the goal on a scene with none; undefined
   * where a state may meet it.
   */
  alone?(options: Options): string | undefined;
  /**
   * What the goal asks of the scene's state graph where it is not the fewest moves: a count of the
   * states that meet it, the greatest or least measure of one, or the measures every one shares,
   * whose form key gives.
   */
  asks?(sheet: Sheet, options: Options): Ask<State>;
  /**
   * Whether the scene's operations, as read, lead to the goal, told off the scene with no search,
   * and what shows it: a goal that gives it stands beside a scene's options, each of which the goal
   * reads with the option's operations, and the one that fits is the key. Only a scene that reads
   * is asked.
   */
  fits?(sheet: Sheet, options: Options): { readonly fits: boolean; readonly witness: Witness };
  /**
   * Whether the sheet an option shows, of the scene's size, is what the scene's operations lead
   * to as the goal asks, and what shows it: a goal that gives it stands beside options that are
   * pictures, each option's sheet, in place of fits; or why the goal cannot compare that sheet,
   * which the kind refuses at it. Only a scene that reads is asked.
   */
  fitsSheet?(
    sheet: Sheet,
    options: Options,
    shown: Sheet,
  ): { readonly fits: boolean; readonly witness: Witness } | { readonly refused: string };
  /**
   * Whether each option leads to the goal, told of the options together, as which figure is not
   * like the others, and what shows it: each option's parameters as the goal reads them with the
   * option's operations, in the scene's order, and one answer for each. A goal that gives it, in
   * place of fits, stands beside options alone, and the kind refuses it on a scene with none. Only
   * a scene whose every option reads is asked. The options' IDs come beside, in the same order, for
   * a witness that names them; a goal that cannot tell an option says why, which the kind refuses
   * at it.
   */
  fitsAmong?(sheet: Sheet, each: readonly Options[], ids: readonly string[]): readonly Told[];
  /**
   * The ID of the option the goal names, as read with that option's operations or its picture: a
   * goal that gives it stands beside options, in place of fits, the option it names the key, and a
   * state meets it by the goal's own meets, as the option's operations would leave the sheet or as
   * its picture shows it, whichever option is chosen. The kind refuses at the goal an ID no option
   * has. Undefined where the goal, as read, names none and tells the options apart otherwise.
   */
  names?(options: Options): string | undefined;
  /**
   * Whether the goal, as read, is one of the state alone beside a task's options too, as a sheet
   * half open, which no picture of it open shows: no option is then the key, whichever is chosen,
   * and the goal asks what it asks of a scene with none.
   */
  stands?(options: Options): boolean;
}

/** An option a goal is read with, where the option shows a picture: its ID and its sheet. */
export interface ShownOption {
  readonly id: string;
  readonly sheet: Sheet;
}

/** What shows a key read off the scene, in the kind's own form. */
export type Witness = { readonly [member: string]: Json };

/** Whether an option leads to a goal, and what shows it; or why the goal cannot tell it. */
export type Told =
  { readonly fits: boolean; readonly witness: Witness } | { readonly refused: string };

/** The operations and goals of the kind, and the version of its schema they make. */
export interface Registry {
  /**
   * The version of the kind's schema, "major.minor": a new operation or goal is the next minor
   * version, as is a refusal of operations together that no scene uses, and a change of one a
   * scene, a move or a state already uses is the next major one.
   */
  readonly version: string;
  /** In the order a state's moves are listed in, and a proof's path with them. */
  readonly operations: readonly Operation[];
  readonly goals: readonly Goal[];
}
