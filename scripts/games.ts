// The time of the core of games on bags of balls — the game's whole graph, its proof and the bag's
// answer to the first draw —, in Node and in the three engines of the browsers, Chromium also with
// its processor slowed down as a phone's stands in.
//
//   node scripts/games.ts [runs] [states] [work]
//
// From the repository's root. The core is no entry point of the package, so the bag's source is
// bundled with the core into one module of JavaScript, which Node imports from a URL of its data and
// a browser from the page's origin, served by Playwright's routes with no server. Each bag's game is
// solved the given number of times in a row, five by default, within the core's limits, or the limits
// the command line names, and the median is printed as a row of the table of docs/measurements.md.

import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import type { GameLimits } from "../cores/games.ts";
import type { Bag } from "./bag.ts";
import { type Answers, COLUMNS, type Column, inEngines } from "./graphs.ts";

/** A bag of the measurement, by its name in the table, and the key of its task where it is one. */
export interface Measured extends Bag {
  readonly name: string;
  readonly key?: number | "unreachable";
}

/**
 * What a bag's game ends in — its key, or the limit it passes —, the states of its graph, its work
 * and its median time.
 */
export interface Timing {
  readonly name: string;
  readonly ends: string;
  readonly states: number | undefined;
  readonly work: number;
  readonly ms: number;
}

const root = fileURLToPath(new URL("../", import.meta.url));

// A bag of the colours given, count balls of each, its goal k balls of the first.
const even = (colours: readonly string[], count: number, k: number): Bag => ({
  balls: colours.map((colour) => [colour, count] as const),
  goal: { k, of: colours[0] as string },
});
const three = ["red", "green", "blue"];
const nine = [...three, "yellow", "white", "black", "brown", "gray", "orange"];

/**
 * The bags measured: the twenty tasks of the course's topic of being sure to get
 * (modules at 0e6a341, `modules/olympiad-tasks-1/tasks/`), each with its key; then the largest bag a
 * scene of grade 1 holds, three colours of eight, 24 balls, with goals it reaches and one it never
 * does; then bags of more colours and balls than any scene, to time a unit of work at scale and to
 * pass the limits.
 */
export function scenes(): Measured[] {
  const task = (
    name: string,
    balls: readonly (readonly [string, number])[],
    goal: Bag["goal"],
    key: number | "unreachable",
  ): Measured => ({ name: `sure-to-get-${name}`, balls, goal, key });
  return [
    task(
      "basket-green-game",
      [
        ["yellow", 6],
        ["green", 4],
      ],
      { k: 1, of: "green" },
      7,
    ),
    task(
      "basket-pink-and-grey",
      [
        ["pink", 4],
        ["grey", 4],
      ],
      { each: ["pink", "grey"] },
      5,
    ),
    task(
      "basket-red-and-yellow",
      [
        ["red", 4],
        ["yellow", 2],
        ["green", 6],
      ],
      { each: ["red", "yellow"] },
      11,
    ),
    task(
      "basket-three-green-bibs",
      [
        ["orange", 6],
        ["green", 4],
        ["purple", 4],
      ],
      { k: 3, of: "green" },
      13,
    ),
    task(
      "basket-two-black",
      [
        ["yellow", 4],
        ["black", 3],
      ],
      { k: 2, of: "black" },
      6,
    ),
    task(
      "basket-yellow-for-dog",
      [
        ["yellow", 5],
        ["brown", 1],
      ],
      { k: 1, of: "yellow" },
      2,
    ),
    task(
      "box-green-and-yellow",
      [
        ["green", 6],
        ["yellow", 3],
      ],
      { each: ["green", "yellow"] },
      7,
    ),
    task(
      "box-pair-for-catch",
      [
        ["orange", 4],
        ["purple", 4],
      ],
      { k: 2 },
      3,
    ),
    task(
      "box-stops-at-match",
      [
        ["red", 5],
        ["green", 3],
      ],
      { k: 2 },
      3,
    ),
    task(
      "box-three-colours-pair",
      [
        ["red", 3],
        ["blue", 3],
        ["yellow", 3],
      ],
      { k: 2 },
      4,
    ),
    task(
      "box-two-different-colours",
      [
        ["purple", 3],
        ["orange", 2],
      ],
      { different: 2 },
      4,
    ),
    task(
      "box-two-red-never",
      [
        ["yellow", 6],
        ["red", 1],
      ],
      { k: 2, of: "red" },
      "unreachable",
    ),
    task(
      "drawer-black-sock",
      [
        ["blue", 4],
        ["black", 3],
      ],
      { k: 1, of: "black" },
      5,
    ),
    task(
      "jar-orange-pumpkin",
      [
        ["green", 8],
        ["orange", 3],
      ],
      { k: 1, of: "orange" },
      9,
    ),
    task(
      "jar-three-colours-each",
      [
        ["red", 2],
        ["blue", 6],
        ["yellow", 3],
      ],
      { each: ["red", "blue", "yellow"] },
      10,
    ),
    task(
      "jar-two-green",
      [
        ["blue", 5],
        ["green", 3],
        ["red", 2],
      ],
      { k: 2, of: "green" },
      9,
    ),
    task(
      "pot-of-pencils",
      [
        ["orange", 2],
        ["purple", 9],
      ],
      { each: ["orange", "purple"] },
      10,
    ),
    task(
      "tin-pink-button",
      [
        ["grey", 1],
        ["yellow", 2],
        ["pink", 5],
      ],
      { k: 1, of: "pink" },
      4,
    ),
    task(
      "tin-three-sweets",
      [
        ["red", 6],
        ["green", 6],
      ],
      { k: 3 },
      5,
    ),
    task(
      "toy-box-two-pink",
      [
        ["orange", 4],
        ["pink", 3],
        ["white", 1],
      ],
      { k: 2, of: "pink" },
      7,
    ),
    { name: "3 colours of 8, 1 of each", ...even(three, 8, 1), goal: { each: three } },
    { name: "3 colours of 8, 3 of one", ...even(three, 8, 1), goal: { k: 3 } },
    { name: "3 colours of 8, 9 red, never", ...even(three, 8, 9) },
    { name: "4 colours of 8, 9 red, never", ...even(nine.slice(0, 4), 8, 9) },
    { name: "6 colours of 4, 5 red, never", ...even(nine.slice(0, 6), 4, 5) },
    { name: "4 colours of 12, 13 red, never", ...even(nine.slice(0, 4), 12, 13) },
    { name: "9 colours of 2, 3 red, never", ...even(nine, 2, 3) },
  ];
}

/** The bag's source bundled with the core into one module of JavaScript, the text every engine runs. */
export async function coreModule(): Promise<string> {
  const { rolldown } = await import("rolldown");
  const build = await rolldown({ input: "scripts/bag.ts", platform: "neutral", cwd: root });
  try {
    const { output } = await build.generate({ format: "es" });
    const [chunk] = output;
    if (output.length !== 1 || chunk.type !== "chunk") {
      throw new Error("the bag is bundled into more than one module");
    }
    return chunk.code;
  } finally {
    await build.close();
  }
}

/**
 * What the origin answers for a path: a page whose module puts the bag's module on globalThis as
 * games, before the page's load, the bag's module, or nothing.
 */
export function answers(core: string): Answers {
  return (path) => {
    if (path === "/") {
      return {
        status: 200,
        contentType: "text/html",
        body: '<!doctype html>\n<meta charset="utf-8">\n<title>Games</title>\n<script type="module">import * as core from "/games.js"; globalThis.games = core;</script>\n',
      };
    }
    if (path === "/games.js") {
      return { status: 200, contentType: "text/javascript", body: core };
    }
    return { status: 404, contentType: "text/plain", body: "" };
  };
}

/**
 * The median time of each bag's game — its graph, its proof and the bag's answer to the first draw —
 * within the limits: in Node, of the bag imported from `from`; in a page, `from` left out, of the
 * module the page's own module put on globalThis. The function is self-contained: Playwright sends its
 * text into the page, so it reads nothing from outside its own body. A page must leave `from` out:
 * under Vitest the text of the import is rewritten to a function only Node has, so it throws wherever
 * the page reaches it.
 */
export async function measure({
  measured,
  runs,
  limits,
  from,
}: {
  readonly measured: readonly Measured[];
  readonly runs: number;
  readonly limits: GameLimits;
  readonly from?: string;
}): Promise<Timing[]> {
  type Graph = { readonly nodes: readonly unknown[]; readonly work: number };
  type Result =
    | { readonly ok: true; readonly graph: Graph }
    | { readonly ok: false; readonly passes: string; readonly work: number };
  const core = (
    from === undefined ? (globalThis as unknown as { games: unknown }).games : await import(from)
  ) as {
    bagGame: (bag: Measured) => unknown;
    gameGraph: (game: unknown, start: object, limits: GameLimits) => Result;
    gameProof: (graph: Graph) => { readonly key: unknown };
    reply: (graph: Graph, state: object, move: object) => unknown;
  };
  const timings: Timing[] = [];
  for (const bag of measured) {
    const times: number[] = [];
    let ends = "";
    let result: Result = { ok: false, passes: "", work: 0 };
    for (let run = 0; run < runs; run++) {
      const start = performance.now();
      result = core.gameGraph(core.bagGame(bag), {}, limits);
      if (result.ok) {
        ends = String(core.gameProof(result.graph).key);
        core.reply(result.graph, {}, { draw: 1 });
      }
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    timings.push({
      name: bag.name,
      ends: result.ok ? ends : `past the limit of ${result.passes}`,
      states: result.ok ? result.graph.nodes.length : undefined,
      work: result.ok ? result.graph.work : result.work,
      ms: times[Math.floor(times.length / 2)] as number,
    });
  }
  return timings;
}

/**
 * The table's rows: a bag, what its game ends in, the states of its graph and its work, and its time
 * in each column, rounded to tenths of a ms.
 */
export function table(
  columns: readonly string[],
  measured: readonly (readonly Timing[])[],
): string {
  const head = ["Bag", "Ends", "States", "Work", ...columns.map((column) => `${column}, ms`)];
  const rows = [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`];
  (measured[0] ?? []).forEach((first, index) => {
    const states = first.states === undefined ? "—" : first.states.toLocaleString("en-US");
    const times = measured.map((timings) => (timings[index]?.ms ?? Number.NaN).toFixed(1));
    const work = first.work.toLocaleString("en-US");
    rows.push(`| ${first.name} | ${first.ends} | ${states} | ${work} | ${times.join(" | ")} |`);
  });
  return rows.join("\n");
}

/** The bag's source, as Vitest imports it. */
export const SOURCE = new URL("./bag.ts", import.meta.url).href;

/** A module's text as a URL Node imports it from. */
export const dataUrl = (code: string): string =>
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;

/**
 * Node's timings and each column's, in the columns' order, of the same bags: Node's of the module
 * from `from`, the bundled module where it is left out.
 */
export async function inEvery(
  columns: readonly Column[],
  measured: readonly Measured[],
  runs: number,
  limits: GameLimits,
  from?: string,
): Promise<{ readonly label: string; readonly result: Timing[] }[]> {
  const core = await coreModule();
  const node = await measure({ measured, runs, limits, from: from ?? dataUrl(core) });
  const arg = { measured, runs, limits };
  const engines = await inEngines(columns, answers(core), measure, arg);
  return [{ label: `Node ${process.version}`, result: node }, ...engines];
}

/**
 * The limits a command line names, each in decimal digits from 1, the core's where it names none or
 * an empty one, as just passes a limit left out.
 */
export function limitsNamed(
  states: string | undefined,
  work: string | undefined,
  core: GameLimits,
): GameLimits {
  const named = (value: string | undefined, name: keyof GameLimits): number => {
    if (value === undefined || value === "") {
      return core[name];
    }
    const limit = Number(value);
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(limit)) {
      throw new RangeError(`the limit of ${name} is a whole number from 1: ${value}`);
    }
    return limit;
  };
  return { states: named(states, "states"), work: named(work, "work") };
}

if (import.meta.main) {
  const runs = Number(process.argv[2] ?? "5");
  if (!Number.isSafeInteger(runs) || runs < 1) {
    throw new RangeError(`the runs are a whole number from 1: ${process.argv[2]}`);
  }
  const { gameLimits } = (await import(dataUrl(await coreModule()))) as { gameLimits: GameLimits };
  const limits = limitsNamed(process.argv[3], process.argv[4], gameLimits);
  const results = await inEvery(COLUMNS, scenes(), runs, limits);
  console.log(
    `${cpus()[0]?.model ?? "an unknown processor"}, the median of ${runs} runs, the limits of ${limits.states.toLocaleString("en-US")} states and ${limits.work.toLocaleString("en-US")} units of work\n`,
  );
  console.log(
    table(
      results.map(({ label }) => label),
      results.map(({ result }) => result),
    ),
  );
}
