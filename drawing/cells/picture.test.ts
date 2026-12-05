import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Scene } from "../../kinds/cells/kind.ts";
import { registry } from "../../kinds/cells/registry.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { type Place, paperExtent, picture, placeLook } from "./picture.ts";
import { written } from "./tableNumbers.ts";
import { layersText } from "./tablePaper.ts";
import {
  language,
  lineLabel,
  pieceLabel,
  placeLabel,
  refusal,
  rest,
  room,
  rowLetter,
  tapWords,
  text,
} from "./text.ts";
import { cellsWidget } from "./widget.ts";

function read(input: unknown): Scene {
  const read = cells.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}

const vector = (file: string) =>
  JSON.parse(readFileSync(new URL(`../../kinds/cells/vectors/${file}`, import.meta.url), "utf8"));

describe("the picture of a scene", () => {
  test("lays each place with its mark, the holes and the goal's cells", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3, holes: ["B2"], marks: { A1: { color: "red", number: 7 } } },
      operations: { paint: { color: "red" } },
      goal: { cells_painted: { cells: ["A3", "B3"], color: "red" } },
    });
    const shown = picture(scene, cells.start(scene));
    expect(shown.places.map((p) => p.name)).toEqual(["A1", "A2", "A3", "B1", "B2", "B3"]);
    expect(shown.places[0]).toMatchObject({
      paper: "flat",
      layers: 1,
      mark: { color: "red", number: 7 },
    });
    expect(shown.places[4]).toMatchObject({ hole: true, paper: "none", layers: 0 });
    expect(shown.places.filter((p) => p.goal).map((p) => p.name)).toEqual(["A3", "B3"]);
    expect(shown).toMatchObject({
      paint: "red",
      color: "red",
      turn: false,
      opened: false,
      lines: [],
    });
  });

  test("gives the lines of a fold and the walls of a maze", () => {
    const maze = read(vector("maze-enum-34-d3-8.json").scene);
    const shown = picture(maze, cells.start(maze));
    expect(shown.lines).toEqual([]);
    expect(shown.walls).toContainEqual({ row: 0, col: 0, below: false });
    expect(shown.pieces).toEqual([{ name: "step", cell: 0 }]);
    expect(shown.places[15]?.targets).toEqual(["step"]);
    const fold = read(vector("fold-4x4-a1.json").scene);
    expect(picture(fold, cells.start(fold)).edge).toEqual({ top: 0, right: 4 });
    // A row and a column of holes along the sheet's edge leave the tabs beyond the sheet.
    const holed = read({
      sheet: {
        rows: 3,
        cols: 3,
        holes: ["A1", "A2", "A3", "B3", "C3"],
        marks: { B1: { color: "red" } },
      },
      operations: { fold: { color: "red" } },
      goal: { cells_painted: { cells: ["C1"], color: "red" } },
    });
    expect(picture(holed, cells.start(holed)).edge).toEqual({ top: 0, right: 3 });
    expect(picture(fold, cells.start(fold)).lines.map((l) => l.name)).toEqual([
      "v1",
      "v2",
      "v3",
      "h1",
      "h2",
      "h3",
    ]);
    const walled = read({
      sheet: { rows: 2, cols: 2, walls: [["A1", "B1"]] },
      operations: { step: { cell: "A1" } },
    });
    expect(picture(walled, cells.start(walled)).walls).toEqual([{ row: 0, col: 0, below: true }]);
  });

  test("shows a piece the state puts nowhere as off the sheet", () => {
    const scene = read({ sheet: { rows: 2, cols: 2 }, operations: { knight: { cell: "A1" } } });
    const shown = picture(scene, { marks: {}, knight_at: "Z9" });
    expect(shown.pieces).toEqual([{ name: "knight" }]);
  });

  test("lays folded paper by where its cells lie, and punched paper open", () => {
    const scene = read({
      sheet: { rows: 2, cols: 4, marks: { A4: { color: "blue" } } },
      operations: { paper: {} },
    });
    const folded: State = {
      marks: { A4: { color: "blue" } },
      paper: { folded: { A1: "A2", B1: "B2", Q1: "A1", A3: "Q9" } },
    };
    const shown = picture(scene, folded);
    expect(shown.places.map((p) => [p.paper, p.layers])).toEqual([
      ["none", 0],
      ["back", 2],
      ["flat", 1],
      ["flat", 1],
      ["none", 0],
      ["back", 2],
      ["flat", 1],
      ["flat", 1],
    ]);
    expect(shown.places[3]?.mark).toEqual({ color: "blue" });
    expect(paperExtent(shown)).toEqual({ r0: 0, r1: 1, c0: 1, c1: 3 });
    // Only the lines that cross the paper as it lies, their tabs at its edge.
    expect(shown.lines.map((l) => l.name)).toEqual(["v2", "v3", "h1"]);
    expect(shown.edge).toEqual({ top: 0, right: 4 });
    const square = read({ sheet: { rows: 3, cols: 3 }, operations: { paper: {} } });
    const top = picture(square, {
      marks: {},
      paper: { folded: { A1: "B1", A2: "B2", A3: "B2", B3: "B2", C3: "C2" } },
    });
    expect(top.lines.map((l) => l.name)).toEqual(["v1", "h2"]);
    expect(top.edge).toEqual({ top: 1, right: 2 });
    const punched = picture(scene, { marks: {}, paper: { punched: ["A2", "nope"] } });
    expect(punched.opened).toBe(true);
    expect(punched.lines).toEqual([]);
    expect(punched.places.filter((p) => p.punched).map((p) => p.name)).toEqual(["A2"]);
    expect(picture(scene, { marks: {}, paper: { punched: [] } }).opened).toBe(true);
  });

  test("gives the tabs of the lines the scene's paper folds along alone, and outlines a punch's cell", () => {
    const scene = read({
      sheet: { rows: 4, cols: 4 },
      operations: { paper: { lines: ["h2", "v2"] } },
      goal: { paper_holes: { cell: "D4" } },
    });
    const shown = picture(scene, cells.start(scene));
    expect(shown.lines.map((l) => l.name)).toEqual(["v2", "h2"]);
    expect(shown.places.filter((p) => p.goal).map((p) => p.name)).toEqual(["D4"]);
    expect(shown.color).toBeUndefined();
    const anywhere = read({
      sheet: { rows: 4, cols: 4 },
      operations: { paper: {} },
      goal: { paper_holes: {} },
    });
    expect(picture(anywhere, cells.start(anywhere)).places.some((p) => p.goal)).toBe(false);
    // A drawn line on the part laid over moves with it: v5 lies along v3 once v4 is folded.
    const strip = read(vector("paper-drawn-lines.json").scene);
    const laid = { marks: {}, paper: { folded: { A5: "A4", A6: "A3" } } };
    expect(picture(strip, laid).lines.map((l) => l.name)).toEqual(["v3"]);
    expect(picture(strip, cells.start(strip)).lines.map((l) => l.name)).toEqual(["v4", "v5"]);
  });

  test("names a goal of symmetry's line and turn", () => {
    const mirror = read(vector("mirror-grid-56-d3-5.json").scene);
    expect(picture(mirror, cells.start(mirror)).mirror).toMatch(/^[vh][0-9]+$/);
    const turn = read(vector("turn-grid-56-d1-3.json").scene);
    expect(picture(turn, cells.start(turn)).turn).toBe(true);
  });

  test("marks no cell a count of the cells beside reads, which the label never names", () => {
    const garden = read(vector("beside-grid-56-d2-3.json").scene);
    const shown = picture(garden, cells.start(garden));
    expect(shown.places.filter((p) => p.goal)).toEqual([]);
    expect(shown).toMatchObject({ color: "red", aim: "paint" });
    expect(placeLabel(shown.places[1] as Place, shown, "en")).toBe("A2");
  });

  test("writes a number in the ink that reads on its paint, and the layers apart", () => {
    const scene = read({
      sheet: {
        rows: 1,
        cols: 3,
        marks: { A1: { color: "yellow", number: 3 }, A2: { number: 8 }, A3: { color: "red" } },
      },
      operations: { paint: { color: "red" } },
    });
    const shown = picture(scene, cells.start(scene));
    expect(written(shown, 0)).toEqual({ text: "3", token: "on-yellow" });
    expect(written(shown, 1)).toEqual({ text: "8", token: "paper-ink" });
    expect(written(shown, 2)).toBeUndefined();
    expect(layersText(2)).toBe("×2");
  });

  test("gives a place a look that changes with what it shows", () => {
    const scene = read(vector("pieces-hole.json").scene);
    const start = picture(scene, cells.start(scene));
    const looks = start.places.map((p) => placeLook(p, start.pieces));
    expect(new Set(looks).size).toBeGreaterThan(1);
  });

  test("gives the sides cut, each place's from the top round, and the marks of nodes and sides", () => {
    const { scene: input } = vector("cut-cases.json");
    const scene = read(input);
    const start = picture(scene, cells.start(scene));
    expect(start.cuts).toEqual([]);
    expect(start.nodeMarks).toContainEqual({ at: { v: 1, h: 1 }, mark: { color: "red" } });
    expect(start.sideMarks).toContainEqual({
      at: { vertical: false, k: 3, at: 0 },
      mark: { color: "blue", number: 3 },
    });
    const cut = picture(scene, { marks: {}, cut: ["v1:B", "h1:2", "h2:1"] });
    expect(cut.cuts).toEqual([
      { vertical: true, k: 1, at: 1 },
      { vertical: false, k: 1, at: 1 },
      { vertical: false, k: 2, at: 0 },
    ]);
    // B1: v1:B on its right, h2:1 below it; A2: h1:2 below it.
    expect(cut.places[3]?.cut).toEqual(["right", "bottom"]);
    expect(cut.places[1]?.cut).toEqual(["bottom"]);
    expect(cut.places[4]?.cut).toEqual(["top", "left"]);
    expect(placeLook(cut.places[3] as Place, [])).not.toBe(placeLook(start.places[3] as Place, []));
    expect(placeLabel(cut.places[4] as Place, cut, "en")).toBe("B2, cut: above, left");
    expect(placeLabel(cut.places[4] as Place, cut, "ru")).toBe("B2, разрез: сверху, слева");
    // Cuts the rules never make draw none.
    expect(picture(scene, { marks: {}, cut: ["h1:2", "v1:B"] }).cuts).toEqual([]);
  });

  test("gives the figures laid, each by its cells, and the cells they cover, which look and read so", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    const start = picture(scene, cells.start(scene));
    expect(start.figures).toEqual([]);
    const laid = picture(scene, {
      marks: {},
      polyomino: [
        ["A1", "B1"],
        ["A2", "A3"],
      ],
    });
    expect(laid.figures).toEqual([
      [0, 3],
      [1, 2],
    ]);
    expect(laid.places.filter((p) => p.covered).map((p) => p.name)).toEqual([
      "A1",
      "A2",
      "A3",
      "B1",
    ]);
    expect(placeLook(laid.places[0] as Place, [])).not.toBe(
      placeLook(start.places[0] as Place, []),
    );
    expect(placeLabel(laid.places[0] as Place, laid, "en")).toBe("A1, under a figure");
    expect(placeLabel(laid.places[0] as Place, laid, "ru")).toBe("A1, под фигурой");
    // Figures the rules never lay draw none.
    expect(picture(scene, { marks: {}, polyomino: [["A1", "C1"]] }).figures).toEqual([]);
  });
});

describe("the drawing's words", () => {
  test("take the language's primary subtag, English where it has none of its own", () => {
    expect(language("ru-RU")).toBe("ru");
    expect(language("RU")).toBe("ru");
    expect(language("pt-BR")).toBe("en");
  });

  test("label a place by what lies there", () => {
    const scene = read({
      sheet: { rows: 2, cols: 2, holes: ["B2"], marks: { A1: { color: "green", number: 3 } } },
      operations: { knight: { cell: "A1" } },
      goal: { knight_on: { cell: "B1" } },
    });
    const shown = picture(scene, cells.start(scene));
    const [a1, , b1, b2] = shown.places;
    expect(placeLabel(a1 as never, shown, "en")).toBe("A1, green, 3, Knight");
    expect(placeLabel(a1 as never, shown, "ru")).toBe("A1, зелёная, 3, Конь");
    expect(placeLabel(b1 as never, shown, "en")).toBe("B1, Knight's goal");
    expect(placeLabel(b2 as never, shown, "ru")).toBe("B2, дырка");
    const paper = read({ sheet: { rows: 1, cols: 3 }, operations: { paper: {} } });
    const folded = picture(paper, { marks: {}, paper: { folded: { A1: "A2" } } });
    expect(placeLabel(folded.places[0] as never, folded, "en")).toBe("A1, no paper");
    expect(placeLabel(folded.places[1] as never, folded, "en")).toBe("A2, folded over, 2 layers");
    const punched = picture(paper, { marks: {}, paper: { punched: ["A3"] } });
    expect(placeLabel(punched.places[2] as never, punched, "ru")).toBe("A3, проколота");
    const goal = read({
      sheet: { rows: 1, cols: 2 },
      operations: { paint: { color: "red" } },
      goal: { cells_painted: { cells: ["A2"], color: "red" } },
    });
    const g = picture(goal, cells.start(goal));
    expect(placeLabel(g.places[1] as never, g, "en")).toBe("A2, to paint");
    const punch = read({
      sheet: { rows: 1, cols: 2 },
      operations: { paper: {} },
      goal: { paper_holes: { cell: "A2" } },
    });
    const p = picture(punch, cells.start(punch));
    expect(placeLabel(p.places[1] as never, p, "en")).toBe("A2, to punch through");
    expect(placeLabel(p.places[1] as never, p, "ru")).toBe("A2, проколоть");
  });

  test("label pieces, lines and refusals, and say the solver's numbers", () => {
    expect(pieceLabel("bishop", "C3", "en")).toBe("Bishop on C3");
    expect(pieceLabel("step", undefined, "ru")).toBe("Фишка не на листе");
    expect(pieceLabel("other", "A1", "en")).toBe("other on A1");
    expect(lineLabel(true, 2, "en")).toBe("Fold line between columns 2 and 3");
    expect(lineLabel(false, 1, "ru")).toBe("Линия сгиба между рядами A и B");
    expect(refusal("wall", "en")).toBe("A wall is in the way.");
    expect(refusal("unheard-of", "ru")).toBe("Так ходить нельзя.");
    expect(refusal("not-given", "en")).toBe("The paper is not folded along that line here.");
    expect(refusal("not-given", "ru")).toBe("По этой линии здесь не сгибают.");
    expect(refusal("no-parity", "en")).toBe("The count of the piece's moves is lost.");
    expect(refusal("stone", "ru")).toBe("На камень не ступить.");
    expect(refusal("not-an-option", "en")).toBe("There is no such option.");
    expect(refusal("no-parity", "ru")).toBe("Счёт ходов фигуры потерян.");
    expect(rowLetter(25)).toBe("Z");
    expect(text("en").distance(0)).toBe("The goal is reached.");
    expect(text("ru").distance(3)).toBe("Ходов до цели: 3");
    expect(text("en").sheet(2, 3)).toContain("2 by 3");
    expect(text("ru").target("Конь")).toBe("цель: конь");
    expect([text("en").view("above"), text("en").view("table")]).toEqual([
      "View from above",
      "View on the table",
    ]);
    expect([text("ru").view("above"), text("ru").view("table")]).toEqual([
      "Вид сверху",
      "Вид на столе",
    ]);
  });

  test("say at rest that a sheet with no operation is only to look at, and nothing on another", () => {
    expect(rest(new Set(), "en")).toBe("This sheet is only to look at: the counting is yours.");
    expect(rest(new Set(), "ru")).toBe("Этот лист — только чтобы смотреть: считать будешь ты.");
    expect(rest(new Set(["paint"]), "en")).toBe("");
  });

  test("keep room for what a tap on the scene may bring, or for the words at rest", () => {
    expect(room(new Set(), "ru")).toEqual([text("ru").still]);
    const paint = room(new Set(["paint"]), "en");
    expect(paint).toContain(text("en").refused);
    expect(paint).toContain(refusal("overhang", "en"));
    expect(paint).not.toContain(text("en").cornerHow);
    // A scene never lays figures beside a rectangle: the kind refuses it.
    const drawn = room(new Set(["cut", "rectangle"]), "ru");
    const laid = room(new Set(["polyomino"]), "ru");
    const said = text("ru");
    for (const words of [said.cutHow, said.cornerHow, said.cornerShift])
      expect(drawn).toContain(words);
    for (const words of [said.layHow, said.layShift]) expect(laid).toContain(words);
    expect(drawn).toContain(refusal("hole", "ru", "rectangle"));
  });

  test("say at a tap that plays no move how to go on, or take back a cell's label", () => {
    const said = text("en");
    expect(tapWords({ how: true }, "en", true)).toBe(said.cutHow);
    expect(tapWords({ began: true }, "en", false)).toBe(said.layHow);
    expect(tapWords({ cornered: true }, "ru", false)).toBe(text("ru").cornerHow);
    // A figure's next cell keeps the words of its first; a tap after the keys takes the label back.
    expect(tapWords({}, "en", false)).toBeUndefined();
    expect(tapWords({}, "en", true)).toBe("");
  });
});

describe("the widget of cells", () => {
  test("gives the shell the kind, its schema's version and a camera", () => {
    const drawing = {};
    const widget = cellsWidget(() => drawing as never);
    expect(widget).toMatchObject({ name: "cells", version: registry.version, camera: true });
    expect(widget.rules).toBe(cells);
    expect(widget.drawing({} as never)).toBe(drawing);
  });
});
