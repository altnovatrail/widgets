// The measurement of the core of games, but for the browsers it drives: the bags and the keys of the
// course's tasks among them, the core's limits against them, the measuring in Node, the bag bundled
// with the core for a page and what the page's origin answers, the limits a command line names, and
// the table.
import { describe, expect, test } from "vitest";
import { gameGraph, gameLimits, gameProof } from "../cores/games.ts";
import { bagGame } from "./bag.ts";
import {
  answers,
  coreModule,
  dataUrl,
  limitsNamed,
  measure,
  SOURCE,
  scenes,
  type Timing,
  table,
} from "./games.ts";

const course = scenes().filter((scene) => scene.key !== undefined);

describe("the bags", () => {
  test("are named once each, twenty of them the course's tasks", () => {
    const names = scenes().map((scene) => scene.name);
    expect(new Set(names).size).toBe(names.length);
    expect(course).toHaveLength(20);
    expect(course.every(({ name }) => name.startsWith("sure-to-get-"))).toBe(true);
  });

  test("of the course's tasks prove their keys, well within the core's limits", () => {
    for (const { name, key, ...bag } of course) {
      const result = gameGraph(bagGame(bag), {}, gameLimits);
      if (!result.ok) throw new Error(`${name} passes the limit of ${result.passes}`);
      expect(gameProof(result.graph), name).toMatchObject({ key });
      expect(result.graph.work, name).toBeLessThan(gameLimits.work / 10);
      expect(result.graph.nodes.length, name).toBeLessThan(gameLimits.states / 10);
    }
  });

  test("the largest a scene holds, three colours of eight, is within the limits", () => {
    for (const { name, ...bag } of scenes().filter((scene) => scene.name.startsWith("3 colours"))) {
      const result = gameGraph(bagGame(bag), {}, gameLimits);
      expect(result.ok && result.graph.nodes.length, name).toBe(9 * 9 * 9);
    }
  });

  test("of more colours and balls are within the limits up to 15,625 states, then pass them", {
    timeout: 30_000,
  }, () => {
    const ends = scenes()
      .filter((scene) => /^[4-9] colours/.test(scene.name))
      .map(({ name, ...bag }) => {
        const result = gameGraph(bagGame(bag), {}, gameLimits);
        return [name, result.ok ? result.graph.nodes.length : result.passes];
      });
    expect(ends).toEqual([
      ["4 colours of 8, 9 red, never", 6_561],
      ["6 colours of 4, 5 red, never", 15_625],
      ["4 colours of 12, 13 red, never", "states"],
      ["9 colours of 2, 3 red, never", "work"],
    ]);
  });
});

describe("the measuring", () => {
  test("ends each bag's game by the bag's source, the same on every run", {
    timeout: 30_000,
  }, async () => {
    const measured = scenes().filter((scene) =>
      [
        "sure-to-get-box-two-red-never",
        "sure-to-get-jar-two-green",
        "9 colours of 2, 3 red, never",
      ].includes(scene.name),
    );
    const timings = await measure({ measured, runs: 2, limits: gameLimits, from: SOURCE });
    expect(timings.map(({ name, ends, states }) => [name, ends, states])).toEqual([
      ["sure-to-get-box-two-red-never", "unreachable", 14],
      ["sure-to-get-jar-two-green", "9", 72],
      ["9 colours of 2, 3 red, never", "past the limit of work", undefined],
    ]);
    // Past the limit, the work stops at a state's work beyond it.
    const past = timings[2] as Timing;
    expect(past.work).toBeGreaterThan(gameLimits.work);
    expect(past.work).toBeLessThan(gameLimits.work + 1_000);
    for (const timing of timings) {
      expect(timing.ms).toBeGreaterThanOrEqual(0);
    }
  });

  test("takes the core's limits, or whole numbers a command line names", () => {
    expect(limitsNamed(undefined, undefined, gameLimits)).toEqual(gameLimits);
    expect(limitsNamed("", "", gameLimits)).toEqual(gameLimits);
    expect(limitsNamed("100", "", gameLimits)).toEqual({ states: 100, work: gameLimits.work });
    expect(limitsNamed("", "5000", gameLimits)).toEqual({ states: gameLimits.states, work: 5000 });
    for (const value of ["0", "-1", "1.5", "many", " ", "0x10", "1e7", "007", "9007199254740993"]) {
      expect(() => limitsNamed(value, undefined, gameLimits)).toThrow(
        `the limit of states is a whole number from 1: ${value}`,
      );
      expect(() => limitsNamed(undefined, value, gameLimits)).toThrow(
        `the limit of work is a whole number from 1: ${value}`,
      );
    }
  });
});

describe("the page", () => {
  test("serves an empty page at its root, the bag at /games.js, and nothing more", () => {
    const answer = answers("export const core = 1;");
    expect(answer("/")).toMatchObject({ status: 200, contentType: "text/html" });
    expect(answer("/games.js")).toEqual({
      status: 200,
      contentType: "text/javascript",
      body: "export const core = 1;",
    });
    for (const path of ["/games.ts", "/bag.js", "/favicon.ico"]) {
      expect(answer(path).status).toBe(404);
    }
  });

  test("runs the bag bundled with the core into one module, with nothing to import", async () => {
    const core = await coreModule();
    expect(core).not.toMatch(/^\s*import\b/m);
    for (const name of ["bagGame", "gameGraph", "gameLimits", "gameProof", "reply"]) {
      expect(core).toMatch(new RegExp(`export \\{[^}]*\\b${name}\\b`));
    }
  });

  test("gives Node the module as a URL of its data", () => {
    const url = dataUrl("export const a = 1;");
    expect(url.startsWith("data:text/javascript;base64,")).toBe(true);
    expect(Buffer.from(url.slice(url.indexOf(",") + 1), "base64").toString()).toBe(
      "export const a = 1;",
    );
  });
});

describe("the table", () => {
  test("has a row for each bag, what it ends in, its states, its work and its times", () => {
    const node: Timing[] = [
      { name: "a", ends: "7", states: 60, work: 12_345, ms: 1.04 },
      { name: "b", ends: "past the limit of work", states: undefined, work: 2_000_101, ms: 20 },
    ];
    const browser: Timing[] = [
      { name: "a", ends: "7", states: 60, work: 12_345, ms: 0.96 },
      { name: "b", ends: "past the limit of work", states: undefined, work: 2_000_101, ms: 10 },
    ];
    expect(table(["Node", "Chromium"], [node, browser])).toBe(
      [
        "| Bag | Ends | States | Work | Node, ms | Chromium, ms |",
        "|---|---|---|---|---|---|",
        "| a | 7 | 60 | 12,345 | 1.0 | 1.0 |",
        "| b | past the limit of work | — | 2,000,101 | 20.0 | 10.0 |",
      ].join("\n"),
    );
  });
});
