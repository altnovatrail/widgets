import { describe, expect, test } from "vitest";
import { protocolTypes, type SchemaFile } from "./protocol-types.ts";

const id = (file: string, version = "0.1"): string =>
  `https://altnovatrail.github.io/spec/widget-protocol/${version}/${file}`;
const one = (defs: Record<string, unknown>, root: Record<string, unknown> = {}): SchemaFile[] => [
  { file: "a.schema.json", schema: { $id: id("a.schema.json"), ...root, $defs: defs } },
  { file: "other.schema.json", schema: { $id: id("other.schema.json"), $defs: { ext: {} } } },
];
const object = (rest: Record<string, unknown>) => ({
  x: { type: "object", properties: { a: {}, b: {}, c: {} }, ...rest },
});

describe("the types of the protocol", () => {
  test("type each shape the schemas use", () => {
    const text = protocolTypes(
      one(
        {
          list: { type: "array", items: { oneOf: [{ type: "string" }, { type: "null" }] } },
          names: { type: "array", items: { $ref: "#/$defs/name" } },
          name: { type: "string", pattern: "^[a-z]+$" },
          map: { type: "object", additionalProperties: { type: "integer" } },
          free: { type: "object" },
          any: { description: "Anything." },
          either: { type: ["integer", "string"] },
          gone: {
            type: "object",
            properties: { a: { const: 1 }, b: { enum: ["x", "y"] }, c: {} },
            required: ["a"],
            not: { required: ["c"] },
          },
        },
        {
          type: "object",
          oneOf: [{ $ref: "#/$defs/gone" }, { $ref: "other.schema.json#/$defs/ext" }],
        },
      ),
    );
    expect(text).toContain('export const protocolVersion = "0.1";');
    expect(text).toContain("export type A = Gone | Ext;");
    expect(text).toContain("export type List = (string | null)[];");
    expect(text).toContain("export type Names = Name[];");
    expect(text).toContain("export type Map = { [key: string]: number };");
    expect(text).toContain("export type Free = { [key: string]: Json };");
    expect(text).toContain("/** Anything. */\nexport type Any = Json;");
    expect(text).toContain("export type Either = number | string;");
    expect(text).toContain('  a: 1;\n  b?: "x" | "y";\n  c?: Json;\n} & { c?: never };');
  });

  test("refuse a keyword they cannot type", () => {
    expect(() => protocolTypes(one({ x: { allOf: [] } }))).toThrow("the keyword allOf");
    expect(() => protocolTypes(one({ x: { $ref: "#/$defs/y", type: "string" } }))).toThrow(
      "$ref beside",
    );
    expect(() => protocolTypes(one({ x: { $ref: "y.json" } }))).toThrow("$ref to no definition");
    expect(() => protocolTypes(one({ x: { type: "string", required: ["a"] } }))).toThrow(
      "outside one",
    );
    expect(() => protocolTypes(one({ x: { type: "array" } }))).toThrow("a shape with no type");
    expect(() =>
      protocolTypes(
        one({ x: { type: "object", properties: {}, additionalProperties: { type: "string" } } }),
      ),
    ).toThrow("members beside additionalProperties");
    expect(() =>
      protocolTypes(one({ x: { type: "object", properties: {}, not: { type: "string" } } })),
    ).toThrow("not of anything but one required member");
    expect(() => protocolTypes(one(object({ not: { required: ["a", "b"] } })))).toThrow(
      "not of anything but one required member",
    );
    expect(() => protocolTypes(one(object({ required: ["d"] })))).toThrow(
      "d is required and not declared",
    );
    expect(() =>
      protocolTypes(one(object({ oneOf: [{ required: ["a"] }, { required: ["b", "c"] }] }))),
    ).toThrow("not tied by dependentRequired");
    expect(() => protocolTypes(one(object({ oneOf: [{}, { required: ["a"] }] })))).toThrow(
      "members beside oneOf of whole branches",
    );
    expect(() => protocolTypes(one({ x: { type: "object", required: ["a"] } }))).toThrow(
      "members named with none declared",
    );
    expect(() => protocolTypes(one({ x: { enum: [] } }))).toThrow("a shape with no type");
    expect(() => protocolTypes(one({ x: { $ref: "#/$defs/y" } }))).toThrow("$ref to no definition");
    expect(() => protocolTypes(one({ x: { $ref: "b.schema.json#/$defs/x" } }))).toThrow(
      "$ref to no definition",
    );
  });

  test("type members that exclude each other, tied by dependentRequired", () => {
    const text = protocolTypes(
      one(
        object({
          oneOf: [{ required: ["a"] }, { required: ["b", "c"] }],
          dependentRequired: { b: ["c"], c: ["b"] },
        }),
      ),
    );
    expect(text).toContain(
      "} & ({ a: unknown; b?: never; c?: never } | { b: unknown; c: unknown; a?: never });",
    );
  });

  test("refuse a type named twice, an $id that names another file, and two versions", () => {
    const b = (version: string, defs: Record<string, unknown>): SchemaFile => ({
      file: "b.schema.json",
      schema: { $id: id("b.schema.json", version), $defs: defs },
    });
    expect(() => protocolTypes([...one({ x: {} }), b("0.1", { x: {} })])).toThrow(
      "the type X is a.schema.json's too",
    );
    expect(() => protocolTypes([...one({ x: {} }), b("0.2", { y: {} })])).toThrow(
      "2 versions of the protocol",
    );
    expect(() =>
      protocolTypes([{ file: "c.schema.json", schema: { $id: id("b.schema.json") } }]),
    ).toThrow("an $id that does not name the file");
  });
});
