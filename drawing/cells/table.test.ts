// The sheet in perspective against the prototype's own numbers: table.prototype.json holds what
// the prototype's engine of folds gave, its functions run once with stand-ins for the document —
// the camera, the projections, the hits by the inverse ray, the tabs, the lines a drag chooses, the
// flap's turn, the spring's frames and the calls each drawn frame made on its canvas. The tests
// work the same out by these modules and hold them to those numbers.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { type GridLine, gridLines, LEAST_TEXT } from "./geometry.ts";
import type { Side } from "./gesture.ts";
import {
  advance,
  dragFlap,
  type Flap,
  folding,
  inkProgress,
  release,
  SPRING,
  step,
  type Turn,
} from "./spring.ts";
import {
  type Camera,
  cameraOf,
  cellArea,
  cellAt,
  centre,
  chooseLine,
  dragStarted,
  type Eye,
  easeFit,
  eyeOf,
  type Fit,
  fitOf,
  flapTransform,
  framing,
  inset,
  MOVE,
  mirrorCell,
  ORBIT,
  orbit,
  PRESETS,
  type Preset,
  presetAt,
  project,
  rayPaper,
  sheetBox,
  sideCells,
  TAB,
  tabAt,
  tabPoint,
  tabSpots,
  tabsShown,
  turned,
  type Vec2,
  type Vec3,
} from "./table.ts";
import {
  badgeOutline,
  CUT,
  FIGURE_INSET,
  figureLoops,
  glyph,
  type Item,
  joined,
  LIGHTING,
  labelAway,
  labelSize,
  layersText,
  lightingOf,
  MARK_DISC,
  NODE_MARK,
  nodePoint,
  type Pen,
  replay,
  SIDE_MARK,
  shade,
  sideLine,
  slitEdges,
  slitOutline,
  type TableCell,
  type TableFlap,
  type TableSheet,
  tableList,
  turnSign,
  WALL,
  wallOutline,
} from "./tableList.ts";

const proto = JSON.parse(readFileSync(new URL("./table.prototype.json", import.meta.url), "utf8"));

// Each number of the two within a part of its size, a billionth by default, or within floor where
// it is small; at the first that differs, where. The calls of the prototype's frames were kept to
// five places.
function near(actual: unknown, expected: unknown, tolerance = 1e-9, at = "$", floor = 1e-6): void {
  if (typeof expected === "number") {
    expect(typeof actual, at).toBe("number");
    const bound = Math.max(floor, tolerance * Math.abs(expected));
    if (Math.abs((actual as number) - expected) > bound) {
      throw new Error(`${at}: ${actual} is not ${expected}`);
    }
    return;
  }
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), at).toBe(true);
    expect((actual as unknown[]).length, `${at}.length`).toBe(expected.length);
    expected.forEach((e, i) => {
      near((actual as unknown[])[i], e, tolerance, `${at}[${i}]`, floor);
    });
    return;
  }
  if (expected !== null && typeof expected === "object") {
    expect(Object.keys(actual as object).sort(), at).toEqual(Object.keys(expected).sort());
    for (const [k, v] of Object.entries(expected)) {
      near((actual as Record<string, unknown>)[k], v, tolerance, `${at}.${k}`, floor);
    }
    return;
  }
  expect(actual, at).toEqual(expected);
}

const lineNamed = (rows: number, cols: number, name: string): GridLine =>
  gridLines(rows, cols).find((l) => l.name === name) as GridLine;

function tableCamera(rows: number, cols: number, width: number, height: number): Camera {
  const eye = eyeOf(rows, cols, PRESETS.table);
  return cameraOf(eye, fitOf(eye, sheetBox(rows, cols), width, height), width, height);
}

describe("the eye on the table", () => {
  test("stands, fits and projects as the prototype's", () => {
    for (const c of proto.camera) {
      const eye = eyeOf(c.rows, c.cols, PRESETS.table);
      const { lift, ...axes } = eye;
      expect(lift).toBe(0.45);
      near(axes, c.eye, 1e-12);
      const fit = fitOf(eye, sheetBox(c.rows, c.cols), c.width, c.height);
      near(fit, c.fit);
      const camera = cameraOf(eye, fit, c.width, c.height);
      near({ f: camera.f, ox: camera.ox, oy: camera.oy }, c.camera);
      for (const p of c.points) near(project(camera, p.p), p.at);
      const lines = gridLines(c.rows, c.cols);
      near(
        lines.map((l) => ({ line: l.name, at: project(camera, tabPoint(c.rows, c.cols, l)) })),
        c.tabs,
      );
      for (const r of c.rays) {
        const hit = rayPaper(camera, r.at);
        if (r.hit === null) expect(hit).toBeUndefined();
        else near(hit, r.hit);
      }
    }
  });

  test("glides to a new fit after a resize as the prototype's does, frame by frame", () => {
    const { rows, cols, from, to, first, frames } = proto.fitEase;
    const eye = eyeOf(rows, cols, PRESETS.table);
    let fit = easeFit(undefined, fitOf(eye, sheetBox(rows, cols), from[0], from[1]));
    near(fit, first);
    for (const frame of frames) {
      fit = easeFit(fit, fitOf(eye, sheetBox(rows, cols), to[0], to[1]));
      const camera = cameraOf(eye, fit, to[0], to[1]);
      near({ ...fit, ox: camera.ox, oy: camera.oy }, frame);
    }
  });

  test("hits the cells at the edges of a sheet of 26 by 26 by the inverse ray as the prototype's does", () => {
    const { rows, cols, css, edge, grid } = proto.hits;
    const camera = tableCamera(rows, cols, css[0], css[1]);
    for (const [x, y, cell] of edge) {
      expect(cellAt(rows, cols, rayPaper(camera, [x, y])) ?? -1, `${x}, ${y}`).toBe(cell);
    }
    const cells: number[] = [];
    for (let y = grid.from; y < css[1]; y += grid.step) {
      for (let x = grid.from; x < css[0]; x += grid.step) {
        cells.push(cellAt(rows, cols, rayPaper(camera, [x, y])) ?? -1);
      }
    }
    expect(cells).toEqual(grid.cells);
  });

  test("takes a tab within its reach, as the prototype's does", () => {
    const { rows, cols, css, dpr, probes } = proto.tabs;
    const camera = tableCamera(rows, cols, css[0] * dpr, css[1] * dpr);
    const lines = gridLines(rows, cols);
    for (const [x, y, name] of probes) {
      expect(tabAt(camera, rows, cols, lines, [x, y], dpr)?.name ?? null).toBe(name);
    }
  });
});

describe("the eye from above", () => {
  const rows = 4;
  const cols = 4;
  const camera = (() => {
    const eye = eyeOf(rows, cols, PRESETS.above);
    return cameraOf(eye, fitOf(eye, sheetBox(rows, cols), 640, 400), 640, 400);
  })();

  test("looks straight down, the far edge up the canvas and the columns left to right", () => {
    near(camera.forward, [0, 0, -1]);
    near(camera.right, [1, 0, 0]);
    near(camera.up, [0, 1, 0]);
  });

  test("lays the sheet's corners square about its centre, in the perspective of the eye's height", () => {
    const d = Math.max(rows, cols) * PRESETS.above.reach + PRESETS.above.base + 0.2;
    for (const [x, y] of [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ] as const) {
      near(project(camera, [x, y, 0]), [
        camera.ox + (camera.f * x) / d,
        camera.oy - (camera.f * y) / d,
      ]);
    }
    // A flap's edge lifted toward the eye is drawn farther out than where it lay.
    const lifted = project(camera, [-2, 0, 1]);
    expect(lifted[0]).toBeLessThan(project(camera, [-2, 0, 0])[0]);
  });

  // The farthest a corner of a fold's flap reaches past the canvas, in its pixels, a fold of the
  // sheet's smaller part along every line, turned through every step of its half turn.
  const past = (rows: number, cols: number, preset: Preset, width = 800, height = 500) => {
    const eye = eyeOf(rows, cols, preset);
    const camera = cameraOf(eye, framing(eye, rows, cols, [], width, height), width, height);
    let most = Number.NEGATIVE_INFINITY;
    for (const line of gridLines(rows, cols)) {
      const length = line.vertical ? cols : rows;
      const side = line.k <= length / 2 ? "a" : "b";
      const [low, high] = side === "a" ? [0, line.k] : [line.k, length];
      const corners: Vec3[] = line.vertical
        ? [low, high].flatMap((c): Vec3[] => [
            [c - cols / 2, -rows / 2, 0],
            [c - cols / 2, rows / 2, 0],
          ])
        : [low, high].flatMap((r): Vec3[] => [
            [-cols / 2, rows / 2 - r, 0],
            [cols / 2, rows / 2 - r, 0],
          ]);
      for (let step = 1; step < 60; step++) {
        const xf = flapTransform(rows, cols, line, side, (step / 60) * Math.PI);
        for (const corner of corners) {
          const [x, y] = project(camera, xf(corner));
          most = Math.max(most, -x, x - width, -y, y - height);
        }
      }
    }
    return most;
  };

  test("keeps room for the lift of a fold of the sheet's smaller part on every sheet up to 26 by 26, and no more", () => {
    for (let n = 2; n <= 26; n++) {
      for (const rows of [n, Math.max(2, Math.round(n / 2))]) {
        expect(past(rows, n, PRESETS.above)).toBeLessThanOrEqual(0);
      }
    }
    // A twentieth less, and a flap leaves the canvas on the largest sheet.
    expect(past(26, 26, { ...PRESETS.above, lift: PRESETS.above.lift - 0.05 })).toBeGreaterThan(0);
  });

  test("lays a large sheet's cells larger than the room of the table's lift would", () => {
    const cell = (preset: Preset) => {
      const eye = eyeOf(26, 26, preset);
      const camera = cameraOf(eye, framing(eye, 26, 26, [], 390, 244), 390, 244);
      const [a, b] = inset(26, 26, 0, 0).map((p) => project(camera, p)) as [Vec2, Vec2];
      return b[0] - a[0];
    };
    expect(cell(PRESETS.above) / cell({ ...PRESETS.above, lift: PRESETS.table.lift })).toBeCloseTo(
      1.1,
      1,
    );
  });
});

describe("the inverse ray in both places", () => {
  for (const [name, preset] of Object.entries(PRESETS)) {
    test(`hits each edge cell of a sheet of 26 by 26 at its corners, and nothing past the edge, ${name}`, () => {
      const n = 26;
      const eye = eyeOf(n, n, preset);
      const camera = cameraOf(eye, fitOf(eye, sheetBox(n, n), 640, 400), 640, 400);
      for (let i = 0; i < n * n; i++) {
        const row = Math.floor(i / n);
        const col = i % n;
        if (row !== 0 && row !== n - 1 && col !== 0 && col !== n - 1) continue;
        const [x, y] = centre(n, n, i);
        for (const [dx, dy] of [
          [-0.45, -0.45],
          [0.45, -0.45],
          [0.45, 0.45],
          [-0.45, 0.45],
        ] as const) {
          const at = project(camera, [x + dx, y + dy, 0]);
          expect(cellAt(n, n, rayPaper(camera, at))).toBe(i);
        }
        const out: Vec3[] = [];
        if (col === 0) out.push([x - 0.55, y, 0]);
        if (col === n - 1) out.push([x + 0.55, y, 0]);
        if (row === 0) out.push([x, y + 0.55, 0]);
        if (row === n - 1) out.push([x, y - 0.55, 0]);
        for (const p of out)
          expect(cellAt(n, n, rayPaper(camera, project(camera, p)))).toBeUndefined();
      }
    });
  }

  test("finds nothing where the ray goes up", () => {
    expect(rayPaper(tableCamera(4, 4, 640, 400), [320, -1e5])).toBeUndefined();
    expect(cellAt(4, 4, undefined)).toBeUndefined();
  });
});

describe("the eye's move between its places", () => {
  test("starts at one place, ends at the other, eased, half way at half the time", () => {
    const { table, above } = PRESETS;
    expect(presetAt(table, above, 0)).toEqual(table);
    expect(presetAt(table, above, -5)).toEqual(table);
    expect(presetAt(table, above, MOVE)).toBe(above);
    expect(presetAt(table, above, 2 * MOVE)).toBe(above);
    const half = presetAt(table, above, MOVE / 2);
    near(half.elevation, (table.elevation + above.elevation) / 2);
    near(half.azimuth, (table.azimuth + above.azimuth) / 2);
    const early = presetAt(table, above, MOVE / 10);
    expect(early.elevation - table.elevation).toBeLessThan(
      ((above.elevation - table.elevation) / 10) * 0.5,
    );
    const late = presetAt(table, above, (MOVE * 9) / 10);
    expect(above.elevation - late.elevation).toBeLessThan(
      ((above.elevation - table.elevation) / 10) * 0.5,
    );
    let last = table.elevation;
    for (let t = 0; t <= MOVE; t += 25) {
      const now = presetAt(table, above, t).elevation;
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
  });

  test("turns the short way round", () => {
    const from: Preset = { azimuth: 3, elevation: 1, reach: 1.7, base: 5, lift: 0.45 };
    const to: Preset = { azimuth: -3, elevation: 1, reach: 1.7, base: 5, lift: 0.45 };
    near(presetAt(from, to, MOVE / 2).azimuth, Math.PI);
    near(presetAt(to, from, MOVE / 2).azimuth, -Math.PI);
  });

  test("keeps the projection and the inverse ray true at every moment of the move", () => {
    for (let t = 0; t <= MOVE; t += MOVE / 20) {
      const preset = presetAt(PRESETS.table, PRESETS.above, t);
      const eye = eyeOf(5, 3, preset);
      const camera = cameraOf(eye, fitOf(eye, sheetBox(5, 3), 480, 300), 480, 300);
      for (const p of [
        [-1.5, -2.5, 0],
        [1.4, 2.4, 0],
        [0.2, -0.3, 0],
      ] as const) {
        const at = project(camera, p);
        expect(Number.isFinite(at[0]) && Number.isFinite(at[1])).toBe(true);
        near(rayPaper(camera, at), p, 1e-9);
      }
    }
  });
});

describe("the eye turned off its places", () => {
  test("by a drag, as the prototype's: against the drag across, up as it goes down", () => {
    const { table } = PRESETS;
    const dragged = orbit(table, 50, 20);
    near(dragged.azimuth, table.azimuth - 50 * 0.008);
    near(dragged.elevation, table.elevation + 20 * 0.006);
    expect(ORBIT).toEqual({ azimuth: 0.008, elevation: 0.006, low: 0.35, high: 1.45 });
  });

  test("keeps its elevation within the drag's limits, never pushing an eye beyond one further out", () => {
    const { table, above } = PRESETS;
    expect(orbit(table, 0, 1e4).elevation).toBe(ORBIT.high);
    expect(orbit(table, 0, -1e4).elevation).toBe(ORBIT.low);
    expect(orbit(above, 0, 100).elevation).toBe(above.elevation);
    near(orbit(above, 0, -10).elevation, above.elevation - 0.06);
    const low = turned(0, 0.3);
    expect(orbit(low, 0, -100).elevation).toBe(0.3);
    near(orbit(low, 0, 10).elevation, 0.36);
  });

  test("takes the azimuth round the circle", () => {
    for (const dx of [-1e3, -400, 400, 1e3]) {
      const { azimuth } = orbit(PRESETS.table, dx, 0);
      expect(azimuth).toBeGreaterThan(-Math.PI);
      expect(azimuth).toBeLessThanOrEqual(Math.PI);
      near(Math.cos(azimuth), Math.cos(PRESETS.table.azimuth - dx * ORBIT.azimuth));
      near(Math.sin(azimuth), Math.sin(PRESETS.table.azimuth - dx * ORBIT.azimuth));
    }
  });

  test("frames as the table low down, as the place above at its height, and between them on the way", () => {
    const { table, above } = PRESETS;
    near(turned(table.azimuth, table.elevation).lift, table.lift);
    near(turned(1, 0.4).lift, table.lift);
    expect(turned(above.azimuth, above.elevation)).toEqual(above);
    const half = turned(2, (table.elevation + above.elevation) / 2);
    near(half.lift, (table.lift + above.lift) / 2);
    near(half.azimuth, 2);
  });

  test("keeps the projection and the inverse ray true from every side", () => {
    for (let az = -Math.PI; az < Math.PI; az += Math.PI / 6) {
      for (const el of [ORBIT.low, 0.9, ORBIT.high]) {
        const eye = eyeOf(5, 3, turned(az, el));
        const camera = cameraOf(eye, fitOf(eye, sheetBox(5, 3), 480, 300), 480, 300);
        for (const p of [
          [-1.5, -2.5, 0],
          [1.4, 2.4, 0],
        ] as const) {
          near(rayPaper(camera, project(camera, p)), p, 1e-9);
        }
      }
    }
  });
});

describe("the framing", () => {
  const eye = eyeOf(6, 6, PRESETS.table);
  const whole = fitOf(eye, sheetBox(6, 6), 640, 400);

  test("is the whole view with no parts, or parts as wide as the sheet", () => {
    expect(framing(eye, 6, 6, [], 640, 400)).toEqual(whole);
    expect(framing(eye, 6, 6, [cellArea(6, 6, 0), cellArea(6, 6, 35)], 640, 400)).toEqual(whole);
  });

  test("comes closer to a part, at least three cells each way, centred on it", () => {
    const one = framing(eye, 6, 6, [cellArea(6, 6, 14)], 640, 400);
    expect(one.f).toBeGreaterThan(whole.f);
    const camera = cameraOf(eye, one, 640, 400);
    const [x, y] = project(camera, centre(6, 6, 14));
    expect(Math.abs(x - 320)).toBeLessThan(40);
    expect(Math.abs(y - 200)).toBeLessThan(40);
    const two = framing(eye, 6, 6, [cellArea(6, 6, 14), cellArea(6, 6, 15)], 640, 400);
    expect(two.f).toBeCloseTo(fitOf(eye, { x: [-1.5, 1.5], y: [-1, 2], z: [0, 0] }, 640, 400).f, 9);
  });
});

describe("the drag and the flap", () => {
  test("chooses the line and the side as the prototype's does", () => {
    for (const { rows, cols, cases } of proto.choose) {
      const lines = gridLines(rows, cols);
      for (const c of cases) {
        const chosen = chooseLine(rows, cols, lines, c.from, c.to);
        near(
          chosen === undefined
            ? null
            : { line: chosen.line.name, side: chosen.side, progress: chosen.progress },
          c.chosen,
        );
      }
    }
  });

  test("turns the flap about its line as the prototype's does", () => {
    const { rows, cols, cases } = proto.flap;
    for (const c of cases) {
      const xf = flapTransform(rows, cols, lineNamed(rows, cols, c.line), c.side, c.phi);
      near(
        c.points.map((p: Vec3) => xf(p)),
        c.turned,
      );
    }
  });

  test("lifts a flap once the drag has gone far enough", () => {
    expect(dragStarted([0, 0, 0], [0.21, -0.1, 0])).toBe(false);
    expect(dragStarted([0, 0, 0], [0.1, -0.22, 0])).toBe(true);
  });

  test("follows the drag, keeps to its line once turned, lays flat where no line is chosen", () => {
    const v1 = lineNamed(4, 4, "v1");
    const v2 = lineNamed(4, 4, "v2");
    let { flap, moved } = dragFlap(undefined, { line: v1, side: "a", progress: 0.25 }, 0.1);
    expect(moved).toBe(true);
    expect(flap).toMatchObject({ line: v1, side: "a", turn: { phase: "drag" } });
    near(flap?.turn.phi, Math.PI / 4);
    near(flap?.turn.om, Math.PI / 4 / 0.1);
    // A short time is taken as 8 ms.
    ({ flap } = dragFlap(flap, { line: v1, side: "a", progress: 0.5 }, 0.001));
    near(flap?.turn.om, Math.PI / 4 / 0.008);
    // Past 0.6 of a radian, another line does not take the flap.
    ({ flap, moved } = dragFlap(flap, { line: v2, side: "a", progress: 0.3 }, 0.02));
    expect(moved).toBe(false);
    expect(flap?.line).toBe(v1);
    // Past 1, the flap lies on the other side and goes no further.
    ({ flap } = dragFlap(flap, { line: v1, side: "a", progress: 1.7 }, 0.02));
    near(flap?.turn.phi, Math.PI);
    ({ flap, moved } = dragFlap(flap, undefined, 0.02));
    expect(moved).toBe(false);
    // Laid flat, it lies still: a release does not fling it up again.
    expect(flap?.turn).toMatchObject({ phi: 0, om: 0 });
    // Turned less than 0.6, another line takes it, from flat and still.
    ({ flap } = dragFlap(flap, { line: v2, side: "b", progress: 0.1 }, 0.008));
    expect(flap).toMatchObject({ line: v2, side: "b", turn: { om: 0 } });
    near(flap?.turn.phi, Math.PI * 0.1);
    ({ flap } = dragFlap(flap, { line: v2, side: "b", progress: 0.2 }, 0.1));
    near(flap?.turn.om, (Math.PI * 0.1) / 0.1);
    // A flap that is no longer dragged is left alone.
    const falling: Flap = { line: v1, side: "a", turn: folding() };
    expect(dragFlap(falling, { line: v1, side: "a", progress: 0.3 }, 0.02)).toEqual({
      flap: falling,
      moved: false,
    });
    expect(dragFlap(falling, undefined, 0.02)).toEqual({ flap: falling, moved: false });
    expect(dragFlap(undefined, undefined, 0.02)).toEqual({ flap: undefined, moved: false });
  });

  test("names the cells on a side and the cell each lands on", () => {
    const h1 = lineNamed(3, 3, "h1");
    expect(sideCells(3, 3, new Set([1]), h1, "a")).toEqual([0, 2]);
    expect(sideCells(3, 3, new Set(), h1, "b")).toEqual([3, 4, 5, 6, 7, 8]);
    expect(mirrorCell(3, 3, h1, 0)).toBe(3);
    expect(mirrorCell(3, 3, h1, 6)).toBeUndefined();
    expect(mirrorCell(3, 3, lineNamed(3, 3, "v2"), 0)).toBeUndefined();
    expect(mirrorCell(3, 3, lineNamed(3, 3, "v2"), 2)).toBe(1);
  });
});

// The fold's paint passed over a line, as the prototype's mask: each painted cell paints the cell
// it lands on, where neither is a hole.
function transfer(
  mask: ReadonlySet<number>,
  rows: number,
  cols: number,
  line: GridLine,
  holes: ReadonlySet<number>,
): Set<number> {
  const after = new Set(mask);
  for (const i of mask) {
    const to = mirrorCell(rows, cols, line, i);
    if (to !== undefined && !holes.has(i) && !holes.has(to)) after.add(to);
  }
  return after;
}

const bits = (mask: ReadonlySet<number>) => [...mask].reduce((m, i) => (m | (1 << i)) >>> 0, 0);

// The side a tab lays over in the prototype: the one with fewer cells of paper, the left or top
// one on a tie.
function smallerSide(rows: number, cols: number, holes: ReadonlySet<number>, line: GridLine): Side {
  return sideCells(rows, cols, holes, line, "a").length <=
    sideCells(rows, cols, holes, line, "b").length
    ? "a"
    : "b";
}

describe("the spring", () => {
  test("lays a flap that stays, as folded paper does, and is over once laid: no press and no opening", () => {
    let stays: Turn | undefined = folding(true);
    let opens: Turn | undefined = folding();
    for (let frame = 0; frame < 600 && stays !== undefined; frame++) {
      const laid = advance(stays, 1 / 60);
      const turned = advance(opens as Turn, 1 / 60);
      expect(laid.pressed).toBe(turned.pressed);
      if (laid.pressed) {
        expect(laid.turn).toBeUndefined();
        expect(turned.turn?.phase).toBe("press");
      } else expect(laid.turn?.phi).toBe(turned.turn?.phi);
      stays = laid.turn;
      opens = turned.turn;
    }
    expect(stays).toBeUndefined();
    expect(folding(false)).not.toHaveProperty("stays");
  });

  test("plays each fold frame by frame as the prototype's: the turn, the press, the paint and the end", () => {
    for (const s of proto.spring) {
      const line = lineNamed(4, 4, s.line);
      // A fold by a tab starts flat and still; a drag let go, at the angle and the speed it had.
      let turn: Turn | undefined =
        s.drag === undefined
          ? folding()
          : release({
              phi: s.drag.phi,
              om: s.drag.om,
              target: Math.PI,
              phase: "drag",
              hold: 0,
              folded: false,
            });
      near(
        { phi: turn.phi, om: turn.om, phase: turn.phase, target: turn.target },
        {
          phi: s.start.phi,
          om: s.start.om,
          phase: s.start.phase,
          target: s.start.target,
        },
      );
      let mask = new Set([0]);
      let now = 5000;
      let last = now;
      s.frames.forEach((expected: unknown[], i: number) => {
        now += s.dts[i];
        const stepped: ReturnType<typeof advance> =
          turn === undefined
            ? { turn: undefined, pressed: false }
            : advance(turn, (now - last) / 1000);
        last = now;
        turn = stepped.turn;
        if (stepped.pressed) mask = transfer(mask, 4, 4, line, new Set());
        const got =
          turn === undefined
            ? [null, null, "end", 0, bits(mask)]
            : [turn.phi, turn.om, turn.phase, turn.hold, bits(mask)];
        near(got, expected, 1e-9, `${s.name}, frame ${i + 1}`);
      });
    }
  });

  test("leaves a dragged flap to the drag, and lets go of it fast no faster than the release allows", () => {
    const dragged: Turn = { phi: 1, om: 3, target: Math.PI, phase: "drag", hold: 0, folded: false };
    expect(step(dragged, 0.01)).toEqual({ turn: dragged, pressed: false });
    expect(release({ ...dragged, phi: 2, om: -40 })).toMatchObject({
      om: -SPRING.release,
      phase: "fold",
    });
    expect(release({ ...dragged, om: 40 })).toMatchObject({
      om: SPRING.release,
      phase: "cancel",
      target: 0,
    });
  });

  test("brings paint on in 450 ms", () => {
    expect(inkProgress(-1)).toBe(0);
    expect(inkProgress(225)).toBe(0.5);
    expect(inkProgress(1e9)).toBe(1);
  });
});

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

describe("what the canvas draws beyond the prototype", () => {
  test("keeps the tabs at folded paper's edge, as the sheet's own without one", () => {
    const v1 = lineNamed(4, 4, "v1");
    const h1 = lineNamed(4, 4, "h1");
    expect(tabPoint(4, 4, v1, { top: 0, right: 4 })).toEqual(tabPoint(4, 4, v1));
    expect(tabPoint(4, 4, v1, { top: 2, right: 4 })[1]).toBeCloseTo(0.45);
    expect(tabPoint(4, 4, h1, { top: 0, right: 1 })[0]).toBeCloseTo(-0.55);
    const camera = tableCamera(4, 4, 640, 400);
    const at = project(camera, tabPoint(4, 4, v1, { top: 2, right: 4 }));
    expect(tabAt(camera, 4, 4, [v1], at, 1, { top: 2, right: 4 })).toBe(v1);
    expect(tabAt(camera, 4, 4, [v1], at, 1)).toBeUndefined();
    // Over the sheet's cells a tab takes its disc alone; beyond the sheet, a little more.
    const off = (p: Vec2): Vec2 => [p[0] + 13, p[1]];
    expect(tabAt(camera, 4, 4, [v1], off(at), 1, { top: 2, right: 4 })).toBeUndefined();
    const beyond = project(camera, tabPoint(4, 4, v1));
    expect(tabAt(camera, 4, 4, [v1], off(beyond), 1)).toBe(v1);
  });
});

describe("the tabs of a large sheet", () => {
  // The camera that frames a whole sheet from a place on a canvas of a width, the widget's 16 to 10.
  const placed = (side: number, view: "table" | "above", width: number, dpr = 1): Camera => {
    const eye = eyeOf(side, side, PRESETS[view]);
    const [w, h] = [width * dpr, (width / 1.6) * dpr];
    return cameraOf(eye, framing(eye, side, side, [], w, h), w, h);
  };
  const shownOf = (centres: readonly Vec2[], need: number) =>
    tabsShown(centres, need)
      .map((shown, i) => (shown ? i : -1))
      .filter((i) => i >= 0);
  const row = (n: number, gap: number): Vec2[] => Array.from({ length: n }, (_, i) => [i * gap, 0]);

  test("draws every tab where the discs keep apart, else every so many out from the middle line", () => {
    expect(shownOf(row(5, 30), 24)).toEqual([0, 1, 2, 3, 4]);
    expect(shownOf(row(5, 24), 24)).toEqual([0, 1, 2, 3, 4]);
    // An odd count counts from its middle line, an even one from the first of the two middle ones.
    expect(shownOf(row(5, 13), 24)).toEqual([0, 2, 4]);
    expect(shownOf(row(4, 13), 24)).toEqual([1, 3]);
    expect(shownOf(row(25, 6.8), 24)).toEqual([0, 4, 8, 12, 16, 20, 24]);
    // The closest neighbours set the step where the perspective lays them unevenly.
    expect(
      shownOf(
        [
          [0, 0],
          [30, 0],
          [42, 0],
          [70, 0],
          [100, 0],
        ],
        24,
      ),
    ).toEqual([0, 2, 4]);
    expect(shownOf([[0, 0]], 24)).toEqual([0]);
    expect(shownOf([], 24)).toEqual([]);
    expect(shownOf(row(3, 0), 24)).toEqual([1]);
  });

  test("keeps the drawn discs apart, and every disc off the paper's edge, on every sheet up to 26 by 26 from both places", () => {
    for (const side of [4, 6, 9, 12, 14, 16, 20, 26]) {
      for (const view of ["table", "above"] as const) {
        for (const [width, dpr] of [
          [390, 2],
          [700, 1],
        ] as const) {
          const at = `${side} × ${side}, ${view}, ${width} px`;
          const camera = placed(side, view, width, dpr);
          const spots = tabSpots(camera, side, side, gridLines(side, side), dpr);
          expect(
            spots.map((s) => s.line.name),
            at,
          ).toEqual(gridLines(side, side).map((l) => l.name));
          const h = side / 2;
          for (const vertical of [true, false]) {
            const edge = spots.filter((s) => s.line.vertical === vertical);
            // The edge the tabs stand beyond, on the canvas: the far one or the right one.
            const ends: readonly Vec3[] = vertical
              ? [
                  [-h, h, 0],
                  [h, h, 0],
                ]
              : [
                  [h, -h, 0],
                  [h, h, 0],
                ];
            const [a, b] = ends.map((p) => project(camera, p)) as [Vec2, Vec2];
            for (const spot of edge) {
              const t = project(camera, spot.at);
              const d =
                Math.abs((b[0] - a[0]) * (t[1] - a[1]) - (b[1] - a[1]) * (t[0] - a[0])) /
                Math.hypot(b[0] - a[0], b[1] - a[1]);
              expect(d, `${at}, ${spot.line.name} from the edge`).toBeGreaterThanOrEqual(
                (TAB.radius + TAB.gap) * dpr - 1e-3,
              );
            }
            const drawn = edge.filter((s) => s.shown).map((s) => project(camera, s.at));
            for (let i = 1; i < drawn.length; i++) {
              const [p, q] = [drawn[i - 1] as Vec2, drawn[i] as Vec2];
              expect(Math.hypot(q[0] - p[0], q[1] - p[1]), at).toBeGreaterThanOrEqual(
                (2 * TAB.radius + TAB.gap) * dpr - 1e-6,
              );
            }
            const middle = `${vertical ? "v" : "h"}${Math.floor(side / 2)}`;
            expect(edge.find((s) => s.line.name === middle)?.shown, at).toBe(true);
          }
        }
      }
    }
  });

  test("thins the tabs of folded paper the same at its own edge, off it by the gap", () => {
    const camera = placed(26, "above", 390, 2);
    const edge = { top: 0, right: 13 };
    const lines = gridLines(26, 13);
    const spots = tabSpots(camera, 26, 26, lines, 2, edge);
    const across = spots.filter((s) => !s.line.vertical);
    expect(across.filter((s) => s.shown).length).toBeLessThan(across.length);
    const edgeX = project(camera, [0, 0, 0])[0];
    for (const spot of across) {
      expect(project(camera, spot.at)[0] - edgeX).toBeGreaterThanOrEqual(
        (TAB.radius + TAB.gap) * 2 - 1e-3,
      );
    }
    expect(spots.filter((s) => s.line.vertical && s.shown).map((s) => s.line.k)).toContain(6);
  });

  test("leaves a small sheet's tabs as the prototype's, every one where it lays it", () => {
    const camera = tableCamera(4, 4, 640, 400);
    for (const spot of tabSpots(camera, 4, 4, gridLines(4, 4), 1)) {
      expect(spot.shown).toBe(true);
      expect(spot.at).toEqual(tabPoint(4, 4, spot.line));
    }
  });

  test("thins the tabs of a sheet of 26 by 26 to every other line or fewer, from both places", () => {
    for (const view of ["table", "above"] as const) {
      const spots = tabSpots(placed(26, view, 700), 26, 26, gridLines(26, 26), 1);
      const shown = spots.filter((s) => s.shown && s.line.vertical).map((s) => s.line.k);
      expect(shown.length, view).toBeLessThanOrEqual(13);
      expect(shown, view).toContain(13);
    }
    const above = tabSpots(placed(26, "above", 700), 26, 26, gridLines(26, 26), 1);
    expect(above.filter((s) => s.shown && !s.line.vertical).map((s) => s.line.k)).toEqual(
      Array.from({ length: 13 }, (_, i) => 2 * i + 1),
    );
  });

  test("takes a drawn tab alone, the nearest, and leaves the cells by the edge to the cells", () => {
    const camera = placed(26, "above", 700);
    const lines = gridLines(26, 26);
    const spots = tabSpots(camera, 26, 26, lines, 1);
    const spot = (name: string) => spots.find((s) => s.line.name === name) as (typeof spots)[0];
    const centreOf = (name: string) => project(camera, spot(name).at);
    expect(spot("v13").shown).toBe(true);
    expect(spot("v12").shown).toBe(false);
    expect(tabAt(camera, 26, 26, lines, centreOf("v13"), 1)?.name).toBe("v13");
    // A left-out tab's place falls to the drawn tab nearest it.
    expect(tabAt(camera, 26, 26, lines, centreOf("v12"), 1)?.name).not.toBe("v12");
    // Between two drawn tabs, the nearer takes the point, though both reach it.
    const [p, q] = [centreOf("v11"), centreOf("v13")];
    const between: Vec2 = [p[0] + (q[0] - p[0]) * 0.6, p[1] + (q[1] - p[1]) * 0.6];
    expect(Math.hypot(between[0] - p[0], between[1] - p[1])).toBeLessThan(TAB.reach);
    expect(tabAt(camera, 26, 26, lines, between, 1)?.name).toBe("v13");
    // Toward the sheet, past the disc and within the reach, a point on the far row is the cell's.
    const inward: Vec2 = [q[0], q[1] + TAB.radius + TAB.gap + 1];
    expect(cellAt(26, 26, rayPaper(camera, inward))).toBeDefined();
    expect(tabAt(camera, 26, 26, lines, inward, 1)).toBeUndefined();
    const outward: Vec2 = [q[0], q[1] - TAB.radius - TAB.gap - 1];
    expect(tabAt(camera, 26, 26, lines, outward, 1)?.name).toBe("v13");
  });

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

  test("keeps a wall to the sheet, its round ends drawn in at the border and left to join inside", () => {
    // Below A1, along the sheet's left border; to the right of B2, inside.
    const edge = wallOutline({ row: 0, col: 0, below: true }, 3, 3);
    const xs = edge.map((p) => p[0]);
    expect(Math.min(...xs)).toBeCloseTo(-1.5, 9);
    expect(Math.max(...xs)).toBeCloseTo(-0.5 + WALL / 2, 9);
    for (const p of edge) expect(p[1]).toBeCloseTo(0.5, 0);
    const inner = wallOutline({ row: 1, col: 1, below: false }, 3, 3);
    const ys = inner.map((p) => p[1]);
    expect(Math.min(...ys)).toBeCloseTo(-0.5 - WALL / 2, 9);
    expect(Math.max(...ys)).toBeCloseTo(0.5 + WALL / 2, 9);
    for (const p of inner) expect(Math.abs(p[0] - 0.5)).toBeLessThanOrEqual(WALL / 2 + 1e-9);
  });

  test("lays a cut as a slit along its side, run past an end inside the sheet, flush at its border", () => {
    expect(CUT).toBeLessThan(WALL);
    // v1:B of 3 by 3, between B1 and B2; h3:2, the bottom edge under C2.
    expect(sideLine(3, 3, { vertical: true, k: 1, at: 1 })).toEqual([
      [-0.5, 0.5, 0],
      [-0.5, -0.5, 0],
    ]);
    expect(sideLine(3, 3, { vertical: false, k: 3, at: 1 })).toEqual([
      [-0.5, -1.5, 0],
      [0.5, -1.5, 0],
    ]);
    // Inside the sheet both ends run on, and its edge closes round them.
    const slit = slitOutline(3, 3, { vertical: true, k: 1, at: 1 });
    expect(Math.min(...slit.map((p) => p[0]))).toBeCloseTo(-0.5 - CUT / 2, 9);
    expect(Math.max(...slit.map((p) => p[0]))).toBeCloseTo(-0.5 + CUT / 2, 9);
    expect(Math.max(...slit.map((p) => p[1]))).toBeCloseTo(0.5 + CUT / 2, 9);
    expect(Math.min(...slit.map((p) => p[1]))).toBeCloseTo(-0.5 - CUT / 2, 9);
    expect(slitEdges(3, 3, { vertical: true, k: 1, at: 1 })).toEqual([[...slit, slit[0]]]);
    // h1:1 reaches the left border: flush with it there, its edge open across it.
    const border = slitOutline(3, 3, { vertical: false, k: 1, at: 0 });
    expect(Math.min(...border.map((p) => p[0]))).toBeCloseTo(-1.5, 9);
    expect(Math.max(...border.map((p) => p[0]))).toBeCloseTo(-0.5 + CUT / 2, 9);
    const [open] = slitEdges(3, 3, { vertical: false, k: 1, at: 0 });
    expect(open).toHaveLength(4);
    expect(open?.[0]?.[0]).toBeCloseTo(-1.5, 9);
    expect(open?.[3]?.[0]).toBeCloseTo(-1.5, 9);
    // Across a sheet one cell wide, both ends at the border: two lines.
    expect(slitEdges(1, 2, { vertical: true, k: 1, at: 0 })).toHaveLength(2);
    expect(slitEdges(3, 1, { vertical: false, k: 1, at: 0 })).toHaveLength(2);
    expect(slitEdges(3, 2, { vertical: false, k: 1, at: 1 })[0]?.[0]?.[0]).toBeCloseTo(1, 9);
    expect(nodePoint(3, 3, { v: 0, h: 3 })).toEqual([-1.5, -1.5, 0]);
  });

  test("outlines a figure as one card kept in from its outer sides, a hole in it the other way round", () => {
    const area = (loop: readonly Vec3[]) =>
      loop.reduce((sum, [x, y], n) => {
        const [u, v] = loop[(n + 1) % loop.length] as Vec3;
        return sum + (x * v - u * y) / 2;
      }, 0);
    const i = FIGURE_INSET;
    // A domino A1, A2 of 2 by 2: one loop of four corners, from x -1 to 1 and y 0 to 1.
    const [domino, ...none] = figureLoops(2, 2, [0, 1], i);
    expect(none).toEqual([]);
    expect(domino).toHaveLength(4);
    expect(Math.min(...(domino as Vec3[]).map((p) => p[0]))).toBeCloseTo(-1 + i, 9);
    expect(Math.max(...(domino as Vec3[]).map((p) => p[1]))).toBeCloseTo(1 - i, 9);
    expect(Math.abs(area(domino as Vec3[]))).toBeCloseTo((2 - 2 * i) * (1 - 2 * i), 9);
    // An L of three: six corners, the inner one moved in too, so the notch stays square.
    const [l] = figureLoops(2, 2, [0, 2, 3], i);
    expect(l).toHaveLength(6);
    expect(Math.abs(area(l as Vec3[]))).toBeCloseTo((1 - 2 * i) * (3 - 2 * i), 9);
    // A ring of eight round a hole: two loops the other way round each other, joined into one fill
    // that comes back to the first loop's start.
    const ring = figureLoops(3, 3, [0, 1, 2, 3, 5, 6, 7, 8], i);
    expect(ring).toHaveLength(2);
    expect(Math.sign(area(ring[0] as Vec3[]))).toBe(-Math.sign(area(ring[1] as Vec3[])));
    const fill = joined(ring);
    expect(fill).toHaveLength(4 + 1 + 4 + 2);
    expect(fill[fill.length - 1]).toEqual(ring[0]?.[0]);
    expect(joined([])).toEqual([]);
    // Two cells that meet only at a corner: a loop round each.
    expect(figureLoops(2, 2, [0, 3], i).map((loop) => loop.length)).toEqual([4, 4]);
    // A figure along a straight run from its first corner: no corner where it runs straight.
    expect(figureLoops(1, 3, [0, 1, 2], 0)).toEqual([
      [
        [-1.5, 0.5, 0],
        [1.5, 0.5, 0],
        [1.5, -0.5, 0],
        [-1.5, -0.5, 0],
      ],
    ]);
  });

  test("lays a figure's card over its cells, one carried farther with its shadow blurred, one being drawn dashed", () => {
    const camera = tableCamera(2, 2, 640, 400);
    const cells: TableCell[] = Array.from({ length: 4 }, () => ({ hole: false, ink: 0 }));
    const sheet = { rows: 2, cols: 2, cells, lines: [], on: new Set<string>() };
    const items = (figures: TableSheet["figures"], flap?: TableFlap) =>
      tableList({ ...sheet, ...(figures === undefined ? {} : { figures }) }, flap, camera, 1);
    const card = items([{ cells: [0, 1], look: "laid" }]);
    const tokens = card.slice(-3).map((item) => (item as { tone: { token: string } }).tone.token);
    expect(tokens).toEqual(["table-shadow", "figure-edge", "figure"]);
    expect(
      card.some(
        (item) => item.kind === "fill" && item.blur !== undefined && item.tone.token === "figure",
      ),
    ).toBe(false);
    const carried = items([{ cells: [0, 1], look: "carried", by: [0, -1, 0] }]);
    const shadow = carried.find(
      (item) =>
        item.kind === "fill" && item.tone.token === "table-shadow" && item.blur !== undefined,
    );
    expect(shadow).toBeDefined();
    // Carried a cell toward the near edge, its card lies lower on the canvas.
    const low = (list: Item[]) =>
      Math.max(
        ...list.flatMap((item) =>
          item.kind === "fill" && item.tone.token === "figure" ? item.points.map((p) => p[1]) : [],
        ),
      );
    expect(low(carried)).toBeGreaterThan(low(card));
    const hand = items([{ cells: [0, 2], look: "hand" }]);
    expect(
      hand.filter(
        (item) => item.kind === "stroke" && item.dash !== undefined && item.tone.token === "amber",
      ),
    ).toHaveLength(1);
    // A card on a cell a turning flap lifts is left out.
    const v1 = lineNamed(2, 2, "v1");
    const flap: TableFlap = { line: v1, side: "a", phi: 1, cells: [0, 2], paint: new Map() };
    expect(
      items([{ cells: [0, 1], look: "laid" }], flap).some(
        (item) => item.kind === "fill" && item.tone.token === "figure",
      ),
    ).toBe(false);
  });

  test("draws the cuts' edges before their gaps, and the marks of sides and nodes in their colours over them", () => {
    const camera = tableCamera(2, 2, 640, 400);
    const cells: TableCell[] = Array.from({ length: 4 }, () => ({ hole: false, ink: 0 }));
    const items = tableList(
      {
        rows: 2,
        cols: 2,
        cells,
        lines: [],
        on: new Set(),
        cuts: [
          { vertical: true, k: 1, at: 0 },
          { vertical: false, k: 1, at: 0 },
        ],
        sideMarks: [
          { at: { vertical: false, k: 0, at: 1 }, mark: { color: "green" } },
          { at: { vertical: true, k: 2, at: 1 }, mark: { number: 5 } },
        ],
        nodeMarks: [
          { at: { v: 1, h: 1 }, mark: { color: "red" } },
          { at: { v: 0, h: 0 }, mark: { color: "blue", number: 12 } },
        ],
      },
      undefined,
      camera,
      1,
    );
    const at = (kind: string, token: string) =>
      items.flatMap((item, n) =>
        item.kind === kind && "tone" in item && item.tone.token === token ? [n] : [],
      );
    // The slits' edges, wider than the grid's lines.
    const edges = items.flatMap((item, n) =>
      item.kind === "stroke" && item.tone.token === "gridline" && item.width > 2 ? [n] : [],
    );
    const gaps = at("fill", "stage");
    expect(edges).toHaveLength(2);
    expect(gaps).toHaveLength(2);
    expect(Math.max(...edges)).toBeLessThan(Math.min(...gaps));
    // The green band, the paper's disc holding 5, the red disc, the blue one holding 12.
    expect(at("fill", "green")).toHaveLength(1);
    expect(at("fill", "red")).toHaveLength(1);
    expect(at("fill", "blue")).toHaveLength(1);
    expect(Math.min(...at("fill", "green"))).toBeGreaterThan(Math.max(...gaps));
    const words = items.filter((i) => i.kind === "text");
    expect(words.find((w) => w.text === "5")?.tone.token).toBe("paper-ink");
    expect(words.find((w) => w.text === "12")?.tone.token).toBe("on-blue");
    expect(SIDE_MARK).toBeLessThan(1);
    expect(NODE_MARK).toBeLessThan(MARK_DISC);
    // While a flap turns, the cuts and marks beside the cells it lifts are left out.
    const turning = tableList(
      {
        rows: 2,
        cols: 2,
        cells,
        lines: [],
        on: new Set(),
        cuts: [{ vertical: true, k: 1, at: 0 }],
        sideMarks: [{ at: { vertical: false, k: 1, at: 1 }, mark: { color: "green" } }],
        nodeMarks: [
          { at: { v: 0, h: 0 }, mark: { color: "red" } },
          { at: { v: 2, h: 2 }, mark: { color: "blue" } },
        ],
      },
      {
        line: { name: "v1", vertical: true, k: 1 },
        side: "a",
        phi: 0.5,
        cells: [0, 2],
        paint: new Map(),
      },
      camera,
      1,
    );
    const toned = (token: string) =>
      turning.filter((i) => i.kind === "fill" && i.tone.token === token).length;
    expect(toned("stage")).toBe(0);
    expect(toned("red")).toBe(0);
    expect(toned("green")).toBe(1);
    expect(toned("blue")).toBe(1);
  });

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
