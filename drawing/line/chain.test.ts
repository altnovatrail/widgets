// What the solver's answer lays on a line of gears: the way each gear turns from the driver along
// the chain, left off a gear marked so already; the gears that turn like the one asked framed,
// whole where marked right, and numbered on a count; the way of the panel that answers framed in
// its cell; and with the driver's way not told, the learner's mark on the driver standing for it.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import type { GearsOptions } from "../../kinds/line/turn.ts";
import { cellCentre } from "./box.ts";
import { CHAIN_OUT, chainAnswer, chainLaid, gearsGoal } from "./chain.ts";
import { gearFigures, shownGears, WAY } from "./gears.ts";
import { layout, roundedBox } from "./layout.ts";
import { picture } from "./picture.ts";
import { ANSWER_OUT } from "./rule.ts";
import { pathOff } from "./showing.ts";

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

/** Six gears, gear 1 turning clockwise, gear 6 apart, as the key of the lesson of alternation. */
const gears = (goal: unknown, given: Record<string, unknown> = { way: "clockwise" }) =>
  scene({
    line: { places: 6, first: 1, gears: { driver: 1, apart: [5], ...given } },
    operations: { turn: {} },
    goal: { gears: goal },
  });

const at = (turns: Record<string, string> = {}): State => ({ posts: [], turns });
const goalOf = (s: Scene) => gearsGoal(s) as GearsOptions;

describe("the answer of a goal of gears", () => {
  test("reads the goal of gears, or why there is none", () => {
    expect(gearsGoal(gears({ like: 1 }))).toEqual({ like: 1, count: false });
    expect(
      gearsGoal(scene({ line: { places: 3, gears: { driver: 0 } }, operations: { turn: {} } })),
    ).toBe("no-goal");
    expect(
      gearsGoal(
        scene({
          line: { places: 4 },
          operations: { post: {} },
          goal: { counters: { is: { posts: 2 } } },
        }),
      ),
    ).toBe("no-rule");
  });

  test("lays every gear's way along the chain and frames the gears like the one asked", () => {
    const s = gears({ like: 1 });
    const answer = chainAnswer(s.line, goalOf(s), at());
    expect([...answer.ways]).toEqual([
      [1, "clockwise"],
      [2, "anticlockwise"],
      [3, "clockwise"],
      [4, "anticlockwise"],
      [5, "clockwise"],
      [6, "still"],
    ]);
    expect(answer.frames).toEqual([
      { place: 3, right: false },
      { place: 5, right: false },
    ]);
    expect(answer.panel).toBeUndefined();
    expect(answer.counted).toEqual([]);
  });

  test("leaves off a gear marked as it turns, its frame whole, and lays its way over a wrong mark", () => {
    const s = gears({ like: 1 });
    const answer = chainAnswer(s.line, goalOf(s), at({ "3": "clockwise", "5": "anticlockwise" }));
    expect(answer.ways.has(3)).toBe(false);
    expect(answer.ways.get(5)).toBe("clockwise");
    expect(answer.frames).toEqual([
      { place: 3, right: true },
      { place: 5, right: false },
    ]);
  });

  test("numbers the gears a count counts, and frames the way of the panel that answers", () => {
    const count = gears({ like: 2, count: true });
    expect(chainAnswer(count.line, goalOf(count), at()).counted).toEqual([4]);
    const way = gears({ way: 6 });
    const answered = chainAnswer(way.line, goalOf(way), at());
    expect(answered.panel).toBe("still");
    expect(answered.frames).toEqual([]);
    const turning = gears({ way: 4 });
    expect(chainAnswer(turning.line, goalOf(turning), at()).panel).toBe("anticlockwise");
  });

  test("with the driver's way not told, takes the way marked on the driver, else lays the still gears alone", () => {
    const untold = gears({ way: 4 }, {});
    const none = chainAnswer(untold.line, goalOf(untold), at());
    expect([...none.ways]).toEqual([[6, "still"]]);
    expect(none.panel).toBeUndefined();
    const still = chainAnswer(untold.line, goalOf(untold), at({ "1": "still" }));
    expect([...still.ways]).toEqual([[6, "still"]]);
    const marked = chainAnswer(untold.line, goalOf(untold), at({ "1": "anticlockwise" }));
    expect(marked.ways.has(1)).toBe(false);
    expect(marked.ways.get(2)).toBe("clockwise");
    // The key stays untold: the panel frames no way the statement leaves open.
    expect(marked.panel).toBeUndefined();
    const past = gears({ way: 6 }, {});
    expect(chainAnswer(past.line, goalOf(past), at()).panel).toBe("still");
    const like = gears({ like: 1 }, {});
    expect(chainAnswer(like.line, goalOf(like), at()).frames).toEqual([
      { place: 3, right: false },
      { place: 5, right: false },
    ]);
  });

  test("lays nothing on a line with no gears", () => {
    const s = scene({ line: { places: 3 }, operations: { post: {} } });
    expect(chainAnswer(s.line, { like: 1, count: false }, at())).toEqual({
      ways: new Map(),
      frames: [],
      counted: [],
    });
    expect(
      chainLaid(s.line, layout(s.line, 640), {
        ways: new Map(),
        frames: [{ place: 1, right: true }],
        counted: [1],
      }),
    ).toEqual({
      frames: [],
      numbers: [],
    });
  });
});

describe("where the answer of gears lies", () => {
  test("rings each gear asked just past its teeth, the ways on the hubs in the solver's green", () => {
    const s = gears({ like: 1 });
    const l = layout(s.line, 298);
    const answer = chainAnswer(s.line, goalOf(s), at({ "3": "clockwise" }));
    const laid = chainLaid(s.line, l, answer);
    const r = (l.gear?.outer ?? 0) + CHAIN_OUT;
    expect(laid.frames).toEqual([
      { at: l.spots[2]?.at, r, right: true },
      { at: l.spots[4]?.at, r, right: false },
    ]);
    expect(laid.panel).toBeUndefined();
    expect(laid.numbers).toEqual([]);
    const shown = shownGears(picture(s, at({ "3": "clockwise" })).gears, l, answer.ways);
    const looks = shown.map((gear) => gearFigures(gear).map((drawn) => drawn.look));
    expect(looks[1]).toContain("turn-answer");
    expect(looks[1]).toContain("turn-answer-head");
    // A gear marked right keeps the learner's mark; the answer lies on every other.
    expect(looks[2]).toContain("turn-mark");
    expect(looks[2]).not.toContain("turn-answer");
    expect(looks[5]).toContain("turn-answer-head");
  });

  test("frames the answering way's sign in its cell, and numbers a count where a path's numbers lie", () => {
    const way = gears({ way: 6 });
    const l = layout(way.line, 640);
    const laid = chainLaid(way.line, l, chainAnswer(way.line, goalOf(way), at()));
    const centre = cellCentre(l.ways?.cells[2] as never);
    const half = WAY.sign / 2 + ANSWER_OUT;
    expect(laid.panel).toBe(
      roundedBox({ x: centre.x - half, y: centre.y - half, width: 2 * half, height: 2 * half }, 4),
    );
    const count = gears({ like: 1, count: true });
    const lc = layout(count.line, 640);
    const counted = chainLaid(count.line, lc, chainAnswer(count.line, goalOf(count), at()));
    expect(counted.numbers.map((n) => n.text)).toEqual(["1", "2"]);
    expect(counted.numbers[0]?.at).toEqual({
      x: lc.spots[2]?.at.x,
      y: (lc.spots[2]?.at.y ?? 0) + pathOff(lc),
    });
    // A number that would overlap one kept, a path's, is left out.
    const kept = [{ at: counted.numbers[0]?.at as never, text: "1" }];
    expect(
      chainLaid(count.line, lc, chainAnswer(count.line, goalOf(count), at()), kept).numbers,
    ).toEqual([counted.numbers[1]]);
  });
});
