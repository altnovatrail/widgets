// The files of a release of widgets, which .github's shared release signs and publishes: it runs
// just release-files on the commit's tree alone, in the stage toolchain-core, with no git, no spec/
// and no token, and hands it the previous release's list of withdrawn bundles, checked already.
//
//   node scripts/release.ts <version> <previous withdrawn-bundles.json, or "" at the first release>
//
// From the repository's root, after just build. Into a new dist/: the npm package's archive at the
// release's number, which goes out only once the package's own check has passed on that very
// archive; each kind's bundle, <kind>.html, its bundle's file of the widget protocol,
// <kind>.bundle.json, and its handles, <kind>.handles.json; the cumulative withdrawn-bundles.json;
// LICENSE; and SHA256SUMS, which it prints, so that whoever builds the same commit again compares
// the sums.

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { bundle, bundleFile, kinds, kindVersion } from "./bundle.ts";
import { check } from "./package.ts";

/** The withdrawals this repository has made, every one since the first release, in their order. */
export const TREE_LIST = "release/withdrawn-bundles.json";
/** The list's name among the release's files, which the release after it is handed. */
export const LIST = "withdrawn-bundles.json";

/** The number of a release's version, v<major>.<minor>.<patch>, without its v. */
export function releaseNumber(version: string): string {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error(`the version is v<major>.<minor>.<patch>, as v0.1.0, not "${version}"`);
  }
  return version.slice(1);
}

/** A withdrawn bundle, as an entry of the list has it. */
export interface Withdrawal {
  readonly kind: string;
  readonly kind_version: string;
  readonly digest: string;
  readonly reason: string;
}

const MEMBERS: Readonly<Record<keyof Withdrawal, RegExp>> = {
  kind: /^[a-z][a-z0-9_]{0,63}$/,
  kind_version: /^(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})$/,
  digest: /^sha256:[0-9a-f]{64}$/,
  reason: /^(dangerous_bundle|wrong_key|answer_leak|unsuitable_content)$/,
};

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The withdrawals of a list's text, read as the widget protocol's schema of the list,
 * widget-protocol/schemas/withdrawn-bundles.schema.json, has it, with each digest named once; throws,
 * naming the file, on anything else.
 */
export function withdrawals(text: string, file: string): Withdrawal[] {
  const fail = (why: string): never => {
    throw new Error(`${file}: ${why}`);
  };
  let read: unknown;
  try {
    read = JSON.parse(text);
  } catch (error) {
    return fail(`no JSON: ${(error as Error).message}`);
  }
  if (
    !isObject(read) ||
    Object.keys(read).join() !== "withdrawn" ||
    !Array.isArray(read.withdrawn)
  ) {
    return fail("not an object whose one member, withdrawn, is a list");
  }
  const digests = new Set<string>();
  return read.withdrawn.map((entry: unknown, i: number): Withdrawal => {
    if (!isObject(entry)) return fail(`/withdrawn/${i} is no object`);
    for (const key of Object.keys(entry)) {
      if (!Object.hasOwn(MEMBERS, key))
        fail(`/withdrawn/${i} has ${key}, which a withdrawal has not`);
    }
    for (const [key, pattern] of Object.entries(MEMBERS)) {
      const value = entry[key];
      if (typeof value !== "string" || !pattern.test(value)) {
        fail(`/withdrawn/${i}/${key} is ${JSON.stringify(value)}`);
      }
    }
    const withdrawal = entry as unknown as Withdrawal;
    if (digests.has(withdrawal.digest)) fail(`/withdrawn/${i} names ${withdrawal.digest} again`);
    digests.add(withdrawal.digest);
    return withdrawal;
  });
}

/**
 * The release's list: the tree's, once it is known to keep every entry of the previous release's as
 * it was and in its place, its own withdrawals after them; at the first release, which has no list
 * before it, the tree's as it is.
 */
export function withdrawnList(
  tree: readonly Withdrawal[],
  previous: readonly Withdrawal[] | undefined,
): Withdrawal[] {
  (previous ?? []).forEach((entry, i) => {
    if (!isDeepStrictEqual(tree[i], entry)) {
      throw new Error(
        `${TREE_LIST} has ${JSON.stringify(tree[i] ?? null)} at ${i}, where the previous release's list has ${JSON.stringify(entry)}: a withdrawal is kept as it was, in its place, and never undone`,
      );
    }
  });
  return [...tree];
}

const sha256 = (path: string): string =>
  createHash("sha256").update(readFileSync(path)).digest("hex");

/**
 * Write the release's files into the folder, emptied first, and give their names: the package's
 * archive, each kind's bundle, its bundle's file and its handles, the list of withdrawn bundles,
 * LICENSE and SHA256SUMS.
 * The previous list is a path, or "" at the first release. From the repository's root, whose files
 * it reads by their paths there.
 */
export async function releaseFiles(
  version: string,
  previous: string,
  out: string,
): Promise<string[]> {
  const number = releaseNumber(version);
  const list = withdrawnList(
    withdrawals(readFileSync(TREE_LIST, "utf8"), TREE_LIST),
    previous === "" ? undefined : withdrawals(readFileSync(previous, "utf8"), previous),
  );
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const problems = await check(number, out);
  if (problems.length > 0) throw new Error(`the package:\n${problems.join("\n")}`);
  const files = [`altnovatrail-widgets-${number}.tgz`];

  for (const kind of kinds()) {
    const handles = join("kinds", kind, `${kind}.handles.json`);
    if (!existsSync(handles)) throw new Error(`${kind} has a bundle and no ${handles}`);
    const built = await bundle(kind);
    const file = bundleFile(built, kindVersion(kind));
    writeFileSync(join(out, `${kind}.html`), built.html);
    writeFileSync(join(out, `${kind}.bundle.json`), `${JSON.stringify(file, null, 2)}\n`);
    copyFileSync(handles, join(out, `${kind}.handles.json`));
    files.push(`${kind}.html`, `${kind}.bundle.json`, `${kind}.handles.json`);
  }
  writeFileSync(join(out, LIST), `${JSON.stringify({ withdrawn: list }, null, 2)}\n`);
  copyFileSync("LICENSE", join(out, "LICENSE"));
  files.push(LIST, "LICENSE");

  const sums = files.map((file) => `${sha256(join(out, file))}  ${file}\n`).join("");
  writeFileSync(join(out, "SHA256SUMS"), sums);
  return [...files, "SHA256SUMS"];
}

if (import.meta.main) {
  const [version = "", previous = ""] = process.argv.slice(2);
  // Every path of the tree is read from the repository's root, the previous list from where the
  // script was called.
  const handed = previous === "" ? "" : resolve(previous);
  process.chdir(fileURLToPath(new URL("../", import.meta.url)));
  await releaseFiles(version, handed, "dist");
  process.stdout.write(readFileSync(join("dist", "SHA256SUMS"), "utf8"));
}
