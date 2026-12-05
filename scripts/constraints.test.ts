// The measurement of the core of constraints, but for the browsers it drives: the scenes and the
// answers of the course's tasks among them, the core's limit of work against them, the measuring in
// Node, the core bundled for a page and what the page's origin answers, and the table.
import { describe, expect, test } from "vitest";
import { constraintsLimit, solve, tell } from "../cores/constraints.ts";
import {
  answers,
  coreModule,
  latin,
  limitNamed,
  measure,
  SOURCE,
  scenes,
  type Timing,
  table,
} from "./constraints.ts";

const course = scenes().filter((scene) => /^[a-z-]+$/.test(scene.name));

describe("the scenes", () => {
  test("are named once each, eight of them the course's tasks", () => {
    const names = scenes().map((scene) => scene.name);
    expect(new Set(names).size).toBe(names.length);
    expect(course).toHaveLength(8);
  });

  test("of the course's tasks answer as their keys do, well within the core's limit", () => {
    const told = course.map(({ name, problem, question }) => {
      const result = tell(problem, question, constraintsLimit);
      if ("undecided" in result) throw new Error(`${name} passes the limit`);
      expect(result.work, name).toBeLessThan(constraintsLimit / 100);
      return [name, result.outcome === "told" ? result.value : result.outcome];
    });
    expect(told).toEqual([
      ["ordering-bus-queue-places", 1],
      ["ordering-swing-queue-gus", 3],
      ["ordering-ship-queue-undecided", "untold"],
      ["who-has-what-four-islands-bisi", 2],
      // Ilse, the first name, holds house 4.
      ["who-has-what-houses-one-to-four", 0],
      // The star.
      ["rows-and-columns-shapes-four", 4],
      // The turtle.
      ["rows-and-columns-pond-four", 4],
      ["rows-and-columns-frame-five-column", 1],
    ]);
  });

  test("lay a square by rows, its givens and clues before and after its lines", () => {
    const square = latin(2, { "2,1": 2 }, [{ kind: "sum", variables: [0, 1], total: 3 }]);
    expect(square.domains).toEqual([
      [1, 2],
      [1, 2],
      [1, 2],
      [1, 2],
    ]);
    expect(square.constraints).toEqual([
      { kind: "in", variable: 2, values: [2] },
      { kind: "distinct", variables: [0, 1] },
      { kind: "distinct", variables: [0, 2] },
      { kind: "distinct", variables: [2, 3] },
      { kind: "distinct", variables: [1, 3] },
      { kind: "sum", variables: [0, 1], total: 3 },
    ]);
    const result = solve(square, constraintsLimit);
    expect(result).toMatchObject({ outcome: "one", solutions: [[1, 2, 2, 1]] });
  });
});

describe("the measuring", () => {
  test("ends each call of each scene by the core's source, the same on every run", async () => {
    const measured = scenes().filter((scene) =>
      ["ordering-ship-queue-undecided", "a square of 6 × 6, 5 numbers given"].includes(scene.name),
    );
    const timings = await measure({ measured, runs: 2, limit: constraintsLimit, from: SOURCE });
    expect(timings.map(({ name, call, outcome }) => [name, call, outcome])).toEqual([
      ["ordering-ship-queue-undecided", "solve", "many"],
      ["ordering-ship-queue-undecided", "derive", "open"],
      ["ordering-ship-queue-undecided", "tell", "untold"],
      ["a square of 6 × 6, 5 numbers given", "solve", "limit"],
      ["a square of 6 × 6, 5 numbers given", "derive", "limit"],
      ["a square of 6 × 6, 5 numbers given", "tell", "untold"],
    ]);
    // Past the limit, the work stops at the value that passes it.
    for (const { call, work } of timings.slice(3, 5)) {
      expect(work, call).toBeGreaterThan(constraintsLimit);
      expect(work, call).toBeLessThan(constraintsLimit + 100);
    }
    for (const timing of timings) {
      expect(timing.ms).toBeGreaterThanOrEqual(0);
    }
  });

  test("takes the core's limit, or a whole number a command line names", () => {
    expect(limitNamed(undefined)).toBe(constraintsLimit);
    expect(limitNamed("")).toBe(constraintsLimit);
    expect(limitNamed("5000")).toBe(5000);
    expect(limitNamed("0")).toBe(0);
    for (const value of ["-1", "1.5", "many", " ", "0x10", "1e7", "007", "9007199254740993"]) {
      expect(() => limitNamed(value)).toThrow(
        `the limit of work is a whole number from 0: ${value}`,
      );
    }
  });
});

describe("the page", () => {
  test("serves an empty page at its root, the core at /constraints.js, and nothing more", () => {
    const answer = answers("export const core = 1;");
    expect(answer("/")).toMatchObject({ status: 200, contentType: "text/html" });
    expect(answer("/constraints.js")).toEqual({
      status: 200,
      contentType: "text/javascript",
      body: "export const core = 1;",
    });
    for (const path of ["/constraints.ts", "/lib/cores/constraints.js", "/favicon.ico"]) {
      expect(answer(path).status).toBe(404);
    }
  });

  test("runs the core bundled into one module of its own, with nothing to import", async () => {
    const core = await coreModule();
    expect(core).not.toMatch(/^\s*import\b/m);
    expect(core).toMatch(/export \{[^}]*\bconstraintsLimit\b/);
    expect(core).toMatch(/export \{[^}]*\btell\b/);
  });
});

describe("the table", () => {
  test("has a row for each call of each scene, what it ends in, its work and its times", () => {
    const node: Timing[] = [
      { name: "a", call: "solve", outcome: "one", work: 4_371_178, ms: 681.04 },
      { name: "a", call: "derive", outcome: "limit", work: 10_000_001, ms: 2 },
    ];
    const browser: Timing[] = [
      { name: "a", call: "solve", outcome: "one", work: 4_371_178, ms: 488.26 },
      { name: "a", call: "derive", outcome: "limit", work: 10_000_001, ms: 1 },
    ];
    expect(table(["Node", "Chromium"], [node, browser])).toBe(
      [
        "| Scene | Call | Ends | Work | Node, ms | Chromium, ms |",
        "|---|---|---|---|---|---|",
        "| a | solve | one | 4,371,178 | 681.0 | 488.3 |",
        "| a | derive | past the limit | 10,000,001 | 2.0 | 1.0 |",
      ].join("\n"),
    );
  });
});
