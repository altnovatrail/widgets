// The cuts of the flat panel of cells: the copies of a task's options that set a cut, laid at the
// brief's sizes on a phone's panel and at the test host's width, each with its parts tinted, its
// cut a thick line, its things small and its letter; the sides a tap cuts on the sheet, each a band
// across its side; the slits of the sides cut; a part of the sheet laid over another; the parts
// and their words; the key's fourth step played by taps to the brief's state; and the tasks the
// lesson gives for practice, seen flat with a sketch, laid within their panel with targets of 24.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { middle, named, PANEL, read, stateAfter, tapped, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import {
  bounced,
  COPY_SIZES,
  copiesFigures,
  copiesParts,
  copiesShown,
  copiesStamps,
  copyThing,
  fewestLines,
  optionCuts,
  partLaidLook,
  partOverFigures,
  SIDE_REACH,
  SIDE_REST,
  sidesAt,
  sidesParts,
  slitFigures,
} from "./flatCuts.ts";
import { tap, targets } from "./flatGesture.ts";
import { flatTapSaid } from "./text.ts";

const looks = (figures: readonly { readonly look: string }[]) => figures.map((f) => f.look);
const count = (figures: readonly { readonly look: string }[], look: string) =>
  looks(figures).filter((l) => l === look).length;

/** A task the lesson gives for practice as a module's scene lays it: seen flat, with a sketch. */
const sketched = (file: string): Scene =>
  read({ ...written(file), view: "flat", operations: { cut: { sketch: true } } });

const PRACTICE = [
  "cutting-arch-biscuit-share",
  "cutting-stamps-tear",
  "cutting-toffee-tray-biggest",
  "cutting-paper-three-parts",
];

describe("the options that set a cut", () => {
  test("are each option's letter, the sides it cuts by their names and how many parts it leaves", () => {
    const cuts = optionCuts(named("cutting-key")) ?? [];
    expect(cuts.map((c) => [c.id, c.letter, c.count])).toEqual([
      ["a", "A", 2],
      ["b", "B", 2],
      ["c", "C", 2],
      ["d", "D", 2],
    ]);
    expect(cuts[1]?.sides).toEqual(["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"]);
    // B's parts: row A with B1 and B2, and the rest.
    expect(cuts[1]?.parts).toEqual([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]);
  });

  test("are none where the scene has no options, or an option sets anything but a cut", () => {
    expect(optionCuts(named("cutting-fork"))).toBeUndefined();
    expect(optionCuts(named("paths-fork"))).toBeUndefined();
    expect(optionCuts(named("pieces-riddle"))).toBeUndefined();
  });
});

describe("the copies of the options' cuts", () => {
  test("lie in one line on a phone's panel, cells of 14, the bar's four each 62 by 64 and 278 wide", () => {
    const l = flatLayout(named("cutting-key"), PANEL);
    const laid = l.copies;
    expect(laid?.cell).toBe(14);
    const [a, b, , d] = (laid?.copies ?? []).map((copy) => copy.box) as Box[];
    for (const { box } of laid?.copies ?? []) expect([box.width, box.height]).toEqual([62, 64]);
    expect(new Set(laid?.copies.map((copy) => copy.box.y)).size).toBe(1);
    expect((d?.x ?? 0) + (d?.width ?? 0) - (a?.x ?? 0)).toBe(278);
    expect(b?.x).toBe((a?.x ?? 0) + (a?.width ?? 0) + COPY_SIZES.phone.gap);
    // The line is centred, and lies under the sheet.
    expect((a?.x ?? 0) + ((d?.x ?? 0) + (d?.width ?? 0) - (a?.x ?? 0)) / 2).toBeCloseTo(
      PANEL / 2,
      0,
    );
    expect(a?.y).toBeGreaterThan(l.sheet.y + l.sheet.height);
    expect(l.height).toBe((laid?.bottom ?? 0) + 8);
  });

  test("lie in one line at the test host's width, cells of 28, the riddle's three in one line on a phone, the arch's five three and two", () => {
    const wide = flatLayout(named("cutting-key"), PAGE_WIDTH).copies;
    expect(wide?.cell).toBe(28);
    expect(new Set(wide?.copies.map((copy) => copy.box.y)).size).toBe(1);
    const riddle = flatLayout(named("cutting-riddle"), PANEL).copies;
    expect(riddle?.copies.map((copy) => [copy.box.width, copy.box.height])).toEqual([
      [48, 50],
      [48, 50],
      [48, 50],
    ]);
    expect(new Set(riddle?.copies.map((copy) => copy.box.y)).size).toBe(1);
    // Five copies of the arch go three and two on a phone, and one line of a smaller cell wider.
    const arch = flatLayout(sketched("cutting-arch-biscuit-share"), PANEL).copies;
    const lines = new Map<number, number>();
    for (const { box } of arch?.copies ?? []) lines.set(box.y, (lines.get(box.y) ?? 0) + 1);
    expect([...lines.values()]).toEqual([3, 2]);
    const archWide = flatLayout(sketched("cutting-arch-biscuit-share"), PAGE_WIDTH).copies;
    expect(new Set(archWide?.copies.map((copy) => copy.box.y)).size).toBe(1);
    expect(archWide?.cell).toBeLessThan(28);
    const last = archWide?.copies.at(-1)?.box;
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual(PAGE_WIDTH);
  });

  test("lie by a sheet of seven columns whose sides are targets of 24 on every phone's panel", () => {
    const floor = named("cutting-cells-three-cleaning-robots");
    for (const [width, side] of [
      [260, 34],
      [275, 36],
      [290, 38],
      [PANEL, 40],
    ] as const) {
      const { cells } = flatLayout(floor, width);
      expect(cells[0]?.width, String(width)).toBe(side);
      const bands = sidesAt(floor, cells).map(({ box }) => Math.min(box.width, box.height));
      expect(Math.min(...bands), String(width)).toBe(SIDE_REACH);
    }
  });

  test("lie in two lines on a wider panel where one line would make a cell smaller than a phone's", () => {
    const ice = named("cutting-cells-ice-four-penguins");
    for (const width of [630, PAGE_WIDTH]) {
      const laid = flatLayout(ice, width).copies;
      const lines = (laid?.copies ?? []).map((copy) => copy.box.y);
      expect(lines.filter((y) => y === lines[0]).length, String(width)).toBe(3);
      expect(new Set(lines).size).toBe(2);
      expect(laid?.cell).toBeGreaterThanOrEqual(20);
    }
    // Six columns keep their one line, at a cell of a phone's or more.
    const tags = flatLayout(named("cutting-cells-gift-tags-four-friends"), PAGE_WIDTH).copies;
    expect(new Set(tags?.copies.map((copy) => copy.box.y)).size).toBe(1);
    expect(tags?.cell).toBeGreaterThanOrEqual(COPY_SIZES.ipad.least);
  });

  test("draw each cell tinted by its part, a hole none, the cut a thick line on each of its sides, and the letter", () => {
    const scene = named("cutting-key");
    const laid = flatLayout(scene, PANEL).copies;
    if (laid === null) throw new Error("no copies");
    const figures = copiesFigures(scene.sheet, laid);
    // C's parts are seven squares and five, the others' six and six.
    expect(count(figures, "flat-copy part-0")).toBe(6 + 6 + 7 + 6);
    expect(count(figures, "flat-copy part-1")).toBe(6 + 6 + 5 + 6);
    expect(count(figures, "flat-copy-cut")).toBe(3 + 5 + 5 + 5);
    expect(
      figures.filter((f) => f.el === "text").map((f) => (f.el === "text" ? f.text : "")),
    ).toEqual([..."ABCD"]);
    // A cut's line is 3 CSS px wide on cells of 14, the least, along its side.
    const line = figures.find((f) => f.look === "flat-copy-cut");
    expect(line?.el === "rect" ? Math.min(line.width, line.height) : 0).toBe(3);
    // The arch's two holes have no square in any copy.
    const arch = sketched("cutting-arch-biscuit-share");
    const copies = flatLayout(arch, PANEL).copies;
    if (copies === null) throw new Error("no copies");
    const squares = copiesFigures(arch.sheet, copies).filter((f) =>
      f.look.startsWith("flat-copy part"),
    );
    expect(squares).toHaveLength(5 * 6);
    // The things are drawn small in their cells, in every copy.
    expect(copiesStamps(scene.sheet, laid)).toHaveLength(4 * 2);
    for (const stamp of copiesStamps(scene.sheet, laid)) expect(stamp.box.width).toBe(10);
    // An iPad's copy keeps the room a thing has on the sheet; none is drawn in no room.
    expect([28, 21, 12, 1].map(copyThing)).toEqual([20, 15, 8, 0]);
  });

  test("lie beside the sheet on a phone where the panel would stand taller under it, two on a line", () => {
    const cake = named("cutting-2-key");
    const l = flatLayout(cake, PANEL);
    expect([l.sheet.x, l.sheet.y, l.sheet.width, l.sheet.height]).toEqual([6, 6, 160, 160]);
    expect(l.copies?.cell).toBe(13);
    const boxes = (l.copies?.copies ?? []).map((copy) => copy.box);
    expect(boxes.map((b) => [b.x, b.y, b.width, b.height])).toEqual([
      [172, 6, 58, 74],
      [234, 6, 58, 74],
      [172, 90, 58, 74],
      [234, 90, 58, 74],
    ]);
    // The cake, its cuts and their letters: a panel no taller than the cake asks.
    expect(l.height).toBe(174);
    // Each copy's squares and letter lie in its box.
    for (const { cells, copy, box } of l.copies?.copies ?? []) {
      for (const cell of cells) expect(within(cell, copy)).toBe(true);
      expect(within(copy, box)).toBe(true);
    }
    // Five cuts of a lower sheet end under its foot, and the panel with them.
    const pizza = flatLayout(named("cutting-cells-pizza-tomato-each"), PANEL);
    expect(pizza.sheet.height).toBe(120);
    expect(pizza.height).toBe((pizza.copies?.bottom ?? 0) + 8);
    expect(pizza.height).toBe(217);
    // A bar that stands low enough with its copies keeps them under it, and so does every iPad.
    const bar = flatLayout(named("cutting-key"), PANEL);
    expect(bar.copies?.copies[0]?.box.y).toBeGreaterThan(bar.sheet.y + bar.sheet.height);
    const wide = flatLayout(cake, PAGE_WIDTH);
    expect(wide.copies?.copies[0]?.box.y).toBeGreaterThan(wide.sheet.y + wide.sheet.height);
  });

  test("take a smaller cell on a narrower panel, beside the sheet or in fewer lines under it", () => {
    const cake = named("cutting-2-key");
    const at = (width: number) => flatLayout(cake, width);
    // The panels app lays on phones of 390 and 375, and the narrowest that holds two beside it.
    for (const [width, cell] of [
      [290, 12],
      [275, 10],
      [270, 10],
    ] as const) {
      expect([at(width).copies?.cell, at(width).height], String(width)).toEqual([cell, 174]);
    }
    // Too narrow for two beside the cake: under it, in one line.
    const under = at(260);
    expect(under.copies?.cell).toBe(11);
    expect(under.height).toBe(250);
    expect(new Set(under.copies?.copies.map((copy) => copy.box.y)).size).toBe(1);
    expect(under.copies?.copies[0]?.box.y).toBe(under.sheet.y + under.sheet.height + 10);
    // Six columns lie three and two at 13, where cells of 14 would take three lines.
    const tags = flatLayout(named("cutting-cells-gift-tags-four-friends"), PANEL).copies;
    expect(tags?.cell).toBe(13);
    expect(new Set(tags?.copies.map((copy) => copy.box.y)).size).toBe(2);
    // Where no smaller cell saves a line, the cell is the device's.
    expect(fewestLines(5, 4, 280, COPY_SIZES.phone, 11)).toBe(14);
  });

  test("keep the sheet and the copies shown where they lie while a step hides some or all", () => {
    const cake = named("cutting-2-key");
    const whole = flatLayout(cake, PANEL);
    const none = flatLayout(cake, PANEL, ["option-a", "option-b", "option-c", "option-d"]);
    expect(none.copies?.copies).toEqual([]);
    expect([none.sheet, none.height]).toEqual([whole.sheet, whole.height]);
    const top = flatLayout(cake, PANEL, ["option-c", "option-d"]);
    expect(top.copies?.copies).toEqual(whole.copies?.copies.slice(0, 2));
    expect(top.height).toBe(whole.height);
  });

  test("are the options' parts, each its letter and its count of parts, the one chosen ringed and said so", () => {
    const scene = tapped("cutting-key");
    const l = flatLayout(scene, PANEL);
    if (l.copies === null) throw new Error("no copies");
    const state = stateAfter(scene, { option: "b" });
    const parts = copiesParts(scene, state, l.copies, "en");
    expect(parts.map((p) => [p.id, p.label, p.look])).toEqual([
      ["option-a", "A, 2 parts", ""],
      ["option-b", "B, 2 parts", "chosen"],
      ["option-c", "C, 2 parts", ""],
      ["option-d", "D, 2 parts", ""],
    ]);
    expect(copiesParts(scene, state, l.copies, "ru")[1]?.label).toBe("B, 2 части");
    expect(looks(copiesShown(scene, state, l.copies))).toEqual(["flat-chosen"]);
    expect(copiesShown(scene, kind.start(scene), l.copies)).toEqual([]);
    expect(flatParts(scene, state, l, "en").filter((p) => p.id.startsWith("option-"))).toEqual(
      parts,
    );
  });
});

describe("the sides a tap cuts", () => {
  test("are every side between two cells where the scene allows a cut, a band of 24 across each", () => {
    const scene = named("cutting-key");
    const l = flatLayout(scene, PANEL);
    const sides = sidesAt(scene, l.cells);
    expect(sides).toHaveLength(3 * 3 + 2 * 4);
    const v = sides.find((s) => s.name === "v2:B");
    expect(v?.cells).toEqual(["B2", "B3"]);
    const [b2, b3] = [l.cells[5], l.cells[6]] as Box[];
    expect(v?.box).toEqual({ x: (b3?.x ?? 0) - 12, y: b2?.y, width: SIDE_REACH, height: 40 });
    const h = sides.find((s) => s.name === "h1:3")?.box;
    expect([h?.width, h?.height]).toEqual([40, SIDE_REACH]);
    // The sides lead the targets, before the copies, which take no tap where the scene says so.
    expect(
      targets(scene, l)
        .map((t) => t.id)
        .slice(0, 2),
    ).toEqual(["v1:A", "v1:B"]);
    expect(targets(scene, l).some((t) => t.id.startsWith("option-"))).toBe(false);
    const chosen = tapped("cutting-key");
    expect(targets(chosen, flatLayout(chosen, PANEL)).at(-1)?.id).toBe("option-d");
  });

  test("are none where the scene allows no cut, and none beside a hole or on a wall", () => {
    expect(
      sidesAt(named("cutting-riddle"), flatLayout(named("cutting-riddle"), PANEL).cells),
    ).toEqual([]);
    const arch = sketched("cutting-arch-biscuit-share");
    expect(sidesAt(arch, flatLayout(arch, PANEL).cells).map((s) => s.name)).toEqual([
      "v1:A",
      "v2:A",
      "v3:A",
      "h1:1",
      "h1:4",
    ]);
    const stamps = sketched("cutting-stamps-tear");
    expect(sidesAt(stamps, flatLayout(stamps, PANEL).cells).map((s) => s.name)).toEqual([
      "v2:A",
      "v2:B",
      "h1:1",
    ]);
  });

  test("keep the middle of a cell smaller than 34 to no side", () => {
    const scene = read({
      sheet: { rows: 2, cols: 12 },
      view: "flat",
      operations: { cut: { sketch: true } },
    });
    const l = flatLayout(scene, PANEL);
    expect(l.side).toBe(22);
    for (const { box } of sidesAt(scene, l.cells)) {
      expect(Math.min(box.width, box.height)).toBe(15);
    }
    const cell = l.cells[13] as Box;
    expect(tap(scene, l, middle(cell), middle(cell), null)).toBeUndefined();
  });

  test("are parts by their names, each saying its two cells and that it is cut", () => {
    const scene = named("cutting-key");
    const l = flatLayout(scene, PANEL);
    const state = stateAfter(scene, { cut: { side: "h1:3" } });
    const parts = sidesParts(scene, state, l.cells, "en");
    expect(parts.find((p) => p.id === "h1:3")).toMatchObject({
      label: "side between A3 and B3",
      look: "cut",
    });
    expect(parts.find((p) => p.id === "h1:4")?.look).toBe("");
    expect(sidesParts(scene, state, l.cells, "ru").find((p) => p.id === "h1:3")).toMatchObject({
      label: "сторона между A3 и B3",
      look: "разрезана",
    });
  });

  test("cut the side tapped, take a sketch's side back at a second tap, and say why another cut refuses it", () => {
    const scene = named("cutting-key");
    const l = flatLayout(scene, PANEL);
    const box = sidesAt(scene, l.cells).find((s) => s.name === "v2:B")?.box as Box;
    const next = tap(scene, l, middle(box), middle(box), null);
    expect(next?.move).toEqual({ cut: { side: "v2:B" } });
    const state = stateAfter(scene, next?.move as Move);
    const again = kind.play(scene, state, next?.move as Move, { version: 0, seed: "0" });
    expect(again.ok ? again.state.cut : again.reason).toEqual([]);
    expect(flatTapSaid(next ?? {}, "", "cut", "en")).toBe("That side is cut already.");
    // The middle of a cell lies on no side.
    const cell = l.cells[0] as Box;
    expect(tap(scene, l, middle(cell), middle(cell), null)).toBeUndefined();
  });

  test("leave out the bounce of a finger: the same side again at once, no other side and none later", () => {
    const last = { side: "v2:B", at: 1000 };
    expect(bounced(last, "v2:B", 1000 + SIDE_REST - 1)).toBe(true);
    expect(bounced(last, "v2:B", 1000 + SIDE_REST)).toBe(false);
    expect(bounced(last, "h1:3", 1001)).toBe(false);
    expect(bounced(undefined, "v2:B", 1000)).toBe(false);
  });

  test("play step 4 of the lesson's key by taps to the brief's state, at a phone's panel and at the test host's width", () => {
    const scene = named("cutting-key");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      const before = flatParts(scene, kind.start(scene), l, "en").map((p) => [p.id, p.box]);
      let state: State = kind.start(scene);
      for (const side of ["h2:2", "v2:B", "h1:4", "h2:1", "h1:3"]) {
        const box = sidesAt(scene, l.cells).find((s) => s.name === side)?.box as Box;
        const played = kind.play(
          scene,
          state,
          tap(scene, l, middle(box), middle(box), null)?.move as Move,
          {
            version: 0,
            seed: "0",
          },
        );
        if (!played.ok) throw new Error(played.reason);
        state = played.state;
      }
      expect(state).toEqual({
        marks: {},
        cut: ["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"],
        option: null,
      });
      expect(flatParts(scene, state, l, "en").map((p) => [p.id, p.box])).toEqual(before);
      expect(flatLayout(scene, width).height).toBe(l.height);
    }
  });
});

describe("the slits of the sides cut", () => {
  test("are a gap along each side, edged along its length, the edges under every gap", () => {
    const scene = named("cutting-key");
    const l = flatLayout(scene, PANEL);
    expect(slitFigures(scene.sheet, kind.start(scene), l.cells)).toEqual([]);
    const state = stateAfter(scene, { cut: { side: "h1:3" } }, { cut: { side: "v2:B" } });
    const slits = slitFigures(scene.sheet, state, l.cells);
    expect(looks(slits)).toEqual(["flat-slit-edge", "flat-slit-edge", "flat-slit", "flat-slit"]);
    const [v, h] = slits.slice(2);
    // 4 CSS px wide on cells of 40; inside the sheet a gap runs 2 past each end, so the two join.
    expect(v?.el === "rect" ? [v.width, v.height] : []).toEqual([4, 44]);
    expect(h?.el === "rect" ? [h.width, h.height] : []).toEqual([44, 4]);
    // At the sheet's border a gap stops flush.
    const edge = stateAfter(scene, { cut: { side: "h1:4" } });
    const [gap] = slitFigures(scene.sheet, edge, l.cells).slice(1);
    const sheet = l.sheet;
    expect(gap?.el === "rect" ? gap.x + gap.width : 0).toBe(sheet.x + sheet.width);
    expect(flatShown(scene, state, l).figures.slice(0, 4)).toEqual(slits);
  });

  test("are none of a state whose cuts the rules never make", () => {
    const scene = named("cutting-key");
    const l = flatLayout(scene, PANEL);
    const odd = { marks: {}, cut: ["h1:3", "v2:B"], option: null };
    expect(slitFigures(scene.sheet, odd, l.cells)).toEqual([]);
  });
});

describe("a part of the sheet laid over another", () => {
  test("lies faded where it covers that part the most, the squares left over and bare ringed", () => {
    const scene = named("cutting-fork");
    const l = flatLayout(scene, PANEL);
    expect(partOverFigures(scene, kind.start(scene), l.cells)).toEqual([]);
    const c = partOverFigures(
      scene,
      stateAfter(scene, { lay_on: { part: "c", on: "a" } }),
      l.cells,
    );
    expect(count(c, "flat-over")).toBe(3);
    expect(count(c, "flat-left")).toBe(2);
    expect(count(c, "flat-over-edge")).toBe(1);
    // C lies along A's top: A1 to A3, the square A3 left over.
    const squares = c
      .filter((f) => f.look === "flat-over")
      .map((f) => (f.el === "rect" ? [f.x, f.y] : []));
    const [a1, a2, a3] = l.cells as Box[];
    expect(squares).toEqual([a1, a2, a3].map((b) => [b?.x, b?.y]));
    const b = partOverFigures(
      scene,
      stateAfter(scene, { lay_on: { part: "b", on: "a" } }),
      l.cells,
    );
    expect(count(b, "flat-left")).toBe(0);
    // The panel lays the same at a state's turn: over all else.
    const state = stateAfter(scene, { lay_on: { part: "c", on: "a" } });
    expect(flatShown(scene, state, l).figures.slice(-c.length)).toEqual(c);
  });

  test("says on the thing of the part laid what it is laid over, and nothing of a scene of pieces", () => {
    const scene = named("cutting-fork");
    const state = stateAfter(scene, { lay_on: { part: "b", on: "a" } });
    expect([...partLaidLook(scene, state, "en")]).toEqual([["thing-b", "laid over A"]]);
    expect([...partLaidLook(scene, state, "ru")]).toEqual([["thing-b", "наложена на A"]]);
    const parts = flatParts(scene, state, flatLayout(scene, PANEL), "en");
    expect(parts.find((p) => p.id === "thing-b")?.look).toBe("laid over A");
    expect(parts.find((p) => p.id === "thing-a")?.look).toBe("");
    expect(partLaidLook(named("pieces-fork"), kind.start(named("pieces-fork")), "en").size).toBe(0);
  });
});

describe("the tasks the lesson gives for practice, seen flat with a sketch", () => {
  test("are laid within their panel, every target 24 by 24 or more, at a phone's panel, a phone and the test host's width", () => {
    for (const file of PRACTICE) {
      const scene = sketched(file);
      for (const width of [PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const part of flatParts(scene, kind.start(scene), l, "en")) {
          expect(within(part.box, panel), `${file} ${part.id} at ${width}`).toBe(true);
        }
        for (const t of targets(scene, l)) {
          expect(
            Math.min(t.box.width, t.box.height),
            `${file} ${t.id} at ${width}`,
          ).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });

  test("cut each side tapped, which no goal reads, so no key changes", () => {
    for (const file of PRACTICE) {
      const scene = sketched(file);
      const l = flatLayout(scene, PANEL);
      let state = kind.start(scene);
      for (const { name, box } of sidesAt(scene, l.cells)) {
        const move = tap(scene, l, middle(box), middle(box), null)?.move;
        expect(move, `${file} ${name}`).toEqual({ cut: { side: name } });
        const played = kind.play(scene, state, move as Move, { version: 0, seed: "0" });
        if (played.ok) state = played.state;
      }
      expect((state.cut as string[]).length, file).toBeGreaterThan(0);
    }
  });
});
