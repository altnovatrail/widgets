// After just build: the time of whole state graphs of the kind cells, in Node and in the three
// engines of the browsers, Chromium also with its processor slowed down as a phone's stands in.
//
//   node scripts/graphs.ts [runs]
//
// From the repository's root; just graphs builds the package first. Each scene's graph is built by
// the package as a module's build and the widget take it — by the package's name, from its build
// in lib/ —, the given number of times in a row, five by default, and the median is printed as a
// row of the table of docs/measurements.md. In a browser the page is served by the test host's
// routes at an origin of its own, with no server, every other request refused: an import map from
// the package's entry points onto lib/, the same names Node resolves.

import { readFileSync } from "node:fs";
import { cpus } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { routeOrigins } from "../template/origins.ts";

const NAME = "@altnovatrail/widgets";

/** The origin the page is served at by Playwright's routes; nothing there reaches the network. */
export const ORIGIN = "http://graphs.localhost";

/** How many times slower the processor runs in the row of Chromium that stands for a phone. */
export const SLOWDOWN = 6;

/** A scene of the measurement, by its name in the table. */
export interface Measured {
  readonly name: string;
  readonly scene: unknown;
}

/**
 * A scene's graph: its count of states and its work, or the kind's limit it passes, states or
 * work, and its median time.
 */
export interface Timing {
  readonly name: string;
  readonly states: number | "states" | "work";
  readonly work?: number;
  readonly ms: number;
}

const root = fileURLToPath(new URL("../", import.meta.url));

const fold = (n: number): unknown => ({
  sheet: { rows: n, cols: n, marks: { A1: { color: "red" } } },
  operations: { fold: { color: "red" } },
  goal: { all_painted: { color: "red" } },
});

// The marks of a sheet of n × n whose every cell carries its number, the first given cells in
// reading order unpainted and every other one red.
function numberedMarks(n: number, unpainted: number): Record<string, unknown> {
  const marks: Record<string, unknown> = {};
  for (let row = 0; row < n; row++) {
    for (let col = 1; col <= n; col++) {
      const number = row * n + col;
      marks[`${"ABCDEFGHIJKLMNOPQRSTUVWXYZ"[row]}${col}`] =
        number <= unpainted ? { number } : { color: "red", number };
    }
  }
  return marks;
}

// A sheet of folds whose every cell carries a number, A1 red too: every state carries every mark.
function numbered(n: number): unknown {
  const marks = numberedMarks(n, n * n);
  marks.A1 = { color: "red", number: 1 };
  return { sheet: { rows: n, cols: n, marks }, operations: { fold: { color: "red" } } };
}

const vectorScene = (file: string): unknown =>
  (JSON.parse(readFileSync(join(root, "kinds/cells/vectors", file), "utf8")) as { scene: unknown })
    .scene;

/**
 * The scenes measured: the course's largest of folds, of paint and of one figure; sheets of folds,
 * of paper, of paths, of cuts, of dominoes and of the table of numbers about the kind's limit of
 * states, folds of 7 × 7 and paper of 6 × 6 past its limit of work; past the limit of states, the
 * course's sheet of stamps and sheets of folds, of paint, of paths, of cuts and of dominoes; past
 * the limit of work, paper of 8 × 8, the largest sheet whose states carry a mark on every cell, the
 * largest paper, whose states carry where every cell lies, the largest sheet of figures of six
 * cells, whose first state has the most moves to try, and paint on the largest sheet with a number
 * in every cell and 11 cells left to paint, as few states as the course's paint, each of 676 marks.
 */
export function scenes(): Measured[] {
  return [
    { name: "fold, 4 × 4 — the task `grid-56-d5-2`", scene: vectorScene("fold-4x4-a1.json") },
    {
      name: "paint, 4 × 4 — the task `grid-56-d3-5`",
      scene: vectorScene("mirror-grid-56-d3-5.json"),
    },
    { name: "fold, 6 × 6", scene: fold(6) },
    { name: "fold, 7 × 7", scene: fold(7) },
    { name: "fold, 8 × 8", scene: fold(8) },
    {
      name: "paper, 6 × 6",
      scene: { sheet: { rows: 6, cols: 6 }, operations: { paper: {} } },
    },
    {
      name: "path right and down, 6 × 6",
      scene: vectorScene("path-6x6.json"),
    },
    {
      name: "path across the sides, 4 × 4",
      scene: { sheet: { rows: 4, cols: 4 }, operations: { path: { from: "A1" } } },
    },
    {
      name: "cut along sides, 2 × 4",
      scene: { sheet: { rows: 2, cols: 4 }, operations: { cut: {} } },
    },
    {
      name: "cut along lines, 6 × 7",
      scene: { sheet: { rows: 6, cols: 7 }, operations: { cut: { along: "line" } } },
    },
    {
      name: "cut along parts, 2 × 5",
      scene: { sheet: { rows: 2, cols: 5 }, operations: { cut: { along: "part" } } },
    },
    {
      name: "dominoes, 4 × 4 less two corners",
      scene: {
        sheet: { rows: 4, cols: 4, holes: ["A1", "D4"] },
        operations: { polyomino: { shapes: [["A1", "A2"]] } },
      },
    },
    {
      name: "a figure of four cells, 4 × 4 — the task `grid-56-d5-3`",
      scene: vectorScene("polyomino-grid-56-d5-3.json"),
    },
    {
      name: "counter by ±1 and ±26, 26 × 26",
      scene: {
        sheet: { rows: 26, cols: 26, numbers: { first: 1 } },
        operations: { counter: { cell: "A1", steps: [1, -1, 26, -26] } },
      },
    },
    {
      name: "sieve of 11 widths, 26 × 26",
      scene: {
        sheet: { rows: 26, cols: 26, numbers: { first: 1 } },
        operations: { sieve: { by: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] } },
      },
    },
    { name: "fold, 9 × 9", scene: fold(9) },
    {
      name: "paper, 8 × 8",
      scene: { sheet: { rows: 8, cols: 8 }, operations: { paper: {} } },
    },
    {
      name: "paint, 26 × 26",
      scene: { sheet: { rows: 26, cols: 26 }, operations: { paint: { color: "red" } } },
    },
    {
      name: "path across the sides, 5 × 5",
      scene: vectorScene("path-limit.json"),
    },
    {
      name: "tear, 5 × 8 — the stamps of `gaps-56-d3-1`",
      scene: vectorScene("tear-limit.json"),
    },
    {
      name: "cut along lines, 26 × 26",
      scene: { sheet: { rows: 26, cols: 26 }, operations: { cut: { along: "line" } } },
    },
    { name: "dominoes, 4 × 4", scene: vectorScene("domino-limit.json") },
    { name: "fold, 26 × 26, a number in every cell", scene: numbered(26) },
    {
      name: "paper, 26 × 26",
      scene: { sheet: { rows: 26, cols: 26 }, operations: { paper: {} } },
    },
    {
      name: "figures of six cells, 26 × 26",
      scene: { sheet: { rows: 26, cols: 26 }, operations: { polyomino: { cells: 6 } } },
    },
    {
      name: "paint, 26 × 26, a number in every cell, 11 cells unpainted",
      scene: {
        sheet: { rows: 26, cols: 26, marks: numberedMarks(26, 11) },
        operations: { paint: { color: "red" } },
      },
    },
  ];
}

/**
 * The median time of each scene's whole state graph, by the package imported by its name. The
 * function is self-contained: Playwright sends its text into the page, where the import map
 * resolves the same names, so it reads nothing from outside its own body.
 */
export async function measure({
  measured,
  runs,
}: {
  readonly measured: readonly Measured[];
  readonly runs: number;
}): Promise<Timing[]> {
  const name = "@altnovatrail/widgets";
  const { cells } = (await import(`${name}/kinds/cells`)) as { cells: unknown };
  const { stateGraph } = (await import(`${name}/cores/search`)) as {
    stateGraph: (
      kind: unknown,
      scene: unknown,
      seed: string,
    ) =>
      | { ok: true; graph: { nodes: readonly unknown[]; work: number } }
      | { ok: false; undecided: string; passes?: "states" | "work" };
  };
  const timings: Timing[] = [];
  for (const { name: scene, scene: input } of measured) {
    const times: number[] = [];
    let states: Timing["states"] = "states";
    let work: number | undefined;
    for (let run = 0; run < runs; run++) {
      const start = performance.now();
      const result = stateGraph(cells, input, "1");
      times.push(performance.now() - start);
      if (result.ok) {
        states = result.graph.nodes.length;
        work = result.graph.work;
      } else if (result.undecided === "limit" && result.passes !== undefined) {
        states = result.passes;
      } else {
        throw new Error(`the scene ${scene} does not decide: ${result.undecided}`);
      }
    }
    times.sort((a, b) => a - b);
    const ms = times[Math.floor(times.length / 2)] as number;
    timings.push(
      work === undefined ? { name: scene, states, ms } : { name: scene, states, work, ms },
    );
  }
  return timings;
}

/** The page: an import map of the package's entry points of JavaScript onto its build. */
export function page(manifest: { readonly exports: Readonly<Record<string, unknown>> }): string {
  const imports: Record<string, string> = {};
  for (const [entry, target] of Object.entries(manifest.exports)) {
    const file =
      typeof target === "object" && target !== null
        ? (target as { default?: unknown }).default
        : undefined;
    if (typeof file === "string" && file.endsWith(".js")) {
      imports[`${NAME}${entry.slice(1)}`] = file.slice(1);
    }
  }
  return `<!doctype html>\n<meta charset="utf-8">\n<title>State graphs</title>\n<script type="importmap">${JSON.stringify({ imports })}</script>\n`;
}

/** What the origin answers for a path: the page, a module of the build, or nothing. */
export function respond(
  path: string,
  repository: string = root,
): { readonly status: number; readonly contentType: string; readonly body: string } {
  if (path === "/") {
    const manifest = JSON.parse(readFileSync(join(repository, "package.json"), "utf8"));
    return { status: 200, contentType: "text/html", body: page(manifest) };
  }
  let file: string;
  try {
    file = normalize(join(repository, decodeURIComponent(path)));
  } catch {
    // A malformed escape names no file.
    return { status: 404, contentType: "text/plain", body: "" };
  }
  if (file.startsWith(join(repository, "lib") + sep) && extname(file) === ".js") {
    try {
      return { status: 200, contentType: "text/javascript", body: readFileSync(file, "utf8") };
    } catch {
      // A module the build lacks is not found, as a server would answer.
    }
  }
  return { status: 404, contentType: "text/plain", body: "" };
}

/**
 * The table's rows: a scene, its states and work or the limit it passes, and its time in each
 * column, rounded to tenths of a ms.
 */
export function table(
  columns: readonly string[],
  measured: readonly (readonly Timing[])[],
): string {
  const head = ["Scene", "States", "Work", ...columns.map((column) => `${column}, ms`)];
  const rows = [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`];
  (measured[0] ?? []).forEach((first, index) => {
    const states =
      typeof first.states === "number"
        ? first.states.toLocaleString("en-US")
        : `past the limit of ${first.states}`;
    const work = first.work === undefined ? "—" : first.work.toLocaleString("en-US");
    const times = measured.map((timings) => (timings[index]?.ms ?? Number.NaN).toFixed(1));
    rows.push(`| ${first.name} | ${states} | ${work} | ${times.join(" | ")} |`);
  });
  return rows.join("\n");
}

async function main(runs: number): Promise<void> {
  const { chromium, firefox, webkit } = await import("playwright");
  const measured = scenes();
  const columns = [`Node ${process.version}`];
  const results = [await measure({ measured, runs })];
  const engines = [
    { label: "Chromium", type: chromium, slowdown: 1 },
    { label: "Firefox", type: firefox, slowdown: 1 },
    { label: "WebKit", type: webkit, slowdown: 1 },
    { label: `Chromium, ${SLOWDOWN}× slower`, type: chromium, slowdown: SLOWDOWN },
  ];
  for (const { label, type, slowdown } of engines) {
    const browser = await type.launch();
    try {
      const context = await browser.newContext();
      await routeOrigins(context, (origin, path) => {
        if (origin !== ORIGIN) return undefined;
        const { status, contentType, body } = respond(path);
        return { status, headers: { "content-type": contentType }, body };
      });
      const tab = await context.newPage();
      await tab.goto(`${ORIGIN}/`);
      if (slowdown !== 1) {
        const session = await context.newCDPSession(tab);
        await session.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
      }
      results.push(await tab.evaluate(measure, { measured, runs }));
      columns.push(`${label} ${browser.version()}`);
    } finally {
      await browser.close();
    }
  }
  console.log(`${cpus()[0]?.model ?? "an unknown processor"}, the median of ${runs} runs\n`);
  console.log(table(columns, results));
}

if (import.meta.main) {
  const runs = Number(process.argv[2] ?? "5");
  if (!Number.isSafeInteger(runs) || runs < 1) {
    throw new RangeError(`the runs are a whole number from 1: ${process.argv[2]}`);
  }
  await main(runs);
}
