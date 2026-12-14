// The strips of a task's options on the flat panel of cells: the letter of each, the strips read
// off the scene, the rows laid at the brief's sizes — an arrow of 32 on a phone's panel, 40 at the
// test host's width —, a row broken into lines and a frame in it, what the rows draw, the ring of
// the option chosen, and the rows' parts in English and Russian.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cells/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { flat, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { FLAT_SIZES } from "./flat.ts";
import {
  CHOSEN,
  chosenRow,
  LABEL,
  type OptionStrip,
  optionLetters,
  optionStrips,
  optionsFigures,
  optionsLayout,
  optionsParts,
  optionsShown,
  optionsStamps,
  ROW_GAP,
  ROW_PAD,
} from "./flatOptions.ts";
import { ARROW_INSET, COUNT_SHARE, LINE_GAP } from "./flatStrip.ts";

const { option: SIDE, edge: EDGE } = FLAT_SIZES.phone;

const offered = (scene: Scene): readonly OptionStrip[] => {
  const strips = optionStrips(scene);
  if (strips === undefined) throw new Error("the scene's options set no strips");
  return strips;
};

/** A sheet of 3 by 3 seen flat whose options set the strips of the arrows given, from A1. */
const asking = (...strips: readonly (readonly unknown[])[]): Scene =>
  read({
    sheet: { rows: 3, cols: 3 },
    view: "flat",
    operations: {},
    options: strips.map((arrows, i) => ({
      id: "abcdefghij"[i],
      operations: { strip: { from: "A1", arrows } },
    })),
  });

describe("the letter of an option", () => {
  test("is its ID in capitals where every ID is one character", () => {
    expect(optionLetters(["a", "b", "c"])).toEqual(["A", "B", "C"]);
    expect(optionLetters(["x", "1"])).toEqual(["X", "1"]);
  });

  test("is the letter of its place where an ID is longer, a number past the tenth", () => {
    expect(optionLetters(["up", "b"])).toEqual(["A", "B"]);
    const many = Array.from({ length: 11 }, (_, i) => `way-${i}`);
    expect(optionLetters(many).slice(8)).toEqual(["I", "J", "11"]);
  });
});

describe("the strips of a scene's options", () => {
  test("are each option's strip as the kind reads it, with its letter", () => {
    const strips = offered(flat("paths-riddle"));
    expect(strips.map((o) => [o.id, o.letter, o.strip.items.length])).toEqual([
      ["a", "A", 5],
      ["b", "B", 5],
      ["c", "C", 4],
    ]);
    expect(strips[0]?.strip.from).toBe(8);
    expect(strips[0]?.strip.figure).toEqual({ picture: "robot" });
  });

  test("are none where the scene has no options, or one of them sets no strip", () => {
    expect(optionStrips(flat("paths-key-strip"))).toBeUndefined();
    const mixed = read({
      sheet: { rows: 2, cols: 2 },
      view: "flat",
      operations: {},
      options: [
        { id: "a", operations: { strip: { from: "A1", arrows: ["right"] } } },
        { id: "b", operations: { step: { cell: "A1" } } },
      ],
    });
    expect(optionStrips(mixed)).toBeUndefined();
    // An option that sets a strip beside another operation is not a strip alone.
    const strip = { from: "A1", arrows: ["right"] };
    const more = read({
      sheet: { rows: 2, cols: 2 },
      view: "flat",
      operations: {},
      options: [
        { id: "a", operations: { strip } },
        { id: "b", operations: { strip, step: { cell: "A1" } } },
      ],
    });
    expect(optionStrips(more)).toBeUndefined();
  });
});

describe("the options' rows", () => {
  test("are the riddle's on a phone's panel: arrows of 32, each row its letter and its arrows", () => {
    const strips = offered(flat("paths-riddle"));
    const laid = optionsLayout(strips, PANEL, 200, SIDE, EDGE);
    const [a, b, c] = laid.rows;
    expect(SIDE).toBe(32);
    expect(a?.box).toEqual({ x: 50, y: 200, width: 198, height: 38 });
    expect(a?.mark).toEqual({ x: 53, y: 203, width: 32, height: 32 });
    expect(a?.items.map((item) => item.box.x)).toEqual([85, 117, 149, 181, 213]);
    expect(a?.items[0]?.box).toEqual({ x: 85, y: 203, width: 32, height: 32 });
    expect(b?.box.y).toBe(200 + 38 + ROW_GAP);
    // The rows share their left edge, and a shorter strip's row is narrower.
    expect(c?.box).toEqual({ x: 50, y: 280, width: 166, height: 38 });
    expect(laid.bottom).toBe(318);
  });

  test("are of arrows of 40 at the test host's width, the block centred", () => {
    const strips = offered(flat("paths-riddle"));
    const side = FLAT_SIZES.ipad.option;
    const laid = optionsLayout(strips, PAGE_WIDTH, 300, side, FLAT_SIZES.ipad.edge);
    expect(side).toBe(40);
    const width = 6 * 40 + 2 * ROW_PAD;
    expect(laid.rows[0]?.box).toEqual({ x: (PAGE_WIDTH - width) / 2, y: 300, width, height: 46 });
  });

  test("lay a frame with its count's room, the arrows of every option of the bear on one line", () => {
    const strips = offered(flat("paths-bear-honey-up-then-frame"));
    const laid = optionsLayout(strips, PANEL, 220, SIDE, EDGE);
    const count = Math.floor(SIDE * COUNT_SHARE);
    const [a, b, c] = laid.rows;
    expect(a?.items).toHaveLength(1);
    expect(a?.items[0]?.cells).toHaveLength(2);
    expect(a?.items[0]?.box.width).toBe(2 * SIDE + count);
    expect(a?.items[0]?.count).toEqual({
      x: (a?.mark.x ?? 0) + 3 * SIDE,
      y: 223,
      width: count,
      height: SIDE,
    });
    expect(b?.items.map((item) => item.box.width)).toEqual([SIDE, 2 * SIDE + count]);
    expect(c?.items).toHaveLength(7);
    for (const row of laid.rows) {
      expect(row.box.height).toBe(SIDE + 2 * ROW_PAD);
      expect(within(row.box, { x: EDGE, y: 220, width: PANEL - 2 * EDGE, height: 400 })).toBe(true);
    }
  });

  test("break a strip too long for the room into lines after its letter", () => {
    const nine = Array.from({ length: 9 }, () => "right");
    const scene = asking(nine, ["up"]);
    const laid = optionsLayout(offered(scene), PANEL, 100, SIDE, EDGE);
    const [long, short] = laid.rows;
    expect(long?.items.map((item) => item.box.y)).toEqual([
      ...Array.from({ length: 7 }, () => 103),
      ...Array.from({ length: 2 }, () => 103 + SIDE + LINE_GAP),
    ]);
    expect(long?.items[7]?.box.x).toBe(long?.items[0]?.box.x);
    expect(long?.box.height).toBe(2 * SIDE + LINE_GAP + 2 * ROW_PAD);
    expect(long?.box.width).toBe(8 * SIDE + 2 * ROW_PAD);
    expect(short?.box.y).toBe(100 + (long?.box.height ?? 0) + ROW_GAP);
  });

  test("narrow every arrow where the longest frame would pass the room beside its letter", () => {
    const frame = { repeat: 2, arrows: Array.from({ length: 6 }, () => "right") };
    const scene = asking([frame], ["up"]);
    const narrow = 200;
    const laid = optionsLayout(offered(scene), narrow, 100, SIDE, EDGE);
    expect(laid.rows.map((row) => row.mark.width)).toEqual([23, 23]);
    expect(laid.rows[0]?.items[0]?.box.width).toBe(6 * 23 + Math.floor(23 * COUNT_SHARE));
    const room = { x: EDGE, y: 100, width: narrow - 2 * EDGE, height: 100 };
    for (const row of laid.rows) expect(within(row.box, room)).toBe(true);
  });

  test("end where they begin with no option, and on a panel with no room take a pixel", () => {
    expect(optionsLayout([], PANEL, 70, SIDE, EDGE)).toEqual({ rows: [], bottom: 70 });
    const tight = optionsLayout(offered(asking(["up"], ["down"])), 10, 0, SIDE, EDGE);
    expect(tight.rows[0]?.mark.width).toBe(1);
  });
});

describe("what the options' rows draw", () => {
  const scene = flat("paths-bear-honey-up-then-frame");
  const strips = offered(scene);
  const laid = optionsLayout(strips, PANEL, 220, SIDE, EDGE);

  test("is each strip's cells, with a frame's bracket and its count", () => {
    const figures = optionsFigures(strips, laid);
    expect(figures.filter((f) => f.look === "strip-frame")).toHaveLength(4);
    expect(figures.filter((f) => f.look === "strip-cell")).toHaveLength(2 + 3 + 7 + 3 + 3);
    expect(
      figures.filter((f) => f.look === "strip-count").map((f) => "text" in f && f.text),
    ).toEqual(["×3", "×3", "×2", "×3"]);
  });

  test("is each row's letter in its square, then its arrows", () => {
    const stamps = optionsStamps(strips, laid);
    const letters = stamps.filter((s) => s.look === "option-letter");
    expect(letters.map((s) => s.figures[0])).toMatchObject(
      ["A", "B", "C", "D", "E"].map((text) => ({ el: "text", look: "letter", text })),
    );
    expect(letters.map((s) => s.box)).toEqual(laid.rows.map((row) => row.mark));
    expect(stamps.filter((s) => s.look === "strip-arrow")).toHaveLength(18);
    expect(stamps[0]?.look).toBe("option-letter");
    const first = laid.rows[0]?.items[0]?.cells[0] ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(within(stamps[1]?.box ?? first, first)).toBe(true);
    expect(stamps[1]?.box.width).toBe(SIDE - 2 * ARROW_INSET);
  });

  test("is the ring of the option chosen, inside its row, and none with none chosen", () => {
    expect(chosenRow(scene, stateAfter(scene))).toBeUndefined();
    expect(optionsShown(undefined, laid)).toEqual([]);
    const chosen = chosenRow(scene, stateAfter(scene, { option: "d" }));
    expect(chosen).toBe("d");
    const row = laid.rows[3]?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(optionsShown(chosen, laid)).toEqual([
      {
        el: "rect",
        look: "flat-chosen",
        x: row.x + CHOSEN.inset,
        y: row.y + CHOSEN.inset,
        width: row.width - 2 * CHOSEN.inset,
        height: row.height - 2 * CHOSEN.inset,
        rx: CHOSEN.r,
      },
    ]);
    // Tapped again, the option is let go.
    expect(chosenRow(scene, stateAfter(scene, { option: "d" }, { option: "d" }))).toBeUndefined();
    expect(chosenRow(flat("paths-key-strip"), stateAfter(flat("paths-key-strip")))).toBeUndefined();
  });
});

describe("the options' parts", () => {
  test("are the rows by the parts a key names, their arrows in words, the chosen one said", () => {
    const scene = flat("paths-riddle");
    const strips = offered(scene);
    const laid = optionsLayout(strips, PANEL, 200, SIDE, EDGE);
    const parts = optionsParts(strips, laid, "b", "en");
    expect(parts.map((p) => [p.id, p.label, p.look])).toEqual([
      ["option-a", "option A: up, up, right, right, right", ""],
      ["option-b", "option B: right, up, up, right, right", "chosen"],
      ["option-c", "option C: up, up, right, right", ""],
    ]);
    expect(parts.map((p) => p.box)).toEqual(laid.rows.map((row) => row.box));
    const said = optionsParts(strips, laid, "c", "ru");
    expect(said[2]).toMatchObject({
      label: "вариант C: вверх, вверх, вправо, вправо",
      look: "выбрано",
    });
  });

  test("cut the label of the longest strip the kind reads at what a part's label holds", () => {
    const frame = { repeat: 9, arrows: Array.from({ length: 6 }, () => "right") };
    const scene = asking(
      Array.from({ length: 12 }, () => frame),
      ["up"],
    );
    const strips = offered(scene);
    const laid = optionsLayout(strips, PANEL, 0, SIDE, EDGE);
    for (const lang of ["en", "ru"] as const) {
      const [long, short] = optionsParts(strips, laid, undefined, lang);
      expect(long?.label).toHaveLength(LABEL);
      expect(long?.label.endsWith("…")).toBe(true);
      expect(short?.label.endsWith("…")).toBe(false);
    }
    expect(LABEL).toBe(200);
  });

  test("say a frame's count before its arrows", () => {
    const strips = offered(flat("paths-bear-honey-up-then-frame"));
    const laid = optionsLayout(strips, PANEL, 220, SIDE, EDGE);
    expect(optionsParts(strips, laid, undefined, "en")[1]?.label).toBe(
      "option B: up, 3 times: up, left",
    );
    expect(optionsParts(strips, laid, undefined, "ru")[3]?.label).toBe(
      "вариант D: вверх, 2 раза: влево, вверх",
    );
  });
});
