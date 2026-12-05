// The shell's reader of the protocol's schemas, held to Ajv: on every example of the protocol and
// on messages made from each valid one by taking a member away, adding one, or changing a value.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { envelopeRef, schemas } from "./protocol.ts";
import { isJson, Schemas } from "./schema.ts";

const read = (url: URL): unknown => JSON.parse(readFileSync(url, "utf8"));
const stems = ["envelope", "common", "to-widget", "to-host"];
const files = stems.map(
  (stem) =>
    read(new URL(`../widget-protocol/schemas/${stem}.schema.json`, import.meta.url)) as object,
);
const base = envelopeRef.slice(0, envelopeRef.lastIndexOf("/") + 1);

const ajv = new Ajv2020({
  strict: true,
  strictTypes: false,
  strictRequired: false,
  allErrors: true,
});
for (const schema of files) ajv.addSchema(schema);

// The same check by Ajv: a place closed as the root of its side closes it.
const compiled = new Map<string, ValidateFunction>();
// Ajv's errors of the last check of a place, as an invalid example names one.
const ajvErrors = (ref: string): string[] =>
  (compiled.get(ref)?.errors ?? []).map((e) => `${e.keyword} at #${e.instancePath}`);
const byAjv = (ref: string, value: unknown): boolean => {
  let check = compiled.get(ref);
  if (check === undefined) {
    check = ajv.compile({ $ref: ref, unevaluatedProperties: false });
    compiled.set(ref, check);
  }
  return check(value);
};

type Example = { message: unknown; error?: string };
// spec's examples of each message a root takes: widget-protocol/examples/<stem>/valid/ and
// invalid/, each file named by its message's definition in kebab-case and a number, an invalid
// one's first line the error a validator gives.
const examples = (stem: string) => {
  const root = files[stems.indexOf(stem)] as { oneOf: { $ref: string }[] };
  const refs = root.oneOf.map(({ $ref }) => new URL($ref, `${base}${stem}.schema.json`).href);
  const load = (kind: "valid" | "invalid"): [string, Example][] => {
    const folder = new URL(`../widget-protocol/examples/${stem}/${kind}/`, import.meta.url);
    return readdirSync(folder).map((file) => {
      const text = readFileSync(new URL(file, folder), "utf8");
      const error = /^# error: (.*)\n/.exec(text)?.[1];
      const name = file.replace(/-[0-9]+\.yaml$/, "").replaceAll("-", "_");
      return [name, { message: parse(text), ...(error === undefined ? {} : { error }) }];
    });
  };
  const valid = load("valid");
  const invalid = load("invalid");
  const messages = refs.map((ref) => {
    const name = ref.slice(ref.lastIndexOf("/") + 1);
    const of = (all: [string, Example][]) => all.filter(([n]) => n === name).map(([, e]) => e);
    return { ref, root: `${base}${stem}.schema.json`, valid: of(valid), invalid: of(invalid) };
  });
  const names = [...valid, ...invalid].map(([name]) => name);
  return { messages, names, refs };
};

// Every message made from a value by one change: a member taken away or added at each object, and
// each value swapped for one of every other type.
function variants(value: unknown): unknown[] {
  const others: unknown[] = [null, true, 0, -1, 1.5, 2 ** 53, "", "x", "B3", [], {}, [1, 1]];
  const found: unknown[] = others.filter(
    (other) => JSON.stringify(other) !== JSON.stringify(value),
  );
  if (Array.isArray(value)) {
    value.forEach((item, i) => {
      for (const changed of variants(item)) {
        found.push(value.map((other, j) => (j === i ? changed : other)));
      }
    });
    if (value.length > 0) found.push(value.slice(1), [...value, value[0]]);
  } else if (typeof value === "object" && value !== null) {
    const members = Object.entries(value);
    found.push({ ...value, extra: 1 });
    for (const [name, item] of members) {
      const { [name]: _, ...without } = value as Record<string, unknown>;
      found.push(without);
      for (const changed of variants(item)) found.push({ ...value, [name]: changed });
    }
  }
  return found;
}

describe.each(["envelope", "to-widget", "to-host"])("the messages of %s", (stem) => {
  const { messages, names, refs } = examples(stem);

  test("each have valid examples, and every example names one of them", () => {
    const defined = refs.map((ref) => ref.slice(ref.lastIndexOf("/") + 1));
    for (const name of names) expect(defined).toContain(name);
    for (const { ref, valid } of messages) expect(valid.length, ref).toBeGreaterThan(0);
  });

  describe.each(messages.map((e) => [e.ref.slice(e.ref.lastIndexOf("/") + 1), e]))(
    "%s",
    (_, { ref, root, valid, invalid }) => {
      test("pass where Ajv passes them, and fail with the error each invalid example names", () => {
        for (const { message } of valid) {
          expect(byAjv(ref, message)).toBe(true);
          expect(schemas.errors(ref, message, true)).toEqual([]);
          expect(schemas.errors(root, message)).toEqual([]);
        }
        for (const { message, error } of invalid) {
          expect(byAjv(ref, message)).toBe(false);
          expect(ajvErrors(ref)).toContain(error);
          expect(schemas.errors(ref, message, true)).toContain(error);
          expect(schemas.errors(root, message)).not.toEqual([]);
        }
      });

      test("are read as Ajv reads every message one change away from a valid one", () => {
        for (const { message } of valid) {
          for (const variant of variants(message)) {
            const ours = schemas.errors(ref, variant, true).length === 0;
            expect(ours, JSON.stringify(variant)).toBe(byAjv(ref, variant));
          }
        }
      });
    },
  );
});

describe("the reader", () => {
  test("takes JSON alone", () => {
    expect(isJson({ a: [1, "b", null, true, { c: -2.5 }] })).toBe(true);
    for (const value of [
      undefined,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      1n,
      new Date(0),
      new Map(),
      [undefined],
      { a: undefined },
      // biome-ignore lint/suspicious/noSparseArray: a hole of an array is no JSON.
      [, 1],
      () => 1,
    ]) {
      expect(isJson(value), String(value)).toBe(false);
    }
    let deep: unknown = 1;
    for (let i = 0; i < 100; i += 1) deep = [deep];
    expect(isJson(deep)).toBe(false);
    expect(
      schemas.errors(envelopeRef, { jsonrpc: "2.0", method: "x", params: { d: new Date(0) } }),
    ).toEqual(["type at #"]);
  });

  test("counts the length of a string in code points", () => {
    const one = new Schemas([{ $id: "https://example.org/s.json", type: "string", maxLength: 1 }]);
    expect(one.errors("https://example.org/s.json", "😀")).toEqual([]);
    expect(one.errors("https://example.org/s.json", "ab")).toEqual(["maxLength at #"]);
  });

  test("counts the items of an array within its least and its most", () => {
    const id = "https://example.org/s.json";
    const s = new Schemas([{ $id: id, type: "array", minItems: 1, maxItems: 2 }]);
    expect(s.errors(id, [1, 2])).toEqual([]);
    expect(s.errors(id, [])).toEqual(["minItems at #"]);
    expect(s.errors(id, [1, 2, 3])).toEqual(["maxItems at #"]);
  });

  test("compares arrays and objects by their members", () => {
    const id = "https://example.org/s.json";
    const s = new Schemas([{ $id: id, type: "array", uniqueItems: true }]);
    expect(s.errors(id, [{ a: [1] }, { a: [1] }])).toEqual(["uniqueItems at #"]);
    expect(
      s.errors(id, [{ a: [1] }, { a: [2] }, { b: [1] }, { a: [1], b: 1 }, [1], [1, 2]]),
    ).toEqual([]);
  });

  test("refuses a schema with a keyword it does not read, rather than passing every value", () => {
    expect(() => new Schemas([{ $id: "https://example.org/s.json", maxProperties: 1 }])).toThrow(
      /no keyword maxProperties/,
    );
    expect(() => new Schemas([{ $id: "https://example.org/s.json", type: "decimal" }])).toThrow(
      /no type decimal/,
    );
    expect(() => new Schemas([{ title: "no $id" }])).toThrow(/\$id/);
  });

  test("refuses a reference that leads nowhere", () => {
    expect(() => new Schemas([{ $id: "https://example.org/s.json", $ref: "other.json" }])).toThrow(
      /no schema read/,
    );
    expect(
      () => new Schemas([{ $id: "https://example.org/s.json", $ref: "#/$defs/none" }]),
    ).toThrow(/leads nowhere/);
    expect(() => new Schemas([{ $id: "https://example.org/s.json", $ref: "#x" }])).toThrow(
      /JSON Pointer/,
    );
    expect(
      () =>
        new Schemas([{ $id: "https://example.org/s.json", $defs: { a: 1 }, $ref: "#/$defs/a" }]),
    ).toThrow(/no schema/);
  });

  test("reads true and false as schemas, and escaped names in a pointer", () => {
    const s = new Schemas([
      {
        $id: "https://example.org/s.json",
        $defs: { "a/b": true, never: false },
        properties: { x: { $ref: "#/$defs/a~1b" }, y: { $ref: "#/$defs/never" } },
      },
    ]);
    expect(s.errors("https://example.org/s.json", { x: 1 })).toEqual([]);
    expect(s.errors("https://example.org/s.json", { y: 1 })).toEqual(["false schema at #/y"]);
  });
});
