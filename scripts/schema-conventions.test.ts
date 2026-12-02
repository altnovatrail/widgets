import { describe, expect, test } from "vitest";
import { conventions } from "./schema-conventions.ts";

const root = (rest: Record<string, unknown>) => ({ description: "A root.", ...rest });

describe("the conventions of the module format's schemas", () => {
  test("refuse $ref beside oneOf or anyOf, and additionalProperties as false", () => {
    const value = { description: "A value.", $ref: "#/$defs/x", oneOf: [] };
    expect(conventions(root({ properties: { a: value }, $defs: { x: {} } }))).toContain(
      "/properties/a: $ref beside oneOf or anyOf",
    );
    expect(
      conventions(
        root({ type: "object", additionalProperties: false, unevaluatedProperties: false }),
      ),
    ).toContain(": additionalProperties as false");
  });

  test("follow a reference into another schema, and from there into its own definitions", () => {
    const other = { $defs: { outer: { $ref: "#/$defs/inner" }, inner: { type: "object" } } };
    const place = { description: "A member.", $ref: "other.schema.json#/$defs/outer" };
    const schema = root({ type: "object", properties: { a: place }, unevaluatedProperties: false });
    expect(conventions(schema, { "other.schema.json": other })).toEqual([
      "/properties/a: an object not closed at its place",
    ]);
    expect(conventions(schema)).toEqual([
      "/properties/a: $ref to no definition, other.schema.json#/$defs/outer",
    ]);
    expect(conventions(schema, { "another.schema.json": other })).toHaveLength(1);
  });
});
