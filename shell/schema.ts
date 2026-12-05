// A reader of the protocol's JSON Schemas on the device, with no validator at run time: it takes
// the keywords of JSON Schema 2020-12 that the protocol's schemas use, and refuses any other when
// it is built, so that a schema it cannot read fails at once rather than passing every message.
// The tests hold it to Ajv on every example of the protocol and on messages made from them.

/** A schema, or a place in one: an object of keywords, or true or false. */
type Node = boolean | { readonly [keyword: string]: unknown };

// Keywords that only describe: they never fail a value.
const notes = new Set(["$schema", "$id", "$defs", "$comment", "title", "description"]);

// Keywords that check a value, each read below.
const checks = new Set([
  "$ref",
  "type",
  "const",
  "enum",
  "oneOf",
  "not",
  "properties",
  "required",
  "additionalProperties",
  "propertyNames",
  "minProperties",
  "dependentRequired",
  "unevaluatedProperties",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "minLength",
  "maxLength",
  "pattern",
  "items",
  "minItems",
  "maxItems",
  "uniqueItems",
]);

// The deepest a message nests: a message deeper than this is no message the protocol sends, and
// reading it would only cost the widget its stack.
const maxDepth = 64;

/** Whether a value is JSON: plain objects and arrays, finite numbers, strings, booleans and null. */
export function isJson(value: unknown, depth = 0): boolean {
  if (depth > maxDepth) return false;
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) {
    // A sparse array's holes are no JSON, and every reads none of them.
    return (
      Object.keys(value).length === value.length &&
      value.every((item: unknown) => isJson(item, depth + 1))
    );
  }
  if (isPlainObject(value)) {
    return Object.values(value).every((item) => isJson(item, depth + 1));
  }
  return false;
}

function isPlainObject(value: unknown): value is { readonly [member: string]: unknown } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => equal(item, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]))
    );
  }
  return false;
}

function pointer(path: string, member: string | number): string {
  return `${path}/${String(member).replaceAll("~", "~0").replaceAll("/", "~1")}`;
}

function typed(value: unknown, type: string): boolean {
  switch (type) {
    case "null":
      return value === null;
    case "boolean":
      return typeof value === "boolean";
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number";
    case "integer":
      return Number.isInteger(value);
    case "array":
      return Array.isArray(value);
    case "object":
      return isPlainObject(value);
    default:
      throw new Error(`the reader of schemas knows no type ${type}`);
  }
}

/** The members of an object a place evaluated, for unevaluatedProperties; null where it failed. */
type Evaluated = Set<string> | null;

/**
 * The protocol's schemas, read by their $id. Each check gives the errors of a value as a validator
 * writes them, `<keyword> at #<JSON Pointer>`, none where the value passes.
 */
export class Schemas {
  readonly #byId = new Map<string, Node>();
  readonly #patterns = new Map<string, RegExp>();

  constructor(schemas: readonly object[]) {
    for (const schema of schemas) {
      const id = (schema as { $id?: unknown }).$id;
      if (typeof id !== "string") throw new Error("a schema read on the device names its $id");
      this.#byId.set(id, schema as Node);
    }
    for (const [id, schema] of this.#byId) this.#known(schema, id, "");
  }

  /**
   * The errors of a value against the place a reference names, an $id with a JSON Pointer; a
   * closed place takes no member it does not evaluate, as the root of a side's messages closes
   * each of them. A value that is no JSON fails whatever the place says.
   */
  errors(ref: string, value: unknown, closed = false): readonly string[] {
    const errors: string[] = [];
    const [node, base] = this.#resolve(ref, ref);
    if (!isJson(value)) {
      errors.push("type at #");
      return errors;
    }
    this.#check(
      closed ? { $ref: ref, unevaluatedProperties: false } : node,
      base,
      value,
      "",
      errors,
    );
    return errors;
  }

  // Every keyword of every place is one this reader reads, every reference leads somewhere, and
  // every pattern compiles.
  #known(node: Node, base: string, at: string): void {
    if (typeof node === "boolean") return;
    for (const [keyword, inner] of Object.entries(node)) {
      const here = `${base}#${at}/${keyword}`;
      if (!notes.has(keyword) && !checks.has(keyword)) {
        throw new Error(`the reader of schemas knows no keyword ${keyword}, at ${here}`);
      }
      if (keyword === "$ref") this.#resolve(String(inner), base);
      if (keyword === "pattern") this.#pattern(String(inner));
      if (keyword === "type") {
        for (const type of [inner].flat()) typed(null, String(type));
      }
      if (["$defs", "properties"].includes(keyword)) {
        for (const [name, sub] of Object.entries(inner as object)) {
          this.#known(sub as Node, base, `${at}/${keyword}/${name}`);
        }
      }
      if (keyword === "oneOf") {
        (inner as Node[]).forEach((sub, i) => {
          this.#known(sub, base, `${at}/oneOf/${i}`);
        });
      }
      if (
        ["not", "items", "additionalProperties", "propertyNames", "unevaluatedProperties"].includes(
          keyword,
        )
      ) {
        this.#known(inner as Node, base, `${at}/${keyword}`);
      }
    }
  }

  #pattern(source: string): RegExp {
    let found = this.#patterns.get(source);
    if (found === undefined) {
      found = new RegExp(source, "u");
      this.#patterns.set(source, found);
    }
    return found;
  }

  // The place a reference names, resolved against the $id of the schema it stands in, and the $id
  // of the schema that holds the place.
  #resolve(ref: string, base: string): [Node, string] {
    const url = new URL(ref, base);
    const fragment = decodeURIComponent(url.hash.slice(1));
    url.hash = "";
    const id = url.href;
    let node: unknown = this.#byId.get(id);
    if (node === undefined) throw new Error(`no schema read has the $id ${id}`);
    if (fragment !== "") {
      if (!fragment.startsWith("/")) throw new Error(`a reference names a JSON Pointer: ${ref}`);
      for (const part of fragment.slice(1).split("/")) {
        const name = part.replaceAll("~1", "/").replaceAll("~0", "~");
        node = isPlainObject(node) && Object.hasOwn(node, name) ? node[name] : undefined;
        if (node === undefined) throw new Error(`a reference leads nowhere: ${ref} from ${base}`);
      }
    }
    if (typeof node !== "boolean" && !isPlainObject(node)) {
      throw new Error(`a reference leads to no schema: ${ref} from ${base}`);
    }
    return [node, id];
  }

  // Checks a value at a place, adds its errors, and gives the members of an object it evaluated,
  // as unevaluatedProperties reads them, or null where the value fails.
  #check(node: Node, base: string, value: unknown, path: string, errors: string[]): Evaluated {
    if (node === true) return new Set();
    if (node === false) {
      errors.push(`false schema at #${path}`);
      return null;
    }
    const before = errors.length;
    const fail = (keyword: string): void => {
      errors.push(`${keyword} at #${path}`);
    };
    const evaluated = new Set<string>();
    const object = isPlainObject(value) ? value : undefined;

    if (node.$ref !== undefined) {
      const [target, targetBase] = this.#resolve(String(node.$ref), base);
      const inner = this.#check(target, targetBase, value, path, errors);
      for (const name of inner ?? []) evaluated.add(name);
    }

    if (node.type !== undefined) {
      const types = [node.type].flat().map(String);
      if (!types.some((type) => typed(value, type))) fail("type");
    }
    if (node.const !== undefined && !equal(value, node.const)) fail("const");
    if (node.enum !== undefined && !(node.enum as unknown[]).some((item) => equal(value, item))) {
      fail("enum");
    }

    if (node.oneOf !== undefined) {
      const passed: Set<string>[] = [];
      const branchErrors: string[] = [];
      for (const branch of node.oneOf as Node[]) {
        const inner = this.#check(branch, base, value, path, branchErrors);
        if (inner !== null) passed.push(inner);
      }
      if (passed.length === 1) {
        for (const name of passed[0] ?? []) evaluated.add(name);
      } else {
        if (passed.length === 0) errors.push(...branchErrors);
        fail("oneOf");
      }
    }
    if (node.not !== undefined && this.#check(node.not as Node, base, value, path, []) !== null) {
      fail("not");
    }

    if (typeof value === "number") {
      if (typeof node.minimum === "number" && value < node.minimum) fail("minimum");
      if (typeof node.maximum === "number" && value > node.maximum) fail("maximum");
      if (typeof node.exclusiveMinimum === "number" && value <= node.exclusiveMinimum) {
        fail("exclusiveMinimum");
      }
    }

    if (typeof value === "string") {
      // A length counts code points, as JSON Schema has it, not the units of UTF-16.
      const length = [...value].length;
      if (typeof node.minLength === "number" && length < node.minLength) fail("minLength");
      if (typeof node.maxLength === "number" && length > node.maxLength) fail("maxLength");
      if (typeof node.pattern === "string" && !this.#pattern(node.pattern).test(value)) {
        fail("pattern");
      }
    }

    if (Array.isArray(value)) {
      if (node.items !== undefined) {
        value.forEach((item: unknown, i) => {
          this.#check(node.items as Node, base, item, pointer(path, i), errors);
        });
      }
      if (typeof node.minItems === "number" && value.length < node.minItems) fail("minItems");
      if (typeof node.maxItems === "number" && value.length > node.maxItems) fail("maxItems");
      if (
        node.uniqueItems === true &&
        value.some((item: unknown, i) => value.slice(0, i).some((other) => equal(item, other)))
      ) {
        fail("uniqueItems");
      }
    }

    if (object !== undefined) {
      const names = Object.keys(object);
      const properties = (node.properties ?? {}) as { readonly [name: string]: Node };
      for (const name of names) {
        if (Object.hasOwn(properties, name)) {
          this.#check(properties[name] as Node, base, object[name], pointer(path, name), errors);
          evaluated.add(name);
        } else if (node.additionalProperties !== undefined) {
          const place = pointer(path, name);
          const inner = this.#check(
            node.additionalProperties as Node,
            base,
            object[name],
            place,
            [],
          );
          if (inner === null) fail("additionalProperties");
          evaluated.add(name);
        }
        if (node.propertyNames !== undefined) {
          const inner = this.#check(node.propertyNames as Node, base, name, path, []);
          if (inner === null) fail("propertyNames");
        }
      }
      for (const name of (node.required ?? []) as string[]) {
        if (!Object.hasOwn(object, name)) fail("required");
      }
      if (typeof node.minProperties === "number" && names.length < node.minProperties) {
        fail("minProperties");
      }
      for (const [name, needs] of Object.entries(node.dependentRequired ?? {})) {
        if (
          Object.hasOwn(object, name) &&
          !(needs as string[]).every((n) => Object.hasOwn(object, n))
        ) {
          fail("dependentRequired");
        }
      }
      if (node.unevaluatedProperties !== undefined && errors.length === before) {
        for (const name of names) {
          if (evaluated.has(name)) continue;
          const place = pointer(path, name);
          if (
            this.#check(node.unevaluatedProperties as Node, base, object[name], place, []) === null
          ) {
            fail("unevaluatedProperties");
          }
          evaluated.add(name);
        }
      }
    }

    return errors.length === before ? evaluated : null;
  }
}
