// What the panel of balance shows of a state on rows of shapes and numbers: the number written in
// every copy of a shape, what is taken off both sides struck, what is supposed off one side faded,
// the beam a supposition tips and its "=" ringed, the number and the shape chosen, the parts' looks
// in words, and the parts a lesson's next tap names.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import type { Box } from "../frame.ts";
import { shownItems } from "./answer.ts";
import { layout } from "./layout.ts";
import {
  drawnItems,
  heldUnder,
  itemsHeld,
  lowerOf,
  rowLooks,
  rowMarks,
  rowNotes,
  rowStrokes,
  rowsHeldOf,
  sumWords,
} from "./rowShowing.ts";
import type { LaidRows } from "./rows.ts";
import { framedBoxes, markBox, partBoxes, shownParts, tapped } from "./showing.ts";

const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
const read = (name: string): Scene => {
  const v = JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: unknown };
  const r = balance.read(v.scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const key = read("shape-sums-lesson-key");
const fork = read("shape-sums-lesson-fork");
const rowsOf = (scene: Scene): LaidRows => layout(scene, 306, "en").rows as LaidRows;
const state = (s: object) => s as unknown as State;

describe("what a state holds on rows", () => {
  test("is the number chosen, the numbers written, what is taken and supposed, as the rules read them", () => {
    expect(
      rowsHeldOf(
        fork,
        state({
          chosen: 7,
          values: { square: 10 },
          taken: { "1": { square: 1 } },
          supposed: { take: 10, from: "right", row: 1 },
        }),
      ),
    ).toEqual({
      chosen: 7,
      values: { square: 10 },
      taken: { "1": { square: 1 } },
      supposed: { take: 10, from: "right", row: 1 },
      guess: null,
      breaks: [],
      together: null,
    });
    // A number not in the box is no choice.
    expect(rowsHeldOf(fork, state({ chosen: 5, values: {}, taken: {} })).chosen).toBeNull();
  });

  test("is nothing on rows of moves, drawn for the pen", () => {
    const moves = read("shape-sums-triangle-then-star");
    expect(rowsHeldOf(moves, state({ balances: [] }))).toEqual({
      chosen: null,
      values: {},
      taken: {},
      supposed: null,
      guess: null,
      breaks: [],
      together: null,
    });
  });

  test("is a shape's number supposed and the rows it breaks, with the numbers the rows tell", () => {
    const guess = read("shape-sums-suppose-number");
    const held = (shape: string, number: number) =>
      rowsHeldOf(
        guess,
        state({ chosen: null, values: {}, taken: {}, supposed: { shape, number } }),
      );
    expect(held("square", 1)).toMatchObject({
      supposed: null,
      guess: { shape: "square", number: 1 },
      breaks: [2],
      together: null,
    });
    expect(held("square", 17).breaks).toEqual([]);
    expect(held("circle", 9).breaks).toEqual([1, 2]);
  });
});

describe("each item", () => {
  test('holds the number written in every copy of its shape, and nothing in a number or the "?"', () => {
    const held = itemsHeld(
      rowsOf(key),
      rowsHeldOf(key, state({ chosen: null, values: { circle: 4 }, taken: {} })),
    );
    expect(held.get("row-1-left-1")?.written).toBe(4);
    expect(held.get("row-2-left-1")?.written).toBe(4);
    expect(held.get("row-2-left-2")?.written).toBe(4);
    expect(held.get("row-1-left-2")?.written).toBeNull();
    expect(held.get("row-3-left-1")?.written).toBeNull();
    expect(held.get("row-1-right-1")).toEqual({
      written: null,
      guessed: false,
      struck: false,
      off: false,
    });
  });

  test("taken off both sides is struck, the last copy on each side", () => {
    const taken = rowsHeldOf(
      fork,
      state({ chosen: null, values: {}, taken: { "1": { square: 1 } }, supposed: null }),
    );
    const held = itemsHeld(rowsOf(fork), taken);
    const struck = [...held].filter(([, h]) => h.struck).map(([id]) => id);
    expect(struck).toEqual(["row-1-left-2", "row-1-right-1"]);
  });

  test("supposed taken off one side is faded, the last copy not struck, a shape's or a number's", () => {
    const off = (s: object) =>
      [...itemsHeld(rowsOf(fork), rowsHeldOf(fork, state(s)))]
        .filter(([, h]) => h.off)
        .map(([id]) => id);
    expect(
      off({
        chosen: null,
        values: {},
        taken: {},
        supposed: { take: "square", from: "left", row: 1 },
      }),
    ).toEqual(["row-1-left-2"]);
    expect(
      off({ chosen: null, values: {}, taken: {}, supposed: { take: 10, from: "right", row: 1 } }),
    ).toEqual(["row-1-right-2"]);
    expect(
      off({
        chosen: null,
        values: {},
        taken: { "1": { square: 1 } },
        supposed: { take: "square", from: "left", row: 1 },
      }),
    ).toEqual(["row-1-left-1"]);
  });

  test("is drawn as it shows the state: its look, and struck or faded", () => {
    const held = rowsHeldOf(
      fork,
      state({ chosen: null, values: { square: 7 }, taken: { "1": { square: 1 } }, supposed: null }),
    );
    const items = drawnItems(fork, rowsOf(fork), held);
    expect(items.map((it) => [it.id, it.look])).toEqual([
      ["row-1-left-1", ""],
      ["row-1-left-2", "struck"],
      ["row-1-left-3", ""],
      ["row-1-right-1", "struck"],
      ["row-1-right-2", ""],
      ["row-2-left-1", ""],
      ["row-2-right-1", ""],
    ]);
    expect(items[0]?.shown).toEqual({ look: { shape: "square", color: "green" }, written: 7 });
    expect(items[2]?.shown).toEqual({ number: 3 });
    expect(items.at(-1)?.shown).toEqual({ asked: true });
    // The one square of the scene carries no mark; two shapes alike but for their colours do.
    const twins = balance.read({
      things: {
        a: { shape: "square", color: "green" },
        b: { shape: "square", color: "red" },
        c: { shape: "circle", color: "blue" },
      },
      balances: [
        { left: [{ thing: "a" }], right: [{ number: 3 }], tilt: "level" },
        { left: [{ thing: "b" }, { thing: "c" }], right: [{ number: 9 }], tilt: "level" },
      ],
      box: [3, 9],
    });
    if (!twins.ok) throw new Error(JSON.stringify(twins.errors));
    const none = rowsHeldOf(twins.scene, state({ chosen: null, values: {}, taken: {} }));
    const marked = drawnItems(twins.scene, rowsOf(twins.scene), none).filter(
      (it) => "marked" in it.shown,
    );
    expect(marked.map((it) => it.id)).toEqual(["row-1-left-1", "row-2-left-1"]);
    const supposed = drawnItems(
      fork,
      rowsOf(fork),
      rowsHeldOf(
        fork,
        state({
          chosen: null,
          values: {},
          taken: {},
          supposed: { take: 10, from: "right", row: 1 },
        }),
      ),
    );
    expect(supposed.find((it) => it.id === "row-1-right-2")?.look).toBe("off");
  });
});

describe("the beams and the strokes", () => {
  test("tip the row a supposition names down on its other side, every other row level", () => {
    const held = rowsHeldOf(
      fork,
      state({
        chosen: null,
        values: {},
        taken: {},
        supposed: { take: "square", from: "left", row: 1 },
      }),
    );
    expect([...lowerOf(fork, rowsOf(fork), held)]).toEqual([[1, "right"]]);
    expect([
      ...lowerOf(
        fork,
        rowsOf(fork),
        rowsHeldOf(fork, state({ chosen: null, values: {}, taken: {}, supposed: null })),
      ),
    ]).toEqual([]);
  });

  test("tip a row by the scene's tilt where the scene tips it", () => {
    const tipped = balance.read({
      things: { s: { shape: "star", color: "green" } },
      balances: [{ left: [{ thing: "s" }], right: [{ number: 3 }], tilt: "left" }],
      moves: ["off", "swap", "share"],
    });
    if (!tipped.ok) throw new Error(JSON.stringify(tipped.errors));
    const rows = layout(tipped.scene, 306, "en").rows as LaidRows;
    expect([...lowerOf(tipped.scene, rows, rowsHeldOf(tipped.scene, state({})))]).toEqual([
      [1, "left"],
    ]);
  });

  test("are each row's beam and a stroke across each item struck", () => {
    const held = rowsHeldOf(
      fork,
      state({ chosen: null, values: {}, taken: { "1": { square: 1 } }, supposed: null }),
    );
    const strokes = rowStrokes(fork, rowsOf(fork), held);
    expect(strokes.map((d) => d.look)).toEqual(["row-beam", "strike", "strike", "row-beam"]);
  });
});

describe("a shape's number supposed", () => {
  const guess = read("shape-sums-suppose-number");
  const s = state({
    chosen: null,
    values: {},
    taken: {},
    supposed: { shape: "square", number: 1 },
  });

  test("is written in every copy of the shape, which looks supposed, and rings each row it breaks", () => {
    const held = rowsHeldOf(guess, s);
    const items = itemsHeld(rowsOf(guess), held);
    expect(items.get("row-2-left-1")).toMatchObject({ written: 1, guessed: true });
    expect(items.get("row-1-left-1")).toMatchObject({ written: null, guessed: false });
    expect(rowMarks(rowsOf(guess), held, null)).toEqual([
      { id: "row-2-eq", kind: "break" },
      { id: "row-2-left-1", kind: "supposed" },
      { id: "row-3-left-1", kind: "supposed" },
    ]);
    const looks = Object.fromEntries(rowLooks(guess, rowsOf(guess), held, "en"));
    expect(looks["row-2-left-1"]).toBe("supposed 1");
    expect(looks["row-2"]).toBe("doesn't fit");
    const ru = Object.fromEntries(rowLooks(guess, rowsOf(guess), held, "ru"));
    expect(ru["row-2-left-1"]).toContain("1");
    expect(ru["row-2"]).toBe("не сходится");
  });

  test("says beside each row it breaks that the row does not fit, half way down its items, and beside no other", () => {
    const notes = (shape: string, number: number, lang: "en" | "ru") => {
      const laid = rowsOf(guess);
      const holds = state({ chosen: null, values: {}, taken: {}, supposed: { shape, number } });
      return rowNotes(laid, rowsHeldOf(guess, holds), lang);
    };
    const [note, ...more] = notes("square", 1, "ru");
    expect(more).toEqual([]);
    const row = rowsOf(guess).rows[1];
    const last = row?.items.at(-1)?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(note).toMatchObject({ look: "row-note", text: "не сходится", y: last.y + 14 });
    expect(note?.el === "text" && note.x).toBe(last.x + last.width + 14);
    const both = notes("circle", 9, "en");
    expect(both.map((d) => (d.el === "text" ? d.text : ""))).toEqual([
      "doesn't fit",
      "doesn't fit",
    ]);
    expect(notes("square", 17, "en")).toEqual([]);
  });

  test("gives way to the solver's number of its shape, and to no other shape's", () => {
    const held = rowsHeldOf(guess, s);
    expect(heldUnder(held, { circle: 8, square: 17 })).toEqual({
      ...held,
      guess: null,
      breaks: [],
      together: null,
    });
    expect(heldUnder(held, { circle: 8 })).toBe(held);
    expect(heldUnder(held, undefined)).toBe(held);
  });

  test("has its word clear of the highlight of its row, and within the camera's frame of it", () => {
    for (const width of [298, 630]) {
      const l = layout(guess, width, "ru");
      const row = l.rows?.rows[1];
      if (row === undefined) throw new Error("no row");
      const ring = markBox(row.id, row.box, "highlight");
      expect(ring.x + ring.width + 1.25).toBeLessThan(row.note.x);
      const framed = framedBoxes(shownParts(guess, s, l, "ru"), l);
      expect(framed.get("row-2")).toEqual({
        ...row.box,
        width: row.note.x + 7 * (l.rows?.sizes.note.size ?? 0) - row.box.x,
      });
      expect(framed.get("row-2-eq")).toEqual(row.eq.box);
    }
    // A scene that supposes no number frames each part at its box.
    const l = layout(key, 298, "en");
    const parts = shownParts(key, balance.start(key), l, "en");
    expect(framedBoxes(parts, l)).toEqual(partBoxes(key, l, "en"));
  });

  test("draws a term taken away after a minus", () => {
    const items = rowsOf(guess).rows[1]?.items ?? [];
    expect(items.map((it) => ("minus" in it.token ? `-${it.id}` : it.id))).toEqual([
      "row-2-left-1",
      "-row-2-left-2",
      "row-2-right-1",
    ]);
  });
});

describe("the parts of rows", () => {
  test("show the number written, what is taken or supposed, a row that tips and the number chosen", () => {
    const s = state({
      chosen: 7,
      values: { square: 7 },
      taken: { "1": { square: 1 } },
      supposed: { take: 10, from: "right", row: 1 },
    });
    const looks = Object.fromEntries(rowLooks(fork, rowsOf(fork), rowsHeldOf(fork, s), "en"));
    expect(looks).toEqual({
      "row-1-left-1": "number 7",
      "row-1-left-2": "number 7, taken off both sides",
      "row-1-right-1": "number 7, taken off both sides",
      "row-1-right-2": "supposed taken off",
      "row-2-left-1": "number 7",
      "row-1": "tips, its left side lower",
      "number-7": "chosen",
    });
    const ru = Object.fromEntries(rowLooks(fork, rowsOf(fork), rowsHeldOf(fork, s), "ru"));
    expect(ru["row-1"]).toBe("наклонён, левая сторона ниже");
    expect(ru["row-1-left-1"]).toBe("число 7");
    const parts = shownParts(fork, s, layout(fork, 306, "en"), "en");
    expect(parts.find((p) => p.id === "number-7")).toMatchObject({ label: "7", look: "chosen" });
    expect(parts.find((p) => p.id === "row-2-right-1")).toMatchObject({
      label: "question mark",
      look: "",
    });
  });
});

// The lesson's Ключ of grade 3: a triangle + a circle = 17, the circle + a square = 13, the triangle
// + the square = 20, its rows joined.
describe("the new row", () => {
  const joining = read("shape-sums-3-key");
  const at = (rows: number[], halves = 0, off: number[] = []) =>
    state({ chosen: null, joined: { rows, halves, off } });
  const laid = (s: State) => layout(joining, 306, "en", [], s).rows as LaidRows;
  const looks = (s: State, lang: "en" | "ru" = "en") =>
    Object.fromEntries(rowLooks(joining, laid(s), rowsHeldOf(joining, s), lang));

  test("shows in words the rows in it, what it holds, the half and the row off it", () => {
    expect(looks(at([]))).toEqual({ sum: "empty", halve: "not now" });
    expect(looks(at([1, 2, 3]))).toEqual({
      "row-1": "in the new row",
      "row-2": "in the new row",
      "row-3": "in the new row",
      sum: "shapes: 6, together 50",
    });
    expect(looks(at([1, 2, 3], 1, [2]))).toEqual({
      "row-1": "in the new row",
      "row-2": "taken off the half",
      "row-3": "in the new row",
      sum: "shapes: 1, together 12",
      halve: "half taken, not now",
    });
    expect(looks(at([1, 2, 3], 1, [2]), "ru")).toMatchObject({
      "row-2": "снят с половины",
      sum: "фигур: 1, вместе 12",
      halve: "взята половина, сейчас нельзя",
    });
    const twice = read("shape-sums-3-box-triangles-and-moons");
    const s = at([1, 2], 2);
    const l = layout(twice, 306, "ru", [], s).rows as LaidRows;
    expect(rowLooks(twice, l, rowsHeldOf(twice, s), "en").get("halve")).toBe(
      "half taken, times: 2",
    );
    expect(rowLooks(twice, l, rowsHeldOf(twice, s), "ru").get("halve")).toBe(
      "половина взята, раз: 2",
    );
  });

  test("draws the shapes in it, its beam, and the words on its place while empty and on its button", () => {
    const [empty, full] = [laid(at([])), laid(at([1, 2, 3]))];
    const texts = (l: LaidRows, lang: "en" | "ru") =>
      sumWords(l, lang).map((d) => ("text" in d ? d.text : ""));
    expect(texts(empty, "ru")).toEqual(["сюда складываются ряды", "Половина"]);
    expect(texts(full, "en")).toEqual(["Half"]);
    const hidden = layout(joining, 306, "en", ["halve"], at([1])).rows as LaidRows;
    expect(sumWords(hidden, "en")).toEqual([]);
    expect(sumWords(rowsOf(key), "en")).toEqual([]);
    const held = rowsHeldOf(joining, at([1, 2, 3]));
    expect(drawnItems(joining, full, held).filter((it) => it.id.startsWith("sum-"))).toHaveLength(
      7,
    );
    const beams = (l: LaidRows) =>
      rowStrokes(joining, l, held).filter((d) => d.look === "row-beam").length;
    expect([beams(empty), beams(full)]).toEqual([4, 5]);
  });

  test("is written over by the solver's numbers as the task's rows are", () => {
    const s = at([1, 2, 3], 1);
    const values = { triangle: 12, circle: 5, square: 8 };
    const shown = shownItems(joining, laid(s), rowsHeldOf(joining, s), {
      pans: [],
      options: [],
      row: [],
      values,
    });
    expect(shown.slice(-3).map((it) => [it.id, "written" in it.shown && it.shown.written])).toEqual(
      [
        ["sum-left-1", 12],
        ["sum-left-2", 5],
        ["sum-left-3", 8],
      ],
    );
  });

  test("is tapped, in a lesson's next step, at the row added and at its button, whose marks cross no other row", () => {
    expect(tapped(joining)({ move: { join: 2 } })).toEqual(["row-2"]);
    expect(tapped(joining)({ move: { halve: true } })).toEqual(["halve"]);
    const [one, two] = laid(at([])).rows;
    if (one === undefined || two === undefined) throw new Error("no rows");
    for (const kind of ["cursor", "highlight", "lesson", "hint"]) {
      const ring = markBox(one.id, one.box, kind, true);
      expect(ring.y + ring.height, kind).toBeLessThanOrEqual(two.box.y);
    }
    expect(markBox("row-1", one.box, "hint").y).toBe(one.box.y - 17);
    expect(markBox("number-8", one.box, "hint", true).y).toBe(one.box.y - 17);
    expect(markBox("halve", { x: 0, y: 0, width: 100, height: 32 }, "cursor", true).r).toBe(16);
  });
});

describe("the marks on rows", () => {
  test('ring the "=" a supposition tips, the number chosen and every copy of the shape chosen', () => {
    const held = rowsHeldOf(
      fork,
      state({
        chosen: 3,
        values: {},
        taken: {},
        supposed: { take: "square", from: "left", row: 1 },
      }),
    );
    expect(rowMarks(rowsOf(fork), held, "square")).toEqual([
      { id: "row-1-eq", kind: "break" },
      { id: "number-3", kind: "chosen" },
      { id: "row-1-left-1", kind: "picked" },
      { id: "row-1-left-2", kind: "picked" },
      { id: "row-1-right-1", kind: "picked" },
      { id: "row-2-left-1", kind: "picked" },
    ]);
    expect(
      rowMarks(
        rowsOf(fork),
        rowsHeldOf(fork, state({ chosen: null, values: {}, taken: {} })),
        null,
      ),
    ).toEqual([]);
  });

  test("round a number of the box at its ends, as a pill", () => {
    const box = { x: 0, y: 0, width: 40, height: 36 };
    expect(markBox("number-4", box, "chosen").r).toBe(18 + 2);
    expect(markBox("row-1-left-1", box, "chosen").r).toBe(6 + 2);
  });

  test("of a supposition cross no other item, no row's number and no beam, and lie within a shape chosen's", () => {
    const guess = read("shape-sums-2-fork");
    const held = rowsHeldOf(
      guess,
      state({ chosen: null, values: {}, taken: {}, supposed: { shape: "circle", number: 11 } }),
    );
    for (const width of [298, 630]) {
      const laid = layout(guess, width, "en").rows as LaidRows;
      const [, row] = laid.rows;
      if (row === undefined) throw new Error("no row");
      const boxOf = (id: string) =>
        id === row.eq.id ? row.eq.box : (row.items.find((it) => it.id === id)?.box as Box);
      const marks = rowMarks(laid, held, null).filter((m) => m.id.startsWith("row-2-"));
      expect(marks.map((m) => m.kind)).toEqual(["break", "supposed"]);
      for (const mark of marks) {
        const ring = markBox(mark.id, boxOf(mark.id), mark.kind);
        // A shape's figure keeps 7 of its square's 100 clear at each side.
        for (const it of row.items.filter((i) => i.id !== mark.id)) {
          const clear = it.box.width * 0.07;
          const apart =
            ring.x + ring.width <= it.box.x + clear || it.box.x + it.box.width - clear <= ring.x;
          expect(apart, `${mark.id} ${it.id} at ${width}`).toBe(true);
        }
        if (mark.kind === "supposed") {
          const picked = markBox(mark.id, boxOf(mark.id), "picked");
          expect(ring.x - 1.25).toBeGreaterThan(picked.x + 1.25);
        }
        expect(ring.y + ring.height).toBeLessThan(row.beam.y);
        expect(ring.x).toBeGreaterThan(row.box.x + laid.sizes.label / 2 + laid.sizes.labelSize / 3);
      }
    }
  });

  test("of a lesson's next tap name the number chosen, or the first copy of a shape and its number", () => {
    const parts = (move: object) => tapped(key)({ move: move as Move });
    expect(parts({ choose: 7 })).toEqual(["number-7"]);
    expect(parts({ swap: { shape: "circle", number: 4 } })).toEqual(["row-1-left-1", "number-4"]);
    expect(parts({ swap: { shape: "moon", number: 4 } })).toEqual(["number-4"]);
    expect(parts({ take: { thing: "circle", row: 2 } })).toEqual([]);
    expect(parts({ suppose: { take: "circle", from: "left", row: 2 } })).toEqual([]);
  });
});
