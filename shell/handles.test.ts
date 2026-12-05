// The shell's file of handles: it is what the shell runs, passes the widget protocol's schema of a
// kind's handles file, which takes spec's examples and refuses what the shell rests on, and the
// conventions of the module format's schemas; the show handles come from the module the check of
// imports holds.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { expect, test } from "vitest";
import { parse } from "yaml";
import { conventions } from "../scripts/schema-conventions.ts";
import file from "./handles.json" with { type: "json" };
import { Handles, shellHandles } from "./handles.ts";
import * as show from "./show.ts";
import type { HandleSpec } from "./widget.ts";

type Node = { readonly [keyword: string]: unknown };
const schema = JSON.parse(
  readFileSync(new URL("../widget-protocol/schemas/handles.schema.json", import.meta.url), "utf8"),
) as Node;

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

test("the schema takes spec's valid examples and refuses its invalid ones", () => {
  const validate = new Ajv2020({ strict: true, strictTypes: false }).compile(schema);
  for (const kind of ["valid", "invalid"]) {
    const folder = new URL(`../widget-protocol/examples/handles/${kind}/`, import.meta.url);
    const files = readdirSync(folder).filter((name) => name.endsWith(".yaml"));
    expect(files.length, kind).toBeGreaterThan(0);
    for (const name of files) {
      expect(validate(parse(readFileSync(new URL(name, folder), "utf8"))), name).toBe(
        kind === "valid",
      );
    }
  }
});

// What the shell and the server rest on, held should a later copy of the protocol loosen it.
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
