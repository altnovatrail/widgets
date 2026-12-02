// The shell's file of handles and the schema of every widget's: the file is what the shell runs,
// keeps the schema and the conventions of the module format's schemas, and the show handles come
// from the module the check of imports holds.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { expect, test } from "vitest";
import { conventions } from "../scripts/schema-conventions.ts";
import file from "./handles.json" with { type: "json" };
import { Handles, shellHandles } from "./handles.ts";
import * as show from "./show.ts";
import type { HandleSpec } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const schema = JSON.parse(
  readFileSync(new URL("../cores/handles.schema.json", import.meta.url), "utf8"),
) as Node;

test("the schema of a file of handles keeps the conventions of the format's schemas", () => {
  expect(conventions(schema)).toEqual([]);
});

test("the shell's file passes the schema, each name once, each schema of arguments closed", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  const validate = ajv.compile(schema);
  expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
  const names = file.handles.map((handle) => handle.name);
  expect(new Set(names).size).toBe(names.length);
  for (const handle of file.handles) {
    expect(conventions(handle.inputSchema as Node), handle.name).toEqual([]);
    ajv.compile(handle.inputSchema);
  }
  // Built, the shell's handles read every schema of arguments on the device.
  expect(new Handles({ camera: true }).list().map((handle) => handle.name)).toEqual(names);
});

test("the schema refuses a handle of no class, an open name and arguments of no object", () => {
  const validate = new Ajv2020({ strict: true, strictTypes: false }).compile(schema);
  const [first] = file.handles;
  for (const broken of [
    { ...first, class: "move" },
    { ...first, name: "Fold" },
    { ...first, inputSchema: { type: "array", unevaluatedProperties: false } },
    { ...first, inputSchema: { type: "object" } },
    { ...first, title: "Highlight" },
  ]) {
    expect(validate({ handles: [broken] }), JSON.stringify(broken)).toBe(false);
  }
});

test("the shell runs the handles of its file, camera only for a kind that has one", () => {
  const spec = ({ name, description, inputSchema, class: c }: HandleSpec) => ({
    name,
    description,
    inputSchema,
    class: c,
  });
  expect(shellHandles(true).map(spec)).toEqual((file.handles as HandleSpec[]).map(spec));
  expect(shellHandles(false).map((handle) => handle.name)).not.toContain("camera");
});

test("every show handle of the shell comes from its module of show handles", () => {
  const exported = new Set<unknown>(Object.values(show));
  for (const handle of shellHandles(true)) {
    expect(exported.has(handle), handle.name).toBe(handle.class === "show");
  }
  expect(() => show.spec("fold")).toThrow(/no handle fold/);
});
