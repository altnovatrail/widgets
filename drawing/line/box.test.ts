// The panel of a line of things: the row of options under the line, a row of things in slots kept for its
// room, the ring of things, the frames of the gaps between places, and the sizes a phone's sheet
// gives them, as the lesson's brief asks.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line as kind } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import {
  BOX_EDGE,
  BOX_GAP,
  type BoxLaid,
  boxHairs,
  boxLayout,
  CELL,
  cellAt,
  LEAST_CELL,
  NAMED_ROW,
  nameCentre,
  nameRoom,
  shownBox,
  thingCentre,
  untoldLines,
} from "./box.ts";
import { GAP_LEAST, gapFrame, layout, perch, placeBox, RING_THING, TARGET } from "./layout.ts";
import { picture, raised, stageParts } from "./picture.ts";
import { STEPS } from "./steps.ts";
import { BOX_THING } from "./thing.ts";
import { NAME, NAME_AFTER, NAME_GAP, untoldCell, wordsWidth } from "./words.ts";

/** A phone of 390 CSS px lays its sheet 306 wide beside the tool bar, the widget within it 298. */
const PHONE_SHEET = 298;

const folder = new URL("../../kinds/line/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({ file, vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) }));
const sceneOf = (input: unknown): Scene => {
  const read = kind.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const named = (file: string): Scene =>
  sceneOf(vectors.find((v) => v.file === `${file}.json`)?.vector.scene);
const read = vectors.flatMap(({ file, vector }) => {
  const scene = kind.read(vector.scene);
  return scene.ok ? [{ file, scene: scene.scene }] : [];
});
const withThings = read.filter(({ scene }) => scene.line.things.size > 0);

describe("the row of options", () => {
  test("lays its cells centred under its hairline, with no caption, in lines where they would pass", () => {
    const three = boxLayout(3, PHONE_SHEET, 100);
    expect(three.cells.map((c) => c.width)).toEqual([CELL, CELL, CELL]);
    expect(three.box.y).toBe(three.rule.y + BOX_GAP);
    expect(three.box.x).toBeCloseTo((PHONE_SHEET - three.box.width) / 2, 9);
    expect(three.size).toBe(BOX_THING);
    expect(three.rule.y).toBeGreaterThan(100);
    expect(three.box.y).toBeGreaterThan(three.rule.y);
    expect(three.bottom).toBeGreaterThan(three.box.y + three.box.height);
    const ten = boxLayout(10, PHONE_SHEET, 100);
    expect(ten.box.y).toBe(three.box.y);
    const last = ten.cells.at(-1) as { x: number; width: number };
    expect(ten.box.x).toBeGreaterThanOrEqual(BOX_EDGE);
    expect(last.x + last.width).toBeLessThanOrEqual(PHONE_SHEET - BOX_EDGE + 1e-9);
    // Ten things in two lines of cells no narrower than 36, the second under the first.
    expect(ten.size).toBe(BOX_THING);
    expect(Math.min(...ten.cells.map((c) => c.width))).toBeGreaterThanOrEqual(LEAST_CELL);
    expect(ten.cells[9]?.y).toBe((ten.cells[0]?.y as number) + 40);
    expect(ten.box.height).toBe(80);
    expect(ten.bottom).toBeGreaterThan(ten.box.y + ten.box.height);
    const narrow = boxLayout(10, 240, 0);
    expect(Math.min(...narrow.cells.map((c) => c.width))).toBeGreaterThanOrEqual(LEAST_CELL);
    for (const c of narrow.cells) expect(c.x + c.width).toBeLessThanOrEqual(240 - BOX_EDGE + 1e-9);
    const five = boxLayout(5, PHONE_SHEET, 0);
    expect(new Set(five.cells.map((c) => c.y)).size).toBe(1);
    expect((five.cells[0] as { width: number }).width).toBeGreaterThanOrEqual(LEAST_CELL);
  });

  test("takes a point in a cell as its thing's, and none beside the cells", () => {
    const laid = boxLayout(3, PAGE_WIDTH, 0);
    const second = laid.cells[1] as { x: number; y: number; width: number; height: number };
    expect(cellAt(laid, { x: second.x + 1, y: second.y + 1 })).toBe(1);
    expect(cellAt(laid, { x: laid.box.x - 1, y: second.y + 1 })).toBeUndefined();
  });

  test("draws its hairlines a pixel wide: the rule above it, one before each cell that follows another", () => {
    const three = boxLayout(3, PHONE_SHEET, 100);
    const [rule, ...between] = boxHairs(three, "hair");
    expect(rule).toMatchObject({
      el: "rect",
      look: "hair",
      x: three.rule.from,
      y: three.rule.y - 0.5,
      width: three.rule.to - three.rule.from,
      height: 1,
    });
    expect(between).toHaveLength(2);
    const second = three.cells[1] as { x: number; y: number; height: number };
    expect(between[0]).toMatchObject({
      x: second.x - 0.5,
      y: second.y + 4,
      width: 1,
      height: second.height - 8,
    });
    // A line's first cell follows none: ten cells in two lines leave eight hairlines between them.
    const ten = boxLayout(10, PHONE_SHEET, 100);
    const lines = new Set(ten.cells.map((c) => c.y)).size;
    expect(boxHairs(ten, "hair")).toHaveLength(1 + 10 - lines);
    expect(boxHairs(boxLayout(0, PHONE_SHEET, 0), "hair")).toHaveLength(1);
  });

  test("draws no hairline beside a hidden cell, its room left empty", () => {
    const four = boxLayout(4, PHONE_SHEET, 100);
    // The second hidden: the hairlines before it and after it go, the one before the fourth stays.
    const [, ...between] = boxHairs(four, "hair", (i) => i !== 1);
    expect(between).toHaveLength(1);
    expect(between[0]).toMatchObject({ x: (four.cells[3] as { x: number }).x - 0.5 });
    expect(boxHairs(four, "hair", () => false)).toHaveLength(1);
  });

  test("cuts the lines hidden whole at its bottom, and goes whole where no cell is shown", () => {
    const ten = boxLayout(10, PHONE_SHEET, 100);
    expect(shownBox(ten, () => true)).toEqual(ten);
    expect(shownBox(ten, () => false)).toBeNull();
    // The second line hidden: the box ends under the first, every cell of it where it was.
    const firstLine = ten.cells.filter((c) => c.y === ten.cells[0]?.y).length;
    const cut = shownBox(ten, (i) => i < firstLine) as BoxLaid;
    expect(cut.cells).toEqual(ten.cells.slice(0, firstLine));
    expect(cut.box.height).toBe(ten.box.height - 40);
    expect(cut.bottom).toBe(ten.bottom - 40);
    // A cell of the last line shown keeps every line, those hidden between too.
    expect(shownBox(ten, (i) => i === 9)).toEqual(ten);
  });

  test("stands under the line, its things parts of their own, the one chosen so", () => {
    const scene = named("patterns-riddle");
    const shown = picture(scene, { posts: [], chosen: "yellow" });
    const l = layout(scene.line, PAGE_WIDTH);
    const parts = new Map(stageParts(shown, l, "en").map((p) => [p.id, p]));
    expect(parts.get("box")?.label).toBe("Options");
    expect(parts.get("box-yellow")).toMatchObject({
      label: "Options: yellow, chosen",
      look: "chosen",
    });
    expect(parts.get("box-blue")?.look).toBe("");
    const lowest = Math.max(...l.spots.map((_, i) => placeBox(l, i).y + placeBox(l, i).height));
    expect(l.box?.rule.y).toBeGreaterThan(lowest);
    expect(l.height).toBe(l.box?.bottom);
  });
});

describe("a row of things", () => {
  test("keeps each place where it was as it grows into its room", () => {
    const key = layout(named("patterns-key").line, PHONE_SHEET);
    const notebook = layout(named("patterns-key-notebook").line, PHONE_SHEET);
    expect(key.spots.map((s) => s.at)).toEqual(notebook.spots.slice(0, 9).map((s) => s.at));
    expect(key.thing).toBe(notebook.thing);
    expect(key.box).toEqual(notebook.box);
    expect(key.height).toBe(notebook.height);
  });

  test("stands posts, the jumper and its targets past its things, where the scene plays them", () => {
    const scene = named("things-cases");
    const shown = picture(scene, { posts: [1], filled: {}, chosen: null });
    expect(raised(shown)).toBe(true);
    const l = layout(scene.line, PAGE_WIDTH, true);
    const flat = layout(scene.line, PAGE_WIDTH, false);
    expect(l.out).toBe(l.thing / 2);
    expect((l.spots[0] as { at: { y: number } }).at.y).toBeGreaterThan(
      (flat.spots[0] as { at: { y: number } }).at.y,
    );
    const at = (l.spots[0] as { at: { x: number; y: number } }).at;
    expect(at.y - perch(l, 0).y).toBeGreaterThan(l.thing / 2);
    expect(at.y - placeBox(l, 0).y).toBeGreaterThan(l.thing / 2 + 20);
    expect(raised(picture(named("patterns-riddle"), { posts: [] }))).toBe(false);
  });
});

describe("on a phone's sheet", () => {
  test("lays a row of 9 things of 30 px and of 12 of 22 px, each place's target 24 by 24", () => {
    for (const [file, size] of [
      ["patterns-key", 22],
      ["patterns-key-notebook", 22],
      ["patterns-sam", 22],
      ["patterns-party-garland", 30],
      ["patterns-riddle", 32],
    ] as const) {
      const l = layout(named(file).line, PHONE_SHEET);
      expect(l.thing, file).toBe(size);
      l.spots.forEach((_, i) => {
        const box = placeBox(l, i);
        expect(Math.min(box.width, box.height), `${file} ${i}`).toBeGreaterThanOrEqual(TARGET);
      });
    }
  });

  test("lays a ring of things 200 across and the things of the row of options at 32 px", () => {
    for (const file of ["patterns-fork", "patterns-bracelet-top-bead"]) {
      const l = layout(named(file).line, PHONE_SHEET);
      expect(2 * l.radius + l.thing, file).toBe(200);
      expect(l.thing).toBeLessThanOrEqual(l.radius * RING_THING);
      expect(l.box?.size, file).toBe(BOX_THING);
      l.spots.forEach((_, i) => {
        expect(placeBox(l, i).width, `${file} ${i}`).toBeGreaterThanOrEqual(TARGET);
      });
    }
  });

  test("gives every thing of a box a target 24 by 24 on every vector", { timeout: 60_000 }, () => {
    for (const { file, scene } of read.filter(({ scene }) => scene.line.box.length > 0)) {
      for (const width of [PHONE_SHEET, PHONE_WIDTH, PAGE_WIDTH]) {
        for (const cell of layout(scene.line, width).box?.cells ?? []) {
          expect(Math.min(cell.width, cell.height), `${file} at ${width}`).toBeGreaterThanOrEqual(
            TARGET,
          );
        }
      }
    }
  });
});

describe("a queue", () => {
  test("writes each name under its picture and no number, on a phone's sheet as the brief does", () => {
    const l = layout(named("ordering-key").line, PHONE_SHEET);
    expect(l.spots.map((s) => s.at.x)).toHaveLength(5);
    expect(l.pitch).toBeCloseTo(57.6, 9);
    expect(l.thing).toBe(42);
    expect(l.labelled).toEqual([false, false, false, false, false]);
    expect(l.names?.off).toBe(l.thing / 2 + NAME_GAP + NAME / 2);
    // The hairline under the names, the names under the things.
    expect(l.under).toBe(l.thing / 2 + NAME_GAP + NAME + NAME_AFTER);
    expect(wordsWidth("Kangaroo", NAME)).toBeLessThanOrEqual(l.pitch - 2);
    expect(layout(named("ordering-key").line, PAGE_WIDTH).thing).toBe(46);
    // A row with no name keeps its numbers.
    const plain = layout(named("ordering-brick-tower-both-ends").line, PHONE_SHEET);
    expect(plain.names).toBeUndefined();
    expect(plain.labelled).toContain(true);
    l.spots.forEach((_, i) => {
      const box = placeBox(l, i);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(TARGET);
    });
  });

  test("lays its box of names in cells 52 high, the option as wide as its words, in one line", () => {
    for (const file of ["ordering-key", "ordering-youngest-open", "ordering-fork"]) {
      const box = layout(named(file).line, PHONE_SHEET).box as BoxLaid;
      expect(
        box.cells.every((c) => c.height === NAMED_ROW),
        file,
      ).toBe(true);
      expect(new Set(box.cells.map((c) => c.y)).size, file).toBe(1);
      const option = box.cells.at(-1) as { width: number };
      expect(option.width, file).toBe(untoldCell("It cannot be told").width);
      for (const cell of box.cells.slice(0, -1)) {
        expect(cell.width, file).toBeGreaterThanOrEqual(LEAST_CELL);
      }
      // A thing stands lifted for its name, both within its cell.
      const cell = box.cells[0] as { y: number; height: number };
      const thing = thingCentre(box, 0);
      expect(thing.y - box.size / 2).toBeGreaterThanOrEqual(cell.y);
      expect(nameCentre(box, 0).y + NAME / 2).toBeLessThanOrEqual(cell.y + cell.height);
    }
    expect(layout(named("patterns-riddle").line, PHONE_SHEET).box?.lift).toBe(0);
  });

  test("gives the option's cell its width and the others the rest, in lines where they pass", () => {
    const wide = { index: 1, width: 104 };
    const beside = boxLayout(2, PAGE_WIDTH, 0, wide);
    expect(beside.cells.map((c) => c.width)).toEqual([CELL, 104]);
    const many = boxLayout(10, PHONE_SHEET, 0, { index: 9, width: 112 });
    expect(new Set(many.cells.map((c) => c.y)).size).toBeGreaterThan(1);
    for (const c of many.cells) {
      expect(c.x + c.width).toBeLessThanOrEqual(PHONE_SHEET - BOX_EDGE + 1e-9);
      expect(c.width).toBeGreaterThanOrEqual(LEAST_CELL);
    }
    // The option alone in its box.
    expect(boxLayout(1, PHONE_SHEET, 0, { index: 0, width: 104 }).cells[0]?.width).toBe(104);
    // A shorter line centred under the widest.
    const lines = new Map<number, { from: number; to: number }>();
    for (const c of many.cells) {
      const line = lines.get(c.y) ?? { from: c.x, to: c.x + c.width };
      lines.set(c.y, { from: Math.min(line.from, c.x), to: Math.max(line.to, c.x + c.width) });
    }
    const middles = [...lines.values()].map((line) => (line.from + line.to) / 2);
    for (const middle of middles) expect(middle).toBeCloseTo(middles[0] as number, 9);
  });

  test("gives each of several cells in words its own width, the others sharing the rest", () => {
    const wides = [
      { index: 1, width: 104 },
      { index: 3, width: 60 },
    ];
    const laid = boxLayout(5, PHONE_SHEET, 0, wides);
    const plain = (PHONE_SHEET - 2 * BOX_EDGE - 104 - 60) / 3;
    expect(laid.cells.map((c) => c.width)).toEqual([plain, 104, plain, 60, plain]);
    expect(new Set(laid.cells.map((c) => c.y)).size).toBe(1);
    expect(laid.box.width).toBeCloseTo(PHONE_SHEET - 2 * BOX_EDGE, 9);
    // Each plain cell at its most where they all fit in one line.
    const beside = boxLayout(3, PAGE_WIDTH, 0, wides.slice(0, 1).concat({ index: 2, width: 60 }));
    expect(beside.cells.map((c) => c.width)).toEqual([CELL, 104, 60]);
    // Cells in words alone, wider together than the stage: a line each, none wider than the stage.
    const alone = boxLayout(2, 200, 0, [
      { index: 0, width: 150 },
      { index: 1, width: 400 },
    ]);
    expect(alone.cells.map((c) => c.width)).toEqual([150, 200 - 2 * BOX_EDGE]);
    expect(alone.cells[1]?.y).toBeGreaterThan(alone.cells[0]?.y as number);
    // One alone is laid as it was given by itself.
    expect(boxLayout(4, PHONE_SHEET, 0, [{ index: 3, width: 104 }])).toEqual(
      boxLayout(4, PHONE_SHEET, 0, { index: 3, width: 104 }),
    );
    expect(boxLayout(4, PHONE_SHEET, 0, [])).toEqual(boxLayout(4, PHONE_SHEET, 0));
  });

  test("widens the cells of a box whose names would be squeezed, and lays them in more lines", () => {
    // The flowers of a task in Russian, "Подсолнух" past its cell at the least size of a name.
    const ru: Record<string, string> = {
      cactus: "Кактус",
      daisy: "Ромашка",
      rose: "Роза",
      sunflower: "Подсолнух",
      tulip: "Тюльпан",
    };
    const pots = vectors.find((v) => v.file === "ordering-3-flower-pots.json")?.vector.scene;
    const things = Object.fromEntries(
      Object.entries(pots.line.things as Record<string, object>).map(([id, thing]) => [
        id,
        ru[id] === undefined ? { words: "Нельзя сказать" } : { ...thing, name: ru[id] },
      ]),
    );
    const flowers = sceneOf({ ...pots, line: { ...pots.line, things } }).line;
    const box = layout(flowers, PHONE_SHEET).box as BoxLaid;
    for (const [i, id] of flowers.box.slice(0, -1).entries()) {
      const width = wordsWidth(ru[id] as string, NAME);
      expect(nameRoom(box, i), id).toBeGreaterThanOrEqual(width);
      expect(box.cells[i]?.width, id).toBe(Math.max(CELL, Math.ceil(width) + 4));
    }
    // The option goes on to a line of its own on a phone, and stands beside the names on an iPad.
    expect(box.cells[5]?.y).toBe((box.cells[0]?.y as number) + NAMED_ROW);
    const wide = layout(flowers, PAGE_WIDTH).box as BoxLaid;
    expect(new Set(wide.cells.map((c) => c.y)).size).toBe(1);
    // A box whose names keep their least size in plain cells is laid as before.
    const farm = layout(named("ordering-3-farm-ages").line, PHONE_SHEET).box as BoxLaid;
    expect(farm.cells.map((c) => c.width)).toEqual(farm.cells.map(() => CELL));
  });

  test("gives a name in the box its cell less 4 px, and the option's lines their cell less 8 px each side", () => {
    const box = layout(named("ordering-key").line, PHONE_SHEET).box as BoxLaid;
    expect(nameRoom(box, 0)).toBe((box.cells[0]?.width as number) - 4);
    expect(nameRoom(box, 99)).toBe(0);
    const cell = { x: 10, y: 20, width: 112, height: 40 };
    expect(untoldLines(cell, "It cannot be told")).toEqual([
      { at: { x: 66, y: 40 }, text: "It cannot be told", room: 96 },
    ]);
    const two = untoldLines(cell, "We cannot tell who it is");
    expect(two.map((line) => line.at.y)).toEqual([33.5, 46.5]);
    expect(two.every((line) => line.room === 96)).toBe(true);
    expect(layout(named("ordering-key").line, PHONE_SHEET).names?.room).toBeCloseTo(55.6, 9);
  });
});

describe("the frame of a gap between places", () => {
  test("is no narrower than 12 px along the line on every vector of things, wherever it stands", {
    timeout: 60_000,
  }, () => {
    expect(withThings.length).toBeGreaterThan(20);
    for (const { file, scene } of withThings) {
      for (const width of [PHONE_SHEET, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = layout(scene.line, width);
        const pairs = scene.line.closed ? l.spots.length : l.spots.length - 1;
        for (let i = 0; i < pairs; i++) {
          const frame = gapFrame(l, i);
          expect(frame.along, `${file} ${i} at ${width}`).toBeGreaterThanOrEqual(GAP_LEAST);
          expect(frame.across).toBe(
            l.tiles
              ? STEPS.high
              : l.strides
                ? Math.max(TARGET, l.thing)
                : l.thing > 0
                  ? l.thing
                  : l.post,
          );
        }
      }
    }
  });

  test("stands centred between its places, as high as a thing, round a ring turned with it", () => {
    const row = layout(named("patterns-key").line, PHONE_SHEET);
    const [a, b] = [row.spots[2]?.at, row.spots[3]?.at] as { x: number; y: number }[];
    expect(gapFrame(row, 2).box).toEqual({
      x: ((a?.x as number) + (b?.x as number)) / 2 - 6,
      y: (a?.y as number) - 11,
      width: 12,
      height: 22,
    });
    // Round a ring the frame turns with the line: its box holds it, centred between the places.
    const ring = layout(named("patterns-fork").line, PHONE_SHEET);
    ring.spots.forEach((spot, i) => {
      const next = ring.spots[(i + 1) % ring.spots.length]?.at as { x: number; y: number };
      const { box, along, across } = gapFrame(ring, i);
      expect(box.x + box.width / 2).toBeCloseTo((spot.at.x + next.x) / 2, 6);
      expect(box.y + box.height / 2).toBeCloseTo((spot.at.y + next.y) / 2, 6);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(
        Math.min(along, across) - 1e-9,
      );
      expect(box.width + box.height).toBeGreaterThanOrEqual(along + across - 1e-9);
    });
  });

  test("is a part on a line of things, round a ring the last's to the first, one with a gap of posts", () => {
    const fork = named("patterns-fork");
    const ids = stageParts(
      picture(fork, { posts: [], filled: {} }),
      layout(fork.line, PAGE_WIDTH),
      "en",
    ).map((p) => p.id);
    expect(ids).toContain("3-4");
    expect(ids).toContain("8-1");
    const cases = named("things-cases");
    const parts = stageParts(
      picture(cases, { posts: [1, 2], filled: {}, chosen: null }),
      layout(cases.line, PAGE_WIDTH, true),
      "en",
    );
    const gaps = parts.filter((p) => p.id === "1-2");
    expect(gaps).toHaveLength(1);
    expect(gaps[0]?.label).toBe("The gap from 1 to 2");
    expect(parts.find((p) => p.id === "2-3")?.label).toBe("The gap between places 2 and 3");
    const plain = sceneOf({ line: { places: 5 }, operations: { post: {} } });
    expect(
      stageParts(picture(plain, { posts: [] }), layout(plain.line, PAGE_WIDTH), "en").map(
        (p) => p.id,
      ),
    ).toEqual(["0", "1", "2", "3", "4"]);
  });
});
