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
  COPY_SIZES,
  copiesFigures,
  copiesParts,
  copiesShown,
  copiesStamps,
  optionCuts,
  partLaidLook,
  partOverFigures,
  SIDE_REACH,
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

  test("lie in one line on a phone's panel for grade 2's cake of 4 by 4, each copy 62 by 78 and a target", () => {
    const scene = named("cutting-2-key");
    const l = flatLayout(scene, PANEL);
    const laid = l.copies;
    expect(laid?.cell).toBe(14);
    const boxes = (laid?.copies ?? []).map((copy) => copy.box);
    expect(boxes.map((box) => [box.width, box.height])).toEqual(
      Array.from({ length: 4 }, () => [62, 78]),
    );
    expect(new Set(boxes.map((box) => box.y)).size).toBe(1);
    expect((boxes[3]?.x ?? 0) + (boxes[3]?.width ?? 0) - (boxes[0]?.x ?? 0)).toBe(278);
    const panel = { x: 0, y: 0, width: PANEL, height: l.height };
    const state = kind.start(scene);
    const options = flatParts(scene, state, l, "en").filter((part) =>
      part.id.startsWith("option-"),
    );
    expect(options.map((part) => part.id)).toEqual([
      "option-a",
      "option-b",
      "option-c",
      "option-d",
    ]);
    for (const { box } of options) {
      expect(within(box, panel)).toBe(true);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    }
    // The cake, its four copies under it and their letters: a panel of 262 on the phone.
    expect([l.sheet.width, l.sheet.height]).toEqual([160, 160]);
    expect(l.height).toBe(262);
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
    for (const stamp of copiesStamps(scene.sheet, laid)) expect(stamp.box.width).toBe(6);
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

  test("keep the middle of a cell smaller than 40 to no side", () => {
    const scene = read({
      sheet: { rows: 2, cols: 12 },
      view: "flat",
      operations: { cut: { sketch: true } },
    });
    const l = flatLayout(scene, PANEL);
    expect(l.side).toBe(16);
    for (const { box } of sidesAt(scene, l.cells)) expect(Math.min(box.width, box.height)).toBe(9);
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
