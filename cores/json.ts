// Reading a scene's JSON by hand, as the kind's schema has it, with no validator at run time. Each
// reader takes a value and the JSON Pointer of where it stands in the scene, adds an error for
// each thing wrong with it to the list it is given, rather than stopping at the first, and gives
// the value read, or undefined where it could not read it.
import type { SceneError } from "./kind.js";

/** An object read from JSON: its members by name. */
export type Members = Readonly<Record<string, unknown>>;

/** The JSON Pointer of a member or an item under the one at path, with ~ and / escaped. */
export function pointer(path: string, member: string | number): string {
  return `${path}/${String(member).replaceAll("~", "~0").replaceAll("/", "~1")}`;
}

/** Whether a value is an object as JSON has one: no array, no null, no instance of a class. */
export function isObject(value: unknown): value is Members {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * An object whose members are fixed: each required one present, and none the schema does not
 * name, as a schema's place closed by unevaluatedProperties has it. A member too many is named
 * and the object still given, so that the rest of it is read and its errors named as well; a
 * member missing gives no object.
 */
export function object(
  value: unknown,
  path: string,
  errors: SceneError[],
  required: readonly string[],
  optional: readonly string[] = [],
): Members | undefined {
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return undefined;
  }
  let complete = true;
  for (const name of required) {
    if (!Object.hasOwn(value, name)) {
      errors.push({ path, message: `the member "${name}" is missing` });
      complete = false;
    }
  }
  for (const name of Object.keys(value)) {
    if (!required.includes(name) && !optional.includes(name)) {
      errors.push({ path: pointer(path, name), message: "no member of this name is allowed here" });
    }
  }
  return complete ? value : undefined;
}

/** An object whose member names are data, as a schema's map with propertyNames has it. */
export function map(value: unknown, path: string, errors: SceneError[]): Members | undefined {
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return undefined;
  }
  return value;
}

/** A whole number from min to max, both included. */
export function integer(
  value: unknown,
  path: string,
  errors: SceneError[],
  min: number,
  max: number,
): number | undefined {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    errors.push({ path, message: `a whole number from ${min} to ${max}` });
    return undefined;
  }
  return value;
}

/**
 * A string that the pattern matches, or one of a list. The pattern is anchored by its caller;
 * search reads it from the start each time, whatever its flags, where test would carry on from the
 * last match of a global one.
 */
export function string(
  value: unknown,
  path: string,
  errors: SceneError[],
  allowed: RegExp | readonly string[],
  what: string,
): string | undefined {
  const ok =
    typeof value === "string" &&
    (allowed instanceof RegExp ? value.search(allowed) !== -1 : allowed.includes(value));
  if (!ok) {
    errors.push({ path, message: what });
    return undefined;
  }
  return value as string;
}

/** An array of at least min items and at most max. */
export function array(
  value: unknown,
  path: string,
  errors: SceneError[],
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
): readonly unknown[] | undefined {
  if (!Array.isArray(value) || value.length < min || value.length > max) {
    const count =
      min === max
        ? `exactly ${min}`
        : max === Number.MAX_SAFE_INTEGER
          ? `at least ${min}`
          : `${min} to ${max}`;
    errors.push({ path, message: `an array of ${count} items` });
    return undefined;
  }
  return value;
}
