// A usual day and today as the panel lays and plays them: what each road says, the numbers that
// follow the meeting, those asked, the buttons and their words, the showings and the motion.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import type { LaidDays } from "./daysLayout.ts";
import { daysPanel } from "./daysShown.ts";
import { refused } from "./gesture.ts";
import { layout } from "./layout.ts";
import { momentAt, motion } from "./motion.ts";
import { laid, shownBy } from "./own.fixture.ts";
import { showingMarks, standingParts, targetsOf } from "./shown.ts";
import { days, PANEL, PLAIN, sceneOf, seenOf } from "./vectors.fixture.ts";

const key = days("motion-6-key");
const late = days("motion-6-fork");
const riddle = days("motion-6-riddle");
const meet = (k: number): Move => ({ meet: k });
const told = { way: 20, usual: "14:00", walks: "13:20", sooner: 12, walker: "boy" };

describe("the picture", () => {
  test("writes what the meeting makes of today, and goes with it", () => {
    const start = laid(seenOf(key));
    expect(start.texts("caption")).toEqual([
      ...["a usual day", "14:00", "today", "on foot from 13:20", "14:00", "home as usual"],
    ]);
    const at = laid(seenOf(key, [meet(6)]));
    expect(at.texts("caption").slice(4)).toEqual(["13:54", "home 12 min sooner", "6 min"]);
    expect([at.look("clock"), at.look("sooner"), at.look("short")]).toEqual([
      ...["13:54", "home 12 min sooner", "6 min"],
    ]);
    const [far, near] = [start, at].map(({ parts }) => parts.get("car")?.box.x as number);
    expect(far).toBeGreaterThan(near as number);
  });

  test("tells a car that is late, and being home later", () => {
    const at = laid(seenOf(late, [meet(7)]), { lang: "ru" });
    expect(at.texts("caption")).toEqual([
      ...["обычный день", "8:00", "сегодня, позже на 24 мин", "пешком с 8:00", "8:17"],
      ...["дома на 10 мин позже", "7 мин"],
    ]);
    expect(laid(seenOf(late)).texts("caption")).toContain("home 24 min later");
  });

  test("asks what is not told where nobody plays to find it", () => {
    const clock = laid(seenOf(days("motion-6-key-clock")));
    expect(clock.texts("asked")).toEqual(["?", "? min"]);
    expect([clock.look("clock"), clock.look("short"), clock.look("undriven")]).toEqual([
      "",
      "",
      "",
    ]);
    const guess = laid(seenOf(riddle));
    expect(guess.texts("asked")).toEqual(["home ? min sooner"]);
    expect(guess.texts("caption")).toContain("5 min");
    // A picture with nothing to find tells all.
    expect(laid(seenOf(days("moves-days-look"))).texts("asked")).toEqual([]);
  });

  test("asks a number a step hides, and reports no part of it", () => {
    const at = laid(seenOf(key, [meet(6)]), { hidden: new Set(["sooner", "clock"]) });
    expect(at.texts("asked")).toEqual(["?", "home ? min sooner"]);
    expect([at.parts.has("sooner"), at.parts.has("clock"), at.parts.has("short")]).toEqual([
      ...[false, false, true],
    ]);
  });

  test.each(["en", "ru"] as const)(
    "keeps the minutes clear of the words beside them in %s",
    (lang) => {
      const scene = sceneOf({ days: told, moves: ["meet"], goal: { won: true } });
      for (let n = 1; n < 20; n++) {
        const seen = seenOf(scene, [meet(n)]);
        for (const showing of [
          null,
          shownBy(seen, { days: told, goal: { won: true } }, "answer"),
        ]) {
          const at = laid(seen, { lang, ...(showing && { showing }) });
          const [short, sooner] = [at.parts.get("short")?.box, at.parts.get("sooner")?.box];
          expect(short?.x, String(n)).toBeGreaterThan((sooner?.x ?? 0) + (sooner?.width ?? 0));
          expect((short?.x ?? 0) + (short?.width ?? 0)).toBeLessThanOrEqual(PANEL);
        }
      }
    },
  );

  test("names the two ends where the scene does", () => {
    const at = laid(seenOf(days("motion-6-own")));
    expect(at.texts("end-name")).toEqual(["home", "club"]);
    expect([at.parts.get("home")?.label, at.parts.get("school")?.label]).toEqual(["home", "club"]);
  });

  test("keeps within a phone's sheet, with no button nor its room where the host takes touches", () => {
    const [own, hosted] = [layout(key, PANEL), layout(key, PANEL, true)];
    expect(own.height).toBeLessThanOrEqual(310);
    expect(hosted.height).toBeLessThan(own.height - 30);
    expect([(hosted.own as LaidDays).farther, targetsOf(seenOf(key), hosted)]).toEqual([null, []]);
  });
});

describe("a tap", () => {
  const act = (part: string, k: number) =>
    daysPanel.act(seenOf(key, k === 0 ? [] : [meet(k)]), part, undefined, "en");

  test("on an arrow moves the place by a minute of the car's", () => {
    expect(act("farther", 5)).toEqual({ move: meet(6) });
    expect(act("nearer", 6)).toEqual({ move: meet(5) });
    expect(act("nearer", 0)).toEqual({
      choose: undefined,
      says: "The car turns here on a usual day.",
    });
    expect(standingParts(seenOf(key), meet(6), {})).toEqual(["farther"]);
    expect(standingParts(seenOf(key, [meet(6)]), meet(2), {})).toEqual(["nearer"]);
    expect(standingParts(seenOf(key), { minute: 1 }, {})).toEqual([]);
  });

  test("past the home or before the walk began is told why it does nothing", () => {
    expect(refused(key, "road-ends", "en")).toBe("The road ends here.");
    expect(refused(key, "not-out", "ru")).toBe("Пешком ещё никто не вышел.");
    expect(refused(key, "same", "en")).toBe("");
    expect(daysPanel.words(key, "en")).toHaveLength(3);
    expect(
      daysPanel.words(sceneOf({ days: { way: 9 }, moves: ["meet"] }) as never, "en"),
    ).toHaveLength(2);
    expect(daysPanel.words(riddle, "en")).toEqual([]);
  });

  test("says how soon they are home and when they met, or the number chosen", () => {
    const seen = seenOf(key, [meet(6)]);
    const { l, parts } = laid(seen);
    expect(daysPanel.told(seen, l, meet(6), [...parts.values()], "en")).toEqual({
      words: "when they are home, home 12 min sooner. where they meet, 13:54",
      seen: false,
    });
    expect(daysPanel.act(seenOf(riddle), "number-10", undefined, "en")).toEqual({
      move: { choose: 10 },
    });
    const chosen = seenOf(riddle, [{ choose: 10 }]);
    const guess = laid(chosen);
    expect(
      daysPanel.told(chosen, guess.l, { choose: 10 }, [...guess.parts.values()], "en").words,
    ).toMatch(/^10/);
    expect(standingParts(chosen, { choose: 10 }, {})).toEqual(["number-10"]);
    expect([daysPanel.buttons(key), daysPanel.buttons(riddle)]).toEqual([
      ["farther", "nearer"],
      [],
    ]);
    expect([daysPanel.label(key, "en"), daysPanel.label(riddle, "ru")]).toEqual([
      "The road of a usual day and, under it, the road today.",
      "Дорога в обычный день, дорога сегодня и числа на выбор.",
    ]);
  });
});

describe("the answer", () => {
  test.each([
    ["meet", "6 min", "short"],
    ["clock", "13:54", "clock"],
    ["foot", "on foot 34 min", "walker"],
    ["won", "6 + 6 = 12 min", "short"],
  ])("of %s draws the meeting and writes %s in green", (goal, says, part) => {
    const input = { days: told, moves: ["meet"], goal: { [goal]: true } };
    const seen = seenOf(sceneOf(input));
    const at = laid(seen, { showing: shownBy(seen, input, "answer") });
    expect(at.texts("answer")).toEqual([says]);
    expect(at.answers()).toEqual([part]);
    const still = { days: told, goal: { won: true } };
    const look = seenOf(sceneOf(still));
    expect(shownBy(look, still, "answer").answer?.path).toEqual([]);
  });

  test("is told the next minute by the arrow and the place they meet", () => {
    const input = { days: told, moves: ["meet"], goal: { meet: true } };
    const seen = seenOf(sceneOf(input));
    const over = { ...PLAIN, showing: shownBy(seen, input, "next") };
    const marks = showingMarks(seen, layout(seen.scene, PANEL), over);
    expect(marks.map(({ id }) => id)).toEqual(["farther", "meeting"]);
  });
});

test("the two go to the place a move brings them to, and at once where it is taken back", () => {
  const [before, after] = [seenOf(key), seenOf(key, [meet(6)])];
  const run = motion(key, before, after);
  expect(run?.path).toEqual([[0], [6]]);
  expect(motion(key, after, before)).toBeUndefined();
  const half = laid(after, { moment: momentAt(run as never, 0.5, true) });
  const x = (at: ReturnType<typeof laid>) =>
    at.items.flatMap((item) => ("figures" in item ? [Math.round(item.box.x)] : []));
  expect(x(half)).not.toEqual(x(laid(after)));
  expect(half.texts("caption")).toContain("13:54");
});
