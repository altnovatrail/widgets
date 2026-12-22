// A pile of leaves on the flat panel of cells: each leaf over its box of cells in its shape, drawn
// from the bottom up; a tap lands on the leaf on top by its shape, and chooses it, lifts it off or
// puts it in the row as the scene asks; the row of places and "It cannot be told" under the sheet;
// what a state lays, the ring of the leaf chosen, and the parts with their labels, looks and the
// outline of what of each leaf is in sight.
import { describe, expect, test } from "vitest";
import { leafShapes } from "../../kinds/cells/pile.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box, Point } from "../frame.ts";
import { middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { hit, refusesTap, tap, targets } from "./flatGesture.ts";
import {
  inShape,
  inSight,
  LEAF_INSET,
  leafShape,
  PILE_SIZES,
  pileOf,
  pileRing,
  pileShown,
  pileTargets,
  untoldWords,
} from "./flatPile.ts";
import { refusal } from "./text.ts";

const BOX: Box = { x: 10, y: 20, width: 80, height: 40 };

describe("a leaf's shape", () => {
  test("holds its box's middle, and its corners only where it is a rectangle", () => {
    for (const shape of leafShapes) {
      const polygon = leafShape(shape, BOX);
      expect(inShape(polygon, middle(BOX)), shape).toBe(true);
      expect(inShape(polygon, { x: BOX.x + 1, y: BOX.y + 1 }), shape).toBe(
        shape === "rectangle" || shape === "square",
      );
      for (const p of polygon) expect(within({ ...p, width: 0, height: 0 }, BOX), shape).toBe(true);
    }
    expect(inShape(leafShape("triangle", BOX), { x: 50, y: 21 })).toBe(true);
    expect(inShape(leafShape("triangle", BOX), { x: 89, y: 59 })).toBe(true);
    expect(inShape(leafShape("hexagon", BOX), { x: 11, y: 40 })).toBe(true);
    expect(inShape(leafShape("hexagon", BOX), { x: 12, y: 22 })).toBe(false);
  });
});

describe("the pile laid", () => {
  test("lays each leaf a little inside its cells, and the row and the button under the sheet", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const scene = named("pile-flat-row");
      const l = flatLayout(scene, width);
      const pile = l.pile;
      if (pile === null) throw new Error("no pile");
      const yellow = pile.leaves[0];
      const a1 = l.cells[0] as Box;
      expect(yellow?.box.x).toBe(a1.x + LEAF_INSET);
      expect(yellow?.box.y).toBe(a1.y + LEAF_INSET);
      expect(pile.places).toHaveLength(5);
      for (const place of pile.places) {
        expect(place.y).toBeGreaterThan(l.sheet.y + l.sheet.height);
        expect(place.width).toBeGreaterThanOrEqual(24);
        expect(within(place, { x: 0, y: 0, width, height: l.height })).toBe(true);
      }
      expect(pile.untold).toBeNull();
      expect(l.height).toBeGreaterThan(pile.bottom);
      // The leaves are laid from the bottom up, as their clues say.
      expect(pile.order.map((i) => pile.leaves[i]?.leaf.id)).toEqual([
        "yellow",
        "blue",
        "red",
        "green",
        "purple",
      ]);
    }
    const untold = flatLayout(named("pile-flat-untold"), PANEL);
    expect(untold.pile?.places).toEqual([]);
    expect(untold.pile?.untold?.width).toBe(PILE_SIZES.phone.wide);
    expect(untold.height).toBeGreaterThan(untold.pile?.untold?.y ?? Infinity);
    const chosen = flatLayout(named("pile-flat-choose"), PANEL);
    expect(chosen.pile?.bottom).toBe(chosen.sheet.y + chosen.sheet.height + 10);
  });

  test("draws the leaves lying, from the bottom up, each leaf of the row in its place", () => {
    const scene = named("pile-flat-lift");
    const l = flatLayout(scene, PANEL);
    const pile = pileOf(scene);
    if (pile === undefined || l.pile === null) throw new Error("no pile");
    const looks = (state: ReturnType<typeof stateAfter>) =>
      pileShown(pile, l.pile as never, state).map((d) => d.look);
    expect(looks(stateAfter(scene))).toEqual([
      "flat-leaf yellow",
      "flat-leaf blue",
      "flat-leaf red",
      "flat-leaf green",
      "flat-leaf purple",
    ]);
    expect(looks(stateAfter(scene, { pile: { lift: "purple" } }))).not.toContain(
      "flat-leaf purple",
    );
    expect(flatShown(scene, stateAfter(scene), l).laid.figures).toHaveLength(5);
    const row = named("pile-flat-row");
    const laid = flatLayout(row, PANEL);
    const put = stateAfter(row, { pile: { row: "yellow" } }, { pile: { row: "blue" } });
    expect(flatShown(row, put, laid).laid.figures).toHaveLength(7);
    // Each shape draws: a rectangle with its corners round, a circle, any other a path.
    expect(new Set(flatShown(row, put, laid).laid.figures.map((d) => d.el))).toEqual(
      new Set(["rect", "path", "ellipse"]),
    );
  });

  test("rings the leaf chosen round its shape, and It cannot be told round its button", () => {
    const scene = named("pile-flat-untold");
    const l = flatLayout(scene, PANEL);
    const pile = pileOf(scene);
    if (pile === undefined || l.pile === null) throw new Error("no pile");
    expect(pileRing(pile, l.pile, stateAfter(scene))).toEqual([]);
    expect(pileRing(pile, l.pile, stateAfter(scene, { pile: { leaf: "green" } }))[0]?.look).toBe(
      "flat-leaf-chosen",
    );
    const untold = pileRing(pile, l.pile, stateAfter(scene, { pile: { leaf: "untold" } }));
    expect(untold.map((d) => d.look)).toEqual(["flat-chosen"]);
    expect(
      flatShown(scene, stateAfter(scene, { pile: { leaf: "green" } }), l).figures,
    ).toHaveLength(1);
    expect(untoldWords(l.pile, "ru")[0]).toMatchObject({ text: "Нельзя сказать" });
    expect(untoldWords(l.pile, "en")[0]).toMatchObject({ text: "It cannot be told" });
    expect(untoldWords(flatLayout(named("pile-flat-row"), PANEL).pile, "en")).toEqual([]);
    expect(untoldWords(null, "en")).toEqual([]);
  });
});

describe("a tap on the pile", () => {
  test("lands on the leaf on top where two lie, within its shape and not its box", () => {
    const scene = named("pile-flat-choose");
    const l = flatLayout(scene, PAGE_WIDTH);
    const [yellow, blue, red] = l.pile?.leaves ?? [];
    if (yellow === undefined || blue === undefined || red === undefined) throw new Error("leaves");
    const state = stateAfter(scene);
    // B2 lies under yellow and blue: blue lies on yellow.
    const b2 = middle(l.cells[6] as Box);
    expect(hit(scene, l, b2, state)?.id).toBe("leaf-blue");
    expect(hit(scene, l, middle(l.cells[0] as Box), state)?.id).toBe("leaf-yellow");
    // A corner of the triangle's box is off the triangle, so the tap lands on nothing there.
    expect(hit(scene, l, { x: red.box.x + 2, y: red.box.y + 2 }, state)).toBeUndefined();
    const at = middle(l.cells[0] as Box);
    expect(tap(scene, l, at, at, null, { state, held: { piece: null, ways: [] } })?.move).toEqual({
      pile: { leaf: "yellow" },
    });
    expect(refusesTap(scene, l)).toBe(false);
  });

  test("lifts a leaf or puts it in the row as the scene asks, and takes the last one back", () => {
    const lift = named("pile-flat-lift");
    const l = flatLayout(lift, PANEL);
    expect(refusesTap(lift, l)).toBe(true);
    const start = targets(lift, l, stateAfter(lift));
    // The top leaf first, as a tap tries them.
    expect(start.map((t) => t.id)).toEqual([
      "leaf-purple",
      "leaf-green",
      "leaf-red",
      "leaf-blue",
      "leaf-yellow",
    ]);
    expect(start[0]).toMatchObject({ plays: { pile: { lift: "purple" } } });
    const lifted = targets(lift, l, stateAfter(lift, { pile: { lift: "purple" } }));
    expect(lifted.map((t) => t.id)).not.toContain("leaf-purple");
    const row = named("pile-flat-row");
    const r = flatLayout(row, PANEL);
    expect(refusesTap(row, r)).toBe(true);
    const put = stateAfter(row, { pile: { row: "yellow" } }, { pile: { row: "blue" } });
    const places = targets(row, r, put).filter((t) => t.id.startsWith("place-"));
    expect(places.map((t) => [t.id, "plays" in t ? t.plays : undefined])).toEqual([
      ["place-1", { pile: { row: "yellow" } }],
      ["place-2", { pile: { row: "blue" } }],
    ]);
    const pile = pileOf(row);
    if (pile === undefined || r.pile === null) throw new Error("no pile");
    // With no state, nothing is in the row yet.
    expect(pileTargets(pile, r.pile, undefined).filter((t) => t.id.startsWith("place"))).toEqual(
      [],
    );
    const untold = named("pile-flat-untold");
    const u = flatLayout(untold, PANEL);
    expect(targets(untold, u, stateAfter(untold)).at(-1)).toMatchObject({
      id: "pile-untold",
      plays: { pile: { leaf: "untold" } },
    });
  });

  test("says why the rules refuse a tap, in both languages", () => {
    expect(refusal("covered", "en", "pile")).toBe("Another leaf lies on it: lift that one first.");
    expect(refusal("covered", "ru", "pile")).toBe("На нём лежит другой лист: сначала сними тот.");
    expect(refusal("in-row", "ru", "pile")).toBe("Этот лист уже в ряду.");
    expect(refusal("not-next", "en", "overlay")).toBe("Lay the cards in their order.");
  });
});

describe("the pile's parts", () => {
  test("name each leaf by its colour and shape, and say it chosen, lifted, in the row or the answer", () => {
    const scene = named("pile-flat-lift");
    const l = flatLayout(scene, PANEL);
    const state = stateAfter(scene, { pile: { lift: "purple" } }, { pile: { leaf: "red" } });
    const parts = flatParts(scene, state, l, "en", undefined, { key: "leaf-red" });
    const leaf = (id: string) => parts.find((p) => p.id === `leaf-${id}`);
    expect(leaf("red")).toMatchObject({ label: "red triangle", look: "chosen, the answer" });
    expect(leaf("purple")).toMatchObject({ label: "purple diamond", look: "lifted off" });
    expect(leaf("purple")?.outline).toBeUndefined();
    const ru = flatParts(scene, state, l, "ru");
    expect(ru.find((p) => p.id === "leaf-green")?.label).toBe("зелёный круг");
    expect(ru.find((p) => p.id === "leaf-blue")?.label).toBe("синий шестиугольник");
    const row = named("pile-flat-row");
    const put = stateAfter(row, { pile: { row: "yellow" } });
    const rowParts = flatParts(row, put, flatLayout(row, PANEL), "en");
    expect(rowParts.find((p) => p.id === "leaf-yellow")?.look).toBe("in the row, place 1");
    expect(rowParts.find((p) => p.id === "place-1")).toMatchObject({
      label: "place 1 from the bottom",
      look: "yellow rectangle",
    });
    expect(rowParts.find((p) => p.id === "place-2")?.look).toBe("empty");
    const untold = named("pile-flat-untold");
    const chose = stateAfter(untold, { pile: { leaf: "untold" } });
    expect(
      flatParts(untold, chose, flatLayout(untold, PANEL), "ru", undefined, {
        key: "pile-untold",
      }).find((p) => p.id === "pile-untold"),
    ).toMatchObject({ label: "Нельзя сказать", look: "выбрано, ответ" });
  });

  test("outline what of each leaf is in sight, within its box and off every leaf on it", () => {
    const scene = named("pile-flat-choose");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      const parts = flatParts(scene, stateAfter(scene), l, "en");
      const pile = l.pile;
      if (pile === null) throw new Error("no pile");
      for (const at of pile.leaves) {
        const part = parts.find((p) => p.id === at.part);
        const outline = part?.outline ?? [];
        expect(outline.length, at.part).toBeGreaterThan(0);
        for (const polygon of outline) {
          for (const p of polygon) {
            expect(within({ ...p, width: 0, height: 0 }, at.box), at.part).toBe(true);
          }
          // The middle of each piece in sight is a tap on the leaf, the one on top there.
          const [a, , c] = polygon as unknown as [Point, Point, Point];
          const centre = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
          expect(hit(scene, l, centre, stateAfter(scene))?.id, at.part).toBe(at.part);
        }
      }
    }
  });

  test("outline nothing of a leaf the leaves on it hide whole", () => {
    const scene = read({
      sheet: { rows: 2, cols: 2 },
      view: "flat",
      operations: {
        pile: {
          leaves: [
            { id: "small", shape: "square", color: "red", from: "A1", to: "A1" },
            { id: "big", shape: "square", color: "blue", from: "A1", to: "B2" },
          ],
          on: [["big", "small"]],
        },
      },
    });
    const l = flatLayout(scene, PANEL);
    const [small, big] = l.pile?.leaves ?? [];
    if (small === undefined || big === undefined) throw new Error("leaves");
    expect(inSight(small, [big.shape])).toEqual([]);
    expect(inSight(big, [])).toHaveLength(1);
    const parts = flatParts(scene, stateAfter(scene), l, "en");
    expect(parts.find((p) => p.id === "leaf-small")?.outline).toBeUndefined();
  });
});
