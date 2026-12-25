// The fourth year's lesson of two sticks moved at once on its scene vectors, by the lesson's brief:
// which symbol of each sum gives a stick away and which takes one, as its steps ask; which sums of
// each row are true, and which lie two sticks away, no more and none from nowhere, counted place by
// place with no search of the kind's; the state its last step expects, met by the scene's goal in
// any order of the two sticks, and every other it answers in words of its own; the sums the fork's
// options lay; and, on a phone too, each part a step taps or hints a finger's target that stands
// where it stood while the row is hidden, and the tasks' eight symbols large enough to read.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import {
  type Digits,
  given,
  type Layout,
  readsAs,
  sumHolds,
  textAt,
} from "../../kinds/dots/digits.ts";
import { dots } from "../../kinds/dots/index.ts";
import { type Scene, symbolsAt } from "../../kinds/dots/kind.ts";
import { layout, panelParts, TARGET } from "./layout.ts";
import { jsonOf, PANEL, sceneOf, textNamed, textVectors, WIDTHS } from "./vectors.fixture.ts";

const lesson = (name: string): Scene => textNamed(`matchsticks-${name}`);
const digitsOf = (scene: Scene): Digits => scene.digits as Digits;
const tasks = [
  "puppet-race-points",
  "toy-crane-at-work",
  "card-under-flowerpot",
  "puzzle-in-uncles-letter",
];

/** The sticks of a sum laid across the text, as the lesson's scenes read theirs. */
const laidAs = (text: string): Layout =>
  given(digitsOf(sceneOf({ text, operations: { move: { across: true } } })));

/** How many places of a layout hold a stick where another holds none. */
const more = (a: Layout, b: Layout): number =>
  a.reduce((n, held, i) => n + held.filter((place) => !b[i]?.includes(place)).length, 0);

describe("what each symbol can become", () => {
  /** What each symbol of a sum but its equals reads as with one stick more, or one less. */
  const reads = (name: string, change: "more" | "less"): Record<string, string[]> => {
    const digits = digitsOf(lesson(name));
    return Object.fromEntries(
      digits.symbols.flatMap((symbol, i) => {
        if (symbol.char === "=") return [];
        const held = given(digits)[i] ?? [];
        const layouts =
          change === "more"
            ? symbol.places.filter((place) => !held.includes(place)).map((one) => [...held, one])
            : held.map((one) => held.filter((place) => place !== one));
        return [[symbol.id, layouts.flatMap((all) => readsAs(symbol, all) ?? []).sort()]];
      }),
    );
  };

  test("a stick less leaves a sign of the plus alone, in the Key, the Fork and the Box", () => {
    expect(reads("4-key", "less")).toEqual({ s1: [], s2: ["-"], s3: [], s5: [] });
    expect(reads("4-fork", "less")).toEqual({ s1: [], s2: ["-"], s3: [], s5: [] });
    expect(reads("4-box", "less")).toEqual({ s1: [], s2: ["-"], s3: [], s5: [] });
  });

  test("a stick more makes a 9 of either 3 of the Key, and nothing of its 4", () => {
    expect(reads("4-key", "more")).toEqual({ s1: ["9"], s2: [], s3: [], s5: ["9"] });
  });
});

describe("the two questions put to each sum of a row", () => {
  // By a sum's ID: whether it is true, and whether two of the sticks moved lay it.
  const both = [true, true];
  const half = [false, true];
  const far = [true, false];
  const riddle = { eight: far, nine: half, seven: both, one: far };
  test.each([
    ["4-riddle", riddle],
    ["4-box", riddle],
    ["4-fork", { six: far, zero: both, five: half }],
    ["puppet-race-points", { a: half, b: both, c: far, d: half, e: far }],
    ["toy-crane-at-work", { a: both, b: far, c: half, d: far, e: half }],
    ["card-under-flowerpot", { a: far, b: both, c: [false, false], d: half, e: far }],
    ["puzzle-in-uncles-letter", { a: half, b: far, c: far, d: both, e: half }],
  ])("are both answered yes by one sum of %s alone, its key", (name, answers) => {
    const scene = lesson(name);
    const start = laidAs(
      digitsOf(scene)
        .symbols.map(({ char }) => char)
        .join(""),
    );
    const counted = scene.sums.map(({ id, sum }): [string, boolean[]] => {
      const to = laidAs(sum);
      return [id, [sumHolds(sum), more(start, to) === 2 && more(to, start) === 2]];
    });
    // The order too: the lesson's and the pool's.
    expect(counted).toEqual(Object.entries(answers));
    const { key } = proofJson(prove(dots, jsonOf(`matchsticks-${name}`) as Json, "0")) as {
      key: Json;
    };
    const right = counted.find(([, answered]) => answered.every(Boolean));
    expect(key).toEqual([`box-${right?.[0]}`]);
  });
});

describe("the step that moves both sticks", () => {
  const scene = lesson("4-key");
  const vector = textVectors.find(({ file }) => file === "matchsticks-4-key.json");

  test("expects a state its goal takes, and reaches each it answers in words of its own", () => {
    const reached = (vector?.states ?? []).map((state) => {
      const text = symbolsAt(scene, state)
        ?.map((symbol) => symbol.reads ?? "?")
        .join("");
      return `${text} ${state.moves}${dots.meets(scene, state) ? " met" : ""}`;
    });
    for (const one of [
      "9-4=5 2 met",
      "9-4=3 1",
      "3+4=5 1",
      "9-4=2 2",
      "3-4=9 1",
      "9-4=5 3 met",
      "9-4=5 4 met",
    ]) {
      expect(reached).toContain(one);
    }
  });

  test("comes to one and the same state in two moves, whichever stick goes first or where", () => {
    const right = (vector?.states ?? []).filter(
      (state) => state.moves === 2 && dots.meets(scene, state),
    );
    expect(right).toHaveLength(3);
    for (const state of right) expect(state).toEqual(right[0]);
  });
});

test("the fork's options lay the sums they say, the first by one stick from nowhere", () => {
  const scene = lesson("4-fork");
  const vector = textVectors.find(({ file }) => file === "matchsticks-4-fork.json");
  const laid = (vector?.states ?? []).flatMap(({ supposed, chosen }) => {
    if (!supposed || !("sticks" in supposed) || chosen === null) return [];
    const digits = digitsOf(scene);
    const sticks = given(digits).map((held, i) => {
      const at = (part: string | undefined) => part?.split(":") ?? [];
      const id = digits.symbols[i]?.id;
      const gone = supposed.sticks.map((stick) => at("from" in stick ? stick.from : undefined));
      const come = supposed.sticks.map(({ to }) => at(to));
      const here = (all: string[][]) =>
        all.flatMap(([s, place]) => (s === id && place ? place : []));
      return [...held.filter((place) => !here(gone).includes(place)), ...here(come)];
    });
    const from = supposed.sticks.filter((stick) => "from" in stick).length;
    return [[chosen, textAt(digits, sticks), from]];
  });
  expect(laid).toEqual([
    ["six", "3+3=6", 1],
    ["zero", "3-3=0", 2],
    ["five", "3+3=5", 2],
  ]);
});

describe("the panel", () => {
  const boxes = (name: string, width: number, hidden: readonly string[] = []) =>
    new Map(
      panelParts(layout(lesson(name), width, hidden), "en").map((part) => [part.id, part.box]),
    );
  const symbols = ["s1", "s2", "s3", "s4", "s5"];

  test.each([
    ["4-riddle", ["box-eight", "box-nine", "box-seven", "box-one"]],
    ["4-key", []],
    ["4-fork", ["box-six", "box-zero", "box-five"]],
    ["4-box", ["box-eight", "box-nine", "box-seven", "box-one"]],
  ])("of %s lays each symbol and sum a finger's target", (name, sums) => {
    for (const width of WIDTHS) {
      const laid = boxes(name, width);
      for (const id of [...symbols, ...sums]) {
        const box = laid.get(id);
        expect(
          Math.min(box?.width ?? 0, box?.height ?? 0),
          `${id} ${width}`,
        ).toBeGreaterThanOrEqual(TARGET);
      }
    }
  });

  test("keeps every part where it stood as a step hides the row", () => {
    for (const name of ["4-fork", "4-box"]) {
      for (const width of WIDTHS) {
        const all = boxes(name, width);
        const hidden = boxes(name, width, ["box"]);
        expect([...hidden.keys()]).toEqual([...all.keys()].filter((id) => !/^box/.test(id)));
        for (const [id, box] of hidden) expect(box, `${name} ${id} ${width}`).toEqual(all.get(id));
      }
    }
  });

  test("lays the eight symbols of each task 40 px high at the least, on a phone too", () => {
    for (const name of tasks) {
      const on = lesson(name);
      expect([on.sums.length, on.plays.size], name).toEqual([5, 0]);
      const { text } = layout(on, PANEL);
      expect(text?.symbols, name).toHaveLength(8);
      expect(2 * (text?.step ?? 0), name).toBeGreaterThanOrEqual(40);
    }
  });
});
