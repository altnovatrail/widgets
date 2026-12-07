// The check that a show handle reveals nothing the solver knows: a module of show handles — a
// file named show.ts, the shell's or a kind's — reaches no core of solvers by any chain of
// imports. The chain is the compiler's own: tsc lists every file a module brings into its program,
// so a helper between a show module and the solver hides nothing.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

/** The cores of solvers: a module of show handles reaches none of them. */
export const solvers = [
  "cores/constraints.ts",
  "cores/enumerate.ts",
  "cores/games.ts",
  "cores/search.ts",
];

/** The other modules of cores/, which a show module may reach: no solver among them. */
export const notSolvers = [
  "cores/arith.ts",
  "cores/json.ts",
  "cores/key.ts",
  "cores/kind.ts",
  "cores/random.ts",
  "cores/registry.ts",
];

// Folders that hold no source of this repository's.
const skipped = new Set([".git", "node_modules", "lib", "coverage", "spec", "docs", "format"]);

/** Every module of show handles under the root, by its path from the root. */
export function showModules(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const at = path.join(dir, entry.name);
      if (entry.isDirectory() && !skipped.has(entry.name)) walk(at);
      else if (entry.isFile() && entry.name === "show.ts") found.push(at);
    }
  };
  walk("");
  // By UTF-16 code units, the same on every machine.
  return found.sort((a, b) => Number(a > b) - Number(a < b));
}

/** Every file of the repository's own a module brings into its program, by its path from the root. */
export function reached(root: string, module: string): string[] {
  const tsc = path.join(root, "node_modules", "typescript", "bin", "tsc");
  const run = spawnSync(
    process.execPath,
    [
      tsc,
      "--ignoreConfig",
      "--listFilesOnly",
      "--noLib",
      "--types",
      "",
      "--module",
      "nodenext",
      "--moduleResolution",
      "nodenext",
      "--resolveJsonModule",
      "--allowImportingTsExtensions",
      "--noEmit",
      path.resolve(root, module),
    ],
    { cwd: root, encoding: "utf8" },
  );
  if (run.status !== 0) throw new Error(`tsc could not list ${module}: ${run.stdout}${run.stderr}`);
  return run.stdout
    .split("\n")
    .filter((line) => line !== "" && !line.includes(`${path.sep}node_modules${path.sep}`))
    .map((line) => path.relative(root, line));
}

/** Each module of show handles that reaches a solver, with the solvers it reaches. */
export function check(root: string, modules = showModules(root)): string[] {
  return modules.flatMap((module) => {
    const hits = reached(root, module).filter((file) => solvers.includes(file));
    return hits.length === 0 ? [] : [`${module} reaches the solver ${hits.join(", ")}`];
  });
}
