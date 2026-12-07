// A kind's bundle: the widget's whole document as one file of HTML — its look, the skeleton it
// shows until the first frame, and the shell with the kind's rules and drawing as one script —, so
// that the host loads it as the iframe's document and nothing else, and its CSP lets those alone
// run by their digests.
//
//   node scripts/bundle.ts [folder]
//
// From the repository's root; just bundle writes dist/<kind>.html for each folder of drawing/, and
// a folder given is one inside the repository. The script is the entry main.ts of the kind's
// folder — drawing/<kind>, or another the caller gives, as the test host builds its own kind —
// with what it imports, bundled by Rolldown into one function that runs at once, minified; the
// look is the folder's style.css, with each shared look of the folder above it that it imports laid
// in its place. A warning of the bundler fails it.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { protocolVersion } from "../shell/messages.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/** A kind's bundle: the document, and the script and the look it holds. */
export interface Bundle {
  readonly kind: string;
  readonly html: string;
  readonly script: string;
  readonly style: string;
}

/** The kinds that have a drawing: each folder of drawing/ with its entry main.ts. */
export function kinds(repository: string = root): string[] {
  return readdirSync(join(repository, "drawing"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => readdirSync(join(repository, "drawing", name)).includes("main.ts"))
    .sort();
}

/** The document of a bundle around its script and look; throws where either would end its element early. */
export function documentOf(kind: string, script: string, style: string): string {
  if (/<\/script|<!--/i.test(script))
    throw new Error(`the script of ${kind} would end its element`);
  if (/<\/style/i.test(style)) throw new Error(`the look of ${kind} would end its element`);
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${kind}</title>`,
    `<style>${style}</style>`,
    "</head>",
    "<body>",
    '<div class="skeleton" aria-hidden="true"><div class="bar-shape"></div><div class="sheet-shape"><div class="shine"></div></div></div>',
    `<script>${script}</script>`,
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

/**
 * A script of the browser, built from an entry in the repository with what it imports, as one
 * function that runs at once, minified; a warning of the bundler fails it.
 */
export async function scriptOf(entry: string, repository: string = root): Promise<string> {
  const { rolldown } = await import("rolldown");
  const warnings: string[] = [];
  const build = await rolldown({
    input: entry,
    platform: "browser",
    cwd: repository,
    onLog: (level, log) => {
      warnings.push(`${level}: ${log.message}`);
    },
  });
  try {
    const { output } = await build.generate({ format: "iife", minify: true });
    if (warnings.length > 0)
      throw new Error(`the bundler warned on ${entry}:\n${warnings.join("\n")}`);
    if (output.length !== 1 || output[0].type !== "chunk") {
      throw new Error(`the build of ${entry} is not one script`);
    }
    return output[0].code.trim();
  } finally {
    await build.close();
  }
}

/**
 * A kind's bundle, built from the sources in the repository: its drawing's folder, drawing/<kind>
 * unless another is given, holds the entry main.ts and the look style.css.
 */
export async function bundle(
  kind: string,
  repository: string = root,
  folder: string = join(repository, "drawing", kind),
): Promise<Bundle> {
  const script = await scriptOf(join(folder, "main.ts"), repository);
  const style = lookOf(folder);
  return { kind, html: documentOf(kind, script, style), script, style };
}

// A browser reads every line's end in a document as LF before it hashes an element's text, so
// a look kept with CRLF would hash to a source the policy does not name.
const readLook = (file: string): string => readFileSync(file, "utf8").replace(/\r\n?/g, "\n");

/**
 * A drawing's look: its folder's style.css, each line `@import "../<name>.css";` in it replaced by
 * that shared look of the folder above, as the shared look of a thing, `drawing/things.css`, so
 * that the bundle loads nothing and a look shared by kinds is written once. Throws on an import of
 * any other form, which a bundle may not hold.
 */
export function lookOf(folder: string): string {
  const own = readLook(join(folder, "style.css")).replace(
    /^@import "\.\.\/([a-z][a-z0-9-]*\.css)";$/gm,
    (_, name: string) => readLook(join(folder, "..", name)).trim(),
  );
  if (/@import/i.test(own)) throw new Error(`the look of ${folder} imports by a form it may not`);
  return own.trim();
}

/** A text's hash source, as a CSP names it: sha256- and the base64 of its SHA-256. */
export const hashSource = (text: string): string =>
  `sha256-${createHash("sha256").update(text).digest("base64")}`;

/**
 * The CSP a host serves the bundle with: nothing loads, and only its own script and look run, by
 * their digests. The CSP is the host's to set; the test host and the author's page set this one,
 * and the widgets' domain the same from the bundle's file.
 */
export function policy(b: Pick<Bundle, "script" | "style">): string {
  return [
    "default-src 'none'",
    `script-src '${hashSource(b.script)}'`,
    `style-src '${hashSource(b.style)}'`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/**
 * The bundle's file of the widget protocol, <kind>.bundle.json, which a release carries beside the
 * bundle: what a host and the widgets' domain read of it before it loads, so that none parses HTML.
 */
export interface BundleFile {
  readonly kind: string;
  readonly kind_version: string;
  readonly protocol: string;
  readonly digest: string;
  readonly script: string;
  readonly style: string;
}

/**
 * The version of a kind's scene schema, MAJOR.MINOR, as the $id of kinds/<kind>/<kind>.schema.json
 * names it: the kind's registry gives both it and the version the kind's ready names.
 */
export function kindVersion(kind: string, repository: string = root): string {
  // The name goes into a pattern and a path, so it is a kind's name first.
  if (!/^[a-z][a-z0-9_]{0,63}$/.test(kind)) throw new Error(`"${kind}" is no kind's name`);
  const file = join(repository, "kinds", kind, `${kind}.schema.json`);
  if (!existsSync(file)) throw new Error(`${kind} has a bundle and no ${file}`);
  const { $id } = JSON.parse(readFileSync(file, "utf8")) as { $id?: unknown };
  const named = new RegExp(
    `/kinds/${kind}/((0|[1-9][0-9]{0,3})\\.(0|[1-9][0-9]{0,3}))/${kind}\\.schema\\.json$`,
  );
  const version = typeof $id === "string" ? named.exec($id)?.[1] : undefined;
  if (version === undefined) {
    throw new Error(
      `${file}: its $id names no version, as …/kinds/${kind}/<MAJOR.MINOR>/${kind}.schema.json`,
    );
  }
  return version;
}

/**
 * The bundle's file: the kind and its version, the protocol version of the shell the bundle is
 * built on, the digest of the document's bytes as a device part's listing names a file, and the
 * hash sources its policy names.
 */
export function bundleFile(b: Bundle, version: string): BundleFile {
  return {
    kind: b.kind,
    kind_version: version,
    protocol: protocolVersion,
    digest: `sha256:${createHash("sha256").update(b.html).digest("hex")}`,
    script: hashSource(b.script),
    style: hashSource(b.style),
  };
}

/** The folder the bundles go to: one inside the repository, never a path that leaves it. */
export function outputFolder(given: string, repository: string = root): string {
  const folder = resolve(repository, given);
  const inside = relative(repository, folder);
  if (inside === "" || inside.startsWith("..") || isAbsolute(inside)) {
    throw new Error(`the bundles go to a folder inside the repository, not ${given}`);
  }
  return folder;
}

async function main(given: string): Promise<void> {
  const folder = outputFolder(given);
  mkdirSync(folder, { recursive: true });
  for (const kind of kinds()) {
    const b = await bundle(kind);
    writeFileSync(join(folder, `${kind}.html`), b.html);
    console.log(`${join(folder, `${kind}.html`)}: ${Buffer.byteLength(b.html)} bytes`);
  }
}

if (import.meta.main) {
  await main(process.argv[2] ?? "dist");
}
