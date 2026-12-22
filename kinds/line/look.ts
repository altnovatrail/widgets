// How a line looks, which no rule of a move reads: the counters the bar shows, the unit the spacing
// is written in over the first gap, the picture every post is drawn as, whether the rails between
// neighbouring posts are drawn, from which end the places are numbered, if at all, whether the
// words front and back stand under the row's ends, and what an open line to cut is drawn as. A
// lesson sets them where a counter or a rail would say the answer a step asks, or the statement's
// own picture is flags, balloons, boats or a log, not a fence; the widget knows no language, so the
// unit's words come from the scene.
import { array, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";
import { type Picture, pictures } from "./things.js";

/** The longest words of a unit, in characters: "m", "min", "steps". */
export const maxUnit = 8;

/** The pattern of a counter's name, as a goal names it. */
export const counterPattern = /^[a-z][a-z0-9_]*$/;

export interface LineLook {
  /** The counters the bar shows, by their names; every one the scene has where null. */
  readonly shown: readonly string[] | null;
  /** The unit's words, written after the spacing over the first gap; nothing written where null. */
  readonly unit: string | null;
  /** The picture every post is drawn as, standing on its place; a bare post where null. */
  readonly post: Picture | null;
  /** Whether the rails between neighbouring posts are drawn. */
  readonly rails: boolean;
  /**
   * How the places are numbered where the drawing writes their numbers; null where left out, by
   * their own numbers but on a queue of names, which writes none.
   */
  readonly numbers: (typeof numberings)[number] | null;
  /** Whether the front and the back of a row of things are named by words under its end places. */
  readonly endWords: boolean;
  /** What the line is drawn as where it is a thing to cut; the plain line where null. */
  readonly body: Body | null;
}

/**
 * What a line to cut is drawn as: a log with its bark and its sawn ends, a line to saw at across it
 * at each inner place; or a pole, the same thinner and bare, its inner places not drawn, where their
 * count would say how many pieces there are.
 */
export const bodies = ["log", "pole"] as const;
export type Body = (typeof bodies)[number];
/** The most places of a log or a pole: more would lie closer on a phone's sheet than a finger takes. */
export const maxBodyPlaces = 12;

/**
 * How the places are numbered: from the line's first place, by their own numbers; from its last,
 * the last 1, as a queue counted from the back; or not at all, where a number would say the answer.
 */
export const numberings = ["front", "back", "none"] as const;

/** The members of the line this module reads. */
export const lookMembers = [
  "shown",
  "unit",
  "post",
  "rails",
  "numbers",
  "end_words",
  "body",
] as const;

function readShown(value: unknown, path: string, errors: SceneError[]): string[] | undefined {
  const before = errors.length;
  const names: string[] = [];
  array(value, path, errors)?.forEach((item, i) => {
    const at = pointer(path, i);
    const name = string(item, at, errors, counterPattern, "a counter's name");
    if (name !== undefined && names.includes(name)) {
      errors.push({ path: at, message: "a counter named twice" });
    } else if (name !== undefined) {
      names.push(name);
    }
  });
  return errors.length > before ? undefined : names;
}

/** A unit's words, or undefined with its error added. */
export function readUnit(value: unknown, path: string, errors: SceneError[]): string | undefined {
  if (typeof value === "string" && /\S/.test(value) && [...value].length <= maxUnit) return value;
  errors.push({ path, message: `words of 1 to ${maxUnit} characters, not only spaces` });
  return undefined;
}

function readPost(value: unknown, path: string, errors: SceneError[]): Picture | undefined {
  const o = object(value, path, errors, ["picture"]);
  if (o === undefined) return undefined;
  return string(
    o.picture,
    pointer(path, "picture"),
    errors,
    pictures,
    "a picture of the line's set",
  ) as Picture | undefined;
}

/**
 * The look of a line, read from its object, or undefined with its errors added. The counters the
 * bar shows are names here; the kind holds them to the scene's counters.
 */
export function readLineLook(
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): LineLook | undefined {
  const before = errors.length;
  const shown = o.shown === undefined ? null : readShown(o.shown, pointer(path, "shown"), errors);
  const unit = o.unit === undefined ? null : readUnit(o.unit, pointer(path, "unit"), errors);
  const post = o.post === undefined ? null : readPost(o.post, pointer(path, "post"), errors);
  const flag = (name: "rails" | "end_words", otherwise: boolean): boolean => {
    const value = o[name];
    if (value === undefined || typeof value === "boolean") return value ?? otherwise;
    errors.push({ path: pointer(path, name), message: "true or false" });
    return otherwise;
  };
  const rails = flag("rails", true);
  const endWords = flag("end_words", false);
  const numbers = o.numbers === undefined ? null : numberings.find((n) => n === o.numbers);
  if (numbers === undefined) {
    errors.push({ path: pointer(path, "numbers"), message: `one of ${numberings.join(", ")}` });
  }
  const body = o.body === undefined ? null : bodies.find((b) => b === o.body);
  if (body === undefined) {
    errors.push({ path: pointer(path, "body"), message: `one of ${bodies.join(", ")}` });
  }
  if (
    errors.length > before ||
    body === undefined ||
    shown === undefined ||
    unit === undefined ||
    post === undefined ||
    numbers === undefined
  ) {
    return undefined;
  }
  return { shown, unit, post, rails, numbers, endWords, body };
}

/** The members of the line's schema this module reads. */
export function lookSchema(): Record<string, Schema> {
  return {
    shown: {
      description:
        "The counters the bar shows, by their names, each a counter of the scene: none where it is empty, as where a counter would say the answer a lesson's step or a task asks; every counter of the scene where left out.",
      type: "array",
      items: { description: "A counter, by its name.", $ref: "#/$defs/counter" },
      uniqueItems: true,
    },
    unit: {
      description: `The unit of the spacing in the lesson's language, as "m" or "min", 1 to ${maxUnit} characters, not only spaces: the panel writes the spacing and the unit over the gap between the first two places, and nowhere else. Nothing written where left out.`,
      type: "string",
      minLength: 1,
      maxLength: maxUnit,
      pattern: "\\S",
    },
    post: {
      description:
        "How every post looks, the scene's and those a move puts: a picture of the line's set standing on its place, as a flag, a balloon, a boat or a rock. A bare post of a fence where left out. It changes no rule.",
      type: "object",
      properties: { picture: { description: "The picture.", enum: [...pictures] } },
      required: ["picture"],
      unevaluatedProperties: false,
    },
    rails: {
      description:
        "Whether the rails between neighbouring posts are drawn: false where the gaps are what the learner marks or the question asks. True where left out; it changes no rule.",
      type: "boolean",
    },
    numbers: {
      description:
        "How the drawing numbers the places where it writes their numbers: front, by their own numbers; back, counted from the last place, the last 1, as a queue counted from its back; none, no number written, where one would say the answer a step asks. A place keeps its own number in a scene, a move and a state. Where left out, front, but on a queue of names, which the drawing numbers not at all; it changes no rule.",
      enum: [...numberings],
    },
    end_words: {
      description:
        "Whether the panel names the ends of an open row of things in its own words, front under the first place — the thing the row stands before, where it stands on place 0 — and back under the last, so that a learner counts a place from either end. Not upright, nor with posts, gears or a story, nor laid in lines by the scene, and neither end's place holds a name or, with nothing given on it, may take one of the line's, whose room the word has. False where left out; it changes no rule.",
      type: "boolean",
    },
    body: {
      description: `What an open line to cut is drawn as: log, a log with its bark and its sawn ends, a dashed line across it at each inner place, where a cut opens a slit and moves nothing; pole, a bare pole whose inner places are neither drawn nor parts nor counted in any label, where the lines would say how many pieces it makes, so that a tap cuts it nowhere. No place has a number. At most ${maxBodyPlaces} places. Not upright, a ring, with posts or a post's picture, holds, room, gears, clues, a story, lines, a notebook, a unit over the first gap or numbers; only cut, choose and suppose play on it. The plain line where left out; it changes no rule, but a count of cuts is supposed on a log or a pole alone.`,
      enum: [...bodies],
    },
  };
}
