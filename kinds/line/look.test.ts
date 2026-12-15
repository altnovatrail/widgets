// The look of a line of posts — the counters shown, the unit, the posts' picture and their rails —,
// the posts a learner takes down where the scene allows it, and the rails a fork supposes.
import { describe, expect, test } from "vitest";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { formOf, railsSupposition, supposedRailsOf } from "./suppose.ts";

const at = { version: 0, seed: "0" };
const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errors = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const play = (scene: Scene, moves: readonly Move[], state = line.start(scene)): State => {
  let now = state;
  for (const move of moves) {
    const played = line.play(scene, now, move, at);
    if (!played.ok) throw new Error(played.reason);
    now = played.state;
  }
  return now;
};
const post = (place: number): Move => ({ post: { at: place } });

describe("the look of a line", () => {
  test("reads the counters shown, the unit, the posts' picture and the rails, none of them by default", () => {
    const plain = read({ line: { places: 3 }, operations: {} }).line;
    expect([plain.shown, plain.unit, plain.post, plain.rails]).toEqual([null, null, null, true]);
    const drawn = read({
      line: { places: 3, shown: ["gaps"], unit: "m", post: { picture: "flag" }, rails: false },
      operations: {},
    }).line;
    expect([drawn.shown, drawn.unit, drawn.post, drawn.rails]).toEqual([
      ["gaps"],
      "m",
      "flag",
      false,
    ]);
    expect(read({ line: { places: 3, shown: [] }, operations: {} }).line.shown).toEqual([]);
  });

  test("names what is wrong with each member", () => {
    expect(
      errors({
        line: {
          places: 3,
          shown: ["gaps", "gaps", "Gaps"],
          unit: "  ",
          post: { picture: "dragon" },
          rails: "no",
        },
        operations: {},
      }),
    ).toEqual([
      { path: "/line/shown/1", message: "a counter named twice" },
      { path: "/line/shown/2", message: "a counter's name" },
      { path: "/line/unit", message: "words of 1 to 8 characters, not only spaces" },
      { path: "/line/post/picture", message: "a picture of the line's set" },
      { path: "/line/rails", message: "true or false" },
    ]);
    expect(errors({ line: { places: 3, unit: "kilometres" }, operations: {} })).toHaveLength(1);
    expect(errors({ line: { places: 3, post: { bead: "red" } }, operations: {} })).toHaveLength(2);
  });

  test("shows only counters the scene has: an operation's only where the scene allows it", () => {
    const cuts = (operations: unknown) =>
      errors({ line: { places: 4, shown: ["posts", "cuts"] }, operations });
    expect(cuts({})).toEqual([
      { path: "/line/shown/1", message: "no counter of the scene has this name" },
    ]);
    expect(cuts({ cut: {} })).toEqual([]);
    // Operations that are no map leave which were meant unknown: any counter of the kind is taken.
    expect(errors({ line: { places: 4, shown: ["cuts"] }, operations: [] })).toEqual([
      { path: "/operations", message: "an object" },
    ]);
  });
});

describe("a post taken down", () => {
  // The key of the lesson of posts and gaps: five flags, three free places, 3 metres apart.
  const key = read({
    line: { places: 8, first: 1, spacing: 3, posts: run(1, 5) },
    operations: { post: { down: true } },
    goal: { counters: { is: { length: 18, posts: 7 } } },
  });

  test("comes down by the move that put it, never a post the scene gives", () => {
    expect(play(key, [post(8), post(8)]).posts).toEqual(run(1, 5));
    expect(play(key, [post(6), post(8), post(6)]).posts).toEqual([1, 2, 3, 4, 5, 8]);
    expect(line.play(key, line.start(key), post(3), at)).toEqual({ ok: false, reason: "taken" });
    expect(line.play(key, line.start(key), { post: {} }, at)).toEqual({
      ok: false,
      reason: "no-place",
    });
  });

  test("lists a move on every place but the scene's, so the graph goes both ways over the free ones", () => {
    expect(line.moves(key, play(key, [post(7)]))).toEqual([post(6), post(7), post(8)]);
    const plain = read({ line: { places: 4, posts: [1] }, operations: { post: {} } });
    expect(line.moves(plain, play(plain, [post(2)]))).toEqual([post(0), post(3)]);
    expect(line.play(plain, play(plain, [post(2)]), post(2), at)).toEqual({
      ok: false,
      reason: "taken",
    });
  });

  test("is refused a parameter that is no boolean, and stays up where none is given", () => {
    expect(
      errors({ line: { places: 3 }, operations: { post: { down: "yes" } } }).map((e) => e.path),
    ).toEqual(["/operations/post/down"]);
    expect(errors({ line: { places: 3 }, operations: { post: { up: true } } })).toHaveLength(1);
  });
});

describe("rails supposed", () => {
  const fork = read({
    line: { places: 5, first: 1, spacing: 3, closed: true, posts: run(1, 5), rails: false },
    operations: { suppose: {} },
  });
  const rails = (n: number): Move => ({ suppose: { gaps: n } });

  test("are the form of a line that gives posts and no things on its places", () => {
    expect(formOf(fork.line)).toBe("gaps");
    expect(formOf(read({ line: { places: 3 }, operations: {} }).line)).toBeUndefined();
    expect(
      errors({ line: { places: 3, posts: [] }, operations: { suppose: {} } }).map((e) => e.path),
    ).toEqual(["/operations/suppose"]);
  });

  test("keep the count in the state, the same again changing nothing, and refuse no count", () => {
    const four = play(fork, [rails(4)]);
    expect(four).toEqual({ posts: run(1, 5), supposed: { gaps: 4 } });
    expect(supposedRailsOf(fork.line, four)).toBe(4);
    expect(line.play(fork, four, rails(4), at)).toEqual({ ok: true, state: four });
    for (const move of [rails(0), rails(102), rails(2.5), { suppose: { part: ["red"] } }]) {
      expect(line.play(fork, four, move, at)).toEqual({ ok: false, reason: "no-rails" });
    }
    expect(supposedRailsOf(fork.line, { posts: [], supposed: { gaps: "4" } })).toBeNull();
  });

  test("lie from the first post forward, the first gap left bare or laid twice round a ring", () => {
    const start = line.start(fork);
    expect(railsSupposition(fork.line, start, 4)).toEqual({
      laid: [
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
      ],
      bare: [5, 1],
      twice: null,
      past: null,
    });
    expect(railsSupposition(fork.line, start, 5)).toMatchObject({ bare: null, twice: null });
    expect(railsSupposition(fork.line, start, 6)).toMatchObject({ twice: [1, 2], past: null });
  });

  test("go past the last post of an open line where they are more than its gaps", () => {
    const row = read({ line: { places: 6, posts: [1, 3, 5] }, operations: { suppose: {} } });
    expect(railsSupposition(row.line, line.start(row), 3)).toEqual({
      laid: [
        [1, 3],
        [3, 5],
      ],
      bare: null,
      twice: null,
      past: 5,
    });
    expect(railsSupposition(row.line, line.start(row), 1).bare).toEqual([3, 5]);
  });

  test("are refused beside a goal, as every supposition is", () => {
    expect(
      errors({
        line: { places: 5, posts: [1, 2] },
        operations: { suppose: {} },
        goal: { counters: { max: "gaps" } },
      }).map((e) => e.path),
    ).toEqual(["/operations/suppose"]);
  });
});
