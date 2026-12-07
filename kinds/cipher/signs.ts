// The signs of a code key: each by an ID of the scene's own with how it looks. A shape with its
// colour is the line's thing of a row of shapes, read by the line's own code and drawn by its one
// drawing, so that two hearts of two colours look as they do on a row; an arrow, a digit, a dot
// and a dash are the code key's own, which no other kind draws.
import { integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { colors, idPattern, lookForm, readLook, type Shape, shapes } from "../line/things.js";

/** The ways an arrow points. */
export const arrows = ["left", "right", "up", "down"] as const;
export type Arrow = (typeof arrows)[number];

/** The marks of a code of dots and dashes. */
export const marks = ["dot", "dash"] as const;
export type Mark = (typeof marks)[number];

/** How a sign looks: a shape of a colour, an arrow, a digit, a dot or a dash. */
export type Sign =
  | { readonly shape: Shape; readonly color: (typeof colors)[number] }
  | { readonly arrow: Arrow }
  | { readonly digit: number }
  | { readonly mark: Mark };

/** The fewest and the most signs a scene names. */
export const minSigns = 2;
export const maxSigns = 8;

/**
 * The longest ID of a sign. No state names a sign, so the line's limit for a thing's ID, which
 * keeps a state short, does not bind it: "triangle-purple" is a sign's name as a key reads.
 */
export const maxSignId = 16;

type Schema = { readonly [keyword: string]: Json };

/** A sign as the scene gives it, or undefined with its errors added. */
function readSign(value: unknown, path: string, errors: SceneError[]): Sign | undefined {
  const before = errors.length;
  const has = (name: string) => isObject(value) && Object.hasOwn(value, name);
  if (has("shape")) {
    const look = readLook(value, path, errors, []);
    return look === undefined || !("shape" in look) ? undefined : look;
  }
  if (has("arrow")) {
    const o = object(value, path, errors, ["arrow"]);
    const arrow = string(o?.arrow, pointer(path, "arrow"), errors, arrows, arrows.join(", "));
    return arrow === undefined || errors.length > before ? undefined : { arrow: arrow as Arrow };
  }
  if (has("digit")) {
    const o = object(value, path, errors, ["digit"]);
    const digit = integer(o?.digit, pointer(path, "digit"), errors, 0, 9);
    return digit === undefined || errors.length > before ? undefined : { digit };
  }
  if (has("mark")) {
    const o = object(value, path, errors, ["mark"]);
    const mark = string(o?.mark, pointer(path, "mark"), errors, marks, marks.join(" or "));
    return mark === undefined || errors.length > before ? undefined : { mark: mark as Mark };
  }
  errors.push({ path, message: "a sign: a shape of a colour, an arrow, a digit or a mark" });
  return undefined;
}

/** A sign's look as one text, the same for two signs alike, whatever the order of its members. */
const lookText = (sign: Sign): string =>
  "shape" in sign ? `${sign.shape} ${sign.color}` : JSON.stringify(sign);

/**
 * The signs a scene names, by their IDs, or undefined with their errors added: 2 to 8, each ID in
 * kebab-case, no two alike, since a code is read by how its signs look.
 */
export function readSigns(
  value: unknown,
  errors: SceneError[],
): ReadonlyMap<string, Sign> | undefined {
  const path = "/signs";
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return undefined;
  }
  const before = errors.length;
  const ids = Object.keys(value);
  if (ids.length < minSigns || ids.length > maxSigns) {
    errors.push({ path, message: `${minSigns} to ${maxSigns} signs` });
  }
  const signs = new Map<string, Sign>();
  const seen = new Set<string>();
  for (const id of ids) {
    const at = pointer(path, id);
    if (id.search(idPattern) === -1 || id.length > maxSignId) {
      errors.push({ path: at, message: `an ID in kebab-case, at most ${maxSignId} characters` });
      continue;
    }
    const sign = readSign(value[id], at, errors);
    if (sign === undefined) continue;
    if (seen.has(lookText(sign))) {
      errors.push({ path: at, message: "a sign that looks like no sign before it" });
      continue;
    }
    seen.add(lookText(sign));
    signs.set(id, sign);
  }
  return errors.length > before ? undefined : signs;
}

/** The forms of a sign in the kind's schema, for a oneOf: the line's shape and the kind's own. */
export function signForms(): Schema[] {
  return [
    lookForm(
      "A shape of a colour, as a row of shapes has it.",
      {
        shape: { description: "The shape.", enum: [...shapes] },
        color: { description: "The colour.", enum: [...colors] },
      },
      ["shape", "color"],
    ),
    lookForm("An arrow.", { arrow: { description: "Where it points.", enum: [...arrows] } }, [
      "arrow",
    ]),
    lookForm(
      "A digit.",
      { digit: { description: "The digit.", type: "integer", minimum: 0, maximum: 9 } },
      ["digit"],
    ),
    lookForm("A dot or a dash.", { mark: { description: "Which mark.", enum: [...marks] } }, [
      "mark",
    ]),
  ];
}
