import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import {
  LIST,
  releaseFiles,
  releaseNumber,
  TREE_LIST,
  type Withdrawal,
  withdrawals,
  withdrawnList,
} from "./release.ts";

// The widget protocol's schemas of the list and of a bundle's file, with what they share.
const protocolSchema = (stem: string) =>
  JSON.parse(
    readFileSync(
      new URL(`../widget-protocol/schemas/${stem}.schema.json`, import.meta.url),
      "utf8",
    ),
  );
const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
ajv.addSchema(protocolSchema("common"));
const validate = ajv.compile(protocolSchema("withdrawn-bundles"));
const validateBundleFile = ajv.compile(protocolSchema("bundle"));

// The protocol's examples of a schema, valid or invalid, each read as YAML.
const examples = (kind: "valid" | "invalid", stem = "withdrawn-bundles"): [string, unknown][] => {
  const folder = new URL(`../widget-protocol/examples/${stem}/${kind}/`, import.meta.url);
  return readdirSync(folder).map((file) => [
    file,
    parse(readFileSync(new URL(file, folder), "utf8")),
  ]);
};

const entry = (digit: string, reason = "dangerous_bundle"): Withdrawal => ({
  kind: "cells",
  kind_version: "2.0",
  digest: `sha256:${digit.repeat(64)}`,
  reason,
});

describe("the version", () => {
  test("is v<major>.<minor>.<patch>, and its number goes without the v", () => {
    expect(releaseNumber("v0.1.0")).toBe("0.1.0");
    expect(releaseNumber("v10.0.12")).toBe("10.0.12");
    for (const wrong of ["0.1.0", "v0.1", "v01.1.0", "v0.1.0-rc.1", ""]) {
      expect(() => releaseNumber(wrong)).toThrow(/v<major>\.<minor>\.<patch>/);
    }
  });
});

describe("the list of withdrawn bundles", () => {
  test.each(examples("valid"))("the protocol's valid example %s is read as it is", (_, sample) => {
    expect(validate(sample)).toBe(true);
    expect(withdrawals(JSON.stringify(sample), "x.json")).toEqual(
      (sample as { withdrawn: unknown[] }).withdrawn,
    );
  });

  test.each(examples("invalid"))("the protocol's invalid example %s is refused", (_, sample) => {
    expect(validate(sample)).toBe(false);
    expect(() => withdrawals(JSON.stringify(sample), "x.json")).toThrow(/^x\.json: /);
  });

  test("the tree's list is read as its schema has it", () => {
    const text = readFileSync(new URL(`../${TREE_LIST}`, import.meta.url), "utf8");
    expect(validate(JSON.parse(text))).toBe(true);
    expect(() => withdrawals(text, TREE_LIST)).not.toThrow();
  });

  // Each sample is read the same way by the schema and by the release's own reading, which also
  // refuses a digest named twice, a thing no schema says.
  const samples: [string, unknown, boolean][] = [
    ["empty", { withdrawn: [] }, true],
    ["two withdrawals", { withdrawn: [entry("a"), entry("b", "wrong_key")] }, true],
    [
      "each reason",
      { withdrawn: [entry("c", "answer_leak"), entry("d", "unsuitable_content")] },
      true,
    ],
    ["no list", {}, false],
    ["a member more", { withdrawn: [], version: 1 }, false],
    ["a list that is no array", { withdrawn: {} }, false],
    ["an entry that is no object", { withdrawn: ["cells"] }, false],
    ["a member missing", { withdrawn: [{ ...entry("a"), reason: undefined }] }, false],
    ["a member more in an entry", { withdrawn: [{ ...entry("a"), note: "x" }] }, false],
    ["a member of Object's prototype", { withdrawn: [{ ...entry("a"), constructor: "x" }] }, false],
    ["a kind in capitals", { withdrawn: [{ ...entry("a"), kind: "Cells" }] }, false],
    [
      "a kind version of three parts",
      { withdrawn: [{ ...entry("a"), kind_version: "2.0.1" }] },
      false,
    ],
    [
      "a digest in capitals",
      { withdrawn: [{ ...entry("a"), digest: `sha256:${"A".repeat(64)}` }] },
      false,
    ],
    ["another reason", { withdrawn: [entry("a", "obsolete")] }, false],
  ];
  test.each(samples)("%s: the schema and the reading agree", (_, sample, valid) => {
    const text = JSON.stringify(sample);
    expect(validate(sample)).toBe(valid);
    if (valid) expect(withdrawals(text, "x.json")).toEqual((sample as { withdrawn: [] }).withdrawn);
    else expect(() => withdrawals(text, "x.json")).toThrow(/^x\.json: /);
  });

  test("a digest named twice, or no JSON at all, is refused", () => {
    expect(() =>
      withdrawals(JSON.stringify({ withdrawn: [entry("a"), entry("a")] }), "x.json"),
    ).toThrow("x.json: /withdrawn/1 names sha256:aaaa");
    expect(() => withdrawals("{", "x.json")).toThrow(/^x\.json: no JSON/);
  });

  test("keeps every entry of the previous release's as it was and in its place, its own after them", () => {
    const [a, b, c] = [entry("a"), entry("b"), entry("c")];
    expect(withdrawnList([a, b], undefined)).toEqual([a, b]);
    expect(withdrawnList([a, b, c], [a, b])).toEqual([a, b, c]);
    expect(withdrawnList([a], [a])).toEqual([a]);
    const { digest, kind, kind_version, reason } = a;
    expect(withdrawnList([{ digest, reason, kind, kind_version }], [a])).toHaveLength(1);
    expect(() => withdrawnList([a], [a, b])).toThrow(/has null at 1.*never undone/);
    expect(() => withdrawnList([b, a], [a])).toThrow(/at 0/);
    expect(() => withdrawnList([{ ...a, reason: "wrong_key" }], [a])).toThrow(/at 0/);
  });
});

describe("the release's files", () => {
  // The schema a bundle's file is held to below takes the protocol's examples as they are marked.
  test.each([
    ...examples("valid", "bundle").map(([file, sample]) => [file, sample, true] as const),
    ...examples("invalid", "bundle").map(([file, sample]) => [file, sample, false] as const),
  ])("the schema of a bundle's file reads the protocol's example %s", (_, sample, valid) => {
    expect(validateBundleFile(sample)).toBe(valid);
  });

  const sha256 = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

  test("are the archive at the release's number, each bundle with its file and handles, the list, LICENSE and their sums", async () => {
    const work = mkdtempSync(join(tmpdir(), "widgets-release-"));
    try {
      const out = join(work, "dist");
      const previous = join(work, LIST);
      writeFileSync(previous, JSON.stringify({ withdrawn: [] }));
      const files = await releaseFiles("v0.3.1", previous, out);
      expect(files).toEqual([
        "altnovatrail-widgets-0.3.1.tgz",
        "balance.html",
        "balance.bundle.json",
        "balance.handles.json",
        "bars.html",
        "bars.bundle.json",
        "bars.handles.json",
        "boxes.html",
        "boxes.bundle.json",
        "boxes.handles.json",
        "cards.html",
        "cards.bundle.json",
        "cards.handles.json",
        "cells.html",
        "cells.bundle.json",
        "cells.handles.json",
        "cipher.html",
        "cipher.bundle.json",
        "cipher.handles.json",
        "cycle.html",
        "cycle.bundle.json",
        "cycle.handles.json",
        "dots.html",
        "dots.bundle.json",
        "dots.handles.json",
        "expr.html",
        "expr.bundle.json",
        "expr.handles.json",
        "games.html",
        "games.bundle.json",
        "games.handles.json",
        "line.html",
        "line.bundle.json",
        "line.handles.json",
        "logic.html",
        "logic.bundle.json",
        "logic.handles.json",
        "moves.html",
        "moves.bundle.json",
        "moves.handles.json",
        "solids.html",
        "solids.bundle.json",
        "solids.handles.json",
        "sums.html",
        "sums.bundle.json",
        "sums.handles.json",
        "tree.html",
        "tree.bundle.json",
        "tree.handles.json",
        LIST,
        "LICENSE",
        "SHA256SUMS",
      ]);
      const bundleFile = JSON.parse(readFileSync(join(out, "cells.bundle.json"), "utf8"));
      expect(validateBundleFile(bundleFile)).toBe(true);
      expect(bundleFile).toMatchObject({
        kind: "cells",
        digest: `sha256:${sha256(join(out, "cells.html"))}`,
      });
      expect(readFileSync(join(out, "cells.handles.json"), "utf8")).toBe(
        readFileSync(new URL("../kinds/cells/cells.handles.json", import.meta.url), "utf8"),
      );
      expect(readFileSync(join(out, "cells.html"), "utf8")).toMatch(/^<!doctype html>/);
      const lineFile = JSON.parse(readFileSync(join(out, "line.bundle.json"), "utf8"));
      expect(validateBundleFile(lineFile)).toBe(true);
      expect(lineFile).toMatchObject({
        kind: "line",
        digest: `sha256:${sha256(join(out, "line.html"))}`,
      });
      expect(JSON.parse(readFileSync(join(out, LIST), "utf8"))).toEqual({ withdrawn: [] });
      expect(readFileSync(join(out, "SHA256SUMS"), "utf8")).toBe(
        files
          .slice(0, -1)
          .map((file) => `${sha256(join(out, file))}  ${file}\n`)
          .join(""),
      );

      writeFileSync(previous, JSON.stringify({ withdrawn: [entry("a")] }));
      await expect(releaseFiles("v0.3.2", previous, out)).rejects.toThrow(/never undone/);
      await expect(releaseFiles("0.3.2", "", out)).rejects.toThrow(/v<major>/);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }, 120_000);
});
