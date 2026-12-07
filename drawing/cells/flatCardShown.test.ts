// What the tutor shows of the card on the flat panel, worked out in Node: the card as the goal asks
// it to lie, laid faded beside the card on the side away from ⟳ and past its mirror, within the
// panel at a phone's width, the test host's and an iPad's, clear of every other part, the very
// picture of the answer's option, its signs too, and said as a part; why there is none to show; the
// picture of the answer ringed; ⟳ and the mirror as the parts a move of the card acts on; and the
// lesson's highlights on a square, the dot, a picture, the mirror and ⟳.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { overlap } from "../boxes.fixture.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts, resultAt } from "./flat.ts";
import { RESULT_PART, resultShown } from "./flatCard.ts";
import { sheetFigures } from "./flatPictures.ts";
import { type FlatShowing, moveParts, placeShown, shownFigures } from "./flatShowing.ts";

const WIDTHS = [PANEL, PHONE_WIDTH, PAGE_WIDTH] as const;

/** The parts of a scene's start on a panel, with what the tutor shows. */
const partsOf = (scene: Scene, width: number, showing?: FlatShowing, state?: State) =>
  flatParts(scene, state ?? stateAfter(scene), flatLayout(scene, width), "en", undefined, showing);

/** The lie the goal asks of a scene's card. */
const lieOf = (scene: Scene) => {
  const shown = resultShown(scene);
  if (typeof shown === "string") throw new Error(shown);
  return shown.result;
};

/** What the panel lays for the tutor's showing alone. */
const laid = (scene: Scene, showing: FlatShowing, width = PANEL) => {
  const l = flatLayout(scene, width);
  const parts = partsOf(scene, width, showing);
  return shownFigures(scene, l, parts, {
    lesson: undefined,
    showing,
    highlights: [],
    names: false,
  });
};

/** A tile's colour and its square's place on its card, in cells from the card's top left corner. */
const tilesOf = (figures: readonly Drawn[], corner: { readonly x: number; readonly y: number }) =>
  figures
    .flatMap((f) => {
      if (f.el !== "rect" || !f.look.startsWith("flat-tile")) return [];
      const [col, row] = [(f.x - corner.x) / f.width, (f.y - corner.y) / f.width];
      return [`${f.look.split(" ")[1]} ${Math.round(col)}:${Math.round(row)}`];
    })
    .sort((a, b) => Number(a > b) - Number(a < b));

/** The rectangles of a look among figures. */
const rects = (figures: readonly Drawn[], look: string): readonly Box[] =>
  figures.flatMap((f) => (f.el === "rect" && f.look === look ? [f] : []));

describe("the card as the goal asks it to lie", () => {
  test("is the goal's turn or mirror, and none where the scene cannot show it", () => {
    expect(lieOf(named("mirror-and-turn-riddle"))).toEqual({ turn: 2, mirrored: true });
    expect(lieOf(named("mirror-and-turn-key"))).toEqual({ turn: 1, mirrored: false });
    expect(lieOf(named("mirror-and-turn-fork"))).toEqual({ turn: 0, mirrored: true });
    expect(resultShown(named("positions-key"))).toBe("no-card");
    const { goal: _, ...open } = written("mirror-and-turn-fork");
    expect(resultShown(read(open))).toBe("no-goal");
    expect(resultShown(named("mirror-and-turn-four-part-card-mirror"))).toBe("not-seen-flat");
  });

  test.each([
    ["mirror-and-turn-riddle", "left"],
    ["mirror-and-turn-key", "left"],
    ["mirror-and-turn-fork", "right"],
  ])(
    "of %s lies faded at the card's %s, within the panel and clear of every part",
    (file, side) => {
      const scene = named(file);
      const showing = { result: lieOf(scene) };
      for (const width of WIDTHS) {
        const l = flatLayout(scene, width);
        const cells = resultAt(scene, l) ?? [];
        const parts = partsOf(scene, width, showing);
        const result = parts.find((p) => p.id === RESULT_PART);
        expect(result?.box).toEqual({
          x: cells[0]?.x,
          y: cells[0]?.y,
          width: 2 * (cells[0]?.width ?? 0),
          height: 2 * (cells[0]?.width ?? 0),
        });
        const box = result?.box ?? { x: 0, y: 0, width: 0, height: 0 };
        // A picture's cells, 28 on a phone and 40 on an iPad, beside the card at its middle.
        expect(box.width).toBe(width < 640 ? 56 : 80);
        expect(box.y + box.height / 2).toBe(l.sheet.y + l.sheet.height / 2);
        expect(side === "left" ? box.x < l.sheet.x : box.x > l.sheet.x + l.sheet.width).toBe(true);
        expect(within(box, { x: 0, y: 0, width, height: l.height }), `${width}`).toBe(true);
        for (const part of parts) {
          if (part.id !== RESULT_PART)
            expect(overlap(box, part.box), `${part.id} ${width}`).toBe(false);
        }
      }
      expect(partsOf(scene, PANEL).find((p) => p.id === RESULT_PART)).toBeUndefined();
    },
  );

  test("shrinks to the room a card of 3 by 3 leaves past its mirror on a phone", () => {
    const scene = read({
      sheet: { rows: 3, cols: 3, marks: { A1: { color: "blue" } } },
      view: "flat",
      operations: { card: { mirror: "right" } },
      goal: { card_as: { mirror: "right" } },
    });
    const l = flatLayout(scene, PANEL);
    const parts = partsOf(scene, PANEL, { result: lieOf(scene) });
    const box = parts.find((p) => p.id === RESULT_PART)?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(box.width).toBeLessThan(3 * 28);
    expect(box.width).toBeGreaterThan(0);
    expect(within(box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
    const mirror = parts.find((p) => p.id === "mirror")?.box;
    expect(mirror === undefined || overlap(box, mirror)).toBe(false);
  });

  test("shows the picture of the answer's option, faded in a dashed frame, and says it", () => {
    for (const file of ["mirror-and-turn-riddle", "mirror-and-turn-key", "mirror-and-turn-fork"]) {
      const scene = named(file);
      const lie = lieOf(scene);
      const { result } = laid(scene, { result: lie });
      const cells = resultAt(scene, flatLayout(scene, PANEL)) ?? [];
      const corner = cells[0] ?? { x: 0, y: 0 };
      const key = placeShown(scene, "answer") as FlatShowing;
      const answer = scene.options?.sheets?.get(key.key ?? "");
      expect(answer, file).toBeDefined();
      const picture = sheetFigures(answer ?? scene.sheet, cells);
      expect(tilesOf(result.figures, corner), file).toEqual(tilesOf(picture.figures, corner));
      expect(result.figures.filter((f) => f.look === "flat-result-edge")).toHaveLength(1);
      expect(
        result.figures.every(
          (f) => f.look === "flat-result-edge" || f.look.endsWith(" flat-result"),
        ),
      ).toBe(true);
    }
    const riddle = named("mirror-and-turn-riddle");
    const said = partsOf(riddle, PANEL, { result: lieOf(riddle) }).find(
      (p) => p.id === RESULT_PART,
    );
    expect(said?.label).toBe(
      "the card as the goal asks, shown: the card mirrored, the card turned half round",
    );
    const ru = flatParts(riddle, stateAfter(riddle), flatLayout(riddle, PANEL), "ru", undefined, {
      result: lieOf(riddle),
    }).find((p) => p.id === RESULT_PART);
    expect(ru?.label).toBe(
      "карточка, как просит задача, показана: карточка отражена, карточка повёрнута на пол-оборота",
    );
    expect(laid(riddle, {}).result).toEqual({ figures: [], stamps: [] });
  });

  test("turns a sign with it, faded", () => {
    const scene = read({
      ...written("mirror-and-turn-sun-card-quarter-turn"),
      view: "flat",
    });
    const { result } = laid(scene, { result: lieOf(scene) });
    expect(result.stamps.length).toBeGreaterThan(0);
    expect(result.stamps.every((s) => s.look.endsWith(" flat-result"))).toBe(true);
  });
});

describe("the answer and a move's parts on the card", () => {
  test("ring the picture of the answer's option, which has no way", () => {
    const key = named("mirror-and-turn-key");
    expect(placeShown(key, "answer")).toEqual({ key: "a" });
    expect(placeShown(key, "way")).toBe("no-position");
    const parts = partsOf(key, PANEL, { key: "a" });
    expect(parts.find((p) => p.id === "option-a")?.look).toBe("the answer");
    const rings = rects(laid(key, { key: "a" }).over, "mark answer");
    const box = parts.find((p) => p.id === "option-a")?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(rings).toHaveLength(1);
    expect(within(rings[0] ?? box, box)).toBe(true);
  });

  test("are ⟳ for a turn and the mirror for a mirror", () => {
    const fork = named("mirror-and-turn-fork");
    expect(moveParts(fork, { card: { turn: "clockwise", quarters: 2 } })).toEqual(["turn"]);
    expect(moveParts(fork, { card: { mirror: "right" } })).toEqual(["mirror"]);
  });

  test("outline the lesson's hints: a square, the dot, a picture, the mirror and ⟳", () => {
    const riddle = named("mirror-and-turn-riddle");
    const l = flatLayout(riddle, PANEL);
    const parts = partsOf(riddle, PANEL);
    for (const id of ["A1", "sign-1", "option-a", "mirror", "turn"]) {
      const { under, over } = shownFigures(riddle, l, parts, {
        lesson: undefined,
        showing: undefined,
        highlights: [id],
        names: false,
      });
      const outlines = rects([...under, ...over], "mark highlight");
      expect(outlines, id).toHaveLength(1);
      const box = parts.find((p) => p.id === id)?.box ?? { x: 0, y: 0, width: 0, height: 0 };
      expect(within(outlines[0] ?? box, box), id).toBe(true);
    }
  });
});
