import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { untoldKeySchema } from "../cores/constraints.ts";
import { searchKeySchema } from "../cores/search.ts";
import {
  check,
  consumerProblems,
  expectedExports,
  fits,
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
    expect(
      manifestProblems(manifest, [
        "balance",
        "bars",
        "boxes",
        "cards",
        "cells",
        "cipher",
        "cycle",
        "dots",
        "expr",
        "games",
        "line",
        "logic",
        "moves",
        "solids",
        "sums",
        "tree",
      ]),
    ).toEqual([]);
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
    expect(
      manifestProblems(manifest, [
        "balance",
        "bars",
        "boxes",
        "cards",
        "cells",
        "cipher",
        "cycle",
        "dial",
        "dots",
        "expr",
        "games",
        "line",
        "logic",
        "moves",
        "solids",
        "sums",
        "tree",
      ]),
    ).toEqual([
      'exports["./kinds/dial"] is undefined, not {"types":"./lib/kinds/dial/index.d.ts","default":"./lib/kinds/dial/index.js"}',
      'exports["./kinds/dial/parts"] is undefined, not {"types":"./lib/kinds/dial/parts.d.ts","default":"./lib/kinds/dial/parts.js"}',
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
      new URL(/^kinds\/[^/]+$/.test(entry) ? `${entry}/index.ts` : `${entry}.ts`, root).href
    ) as Promise<Record<string, unknown>>,
  json: (entry) => JSON.parse(readFileSync(new URL(entry, root), "utf8")),
  vectors: vectorsOf,
};

describe("the form of a key", () => {
  const kindSchema = {
    $defs: { part: { description: "A part.", type: "string", pattern: "^[a-z][0-9]+$" } },
  };

  test("a whole number or unreachable, as a kind on the search core declares it", () => {
    const form = tree.json("kinds/line/line.schema.json") as { $defs: { key: unknown } };
    for (const key of [0, 7, "unreachable"])
      expect(fits(form.$defs.key, key, kindSchema), `${key}`).toBe(true);
    for (const key of [-1, 1.5, "7", "none", null, [1]]) {
      expect(fits(form.$defs.key, key, kindSchema), JSON.stringify(key)).toBe(false);
    }
  });

  test("a whole number, unreachable or a rectangle's two sides, as the kind cells declares it", () => {
    const schema = tree.json("kinds/cells/cells.schema.json") as { $defs: { key: unknown } };
    for (const key of [0, 8, "unreachable", [3, 6], [4, 4]])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [[3], [0, 6], [3, 6, 1], [3, "6"], [27, 1], "3 and 6", -1]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
  });

  test("sorted IDs of parts, unique, by a reference into the kind's schema", () => {
    const form = {
      type: "array",
      items: { $ref: "#/$defs/part" },
      minItems: 1,
      maxItems: 3,
      uniqueItems: true,
    };
    expect(fits(form, ["a1", "b2"], kindSchema)).toBe(true);
    for (const key of [[], ["a1", "a1"], ["A1"], ["a1", "a2", "a3", "a4"], "a1"]) {
      expect(fits(form, key, kindSchema), JSON.stringify(key)).toBe(false);
    }
    expect(fits({ anyOf: [{ enum: [1, 2] }, { type: "null" }] }, null, kindSchema)).toBe(true);
    expect(fits({ anyOf: [{ enum: [1, 2] }, { type: "boolean" }] }, 3, kindSchema)).toBe(false);
    expect(fits({ type: "object" }, {}, kindSchema)).toBe(true);
    expect(fits({ type: "number", maximum: 2 }, 3, kindSchema)).toBe(false);
  });

  test("the sorted IDs of the cards that meet the goal, an option or a count, as the kind cards declares it", () => {
    const schema = tree.json("kinds/cards/cards.schema.json") as { $defs: { key: unknown } };
    for (const key of [[], ["B"], ["A", "B"], ["th1"], ["o-b"], 0, 14])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [["A", "A"], ["row:A"], "B", -1, 1.5, "unreachable"]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
  });

  test("the part of a thing's option, untold or the fewest moves to the chain, as the kind balance declares it", () => {
    const schema = tree.json("kinds/balance/balance.schema.json") as { $defs: { key: unknown } };
    for (const key of [["option-pie"], ["option-nesting-doll"], "untold", 3])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [[], ["pie"], ["option-pie", "option-egg"], ["option-Pie"], -1, "same"]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
  });

  test("the part of a picture among the options, a count or the fewest moves, as the kind solids declares it", () => {
    const schema = tree.json("kinds/solids/solids.schema.json") as { $defs: { key: unknown } };
    for (const key of [["box-a"], ["box-front-two"], 6, "unreachable"])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [[], ["a"], ["box-a", "box-b"], ["box-A"], "untold", -1]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
  });

  test("a tile's number, an operation's signed number, a part of the box or the fewest moves, as the kind expr declares it", () => {
    const schema = tree.json("kinds/expr/expr.schema.json") as { $defs: { key: unknown } };
    for (const key of [10, -3, 0, 2, -10000, 10000, ["box-leaf"], ["box-times-7"], "unreachable"])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [-10001, 1.5, "untold", ["box-10"]]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
  });

  test("a part of the box, a place's number, a count of tellers or untold, as the kind logic declares it", () => {
    const schema = tree.json("kinds/logic/logic.schema.json") as { $defs: { key: unknown } };
    for (const key of [["box-remy"], 3, 0, 5, "untold"])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [-1, 6, "unreachable", ["box-remy", "box-kit"], ["remy"]]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
  });

  test("a count of figures by the search core's form, or the part of the box one stick moved makes, as the kind dots declares it", () => {
    const schema = tree.json("kinds/dots/dots.schema.json") as { $defs: { key: unknown } };
    for (const key of [0, 6, "unreachable", ["box-6"], ["box-20"], ["box-10000"], ["box-s2"]])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [-1, 1.5, "untold", ["box-10001"], ["box-6", "box-9"], ["s2"], []]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
  });

  test("a time, its hour and its minutes each at its place, the clock or the day that shows it, the days of a month asked, or a number, the hours between two, with minutes or none, a date, the minutes two clocks are apart or a ring's place, as the kind cycle declares it", () => {
    const schema = tree.json("kinds/cycle/cycle.schema.json") as { $defs: { key: unknown } };
    for (const key of [
      [8, 0],
      [12, 30],
      [8, 15],
      [1, 45],
      [0, 35],
      [2, 12],
      ["D"],
      ["mon", "sat", "sun"],
      ["x"],
      ["fri"],
      0,
      1,
      8,
      11,
      31,
      480,
    ])
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(true);
    for (const key of [
      [0, 0],
      [13, 0],
      [30, 8],
      [8, 60],
      [0, 60],
      [8],
      [8, 0, 0],
      ["A", "B", "C", "D"],
      ["A-9"],
      -1,
      481,
      2.5,
    ]) {
      expect(fits(schema.$defs.key, key, schema), JSON.stringify(key)).toBe(false);
    }
    // The items past those prefixItems places are held to items, and a short list to its places.
    const form = { prefixItems: [{ type: "string" }], items: { type: "integer" } };
    expect(fits(form, ["a", 1, 2], schema)).toBe(true);
    expect(fits(form, [], schema)).toBe(true);
    expect(fits(form, ["a", "b"], schema)).toBe(false);
    expect(fits(form, [1], schema)).toBe(false);
  });

  test("a told answer or untold, as a kind on the core of constraints declares it", () => {
    const form = { oneOf: [searchKeySchema, { $ref: "#/$defs/part" }, untoldKeySchema] };
    for (const key of [2, "a1", "untold", "unreachable"])
      expect(fits(form, key, kindSchema), JSON.stringify(key)).toBe(true);
    for (const key of ["Untold", "cannot be told", -1, ["a1"]]) {
      expect(fits(form, key, kindSchema), JSON.stringify(key)).toBe(false);
    }
  });

  test("a keyword, a type or a reference it cannot read throws", () => {
    expect(() => fits({ multipleOf: 2 }, 4, kindSchema)).toThrow("uses multipleOf");
    expect(() => fits({ type: "set" }, 4, kindSchema)).toThrow('no type "set"');
    expect(() => fits({ $ref: "#/$defs/none" }, 4, kindSchema)).toThrow("refers to #/$defs/none");
    expect(() => fits({ prefixItems: { type: "integer" } }, [4], kindSchema)).toThrow(
      "prefixItems that is no list",
    );
    expect(() => fits(true, 4, kindSchema)).toThrow("no schema");
  });
});

describe("the consumer", () => {
  // Two small vectors: every vector is proved by the vectors' own test, and from the archive.
  test("the tree's entry points give the cores and cells, and prove vectors of cells", async () => {
    const two = { ...tree, vectors: () => ["fold-4x4-a1.json", "hole.json"] };
    expect(await consumerProblems(["cells"], two)).toEqual([]);
  });

  test("the tree's entry points give cards, and prove its key of parts", async () => {
    const two = { ...tree, vectors: () => ["key.json", "riddle.json"] };
    expect(await consumerProblems(["cards"], two)).toEqual([]);
  });

  test("the tree's entry points give balance, and prove its keys of a part and untold", async () => {
    const two = {
      ...tree,
      vectors: () => ["balance-band-drum.json", "balance-gift-or-teddy.json"],
    };
    expect(await consumerProblems(["balance"], two)).toEqual([]);
  });

  test("the tree's entry points give solids, and prove its key of a picture's part", async () => {
    const two = { ...tree, vectors: () => ["views-two-towers-front.json", "solids-cases.json"] };
    expect(await consumerProblems(["solids"], two)).toEqual([]);
  });

  test("the tree's entry points give expr, and prove its keys of a tile and of a signed box", async () => {
    const two = {
      ...tree,
      vectors: () => ["rules-machine-what-went-in.json", "rules-machine-lost-sticker.json"],
    };
    expect(await consumerProblems(["expr"], two)).toEqual([]);
  });

  test("the tree's entry points give games, and prove its keys of a first move, the bad numbers and a win", async () => {
    const three = {
      ...tree,
      vectors: () => ["games-riddle-4.json", "games-bad-8.json", "games-heap-8.json"],
    };
    expect(await consumerProblems(["games"], three)).toEqual([]);
  });

  test("the tree's entry points give logic, and prove its keys of a part and untold", async () => {
    const two = {
      ...tree,
      vectors: () => ["who-has-what-pets-parrot.json", "who-has-what-treats-undecided.json"],
    };
    expect(await consumerProblems(["logic"], two)).toEqual([]);
  });

  test("the tree's entry points give dots, and prove its key of a count", async () => {
    const two = {
      ...tree,
      vectors: () => ["figure-counting-two-lines-cross.json", "dots-lesson-key.json"],
    };
    expect(await consumerProblems(["dots"], two)).toEqual([]);
  });

  test("the tree's entry points give bars, and prove its keys of a number of parts and of a group", async () => {
    const two = {
      ...tree,
      vectors: () => ["legs-and-ears-bikes-at-gate.json", "legs-and-ears-group-most-legs.json"],
    };
    expect(await consumerProblems(["bars"], two)).toEqual([]);
  });

  test("the tree's entry points give boxes, and prove its keys of the unluckiest handful and of the bag's game", async () => {
    const two = { ...tree, vectors: () => ["boxes-unlucky-key.json", "boxes-sure-key.json"] };
    expect(await consumerProblems(["boxes"], two)).toEqual([]);
  });

  test("the tree's entry points give cipher, and prove its keys of a word the note says and of slots filled", async () => {
    const two = { ...tree, vectors: () => ["cipher-riddle.json", "cipher-key-write.json"] };
    expect(await consumerProblems(["cipher"], two)).toEqual([]);
  });

  test('the tree\'s entry points give sums, and prove its keys of the "?" and of a wall filled', async () => {
    const two = { ...tree, vectors: () => ["sums-key.json", "sums-key-try.json"] };
    expect(await consumerProblems(["sums"], two)).toEqual([]);
  });

  test("the tree's entry points give cycle, and prove its keys of a time and of a clock", async () => {
    const two = {
      ...tree,
      vectors: () => ["clocks-fish-half-past-two.json", "clocks-train-half-past-six.json"],
    };
    expect(await consumerProblems(["cycle"], two)).toEqual([]);
  });

  test("the tree's entry points give the kind tree, and prove its keys of a count and of the fewest taps", async () => {
    const two = {
      ...tree,
      vectors: () => ["enumeration-pet-photos.json", "tree-lesson-key-grown.json"],
    };
    expect(await consumerProblems(["tree"], two)).toEqual([]);
  });

  test("an entry point that does not load, a kind without its limits, a schema without $id and a kind with no parts, no handle or no vector are problems", async () => {
    const broken: Installed = {
      import: async (entry) => {
        if (entry === "cores/key") throw new Error("not exported");
        if (entry === "kinds/cells/parts") return { hiddenParts: () => [] };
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
      "@altnovatrail/widgets/kinds/cells/parts gives no parts",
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

    const cellsSchema = tree.json("kinds/cells/cells.schema.json") as Record<string, unknown>;
    const defs = cellsSchema.$defs as Record<string, unknown>;
    const formed = (key: unknown): Installed => ({
      ...tree,
      json: (entry) =>
        entry === "kinds/cells/cells.schema.json"
          ? { ...cellsSchema, $defs: { ...defs, key } }
          : tree.json(entry),
      vectors: () => ["hole.json"],
    });
    expect(await consumerProblems(["cells"], formed(undefined))).toEqual([
      "@altnovatrail/widgets/kinds/cells/cells.schema.json declares no key under $defs/key",
    ]);
    expect(await consumerProblems(["cells"], formed({ const: "unreachable" }))).toEqual([
      "cells/vectors/hole.json: the key 5 is not of the form $defs/key declares",
    ]);
    expect(await consumerProblems(["cells"], formed({ type: "integer", multipleOf: 2 }))).toEqual([
      "cells/vectors/hole.json: the key 5 cannot be read against $defs/key: a form of a key uses multipleOf",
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
      'import { parts as parts0 } from "@altnovatrail/widgets/kinds/cells/parts";',
      'import { parts as parts1 } from "@altnovatrail/widgets/kinds/number-line/parts";',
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
      "export const ids0: (...scene: Parameters<typeof parts0>) => readonly string[] = (...scene) => parts0(...scene).map(({ id }) => id);",
      'export const graph0: boolean = stateGraph(kind0["cells"], {}, "0").ok;',
      'export const proof1: ProofJson = proofJson(prove(kind1["number-line"], {}, "0"));',
      "export const limit1: number = kind1.limit;",
      "export const workLimit1: number = kind1.workLimit;",
      "export const ids1: (...scene: Parameters<typeof parts1>) => readonly string[] = (...scene) => parts1(...scene).map(({ id }) => id);",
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
