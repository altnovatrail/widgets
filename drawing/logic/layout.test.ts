// Where the panel of logic lays each part: the table, the line of pairs and the row of options of the key at
// the brief's sizes on a phone's panel and at the test host's width; a table of four; the row of
// places with a slot under each, the pair given in its slot and the bar's room kept, so the fork
// and its answer lay alike; the slots under their members' tags where no column stands above them;
// cards of creatures at the heads of their columns, in the box and in a slot; a tick for a pair
// given on a table; the row of options of names, things, cards and words; the parts' IDs and labels; and
// every part, picture and word within the panel, the targets apart and large enough, on every
// scene vector the kind reads.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/logic/kind.ts";
import { boxPart, isWorded, thingsOf } from "../../kinds/logic/scene.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { CELL, LEAST_CELL, NAMED_ROW } from "../line/box.ts";
import { bounds } from "../line/shapes.ts";
import { wordsWidth } from "../line/words.ts";
import {
  heldBy,
  inSlot,
  type Layout,
  layout,
  panelParts,
  SIZES,
  SLOT_CORNER,
  type Written,
} from "./layout.ts";
import { markBox } from "./showing.ts";
import { jsonOf, named, overlap, PANEL, sceneOf, vectors, within } from "./vectors.fixture.ts";

const boxOf = (scene: Scene, l: Layout, id: string): Box => {
  const part = panelParts(scene, l, "en").find((p) => p.id === id);
  if (part === undefined) throw new Error(`no part ${id}`);
  return part.box;
};
const looksOf = (l: Layout, look: string) =>
  l.figures.filter((f) => f.look.split(" ").includes(look));
const writtenOf = (l: Layout, text: string) => l.written.filter((w) => w.text === text);

/** A table of four names and four things, a pair of them given. */
const four = (more: Record<string, unknown> = {}) =>
  sceneOf({
    who: ["ada", "ben", "cal", "dee"].map((id) => ({ id, name: id })),
    what: ["drum", "kite", "robot", "cat"].map((id) => ({ id, picture: id })),
    clues: [{ id: "ada-drum", who: "ada", has: "drum" }],
    table: true,
    box: ["ada", "ben", "cal", "dee"],
    ...more,
  });

describe("the key of the lesson", () => {
  const scene = named("logic-lesson-key");

  test("is laid on a phone's panel at the brief's sizes: table 160, pairs 48, box 56, 280 in all", () => {
    const l = layout(scene, PANEL);
    const s = SIZES.phone;
    expect(l.device).toBe("phone");
    expect(l.table?.box).toEqual({ x: 9, y: s.top, width: 64 + 3 * 72, height: 160 });
    expect(l.table?.names.map((m) => m.box.width)).toEqual([64, 64, 64]);
    expect(l.table?.things.map((m) => m.box)).toEqual(
      [0, 1, 2].map((j) => ({ x: 9 + 64 + 72 * j, y: s.top, width: 72, height: 40 })),
    );
    expect(l.table?.rows.map((m) => m.box.height)).toEqual([40, 40, 40]);
    // A slot of 56 by 32 under each column, 8 under the table, and 8 over the box's room.
    expect(l.slots.map((slot) => slot.box)).toEqual(
      [0, 1, 2].map((j) => ({ x: 9 + 64 + 72 * j + 8, y: 174, width: 56, height: 32 })),
    );
    expect(l.slots.map((slot) => [slot.of, slot.group, slot.given])).toEqual([
      ["drum", "what", false],
      ["kite", "what", false],
      ["robot", "what", false],
    ]);
    expect(l.bar).toBeNull();
    // The row of options as line's, no caption: a name in a cell of 46 by 40, or as wide as it needs.
    expect(l.box?.rule.y).toBe(222);
    expect(l.items.map((item) => [item.box.width, item.box.height])).toEqual([
      [CELL, 40],
      [48, 40],
      [CELL, 40],
    ]);
    expect(l.height).toBe(280);
  });

  test("draws each thing at the head of its column, 32 on its side, and each name in 12 px", () => {
    const l = layout(scene, PANEL);
    const heads = l.stamps.slice(0, 3);
    expect(heads.map((h) => h.look)).toEqual(["thing", "thing", "thing"]);
    expect(heads.map((h) => h.box)).toEqual(
      [0, 1, 2].map((j) => ({ x: 9 + 64 + 72 * j + 20, y: 10, width: 32, height: 32 })),
    );
    for (const name of ["Kit", "Remy", "Zuri"]) {
      // In its row's head and in the row of options.
      const laid = writtenOf(l, name);
      expect(
        laid.map((w) => [w.look, w.size]),
        name,
      ).toEqual([
        ["name", 12],
        ["name", 12],
      ]);
    }
    expect(writtenOf(l, "Kit")[0]?.at).toEqual({ x: 9 + 32, y: 6 + 40 + 20 });
    // The box's names are words alone in their cells: no picture there.
    expect(l.stamps).toHaveLength(3);
  });

  test("frames the table once, hairlines between its rows and columns, each slot dashed", () => {
    const l = layout(scene, PANEL);
    expect(looksOf(l, "frame")).toEqual([
      { el: "rect", look: "frame", x: 9, y: 6, width: 280, height: 160, rx: 0 },
    ]);
    expect(looksOf(l, "sheet")).toHaveLength(1);
    expect(looksOf(l, "heads")).toHaveLength(2);
    expect(looksOf(l, "grid")).toHaveLength(6);
    expect(looksOf(l, "slot").map((f) => f.look)).toEqual([
      "slot place",
      "slot place",
      "slot place",
    ]);
    expect(looksOf(l, "slot")[0]).toMatchObject({ rx: SLOT_CORNER });
    expect(looksOf(l, "tick")).toEqual([]);
    // The hairline above the box, and one between each two of its cells.
    expect(looksOf(l, "hair")).toHaveLength(3);
  });

  test("is laid at the test host's width at an iPad's sizes", () => {
    const l = layout(scene, PAGE_WIDTH);
    const s = SIZES.ipad;
    expect(l.device).toBe("ipad");
    expect(l.table?.box).toEqual({ x: 90, y: s.top, width: 100 + 3 * 120, height: 4 * 52 });
    expect(l.table?.cells[0]?.box).toEqual({ x: 190, y: 64, width: 120, height: 52 });
    expect(l.stamps[0]?.box).toEqual({ x: 190 + 40, y: 12 + 6, width: 40, height: 40 });
    expect(l.slots[0]?.box).toMatchObject({ width: 84, height: 40 });
    expect(writtenOf(l, "Remy")[0]?.size).toBe(15);
  });

  test("names its parts as the brief does, each with its label", () => {
    const l = layout(scene, PANEL);
    const parts = panelParts(scene, l, "en");
    expect(parts.map((p) => p.id)).toEqual([
      ...["head:kit", "head:remy", "head:zuri", "head:drum", "head:kite", "head:robot"],
      ...["row:kit", "row:remy", "row:zuri", "col:drum", "col:kite", "col:robot"],
      ...["cell:kit:drum", "cell:kit:kite", "cell:kit:robot"],
      ...["cell:remy:drum", "cell:remy:kite", "cell:remy:robot"],
      ...["cell:zuri:drum", "cell:zuri:kite", "cell:zuri:robot"],
      ...["slot:drum", "slot:kite", "slot:robot"],
      ...["box", "box-kit", "box-remy", "box-zuri"],
    ]);
    const label = (id: string, lang: "en" | "ru" = "en") =>
      panelParts(scene, l, lang).find((p) => p.id === id)?.label;
    expect(label("head:kit")).toBe("Kit");
    expect(label("head:drum")).toBe("drum");
    expect(label("row:zuri")).toBe("Row: Zuri");
    expect(label("col:kite")).toBe("Column: kite");
    expect(label("cell:kit:robot")).toBe("Kit, robot");
    expect(label("slot:drum")).toBe("Slot: drum");
    expect(label("box")).toBe("Options");
    expect(label("box-remy")).toBe("Options: Remy");
    expect(label("row:zuri", "ru")).toBe("Строка: Zuri");
    expect(label("col:kite", "ru")).toBe("Столбец: воздушный змей");
    expect(label("slot:drum", "ru")).toBe("Ячейка: барабан");
    expect(label("box-remy", "ru")).toBe("Варианты: Remy");
    // A row runs from its name's cell to its last cell, a column from its head down.
    expect(boxOf(scene, l, "row:kit")).toEqual({ x: 9, y: 46, width: 280, height: 40 });
    expect(boxOf(scene, l, "col:drum")).toEqual({ x: 73, y: 6, width: 72, height: 160 });
    expect(boxOf(scene, l, "cell:remy:kite")).toEqual({ x: 145, y: 86, width: 72, height: 40 });
    expect(boxOf(scene, l, "head:remy")).toEqual({ x: 9, y: 86, width: 64, height: 40 });
  });
});

describe("a table", () => {
  test("of four is laid on a phone's panel with columns of 58", () => {
    const l = layout(four(), PANEL);
    expect(l.table?.box).toMatchObject({ x: 4, width: 58 + 4 * 58, height: 40 + 4 * 40 });
    expect(l.table?.things.map((m) => m.box.width)).toEqual([58, 58, 58, 58]);
    // No fill: no line of pairs, and no slot is a part.
    expect(l.slots).toEqual([]);
    expect(panelParts(four(), l, "en").some((p) => p.id.startsWith("slot:"))).toBe(false);
    const wide = layout(four(), PAGE_WIDTH);
    expect(wide.table?.box).toMatchObject({ width: 100 + 4 * 120 });
  });

  test("narrows its columns alike where the panel is narrower than a phone's", () => {
    const l = layout(named("logic-lesson-key"), 240);
    const table = l.table as NonNullable<Layout["table"]>;
    expect(table.box.width).toBeLessThanOrEqual(240 - 2 * SIZES.phone.side);
    expect(table.names[0]?.box.width).toBe(Math.floor((64 * 232) / 280));
    expect(table.things[0]?.box.width).toBe(Math.floor((72 * 232) / 280));
    expect(l.slots[0]?.box.width).toBe((table.things[0]?.box.width as number) - 8);
  });

  test("ticks the cell of a pair the scene gives, and lays its member in its slot, framed whole", () => {
    const scene = sceneOf({ ...jsonOf("logic-lesson-key"), given: { zuri: "kite" } });
    const l = layout(scene, PANEL);
    const [tick] = looksOf(l, "tick");
    expect(looksOf(l, "tick")).toHaveLength(1);
    expect(tick).toMatchObject({ el: "path", look: "tick given" });
    const cell = boxOf(scene, l, "cell:zuri:kite");
    const b = bounds(tick as never);
    expect(within({ x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 }, cell)).toBe(true);
    expect(looksOf(l, "slot").map((f) => f.look)).toEqual(["slot place", "slot", "slot place"]);
    expect(l.slots.map((slot) => slot.given)).toEqual([false, true, false]);
    const given = l.written.find((w) => w.look === "held given");
    expect(given).toMatchObject({ text: "Zuri", size: 12 });
    expect(given?.at).toEqual({ x: 145 + 36, y: 174 + 16 });
  });

  test("draws a name's picture before its words, at the head of its row and over its name in the box", () => {
    const scene = sceneOf({
      ...jsonOf("logic-lesson-key"),
      who: [
        { id: "kit", name: "Kit", picture: "boy" },
        { id: "remy", name: "Remy" },
        { id: "zuri", name: "Zuri", picture: "girl" },
      ],
    });
    const l = layout(scene, PANEL);
    const head = boxOf(scene, l, "head:kit");
    const [picture] = l.stamps;
    expect(picture?.box).toEqual({ x: head.x + 3, y: head.y + 8, width: 24, height: 24 });
    const [name] = writtenOf(l, "Kit");
    expect(name?.room).toBe(64 - 3 - 24 - 3);
    expect(name?.at.x).toBe(head.x + 3 + 24 + (name?.room as number) / 2);
    // The box's lines grow to a line's box of names: a picture of 32 with its name under it.
    expect(l.items.map((item) => item.box.height)).toEqual([NAMED_ROW, NAMED_ROW, NAMED_ROW]);
    const inBox = l.stamps.filter((st) => st.box.width === 28 && st.box.y > 200);
    expect(inBox).toHaveLength(2);
    const remy = writtenOf(l, "Remy")[1];
    const cell = boxOf(scene, l, "box-remy");
    expect(remy?.at).toEqual({ x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 });
  });
});

describe("a row of places", () => {
  const fork = named("logic-lesson-fork");

  test("is laid on a phone's panel as the brief has it: houses of 64, a slot of 56 by 32 under each", () => {
    const l = layout(fork, PANEL);
    expect(l.places.map((p) => p.box)).toEqual(
      [0, 1, 2, 3].map((i) => ({ x: 21 + 64 * i, y: 6, width: 64, height: 93 })),
    );
    expect(l.slots.map((slot) => slot.box)).toEqual(
      [0, 1, 2, 3].map((i) => ({ x: 21 + 64 * i + 4, y: 67, width: 56, height: 32 })),
    );
    // Each house, then its number small under it.
    expect(l.stamps.slice(0, 4).map((h) => h.box)).toEqual(
      [0, 1, 2, 3].map((i) => ({ x: 21 + 64 * i + 10, y: 6, width: 44, height: 44 })),
    );
    expect(looksOf(l, "number")).toEqual(
      [0, 1, 2, 3].map((i) => ({
        el: "text",
        look: "number",
        x: 21 + 64 * i + 32,
        y: 52 + 5.5,
        size: 11,
        text: String(i + 1),
      })),
    );
    expect(l.table).toBeNull();
    expect(layout(fork, PAGE_WIDTH).places.map((p) => p.box.width)).toEqual([96, 96, 96, 96]);
  });

  test("lays the name given in its slot, framed whole, the slots a tap fills dashed", () => {
    const l = layout(fork, PANEL);
    expect(looksOf(l, "slot").map((f) => f.look)).toEqual([
      "slot place",
      "slot place",
      "slot place",
      "slot",
    ]);
    const una = l.written.find((w) => w.look === "held given");
    expect(una).toMatchObject({ text: "Una", size: 12, room: 50 });
    expect(una?.at).toEqual({ x: 21 + 64 * 3 + 32, y: 67 + 16 });
  });

  test("keeps the bar's room, so the fork and the scene of its answer lay every part alike", () => {
    const l = layout(fork, PANEL);
    const answer = named("logic-lesson-fork-answer");
    const la = layout(answer, PANEL);
    expect(l.bar).toEqual({ at: { x: 149, y: 99 + 10 }, size: 12, room: 298 - 16 });
    expect(la.bar).toEqual(l.bar);
    expect(la.height).toBe(l.height);
    expect(la.places).toEqual(l.places);
    expect(la.items).toEqual(l.items);
    // The answer's scene plays no fill: its slots are framed whole and are no parts.
    expect(looksOf(la, "slot").map((f) => f.look)).toEqual(["slot", "slot", "slot", "slot"]);
    expect(la.fills).toBe(false);
    const ids = (scene: Scene, of: Layout) => panelParts(scene, of, "en").map((p) => p.id);
    expect(ids(answer, la)).toEqual(["1", "2", "3", "4", "box", "box-lio", "box-mae", "box-teo"]);
    expect(ids(fork, l)).toEqual([
      ...["1", "2", "3", "4", "slot:1", "slot:2", "slot:3", "slot:4"],
      ...["box", "box-lio", "box-mae", "box-teo"],
    ]);
    const label = (id: string, lang: "en" | "ru") =>
      panelParts(fork, l, lang).find((p) => p.id === id)?.label;
    expect(label("3", "en")).toBe("Place 3");
    expect(label("3", "ru")).toBe("Место 3");
    expect(label("slot:3", "en")).toBe("Slot: Place 3");
  });

  test("holds cards of numbers in the row of options, each a card as a line draws it, beside the words", () => {
    const scene = named("who-has-what-castles-ravi");
    const l = layout(scene, PANEL);
    const parts = panelParts(scene, l, "en");
    expect(parts.filter((p) => p.id.startsWith("box-")).map((p) => [p.id, p.label])).toEqual([
      ["box-1", "Options: 1"],
      ["box-2", "Options: 2"],
      ["box-untold", "Options: It cannot be told"],
      ["box-4", "Options: 4"],
      ["box-3", "Options: 3"],
    ]);
    // Three castles and four cards.
    expect(l.stamps).toHaveLength(3 + 4);
    expect(l.stamps[3]?.figures[0]).toMatchObject({ look: "card" });
    expect(writtenOf(l, "It cannot be told")).toHaveLength(1);
  });

  test("stands over the table where the scene asks both, a hairline between, a place's number at its column's head", () => {
    const scene = sceneOf({ ...jsonOf("logic-lesson-fork"), table: true });
    const l = layout(scene, PANEL);
    const table = l.table as NonNullable<Layout["table"]>;
    expect(table.box.y).toBe(99 + 2 * SIZES.phone.gap);
    expect(looksOf(l, "hair")[0]).toMatchObject({ y: 99 + 8 - 0.5, height: 1 });
    // The head grows to hold the house and its number under it.
    expect(table.things[0]?.box.height).toBeGreaterThan(40);
    expect(writtenOf(l, "3").map((w) => w.look)).toEqual(["name"]);
    // The slots stay the row's own: none again under the table.
    expect(l.slots).toHaveLength(4);
    expect(l.slots.every((slot) => slot.box.y < table.box.y)).toBe(true);
    expect(panelParts(scene, l, "en").map((p) => p.id)).toEqual(
      expect.arrayContaining(["3", "head:3", "col:3", "cell:mae:3", "slot:3"]),
    );
    const label = panelParts(scene, l, "en").find((p) => p.id === "cell:mae:3")?.label;
    expect(label).toBe("Mae, Place 3");
  });

  test("narrows its places to the panel", () => {
    const l = layout(fork, 200);
    expect(l.places.map((p) => p.box.width)).toEqual([48, 48, 48, 48]);
    expect(l.slots[0]?.box.width).toBe(40);
    expect(l.stamps[0]?.box.width).toBe(40);
  });
});

describe("the line of pairs", () => {
  test("lays a slot under each name's tag where the scene fills things into names", () => {
    const scene = named("who-has-what-hat-scarf-umbrella");
    const l = layout(scene, PANEL);
    const table = l.table as NonNullable<Layout["table"]>;
    const s = SIZES.phone;
    const tagTop = table.box.y + table.box.height + s.gap;
    expect(l.slots.map((slot) => [slot.of, slot.group])).toEqual([
      ["yuki", "who"],
      ["oskar", "who"],
      ["priya", "who"],
    ]);
    expect(l.slots.map((slot) => slot.box)).toEqual(
      [0, 1, 2].map((i) => ({ x: 41 + 72 * i + 8, y: tagTop + s.tag + 2, width: 56, height: 32 })),
    );
    const tags = writtenOf(l, "Oskar");
    expect(tags.map((w) => w.at)).toEqual([
      { x: table.box.x + 32, y: table.box.y + 40 + 40 + 20 },
      { x: 41 + 72 + 36, y: tagTop + s.tag / 2 },
    ]);
    expect(panelParts(scene, l, "en").find((p) => p.id === "slot:oskar")?.label).toBe(
      "Slot: Oskar",
    );
  });

  test("lays a slot under each thing's picture where no table stands above it", () => {
    const { table: _, ...rest } = jsonOf("logic-lesson-key");
    const scene = sceneOf(rest);
    const l = layout(scene, PANEL);
    expect(l.table).toBeNull();
    expect(l.stamps.slice(0, 3).map((h) => h.box)).toEqual(
      [0, 1, 2].map((j) => ({ x: 41 + 72 * j + 20, y: 6 + 8 + 4, width: 32, height: 32 })),
    );
    expect(l.slots.map((slot) => slot.box)).toEqual(
      [0, 1, 2].map((j) => ({ x: 41 + 72 * j + 8, y: 6 + 8 + 40 + 2, width: 56, height: 32 })),
    );
    expect(panelParts(scene, l, "en").map((p) => p.id)).toEqual([
      ...["slot:drum", "slot:kite", "slot:robot", "box", "box-kit", "box-remy", "box-zuri"],
    ]);
  });

  test("lays the thing a scene gives a name in its slot, as its picture", () => {
    const scene = named("logic-cases");
    const l = layout(scene, PANEL);
    expect(l.slots.map((slot) => slot.given)).toEqual([true, false, false]);
    expect(looksOf(l, "slot").map((f) => f.look)).toEqual(["slot", "slot place", "slot place"]);
    const ana = l.slots[0]?.box as Box;
    const cap = l.stamps.find((st) => st.look === "thing given");
    expect(cap?.box).toEqual({ x: ana.x + 14, y: ana.y + 2, width: 28, height: 28 });
    expect(heldBy("who", "ana", scene.given)).toBe("cap");
    expect(heldBy("what", "cap", scene.given)).toBe("ana");
    expect(heldBy("what", "cup", scene.given)).toBeUndefined();
  });

  test("grows a name's tag to hold its picture, which keeps clear of the slot under it", () => {
    const json = jsonOf("logic-cases") as { who: { id: string; name: string }[] };
    const scene = sceneOf({
      ...json,
      who: json.who.map((name) => ({ ...name, picture: "girl" })),
    });
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = layout(scene, width);
      const s = SIZES[l.device];
      const pictures = l.stamps.filter((st) => st.box.y < (l.slots[0]?.box.y as number));
      expect(pictures).toHaveLength(3);
      for (const picture of pictures) {
        expect(picture.box.height).toBe(s.line - 16);
        expect(picture.box.y).toBeGreaterThanOrEqual(s.top + s.gap);
        expect(picture.box.y + picture.box.height).toBeLessThanOrEqual(l.slots[0]?.box.y as number);
        for (const slot of l.slots) expect(overlap(picture.box, slot.box)).toBe(false);
      }
    }
  });
});

describe("cards of creatures", () => {
  test("stand at the heads of their columns by the picture of cards, each name under its picture", () => {
    const scene = named("who-has-what-creature-names");
    const l = layout(scene, PANEL);
    const table = l.table as NonNullable<Layout["table"]>;
    const heads = l.stamps.slice(0, 3);
    expect(heads.map((h) => h.look)).toEqual([
      "creature green",
      "creature green",
      "creature green",
    ]);
    expect(heads.map((h) => [h.box.width, h.box.height])).toEqual([
      [32, 32],
      [32, 32],
      [32, 32],
    ]);
    // The head grows past a row's height to hold the name: a card of cards, with no face.
    expect(table.things[0]?.box.height).toBe(61);
    const zog = writtenOf(l, "Zog")[0];
    expect(zog).toMatchObject({ look: "name", size: 12 });
    const head = table.things[0]?.box as Box;
    expect(zog?.at.x).toBe(head.x + head.width / 2);
    expect(zog?.at.y).toBeGreaterThan((heads[0]?.box.y as number) + 32);
    expect(panelParts(scene, l, "en").find((p) => p.id === "head:zog")?.label).toBe(
      "Zog: green, plain, one eye, horns, no hat, two legs, no tail",
    );
    expect(panelParts(scene, l, "en").find((p) => p.id === "col:zog")?.label).toBe("Column: Zog");
  });

  test("lie in the row of options under their pictures, the lines of cells as high as a line's box of names", () => {
    const scene = named("who-has-what-creature-names");
    const l = layout(scene, PANEL);
    const cards = l.items.filter((item) => ["tup", "zog", "pim"].includes(item.id));
    expect(cards.map((item) => item.box.height)).toEqual([NAMED_ROW, NAMED_ROW, NAMED_ROW]);
    expect(writtenOf(l, "Tup")).toHaveLength(2);
    expect(panelParts(scene, l, "en").find((p) => p.id === "box-tup")?.label).toBe("Options: Tup");
  });

  test("keep their names in the row of options clear of the ring of the one chosen, on every scene vector", {
    timeout: 60_000,
  }, () => {
    let seen = 0;
    for (const { file, scene } of vectors) {
      for (const width of [PANEL, 390, PAGE_WIDTH]) {
        const l = layout(scene, width);
        for (const { id, box } of l.items) {
          const pictured = l.stamps.some((stamp) => within(stamp.box, box));
          const name = l.written.find(
            (w) => w.look === "name" && within({ ...w.at, width: 0, height: 0 }, box),
          );
          if (!pictured || name === undefined) continue;
          seen += 1;
          const ring = markBox(boxPart(id), box, "chosen");
          const { at, room, size } = name;
          const written = { x: at.x - room / 2, y: at.y - size / 2, width: room, height: size };
          // Within the ring's stroke of 3.
          const inner = {
            x: ring.x + 1.5,
            y: ring.y + 1.5,
            width: ring.width - 3,
            height: ring.height - 3,
          };
          expect(within(written, inner), `${file} at ${width}: ${name.text}`).toBe(true);
        }
      }
    }
    expect(seen).toBeGreaterThan(20);
  });

  test("write under a picture the words of the signs it does not show", () => {
    const json = jsonOf("who-has-what-creature-names") as {
      what: { signs: unknown[]; cards: { signs: Record<string, string> }[] };
    };
    const scene = sceneOf({
      ...json,
      what: {
        signs: [
          ...json.what.signs,
          { id: "voice", label: "voice", values: [{ id: "loud", label: "a loud voice" }] },
        ],
        cards: json.what.cards.map((card) => ({
          ...card,
          signs: { ...card.signs, voice: "loud" },
        })),
      },
    });
    const l = layout(scene, PANEL);
    const words = l.written.filter((w) => w.look === "words");
    expect(words.map((w) => w.text)).toEqual([0, 1, 2].flatMap(() => ["a loud", "voice"]));
    expect(words[0]?.size).toBe(SIZES.phone.small);
    expect(l.table?.things[0]?.box.height).toBeGreaterThan(61);
  });

  test("lie in a slot as a picture with its name beside it", () => {
    const scene = named("who-has-what-creature-sela");
    const slot = { x: 100, y: 50, width: 56, height: 32 };
    const laid = inSlot(scene, "phone", slot, "mip", "filled");
    expect(laid.stamps).toHaveLength(1);
    expect(laid.stamps[0]?.look).toMatch(/^creature [a-z]+ filled$/);
    expect(laid.stamps[0]?.box).toMatchObject({ y: 52, width: 28, height: 28 });
    const [name] = laid.written;
    expect(name).toMatchObject({ look: "held filled", text: "Mip" });
    const picture = laid.stamps[0]?.box as Box;
    expect(picture.x).toBeGreaterThanOrEqual(slot.x);
    expect((name?.at.x as number) - (name?.room as number) / 2).toBeGreaterThan(picture.x + 28);
    expect((name?.at.x as number) + (name?.room as number) / 2).toBeLessThanOrEqual(slot.x + 56);
    expect(name?.size).toBe(SIZES.phone.small);
    expect(inSlot(scene, "phone", slot, "nobody", "filled")).toEqual({ stamps: [], written: [] });
  });

  test("lie in a slot too narrow for a name as the picture alone, in its middle", () => {
    const scene = named("who-has-what-creature-sela");
    // A slot of a column of four on a phone leaves a name 13 px beside the picture.
    const slot = { x: 100, y: 50, width: 50, height: 32 };
    expect(inSlot(scene, "phone", slot, "mip", "filled")).toEqual({
      stamps: [
        expect.objectContaining({
          look: "creature purple filled",
          box: { x: 111, y: 52, width: 28, height: 28 },
        }),
      ],
      written: [],
    });
  });
});

describe("Options", () => {
  test("lays five options in one line under its hairline, the words in cells as wide as them", () => {
    const scene = named("who-has-what-hat-scarf-umbrella");
    const l = layout(scene, PANEL);
    expect(l.box?.box.y).toBe((l.box?.rule.y ?? 0) + 8);
    expect(new Set(l.items.map((item) => item.box.y)).size).toBe(1);
    const width = (id: string) => l.items.find((item) => item.id === id)?.box.width as number;
    expect(width("untold")).toBeGreaterThan(100);
    expect(width("untold")).toBeLessThanOrEqual(112);
    expect(width("none")).toBeGreaterThan(50);
    expect(width("hat")).toBeGreaterThanOrEqual(LEAST_CELL);
    expect(writtenOf(l, "It cannot be told")[0]).toMatchObject({ look: "option", size: 12 });
    expect(writtenOf(l, "Nothing")[0]?.room).toBe(width("none") - 16);
  });

  test("gives a long name a cell as wide as its words", () => {
    const scene = sceneOf({
      ...jsonOf("logic-lesson-key"),
      who: [
        { id: "kit", name: "Maximiliana" },
        { id: "remy", name: "Remy" },
        { id: "zuri", name: "Zuri" },
      ],
    });
    const l = layout(scene, PANEL);
    const [long, , short] = l.items;
    expect(long?.box.width).toBeGreaterThan(CELL);
    expect(short?.box.width).toBe(CELL);
    const name = writtenOf(l, "Maximiliana")[1];
    expect(name?.size).toBe(12);
    expect(name?.room).toBe((long?.box.width as number) - 6);
  });

  test("writes the names and the words of an option as large as the table's names, apart from the frame of the one chosen", () => {
    // Four names of the riddle in Russian, and Сам's four with the words beside them.
    const riddle = {
      ...jsonOf("who-has-what-2-riddle"),
      who: ["Элли", "Пабло", "Джона", "София"].map((name, i) => ({
        id: ["ellie", "pablo", "jonah", "sofia"][i],
        name,
      })),
    };
    const houses = {
      ...jsonOf("who-has-what-houses-felix-left-end"),
      who: ["Ким", "Рита", "Феликс", "Золя"].map((name, i) => ({
        id: ["kim", "rita", "felix", "zola"][i],
        name,
      })),
      words: { untold: "Нельзя сказать" },
    };
    for (const json of [riddle, houses]) {
      const scene = sceneOf(json);
      for (const [width, type] of [
        [298, SIZES.phone.type],
        [630, SIZES.ipad.type],
      ] as const) {
        const l = layout(scene, width);
        expect(new Set(l.items.map((item) => item.box.y)).size).toBe(1);
        const line = l.written.slice(-l.items.length);
        l.items.forEach((item, i) => {
          const words = line[i] as Written;
          expect(words.size, words.text).toBe(type);
          // The frame of the item chosen lies 3 within its cell: the words keep clear of it.
          const beside = (item.box.width - wordsWidth(words.text, words.size)) / 2;
          expect(beside, `${words.text} at ${width}`).toBeGreaterThanOrEqual(5);
        });
      }
    }
  });

  test("keeps one type through a row that has a name under a picture, on an iPad too", () => {
    // Two tellers, one of them with a picture; creatures beside the words of an option.
    for (const [file, texts] of [
      ["logic-tellers-fork", ["Mo", "Kai"]],
      ["who-has-what-creature-names", ["It cannot be told"]],
    ] as const) {
      const l = layout(named(file), 630);
      const line = l.written.filter((w) => w.at.y > (l.box?.rule.y as number));
      expect(line.map((w) => w.text)).toEqual(expect.arrayContaining([...texts]));
      expect(new Set(line.map((w) => w.size)), file).toEqual(new Set([12]));
    }
  });

  test("is the whole panel of a scene with no row, no table and no fill", () => {
    const { table: _, operations: __, ...rest } = jsonOf("logic-lesson-key");
    const scene = sceneOf(rest);
    const l = layout(scene, PANEL);
    expect(l.slots).toEqual([]);
    expect(l.bar).toBeNull();
    expect(l.box?.rule.y).toBe(SIZES.phone.top + 8);
    expect(panelParts(scene, l, "ru").map((p) => p.label)).toEqual([
      "Варианты",
      "Варианты: Kit",
      "Варианты: Remy",
      "Варианты: Zuri",
    ]);
  });
});

describe("on every scene vector the kind reads", () => {
  const cases = vectors.flatMap((v) =>
    [PANEL, 390, PAGE_WIDTH].map((width) => ({ ...v, width, l: layout(v.scene, width) })),
  );

  test("there is a scene with a table, a row, cards, a fill each way and a supposition", {
    timeout: 60_000,
  }, () => {
    const scenes = vectors.map((v) => v.scene);
    expect(scenes.some((s) => s.table)).toBe(true);
    expect(scenes.some((s) => s.row !== null)).toBe(true);
    expect(scenes.some((s) => s.signs !== null)).toBe(true);
    expect(scenes.some((s) => s.fill === "who")).toBe(true);
    expect(scenes.some((s) => s.fill === "what")).toBe(true);
    expect(scenes.some((s) => s.suppose)).toBe(true);
  });

  test("every part, picture, figure and word lies within the panel", { timeout: 60_000 }, () => {
    for (const { file, scene, width, l } of cases) {
      const panel = { x: 0, y: 0, width: l.width, height: l.height };
      const at = `${file} at ${width}`;
      expect(l.width, at).toBe(width);
      for (const part of panelParts(scene, l, "en")) {
        expect(within(part.box, panel), `${at}: ${part.id}`).toBe(true);
      }
      for (const st of l.stamps) expect(within(st.box, panel), `${at}: a picture`).toBe(true);
      for (const f of l.figures) {
        const b = bounds(f);
        const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
        expect(within(box, panel, 1), `${at}: ${f.look}`).toBe(true);
      }
      for (const w of l.written) {
        const box = {
          x: w.at.x - w.room / 2,
          y: w.at.y - w.size / 2,
          width: w.room,
          height: w.size,
        };
        expect(within(box, panel), `${at}: ${w.text}`).toBe(true);
        expect(w.size, `${at}: ${w.text}`).toBeGreaterThanOrEqual(9);
      }
    }
  });

  test("every slot and every item of the box is a target of 24 by 24 or more, apart from the others", {
    timeout: 60_000,
  }, () => {
    for (const { file, width, l } of cases) {
      const targets = [...l.slots.map((s) => s.box), ...l.items.map((i) => i.box)];
      targets.forEach((a, i) => {
        expect(Math.min(a.width, a.height), `${file} at ${width}`).toBeGreaterThanOrEqual(24);
        for (const b of targets.slice(i + 1))
          expect(overlap(a, b), `${file} at ${width}`).toBe(false);
      });
      // A cell of the box that is no option's words keeps the brief's 36 by 40.
      for (const item of l.items) {
        expect(item.box.width, `${file} at ${width}`).toBeGreaterThanOrEqual(LEAST_CELL);
        expect(item.box.height, `${file} at ${width}`).toBeGreaterThanOrEqual(40);
      }
    }
  });

  test("the sections lie one under another: the row, the table, the pairs, the bar, the box", {
    timeout: 60_000,
  }, () => {
    for (const { file, width, l } of cases) {
      const at = `${file} at ${width}`;
      const row = Math.max(0, ...l.places.map((p) => p.box.y + p.box.height));
      const tableTop = l.table?.box.y ?? row;
      const tableBottom = l.table === null ? row : l.table.box.y + l.table.box.height;
      const slots = Math.max(tableBottom, ...l.slots.map((s) => s.box.y + s.box.height));
      expect(tableTop, at).toBeGreaterThanOrEqual(row);
      expect(l.bar?.at.y ?? slots, at).toBeGreaterThanOrEqual(slots);
      expect(l.box?.rule.y, at).toBeGreaterThan(l.bar?.at.y ?? slots);
      expect(l.box?.bottom, at).toBe(l.height);
    }
  });

  test("a picture in a column of the table or a place of the row keeps within it", {
    timeout: 60_000,
  }, () => {
    for (const { file, width, scene, l } of cases) {
      const worded = new Set(
        thingsOf(scene)
          .filter(isWorded)
          .map((thing) => thing.id),
      );
      for (const column of [...(l.table?.things ?? []), ...l.places]) {
        const inside = l.stamps.filter((st) => overlap(st.box, column.box));
        if (worded.has(column.id)) expect(inside).toEqual([]);
        else expect(inside.length, `${file} at ${width}`).toBeGreaterThan(0);
        for (const st of inside)
          expect(within(st.box, column.box), `${file} at ${width}`).toBe(true);
      }
    }
  });
});
