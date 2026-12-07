// What the tutor shows of the pieces of the flat panel, worked out in Node: the pieces of the answer
// ringed round their slots and letters, a piece laid faded over the hole with the squares that
// differ ringed, what the pieces' and the cells' parts then say, a piece highlighted round its slot,
// the parts a lay of one piece over another acts on, and why a showing has nothing to show.
import { describe, expect, test } from "vitest";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";
import { COVER, coverFigures, pieceShown, slotBox } from "./flatCover.ts";
import { chosenRing, LEFT, type PiecesTold } from "./flatPieces.ts";
import { type FlatAsked, type FlatShowing, moveParts, SHOWN, shownFigures } from "./flatShowing.ts";

const key = named("pieces-key");
const riddle = named("pieces-riddle");
const fork = named("pieces-fork");

const nothing: FlatAsked = { lesson: undefined, showing: undefined, highlights: [], names: false };

/** The two layers the panel lays for what is asked, at a state, on a panel of a width. */
function layers(scene: Scene, asked: Partial<FlatAsked>, width = PANEL, state = stateAfter(scene)) {
  const l = flatLayout(scene, width);
  const parts = flatParts(scene, state, l, "en");
  return { l, ...shownFigures(scene, l, parts, { ...nothing, ...asked }) };
}

const rects = (drawn: readonly Drawn[], look: string): readonly Box[] =>
  drawn.flatMap((d) => (d.el === "rect" && d.look === look ? [d] : []));

const shown = (scene: Scene, how: "answer" | "cover", piece?: string): FlatShowing => {
  const showing = pieceShown(scene, how, piece);
  if (typeof showing === "string") throw new Error(showing);
  return showing;
};

describe("the pieces of the answer", () => {
  test("are the figures of the set or the option the key names, read off the scene", () => {
    expect(pieceShown(key, "answer")).toEqual({ pieces: ["figure-c"] });
    expect(pieceShown(riddle, "answer")).toEqual({ pieces: ["option-b"] });
    expect(pieceShown(fork, "answer")).toEqual({ pieces: ["option-d"] });
    expect(pieceShown(named("pieces-box-lid-pair"), "answer")).toEqual({
      pieces: ["figure-c", "figure-e"],
    });
  });

  test("are ringed round their slots and letters, inside the ring of the piece chosen", () => {
    const { l, over, under } = layers(key, { showing: shown(key, "answer") });
    const slot = slotBox(l, "figure-c") as Box;
    const [ring] = rects(over, "mark answer");
    expect(rects([...over, ...under], "mark answer")).toHaveLength(1);
    expect(ring).toMatchObject({
      x: slot.x + SHOWN.row,
      y: slot.y + SHOWN.row,
      width: slot.width - 2 * SHOWN.row,
      height: slot.height - 2 * SHOWN.row,
    });
    const chosen = chosenRing(slot);
    expect(within(ring as Box, chosen)).toBe(true);
    // Where the pieces lie with no board, as the fork's.
    const alone = layers(fork, { showing: shown(fork, "answer") });
    expect(rects(alone.over, "mark answer")).toEqual([
      expect.objectContaining({ x: (slotBox(alone.l, "option-d") as Box).x + SHOWN.row }),
    ]);
  });
});

describe("a piece laid faded over the hole", () => {
  test("fills the hole in the way the answer lies, nothing ringed", () => {
    const { l, over: under } = layers(key, { showing: shown(key, "cover") });
    const hole = ["B2", "C2", "C3", "C4"].map((name) =>
      flatParts(key, stateAfter(key), l, "en").find((p) => p.id === name),
    );
    const squares = rects(under, COVER.piece);
    expect(squares).toEqual(hole.map((p) => expect.objectContaining({ ...p?.box })));
    expect(under.filter((d) => d.look === `${COVER.piece}-edge`)).toHaveLength(1);
    expect(rects(under, COVER.ring)).toEqual([]);
  });

  test("rings the square a piece named leaves over and the one it leaves bare", () => {
    const { l, over: under } = layers(key, { showing: shown(key, "cover", "b") });
    expect(rects(under, COVER.piece)).toHaveLength(4);
    const rings = rects(under, COVER.ring);
    expect(rings).toHaveLength(2);
    const side = l.pieces?.side as number;
    for (const ring of rings) expect(ring.width).toBe(side - 2 * LEFT.inset);
  });

  test("lies on the cells the witness lays each figure of a pair on", () => {
    const pair = named("pieces-box-lid-pair");
    const covered = shown(pair, "cover").cover ?? [];
    expect(covered.map((c) => [c.part, c.squares])).toEqual([
      [
        "figure-c",
        [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ],
      ],
      [
        "figure-e",
        [
          [0, 2],
          [1, 2],
        ],
      ],
    ]);
    expect(coverFigures(covered, flatLayout(pair, PANEL)).length).toBe(4 + 1 + 2 + 1);
    // Told no cells, the pair lies nowhere: each piece alone could lie anywhere in the hole.
    const goal = pair.goal as NonNullable<Scene["goal"]>;
    const parts = ["figure-c", "figure-e"];
    const asks = () => ({ key: "parts" as const, parts, witness: {} });
    const blind: Scene = { ...pair, goal: { ...goal, goal: { ...goal.goal, asks } } };
    expect(pieceShown(blind, "cover")).toBe("no-position");
  });

  test("is told by the piece's part and by each cell it lies over, in both languages", () => {
    const l = flatLayout(key, PANEL);
    const state = stateAfter(key);
    const told = { ...shown(key, "cover", "b"), ...shown(key, "answer") };
    const parts = flatParts(key, state, l, "en", undefined, told);
    expect(parts.find((p) => p.id === "figure-b")?.look).toBe("shown over the hole");
    expect(parts.find((p) => p.id === "figure-c")?.look).toBe("the answer");
    const over = parts.filter((p) => p.look === "the piece B shown over it").map((p) => p.id);
    expect(over.length).toBe(4);
    const ru = flatParts(key, state, l, "ru", undefined, told);
    expect(ru.find((p) => p.id === "figure-b")?.look).toBe("показана на дыре");
    expect(ru.find((p) => p.id === "figure-c")?.look).toBe("ответ");
    expect(ru.some((p) => p.look === "на ней показана фигура B")).toBe(true);
    // A shape has no letter; a square off the sheet is no cell's.
    const rug = named("pieces-corner-tiles-rug");
    const shape: PiecesTold = {
      cover: [
        {
          part: "shape-1",
          squares: [
            [-1, 0],
            [0, 0],
          ],
          over: [],
          bare: [],
        },
      ],
    };
    const said = flatParts(rug, stateAfter(rug), flatLayout(rug, PANEL), "en", undefined, shape);
    expect(said.filter((p) => p.look === "a piece shown over it").map((p) => p.id)).toEqual(["A1"]);
    expect(said.find((p) => p.id === "shape-1")?.look).toBe("shown over the hole");
    // With nothing shown the parts say the state alone.
    expect(flatParts(key, state, l, "en").every((p) => !p.look.includes("shown"))).toBe(true);
  });

  test("is laid nowhere where the panel lays no board", () => {
    const l = flatLayout(fork, PANEL);
    const cover = [
      { part: "option-a", squares: [[0, 0]] as [number, number][], over: [], bare: [] },
    ];
    expect(coverFigures(cover, l)).toEqual([]);
  });
});

describe("why the pieces show nothing", () => {
  test("is a sheet on the table, a scene with no pieces, a piece unnamed, no goal or no hole", () => {
    expect(pieceShown(named("pieces-picture-t-gap"), "answer")).toBe("not-seen-flat");
    expect(pieceShown(named("paths-riddle"), "cover")).toBe("no-position");
    expect(pieceShown(key, "cover", "z")).toBe("not-a-piece");
    expect(pieceShown(key, "cover", 3)).toBe("not-a-piece");
    const { goal: _, ...open } = written("pieces-key");
    expect(pieceShown(read(open), "answer")).toBe("no-goal");
    expect(pieceShown(read(open), "cover", "c")).toMatchObject({ cover: [{ part: "figure-c" }] });
    expect(pieceShown(fork, "cover")).toBe("no-hole");
    expect(pieceShown(fork, "cover", "a")).toBe("no-hole");
    // A count of shapes asks no piece.
    const rug = named("pieces-corner-tiles-rug");
    expect(pieceShown(rug, "answer")).toBe("no-position");
    expect(pieceShown(rug, "cover", "shape-1")).toBe("not-a-piece");
  });
});

describe("a piece marked by the tutor or a lesson's step", () => {
  const l = flatLayout(fork, PANEL);

  test("is outlined round its slot and its letter, which a turn does not move", () => {
    const { over } = layers(fork, { highlights: ["option-a"] });
    expect(rects(over, "mark highlight")).toEqual([
      expect.objectContaining({ ...(slotBox(l, "option-a") as Box) }),
    ]);
  });

  test("is the piece laid over another and that piece, where a move acts", () => {
    expect(moveParts(fork, { lay_on: { piece: "b", on: "a" } })).toEqual(["option-b", "option-a"]);
    expect(moveParts(key, { lay_on: { piece: "c" } })).toEqual(["figure-c"]);
    expect(moveParts(fork, { lay_on: { piece: "z", on: 2 } } as unknown as Move)).toEqual([]);
  });
});
