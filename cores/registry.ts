// What every kind assembled from a registry of operations and goals shares: the check of the
// registry's names, the reading of one part's parameters and of the scene's goal, and the dispatch
// of a move to the operation it names. Each kind keeps what its own scene and state add.
import { isObject, map, pointer } from "./json.js";
import type { Json, Played, SceneError } from "./kind.js";

const version = /^[1-9][0-9]*\.(0|[1-9][0-9]*)$/;
const snakeCase = /^[a-z][a-z0-9_]*$/;

/** A part of a registry: an operation or a goal, by the name a scene and a move give it. */
export interface Named {
  readonly name: string;
}

/**
 * Throws where the registry's version is not "major.minor" or a name of an operation or a goal is
 * given twice or is not in snake_case.
 */
export function checkRegistry(
  kind: string,
  registryVersion: string,
  parts: readonly Named[],
): void {
  if (!version.test(registryVersion)) {
    throw new Error(`the version of ${kind} is "major.minor": ${registryVersion}`);
  }
  const names = new Set<string>();
  for (const part of parts) {
    takeName(names, part.name, "an operation's or a goal's name");
  }
}

/** Adds a name to those taken; throws, naming what it is, where it is taken or not in snake_case. */
export function takeName(taken: Set<string>, named: string, what: string): void {
  if (!snakeCase.test(named) || taken.has(named)) {
    throw new Error(`${what} is new and in snake_case: ${named}`);
  }
  taken.add(named);
}

/**
 * One part's parameters read at the path, or undefined where they do not read: then an error is
 * there, the part's own or, where it named none, one that the kind cannot read them.
 */
export function readPart<T>(
  read: (value: unknown, path: string, errors: SceneError[]) => T | undefined,
  value: unknown,
  path: string,
  errors: SceneError[],
): { readonly options: T } | undefined {
  const before = errors.length;
  const options = read(value, path, errors);
  if (options === undefined && errors.length === before) {
    errors.push({ path, message: "parameters the kind cannot read" });
  }
  return options === undefined ? undefined : { options };
}

/**
 * The scene's goal, a map of one member named by the goal, with its parameters read; null where
 * the scene has none, where it does not read, or where `read` is undefined because what the goal
 * reads against — the kind's sheet or line — did not read itself.
 */
export function readGoal<G>(
  input: unknown,
  goals: ReadonlyMap<string, G>,
  errors: SceneError[],
  read: ((goal: G, value: unknown, path: string, errors: SceneError[]) => unknown) | undefined,
): { readonly goal: G; readonly options: unknown } | null {
  const goalMap = input === undefined ? undefined : map(input, "/goal", errors);
  if (goalMap === undefined) {
    return null;
  }
  const entries = Object.entries(goalMap);
  const [named, value] = entries[0] ?? ["", undefined];
  const found = goals.get(named);
  if (entries.length !== 1) {
    errors.push({ path: "/goal", message: "one goal, by its name" });
    return null;
  }
  if (found === undefined) {
    errors.push({ path: pointer("/goal", named), message: "no goal of the kind has this name" });
    return null;
  }
  if (read === undefined) {
    return null;
  }
  const part = readPart(
    (v, path, errs) => read(found, v, path, errs),
    value,
    pointer("/goal", named),
    errors,
  );
  return part === undefined ? null : { goal: found, options: part.options };
}

/** The chosen operations with their parameters, in the registry's order. */
export function inRegistryOrder<O extends Named>(
  operations: readonly O[],
  chosen: ReadonlyMap<string, unknown>,
): { readonly op: O; readonly options: unknown }[] {
  return operations
    .filter((op) => chosen.has(op.name))
    .map((op) => ({ op, options: chosen.get(op.name) }));
}

/**
 * A move dispatched to the scene's operation it names, by its one member: refused as not a move,
 * as an operation the kind has but the scene does not allow, or as one the kind does not have.
 */
export function dispatch<O extends Named, S>(
  allowed: readonly { readonly op: O; readonly options: unknown }[],
  known: ReadonlyMap<string, O>,
  move: { readonly [operation: string]: Json },
  play: (op: O, options: unknown, held: Json) => Played<S>,
): Played<S> {
  const named = isObject(move) ? Object.keys(move) : [];
  if (named.length !== 1) {
    return { ok: false, reason: "not-a-move" };
  }
  const opName = named[0] as string;
  const chosen = allowed.find(({ op }) => op.name === opName);
  if (chosen === undefined) {
    return { ok: false, reason: known.has(opName) ? "op-not-in-scene" : "unknown-op" };
  }
  return play(chosen.op, chosen.options, move[opName] as Json);
}
