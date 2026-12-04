import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  check,
  consumerProblems,
  expectedExports,
  type Installed,
  manifestProblems,
  packProblems,
  targetFiles,
  typedConsumer,
} from "./package.ts";

const root = new URL("../", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as Record<
  string,
  unknown
>;
const vectorsOf = (kind: string): string[] =>
  readdirSync(new URL(`kinds/${kind}/vectors/`, root))
    .filter((file) => file.endsWith(".json"))
    .sort();

describe("the manifest", () => {
  test("package.json gives the entry points of the cores and of every kind, and no dependency", () => {
    expect(manifestProblems(manifest, ["cells", "line"])).toEqual([]);
  });

  test("a dependency, CommonJS, a missing, changed or reordered entry point and a stray one are problems", () => {
    const exports = { ...expectedExports(["cells"]) } as Record<string, unknown>;
    delete exports["./kinds/cells/vectors/*"];
    exports["./cores/key"] = { default: "./lib/cores/key.js", types: "./lib/cores/key.d.ts" };
    exports["."] = "./lib/kinds/cells/index.js";
    expect(
      manifestProblems({ dependencies: { ajv: "8.20.0" }, type: "commonjs", exports }, ["cells"]),
    ).toEqual([
      "package.json has dependencies, and the package depends on nothing at run time",
      "package.json does not make the package ESM",
      'exports["./cores/key"] is {"default":"./lib/cores/key.js","types":"./lib/cores/key.d.ts"}, not {"types":"./lib/cores/key.d.ts","default":"./lib/cores/key.js"}',
      'exports["./kinds/cells/vectors/*"] is undefined, not "./kinds/cells/vectors/*"',
      "exports names ., which is no core's and no kind's",
    ]);
  });

  test("a kind's folder without its entry points is a problem", () => {
    expect(manifestProblems(manifest, ["cells", "dial", "line"])).toEqual([
      'exports["./kinds/dial"] is undefined, not {"types":"./lib/kinds/dial/index.d.ts","default":"./lib/kinds/dial/index.js"}',
      'exports["./kinds/dial/dial.schema.json"] is undefined, not "./kinds/dial/dial.schema.json"',
      'exports["./kinds/dial/dial.handles.json"] is undefined, not "./kinds/dial/dial.handles.json"',
      'exports["./kinds/dial/vectors/*"] is undefined, not "./kinds/dial/vectors/*"',
    ]);
  });
});

describe("the archive", () => {
  const vectors = { cells: ["hole.json", "limit.json"] };
  const archive = [
    "package.json",
    "README.md",
    "LICENSE",
    ...targetFiles(["cells"]),
    "lib/cores/json.js",
    "lib/cores/json.d.ts",
    "lib/kinds/cells/sheet.js",
    "lib/kinds/cells/sheet.d.ts",
    "kinds/cells/vectors/hole.json",
    "kinds/cells/vectors/limit.json",
  ];

  test("the build, the schemas, the vectors and the files npm always adds are what it takes", () => {
    expect(packProblems(archive, ["cells"], vectors)).toEqual([]);
  });

  test("sources, tests, type checks, tools and stray JSON in it are problems", () => {
    expect(
      packProblems(
        [
          ...archive,
          "kinds/cells/sheet.ts",
          "lib/kinds/cells/sheet.test.js",
          "lib/cores/boundary.check.d.ts",
          "lib/scripts/package.js",
          "kinds/cells/vectors/draft.json",
        ],
        ["cells"],
        vectors,
      ),
    ).toEqual([
      "npm pack takes kinds/cells/sheet.ts, which is not part of the package",
      "npm pack takes lib/kinds/cells/sheet.test.js, which is not part of the package",
      "npm pack takes lib/cores/boundary.check.d.ts, which is not part of the package",
      "npm pack takes lib/scripts/package.js, which is not part of the package",
      "npm pack takes kinds/cells/vectors/draft.json, which is not part of the package",
    ]);
  });

  test("an archive without the license, a target, a schema, the handles or a vector of the tree is a problem", () => {
    const missing = new Set([
      "LICENSE",
      "lib/cores/search.d.ts",
      "kinds/cells/cells.schema.json",
      "kinds/cells/cells.handles.json",
      "kinds/cells/vectors/limit.json",
    ]);
    expect(
      packProblems(
        archive.filter((path) => !missing.has(path)),
        ["cells"],
        vectors,
      ),
    ).toEqual([
      "npm pack leaves out LICENSE",
      "npm pack leaves out lib/cores/search.d.ts",
      "npm pack leaves out kinds/cells/cells.schema.json",
      "npm pack leaves out kinds/cells/cells.handles.json",
      "npm pack leaves out kinds/cells/vectors/limit.json",
    ]);
  });
});

/** The package as the working tree has it: each entry point's source and file. */
const tree: Installed = {
  import: (entry) =>
    import(
      new URL(entry.startsWith("kinds/") ? `${entry}/index.ts` : `${entry}.ts`, root).href
    ) as Promise<Record<string, unknown>>,
  json: (entry) => JSON.parse(readFileSync(new URL(entry, root), "utf8")),
  vectors: vectorsOf,
};

describe("the consumer", () => {
  // Two small vectors: every vector is proved by the vectors' own test, and from the archive.
  test("the tree's entry points give the cores and cells, and prove vectors of cells", async () => {
    const two = { ...tree, vectors: () => ["fold-4x4-a1.json", "hole.json"] };
    expect(await consumerProblems(["cells"], two)).toEqual([]);
  });

  test("an entry point that does not load, a kind without its limits, a schema without $id and a kind with no handle or no vector are problems", async () => {
    const broken: Installed = {
      import: async (entry) => {
        if (entry === "cores/key") throw new Error("not exported");
        if (entry === "kinds/dial") return { dial: { limit: 5 } };
        if (entry === "kinds/knob")
          return { knob: { limit: 5, workLimit: 9 }, limit: 5, workLimit: 8 };
        return tree.import(entry);
      },
      json: (entry) => {
        if (entry === "cores/vector.schema.json") return {};
        if (entry === "kinds/cells/cells.handles.json") return { handles: [] };
        if (entry === "package.json") return { name: "widgets" };
        return tree.json(entry);
      },
      vectors: (kind) => {
        if (kind === "cells") return [];
        throw new Error("no folder");
      },
    };
    expect(await consumerProblems(["cells", "dial", "knob"], broken)).toEqual([
      "@altnovatrail/widgets/package.json names widgets",
      "@altnovatrail/widgets/cores/key does not load: not exported",
      "@altnovatrail/widgets/cores/key gives no canonicalKey",
      "@altnovatrail/widgets/cores/vector.schema.json has no $id",
      "@altnovatrail/widgets/kinds/cells/cells.handles.json lists no handle",
      "the package has no vector of cells",
      "@altnovatrail/widgets/kinds/dial does not give the kind dial and its limits",
      "@altnovatrail/widgets/kinds/knob does not give the kind knob and its limits",
    ]);
  });

  test("a vector the package proves otherwise, or cannot read, and a folder it cannot list are problems", async () => {
    const vector = tree.json("kinds/cells/vectors/hole.json") as Record<string, unknown>;
    const other: Installed = {
      ...tree,
      json: (entry) => {
        if (entry === "kinds/cells/vectors/hole.json") return { ...vector, proof: { key: 1 } };
        if (entry === "kinds/cells/vectors/gone.json") throw new Error("not there");
        return tree.json(entry);
      },
      vectors: () => ["gone.json", "hole.json"],
    };
    expect(await consumerProblems(["cells"], other)).toEqual([
      "@altnovatrail/widgets/kinds/cells/vectors/gone.json cannot be read: not there",
      `cells/vectors/hole.json: the package proves ${JSON.stringify(vector.proof)}`,
    ]);

    const unlisted = {
      ...tree,
      vectors: () => {
        throw new Error("no folder");
      },
    };
    expect(await consumerProblems(["cells"], unlisted)).toEqual([
      "the vectors of cells cannot be listed: no folder",
      "the package has no vector of cells",
    ]);
  });

  test("a generator that lacks a function or draws otherwise than Go is a problem", async () => {
    const missing: Installed = {
      ...tree,
      import: async (entry) => (entry === "cores/random" ? { place: () => 0 } : tree.import(entry)),
      vectors: () => ["hole.json"],
    };
    expect(await consumerProblems(["cells"], missing)).toEqual([
      "@altnovatrail/widgets/cores/random gives no place, placeAt and streamFrom",
    ]);

    const other: Installed = {
      ...missing,
      import: async (entry) =>
        entry === "cores/random"
          ? { place: () => 0, placeAt: () => 0, streamFrom: () => ({ integer: () => 7n }) }
          : tree.import(entry),
    };
    expect(await consumerProblems(["cells"], other)).toEqual([
      "@altnovatrail/widgets/cores/random draws 7 first from the words 1 and 2, not Go's",
    ]);

    const throwing: Installed = {
      ...missing,
      import: async (entry) =>
        entry === "cores/random"
          ? {
              place: () => 0,
              placeAt: () => 0,
              streamFrom: () => {
                throw new RangeError("no u64");
              },
            }
          : tree.import(entry),
    };
    expect(await consumerProblems(["cells"], throwing)).toEqual([
      "@altnovatrail/widgets/cores/random throws: no u64",
    ]);
  });

  test("a core of enumeration that lacks a function or finds another greatest is a problem", async () => {
    const missing: Installed = {
      ...tree,
      import: async (entry) => (entry === "cores/enumerate" ? {} : tree.import(entry)),
      vectors: () => ["hole.json"],
    };
    expect(await consumerProblems(["cells"], missing)).toEqual([
      "@altnovatrail/widgets/cores/enumerate gives no counted, extreme and ways",
    ]);
    const other: Installed = {
      ...missing,
      import: async (entry) =>
        entry === "cores/enumerate"
          ? { counted: () => [], ways: () => undefined, extreme: () => undefined }
          : tree.import(entry),
    };
    expect(await consumerProblems(["cells"], other)).toEqual([
      "@altnovatrail/widgets/cores/enumerate finds undefined the greatest of 3, 5 and 4",
    ]);
    const throwing: Installed = {
      ...missing,
      import: async (entry) =>
        entry === "cores/enumerate"
          ? {
              counted: () => [],
              ways: () => undefined,
              extreme: () => {
                throw new RangeError("not a safe integer");
              },
            }
          : tree.import(entry),
    };
    expect(await consumerProblems(["cells"], throwing)).toEqual([
      "@altnovatrail/widgets/cores/enumerate throws: not a safe integer",
    ]);
  });

  test("a search core without prove ends the check", async () => {
    const bare: Installed = {
      ...tree,
      import: async (entry) => (entry === "cores/search" ? {} : tree.import(entry)),
    };
    expect(await consumerProblems(["cells"], bare)).toEqual([
      "@altnovatrail/widgets/cores/search gives no stateGraph",
      "@altnovatrail/widgets/cores/search gives no prove and proofJson",
    ]);
  });

  test("a solver that throws on a vector is a problem of that vector", async () => {
    const throwing: Installed = {
      ...tree,
      import: async (entry) =>
        entry === "cores/search"
          ? {
              stateGraph: () => ({ ok: false }),
              proofJson: (proof: unknown) => proof,
              prove: () => {
                throw new RangeError("not a safe integer");
              },
            }
          : tree.import(entry),
      vectors: () => ["hole.json"],
    };
    expect(await consumerProblems(["cells"], throwing)).toEqual([
      "cells/vectors/hole.json: the package throws: not a safe integer",
    ]);
  });
});

test("the typed consumer imports every entry point with declarations, each kind by its name", () => {
  expect(typedConsumer(["cells", "number-line"])).toBe(
    [
      'import type { Ask, Json, ProofJson } from "@altnovatrail/widgets/cores/kind";',
      'import { canonicalKey } from "@altnovatrail/widgets/cores/key";',
      'import { proofJson, prove, stateGraph } from "@altnovatrail/widgets/cores/search";',
      'import { counted, extreme, ways } from "@altnovatrail/widgets/cores/enumerate";',
      'import { place, placeAt, type Stream, streamFrom } from "@altnovatrail/widgets/cores/random";',
      'import * as kind0 from "@altnovatrail/widgets/kinds/cells";',
      'import * as kind1 from "@altnovatrail/widgets/kinds/number-line";',
      'export const asks: Ask<Json> = { key: "max", measure: () => 0 };',
      'export const most: number | undefined = extreme([{ index: 0, goal: true, state: 2 }], "max", (state: number) => state)?.value;',
      "export const enumerate: readonly unknown[] = [counted, ways];",
      'export const key: string = canonicalKey(["scene", 0] satisfies Json);',
      "export const stream: Stream = streamFrom({ high: 1n, low: 2n });",
      'export const drawn: bigint = place("0", ["a"]).below(6n);',
      'export const atMove: bigint = placeAt({ version: 0, seed: "0" }, ["a"]).integer();',
      'export const proof0: ProofJson = proofJson(prove(kind0["cells"], {}, "0"));',
      "export const limit0: number = kind0.limit;",
      "export const workLimit0: number = kind0.workLimit;",
      'export const graph0: boolean = stateGraph(kind0["cells"], {}, "0").ok;',
      'export const proof1: ProofJson = proofJson(prove(kind1["number-line"], {}, "0"));',
      "export const limit1: number = kind1.limit;",
      "export const workLimit1: number = kind1.workLimit;",
      'export const graph1: boolean = stateGraph(kind1["number-line"], {}, "0").ok;',
      "",
    ].join("\n"),
  );
});

// The package as ci-test has it, built just before the tests: from its archive, installed where
// nothing else is. Without the build it names the files just build makes.
test("the built package is what a module's build takes from its archive", async () => {
  expect(await check()).toEqual([]);
}, 120_000);

// A release's archive: packed from a copy at the release's version, checked the same way, and kept
// once it passes; the tree's manifest stays at 0.0.0.
test("a release's archive is checked at the release's version and kept", async () => {
  const into = mkdtempSync(join(tmpdir(), "widgets-release-archive-"));
  try {
    expect(await check("1.2.3", into)).toEqual([]);
    expect(readdirSync(into)).toEqual(["altnovatrail-widgets-1.2.3.tgz"]);
    const read = JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as {
      version: string;
    };
    expect(read.version).toBe("0.0.0");
  } finally {
    rmSync(into, { recursive: true, force: true });
  }
}, 120_000);
