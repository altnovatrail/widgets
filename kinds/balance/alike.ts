// The scene of a weighing the learner makes: things alike, each with a letter of its own, one of them
// heavier or lighter than the rest, a balance with empty pans and a log with room for so many
// weighings; and what it asks — so many things laid on each pan, how many can still be the one after
// a weighing, or at most so many of them left, the thing found where that is one. It stands in place of
// the scene's things and balances: nothing is told but the letters and which way the one differs.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Look, maxLetter, type Picture, pictures, readLook } from "../line/things.js";

/** Which way the one of like things differs from the rest. */
export const odds = ["heavier", "lighter"] as const;
export type Odd = (typeof odds)[number];

/** The fewest and the most things alike: twelve, two lines of six on a phone. */
export const minAlike = 3;
export const maxAlike = 12;

/** The most weighings the log has room for: one more than find one thing of twelve for sure. */
export const maxLog = 4;

/** Things alike, by their letters, one of them heavier or lighter, and the room of the log. */
export interface Alike {
  readonly look: Look<Picture>;
  /** Each thing's letter, in order: a state and a move name a thing by its place here, from 1. */
  readonly letters: readonly string[];
  readonly odd: Odd;
  readonly log: number;
}

/**
 * What the learner's weighing is asked: so many things laid on each pan; so many on each pan weighed
 * first, and how many can then still be the one; or weighings until at most so many can.
 */
export type AlikeGoal =
  { readonly laid: number } | { readonly weighed: number } | { readonly possible: number };

export const alikeGoals = ["laid", "weighed", "possible"] as const;

/** The most things a pan takes: as many as the other can take too. */
export const panMost = (alike: Alike): number => Math.floor(alike.letters.length / 2);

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

/** The things alike, or undefined with the errors that say why. */
export function readAlike(value: unknown, errors: SceneError[]): Alike | undefined {
  const before = errors.length;
  const o = object(value, "/alike", errors, ["look", "letters", "odd", "log"]);
  if (o === undefined) return undefined;
  const look = readLook(o.look, "/alike/look", errors, pictures);
  if (look === undefined ? errors.length === before : "card" in look || "name" in look) {
    errors.push({ path: "/alike/look", message: "a bead, a shape or a picture with no name" });
  }
  const letters = readLetters(o.letters, errors);
  const odd = string(o.odd, "/alike/odd", errors, odds, "heavier or lighter");
  const log = integer(o.log, "/alike/log", errors, 1, maxLog);
  if (errors.length > before) return undefined;
  return { look: look as Look<Picture>, letters, odd: odd as Odd, log: log as number };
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
    errors.push({ path: "/goal", message: "a goal laid, weighed or possible: the weighing's own" });
    return null;
  }
  const o = object(value, "/goal", errors, [named]);
  if (o === undefined) return null;
  // Things that failed to read have their own errors.
  const count = alike?.letters.length ?? maxAlike;
  const most = named === "possible" ? count - 1 : Math.floor(count / 2);
  const n = integer(o[named], `/goal/${named}`, errors, 1, most);
  return n === undefined ? null : ({ [named]: n } as unknown as AlikeGoal);
}
