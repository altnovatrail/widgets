// What a tap, a stroke, a key and a jump's button mean on the line, as moves of the kind; each
// move made is one the rules take.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import {
  cursorStep,
  cutMove,
  DRIFT,
  enterDoes,
  jumpMove,
  keyMove,
  landing,
  release,
  tapMove,
} from "./gesture.ts";
import { layout } from "./layout.ts";
import { picture } from "./picture.ts";

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

describe("a tap on a place", () => {
  test("puts a post where the scene allows posts, beside cuts too", () => {
    const both = picture(scene({ line: { places: 5 }, operations: { post: {}, cut: {} } }), {
      posts: [],
      cuts: [],
    });
    expect(tapMove(both, 2)).toEqual({ post: { at: 2 } });
    expect(enterDoes(both)).toBe("post");
  });

  test("cuts where the scene allows cuts alone", () => {
    const log = picture(scene({ line: { places: 5 }, operations: { cut: {} } }), {
      posts: [],
      cuts: [],
    });
    expect(tapMove(log, 3)).toEqual(cutMove(3));
    expect(cutMove(3)).toEqual({ cut: { at: 3 } });
    expect(enterDoes(log)).toBe("cut");
  });

  test("jumps where the jumper lands there, forward first, and is nothing elsewhere", () => {
    const frog = scene({
      line: { places: 9, first: 1 },
      operations: { jump: { from: 1, step: 2, back: true } },
    });
    const at5 = picture(frog, { posts: [], at: 5 });
    expect(tapMove(at5, 7)).toEqual(jumpMove("forward"));
    expect(tapMove(at5, 3)).toEqual({ jump: "back" });
    expect(tapMove(at5, 6)).toBeUndefined();
    expect(enterDoes(at5)).toBe("jump");
    const half = scene({
      line: { places: 4, closed: true },
      operations: { jump: { from: 0, step: 2, back: true } },
    });
    expect(tapMove(picture(half, { posts: [], at: 0 }), 2)).toEqual({ jump: "forward" });
    const forwardOnly = scene({ line: { places: 5 }, operations: { jump: { from: 2, step: 1 } } });
    expect(tapMove(picture(forwardOnly, { posts: [], at: 2 }), 1)).toBeUndefined();
  });

  test("is nothing on a line only to look at", () => {
    const shown = picture(scene({ line: { places: 5, posts: [1] }, operations: {} }), {
      posts: [1],
    });
    expect(tapMove(shown, 2)).toBeUndefined();
    expect(enterDoes(shown)).toBeUndefined();
    expect(landing(shown, "forward")).toBeUndefined();
  });
});

describe("a jump", () => {
  test("lands a step on, round a ring, and nowhere off an open line", () => {
    const frog = scene({
      line: { places: 9, first: 1 },
      operations: { jump: { from: 1, step: 2, back: true } },
    });
    expect(landing(picture(frog, { posts: [], at: 9 }), "forward")).toBeUndefined();
    expect(landing(picture(frog, { posts: [], at: 1 }), "back")).toBeUndefined();
    expect(landing(picture(frog, { posts: [], at: 1 }), "forward")).toBe(3);
    const ring = scene({
      line: { places: 12, closed: true },
      operations: { jump: { from: 0, step: 5, back: true } },
    });
    expect(landing(picture(ring, { posts: [], at: 10 }), "forward")).toBe(3);
    expect(landing(picture(ring, { posts: [], at: 0 }), "back")).toBe(7);
  });

  test("of each kind is one the rules take", () => {
    const frog = scene({
      line: { places: 9, first: 1 },
      operations: { jump: { from: 1, step: 2, back: true } },
    });
    const played = line.play(frog, { posts: [], at: 5 }, jumpMove("back"), {
      version: 0,
      seed: "0",
    });
    expect(played).toEqual({ ok: true, state: { posts: [], at: 3 } });
  });
});

describe("the keys' cursor", () => {
  test("goes along a row by Left and Right, stopping at its ends", () => {
    expect(cursorStep("row", 5, 2, "ArrowRight")).toBe(3);
    expect(cursorStep("row", 5, 4, "ArrowRight")).toBe(4);
    expect(cursorStep("row", 5, 0, "ArrowLeft")).toBe(0);
    expect(cursorStep("row", 5, 2, "ArrowUp")).toBeUndefined();
  });

  test("goes up an upright line by Up and Down", () => {
    expect(cursorStep("upright", 5, 2, "ArrowUp")).toBe(3);
    expect(cursorStep("upright", 5, 2, "ArrowDown")).toBe(1);
    expect(cursorStep("upright", 5, 2, "ArrowRight")).toBeUndefined();
  });

  test("goes on round a ring by either pair, and to the ends by Home and End", () => {
    expect(cursorStep("round", 6, 5, "ArrowRight")).toBe(0);
    expect(cursorStep("figure", 6, 0, "ArrowUp")).toBe(5);
    expect(cursorStep("round", 6, 2, "ArrowDown")).toBe(3);
    expect(cursorStep("row", 6, 2, "Home")).toBe(0);
    expect(cursorStep("round", 6, 2, "End")).toBe(5);
    expect(cursorStep("round", 6, 2, "Enter")).toBeUndefined();
  });
});

describe("a press released", () => {
  const both = picture(scene({ line: { places: 5 }, operations: { post: {}, cut: {} } }), {
    posts: [],
    cuts: [],
  });
  const l = layout(both.line, 640);
  const spot = l.spots[2]?.at as { x: number; y: number };
  const across = (by: number) => ({ x: spot.x, y: spot.y + by });

  test("near where it went down taps the nearest place, and moves the keys' cursor there", () => {
    expect(release(both, l, across(-2), across(2), 1)).toEqual({
      move: { post: { at: 2 } },
      focus: 2,
    });
    // The drift counts on the screen: the same drift at a larger scale is a stroke, and taps nothing.
    expect(release(both, l, across(-2), across(2), (DRIFT + 1) / 4)).toEqual({ cutHow: true });
    const look = picture(scene({ line: { places: 5 }, operations: {} }), { posts: [] });
    expect(release(look, l, spot, spot, 1)).toEqual({ focus: 2 });
  });

  test("across the line cuts the place it crosses, and else says how to cut where a tap posts", () => {
    expect(release(both, l, across(-20), across(20), 1)).toEqual({ move: cutMove(2) });
    const far = { x: spot.x, y: spot.y + 200 };
    const along = { x: far.x + 60, y: far.y };
    expect(release(both, l, far, along, 1)).toEqual({ cutHow: true });
    const posts = picture(scene({ line: { places: 5 }, operations: { post: {} } }), { posts: [] });
    expect(release(posts, l, across(-20), across(20), 1)).toEqual({});
  });
});

describe("Enter on a place", () => {
  test("makes a tap's move, and with Shift cuts where the scene allows cuts", () => {
    const both = picture(scene({ line: { places: 5 }, operations: { post: {}, cut: {} } }), {
      posts: [],
      cuts: [],
    });
    expect(keyMove(both, 3, false)).toEqual({ post: { at: 3 } });
    expect(keyMove(both, 3, true)).toEqual(cutMove(3));
    const posts = picture(scene({ line: { places: 5 }, operations: { post: {} } }), { posts: [] });
    expect(keyMove(posts, 3, true)).toEqual({ post: { at: 3 } });
  });
});
