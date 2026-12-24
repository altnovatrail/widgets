// A square to fill on the flat panel of cells: the row of options of things under the sheet, its cells and
// things a finger's size; the frames of a sum dashed round their cells with the sum in a corner;
// the things put, the "?" large or small, and a cell's candidates — one faded, a few in a line,
// more in rows, each inside the cell's ring —; the cells' labels and looks in English and
// Russian; the taps that choose a cell and put a thing of the box there, the brief's step 4 of
// the key played by them to its state; and what the panel says of them.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { middle, named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { type FlatLayout, flatLayout, flatParts, flatShown } from "./flat.ts";
import { flatMarks, markBox, type Tap, tap, targets } from "./flatGesture.ts";
import {
  CANDIDATE_INSET,
  CANDIDATE_SIZES,
  CANDIDATES_RING,
  candidateBoxes,
  FRAME_INSET,
  squareAt,
  squareShown,
} from "./flatSquare.ts";
import { flatTapSaid, flatWords } from "./text.ts";

const key = () => named("rows-and-columns-key");
const fork = () => named("rows-and-columns-fork");
const framed = () => named("rows-and-columns-frame-of-five");

const partsOf = (scene: Scene, state: State, l: FlatLayout, lang: "en" | "ru" = "en") =>
  new Map(flatParts(scene, state, l, lang).map((p) => [p.id, p]));

/** The tap on a part of a scene, by its ID, with a cell of the square chosen or none. */
function tapAt(scene: Scene, l: FlatLayout, id: string, blank: string | null): Tap | undefined {
  const box = partsOf(scene, kind.start(scene), l).get(id)?.box;
  if (box === undefined) throw new Error(`the panel has no part ${id}`);
  return tap(scene, l, middle(box), middle(box), null, undefined, blank);
}

describe("the row of options of things under a square", () => {
  test("lies under the sheet across the panel, a cell for each thing of 40 by 40 or more, at a phone's panel and at the test host's width", () => {
    for (const scene of [key(), fork()]) {
      for (const width of [PANEL, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const box = l.fillBox;
        if (box === null) throw new Error("a square to fill has its box");
        expect(l.strip).toBeNull();
        expect(box.cells).toHaveLength(scene.sheet.cols);
        expect(box.rule.y).toBeGreaterThanOrEqual(l.sheet.y + l.sheet.height);
        for (const cell of box.cells) {
          expect(cell.width).toBeGreaterThanOrEqual(40);
          expect(cell.height).toBeGreaterThanOrEqual(40);
          expect(within(cell, { x: 0, y: 0, width, height: l.height })).toBe(true);
        }
        expect(l.height).toBe(box.bottom);
      }
    }
  });

  test("lays the square of 3 by 3 in cells of 72 and of 4 by 4 in cells of 64 on a phone, its box under it", () => {
    const l = flatLayout(fork(), PANEL);
    expect(l.side).toBe(64);
    expect(l.sheet.height).toBe(256);
    expect(flatLayout(key(), PANEL).side).toBe(72);
    expect(flatLayout(key(), PAGE_WIDTH).side).toBe(96);
  });

  test("draws each thing of the box in its cell, and names the box and each thing", () => {
    const scene = key();
    const l = flatLayout(scene, PANEL);
    const box = l.fillBox as NonNullable<FlatLayout["fillBox"]>;
    const boxed = l.stamps.filter((s) => box.cells.some((c) => within(s.box, c)));
    expect(boxed).toHaveLength(3);
    expect(boxed.every((s) => s.box.width === box.size)).toBe(true);
    const parts = partsOf(scene, kind.start(scene), l);
    expect(parts.get("box")?.label).toBe("Options");
    expect(parts.get("box")?.box).toEqual(box.box);
    expect(["box-owl", "box-fox", "box-rabbit"].map((id) => parts.get(id)?.label)).toEqual([
      "owl",
      "fox",
      "rabbit",
    ]);
    expect(partsOf(scene, kind.start(scene), l, "ru").get("box-owl")?.label).toBe("сова");
  });
});

describe("the frames of a sum", () => {
  test("go dashed round their cells, the sum on a pill in the first cell's top left corner over the things, a part each", () => {
    const scene = framed();
    const l = flatLayout(scene, PANEL);
    const over = flatShown(scene, kind.start(scene), l).figures;
    const [a2, b2] = [l.cells[1] as Box, l.cells[4] as Box];
    const frame = l.figures.find((f) => f.look === "flat-frame");
    expect(frame).toMatchObject({
      x: a2.x + FRAME_INSET,
      y: a2.y + FRAME_INSET,
      width: a2.width - 2 * FRAME_INSET,
      height: b2.y + b2.height - a2.y - 2 * FRAME_INSET,
    });
    const pill = over.find((f) => f.look === "sum-pill") as Box & { look: string };
    expect(within(pill, a2)).toBe(true);
    expect(pill.x - a2.x).toBeLessThan(a2.width / 2);
    expect(over.find((f) => f.look === "sum-number")).toMatchObject({ text: "5" });
    const part = partsOf(scene, kind.start(scene), l).get("frame-f1");
    expect(part?.label).toBe("frame, sum 5");
    expect(part?.box).toEqual({ x: a2.x, y: a2.y, width: a2.width, height: 2 * a2.height });
    expect(partsOf(scene, kind.start(scene), l, "ru").get("frame-f1")?.label).toBe(
      "рамка, сумма 5",
    );
  });
});

describe("the rows and the columns of a square", () => {
  const lines = (scene: Scene) =>
    flatParts(scene, kind.start(scene), flatLayout(scene, PANEL), "en")
      .map((p) => p.id)
      .filter((id) => /^(row|column)-/.test(id));

  test("are parts round their runs of cells, rows from the top and columns from the left, at a phone's panel and at the test host's width", () => {
    const scene = key();
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      const ids = flatParts(scene, kind.start(scene), l, "en").map((p) => p.id);
      const at = (id: string) => ids.indexOf(id);
      expect(ids.slice(at("row-A"), at("box"))).toEqual([
        "row-A",
        "row-B",
        "row-C",
        "column-1",
        "column-2",
        "column-3",
      ]);
      expect(at("row-A")).toBeGreaterThan(at("C3"));
      const parts = partsOf(scene, kind.start(scene), l);
      const [b1, b3, a2, c2] = [3, 5, 1, 7].map((i) => l.cells[i] as Box) as [Box, Box, Box, Box];
      expect(parts.get("row-B")?.box).toEqual({
        x: b1.x,
        y: b1.y,
        width: b3.x + b3.width - b1.x,
        height: b1.height,
      });
      expect(parts.get("column-2")?.box).toEqual({
        x: a2.x,
        y: a2.y,
        width: a2.width,
        height: c2.y + c2.height - a2.y,
      });
    }
    expect(lines(fork())).toEqual([
      ...["row-A", "row-B", "row-C", "row-D"],
      ...["column-1", "column-2", "column-3", "column-4"],
    ]);
    expect(lines(named("positions-key"))).toEqual([]);
  });

  test("say what they hold in order, as the state fills them, in English and Russian", () => {
    const scene = key();
    const l = flatLayout(scene, PANEL);
    const start = partsOf(scene, kind.start(scene), l);
    expect(["row-B", "column-2", "row-C"].map((id) => start.get(id)?.label)).toEqual([
      "row B: empty, ?, owl",
      "column 2: fox, ?, empty",
      "row C: rabbit, empty, empty",
    ]);
    expect(start.get("row-B")?.look).toBe("");
    const filled = stateAfter(
      scene,
      { fill: { at: "B1", thing: "fox" } },
      { fill: { at: "B2", thing: "rabbit" } },
    );
    expect(partsOf(scene, filled, l).get("row-B")?.label).toBe("row B: fox, rabbit on ?, owl");
    const ru = partsOf(scene, filled, l, "ru");
    expect([ru.get("row-B")?.label, ru.get("column-2")?.label]).toEqual([
      "ряд B: лиса, кролик на ?, сова",
      "столбец 2: лиса, кролик на ?, пусто",
    ]);
  });

  test("say a hole and a tile as the cell's own label does", () => {
    const { goal: _, ...given } = written("rows-and-columns-key") as {
      goal: unknown;
      sheet: Record<string, unknown>;
    };
    const sheet = { ...given.sheet, holes: ["C3"], marks: { C2: { color: "red" } } };
    const scene = read({ ...given, sheet });
    const l = flatLayout(scene, PANEL);
    const row = partsOf(scene, kind.start(scene), l).get("row-C");
    expect(row?.label).toBe("row C: rabbit, red tile, hole");
  });
});

describe("what a state lays on a square", () => {
  test('puts a thing in the middle of its cell, and the "?" large while its cell is bare and small in its top right corner once it is not', () => {
    const scene = key();
    const l = flatLayout(scene, PANEL);
    const b2 = l.cells[4] as Box;
    const asked = (state: State) =>
      flatShown(scene, state, l).stamps.find((s) => s.look === "flat-asked")?.box;
    expect(asked(kind.start(scene))).toEqual({
      ...b2,
      x: b2.x + 12,
      y: b2.y + 12,
      width: 48,
      height: 48,
    });
    const filled = stateAfter(scene, { fill: { at: "B2", thing: "rabbit" } });
    expect(asked(filled)).toEqual({ x: b2.x + 72 - 24, y: b2.y, width: 24, height: 24 });
    const put = flatShown(scene, filled, l).stamps.filter((s) => s.look === "thing");
    expect(put).toEqual([
      expect.objectContaining({ box: { x: b2.x + 12, y: b2.y + 12, width: 48, height: 48 } }),
    ]);
    expect(squareShown(scene, undefined, l.cells, l.thing, l.device)).toEqual({
      stamps: [],
      figures: [],
    });
  });

  test("lays one candidate faded at a thing's side, and a few small in a line, each inside the cell's ring, the cell ringed", () => {
    const scene = fork();
    const l = flatLayout(scene, PANEL);
    const shown = (cell: string) =>
      flatShown(scene, stateAfter(scene, { candidates: { cell } }), l);
    const c3 = l.cells[10] as Box;
    const one = shown("C3");
    expect(one.stamps.filter((s) => s.look.includes("flat-candidate"))).toEqual([
      expect.objectContaining({
        look: "thing flat-candidate one",
        box: { x: c3.x + 8, y: c3.y + 8, width: 48, height: 48 },
      }),
    ]);
    expect(one.figures.find((f) => f.look === "flat-candidates")).toMatchObject({
      x: c3.x + CANDIDATES_RING.inset,
      width: c3.width - 2 * CANDIDATES_RING.inset,
    });
    const b3 = l.cells[6] as Box;
    const two = shown("B3").stamps.filter((s) => s.look === "thing flat-candidate");
    expect(two.map((s) => s.box.width)).toEqual([
      CANDIDATE_SIZES.phone.few,
      CANDIDATE_SIZES.phone.few,
    ]);
    for (const s of two) {
      expect(
        within(s.box, {
          x: b3.x + CANDIDATE_INSET,
          y: b3.y + CANDIDATE_INSET,
          width: 50,
          height: 50,
        }),
      ).toBe(true);
    }
    // The "?" makes room for the candidates on its cell.
    expect(shown("B3").stamps.find((s) => s.look === "flat-asked")?.box.width).toBe(21);
  });

  test("lays four candidates two by two and more in rows, smaller where the cell is, on both devices", () => {
    const things = Object.fromEntries(
      ["bell", "drum", "kite", "balloon", "owl"].map((id) => [id, { picture: id }]),
    );
    const square = (cols: number, box: string[]) =>
      read({
        sheet: { rows: 1, cols, things },
        view: "flat",
        operations: { fill: { box }, candidates: {} },
      });
    const four = square(4, ["bell", "drum", "kite", "balloon"]);
    const five = square(5, ["bell", "drum", "kite", "balloon", "owl"]);
    for (const width of [PANEL, PAGE_WIDTH]) {
      for (const scene of [four, five]) {
        const l = flatLayout(scene, width);
        const state = stateAfter(scene, { candidates: { cell: "A1" } });
        const laid = flatShown(scene, state, l).stamps.filter((s) =>
          s.look.includes("flat-candidate"),
        );
        const a1 = l.cells[0] as Box;
        expect(laid).toHaveLength(scene.sheet.cols);
        const inside = {
          x: a1.x + CANDIDATE_INSET,
          y: a1.y + CANDIDATE_INSET,
          width: a1.width - 2 * CANDIDATE_INSET,
          height: a1.height - 2 * CANDIDATE_INSET,
        };
        for (const s of laid) {
          expect(within(s.box, inside), `${scene.sheet.cols} at ${width}`).toBe(true);
          expect(s.box.width).toBeLessThanOrEqual(CANDIDATE_SIZES[l.device].many);
        }
        expect(new Set(laid.map((s) => s.box.y)).size).toBe(2);
      }
    }
    expect(
      candidateBoxes({ x: 0, y: 0, width: 72, height: 72 }, 4, 48, "phone").map((b) => b.width),
    ).toEqual([14, 14, 14, 14]);
    expect(candidateBoxes({ x: 0, y: 0, width: 72, height: 72 }, 0, 48, "phone")).toEqual([]);
  });

  test("hides the candidates under a thing put on their cell, its ring kept", () => {
    const scene = fork();
    const l = flatLayout(scene, PANEL);
    const state = stateAfter(
      scene,
      { candidates: { cell: "C3" } },
      { fill: { at: "C3", thing: "bell" } },
    );
    const shown = flatShown(scene, state, l);
    expect(shown.stamps.filter((s) => s.look.includes("flat-candidate"))).toEqual([]);
    expect(shown.figures.filter((f) => f.look === "flat-candidates")).toHaveLength(1);
    // Its look says the thing put, not candidates the panel no longer shows.
    const c3 = partsOf(scene, state, l).get("C3");
    expect(c3?.label).toBe("bell, filled");
    expect(c3?.look).toBe("");
  });
});

describe("the labels of a square's cells", () => {
  test('say the "?", a thing put, and the candidates laid, in English and Russian', () => {
    const scene = fork();
    const l = flatLayout(scene, PANEL);
    const state = stateAfter(
      scene,
      { fill: { at: "B3", thing: "kite" } },
      { fill: { at: "A1", thing: "bell" } },
      { candidates: { cell: "C3" } },
    );
    const en = partsOf(scene, state, l);
    expect(en.get("B3")?.label).toBe("?, kite, filled");
    expect(en.get("A1")?.label).toBe("bell, filled");
    expect(en.get("A3")?.label).toBe("kite");
    expect(en.get("A2")?.label).toBe("empty");
    expect(en.get("C3")?.look).toBe("can take: bell");
    expect(partsOf(scene, kind.start(scene), l).get("B3")?.label).toBe("?");
    const ru = partsOf(scene, state, l, "ru");
    expect(ru.get("A1")?.label).toBe("заполнено: колокольчик");
    expect(ru.get("C3")?.look).toBe("подходит: колокольчик");
    // A cell its lines leave nothing: the key's "?" once its row is given a rabbit wrongly.
    const square = key();
    const full = stateAfter(
      square,
      { fill: { at: "B1", thing: "rabbit" } },
      { candidates: { cell: "B2" } },
    );
    expect(squareAt(square, full)?.candidates).toEqual({ cell: 4, left: [] });
    const k = flatLayout(square, PANEL);
    expect(partsOf(square, full, k).get("B2")?.look).toBe("nothing can go here");
    expect(partsOf(square, full, k, "ru").get("B2")?.look).toBe("сюда ничего не подходит");
    expect(flatShown(square, full, k).stamps.some((s) => s.look.includes("flat-candidate"))).toBe(
      false,
    );
  });
});

describe("the taps of a square", () => {
  test("land on each cell the sheet leaves empty, in reading order, then on each thing among the options", () => {
    const scene = key();
    expect(targets(scene, flatLayout(scene, PANEL)).map((t) => t.id)).toEqual([
      ...["A3", "B1", "B2", "C2", "C3"],
      ...["box-owl", "box-fox", "box-rabbit"],
    ]);
  });

  test("choose a cell, let it go on a second tap, put a thing of the box on it, and say what to tap first with none chosen", () => {
    const scene = key();
    const l = flatLayout(scene, PANEL);
    expect(tapAt(scene, l, "B2", null)).toEqual({ arrow: null, blank: "B2", said: "fill-picked" });
    expect(tapAt(scene, l, "B2", "B2")).toEqual({ arrow: null });
    expect(tapAt(scene, l, "A3", "B2")).toEqual({ arrow: null, blank: "A3", said: "fill-picked" });
    expect(tapAt(scene, l, "box-fox", null)).toEqual({ arrow: null, said: "fill-first" });
    expect(tapAt(scene, l, "box-fox", "B2")).toEqual({
      move: { fill: { at: "B2", thing: "fox" } },
      arrow: null,
    });
    // A cell the sheet gives a thing takes no tap.
    const a1 = l.cells[0] as Box;
    expect(tap(scene, l, middle(a1), middle(a1), null)).toBeUndefined();
  });

  test("play step 4 of the lesson's key by taps to the brief's state, at a phone's panel and at the test host's width", () => {
    const scene = key();
    const fills = [
      ["A3", "rabbit"],
      ["B1", "fox"],
      ["B2", "rabbit"],
      ["C2", "owl"],
      ["C3", "fox"],
    ];
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      let state: State = kind.start(scene);
      let blank: string | null = null;
      for (const id of fills.flatMap(([cell, thing]) => [cell as string, `box-${thing}`])) {
        const next = tapAt(scene, l, id, blank) as Tap;
        blank = next.blank ?? null;
        if (next.move === undefined) continue;
        const played = kind.play(scene, state, next.move as Move, { version: 0, seed: "0" });
        if (!played.ok) throw new Error(played.reason);
        state = played.state;
      }
      expect(state).toEqual({
        marks: {},
        filled: { A3: "rabbit", B1: "fox", B2: "rabbit", C2: "owl", C3: "fox" },
        candidates_at: null,
      });
    }
  });

  test("ring the cell chosen inside its sides, and take no cell of the sheet beside a step", () => {
    const scene = key();
    const l = flatLayout(scene, PANEL);
    const b2 = l.cells[4] as Box;
    const [mark] = flatMarks(null, undefined, "B2");
    expect(mark).toEqual({ id: "B2", kind: "picked" });
    expect(markBox(mark as never, b2, l)).toMatchObject({ x: b2.x + 2, width: b2.width - 4 });
    const stepped = read({
      sheet: { rows: 2, cols: 2, things: { owl: { picture: "owl" } } },
      view: "flat",
      operations: { step: { cell: "A1" }, fill: { box: ["owl"] } },
    });
    const ids = targets(stepped, flatLayout(stepped, PANEL)).map((t) => t.id);
    expect(ids).toEqual(["A1", "A2", "B1", "B2", "box-owl"]);
    expect(targets(stepped, flatLayout(stepped, PANEL)).every((t) => !("blank" in t))).toBe(true);
  });
});

describe("what the panel says of a square's taps", () => {
  test("names the cell chosen and how to fill it, what to tap first, and the Escape that lets it go, in English and Russian", () => {
    expect(flatTapSaid({ said: "fill-picked" }, "?", undefined, "en")).toBe(
      "?: tap a thing among the options to put it here.",
    );
    expect(flatTapSaid({ said: "fill-picked" }, "пусто", undefined, "ru")).toBe(
      "пусто: нажми на вещь среди вариантов, чтобы поставить её сюда.",
    );
    expect(flatTapSaid({ said: "fill-first" }, "", undefined, "en")).toBe(
      "Tap a cell to fill first.",
    );
    expect(flatTapSaid({ said: "fill-first" }, "", undefined, "ru")).toBe(
      "Сначала нажми на клетку, которую надо заполнить.",
    );
    expect(flatWords("en").keys(false, false, true)).toContain("Escape lets the cell chosen go");
    expect(flatWords("ru").keys(false, false, true)).toContain("Escape снимает выбор клетки");
  });
});
