// The checks CI runs, held to the justfile's recipes: the tests in the browsers are dealt among
// several jobs, so that none passes the limit of time a job has, and a recipe no job runs, or a
// file of tests no recipe takes in an engine, would pass unseen — every check that does run green.
// So would a kind whose scene vectors no share plays, or one with fewer shares than Chromium has
// checks for them, whose time would then lie on a few.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { matchesGlob } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { BaseSequencer, type TestSpecification, type Vitest } from "vitest/node";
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

/** A part of the files a run would take, as --shard=<index>/<count> names it. */
interface Shard {
  readonly index: number;
  readonly count: number;
}

/** A run of Vitest as a recipe's line writes it: its engine, its filters, what it excludes and its part. */
interface Run {
  readonly engine: string;
  readonly filters: string[];
  readonly excluded: string[];
  readonly shard?: Shard;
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
    const part = /^--shard=(\d+)\/(\d+)$/.exec(
      words.find((word) => word.startsWith("--shard")) ?? "",
    );
    const shard =
      part === null ? {} : { shard: { index: Number(part[1]), count: Number(part[2]) } };
    found.push({ engine: run[1] ?? "", filters, excluded, ...shard });
  }
  return found;
}

/** The files of a shard, dealt by the pinned Vitest's own sequencer, as its --shard deals them. */
async function dealt(shard: Shard, files: readonly string[]): Promise<string[]> {
  const folder = fileURLToPath(root).replace(/\/$/, "");
  const sequencer = new BaseSequencer({ config: { root: folder, shard } } as unknown as Vitest);
  const specs = files.map((file) => ({ moduleId: `${folder}/${file}` }) as TestSpecification);
  return (await sequencer.shard(specs)).map((spec) => spec.moduleId.slice(folder.length + 1));
}

/**
 * The files a run of Vitest takes: by a filter, a part of the path or the files the shell lays out
 * of a glob, and by none every one; of a run with a shard, its part of them.
 */
async function taken(run: Run, files: readonly string[]): Promise<string[]> {
  const found = files.filter(
    (file) =>
      (run.filters.length === 0 ||
        run.filters.some((part) =>
          part.includes("*") ? matchesGlob(file, part) : `/${file}`.includes(part),
        )) &&
      !run.excluded.some((glob) => matchesGlob(file, glob)),
  );
  return run.shard === undefined ? found : dealt(run.shard, found);
}

/** The files that no run of Vitest takes, and those that more than one does. */
async function misdealt(played: readonly Run[], files: readonly string[]) {
  const all = (await Promise.all(played.map((run) => taken(run, files)))).flat();
  return {
    leftOut: files.filter((file) => !all.includes(file)),
    twice: files.filter((file) => all.indexOf(file) !== all.lastIndexOf(file)),
  };
}

/** The file of a kind's share, which plays by its own place among the kind's files. */
const shareOf = (
  kind: string,
) => `// A share of the plays of the scene vectors of ${kind}, the one this file's place among the shares
// names: what a share plays and why the plays are split into files is in play.engines.ts.
import { expect, test } from "vitest";
import { playShare } from "./play.engines.ts";

const plays = playShare(import.meta.url);

test("the share plays at least one vector", () => {
  expect(plays).toBeGreaterThan(0);
});
`;

/**
 * What is wrong with the shares of the kinds that have scene vectors, for a count of checks that
 * each play one file of every kind: a file the kind lacks or has past the count, and one that is no
 * share as every other is. `shares` gives a kind's files of shares and what each holds.
 */
function misshared(
  kinds: readonly string[],
  count: number,
  shares: (kind: string) => ReadonlyMap<string, string>,
): string[] {
  const wanted = Array.from({ length: count }, (_, i) => `vectors-${i + 1}.engines.test.ts`);
  return kinds.flatMap((kind) => {
    const held = shares(kind);
    return [
      ...wanted.filter((file) => !held.has(file)).map((file) => `${kind} lacks ${file}`),
      ...[...held].flatMap(([file, text]) => {
        if (!wanted.includes(file)) return [`${kind} has ${file}, which no check plays`];
        return text === shareOf(kind) ? [] : [`${kind}'s ${file} is no share`];
      }),
    ];
  });
}

/** The files of the tests in the browsers, from the root. */
const inBrowsers = ["drawing", "scripts", "template"].flatMap((folder) =>
  (readdirSync(new URL(folder, root), { recursive: true }) as string[])
    .map((file) => `${folder}/${file}`)
    .filter((file) => file.endsWith("engines.test.ts")),
);

const all = recipes(justfile);
const checks = inOrder([...all.keys()].filter((name) => name.startsWith("ci-")));

describe("the checks of CI and the justfile's recipes", () => {
  test("reads a justfile's recipes, variables and runs of Vitest", async () => {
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
    expect(await taken(run as Run, ["a/x.test.ts", "b/x.test.ts", "b/y.test.ts"])).toEqual([
      "b/x.test.ts",
    ]);
    expect(await taken({ engine: "", filters: [], excluded: [] }, ["a.ts"])).toEqual(["a.ts"]);
    const lessons = { engine: "", filters: ["a/*.test.ts"], excluded: ["a/!(y).test.ts"] };
    expect(await taken(lessons, ["a/x.test.ts", "a/y.test.ts", "b/y.test.ts"])).toEqual([
      "a/y.test.ts",
    ]);
  });

  test("tells a file the parts leave out from one two of them take", async () => {
    const line = (part: string) => `ENGINES=webkit {{ bin }}/vitest run --shard=${part} a/*.ts`;
    const files = ["a/1.ts", "a/2.ts", "a/3.ts", "a/4.ts", "a/5.ts"];
    const parts = runs([line("1/3"), line("2/3"), line("3/3")], new Map([["bin", "tools"]]));
    expect(parts.map((run) => run.shard)).toEqual([1, 2, 3].map((index) => ({ index, count: 3 })));
    expect(await misdealt(parts, files)).toEqual({ leftOut: [], twice: [] });
    const [first, second, third] = await Promise.all(parts.map((run) => taken(run, files)));
    expect([first, second, third].map((part) => part?.length)).toEqual([2, 2, 1]);
    expect(await misdealt(parts.slice(1), files)).toEqual({
      leftOut: files.filter((file) => first?.includes(file)),
      twice: [],
    });
    expect(await misdealt([...parts, ...parts.slice(2)], files)).toEqual({
      leftOut: [],
      twice: third,
    });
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

  test("every file of the tests in the browsers is run in each engine, by one check alone", async () => {
    expect(inBrowsers.length).toBeGreaterThan(30);
    const set = variables(justfile);
    const played = checks.flatMap((name) => runs(all.get(name)?.lines ?? [], set));
    expect(inOrder(new Set(played.map((run) => run.engine)))).toEqual(inOrder(ENGINES));
    for (const engine of ENGINES) {
      const own = played.filter((run) => run.engine === engine);
      expect(await misdealt(own, inBrowsers), engine).toEqual({ leftOut: [], twice: [] });
    }
  });

  test("tells a kind without a share a check plays, or with one no check does", () => {
    const share = (kind: string, ...numbers: number[]) =>
      new Map(numbers.map((n) => [`vectors-${n}.engines.test.ts`, shareOf(kind)]));
    expect(misshared(["a"], 2, () => share("a", 1, 2))).toEqual([]);
    expect(misshared(["a", "b"], 2, (kind) => share("a", 1, ...(kind === "a" ? [3] : [])))).toEqual(
      [
        "a lacks vectors-2.engines.test.ts",
        "a has vectors-3.engines.test.ts, which no check plays",
        "b lacks vectors-2.engines.test.ts",
        "b's vectors-1.engines.test.ts is no share",
      ],
    );
  });

  test("every kind with scene vectors has a share for each of Chromium's checks of them", () => {
    const own = JSON.parse(workflow.jobs.typescript.with.checks) as string[];
    const count = own.filter((check) => /^vectors(-\d+)?$/.test(check)).length;
    expect(count).toBeGreaterThan(1);
    const kinds = readdirSync(new URL("kinds", root)).filter((kind) =>
      existsSync(new URL(`kinds/${kind}/vectors`, root)),
    );
    expect(kinds.length).toBeGreaterThan(10);
    const held = (kind: string) => {
      const folder = new URL(`drawing/${kind}/`, root);
      const files = existsSync(folder)
        ? readdirSync(folder).filter((file) => /^vectors-.*\.test\.ts$/.test(file))
        : [];
      return new Map(files.map((file) => [file, readFileSync(new URL(file, folder), "utf8")]));
    };
    expect(misshared(kinds, count, held)).toEqual([]);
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
