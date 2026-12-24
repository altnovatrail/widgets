// Paper that opens fold by fold on the flat panel of cells: the button that opens a fold, whose
// room no state changes and whose tap the rules judge, and the arrow back beside it, faded where the
// scene or a lesson's step laid the paper; paper only shown, with neither and no tap; the sizes of
// the sheet and of the pictures beside it; the holes over the paper's back, each as its
// layer lies wherever the learner punched; no count of layers; the taps left at each state; a corner
// snipped off; the parts its moves act on; and the words, in English and Russian.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move } from "../../kinds/cells/kind.ts";
import { parts } from "../../kinds/cells/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { refusesTap, tap, tapOn, targets } from "./flatGesture.ts";
import { holeShapes, onlyShown, toUndo, unfoldFigures, unfolds } from "./flatPaper.ts";
import { optionPictures, pictureCell } from "./flatPictures.ts";
import { moveParts } from "./flatShowing.ts";
import { holeStamp } from "./flatSigns.ts";
import { refusal } from "./text.ts";

const fold = (line: string, lay: string): Move => ({ paper: { fold: { line, lay } } });
const punch = (cell: string): Move => ({ paper: { punch: { cell } } });
const unfold: Move = { paper: { unfold: {} } };
const packet = [fold("h2", "top"), fold("v3", "left")];

const key = named("mirror-and-turn-3-key");
const start = kind.start(key);
const folded = stateAfter(key, ...packet);
const punched = stateAfter(key, ...packet, punch("C5"));
const half = stateAfter(key, ...packet, punch("C5"), unfold);
const open = stateAfter(key, ...packet, punch("C5"), unfold, unfold);

describe("the button that opens a fold", () => {
  test.each([PANEL, PAGE_WIDTH])(
    "keeps its place under the sheet at %i whatever the state",
    (width) => {
      const l = flatLayout(key, width);
      const box = l.unfold?.box;
      if (box === undefined) throw new Error("no button");
      expect(box.y).toBeGreaterThanOrEqual(l.sheet.y + l.sheet.height);
      expect(box.y + box.height).toBeLessThan(l.height);
      expect(within(box, { x: 0, y: 0, width, height: l.height })).toBe(true);
      const looks = [start, folded, punched, half, open].map((state) => {
        const part = flatParts(key, state, l, "en").find(({ id }) => id === "unfold");
        expect(part?.box).toEqual(box);
        return part?.look;
      });
      expect(looks).toEqual(["no fold to open", "no fold to open", "", "", "no fold to open"]);
      const drawn = (state: typeof start) =>
        unfoldFigures(key, state, l.unfold, "ru").map((f) => [f.look, "text" in f ? f.text : ""]);
      expect(drawn(half)).toEqual([
        ["flat-unfold", ""],
        ["flat-unfold-words", "Развернуть сгиб"],
        ["flat-undo", ""],
        ["flat-undo-arrow", ""],
      ]);
      expect(drawn(open).map(([look]) => look)).toEqual([
        "flat-unfold off",
        "flat-unfold-words off",
        "flat-undo",
        "flat-undo-arrow",
      ]);
    },
  );

  test.each([PANEL, PAGE_WIDTH])(
    "has the arrow back beside it at %i, a target of its own",
    (width) => {
      const l = flatLayout(key, width);
      if (l.unfold === null) throw new Error("no button");
      const { box, back } = l.unfold;
      expect(back.x).toBe(box.x + box.width + 8);
      expect([back.y, back.width, back.height]).toEqual([box.y, box.height, box.height]);
      expect(within(back, { x: 0, y: 0, width, height: l.height })).toBe(true);
      // The two stand in the middle together.
      expect(Math.abs(box.x + (back.x + back.width) - width)).toBeLessThanOrEqual(1);
      expect(Math.min(back.width, back.height)).toBeGreaterThanOrEqual(24);
    },
  );

  test("fades the arrow back where the paper lies as the scene or a lesson's step laid it", () => {
    expect([start, folded, punched, half, open].map((state) => toUndo(key, state))).toEqual([
      false,
      true,
      true,
      true,
      true,
    ]);
    expect([punched, half, open].map((state) => toUndo(key, state, half))).toEqual([
      false,
      false,
      true,
    ]);
    const l = flatLayout(key, PANEL);
    const looks = (from?: typeof start) => [
      unfoldFigures(key, half, l.unfold, "en", from).map(({ look }) => look),
      flatParts(key, half, l, "en", undefined, undefined, from).find(({ id }) => id === "undo"),
    ];
    const part = { id: "undo", label: "One step back", box: l.unfold?.back };
    expect(looks()).toEqual([
      ["flat-unfold", "flat-unfold-words", "flat-undo", "flat-undo-arrow"],
      { ...part, look: "" },
    ]);
    expect(looks(half)).toEqual([
      ["flat-unfold", "flat-unfold-words", "flat-undo off", "flat-undo-arrow off"],
      { ...part, look: "nothing to take back" },
    ]);
  });

  test("leaves the arrow's tap to the shell's undo: no move of the kind takes one back", () => {
    const l = flatLayout(key, PANEL);
    const back = targets(key, l, half).find(({ id }) => id === "undo");
    if (back === undefined) throw new Error("no arrow");
    expect(back).toEqual({ id: "undo", box: l.unfold?.back, back: true });
    expect(tapOn(back, null)).toEqual({ arrow: null });
    expect(refusal("no-undo", "en")).toBe("There is nothing to take back here.");
    expect(refusal("no-undo", "ru")).toBe("Здесь нечего возвращать.");
  });

  test("opens the last fold by a tap, and says why where there is none", () => {
    const l = flatLayout(key, PANEL);
    const at = middle(l.unfold?.box ?? l.sheet);
    const holding = { state: punched, held: { piece: null, ways: [] } as never };
    expect(tap(key, l, at, at, null, holding)?.move).toEqual(unfold);
    expect(refusesTap(key, l)).toBe(true);
    expect(refusal("not-punched", "en", "paper")).toBe("Punch the paper first.");
    expect(refusal("fold-first", "ru", "paper")).toBe("Сначала согни по каждой линии.");
    expect(refusal("unfolded", "ru", "paper")).toBe("Все сгибы уже развёрнуты.");
    expect(refusal("too-many-folds", "en", "paper")).toBe(
      "There are not so many folds left to open.",
    );
    expect(refusal("too-many-folds", "ru", "paper")).toBe(
      "Столько сгибов здесь уже не развернуть.",
    );
  });

  test("is laid under no other paper, and is a part of the scene that has it", () => {
    const old = named("paper-flat-star");
    expect(unfolds(old)).toBe(false);
    expect(flatLayout(old, PANEL).unfold).toBeNull();
    expect(unfoldFigures(old, kind.start(old), null, "en")).toEqual([]);
    expect(parts(old).some(({ id }) => id === "unfold")).toBe(false);
    expect(parts(key).filter(({ of }) => of === "unfold")).toEqual([
      { id: "unfold", of: "unfold" },
      { id: "undo", of: "unfold" },
    ]);
  });
});

describe("the paper at a state", () => {
  const l = flatLayout(key, PANEL);

  test("shows each hole over its back, as its layer lies", () => {
    expect([...holeShapes(key, punched)]).toEqual([[16, { sign: "star" }]]);
    expect([...holeShapes(key, half).keys()]).toEqual([13, 16]);
    expect([...holeShapes(key, open)].map(([cell, mark]) => [cell, mark.turned ?? 0])).toEqual([
      [7, 2],
      [10, 2],
      [13, 0],
      [16, 0],
    ]);
    const shown = flatShown(key, half, l);
    expect(shown.holes.map((stamp) => stamp.look)).toEqual(["flat-hole", "flat-hole"]);
    expect(shown.figures.some((f) => f.look === "flat-paper-back")).toBe(true);
  });

  test("cuts a punch where the statement has none in the statement's first shape", () => {
    const two = named("mirror-and-turn-3-two-punches");
    const shapes = holeShapes(two, stateAfter(two, ...packet, punch("C5"), punch("D6")));
    expect([...shapes]).toEqual([
      [16, { sign: "star" }],
      [23, {}],
    ]);
    const bare = read({
      sheet: { rows: 1, cols: 4 },
      view: "flat",
      operations: { paper: { unfold: true } },
    });
    expect([...holeShapes(bare, stateAfter(bare, punch("A2"))).values()]).toEqual([{}]);
    // Punched with no fold made it lies open: the panel takes no tap and the rules no move.
    const twice = read({
      sheet: { rows: 1, cols: 4 },
      view: "flat",
      operations: { paper: { unfold: true, punches: 2 } },
    });
    const flat = stateAfter(twice, punch("A4"));
    expect(targets(twice, flatLayout(twice, PANEL), flat).map(({ id }) => id)).toEqual([
      "unfold",
      "undo",
    ]);
    expect(kind.moves(twice, flat)).toEqual([]);
  });

  test("says and writes no count of its layers, which the scene may ask", () => {
    const shown = flatShown(key, folded, l);
    expect(shown.figures.some((f) => f.look.startsWith("count-"))).toBe(false);
    const cell = flatParts(key, folded, l, "en").find(({ id }) => id === "C5");
    expect(cell?.look).toBe("folded over");
  });

  test("takes a tap on its lines and cells until it is punched, then on the button alone", () => {
    const ids = (state: typeof start) =>
      targets(key, l, state).flatMap(({ id }) => (id.startsWith("option-") ? [] : [id]));
    expect(ids(start)).toEqual(expect.arrayContaining(["h2", "v3", "A1", "D6", "unfold", "undo"]));
    expect(ids(folded)).toEqual(["C4", "C5", "C6", "D4", "D5", "D6", "unfold", "undo"]);
    expect(ids(punched)).toEqual(["unfold", "undo"]);
    expect(ids(open)).toEqual(["unfold", "undo"]);
    const two = named("mirror-and-turn-3-two-punches");
    const once = stateAfter(two, ...packet, punch("D6"));
    expect(targets(two, flatLayout(two, PANEL), once)).toHaveLength(8);
  });

  test("names the parts its moves act on, and none on paper that opens whole", () => {
    expect([...packet, punch("C5"), unfold].map((move) => moveParts(key, move))).toEqual([
      ["h2"],
      ["v3"],
      ["C5"],
      ["unfold"],
    ]);
    expect(moveParts(named("paper-flat-star"), punch("C5"))).toEqual([]);
    expect(moveParts(named("mirror-and-turn-3-fork"), unfold)).toEqual([]);
  });
});

test("a corner snipped off takes its cell's own corner, with an edge along the cut alone", () => {
  const cell = { x: 10, y: 20, width: 40, height: 40 };
  const stamp = holeStamp({ sign: "corner", turned: 1 }, cell);
  expect(stamp.box).toEqual(cell);
  expect(stamp.figures).toMatchObject([
    { look: "snip", d: "M100 0 L100 62 L38 0 Z" },
    { look: "snip-edge", d: "M100 62 L38 0" },
  ]);
  const scene = named("mirror-and-turn-3-corner");
  const said = flatParts(scene, kind.start(scene), flatLayout(scene, PANEL), "ru");
  expect(said.find(({ id }) => id === "option-c")?.label).toContain(
    "срезано: левый верхний уголок в C4",
  );
  // Eight corners off are said within the length of a part's label.
  const mat = named("mirror-and-turn-cells-teddy-mat");
  const label = flatParts(mat, kind.start(mat), flatLayout(mat, PANEL), "en").find(
    ({ id }) => id === "option-a",
  )?.label;
  expect(label).toBe(
    "A, snipped off: bottom left corner at A1 and C1, top right corner at A3 and C3, top left corner at B1 and D1, bottom right corner at B3 and D3",
  );
});

test("the pictures of an option say how each hole's shape lies, which alone may tell two apart", () => {
  const scene = named("mirror-and-turn-3-fork");
  const said = (lang: "en" | "ru") =>
    flatParts(scene, kind.start(scene), flatLayout(scene, PANEL), lang)
      .filter(({ id }) => id.startsWith("option-"))
      .map(({ label }) => label);
  expect(new Set(said("en")).size).toBe(4);
  expect(new Set(said("ru")).size).toBe(4);
  expect(said("en")[3]).toContain("heart hole, half a turn, at A1");
  expect(said("ru")[3]).toContain("дырка «сердце», поворот на пол-оборота, в A1");
});

test("the button lies within the panel under a strip's box, where a scene has both", () => {
  const both = read({
    sheet: { rows: 2, cols: 4 },
    view: "flat",
    operations: {
      paper: { unfold: true },
      strip: { from: "A1", arrows: ["right", null], box: ["up", "down", "right"] },
    },
  });
  const l = flatLayout(both, PANEL);
  const box = l.unfold?.box ?? l.sheet;
  expect(box.y).toBeGreaterThan(l.strip?.box?.cells[0]?.y ?? 0);
  expect(box.y + box.height).toBeLessThan(l.height);
});

describe("paper only shown", () => {
  const fork = named("mirror-and-turn-3-fork");
  const riddle = named("mirror-and-turn-3-riddle");
  const packed = stateAfter(fork, ...packet, punch("D6"));

  test("has no button, no arrow and no room for them, and takes a tap on its pictures alone", () => {
    expect([fork, riddle, key].map(onlyShown)).toEqual([true, true, false]);
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(fork, width);
      expect(l.unfold).toBeNull();
      expect(unfoldFigures(fork, packed, l.unfold, "en")).toEqual([]);
      for (const state of [kind.start(fork), packed]) {
        expect(targets(fork, l, state).map(({ id }) => id)).toEqual([
          "option-a",
          "option-b",
          "option-c",
          "option-d",
        ]);
        const ids = flatParts(fork, state, l, "en").map(({ id }) => id);
        expect(ids.filter((id) => id === "unfold" || id === "undo")).toEqual([]);
      }
      expect(refusesTap(fork, l)).toBe(false);
    }
  });

  test("shows its folds, its punch and the sheet a fork's option opened, as the rules lay them", () => {
    const l = flatLayout(fork, PANEL);
    const holes = (state: typeof start) => flatShown(fork, state, l).holes.length;
    expect(holes(packed)).toBe(1);
    expect(holes(stateAfter(fork, ...packet, punch("D6"), unfold))).toBe(2);
    expect(
      holes(stateAfter(fork, ...packet, punch("D6"), { paper: { unfold: { folds: 2 } } })),
    ).toBe(4);
  });
});

test("lays the sheet and four pictures of it in one line on an iPad, larger cells where nothing stands beside it", () => {
  const side = (width: number) => flatLayout(key, width).cells[0]?.width;
  expect([side(PANEL), side(PAGE_WIDTH)]).toEqual([40, 48]);
  const pictures = flatLayout(key, 630).pictures;
  const tops = new Set(pictures?.copies.map(({ box }) => box.y));
  expect(tops.size).toBe(1);
  expect(pictureCell(4, 6, 630, "ipad", true)).toBeGreaterThanOrEqual(22);
  // The same pictures beside paper that opens whole keep the larger cells of every other scene.
  expect(pictureCell(4, 6, 630, "ipad")).toBeGreaterThan(pictureCell(4, 6, 630, "ipad", true));
  expect(optionPictures(key)).toHaveLength(4);
});
