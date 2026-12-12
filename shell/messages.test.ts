// The types of the widget protocol's messages: shell/messages.ts is what scripts/protocol-types.ts
// writes from spec's schemas of the messages in widget-protocol/, at the version that copy names.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { protocolTypes, type SchemaFile } from "../scripts/protocol-types.ts";
import { protocolVersion } from "./messages.ts";

type Node = { readonly [keyword: string]: unknown };
const protocol = new URL("../widget-protocol/", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, protocol), "utf8");

// The order the types are written in: the envelope, what the messages share, then each side.
const files: SchemaFile[] = ["envelope", "common", "to-widget", "to-host"].map((stem) => ({
  file: `${stem}.schema.json`,
  schema: JSON.parse(read(`schemas/${stem}.schema.json`)) as Node,
}));

describe("the types", () => {
  test("are the file shell/messages.ts", async () => {
    await expect(protocolTypes(files)).toMatchFileSnapshot("./messages.ts");
  });

  test("are of the protocol's version that the copy of spec's names", () => {
    expect(`${protocolVersion}\n`).toBe(read("VERSION"));
  });
});

// The examples of init lay scenes of cells, and a lesson's hidden parts a scene of cards, so that a
// host's author can open them as they are.
test("the scenes spec's examples of init take are scenes of cells or cards", () => {
  const ajv = new Ajv2020({ strict: false });
  const kinds = ["cells", "cards"].map((kind) =>
    ajv.compile(
      JSON.parse(
        readFileSync(new URL(`../kinds/${kind}/${kind}.schema.json`, import.meta.url), "utf8"),
      ) as Node,
    ),
  );
  const folder = "examples/to-widget/valid/";
  const scenes = readdirSync(new URL(folder, protocol))
    .filter((file) => file.startsWith("init-request-"))
    .flatMap((file) => {
      const { params } = parse(read(`${folder}${file}`)) as {
        params: { scene?: unknown; segment?: { scenes: object } };
      };
      return params.segment === undefined ? [params.scene] : Object.values(params.segment.scenes);
    });
  expect(scenes.length).toBeGreaterThan(0);
  for (const scene of scenes) {
    expect(
      kinds.some((kind) => kind(scene)),
      JSON.stringify(kinds.map((kind) => kind.errors)),
    ).toBe(true);
  }
});
