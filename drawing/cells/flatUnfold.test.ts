// Paper that opens fold by fold on the flat panel of cells: the button that opens a fold, whose
// room no state changes and whose tap the rules judge; the holes over the paper's back, each as its
// layer lies wherever the learner punched; no count of layers; the taps left at each state; a corner
// snipped off; the parts its moves act on; and the words, in English and Russian.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move } from "../../kinds/cells/kind.ts";
import { parts } from "../../kinds/cells/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { refusesTap, tap, targets } from "./flatGesture.ts";
import { holeShapes, unfoldFigures, unfolds } from "./flatPaper.ts";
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
        ["flat-unfold-words", "Раскрыть сгиб"],
      ]);
      expect(drawn(open).map(([look]) => look)).toEqual([
        "flat-unfold off",
        "flat-unfold-words off",
      ]);
    },
  );

  test("opens the last fold by a tap, and says why where there is none", () => {
    const l = flatLayout(key, PANEL);
    const at = middle(l.unfold?.box ?? l.sheet);
    const holding = { state: punched, held: { piece: null, ways: [] } as never };
    expect(tap(key, l, at, at, null, holding)?.move).toEqual(unfold);
    expect(refusesTap(key, l)).toBe(true);
    expect(refusal("not-punched", "en", "paper")).toBe("Punch the paper first.");
    expect(refusal("fold-first", "ru", "paper")).toBe("Сначала согни по каждой линии.");
    expect(refusal("unfolded", "ru", "paper")).toBe("Все сгибы уже раскрыты.");
  });

  test("is laid under no other paper, and is a part of the scene that has it", () => {
    const old = named("paper-flat-star");
    expect(unfolds(old)).toBe(false);
    expect(flatLayout(old, PANEL).unfold).toBeNull();
    expect(unfoldFigures(old, kind.start(old), null, "en")).toEqual([]);
    expect(parts(old).some(({ id }) => id === "unfold")).toBe(false);
    expect(parts(key).at(-1)).toEqual({ id: "unfold", of: "unfold" });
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
    expect(targets(twice, flatLayout(twice, PANEL), flat).map(({ id }) => id)).toEqual(["unfold"]);
    expect(kind.moves(twice, flat)).toEqual([]);
  });

  test("says and writes no count of its layers, which the scene may ask", () => {
    const shown = flatShown(key, folded, l);
    expect(shown.figures.some((f) => f.look.startsWith("count-"))).toBe(false);
    const cell = flatParts(key, folded, l, "en").find(({ id }) => id === "C5");
    expect(cell?.look).toBe("folded over");
  });

  test("takes a tap on its lines and cells until it is punched, then on the button alone", () => {
    const ids = (state: typeof start) => targets(key, l, state).map(({ id }) => id);
    expect(ids(start)).toEqual(expect.arrayContaining(["h2", "v3", "A1", "D6", "unfold"]));
    expect(ids(folded)).toEqual(["C4", "C5", "C6", "D4", "D5", "D6", "unfold"]);
    expect(ids(punched)).toEqual(["unfold"]);
    expect(ids(open)).toEqual(["unfold"]);
    const two = named("mirror-and-turn-3-two-punches");
    const once = stateAfter(two, ...packet, punch("D6"));
    expect(targets(two, flatLayout(two, PANEL), once)).toHaveLength(7);
  });

  test("names the parts its moves act on, and none on paper that opens whole", () => {
    expect([...packet, punch("C5"), unfold].map((move) => moveParts(key, move))).toEqual([
      ["h2"],
      ["v3"],
      ["C5"],
      ["unfold"],
    ]);
    expect(moveParts(named("paper-flat-star"), punch("C5"))).toEqual([]);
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
    "срезан правый нижний уголок в B3",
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
  expect(said("en")[2]).toContain("heart hole, half a turn, at A1");
  expect(said("ru")[2]).toContain("дырка «сердце», поворот на пол-оборота, в A1");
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
