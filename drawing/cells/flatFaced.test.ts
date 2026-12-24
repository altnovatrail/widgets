// A figure that faces a way on the flat panel of cells: the pointer at the side it faces beside its
// look, upright, in the middle of a free cell and in the corner across from the cell's thing, which
// gives way to it; its turn, which swings
// the pointer the short way round, and its step; the walk of an option's program; the glyphs and
// the words of commands, in English and Russian; the showings of the goal of what it faces; and
// an empty command filled by two taps.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import type { Box } from "../frame.ts";
import { middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import {
  FACED,
  facesWay,
  type Gliding,
  givenWay,
  glideOf,
  optionWalk,
  walkerBox,
  walkersOf,
  wayOf,
} from "./flatFigure.ts";
import { tap } from "./flatGesture.ts";
import { type FlatShowing, moveParts, placeShown, shownFigures } from "./flatShowing.ts";
import { arrowFigure, commandFigure, undoesCommands } from "./flatStrip.ts";
import { CORNERED } from "./flatThings.ts";
import { arrowLabel, flatTapSaid, framedLabel } from "./text.ts";

const play: Move = { strip: {} };
const times = (n: number): readonly Move[] => Array.from({ length: n }, () => play);
const key = named("paths-3-key");
const l = flatLayout(key, PANEL);

/** The stamps of the figure at a state, its pointer and its look. */
const figure = (scene: Scene, state: State, gliding?: Gliding) =>
  flatShown(scene, state, flatLayout(scene, PANEL), undefined, undefined, 1, gliding).stamps.filter(
    (stamp) => stamp.look.endsWith("flat-figure"),
  );
const centre = (box: { x: number; y: number; width: number; height: number }) => [
  box.x + box.width / 2,
  box.y + box.height / 2,
];

describe("a figure that faces a way", () => {
  test("stands in its cell's middle, its look against the side behind it and the pointer before it", () => {
    const [pointer, look] = figure(key, kind.start(key));
    const cell = l.cells[12];
    if (pointer === undefined || look === undefined || cell === undefined) throw new Error("none");
    expect(pointer.box.width).toBe(cell.width - 2 * FACED.inset);
    expect(pointer.within).toBeUndefined();
    expect(within(pointer.box, cell)).toBe(true);
    // It faces up, so its look stands lower than the middle, and upright.
    expect(centre(look.box)[0]).toBeCloseTo(centre(cell)[0] as number);
    expect(look.box.y + look.box.height).toBeCloseTo(pointer.box.y + pointer.box.height);
    expect(look.within).toBeUndefined();
    // After a step and a turn to the right it faces right, on the same cell as after the step.
    const [turned, beside] = figure(key, stateAfter(key, ...times(2)));
    expect(turned?.within).toBe("rotate(90 50 50)");
    expect(beside?.box.x).toBeCloseTo(turned?.box.x ?? 0);
    expect(walkersOf(key, stateAfter(key, ...times(2)))).toMatchObject([
      { cell: 7, faces: "right" },
    ]);
  });

  test("stands in the corner of a cell that holds a thing, so that the thing shows", () => {
    const end = stateAfter(key, ...times(7));
    const [walker] = walkersOf(key, end);
    const cell = l.cells[19];
    if (walker === undefined || cell === undefined) throw new Error("none");
    const box = walkerBox(key.sheet, walker, cell, l.thing);
    expect(box.width).toBe(Math.round(cell.width * FACED.corner));
    expect(box.x + box.width).toBe(cell.x + cell.width - 1);
  });

  test("sends the thing it stands on, smaller, to the corner across from it and back as it goes", () => {
    const things = (state: State, gliding?: Gliding) =>
      flatShown(key, state, l, undefined, undefined, 1, gliding).things;
    // In reading order: the cup on C5, the book, the umbrella and the ball on D5.
    const free = things(kind.start(key));
    expect(free).toHaveLength(4);
    expect(free.every((stamp) => stamp.box.width === l.thing)).toBe(true);
    expect(l.stamps.some((stamp) => stamp.look === "thing")).toBe(false);
    const cell = l.cells[14];
    if (cell === undefined) throw new Error("none");
    const [cup, ...others] = things(stateAfter(key, ...times(6)));
    const side = Math.round(cell.width * CORNERED.share);
    expect(cup?.box).toEqual({
      x: cell.x + CORNERED.inset,
      y: cell.y + CORNERED.inset,
      width: side,
      height: side,
    });
    expect(others).toEqual(free.slice(1));
    // Half way from C5 to D5 the cup is half way back and the ball half way there.
    const [six, end] = [stateAfter(key, ...times(6)), stateAfter(key, ...times(7))];
    const glide = { ...(glideOf(key, six, end) as Gliding), share: 0.5 };
    const half = things(end, glide);
    expect(half[0]?.box.width).toBe((l.thing + side) / 2);
    expect(half[3]?.box.width).toBe((l.thing + side) / 2);
    expect([...givenWay(walkersOf(key, end), { ...glide, share: 0.25 })]).toEqual([
      [19, 0.25],
      [14, 0.75],
    ]);
  });

  test("leaves the things to the layout where no figure faces a way", () => {
    const plain = named("paths-2-riddle");
    expect(facesWay(plain)).toBe(false);
    expect(flatShown(plain, kind.start(plain), flatLayout(plain, PANEL)).things).toEqual([]);
    expect(givenWay(walkersOf(plain, kind.start(plain)))).toEqual(new Map());
    expect(facesWay(named("paths-3-riddle"))).toBe(true);
    const swan = named("paths-cells-swan-seven-runs");
    expect(flatShown(swan, kind.start(swan), flatLayout(swan, PANEL)).things).toHaveLength(5);
  });

  test("swings its pointer the short way round as it turns, and goes over as it steps", () => {
    const [one, two, three] = [1, 2, 3].map((n) => stateAfter(key, ...times(n))) as State[];
    const turn = glideOf(key, one as State, two as State);
    expect(turn).toEqual({ part: "figure", from: 7, to: 7, trail: false, faced: "up" });
    const half = figure(key, two as State, { ...(turn as Gliding), share: 0.5 });
    expect(half[0]?.within).toBe("rotate(45 50 50)");
    expect(glideOf(key, two as State, three as State)).toMatchObject({ from: 7, to: 8 });
    // From left to up the pointer goes on by a quarter, never back by three.
    const round = read({
      sheet: { rows: 2, cols: 2 },
      view: "flat",
      operations: {
        strip: { from: "B1", faces: "left", figure: { picture: "robot" }, arrows: ["turn-right"] },
      },
    });
    const [start, up] = [kind.start(round), stateAfter(round, play)];
    const glide = { ...(glideOf(round, start, up) as Gliding), share: 0.5 };
    expect(figure(round, up, glide)[0]?.within).toBe("rotate(315 50 50)");
    const back = { ...(glideOf(round, up, start) as Gliding), share: 0.5 };
    expect(figure(round, start, back)[0]?.within).toBe("rotate(-45 50 50)");
  });

  test("walks an option's program, turning where it stands, its way each cell once", () => {
    const fork = named("paths-3-fork");
    const walked = stateAfter(fork, { walk_option: { option: "b" } });
    expect(optionWalk(fork, walked)?.way).toHaveLength(7);
    expect(wayOf(fork, walked)).toEqual([18, 13, 8, 7, 6]);
    expect(walkersOf(fork, walked)).toMatchObject([{ cell: 6, faces: "down" }]);
    // Three commands in: two steps and the turn.
    expect(walkersOf(fork, walked, 3.2 / 7)).toMatchObject([{ cell: 8, faces: "left" }]);
    expect(walkersOf(fork, kind.start(fork))).toMatchObject([{ cell: 18, faces: "up" }]);
  });
});

describe("commands on the strip", () => {
  test("are drawn in looks of their own, no arrow of the page's, a turn to the right the left one mirrored", () => {
    expect(commandFigure("step")).toEqual({ ...arrowFigure("up"), look: "command step" });
    expect(commandFigure("turn-left").look).toBe("command turn");
    const [step, turn] = l.stamps.filter((stamp) => stamp.look === "strip-arrow");
    expect(step?.figures).toEqual([commandFigure("step")]);
    expect(turn).toMatchObject({
      figures: [commandFigure("turn-left")],
      within: "translate(100 0) scale(-1 1)",
    });
  });

  test("are said as commands, and the figure by its cell and the way it faces", () => {
    const parts = flatParts(key, stateAfter(key, ...times(2)), l, "en");
    const part = (id: string) => parts.find((p) => p.id === id);
    expect(part("arrow-1-2")?.label).toBe("command 2 of frame 1, turn right");
    expect(part("arrow-2")?.label).toBe("command 2, step");
    expect(part("strip-play")?.label).toBe("Next command");
    expect(part("figure")?.look).toBe("B3, facing right");
    const ended = flatParts(key, stateAfter(key, ...times(7)), l, "ru");
    expect(ended.find((p) => p.id === "strip-play")?.look).toBe("нет команды");
    expect(ended.find((p) => p.id === "figure")?.look).toBe("D5, смотрит вниз");
    expect(arrowLabel(2, "turn-left", "ru", true)).toBe("команда 2, поворот налево");
    expect(framedLabel(1, 3, "step", "ru", true)).toBe("команда 3 рамки 1, шаг");
    const said = (refused: string, lang: "en" | "ru") =>
      flatTapSaid({ move: play }, "", refused, lang, true, true);
    expect(said("wall", "en")).toBe("A wall is in the way of the next step.");
    expect(said("done", "ru")).toBe("Все команды выполнены.");
    expect(flatTapSaid({ said: "first" }, "", undefined, "en", true, true)).toBe(
      "Tap an empty command of the strip first.",
    );
  });

  test("have the learner's undo over them where ▶ plays them, and nowhere else", () => {
    expect(undoesCommands(key)).toBe(true);
    // Only shown, the options' alone, a strip of the page's arrows, and no strip.
    for (const other of [
      "paths-3-fork-end",
      "paths-3-fork",
      "paths-key-strip",
      "positions-riddle",
    ]) {
      expect(undoesCommands(named(other)), other).toBe(false);
    }
  });

  test("fill an empty one by two taps", () => {
    const gap = named("paths-3-gap");
    const laid = flatLayout(gap, PANEL);
    const [empty, right] = [laid.strip?.items[1]?.box, laid.strip?.box?.cells[1]];
    if (empty === undefined || right === undefined) throw new Error("none");
    const chosen = tap(gap, laid, middle(empty), middle(empty), null);
    expect(chosen).toEqual({ arrow: 2, said: "picked" });
    const put = tap(gap, laid, middle(right), middle(right), 2);
    expect(put?.move).toEqual({ strip: { fill: { at: 2, arrow: "turn-right" } } });
    expect(moveParts(gap, put?.move as Move)).toEqual(["arrow-2", "box-turn-right"]);
    expect(walkersOf(gap, kind.start(gap))).toMatchObject([{ faces: "up" }]);
  });
});

test("the way of a program numbers its steps and no turn, and its answer is what it faces", () => {
  const faces = named("paths-3-faces");
  expect(placeShown(faces, "way")).toEqual({ way: [15, 10, 11, 12, 7] });
  expect(placeShown(faces, "answer")).toEqual({ answer: [2] });
  expect(placeShown(key, "answer")).toEqual({ answer: [19] });
  // What it faces two cells away, and the end of a frame's first run.
  expect(placeShown(named("paths-cells-dolphin-last-look"), "answer")).toEqual({ answer: [6] });
  const run = named("strip-done");
  expect([placeShown(run, "way"), placeShown(run, "answer")]).toEqual([
    { way: [7, 8] },
    { answer: [8] },
  ]);
  // A frame's run that ends with a turn: the robot stands on that cell a command too early.
  const turned = read({
    sheet: { rows: 2, cols: 2 },
    view: "flat",
    operations: {
      strip: {
        from: "B1",
        faces: "up",
        figure: { picture: "robot" },
        arrows: ["step", "turn-right", "step"],
      },
    },
    goal: { strip_done: { arrows: 2 } },
  });
  expect([placeShown(turned, "way"), placeShown(turned, "answer")]).toEqual([
    { way: [0] },
    "nothing-to-show",
  ]);
});

test("the way's number keeps off the thing that gave way to the robot, in the other upper corner", () => {
  const state = stateAfter(key, ...times(6));
  const parts = flatParts(key, state, l, "en");
  const pills = (given: ReadonlySet<number>) => {
    const asked = { lesson: undefined, highlights: [], names: false, given };
    const showing = placeShown(key, "way") as FlatShowing;
    return shownFigures(key, l, parts, { ...asked, showing })
      .under.filter((drawn) => drawn.look === "way-pill")
      .map((drawn) => drawn as unknown as Box);
  };
  const given = new Set(givenWay(walkersOf(key, state)).keys());
  expect([...given]).toEqual([14]);
  const [free, moved] = [pills(new Set()), pills(given)];
  const cell = l.cells[14] as Box;
  const cup = flatShown(key, state, l).things[0]?.box as Box;
  expect(moved.filter((box, i) => box.x !== free[i]?.x)).toHaveLength(1);
  const pill = moved.find((box, i) => box.x !== free[i]?.x) as Box;
  expect(pill.x).toBeGreaterThanOrEqual(cup.x + cup.width);
  expect(pill.x + pill.width).toBeLessThanOrEqual(cell.x + cell.width);
});
