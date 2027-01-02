// What the pictures of logic share that take the whole panel, with no names, tellers' signs or
// options under them: ties between tellers, and the cases a sentence heard crosses out. Each is a
// module of its own, which reads its member of the scene and its goals, plays the moves under its
// name and keeps the member of the state of that name; pictures.ts is their table. A goal is
// answered as the scene is read, and the states of a scene's graph are those its goal reads: the
// rest is set back by `graph`. The small readers and the schema's forms are those of sums' pictures.
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import type { Schema } from "../sums/alone.js";

export {
  closed,
  exactly,
  isWhole,
  oneMember,
  oneOfMoves,
  refuse,
  type Schema,
  wholeSchema,
} from "../sums/alone.js";

/** A goal of a picture, answered: its key, and the states the solver lays on its way to it. */
export interface PictureGoal {
  /** The goal's name, its member in the scene's goal. */
  readonly asks: string;
  readonly ask: Ask<never>;
  /** What the solver lays, step by step, each with what stood before it; the last is the answer. */
  readonly steps: readonly Json[];
}

/** A part of a picture, as the kind's parts list it: a figure of it or a button. */
export interface PicturePart {
  readonly id: string;
  readonly of: "picture" | "button";
}

/** A picture: its rules, and what the kind's schema says of it. */
export interface Picture<Options, Goal extends PictureGoal> {
  readonly schema: {
    /** What the scene's member of the picture's name holds. */
    readonly options: Schema;
    /** What a move holds under the picture's name. */
    readonly move: Schema;
    /** What a state holds under it. */
    readonly state: Schema;
    /** Its goals, each a member of the scene's goal. */
    readonly goals: { readonly [goal: string]: Schema };
  };
  read(value: unknown, path: string, errors: SceneError[]): Options | undefined;
  /** The goal, named by its one member and what it holds; undefined with its errors added. */
  readGoal(name: string, value: unknown, options: Options, errors: SceneError[]): Goal | undefined;
  start(options: Options): Json;
  /** A move, given what it holds under the picture's name. */
  play(options: Options, goal: Goal | null, state: Json, move: Json): Played<Json>;
  /** The moves the solver tries from a state of the graph, each what it holds under the name. */
  moves(options: Options, goal: Goal | null, state: Json): readonly Json[];
  meets(options: Options, goal: Goal, state: Json): boolean;
  /** The state the graph holds for a state: what the goal does not read set back. */
  graph(options: Options, goal: Goal | null, state: Json): Json;
  parts(options: Options, goal: Goal | null): readonly PicturePart[];
}

/** Whether a value is a name a picture writes: 1 to `most` characters, not only spaces. */
export const isNamed = (value: unknown, most: number): value is string =>
  typeof value === "string" && /\S/.test(value) && [...value].length <= most;

/** The schema of such a name. */
export const namedSchema = (description: string, maxLength: number): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength,
  pattern: "\\S",
});
