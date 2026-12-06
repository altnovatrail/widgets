// The things in the cells of the flat panel: the side a thing is drawn at, its figures — a line's,
// a letter, a blank tile for a picture with no figure yet —, the stamp of each cell that holds one,
// and each thing once with its cell's box, or the box round its cells and their squares.
import { describe, expect, test } from "vitest";
import { morePictures } from "../../kinds/cells/things.ts";
import { MOST_THING, thingFigures } from "../line/thing.ts";
import { flat, middle, PANEL, read } from "./flat.fixture.ts";
import { flatLayout } from "./flat.ts";
import {
  asLineThing,
  cellThingFigures,
  inMiddle,
  laidThings,
  thingSide,
  thingStamps,
} from "./flatThings.ts";

describe("the side of a thing in a cell", () => {
  test("is the cell's less 8 CSS px, at most a line's largest", () => {
    expect(thingSide(40)).toBe(32);
    expect(thingSide(64)).toBe(MOST_THING);
    expect(thingSide(72)).toBe(48);
    expect(thingSide(96)).toBe(48);
    expect(thingSide(24)).toBe(16);
    expect(thingSide(4)).toBe(0);
  });

  test("lies in the middle of its cell", () => {
    expect(inMiddle({ x: 10, y: 20, width: 40, height: 40 }, 32)).toEqual({
      x: 14,
      y: 24,
      width: 32,
      height: 32,
    });
  });
});

describe("the figures of a thing in a cell", () => {
  test("are a line's for each look a line draws", () => {
    for (const thing of [
      { picture: "drum" },
      { bead: "red" },
      { shape: "star", color: "yellow" },
      { card: 7, dots: false },
    ] as const) {
      expect(asLineThing(thing)).toBe(thing);
      expect(cellThingFigures(thing)).toEqual(thingFigures(thing));
    }
  });

  test("keep a line's for a picture that faces us", () => {
    const thing = { picture: "girl", name: "Lena", faces: "us" } as const;
    expect(cellThingFigures(thing)).toEqual(thingFigures({ picture: "girl" }));
  });

  test("are the letter for a letter", () => {
    const [figure] = cellThingFigures({ letter: "B" });
    expect(asLineThing({ letter: "B" })).toBeUndefined();
    expect(figure).toMatchObject({ el: "text", look: "letter", text: "B" });
  });

  test("are a blank tile for each picture a line's set has no figure for", () => {
    for (const picture of morePictures) {
      expect(asLineThing({ picture })).toBeUndefined();
      expect(cellThingFigures({ picture })).toEqual([
        expect.objectContaining({ el: "rect", look: "undrawn" }),
      ]);
    }
  });
});

describe("the things of a sheet", () => {
  const scene = flat("positions-key");
  const l = flatLayout(scene, PANEL);

  test("are stamped in reading order, each in the middle of its cell", () => {
    const stamps = thingStamps(scene.sheet, l.cells, l.thing);
    expect(stamps).toHaveLength(12);
    stamps.forEach((stamp, i) => {
      expect(stamp.look).toBe("thing");
      expect(stamp.box.width).toBe(32);
      expect(middle(stamp.box)).toEqual(middle(l.cells[i] as never));
    });
    expect(stamps[2]?.figures).toEqual(thingFigures({ picture: "drum" }));
  });

  test("are each one place with its cell", () => {
    const things = laidThings(scene.sheet, l.cells);
    expect(things.map((t) => t.part).slice(0, 3)).toEqual([
      "thing-football",
      "thing-kite",
      "thing-drum",
    ]);
    const bear = things.find((t) => t.id === "teddy-bear");
    expect(bear?.cells).toEqual([5]);
    expect(bear?.box).toEqual(l.cells[5]);
    expect(bear?.outline).toBeUndefined();
  });

  test("take the box round their cells and the cells' squares where one lies on several", () => {
    const twice = read({
      sheet: {
        rows: 2,
        cols: 3,
        things: { star: { shape: "star", color: "yellow" }, cat: { picture: "cat" } },
        holds: { A1: "star", A2: "cat", B3: "star" },
      },
      view: "flat",
      operations: {},
    });
    const laid = flatLayout(twice, PANEL);
    const [star, cat] = laidThings(twice.sheet, laid.cells);
    expect(star?.cells).toEqual([0, 5]);
    expect(star?.box).toEqual(laid.sheet);
    expect(star?.outline).toEqual([
      [
        { x: laid.sheet.x, y: laid.sheet.y },
        { x: laid.sheet.x + 40, y: laid.sheet.y },
        { x: laid.sheet.x + 40, y: laid.sheet.y + 40 },
        { x: laid.sheet.x, y: laid.sheet.y + 40 },
      ],
      [
        { x: laid.sheet.x + 80, y: laid.sheet.y + 40 },
        { x: laid.sheet.x + 120, y: laid.sheet.y + 40 },
        { x: laid.sheet.x + 120, y: laid.sheet.y + 80 },
        { x: laid.sheet.x + 80, y: laid.sheet.y + 80 },
      ],
    ]);
    expect(cat?.box).toEqual(laid.cells[1]);
    expect(thingStamps(twice.sheet, laid.cells, laid.thing)).toHaveLength(3);
  });

  test("are none on a sheet that holds none, and none where a cell or a thing is missing", () => {
    const bare = read({ sheet: { rows: 2, cols: 2 }, view: "flat", operations: {} });
    expect(thingStamps(bare.sheet, flatLayout(bare, PANEL).cells, 32)).toEqual([]);
    expect(laidThings(bare.sheet, [])).toEqual([]);
    expect(thingStamps(scene.sheet, [], 32)).toEqual([]);
    expect(laidThings(scene.sheet, [])).toEqual([]);
    const lost = { ...scene.sheet, things: new Map() };
    expect(thingStamps(lost, l.cells, 32)).toEqual([]);
    expect(laidThings(lost, l.cells)).toEqual([]);
  });
});
