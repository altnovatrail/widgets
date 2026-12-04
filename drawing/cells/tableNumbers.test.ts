// The table of numbers, in Node: each cell's number in the ink of its paint, struck through where
// the sieve crossed it out, a mark's number aside, kept to the least size and narrowed to its cell,
// on the flap's face too; the sieve's widths; and the counter, a ring round its number, counting
// its way along the reading order.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import { LEAST_TEXT } from "./geometry.ts";
import { arrow } from "./gesture.ts";
import { picture, placeLook } from "./picture.ts";
import {
  box,
  FRAME,
  laid,
  lineNamed,
  middle,
  origin,
  played,
  read,
  SCREEN,
  settle,
  tableCamera,
} from "./table.fixture.ts";
import { sideCells } from "./table.ts";
import type { Item } from "./tableItems.ts";
import { type TableFlap, tableList } from "./tableList.ts";
import {
  aside,
  COUNT_LONGEST,
  COUNT_STEP,
  cellNumber,
  countedAt,
  written,
} from "./tableNumbers.ts";
import { pieceSpots, ringed, SLIDE, slideTime } from "./tablePieces.ts";
import { TablePlay } from "./tablePlay.ts";
import { placeLabel } from "./text.ts";

describe("numbers on the flap", () => {
  test("carries a cell's number and the folded paper's back on the flap's face, and hides them on its back", () => {
    const camera = tableCamera(4, 4, 640, 400);
    const v1 = lineNamed(4, 4, "v1");
    const cells = Array.from({ length: 16 }, () => ({ hole: false, ink: 0 }));
    const flap = (phi: number): TableFlap => ({
      line: v1,
      side: "a",
      phi,
      cells: sideCells(4, 4, new Set(), v1, "a"),
      paint: new Map(),
      back: new Set([4]),
      numbers: new Map([[0, { text: "7", token: "paper-ink" }]]),
    });
    const sheet = { rows: 4, cols: 4, cells, lines: [], on: new Set<string>() };
    const lifted = tableList(sheet, flap(Math.PI / 6), camera, 1);
    expect(lifted.filter((i) => i.kind === "text" && i.text === "7")).toHaveLength(1);
    expect(lifted.filter((i) => i.kind === "fill" && i.tone.token === "paper-folded")).toHaveLength(
      1,
    );
    const over = tableList(sheet, flap((5 * Math.PI) / 6), camera, 1);
    expect(over.filter((i) => i.kind === "text" && i.text === "7")).toHaveLength(0);
    expect(over.filter((i) => i.kind === "fill" && i.tone.token === "paper-folded")).toHaveLength(
      0,
    );
  });
});

describe("the table of numbers on the canvas", () => {
  const vector = (file: string) =>
    JSON.parse(readFileSync(new URL(`../../kinds/cells/vectors/${file}`, import.meta.url), "utf8"));
  const sums = read(vector("counter-div-56-d4-2.json").scene);
  const lemons = read(vector("sieve-div-56-d3-2.json").scene);
  const texts = (items: readonly Item[]) =>
    items.filter((i): i is Extract<Item, { kind: "text" }> => i.kind === "text");

  test("each cell holds its number, none a hole, and the sieve's widths and what it crossed out", () => {
    const holed = read({
      sheet: { rows: 2, cols: 3, numbers: { first: 10 }, holes: ["A2"] },
      operations: {},
    });
    const shown = picture(holed, cells.start(holed));
    expect(shown.places.map((p) => p.number)).toEqual([10, undefined, 12, 13, 14, 15]);
    expect(shown.places.every((p) => !p.crossed && p.width === undefined)).toBe(true);
    expect(placeLabel(shown.places[0] as never, shown, "en")).toBe("A1, number 10");
    expect(placeLabel(shown.places[0] as never, shown, "ru")).toBe("A1, число 10");

    const start = picture(lemons, cells.start(lemons));
    expect(start.places.filter((p) => p.width === "open").map((p) => p.number)).toEqual([
      2, 3, 4, 5, 6,
    ]);
    const after = picture(lemons, played(lemons, cells.start(lemons), { sieve: { by: 3 } }));
    expect(after.places[2]).toMatchObject({ number: 3, crossed: true, width: "counted" });
    expect(after.places[3]).toMatchObject({ number: 4, crossed: false });
    expect(after.places[4]).toMatchObject({ number: 5, crossed: true });
    expect(placeLook(after.places[4] as never, after.pieces)).not.toBe(
      placeLook(start.places[4] as never, start.pieces),
    );
    expect(placeLabel(after.places[2] as never, after, "en")).toBe(
      "A3, number 3, crossed out, counted out by it",
    );
    expect(placeLabel(start.places[1] as never, start, "ru")).toBe(
      "A2, число 2, решето отсчитывает по нему",
    );
    // A state whose widths are none of the scene's counts none out.
    const odd = picture(lemons, { ...cells.start(lemons), sieve: [7] });
    expect(odd.places.some((p) => p.crossed)).toBe(false);
    // The cell whose number the goal asks is outlined as the goal's.
    const found = read(vector("number-div-56-d2-2.json").scene);
    const asked = picture(found, cells.start(found));
    expect(asked.places.filter((p) => p.goal).map((p) => p.name)).toEqual(["M5"]);
    expect(placeLabel(asked.places[88] as never, asked, "en")).toBe(
      "M5, number 89, the cell asked",
    );
    expect(placeLabel(asked.places[88] as never, asked, "ru")).toBe("M5, число 89, искомая клетка");
  });

  test("a number reads in the ink of its paint, muted where crossed out, a mark's own number aside", () => {
    const marked = read({
      sheet: {
        rows: 1,
        cols: 3,
        numbers: { first: 1 },
        marks: { A1: { color: "blue", number: 7 }, A2: { number: 5 } },
      },
      operations: { sieve: { by: [2] } },
    });
    const shown = picture(marked, played(marked, cells.start(marked), { sieve: { by: 2 } }));
    expect(written(shown, 0)).toEqual({ text: "1", token: "on-blue", crossed: true });
    expect(written(shown, 1)).toEqual({ text: "2", token: "paper-ink" });
    expect(written(shown, 2)).toEqual({ text: "3", token: "paper-muted", crossed: true });
    expect(aside(shown, 0)).toEqual({ text: "7", token: "on-blue" });
    expect(aside(shown, 1)).toEqual({ text: "5", token: "paper-ink" });
    expect(aside(shown, 2)).toBeUndefined();
    const items = laid(marked, "above").draw(0, [], false).items;
    const words = texts(items).map((t) => t.text);
    expect(words).toEqual(expect.arrayContaining(["1", "2", "3", "7", "5"]));
    // The width 2 ringed, dashed while still to count.
    expect(
      items.some(
        (i) => i.kind === "stroke" && i.tone.token === "piece" && i.closed && i.dash !== undefined,
      ),
    ).toBe(true);
    const crossed = laid(marked, "above");
    crossed.show(shown, { sieve: { by: 2 } }, false, 0);
    const after = crossed.draw(10, [], false).items;
    expect(
      after.some((i) => i.kind === "stroke" && i.tone.token === "paper-muted" && !i.closed),
    ).toBe(true);
    expect(
      after.some(
        (i) => i.kind === "stroke" && i.tone.token === "piece" && i.closed && i.dash === undefined,
      ),
    ).toBe(true);
    // A number crossed out keeps its stroke on a flap as it turns: 2 stays, 4 turns over v3.
    const folds = read({
      sheet: { rows: 1, cols: 4, numbers: { first: 1 } },
      operations: { sieve: { by: [2], left: 1 }, fold: { color: "red" } },
    });
    const sieved = played(folds, cells.start(folds), { sieve: { by: 2 } });
    const turning = new TablePlay(picture(folds, sieved), "above");
    turning.resize(SCREEN);
    turning.draw(0, [], false);
    const folded = played(folds, sieved, { fold: { line: "v3" } });
    turning.show(picture(folds, folded), { fold: { line: "v3" } }, true, 0);
    const strikes = (now: number) =>
      turning
        .draw(now, [], false)
        .items.filter((i) => i.kind === "stroke" && i.tone.token === "paper-muted" && !i.closed)
        .length;
    expect(strikes(FRAME)).toBe(2);
  });

  test("a number keeps the least size, and a long one is narrowed to its cell", () => {
    const m = [0.2, 0, 0, 0.2, 50, 50] as const;
    expect(cellNumber("7", m, 45, 1)).toEqual({ matrix: m, size: 50 });
    const wide = cellNumber("10675", m, 45, 1);
    expect(wide.size).toBe(50);
    expect(wide.matrix[0] * wide.size * 0.62 * 5).toBeCloseTo(86 * 0.2, 6);
    expect(wide.matrix[3]).toBe(0.2);
    // A mark's number in the corner has a room of its own.
    const corner = cellNumber("12", m, 24, 1, 42);
    expect(corner.matrix[0] * corner.size * 0.62 * 2).toBeCloseTo(42 * 0.2, 6);
    // Every number of a table of a hundred in rows of ten, from above, no smaller than the least size.
    const hundred = read({ sheet: { rows: 10, cols: 10, numbers: { first: 1 } }, operations: {} });
    const items = laid(hundred, "above").draw(0, [], false).items;
    const numbers = texts(items).filter((t) => /^[0-9]+$/.test(t.text) && t.weight === "700");
    expect(numbers.map((t) => t.text)).toEqual(
      expect.arrayContaining(Array.from({ length: 100 }, (_, i) => String(i + 1))),
    );
    for (const t of numbers) {
      expect(t.size * Math.hypot(t.matrix[2], t.matrix[3])).toBeGreaterThanOrEqual(
        LEAST_TEXT - 1e-6,
      );
    }
  });

  test("the counter is a ring round its number, which reads through it", () => {
    const shown = picture(sums, cells.start(sums));
    expect(ringed("counter")).toBe(true);
    expect(ringed("step")).toBe(false);
    expect(pieceSpots(shown).get("counter")).toMatchObject({ size: 0.9 });
    const play = laid(sums, "above");
    const items = play.draw(0, [], false).items;
    const ring = items.find((i) => i.kind === "fill" && i.tone.token === "piece");
    // The band's outer edge and its inner one, each closed.
    expect(ring?.kind === "fill" && ring.points.length).toBe(66);
    expect(items.some((i) => i.kind === "fill" && i.tone.token === "piece-glyph")).toBe(false);
    expect(play.tapCell(0, "counter")).toEqual({});
    const chosen = play.draw(10, [], false).items;
    expect(chosen.some((i) => i.kind === "stroke" && i.tone.token === "amber")).toBe(true);
  });

  test("the counter counts its way along the reading order, out past a row's end and into the next", () => {
    const [rows, cols] = [2, 3];
    const at = (from: number, to: number, t: number) => countedAt(rows, cols, from, to, t);
    expect(at(1, 5, 0)).toEqual([0, 0.5, 0]);
    expect(at(1, 5, 1)).toEqual([1, -0.5, 0]);
    // Half a cell past the row's last, then half a cell before the next row's first; at the
    // turn, half a cell past the sheet's edge.
    expect(at(1, 5, 1.25 / 4)).toEqual([1.5, 0.5, 0]);
    expect(at(1, 5, 1.499 / 4)[0]).toBeCloseTo(1.998, 6);
    expect(at(1, 5, 1.75 / 4)).toEqual([-1.5, -0.5, 0]);
    // Back the other way, out before the row's first and in past the row above's end.
    expect(at(4, 0, 1.25 / 4)).toEqual([-1.5, -0.5, 0]);
    expect(at(4, 0, 1.75 / 4)).toEqual([1.5, 0.5, 0]);
    expect(slideTime(false, 0, 20)).toBe(SLIDE);
    expect(slideTime(true, 0, 1)).toBe(SLIDE);
    expect(slideTime(true, 0, 3)).toBe(SLIDE + 2 * COUNT_STEP);
    expect(slideTime(true, 0, 100)).toBe(COUNT_LONGEST);

    const play = laid(sums, "above");
    const after = played(sums, cells.start(sums), { counter: { to: "C3" } });
    play.show(picture(sums, after), { counter: { to: "C3" } }, true, 0);
    const ringAt = (now: number) => {
      const ring = play
        .draw(now, [], false)
        .items.find((i) => i.kind === "fill" && i.tone.token === "piece");
      return ring?.kind === "fill" ? Math.max(...ring.points.map((p) => p[0])) : Number.NaN;
    };
    // On its way it reaches past the sheet's right edge, beyond where it ends.
    let farthest = ringAt(1);
    let now = 1;
    while (play.moving && now < 5000) {
      now += FRAME;
      farthest = Math.max(farthest, ringAt(now));
    }
    expect(now).toBeLessThan(slideTime(true, 0, 8) + 3 * FRAME);
    expect(farthest).toBeGreaterThan(ringAt(now) + 1);
    // Dragged there, it slides straight from where it was let go.
    const drag = laid(sums, "above");
    const parts = drag.parts("en", origin);
    const from = middle(box(parts, "counter"));
    const to = middle(box(parts, "B1"));
    drag.down(from, 0);
    drag.move([from[0], from[1] + 20], 10);
    drag.move(to, 20);
    expect(drag.up(30)).toEqual({ kind: "drop", piece: "counter", index: 3 });
    const moved = played(sums, cells.start(sums), { counter: { to: "B1" } });
    drag.show(picture(sums, moved), { counter: { to: "B1" } }, true, 30);
    expect(settle(drag, 30) - 30).toBeLessThan(SLIDE + 2 * FRAME);
  });

  test("the arrows go on in the reading order, as the numbers do", () => {
    const shown = picture(sums, cells.start(sums));
    expect(arrow(shown, 2, "ArrowRight")).toBe(3);
    expect(arrow(shown, 3, "ArrowLeft")).toBe(2);
    expect(arrow(shown, 0, "ArrowLeft")).toBe(0);
    expect(arrow(shown, 29, "ArrowRight")).toBe(29);
    expect(arrow(shown, 2, "ArrowDown")).toBe(5);
  });
});
