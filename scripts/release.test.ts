import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import {
  LIST,
  releaseFiles,
  releaseNumber,
  TREE_LIST,
  type Withdrawal,
  withdrawals,
  withdrawnList,
} from "./release.ts";
import { conventions } from "./schema-conventions.ts";

const schema = JSON.parse(
  readFileSync(new URL("../release/withdrawn-bundles.schema.json", import.meta.url), "utf8"),
);
const validate = new Ajv2020({ strict: true, strictTypes: false, allErrors: true }).compile(schema);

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
  test("its schema keeps the conventions of the module format's schemas", () => {
    expect(conventions(schema)).toEqual([]);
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
  const sha256 = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

  test("are the archive at the release's number, each bundle and its handles, the list, LICENSE and their sums", async () => {
    const work = mkdtempSync(join(tmpdir(), "widgets-release-"));
    try {
      const out = join(work, "dist");
      const previous = join(work, LIST);
      writeFileSync(previous, JSON.stringify({ withdrawn: [] }));
      const files = await releaseFiles("v0.3.1", previous, out);
      expect(files).toEqual([
        "altnovatrail-widgets-0.3.1.tgz",
        "cells.html",
        "cells.handles.json",
        LIST,
        "LICENSE",
        "SHA256SUMS",
      ]);
      expect(readFileSync(join(out, "cells.handles.json"), "utf8")).toBe(
        readFileSync(new URL("../kinds/cells/cells.handles.json", import.meta.url), "utf8"),
      );
      expect(readFileSync(join(out, "cells.html"), "utf8")).toMatch(/^<!doctype html>/);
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
