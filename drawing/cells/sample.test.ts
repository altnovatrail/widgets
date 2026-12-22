// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new operation, goal or move with no vector of the sample fails here, and so does a sample
// that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/cells/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

describe("what a vector draws", () => {
  const vector = (scene: unknown, sequences: Sampled["sequences"] = []): Sampled => ({
    scene,
    start: { state: { marks: {} } },
    sequences,
  });

  test("reads the sheet's members, its marks and where the eye first stands", () => {
    expect([
      ...things(
        vector({
          sheet: {
            rows: 3,
            cols: 12,
            holes: ["A1"],
            walls: [],
            torn: true,
            flat: false,
            marks: { B2: { number: 7 } },
          },
          operations: { paint: { color: "red" } },
          goal: { all_painted: { color: "red" } },
        }),
      ),
    ]).toEqual([
      "sheet holes",
      "sheet torn",
      "sheet marks",
      "mark number",
      "first above",
      "operation paint",
      "goal all_painted",
    ]);
  });

  test("names the moves played to a state, a line's direction, the side laid over and their parts", () => {
    const played: Sampled = {
      scene: { sheet: { rows: 4, cols: 4 }, operations: { fold: {}, paper: {} } },
      start: { state: { marks: {} } },
      sequences: [
        [
          { move: { paper: { fold: { line: "v1", lay: "left" } } }, state: {} },
          { move: { paper: { punch: { cell: "A1" } } } },
          { move: { fold: { line: "h2" } }, state: {} },
        ],
      ],
    };
    expect([...things(played)]).toEqual([
      "first table",
      "operation fold",
      "operation paper",
      "move paper",
      "move paper fold",
      "move paper fold line v",
      "move paper fold lay left",
      "move fold",
      "move fold line h",
    ]);
  });

  test("names a piece chosen by a tap, where there are several or one beside paint", () => {
    const chosen = (operations: Record<string, unknown>, state: Record<string, unknown>) =>
      things({
        scene: { sheet: { rows: 4, cols: 4 }, operations },
        start: { state: { marks: {}, ...state } },
        sequences: [],
      }).has("piece chosen by a tap");
    expect(chosen({ knight: {}, bishop: {} }, { knight_at: "C1", bishop_at: "A1" })).toBe(true);
    expect(chosen({ step: {}, paint: {} }, { step_at: "A1" })).toBe(true);
    expect(chosen({ step: {} }, { step_at: "A1" })).toBe(false);
    expect(chosen({ paint: {}, fold: {} }, {})).toBe(false);
    // The path's end is chosen as a piece is.
    expect(chosen({ path: {}, paint: {} }, { path: ["A1"] })).toBe(true);
    expect(chosen({ path: {}, step: {} }, { path: ["A1"], step_at: "A1" })).toBe(true);
    expect(chosen({ path: {} }, { path: ["A1"] })).toBe(false);
  });

  test("is nothing for a vector the kind does not take", () => {
    expect(things({ scene: { sheet: { rows: 2, cols: 2 } }, sequences: [] }).size).toBe(0);
  });

  test("is nothing for a vector of an operation or a member the drawing does not draw yet", () => {
    const sheet = { rows: 1, cols: 2, things: { a: { letter: "A" } }, holds: { A1: "a" } };
    const plain = { sheet: { rows: 2, cols: 2 }, operations: { paint: {} } };
    expect(isDrawn({ scene: plain })).toBe(true);
    expect(isDrawn({ scene: { sheet, operations: {} } })).toBe(false);
    expect(isDrawn({ scene: { sheet: { rows: 1, cols: 2 }, operations: { choose: {} } } })).toBe(
      false,
    );
    const marked = (member: string, mark: unknown) => ({
      scene: { sheet: { rows: 2, cols: 2, [member]: { "v1:h1": mark } }, operations: {} },
    });
    expect(isDrawn(marked("node_marks", { color: "red" }))).toBe(true);
    expect(isDrawn(marked("node_marks", { sign: "sun" }))).toBe(false);
    expect(isDrawn(marked("side_marks", { color: "red", sign: "sun" }))).toBe(false);
    const start = { state: { marks: {}, chosen: null } };
    const choose = { sheet, operations: { choose: {} } };
    expect(things({ scene: choose, start, sequences: [] }).size).toBe(0);
  });

  test("takes a scene seen flat for drawn where the flat panel lays all of it, and reads its view", () => {
    const sheet = { rows: 1, cols: 2, things: { a: { letter: "A" } }, holds: { A1: "a" } };
    const seen = (scene: Record<string, unknown>) => isDrawn({ scene: { view: "flat", ...scene } });
    const strip = (arrows: readonly unknown[]) => ({ sheet, operations: { strip: { arrows } } });
    expect(seen({ sheet, operations: { choose: {} } })).toBe(true);
    expect(seen({ sheet: { rows: 2, cols: 2, holes: ["A1"] }, operations: {} })).toBe(true);
    expect(seen(strip(["up", null]))).toBe(true);
    // A count from an end is laid, and played by its handle.
    expect(seen({ sheet, operations: { count_from: {} } })).toBe(true);
    // A square to fill is laid, but beside a step or a count, whose taps or numbers its cells share.
    const square = { rows: 1, cols: 2, things: sheet.things, asked: "A2" };
    const box = { box: ["a"] };
    expect(seen({ sheet: square, operations: { fill: box, candidates: {} } })).toBe(true);
    expect(seen({ sheet: square, operations: { fill: box, step: {} } })).toBe(false);
    expect(seen({ sheet: square, operations: { fill: box, count_from: {} } })).toBe(false);
    // A frame, the piece that steps, walls and the doors of rooms are laid.
    expect(seen(strip(["up", { repeat: 2, arrows: ["left"] }]))).toBe(true);
    expect(seen({ sheet, operations: { step: {} } })).toBe(true);
    expect(seen({ sheet: { ...sheet, walls: [], doors: [] }, operations: {} })).toBe(true);
    // Options are laid where each sets a strip and nothing else.
    const option = (id: string, more: Record<string, unknown> = {}) => ({
      id,
      operations: { strip: { arrows: ["up"] } },
      ...more,
    });
    const offered = (options: unknown) => seen({ sheet, operations: {}, options });
    expect(offered([option("a"), option("b")])).toBe(true);
    expect(offered([])).toBe(false);
    expect(offered("a")).toBe(false);
    expect(offered([option("a"), { id: "b", operations: {} }])).toBe(false);
    expect(offered([option("a"), { id: "b", operations: { step: {} } }])).toBe(false);
    expect(offered([option("a"), option("b", { sheet: { rows: 1, cols: 1 } })])).toBe(false);
    // Options that each show a sheet and set nothing are pictures, holes of a shape, quarters in
    // colours and shapes in squares and all; a picture of quarters cut out or of a number is not
    // laid.
    const picture = (id: string, more: Record<string, unknown> = {}) => ({
      id,
      sheet: { rows: 1, cols: 2, ...more },
    });
    expect(offered([picture("a"), picture("b", { punches: { A1: { sign: "star" } } })])).toBe(true);
    expect(offered([picture("a"), picture("b", { quarter_colors: { "A1:top": "red" } })])).toBe(
      true,
    );
    expect(offered([picture("a"), picture("b", { quarter_holes: ["A1:top"] })])).toBe(false);
    expect(offered([picture("a"), picture("b", { marks: { A1: { number: 2 } } })])).toBe(false);
    expect(offered([picture("a"), picture("b", { walls: ["v1:A"] })])).toBe(false);
    // The card is laid with its signs, and paper; the table lays no card.
    const card = {
      sheet: { rows: 2, cols: 2, node_marks: { "v1:h0": { sign: "sun" } } },
      operations: { card: {} },
    };
    expect(seen(card)).toBe(true);
    expect(isDrawn({ scene: card })).toBe(false);
    expect(seen({ sheet: { rows: 1, cols: 2 }, operations: { paper: {} } })).toBe(true);
    // A tap on a cell punches the paper, so beside a cell's own tap no paper is laid.
    expect(seen({ sheet: { rows: 1, cols: 2 }, operations: { paper: {}, choose: {} } })).toBe(
      false,
    );
    // A polyomino and its tiles are laid; a mark that writes a number is not.
    const board = (marks: unknown, operations: unknown = { polyomino: { cells: 2 } }) =>
      seen({ sheet: { rows: 2, cols: 2, marks }, operations });
    expect(board({ A1: { color: "red" } })).toBe(true);
    expect(board({ A1: { color: "red", number: 2 } })).toBe(false);
    // A cell's tap is the choice or the step first, so beside either no piece is laid by a tap.
    expect(board({}, { polyomino: { cells: 2 }, step: { from: "A1" } })).toBe(false);
    expect(board({}, { polyomino: { cells: 2 }, strip: { from: "A1", arrows: ["right"] } })).toBe(
      true,
    );
    // A piece laid over another is laid, and played by its handle, and so are the parts of the
    // sheet itself, laid over one another where the scene gives no piece, cut or not.
    expect(board({}, { polyomino: { cells: 2 }, lay_on: {} })).toBe(true);
    expect(board({}, { cut: {}, lay_on: {} })).toBe(true);
    expect(board({}, { lay_on: {} })).toBe(true);
    // A cut is laid, and its sides tapped, where no cell's own tap would take the same touch.
    expect(board({}, { cut: { sketch: true } })).toBe(true);
    expect(board({}, { cut: {}, polyomino: { cells: 2 } })).toBe(false);
    expect(seen({ sheet, operations: { cut: {}, choose: {} } })).toBe(false);
    // Options are laid too where each gives the polyomino one shape and nothing else, beside a
    // scene that allows nothing of its own.
    const figure = (id: string, shapes: unknown = [["A1", "A2"]]) => ({
      id,
      operations: { polyomino: { shapes } },
    });
    const pieces = (options: unknown, operations: unknown = {}) =>
      seen({ sheet: { rows: 2, cols: 2 }, operations, options });
    expect(pieces([figure("a"), figure("b")])).toBe(true);
    expect(pieces([figure("a"), figure("b", [["A1"], ["A1", "A2"]])])).toBe(false);
    expect(pieces([figure("a"), figure("b", "A1")])).toBe(false);
    expect(pieces([figure("a"), option("b")])).toBe(false);
    expect(pieces([figure("a"), figure("b")], { polyomino: { cells: 2 } })).toBe(false);
    expect(pieces([option("a"), option("b")], { polyomino: { cells: 2 } })).toBe(true);
    // Options are laid where each sets a cut and nothing else, beside a scene's own cut too.
    const cut = (id: string) => ({ id, operations: { cut: { sides: ["v1:A"] } } });
    expect(pieces([cut("a"), cut("b")])).toBe(true);
    expect(pieces([cut("a"), cut("b")], { cut: { sketch: true } })).toBe(true);
    expect(pieces([cut("a"), option("b")])).toBe(false);
    // The same sheet on the table shows none of its things, and the table lays no option.
    expect(isDrawn({ scene: strip(["up"]) })).toBe(false);
    expect(isDrawn({ scene: { sheet, operations: { count_from: {} } } })).toBe(false);
    const table = { sheet: { rows: 2, cols: 2 }, operations: { step: {} } };
    expect(isDrawn({ scene: table })).toBe(true);
    expect(isDrawn({ scene: { ...table, options: [option("a")] } })).toBe(false);
  });

  test("names a flat scene's things as the flat panel's own, with its frames and its options", () => {
    const sheet = { rows: 1, cols: 2, things: { a: { letter: "A" } }, holds: { A1: "a" } };
    const strip = (arrows: readonly unknown[]) => ({ sheet, operations: { strip: { arrows } } });
    const played: Sampled = {
      scene: { view: "flat", ...strip([null]), goal: { thing_at: {} } },
      start: { state: { marks: {}, strip_at: 0, strip_filled: {} } },
      sequences: [
        [
          { move: { strip: { fill: { at: 1, arrow: "up" } } }, state: {} },
          { move: { strip: {} }, state: {} },
        ],
      ],
    };
    expect([...things(played)]).toEqual([
      "view flat",
      "flat sheet things",
      "flat sheet holds",
      "flat operation strip",
      "flat goal thing_at",
      "flat move strip",
      "flat move strip fill",
    ]);
    const frame = { repeat: 2, arrows: ["left"] };
    const told: Sampled = {
      scene: {
        view: "flat",
        ...strip(["up", frame]),
        options: [
          { id: "a", operations: { strip: { arrows: ["up"] } } },
          { id: "b", operations: { strip: { arrows: [frame] } } },
        ],
      },
      start: { state: { marks: {}, option: null } },
      sequences: [[{ move: { option: "b" }, state: {} }]],
    };
    expect([...things(told)]).toEqual([
      "view flat",
      "flat sheet things",
      "flat sheet holds",
      "flat operation strip",
      "flat strip frame",
      "flat option strip",
      "flat option strip frame",
      "flat move option",
    ]);
  });
});
