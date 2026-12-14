// How a line of posts looks, which no rule reads: the counters the bar shows, the unit the spacing
// is written in over the first gap, the picture every post is drawn as, and whether the rails
// between neighbouring posts are drawn. A lesson sets them where a counter or a rail would say the
// answer a step asks, or the statement's own picture is flags, balloons or boats, not a fence; the
// widget knows no language, so the unit's words come from the scene.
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
}

/** The members of the line this module reads. */
export const lookMembers = ["shown", "unit", "post", "rails"] as const;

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

function readUnit(value: unknown, path: string, errors: SceneError[]): string | undefined {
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
  let rails = true;
  if (o.rails !== undefined) {
    if (typeof o.rails === "boolean") rails = o.rails;
    else errors.push({ path: pointer(path, "rails"), message: "true or false" });
  }
  if (errors.length > before || shown === undefined || unit === undefined || post === undefined) {
    return undefined;
  }
  return { shown, unit, post, rails };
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
  };
}
