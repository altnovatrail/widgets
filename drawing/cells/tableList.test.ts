// The list the canvas draws against the prototype's own canvas: table.prototype.json holds the
// calls each frame of a fold made on its canvas, which the list replayed on a stand-in for a
// context makes again; and what the list draws beyond the prototype — the look's tokens in both
// themes, the flap's light, the names of rows and columns, a shadow blurred where the engine has no
// filter, the mirror line, the turn's sign and the pieces' glyphs.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { type GridLine, gridLines } from "./geometry.ts";
import type { Side } from "./gesture.ts";
import { advance, folding, inkProgress, type Turn } from "./spring.ts";
import { lineNamed, near, proto, tableCamera, transfer } from "./table.fixture.ts";
import {
  cameraOf,
  centre,
  type Eye,
  easeFit,
  eyeOf,
  type Fit,
  fitOf,
  flapTransform,
  PRESETS,
  project,
  sheetBox,
  sideCells,
  tabSpots,
  type Vec2,
  type Vec3,
} from "./table.ts";
import { type Item, type Pen, replay, shade, wordBoxes } from "./tableItems.ts";
import {
  LIGHTING,
  labelAway,
  labelSize,
  lightingOf,
  type TableCell,
  type TableFlap,
  tableList,
  turnSign,
} from "./tableList.ts";
import { glyph } from "./tablePieces.ts";

// The side a tab lays over in the prototype: the one with fewer cells of paper, the left or top
// one on a tie.
function smallerSide(rows: number, cols: number, holes: ReadonlySet<number>, line: GridLine): Side {
  return sideCells(rows, cols, holes, line, "a").length <=
    sideCells(rows, cols, holes, line, "b").length
    ? "a"
    : "b";
}

// A stand-in for a canvas's context that keeps each fill, stroke, word and clearing with the state
// it was made in, the way the prototype's calls were kept, leaving out what is as a context starts.
function recorder(filter: boolean): Pen & { ops: Record<string, unknown>[] } {
  type State = {
    fillStyle: unknown;
    strokeStyle: unknown;
    lineWidth: number;
    lineJoin: string;
    globalAlpha: number;
    font: string;
    textAlign: string;
    textBaseline: string;
    filter: string;
    shadowBlur: number;
    shadowColor: string;
    shadowOffsetX: number;
    shadowOffsetY: number;
    dash: number[];
    transform: number[];
  };
  let s: State = {
    fillStyle: "#000000",
    strokeStyle: "#000000",
    lineWidth: 1,
    lineJoin: "miter",
    globalAlpha: 1,
    font: "10px sans-serif",
    textAlign: "start",
    textBaseline: "alphabetic",
    filter: "none",
    shadowBlur: 0,
    shadowColor: "rgba(0, 0, 0, 0)",
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    dash: [],
    transform: [1, 0, 0, 1, 0, 0],
  };
  const stack: State[] = [];
  let path: unknown[][] = [];
  const ops: Record<string, unknown>[] = [];
  const slim = (o: Record<string, unknown>) => {
    if (o.alpha === 1) delete o.alpha;
    if (o.filter === "none") delete o.filter;
    if (o.shadowBlur === 0) {
      delete o.shadowBlur;
      delete o.shadowColor;
      delete o.shadowOffset;
    }
    if (Array.isArray(o.dash) && o.dash.length === 0) delete o.dash;
    if (Array.isArray(o.transform) && o.transform.join() === "1,0,0,1,0,0") delete o.transform;
    ops.push(o);
  };
  const pen = {
    ops,
    save: () => stack.push({ ...s, dash: [...s.dash], transform: [...s.transform] }),
    restore: () => {
      s = stack.pop() ?? s;
    },
    setTransform: (...m: number[]) => {
      s.transform = m;
    },
    clearRect: (...rect: number[]) => ops.push({ op: "clear", rect }),
    beginPath: () => {
      path = [];
    },
    moveTo: (x: number, y: number) => path.push(["M", x, y]),
    lineTo: (x: number, y: number) => path.push(["L", x, y]),
    closePath: () => path.push(["Z"]),
    arc: (x: number, y: number, r: number, a: number, b: number) => path.push(["A", x, y, r, a, b]),
    setLineDash: (d: number[]) => {
      s.dash = [...d];
    },
    fill: () =>
      slim({
        op: "fill",
        style: s.fillStyle,
        alpha: s.globalAlpha,
        filter: s.filter,
        shadowBlur: s.shadowBlur,
        shadowColor: s.shadowColor,
        shadowOffset: [s.shadowOffsetX, s.shadowOffsetY],
        transform: s.transform,
        path,
      }),
    stroke: () =>
      slim({
        op: "stroke",
        style: s.strokeStyle,
        alpha: s.globalAlpha,
        width: s.lineWidth,
        join: s.lineJoin,
        dash: [...s.dash],
        transform: s.transform,
        path,
      }),
    fillText: (text: string, x: number, y: number) =>
      slim({
        op: "text",
        style: s.fillStyle,
        alpha: s.globalAlpha,
        font: s.font,
        align: s.textAlign,
        baseline: s.textBaseline,
        transform: s.transform,
        text,
        x,
        y,
      }),
  } as unknown as Pen & { ops: Record<string, unknown>[] };
  const keys: (keyof State)[] = [
    "fillStyle",
    "strokeStyle",
    "lineWidth",
    "lineJoin",
    "globalAlpha",
    "font",
    "textAlign",
    "textBaseline",
    "shadowBlur",
    "shadowColor",
    "shadowOffsetX",
    "shadowOffsetY",
    ...(filter ? (["filter"] as const) : []),
  ];
  for (const k of keys) {
    Object.defineProperty(pen, k, {
      get: () => s[k],
      set: (v) => {
        (s as Record<string, unknown>)[k] = v;
      },
      enumerable: true,
    });
  }
  return pen;
}

const CELL = /^([A-Z])([0-9]+)$/;
const index = (name: string, cols: number) => {
  const [, row, col] = CELL.exec(name) as RegExpExecArray;
  return ((row as string).charCodeAt(0) - 65) * cols + Number(col) - 1;
};

describe("what the list draws beyond the prototype", () => {
  test("signs a quarter turn by three quarters of a circle with its arrow's head where it ends", () => {
    const sign = turnSign([0, 0, 0], 1);
    const [first, last] = [sign.arc[0] as Vec3, sign.arc.at(-1) as Vec3];
    expect(first[0]).toBeCloseTo(1);
    expect(first[1]).toBeCloseTo(0);
    // Round the near side, from the right to the far side.
    expect((sign.arc[12] as Vec3)[1]).toBeCloseTo(-1);
    expect(last[0]).toBeCloseTo(0);
    expect(last[1]).toBeCloseTo(1);
    // The head's tip points on, to the right, along the way the arc goes there.
    const tip = sign.head[0] as Vec3;
    expect(tip[0]).toBeGreaterThan(0);
    expect(tip[1]).toBeCloseTo(1);
    for (const p of sign.head.slice(1)) expect(p[0]).toBeLessThan(0);
  });

  test("runs the mirror line past the sheet, dashed, and draws a glyph for every piece", () => {
    const camera = tableCamera(4, 4, 640, 400);
    const v2 = lineNamed(4, 4, "v2");
    const cells = Array.from({ length: 16 }, () => ({ hole: false, ink: 0 }));
    const items = tableList(
      { rows: 4, cols: 4, cells, lines: [], on: new Set(), mirror: v2 },
      undefined,
      camera,
      1,
    );
    const mirror = items.find((i) => i.kind === "stroke" && i.tone.token === "violet") as Extract<
      Item,
      { kind: "stroke" }
    >;
    expect(mirror).toMatchObject({ closed: false, dash: [8, 5] });
    expect(mirror.points[0]).toEqual(project(camera, [0, 2.15, 0]));
    for (const name of ["knight", "bishop", "step", "rook"]) {
      const outlines = glyph(name);
      expect(outlines.length).toBeGreaterThan(0);
      for (const outline of outlines) {
        for (const [x, y] of outline)
          expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(0.5);
      }
    }
    expect(glyph("rook")).toEqual(glyph("step"));
    expect(glyph("bishop")).toHaveLength(2);
  });
});

describe("the list the canvas draws", () => {
  // A colour no other token of the prototype's palettes has, for the calls of a hole.
  const HOLE = "#010203";

  test("draws each frame of a fold as the prototype's canvas drew it, call by call", () => {
    for (const f of proto.frames) {
      const { rows, cols } = f.scene.grid;
      const holes = new Set<number>((f.scene.holes ?? []).map((n: string) => index(n, cols)));
      const goal = new Set<number>((f.scene.goal?.paint ?? []).map((n: string) => index(n, cols)));
      const palette = proto.palette[f.theme];
      const tones: Record<string, string> = {
        ...palette,
        red: palette.paint,
        "table-shadow": "rgba(25,30,28,.18)",
        "flap-line": palette.gridline,
        hole: HOLE,
        "hole-edge": HOLE,
      };
      // A hole reads dark with a whole edge, where the prototype outlines the table there: its
      // calls are left out on both sides, and the rest of the frame is the prototype's.
      const prototypeHole = shade(palette.gridline, 0.85);
      const cut = (
        ops: readonly Record<string, unknown>[],
        hole: (op: Record<string, unknown>) => boolean,
      ) => ops.filter((op) => !hole(op));
      const width = Math.round(f.css[0] * f.dpr);
      const height = Math.round(f.css[1] * f.dpr);
      const eye: Eye = eyeOf(rows, cols, PRESETS.table);
      const lines = gridLines(rows, cols);
      const line = lineNamed(rows, cols, f.line);
      let fit: Fit | undefined;
      let mask = new Set<number>(f.scene.painted.map((n: string) => index(n, cols)));
      const inked = new Map<number, number>([...mask].map((i) => [i, -1e9]));
      let turn: Turn | undefined;
      const side = smallerSide(rows, cols, holes, line);
      const flapCells = sideCells(rows, cols, holes, line, side);
      const start = new Set(mask);
      let now = 5000;
      let last = now;
      const draws = new Map<number, (typeof f.draws)[number]>(
        f.draws.map((d: { frame: number }) => [d.frame, d]),
      );
      for (let frame = 0; frame <= Math.max(...draws.keys()); frame++) {
        if (frame > 0) {
          if (frame === 1) turn = folding();
          now += f.dts[frame - 1];
          const stepped: ReturnType<typeof advance> =
            turn === undefined
              ? { turn: undefined, pressed: false }
              : advance(turn, (now - last) / 1000);
          turn = stepped.turn;
          if (stepped.pressed) {
            const after = transfer(mask, rows, cols, line, holes);
            for (const i of after) if (!mask.has(i)) inked.set(i, now);
            mask = after;
          }
        }
        last = now;
        fit = easeFit(fit, fitOf(eye, sheetBox(rows, cols), width, height));
        const expected = draws.get(frame);
        if (expected === undefined) continue;
        const camera = cameraOf(eye, fit, width, height);
        const cells: TableCell[] = Array.from({ length: rows * cols }, (_, i) => ({
          hole: holes.has(i),
          ink: inkProgress(now - (inked.get(i) ?? now)),
          ...(mask.has(i) ? { paint: "red" } : {}),
          ...(goal.has(i) ? { goal: "violet" } : {}),
        }));
        const flap: TableFlap | undefined =
          turn === undefined
            ? undefined
            : {
                line,
                side,
                phi: turn.phi,
                cells: flapCells,
                paint: new Map([...start].map((i) => [i, "red"])),
              };
        const pen = recorder(true);
        replay(
          tableList(
            { rows, cols, cells, lines, on: new Set(f.hover ? [f.hover] : []) },
            flap,
            camera,
            f.dpr,
          ),
          pen,
          (token) => tones[token] as string,
          palette.display,
          width,
          height,
        );
        near(
          cut(pen.ops, (op) => op.style === HOLE),
          cut(expected.ops, (op) => op.op === "stroke" && op.style === prototypeHole),
          0,
          `${f.name}, frame ${frame}`,
          6e-6,
        );
      }
    }
  });

  test("draws the flap's farthest cell first", () => {
    const camera = tableCamera(4, 4, 640, 400);
    const v1 = lineNamed(4, 4, "v1");
    const cells = Array.from({ length: 16 }, () => ({ hole: false, ink: 0 }));
    const flapCells = sideCells(4, 4, new Set(), v1, "a");
    const items = tableList(
      { rows: 4, cols: 4, cells, lines: [], on: new Set() },
      { line: v1, side: "a", phi: Math.PI / 2, cells: flapCells, paint: new Map() },
      camera,
      1,
    );
    const xf = flapTransform(4, 4, v1, "a", Math.PI / 2);
    const faces = items.filter(
      (item): item is Extract<Item, { kind: "fill" }> =>
        item.kind === "fill" &&
        (item.tone.token === "paper" || item.tone.token === "paper-back") &&
        item.tone.shade !== 1,
    );
    const drawn = faces.slice(-4).map((face) =>
      flapCells.find((i) => {
        const c = project(camera, xf(centre(4, 4, i)));
        const xs = face.points.map((p: Vec2) => p[0]);
        return c[0] > Math.min(...xs) && c[0] < Math.max(...xs);
      }),
    );
    // Row A lies farthest from the eye, row D nearest.
    expect(drawn).toEqual([0, 4, 8, 12]);
  });

  test("draws the tabs tabSpots shows, and a left-out one while its line is lit", () => {
    const camera = tableCamera(26, 26, 700, 437.5);
    const cells = Array.from({ length: 26 * 26 }, () => ({ hole: false, ink: 0 }));
    const lines = gridLines(26, 26);
    const spots = tabSpots(camera, 26, 26, lines, 1);
    const shown = spots.filter((s) => s.shown);
    expect(shown.length).toBeLessThan(lines.length);
    const discs = (on: ReadonlySet<string>) =>
      tableList({ rows: 26, cols: 26, cells, lines, on }, undefined, camera, 1).filter(
        (item) => item.kind === "disc",
      );
    expect(discs(new Set()).map((d) => d.centre)).toEqual(shown.map((s) => project(camera, s.at)));
    const hidden = spots.find((s) => !s.shown) as (typeof spots)[0];
    const lit = discs(new Set([hidden.line.name]));
    expect(lit).toHaveLength(shown.length + 1);
    expect(lit.map((d) => d.centre)).toContainEqual(project(camera, hidden.at));
  });

  test("names every other row and column, larger, where a big sheet's names would be too small", () => {
    expect(labelSize(1.2, 1)).toEqual({ size: 26, every: 1 });
    expect(labelSize(0.11, 1)).toEqual({ size: 100, every: 2 });
    // Numbers of two digits, wider than a letter, keep the same gap.
    expect(labelSize(0.11, 1, 2)).toEqual({ size: 100, every: 2 });
    expect(labelSize(0.0625, 1, 2)).toEqual({ size: 176, every: 3 });
    expect(labelSize(0.0625, 1, 1)).toEqual({ size: 176, every: 3 });
    expect(labelSize(0.075, 1, 2).every).toBeGreaterThan(labelSize(0.075, 1, 1).every);
    const camera = tableCamera(26, 26, 640, 400);
    const cells = Array.from({ length: 26 * 26 }, () => ({ hole: false, ink: 0 }));
    const words = tableList(
      { rows: 26, cols: 26, cells, lines: [], on: new Set() },
      undefined,
      camera,
      1,
    ).filter((item) => item.kind === "text");
    expect(words.map((w) => w.text).slice(0, 3)).toEqual(["1", "3", "5"]);
    expect(words).toHaveLength(26);
    for (const w of words) expect(w.size).toBeGreaterThan(26);
    // Grown past the prototype's size, they stand off the edge by half of what they grew.
    expect(labelAway(26)).toBe(0.36);
    expect(labelAway(12)).toBe(0.36);
    expect(labelAway(126)).toBeCloseTo(0.86);
    const away = labelAway((words[0] as Extract<Item, { kind: "text" }>).size);
    expect(away).toBeGreaterThan(0.5);
    const [first] = words as Extract<Item, { kind: "text" }>[];
    near(first?.matrix.slice(4), project(camera, [-12.5, -13 - away, 0]), 1e-9);
  });

  test("blurs the shadow by a shadow where the engine has no filter, as much as a filter would", () => {
    const shadow: Item = {
      kind: "fill",
      points: [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      tone: { token: "table-shadow" },
      blur: 6,
    };
    const without = recorder(false);
    replay([shadow], without, () => "rgba(25, 30, 28, 0.18)", "sans-serif", 10, 10);
    // The shape lies off the canvas, opaque, and its shadow, of the shadow's colour, is laid back.
    expect(without.ops[1]).toEqual({
      op: "fill",
      style: "#000000",
      shadowBlur: 12,
      shadowColor: "rgba(25, 30, 28, 0.18)",
      shadowOffset: [-34, 0],
      path: [["M", 34, 0], ["L", 35, 0], ["L", 35, 1], ["Z"]],
    });
    // A shape reaching far left of the canvas, as a sheet framed close does, goes past its right
    // edge all the same.
    const far = recorder(false);
    replay(
      [
        {
          ...shadow,
          points: [
            [-500, 0],
            [40, 0],
            [40, 5],
          ],
        },
      ],
      far,
      () => "#000000",
      "sans-serif",
      10,
      10,
    );
    const op = far.ops[1] as { path: [string, number, number][]; shadowOffset: number[] };
    const moved = op.path.slice(0, 3).map((p) => p[1]);
    expect(Math.min(...moved)).toBeGreaterThan(10);
    expect(op.shadowOffset).toEqual([-534, 0]);
    const withFilter = recorder(true);
    replay([shadow], withFilter, () => "rgba(25, 30, 28, 0.18)", "sans-serif", 10, 10);
    expect(withFilter.ops[1]).toEqual({
      op: "fill",
      style: "rgba(25, 30, 28, 0.18)",
      filter: "blur(6px)",
      path: [["M", 0, 0], ["L", 1, 0], ["L", 1, 1], ["Z"]],
    });
  });

  test("shades a colour by each channel, and leaves any other colour as it is", () => {
    expect(shade("#fffdf7", 0.9)).toBe("rgb(230,228,222)");
    expect(shade("#102030", 20)).toBe("rgb(255,255,255)");
    expect(shade("rgba(0,0,0,.1)", 0.5)).toBe("rgba(0,0,0,.1)");
    expect(shade(" #fffdf7", 0.9)).toBe("rgb(230,228,222)");
    expect(shade("#fa0", 0.5)).toBe("rgb(128,85,0)");
  });

  test("names only tokens the look defines, in both themes", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const dark = css.slice(css.indexOf(':root[data-theme="dark"]'));
    const light = css.slice(0, css.indexOf(':root[data-theme="dark"]'));
    const camera = tableCamera(3, 3, 300, 200);
    const v1 = lineNamed(3, 3, "v1");
    // Every kind of cell, wall, sign, piece and flap the canvas draws, the cells off the flap,
    // which turns column 1.
    const kinds: Record<number, TableCell> = {
      1: { hole: false, ink: 1, paint: "red", number: { text: "7", token: "on-red" } },
      2: { hole: false, ink: 0, goal: "blue", goalUnder: "on-blue", targets: ["knight"] },
      4: {
        hole: false,
        ink: 0,
        paper: "back",
        layers: 2,
        number: { text: "3", token: "paper-ink" },
      },
      5: { hole: false, ink: 0, punched: true, goal: "violet" },
      7: { hole: false, ink: 0, paper: "none" },
    };
    const items = tableList(
      {
        rows: 3,
        cols: 3,
        cells: Array.from({ length: 9 }, (_, i) => kinds[i] ?? { hole: i === 8, ink: 0 }),
        lines: gridLines(3, 3),
        on: new Set(["h1"]),
        walls: [{ row: 0, col: 0, below: true }],
        mirror: v1,
        turn: true,
        figures: [
          { cells: [1, 2], look: "laid" },
          { cells: [4, 5], look: "hand" },
          { cells: [7, 8], look: "carried", by: [0.3, 0.2, 0] },
        ],
        pieces: [
          { name: "bishop", at: [0, 0, 0], size: 0.5, selected: true },
          { name: "step", at: [1, 0, 0], size: 0.72, selected: false },
        ],
      },
      {
        line: v1,
        side: "a",
        phi: 2,
        cells: [0, 3, 6],
        paint: new Map([[0, "red"]]),
        back: new Set([3]),
        numbers: new Map([[0, { text: "7", token: "on-red" }]]),
      },
      camera,
      1,
    );
    const tokens = new Set(
      items.flatMap((item) =>
        item.kind === "disc" ? [item.fill.token, item.stroke.token] : [item.tone.token],
      ),
    );
    expect([...tokens].sort()).toEqual([
      "amber",
      "badge",
      "badge-ink",
      "blue",
      "figure",
      "figure-edge",
      "gridline",
      "hole",
      "hole-edge",
      "muted",
      "on-blue",
      "on-red",
      "paper",
      "paper-back",
      "paper-folded",
      "paper-ink",
      "piece",
      "piece-glyph",
      "red",
      "stage",
      "surface",
      "table-shadow",
      "violet",
      "wall",
    ]);
    // The flap's face toward the eye has its own lines, and the light on it its numbers.
    for (const token of [...tokens, "flap-line", "flap-dim", "flap-under"]) {
      expect(light).toContain(`--${token}:`);
      expect(dark).toContain(`--${token}:`);
    }
  });

  // The value of a token in one theme's block of the look.
  const tokenIn = (block: string) => (name: string) =>
    new RegExp(`--${name}:\\s*([^;]+);`).exec(block)?.[1] ?? "";

  test("lights the flap by the look's tokens: the prototype's light in the dark theme, a lighter flap on a darker shade in the light one", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const at = css.indexOf(':root[data-theme="dark"]');
    const light = lightingOf(tokenIn(css.slice(0, at)));
    expect(lightingOf(tokenIn(css.slice(at)))).toEqual(LIGHTING);
    expect(light.dim).toBeGreaterThan(LIGHTING.dim);
    expect(light.under).toBeGreaterThan(LIGHTING.under);
    // Upright, the flap's face turned from the light stays lighter than the paper it shades.
    expect(light.dim - (1 - light.under)).toBeGreaterThan(0.15);
    expect(lightingOf(() => "")).toEqual(LIGHTING);
    expect(lightingOf((name) => (name === "flap-dim" ? "1.5" : "0.3"))).toEqual({
      dim: LIGHTING.dim,
      under: 0.3,
    });
  });

  test("draws a flap in flight last, opaque, over the paper it shades, lit as the theme has it", () => {
    const camera = tableCamera(4, 4, 640, 400);
    const v1 = lineNamed(4, 4, "v1");
    const cells: TableCell[] = Array.from({ length: 16 }, (_, i) =>
      i === 0 ? { hole: false, ink: 1, paint: "red" } : { hole: false, ink: 0 },
    );
    const lighting = { dim: 0.94, under: 0.24 };
    const phi = Math.PI / 3;
    const items = tableList(
      { rows: 4, cols: 4, cells, lines: gridLines(4, 4), on: new Set() },
      {
        line: v1,
        side: "a",
        phi,
        cells: sideCells(4, 4, new Set(), v1, "a"),
        paint: new Map([[0, "red"]]),
      },
      camera,
      1,
      lighting,
    );
    // The flap: four faces, the paint of A1 and four outlines, at the list's end.
    const flap = items.slice(-9);
    const faces = flap.filter(
      (item): item is Extract<Item, { kind: "fill" }> =>
        item.kind === "fill" && item.tone.token === "paper",
    );
    expect(faces).toHaveLength(4);
    for (const face of faces) {
      expect(face.alpha).toBeUndefined();
      expect(face.tone.shade).toBeGreaterThanOrEqual(lighting.dim);
    }
    expect(flap.filter((item) => item.kind === "fill" && item.tone.token === "red")).toEqual([
      expect.objectContaining({ alpha: 1 }),
    ]);
    expect(flap.filter((item) => item.kind === "stroke").map((item) => item.tone.token)).toEqual([
      "flap-line",
      "flap-line",
      "flap-line",
      "flap-line",
    ]);
    // Column 2, under the flap, shaded before it; the table's shadow first of all.
    const shaded = items
      .map((item, n) => ({ item, n }))
      .filter(
        ({ item }) =>
          item.kind === "fill" && item.tone.token === "paper" && (item.tone.shade ?? 1) < 1,
      )
      .filter(({ n }) => n < items.length - 9);
    expect(shaded).toHaveLength(4);
    for (const { item } of shaded)
      expect(item.kind === "fill" && item.tone.shade).toBeCloseTo(
        1 - lighting.under * Math.sin(phi),
        12,
      );
    expect(items[0]).toMatchObject({ kind: "fill", tone: { token: "table-shadow" } });
  });
});

test("the words painted have a box each, where their matrix lays them, and the shapes none", () => {
  const word = (text: string, matrix: readonly [number, number, number, number, number, number]) =>
    ({ kind: "text", text, matrix, size: 50, weight: "600", tone: { token: "ink" } }) as const;
  const line = {
    kind: "stroke",
    points: [[0, 0]],
    closed: false,
    tone: { token: "ink" },
    width: 1,
  } as const;
  const [level, turned, ...more] = wordBoxes([
    word("12", [0.5, 0, 0, 0.5, 100, 80]),
    line,
    word("12", [0, 1, -1, 0, 100, 80]),
  ]);
  expect(more).toEqual([]);
  expect(level?.x).toBeCloseTo(84.5);
  expect(level?.y).toBeCloseTo(70);
  expect(level?.width).toBeCloseTo(31);
  expect(level?.height).toBeCloseTo(20);
  // A word turned upright is as tall as it was wide.
  expect(turned?.width).toBeCloseTo(40);
  expect(turned?.height).toBeCloseTo(62);
});
