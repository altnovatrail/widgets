// A river with its stream as the panel lays and plays it: both views on one scale, what is told and
// asked, the minutes out and back, the taps and their words, the showings and the motion.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import { refused } from "./gesture.ts";
import { layout } from "./layout.ts";
import { momentAt, motion } from "./motion.ts";
import { laid, shownBy } from "./own.fixture.ts";
import { showingMarks, standingParts, targetsOf } from "./shown.ts";
import type { LaidStream } from "./streamLayout.ts";
import { streamPanel } from "./streamShown.ts";
import { PANEL, PLAIN, sceneOf, seenOf, stream } from "./vectors.fixture.ts";

const key = stream("chases-6-key");
const fork = stream("chases-6-fork");
const towards = stream("chases-6-own-towards");
const riddle = stream("chases-6-riddle");
const minute = (n: number): Move => ({ minute: n });
const fromWater: Move = { view: "water" };
const river = {
  pace: 30,
  floats: "hat",
  boats: [{ id: "boat", speed: 90, goes: "up" }],
  turns: 15,
  step: 5,
};

describe("the picture", () => {
  const x = (at: ReturnType<typeof laid>, id: string) => {
    const { box } = at.parts.get(id) as { box: { x: number; width: number } };
    return Math.round(box.x + box.width / 2);
  };

  test("carries all along from the bank, and lets the bank go by from the water", () => {
    const [start, bank] = [laid(seenOf(key)), laid(seenOf(key, [minute(15)]))];
    const water = laid(seenOf(key, [minute(15), fromWater]));
    expect(x(bank, "bridge")).toBe(x(start, "bridge"));
    expect(x(bank, "floats")).toBeGreaterThan(x(start, "floats"));
    expect(x(water, "floats")).toBe(x(start, "floats"));
    expect(x(water, "bridge")).toBeLessThan(x(start, "bridge"));
    // The boat is as far from what floats in either view.
    expect(x(water, "floats") - x(water, "boat-boat")).toBe(
      x(bank, "floats") - x(bank, "boat-boat"),
    );
  });

  test("writes the minutes out, back and in all, and what the scene tells", () => {
    const at = laid(seenOf(key, [minute(20)]));
    expect(at.texts("caption")).toEqual([
      ...["Stream: ? m a minute →", "900 m", "out 15", "back 5", "in all 20 min"],
    ]);
    expect(at.texts("asked")).toEqual(["Stream: ? m a minute →"]);
    expect([at.look("pace"), at.look("metres"), at.look("boat-boat")]).toEqual([
      ...["", "900 m", "down the stream"],
    ]);
    expect(laid(seenOf(fork), { lang: "ru" }).texts("caption")[0]).toBe("Течение: 30 м в минуту →");
    expect(laid(seenOf(riddle)).texts("caption")).toEqual(["out 5", "back 0", "in all 5 min"]);
  });

  test("names the boats where the scene does, and what floats", () => {
    expect(laid(seenOf(towards)).texts("boat-name")).toEqual(["Lark", "Gull"]);
    expect(laid(seenOf(towards)).parts.get("boat-up")?.label).toBe("Lark");
    const raft = laid(seenOf(fork), { lang: "ru" });
    expect([raft.parts.get("floats")?.label, raft.parts.get("boat-up")?.label]).toEqual([
      ...["плот", "лодка"],
    ]);
  });

  test("asks a number a step hides", () => {
    const at = laid(seenOf(key), { hidden: new Set(["metres", "all"]) });
    expect(at.texts("asked")).toEqual(["Stream: ? m a minute →", "? m", "in all ? min"]);
    expect(at.parts.has("metres")).toBe(false);
  });

  test("keeps the strip of the views only where the river is seen from the water", () => {
    expect((layout(riddle, PANEL).own as LaidStream).views).toBeNull();
    const still = sceneOf({ stream: { ...river, view: "water" } });
    const at = laid(seenOf(still));
    expect([at.texts("view-on"), at.texts("button-face")]).toEqual([["From the water"], []]);
    const hosted = layout(key, PANEL, true);
    expect(hosted.height).toBeLessThan(layout(key, PANEL).height - 30);
    expect(targetsOf(seenOf(key), hosted)).toEqual([]);
    expect(layout(fork, PANEL).height).toBeLessThanOrEqual(310);
  });
});

describe("a tap", () => {
  const act = (part: string, ...made: Move[]) =>
    streamPanel.act(seenOf(key, made), part, undefined, "en");

  test("on the button runs the step, short of it to the turn and to the meeting", () => {
    expect(act("minute")).toEqual({ move: minute(5) });
    expect(act("minute", minute(13))).toEqual({ move: minute(2) });
    expect(act("minute", minute(28))).toEqual({ move: minute(2) });
    expect(laid(seenOf(key, [minute(14)])).texts("button-face")).toContain("+1 minute");
    const ru = (made: Move[]) => laid(seenOf(key, made), { lang: "ru" }).texts("button-face");
    expect([ru([])[1], ru([minute(13)])[1], ru([minute(14)])[1]]).toEqual([
      ...["+5 минут", "+2 минуты", "+1 минута"],
    ]);
  });

  test("past the meeting is told they are together", () => {
    expect(act("minute", minute(30))).toEqual({ move: minute(5) });
    expect(refused(key, "met", "en")).toBe("They are together again.");
    expect(refused(key, "same", "ru")).toBe("");
    expect(streamPanel.words(key, "ru")).toEqual(["Они снова вместе."]);
    expect(streamPanel.words(riddle, "ru")).toEqual([]);
  });

  test("on the switch turns to the other view, and on a number chooses it", () => {
    expect(act("view")).toEqual({ move: fromWater });
    expect(act("view", fromWater)).toEqual({ move: { view: "bank" } });
    expect(streamPanel.act(seenOf(riddle), "number-5", undefined, "en")).toEqual({
      move: { choose: 5 },
    });
    expect([
      standingParts(seenOf(key), fromWater, {}),
      standingParts(seenOf(key), minute(5), {}),
      standingParts(seenOf(riddle), { choose: 5 }, {}),
    ]).toEqual([["view"], ["minute"], ["number-5"]]);
    expect([streamPanel.buttons(key), streamPanel.buttons(riddle)]).toEqual([
      ["view", "minute"],
      [],
    ]);
    expect([streamPanel.label(key, "en"), streamPanel.label(riddle, "en")]).toEqual([
      "A river with its stream and all that goes along it.",
      "A river with its stream and numbers to choose among.",
    ]);
  });

  test("says the minutes, the view or the number it made", () => {
    const says = (scene: typeof key, move: Move) => {
      const seen = seenOf(scene, [move]);
      const { l, parts } = laid(seen);
      return streamPanel.told(seen, l, move, [...parts.values()], "en").words;
    };
    expect(says(key, minute(20))).toBe("minutes, out 15. minutes, back 5. minutes, in all 20 min");
    expect(says(key, fromWater)).toBe("from where the river is seen, From the water");
    expect(says(riddle, { choose: 5 })).toMatch(/^5/);
  });
});

describe("the showings", () => {
  const answer = (goal: unknown) => {
    const input = { stream: river, moves: ["minute", "view"], goal };
    const seen = seenOf(sceneOf(input));
    return laid(seen, { showing: shownBy(seen, input, "answer") });
  };

  test.each([
    ["pace", "Stream: 30 m a minute →"],
    ["metres", "900 m"],
    ["back", "back 15"],
    ["all", "in all 30 min"],
  ])("of %s draw the meeting and write it in green", (of, says) => {
    const at = answer({ finds: of });
    expect(at.texts("answer")).toEqual([says]);
    expect(at.answers()).toEqual([of]);
    expect(at.look("all")).toContain("30");
  });

  test("of the meeting and of a view ring the minutes and the switch", () => {
    expect(answer({ meet: true }).answers()).toEqual(["all"]);
    const seen = answer({ seen: { view: "water", minute: 15 } });
    expect([seen.answers(), seen.texts("view-on")]).toEqual([["view"], ["From the water"]]);
    expect(seen.look("all")).toBe("in all 15 min");
  });

  test("of a number nobody plays to are shown all the same", () => {
    const input = { stream: river, goal: { finds: "pace" } };
    const seen = seenOf(sceneOf(input));
    expect(laid(seen, { showing: shownBy(seen, input, "answer") }).texts("answer")).toHaveLength(1);
  });

  test("of the next move ring the button and the minutes it adds to", () => {
    const input = { stream: river, moves: ["minute", "view"], goal: { meet: true } };
    const seen = seenOf(sceneOf(input));
    const over = { ...PLAIN, showing: shownBy(seen, input, "next") };
    const ids = showingMarks(seen, layout(seen.scene, PANEL), over).map(({ id }) => id);
    expect(ids).toEqual(["minute", "all"]);
  });
});

test("the river runs every minute of a move and turns from view to view, at once taken back", () => {
  const [start, later] = [seenOf(key), seenOf(key, [minute(5)])];
  const run = motion(key, start, later);
  expect(run?.path).toEqual([0, 1, 2, 3, 4, 5].map((n) => [n, 0]));
  expect(motion(key, later, start)).toBeUndefined();
  const water = seenOf(key, [minute(5), fromWater]);
  const turn = motion(key, later, water);
  expect(turn?.path).toEqual([
    [5, 0],
    [5, 1],
  ]);
  const half = laid(water, { moment: momentAt(turn as never, 0.5, true) });
  expect(half.items.length).toBeGreaterThan(20);
  const other = seenOf(riddle, [{ choose: 5 }]);
  expect(motion(riddle, seenOf(riddle), other)).toBeUndefined();
});
