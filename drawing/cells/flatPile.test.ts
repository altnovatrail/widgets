// A pile of leaves on the flat panel of cells: each leaf over its box of cells in its shape, drawn
// from the bottom up; a tap lands on the leaf on top by its shape, and chooses it, lifts it off or
// puts it in the row as the scene asks; the row of places and "It cannot be told" under the sheet;
// what a state lays, the ring of the leaf chosen, and the parts with their labels, looks and the
// outline of what of each leaf is in sight.
import { describe, expect, test } from "vitest";
import { leafShapes } from "../../kinds/cells/pile.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box, Point } from "../frame.ts";
import { flatVectors, middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { hit, refusesTap, tap, targets } from "./flatGesture.ts";
import {
  LEAF_INSET,
  leafShape,
  PILE_SIZES,
  pileOf,
  pileRing,
  pileShown,
  pileTargets,
  pileWords,
} from "./flatPile.ts";
import { inShape, inSight } from "./flatSight.ts";
import { refusal } from "./text.ts";

/** Whether a point lies in a polygon of any form: a line to its right crosses it an odd number of times. */
function inOutline(polygons: readonly (readonly Point[])[], p: Point): boolean {
  return polygons.some(
    (polygon) =>
      polygon.filter((a, i) => {
        const b = polygon[(i + 1) % polygon.length] as Point;
        return a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y);
      }).length %
        2 ===
      1,
  );
}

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
    // The table alone lies under the leaves: no cell's line.
    expect(untold.figures.map((d) => d.look)).toEqual(["flat-table", "flat-untold"]);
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
    expect(
      pileRing(pile, l.pile, stateAfter(scene, { pile: { leaf: "green" } })).map((d) => d.look),
    ).toEqual(["flat-leaf-halo", "flat-leaf-chosen"]);
    const untold = pileRing(pile, l.pile, stateAfter(scene, { pile: { leaf: "untold" } }));
    expect(untold.map((d) => d.look)).toEqual(["flat-chosen"]);
    expect(
      flatShown(scene, stateAfter(scene, { pile: { leaf: "green" } }), l).figures,
    ).toHaveLength(2);
    const said = (laid: Parameters<typeof pileWords>[0], lang: "en" | "ru") =>
      pileWords(laid, lang).map((d) => (d as { text: string }).text);
    expect(said(l.pile, "ru")).toEqual(["Нельзя сказать"]);
    expect(said(l.pile, "en")).toEqual(["It cannot be told"]);
    const row = flatLayout(named("pile-flat-row"), PANEL).pile;
    expect(said(row, "en")).toEqual(["1 — put down first"]);
    expect(said(row, "ru")).toEqual(["1 — положили раньше всех"]);
    expect(said(null, "en")).toEqual([]);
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
    expect(refusal("covered", "en", "pile")).toBe("Something else lies on top. Lift that first.");
    expect(refusal("covered", "ru", "pile")).toBe("Сверху лежит что-то другое. Сначала сними его.");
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
    expect(leaf("red")).toMatchObject({
      label: "red triangle, under it: blue hexagon",
      look: "chosen, the answer",
    });
    expect(leaf("purple")).toMatchObject({ label: "purple diamond", look: "lifted off" });
    expect(leaf("purple")?.outline).toBeUndefined();
    const ru = flatParts(scene, state, l, "ru");
    expect(ru.find((p) => p.id === "leaf-green")?.label).toBe(
      "зелёный круг, под ним: синий шестиугольник",
    );
    expect(ru.find((p) => p.id === "leaf-blue")?.label).toMatch(/^синий шестиугольник, под ним: /);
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
        for (const p of outline.flat()) {
          expect(within({ ...p, width: 0, height: 0 }, at.box), at.part).toBe(true);
        }
        // A point off every edge lies in the outline just where a tap there is the leaf's.
        for (let x = at.box.x + 1.37; x < at.box.x + at.box.width; x += 5) {
          for (let y = at.box.y + 1.37; y < at.box.y + at.box.height; y += 5) {
            const tapped = hit(scene, l, { x, y }, stateAfter(scene))?.id === at.part;
            expect(inOutline(outline, { x, y }), `${at.part} ${x} ${y}`).toBe(tapped);
          }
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
    expect(inSight(small.shape, small.box, [big.shape])).toEqual([]);
    expect(inSight(big.shape, big.box, [])).toEqual([big.shape]);
    const parts = flatParts(scene, stateAfter(scene), l, "en");
    expect(parts.find((p) => p.id === "leaf-small")?.outline).toBeUndefined();
  });
});

describe("a pile whose lifts fill the row", () => {
  const scene = named("layers-2-key");
  const l = flatLayout(scene, PANEL);
  const lifts = (...ids: string[]) => ids.map((id) => ({ pile: { lift: id } }));
  const at = (id: string) => middle(l.pile?.places[Number(id.slice(6)) - 1] as Box);

  test("draws the leaf lifted in the highest place free, and takes the last one back by a tap", () => {
    const state = stateAfter(scene, ...lifts("purple", "orange"));
    const parts = flatParts(scene, state, l, "en");
    const look = (id: string) => parts.find((p) => p.id === id)?.look;
    expect(look("place-5")).toBe("purple diamond");
    expect(look("place-4")).toBe("orange rectangle");
    expect(look("place-3")).toBe("empty");
    expect(parts.find((p) => p.id === "leaf-orange")).toMatchObject({
      look: "in the row, place 4",
      box: l.pile?.places[3],
    });
    const label = (id: string, lang: "en" | "ru" = "en") =>
      flatParts(scene, state, l, lang).find((p) => p.id === id)?.label;
    expect(label("leaf-blue")).toBe("blue circle, under it: green triangle");
    expect(label("leaf-green", "ru")).toBe(
      "зелёный треугольник, под ним: жёлтый прямоугольник, сверху: синий круг",
    );
    // Its look is its own, so a mark on it stays when a leaf that touches it is lifted.
    expect(look("leaf-blue")).toBe("");
    const plays = (id: string) => {
      const t = targets(scene, l, state).find((x) => x.id === id);
      return t !== undefined && "plays" in t ? t.plays : undefined;
    };
    expect(plays("place-4")).toEqual({ pile: { lift: "orange" } });
    expect(plays("place-3")).toBeUndefined();
    expect(plays("leaf-blue")).toEqual({ pile: { lift: "blue" } });
    expect(hit(scene, l, at("place-5"), state)?.id).toBe("place-5");
    expect(flatShown(scene, state, l).laid.figures.map((d) => d.look)).toEqual([
      "flat-leaf yellow",
      "flat-leaf green",
      "flat-leaf blue",
      "flat-leaf orange",
      "flat-leaf purple",
    ]);
  });

  test("rings a leaf chosen on the table alone, never over the leaf on it", () => {
    const pile = pileOf(scene);
    if (pile === undefined || l.pile === null) throw new Error("no pile");
    const ringed = (...moves: { pile: Record<string, string> }[]) =>
      pileRing(pile, l.pile as never, stateAfter(scene, ...(moves as never[])));
    const [halo, ring] = ringed({ pile: { leaf: "orange" } });
    expect(halo?.look).toBe("flat-leaf-halo");
    expect((ring as { d: string }).d).toBe((halo as { d: string }).d);
    // The ring turns in at the tip of the diamond lying on the rectangle.
    const tip = l.pile.leaves[4]?.shape[0] as Point;
    expect((ring as { d: string }).d).toContain(`${tip.x} ${tip.y}`);
    expect(ringed({ pile: { leaf: "purple" } }, { pile: { lift: "purple" } })).toEqual([]);
  });

  test("lays It cannot be told only where the step does not hide it, in no room when hidden", () => {
    const fork = named("layers-2-fork");
    const shown = flatLayout(fork, PANEL);
    const hidden = flatLayout(fork, PANEL, ["pile-untold"]);
    expect(shown.pile?.untold).not.toBeNull();
    expect(hidden.pile?.untold).toBeNull();
    expect(hidden.height).toBeLessThan(shown.height);
    const ids = (laid: typeof l) => flatParts(fork, stateAfter(fork), laid, "ru").map((p) => p.id);
    expect(ids(shown)).toContain("pile-untold");
    expect(ids(hidden)).not.toContain("pile-untold");
  });
});

describe("a leaf on many", () => {
  test("names two of those under it and how many more, within a label's length, in both languages", () => {
    const small = (id: string, at: string) => ({
      ...{ id, shape: "hexagon", color: "yellow", from: at, to: at },
    });
    const under = ["A1", "A2", "A3", "B1", "B2", "B3"].map((at, i) => small(`s${i}`, at));
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      view: "flat",
      operations: {
        pile: {
          leaves: [...under, { ...small("big", "A1"), shape: "rectangle", to: "B3" }],
          on: under.map(({ id }) => ["big", id]),
        },
      },
    });
    const l = flatLayout(scene, PANEL);
    const label = (lang: "en" | "ru") =>
      flatParts(scene, stateAfter(scene), l, lang).find((p) => p.id === "leaf-big")?.label;
    expect(label("en")).toBe(
      "yellow rectangle, under it: yellow hexagon, yellow hexagon and 4 more",
    );
    expect(label("ru")).toBe(
      "жёлтый прямоугольник, под ним: жёлтый шестиугольник, жёлтый шестиугольник и ещё 4",
    );
  });
});

describe("every pile of the vectors", () => {
  const piles = flatVectors.filter(({ scene }) => pileOf(scene) !== undefined);

  test("lies as its clues say: a leaf laid later over another, by their shapes, is on it", {
    timeout: 60_000,
  }, () => {
    expect(piles.length).toBeGreaterThan(5);
    for (const { file, scene } of piles) {
      const pile = pileOf(scene);
      const laid = flatLayout(scene, PAGE_WIDTH).pile;
      if (pile === undefined || laid === null) throw new Error(file);
      for (const [i, a] of laid.leaves.entries()) {
        for (const [j, b] of laid.leaves.entries()) {
          if (i >= j) continue;
          const seen = inSight(a.shape, a.box, [b.shape]);
          const meet = JSON.stringify(seen) !== JSON.stringify(inSight(a.shape, a.box, []));
          const said = pile.on.some(([p, q]) => (p === i && q === j) || (p === j && q === i));
          expect(said, `${file} ${a.leaf.id} ${b.leaf.id}`).toBe(meet);
        }
      }
    }
  });

  test("shows of each leaf a square of 24 px a finger can take, on a phone too", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of piles) {
      for (const width of [PANEL, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const parts = flatParts(scene, stateAfter(scene), l, "en");
        for (const { part, box } of l.pile?.leaves ?? []) {
          const outline = parts.find((p) => p.id === part)?.outline ?? [];
          expect(outline.length, `${file} ${part}`).toBeLessThanOrEqual(16);
          for (const polygon of outline) expect(polygon.length).toBeLessThanOrEqual(32);
          let found = false;
          for (let x = box.x; !found && x + 24 <= box.x + box.width; x += 2) {
            for (let y = box.y; !found && y + 24 <= box.y + box.height; y += 2) {
              found = [0.1, 6, 12, 18, 23.9].every((dx) =>
                [0.1, 6, 12, 18, 23.9].every((dy) => inOutline(outline, { x: x + dx, y: y + dy })),
              );
            }
          }
          expect(found, `${file} ${part} at ${width}`).toBe(true);
        }
      }
    }
  });
});
