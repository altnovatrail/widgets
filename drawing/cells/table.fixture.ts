// What the Node tests of the canvas share: the prototype's own numbers and the nearness they are
// held to, the camera on the table, the fold's paint as the prototype's mask, and a sheet laid on a
// canvas of 640 by 400 with its frames drawn at 60 a second.
import { readFileSync } from "node:fs";
import { expect } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import type { DrawnPart } from "../../shell/widget.ts";
import { type GridLine, gridLines } from "./geometry.ts";
import { picture } from "./picture.ts";
import { type Camera, cameraOf, eyeOf, fitOf, mirrorCell, PRESETS, sheetBox } from "./table.ts";
import type { Position } from "./tableEye.ts";
import { TablePlay } from "./tablePlay.ts";

/** What the prototype's engine of folds gave, its functions run once with stand-ins for the document. */
export const proto = JSON.parse(
  readFileSync(new URL("./table.prototype.json", import.meta.url), "utf8"),
);

/**
 * Each number of the two within a part of its size, a billionth by default, or within floor where
 * it is small; at the first that differs, where. The calls of the prototype's frames were kept to
 * five places.
 */
export function near(
  actual: unknown,
  expected: unknown,
  tolerance = 1e-9,
  at = "$",
  floor = 1e-6,
): void {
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
    expect(new Set(Object.keys(actual as object)), at).toEqual(new Set(Object.keys(expected)));
    for (const [k, v] of Object.entries(expected)) {
      near((actual as Record<string, unknown>)[k], v, tolerance, `${at}.${k}`, floor);
    }
    return;
  }
  expect(actual, at).toEqual(expected);
}

export const lineNamed = (rows: number, cols: number, name: string): GridLine =>
  gridLines(rows, cols).find((l) => l.name === name) as GridLine;

export function tableCamera(rows: number, cols: number, width: number, height: number): Camera {
  const eye = eyeOf(rows, cols, PRESETS.table);
  return cameraOf(eye, fitOf(eye, sheetBox(rows, cols), width, height), width, height);
}

/**
 * The fold's paint passed over a line, as the prototype's mask: each painted cell paints the cell
 * it lands on, where neither is a hole.
 */
export function transfer(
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

/** A scene read by the kind's rules. */
export function read(input: unknown): Scene {
  const read = cells.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}

export const fold4 = read({
  sheet: { rows: 4, cols: 4, marks: { A1: { color: "red" } } },
  operations: { fold: { color: "red" } },
  goal: { all_painted: { color: "red" } },
});
export const paint3 = read({
  sheet: { rows: 3, cols: 3 },
  operations: { paint: { color: "blue" } },
  goal: { cells_painted: { cells: ["B2"], color: "blue" } },
});

export const SCREEN = { width: 640, height: 400, dpr: 1 } as const;
export const FRAME = 1000 / 60;

/** The state a move leads to, by the kind's rules. */
export function played(scene: Scene, state: State, move: Move): State {
  const next = cells.play(scene, state, move, { version: 0, seed: "0" });
  if (!next.ok) throw new Error(next.reason);
  return next.state;
}

/** A sheet laid at a time, sized and drawn once. */
export function laid(scene: Scene, position?: Position, now = 0): TablePlay {
  const play = new TablePlay(picture(scene, cells.start(scene)), position);
  play.resize(SCREEN);
  play.draw(now, [], false);
  return play;
}

/** Draws frames at 60 a second from a time until the parts stop moving, or a limit; the time it ends. */
export function settle(play: TablePlay, from: number, limit = 10_000): number {
  let now = from;
  while (now - from < limit) {
    now += FRAME;
    if (!play.draw(now, [], false).moving) return now;
  }
  throw new Error("the sheet never settled");
}

export const box = (parts: readonly DrawnPart[] | undefined, id: string) => {
  const part = parts?.find((p) => p.id === id);
  if (part === undefined) throw new Error(`no part ${id}`);
  return part.box;
};
export const middle = (b: { x: number; y: number; width: number; height: number }) =>
  [b.x + b.width / 2, b.y + b.height / 2] as const;
export const origin = { x: 0, y: 0 };
