// After just build: the package the way a module's build takes it.
//
//   node scripts/package.ts
//
// From the repository's root. The manifest gives the entry points of the cores and of every kind
// and depends on nothing; npm pack takes the build, the schemas and every scene vector, and nothing
// of the sources, the tests or the tools. The archive is then installed in a fresh folder outside
// the repository, where a name resolves to nothing but what the archive holds, and nothing else
// may be installed with it: this script copies itself there and runs as the consumer, importing
// each entry point by the package's name and proving every vector by the installed build; and the
// declarations type-check a consumer there, with their own types checked too. Inside the
// repository the package's name would resolve to the working tree, which holds what the archive
// may lack.
//
// The script imports nothing but Node's own modules, so that its copy runs where only the archive
// is installed.

import { execFileSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

const NAME = "@altnovatrail/widgets";

/** The first integer of the stream from the words 1 and 2, as Go's NewPCG(1, 2) draws it. */
const GO_FIRST = 14192431797130687760n;

/** The fields by which a package depends on another at run time: the package has none. */
const DEPENDENCIES = [
  "dependencies",
  "peerDependencies",
  "optionalDependencies",
  "bundleDependencies",
  "bundledDependencies",
];

/** A target of an entry point: a module with its declarations, or a file of JSON as it is. */
type Target = string | { readonly types: string; readonly default: string };

/**
 * The entry points of the package and their targets: its manifest, for the version a consumer
 * took; the interface of a kind, the canonical key, the search core, the core of enumeration and
 * the generator, and the schema of vectors; and for each kind its module, its parts, its schema, its
 * handles and its vectors. The schema of a handles file is the widget protocol's, which spec's package
 * carries.
 */
export function expectedExports(kinds: readonly string[]): Record<string, Target> {
  const module = (path: string): Target => ({
    types: `./lib/${path}.d.ts`,
    default: `./lib/${path}.js`,
  });
  const entries: Record<string, Target> = {
    "./package.json": "./package.json",
    "./cores/kind": module("cores/kind"),
    "./cores/key": module("cores/key"),
    "./cores/search": module("cores/search"),
    "./cores/enumerate": module("cores/enumerate"),
    "./cores/random": module("cores/random"),
    "./cores/vector.schema.json": "./cores/vector.schema.json",
  };
  for (const kind of kinds) {
    entries[`./kinds/${kind}`] = module(`kinds/${kind}/index`);
    entries[`./kinds/${kind}/parts`] = module(`kinds/${kind}/parts`);
    entries[`./kinds/${kind}/${kind}.schema.json`] = `./kinds/${kind}/${kind}.schema.json`;
    entries[`./kinds/${kind}/${kind}.handles.json`] = `./kinds/${kind}/${kind}.handles.json`;
    entries[`./kinds/${kind}/vectors/*`] = `./kinds/${kind}/vectors/*`;
  }
  return entries;
}

/** The files the targets name, each relative to the package's root, the pattern of vectors aside. */
export function targetFiles(kinds: readonly string[]): string[] {
  return Object.values(expectedExports(kinds))
    .flatMap((target) => (typeof target === "string" ? [target] : [target.types, target.default]))
    .filter((target) => !target.endsWith("*"))
    .map((target) => target.slice("./".length));
}

/** Every problem with package.json: a dependency, the module system, an entry point. */
export function manifestProblems(
  manifest: Readonly<Record<string, unknown>>,
  kinds: readonly string[],
): string[] {
  const problems: string[] = [];
  for (const field of DEPENDENCIES) {
    if (field in manifest) {
      problems.push(`package.json has ${field}, and the package depends on nothing at run time`);
    }
  }
  if (manifest.type !== "module") problems.push("package.json does not make the package ESM");
  const exports = (manifest.exports ?? {}) as Readonly<Record<string, unknown>>;
  const expected = expectedExports(kinds);
  for (const [entry, target] of Object.entries(expected)) {
    // As a string, so that the order of the conditions counts: TypeScript reads types first.
    if (JSON.stringify(exports[entry]) !== JSON.stringify(target)) {
      problems.push(
        `exports["${entry}"] is ${JSON.stringify(exports[entry])}, not ${JSON.stringify(target)}`,
      );
    }
  }
  for (const entry of Object.keys(exports)) {
    if (!(entry in expected))
      problems.push(`exports names ${entry}, which is no core's and no kind's`);
  }
  return problems;
}

/** The files npm always adds besides those package.json names. */
const ALWAYS = new Set(["package.json", "README.md", "LICENSE"]);
/** A file of the build: JavaScript or a declaration, at any depth under lib/cores or lib/kinds. */
const BUILT = /^lib\/(cores|kinds)\/(?:[^/]+\/)*[^/]+\.(js|d\.ts)$/;
/** What the build leaves out: tests and type checks. */
const NOT_SHIPPED = /\.(test|check)\.(js|d\.ts)$/;

/** Every problem with the files npm pack takes, against each kind's vectors in the tree. */
export function packProblems(
  paths: readonly string[],
  kinds: readonly string[],
  vectors: Readonly<Record<string, readonly string[]>>,
): string[] {
  const problems: string[] = [];
  const data = new Set(["cores/vector.schema.json"]);
  for (const kind of kinds) {
    data.add(`kinds/${kind}/${kind}.schema.json`);
    data.add(`kinds/${kind}/${kind}.handles.json`);
    for (const file of vectors[kind] ?? []) data.add(`kinds/${kind}/vectors/${file}`);
  }
  for (const path of paths) {
    if (ALWAYS.has(path) || data.has(path)) continue;
    if (!BUILT.test(path) || NOT_SHIPPED.test(path)) {
      problems.push(`npm pack takes ${path}, which is not part of the package`);
    }
  }
  for (const path of new Set(["package.json", "LICENSE", ...targetFiles(kinds), ...data])) {
    if (!paths.includes(path)) problems.push(`npm pack leaves out ${path}`);
  }
  return problems;
}

/** The package as a consumer has it, each entry point named without the package's name. */
export interface Installed {
  import(entry: string): Promise<Readonly<Record<string, unknown>>>;
  /** The JSON of the file an entry point resolves to. */
  json(entry: string): unknown;
  /** The files of a kind's vectors, from the folder beside the kind's schema. */
  vectors(kind: string): readonly string[];
}

/** The keywords a form of a key may use, each read by fits. */
const KEY_KEYWORDS = new Set([
  ...["description", "$ref", "oneOf", "anyOf", "const", "enum", "type", "minimum", "maximum"],
  ...["pattern", "prefixItems", "items", "minItems", "maxItems", "uniqueItems"],
]);

/** Whether a JSON value is of a type of JSON Schema, integer a number with no fraction. */
function ofType(type: unknown, value: unknown): boolean {
  switch (type) {
    case "integer":
      return Number.isInteger(value);
    case "number":
      return typeof value === "number";
    case "string":
    case "boolean":
      return typeof value === type;
    case "null":
      return value === null;
    case "array":
      return Array.isArray(value);
    case "object":
      return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  throw new Error(`no type ${JSON.stringify(type)} of JSON Schema`);
}

/**
 * Whether a value fits a form of a key, read by the few keywords such a form uses, a reference
 * into the kind's own schema among them; it throws on any other keyword, so that a form it cannot
 * read fails rather than passes. The copy of this script runs where only the archive is, with no
 * validator to hand.
 */
export function fits(
  form: unknown,
  value: unknown,
  root: Readonly<Record<string, unknown>>,
): boolean {
  if (typeof form !== "object" || form === null || Array.isArray(form)) {
    throw new Error(`a form of a key is ${JSON.stringify(form)}, no schema`);
  }
  const s = form as Readonly<Record<string, unknown>>;
  for (const keyword of Object.keys(s)) {
    if (!KEY_KEYWORDS.has(keyword)) throw new Error(`a form of a key uses ${keyword}`);
  }
  if (s.$ref !== undefined) {
    const name = /^#\/\$defs\/([^/]+)$/.exec(String(s.$ref))?.[1];
    const target = name === undefined ? undefined : (root.$defs as Record<string, unknown>)?.[name];
    if (target === undefined) throw new Error(`a form of a key refers to ${String(s.$ref)}`);
    if (!fits(target, value, root)) return false;
  }
  if (Array.isArray(s.oneOf) && s.oneOf.filter((one) => fits(one, value, root)).length !== 1) {
    return false;
  }
  if (Array.isArray(s.anyOf) && !s.anyOf.some((one) => fits(one, value, root))) return false;
  if ("const" in s && !isDeepStrictEqual(s.const, value)) return false;
  if (Array.isArray(s.enum) && !s.enum.some((one) => isDeepStrictEqual(one, value))) return false;
  if (s.type !== undefined && !ofType(s.type, value)) return false;
  if (typeof value === "number") {
    if (typeof s.minimum === "number" && value < s.minimum) return false;
    if (typeof s.maximum === "number" && value > s.maximum) return false;
  }
  if (typeof value === "string" && typeof s.pattern === "string") {
    if (!new RegExp(s.pattern, "u").test(value)) return false;
  }
  if (Array.isArray(value)) {
    if (typeof s.minItems === "number" && value.length < s.minItems) return false;
    if (typeof s.maxItems === "number" && value.length > s.maxItems) return false;
    // An item at a place prefixItems gives a form is held to that form, and items to the rest.
    const given = s.prefixItems;
    if (given !== undefined && !Array.isArray(given)) {
      throw new Error("a form of a key has prefixItems that is no list");
    }
    const prefix: readonly unknown[] = given ?? [];
    if (!prefix.every((one, i) => i >= value.length || fits(one, value[i], root))) return false;
    const rest = value.slice(prefix.length);
    if (s.items !== undefined && !rest.every((item) => fits(s.items, item, root))) return false;
    if (
      s.uniqueItems === true &&
      value.some((item, i) => value.findIndex((other) => isDeepStrictEqual(other, item)) !== i)
    ) {
      return false;
    }
  }
  return true;
}

/** Why a key does not fit its kind's form, or undefined where it fits. */
function keyProblem(
  form: unknown,
  key: unknown,
  root: Readonly<Record<string, unknown>>,
): string | undefined {
  try {
    return fits(form, key, root) ? undefined : "is not of the form $defs/key declares";
  } catch (error) {
    return `cannot be read against $defs/key: ${(error as Error).message}`;
  }
}

/**
 * Every problem a consumer meets: an entry point that does not load or lacks what it gives, a
 * schema without its $id or without the form of a key, a kind with no parts, no handle or no vector,
 * and a vector whose proof the package's solver does not give, or whose key is not of its kind's
 * form.
 */
export async function consumerProblems(
  kinds: readonly string[],
  installed: Installed,
): Promise<string[]> {
  const problems: string[] = [];
  const load = async (entry: string): Promise<Readonly<Record<string, unknown>>> => {
    try {
      return await installed.import(entry);
    } catch (error) {
      problems.push(`${NAME}/${entry} does not load: ${(error as Error).message}`);
      return {};
    }
  };
  const json = (entry: string): Readonly<Record<string, unknown>> | undefined => {
    try {
      return installed.json(entry) as Readonly<Record<string, unknown>>;
    } catch (error) {
      problems.push(`${NAME}/${entry} cannot be read: ${(error as Error).message}`);
      return undefined;
    }
  };
  const schema = (entry: string): Readonly<Record<string, unknown>> | undefined => {
    const read = json(entry);
    if (read !== undefined && typeof read.$id !== "string") {
      problems.push(`${NAME}/${entry} has no $id`);
    }
    return read;
  };

  const manifest = json("package.json");
  if (manifest !== undefined && manifest.name !== NAME) {
    problems.push(`${NAME}/package.json names ${String(manifest.name)}`);
  }
  await load("cores/kind");
  const { canonicalKey } = await load("cores/key");
  if (typeof canonicalKey !== "function") problems.push(`${NAME}/cores/key gives no canonicalKey`);
  const { place, placeAt, streamFrom } = await load("cores/random");
  if (
    typeof place !== "function" ||
    typeof placeAt !== "function" ||
    typeof streamFrom !== "function"
  ) {
    problems.push(`${NAME}/cores/random gives no place, placeAt and streamFrom`);
  } else {
    const start = streamFrom as (words: { high: bigint; low: bigint }) => { integer(): bigint };
    try {
      const first = start({ high: 1n, low: 2n }).integer();
      if (first !== GO_FIRST) {
        problems.push(`${NAME}/cores/random draws ${first} first from the words 1 and 2, not Go's`);
      }
    } catch (error) {
      problems.push(`${NAME}/cores/random throws: ${(error as Error).message}`);
    }
  }
  const { counted, extreme, ways } = await load("cores/enumerate");
  if (
    typeof counted !== "function" ||
    typeof extreme !== "function" ||
    typeof ways !== "function"
  ) {
    problems.push(`${NAME}/cores/enumerate gives no counted, extreme and ways`);
  } else {
    const nodes = [3, 5, 4].map((state, index) => ({ index, goal: true, state }));
    try {
      const most = (extreme as (...a: unknown[]) => { value: number } | undefined)(
        nodes,
        "max",
        (state: number) => state,
      );
      if (most?.value !== 5) {
        problems.push(`${NAME}/cores/enumerate finds ${most?.value} the greatest of 3, 5 and 4`);
      }
    } catch (error) {
      problems.push(`${NAME}/cores/enumerate throws: ${(error as Error).message}`);
    }
  }
  const { prove, proofJson, stateGraph } = await load("cores/search");
  if (typeof stateGraph !== "function") problems.push(`${NAME}/cores/search gives no stateGraph`);
  if (typeof prove !== "function" || typeof proofJson !== "function") {
    problems.push(`${NAME}/cores/search gives no prove and proofJson`);
    return problems;
  }
  schema("cores/vector.schema.json");

  for (const kind of kinds) {
    const entry = await load(`kinds/${kind}`);
    const given = entry[kind] as
      | { readonly limit?: unknown; readonly workLimit?: unknown }
      | undefined;
    if (
      typeof given !== "object" ||
      given === null ||
      typeof entry.limit !== "number" ||
      given.limit !== entry.limit ||
      typeof entry.workLimit !== "number" ||
      given.workLimit !== entry.workLimit
    ) {
      problems.push(`${NAME}/kinds/${kind} does not give the kind ${kind} and its limits`);
      continue;
    }
    const { parts } = await load(`kinds/${kind}/parts`);
    if (typeof parts !== "function") problems.push(`${NAME}/kinds/${kind}/parts gives no parts`);
    const kindSchema = schema(`kinds/${kind}/${kind}.schema.json`);
    const keyForm = (kindSchema?.$defs as Readonly<Record<string, unknown>> | undefined)?.key;
    if (kindSchema !== undefined && keyForm === undefined) {
      problems.push(`${NAME}/kinds/${kind}/${kind}.schema.json declares no key under $defs/key`);
    }
    const handles = json(`kinds/${kind}/${kind}.handles.json`)?.handles;
    if (!Array.isArray(handles) || handles.length === 0) {
      problems.push(`${NAME}/kinds/${kind}/${kind}.handles.json lists no handle`);
    }
    let files: readonly string[] = [];
    try {
      files = installed.vectors(kind);
    } catch (error) {
      problems.push(`the vectors of ${kind} cannot be listed: ${(error as Error).message}`);
    }
    if (files.length === 0) problems.push(`the package has no vector of ${kind}`);
    for (const file of files) {
      const vector = json(`kinds/${kind}/vectors/${file}`);
      if (vector === undefined) continue;
      try {
        const proof = proofJson(prove(given, vector.scene, vector.seed));
        if (!isDeepStrictEqual(proof, vector.proof)) {
          problems.push(`${kind}/vectors/${file}: the package proves ${JSON.stringify(proof)}`);
        }
        const key = (proof as { readonly key?: unknown }).key;
        const wrong =
          key === undefined || keyForm === undefined
            ? undefined
            : keyProblem(keyForm, key, kindSchema ?? {});
        if (wrong !== undefined) {
          problems.push(`${kind}/vectors/${file}: the key ${JSON.stringify(key)} ${wrong}`);
        }
      } catch (error) {
        problems.push(`${kind}/vectors/${file}: the package throws: ${(error as Error).message}`);
      }
    }
  }
  return problems;
}

/** A consumer in TypeScript of every entry point that has declarations. */
export function typedConsumer(kinds: readonly string[]): string {
  const lines = [
    `import type { Ask, Json, ProofJson } from "${NAME}/cores/kind";`,
    `import { canonicalKey } from "${NAME}/cores/key";`,
    `import { proofJson, prove, stateGraph } from "${NAME}/cores/search";`,
    `import { counted, extreme, ways } from "${NAME}/cores/enumerate";`,
    `import { place, placeAt, type Stream, streamFrom } from "${NAME}/cores/random";`,
    ...kinds.map((kind, i) => `import * as kind${i} from "${NAME}/kinds/${kind}";`),
    ...kinds.map((kind, i) => `import { parts as parts${i} } from "${NAME}/kinds/${kind}/parts";`),
    `export const asks: Ask<Json> = { key: "max", measure: () => 0 };`,
    `export const most: number | undefined = extreme([{ index: 0, goal: true, state: 2 }], "max", (state: number) => state)?.value;`,
    `export const enumerate: readonly unknown[] = [counted, ways];`,
    `export const key: string = canonicalKey(["scene", 0] satisfies Json);`,
    `export const stream: Stream = streamFrom({ high: 1n, low: 2n });`,
    `export const drawn: bigint = place("0", ["a"]).below(6n);`,
    `export const atMove: bigint = placeAt({ version: 0, seed: "0" }, ["a"]).integer();`,
  ];
  kinds.forEach((kind, i) => {
    lines.push(
      `export const proof${i}: ProofJson = proofJson(prove(kind${i}["${kind}"], {}, "0"));`,
    );
    lines.push(`export const limit${i}: number = kind${i}.limit;`);
    lines.push(`export const workLimit${i}: number = kind${i}.workLimit;`);
    lines.push(
      `export const ids${i}: (...scene: Parameters<typeof parts${i}>) => readonly string[] = (...scene) => parts${i}(...scene).map(({ id }) => id);`,
    );
    lines.push(`export const graph${i}: boolean = stateGraph(kind${i}["${kind}"], {}, "0").ok;`);
  });
  return `${lines.join("\n")}\n`;
}

/** The package as the consumer's folder has it installed. */
function installedHere(): Installed {
  const path = (entry: string): string => fileURLToPath(import.meta.resolve(`${NAME}/${entry}`));
  return {
    import: (entry) => import(`${NAME}/${entry}`),
    json: (entry) => JSON.parse(readFileSync(path(entry), "utf8")),
    vectors: (kind) =>
      readdirSync(join(dirname(path(`kinds/${kind}/${kind}.schema.json`)), "vectors"))
        .filter((file) => file.endsWith(".json"))
        .sort(),
  };
}

/** The files of JSON in a folder of the tree, none where it has no such folder. */
const jsonFiles = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder)
        .filter((file) => file.endsWith(".json"))
        .sort()
    : [];

/** Node's program run by this very Node, with its output; npm and tsc are looked up in no PATH. */
function run(script: string, args: readonly string[], cwd: string): string {
  return execFileSync(process.execPath, [script, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/**
 * A copy in a new folder of what npm pack takes of the tree, by npm's own list from package.json:
 * every file readable by all and written by its owner alone, whatever the umask of whoever built
 * lib/, since npm pack keeps the modes it finds, and the same commit then packs the same bytes.
 */
function copyPacked(npm: string, folder: string): void {
  const listed = JSON.parse(run(npm, ["pack", "--dry-run", "--json", "--ignore-scripts"], ".")) as {
    files: { path: string }[];
  }[];
  const folders = new Set([folder]);
  for (const { path } of listed[0]?.files ?? []) {
    const target = join(folder, path);
    for (let parent = dirname(target); !folders.has(parent); parent = dirname(parent)) {
      folders.add(parent);
    }
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(path, target);
    chmodSync(target, 0o644);
  }
  for (const made of folders) chmodSync(made, 0o755);
}

/** What a program that failed printed, or the error's message where it printed nothing. */
function failure(error: unknown): string {
  const { stdout, stderr, message } = error as {
    stdout?: string;
    stderr?: string;
    message: string;
  };
  const printed = `${stdout ?? ""}${stderr ?? ""}`.trim();
  return printed === "" ? message : printed;
}

/**
 * Every problem with the package, from the repository's root, after just build: the manifest, the
 * archive npm pack makes, and the archive installed in a fresh folder, where the consumer runs and
 * the declarations are type-checked. Given a version, the archive is packed from a copy of what npm
 * pack takes, with that version in the copy's manifest alone, so that the tree keeps 0.0.0; given a
 * folder too, the archive goes there once no problem is found, the very bytes that were checked.
 */
export async function check(version?: string, into?: string): Promise<string[]> {
  const manifest = JSON.parse(readFileSync("package.json", "utf8")) as Record<string, unknown>;
  const kinds = readdirSync("kinds", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const vectors = Object.fromEntries(
    kinds.map((kind) => [kind, jsonFiles(`kinds/${kind}/vectors`)]),
  );

  const problems = manifestProblems(manifest, kinds);
  for (const file of targetFiles(kinds)) {
    if (!existsSync(file)) problems.push(`${file} is not there: just build makes lib/`);
  }
  if (problems.length > 0) return problems;

  // The npm that comes with this very Node, by its path in Node's distribution.
  const npm = join(
    dirname(process.execPath),
    "..",
    "lib",
    "node_modules",
    "npm",
    "bin",
    "npm-cli.js",
  );
  if (!existsSync(npm)) return [`npm is not at ${npm}, beside this Node`];
  const tsc = join("node_modules", "typescript", "bin", "tsc");

  const work = mkdtempSync(join(tmpdir(), "widgets-package-"));
  let step = "npm pack";
  try {
    const from = version === undefined ? "." : join(work, "stage");
    if (version !== undefined) {
      step = `the copy at version ${version}`;
      copyPacked(npm, from);
      run(npm, ["pkg", "set", `version=${version}`], from);
      step = "npm pack";
    }
    const packed = JSON.parse(
      run(npm, ["pack", "--json", "--ignore-scripts", "--pack-destination", work], from),
    ) as { filename: string; files: { path: string }[] }[];
    const archive = packed[0];
    if (archive === undefined) return ["npm pack made no archive"];
    problems.push(
      ...packProblems(
        archive.files.map((file) => file.path),
        kinds,
        vectors,
      ),
    );

    const consumer = join(work, "consumer");
    mkdirSync(consumer);
    writeFileSync(
      join(consumer, "package.json"),
      `${JSON.stringify({ name: "consumer", private: true, type: "module" })}\n`,
    );
    step = "installing the archive";
    run(
      npm,
      [
        "install",
        join(work, archive.filename),
        ...["--offline", "--ignore-scripts", "--no-audit", "--no-fund"],
        ...["--cache", join(work, "cache")],
      ],
      consumer,
    );
    const modules = join(consumer, "node_modules");
    const installed = readdirSync(modules)
      .filter((name) => !name.startsWith("."))
      .flatMap((name) =>
        name.startsWith("@")
          ? readdirSync(join(modules, name)).map((sub) => `${name}/${sub}`)
          : [name],
      );
    if (!isDeepStrictEqual(installed, [NAME])) {
      problems.push(`installing the archive installs ${installed.join(", ")}, not ${NAME} alone`);
    }

    step = "the consumer";
    copyFileSync(fileURLToPath(import.meta.url), join(consumer, "package.ts"));
    problems.push(...(JSON.parse(run("package.ts", ["consumer", ...kinds], consumer)) as string[]));

    writeFileSync(join(consumer, "typed.ts"), typedConsumer(kinds));
    writeFileSync(
      join(consumer, "tsconfig.json"),
      `${JSON.stringify({
        compilerOptions: {
          target: "ES2022",
          lib: ["ES2022"],
          module: "NodeNext",
          moduleResolution: "NodeNext",
          types: [],
          strict: true,
          noEmit: true,
          skipLibCheck: false,
        },
        files: ["typed.ts"],
      })}\n`,
    );
    step = "the declarations' type check of a consumer";
    run(tsc, ["-p", join(consumer, "tsconfig.json")], ".");
    if (into !== undefined && problems.length === 0) {
      copyFileSync(join(work, archive.filename), join(into, archive.filename));
    }
  } catch (error) {
    problems.push(`${step} failed:\n${failure(error)}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  return problems;
}

if (import.meta.main) {
  if (process.argv[2] === "consumer") {
    console.log(JSON.stringify(await consumerProblems(process.argv.slice(3), installedHere())));
  } else {
    const problems = await check();
    for (const problem of problems) console.log(`package: ${problem}`);
    const count = problems.length;
    console.log(count === 0 ? "package: ok" : `package: ${count} problem${count === 1 ? "" : "s"}`);
    process.exitCode = count === 0 ? 0 : 1;
  }
}
