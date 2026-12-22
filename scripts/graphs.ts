// After just build: the time of whole state graphs of a kind, balance, cards, cells, cipher, dots,
// line or sums, in Node and in the three engines of the browsers, Chromium also with its processor
// slowed down as a phone's stands in; for sums and cipher, the time of the solver's showings too.
//
//   node scripts/graphs.ts [runs] [kind]
//
// From the repository's root; just graphs builds the package first. The kind is cells where none
// is named, each kind with its own scenes. Each scene's graph is built by
// the package as a module's build and the widget take it — by the package's name, from its build
// in lib/ —, the given number of times in a row, five by default, and the median is printed as a
// row of the table of docs/measurements.md. In a browser the page is served by the test host's
// routes at an origin of its own, with no server, every other request refused: an import map from
// the package's entry points onto lib/, the same names Node resolves. A kind's showings are no
// entry point of the package, so they are imported by their path in lib/, which the origin serves.

import { readFileSync } from "node:fs";
import { cpus } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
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
 * work, or the tries its reading passes, as it parts the cells every way, and its median time.
 */
export interface Timing {
  readonly name: string;
  readonly states: number | "states" | "work" | "tries";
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

/** The kinds measured, by the names their entry points export them under. */
export const kinds = ["balance", "cards", "cells", "cipher", "dots", "line", "sums"] as const;
export type Measurable = (typeof kinds)[number];

const vectorScene = (file: string, kind: Measurable = "cells"): unknown =>
  (
    JSON.parse(readFileSync(join(root, "kinds", kind, "vectors", file), "utf8")) as {
      scene: unknown;
    }
  ).scene;

/** The places of sticks of a lattice of so many points across and down, every side or a row's. */
function sides(across: number, down: number): string[] {
  const places: string[] = [];
  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      if (x + 1 < across) places.push(`${x}.${y}-${x + 1}.${y}`);
      if (y + 1 < down) places.push(`${x}.${y}-${x}.${y + 1}`);
    }
  }
  return places;
}

/** A square of sticks with room to its right for a row of so many more, laid with no box. */
function room(more: number): unknown {
  const first = sides(2, 2);
  return {
    lattice: { across: more + 2, down: 2 },
    sticks: first,
    empty: sides(more + 2, 2).filter((place) => !first.includes(place)),
    operations: { lay: {} },
    goal: { count: { of: "sticks", row: more + 1 } },
  };
}

/**
 * The scenes of dots measured, each read as the widget reads it, its count of figures or of squares
 * cut first: the lesson of figure counting's riddle; the topic's most cut drawing, nine pieces,
 * beside its box and with copies; twelve pieces counted with nothing played, a strip of cells and
 * squares of sticks, the most sets the count reads, and the strip shaded with no box, the most a
 * drawing plays within the limits; the key of the lesson of sticks; a row that
 * grows by twelve empty places, and nine beside a box of four; past the limit of states, the strip
 * of twelve shaded beside a box and a row that grows by fifteen places.
 */
function dotsScenes(): Measured[] {
  const nine = vectorScene("figure-counting-squares-inside-squares.json", "dots") as Record<
    string,
    unknown
  >;
  const strip = vectorScene("dots-limit.json", "dots") as Record<string, unknown>;
  const square = { count: { of: "square" } };
  const boxed = {
    ...(room(3) as Record<string, unknown>),
    box: [10, 12, 13, 16],
    operations: { lay: {}, choose: {} },
  };
  return [
    {
      name: "the riddle, by the choice — `dots-lesson-riddle`",
      scene: vectorScene("dots-lesson-riddle.json", "dots"),
    },
    {
      name: "nine pieces beside a box of five — the task `figure-counting-squares-inside-squares`",
      scene: nine,
    },
    {
      name: "nine pieces with copies, no box",
      scene: {
        points: nine.points,
        lines: nine.lines,
        operations: { pick: {}, keep: {} },
        goal: square,
      },
    },
    {
      name: "twelve pieces, a strip, the count alone",
      scene: { points: strip.points, lines: strip.lines, goal: square },
    },
    {
      name: "twelve cells of sticks, the count of squares alone",
      scene: { lattice: { across: 5, down: 4 }, sticks: sides(5, 4), goal: square },
    },
    {
      name: "twelve pieces shaded, a strip, no box",
      scene: { points: strip.points, lines: strip.lines, operations: { pick: {} }, goal: square },
    },
    {
      name: "the key of sticks, six empty places — `matchsticks-lesson-key`",
      scene: vectorScene("matchsticks-lesson-key.json", "dots"),
    },
    { name: "a row grown by twelve empty places", scene: room(4) },
    { name: "nine empty places beside a box of four", scene: boxed },
    { name: "twelve pieces shaded beside a box — `dots-limit`", scene: strip },
    { name: "a row grown by fifteen empty places", scene: room(5) },
  ];
}

/**
 * The scenes of cards measured: the lesson's riddle with an option beside its cards, one choice of
 * five creatures or the option; its fork, taps that choose many of six; within the limit of
 * states, eleven cards a tap chooses many of, every set of them a state; past it, twelve.
 */
function cardsScenes(): Measured[] {
  const twelve = vectorScene("limit.json", "cards") as {
    groups: { cards: unknown[] }[];
  };
  const [group] = twelve.groups;
  const eleven = { ...twelve, groups: [{ ...group, cards: group?.cards.slice(0, 11) }] };
  return [
    {
      name: "the riddle, one of five or an option",
      scene: {
        ...(vectorScene("riddle.json", "cards") as object),
        options: [{ id: "unsure", label: "Not sure yet" }],
      },
    },
    { name: "the fork, many of six", scene: vectorScene("fork-taps.json", "cards") },
    { name: "many of eleven", scene: eleven },
    { name: "many of twelve", scene: twelve },
  ];
}

/**
 * The scenes of balance measured: the course's two largest of moves on level balances; a tap among
 * ten options, the most; swaps through five balances, each a thing alone against two lighter ones;
 * one balance with three things of nine on both pans taken off, and beside it a balance of three
 * more, at the limit of states; past it, four things of nine, and swaps through six balances; past
 * the limit of work, six balances of four things of nine with IDs of 12 characters, whose states
 * carry the most and list the most moves.
 */
function balanceScenes(): Measured[] {
  const one = (thing: string, count = 1) => ({ thing, count });
  const beads = (ids: readonly string[]) =>
    Object.fromEntries(ids.map((id) => [id, { bead: "red" }]));
  const moves = ["off", "swap", "share"];
  // Both pans alike: so many of each thing on each, which off takes down one by one.
  const alike = (ids: readonly string[], count: number) => ({
    left: ids.map((id) => one(id, count)),
    right: ids.map((id) => one(id, count)),
    tilt: "level",
  });
  // Each thing alone against two lighter ones, its weight theirs: a 6, b 4, c 3, d 2, e 2, f g h 1.
  const chain = [
    ["a", "b", "d"],
    ["b", "d", "e"],
    ["c", "d", "f"],
    ["d", "f", "g"],
    ["e", "g", "h"],
  ].map(([alone, x, y]) => ({
    left: [one(alone as string)],
    right: [one(x as string), one(y as string)],
    tilt: "level",
  }));
  const eight = beads(["a", "b", "c", "d", "e", "f", "g", "h"]);
  const options = ["a", "b", "c", "d", "e", "f", "g", "h", "same", "untold"];
  const long = ["a", "b", "c", "d"].map((id) => id.repeat(12));
  return [
    {
      name: "the task `balance-teapot-cups-spoons`",
      scene: vectorScene("balance-teapot-cups-spoons.json", "balance"),
    },
    {
      name: "the task `balance-potato-onions`",
      scene: vectorScene("balance-potato-onions.json", "balance"),
    },
    {
      name: "a tap among ten options",
      scene: {
        things: eight,
        balances: [{ left: [one("a")], right: [one("b")], tilt: "left" }],
        options,
        goal: { which: "heaviest" },
      },
    },
    { name: "swaps through five balances", scene: { things: eight, balances: chain, moves } },
    {
      name: "off, three things of nine",
      scene: { things: beads(["a", "b", "c"]), balances: [alike(["a", "b", "c"], 9)], moves },
    },
    {
      name: "off, three things of nine and one of three",
      scene: {
        things: beads(["a", "b", "c", "d"]),
        balances: [alike(["a", "b", "c"], 9), alike(["d"], 3)],
        moves,
      },
    },
    {
      name: "off, four things of nine",
      scene: {
        things: beads(["a", "b", "c", "d"]),
        balances: [alike(["a", "b", "c", "d"], 9)],
        moves,
      },
    },
    {
      name: "swaps through six balances",
      scene: {
        things: eight,
        balances: [...chain, { left: [one("a")], right: [one("c", 2)], tilt: "level" }],
        moves,
      },
    },
    {
      name: "off, six balances of four things of nine, IDs of 12 characters",
      scene: {
        things: beads(long),
        balances: Array.from({ length: 6 }, () => alike(long, 9)),
        moves,
      },
    },
  ];
}

/** A box of ten cards, the numbers from the first. */
const ten = (first: number): number[] => Array.from({ length: 10 }, (_, n) => first + n);

/**
 * The scenes of sums measured: the lesson's riddle, key and fork; the topic's tasks of each form, a
 * wall, a cross with a pool, a triangle with a sum at each side, a board's score, three darts thrown
 * and four boards compared; then the largest of each form a scene holds: a wall of three rows and
 * one of four whose "?" the most tries find, beside a box of ten; a wall of three rows and one of
 * four with the top alone given, whose showings derive the most; a triangle of six circles and one
 * of four on a side, a cross of five and one of arms of two, and a magic square, the "?" beside a
 * pool of ten; a column filled to its hundreds, and one of three operands, the "?" beside a box of ten; four
 * boards of four darts compared; four darts thrown into three rings beside six options.
 * No scene the schema takes passes the kind's limits.
 */
function sumsScenes(): Measured[] {
  const vector = (name: string, file: string): Measured => ({
    name,
    scene: vectorScene(file, "sums"),
  });
  const task = (name: string): Measured => vector(`the task \`${name}\``, `${name}.json`);
  const open = (slots: number): (string | null)[] => [
    "?",
    ...Array.from({ length: slots - 1 }, () => null),
  ];
  const magic = (shape: string, slots: number, size: object = {}): unknown => ({
    magic: { shape, ...size, slots: open(slots), sum: 20 },
    box: ten(0),
    once: true,
  });
  // Board i has its first i + 1 darts in the centre, the others in the outer ring: no two tie.
  const board = (id: string, i: number) => ({
    id,
    label: id,
    rings: [20, 10, 1],
    hits: [0, 1, 2, 3].map((d) => (d <= i ? 1 : 3)),
  });
  return [
    vector("the riddle — `sums-riddle`", "sums-riddle.json"),
    vector("the key — `sums-key`", "sums-key.json"),
    vector("the fork — `sums-fork`", "sums-fork.json"),
    task("number-puzzles-priya-wall"),
    task("number-puzzles-cross-cards"),
    task("number-puzzles-triangle-own-sums"),
    task("number-puzzles-mei-four-darts"),
    task("number-puzzles-tariq-three-darts"),
    task("number-puzzles-most-points"),
    {
      name: 'a wall of three rows, the "?" by ten tries, a box of ten',
      scene: { wall: [[20], [null, null], [0, "?", 0]], box: ten(1), goal: { value: "brick-1-2" } },
    },
    {
      name: "a wall of three rows, the top alone given",
      scene: { wall: [[20], [null, null], [null, null, null]] },
    },
    {
      name: 'a triangle of six circles, the "?" beside a pool of ten',
      scene: magic("triangle", 6),
    },
    { name: 'a cross of five circles, the "?" beside a pool of ten', scene: magic("cross", 5) },
    {
      name: 'a wall of four rows, the "?" by ten tries, a box of ten',
      scene: {
        wall: [[30], [null, null], [null, null, null], [0, "?", 0, 0]],
        box: ten(1),
        goal: { value: "brick-1-2" },
      },
    },
    {
      name: "a wall of four rows, the top alone given",
      scene: { wall: [[60], [null, null], [null, null, null], [null, null, null, null]] },
    },
    {
      name: 'a triangle of four circles on a side, the "?" beside a pool of ten',
      scene: magic("triangle", 9, { side: 4 }),
    },
    {
      name: 'a cross of arms of two, the "?" beside a pool of ten',
      scene: magic("cross", 9, { arm: 2 }),
    },
    {
      name: 'a magic square, the "?" beside a pool of ten',
      scene: {
        magic: {
          shape: "grid",
          diagonals: true,
          slots: [open(3), open(4).slice(1), open(4).slice(1)],
          sum: 15,
        },
        box: ten(0),
        once: true,
      },
    },
    vector("a column filled to its hundreds — `sums-column-hundreds`", "sums-column-hundreds.json"),
    {
      name: 'a column of three operands, the "?" beside a box of ten',
      scene: {
        column: {
          sign: "+",
          operands: [
            [9, 9],
            [9, 9],
            [9, "?"],
          ],
          result: [2, 9, 6],
        },
        box: ten(0),
        goal: { value: "cell-3-1" },
      },
    },
    {
      name: "four boards of four darts compared",
      scene: { targets: ["a", "b", "c", "d"].map((id, i) => board(id, i)), goal: { most: true } },
    },
    {
      name: "four darts thrown into three rings, six options",
      scene: {
        targets: [{ id: "a", rings: [3, 2, 1] }],
        options: [4, 5, 6, 7, 8, 13],
        goal: { impossible: 4 },
      },
    },
  ];
}

/**
 * The scenes of cipher measured: the lesson's riddle, the three steps of its key that play and its
 * fork; the topic's tasks of each goal, a note to read, a key of six lines, a smudge, a code to
 * mend, a word to write and the signs of a word counted; then the largest note, word and box a
 * scene holds for each goal on them: a key of six lines, each a code of three signs, four codes of
 * three signs to read, smudged or to mend, a word of four to write, both rows of slots and a box of
 * six words or strips. No scene the schema takes passes the kind's limits.
 */
function cipherScenes(): Measured[] {
  const vector = (name: string): Measured => ({
    name: `${name.startsWith("ciphers-") ? "the task" : "the lesson's"} \`${name}\``,
    scene: vectorScene(`${name}.json`, "cipher"),
  });
  const codes = (...texts: string[]) => texts.map((text) => [...text]);
  const words = (...texts: string[]) => texts.map((text) => ({ id: text.toLowerCase(), text }));
  const largest = {
    signs: { a: { mark: "dot" }, b: { mark: "dash" }, c: { digit: 1 } },
    key: ["aaa", "aab", "abb", "bbb", "ccc", "acb"].map((code, i) => ({
      value: "ABCDEF"[i],
      code: [...code],
    })),
    note: codes("aaa", "aab", "abb", "bbb"),
    read: true,
    word: "FACE",
    write: true,
  };
  const box = (last: string) => words("ABCD", "DCBA", "FACE", "CAFE", "BEAD", last);
  const strips = ["acbaaaabbccc", "abbaaaacbccc", "aabcccaaabbb", "aaaaababbbbb", "bbbabbaababb"];
  return [
    ...["cipher-riddle", "cipher-key-read", "cipher-key-encode", "cipher-key-write"].map(vector),
    vector("cipher-fork-pot"),
    ...[
      "note-hen",
      "six-line-moon",
      "smudge-ship-pairs",
      "mend-lamp",
      "label-bus",
      "bell-shapes",
    ].map((task) => vector(`ciphers-${task}`)),
    {
      name: "four codes of three signs to read, a box of six words",
      scene: { ...largest, box: box("DEAF"), goal: { decode: true } },
    },
    {
      name: "four codes of three signs, each smudged, a box of six words",
      scene: {
        ...largest,
        note: codes("aa?", "?bb", "c?c", "a?b"),
        box: box("ADEF"),
        goal: { "could-be": true },
      },
    },
    {
      name: "four codes of three signs, one to mend, a box of six words",
      scene: {
        ...largest,
        note: codes("aaa", "aab", "abb", "cbc"),
        box: box("ABCE"),
        goal: { mend: true },
      },
    },
    {
      name: "a word of four to write, six strips of four codes of three signs",
      scene: {
        ...largest,
        box: [...strips, "acbaaaabbcca"].map((strip, i) => ({
          id: "abcdef"[i],
          strip: codes(...(strip.match(/.../g) ?? [])),
        })),
        goal: { encode: true },
      },
    },
  ];
}

/**
 * The scenes of the line measured: the course's largest of posts; the largest of each operation
 * within the limit of states, on the open line and on the ring, and of the three together; the
 * rows the lesson of patterns fills from the row of options, the largest again with the longest IDs of
 * things; past the limit of states, posts on thirteen places, a row of seven places to fill and
 * posts, cuts and a jumper on the longest line.
 */
function lineScenes(): Measured[] {
  const every = { every: {} };
  // A row of 12 places, the first given by turns from three things, the last `empty` to fill from
  // a box of the three.
  const row = (ids: readonly string[], empty: number) => ({
    line: {
      places: 12,
      first: 1,
      things: Object.fromEntries(ids.map((id) => [id, { bead: "red" }])),
      holds: Array.from({ length: 12 }, (_, i) => (i < 12 - empty ? ids[i % ids.length] : null)),
      box: ids,
    },
    operations: { fill: {} },
  });
  // IDs as long as a thing's may be.
  const longest = ["a", "b", "c"].map((letter) => letter.repeat(12));
  return [
    {
      name: "posts, 11 places — the task `gaps-12-d5-4`",
      scene: vectorScene("gaps-12-d5-4.json", "line"),
    },
    {
      name: "posts, 12 places",
      scene: { line: { places: 12 }, operations: { post: {} }, goal: every },
    },
    {
      name: "posts, a ring of 12 places",
      scene: { line: { places: 12, closed: true }, operations: { post: {} }, goal: every },
    },
    {
      name: "cuts, 14 places",
      scene: {
        line: { places: 14 },
        operations: { cut: {} },
        goal: { counters: { is: { pieces: 13 } } },
      },
    },
    {
      name: "cuts, a ring of 12 places",
      scene: {
        line: { places: 12, closed: true },
        operations: { cut: {} },
        goal: { counters: { is: { pieces: 12 } } },
      },
    },
    {
      name: "a jumper by 1 both ways, 101 places",
      scene: {
        line: { places: 101 },
        operations: { jump: { from: 0, step: 1, back: true } },
        goal: { counters: { is: { at: 100 } } },
      },
    },
    {
      name: "a jumper by 1 both ways, a ring of 101 places",
      scene: {
        line: { places: 101, closed: true },
        operations: { jump: { from: 0, step: 1, back: true } },
        goal: { counters: { is: { at: 50 } } },
      },
    },
    {
      name: "posts, cuts and a jumper, 5 places",
      scene: {
        line: { places: 5 },
        operations: { post: {}, cut: {}, jump: { from: 0, step: 1, back: true } },
        goal: every,
      },
    },
    {
      name: "posts, cuts and a jumper, a ring of 4 places",
      scene: {
        line: { places: 4, closed: true },
        operations: { post: {}, cut: {}, jump: { from: 0, step: 1, back: true } },
        goal: every,
      },
    },
    {
      name: "fill, 4 places of 12 — the key's notebook",
      scene: vectorScene("patterns-key-notebook.json", "line"),
    },
    {
      name: "fill, 6 places of 12 — the lesson's own task",
      scene: vectorScene("patterns-sam.json", "line"),
    },
    {
      name: "fill, 6 places of 12, IDs of 12 characters",
      scene: row(longest, 6),
    },
    { name: "posts, 13 places", scene: vectorScene("limit.json", "line") },
    { name: "fill, 7 places of 12", scene: row(["red", "blue", "yellow"], 7) },
    {
      name: "posts, cuts and a jumper, 101 places",
      scene: {
        line: { places: 101 },
        operations: { post: {}, cut: {}, jump: { from: 0, step: 1, back: true } },
        goal: every,
      },
    },
  ];
}

/**
 * The scene of the task pieces-rocket-nose, a rocket of tangram pieces 4 × 4 with its nose's gap
 * and five pieces to try, with the pieces that may lie at once: the task's one, or more, and no goal
 * where more, since only one piece fills the gap.
 */
function rocket(pieces?: number): unknown {
  const scene = vectorScene("pieces-rocket-nose.json") as {
    readonly sheet: unknown;
    readonly operations: { readonly tangram: { readonly pieces?: number } };
  };
  if (pieces === 1) return scene;
  const { pieces: _one, ...tangram } = scene.operations.tangram;
  return {
    sheet: scene.sheet,
    operations: { tangram: { ...tangram, ...(pieces === undefined ? {} : { pieces }) } },
  };
}

/** A bare sheet whose goal counts the ways to part it into parts of one shape, with no cut. */
const alike = (rows: number, cols: number, parts: number): unknown => ({
  sheet: { rows, cols },
  operations: {},
  goal: { parts_alike_ways: { parts } },
});

/**
 * The scenes measured: the course's largest of folds, of paint, of one figure, of a rectangle and of
 * tangram pieces; sheets of folds, of paper, of paths, of cuts, of dominoes, of a rectangle, of
 * tangram pieces two at once and of the table of numbers about the kind's limit of states, the
 * course's parts of one shape and sheets of them within the tries of their reading, folds of
 * 7 × 7 and paper of 6 × 6 past its limit of work; past the limit of states, the course's sheet of
 * stamps and sheets of folds, of paint, of paths, of cuts, of dominoes, of a rectangle and of
 * tangram pieces all at once, on the rocket and on 26 × 26; past the limit of work, paper of 8 × 8,
 * the largest sheet whose states carry a mark on every cell, the largest paper, whose states carry
 * where every cell lies, the largest sheets of figures of six cells and of a rectangle, whose first
 * states have the most moves to try, and paint on the largest sheet with a number in every cell and
 * 11 cells left to paint, as few states as the course's paint, each of 676 marks; past the tries of
 * their reading, the ways into two parts of one shape of 5 × 6 and of 26 × 26.
 */
export function scenes(kind: Measurable = "cells"): Measured[] {
  if (kind === "line") {
    return lineScenes();
  }
  if (kind === "cards") {
    return cardsScenes();
  }
  if (kind === "balance") {
    return balanceScenes();
  }
  if (kind === "dots") {
    return dotsScenes();
  }
  if (kind === "sums") {
    return sumsScenes();
  }
  if (kind === "cipher") {
    return cipherScenes();
  }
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
      name: "a rectangle, 6 × 6 — the task `grid-56-d5-1`",
      scene: vectorScene("rectangle-grid-56-d5-1.json"),
    },
    {
      name: "a rectangle, 9 × 9",
      scene: { sheet: { rows: 9, cols: 9 }, operations: { rectangle: {} } },
    },
    { name: "tangram pieces, 4 × 4 — the task `pieces-rocket-nose`", scene: rocket(1) },
    { name: "tangram pieces, two at once, the rocket 4 × 4", scene: rocket(2) },
    {
      name: "ways into two parts alike, 10 cells — the task `cutting-ways-zigzag-shape`",
      scene: vectorScene("cutting-ways-zigzag-shape.json"),
    },
    {
      name: "cells of three parts alike, 12 cells — the task `cutting-paper-three-parts`",
      scene: vectorScene("cutting-paper-three-parts.json"),
    },
    { name: "ways into two parts alike, 4 × 4", scene: alike(4, 4, 2) },
    { name: "ways into four parts alike, 6 × 6", scene: alike(6, 6, 4) },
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
    {
      name: "a rectangle, 10 × 10",
      scene: { sheet: { rows: 10, cols: 10 }, operations: { rectangle: {} } },
    },
    { name: "tangram pieces, every one at once, the rocket 4 × 4", scene: rocket() },
    { name: "ways into two parts alike, 5 × 6", scene: alike(5, 6, 2) },
    { name: "ways into two parts alike, 26 × 26", scene: alike(26, 26, 2) },
    {
      name: "tangram pieces, every one at once, 26 × 26",
      scene: {
        sheet: { rows: 26, cols: 26 },
        operations: {
          tangram: (rocket() as { operations: { tangram: unknown } }).operations.tangram,
        },
      },
    },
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
      name: "a rectangle, 26 × 26",
      scene: { sheet: { rows: 26, cols: 26 }, operations: { rectangle: {} } },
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
 * The median time of each scene's whole state graph, by the kind of the scenes, of the
 * package imported by its name. The function is self-contained: Playwright sends its text into the
 * page, where the import map resolves the same names, so it reads nothing from outside its own body.
 */
export async function measure({
  measured,
  runs,
  kind,
}: {
  readonly measured: readonly Measured[];
  readonly runs: number;
  readonly kind: Measurable;
}): Promise<Timing[]> {
  const name = "@altnovatrail/widgets";
  const measuredKind = ((await import(`${name}/kinds/${kind}`)) as Record<string, unknown>)[kind];
  const { stateGraph } = (await import(`${name}/cores/search`)) as {
    stateGraph: (
      kind: unknown,
      scene: unknown,
      seed: string,
    ) =>
      | { ok: true; graph: { nodes: readonly unknown[]; work: number } }
      | {
          ok: false;
          undecided: string;
          passes?: "states" | "work";
          errors?: readonly { readonly message: string }[];
        };
  };
  const timings: Timing[] = [];
  for (const { name: scene, scene: input } of measured) {
    const times: number[] = [];
    let states: Timing["states"] = "states";
    let work: number | undefined;
    for (let run = 0; run < runs; run++) {
      const start = performance.now();
      const result = stateGraph(measuredKind, input, "1");
      times.push(performance.now() - start);
      if (result.ok) {
        states = result.graph.nodes.length;
        work = result.graph.work;
      } else if (result.undecided === "limit" && result.passes !== undefined) {
        states = result.passes;
      } else if (result.errors?.some((e) => e.message.includes(" tries, past what a scene is"))) {
        states = "tries";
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

/** A showing on a scene: how many places, totals, pairs or suppositions it lays, its median time. */
export interface ShowingTiming {
  readonly name: string;
  readonly showing: string;
  readonly laid: number;
  readonly ms: number;
}

/** The kinds whose solver's showings are measured. */
export const showingKinds = ["cipher", "sums"] as const;
export type Showing = (typeof showingKinds)[number];

/**
 * The median time of each solver's showing a scene has, the kind read by the package's name and
 * the showings imported from `from`, the folder of the kind's build. Of sums: show_steps and
 * show_answer on a wall or a magic figure, show_totals where darts are thrown. Of cipher:
 * show_lookup and show_answer where the scene has a note or a word. Of both, every supposition of
 * a fork's options, each laid from the start: of sums, each number of the box on the "?"; of
 * cipher, each word of the box under the note. The function is self-contained, as measure is.
 */
export async function measureShowings({
  measured,
  runs,
  from,
  kind,
}: {
  readonly measured: readonly Measured[];
  readonly runs: number;
  readonly from: string;
  readonly kind: Showing;
}): Promise<ShowingTiming[]> {
  type Scene = {
    readonly places: readonly { readonly id: string }[];
    readonly asked: number | null;
    readonly note: unknown;
    readonly box: readonly (number | { readonly id: string; readonly text?: string })[] | null;
  };
  type Played = { ok: true; state: unknown } | { ok: false };
  type Lay = (scene: Scene) => number | null;
  const name = "@altnovatrail/widgets";
  const showing = ((await import(`${name}/kinds/${kind}`)) as Record<string, unknown>)[kind] as {
    read: (input: unknown) => { ok: true; scene: Scene } | { ok: false };
    start: (scene: Scene) => unknown;
    play: (scene: Scene, state: unknown, move: unknown, at: unknown) => Played;
  };
  const showings = (await import(`${from}showings.js`)) as Record<string, Lay>;
  const { supposition } = (await import(`${from}suppose.js`)) as {
    supposition: (scene: Scene, state: unknown) => unknown;
  };
  // Each move supposed from the start, as a fork's options lay it, the move timed with what it
  // lays; the count is of the suppositions laid, none where the scene has no fork.
  const suppose =
    (moves: (scene: Scene) => readonly unknown[] | null): Lay =>
    (scene) => {
      const supposed = moves(scene);
      if (supposed === null) return null;
      let laid = 0;
      for (const move of supposed) {
        const played = showing.play(scene, showing.start(scene), move, { version: 0, seed: "1" });
        if (played.ok && supposition(scene, played.state) !== null) laid += 1;
      }
      return laid;
    };
  // What a showing lays, counted: the members of its list, or of its member named.
  const count =
    (key: string, member?: string): Lay =>
    (scene) => {
      const laid = (showings[key] as Lay)(scene) as unknown;
      if (laid === null) return null;
      const many = member === undefined ? laid : (laid as Record<string, unknown>)[member];
      return Array.isArray(many) ? many.length : Object.keys(many as object).length;
    };
  const lays: readonly (readonly [string, Lay])[] =
    kind === "sums"
      ? [
          ["show_steps", count("solvingSteps")],
          ["show_answer", count("answer", "numbers")],
          ["show_totals", count("dartTotals")],
          [
            "suppose",
            suppose((scene) => {
              if (scene.asked === null || scene.box === null) return null;
              const at = scene.places[scene.asked]?.id;
              return [...new Set(scene.box)].map((number) => ({ suppose: { at, number } }));
            }),
          ],
        ]
      : [
          ["show_lookup", count("lookups")],
          ["show_answer", count("answer", "laid")],
          [
            "suppose",
            suppose((scene) => {
              const words = (scene.box ?? []).flatMap((thing) =>
                typeof thing === "object" && thing.text !== undefined ? [thing.id] : [],
              );
              return scene.note === null || words.length === 0
                ? null
                : words.map((id) => ({ suppose: id }));
            }),
          ],
        ];
  const timings: ShowingTiming[] = [];
  for (const { name: scene, scene: input } of measured) {
    const read = showing.read(input);
    if (!read.ok) throw new Error(`the scene ${scene} is refused`);
    for (const [showing, lay] of lays) {
      const times: number[] = [];
      let laid: number | null = null;
      for (let run = 0; run < runs; run++) {
        const start = performance.now();
        laid = lay(read.scene);
        times.push(performance.now() - start);
      }
      if (laid === null) continue;
      times.sort((a, b) => a - b);
      const ms = times[Math.floor(times.length / 2)] as number;
      timings.push({ name: scene, showing, laid, ms });
    }
  }
  return timings;
}

/**
 * The table's rows of the showings: a scene, the showing, what it lays, and its time in each
 * column, rounded to tenths of a ms.
 */
export function showingsTable(
  columns: readonly string[],
  measured: readonly (readonly ShowingTiming[])[],
): string {
  const head = ["Scene", "Showing", "Laid", ...columns.map((column) => `${column}, ms`)];
  const rows = [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`];
  (measured[0] ?? []).forEach((first, index) => {
    const times = measured.map((timings) => (timings[index]?.ms ?? Number.NaN).toFixed(1));
    rows.push(`| ${first.name} | ${first.showing} | ${first.laid} | ${times.join(" | ")} |`);
  });
  return rows.join("\n");
}

/** The folder of a kind's build: a file URL in Node, the origin's path in a page. */
export const builtNode = (kind: Showing): string =>
  pathToFileURL(join(root, "lib", "kinds", kind, "/")).href;
export const builtPage = (kind: Showing): string => `/lib/kinds/${kind}/`;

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
        : first.states === "tries"
          ? "past the tries of its reading"
          : `past the limit of ${first.states}`;
    const work = first.work === undefined ? "—" : first.work.toLocaleString("en-US");
    const times = measured.map((timings) => (timings[index]?.ms ?? Number.NaN).toFixed(1));
    rows.push(`| ${first.name} | ${states} | ${work} | ${times.join(" | ")} |`);
  });
  return rows.join("\n");
}

/** The kind a command line names, cells where it names none; another name throws. */
export function kindNamed(value: string | undefined): Measurable {
  const kind = value ?? "cells";
  if (!(kinds as readonly string[]).includes(kind)) {
    throw new RangeError(`the kind is one of ${kinds.join(", ")}: ${kind}`);
  }
  return kind as Measurable;
}

/** A browser a measurement runs in: its engine, and how many times slower its processor runs. */
export interface Column {
  readonly label: string;
  readonly engine: "chromium" | "firefox" | "webkit";
  readonly slowdown: number;
}

/** The columns of a measurement after Node's: the three engines, then the stand-in for a phone. */
export const COLUMNS: readonly Column[] = [
  { label: "Chromium", engine: "chromium", slowdown: 1 },
  { label: "Firefox", engine: "firefox", slowdown: 1 },
  { label: "WebKit", engine: "webkit", slowdown: 1 },
  { label: `Chromium, ${SLOWDOWN}× slower`, engine: "chromium", slowdown: SLOWDOWN },
];

/** What an origin answers for a path. */
export type Answers = (path: string) => ReturnType<typeof respond>;

/**
 * What run gives in each column's browser, on the page at ORIGIN's root, every path of ORIGIN
 * answered by answers and every other request refused, labelled with the column and the browser's
 * version. run is sent into the page as its text, so it reads nothing from outside its own body but
 * its argument.
 */
export async function inEngines<A, R>(
  columns: readonly Column[],
  answers: Answers,
  run: (arg: A) => Promise<R>,
  arg: A,
): Promise<{ readonly label: string; readonly result: R }[]> {
  const playwright = await import("playwright");
  const results: { label: string; result: R }[] = [];
  for (const { label, engine, slowdown } of columns) {
    const browser = await playwright[engine].launch();
    try {
      const context = await browser.newContext();
      await routeOrigins(context, (origin, path) => {
        if (origin !== ORIGIN) return undefined;
        const { status, contentType, body } = answers(path);
        return { status, headers: { "content-type": contentType }, body };
      });
      const tab = await context.newPage();
      await tab.goto(`${ORIGIN}/`);
      if (slowdown !== 1) {
        const session = await context.newCDPSession(tab);
        await session.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
      }
      const result = (await tab.evaluate(run as (arg: unknown) => Promise<unknown>, arg)) as R;
      results.push({ label: `${label} ${browser.version()}`, result });
    } finally {
      await browser.close();
    }
  }
  return results;
}

async function main(runs: number, kind: Measurable): Promise<void> {
  const measured = scenes(kind);
  const arg = { measured, runs, kind };
  const node = await measure(arg);
  const engines = await inEngines(COLUMNS, (path) => respond(path), measure, arg);
  const columns = [`Node ${process.version}`, ...engines.map(({ label }) => label)];
  const results = [node, ...engines.map(({ result }) => result)];
  console.log(`${cpus()[0]?.model ?? "an unknown processor"}, the median of ${runs} runs\n`);
  console.log(table(columns, results));
  if ((showingKinds as readonly string[]).includes(kind)) {
    const shown = kind as Showing;
    const node = await measureShowings({ measured, runs, from: builtNode(shown), kind: shown });
    const pages = { measured, runs, from: builtPage(shown), kind: shown };
    const engines = await inEngines(COLUMNS, (path) => respond(path), measureShowings, pages);
    console.log(`\n${showingsTable(columns, [node, ...engines.map(({ result }) => result)])}`);
  }
}

if (import.meta.main) {
  const runs = Number(process.argv[2] ?? "5");
  if (!Number.isSafeInteger(runs) || runs < 1) {
    throw new RangeError(`the runs are a whole number from 1: ${process.argv[2]}`);
  }
  await main(runs, kindNamed(process.argv[3]));
}
