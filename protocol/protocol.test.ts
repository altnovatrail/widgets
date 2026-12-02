// The draft of the widget protocol's schemas: they keep the conventions of the module format's
// schemas, each message has examples that pass and examples that fail where they say, and
// protocol/messages.ts is what scripts/protocol-types.ts writes from them.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { protocolTypes, type SchemaFile } from "../scripts/protocol-types.ts";
import { conventions } from "../scripts/schema-conventions.ts";

type Node = { readonly [keyword: string]: unknown };
const read = (url: URL): unknown => JSON.parse(readFileSync(url, "utf8"));

// The order the types are written in: the envelope, what the messages share, then each side.
const order = ["envelope", "common", "to-widget", "to-host"];
const files: SchemaFile[] = order.map((stem) => ({
  file: `${stem}.schema.json`,
  schema: read(new URL(`./schemas/${stem}.schema.json`, import.meta.url)) as Node,
}));
const byFile = Object.fromEntries(files.map(({ file, schema }) => [file, schema]));
const version = /\/protocol\/([0-9.]+)\//.exec(String(files[0]?.schema.$id))?.[1];
const base = `https://altnovatrail.github.io/widgets/protocol/${version}/`;

// Ajv compiles not and oneOf before properties, so its strict mode takes a member that a branch
// requires, and the place declares, for one declared nowhere: that check alone is off.
const ajv = new Ajv2020({
  strict: true,
  strictTypes: false,
  strictRequired: false,
  allErrors: true,
});
for (const { schema } of files) {
  ajv.addSchema(schema);
}

describe("the schemas", () => {
  test("are the files of protocol/schemas/, each named by the version of the draft", () => {
    expect(readdirSync(new URL("./schemas/", import.meta.url)).sort()).toEqual(
      files.map(({ file }) => file).sort(),
    );
    expect(version).toMatch(/^0\.[0-9]+$/);
    for (const { file, schema } of files) {
      expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
      expect(schema.$id).toBe(`${base}${file}`);
      expect(typeof schema.title).toBe("string");
    }
  });

  test.each(order)("%s keeps the conventions of the module format's schemas", (stem) => {
    expect(conventions(byFile[`${stem}.schema.json`] as Node, byFile)).toEqual([]);
  });

  test("refer to each other only by relative references to definitions", () => {
    const refs = JSON.stringify(files).match(/"\$ref":"[^"]*"/g) ?? [];
    for (const ref of refs) {
      expect(ref).toMatch(/^"\$ref":"([a-z-]+\.schema\.json)?#\/\$defs\/[a-z0-9_]+"$/);
    }
  });

  test("take a seed of every unsigned integer of 64 bits in decimal and nothing else", () => {
    const seed = ajv.compile({ $ref: `${base}common.schema.json#/$defs/seed` });
    const max = 2n ** 64n - 1n;
    const near = [0n, 1n, 9n, 10n, 10n ** 19n - 1n, 10n ** 19n, 10n ** 20n - 1n, 10n ** 20n];
    // Each digit of the largest seed one up and one down, where it stays a digit.
    for (let i = 0; i < 20; i += 1) {
      for (const step of [-1n, 1n]) {
        const digit = BigInt(String(max).charAt(i)) + step;
        if (digit >= 0n && digit <= 9n) {
          near.push(max + step * 10n ** BigInt(19 - i));
        }
      }
    }
    for (const n of [...near, max - 1n, max, max + 1n]) {
      expect(seed(String(n)), String(n)).toBe(n <= max);
    }
    for (const text of ["", "-1", "01", "1.0", "1e3", " 1"]) {
      expect(seed(text), text).toBe(false);
    }
  });
});

// The examples of a schema's messages: protocol/examples/<stem>/<definition>.json for each message
// its root takes, the definition named by the last part of its reference.
type Example = { description: string; message: unknown };
type Invalid = Example & { error: string };
type Examples = { valid: Example[]; invalid: Invalid[] };
const messages = (stem: string): Map<string, string> => {
  const root = byFile[`${stem}.schema.json`] as Node;
  const refs = ((root.oneOf ?? []) as Node[]).map((branch) => String(branch.$ref));
  return new Map(
    refs.map((ref) => [
      ref.slice(ref.lastIndexOf("/") + 1),
      `${base}${ref.startsWith("#") ? `${stem}.schema.json` : ""}${ref}`,
    ]),
  );
};
const said = (e: ErrorObject): string => `${e.keyword} at #${e.instancePath}`;

describe.each(["envelope", "to-widget", "to-host"])("the messages of %s", (stem) => {
  const root = ajv.getSchema(`${base}${stem}.schema.json`);
  const defs = messages(stem);

  test("each have their examples, and nothing else has", () => {
    const names = readdirSync(new URL(`./examples/${stem}/`, import.meta.url));
    expect(names.sort()).toEqual([...defs.keys()].map((name) => `${name}.json`).sort());
  });

  describe.each([...defs.keys()])("%s", (name) => {
    const examples = read(new URL(`./examples/${stem}/${name}.json`, import.meta.url)) as Examples;
    const message = ajv.compile({ $ref: defs.get(name), unevaluatedProperties: false });

    test("has valid examples and invalid ones, each with its description", () => {
      expect(Object.keys(examples).sort()).toEqual(["invalid", "valid"]);
      expect(examples.valid.length).toBeGreaterThan(0);
      expect(examples.invalid.length).toBeGreaterThan(0);
      for (const example of [...examples.valid, ...examples.invalid]) {
        expect(example.description).toMatch(/^[A-Za-z0-9].*\.$/);
      }
    });

    test.each(examples.valid.map((e) => [e.description, e.message]))("takes: %s", (_, value) => {
      expect(message(value), JSON.stringify(message.errors)).toBe(true);
      expect(root?.(value), JSON.stringify(root?.errors)).toBe(true);
    });

    test.each(examples.invalid.map((e) => [e.description, e.error, e.message]))(
      "refuses: %s",
      (_, error, value) => {
        expect(root?.(value)).toBe(false);
        expect(message(value)).toBe(false);
        expect((message.errors ?? []).map(said)).toContain(error);
      },
    );
  });
});

// The examples of init lay scenes of cells, so that a host's author can open them as they are.
test("the scenes init's examples take are scenes of cells", () => {
  const cells = new Ajv2020({ strict: false }).compile(
    read(new URL("../kinds/cells/cells.schema.json", import.meta.url)) as Node,
  );
  const examples = read(new URL("./examples/to-widget/init_request.json", import.meta.url)) as {
    valid: { message: { params: { scene?: unknown; segment?: { scenes: object } } } }[];
  };
  const scenes = examples.valid.flatMap(({ message: { params } }) =>
    params.segment === undefined ? [params.scene] : Object.values(params.segment.scenes),
  );
  expect(scenes.length).toBeGreaterThan(0);
  for (const scene of scenes) expect(cells(scene), JSON.stringify(cells.errors)).toBe(true);
});

describe("the types", () => {
  test("are the file protocol/messages.ts", async () => {
    await expect(protocolTypes(files)).toMatchFileSnapshot("./messages.ts");
  });
});
