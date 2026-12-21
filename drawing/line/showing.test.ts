// What the tutor's showings and a lesson's step lay on the line, worked out in Node: the parts a
// move acts on, the marks in their order, where each lies on the stage, the classes of a counter
// or a jump's button, the posts and the gaps counted, and the bar's words of the solver.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Move, Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import type { Answers, Lesson } from "../../shell/widget.ts";
import { barLines } from "../solver.ts";
import { gapFrame, LABEL_OFF, layout, loop, POST, roundedBox } from "./layout.ts";
import { itemId, itemLabel, picture } from "./picture.ts";
import {
  counts,
  GAP_COUNT,
  lineMarks,
  moveParts,
  partClasses,
  pathOff,
  ringOf,
  runsOf,
  stageMarks,
} from "./showing.ts";
import { text } from "./text.ts";

const scene = (input: unknown): Scene => {
  const read = line.read({ operations: {}, ...(input as object) });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

// Five places from 1 on a row 432 wide lie 92 apart from x 32, all at y 80, their posts up.
const all = scene({
  line: { places: 5, first: 1 },
  operations: { post: {}, cut: {}, jump: { from: 1, step: 2, back: true } },
});
const state: State = { posts: [1, 3, 4], cuts: [], at: 1 };
const shown = picture(all, state);
const l = layout(all.line, 432);
const x = (place: number) => 32 + 92 * (place - 1);

const answers = (more: Partial<Answers<State, Move>>): Answers<State, Move> => ({
  asks: "fewest",
  distance: 2,
  nearest: 2,
  next: [],
  best: [],
  layers: [[{ state, distance: 2 }]],
  ...more,
});

describe("the parts a move acts on", () => {
  test("are a post's or a cut's place, and a jump's landing place and its button", () => {
    expect(moveParts(shown, { move: { post: { at: 2 } }, state })).toEqual(["2"]);
    expect(moveParts(shown, { move: { cut: { at: 4 } }, state })).toEqual(["4"]);
    expect(moveParts(shown, { move: { post: { at: 9 } }, state })).toEqual([]);
    expect(moveParts(shown, { move: { jump: "forward" }, state: { ...state, at: 3 } })).toEqual([
      "3",
      "forward",
    ]);
    // A state that holds no place of the line marks the button alone.
    expect(moveParts(shown, { move: { jump: "back" }, state: { posts: [] } })).toEqual(["back"]);
    expect(moveParts(shown, { move: { jump: "up" }, state })).toEqual([]);
  });

  test("are a fill's place and its thing of the box, and a choice's thing", () => {
    const beads = picture(
      scene({
        line: { places: 3, first: 1, things: { red: { bead: "red" } }, box: ["red"] },
        operations: { fill: {}, choose: {} },
      }),
      { posts: [], filled: {}, chosen: null },
    );
    const at = { posts: [] };
    expect(moveParts(beads, { move: { fill: { at: 2, thing: "red" } }, state: at })).toEqual([
      "2",
      "box-red",
    ]);
    expect(moveParts(beads, { move: { fill: { at: 9, thing: "blue" } }, state: at })).toEqual([]);
    expect(moveParts(beads, { move: { choose: "red" }, state: at })).toEqual(["box-red"]);
    expect(moveParts(beads, { move: { choose: "blue" }, state: at })).toEqual([]);
  });

  test("are a change's places, from the queue laid or from the state the move is played from", () => {
    // Ama, Bo and Cy behind the bus, place 4 empty, Dee and Eve in the row of options.
    const queue = scene({
      line: {
        places: 5,
        things: {
          bus: { picture: "bus" },
          ama: { picture: "girl", name: "Ama" },
          bo: { picture: "boy", name: "Bo" },
          cy: { picture: "boy", name: "Cy" },
          dee: { picture: "girl", name: "Dee" },
        },
        holds: ["bus", "ama", "bo", "cy", null],
        box: ["dee"],
      },
      operations: { change: {} },
    });
    const start = line.start(queue);
    const laid = picture(queue, start);
    const queued = (names: readonly string[]): State => ({ ...start, queue: [...names] });
    const parts = (change: Record<string, string>, from?: State) =>
      moveParts(laid, { move: { change }, state: start }, from);
    // A pass: the name's place and the one just in front; a leaving, the name's place.
    expect(parts({ passes: "cy" })).toEqual(["3", "2"]);
    expect(parts({ leaves: "bo" })).toEqual(["2"]);
    // A joining: the first empty place behind the queue and the name's thing of the box.
    expect(parts({ joins: "dee" })).toEqual(["4", "box-dee"]);
    // A later move of a path, from the state the one before it leads to: Bo gone, Cy second.
    const bo = queued(["ama", "cy"]);
    expect(parts({ leaves: "cy" }, bo)).toEqual(["2"]);
    expect(parts({ joins: "dee" }, bo)).toEqual(["3", "box-dee"]);
    // What no change of the queue makes marks nothing: the first passing, a name out of it, a
    // joining with no room.
    expect(parts({ passes: "ama" })).toEqual([]);
    expect(parts({ leaves: "dee" })).toEqual([]);
    expect(parts({ joins: "dee" }, queued(["ama", "bo", "cy", "dee"]))).toEqual([]);
    expect(moveParts(shown, { move: { change: { passes: "cy" } }, state })).toEqual([]);
  });

  test("of a best path's later move are read from the state the move before it leads to", () => {
    const queue = scene({
      line: {
        places: 4,
        things: {
          flag: { picture: "flag" },
          ama: { picture: "girl", name: "Ama" },
          bo: { picture: "boy", name: "Bo" },
          cy: { picture: "boy", name: "Cy" },
        },
        holds: ["flag", "ama", "bo", "cy"],
      },
      operations: { change: {} },
    });
    const start = line.start(queue);
    const passed = { ...start, queue: ["ama", "cy", "bo"] };
    const tutor = {
      answers: answers({
        best: [
          { move: { change: { passes: "cy" } }, state: passed },
          { move: { change: { passes: "cy" } }, state: { ...start, queue: ["cy", "ama", "bo"] } },
        ],
      }),
      shows: new Set(["best_path"] as const),
    };
    expect(lineMarks(picture(queue, start), undefined, tutor, [], undefined)).toEqual([
      { id: "3", kind: "path", label: "1" },
      { id: "2", kind: "path", label: "1 2" },
      { id: "1", kind: "path", label: "2" },
    ]);
  });
});

describe("the marks", () => {
  test("come in order: the lesson's, its hint, the solver's, the highlights, the keys' place", () => {
    const lesson = {
      parts: ["posts"],
      solver: {
        ...answers({ best: [{ move: { post: { at: 2 } }, state }] }),
        shows: ["best_path"],
      },
    } as unknown as Lesson<State, Move>;
    const tutor = {
      answers: answers({
        next: [
          { move: { post: { at: 2 } }, state, distance: 1, outcome: "closer" },
          { move: { cut: { at: 2 } }, state, distance: 3, outcome: "farther" },
          { move: { jump: "forward" }, state: { ...state, at: 3 }, distance: 2, outcome: "same" },
        ],
        best: [
          { move: { post: { at: 2 } }, state },
          { move: { post: { at: 5 } }, state },
        ],
      }),
      shows: new Set(["outcomes", "best_path"] as const),
    };
    expect(lineMarks(shown, lesson, tutor, ["3-4"], "5")).toEqual([
      { id: "posts", kind: "lesson" },
      { id: "2", kind: "hint" },
      { id: "2", kind: "outcome closer" },
      { id: "3", kind: "outcome same" },
      { id: "forward", kind: "outcome same" },
      { id: "2", kind: "path", label: "1" },
      { id: "5", kind: "path", label: "2" },
      { id: "3-4", kind: "highlight" },
      { id: "5", kind: "cursor" },
    ]);
    expect(lineMarks(shown, undefined, undefined, [], undefined)).toEqual([]);
  });

  test("lie on the stage: rings on places, nested by kind, a path's number, bands along gaps", () => {
    const laid = stageMarks(shown, l, [
      { id: "2", kind: "highlight" },
      { id: "2", kind: "outcome closer" },
      { id: "5", kind: "path", label: "1 3" },
      { id: "4", kind: "cursor" },
      { id: "3", kind: "lesson" },
      { id: "3-4", kind: "highlight" },
      { id: "1-4", kind: "highlight" },
      { id: "posts", kind: "highlight" },
      { id: "forward", kind: "path" },
      { id: "9", kind: "highlight" },
    ]);
    expect(laid).toEqual([
      { kind: "highlight", ring: { at: { x: x(2), y: 80 }, r: 17 } },
      { kind: "outcome closer", ring: { at: { x: x(2), y: 80 }, r: 8 } },
      {
        kind: "path",
        ring: { at: { x: x(5), y: 80 }, r: 11 },
        label: { at: { x: x(5), y: 80 + pathOff(l) }, text: "1 3" },
      },
      { kind: "cursor", ring: { at: { x: x(4), y: 80 }, r: 20 } },
      { kind: "lesson", ring: { at: { x: x(3), y: 80 }, r: 14 } },
      { kind: "highlight", band: `M ${x(3)} 80 L ${x(4)} 80` },
    ]);
    // A path's number lies beyond the place's own.
    expect(pathOff(l)).toBeGreaterThan(l.numberOff);
    expect(l.numberOff).toBe(LABEL_OFF);
  });

  test("give each kind on a place a ring of its own size, the hint a dot within them all", () => {
    const kinds = ["cursor", "highlight", "lesson", "path", "outcome farther", "hint"];
    const laid = stageMarks(
      shown,
      l,
      kinds.map((kind) => ({ id: "2", kind })),
    );
    const radii = laid.map((mark) => ("ring" in mark ? mark.ring.r : 0));
    expect(new Set(radii).size).toBe(kinds.length);
    expect(radii).toEqual([...radii].sort((a, b) => b - a));
  });

  test("leave out a path's number that would overlap one laid before it", () => {
    const dense = scene({ line: { places: 101, first: 0 }, operations: { post: {} } });
    const l101 = layout(dense.line, 640);
    const laid = stageMarks(
      picture(dense, { posts: [] }),
      l101,
      [0, 1, 2, 3, 50].map((place, i) => ({
        id: String(place),
        kind: "path",
        label: String(i + 1),
      })),
    );
    expect(laid).toHaveLength(5);
    const numbered = laid.flatMap((mark) =>
      "ring" in mark && mark.label !== undefined ? [mark.label.text] : [],
    );
    expect(numbered[0]).toBe("1");
    expect(numbered).toContain("5");
    expect(numbered.length).toBeLessThan(5);
  });

  test("give a counter or a jump's button its classes", () => {
    const marks = [
      { id: "forward", kind: "highlight" },
      { id: "forward", kind: "outcome closer" },
      { id: "back", kind: "path", label: "1" },
      { id: "posts", kind: "lesson" },
      { id: "gaps", kind: "cursor" },
    ];
    expect(partClasses("forward", marks)).toBe("marked outcome closer");
    expect(partClasses("back", marks)).toBe("path");
    expect(partClasses("posts", marks)).toBe("marked");
    expect(partClasses("gaps", marks)).toBe("");
  });

  test("grow their rings round a large thing, on a place and in the row of options, the keys' cursor there too", () => {
    expect(ringOf("highlight", 0)).toBe(17);
    expect(ringOf("cursor", 46)).toBe(20 + 15);
    expect(ringOf("outcome closer", 22)).toBe(8 + 3);
    const beads = scene({
      line: {
        places: 3,
        first: 1,
        things: { red: { bead: "red" }, blue: { bead: "blue" } },
        holds: ["red", null, "blue"],
        box: ["red", "blue"],
      },
      operations: { fill: {} },
    });
    const shownBeads = picture(beads, { posts: [], filled: {} });
    const laid = layout(beads.line, 640);
    const cell = laid.box?.cells[1] as { x: number; y: number; width: number; height: number };
    const rings = stageMarks(shownBeads, laid, [
      { id: "2", kind: "highlight" },
      { id: "box-blue", kind: "cursor" },
      { id: "box-green", kind: "cursor" },
    ]);
    expect(rings).toEqual([
      { kind: "highlight", ring: { at: laid.spots[1]?.at, r: ringOf("highlight", laid.thing) } },
      {
        kind: "cursor",
        ring: {
          at: { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 },
          r: ringOf("cursor", laid.box?.size as number),
        },
      },
    ]);
    expect(itemId(shownBeads, 4)).toBe("box-blue");
    expect(itemId(shownBeads, 1)).toBe("2");
    expect(itemLabel(shownBeads, 4, "ru")).toBe("Варианты: синяя");
    expect(itemLabel(shownBeads, 1, "en")).toBe("Place 2: empty");
  });

  test('frame the option "It cannot be told" round its cell, each kind as far out as its ring', () => {
    const queue = scene({
      line: {
        places: 2,
        things: { ann: { picture: "girl", name: "Ann" }, untold: { words: "It cannot be told" } },
        holds: ["?", "ann"],
        box: ["ann", "untold"],
      },
      operations: { choose: {} },
    });
    const shown = picture(queue, { posts: [], chosen: null });
    const l = layout(queue.line, 298);
    const box = l.box as NonNullable<typeof l.box>;
    const cell = box.cells[1] as { x: number; y: number; width: number; height: number };
    const framed = stageMarks(shown, l, [
      { id: "box-untold", kind: "cursor" },
      { id: "box-untold", kind: "highlight" },
    ]);
    const out = (kind: string) => ringOf(kind, box.size) - box.size / 2 - 4;
    expect(framed).toEqual(
      ["cursor", "highlight"].map((kind) => ({
        kind,
        frame: roundedBox(
          {
            x: cell.x - out(kind),
            y: cell.y - out(kind),
            width: cell.width + 2 * out(kind),
            height: cell.height + 2 * out(kind),
          },
          8,
        ),
      })),
    );
    expect(out("cursor")).not.toBe(out("highlight"));
  });
});

describe("a group of places, a gap between places and the row of options", () => {
  const beads = scene({
    line: {
      places: 12,
      first: 1,
      things: { red: { bead: "red" }, blue: { bead: "blue" } },
      holds: ["red", "red", "blue", "red", "red", "blue", "red", "red", null, null, null, null],
      box: ["red", "blue"],
    },
    operations: { fill: {} },
  });
  const shownBeads = picture(beads, { posts: [], filled: {} });
  const lb = layout(beads.line, 298);

  test("find the runs of neighbouring places, round a ring past its last", () => {
    expect(runsOf([8, 9, 10, 11, 0, 3], 12, false)).toEqual([[8, 11]]);
    expect(runsOf([8, 9, 10, 11, 0, 3], 12, true)).toEqual([[8, 0]]);
    expect(runsOf([2, 1, 5], 8, true)).toEqual([[1, 2]]);
    expect(runsOf([0, 1, 2, 3], 4, true)).toEqual([[0, 3]]);
    expect(runsOf([4], 8, false)).toEqual([]);
  });

  test("leave a line with no things its rings on neighbouring places", () => {
    const fence = stageMarks(shown, l, [
      { id: "3", kind: "highlight" },
      { id: "4", kind: "highlight" },
    ]);
    expect(fence.every((mark) => "ring" in mark)).toBe(true);
    expect(fence).toHaveLength(2);
  });

  test("outline a run of places once, by its kind, a place alone still ringed", () => {
    const highlight = ["9", "10", "11", "12"].map((id) => ({ id, kind: "highlight" }));
    const across = ringOf("highlight", lb.thing);
    expect(
      stageMarks(shownBeads, lb, [
        ...highlight,
        { id: "1", kind: "highlight" },
        { id: "9", kind: "lesson" },
        { id: "10", kind: "lesson" },
      ]),
    ).toEqual([
      { kind: "highlight", outline: loop(lb, 8, 11, across, across, across) },
      { kind: "highlight", ring: { at: lb.spots[0]?.at, r: across } },
      { kind: "lesson", outline: expect.stringMatching(/^M /) },
    ]);
  });

  test("frame a gap between places, and outline the row of options", () => {
    const box = lb.box?.box as { x: number; y: number; width: number; height: number };
    expect(
      stageMarks(shownBeads, lb, [
        { id: "3-4", kind: "highlight" },
        { id: "box", kind: "highlight" },
        { id: "12-1", kind: "highlight" },
      ]),
    ).toEqual([
      { kind: "highlight", outline: gapFrame(lb, 2).outline },
      {
        kind: "highlight",
        outline: roundedBox(
          { x: box.x - 3, y: box.y - 3, width: box.width + 6, height: box.height + 6 },
          6,
        ),
      },
    ]);
  });

  test("outline a run round a ring by an arc, the whole ring by two circles", () => {
    const ring = scene({
      line: { places: 8, first: 1, closed: true, things: { red: { bead: "red" } } },
    });
    const lr = layout(ring.line, 298);
    const shownRing = picture(ring, { posts: [] });
    const all = Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1), kind: "highlight" }));
    const [whole] = stageMarks(shownRing, lr, all);
    expect(whole).toMatchObject({ outline: expect.stringMatching(/Z M .* Z$/) });
    const [part] = stageMarks(shownRing, lr, all.slice(6).concat(all.slice(0, 1)));
    expect(part).toEqual({
      kind: "highlight",
      outline: loop(lr, 6, 0, ringOf("highlight", lr.thing), ringOf("highlight", lr.thing), 0),
    });
    // A ring with corners turns under a run: its places are ringed one by one.
    const square = scene({
      line: {
        places: 8,
        first: 1,
        closed: true,
        sides: [2, 2, 2, 2],
        things: { red: { bead: "red" } },
      },
    });
    const ls = layout(square.line, 298);
    const rings = stageMarks(picture(square, { posts: [] }), ls, all.slice(0, 2));
    expect(rings.every((mark) => "ring" in mark)).toBe(true);
    expect(loop(ls, 0, 1, 10, 10, 10)).toBeUndefined();
  });
});

describe("the count", () => {
  test("numbers the posts beyond their tops, and the gaps out from their rails' middles", () => {
    expect(counts(shown, l, new Set())).toEqual([]);
    expect(counts(shown, l, new Set(["posts", "gaps"] as const))).toEqual([
      { what: "posts", text: "1", at: { x: x(1), y: 80 - POST - 10 } },
      { what: "posts", text: "2", at: { x: x(3), y: 80 - POST - 10 } },
      { what: "posts", text: "3", at: { x: x(4), y: 80 - POST - 10 } },
      { what: "gaps", text: "1", at: { x: x(2), y: 80 - GAP_COUNT } },
      { what: "gaps", text: "2", at: { x: (x(3) + x(4)) / 2, y: 80 - GAP_COUNT } },
    ]);
  });

  test("leaves out a number that would overlap one written before it, on a dense line", () => {
    const dense = scene({ line: { places: 101, first: 0 }, operations: { post: {} } });
    const posts = Array.from({ length: 101 }, (_, i) => i);
    const counted = counts(
      picture(dense, { posts }),
      layout(dense.line, 640),
      new Set(["posts", "gaps"] as const),
    );
    const of = (what: string) => counted.filter((c) => c.what === what).map((c) => Number(c.text));
    for (const numbers of [of("posts"), of("gaps")]) {
      expect(numbers[0]).toBe(1);
      expect(numbers.length).toBeGreaterThan(5);
      expect(numbers.length).toBeLessThan(50);
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    }
  });

  test("stands a gap's number square out from a side of a ring with corners", () => {
    const square = scene({
      line: { places: 8, closed: true, sides: [2, 2, 2, 2] },
      operations: { post: {} },
    });
    const sq = layout(square.line, 640);
    const [top] = counts(picture(square, { posts: [0, 1] }), sq, new Set(["gaps"] as const));
    const first = sq.spots[0]?.at as { x: number; y: number };
    const second = sq.spots[1]?.at as { x: number; y: number };
    expect(top?.at.x).toBeCloseTo((first.x + second.x) / 2, 6);
    expect(top?.at.y).toBeCloseTo(first.y - GAP_COUNT, 6);
  });

  test("goes round a ring, the gap past the last post last, a lone post's across the ring", () => {
    const ring = scene({ line: { places: 4, closed: true }, operations: { post: {} } });
    const round = layout(ring.line, 640);
    const two = counts(picture(ring, { posts: [0, 1] }), round, new Set(["gaps"] as const));
    expect(two.map((c) => c.text)).toEqual(["1", "2"]);
    // The second gap, from 1 round past 3 to 0, is the long way: its middle lies below.
    expect(two[1]?.at.y).toBeGreaterThan(round.centre.y);
    const lone = counts(picture(ring, { posts: [0] }), round, new Set(["gaps"] as const));
    expect(lone).toHaveLength(1);
    expect(lone[0]?.at.x).toBeCloseTo(round.centre.x, 6);
    expect(lone[0]?.at.y).toBeCloseTo(round.centre.y + round.radius + GAP_COUNT, 6);
  });
});

describe("the bar's words of the solver", () => {
  test("say the distance and the graph in the line's words, in both languages", () => {
    const tutor = { answers: answers({}), shows: new Set(["distance", "graph"] as const) };
    expect(barLines(text("en"), undefined, tutor, () => 0)).toEqual([
      "Moves left to the goal: 2",
      "States by moves from the start: [1]",
    ]);
    expect(barLines(text("ru"), undefined, tutor, () => -1)).toEqual([
      "Осталось ходов до цели: 2",
      "Состояния по числу ходов от начала: 1",
    ]);
    const words = (lang: "en" | "ru", more: Partial<Answers<State, Move>>) =>
      barLines(
        text(lang),
        undefined,
        { answers: answers(more), shows: new Set(["distance"] as const) },
        () => -1,
      );
    expect(words("en", { distance: 0 })).toEqual(["The goal is met."]);
    expect(words("en", { distance: null, nearest: null })).toEqual([
      "The goal cannot be met from here.",
    ]);
    expect(words("en", { asks: "max", distance: 3 })).toEqual(["Moves left to the best: 3"]);
    expect(words("en", { asks: "max", distance: 0 })).toEqual(["The best is reached."]);
    expect(words("en", { asks: "min", distance: null, nearest: 0 })).toEqual([
      "The goal is met, but its best is out of reach now.",
    ]);
    expect(words("en", { asks: "min", distance: null, nearest: 2 })).toEqual([
      "The goal can still be met, but not at its best.",
    ]);
    expect(words("en", { asks: "count", distance: 1 })).toEqual([
      "Moves left to a state counted: 1",
    ]);
    expect(words("en", { asks: "count", distance: 0 })).toEqual(["This state is counted."]);
    expect(words("en", { asks: "count", distance: null })).toEqual([
      "No state counted is left to reach.",
    ]);
    expect(words("ru", { distance: 0 })).toEqual(["Цель выполнена."]);
    expect(words("ru", { distance: null, nearest: null })).toEqual(["Отсюда цель не выполнить."]);
    expect(words("ru", { asks: "max", distance: 3 })).toEqual(["Осталось ходов до лучшего: 3"]);
    expect(words("ru", { asks: "max", distance: 0 })).toEqual(["Лучшее достигнуто."]);
    expect(words("ru", { asks: "min", distance: null, nearest: 0 })).toEqual([
      "Цель выполнена, но лучшего теперь не достичь.",
    ]);
    expect(words("ru", { asks: "min", distance: null, nearest: 2 })).toEqual([
      "Цель ещё выполнима, но не лучшим образом.",
    ]);
    expect(words("ru", { asks: "count", distance: 1 })).toEqual([
      "Осталось ходов до засчитанного: 1",
    ]);
    expect(words("ru", { asks: "count", distance: 0 })).toEqual(["Это состояние засчитано."]);
    expect(words("ru", { asks: "count", distance: null })).toEqual([
      "Засчитанного состояния отсюда не достичь.",
    ]);
  });
});
