// What the reading of every mode of moves shares: an ID and a text, what a tap plays, the one goal
// named, the lines of the log, two ways told side by side and a riddle's row of numbers. Each
// reader takes a value and where it stands in the scene, adds an error for each thing wrong with
// it, and gives the value read.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";

/** The longest title of a way, in characters. */
export const maxTitle = 24;

/** The most moves a scene tells, of a way or of a goal. */
export const maxTold = 12;

/** How many ways a scene lays side by side. */
export const twoWays = 2;

/** The lines a log keeps room for beside its first: the least, the most, and where none is named. */
export const minLog = 1;
export const maxLog = 12;
export const usualLog = 6;

/** The numbers of a riddle's row: the fewest, the most, and the greatest of them. */
export const minBox = 2;
export const maxBox = 6;
export const maxNumber = 10_000;

/** A way told by the scene: its title, its moves, and what they leave, the scene's own first. */
export interface Told<Move, At> {
  readonly id: string;
  readonly label: string;
  readonly moves: readonly Move[];
  readonly lines: readonly At[];
}

/** An ID of a jug, a way or a mover. */
export function readId(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: ReadonlySet<string>,
): string | undefined {
  if (typeof value !== "string" || value.length > maxIdLength || !idPattern.test(value)) {
    errors.push({ path, message: `an ID in kebab-case of 1 to ${maxIdLength} characters` });
    return undefined;
  }
  if (taken.has(value)) {
    errors.push({ path, message: "an ID of its own" });
    return undefined;
  }
  return value;
}

/** A text of 1 to `most` characters, as the schema's lengths count them. */
export function readText(
  value: unknown,
  path: string,
  errors: SceneError[],
  most: number,
): string | undefined {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > most) {
    errors.push({ path, message: `a text of 1 to ${most} characters` });
    return undefined;
  }
  return value;
}

/** The letters a task names its places by, so many, each a letter of its own. */
export function readLetters(
  value: unknown,
  path: string,
  errors: SceneError[],
  count: number,
): readonly string[] | undefined {
  const items = array(value, path, errors, count, count);
  if (items === undefined) return undefined;
  const letters = items.flatMap((item, i) => readText(item, pointer(path, i), errors, 1) ?? []);
  if (letters.length < items.length) return undefined;
  if (new Set(letters).size === letters.length) return letters;
  errors.push({ path, message: "two different letters" });
  return undefined;
}

/** What `read` makes of a member, null where the scene leaves it out. */
export const optional = <T>(
  value: unknown,
  read: (value: unknown) => T | undefined,
): T | null | undefined => (value === undefined ? null : read(value));

/** What a tap plays, each name once; none where left out. */
export function readMoves<Name extends string>(
  value: unknown,
  errors: SceneError[],
  names: readonly Name[],
): readonly Name[] | undefined {
  if (value === undefined) return [];
  const items = array(value, "/moves", errors, 1, names.length);
  if (items === undefined) return undefined;
  const before = errors.length;
  const moves = new Set<Name>();
  for (const [i, item] of items.entries()) {
    const at = pointer("/moves", i);
    const name = string(item, at, errors, names, `one of ${names.join(", ")}`) as Name | undefined;
    if (name === undefined) continue;
    if (moves.has(name)) errors.push({ path: at, message: "a move named once" });
    moves.add(name);
  }
  return errors.length > before ? undefined : names.filter((name) => moves.has(name));
}

/** Whole numbers in the order given, each once but where `alike` lets some stand twice. */
export function readNumbers(
  value: unknown,
  path: string,
  errors: SceneError[],
  size: readonly [number, number],
  range: readonly [number, number],
  alike = false,
): readonly number[] | undefined {
  const items = array(value, path, errors, ...size);
  if (items === undefined) return undefined;
  const before = errors.length;
  const numbers: number[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const n = integer(item, at, errors, ...range);
    if (n === undefined) continue;
    if (!alike && numbers.includes(n)) errors.push({ path: at, message: "a number named once" });
    numbers.push(n);
  }
  return errors.length > before ? undefined : numbers;
}

/** The numbers among which one is asked for: the fewest and the most. */
export const minAmong = 2;
export const maxAmong = 6;

/**
 * The member `among` of a goal at a path: some numbers, and the one of them that alone can come, or
 * alone never can, by those that `can`; `does` says in words what a number then does.
 */
export function readAmong(
  asks: "comes" | "never",
  value: unknown,
  path: string,
  errors: SceneError[],
  range: readonly [number, number],
  can: ReadonlyMap<number, unknown> | undefined,
  does: string,
): { readonly among: readonly number[]; readonly number: number } | undefined {
  const at = pointer(path, "among");
  const among = readNumbers(value, at, errors, [minAmong, maxAmong], range);
  if (among === undefined || can === undefined) return undefined;
  const [number, ...more] = among.filter((n) => can.has(n) === (asks === "comes"));
  if (number !== undefined && more.length === 0) return { among, number };
  const what = asks === "comes" ? `that can ${does}` : `that never can ${does}`;
  errors.push({ path: at, message: `exactly one number ${what}` });
  return undefined;
}

/** A member that is true or false, false where left out. */
export function readFlag(value: unknown, path: string, errors: SceneError[]): boolean {
  if (value !== undefined && typeof value !== "boolean") {
    errors.push({ path, message: "true or false" });
  }
  return value === true;
}

/** The one goal of a scene by its name, with what it is given. */
export function readGoal<Name extends string>(
  value: unknown,
  errors: SceneError[],
  names: readonly Name[],
): { readonly name: Name; readonly given: unknown; readonly path: string } | undefined {
  const members = object(value, "/goal", errors, [], names);
  if (members === undefined) return undefined;
  const named = Object.keys(members);
  const name = names.find((n) => named.includes(n));
  if (name === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${names.join(" or ")}` });
    return undefined;
  }
  return { name, given: members[name], path: pointer("/goal", name) };
}

/**
 * What the moves told leave, the scene's own first; or the place of the first that the rules
 * refuse, from 0, and why.
 */
export type Played<At> =
  { readonly lines: readonly At[] } | { readonly stuck: number; readonly reason: string };

/** The lines moves leave from a start by a mode's rules, or where the rules refuse one. */
export function along<Move, At extends number | object>(
  start: At,
  moves: readonly Move[],
  play: (at: At, move: Move) => At | string,
): Played<At> {
  const lines: At[] = [start];
  for (const [i, move] of moves.entries()) {
    const next = play(lines[i] as At, move);
    if (typeof next === "string") return { stuck: i, reason: next };
    lines.push(next);
  }
  return { lines };
}

/**
 * Two ways told side by side, each with its title and the moves and lines `told` reads, in place of
 * the learner's own moves, a goal and the one log.
 */
export function readWays<Move, At>(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
  told: (
    value: unknown,
    path: string,
  ) => { readonly moves: readonly Move[]; readonly lines: readonly At[] } | undefined,
): readonly Told<Move, At>[] | undefined {
  for (const name of ["moves", "goal", "log"]) {
    if (input[name] !== undefined) {
      errors.push({ path: `/${name}`, message: `no ${name} beside two ways` });
    }
  }
  const items = array(input.ways, "/ways", errors, twoWays, twoWays);
  if (items === undefined) return undefined;
  const taken = new Set<string>();
  const ways: Told<Move, At>[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/ways", i);
    const way = object(item, at, errors, ["id", "label", "moves"]);
    if (way === undefined) continue;
    const id = readId(way.id, pointer(at, "id"), errors, taken);
    const label = readText(way.label, pointer(at, "label"), errors, maxTitle);
    const played = told(way.moves, pointer(at, "moves"));
    if (id !== undefined) taken.add(id);
    if (id !== undefined && label !== undefined && played !== undefined) {
      ways.push({ id, label, ...played });
    }
  }
  return ways.length < twoWays ? undefined : ways;
}

/** The row of numbers of a riddle, each once, beside no move, no log and no goal. */
export function readBox(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): readonly number[] | undefined {
  const items = array(input.box, "/box", errors, minBox, maxBox);
  for (const name of ["moves", "log", "goal"]) {
    if (input[name] !== undefined) {
      errors.push({ path: `/${name}`, message: `no ${name} beside a row of numbers to guess` });
    }
  }
  const before = errors.length;
  const box = new Set<number>();
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer("/box", i);
    const n = integer(item, at, errors, 0, maxNumber);
    if (n === undefined) continue;
    if (box.has(n)) errors.push({ path: at, message: "a number named once" });
    box.add(n);
  }
  return items === undefined || errors.length > before ? undefined : [...box];
}

/**
 * How many lines the log keeps room for beside its first: the scene's, or what its told moves need.
 */
export function readLog(value: unknown, errors: SceneError[], told: number): number | undefined {
  if (value === undefined) return Math.max(usualLog, told);
  const lines = integer(value, "/log", errors, minLog, maxLog);
  if (lines !== undefined && lines < told) {
    errors.push({ path: "/log", message: "room for every move the goal tells" });
    return undefined;
  }
  return lines;
}
