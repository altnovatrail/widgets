// The showings of the rule of a row, worked out in Node: the copies of the part a row repeats, the
// goal of patterns a showing answers, the answer at a state, and where each lies on the stage.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import type { PatternOptions } from "../../kinds/line/pattern.ts";
import { cellCentre } from "./box.ts";
import { beside, layout, loop, roundedBox } from "./layout.ts";
import { picture } from "./picture.ts";
import {
  ANSWER_OUT,
  answerOf,
  COPY_OUT,
  copiesOf,
  laysAnswer,
  ruleGoal,
  ruleLaid,
} from "./rule.ts";
import { pathOff } from "./showing.ts";

const scene = (input: unknown): Scene => {
  const read = line.read({ operations: {}, ...(input as object) });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const vector = (name: string): Scene =>
  scene(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );
const goalOf = (s: Scene) => ruleGoal(s) as PatternOptions;
const start: State = { posts: [], filled: {}, chosen: null };

describe("the copies of a row's part", () => {
  test("lie along the row from where its first whole copy starts, back and forward, whole", () => {
    expect(copiesOf(vector("patterns-key-notebook").line)).toEqual([
      [1, 3],
      [4, 6],
      [7, 9],
      [10, 12],
    ]);
    // The copy on places 1 and 2 holds the "?", a copy all the same; place 7 starts one that would
    // pass the row's end.
    const shifted = scene({
      line: {
        places: 7,
        first: 1,
        things: { a: { bead: "red" }, b: { bead: "blue" } },
        holds: ["?", "a", "b", "a", "b", "a", "b"],
      },
    });
    expect(copiesOf(shifted.line)).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
  });

  test("lie round a ring whole, and are none where no part repeats", () => {
    // The part is read from place 4, past the "?" on place 1, but its copies lie from place 1.
    expect(copiesOf(vector("patterns-bracelet-top-bead").line)).toEqual([
      [1, 3],
      [4, 6],
      [7, 9],
      [10, 12],
    ]);
    expect(copiesOf(vector("patterns-cards-up-by-two").line)).toBeNull();
    expect(copiesOf(vector("patterns-fork").line)).toBeNull();
  });

  test("follow the rule the goal read, the turns its statement tells, whole once or never", () => {
    const pia = vector("alternation-moons-stars-gaps");
    expect(copiesOf(pia.line)).toBeNull();
    const halves = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    expect(copiesOf(pia.line, goalOf(pia).pattern)).toEqual(halves);
    // No copy whole: the copies lie from the line's first place.
    const none = scene({
      line: {
        places: 4,
        first: 1,
        things: {
          moon: { shape: "moon", color: "blue" },
          star: { shape: "star", color: "yellow" },
        },
        holds: ["moon", null, null, "star"],
      },
      operations: {},
      goal: { pattern: { count: "moon", turns: true } },
    });
    expect(copiesOf(none.line, goalOf(none).pattern)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });
});

describe("the goal a showing of the answer answers", () => {
  test("is the scene's goal of patterns, or why there is none", () => {
    expect(goalOf(vector("patterns-key"))).toMatchObject({ ask: "thing", thing: "blue" });
    expect(ruleGoal(vector("patterns-fork"))).toBe("no-goal");
    expect(ruleGoal(vector("gaps-12-d1-1"))).toBe("no-rule");
  });
});

describe("the answer", () => {
  test("puts the thing asked on its place and frames it in the box", () => {
    const key = vector("patterns-key");
    expect(answerOf(key.line, goalOf(key), start)).toEqual({
      places: [{ place: 9, thing: { bead: "blue" }, right: false }],
      box: ["blue"],
      counted: [],
    });
    const riddle = vector("patterns-riddle");
    // The thing chosen answers the "?", as the goal is met; another does not.
    expect(answerOf(riddle.line, goalOf(riddle), { ...start, chosen: "yellow" })).toMatchObject({
      places: [{ place: 8, thing: { bead: "yellow" }, right: true }],
      box: ["yellow"],
    });
    expect(answerOf(riddle.line, goalOf(riddle), { ...start, chosen: "red" }).places).toEqual([
      { place: 8, thing: { bead: "yellow" }, right: false },
    ]);
    // A thing on the "?" speaks for the row, whatever the box has chosen.
    const onRow = (put: string, chosen: string) =>
      answerOf(riddle.line, goalOf(riddle), { ...start, filled: { "8": put }, chosen }).places;
    expect(onRow("blue", "yellow")).toEqual([
      { place: 8, thing: { bead: "yellow" }, right: false },
    ]);
    expect(onRow("yellow", "red")).toEqual([{ place: 8, thing: { bead: "yellow" }, right: true }]);
  });

  test("continues the row on every place to fill, those filled right so", () => {
    const notebook = vector("patterns-key-notebook");
    const filled: State = { posts: [], filled: { "9": "blue", "10": "blue" } };
    expect(answerOf(notebook.line, goalOf(notebook), filled).places).toEqual([
      { place: 9, thing: { bead: "blue", letter: "B" }, right: true },
      { place: 10, thing: { bead: "red", letter: "R" }, right: false },
      { place: 11, thing: { bead: "red", letter: "R" }, right: false },
      { place: 12, thing: { bead: "blue", letter: "B" }, right: false },
    ]);
  });

  test("numbers the things a count counts along the row continued", () => {
    const sam = vector("patterns-sam");
    const answer = answerOf(sam.line, goalOf(sam), start);
    expect(answer.counted).toEqual([3, 6, 9, 12]);
    expect(answer.places.map((p) => p.place)).toEqual([7, 8, 9, 10, 11, 12]);
    expect(answer.box).toEqual([]);
  });

  test("lays a card of the step's number, in its form, and frames the cards of the box that show it", () => {
    const up = vector("patterns-cards-up-by-two");
    expect(answerOf(up.line, goalOf(up), start).places).toEqual([
      { place: 3, thing: { card: 8, dots: false }, right: false },
    ]);
    const cards = scene({
      line: {
        places: 5,
        first: 1,
        things: {
          c1: { card: 1 },
          c3: { card: 3 },
          c5: { card: 5 },
          d5: { card: 5, dots: true },
          c7: { card: 7 },
          c9: { card: 9 },
        },
        holds: ["c1", "c3", "?", "c7", "c9"],
        box: ["c3", "c5", "d5"],
      },
      operations: { fill: {} },
      goal: { pattern: { ask: "number" } },
    });
    const answer = answerOf(cards.line, goalOf(cards), { posts: [], filled: { "3": "c5" } });
    expect(answer.places).toEqual([{ place: 3, thing: { card: 5, dots: false }, right: true }]);
    expect(answer.box).toEqual(["c5", "d5"]);
  });

  test("frames the place of a number among the options, and lays nothing where there are none", () => {
    const stage = (box: string[]) =>
      scene({
        line: {
          places: 3,
          first: 1,
          things: Object.fromEntries([4, 7, 8, 10].map((card) => [`c${card}`, { card }])),
          holds: ["c4", "c7", "c10"],
          ...(box.length > 0 ? { box } : {}),
        },
        operations: box.length > 0 ? { choose: {} } : {},
        goal: { pattern: { stage: 25 } },
      });
    const options = stage(["c7", "c8"]);
    expect(answerOf(options.line, goalOf(options), start)).toEqual({
      places: [],
      box: ["c8"],
      counted: [],
    });
    expect(laysAnswer(options.line, goalOf(options))).toBe(true);
    const bare = vector("patterns-3-staircase-stage");
    expect(laysAnswer(bare.line, goalOf(bare))).toBe(false);
    const row = vector("patterns-key");
    expect(laysAnswer(row.line, goalOf(row))).toBe(true);
  });

  test("lays the next figure where the scene draws it, else a card of its number", () => {
    const drawn = vector("patterns-3-staircase-figure");
    const [figure] = answerOf(drawn.line, goalOf(drawn), start).places;
    expect(figure).toMatchObject({ place: 5, thing: { figure: expect.any(Array) }, right: false });
    const numbered = vector("patterns-3-staircase-thing");
    expect(answerOf(numbered.line, goalOf(numbered), start)).toMatchObject({
      places: [{ place: 5, thing: { card: 15, dots: false } }],
      box: ["c15"],
    });
  });
});

describe("what the showings of the rule lay", () => {
  test("outline each copy along the row, short of the next, and lay the answer framed", () => {
    const key = vector("patterns-key");
    const shown = picture(key, start);
    const l = layout(key.line, 298);
    const copies = copiesOf(key.line) ?? [];
    const laid = ruleLaid(shown, l, copies, answerOf(key.line, goalOf(key), start));
    const across = l.thing / 2 + COPY_OUT;
    const beyond = l.pitch / 2 - 1.5;
    expect(laid.copies).toEqual(copies.map(([a, b]) => loop(l, a - 1, b - 1, across, beyond, 6)));
    const at = l.spots[8]?.at as { x: number; y: number };
    const side = l.thing + 2 * ANSWER_OUT;
    const ground = roundedBox(
      { x: at.x - side / 2, y: at.y - side / 2, width: side, height: side },
      4,
    );
    expect(laid.things).toEqual([{ at, side: l.thing, thing: { bead: "blue" }, ground }]);
    const cell = cellCentre(
      l.box?.cells[1] as { x: number; y: number; width: number; height: number },
    );
    const boxSide = (l.box?.size as number) + 2 * ANSWER_OUT;
    expect(laid.frames).toEqual([
      {
        outline: roundedBox(
          { x: at.x - side / 2, y: at.y - side / 2, width: side, height: side },
          4,
        ),
        right: false,
      },
      {
        outline: roundedBox(
          { x: cell.x - boxSide / 2, y: cell.y - boxSide / 2, width: boxSide, height: boxSide },
          4,
        ),
        right: true,
      },
    ]);
    expect(laid.numbers).toEqual([]);
    // Neighbouring copies stand 3 px apart along the row.
    expect(l.pitch - 2 * beyond).toBeCloseTo(3);
  });

  test("number a count's things where a path's numbers lie, and lay nothing with no showing", () => {
    const sam = vector("patterns-sam");
    const l = layout(sam.line, 640);
    const shown = picture(sam, start);
    const laid = ruleLaid(shown, l, [], answerOf(sam.line, goalOf(sam), start));
    expect(laid.numbers.map((n) => n.text)).toEqual(["1", "2", "3", "4"]);
    expect(laid.numbers[0]?.at).toEqual(beside(l.spots[2] as never, -pathOff(l)));
    expect(laid.things).toHaveLength(6);
    // A number that would overlap one kept, as a path's on the same place, is left out.
    const kept = [{ at: laid.numbers[0]?.at as { x: number; y: number }, text: "1" }];
    const beside3 = ruleLaid(shown, l, [], answerOf(sam.line, goalOf(sam), start), kept);
    expect(beside3.numbers.map((n) => n.text)).toEqual(["2", "3", "4"]);
    expect(ruleLaid(shown, l, [], undefined)).toEqual({
      copies: [],
      things: [],
      frames: [],
      numbers: [],
    });
  });

  test("square each place of a copy round a ring with corners, whose sides turn under a band", () => {
    const square = scene({
      line: {
        places: 8,
        first: 1,
        closed: true,
        sides: [2, 2, 2, 2],
        things: { a: { bead: "red" }, b: { bead: "blue" } },
        holds: ["a", "b", "a", "b", "a", "b", "a", "b"],
      },
    });
    const l = layout(square.line, 298);
    const laid = ruleLaid(
      picture(square, { posts: [] }),
      l,
      copiesOf(square.line) ?? [],
      undefined,
    );
    expect(laid.copies).toHaveLength(8);
  });
});
