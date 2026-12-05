// The time of the core of constraints on problems of clues — the search for every solution, the
// derivation by steps and the answer to a question —, in Node and in the three engines of the
// browsers, Chromium also with its processor slowed down as a phone's stands in.
//
//   node scripts/constraints.ts [runs] [limit]
//
// From the repository's root. The core is no entry point of the package, so Node imports its source,
// whose types it strips, and a browser the same source bundled into one module of JavaScript, served
// at the page's origin by Playwright's routes with no server. Each call
// runs on each scene the given number of times in a row, five by default, within the core's limit
// of work, or a limit of work the command line names, and the median is printed as a row of the
// table of docs/measurements.md.

import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import {
  type Constraint,
  constraintsLimit,
  type Problem,
  type Question,
} from "../cores/constraints.ts";
import { type Answers, COLUMNS, type Column, inEngines } from "./graphs.ts";

/** A scene of the measurement, by its name in the table: a problem and the question it asks. */
export interface Clued {
  readonly name: string;
  readonly problem: Problem;
  readonly question: Question;
}

/**
 * What a call ends in — solve's outcome, derive's end, tell's outcome, or limit where its work
 * passes the limit —, its work and its median time.
 */
export interface Timing {
  readonly name: string;
  readonly call: "solve" | "derive" | "tell";
  readonly outcome: string;
  readonly work: number;
  readonly ms: number;
}

const root = fileURLToPath(new URL("../", import.meta.url));

// Names, places and the clues between them: a name's variable holds its place, counted from 1.
const queue = (names: number, places: number, clues: readonly Constraint[]): Problem => ({
  domains: Array.from({ length: names }, () => Array.from({ length: places }, (_, i) => i + 1)),
  constraints: [
    { kind: "distinct", variables: Array.from({ length: names }, (_, i) => i) },
    ...clues,
  ],
});

/**
 * A square of size × size whose every row and column holds each number from 1 to size once, its
 * cells by rows from the top left; given holds the numbers written in it, each "row,column" counted
 * from 1, and more the clues besides.
 */
export function latin(
  size: number,
  given: Readonly<Record<string, number>>,
  more: readonly Constraint[] = [],
): Problem {
  const at = (cell: string): number => {
    const [row, column] = cell.split(",").map(Number) as [number, number];
    return (row - 1) * size + column - 1;
  };
  const lines: Constraint[] = [];
  for (let line = 0; line < size; line += 1) {
    const across: number[] = [];
    const down: number[] = [];
    for (let index = 0; index < size; index += 1) {
      across.push(line * size + index);
      down.push(index * size + line);
    }
    lines.push({ kind: "distinct", variables: across }, { kind: "distinct", variables: down });
  }
  const givens = Object.entries(given).map(
    ([cell, value]): Constraint => ({ kind: "in", variable: at(cell), values: [value] }),
  );
  return {
    domains: Array.from({ length: size * size }, () =>
      Array.from({ length: size }, (_, i) => i + 1),
    ),
    constraints: [...givens, ...lines, ...more],
  };
}

/**
 * The scenes measured: tasks of the course's topics of ordering, who has what and rows and columns
 * (modules at 0e6a341, `modules/olympiad-tasks-1/tasks/`), the largest of each kind of clue; then
 * larger than any of them — names on places with one clue, squares of 5 × 5 and 6 × 6 with a few
 * numbers given, and names one more than the places, a contradiction the search finds only at the
 * last name.
 */
export function scenes(): Clued[] {
  return [
    {
      // Ali, Kim, Leo and Eva; Eva third, Leo just in front of her, Kim not first.
      name: "ordering-bus-queue-places",
      problem: queue(4, 4, [
        { kind: "in", variable: 3, values: [3] },
        { kind: "next", a: 2, b: 3 },
        { kind: "out", variable: 1, values: [1] },
      ]),
      question: { variable: 0 },
    },
    {
      // Abi, Gus, Yan and Liv; Abi first, Gus right in front of Liv, Yan not last.
      name: "ordering-swing-queue-gus",
      problem: queue(4, 4, [
        { kind: "in", variable: 0, values: [1] },
        { kind: "next", a: 1, b: 3 },
        { kind: "out", variable: 2, values: [4] },
      ]),
      question: { variable: 1 },
    },
    {
      // Ike, Fay, Dan and Noa; Noa last, Ike behind Fay: who is first cannot be told.
      name: "ordering-ship-queue-undecided",
      problem: queue(4, 4, [
        { kind: "in", variable: 3, values: [4] },
        { kind: "less", a: 1, b: 0 },
      ]),
      question: { holder: 1 },
    },
    {
      // Rhys, Zeki, Bisi and Anouk; Rhys on the left, Zeki and Bisi next to Anouk, Zeki not next to
      // Rhys: a try finds Anouk's island.
      name: "who-has-what-four-islands-bisi",
      problem: queue(4, 4, [
        { kind: "in", variable: 0, values: [1] },
        { kind: "adjacent", a: 1, b: 3 },
        { kind: "adjacent", a: 2, b: 3 },
        { kind: "apart", a: 1, b: 0 },
      ]),
      question: { variable: 2 },
    },
    {
      // Ilse, Davi, Erin and Fumi; Davi in house 2, Erin next to him, Fumi at no end.
      name: "who-has-what-houses-one-to-four",
      problem: queue(4, 4, [
        { kind: "in", variable: 1, values: [2] },
        { kind: "adjacent", a: 2, b: 1 },
        { kind: "out", variable: 3, values: [1, 4] },
      ]),
      question: { holder: 4 },
    },
    {
      // A circle, a square, a triangle and a star, 1 to 4.
      name: "rows-and-columns-shapes-four",
      problem: latin(4, { "1,1": 1, "2,2": 4, "3,2": 1, "3,3": 2, "3,4": 3, "4,2": 3 }),
      question: { variable: 3 },
    },
    {
      // A duck, a frog, a fish and a turtle, 1 to 4.
      name: "rows-and-columns-pond-four",
      problem: latin(4, {
        "1,1": 1,
        "1,2": 2,
        "1,3": 3,
        "2,1": 2,
        "2,4": 1,
        "3,2": 4,
        "4,3": 2,
      }),
      question: { variable: 6 },
    },
    {
      // The frame's two squares, row 2 and columns 2 to 3, add up to 5.
      name: "rows-and-columns-frame-five-column",
      problem: latin(3, { "1,3": 3 }, [{ kind: "sum", variables: [4, 5], total: 5 }]),
      question: { variable: 8 },
    },
    {
      name: "6 names on 6 places, one in front of another",
      problem: queue(6, 6, [{ kind: "less", a: 0, b: 1 }]),
      question: { holder: 1 },
    },
    {
      name: "8 names on 8 places, one in front of another",
      problem: queue(8, 8, [{ kind: "less", a: 0, b: 1 }]),
      question: { holder: 1 },
    },
    {
      name: "a square of 5 × 5, 4 numbers given",
      problem: latin(5, { "1,1": 1, "2,3": 2, "3,5": 3, "4,2": 4 }),
      question: { variable: 24 },
    },
    {
      name: "a square of 6 × 6, 5 numbers given",
      problem: latin(6, { "1,1": 1, "2,3": 2, "3,5": 3, "4,2": 4, "5,4": 5 }),
      question: { variable: 35 },
    },
    {
      name: "a square of 5 × 5, 10 numbers given, one solution",
      problem: latin(5, {
        "1,2": 4,
        "1,3": 2,
        "1,4": 5,
        "1,5": 3,
        "2,3": 4,
        "2,4": 2,
        "2,5": 5,
        "3,4": 4,
        "3,5": 2,
        "4,5": 4,
      }),
      question: { variable: 20 },
    },
    {
      name: "a square of 6 × 6, 14 numbers given, one solution",
      problem: latin(6, {
        "1,2": 1,
        "1,3": 5,
        "1,5": 6,
        "1,6": 4,
        "2,2": 4,
        "2,4": 5,
        "2,5": 3,
        "3,3": 6,
        "3,4": 3,
        "3,5": 1,
        "3,6": 5,
        "4,5": 5,
        "5,3": 1,
        "5,6": 6,
      }),
      question: { variable: 30 },
    },
    {
      name: "8 names on 7 places",
      problem: queue(8, 7, []),
      question: { holder: 1 },
    },
  ];
}

/** The core's source bundled into one module of JavaScript, the text every engine runs. */
export async function coreModule(): Promise<string> {
  const { rolldown } = await import("rolldown");
  const build = await rolldown({ input: "cores/constraints.ts", platform: "neutral", cwd: root });
  try {
    const { output } = await build.generate({ format: "es" });
    const [chunk] = output;
    if (output.length !== 1 || chunk.type !== "chunk") {
      throw new Error("the core is bundled into more than one module");
    }
    return chunk.code;
  } finally {
    await build.close();
  }
}

/**
 * What the origin answers for a path: a page whose module puts the core's module on globalThis as
 * constraints, before the page's load, the core's module, or nothing.
 */
export function answers(core: string): Answers {
  return (path) => {
    if (path === "/") {
      return {
        status: 200,
        contentType: "text/html",
        body: '<!doctype html>\n<meta charset="utf-8">\n<title>Constraints</title>\n<script type="module">import * as core from "/constraints.js"; globalThis.constraints = core;</script>\n',
      };
    }
    if (path === "/constraints.js") {
      return { status: 200, contentType: "text/javascript", body: core };
    }
    return { status: 404, contentType: "text/plain", body: "" };
  };
}

/**
 * The median time of each call on each scene, within the limit of work: in Node, of the core
 * imported from `from`; in a page, `from` left out, of the core the page's own module put on
 * globalThis. The function is self-contained: Playwright sends its text into the page, so it reads
 * nothing from outside its own body. A page must leave `from` out: under Vitest the text of the
 * import is rewritten to a function only Node has, so it throws wherever the page reaches it.
 */
export async function measure({
  measured,
  runs,
  limit,
  from,
}: {
  readonly measured: readonly Clued[];
  readonly runs: number;
  readonly limit: number;
  readonly from?: string;
}): Promise<Timing[]> {
  type Result = { readonly work: number } & Record<string, unknown>;
  const core = (
    from === undefined
      ? (globalThis as unknown as { constraints: unknown }).constraints
      : await import(from)
  ) as {
    solve: (problem: Problem, limit: number, all: boolean) => Result;
    derive: (problem: Problem, limit: number) => Result;
    tell: (problem: Problem, question: Question, limit: number) => Result;
  };
  const calls = {
    solve: (clued: Clued) => core.solve(clued.problem, limit, true),
    derive: (clued: Clued) => core.derive(clued.problem, limit),
    tell: (clued: Clued) => core.tell(clued.problem, clued.question, limit),
  };
  const timings: Timing[] = [];
  for (const clued of measured) {
    for (const call of ["solve", "derive", "tell"] as const) {
      const times: number[] = [];
      let result: Result = { work: 0 };
      for (let run = 0; run < runs; run++) {
        const start = performance.now();
        result = calls[call](clued);
        times.push(performance.now() - start);
      }
      times.sort((a, b) => a - b);
      const outcome = "undecided" in result ? "limit" : String(result.outcome ?? result.end);
      timings.push({
        name: clued.name,
        call,
        outcome,
        work: result.work,
        ms: times[Math.floor(times.length / 2)] as number,
      });
    }
  }
  return timings;
}

/**
 * The table's rows: a scene and a call, what it ends in and its work, and its time in each column,
 * rounded to tenths of a ms.
 */
export function table(
  columns: readonly string[],
  measured: readonly (readonly Timing[])[],
): string {
  const head = ["Scene", "Call", "Ends", "Work", ...columns.map((column) => `${column}, ms`)];
  const rows = [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`];
  (measured[0] ?? []).forEach((first, index) => {
    const ends = first.outcome === "limit" ? "past the limit" : first.outcome;
    const times = measured.map((timings) => (timings[index]?.ms ?? Number.NaN).toFixed(1));
    const work = first.work.toLocaleString("en-US");
    rows.push(`| ${first.name} | ${first.call} | ${ends} | ${work} | ${times.join(" | ")} |`);
  });
  return rows.join("\n");
}

/** The core's source, as Node imports it. */
export const SOURCE = new URL("../cores/constraints.ts", import.meta.url).href;

/** Node's timings and each column's, in the columns' order, of the same scenes. */
export async function inEvery(
  columns: readonly Column[],
  measured: readonly Clued[],
  runs: number,
  limit: number,
): Promise<{ readonly label: string; readonly result: Timing[] }[]> {
  const core = await coreModule();
  const node = await measure({ measured, runs, limit, from: SOURCE });
  const arg = { measured, runs, limit };
  const engines = await inEngines(columns, answers(core), measure, arg);
  return [{ label: `Node ${process.version}`, result: node }, ...engines];
}

/**
 * The limit of work a command line names in decimal digits, the core's where it names none or an
 * empty one, as just passes a limit left out.
 */
export function limitNamed(value: string | undefined): number {
  if (value === undefined || value === "") {
    return constraintsLimit;
  }
  const limit = Number(value);
  if (!/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(limit)) {
    throw new RangeError(`the limit of work is a whole number from 0: ${value}`);
  }
  return limit;
}

if (import.meta.main) {
  const runs = Number(process.argv[2] ?? "5");
  if (!Number.isSafeInteger(runs) || runs < 1) {
    throw new RangeError(`the runs are a whole number from 1: ${process.argv[2]}`);
  }
  const limit = limitNamed(process.argv[3]);
  const results = await inEvery(COLUMNS, scenes(), runs, limit);
  console.log(
    `${cpus()[0]?.model ?? "an unknown processor"}, the median of ${runs} runs, the limit of work ${limit.toLocaleString("en-US")}\n`,
  );
  console.log(
    table(
      results.map(({ label }) => label),
      results.map(({ result }) => result),
    ),
  );
}
