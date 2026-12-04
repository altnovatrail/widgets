// The purity of the layer, and what the shell and a kind's drawing may not reach, as ci-lint holds them: each sample
// below is linted by Biome with this repository's biome.json and its plugin biome/layer.grit, at a
// path of the layer or the shell and at paths outside it. Biome prints no diagnostics for a file it
// reads from stdin, so the samples are files of a temporary folder that holds a copy of the
// configuration.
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
  exponent: "export const value = 2 ** 0.5;",
  "exponent-assignment": "let value = 2;\nvalue **= 0.5;\nexport { value };",
  "exponent-bigint": "export const value = 2n ** 64n;",
  "import-meta": "export const value = import.meta.url;",
  "math-optional-random": "export const value = Math?.random();",
  "locale-optional": 'export const value = (text: string) => text?.localeCompare("b");',
  "locale-computed": 'export const value = (text: string) => text["toLocaleUpperCase"]();',
  "locale-reference": "export const value = String.prototype.localeCompare;",
  "node-modules-path":
    'import { test } from "../../node_modules/vitest/index.js";\nexport const value = test;',
  "check-import": 'import { other } from "./other.check.js";\nexport const value = other;',
  "test-import": 'import { other } from "./other.test.ts";\nexport const value = other;',
};

// What the layer may do: the members of Math whose result the standard fixes, the exact integers
// of bigint, which the generator of places of randomness computes in, and its own modules by
// relative paths.
const allowed: Record<string, string> = {
  bigint:
    "export const value = BigInt.asUintN(64, ((1n << 64n) - 1n) * 3n) >> 1n;\nexport const n = Number(BigInt(7) & 3n);",
  math: "export const value = Math.max(1, Math.floor(Math.PI), Math.sqrt(4), Math.imul(2, 3));",
  "math-optional": "export const value = Math?.max(1, 2);",
  "core-import": 'import { other } from "../../cores/other.js";\nexport const value = other;',
  "relative-import": 'import { other } from "./other.js";\nexport const value = other;',
  "parent-reexport": 'export * from "../other.js";',
  "type-import": 'import type { Other } from "./other.js";\nexport type Value = Other;',
  multiply: 'export const value = 2 * 3;\nexport const text = "**" + "**=";',
};

// What the shell must not do: go to the network, navigate, keep the learner's data, speak to a
// window past its port, reach a global object that holds all these, compile code from text, run
// code beside its document, draw at random, or reach Node.
const shellBanned: Record<string, string> = {
  fetch: 'export const value = fetch("https://example.org");',
  "xml-http-request": "export const value = new XMLHttpRequest();",
  "web-socket": 'export const value = new WebSocket("wss://example.org");',
  "event-source": 'export const value = new EventSource("/events");',
  beacon: 'export const value = navigator.sendBeacon("/b");',
  location: 'location.href = "https://example.org";',
  history: "history.back();",
  open: 'export const value = open("https://example.org");',
  "local-storage": 'export const value = localStorage.getItem("a");',
  "indexed-db": 'export const value = indexedDB.open("a");',
  parent: 'parent.postMessage("a", "*");',
  top: "export const value = top;",
  "post-message": 'postMessage("a", "*");',
  eval: 'export const value = eval("1");',
  function: 'export const value = Function("return 1");',
  crypto: "export const value = crypto.randomUUID();",
  process: "export const value = process.env;",
  "web-transport": 'export const value = new WebTransport("https://example.org");',
  "peer-connection": "export const value = new RTCPeerConnection();",
  "session-storage": 'export const value = sessionStorage.getItem("a");',
  caches: 'export const value = caches.open("a");',
  "cookie-store": 'export const value = cookieStore.get("a");',
  opener: "export const value = opener;",
  frames: "export const value = frames.length;",
  require: 'export const value = require("./other.js");',
  window: 'export const value = window.fetch("https://example.org");',
  self: "export const value = self.localStorage;",
  "global-this": 'export const value = globalThis.eval("1");',
  document: 'document.location.href = "https://example.org";',
  image: "export const value = new Image();",
  worker: 'export const value = new Worker("w.js");',
  "shared-worker": 'export const value = new SharedWorker("w.js");',
  "import-scripts": 'importScripts("https://example.org/a.js");',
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
  for (const [name, source] of Object.entries(shellBanned)) {
    write(`shell/sample/${name}.ts`, source);
    write(`shell/sample/${name}.test.ts`, source);
    write(`drawing/sample/${name}.ts`, source);
    write(`drawing/sample/${name}.test.ts`, source);
    write(`drawing/sample/${name}.engines.ts`, source);
    write(`drawing/sample/${name}.fixture.ts`, source);
    write(`template/dice/${name}.ts`, source);
    write(`template/dice/${name}.test.ts`, source);
  }
  // The test kind's rules, one file held as the layer's sources are: by the plugin and the globals.
  write("template/dice/kind.ts", "export const a = Math.random();\nexport const b = Date.now();");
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

describe("the shell's sources", () => {
  for (const name of Object.keys(shellBanned)) {
    test(`refuse ${name}, which its tests may use`, () => {
      expect(of(`shell/sample/${name}.ts`)).not.toEqual([]);
      expect(of(`shell/sample/${name}.test.ts`)).toEqual([]);
    });
  }
});

describe("a kind's drawing", () => {
  for (const name of Object.keys(shellBanned)) {
    test(`refuses ${name} as the shell does, which its tests and their shared modules may use`, () => {
      expect(of(`drawing/sample/${name}.ts`)).not.toEqual([]);
      expect(of(`drawing/sample/${name}.test.ts`)).toEqual([]);
      expect(of(`drawing/sample/${name}.engines.ts`)).toEqual([]);
      expect(of(`drawing/sample/${name}.fixture.ts`)).toEqual([]);
    });
  }
});

describe("the test host's own kind", () => {
  test("holds its rules as the layer's: no Math.random, no clock", () => {
    const rules = new Set(of("template/dice/kind.ts").map((d) => d.rule));
    expect(rules).toEqual(new Set(["plugin", "lint/style/noRestrictedGlobals"]));
  });

  for (const name of Object.keys(shellBanned)) {
    test(`refuses ${name} as a drawing does, which its tests may use`, () => {
      expect(of(`template/dice/${name}.ts`)).not.toEqual([]);
      expect(of(`template/dice/${name}.test.ts`)).toEqual([]);
    });
  }
});

// An import by a relative path may still leave the layer, for code no rule of the layer holds.
// The program of the layer is composite, so tsc refuses any file it reaches that its include does
// not list: the layer is checked in a temporary folder with a copy of the program.
describe("the program of the layer", () => {
  const tsc = path.join(root, "node_modules", ".bin", "tsc");
  let output = "";

  beforeAll(() => {
    const where = mkdtempSync(path.join(tmpdir(), "widgets-program-"));
    try {
      for (const file of ["package.json", "tsconfig.base.json", "tsconfig.layer.json"]) {
        cpSync(path.join(root, file), path.join(where, file));
      }
      const put = (file: string, source: string) => {
        mkdirSync(path.dirname(path.join(where, file)), { recursive: true });
        writeFileSync(path.join(where, file), `${source}\n`);
      };
      put("scripts/clock.ts", "export const now = 0;");
      put("kinds/sample/rules.ts", "export const rules = 1;");
      put(
        "cores/escape.ts",
        'import { now } from "../scripts/clock.js";\nexport const value = now;',
      );
      put(
        "cores/inside.ts",
        'import { rules } from "../kinds/sample/rules.js";\nexport const value = rules;',
      );
      const run = spawnSync(tsc, ["--noEmit", "-p", "tsconfig.layer.json"], {
        cwd: where,
        encoding: "utf8",
      });
      if (run.error) throw run.error;
      output = `${run.stdout}\n${run.stderr}`;
    } finally {
      rmSync(where, { recursive: true, force: true });
    }
  });

  test("refuses an import of a file outside the layer", () => {
    expect(output).toMatch(/cores\/escape\.ts\(1,\d+\): error TS6307/);
  });

  test("allows an import of another part of the layer", () => {
    expect(output).not.toMatch(/cores\/inside\.ts/);
    expect(output).not.toMatch(/kinds\/sample\/rules\.ts/);
  });
});
