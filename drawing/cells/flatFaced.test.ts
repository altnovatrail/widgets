// A figure that faces a way on the flat panel of cells: the pointer at the side it faces beside its
// look, upright, in the middle of a free cell and in the corner over a thing; its turn, which swings
// the pointer the short way round, and its step; the walk of an option's program; the glyphs and
// the words of commands, in English and Russian; the showings of the goal of what it faces; and
// an empty command filled by two taps.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import {
  FACED,
  type Gliding,
  glideOf,
  optionWalk,
  walkerBox,
  walkersOf,
  wayOf,
} from "./flatFigure.ts";
import { tap } from "./flatGesture.ts";
import { moveParts, placeShown } from "./flatShowing.ts";
import { arrowFigure, commandFigure } from "./flatStrip.ts";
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
  test("are drawn as no arrow of the page is, a turn to the right the left one mirrored", () => {
    expect(commandFigure("step")).not.toEqual(arrowFigure("up"));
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
});
