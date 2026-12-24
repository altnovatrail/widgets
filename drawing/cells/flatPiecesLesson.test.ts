// The lesson of pieces of grade 3 on the flat panel of cells: the riddle's patches, the mirror image
// among them; the key's second step, one piece laid at the mast by taps to the state it compares,
// with each state it has words for, and its fourth, the second piece beside it, a piece not turned
// yet refused in words; the fork's two lays over the squares left, the square bare and the square
// outside each ringed; the four tasks solved alone, laid or chosen by taps to their keys; and every
// scene within a phone's panel with targets of 24, its hints' parts among the kind's.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { parts } from "../../kinds/cells/parts.ts";
import { cellName, readCell } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { laidByTaps, middle, named, PANEL, stateAfter, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";
import { tap, targets } from "./flatGesture.ts";
import { HELD_NONE, LEFT, type PiecesLaid, piecesShown, placeTapped } from "./flatPieces.ts";
import { flatTapSaid } from "./text.ts";

const WIDTHS = [PANEL, PAGE_WIDTH];
const boat = named("pieces-3-key");
const half = named("pieces-3-key-mast");
/** E at the mast, and B on the squares it leaves. */
const [E, B] = [
  ["A1", "B1", "C1", "C2", "C3"],
  ["A4", "B3", "B4", "C4", "C5"],
] as const;

/** The state a scene's option is chosen in by a tap on its piece. */
function picked(scene: Scene, id: string, width: number) {
  const l = flatLayout(scene, width);
  const state = kind.start(scene);
  const box = targets(scene, l, state).find((t) => t.id === `option-${id}`)?.box;
  if (box === undefined) throw new Error(`no target of ${id}`);
  return stateAfter(
    scene,
    tap(scene, l, middle(box), middle(box), null, { state, held: HELD_NONE })?.move as Move,
  );
}

describe("the riddle and the box", () => {
  test("take a patch by a tap, D alone the hole's shape, A its mirror image", () => {
    const flag = named("pieces-3-riddle");
    for (const width of WIDTHS) {
      for (const id of ["a", "b", "c", "d", "e"]) {
        const state = picked(flag, id, width);
        expect(state.option).toBe(id);
        expect(kind.meets(flag, state), id).toBe(id === "d");
      }
    }
    // Could a patch be turned over, A would fill the hole too, and the flag would have two answers.
    const scene = written("pieces-3-riddle") as {
      options: { operations: { polyomino: object } }[];
    };
    const options = scene.options.map((option) => ({
      ...option,
      operations: { polyomino: { ...option.operations.polyomino, flip: true } },
    }));
    expect(kind.read({ ...scene, options })).toMatchObject({
      ok: false,
      errors: [{ path: "/options", message: expect.stringContaining("the options a, d") }],
    });
  });
});

describe("the key", () => {
  /** Every state of one piece the search reaches on the boat, by the cells it covers. */
  const alone = (): readonly (readonly string[])[] => {
    const found = stateGraph(kind, written("pieces-3-key"), "0");
    if (!found.ok) throw new Error("the scene decides");
    return found.graph.nodes.flatMap(({ state }) => {
      const laid = state.polyomino as readonly (readonly string[])[];
      return laid.length === 1 ? laid : [];
    });
  };

  test("has at the mast's top E, or the line F the count crosses out, and no other piece", () => {
    const reach = alone().filter((cells) => cells.includes("A1"));
    expect(reach).toEqual(expect.arrayContaining([[...E], ["A1", "B1", "C1"]]));
    expect(reach).toHaveLength(2);
  });

  test("takes E at the mast by taps to the state its second step compares, which meets the step's own goal alone", () => {
    for (const width of WIDTHS) {
      const state = laidByTaps(boat, width, [E]);
      expect(state).toEqual({ marks: {}, polyomino: [E] });
      expect(kind.meets(boat, state)).toBe(false);
      expect(kind.meets(half, state)).toBe(true);
    }
  });

  test("reaches by taps each state the second step has words for, none of them the one it asks", () => {
    const wrong: readonly (readonly (readonly string[])[])[] = [
      [["A4", "B4", "C2", "C3", "C4"]],
      [["A4", "B3", "B4", "C2", "C3"]],
      [B],
      [["A1", "B1", "C1"]],
      [E, B],
    ];
    for (const width of WIDTHS) {
      for (const figures of wrong) {
        expect(laidByTaps(boat, width, figures)).toEqual({ marks: {}, polyomino: figures });
      }
    }
    expect(new Set([[E], ...wrong].map((figures) => JSON.stringify(figures))).size).toBe(6);
  });

  test("takes B beside E, in either order, to the state the fourth step compares, and neither alone", () => {
    for (const width of WIDTHS) {
      const state = laidByTaps(boat, width, [E, B]);
      expect(state).toEqual({ marks: {}, polyomino: [E, B] });
      expect(kind.meets(boat, state)).toBe(true);
      expect(laidByTaps(boat, width, [B, E])).toEqual(state);
      expect(kind.meets(boat, laidByTaps(boat, width, [B]))).toBe(false);
    }
  });

  test("tells a child who lays B not turned yet that it does not fit there", () => {
    const state = stateAfter(boat, { polyomino: { lay: { cells: [...E] } } });
    const laid = flatLayout(boat, PANEL).pieces as PiecesLaid;
    const on = readCell(boat.sheet, "A4", "", []) as number;
    const tapped = placeTapped({ scene: boat, state, laid, held: { ...HELD_NONE, piece: 1 } }, on);
    expect(tapped).toMatchObject({ said: "off" });
    expect(tapped.move).toBeUndefined();
    const told = (language: "en" | "ru") => flatTapSaid(tapped, "", undefined, language);
    expect(told("en")).toBe("The piece does not fit on the board there.");
    expect(told("ru")).toBe("Там фигура не помещается на доске.");
  });
});

describe("the fork", () => {
  const fork = named("pieces-3-fork");

  test("lays A and C over the five squares left, one bare and one outside the boat each", () => {
    for (const width of WIDTHS) {
      const l = flatLayout(fork, width);
      const ringed = (piece: string): readonly string[] =>
        piecesShown(
          fork,
          stateAfter(fork, { lay_on: { piece } }),
          l.pieces as PiecesLaid,
          l.cells,
        ).flatMap((figure) => {
          if (figure.look !== "flat-left" || figure.el !== "rect") return [];
          const i = l.cells.findIndex(
            (c) => c.x + LEFT.inset === figure.x && c.y + LEFT.inset === figure.y,
          );
          return [cellName(fork.sheet, i)];
        });
      expect([...ringed("a")].sort()).toEqual(["A5", "C5"]);
      expect([...ringed("c")].sort()).toEqual(["A3", "A4"]);
      expect(ringed("b")).toEqual([]);
    }
  });

  test("keeps the squares of E for no piece to fill, so that B alone meets it", () => {
    for (const width of WIDTHS) {
      expect(kind.meets(fork, laidByTaps(fork, width, [B]))).toBe(true);
    }
  });
});

describe("the tasks solved alone", () => {
  test("are laid by taps to their keys: the dog's two stickers and the crown's four pieces", () => {
    const answers = {
      "pieces-dog-stickers-on-bag": [
        ["A1", "B1", "B2", "C2", "D2"],
        ["B3", "B4", "C3", "C4", "D4"],
      ],
      "pieces-puppet-king-crown-spare": [
        ["A1", "B1", "C1"],
        ["A3", "B2", "B3", "B4", "C2"],
        ["A5", "B5", "C4", "C5", "D4"],
        ["C3", "D2", "D3"],
      ],
    };
    for (const [file, figures] of Object.entries(answers)) {
      const scene = named(file);
      for (const width of WIDTHS) {
        expect(kind.meets(scene, laidByTaps(scene, width, figures)), file).toBe(true);
      }
    }
  });

  test("are chosen by a tap: the key turned over and the piece that mends the deck", () => {
    for (const [file, right] of [
      ["pieces-robot-cuts-wrong-key", "b"],
      ["pieces-toy-ship-deck-repair", "d"],
    ] as const) {
      const scene = named(file);
      for (const width of WIDTHS) {
        const met = ["a", "b", "c", "d", "e"].filter((id) =>
          kind.meets(scene, picked(scene, id, width)),
        );
        expect(met, file).toEqual([right]);
      }
    }
  });
});

describe("every scene of the lesson", () => {
  test("lies within its panel, each target 24 by 24 or more, the key's cells and pieces among them", () => {
    for (const file of [
      ...["pieces-3-riddle", "pieces-3-key", "pieces-3-fork", "pieces-robot-cuts-wrong-key"],
      ...["pieces-dog-stickers-on-bag", "pieces-toy-ship-deck-repair"],
      "pieces-puppet-king-crown-spare",
    ]) {
      const scene = named(file);
      for (const width of [275, 290, PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const { id, box } of flatParts(scene, kind.start(scene), l, "en")) {
          expect(within(box, panel), `${file} ${id} at ${width}`).toBe(true);
        }
        for (const { id, box } of targets(scene, l)) {
          expect(
            Math.min(box.width, box.height),
            `${file} ${id} at ${width}`,
          ).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });

  test("has the parts its hints and its marks name", () => {
    const six = ["a", "b", "c", "d", "e", "f"].map((id) => `figure-${id}`);
    const hints = {
      "pieces-3-riddle": ["A2", "A3", "B3", "C3", "C4", "option-a", "option-c", "option-d"],
      "pieces-3-key": ["A1", "B1", "A4", "B3", "C5", ...six],
      "pieces-3-fork": ["figure-a"],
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
