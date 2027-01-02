// Beads of three colours as the panel lays and plays them: the trays with their numbers, the gaps
// and what is left of them, the log and its last lines, two ways, the taps with what the panel says
// of them, the showings, and the motion of a change.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import type { LaidCounters } from "./countersLayout.ts";
import { countersPanel } from "./countersShown.ts";
import { movedSaid, refused } from "./gesture.ts";
import { layout } from "./layout.ts";
import { momentAt, motion } from "./motion.ts";
import { laid, shownBy } from "./own.fixture.ts";
import { showingMarks, standingParts, targetsOf } from "./shown.ts";
import { beads, PANEL, PLAIN, sceneOf, seenOf, textsOf } from "./vectors.fixture.ts";

const key = beads("invariants-6-key");
const written = beads("invariants-6-key-rests");
const ways = beads("invariants-6-fork-ways");
const change = (a: string, b: string) => ({ change: [a, b] }) as Move;
const rest = (gap: number, is: number): Move => ({ rest: { gap, is } });
/** The input of a vector's scene, as its maker gives it. */
const input = {
  counters: {
    colors: [
      { color: "red", count: 2 },
      { color: "yellow", count: 4 },
      { color: "blue", count: 9 },
    ],
    gaps: true,
    rests: true,
  },
  moves: ["rest"],
  goal: { rests: true },
};

describe("the picture", () => {
  test("lays each colour's beads in its tray, the gaps and what is left of them", () => {
    const at = laid(seenOf(key));
    expect(at.texts("num").slice(0, 9)).toEqual(["2", "4", "9", "2", "5", "7", "2", "2", "1"]);
    expect(at.texts("caption")).toEqual(["the gaps", "left over when shared by 3"]);
    expect([at.look("color-blue"), at.look("gap-2"), at.look("rest-3")]).toEqual(["9", "5", "1"]);
    expect(at.parts.get("gap-2")?.label).toBe("gap yellow – blue");
    const after = laid(seenOf(key, [change("red", "yellow")]), { lang: "ru" });
    expect(after.texts("num").slice(0, 9)).toEqual(["1", "3", "11", "2", "8", "10", "2", "2", "1"]);
    expect(after.texts("caption")).toEqual(["разности", "остаток от деления на 3"]);
  });

  test("shares the gap by two where a move gives one bead", () => {
    const one = sceneOf({
      counters: { ...input.counters, gives: 1 },
    });
    expect(laid(seenOf(one)).texts("caption")).toEqual(["the gaps", "left over when shared by 2"]);
  });

  test("keeps within the height of a phone's sheet and of an iPad's, whatever the log holds", () => {
    expect(layout(key, PANEL).height).toBeLessThanOrEqual(350);
    expect(layout(ways, PANEL).height).toBeLessThanOrEqual(350);
    expect(layout(key, 640).height).toBeLessThanOrEqual(510);
    expect(layout(ways, 640).height).toBeLessThanOrEqual(470);
  });

  test("has room in every tray for all the beads, so that none moves as they change", () => {
    const { own } = layout(key, PANEL);
    const { trays } = own as LaidCounters;
    expect(trays.map((tray) => tray.beads.length)).toEqual([15, 15, 15]);
    // Beads nobody changes need no more room than the most of them.
    const still = layout(beads("invariants-6-own-last"), PANEL).own as LaidCounters;
    expect(still.trays[0]?.beads).toHaveLength(6);
  });

  test("asks a gap and a rest a step hides, and reports no part of them", () => {
    const at = laid(seenOf(key), { hidden: new Set(["gap-1", "rest-2", "log.0.red"]) });
    expect(at.texts("asked")).toEqual(["?", "?", "?"]);
    expect([at.parts.has("gap-1"), at.parts.has("rest-2"), at.parts.has("log.0.red")]).toEqual([
      false,
      false,
      false,
    ]);
    expect(at.look("log.0")).toBe("?, 4, 9");
  });
});

describe("the log", () => {
  const round = [change("red", "yellow"), change("red", "blue"), change("yellow", "blue")];

  test("writes the two that went, those that came and how many are left", () => {
    const at = laid(seenOf(key, [round[0] as Move]));
    expect(at.look("log")).toBe("1");
    expect(at.look("log.1")).toBe("red, yellow → blue, blue; 1, 3, 11");
    expect(at.look("log.1.pair")).toBe("red, yellow → blue, blue");
    expect(at.parts.get("log.1.blue")).toMatchObject({ label: "line 1, blue", look: "11" });
    expect(at.look("log.2")).toBe("");
  });

  test("tints the line beads came back to, and says so", () => {
    const seen = seenOf(key, round);
    const { l, items, parts } = laid(seen);
    const tints = items.filter((item) => "look" in item && item.look === "row-same");
    expect(tints).toHaveLength(2);
    const said = countersPanel.told(seen, l, round[2] as Move, [...parts.values()], "en");
    expect(said).toEqual({ words: expect.stringContaining("0"), seen: true });
    const first = seenOf(key, round.slice(0, 1));
    const plain = laid(first);
    expect(
      countersPanel.told(first, plain.l, round[0] as Move, [...plain.parts.values()], "en"),
    ).toEqual({ words: expect.stringContaining("1, 3, 11"), seen: false });
  });

  test("keeps the last lines in sight once they are more than its room", () => {
    const long = [...round, ...round, ...round].slice(0, 8);
    const at = laid(seenOf(key, long));
    expect(at.texts("log-n")).toEqual(["4", "5", "6", "7", "8"]);
    expect(at.look("log")).toBe("8");
  });

  test("fills each of two ways' logs once it is laid, the two that went alone", () => {
    const start = laid(seenOf(ways));
    expect(start.texts("log-n")).toEqual(["0", "0"]);
    expect(start.texts("num").slice(0, 3)).toEqual(["1", "2", "8"]);
    const red = laid(seenOf(ways, [{ lay: "red" }]));
    expect(red.look("way-red")).toBe("8");
    expect(red.texts("num").slice(0, 3)).toEqual(["11", "0", "0"]);
    expect(targetsOf(seenOf(ways, [{ lay: "red" }]), red.l).map(({ id }) => id)).toEqual([
      "way-blue",
    ]);
    expect(countersPanel.label(ways, "ru")).toBe("Два способа менять бусины, рядом.");
    expect(countersPanel.label(key, "en")).toContain("three colours");
  });
});

describe("a tap", () => {
  const seen = seenOf(key);
  const act = (part: string, chosen?: string, at = seen) =>
    countersPanel.act(at, part, chosen, "en");

  test("on a colour and then on another changes a bead of each", () => {
    expect(act("color-red")).toEqual({
      choose: "color-red",
      says: "Which colour goes with it? Tap it.",
    });
    expect(act("color-blue", "color-red")).toEqual({ move: change("red", "blue") });
    expect(act("color-red", "color-red")).toEqual({ choose: undefined, says: "" });
    expect(standingParts(seen, change("red", "blue"), {})).toEqual(["color-red", "color-blue"]);
  });

  test("on a colour with no bead left says so, and keeps the one chosen", () => {
    const none = seenOf(key, [change("red", "yellow"), change("red", "blue")]);
    expect(act("color-red", "color-blue", none)).toEqual({
      choose: "color-blue",
      says: "There are none of this colour left.",
    });
    expect(refused(key, "none-left", "en")).toBe("");
  });

  test("on the box of a rest writes nought, then one more, and nought after the last", () => {
    const at = (is: number) => seenOf(written, [rest(2, is)]);
    const first = countersPanel.act(seenOf(written), "rest-2", undefined, "en");
    expect(first).toEqual({ move: rest(2, 0) });
    expect(countersPanel.act(at(0), "rest-2", undefined, "en")).toEqual({ move: rest(2, 1) });
    expect(countersPanel.act(at(2), "rest-2", undefined, "en")).toEqual({ move: rest(2, 0) });
    expect(standingParts(seenOf(written), rest(3, 1), {})).toEqual(["rest-3"]);
    const { l, parts, texts } = laid(at(2));
    expect(texts("asked")).toEqual(["?", "?"]);
    expect(countersPanel.told(at(2), l, rest(2, 2), [...parts.values()], "en").words).toContain(
      "left over when shared by 3",
    );
    expect(countersPanel.buttons(key)).toEqual([]);
  });

  test("on a way lays it, and what is said is its part", () => {
    expect(countersPanel.act(seenOf(ways), "way-red", undefined, "en")).toEqual({
      move: { lay: "red" },
    });
    const after = seenOf(ways, [{ lay: "red" }]);
    const { l, parts } = laid(after);
    expect(countersPanel.told(after, l, { lay: "red" }, [...parts.values()], "en").words).toBe(
      "Yellow and blue first, 8",
    );
    expect(standingParts(after, { lay: "red" }, {})).toEqual(["way-red"]);
    expect(countersPanel.words(ways, "en")).toEqual([]);
  });

  test("is made by the other kinds' words alone elsewhere", () => {
    const jugs = movedSaid(seenOf(key), layout(key, PANEL).logs[0] as never, [], "en");
    expect(jugs.seen).toBe(false);
  });
});

describe("the showings", () => {
  test("write every rest in green and ring its box", () => {
    const at = laid(seenOf(written), { showing: shownBy(seenOf(written), input, "answer") });
    expect(at.texts("answer")).toEqual(["2", "2", "1"]);
    expect(at.answers()).toEqual(["rest-1", "rest-2", "rest-3"]);
  });

  test("lay the lines still to make, and ring the colours that can be alone", () => {
    const riddle = {
      ...input.counters,
      colors: input.counters.colors.map((c) => ({ ...c, count: c.color === "blue" ? 4 : 1 })),
    };
    const raw = { counters: riddle, moves: ["change"], goal: { alone: true } };
    const seen = seenOf(sceneOf(raw));
    const at = laid(seen, { showing: shownBy(seen, raw, "answer") });
    expect(at.texts("answer")).toEqual(["0", "0", "6"]);
    expect(at.answers()).toEqual(["log.1"]);
    const next = { ...PLAIN, showing: shownBy(seen, raw, "next") };
    expect(showingMarks(seen, at.l, next).map(({ id }) => id)).toEqual([
      "color-red",
      "color-yellow",
    ]);
    const few = riddle.colors.map((c) => ({ ...c, count: c.color === "blue" ? 3 : 2 }));
    const which = { counters: { ...riddle, colors: few }, goal: { alone: "which" } };
    const fork = seenOf(sceneOf(which));
    const answer = shownBy(fork, which, "answer");
    expect(answer.answer?.path).toEqual([]);
    expect(laid(fork, { showing: answer }).answers()).toEqual(["color-blue"]);
  });
});

describe("the motion", () => {
  test("takes the two to the third colour's tray, and none where a move is taken back", () => {
    const [before, after] = [seenOf(key), seenOf(key, [change("red", "yellow")])];
    const run = motion(key, before, after);
    expect(run?.path).toEqual([[0], [1]]);
    expect(motion(key, after, before)).toBeUndefined();
    const l = layout(key, PANEL);
    const shown = (share: number) => {
      const moment = momentAt(run as never, share, false);
      return laid(after, { moment });
    };
    expect(textsOf(shown(0.5).items, "log-n")).toEqual(["0", "1"]);
    const [tray] = (l.own as LaidCounters).trays;
    const under = (tray?.box.y ?? 0) + 90;
    const beadsIn = (share: number) =>
      shown(share).items.filter((item) => "figures" in item && item.box.y < under).length;
    expect(beadsIn(0.5)).toBe(15);
    expect(beadsIn(1)).toBe(15);
  });

  test("goes through every line of a way laid", () => {
    const run = motion(ways, seenOf(ways), seenOf(ways, [{ lay: "blue" }]));
    expect([run?.way, run?.path.length]).toEqual(["blue", 4]);
  });
});
