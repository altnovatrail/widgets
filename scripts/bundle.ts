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
// look is the folder's style.css. A warning of the bundler fails it.

import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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
  const style = readFileSync(join(folder, "style.css"), "utf8").trim();
  return { kind, html: documentOf(kind, script, style), script, style };
}

const digest = (text: string) => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

/**
 * The CSP a host serves the bundle with: nothing loads, and only its own script and look run, by
 * their digests. The CSP is the host's to set; the test host and the author's page set this one.
 */
export function policy(b: Bundle): string {
  return [
    "default-src 'none'",
    `script-src ${digest(b.script)}`,
    `style-src ${digest(b.style)}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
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
