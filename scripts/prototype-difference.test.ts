// The comparison with the prototype, but for the browser it drives: the frames it reads fall in the
// phases of the fold they are named for, by the spring the widget and the prototype share, and two
// frames are told apart as the measurement counts them.
import { describe, expect, test } from "vitest";
import { advance, folding, SPRING, type Stepped, type Turn } from "../drawing/cells/spring.ts";
import {
  channels,
  difference,
  FRAME_MS,
  FRAMES,
  type Shot,
  scene,
  THRESHOLD,
  table,
} from "./prototype-difference.ts";

// The fold frame by frame at the fake clock's rate: each frame's turn, undefined once over, and the
// frame the flap was pressed in.
function timeline(frames: number): { turns: (Turn | undefined)[]; pressed: number } {
  let turn: Turn | undefined = folding();
  let pressed = -1;
  const turns: (Turn | undefined)[] = [turn];
  for (let n = 1; n <= frames; n++) {
    const stepped: Stepped =
      turn === undefined ? { turn, pressed: false } : advance(turn, FRAME_MS / 1000);
    if (stepped.pressed) pressed = n;
    turn = stepped.turn;
    turns.push(turn);
  }
  return { turns, pressed };
}

describe("the frames compared", () => {
  const last = Math.max(...FRAMES.map((f) => f.frame));
  const { turns, pressed } = timeline(last);
  const at = (name: string) => {
    const frame = FRAMES.find((f) => f.name === name)?.frame as number;
    return { frame, turn: turns[frame] };
  };

  test("are named once each, in the order of the fold", () => {
    expect(new Set(FRAMES.map((f) => f.name)).size).toBe(FRAMES.length);
    const frames = FRAMES.map((f) => f.frame);
    expect(frames).toEqual([...frames].sort((a, b) => a - b));
  });

  test("hold the flap in flight below upright, and past it", () => {
    const flight = at("flight").turn as Turn;
    expect(flight.phase).toBe("fold");
    expect(flight.phi).toBeGreaterThan(0.3);
    expect(flight.phi).toBeLessThan(Math.PI / 2);
    const upright = at("upright").turn as Turn;
    expect(upright.phase).toBe("fold");
    expect(upright.phi).toBeGreaterThan(Math.PI / 2);
    expect(upright.phi).toBeLessThan(Math.PI - 0.3);
  });

  test("take the frame the flap first strikes the sheet and turns back", () => {
    const { frame, turn } = at("touch");
    expect(turn?.phase).toBe("fold");
    expect(turn?.om).toBeLessThan(0);
    expect(turns[frame - 1]?.om).toBeGreaterThan(0);
  });

  test("take the paint coming on while the flap is pressed", () => {
    const { frame, turn } = at("paint");
    expect(turn?.phase).toBe("press");
    expect(pressed).toBeGreaterThan(0);
    const since = (frame - pressed) * FRAME_MS;
    expect(since).toBeGreaterThan(0);
    expect(since).toBeLessThan(SPRING.ink);
  });

  test("hold the flap opening past upright, and nearly flat", () => {
    const opening = at("opening").turn as Turn;
    expect(opening.phase).toBe("open");
    expect(opening.phi).toBeGreaterThan(Math.PI / 2);
    const open = at("open").turn as Turn;
    expect(open.phase).toBe("open");
    expect(open.phi).toBeLessThan(Math.PI / 2);
    expect(open.phi).toBeGreaterThan(0.1);
  });

  test("end at rest, the fold over and its paint all on", () => {
    const { frame, turn } = at("rest");
    expect(turn).toBeUndefined();
    expect((frame - pressed) * FRAME_MS).toBeGreaterThan(SPRING.ink);
  });
});

describe("the difference of two frames", () => {
  const shot = (pixels: readonly (readonly number[])[], stage = "#1c2420"): Shot => ({
    width: pixels.length,
    height: 1,
    data: new Uint8Array(pixels.flat()),
    stage,
    png: "",
  });

  test("reads a colour of the stage", () => {
    expect(channels("#1c2420")).toEqual([28, 36, 32]);
    expect(channels(" #fff ")).toEqual([255, 255, 255]);
    expect(() => channels("transparent")).toThrow("not a colour");
  });

  test("counts a pixel whose channel differs past the threshold, laid over its stage first", () => {
    const a = shot([
      [10, 10, 10, 255],
      [200, 0, 0, 255],
      [0, 0, 0, 0],
      [255, 255, 255, 1],
    ]);
    const b = shot([
      [10, 10, 10 + THRESHOLD, 255],
      [200, 0, 1 + THRESHOLD, 255],
      [0, 0, 0, 0],
      [0, 0, 0, 1],
    ]);
    const found = difference(a, b);
    // The first differs by the threshold alone, the second past it; transparent pixels show the
    // stage, and a pixel nearly transparent differs by little, whatever its channels.
    expect(found.any).toBe(3);
    expect(found.differing).toBe(1);
    expect(found.share).toBe(0.25);
    expect([...found.map.slice(4, 8)]).toEqual([255, 0, 0, 255]);
    expect(found.map[3]).toBe(255);
    expect(found.map[0]).toBe(found.map[1]);
  });

  test("lays each frame over its own stage", () => {
    const clear = [0, 0, 0, 0];
    expect(difference(shot([clear], "#000000"), shot([clear], "#ffffff")).differing).toBe(1);
  });

  test("refuses frames of two sizes", () => {
    expect(() => difference(shot([[0, 0, 0, 0]]), shot([]))).toThrow("differ in size");
  });

  test("is a row of the table", () => {
    const found = difference(shot([[0, 0, 0, 255]]), shot([[0, 0, 0, 255]]));
    const written = table([{ name: "rest", frame: 200, difference: found }]);
    expect(written.split("\n")).toEqual([
      "| Frame | Since the fold began, ms | Pixels that differ at all | Pixels that differ by more than 32/255 | Their share | Within 1% |",
      "|---|---|---|---|---|---|",
      "| rest | 3200 | 0 | 0 | 0.00% | yes |",
    ]);
  });
});

describe("the scene", () => {
  test("is the prototype's first task: A1 painted on a sheet of 4 × 4, all of it to paint by folds", () => {
    expect(scene()).toEqual({
      sheet: { rows: 4, cols: 4, marks: { A1: { color: "red" } } },
      operations: { fold: { color: "red" } },
      goal: { all_painted: { color: "red" } },
    });
  });
});
