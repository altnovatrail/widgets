// The measurement of state graphs, but for the browsers it drives: the scenes, the measuring by the
// package's name from its build, the page's import map and what its origin answers, and the table.
// ci-test builds the package before the tests.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  builtNode,
  kindNamed,
  measure,
  measureShowings,
  page,
  respond,
  scenes,
  showingsTable,
  table,
} from "./graphs.ts";

const root = new URL("../", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as {
  exports: Record<string, unknown>;
};

describe("the scenes", () => {
  test("are named once each, and the course's are those of its vectors", () => {
    const measured = scenes();
    expect(new Set(measured.map((s) => s.name)).size).toBe(measured.length);
    expect(measured[0]?.scene).toMatchObject({ operations: { fold: { color: "red" } } });
    const lines = scenes("line");
    expect(new Set(lines.map((s) => s.name)).size).toBe(lines.length);
    expect(lines[0]?.scene).toMatchObject({ line: { places: 11, spacing: 2 } });
  });

  test("are of the kind a command line names, cells where it names none", () => {
    expect(kindNamed(undefined)).toBe("cells");
    expect(kindNamed("line")).toBe("line");
    expect(kindNamed("balance")).toBe("balance");
    expect(kindNamed("dots")).toBe("dots");
    expect(() => kindNamed("dice")).toThrow(
      "the kind is one of balance, cards, cells, cipher, dots, line, sums: dice",
    );
  });
});

// Building whole graphs slows several times over when the engines' tests share the processor in
// the same run, past Vitest's default timeout: one of its own, far past the time it takes alone,
// still catches a hang.
const graphs = { timeout: 30_000 };

describe("the measuring", () => {
  test(
    "counts each graph's states and work, or the limit it passes, by the built package",
    graphs,
    async () => {
      const measured = scenes().filter((s) => /^(fold, 4 × 4|paint, )/.test(s.name));
      const timings = await measure({ measured, runs: 3, kind: "cells" });
      expect(timings.map((t) => [t.name, t.states, t.work])).toEqual([
        ["fold, 4 × 4 — the task `grid-56-d5-2`", 36, 44_550],
        ["paint, 4 × 4 — the task `grid-56-d3-5`", 2048, 3_210_240],
        ["paint, 26 × 26", "states", undefined],
        ["paint, 26 × 26, a number in every cell, 11 cells unpainted", "work", undefined],
      ]);
      for (const timing of timings) {
        expect(timing.ms).toBeGreaterThanOrEqual(0);
      }
    },
  );

  test(
    "counts the scenes of parts of one shape, or the tries their reading passes",
    graphs,
    async () => {
      const measured = scenes().filter((s) =>
        /parts alike, (10 cells|12 cells|5 × 6)/.test(s.name),
      );
      const timings = await measure({ measured, runs: 1, kind: "cells" });
      expect(timings.map((t) => [t.name, t.states])).toEqual([
        ["ways into two parts alike, 10 cells — the task `cutting-ways-zigzag-shape`", 1024],
        ["cells of three parts alike, 12 cells — the task `cutting-paper-three-parts`", 1],
        ["ways into two parts alike, 5 × 6", "tries"],
      ]);
    },
  );

  test("measures the line's scenes by the kind line", graphs, async () => {
    const timings = await measure({ measured: scenes("line"), runs: 1, kind: "line" });
    expect(timings.map((t) => [t.name, t.states])).toEqual([
      ["posts, 11 places — the task `gaps-12-d5-4`", 2048],
      ["posts, 12 places", 4096],
      ["posts, a ring of 12 places", 4096],
      ["cuts, 14 places", 4096],
      ["cuts, a ring of 12 places", 4096],
      ["a jumper by 1 both ways, 101 places", 101],
      ["a jumper by 1 both ways, a ring of 101 places", 101],
      ["posts, cuts and a jumper, 5 places", 1280],
      ["posts, cuts and a jumper, a ring of 4 places", 1024],
      ["fill, 4 places of 12 — the key's notebook", 256],
      ["fill, 6 places of 12 — the lesson's own task", 4096],
      ["fill, 6 places of 12, IDs of 12 characters", 4096],
      ["posts, 13 places", "states"],
      ["fill, 7 places of 12", "states"],
      ["posts, cuts and a jumper, 101 places", "states"],
    ]);
  });

  test("measures the scenes of cards by the kind cards", graphs, async () => {
    const timings = await measure({ measured: scenes("cards"), runs: 1, kind: "cards" });
    expect(timings.map((t) => [t.name, t.states])).toEqual([
      ["the riddle, one of five or an option", 7],
      ["the fork, many of six", 64],
      ["many of eleven", 2048],
      ["many of twelve", "states"],
    ]);
  });

  test("measures the scenes of balance by the kind balance", graphs, async () => {
    const timings = await measure({ measured: scenes("balance"), runs: 1, kind: "balance" });
    expect(timings.map((t) => [t.name, t.states])).toEqual([
      ["the task `balance-teapot-cups-spoons`", 11],
      ["the task `balance-potato-onions`", 8],
      ["a tap among ten options", 11],
      ["swaps through five balances", 64],
      ["off, three things of nine", 999],
      ["off, three things of nine and one of three", 2997],
      ["off, four things of nine", "states"],
      ["swaps through six balances", "states"],
      ["off, six balances of four things of nine, IDs of 12 characters", "work"],
    ]);
  });

  test("measures the scenes of dots by the kind dots", graphs, async () => {
    const timings = await measure({ measured: scenes("dots"), runs: 1, kind: "dots" });
    expect(timings.map((t) => [t.name, t.states])).toEqual([
      ["the riddle, by the choice — `dots-lesson-riddle`", 4],
      [
        "nine pieces beside a box of five — the task `figure-counting-squares-inside-squares`",
        3072,
      ],
      ["nine pieces with copies, no box", 2048],
      ["twelve pieces, a strip, the count alone", 1],
      ["twelve cells of sticks, the count of squares alone", 1],
      ["twelve pieces shaded, a strip, no box", 4096],
      ["the key of sticks, six empty places — `matchsticks-lesson-key`", 64],
      ["a row grown by twelve empty places", 4096],
      ["nine empty places beside a box of four", 2560],
      ["twelve pieces shaded beside a box — `dots-limit`", "states"],
      ["a row grown by fifteen empty places", "states"],
    ]);
  });

  test("measures the scenes of sums by the kind sums, none past its limits", graphs, async () => {
    const timings = await measure({ measured: scenes("sums"), runs: 1, kind: "sums" });
    expect(timings.map((t) => [t.name, t.states])).toEqual([
      ["the riddle — `sums-riddle`", 19],
      ["the key — `sums-key`", 19],
      ["the fork — `sums-fork`", 16],
      ["the task `number-puzzles-priya-wall`", 55],
      ["the task `number-puzzles-cross-cards`", 16],
      ["the task `number-puzzles-triangle-own-sums`", 41],
      ["the task `number-puzzles-mei-four-darts`", 6],
      ["the task `number-puzzles-tariq-three-darts`", 120],
      ["the task `number-puzzles-most-points`", 1],
      ['a wall of three rows, the "?" by ten tries, a box of ten', 131],
      ["a wall of three rows, the top alone given", 1],
      ['a triangle of six circles, the "?" beside a pool of ten', 121],
      ['a cross of five circles, the "?" beside a pool of ten', 121],
      ['a wall of four rows, the "?" by ten tries, a box of ten', 131],
      ["a wall of four rows, the top alone given", 1],
      ['a triangle of four circles on a side, the "?" beside a pool of ten', 121],
      ['a cross of arms of two, the "?" beside a pool of ten', 121],
      ['a magic square, the "?" beside a pool of ten', 121],
      ["a column filled to its hundreds — `sums-column-hundreds`", 11],
      ['a column of three operands, the "?" beside a box of ten', 131],
      ["four boards of four darts compared", 1],
      ["four darts thrown into three rings, six options", 245],
    ]);
  });

  test("measures the showings of sums each scene has, by their build", graphs, async () => {
    const measured = scenes("sums").filter((s) => /`sums-key`|tariq|top alone/.test(s.name));
    const from = builtNode("sums");
    const timings = await measureShowings({ measured, runs: 1, from, kind: "sums" });
    expect(timings.map((t) => [t.name, t.showing, t.laid])).toEqual([
      ["the key — `sums-key`", "show_steps", 3],
      ["the key — `sums-key`", "show_answer", 3],
      ["the key — `sums-key`", "suppose", 9],
      ["the task `number-puzzles-tariq-three-darts`", "show_totals", 7],
      ["a wall of three rows, the top alone given", "show_steps", 0],
      ["a wall of three rows, the top alone given", "show_answer", 0],
      ["a wall of four rows, the top alone given", "show_steps", 0],
      ["a wall of four rows, the top alone given", "show_answer", 0],
    ]);
    const none = [{ name: "none", scene: {} }];
    await expect(measureShowings({ measured: none, runs: 1, from, kind: "sums" })).rejects.toThrow(
      "the scene none is refused",
    );
  });

  test(
    "measures the scenes of cipher by the kind cipher, none past its limits",
    graphs,
    async () => {
      const timings = await measure({ measured: scenes("cipher"), runs: 1, kind: "cipher" });
      expect(timings.map((t) => [t.name, t.states])).toEqual([
        ["the lesson's `cipher-riddle`", 7],
        ["the lesson's `cipher-key-read`", 16],
        ["the lesson's `cipher-key-encode`", 64],
        ["the lesson's `cipher-key-write`", 256],
        ["the lesson's `cipher-fork-pot`", 7],
        ["the task `ciphers-note-hen`", 11],
        ["the task `ciphers-six-line-moon`", 11],
        ["the task `ciphers-smudge-ship-pairs`", 11],
        ["the task `ciphers-mend-lamp`", 11],
        ["the task `ciphers-label-bus`", 6],
        ["the task `ciphers-bell-shapes`", 1],
        ["four codes of three signs to read, a box of six words", 1798],
        ["four codes of three signs, each smudged, a box of six words", 230],
        ["four codes of three signs, one to mend, a box of six words", 902],
        ["a word of four to write, six strips of four codes of three signs", 1792],
      ]);
    },
  );

  test("measures the showings of cipher each scene has, by their build", graphs, async () => {
    const measured = scenes("cipher").filter((s) => /riddle|fork|bell|to write/.test(s.name));
    const from = builtNode("cipher");
    const timings = await measureShowings({ measured, runs: 1, from, kind: "cipher" });
    const write = "a word of four to write, six strips of four codes of three signs";
    expect(timings.map((t) => [t.name, t.showing, t.laid])).toEqual([
      ["the lesson's `cipher-riddle`", "show_lookup", 3],
      ["the lesson's `cipher-riddle`", "show_answer", 3],
      ["the lesson's `cipher-riddle`", "suppose", 3],
      ["the lesson's `cipher-fork-pot`", "show_lookup", 3],
      ["the lesson's `cipher-fork-pot`", "show_answer", 3],
      ["the lesson's `cipher-fork-pot`", "suppose", 3],
      ["the task `ciphers-bell-shapes`", "show_lookup", 4],
      ["the task `ciphers-bell-shapes`", "show_answer", 4],
      [write, "show_lookup", 8],
      [write, "show_answer", 8],
    ]);
  });

  test("throws on a scene that does not decide for another reason than the limit", async () => {
    await expect(
      measure({ measured: [{ name: "none", scene: {} }], runs: 1, kind: "cells" }),
    ).rejects.toThrow("the scene none does not decide: invalid");
  });
});

describe("the page", () => {
  test("maps every entry point of JavaScript onto the build, and nothing else", () => {
    const html = page(manifest);
    const map = JSON.parse(/<script type="importmap">(.*)<\/script>/.exec(html)?.[1] ?? "{}");
    expect(map.imports).toEqual({
      "@altnovatrail/widgets/cores/kind": "/lib/cores/kind.js",
      "@altnovatrail/widgets/cores/key": "/lib/cores/key.js",
      "@altnovatrail/widgets/cores/search": "/lib/cores/search.js",
      "@altnovatrail/widgets/cores/enumerate": "/lib/cores/enumerate.js",
      "@altnovatrail/widgets/cores/random": "/lib/cores/random.js",
      "@altnovatrail/widgets/kinds/balance": "/lib/kinds/balance/index.js",
      "@altnovatrail/widgets/kinds/balance/parts": "/lib/kinds/balance/parts.js",
      "@altnovatrail/widgets/kinds/bars": "/lib/kinds/bars/index.js",
      "@altnovatrail/widgets/kinds/bars/parts": "/lib/kinds/bars/parts.js",
      "@altnovatrail/widgets/kinds/boxes": "/lib/kinds/boxes/index.js",
      "@altnovatrail/widgets/kinds/boxes/parts": "/lib/kinds/boxes/parts.js",
      "@altnovatrail/widgets/kinds/cards": "/lib/kinds/cards/index.js",
      "@altnovatrail/widgets/kinds/cards/parts": "/lib/kinds/cards/parts.js",
      "@altnovatrail/widgets/kinds/cells": "/lib/kinds/cells/index.js",
      "@altnovatrail/widgets/kinds/cells/parts": "/lib/kinds/cells/parts.js",
      "@altnovatrail/widgets/kinds/cipher": "/lib/kinds/cipher/index.js",
      "@altnovatrail/widgets/kinds/cipher/parts": "/lib/kinds/cipher/parts.js",
      "@altnovatrail/widgets/kinds/cycle": "/lib/kinds/cycle/index.js",
      "@altnovatrail/widgets/kinds/cycle/parts": "/lib/kinds/cycle/parts.js",
      "@altnovatrail/widgets/kinds/dots": "/lib/kinds/dots/index.js",
      "@altnovatrail/widgets/kinds/dots/parts": "/lib/kinds/dots/parts.js",
      "@altnovatrail/widgets/kinds/expr": "/lib/kinds/expr/index.js",
      "@altnovatrail/widgets/kinds/expr/parts": "/lib/kinds/expr/parts.js",
      "@altnovatrail/widgets/kinds/games": "/lib/kinds/games/index.js",
      "@altnovatrail/widgets/kinds/games/parts": "/lib/kinds/games/parts.js",
      "@altnovatrail/widgets/kinds/line": "/lib/kinds/line/index.js",
      "@altnovatrail/widgets/kinds/line/parts": "/lib/kinds/line/parts.js",
      "@altnovatrail/widgets/kinds/logic": "/lib/kinds/logic/index.js",
      "@altnovatrail/widgets/kinds/logic/parts": "/lib/kinds/logic/parts.js",
      "@altnovatrail/widgets/kinds/moves": "/lib/kinds/moves/index.js",
      "@altnovatrail/widgets/kinds/moves/parts": "/lib/kinds/moves/parts.js",
      "@altnovatrail/widgets/kinds/solids": "/lib/kinds/solids/index.js",
      "@altnovatrail/widgets/kinds/solids/parts": "/lib/kinds/solids/parts.js",
      "@altnovatrail/widgets/kinds/sums": "/lib/kinds/sums/index.js",
      "@altnovatrail/widgets/kinds/sums/parts": "/lib/kinds/sums/parts.js",
      "@altnovatrail/widgets/kinds/tree": "/lib/kinds/tree/index.js",
      "@altnovatrail/widgets/kinds/tree/parts": "/lib/kinds/tree/parts.js",
    });
  });

  test("is answered at the root, a module of the build under lib/, and nothing more", () => {
    const repository = new URL(".", root).pathname;
    expect(respond("/", repository)).toMatchObject({ status: 200, contentType: "text/html" });
    expect(respond("/lib/cores/search.js", repository)).toMatchObject({
      status: 200,
      contentType: "text/javascript",
    });
    for (const path of [
      "/lib/cores/none.js",
      "/lib/cores/search.d.ts",
      "/package.json",
      "/lib/../package.json",
      "/lib%2F..%2Fscripts%2Fgraphs.js",
      "/lib/%E0.js",
    ]) {
      expect(respond(path, repository).status).toBe(404);
    }
  });
});

describe("the table", () => {
  test("has a row for each scene, its states and work, and its time in each column", () => {
    const node = [
      { name: "a", states: 7569, work: 4_371_178, ms: 681.04 },
      { name: "b", states: "states" as const, ms: 2 },
      { name: "c", states: "work" as const, ms: 3 },
      { name: "d", states: "tries" as const, ms: 5 },
    ];
    const browser = [
      { name: "a", states: 7569, work: 4_371_178, ms: 488.26 },
      { name: "b", states: "states" as const, ms: 1 },
      { name: "c", states: "work" as const, ms: 4 },
      { name: "d", states: "tries" as const, ms: 6 },
    ];
    expect(table(["Node", "Chromium"], [node, browser])).toBe(
      [
        "| Scene | States | Work | Node, ms | Chromium, ms |",
        "|---|---|---|---|---|",
        "| a | 7,569 | 4,371,178 | 681.0 | 488.3 |",
        "| b | past the limit of states | — | 2.0 | 1.0 |",
        "| c | past the limit of work | — | 3.0 | 4.0 |",
        "| d | past the tries of its reading | — | 5.0 | 6.0 |",
      ].join("\n"),
    );
  });

  test("has a row for each showing of a scene, what it lays, and its time in each column", () => {
    const node = [{ name: "a", showing: "show_steps", laid: 3, ms: 1.04 }];
    const browser = [{ name: "a", showing: "show_steps", laid: 3, ms: 0.26 }];
    expect(showingsTable(["Node", "Chromium"], [node, browser])).toBe(
      [
        "| Scene | Showing | Laid | Node, ms | Chromium, ms |",
        "|---|---|---|---|---|",
        "| a | show_steps | 3 | 1.0 | 0.3 |",
      ].join("\n"),
    );
  });
});
