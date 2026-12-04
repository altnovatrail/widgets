// Folded paper, in Node: the badges of layers, never under the least size and laid over every
// cell, a goal's signs kept where the paper left; and on the canvas the paper folded by a tab or a
// drag, its flap laid and staying, and its punches.

import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Move } from "../../kinds/cells/kind.ts";
import { LEAST_TEXT } from "./geometry.ts";
import { picture } from "./picture.ts";
import { advance, folding, type Turn } from "./spring.ts";
import {
  box,
  FRAME,
  laid,
  middle,
  origin,
  played,
  read,
  SCREEN,
  settle,
  tableCamera,
} from "./table.fixture.ts";
import { cameraOf, eyeOf, fitOf, PRESETS, sheetBox, type Vec3 } from "./table.ts";
import type { Item } from "./tableItems.ts";
import { type TableCell, tableList } from "./tableList.ts";
import { badgeOutline, layersText } from "./tablePaper.ts";
import { TablePlay } from "./tablePlay.ts";

describe("the badges of layers", () => {
  test("keeps a goal's signs on a cell the paper left, and lays the badges of layers over every cell", () => {
    const camera = tableCamera(2, 2, 640, 400);
    const cells: TableCell[] = [
      { hole: false, ink: 0, paper: "none", goal: "red", goalUnder: "on-red", targets: ["step"] },
      { hole: false, ink: 0, paper: "back", layers: 2 },
      { hole: false, ink: 0 },
      { hole: false, ink: 0 },
    ];
    const items = tableList(
      { rows: 2, cols: 2, cells, lines: [], on: new Set() },
      undefined,
      camera,
      1,
    );
    expect(items.filter((i) => i.kind === "stroke" && i.tone.token === "red")).toHaveLength(1);
    expect(items.filter((i) => i.kind === "stroke" && i.tone.token === "amber")).toHaveLength(1);
    const badge = items.findIndex((i) => i.kind === "fill" && i.tone.token === "badge");
    const last = items.map((i) => i.kind === "fill" && i.tone.token === "paper").lastIndexOf(true);
    expect(badge).toBeGreaterThan(last);
  });

  test("writes the count of layers in a badge never smaller than the least size, wide enough for it", () => {
    expect(layersText(3)).toBe("×3");
    const camera = tableCamera(26, 26, 640, 400);
    const cells: TableCell[] = Array.from({ length: 26 * 26 }, (_, i) => ({
      hole: false,
      ink: 0,
      ...(i === 0 ? { paper: "back" as const, layers: 12 } : {}),
    }));
    const items = tableList(
      { rows: 26, cols: 26, cells, lines: [], on: new Set() },
      undefined,
      camera,
      2,
    );
    const badge = items.find((i) => i.kind === "text" && i.text === "×12") as Extract<
      Item,
      { kind: "text" }
    >;
    expect(badge.size * Math.hypot(badge.matrix[0], badge.matrix[1])).toBeGreaterThanOrEqual(
      LEAST_TEXT * 2 - 1e-9,
    );
    // Every cell in layers, on cells smaller than a badge, seen from above, where the canvas keeps
    // the plane's rectangles square: the badges laid never overlap, and those that would are left out.
    const eye = eyeOf(26, 26, PRESETS.above);
    const above = cameraOf(eye, fitOf(eye, sheetBox(26, 26, eye.lift), 640, 400), 640, 400);
    const layered = tableList(
      {
        rows: 26,
        cols: 26,
        cells: cells.map((c) => ({ ...c, layers: 2 })),
        lines: [],
        on: new Set(),
      },
      undefined,
      above,
      2,
    ).filter(
      (i): i is Extract<Item, { kind: "fill" }> => i.kind === "fill" && i.tone.token === "badge",
    );
    expect(layered.length).toBeGreaterThan(1);
    expect(layered.length).toBeLessThan(26 * 26);
    const spans = layered.map((b) => ({
      x: [Math.min(...b.points.map((p) => p[0])), Math.max(...b.points.map((p) => p[0]))] as const,
      y: [Math.min(...b.points.map((p) => p[1])), Math.max(...b.points.map((p) => p[1]))] as const,
    }));
    for (const [n, a] of spans.entries()) {
      for (const b of spans.slice(n + 1)) {
        const apart =
          a.x[1] <= b.x[0] + 1 ||
          b.x[1] <= a.x[0] + 1 ||
          a.y[1] <= b.y[0] + 1 ||
          b.y[1] <= a.y[0] + 1;
        expect(apart).toBe(true);
      }
    }
    // On a small sheet each cell holds its own badge.
    const four = tableList(
      {
        rows: 4,
        cols: 4,
        cells: Array.from({ length: 16 }, () => ({ hole: false, ink: 0, layers: 3 })),
        lines: [],
        on: new Set(),
      },
      undefined,
      tableCamera(4, 4, 640, 400),
      1,
    );
    expect(four.filter((i) => i.kind === "fill" && i.tone.token === "badge")).toHaveLength(16);
    const small = badgeOutline(4, 4, 0, "×2", 25);
    const large = badgeOutline(4, 4, 0, "×12", 80);
    const width = (o: readonly Vec3[]) =>
      Math.max(...o.map((p) => p[0])) - Math.min(...o.map((p) => p[0]));
    expect(width(small.outline)).toBeCloseTo(0.42);
    expect(width(large.outline)).toBeGreaterThan((0.62 * 80 * 3) / 100);
    // Both lie in the cell's far right corner.
    for (const o of [small.outline, large.outline]) {
      expect(Math.max(...o.map((p) => p[0]))).toBeCloseTo(-1.5 + 0.44, 9);
      expect(Math.max(...o.map((p) => p[1]))).toBeCloseTo(1.5 + 0.44, 9);
    }
  });
});

describe("paper on the canvas", () => {
  const paper = read({ sheet: { rows: 2, cols: 4 }, operations: { paper: {} } });
  const start = cells.start(paper);
  const fold = { paper: { fold: { line: "v3", lay: "right" } } } as Move;
  const folded = played(paper, start, fold);

  test("a tab lays the narrower part over, and the flap stays laid: the paper's back on top, its layers counted, the tabs at its edge", () => {
    const play = laid(paper, "above");
    const parts = play.parts("en", origin);
    const v3 = box(parts, "v3");
    expect(play.down(middle(v3), 0)).toMatchObject({ kind: "fold", side: "b" });
    play.show(picture(paper, folded), fold, true, 0);
    expect(
      play
        .draw(FRAME, [], false)
        .items.some((i) => i.kind !== "disc" && i.tone.token === "flap-line"),
    ).toBe(true);
    const end = settle(play, FRAME);
    // Laid and over, with no press and no opening.
    let open: Turn | undefined = folding();
    let full = 0;
    while (open !== undefined) {
      open = advance(open, 1 / 60).turn;
      full += FRAME;
    }
    expect(end).toBeLessThan(full);
    const items = play.draw(end + FRAME, [], false).items;
    expect(items.filter((i) => i.kind === "fill" && i.tone.token === "paper-folded")).toHaveLength(
      2,
    );
    expect(items.filter((i) => i.kind === "text" && i.text === "×2")).toHaveLength(2);
    // Where the paper left, the table shows inside a dashed outline.
    expect(
      items.filter(
        (i) => i.kind === "stroke" && i.dash !== undefined && i.tone.token === "gridline",
      ),
    ).toHaveLength(2);
    const after = play.parts("en", origin);
    expect(after?.map((p) => p.id).filter((id) => id.startsWith("v"))).toEqual(["v1", "v2"]);
    // The tab of h1 stands a cell nearer, at the folded paper's right edge.
    const shift = box(parts, "h1").x - box(after, "h1").x;
    expect(shift).toBeCloseTo(box(parts, "A4").width, 0);
  });

  test("a drag past half lays its side over, and the flap it let go stays", () => {
    const play = laid(paper, "above");
    const parts = play.parts("en", origin);
    const from = middle(box(parts, "B1"));
    const to = middle(box(parts, "B2"));
    play.down(from, 0);
    play.move(to, 20);
    const touch = play.up(30);
    expect(touch).toMatchObject({ kind: "fold", line: { name: "v1" }, side: "a" });
    const move = { paper: { fold: { line: "v1", lay: "left" } } } as Move;
    play.show(picture(paper, played(paper, start, move)), move, true, 30);
    const end = settle(play, 30);
    expect(end).toBeLessThan(3000);
  });

  test("punched and opened, shows each punch", () => {
    const punched = played(paper, folded, { paper: { punch: { cell: "A3" } } } as Move);
    const play = new TablePlay(picture(paper, punched), "above");
    play.resize(SCREEN);
    const items = play.draw(0, [], false).items;
    expect(
      items.filter((i) => i.kind === "fill" && i.tone.token === "stage").length,
    ).toBeGreaterThan(1);
  });
});
