// What the pictures of sums share that take the whole panel with no places of a figure under it:
// digits with their weights, a frame that slides along a row, and a tally of how often a number
// stands in the sums told. Each is a module of its own, which reads its member of the scene and its
// goals, plays the moves under its name and keeps the member of the state of that name; pictures.ts
// is their table. A goal is answered as the scene is read, off the picture alone, and the states of
// a scene's graph are those its goal reads: the rest is set back by `graph`.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";

export type Schema = { readonly [keyword: string]: Json };

/** A number laid in a part, in the order the solver lays them, as its showings read it. */
export interface LaidNumber {
  readonly at: string;
  readonly number: number;
}

/** A goal of a picture, answered: what it asks, its key and how the solver comes to it. */
export interface PictureGoal {
  /** The goal's name, its member in the scene's goal. */
  readonly asks: string;
  /** The letter, or the place from 1, it asks of; null where it asks the whole. */
  readonly of: string | number | null;
  readonly ask: Ask<never>;
  /** What the solver lays, a step each; none where several answers are right or it lays nothing. */
  readonly steps: readonly LaidNumber[];
  /** The part that holds what is asked, where one does. */
  readonly asked: string | null;
}

/** A part of a picture, as the kind's parts list it: a figure, a button or a card of its tray. */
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
  };
  /** The names of its goals, each a member of the scene's goal. */
  readonly goals: readonly string[];
  read(value: unknown, path: string, errors: SceneError[]): Options | undefined;
  /** The goal, named by its one member and what it holds; undefined with its errors added. */
  readGoal(name: string, value: unknown, options: Options, errors: SceneError[]): Goal | undefined;
  start(options: Options, goal: Goal | null): Json;
  /** A move, given what it holds under the picture's name. */
  play(options: Options, goal: Goal | null, state: Json, move: Json): Played<Json>;
  /** The moves the solver tries from a state of the graph, each what it holds under the name. */
  moves(options: Options, goal: Goal | null, state: Json): readonly Json[];
  meets(options: Options, goal: Goal, state: Json): boolean;
  /** The state the graph holds for a state: what the goal does not read set back. */
  graph(options: Options, goal: Goal | null, state: Json): Json;
  /** Its parts but those of its tray, and the tray's numbers in the order it shows them. */
  parts(options: Options, goal: Goal | null): readonly PicturePart[];
  tray(options: Options): readonly number[] | null;
  /** The parts that only say again what a task's own buttons say. */
  offered(options: Options, goal: Goal | null): readonly string[];
}

export const refuse = (reason: string): { readonly ok: false; readonly reason: string } => ({
  ok: false,
  reason,
});

/** A move's one member and what it holds, or undefined where it has none or more. */
export function oneMember(move: unknown): readonly [string, unknown] | undefined {
  const entries = isObject(move) ? Object.entries(move) : [];
  return entries.length === 1 ? entries[0] : undefined;
}

/** What a move holds under names told, or undefined where it holds any other or lacks one. */
export function exactly(
  value: unknown,
  names: readonly string[],
): Readonly<Record<string, unknown>> | undefined {
  if (!isObject(value) || Object.keys(value).length !== names.length) return undefined;
  return names.every((name) => Object.hasOwn(value, name)) ? value : undefined;
}

/** Whether a value is a whole number within bounds. */
export const isWhole = (value: unknown, min: number, max: number): value is number =>
  Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;

export const sumOf = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0);

/** The most right states a witness lists, as many as a lesson's step may take. */
export const mostRight = 64;

/** The right states of a witness: how many, and each where a step can take them all. */
export const rightOf = (all: readonly Json[]): { readonly [member: string]: Json } => ({
  ways: all.length,
  ...(all.length <= mostRight ? { right: [...all] } : {}),
});

/** A whole number of the schema. */
export const wholeSchema = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

/** An object closed at its place, every member of it there but those left out by `optional`. */
export const closed = (
  description: string,
  properties: { readonly [member: string]: Schema },
  optional: readonly string[] = [],
): Schema => ({
  description,
  type: "object",
  properties,
  required: Object.keys(properties).filter((name) => !optional.includes(name)),
  unevaluatedProperties: false,
});

/** A move that is one of several, each its own member. */
export const oneOfMoves = (
  description: string,
  properties: { readonly [member: string]: Schema },
): Schema => ({
  description,
  type: "object",
  properties,
  oneOf: Object.keys(properties).map((name) => ({
    description: `The move ${name}.`,
    properties: { [name]: { description: "Its one member." } },
    required: [name],
  })),
  unevaluatedProperties: false,
});

/** The numbers of a tray, each once, in the order a scene shows them; undefined with errors added. */
export function readTray(
  value: unknown,
  path: string,
  errors: SceneError[],
  { least, most, largest }: { least: number; most: number; largest: number },
): readonly number[] | undefined {
  const numbers = Array.isArray(value) ? value : [];
  const ok =
    numbers.length >= least &&
    numbers.length <= most &&
    numbers.every((n, i) => isWhole(n, 0, largest) && numbers.indexOf(n) === i);
  if (ok) return numbers as readonly number[];
  errors.push({
    path,
    message: `${least} to ${most} whole numbers from 0 to ${largest}, each once`,
  });
  return undefined;
}

export const traySchema = (
  description: string,
  { least, most, largest }: { least: number; most: number; largest: number },
): Schema => ({
  description,
  type: "array",
  items: wholeSchema("A number.", 0, largest),
  minItems: least,
  maxItems: most,
  uniqueItems: true,
});
