// The sheet in perspective against the prototype's own numbers: table.prototype.json holds what
// the prototype's engine of folds gave, its functions run once with stand-ins for the document —
// the camera, the projections, the hits by the inverse ray, the tabs, the lines a drag chooses, the
// flap's turn and the spring's frames. The tests work the same out by these modules and hold them
// to those numbers.
import { describe, expect, test } from "vitest";
import { gridLines } from "./geometry.ts";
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
import { lineNamed, near, proto, tableCamera, transfer } from "./table.fixture.ts";
import {
  type Camera,
  cameraOf,
  cellArea,
  cellAt,
  centre,
  chooseLine,
  dragStarted,
  easeFit,
  eyeOf,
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

const bits = (mask: ReadonlySet<number>) => [...mask].reduce((m, i) => (m | (1 << i)) >>> 0, 0);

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
});
