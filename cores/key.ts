import type { Json } from "./kind.js";

/**
 * The canonical key of a JSON value: equal values, whatever the order of their objects' members,
 * give one string, the same in every engine. Members are sorted by UTF-16 code units, never by a
 * locale. A number that is not a safe integer throws a RangeError: a kind's rules are exact, so a
 * fraction in a state is a fault of the kind, and two floating-point results that print alike
 * need not be equal.
 */
export function canonicalKey(value: Json): string {
  switch (typeof value) {
    case "string":
      return quoted(value);
    case "boolean":
      return value ? "true" : "false";
    case "number":
      if (!Number.isSafeInteger(value)) {
        throw new RangeError(`not a safe integer in a state: ${String(value)}`);
      }
      // -0 prints as 0, so the two are one key, as JSON has them.
      return JSON.stringify(value);
    case "object":
      if (value === null) {
        return "null";
      }
      if (Array.isArray(value)) {
        return arrayKey(value);
      }
      // A Map, a Set, a Date or a class's object would key by its own members alone, often as {}.
      if (isPlain(value)) {
        return objectKey(value as { readonly [name: string]: Json });
      }
  }
  throw new RangeError(`not a JSON value in a state: ${typeof value}`);
}

function arrayKey(value: readonly Json[]): string {
  // By index, not by map, which skips a hole: an array with one would key as a shorter one.
  let key = "[";
  for (let index = 0; index < value.length; index++) {
    key += (index === 0 ? "" : ",") + canonicalKey(defined(value[index], String(index)));
  }
  return `${key}]`;
}

function objectKey(object: { readonly [name: string]: Json }): string {
  const names = Object.keys(object);
  // A kind most often builds its objects in that order already, and a check costs less than a sort.
  if (!inOrder(names)) {
    names.sort(byCodeUnits);
  }
  let key = "{";
  for (let index = 0; index < names.length; index++) {
    const name = names[index] as string;
    const member = canonicalKey(defined(object[name], name));
    key += `${index === 0 ? "" : ","}${quoted(name)}:${member}`;
  }
  return `${key}}`;
}

function inOrder(names: readonly string[]): boolean {
  for (let index = 1; index < names.length; index++) {
    if ((names[index - 1] as string) > (names[index] as string)) {
      return false;
    }
  }
  return true;
}

// The order of sort() with no compare function, spelled out: localeCompare would give each
// engine's locale its own key. An object's member names are distinct, so none compare equal.
function byCodeUnits(a: string, b: string): number {
  return a < b ? -1 : 1;
}

function isPlain(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function defined(value: Json | undefined, name: string): Json {
  if (value === undefined) {
    throw new RangeError(`not a JSON value in a state: ${name} is undefined`);
  }
  return value;
}

// A name of printable ASCII with no quote and no backslash is written by JSON as it is, in quotes.
function quoted(name: string): string {
  for (let index = 0; index < name.length; index++) {
    const code = name.charCodeAt(index);
    if (code < 0x20 || code > 0x7e || code === 0x22 || code === 0x5c) {
      return JSON.stringify(name);
    }
  }
  return `"${name}"`;
}
