// The check of the imports of show handles: the repository's modules pass it, and a sample that
// reaches the solver, at once or through a helper, fails it.
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, expect, test } from "vitest";
import { check, notSolvers, reached, showModules, solvers } from "./show-imports.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const samples = mkdtempSync(path.join(tmpdir(), "show-imports-"));
afterAll(() => {
  rmSync(samples, { recursive: true, force: true });
});

// A sample module outside the repository, which imports the repository's modules by their paths.
function sample(name: string, imports: readonly string[]): string {
  const file = path.join(samples, name);
  const lines = imports.map(
    (module, i) =>
      `import * as m${i} from ${JSON.stringify(module.startsWith(".") ? module : path.join(root, module))};\nexport const k${i} = m${i};`,
  );
  writeFileSync(file, `${lines.join("\n")}\n`);
  return file;
}

test("every module of cores/ is a solver or named as none", () => {
  const modules = readdirSync(path.join(root, "cores"))
    .filter((file) => file.endsWith(".ts") && !/\.(test|check)\.ts$/.test(file))
    .map((file) => `cores/${file}`)
    .sort();
  expect(modules).toEqual([...solvers, ...notSolvers].sort());
});

test("the repository's modules of show handles reach no solver", () => {
  expect(showModules(root)).toContain(path.join("shell", "show.ts"));
  expect(showModules(root)).toContain(path.join("drawing", "bars", "show.ts"));
  expect(showModules(root)).toContain(path.join("drawing", "cells", "show.ts"));
  expect(showModules(root)).toContain(path.join("drawing", "line", "show.ts"));
  expect(showModules(root)).toContain(path.join("template", "dice", "show.ts"));
  expect(check(root)).toEqual([]);
});

test("a module of show handles that reaches the solver fails, through a helper too", () => {
  const direct = sample("direct.ts", ["cores/search.ts"]);
  sample("helper.ts", ["cores/kind.ts", "cores/search.ts"]);
  const through = sample("through.ts", ["./helper.ts"]);
  const clean = sample("clean.ts", ["cores/kind.ts", "cores/random.ts", "shell/show.ts"]);
  expect(check(root, [direct, through, clean])).toEqual([
    `${direct} reaches the solver cores/enumerate.ts, cores/search.ts`,
    `${through} reaches the solver cores/enumerate.ts, cores/search.ts`,
  ]);
  expect(reached(root, clean)).toContain(path.join("shell", "handles.json"));
});

test("a module tsc cannot list throws", () => {
  expect(() => reached(root, path.join(samples, "missing.ts"))).toThrow(/could not list/);
});
