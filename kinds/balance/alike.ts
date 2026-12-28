// The scene of a weighing the learner makes: things alike, each with a letter of its own, one of them
// heavier or lighter than the rest, or of another weight and nobody knows which way, a balance with
// empty pans and a log with room for so many weighings, the first of which the scene may give made;
// and what it asks — so many things laid on each pan, how many can still be the one after a weighing,
// at most so many of them left, the thing found where that is one, whether the one is lighter or
// heavier, both at once, which can still be the one after the weighings given, or how many things so
// many weighings serve. It stands in place of the scene's things and balances: nothing is told but the letters, which
// way the one differs and the weighings made.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Look, maxLetter, type Picture, pictures, readLook } from "../line/things.js";
import { possibleIn, stillOf } from "./still.js";

/** Which pan is lower, or that the balance is level. */
export const tilts = ["left", "right", "level"] as const;
export type Tilt = (typeof tilts)[number];

/** Which way the one of like things differs from the rest. */
export const odds = ["heavier", "lighter"] as const;
export type Odd = (typeof odds)[number];

/** Which way the one of things alike differs, or that nobody knows. */
export const alikeOdds = [...odds, "unknown"] as const;
export type AlikeOdd = (typeof alikeOdds)[number];

/** The fewest and the most things alike: twelve, two lines of six on a phone. */
export const minAlike = 3;
export const maxAlike = 12;

/** The most weighings the log has room for: one more than find one thing of twelve for sure. */
export const maxLog = 4;

/** A weighing made: the things on its pans, by their places from 1, and the lower pan or level. */
export interface Weighing {
  readonly left: readonly number[];
  readonly right: readonly number[];
  readonly tilt: Tilt;
}

/** Things alike, by their letters, one of them of another weight, and the room of the log. */
export interface Alike {
  readonly look: Look<Picture>;
  /** Each thing's letter, in order: a state and a move name a thing by its place here, from 1. */
  readonly letters: readonly string[];
  readonly odd: AlikeOdd;
  readonly log: number;
  /** The weighings the log holds from the start, the first first; none for most scenes. */
  readonly made: readonly Weighing[];
  /** Whether the panel writes under each thing what it can still be. */
  readonly marks: boolean;
}

/**
 * What the learner's weighing is asked: so many things laid on each pan; so many on each pan weighed
 * first, and how many can then still be the one; weighings until at most so many can, until it is
 * told whether the one is lighter or heavier, or until both are told, which it is and which way it
 * differs; which can still be the one after the weighings the scene gives; or how many things at most
 * so many weighings are sure to find the one among.
 */
export type AlikeGoal =
  | { readonly laid: number }
  | { readonly weighed: number }
  | { readonly possible: number }
  | { readonly kind: true }
  | { readonly told: true }
  | { readonly still: true }
  | { readonly most: number };

export const alikeGoals = ["laid", "weighed", "possible", "kind", "told", "still", "most"] as const;

/** The part of a thing of these on the widget, by its place among the letters. */
export const trialPart = (n: number): string => `thing-${n}`;

/** The most things a pan takes: as many as the other can take too. */
export const panMost = (alike: Pick<Alike, "letters">): number =>
  Math.floor(alike.letters.length / 2);

function readLetters(value: unknown, errors: SceneError[]): string[] {
  const letters: string[] = [];
  array(value, "/alike/letters", errors, minAlike, maxAlike)?.forEach((item, i) => {
    const at = pointer("/alike/letters", i);
    if (typeof item !== "string" || !/\S/.test(item) || [...item].length > maxLetter) {
      errors.push({
        path: at,
        message: `a letter of 1 to ${maxLetter} characters, not only spaces`,
      });
    } else if (letters.includes(item)) {
      errors.push({ path: at, message: "each thing's letter once" });
    } else {
      letters.push(item);
    }
  });
  return letters;
}

/** The things of a pan of a weighing made, each once, in the order of the letters. */
function readPan(value: unknown, at: string, errors: SceneError[], count: number): number[] {
  const things: number[] = [];
  array(value, at, errors, 1, Math.floor(count / 2))?.forEach((item, i) => {
    const n = integer(item, pointer(at, i), errors, 1, count);
    if (n === undefined) return;
    if (things.includes(n)) errors.push({ path: pointer(at, i), message: "a thing once on a pan" });
    else things.push(n);
  });
  return things.sort((a, b) => a - b);
}

/** The weighings the scene gives made, each as many things on a pan as on the other, no thing on both. */
function readMade(value: unknown, errors: SceneError[], count: number, log: number): Weighing[] {
  const made: Weighing[] = [];
  if (value === undefined) return made;
  array(value, "/alike/made", errors, 1, log)?.forEach((item, i) => {
    const at = pointer("/alike/made", i);
    const o = object(item, at, errors, ["left", "right", "tilt"]);
    if (o === undefined) return;
    const before = errors.length;
    const [left, right] = (["left", "right"] as const).map((side) =>
      readPan(o[side], pointer(at, side), errors, count),
    ) as [number[], number[]];
    const tilt = string(o.tilt, pointer(at, "tilt"), errors, tilts, "left, right or level");
    if (tilt === undefined || errors.length > before) return;
    if (left.length !== right.length || left.some((n) => right.includes(n))) {
      errors.push({ path: at, message: "as many things on each pan, none on both" });
      return;
    }
    made.push({ left, right, tilt: tilt as Tilt });
  });
  return made;
}

/** The things alike, or undefined with the errors that say why. */
export function readAlike(value: unknown, errors: SceneError[]): Alike | undefined {
  const before = errors.length;
  const members = ["look", "letters", "odd", "log"];
  const o = object(value, "/alike", errors, members, ["made", "marks"]);
  if (o === undefined) return undefined;
  const look = readLook(o.look, "/alike/look", errors, pictures);
  if (look === undefined ? errors.length === before : "card" in look || "name" in look) {
    errors.push({ path: "/alike/look", message: "a bead, a shape or a picture with no name" });
  }
  const letters = readLetters(o.letters, errors);
  const odd = string(o.odd, "/alike/odd", errors, alikeOdds, "heavier, lighter or unknown");
  const log = integer(o.log, "/alike/log", errors, 1, maxLog);
  if (o.marks !== undefined && typeof o.marks !== "boolean") {
    errors.push({ path: "/alike/marks", message: "true or false" });
  }
  // The weighings made name the letters and lie in the log: read once both are.
  if (errors.length > before) return undefined;
  const made = readMade(o.made, errors, letters.length, log as number);
  if (errors.length > before) return undefined;
  const alike: Alike = {
    look: look as Look<Picture>,
    letters,
    odd: odd as AlikeOdd,
    log: log as number,
    made,
    marks: o.marks === true,
  };
  if (possibleIn(stillOf(alike, made)).length > 0) return alike;
  errors.push({ path: "/alike/made", message: "weighings that one of the things at least fits" });
  return undefined;
}

/** Why a goal does not stand on things alike that read; undefined where it does. */
function refusedGoal(named: (typeof alikeGoals)[number], alike: Alike): string | undefined {
  const made = alike.made.length > 0;
  if ((named === "kind" || named === "told") && alike.odd !== "unknown") {
    return 'things of which nobody knows which way the one differs, "odd": "unknown"';
  }
  if (named === "still" && !made) return "weighings made, after which some can still be the one";
  if ((named === "weighed" || named === "most") && made) {
    return "no weighing made: the goal is asked of the things before any";
  }
  return undefined;
}

/** The goal of a scene of things alike; null where it gives none, or one that fails to read. */
export function readAlikeGoal(
  value: unknown,
  errors: SceneError[],
  alike: Alike | undefined,
): AlikeGoal | null {
  if (value === undefined) return null;
  const named = alikeGoals.find((goal) => isObject(value) && Object.hasOwn(value, goal));
  if (named === undefined) {
    errors.push({
      path: "/goal",
      message: "a goal laid, weighed, possible, kind, told, still or most: the weighing's own",
    });
    return null;
  }
  const o = object(value, "/goal", errors, [named]);
  if (o === undefined) return null;
  const at = `/goal/${named}`;
  const refused = alike === undefined ? undefined : refusedGoal(named, alike);
  if (refused !== undefined) {
    errors.push({ path: at, message: refused });
    return null;
  }
  if (named === "kind" || named === "told" || named === "still") {
    if (o[named] === true) return { [named]: true } as unknown as AlikeGoal;
    errors.push({ path: at, message: "true" });
    return null;
  }
  // Things that failed to read have their own errors.
  const count = alike?.letters.length ?? maxAlike;
  const halves = Math.floor(count / 2);
  const upTo = { laid: halves, weighed: halves, possible: count - 1, most: maxLog }[named];
  const n = integer(o[named], at, errors, 1, upTo);
  return n === undefined ? null : ({ [named]: n } as unknown as AlikeGoal);
}
