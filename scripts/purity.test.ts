// The purity of the layer, as ci-lint holds it: each sample below is linted by Biome with this
// repository's biome.json and its plugin biome/layer.grit, at a path of the layer and at paths
// outside it. Biome prints no diagnostics for a file it reads from stdin, so the samples are
// files of a temporary folder that holds a copy of the configuration.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const biome = path.join(root, "node_modules", ".bin", "biome");

// What the layer must not do, each as a module of its own. The rules of the layer report these,
// by Biome's restricted globals or by the plugin; Biome's other rules are not counted.
const banned: Record<string, string> = {
  "math-random": "export const value = Math.random();",
  "math-computed": 'export const value = Math["random"]();',
  "math-destructured": "const { random } = Math;\nexport const value = random();",
  "math-alias": "const math = Math;\nexport const value = math.random();",
  "date-now": "export const value = Date.now();",
  "date-new": "export const value = new Date(0);",
  performance: "export const value = performance.now();",
  crypto: "export const value = crypto.getRandomValues(new Uint8Array(1));",
  "global-this": "export const value = globalThis.structuredClone;",
  "set-timeout": "setTimeout(() => {}, 0);",
  "set-interval": "setInterval(() => {}, 1);",
  "set-immediate": "setImmediate(() => {});",
  "queue-microtask": "queueMicrotask(() => {});",
  "animation-frame": "requestAnimationFrame(() => {});",
  document: "export const value = document.title;",
  window: "export const value = window.length;",
  self: "export const value = self.name;",
  navigator: "export const value = navigator.language;",
  process: "export const value = process.env;",
  require: 'export const value = require("./other.js");',
  intl: "export const value = new Intl.Collator();",
  "locale-compare": 'export const value = "a".localeCompare("b");',
  "to-locale-string": "export const value = (1).toLocaleString();",
  "weak-ref": "export const value = new WeakRef({});",
  finalization: "export const value = new FinalizationRegistry(() => {});",
  "node-import": 'import { readFileSync } from "node:fs";\nexport const value = readFileSync;',
  "package-import": 'import { test } from "vitest";\nexport const value = test;',
  "side-effect-import": 'import "node:fs";',
  "package-reexport": 'export { test } from "vitest";',
  "dynamic-import": 'export const value = import("./other.js");',
  "function-constructor": 'export const value = Function("return 1")();',
  "math-sin": "export const value = Math.sin(1);",
  "math-pow": "export const value = Math.pow(2, 3);",
  "math-optional-random": "export const value = Math?.random();",
  "locale-optional": 'export const value = (text: string) => text?.localeCompare("b");',
  "locale-computed": 'export const value = (text: string) => text["toLocaleUpperCase"]();',
  "locale-reference": "export const value = String.prototype.localeCompare;",
  "node-modules-path":
    'import { test } from "../../node_modules/vitest/index.js";\nexport const value = test;',
  "check-import": 'import { other } from "./other.check.js";\nexport const value = other;',
  "test-import": 'import { other } from "./other.test.ts";\nexport const value = other;',
};

// What the layer may do: the members of Math whose result the standard fixes, and its own modules
// by relative paths.
const allowed: Record<string, string> = {
  math: "export const value = Math.max(1, Math.floor(Math.PI), Math.sqrt(4), Math.imul(2, 3));",
  "math-optional": "export const value = Math?.max(1, 2);",
  "core-import": 'import { other } from "../../cores/other.js";\nexport const value = other;',
  "relative-import": 'import { other } from "./other.js";\nexport const value = other;',
  "parent-reexport": 'export * from "../other.js";',
  "type-import": 'import type { Other } from "./other.js";\nexport type Value = Other;',
};

type Diagnostic = { rule: string; file: string; message: string };

let folder = "";
let diagnostics: Diagnostic[] = [];

// The errors of the layer's rules, from Biome's reporter for GitHub: one line each,
// "::error title=<rule>,file=<path>,line=…::<message>". Only errors count, since only they fail
// biome ci: a rule of the layer lowered to a warning fails these tests.
function layerDiagnostics(output: string): Diagnostic[] {
  const found: Diagnostic[] = [];
  for (const line of output.split("\n")) {
    const match = /^::error title=([^,]+),file=([^,]+),[^:]*::(.*)$/.exec(line);
    if (!match) continue;
    const [, rule = "", file = "", message = ""] = match;
    if (rule !== "plugin" && rule !== "lint/style/noRestrictedGlobals") continue;
    found.push({ rule, file: path.relative(folder, file), message });
  }
  return found;
}

function write(file: string, source: string): void {
  mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
  writeFileSync(path.join(folder, file), `${source}\n`);
}

beforeAll(() => {
  folder = mkdtempSync(path.join(tmpdir(), "widgets-purity-"));
  cpSync(path.join(root, "biome.json"), path.join(folder, "biome.json"));
  cpSync(path.join(root, "biome"), path.join(folder, "biome"), { recursive: true });
  for (const [name, source] of Object.entries(banned)) {
    write(`kinds/sample/${name}.ts`, source);
    write(`cores/sample/${name}.ts`, source);
    write(`kinds/sample/${name}.test.ts`, source);
    write(`cores/sample/${name}.check.ts`, source);
    write(`scripts/${name}.ts`, source);
  }
  for (const [name, source] of Object.entries(allowed)) write(`kinds/sample/${name}.ts`, source);
  const run = spawnSync(biome, ["lint", "--reporter=github", "--max-diagnostics=none", "."], {
    cwd: folder,
    encoding: "utf8",
  });
  if (run.error) throw run.error;
  diagnostics = layerDiagnostics(`${run.stdout}\n${run.stderr}`);
});

afterAll(() => {
  if (folder) rmSync(folder, { recursive: true, force: true });
});

const of = (file: string) => diagnostics.filter((diagnostic) => diagnostic.file === file);

describe("the layer's sources", () => {
  for (const name of Object.keys(banned)) {
    test(`refuse ${name} in a kind and in a core`, () => {
      expect(of(`kinds/sample/${name}.ts`)).not.toEqual([]);
      expect(of(`cores/sample/${name}.ts`)).not.toEqual([]);
    });
  }

  for (const name of Object.keys(allowed)) {
    test(`allow ${name}`, () => {
      expect(of(`kinds/sample/${name}.ts`)).toEqual([]);
    });
  }
});

describe("outside the layer's sources", () => {
  for (const name of Object.keys(banned)) {
    test(`the tests, the type checks and the scripts may use ${name}`, () => {
      expect(of(`kinds/sample/${name}.test.ts`)).toEqual([]);
      expect(of(`cores/sample/${name}.check.ts`)).toEqual([]);
      expect(of(`scripts/${name}.ts`)).toEqual([]);
    });
  }
});
