// The checks CI runs, held to the justfile's recipes: the tests in the browsers are dealt among
// several jobs, so that none passes the limit of time a job has, and a recipe no job runs, or a
// file of tests no recipe takes in an engine, would pass unseen — every check that does run green.
import { readdirSync, readFileSync } from "node:fs";
import { matchesGlob } from "node:path";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { ENGINES } from "../template/harness.ts";

const root = new URL("../", import.meta.url);
const justfile = readFileSync(new URL("justfile", root), "utf8");
const workflow = parse(readFileSync(new URL(".github/workflows/ci.yml", root), "utf8")) as {
  jobs: {
    typescript: { with: { engines: boolean; checks: string } };
  };
};

/** The checks `.github`'s shared typescript.yml runs with its input engines, each by `ci-<check>`: its input checks names the rest. */
const SHARED = ["lint", "test", "engines", "vuln", "licenses"];

const inOrder = (names: Iterable<string>) =>
  [...names].sort((a, b) => Number(a > b) - Number(a < b));

/**
 * A justfile's recipes without parameters: the recipes each depends on, without what it gives
 * them, and the lines it runs, by name.
 */
function recipes(text: string): Map<string, { needs: string[]; lines: string[] }> {
  const found = new Map<string, { needs: string[]; lines: string[] }>();
  let last: { needs: string[]; lines: string[] } | undefined;
  for (const line of text.split("\n")) {
    const head = /^([a-z_][\w-]*):(?!=)(.*)$/.exec(line);
    if (head !== null) {
      const needs = (head[2] ?? "").replace(/"[^"]*"/g, "").split(/[\s()]+/);
      last = { needs: needs.filter((word) => word !== ""), lines: [] };
      found.set(head[1] ?? "", last);
    } else if (/^\s+\S/.test(line)) last?.lines.push(line.trim());
    else if (line.trim() !== "") last = undefined;
  }
  return found;
}

/** A justfile's variables set to a string, by name. */
function variables(text: string): Map<string, string> {
  return new Map(
    [...text.matchAll(/^([a-z_]+) := "([^"]*)"$/gm)].map((m) => [m[1] ?? "", m[2] ?? ""]),
  );
}

/** A run of Vitest as a recipe's line writes it: its engine, its filters and what it excludes. */
interface Run {
  readonly engine: string;
  readonly filters: string[];
  readonly excluded: string[];
}

/** The runs of Vitest among a recipe's lines, the justfile's variables laid in. */
function runs(lines: readonly string[], set: ReadonlyMap<string, string>): Run[] {
  const found: Run[] = [];
  for (const line of lines) {
    const laid = line.replace(/\{\{ (?:quote\()?(\w+)\)? \}\}/g, (_, name) => set.get(name) ?? "");
    const run = /^ENGINES=(\S+) \S+\/vitest run(.*)$/.exec(laid);
    if (run === null) continue;
    const words = (run[2] ?? "").split(/\s+/).filter((word) => word !== "");
    const excluded = words.flatMap((word, i) => (words[i - 1] === "--exclude" ? [word] : []));
    const filters = words.filter((word) => !word.startsWith("--") && !excluded.includes(word));
    found.push({ engine: run[1] ?? "", filters, excluded });
  }
  return found;
}

/**
 * The files a run of Vitest takes: by a filter, a part of the path or the files the shell lays out
 * of a glob, and by none every one.
 */
const taken = (run: Run, files: readonly string[]) =>
  files.filter(
    (file) =>
      (run.filters.length === 0 ||
        run.filters.some((part) =>
          part.includes("*") ? matchesGlob(file, part) : `/${file}`.includes(part),
        )) &&
      !run.excluded.some((glob) => matchesGlob(file, glob)),
  );

/** The files of the tests in the browsers, from the root. */
const inBrowsers = ["drawing", "scripts", "template"].flatMap((folder) =>
  (readdirSync(new URL(folder, root), { recursive: true }) as string[])
    .map((file) => `${folder}/${file}`)
    .filter((file) => file.endsWith("engines.test.ts")),
);

const all = recipes(justfile);
const checks = inOrder([...all.keys()].filter((name) => name.startsWith("ci-")));

describe("the checks of CI and the justfile's recipes", () => {
  test("reads a justfile's recipes, variables and runs of Vitest", () => {
    const text = [
      'here := "a/*.ts"',
      'bin := "tools"',
      "set shell := []",
      "# a: b",
      "[parallel]",
      'a: (b "x y") c',
      "    ENGINES=webkit {{ bin }}/vitest run --coverage --exclude {{ quote(here) }} x.test",
      "",
      "    echo done",
      "b param: a",
      "c:",
      "    #!/usr/bin/env bash",
    ].join("\n");
    expect([...recipes(text)]).toEqual([
      ["a", { needs: ["b", "c"], lines: [expect.stringContaining("vitest run"), "echo done"] }],
      ["c", { needs: [], lines: ["#!/usr/bin/env bash"] }],
    ]);
    expect([...variables(text)]).toEqual([
      ["here", "a/*.ts"],
      ["bin", "tools"],
    ]);
    const [run] = runs(recipes(text).get("a")?.lines ?? [], variables(text));
    expect(run).toEqual({ engine: "webkit", filters: ["x.test"], excluded: ["a/*.ts"] });
    expect(taken(run as Run, ["a/x.test.ts", "b/x.test.ts", "b/y.test.ts"])).toEqual([
      "b/x.test.ts",
    ]);
    expect(taken({ engine: "", filters: [], excluded: [] }, ["a.ts"])).toEqual(["a.ts"]);
    const lessons = { engine: "", filters: ["a/*[!0-9].test.ts"], excluded: [] };
    expect(taken(lessons, ["a/x.test.ts", "a/x-2.test.ts", "b/x.test.ts"])).toEqual([
      "a/x.test.ts",
    ]);
  });

  test("each recipe of a check is one CI runs: the shared checks', or one of its input checks", () => {
    expect(workflow.jobs.typescript.with.engines).toBe(true);
    const own = JSON.parse(workflow.jobs.typescript.with.checks) as string[];
    expect(own.filter((check) => SHARED.includes(check))).toEqual([]);
    expect(checks).toEqual(inOrder([...SHARED, ...own].map((check) => `ci-${check}`)));
  });

  test("just ci runs each of them", () => {
    const reached = new Set<string>();
    const walk = (name: string) => {
      for (const needed of all.get(name)?.needs ?? []) {
        if (reached.has(needed)) continue;
        reached.add(needed);
        walk(needed);
      }
    };
    walk("ci");
    expect(inOrder([...reached].filter((name) => name.startsWith("ci-")))).toEqual(checks);
  });

  test("every file of the tests in the browsers is run in each engine, by one check alone", () => {
    expect(inBrowsers.length).toBeGreaterThan(30);
    const set = variables(justfile);
    const played = checks.flatMap((name) => runs(all.get(name)?.lines ?? [], set));
    expect(inOrder(new Set(played.map((run) => run.engine)))).toEqual(inOrder(ENGINES));
    for (const engine of ENGINES) {
      const files = played
        .filter((run) => run.engine === engine)
        .flatMap((run) => taken(run, inBrowsers));
      expect(inOrder(files), engine).toEqual(inOrder(inBrowsers));
    }
  });

  test("a check with the browsers refuses the environment's engines where they are not its own", () => {
    const set = variables(justfile);
    for (const name of checks) {
      for (const { engine } of runs(all.get(name)?.lines ?? [], set)) {
        expect(justfile, name).toContain(`\n${name}: (_engine "${engine}") `);
      }
    }
    expect(all.get("ci")?.needs[0]).toBe("_every-engine");
  });
});
