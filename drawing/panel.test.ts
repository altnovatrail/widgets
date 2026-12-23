// What every panel of one SVG works out alike: the target a touch taps, a lesson's step told from
// another, the keys' cursor, what a screen reader is told of the part it reaches, the showings kept
// by the version they were made at, a motion's share eased, and a mark round its part kept within
// the panel.
import { describe, expect, test } from "vitest";
import {
  chosenRing,
  cursorSaid,
  cursorStep,
  eased,
  hiddenOf,
  hitIn,
  inBox,
  inPanel,
  type Kept,
  keptAt,
  keptWith,
  lessonStep,
  markBox,
  optionLetter,
  pillsUnder,
  pointInPanel,
  tapIn,
  tappedOn,
} from "./panel.ts";

test("an option is called by the letter its one-letter ID is, and by none for any other ID", () => {
  expect(["a", "e", "z"].map(optionLetter)).toEqual(["A", "E", "Z"]);
  expect(["A", "box-a", "ab", "1", ""].map(optionLetter)).toEqual([null, null, null, null, null]);
});

describe("a touch", () => {
  const box = { x: 10, y: 10, width: 20, height: 20 };
  const targets = [
    { id: "a", box },
    { id: "b", box: { x: 40, y: 10, width: 20, height: 20 } },
  ];
  const holds = (t: (typeof targets)[number], p: { x: number; y: number }) => inBox(p, t.box);

  test("lies in a box on its edges and within, and not past them", () => {
    expect(inBox({ x: 10, y: 30 }, box)).toBe(true);
    expect(inBox({ x: 20, y: 20 }, box)).toBe(true);
    expect(inBox({ x: 9.9, y: 20 }, box)).toBe(false);
    expect(inBox({ x: 20, y: 30.1 }, box)).toBe(false);
  });

  test("taps the target it was pressed and lifted on, and none it began or ended off", () => {
    expect(tappedOn(targets, { x: 12, y: 12 }, { x: 28, y: 28 }, holds)?.id).toBe("a");
    expect(tappedOn(targets, { x: 45, y: 20 }, { x: 50, y: 20 }, holds)?.id).toBe("b");
    expect(tappedOn(targets, { x: 12, y: 12 }, { x: 50, y: 20 }, holds)).toBeUndefined();
    expect(tappedOn(targets, { x: 0, y: 0 }, { x: 20, y: 20 }, holds)).toBeUndefined();
    expect(tappedOn(targets, { x: 20, y: 20 }, { x: 35, y: 20 }, holds)).toBeUndefined();
  });

  test("taps the target it began on where it is lifted on the edge two share", () => {
    const side = [
      { id: "a", box },
      { id: "b", box: { x: 30, y: 10, width: 20, height: 20 } },
    ];
    expect(tappedOn(side, { x: 40, y: 20 }, { x: 30, y: 20 }, holds)?.id).toBe("b");
    expect(tappedOn(side, { x: 20, y: 20 }, { x: 30, y: 20 }, holds)?.id).toBe("a");
  });

  test("by the boxes alone: hits the first target where two overlap, and taps as tappedOn", () => {
    const over = [
      { id: "a", box: { x: 0, y: 0, width: 40, height: 40 } },
      { id: "b", box: { x: 30, y: 0, width: 40, height: 40 } },
    ];
    expect(hitIn(over, { x: 35, y: 10 })?.id).toBe("a");
    expect(hitIn(over, { x: 60, y: 10 })?.id).toBe("b");
    expect(hitIn(over, { x: 60, y: 50 })).toBeUndefined();
    expect(tapIn(targets, { x: 12, y: 12 }, { x: 28, y: 28 })?.id).toBe("a");
    expect(tapIn(targets, { x: 12, y: 12 }, { x: 50, y: 20 })).toBeUndefined();
  });
});

describe("a lesson's step", () => {
  test("tells steps apart by their place and the fork's option, and is empty outside a lesson", () => {
    expect(lessonStep(undefined)).toBe("");
    expect(lessonStep({ step: 2 })).toBe("2:");
    expect(lessonStep({ step: 2, option: 0 })).toBe("2:0");
  });

  test("hides the parts its view names, and none outside a lesson or where it names none", () => {
    expect(hiddenOf({})).toEqual([]);
    expect(hiddenOf({ lesson: {} })).toEqual([]);
    expect(hiddenOf({ lesson: { hidden: ["col:a", "col:b"] } })).toEqual(["col:a", "col:b"]);
  });
});

describe("the keys' cursor", () => {
  test("moves along what a tap acts on, stopping at its ends", () => {
    expect(cursorStep(6, 0, "ArrowRight")).toBe(1);
    expect(cursorStep(6, 0, "ArrowDown")).toBe(1);
    expect(cursorStep(6, 5, "ArrowRight")).toBe(5);
    expect(cursorStep(6, 3, "ArrowLeft")).toBe(2);
    expect(cursorStep(6, 0, "ArrowUp")).toBe(0);
    expect(cursorStep(6, 3, "Home")).toBe(0);
    expect(cursorStep(6, 3, "End")).toBe(5);
  });

  test("stays for any other key, and where a tap acts on nothing", () => {
    expect(cursorStep(6, 3, "a")).toBeUndefined();
    expect(cursorStep(6, 3, "Enter")).toBeUndefined();
    expect(cursorStep(0, 0, "ArrowRight")).toBeUndefined();
    expect(cursorStep(0, 0, "End")).toBeUndefined();
  });

  test("tells a screen reader the part it reaches by its label, and its look where it has one", () => {
    expect(cursorSaid({ label: "A: blue", look: "chosen" })).toBe("A: blue, chosen");
    expect(cursorSaid({ label: "A: blue", look: "" })).toBe("A: blue");
    expect(cursorSaid(undefined)).toBe("");
  });
});

describe("the showings kept", () => {
  const joined = (before: readonly string[], showing: readonly string[]) => [...before, ...showing];

  test("lie beside those of the same version, by the kind's joining", () => {
    const first = keptWith(undefined, ["run"], 3, joined);
    expect(first).toEqual({ shown: ["run"], version: 3 });
    expect(keptWith(first, ["answer"], 3, joined)).toEqual({
      shown: ["run", "answer"],
      version: 3,
    });
  });

  test("give way to a showing made at another version", () => {
    const kept: Kept<readonly string[]> = { shown: ["run"], version: 3 };
    expect(keptWith(kept, ["answer"], 4, joined)).toEqual({ shown: ["answer"], version: 4 });
  });

  test("are laid at the version they were made at alone", () => {
    const kept: Kept<readonly string[]> = { shown: ["run"], version: 3 };
    expect(keptAt(kept, 3)).toEqual(["run"]);
    expect(keptAt(kept, 4)).toBeUndefined();
    expect(keptAt(kept, undefined)).toBeUndefined();
    expect(keptAt(undefined, 3)).toBeUndefined();
    expect(keptAt(undefined, undefined)).toBeUndefined();
  });
});

describe("a mark at the panel's edge", () => {
  const panel = { width: 298, height: 120 };

  test("keeps a polygon's corner within the panel, half its stroke inside each edge", () => {
    expect(pointInPanel({ x: -3, y: 130 }, panel)).toEqual({ x: 1.5, y: 118.5 });
    expect(pointInPanel({ x: 300, y: -1 }, panel)).toEqual({ x: 296.5, y: 1.5 });
    expect(pointInPanel({ x: 40, y: 60 }, panel)).toEqual({ x: 40, y: 60 });
  });

  test("is kept within the panel, half its stroke inside each edge, its corners as they were", () => {
    expect(inPanel({ x: -9, y: -4, width: 60, height: 50, r: 20 }, panel)).toEqual({
      x: 1.5,
      y: 1.5,
      width: 49.5,
      height: 44.5,
      r: 20,
    });
    expect(inPanel({ x: 250, y: 90, width: 60, height: 40 }, panel)).toEqual({
      x: 250,
      y: 90,
      width: 46.5,
      height: 28.5,
    });
  });

  test("stays as it is where it lies inside", () => {
    const inside = { x: 20, y: 20, width: 40, height: 40, r: 8 };
    expect(inPanel(inside, panel)).toEqual(inside);
  });
});

describe("a mark's rectangle round a part's box", () => {
  const panel = { width: 298, height: 300 };
  const box = { x: 100, y: 100, width: 44, height: 36 };

  test("lies 2 round what it points at, the cursor on the edge", () => {
    expect(markBox({ id: "add-fence-duck", kind: "highlight" }, box, panel)).toEqual({
      x: 98,
      y: 98,
      width: 48,
      height: 40,
      r: 6,
    });
    expect(markBox({ id: "add-fence-duck", kind: "cursor" }, box, panel)).toEqual({ ...box, r: 4 });
  });

  test("is a pill round an option", () => {
    expect(markBox({ id: "option-5", kind: "hint" }, box, panel).r).toBe(20);
  });

  test("keeps within the panel", () => {
    const m = markBox(
      { id: "yard", kind: "lesson" },
      { x: 0, y: 0, width: 298, height: 50 },
      panel,
    );
    expect(m.x).toBeGreaterThan(0);
    expect(m.x + m.width).toBeLessThan(298);
  });
});

test("eases a motion's share at both ends, within 0 and 1", () => {
  expect([-1, 0, 0.5, 1, 2].map(eased)).toEqual([0, 0, 0.5, 1, 1]);
  expect(eased(0.1)).toBeCloseTo(0.028);
  expect(eased(0.9)).toBeCloseTo(0.972);
});

describe("the options as pills", () => {
  const sizes = { above: 10, height: 36, least: 44, pad: 10, size: 15, gap: 6 };
  const options = (labels: readonly string[]) => labels.map((label) => ({ id: label, label }));

  test("lay none where the scene has none, their foot the top itself", () => {
    expect(pillsUnder(null, 298, 0, 100, sizes)).toEqual({ laid: [], figures: [], bottom: 100 });
  });

  test("stand in one centred line under the top, at least the least wide, each its pill and face", () => {
    const { laid, figures, bottom } = pillsUnder(options(["1", "6", "7", "9"]), 298, 0, 100, sizes);
    expect(laid.map((o) => o.box)).toEqual(
      [0, 1, 2, 3].map((i) => ({ x: 52 + i * 50, y: 110, width: 44, height: 36 })),
    );
    expect(figures.map((f) => f.look)).toEqual(Array(4).fill(["option", "option-face"]).flat());
    expect(bottom).toBe(146);
  });

  test("wrap into a second line where the room ends, a long label written smaller", () => {
    const long = "a long label of many words";
    const { laid, bottom } = pillsUnder(options(["1", "2", long]), 200, 4, 0, sizes);
    expect(laid.map((o) => o.box.y)).toEqual([10, 10, 52]);
    expect(laid[2]?.box.width).toBe(192);
    expect(laid[2]?.size).toBeLessThan(15);
    expect(bottom).toBe(88);
  });

  test("ring the one chosen 3 out from its pill", () => {
    expect(chosenRing({ x: 10, y: 20, width: 44, height: 36 }, 18)).toEqual({
      el: "rect",
      look: "option-chosen",
      x: 7,
      y: 17,
      width: 50,
      height: 42,
      rx: 21,
    });
  });
});
