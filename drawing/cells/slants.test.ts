// The slanting lines of paper that opens fold by fold on the flat panel: the band a tap takes, at
// both widths, and the fold it plays; each line dashed, then an edge, then a crease on every layer;
// half of each cell on the fold; the line's part, whose box a lesson rings; the holes an option of a
// fork supposes, the wrong ones ringed; and the words, in English and Russian.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { hit, tap, targets } from "./flatGesture.ts";
import { moveParts } from "./flatShowing.ts";
import { creaseBox, creasesOf } from "./slants.ts";
import { refusal } from "./text.ts";

const fold = (line: string, lay = "top"): Move => ({ paper: { fold: { line, lay } } });
const punch = (cell: string): Move => ({ paper: { punch: { cell } } });
const suppose = (...holes: string[]): Move => ({ paper: { suppose: { holes } } });
const unfold: Move = { paper: { unfold: {} } };

const key = named("mirror-and-turn-4-key");
const start = kind.start(key);
const triangle = stateAfter(key, fold("d1"));
const folded = stateAfter(key, fold("d1"), fold("d2"));
const punched = stateAfter(key, fold("d1"), fold("d2"), punch("F3"));
const half = stateAfter(key, fold("d1"), fold("d2"), punch("F3"), unfold);
const open = stateAfter(key, fold("d1"), fold("d2"), punch("F3"), unfold, unfold);

const l = flatLayout(key, PANEL);
const side = l.cells[0]?.width ?? 0;
const lies = (scene: Scene, state: State) =>
  creasesOf(scene, state).map((crease) => `${crease.line} ${crease.lies}`);
const drawn = (state: State, look: string) =>
  flatShown(key, state, l).figures.filter((figure) => figure.look === look);
const part = (state: State, id: string, lang: "en" | "ru" = "en") =>
  flatParts(key, state, l, lang).find((p) => p.id === id);

describe("the band of a slanting line", () => {
  test.each([PANEL, PAGE_WIDTH])(
    "takes a tap along the line at %i, and no tap of a cell",
    (width) => {
      const at = flatLayout(key, width);
      const [first, last] = [at.cells[0], at.cells.at(-1)];
      if (first === undefined || last === undefined) throw new Error("no cells");
      const cell = first.width;
      expect(cell).toBeGreaterThanOrEqual(24);
      for (const i of [0.5, 2, 5.5]) {
        const on = { x: first.x + i * cell, y: first.y + i * cell };
        expect(hit(key, at, on, start)?.id).toBe("d1");
        expect(tap(key, at, on, on, null, { state: start, held: {} as never })?.move).toEqual(
          fold("d1"),
        );
        // The middle of the next cell of the row is that cell's own.
        expect(hit(key, at, { x: first.x + (i + 1) * cell, y: on.y }, start)?.id).not.toBe("d1");
      }
      const band = targets(key, at, start).find(({ id }) => id === "d2");
      const [a, , , d] = band?.shape ?? [];
      // As wide across as a finger needs, whatever the cells.
      expect(Math.hypot((a?.x ?? 0) - (d?.x ?? 0), (a?.y ?? 0) - (d?.y ?? 0))).toBeCloseTo(24);
      expect(last.x + last.width).toBeLessThanOrEqual(width);
    },
  );

  test("is there while the paper can be folded along it, and lays over the statement's part", () => {
    const ids = (state: State) =>
      targets(key, l, state).flatMap(({ id }) => (/^d/.test(id) ? [id] : []));
    expect([start, triangle, folded, punched, open].map(ids)).toEqual([
      ["d1", "d2"],
      ["d2"],
      [],
      [],
      [],
    ]);
    const under = read({
      ...written("mirror-and-turn-4-key"),
      goal: {
        paper_as: {
          folds: [
            { line: "d1", lay: "bottom" },
            { line: "d2", lay: "top" },
          ],
          punches: [{ cell: "D6" }],
        },
      },
    });
    const lays = [key, under].map((scene) =>
      targets(scene, l, start).find(({ id }) => id === "d1"),
    );
    expect(
      lays.map((target) => (target !== undefined && "plays" in target ? target.plays : null)),
    ).toEqual([fold("d1"), fold("d1", "bottom")]);
  });

  test("waits for the straight folds, in the square they leave", () => {
    const scene = named("paper-slant-straight");
    expect(lies(scene, kind.start(scene))).toEqual([]);
    const square = stateAfter(scene, fold("v3", "left"));
    expect(lies(scene, square)).toEqual(["d1 ready"]);
    expect(creasesOf(scene, square)[0]?.ends).toEqual([
      [3, 0],
      [6, 3],
    ]);
  });
});

describe("the paper folded aslant", () => {
  test("shows each line dashed, then an edge, then a crease", () => {
    expect([start, triangle, folded, half, open].map((state) => lies(key, state))).toEqual([
      ["d1 ready", "d2 ready"],
      ["d1 closed", "d2 ready"],
      ["d1 closed", "d2 closed"],
      ["d1 closed", "d2 opened"],
      ["d1 opened", "d2 opened"],
    ]);
    const looks = (state: State) =>
      ["flat-fold-line", "flat-crease", "flat-crease opened"].map(
        (look) => drawn(state, look).length,
      );
    expect(looks(start)).toEqual([2, 0, 0]);
    expect(looks(folded)).toEqual([0, 2, 0]);
    expect(looks(half)).toEqual([0, 1, 1]);
    expect(looks(open)).toEqual([0, 0, 2]);
  });

  test("shows half of each cell on the fold, and nothing where the paper left", () => {
    // The triangle has six cells on its long side, half a square each, and 15 whole ones.
    expect(drawn(triangle, "flat-paper-half")).toHaveLength(6);
    expect(drawn(triangle, "flat-paper-off")).toHaveLength(21);
    expect(part(triangle, "C3")?.look).toBe("folded over, half a square, on the fold");
    expect(part(triangle, "C3", "ru")?.look).toContain("половина клетки, на сгибе");
    expect(part(open, "C3")?.look).not.toContain("half");
    // The middle cell of an odd square folded along both lines keeps a quarter.
    const odd = named("paper-slant-odd");
    const at = stateAfter(odd, fold("d1"), fold("d2"));
    const cells = flatLayout(odd, PANEL);
    const paths = flatShown(odd, at, cells).figures.filter((f) => f.look === "flat-paper-half");
    expect(paths.map((f) => ("d" in f ? (f.d.match(/Z/g) ?? []).length : 0)).sort()).toEqual([
      1, 2, 2, 2, 2,
    ]);
  });

  test("keeps the crease on every layer a later straight fold covers", () => {
    const scene = named("paper-slant-straight");
    const packet = [fold("v3", "left"), fold("d1"), punch("C4")];
    const crease = (...more: Move[]) => creasesOf(scene, stateAfter(scene, ...packet, ...more))[0];
    expect(crease(unfold)?.cells).toEqual([
      { place: 3, falls: true },
      { place: 10, falls: true },
      { place: 17, falls: true },
    ]);
    // The left half opens to the mirror of the right: its crease runs the other way.
    const both = crease(unfold, unfold)?.cells ?? [];
    expect(both).toHaveLength(6);
    expect(
      both
        .filter(({ falls }) => !falls)
        .map(({ place }) => place)
        .sort((a, b) => a - b),
    ).toEqual([2, 7, 12]);
  });
});

describe("the part of a slanting line", () => {
  test.each([PANEL, PAGE_WIDTH])(
    "is there at every state at %i, its box within the sheet",
    (width) => {
      const at = flatLayout(key, width);
      for (const state of [start, triangle, folded, punched, half, open]) {
        const found = flatParts(key, state, at, "en").filter(({ id }) => /^d\d$/.test(id));
        expect(found.map(({ id }) => id)).toEqual(["d1", "d2"]);
        for (const { box } of found) {
          expect(within(box, at.sheet)).toBe(true);
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
        }
        expect(found[0]?.box).not.toEqual(found[1]?.box);
      }
    },
  );

  test("is the half of the line the paper lies on, and the upper half of a whole one", () => {
    const [, d2] = creasesOf(key, folded);
    if (d2 === undefined) throw new Error("no line");
    const first = l.cells[0] ?? { x: 0, y: 0 };
    const long = 3 * side;
    // The top right part of the paper lies over the bottom left one: so does the line's half.
    expect(creaseBox(d2, l.cells)).toEqual({
      x: first.x,
      y: first.y + long,
      width: long,
      height: long,
    });
    const [, whole] = creasesOf(key, start);
    expect(creaseBox(whole as never, l.cells)).toEqual({
      x: first.x + long,
      y: first.y,
      width: long,
      height: long,
    });
  });

  test("says how its fold lies, in English and Russian", () => {
    expect([start, folded, open].map((state) => part(state, "d1")?.look)).toEqual([
      "",
      "folded",
      "opened",
    ]);
    expect(part(folded, "d2", "ru")).toMatchObject({
      label: "Линия сгиба наискось из правого верхнего угла",
      look: "сложено",
    });
    expect(part(open, "d1", "ru")?.look).toBe("развёрнуто");
    expect(part(start, "d1")?.label).toBe("Slanting fold line from the top left corner");
    expect(moveParts(key, fold("d1"))).toEqual(["d1"]);
    expect(refusal("half-square", "en", "paper")).toBe(
      "The fold runs through that square: only half of it is there.",
    );
    expect(refusal("half-square", "ru", "paper")).toBe(
      "Через эту клетку идёт сгиб: здесь только её половина.",
    );
  });
});

describe("paper laid folded and punched from the start", () => {
  const holes = (name: string) => {
    const scene = named(name);
    const at = flatLayout(scene, PANEL);
    const state = kind.start(scene);
    return { scene, state, at, shown: flatShown(scene, state, at) };
  };

  test("shows the triangle with its fold closed and each hole in its shape, and takes no tap", () => {
    const { scene, state, at, shown } = holes("mirror-and-turn-cells-caterpillar-lid");
    expect(lies(scene, state)).toEqual(["d2 closed"]);
    expect(shown.figures.filter(({ look }) => look === "flat-paper-half")).toHaveLength(5);
    expect(shown.holes.map(({ figures }) => figures.map(({ el }) => el))).toEqual([
      ["rect"],
      ["circle"],
    ]);
    // The pictures alone answer a tap, in words.
    expect(targets(scene, at, state).filter(({ id }) => !id.startsWith("option-"))).toEqual([]);
    const named = flatParts(scene, state, at, "en");
    expect(named.map(({ id }) => id)).not.toContain("unfold");
    const look = (id: string) => named.find((p) => p.id === id)?.look;
    expect([look("A2"), look("D1")]).toEqual([
      "folded over, punched, square",
      "folded over, punched",
    ]);
  });

  test.each([
    ["mirror-and-turn-cells-long-bookmark", ["d1 closed"], 1],
    ["mirror-and-turn-cells-lantern-side", ["d1 closed", "d2 closed"], 2],
    ["mirror-and-turn-cells-blue-snowflake", ["d1 closed", "d2 closed"], 1],
  ])("lays %s so too", (name, folds, count) => {
    const { scene, state, shown } = holes(name);
    expect(lies(scene, state)).toEqual(folds);
    expect(shown.holes).toHaveLength(count);
  });
});

describe("the holes an option of a fork supposes", () => {
  const fork = named("mirror-and-turn-4-fork");
  const at = flatLayout(fork, PANEL);
  const forked = (...moves: Move[]) => stateAfter(fork, fold("d2"), punch("E6"), ...moves);
  const rings = (state: State) =>
    flatShown(fork, state, at).figures.filter(({ look }) => look === "flat-stop");

  test("lie on the open sheet, those where none comes ringed", () => {
    const wrong = forked(suppose("E1", "E6"));
    expect(flatShown(fork, wrong, at).holes).toHaveLength(2);
    const box = at.cells[24] ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(rings(wrong)).toMatchObject([{ x: box.x + 2, y: box.y + 2, width: box.width - 4 }]);
    const look = (id: string, lang: "en" | "ru") =>
      flatParts(fork, wrong, at, lang).find((p) => p.id === id)?.look;
    expect([look("E1", "en"), look("E6", "en"), look("A2", "en")]).toEqual([
      "a hole where none comes",
      "punched",
      "",
    ]);
    expect(look("E1", "ru")).toBe("дырка, которой здесь не будет");
    expect(lies(fork, wrong)).toEqual(["d2 opened"]);
    // The third option's hole is where a half turn of the sheet would lay it.
    expect(rings(forked(suppose("B1", "E6")))).toHaveLength(1);
  });

  test("have no ring where the paper opens to the same, and name no part of the move", () => {
    const right = forked(suppose("A2", "E6"));
    expect(rings(right)).toEqual([]);
    expect(flatShown(fork, right, at).holes).toHaveLength(2);
    expect(rings(forked(unfold))).toEqual([]);
    expect(moveParts(fork, suppose("A2"))).toEqual([]);
  });
});
