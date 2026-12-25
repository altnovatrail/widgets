// The lesson of cutting of grade 4 on the flat panel of cells: the riddle's pieces in one line, B
// alone the broken place, turned over; the key's third step, one piece laid over both stars by taps
// to the state it compares, with each state it has words for, and its fifth, the piece turned over
// beside it; the fork's two lays; the tasks solved alone, the piece left over among them, and what
// shows why; and every scene in sight whole on a phone, its pieces smaller than the board's cells
// only where one line asks it, and no scene of a younger grade in that line.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { parts } from "../../kinds/cells/parts.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import {
  flatVectors,
  laidByTaps,
  middle,
  named,
  PANEL,
  read,
  stateAfter,
  within,
  written,
} from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { pieceShown } from "./flatCover.ts";
import { tap, targets } from "./flatGesture.ts";
import { HELD_NONE, type PiecesLaid } from "./flatPieces.ts";

const WIDTHS = [PANEL, 630];
const LINED = ["cutting-4-riddle", "cutting-4-key", "cutting-4-key-stars"];
const SCENES = [
  ...LINED,
  ...["cutting-4-box", "cutting-4-fork", "cutting-cells-coat-pockets"],
  ...["cutting-cells-cracker-mouse-hole", "cutting-cells-dolls-house-window"],
  "cutting-cells-kennel-roof-sheets",
];
const floor = named("cutting-4-key");
const stars = named("cutting-4-key-stars");
/** A over both stars, and C on the squares it leaves. */
const [A, C] = [
  ["A1", "A2", "A3", "A4", "B1", "B2", "C1"],
  ["B3", "B4", "C2", "C3", "C4", "D1", "D2", "D3", "D4"],
] as const;

/** The options of a scene that meet it once a tap on the panel chooses them. */
function meeting(file: string, width: number): readonly string[] {
  const scene = named(file);
  const l = flatLayout(scene, width);
  const state = kind.start(scene);
  return (scene.options?.ids ?? []).filter((id) => {
    const box = targets(scene, l, state).find((t) => t.id === `option-${id}`)?.box;
    if (box === undefined) throw new Error(`no target of ${id}`);
    const at = middle(box);
    const move = tap(scene, l, at, at, null, { state, held: HELD_NONE })?.move as Move;
    return kind.meets(scene, stateAfter(scene, move));
  });
}

const lines = (laid: PiecesLaid): number =>
  new Set(laid.slots.map(({ slot }) => slot.y + slot.height)).size;

test("one tap chooses the piece: the wall's B, the cracker's A, the roof's sheet left over", () => {
  for (const width of WIDTHS) {
    expect(meeting("cutting-4-riddle", width)).toEqual(["b"]);
    expect(meeting("cutting-4-box", width)).toEqual(["b"]);
    expect(meeting("cutting-cells-cracker-mouse-hole", width)).toEqual(["a"]);
    expect(meeting("cutting-cells-kennel-roof-sheets", width)).toEqual(["c"]);
  }
});

test("no piece mends the wall, the floor, the roof, the cracker or the window but turned over", () => {
  const unturned = (scene: Record<string, unknown>): unknown => {
    const flat = (operations: { polyomino?: object }) =>
      operations.polyomino === undefined
        ? operations
        : { ...operations, polyomino: { ...operations.polyomino, flip: false } };
    const options = scene.options as { operations: object }[] | undefined;
    return {
      ...scene,
      operations: flat(scene.operations as object),
      ...(options === undefined
        ? {}
        : { options: options.map((o) => ({ ...o, operations: flat(o.operations) })) }),
    };
  };
  for (const file of [
    ...["cutting-4-riddle", "cutting-4-key", "cutting-4-fork"],
    ...["cutting-cells-cracker-mouse-hole", "cutting-cells-dolls-house-window"],
  ]) {
    expect(kind.read(unturned(written(file))), file).toMatchObject({ ok: false });
  }
});

describe("the key", () => {
  test("takes A over both stars by taps to the state its third step compares, which meets the step's own goal alone", () => {
    for (const width of WIDTHS) {
      const state = laidByTaps(floor, width, [A]);
      expect(state).toEqual({ marks: {}, polyomino: [A] });
      expect(kind.meets(floor, state)).toBe(false);
      expect(kind.meets(stars, state)).toBe(true);
    }
  });

  test("reaches by taps each state the third step has words for, none of them the one it asks", () => {
    const wrong: readonly (readonly (readonly string[])[])[] = [
      [["A1", "B1", "C1", "C2", "D1", "D2", "D3"]],
      [["A1", "A2", "A3", "A4", "B3", "B4", "C4"]],
      [["A1", "A2", "A3", "A4", "B1", "B2", "B3", "C1", "C2"]],
      [["A1", "A2", "A3", "A4", "B1", "B2", "B3", "C3", "C4"]],
      [["A3", "A4", "B1", "B2", "B3", "C1", "C2", "C3", "C4"]],
      [A, C],
    ];
    for (const figures of wrong) {
      expect(laidByTaps(floor, PANEL, figures)).toEqual({ marks: {}, polyomino: figures });
      expect(figures).not.toEqual([A]);
    }
  });

  test("takes C, turned over, beside A in either order to the state the fifth step compares, and neither alone", () => {
    for (const width of WIDTHS) {
      const state = laidByTaps(floor, width, [A, C]);
      expect(state).toEqual({ marks: {}, polyomino: [A, C] });
      expect(kind.meets(floor, state)).toBe(true);
      expect(laidByTaps(floor, width, [C, A])).toEqual(state);
      expect(kind.meets(floor, laidByTaps(floor, width, [C]))).toBe(false);
    }
  });

  test("lays a piece at the board's cells, over the stars, and its outline at the slot's squares", () => {
    const l = flatLayout(floor, PANEL);
    const laid = l.pieces as PiecesLaid;
    expect([laid.board, laid.side]).toEqual([l.side, 16]);
    const drawn = flatShown(floor, stateAfter(floor, { polyomino: { lay: { cells: [...A] } } }), l);
    const squares = drawn.figures.flatMap((f) =>
      f.el === "rect" && f.look === "flat-piece" && f.width === l.side ? [[f.x, f.y]] : [],
    );
    const on = A.map((name) => {
      const box = l.cells[(name.charCodeAt(0) - 65) * 4 + Number(name.slice(1)) - 1];
      return [box?.x, box?.y];
    });
    expect(squares).toEqual(on);
  });
});

test("the fork lays A in the gap with one square bare, and B over the whole of it", () => {
  const roof = named("cutting-4-fork");
  const over = (piece: string) => pieceShown(roof, "cover", piece);
  expect(over("a")).toMatchObject({ cover: [{ over: [], bare: [[2, 3]] }] });
  expect(over("b")).toMatchObject({ cover: [{ over: [], bare: [] }] });
});

describe("the tasks solved alone", () => {
  test("lay the window's B and D by taps", () => {
    const pair = [
      ["A2", "B2", "C1", "C2", "C3"],
      ["A3", "A4", "B3", "B4", "C4"],
    ];
    const glass = named("cutting-cells-dolls-house-window");
    for (const width of WIDTHS) {
      expect(kind.meets(glass, laidByTaps(glass, width, pair))).toBe(true);
    }
  });

  test("show why a sheet is left over: it is ringed, and the four others lie on the roof", () => {
    const roof = named("cutting-cells-kennel-roof-sheets");
    expect(pieceShown(roof, "answer")).toEqual({ pieces: ["option-c"] });
    const shown = pieceShown(roof, "cover") as {
      cover: { part: string; squares: unknown[]; over: unknown[]; bare: unknown[] }[];
    };
    expect(shown.cover.map(({ part }) => part)).toEqual([
      ...["option-a", "option-b", "option-d", "option-e"],
    ]);
    const squares = shown.cover.flatMap((lay) => lay.squares.map((at) => JSON.stringify(at)));
    expect(new Set(squares).size).toBe(20);
    expect(squares).toHaveLength(20);
    expect(shown.cover.flatMap(({ over, bare }) => [...over, ...bare])).toEqual([]);
    // One named is tried alone, as any piece.
    expect(pieceShown(roof, "cover", "c")).toMatchObject({ cover: [{ part: "option-c" }] });
  });
});

describe("every scene of the lesson", () => {
  /** The greatest height of a stage's panel, on a phone and on an iPad, less the line of refusals. */
  const TALL: Readonly<Record<string, readonly [number, number]>> = {
    "cutting-4-riddle": [232, 400],
    "cutting-4-key": [240, 474],
    "cutting-4-key-stars": [240, 474],
    "cutting-4-fork": [304, 434],
    "cutting-4-box": [340, 400],
  };

  test("lies within its panel, each target 24 by 24 or more, no taller than its stage takes", () => {
    for (const file of SCENES) {
      const scene = named(file);
      for (const width of [275, 290, PANEL, PHONE_WIDTH, 630, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const { id, box } of flatParts(scene, kind.start(scene), l, "en")) {
          expect(within(box, panel), `${file} ${id} at ${width}`).toBe(true);
        }
        for (const { id, box } of targets(scene, l)) {
          const least = Math.min(box.width, box.height);
          expect(least, `${file} ${id} at ${width}`).toBeGreaterThanOrEqual(24);
        }
        const most = TALL[file]?.[l.device === "phone" ? 0 : 1];
        if (most !== undefined) expect(l.height, `${file} at ${width}`).toBeLessThanOrEqual(most);
      }
    }
  });

  test("holds the pieces in one line where it says so, at the board's cells where they fit", () => {
    const sizes = (file: string, width: number) => {
      const l = flatLayout(named(file), width);
      const laid = l.pieces as PiecesLaid;
      expect(lines(laid), `${file} at ${width}`).toBe(1);
      return [l.side, laid.side];
    };
    expect(sizes("cutting-4-riddle", PANEL)).toEqual([20, 20]);
    expect(sizes("cutting-4-key", PANEL)).toEqual([28, 16]);
    for (const file of LINED) {
      expect(sizes(file, 275)[1]).toBeGreaterThanOrEqual(14);
      const [cell, square] = sizes(file, 630);
      expect(square).toBe(cell);
    }
  });

  test("lies as a scene that asks no line where the least square passes one, and changes no other scene", {
    timeout: 60_000,
  }, () => {
    const plain = (file: string) => {
      const { pieces_line: _, ...scene } = written(file);
      return read(scene);
    };
    const same = (a: Scene, b: Scene, width: number) =>
      expect(flatLayout(a, width)).toEqual(flatLayout(b, width));
    same(floor, plain("cutting-4-key"), 200);
    same(floor, plain("cutting-4-key"), 630);
    // Only a scene that asks the line is laid by it: those of the younger grades say nothing of it.
    const asked = flatVectors.filter(({ scene }) => scene.piecesLine === true);
    expect(asked.map(({ file }) => file)).toEqual([
      ...["cutting-4-key-stars.json", "cutting-4-key.json", "cutting-4-riddle.json"],
    ]);
  });

  test("has the parts its hints and its marks name", () => {
    const four = ["a", "b", "c", "d"];
    const hints = {
      "cutting-4-riddle": ["A2", "A3", "A4", "B2", "B3", ...four.map((id) => `option-${id}`)],
      "cutting-4-key": ["A1", "A2", "A3", "A4", "B1", ...four.map((id) => `figure-${id}`)],
      "cutting-4-fork": ["figure-a", "figure-b"],
    };
    for (const [file, ids] of Object.entries(hints)) {
      const known = parts(named(file)).map((part) => part.id);
      expect(
        ids.filter((id) => !known.includes(id)),
        file,
      ).toEqual([]);
    }
  });
});
