// The lines of a grid on the flat panel of cells: the ends of the lines and the tables on a phone
// and an iPad, every size of grid, what a state draws, and the parts with their labels.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cells/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { hit, refusesTap, tapOn, targets } from "./flatGesture.ts";
import { moveParts } from "./flatShowing.ts";

const grid = (rows: number, cols: number, table = true): Scene =>
  read({
    sheet: { rows, cols },
    view: "flat",
    operations: { lines: table ? { table } : {} },
    goal: { lines_count: { of: "rectangles" } },
  });

const key = named("figure-counting-5-key");

describe("the grid laid", () => {
  test("fits the panel on every size with its tables, each end a finger's size and its own", () => {
    for (const [width, tall] of [
      [PANEL, 380],
      [PAGE_WIDTH, 470],
    ] as const) {
      for (let rows = 1; rows <= 6; rows += 1) {
        for (let cols = 2; cols <= 6; cols += 1) {
          const scene = grid(rows, cols);
          const l = flatLayout(scene, width);
          const what = `${rows} by ${cols} at ${width}`;
          expect(l.height, what).toBeLessThanOrEqual(tall);
          const parts = flatParts(scene, stateAfter(scene), l, "en");
          expect(parts, what).toHaveLength(rows * cols + rows + cols + 2 + 2);
          for (const { id, box } of parts) {
            expect(within(box, { x: 0, y: 0, width, height: l.height }), `${what} ${id}`).toBe(
              true,
            );
          }
          for (const target of targets(scene, l)) {
            expect(target.box.width).toBeGreaterThanOrEqual(24);
            expect(hit(scene, l, middle(target.box))?.id).toBe(target.id);
          }
          const pairs = l.lines?.tables.map((table) => table.pairs.length);
          expect(pairs).toEqual([(cols * (cols + 1)) / 2, (rows * (rows + 1)) / 2]);
        }
      }
    }
  });

  test("stands within a fork's panel on the lesson's scene", () => {
    expect(flatLayout(named("figure-counting-5-fork"), PANEL).height).toBeLessThanOrEqual(340);
    expect(flatLayout(key, PANEL).height).toBeLessThanOrEqual(340);
  });

  test("lays no table where the scene asks none, and refuses no tap", () => {
    const l = flatLayout(grid(3, 3, false), PANEL);
    expect(l.lines?.tables).toEqual([]);
    expect(refusesTap(grid(3, 3, false), l)).toBe(false);
  });
});

describe("what a state draws", () => {
  const l = flatLayout(key, PANEL);
  const laid = (...lines: string[]) =>
    flatShown(
      key,
      stateAfter(key, { lines: { suppose: lines } }),
      l,
      undefined,
      {},
      1,
      undefined,
      "ru",
    ).laid.figures;
  const looks = (...lines: string[]) => laid(...lines).map((d) => d.look);

  test("tints the rectangle between four lines alone, and marks each pair in its table", () => {
    expect(looks("v0", "v3", "h0")).not.toContain("flat-between");
    const all = laid("v1", "v3", "h0", "h2");
    const between = all.find((d) => d.look === "flat-between");
    const [from, to] = [l.cells[1], l.cells[6]];
    expect(between).toMatchObject({
      x: from?.x,
      y: from?.y,
      width: 2 * l.side,
      height: (to?.y ?? 0) + l.side - (from?.y ?? 0),
    });
    const chosen = all.flatMap((d) =>
      d.el === "text" && d.look === "flat-pair-lines chosen" ? [d.text] : [],
    );
    expect(chosen).toEqual(["2–4", "1–3"]);
    expect(all.filter((d) => d.look === "flat-line chosen")).toHaveLength(4);
    expect(all.filter((d) => d.look === "flat-end chosen")).toHaveLength(4);
    expect(
      all.flatMap((d) => (d.look === "flat-pairs-name" && d.el === "text" ? [d.text] : [])),
    ).toEqual(["линии вниз", "линии поперёк"]);
  });

  test("says a line and the pair of a table, and draws a grid with no line of a broken state", () => {
    const state = stateAfter(key, { lines: { suppose: ["v0", "v4"] } });
    const parts = new Map(flatParts(key, state, l, "ru").map((p) => [p.id, p]));
    expect(parts.get("v4")).toMatchObject({ label: "линия вниз 5", look: "выбрано" });
    expect(parts.get("h0")).toMatchObject({ label: "линия поперёк 1", look: "" });
    expect(parts.get("pairs-upright")).toMatchObject({ label: "пары линий вниз", look: "1–5" });
    expect(parts.get("pairs-level")?.look).toBe("");
    const broken = flatShown(key, { marks: {} }, l).laid.figures;
    expect(broken.filter((d) => d.look.includes("chosen"))).toEqual([]);
    expect(flatParts(key, { marks: {} }, l, "en").filter((p) => p.look !== "")).toEqual([]);
  });

  test("a tap on an end plays its line, and a move acts on the ends it names", () => {
    const [first] = targets(key, l);
    expect(tapOn(first as never, null)).toEqual({ move: { lines: { line: "v0" } }, arrow: null });
    expect(moveParts(key, { lines: { line: "h1" } })).toEqual(["h1"]);
    expect(moveParts(key, { lines: { suppose: ["v0", "h2"] } })).toEqual(["v0", "h2"]);
    expect(moveParts(key, { lines: { line: "v9" } })).toEqual([]);
  });
});
