// The sheet on the canvas as it plays, in Node: which scenes the canvas takes, the eye's first place
// and its move, the parts' boxes, the fold by a tab and by a drag with the prototype's spring, the
// paint coming on, the framing, the marks drawn over the sheet, and the table of numbers with its
// counter and its sieve. Time is given frame by frame.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import type { DrawnPart } from "../../shell/widget.ts";
import { LEAST_TEXT } from "./geometry.ts";
import { arrow } from "./gesture.ts";
import { inked, type Picture, type Place, picture, placeLook } from "./picture.ts";
import { layerKeeper, sheetMarks } from "./showing.ts";
import { advance, folding, SPRING, type Turn } from "./spring.ts";
import {
  type Camera,
  cameraOf,
  eyeOf,
  fitOf,
  leastSide,
  MOVE,
  ORBIT,
  PRESETS,
  sheetBox,
  TAB,
  TAP_SLOP,
} from "./table.ts";
import { cellNumber, corners, type Item, markList, PATH_END, ringed } from "./tableList.ts";
import {
  aside,
  COUNT_LONGEST,
  COUNT_STEP,
  countedAt,
  firstPosition,
  MIDDLE,
  nearSide,
  type Position,
  pathSteps,
  pieceSpots,
  RATIO,
  SLIDE,
  slideTime,
  TARGET,
  TablePlay,
  written,
} from "./tablePlay.ts";
import { placeLabel } from "./text.ts";

function read(input: unknown): Scene {
  const read = cells.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}

const fold4 = read({
  sheet: { rows: 4, cols: 4, marks: { A1: { color: "red" } } },
  operations: { fold: { color: "red" } },
  goal: { all_painted: { color: "red" } },
});
const paint3 = read({
  sheet: { rows: 3, cols: 3 },
  operations: { paint: { color: "blue" } },
  goal: { cells_painted: { cells: ["B2"], color: "blue" } },
});

function tableCamera(rows: number, cols: number, width: number, height: number): Camera {
  const eye = eyeOf(rows, cols, PRESETS.table);
  return cameraOf(eye, fitOf(eye, sheetBox(rows, cols), width, height), width, height);
}

const SCREEN = { width: 640, height: 400, dpr: 1 } as const;
const FRAME = 1000 / 60;

// The state a move leads to, by the kind's rules.
function played(scene: Scene, state: State, move: Move): State {
  const next = cells.play(scene, state, move, { version: 0, seed: "0" });
  if (!next.ok) throw new Error(next.reason);
  return next.state;
}

// A sheet laid at a time, sized and drawn once.
function laid(scene: Scene, position?: Position, now = 0): TablePlay {
  const play = new TablePlay(picture(scene, cells.start(scene)), position);
  play.resize(SCREEN);
  play.draw(now, [], false);
  return play;
}

// Draws frames at 60 a second from a time until the parts stop moving, or a limit; the time it ends.
function settle(play: TablePlay, from: number, limit = 10_000): number {
  let now = from;
  while (now - from < limit) {
    now += FRAME;
    if (!play.draw(now, [], false).moving) return now;
  }
  throw new Error("the sheet never settled");
}

const box = (parts: readonly DrawnPart[] | undefined, id: string) => {
  const part = parts?.find((p) => p.id === id);
  if (part === undefined) throw new Error(`no part ${id}`);
  return part.box;
};
const middle = (b: { x: number; y: number; width: number; height: number }) =>
  [b.x + b.width / 2, b.y + b.height / 2] as const;
const origin = { x: 0, y: 0 };

test("a side a tap names: the nearest, the cell's square split by its diagonals, none in its middle", () => {
  // B2 of 3 by 3, its middle at the plane's origin.
  expect(nearSide(3, 3, 4, [0.4, 0.05, 0])).toBe("right");
  expect(nearSide(3, 3, 4, [-0.3, -0.1, 0])).toBe("left");
  expect(nearSide(3, 3, 4, [0.1, 0.4, 0])).toBe("top");
  expect(nearSide(3, 3, 4, [-0.1, -0.4, 0])).toBe("bottom");
  expect(nearSide(3, 3, 4, [MIDDLE - 0.01, MIDDLE - 0.01, 0])).toBeUndefined();
  // A1 of 2 by 3, its middle at (-1, 0.5): near its top or left border its inner sides take it.
  expect(nearSide(2, 3, 0, [-1.05, 0.95, 0])).toBe("right");
  expect(nearSide(2, 3, 0, [-1.45, 0.4, 0])).toBe("bottom");
  // A sheet of one cell has no side between two.
  expect(nearSide(1, 1, 0, [0.4, 0, 0])).toBeUndefined();
});

describe("the eye's first place", () => {
  test("the eye first stands on the table over a small sheet, above a large one", () => {
    expect(firstPosition(4, 4)).toBe("table");
    expect(firstPosition(8, 8)).toBe("table");
    expect(firstPosition(9, 9)).toBe("table");
    expect(firstPosition(2, 10)).toBe("above");
    expect(firstPosition(26, 26)).toBe("above");
    expect(new TablePlay(picture(fold4, cells.start(fold4))).position).toBe("table");
  });

  test("above a smaller sheet too where the canvas is so narrow that the table lays a cell under a finger's size and above does not", () => {
    const side = (rows: number, cols: number, place: Position, width: number) =>
      leastSide(rows, cols, PRESETS[place], width, width / RATIO);
    // At a phone's width a sheet of 4 × 4 is laid under 24 CSS px on the table, over it above.
    expect(side(4, 4, "table", 390)).toBeLessThan(TARGET);
    expect(side(4, 4, "above", 390)).toBeGreaterThanOrEqual(TARGET);
    expect(firstPosition(4, 4, 390)).toBe("above");
    expect(firstPosition(6, 6, 390)).toBe("above");
    expect(firstPosition(4, 6, 390)).toBe("above");
    // Too small from either place: the table, as at any width.
    expect(side(7, 7, "above", 390)).toBeLessThan(TARGET);
    expect(firstPosition(7, 7, 390)).toBe("table");
    // Large enough on the table: the table.
    expect(firstPosition(3, 3, 390)).toBe("table");
    expect(firstPosition(4, 4, 640)).toBe("table");
    expect(firstPosition(9, 9, 640)).toBe("above");
    expect(firstPosition(26, 26, 1600)).toBe("above");
    // No width yet to go by.
    expect(firstPosition(4, 4, 0)).toBe("table");
  });

  test("is set by the canvas's first width, at the proportion the widget asks, and kept as it changes after", () => {
    // Taller than the widget asks, as before the host lays the height it asked: the width decides.
    const phone = { width: 390, height: 434, dpr: 2 };
    const play = new TablePlay(picture(fold4, cells.start(fold4)));
    play.resize({ width: 0, height: 0, dpr: 1 });
    expect(play.position).toBe("table");
    play.resize(phone);
    expect(play.position).toBe("above");
    play.resize(SCREEN);
    expect(play.position).toBe("above");
    // A new scene stands it again by the canvas as it is.
    play.restart(picture(fold4, cells.start(fold4)));
    expect(play.position).toBe("table");
    play.resize(phone);
    expect(play.position).toBe("table");
    // The place given is kept whatever the size.
    const given = new TablePlay(picture(fold4, cells.start(fold4)), "table");
    given.resize(phone);
    expect(given.position).toBe("table");
  });

  test("is left where the learner or the tutor moved the eye before the canvas had room", () => {
    const phone = { width: 390, height: 244, dpr: 2 };
    const switched = new TablePlay(picture(fold4, cells.start(fold4)));
    switched.reduced = true;
    switched.toggle(0);
    switched.resize(phone);
    expect(switched.position).toBe("above");
    const tutor = new TablePlay(picture(fold4, cells.start(fold4)));
    tutor.reduced = true;
    tutor.turnTo({ place: "table" }, 0);
    tutor.resize(phone);
    expect(tutor.position).toBe("table");
  });
});

describe("the parts on the canvas", () => {
  test("move until the first frame, then give each cell's square and each tab's disc", () => {
    const play = new TablePlay(picture(fold4, cells.start(fold4)));
    expect(play.parts("en", origin)).toBeUndefined();
    play.resize(SCREEN);
    expect(play.parts("en", origin)).toBeUndefined();
    expect(play.draw(0, [], false).moving).toBe(false);
    const parts = play.parts("en", { x: 10, y: 20 });
    expect(parts?.map((p) => p.id)).toEqual([
      ...["A", "B", "C", "D"].flatMap((r) => [1, 2, 3, 4].map((c) => `${r}${c}`)),
      "v1",
      "v2",
      "v3",
      "h1",
      "h2",
      "h3",
    ]);
    expect(parts?.[0]).toMatchObject({ label: "A1, red", look: expect.any(String) });
    const a1 = box(parts, "A1");
    const d4 = box(parts, "D4");
    // Row A lies far up the table, column 4 on the right.
    expect(a1.y).toBeLessThan(d4.y);
    expect(a1.x).toBeLessThan(d4.x);
    expect(a1.x).toBeGreaterThan(10);
    expect(a1.y).toBeGreaterThan(20);
    expect(box(parts, "v1")).toMatchObject({ width: 22, height: 22 });
    // A canvas with no room asks for no frames, and takes its framing at once once it has some.
    const hidden = new TablePlay(picture(fold4, cells.start(fold4)));
    expect(hidden.draw(0, [], false)).toEqual({ items: [], moving: true, animating: false });
    hidden.resize(SCREEN);
    expect(hidden.draw(FRAME, [], false).moving).toBe(false);
    expect(box(hidden.parts("en", origin), "A1")).toEqual(box(play.parts("en", origin), "A1"));
  });

  test("lie square from above, and glide to a new place after a resize", () => {
    const play = laid(fold4, "above");
    const a1 = box(play.parts("en", origin), "A1");
    expect(a1.width).toBeCloseTo(a1.height, 6);
    play.resize({ width: 320, height: 200, dpr: 2 });
    expect(play.parts("en", origin)).toBeUndefined();
    const frame = play.draw(FRAME, [], false);
    expect(frame.moving).toBe(true);
    settle(play, FRAME);
    const small = box(play.parts("en", origin), "A1");
    expect(small.width).toBeCloseTo(a1.width / 2, 3);
  });
});

describe("a fold on the canvas", () => {
  const start = cells.start(fold4);
  const after = played(fold4, start, { fold: { line: "v2" } });

  test("by a tab: the smaller part turns by the spring, the paint passes when it is pressed, and it opens", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const touch = play.down(middle(box(parts, "v2")), 0);
    expect(touch).toEqual({ kind: "fold", line: { name: "v2", vertical: true, k: 2 }, side: "a" });
    expect(play.up(0)).toBeUndefined();
    play.show(picture(fold4, after), { fold: { line: "v2" } }, true, 0);
    expect(play.moving).toBe(true);
    expect(play.parts("en", origin)).toBeUndefined();
    let now = 0;
    let back = false;
    let pressedAt: number | undefined;
    const reds = () =>
      play
        .draw(now, [], false)
        .items.filter((item) => item.kind === "fill" && item.tone.token === "red").length;
    for (; now < 5000; now += FRAME) {
      const frame = play.draw(now, [], false);
      back ||= frame.items.some((i) => i.kind === "fill" && i.tone.token === "paper-back");
      if (pressedAt === undefined && reds() >= 2 && play.moving) pressedAt = now;
      if (!frame.moving) break;
    }
    // The flap shows its back past the upright, the paint passes mid-way, and it ends within the spring's time.
    expect(back).toBe(true);
    expect(pressedAt).toBeGreaterThan(200);
    expect(now).toBeGreaterThan((pressedAt as number) + SPRING.press * 1000);
    expect(now).toBeLessThan(4000);
    expect(play.draw(now + 1000, [], false)).toMatchObject({ moving: false, animating: false });
    expect(play.parts("en", origin)?.find((p) => p.id === "A4")?.label).toBe("A4, red");
  });

  test("with reduced motion, or unanimated, laid at once", () => {
    const play = laid(fold4);
    play.reduced = true;
    play.show(picture(fold4, after), { fold: { line: "v2" } }, false, 0);
    const frame = play.draw(FRAME, [], false);
    expect(frame).toMatchObject({ moving: false, animating: false });
    expect(frame.items.filter((i) => i.kind === "fill" && i.tone.token === "red")).toHaveLength(2);
  });

  test("cut short: finished at once, the state after it laid", () => {
    const play = laid(fold4);
    play.show(picture(fold4, after), { fold: { line: "v2" } }, true, 0);
    play.draw(100, [], false);
    play.finish();
    const frame = play.draw(120, [], false);
    expect(frame.moving).toBe(false);
    expect(frame.items.filter((i) => i.kind === "fill" && i.tone.token === "red")).toHaveLength(2);
    play.finish();
  });

  test("the state shown again while a fold is in the air: the fold's paint passes and comes on in its time", () => {
    const play = laid(fold4);
    play.show(picture(fold4, after), { fold: { line: "v2" } }, true, 0);
    play.draw(100, [], false);
    // As a refused move shows the state again.
    play.show(picture(fold4, after), undefined, false, 120);
    const reds = play
      .draw(200, [], false)
      .items.filter((i) => i.kind === "fill" && i.tone.token === "red");
    // A1 painted all along, and A4's paint, which the fold passed, coming on.
    expect(reds).toHaveLength(2);
    expect(reds.filter((i) => i.kind === "fill" && (i.alpha ?? 1) < 1)).toHaveLength(1);
  });

  test("by a drag past half: the flap follows, is let go, and the spring lays it on", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const a2 = box(parts, "A2");
    const from = middle(a1);
    expect(play.down(from, 0)).toBeUndefined();
    // Not yet a drag: a few pixels.
    expect(play.move([from[0] + 2, from[1]], 10)).toBe(false);
    expect(play.move([a2.x + a2.width * 0.9, from[1]], 20)).toBe(true);
    expect(play.moving).toBe(false);
    const turned = play
      .draw(20, [], false)
      .items.some((i) => i.kind === "fill" && i.tone.token === "paper-back");
    expect(turned).toBe(true);
    const touch = play.up(30);
    expect(touch).toMatchObject({ kind: "fold", line: { name: "v1" }, side: "a" });
    const next = played(fold4, start, { fold: { line: "v1" } });
    play.show(picture(fold4, next), { fold: { line: "v1" } }, true, 30);
    expect(play.moving).toBe(true);
    const end = settle(play, 30);
    expect(end).toBeLessThan(4000);
  });

  test("a fold along a line whose flap is still in the air turns a flap of its own", () => {
    const play = laid(fold4);
    const flying = (now: number) =>
      play
        .draw(now, [], false)
        .items.some((i) => i.kind !== "disc" && ["flap-line", "paper-back"].includes(i.tone.token));
    const next = played(fold4, start, { fold: { line: "v1" } });
    play.show(picture(fold4, next), { fold: { line: "v1" } }, true, 0);
    expect(flying(100)).toBe(true);
    // A handle's fold along the same line: its flap starts flat, from the state before it.
    const again = played(fold4, next, { fold: { line: "v1" } });
    play.show(picture(fold4, again), { fold: { line: "v1" } }, true, 100);
    expect(flying(100)).toBe(false);
    expect(flying(200)).toBe(true);
  });

  test("by a drag short of half: the flap springs back, and no fold is made", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const from = middle(a1);
    play.down(from, 0);
    expect(play.move([a1.x + a1.width * 0.9, from[1]], 20)).toBe(true);
    expect(play.up(30)).toBeUndefined();
    expect(play.moving).toBe(true);
    settle(play, 30);
    // With reduced motion, the flap goes at once.
    play.reduced = true;
    play.down(from, 5000);
    play.move([a1.x + a1.width * 0.9, from[1]], 5020);
    expect(play.up(5030)).toBeUndefined();
    expect(play.moving).toBe(false);
  });

  test("by a drag the pointer loses, or one pointing at no line, or past the sheet: no fold", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const from = middle(a1);
    play.down(from, 0);
    play.move([a1.x + a1.width * 2, from[1]], 20);
    play.cancel();
    expect(play.up(30)).toBeUndefined();
    expect(play.moving).toBe(false);
    // Up and to the left, toward no line: the drag lifts nothing.
    play.down(from, 100);
    expect(play.move([from[0] - 40, from[1] - 3], 120)).toBe(false);
    expect(play.up(130)).toBeUndefined();
    // Off the sheet, a press is nothing; far above the table, the ray meets nothing.
    expect(play.down([2, 2], 200)).toBeUndefined();
    expect(play.up(210)).toBeUndefined();
    play.down(from, 300);
    expect(play.move([from[0], -1e6], 310)).toBe(false);
    play.up(320);
  });

  test("by a drag where the scene cuts: a cut from the cell it starts on to the one it ends on", () => {
    const play = laid(read({ sheet: { rows: 2, cols: 3 }, operations: { cut: {} } }));
    const parts = play.parts("en", origin);
    const [a1, a2] = [box(parts, "A1"), box(parts, "A2")];
    play.down(middle(a1), 0);
    expect(play.move(middle(a2), 20)).toBe(false);
    expect(play.up(30)).toEqual({ kind: "cut", from: 0, to: 1 });
    // Back onto the cell it started on: no side between, which the drawing answers with how to cut.
    play.down(middle(a1), 100);
    play.move(middle(a2), 120);
    play.move(middle(a1), 130);
    expect(play.up(140)).toEqual({ kind: "cut", from: 0, to: 0 });
    // Off the sheet: a cut onto no cell, which the drawing answers with how to cut.
    play.down(middle(a1), 200);
    play.move([a1.x - a1.width * 3, a1.y + a1.height / 2], 220);
    expect(play.up(230)).toEqual({ kind: "cut", from: 0 });
  });

  test("by a tap where the scene cuts: the side it went down nearest, none in the middle", () => {
    const play = laid(read({ sheet: { rows: 2, cols: 3 }, operations: { cut: {} } }));
    const b2 = box(play.parts("en", origin), "B2");
    const [x, y] = middle(b2);
    play.down([b2.x + b2.width * 0.9, y], 0);
    expect(play.up(10)).toEqual({ kind: "cell", index: 4, near: "right" });
    play.down([x, b2.y + b2.height * 0.12], 20);
    expect(play.up(30)).toEqual({ kind: "cell", index: 4, near: "top" });
    play.down([x, y], 40);
    expect(play.up(50)).toEqual({ kind: "cell", index: 4 });
    // A scene that does not cut names no side.
    const folds = laid(fold4);
    const a1 = box(folds.parts("en", origin), "A1");
    folds.down([a1.x + a1.width * 0.9, middle(a1)[1]], 0);
    expect(folds.up(10)).toEqual({ kind: "cell", index: 0 });
  });

  test("by a drag where the scene lays figures: a figure on every cell it passed, each once", () => {
    const play = laid(
      read({ sheet: { rows: 2, cols: 3 }, operations: { polyomino: { cells: 3 } } }),
    );
    const parts = play.parts("en", origin);
    const [a1, a2, a3, b2] = [
      box(parts, "A1"),
      box(parts, "A2"),
      box(parts, "A3"),
      box(parts, "B2"),
    ];
    play.down(middle(a1), 0);
    play.move(middle(a2), 20);
    play.move(middle(a3), 30);
    play.move(middle(a2), 40);
    play.move(middle(b2), 50);
    expect(play.up(60)).toEqual({ kind: "lay", cells: [0, 1, 2, 4] });
    // A quick drag that skips a cell between two moves passes it still.
    play.down(middle(a1), 70);
    play.move(middle(a3), 80);
    expect(play.up(90)).toEqual({ kind: "lay", cells: [0, 1, 2] });
    // Past a cell's middle into the next one's edge and back: the next cell is not passed.
    play.down(middle(a1), 91);
    play.move([middle(a2)[0] + a2.width * 0.45, middle(a2)[1]], 92);
    play.move(middle(a2), 93);
    expect(play.up(94)).toEqual({ kind: "lay", cells: [0, 1] });
    // A drag that never leaves its cell lays nothing; a tap is a tap on its cell.
    play.down(middle(a1), 100);
    play.move([middle(a1)[0] + 1, middle(a1)[1]], 110);
    expect(play.up(120)).toEqual({ kind: "cell", index: 0 });
  });

  test("where the scene lays figures and folds, a drag draws a figure and lifts no flap", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { fold: { color: "red" }, polyomino: { shapes: [["A1", "A2"]] } },
    });
    const play = laid(scene);
    const parts = play.parts("en", origin);
    play.down(middle(box(parts, "A1")), 0);
    play.move(middle(box(parts, "A2")), 20);
    // The figure being drawn is half through, and no flap turns.
    const items = play.draw(30, [], false).items;
    expect(
      items.some((i) => i.kind === "fill" && i.tone.token === "figure" && i.alpha === 0.5),
    ).toBe(true);
    expect(items.some((i) => i.kind === "fill" && i.tone.token === "paper-back")).toBe(false);
    expect(play.up(40)).toEqual({ kind: "lay", cells: [0, 1] });
    // The tab still folds.
    expect(play.down(middle(box(parts, "v1")), 50)).toMatchObject({ kind: "fold" });
  });

  test("a figure laid: a drag carries it, let go on a cell or off the sheet, back on its cell nothing", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    const state: State = { marks: {}, polyomino: [["A1", "A2"]] };
    const play = new TablePlay(picture(scene, state));
    play.resize(SCREEN);
    play.draw(0, [], false);
    const parts = play.parts("en", origin);
    const [a2, b3] = [box(parts, "A2"), box(parts, "B3")];
    play.down(middle(a2), 0);
    play.move(middle(b3), 20);
    // Carried, it lies where the finger has it, its shadow blurred, and nowhere else.
    const items = play.draw(30, [], false).items;
    const blurred = items.filter((i) => i.kind === "fill" && i.blur !== undefined);
    expect(blurred.map((i) => (i as { tone: { token: string } }).tone.token)).toContain(
      "table-shadow",
    );
    expect(items.filter((i) => i.kind === "fill" && i.tone.token === "figure-edge")).toHaveLength(
      1,
    );
    expect(play.up(40)).toEqual({ kind: "carry", from: 1, to: 5 });
    play.down(middle(a2), 50);
    play.move([a2.x, a2.y - a2.height * 6], 60);
    expect(play.up(70)).toEqual({ kind: "carry", from: 1 });
    play.down(middle(a2), 80);
    play.move(middle(b3), 90);
    play.move(middle(a2), 100);
    expect(play.up(110)).toBeUndefined();
    // A tap on it is a tap: the rules lift it.
    play.down(middle(a2), 120);
    expect(play.up(130)).toEqual({ kind: "cell", index: 1 });
    expect(play.tapCell(1).move).toEqual({ polyomino: { lift: { cell: "A2" } } });
  });

  test("a figure drawn by taps: each free cell tapped joins it, any change of the state lets it go", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    const play = laid(scene);
    expect(play.tapCell(0)).toEqual({ began: true });
    expect(play.tapCell(1)).toEqual({});
    expect(play.hand).toEqual([0, 1]);
    const items = play.draw(10, [], false).items;
    expect(items.some((i) => i.kind === "stroke" && i.tone.token === "amber")).toBe(true);
    expect(play.tapCell(1)).toEqual({ move: { polyomino: { lay: { cells: ["A1", "A2"] } } } });
    // The refusal, or the state the lay leads to, lets the hand go.
    play.show(play.picture, undefined, false, 20);
    expect(play.hand).toEqual([]);
    play.tapCell(4);
    expect(play.dropHand()).toBe(true);
    expect(play.dropHand()).toBe(false);
    play.tapCell(4);
    play.restart(play.picture);
    expect(play.hand).toEqual([]);
  });

  test("a figure drawn by Shift and Enter beside paint, which a tap on a free cell lays", () => {
    const play = laid(
      read({
        sheet: { rows: 2, cols: 3 },
        operations: {
          paint: { color: "red" },
          step: { cell: "B3" },
          polyomino: { shapes: [["A1", "A2"]] },
        },
      }),
    );
    // The piece chosen is let go by the key, as by a tap that moves it.
    play.tapCell(5);
    expect(play.selected).toBe("step");
    expect(play.figureCell(0)).toEqual({ began: true });
    expect(play.selected).toBeUndefined();
    expect(play.figureCell(1)).toEqual({});
    expect(play.hand).toEqual([0, 1]);
    // Enter on a cell of the figure drawn lays it too, before the paint it would make.
    expect(play.tapCell(1)).toEqual({ move: { polyomino: { lay: { cells: ["A1", "A2"] } } } });
    expect(play.figureCell(0)).toEqual({ move: { polyomino: { lay: { cells: ["A1", "A2"] } } } });
    expect(
      laid(
        read({ sheet: { rows: 1, cols: 2 }, operations: { paint: { color: "red" } } }),
      ).figureCell(0),
    ).toBeUndefined();
  });

  test("by a key: the tab's fold, its smaller side or the other", () => {
    const play = laid(fold4);
    const v1 = { name: "v1", vertical: true, k: 1 };
    expect(play.tab(v1, false)).toMatchObject({ side: "a" });
    expect(play.tab(v1, true)).toMatchObject({ side: "b" });
    const v3 = { name: "v3", vertical: true, k: 3 };
    expect(play.tab(v3, false)).toMatchObject({ side: "b" });
    expect(play.tab(v3, true)).toMatchObject({ side: "a" });
    // The side the key chose is the side the flap turns.
    const next = played(fold4, start, { fold: { line: "v3" } });
    play.show(picture(fold4, next), { fold: { line: "v3" } }, true, 0);
    const flap = play
      .draw(200, [], false)
      .items.filter((i) => i.kind === "fill" && i.tone.token === "paper");
    expect(flap.length).toBeGreaterThan(0);
  });

  test("on a large sheet a tab only on every other line or fewer, every line a part, its key and a drag across it", () => {
    const fold26 = read({
      sheet: { rows: 26, cols: 26, marks: { A1: { color: "red" } } },
      operations: { fold: { color: "red" } },
    });
    const play = laid(fold26, "above");
    const parts = play.parts("en", origin);
    const lines = parts?.map((p) => p.id).filter((id) => /^[vh][0-9]+$/.test(id));
    expect(lines).toHaveLength(50);
    expect(play.down(middle(box(parts, "v13")), 0)).toMatchObject({
      kind: "fold",
      line: { name: "v13" },
    });
    play.finish();
    // v12's tab is left out: a tap where it would stand is no fold along it.
    expect(play.down(middle(box(parts, "v12")), 10)).not.toMatchObject({ line: { name: "v12" } });
    play.up(20);
    play.finish();
    expect(play.tab({ name: "v12", vertical: true, k: 12 }, false)).toMatchObject({
      kind: "fold",
      line: { name: "v12" },
    });
    const m12 = box(parts, "M12");
    const m13 = box(parts, "M13");
    play.down(middle(m12), 100);
    play.move([m13.x + m13.width * 0.9, middle(m12)[1]], 120);
    expect(play.up(130)).toMatchObject({ kind: "fold", line: { name: "v12" }, side: "a" });
    play.finish();
    // Lit by its key, or marked, a left-out tab is drawn and takes a tap.
    const at = middle(box(parts, "v12"));
    const discAt = (items: readonly Item[]) =>
      items.some(
        (i) => i.kind === "disc" && Math.hypot(i.centre[0] - at[0], i.centre[1] - at[1]) < 1,
      );
    expect(discAt(play.draw(200, [], false).items)).toBe(false);
    play.light("v12");
    expect(discAt(play.draw(210, [], false).items)).toBe(true);
    expect(play.down(at, 220)).toMatchObject({ line: { name: "v12" } });
    play.light(undefined);
    expect(discAt(play.draw(230, [{ id: "v12", kind: "path", label: "1" }], false).items)).toBe(
      true,
    );
    expect(play.down(at, 240)).toMatchObject({ line: { name: "v12" } });
    play.draw(250, [], false);
    expect(play.down(at, 260)).not.toMatchObject({ line: { name: "v12" } });
  });

  test("on a large sheet a camera framing a line keeps its tab on the canvas", () => {
    const fold26 = read({
      sheet: { rows: 26, cols: 26 },
      operations: { fold: { color: "red" } },
    });
    const play = laid(fold26, "above");
    play.frameParts(["v12", "Z1"]);
    settle(play, 0);
    const tab = box(play.parts("en", origin), "v12");
    expect(tab.y).toBeGreaterThanOrEqual(0);
    expect(tab.x).toBeGreaterThanOrEqual(0);
    expect(tab.x + tab.width).toBeLessThanOrEqual(SCREEN.width);
  });
});

describe("paint, taps and marks on the canvas", () => {
  test("a tap on a cell is a tap, and paint comes on in its time", () => {
    const play = laid(paint3);
    const parts = play.parts("en", origin);
    expect(parts?.map((p) => p.id)).toHaveLength(9);
    const b2 = box(parts, "B2");
    expect(play.down(middle(b2), 0)).toBeUndefined();
    expect(play.up(10)).toEqual({ kind: "cell", index: 4 });
    // A drag on a sheet with no lines turns nothing.
    play.down(middle(b2), 20);
    expect(play.move([b2.x + 3 * b2.width, b2.y], 30)).toBe(false);
    expect(play.up(40)).toBeUndefined();
    const after = played(paint3, cells.start(paint3), { paint: { cell: "B2" } });
    play.show(picture(paint3, after), { paint: { cell: "B2" } }, true, 100);
    const early = play.draw(150, [], false);
    expect(early).toMatchObject({ moving: false, animating: true });
    const late = play.draw(100 + SPRING.ink, [], false);
    expect(late.animating).toBe(false);
    const blue = late.items.find((i) => i.kind === "fill" && i.tone.token === "blue");
    expect(blue).toMatchObject({ alpha: 1 });
    // The goal's cell is outlined in the goal's colour, dashed, over a band of the ink that reads
    // on it.
    const under = late.items.findIndex((i) => i.kind === "stroke" && i.tone.token === "on-blue");
    expect(under).toBeGreaterThan(0);
    expect(late.items[under + 1]).toMatchObject({ kind: "stroke", tone: { token: "blue" } });
    expect(late.items[under + 1]).toHaveProperty("dash");
  });

  test("a finger's drift on a small cell is still a tap, and a drag past it is none", () => {
    const big = read({ sheet: { rows: 26, cols: 26 }, operations: { paint: { color: "red" } } });
    const play = laid(big, "above");
    const m13 = box(play.parts("en", origin), "M13");
    expect(m13.width).toBeLessThan(TAP_SLOP * 2);
    const [x, y] = middle(m13);
    play.down([x, y], 0);
    // Past the share of a cell that starts a drag on the plane, short of the finger's drift.
    expect(play.move([x + TAP_SLOP - 1, y], 10)).toBe(false);
    expect(play.up(20)).toEqual({ kind: "cell", index: 12 * 26 + 12 });
    play.down([x, y], 30);
    play.move([x + TAP_SLOP + 1, y], 40);
    expect(play.up(50)).toBeUndefined();
  });

  test("a pointer over a tab marks its line, and a key's line is marked too", () => {
    const play = laid(fold4);
    const v2 = middle(box(play.parts("en", origin), "v2"));
    expect(play.move(v2, 0)).toBe(true);
    expect(play.move(v2, 10)).toBe(false);
    const dashed = () =>
      play
        .draw(20, [], false)
        .items.filter((i) => i.kind === "stroke" && i.dash !== undefined && !i.closed).length;
    expect(dashed()).toBe(1);
    play.leave();
    expect(dashed()).toBe(0);
    play.light("h1");
    expect(dashed()).toBe(1);
    play.light(undefined);
    expect(dashed()).toBe(0);
  });

  test("lays the marks and the cells' names over the sheet", () => {
    const play = laid(fold4);
    const marks = [
      { id: "A1", kind: "highlight" },
      { id: "B2", kind: "path", label: "2" },
      { id: "v1", kind: "path", label: "1" },
      { id: "h2", kind: "outcome same" },
      { id: "C3", kind: "unknown" },
      { id: "Z9", kind: "hint" },
    ];
    const plain = play.draw(0, [], false).items.length;
    const items = play.draw(0, marks, true).items.slice(plain);
    const words = items.filter((i) => i.kind === "text").map((i) => i.text);
    expect(words).toEqual([
      ...["A", "B", "C", "D"].flatMap((r) => [1, 2, 3, 4].map((c) => `${r}${c}`)),
      "2",
      "1",
    ]);
    const strokes = items.filter((i) => i.kind === "stroke");
    // A1's ring, B2's, v1 along and round its tab, h2 along and round its tab.
    expect(strokes).toHaveLength(6);
    expect(strokes.map((s) => s.tone.token)).toEqual([
      "violet",
      "violet",
      "violet",
      "violet",
      "amber",
      "amber",
    ]);
    for (const item of items) {
      if (item.kind === "text") expect(item.size).toBeGreaterThanOrEqual(11 / 1.5);
    }
  });

  test("names on a large sheet keep to the least size, and words on a tab stand upright", () => {
    const big = read({ sheet: { rows: 26, cols: 26 }, operations: { paint: { color: "red" } } });
    const names = big.sheet.rows * big.sheet.cols;
    const items = markList(
      { rows: 26, cols: 26, lines: [{ name: "v1", vertical: true, k: 1 }] },
      picture(big, cells.start(big)).places.map((p) => p.name),
      [{ id: "v1", kind: "path", label: "3" }],
      true,
      tableCamera(26, 26, 1280, 800),
      2,
    );
    const texts = items.filter((i) => i.kind === "text");
    expect(texts).toHaveLength(names + 1);
    expect(texts.at(-1)).toMatchObject({ text: "3", size: 13 });
    expect((texts.at(-1) as { matrix: readonly number[] }).matrix.slice(0, 4)).toEqual([
      2, 0, 0, 2,
    ]);
    for (const t of texts.slice(0, -1)) expect(t.size).toBeGreaterThan(24);
  });
});

describe("the eye's move and the framing", () => {
  test("goes to the other place in half a second, the parts moving till it stands", () => {
    const play = laid(fold4);
    const before = box(play.parts("en", origin), "A1");
    play.toggle(0);
    expect(play.position).toBe("above");
    expect(play.moving).toBe(true);
    play.draw(MOVE / 2, [], false);
    expect(play.parts("en", origin)).toBeUndefined();
    const end = settle(play, MOVE / 2);
    expect(end).toBeGreaterThanOrEqual(MOVE);
    expect(end).toBeLessThan(MOVE + 100);
    const after = box(play.parts("en", origin), "A1");
    expect(after.width).toBeCloseTo(after.height, 6);
    expect(after).not.toEqual(before);
    play.reduced = true;
    play.toggle(end);
    expect(play.position).toBe("table");
    expect(play.draw(end, [], false).moving).toBe(false);
    expect(box(play.parts("en", origin), "A1").x).toBeCloseTo(before.x, 6);
  });

  test("frames a cell or a tab closer, and the whole sheet again", () => {
    const play = laid(fold4);
    const whole = box(play.parts("en", origin), "A1");
    play.frameParts(["A1", "nothing"]);
    expect(play.moving).toBe(true);
    const t = settle(play, 0);
    const near = box(play.parts("en", origin), "A1");
    expect(near.width).toBeGreaterThan(whole.width * 1.5);
    play.frameParts(["v3"]);
    const t2 = settle(play, t);
    expect(box(play.parts("en", origin), "v3").x).toBeGreaterThan(0);
    play.frameParts([]);
    settle(play, t2);
    expect(box(play.parts("en", origin), "A1").width).toBeCloseTo(whole.width, 3);
  });

  test("a new scene is laid at once, its paint on, its framing whole, the eye where its size puts it", () => {
    const play = laid(fold4);
    play.frameParts(["A1"]);
    play.light("v1");
    play.restart(picture(paint3, cells.start(paint3)));
    expect(play.picture.rows).toBe(3);
    expect(play.position).toBe("table");
    play.toggle(0);
    const big = read({ sheet: { rows: 12, cols: 12 }, operations: { fold: { color: "red" } } });
    play.restart(picture(big, cells.start(big)));
    expect(play.position).toBe("above");
    expect(play.moving).toBe(true);
    // Its first frame takes its framing, not the zoom of the scene before.
    play.draw(0, [], false);
    expect(play.moving).toBe(false);
    settle(play, 0);
    // No line is marked from the scene before.
    expect(
      play.draw(1000, [], false).items.some((i) => i.kind === "stroke" && i.dash !== undefined),
    ).toBe(false);
    play.restart(picture(paint3, cells.start(paint3)));
    settle(play, 0);
    expect(play.parts("en", origin)).toHaveLength(9);
  });
});

describe("the eye turned", () => {
  // The corner of the canvas: off the sheet and its tabs from any place, which the framing keeps
  // within 94% of the canvas's width and 92% of its height.
  const corner = [2, 2] as const;

  test("by a drag begun off the sheet, past a tap's drift, the sheet following the finger at once", () => {
    const play = laid(fold4);
    const before = box(play.parts("en", origin), "A1");
    expect(play.down(corner, 0)).toBeUndefined();
    expect(play.move([corner[0] + TAP_SLOP - 1, corner[1]], 10)).toBe(false);
    expect(play.moving).toBe(false);
    expect(play.move([corner[0] + 60, corner[1] + 20], 20)).toEqual({ kind: "turn" });
    expect(play.moving).toBe(true);
    expect(play.turned).toBe(true);
    expect(play.position).toBe("table");
    expect(play.parts("en", origin)).toBeUndefined();
    // A finger at rest mid-turn asks no frames: each of its moves draws one.
    expect(play.draw(20, [], false)).toMatchObject({ moving: true, animating: false });
    expect(play.move([corner[0] + 120, corner[1] + 40], 30)).toEqual({ kind: "turn" });
    expect(play.up(40)).toBeUndefined();
    // Let go, the eye stands where the drag turned it: the framing glides no more.
    expect(play.draw(40, [], false).moving).toBe(false);
    const after = box(play.parts("en", origin), "A1");
    expect(after).not.toEqual(before);
    // The same angles from the tutor give the same view.
    const twin = laid(fold4);
    twin.reduced = true;
    twin.turnTo(
      {
        azimuth: PRESETS.table.azimuth - 120 * ORBIT.azimuth,
        elevation: PRESETS.table.elevation + 40 * ORBIT.elevation,
      },
      0,
    );
    settle(twin, 0);
    const same = box(twin.parts("en", origin), "A1");
    expect(same.x).toBeCloseTo(after.x, 6);
    expect(same.y).toBeCloseTo(after.y, 6);
    expect(same.width).toBeCloseTo(after.width, 6);
  });

  test("a tap off the sheet is nothing, and a pointer lost leaves the eye where it was turned", () => {
    const play = laid(fold4);
    play.down(corner, 0);
    expect(play.up(10)).toBeUndefined();
    expect(play.turned).toBe(false);
    play.down(corner, 20);
    play.move([corner[0] + 50, corner[1]], 30);
    play.cancel();
    expect(play.turned).toBe(true);
    expect(play.draw(40, [], false).moving).toBe(false);
  });

  test("the switch brings a turned eye back to its place, then to the other", () => {
    const play = laid(fold4);
    const before = box(play.parts("en", origin), "A1");
    play.down(corner, 0);
    play.move([corner[0] + 80, corner[1] + 30], 10);
    play.up(20);
    play.toggle(20);
    expect(play.turned).toBe(false);
    expect(play.position).toBe("table");
    expect(play.moving).toBe(true);
    const end = settle(play, 20);
    expect(end).toBeGreaterThanOrEqual(20 + MOVE);
    expect(box(play.parts("en", origin), "A1").x).toBeCloseTo(before.x, 3);
    play.toggle(end);
    expect(play.position).toBe("above");
  });

  test("by the tutor to a place, to angles kept from where it stands, and to a place's own angles", () => {
    const play = laid(fold4);
    play.turnTo({ azimuth: Math.PI / 2 }, 0);
    expect(play.turned).toBe(true);
    expect(play.moving).toBe(true);
    const t = settle(play, 0);
    expect(t).toBeGreaterThanOrEqual(MOVE);
    // From the east the first column is the farthest: its cells lie higher on the canvas.
    const parts = play.parts("en", origin);
    expect(box(parts, "A1").y).toBeLessThan(box(parts, "A4").y);
    play.turnTo({ place: "above" }, t);
    expect(play.turned).toBe(false);
    expect(play.position).toBe("above");
    play.reduced = true;
    play.turnTo({ place: "table", elevation: 0.5 }, t);
    expect(play.position).toBe("table");
    expect(play.turned).toBe(true);
    expect(play.draw(t, [], false).moving).toBe(false);
    // The place above's own angles are that place.
    play.turnTo({ azimuth: 0, elevation: Math.PI / 2 }, t);
    expect(play.turned).toBe(false);
    expect(play.position).toBe("above");
    // A new scene stands the eye where its size puts it, turned no more.
    play.turnTo({ azimuth: 1 }, t);
    play.restart(picture(fold4, cells.start(fold4)));
    expect(play.turned).toBe(false);
    expect(play.position).toBe("table");
  });

  test("on a large sheet seen aslant, the tabs drawn and the names keep apart and on the canvas, every line a part", () => {
    const fold26 = read({
      sheet: { rows: 26, cols: 26, marks: { A1: { color: "red" } } },
      operations: { fold: { color: "red" } },
    });
    const play = laid(fold26, "above");
    play.reduced = true;
    play.turnTo({ azimuth: -0.96, elevation: 1.21 }, 0);
    const items = play.draw(0, [], false).items;
    const parts = play.parts("en", origin);
    expect(parts?.filter((p) => /^[vh][0-9]+$/.test(p.id))).toHaveLength(50);
    const discs = items.flatMap((i) => (i.kind === "disc" ? [i.centre] : []));
    expect(discs.length).toBeGreaterThan(4);
    for (const [i, a] of discs.entries()) {
      expect(a[0]).toBeGreaterThan(0);
      expect(a[1]).toBeGreaterThan(0);
      expect(a[0]).toBeLessThan(SCREEN.width);
      expect(a[1]).toBeLessThan(SCREEN.height);
      for (const b of discs.slice(i + 1)) {
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThanOrEqual(
          2 * TAB.radius + TAB.gap - 1e-6,
        );
      }
    }
    // The names of rows and columns keep the least size, however far the far corner lies, and the
    // numbers of the columns, shortened along an edge seen aslant, keep a gap of a fifth of their
    // width between them.
    for (const t of items) if (t.kind === "text") expect(t.size).toBeGreaterThanOrEqual(LEAST_TEXT);
    const numbers = items.flatMap((t) => (t.kind === "text" && /^\d+$/.test(t.text) ? [t] : []));
    expect(numbers.length).toBeGreaterThan(3);
    for (const [i, a] of numbers.slice(1).entries()) {
      const b = numbers[i] as (typeof numbers)[0];
      const across = Math.max(
        Math.hypot(a.matrix[0], a.matrix[1]),
        Math.hypot(b.matrix[0], b.matrix[1]),
      );
      const wide = 0.62 * 2 * b.size * across;
      expect(Math.hypot(a.matrix[4] - b.matrix[4], a.matrix[5] - b.matrix[5])).toBeGreaterThan(
        1.2 * wide,
      );
    }
  });

  test("seen from the far side, a tab, a tap and a drag across a line still fold and paint as they did", () => {
    const play = laid(fold4);
    play.reduced = true;
    play.turnTo({ azimuth: Math.PI, elevation: 0.6 }, 0);
    settle(play, 0);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const a2 = box(parts, "A2");
    // From the north, A1 lies to the right of A2.
    expect(a1.x).toBeGreaterThan(a2.x);
    expect(play.down(middle(box(parts, "v1")), 0)).toMatchObject({
      kind: "fold",
      line: { name: "v1" },
    });
    play.up(10);
    play.down(middle(a1), 20);
    expect(play.up(30)).toEqual({ kind: "cell", index: 0 });
    play.down(middle(a1), 40);
    expect(play.move(middle(a2), 50)).toBe(true);
    expect(play.up(60)).toMatchObject({ kind: "fold", line: { name: "v1" }, side: "a" });
  });
});

describe("what the two drawings share", () => {
  const start = cells.start(fold4);
  const shown = picture(fold4, start);

  test("the marks of a lesson, its hint, the solver, the highlights and the cursor, in order", () => {
    const lesson = {
      step: 0,
      scene: "s",
      position: start,
      path: [],
      fork: [],
      parts: ["B2"],
      solver: {
        shows: ["best_path" as const],
        asks: "fewest" as const,
        distance: 4,
        nearest: 4,
        next: [],
        best: [{ move: { fold: { line: "v1" } }, state: start }],
        layers: [],
      },
    };
    const tutor = {
      answers: { asks: "fewest" as const, distance: 4, nearest: 4, next: [], best: [], layers: [] },
      shows: new Set(["outcomes" as const]),
    };
    expect(sheetMarks(shown, lesson, tutor, ["C3"], "D4")).toEqual([
      { id: "B2", kind: "lesson" },
      { id: "v1", kind: "hint" },
      { id: "C3", kind: "highlight" },
      { id: "D4", kind: "cursor" },
    ]);
    expect(sheetMarks(shown, undefined, undefined, [], undefined)).toEqual([]);
    expect(
      sheetMarks(
        shown,
        { ...lesson, solver: { ...lesson.solver, shows: [] } },
        undefined,
        [],
        undefined,
      ),
    ).toEqual([{ id: "B2", kind: "lesson" }]);
  });

  test("the layer of a graph, found once for a view and a graph", () => {
    const keep = layerKeeper();
    const view = {};
    const layers = [[{ state: start, distance: 1 }]];
    expect(keep(view, start, layers)).toBe(0);
    // Kept: a state the graph lacks is not looked up again for the same view and graph.
    expect(keep(view, { marks: {} }, layers)).toBe(0);
    expect(keep({}, { marks: {} }, layers)).toBe(-1);
  });

  test("the cells a change painted, and the cell an arrow takes the cursor to", () => {
    const after = picture(fold4, played(fold4, start, { fold: { line: "v2" } }));
    expect([...inked(shown, after)]).toEqual([3]);
    expect([...inked(after, shown)]).toEqual([]);
    const sheet: Picture = shown;
    expect(arrow(sheet, 0, "ArrowRight")).toBe(1);
    expect(arrow(sheet, 0, "ArrowUp")).toBe(0);
    expect(arrow(sheet, 15, "ArrowDown")).toBe(15);
    expect(arrow(sheet, 5, "ArrowLeft")).toBe(4);
    expect(arrow(sheet, 5, "ArrowDown")).toBe(9);
    expect(arrow(sheet, 5, "Enter")).toBeUndefined();
  });
});

describe("pieces on the canvas", () => {
  const two = read({
    sheet: { rows: 3, cols: 3 },
    operations: { knight: { cell: "A1" }, bishop: { cell: "C1" } },
    goal: { bishop_on: { cell: "A3" } },
  });
  const pieceFills = (items: readonly Item[]) =>
    items.filter(
      (i): i is Extract<Item, { kind: "fill" }> => i.kind === "fill" && i.tone.token === "piece",
    );
  const near = (a: readonly number[], b: readonly number[]) =>
    Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0)) < 2;
  const discCentre = (fill: Extract<Item, { kind: "fill" }>) => {
    const xs = fill.points.map((p) => p[0]);
    const ys = fill.points.map((p) => p[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  };

  test("stand alone in a cell's middle, or two to a cell side by side", () => {
    const shown = picture(two, cells.start(two));
    const spots = pieceSpots(shown);
    expect(spots.get("knight")).toMatchObject({ at: [-1, 1, 0], size: 0.72 });
    const together = picture(two, { ...cells.start(two), bishop_at: "A1" });
    const both = pieceSpots(together);
    expect(both.get("knight")?.size).toBe(0.5);
    expect(both.get("knight")?.at[0]).toBeLessThan(both.get("bishop")?.at[0] as number);
  });

  test("are parts with their labels, framed by the camera, a tap on one chooses it and the next cell sends it there", () => {
    const play = laid(two, "above");
    const parts = play.parts("en", origin);
    expect(parts?.find((p) => p.id === "knight")).toMatchObject({
      label: "Knight on A1",
      look: "A1",
    });
    const knight = box(parts, "knight");
    expect(knight.width).toBeLessThan(box(parts, "A1").width);
    expect(play.down(middle(knight), 0)).toBeUndefined();
    const touch = play.up(10);
    expect(touch).toEqual({ kind: "cell", index: 0, piece: "knight" });
    expect(play.tapCell(0, "knight")).toEqual({});
    expect(play.selected).toBe("knight");
    const ringed = play.draw(20, [], false).items;
    expect(ringed.some((i) => i.kind === "stroke" && i.tone.token === "amber" && i.closed)).toBe(
      true,
    );
    expect(play.tapCell(7)).toEqual({ move: { knight: { to: "C2" } } });
    expect(play.selected).toBeUndefined();
    // The goal's circle holds the piece's own glyph, pale.
    expect(
      ringed.some((i) => i.kind === "fill" && i.tone.token === "paper-ink" && i.alpha === 0.2),
    ).toBe(true);
    play.frameParts(["knight"]);
    settle(play, 20);
    expect(box(play.parts("en", origin), "knight").width).toBeGreaterThan(knight.width);
    // A mark on a piece rings it.
    const marks = play.draw(5000, [{ id: "bishop", kind: "highlight" }], false).items;
    expect(marks.at(-1)).toMatchObject({ kind: "stroke", tone: { token: "violet" }, closed: true });
  });

  test("dragged onto another cell goes there, from where it was let go; dragged back home, stays", () => {
    const play = laid(two, "above");
    const parts = play.parts("en", origin);
    const bishop = middle(box(parts, "bishop"));
    const a3 = middle(box(parts, "A3"));
    play.down(bishop, 0);
    expect(play.move([bishop[0] + 3, bishop[1]], 10)).toBe(false);
    expect(play.move(a3, 20)).toBe(true);
    const carried = pieceFills(play.draw(20, [], false).items);
    expect(carried.some((fill) => near(discCentre(fill), a3))).toBe(true);
    expect(play.up(30)).toEqual({ kind: "drop", piece: "bishop", index: 2 });
    const after = played(two, cells.start(two), { bishop: { to: "A3" } });
    play.show(picture(two, after), { bishop: { to: "A3" } }, true, 30);
    expect(play.moving).toBe(true);
    // It sets off from where it was let go, and stands in its cell once it has gone.
    const first = pieceFills(play.draw(31, [], false).items);
    expect(first.some((fill) => near(discCentre(fill), a3))).toBe(true);
    const end = settle(play, 31);
    expect(end - 30).toBeLessThan(SLIDE + 2 * FRAME);
    // Dragged and let go on its own cell, it makes no move.
    const home = middle(box(play.parts("en", origin), "bishop"));
    play.down(home, 1000);
    play.move([home[0] + 30, home[1]], 1010);
    play.move(home, 1020);
    expect(play.up(1030)).toBeUndefined();
    // A pointer lost while it carries one leaves it where it stands.
    play.down(home, 2000);
    play.move([home[0] + 30, home[1]], 2010);
    play.cancel();
    expect(play.up(2020)).toBeUndefined();
  });

  test("a move by a key or a handle slides the piece from its cell, a new state cuts it short", () => {
    const play = laid(two, "above");
    const after = played(two, cells.start(two), { knight: { to: "C2" } });
    play.show(picture(two, after), { knight: { to: "C2" } }, true, 0);
    expect(play.draw(FRAME, [], false).moving).toBe(true);
    play.down([1, 1], 50);
    expect(play.moving).toBe(false);
    play.show(picture(two, after), { knight: { to: "C2" } }, true, 100);
    play.reduced = true;
    expect(play.draw(110, [], false).moving).toBe(false);
  });
});

describe("paper on the canvas", () => {
  const paper = read({ sheet: { rows: 2, cols: 4 }, operations: { paper: {} } });
  const start = cells.start(paper);
  const fold = { paper: { fold: { line: "v3", lay: "right" } } } as Move;
  const folded = played(paper, start, fold);

  test("a tab lays the narrower part over, and the flap stays laid: the paper's back on top, its layers counted, the tabs at its edge", () => {
    const play = laid(paper, "above");
    const parts = play.parts("en", origin);
    const v3 = box(parts, "v3");
    expect(play.down(middle(v3), 0)).toMatchObject({ kind: "fold", side: "b" });
    play.show(picture(paper, folded), fold, true, 0);
    expect(
      play
        .draw(FRAME, [], false)
        .items.some((i) => i.kind !== "disc" && i.tone.token === "flap-line"),
    ).toBe(true);
    const end = settle(play, FRAME);
    // Laid and over, with no press and no opening.
    let open: Turn | undefined = folding();
    let full = 0;
    while (open !== undefined) {
      open = advance(open, 1 / 60).turn;
      full += FRAME;
    }
    expect(end).toBeLessThan(full);
    const items = play.draw(end + FRAME, [], false).items;
    expect(items.filter((i) => i.kind === "fill" && i.tone.token === "paper-folded")).toHaveLength(
      2,
    );
    expect(items.filter((i) => i.kind === "text" && i.text === "×2")).toHaveLength(2);
    // Where the paper left, the table shows inside a dashed outline.
    expect(
      items.filter(
        (i) => i.kind === "stroke" && i.dash !== undefined && i.tone.token === "gridline",
      ),
    ).toHaveLength(2);
    const after = play.parts("en", origin);
    expect(after?.map((p) => p.id).filter((id) => id.startsWith("v"))).toEqual(["v1", "v2"]);
    // The tab of h1 stands a cell nearer, at the folded paper's right edge.
    const shift = box(parts, "h1").x - box(after, "h1").x;
    expect(shift).toBeCloseTo(box(parts, "A4").width, 0);
  });

  test("a drag past half lays its side over, and the flap it let go stays", () => {
    const play = laid(paper, "above");
    const parts = play.parts("en", origin);
    const from = middle(box(parts, "B1"));
    const to = middle(box(parts, "B2"));
    play.down(from, 0);
    play.move(to, 20);
    const touch = play.up(30);
    expect(touch).toMatchObject({ kind: "fold", line: { name: "v1" }, side: "a" });
    const move = { paper: { fold: { line: "v1", lay: "left" } } } as Move;
    play.show(picture(paper, played(paper, start, move)), move, true, 30);
    const end = settle(play, 30);
    expect(end).toBeLessThan(3000);
  });

  test("punched and opened, shows each punch", () => {
    const punched = played(paper, folded, { paper: { punch: { cell: "A3" } } } as Move);
    const play = new TablePlay(picture(paper, punched), "above");
    play.resize(SCREEN);
    const items = play.draw(0, [], false).items;
    expect(
      items.filter((i) => i.kind === "fill" && i.tone.token === "stage").length,
    ).toBeGreaterThan(1);
  });
});

describe("the table of numbers on the canvas", () => {
  const vector = (file: string) =>
    JSON.parse(readFileSync(new URL(`../../kinds/cells/vectors/${file}`, import.meta.url), "utf8"));
  const sums = read(vector("counter-div-56-d4-2.json").scene);
  const lemons = read(vector("sieve-div-56-d3-2.json").scene);
  const texts = (items: readonly Item[]) =>
    items.filter((i): i is Extract<Item, { kind: "text" }> => i.kind === "text");

  test("each cell holds its number, none a hole, and the sieve's widths and what it crossed out", () => {
    const holed = read({
      sheet: { rows: 2, cols: 3, numbers: { first: 10 }, holes: ["A2"] },
      operations: {},
    });
    const shown = picture(holed, cells.start(holed));
    expect(shown.places.map((p) => p.number)).toEqual([10, undefined, 12, 13, 14, 15]);
    expect(shown.places.every((p) => !p.crossed && p.width === undefined)).toBe(true);
    expect(placeLabel(shown.places[0] as never, shown, "en")).toBe("A1, number 10");
    expect(placeLabel(shown.places[0] as never, shown, "ru")).toBe("A1, число 10");

    const start = picture(lemons, cells.start(lemons));
    expect(start.places.filter((p) => p.width === "open").map((p) => p.number)).toEqual([
      2, 3, 4, 5, 6,
    ]);
    const after = picture(lemons, played(lemons, cells.start(lemons), { sieve: { by: 3 } }));
    expect(after.places[2]).toMatchObject({ number: 3, crossed: true, width: "counted" });
    expect(after.places[3]).toMatchObject({ number: 4, crossed: false });
    expect(after.places[4]).toMatchObject({ number: 5, crossed: true });
    expect(placeLook(after.places[4] as never, after.pieces)).not.toBe(
      placeLook(start.places[4] as never, start.pieces),
    );
    expect(placeLabel(after.places[2] as never, after, "en")).toBe(
      "A3, number 3, crossed out, counted out by it",
    );
    expect(placeLabel(start.places[1] as never, start, "ru")).toBe(
      "A2, число 2, решето отсчитывает по нему",
    );
    // A state whose widths are none of the scene's counts none out.
    const odd = picture(lemons, { ...cells.start(lemons), sieve: [7] });
    expect(odd.places.some((p) => p.crossed)).toBe(false);
    // The cell whose number the goal asks is outlined as the goal's.
    const found = read(vector("number-div-56-d2-2.json").scene);
    const asked = picture(found, cells.start(found));
    expect(asked.places.filter((p) => p.goal).map((p) => p.name)).toEqual(["M5"]);
    expect(placeLabel(asked.places[88] as never, asked, "en")).toBe(
      "M5, number 89, the cell asked",
    );
    expect(placeLabel(asked.places[88] as never, asked, "ru")).toBe("M5, число 89, искомая клетка");
  });

  test("a number reads in the ink of its paint, muted where crossed out, a mark's own number aside", () => {
    const marked = read({
      sheet: {
        rows: 1,
        cols: 3,
        numbers: { first: 1 },
        marks: { A1: { color: "blue", number: 7 }, A2: { number: 5 } },
      },
      operations: { sieve: { by: [2] } },
    });
    const shown = picture(marked, played(marked, cells.start(marked), { sieve: { by: 2 } }));
    expect(written(shown, 0)).toEqual({ text: "1", token: "on-blue", crossed: true });
    expect(written(shown, 1)).toEqual({ text: "2", token: "paper-ink" });
    expect(written(shown, 2)).toEqual({ text: "3", token: "paper-muted", crossed: true });
    expect(aside(shown, 0)).toEqual({ text: "7", token: "on-blue" });
    expect(aside(shown, 1)).toEqual({ text: "5", token: "paper-ink" });
    expect(aside(shown, 2)).toBeUndefined();
    const items = laid(marked, "above").draw(0, [], false).items;
    const words = texts(items).map((t) => t.text);
    expect(words).toEqual(expect.arrayContaining(["1", "2", "3", "7", "5"]));
    // The width 2 ringed, dashed while still to count.
    expect(
      items.some(
        (i) => i.kind === "stroke" && i.tone.token === "piece" && i.closed && i.dash !== undefined,
      ),
    ).toBe(true);
    const crossed = laid(marked, "above");
    crossed.show(shown, { sieve: { by: 2 } }, false, 0);
    const after = crossed.draw(10, [], false).items;
    expect(
      after.some((i) => i.kind === "stroke" && i.tone.token === "paper-muted" && !i.closed),
    ).toBe(true);
    expect(
      after.some(
        (i) => i.kind === "stroke" && i.tone.token === "piece" && i.closed && i.dash === undefined,
      ),
    ).toBe(true);
    // A number crossed out keeps its stroke on a flap as it turns: 2 stays, 4 turns over v3.
    const folds = read({
      sheet: { rows: 1, cols: 4, numbers: { first: 1 } },
      operations: { sieve: { by: [2], left: 1 }, fold: { color: "red" } },
    });
    const sieved = played(folds, cells.start(folds), { sieve: { by: 2 } });
    const turning = new TablePlay(picture(folds, sieved), "above");
    turning.resize(SCREEN);
    turning.draw(0, [], false);
    const folded = played(folds, sieved, { fold: { line: "v3" } });
    turning.show(picture(folds, folded), { fold: { line: "v3" } }, true, 0);
    const strikes = (now: number) =>
      turning
        .draw(now, [], false)
        .items.filter((i) => i.kind === "stroke" && i.tone.token === "paper-muted" && !i.closed)
        .length;
    expect(strikes(FRAME)).toBe(2);
  });

  test("a number keeps the least size, and a long one is narrowed to its cell", () => {
    const m = [0.2, 0, 0, 0.2, 50, 50] as const;
    expect(cellNumber("7", m, 45, 1)).toEqual({ matrix: m, size: 50 });
    const wide = cellNumber("10675", m, 45, 1);
    expect(wide.size).toBe(50);
    expect(wide.matrix[0] * wide.size * 0.62 * 5).toBeCloseTo(86 * 0.2, 6);
    expect(wide.matrix[3]).toBe(0.2);
    // A mark's number in the corner has a room of its own.
    const corner = cellNumber("12", m, 24, 1, 42);
    expect(corner.matrix[0] * corner.size * 0.62 * 2).toBeCloseTo(42 * 0.2, 6);
    // Every number of a table of a hundred in rows of ten, from above, no smaller than the least size.
    const hundred = read({ sheet: { rows: 10, cols: 10, numbers: { first: 1 } }, operations: {} });
    const items = laid(hundred, "above").draw(0, [], false).items;
    const numbers = texts(items).filter((t) => /^[0-9]+$/.test(t.text) && t.weight === "700");
    expect(numbers.map((t) => t.text)).toEqual(
      expect.arrayContaining(Array.from({ length: 100 }, (_, i) => String(i + 1))),
    );
    for (const t of numbers) {
      expect(t.size * Math.hypot(t.matrix[2], t.matrix[3])).toBeGreaterThanOrEqual(
        LEAST_TEXT - 1e-6,
      );
    }
  });

  test("the counter is a ring round its number, which reads through it", () => {
    const shown = picture(sums, cells.start(sums));
    expect(ringed("counter")).toBe(true);
    expect(ringed("step")).toBe(false);
    expect(pieceSpots(shown).get("counter")).toMatchObject({ size: 0.9 });
    const play = laid(sums, "above");
    const items = play.draw(0, [], false).items;
    const ring = items.find((i) => i.kind === "fill" && i.tone.token === "piece");
    // The band's outer edge and its inner one, each closed.
    expect(ring?.kind === "fill" && ring.points.length).toBe(66);
    expect(items.some((i) => i.kind === "fill" && i.tone.token === "piece-glyph")).toBe(false);
    expect(play.tapCell(0, "counter")).toEqual({});
    const chosen = play.draw(10, [], false).items;
    expect(chosen.some((i) => i.kind === "stroke" && i.tone.token === "amber")).toBe(true);
  });

  test("the counter counts its way along the reading order, out past a row's end and into the next", () => {
    const [rows, cols] = [2, 3];
    const at = (from: number, to: number, t: number) => countedAt(rows, cols, from, to, t);
    expect(at(1, 5, 0)).toEqual([0, 0.5, 0]);
    expect(at(1, 5, 1)).toEqual([1, -0.5, 0]);
    // Half a cell past the row's last, then half a cell before the next row's first; at the
    // turn, half a cell past the sheet's edge.
    expect(at(1, 5, 1.25 / 4)).toEqual([1.5, 0.5, 0]);
    expect(at(1, 5, 1.499 / 4)[0]).toBeCloseTo(1.998, 6);
    expect(at(1, 5, 1.75 / 4)).toEqual([-1.5, -0.5, 0]);
    // Back the other way, out before the row's first and in past the row above's end.
    expect(at(4, 0, 1.25 / 4)).toEqual([-1.5, -0.5, 0]);
    expect(at(4, 0, 1.75 / 4)).toEqual([1.5, 0.5, 0]);
    expect(slideTime(false, 0, 20)).toBe(SLIDE);
    expect(slideTime(true, 0, 1)).toBe(SLIDE);
    expect(slideTime(true, 0, 3)).toBe(SLIDE + 2 * COUNT_STEP);
    expect(slideTime(true, 0, 100)).toBe(COUNT_LONGEST);

    const play = laid(sums, "above");
    const after = played(sums, cells.start(sums), { counter: { to: "C3" } });
    play.show(picture(sums, after), { counter: { to: "C3" } }, true, 0);
    const ringAt = (now: number) => {
      const ring = play
        .draw(now, [], false)
        .items.find((i) => i.kind === "fill" && i.tone.token === "piece");
      return ring?.kind === "fill" ? Math.max(...ring.points.map((p) => p[0])) : Number.NaN;
    };
    // On its way it reaches past the sheet's right edge, beyond where it ends.
    let farthest = ringAt(1);
    let now = 1;
    while (play.moving && now < 5000) {
      now += FRAME;
      farthest = Math.max(farthest, ringAt(now));
    }
    expect(now).toBeLessThan(slideTime(true, 0, 8) + 3 * FRAME);
    expect(farthest).toBeGreaterThan(ringAt(now) + 1);
    // Dragged there, it slides straight from where it was let go.
    const drag = laid(sums, "above");
    const parts = drag.parts("en", origin);
    const from = middle(box(parts, "counter"));
    const to = middle(box(parts, "B1"));
    drag.down(from, 0);
    drag.move([from[0], from[1] + 20], 10);
    drag.move(to, 20);
    expect(drag.up(30)).toEqual({ kind: "drop", piece: "counter", index: 3 });
    const moved = played(sums, cells.start(sums), { counter: { to: "B1" } });
    drag.show(picture(sums, moved), { counter: { to: "B1" } }, true, 30);
    expect(settle(drag, 30) - 30).toBeLessThan(SLIDE + 2 * FRAME);
  });

  test("the arrows go on in the reading order, as the numbers do", () => {
    const shown = picture(sums, cells.start(sums));
    expect(arrow(shown, 2, "ArrowRight")).toBe(3);
    expect(arrow(shown, 3, "ArrowLeft")).toBe(2);
    expect(arrow(shown, 0, "ArrowLeft")).toBe(0);
    expect(arrow(shown, 29, "ArrowRight")).toBe(29);
    expect(arrow(shown, 2, "ArrowDown")).toBe(5);
  });
});

describe("the path on the canvas", () => {
  const route = read({
    sheet: { rows: 3, cols: 3, walls: [["B2", "C2"]] },
    operations: { path: { from: "A1" } },
    goal: { path_closed: {} },
  });
  const ends = read({
    sheet: { rows: 3, cols: 3 },
    operations: { path: { from: "A1", directions: ["right", "down"] } },
    goal: { path_count: { cell: "C3", through: ["B2"] } },
  });
  const bands = (items: readonly Item[]) =>
    items.filter((i) => i.kind === "fill" && i.tone.token === "piece" && i.points.length === 18);
  const hollows = (items: readonly Item[]) =>
    items.filter((i) => i.kind === "fill" && i.tone.token === "paper" && i.points.length === 32);
  // What the drawing does with a touch: each step played by the rules until one is refused, the
  // state then laid again as it was; a step back by the shell's undo, the state before laid.
  function drive(
    play: TablePlay,
    scene: Scene,
    states: State[],
    touch: ReturnType<TablePlay["move"]>,
    now: number,
  ): void {
    if (typeof touch !== "object") throw new Error("no touch");
    if (touch.kind === "back") {
      states.pop();
      play.show(picture(scene, states.at(-1) as State), undefined, true, now);
      return;
    }
    if (touch.kind !== "path") throw new Error(touch.kind);
    for (const index of touch.to) {
      const move = { path: { to: play.picture.places[index]?.name as string } };
      const next = cells.play(scene, states.at(-1) as State, move, { version: 0, seed: "0" });
      if (!next.ok) {
        play.show(play.picture, undefined, false, now);
        return;
      }
      states.push(next.state);
      play.show(picture(scene, next.state), move, true, now);
    }
  }

  test("steps along a row or a column of the end, onto each cell once the point is a fifth into it", () => {
    // From B2's middle, the plane's x to the right and its y toward the far edge.
    expect(pathSteps(3, 3, 4, [0.69, 0, 0])).toEqual([]);
    expect(pathSteps(3, 3, 4, [0.71, 0.4, 0])).toEqual([5]);
    expect(pathSteps(3, 3, 4, [-0.71, 0, 0])).toEqual([3]);
    expect(pathSteps(3, 3, 4, [0, 0.71, 0])).toEqual([1]);
    expect(pathSteps(3, 3, 4, [0, -0.71, 0])).toEqual([7]);
    // Past a corner, none; quick along a row, every cell passed, kept to the sheet.
    expect(pathSteps(3, 3, 4, [0.9, 0.6, 0])).toEqual([]);
    expect(pathSteps(3, 3, 0, [1.8, 1, 0])).toEqual([1, 2]);
    expect(pathSteps(3, 3, 0, [4, 1, 0])).toEqual([1, 2]);
  });

  test("is a band through its cells' middles from a dot, its end a hollow disc; a closed route has none", () => {
    const shown = picture(route, { marks: {}, path: ["A1", "A2", "B2"] });
    expect(shown.path).toEqual({ cells: [0, 1, 4], closed: false });
    expect(shown.pieces).toEqual([{ name: "path", cell: 4 }]);
    expect(shown.places.filter((p) => p.onPath).map((p) => p.name)).toEqual(["A1", "A2", "B2"]);
    expect(pieceSpots(shown).get("path")).toMatchObject({ at: [0, 0, 0], size: PATH_END });
    const play = new TablePlay(shown, "above");
    play.resize(SCREEN);
    const items = play.draw(0, [], false).items;
    expect(bands(items)).toHaveLength(2);
    expect(hollows(items)).toHaveLength(1);
    expect(play.parts("en", origin)?.find((p) => p.id === "path")?.label).toBe("Path's end on B2");
    expect(placeLabel(shown.places[1] as Place, shown, "ru")).toBe("A2, на пути");
    const closed = picture(route, { marks: {}, path: ["A1", "A2", "B2", "B1", "A1"] });
    expect(closed.path?.closed).toBe(true);
    expect(closed.pieces).toEqual([]);
    play.show(closed, { path: { to: "A1" } }, true, 10);
    const shut = play.draw(20, [], false).items;
    expect(bands(shut)).toHaveLength(4);
    expect(hollows(shut)).toHaveLength(0);
    // A run straight on is one band; a step not yet under way keeps its point.
    play.show(picture(route, { marks: {}, path: ["A1", "A2", "A3", "B3"] }), undefined, false, 30);
    expect(bands(play.draw(40, [], false).items)).toHaveLength(2);
    expect(
      corners([
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 0],
      ]),
    ).toHaveLength(3);
    // A state whose path the rules never draw shows none, its end off the sheet.
    const astray = picture(route, { marks: {}, path: ["B1"] });
    expect(astray.path).toBeUndefined();
    expect(astray.pieces).toEqual([{ name: "path" }]);
  });

  test("outlines the cell the path is to end on, and dashed the one it is to pass", () => {
    const shown = picture(ends, cells.start(ends));
    expect(shown.aim).toBe("end");
    expect(shown.places[8]).toMatchObject({ goal: true, through: false });
    expect(shown.places[4]).toMatchObject({ goal: false, through: true });
    expect(placeLabel(shown.places[8] as Place, shown, "en")).toBe("C3, the path to end here");
    expect(placeLabel(shown.places[4] as Place, shown, "en")).toBe("B2, the path to pass here");
    const items = laid(ends, "above").draw(0, [], false).items;
    const dashed = items.filter(
      (i) => i.kind === "stroke" && i.tone.token === "violet" && i.dash !== undefined,
    );
    expect(dashed).toHaveLength(1);
  });

  test("a step by a tap or a handle takes its end on to the cell, the line growing with it", () => {
    const play = laid(route, "above");
    const after = played(route, cells.start(route), { path: { to: "A2" } });
    play.show(picture(route, after), { path: { to: "A2" } }, true, 0);
    const tip = (now: number) => {
      const band = bands(play.draw(now, [], false).items)[0];
      return band?.kind === "fill" ? Math.max(...band.points.map((p) => p[0])) : Number.NaN;
    };
    const early = tip(FRAME);
    expect(play.moving).toBe(true);
    const end = settle(play, FRAME);
    expect(end).toBeLessThan(SLIDE + 3 * FRAME);
    expect(tip(end)).toBeGreaterThan(early + 10);
  });

  test("a drag from its end draws it on cell by cell, asks a step once, and drawn back takes back its own steps", () => {
    const play = laid(route, "above");
    const states: State[] = [cells.start(route)];
    const parts = play.parts("en", origin);
    const at = (id: string) => middle(box(parts, id));
    const a1 = at("path");
    expect(play.down(a1, 0)).toBeUndefined();
    expect(play.move([a1[0] + 3, a1[1]], 5)).toBe(false);
    const along = play.move(at("A3"), 10);
    expect(along).toEqual({ kind: "path", to: [1, 2] });
    drive(play, route, states, along, 10);
    expect(play.picture.path?.cells).toEqual([0, 1, 2]);
    // Laid at once, so that the end keeps up with the finger.
    expect(play.moving).toBe(false);
    expect(play.move(at("A3"), 15)).toBe(false);
    const down = play.move(at("B3"), 20);
    expect(down).toEqual({ kind: "path", to: [5] });
    drive(play, route, states, down, 20);
    // Back onto the cell before the end: its step taken back, and the one before it.
    const back = play.move(at("A3"), 30);
    expect(back).toEqual({ kind: "back" });
    drive(play, route, states, back, 30);
    expect(play.picture.path?.cells).toEqual([0, 1, 2]);
    drive(play, route, states, play.move(at("A2"), 40), 40);
    drive(play, route, states, play.move(at("B2"), 50), 50);
    expect(play.picture.path?.cells).toEqual([0, 1, 4]);
    // A step the rules refuse, through the wall, leaves the drag drawing, and is asked once.
    const wall = play.move(at("C2"), 60);
    expect(wall).toEqual({ kind: "path", to: [7] });
    drive(play, route, states, wall, 60);
    expect(play.picture.path?.cells).toEqual([0, 1, 4]);
    expect(play.move([at("C2")[0] + 2, at("C2")[1]], 65)).toBe(false);
    drive(play, route, states, play.move(at("A2"), 70), 70);
    drive(play, route, states, play.move(at("A1"), 80), 80);
    expect(play.picture.path?.cells).toEqual([0]);
    expect(play.move(at("A1"), 85)).toBe(false);
    expect(play.up(90)).toBeUndefined();
    // A drag drew no step back past its own: onto a visited cell is a step for the rules to refuse.
    const a2 = played(route, cells.start(route), { path: { to: "A2" } });
    play.show(picture(route, a2), { path: { to: "A2" } }, false, 100);
    const again = play.parts("en", origin);
    play.down(middle(box(again, "path")), 110);
    expect(play.move(middle(box(again, "A1")), 120)).toEqual({ kind: "path", to: [0] });
    // A step the drag did not ask, the tutor's, ends it: drawn back, it takes back nothing.
    const tutor = played(route, a2, { path: { to: "B2" } });
    play.show(picture(route, tutor), { path: { to: "B2" } }, true, 130);
    expect(play.move(middle(box(again, "A2")), 140)).toBe(false);
    // So does any other change of the state.
    play.down(middle(box(again, "B2")), 200);
    expect(play.move(middle(box(again, "C2")), 210)).toEqual({ kind: "path", to: [7] });
    play.show(picture(route, { marks: {}, path: ["A1", "B1"] }), undefined, false, 220);
    expect(play.move(middle(box(again, "A3")), 230)).toBe(false);
  });

  test("a quick drag stops at a step refused, and asks it no more; a drag that asks none is a tap", () => {
    const walled = read({
      sheet: { rows: 1, cols: 4, walls: [["A2", "A3"]] },
      operations: { path: { from: "A1" } },
    });
    const play = laid(walled, "above");
    const states: State[] = [cells.start(walled)];
    const parts = play.parts("en", origin);
    const at = (id: string) => middle(box(parts, id));
    play.down(at("A1"), 0);
    const quick = play.move(at("A4"), 10);
    expect(quick).toEqual({ kind: "path", to: [1, 2, 3] });
    drive(play, walled, states, quick, 10);
    expect(play.picture.path?.cells).toEqual([0, 1]);
    expect(play.move([at("A4")[0] - 2, at("A4")[1]], 20)).toBe(false);
    expect(play.up(30)).toBeUndefined();
    // A finger that drifts on the end past a tap's slop but steps nowhere chooses it.
    const end = at("A2");
    play.down(end, 100);
    expect(play.move([end[0] + 12, end[1]], 110)).toBe(false);
    expect(play.up(120)).toEqual({ kind: "cell", index: 1, piece: "path" });
  });

  test("a drag from a cell off the path's end draws nothing", () => {
    const play = laid(route, "above");
    const parts = play.parts("en", origin);
    play.down(middle(box(parts, "B2")), 0);
    expect(play.move(middle(box(parts, "B3")), 10)).toBe(false);
    expect(play.up(20)).toBeUndefined();
  });
});
