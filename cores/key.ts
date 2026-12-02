import type { Json } from "./kind.js";

/**
 * The canonical key of a JSON value: equal values, whatever the order of their objects' members,
 * give one string, the same in every engine. Members are sorted by UTF-16 code units, never by a
 * locale. A number that is not a safe integer throws a RangeError: a kind's rules are exact, so a
 * fraction in a state is a fault of the kind, and two floating-point results that print alike
 * need not be equal.
 */
export function canonicalKey(value: Json): string {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`not a safe integer in a state: ${String(value)}`);
    }
    // -0 prints as 0, so the two are one key, as JSON has them.
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    // By index, not by map, which skips a hole: an array with one would key as a shorter one.
    const items: string[] = [];
    for (let index = 0; index < value.length; index++) {
      items.push(canonicalKey(defined(value[index], String(index))));
    }
    return `[${items.join(",")}]`;
  }
  // A Map, a Set, a Date or a class's object would key by its own members alone, often as {}.
  if (typeof value === "object" && isPlain(value)) {
    const object = value as { readonly [name: string]: Json };
    const members = Object.keys(object)
      .sort(byCodeUnits)
      .map((name) => `${JSON.stringify(name)}:${canonicalKey(defined(object[name], name))}`);
    return `{${members.join(",")}}`;
  }
  throw new RangeError(`not a JSON value in a state: ${typeof value}`);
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
