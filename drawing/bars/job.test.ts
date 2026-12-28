// The panel of a job of bars in Node, at every state the scene vectors reach and at the widths a
// panel is tried at: the parts it reports are the kind's, less those of a cut no one made;
// everything lies within the panel, and a move moves nothing that stood; every target is a finger's
// size and no two overlap; what each does on the strip, and what one undoes; hours supposed and the
// answer; what a tap plays; what a step hides and the host's touches leave out; and the words in
// both languages, in which no number stands below zero.
import { describe, expect, test } from "vitest";
import type { JobScene, JobState } from "../../kinds/bars/job.ts";
import { parts } from "../../kinds/bars/parts.ts";
import { reckon } from "../cards/picture.ts";
import type { Box } from "../frame.ts";
import { type JobLayout, jobLayout } from "./job.ts";
import { jobPanel } from "./jobShown.ts";
import { type ModeShowing, modeAnswer } from "./modePanel.ts";
import { LEAST } from "./strips.ts";
import { jobVectors, namedJob, overlap, WIDTHS, within } from "./vectors.fixture.ts";

const langs = ["en", "ru"] as const;
const laid = (scene: JobScene, state: JobState, width: number, hidden: string[] = []) =>
  jobLayout(scene, state, width, { lang: "en", hidden });
const every = jobVectors.flatMap(({ file, scene, states }) =>
  WIDTHS.map((width) => [file, width, scene, states] as const),
);
const looks = (l: JobLayout, scene: JobScene, showing?: ModeShowing) =>
  new Map(jobPanel.reported(l, scene, showing, "en").map((p) => [p.id, `${p.label} | ${p.look}`]));
const figures = (l: JobLayout, look: string, showing?: ModeShowing) =>
  jobPanel.figures(l, showing).filter(({ drawn }) => drawn.look === look);
const played = (cut: number, hours: number): JobState => ({ cut, hours });
const hours = namedJob("job-hours");
const first = namedJob("job-first");
const both = namedJob("job-both");
const fork = namedJob("job-suppose");
const three = namedJob("job-three");
const drain = namedJob("job-drain");
const late = namedJob("job-late");

describe("the panel of a job", () => {
  test.each(every)(
    "reports the kind's parts, within itself, of %s at %i",
    (_f, width, scene, states) => {
      const order = parts(scene);
      const always = order.filter(({ of }) => of !== "job-part").map(({ id }) => id);
      for (const state of states) {
        for (const lang of langs) {
          const l = jobLayout(scene, state, width, { lang });
          const reported = jobPanel.reported(l, scene, undefined, lang);
          const now = reported.map(({ id }) => id);
          expect(order.map(({ id }) => id).filter((id) => now.includes(id))).toEqual(now);
          expect(now).toEqual(expect.arrayContaining(always));
          const panel = { x: 0, y: 0, width: l.width, height: l.height };
          for (const { id, box, label, look } of reported) {
            expect(within(box, panel), `${id} ${JSON.stringify(box)}`).toBe(true);
            expect(`${label} ${look}`, id).not.toMatch(/[{}]|undefined|[-−–]\s*\d/);
          }
          for (const { drawn, room } of jobPanel.figures(l, undefined)) {
            if (!("text" in drawn)) continue;
            expect(drawn.text).not.toMatch(/[{}]|undefined|[-−–]\s*\d/);
            if (room === undefined) continue;
            expect(drawn.x + room, drawn.text).toBeLessThanOrEqual(width);
            expect(reckon(drawn.text) * drawn.size * 0.85).toBeLessThanOrEqual(room + 1e-6);
          }
        }
      }
    },
  );

  test.each(every)(
    "moves nothing that stood as the learner plays %s at %i",
    (_f, width, scene, states) => {
      const fixed = (state: JobState) => {
        const l = laid(scene, state, width);
        return {
          height: l.height,
          workers: l.workers,
          strip: [l.strip.x, l.strip.y],
          asked: l.asked?.words,
          controls: [...l.cards, ...(l.counter?.steps ?? []), ...l.options].map(({ box }) => box),
        };
      };
      const [start] = states;
      for (const state of states) expect(fixed(state)).toEqual(fixed(start ?? {}));
    },
  );

  test.each(every)("gives every target a finger's size, apart, in %s at %i", (_f, width, scene) => {
    const targets = jobPanel.targets(laid(scene, {}, width));
    targets.forEach(({ id, box }, i) => {
      expect(box.width, id).toBeGreaterThanOrEqual(LEAST);
      expect(box.height, id).toBeGreaterThanOrEqual(LEAST);
      for (const other of targets.slice(i + 1)) {
        expect(overlap(box, other.box), `${id} ${other.id}`).toBe(false);
      }
    });
  });

  test("keeps the scenes of the lesson within what a phone and an iPad show under a statement", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of jobVectors) {
      expect(laid(scene, {}, 298).height, file).toBeLessThanOrEqual(340);
      expect(laid(scene, {}, 640).height, file).toBeLessThanOrEqual(470);
    }
  });

  test("writes when one starts on a line of its own where one line is too small for both", () => {
    const lines = (width: number) => laid(late, {}, width).workers[1]?.words.map((l) => l.text);
    expect(lines(640)).toEqual(["Second digger: all in 15 days, starts 5 days later"]);
    expect(lines(298)).toEqual(["Second digger: all in 15 days", "starts 5 days later"]);
    expect(looks(laid(late, {}, 298), late).get("worker-2")).toMatch(/15 days, starts 5 days/);
  });

  test("writes what each does in a type a child reads, on a phone and with the longest name", () => {
    const [first, second] = late.workers as [JobScene["workers"][number], JobScene["workers"][0]];
    for (const label of ["Drain", "Сток", "Второй рабочий", "Нижний сток бака"]) {
      for (const drains of [false, true]) {
        for (const later of [0, 2]) {
          const scene = { ...late, workers: [first, { ...second, label, drains, late: later }] };
          for (const lang of langs) {
            for (const unit of ["hour", "minute", "day"] as const) {
              const { workers } = jobLayout({ ...scene, unit }, {}, 298, { lang });
              for (const { text, size } of workers.flatMap(({ words }) => words)) {
                expect(size, text).toBeGreaterThanOrEqual(10.5);
              }
            }
          }
        }
      }
    }
  });

  test("writes a word less before many cards on a phone", () => {
    const words = langs.map((lang) => jobLayout(three, {}, 298, { lang }).cutWords?.text);
    expect(words).toEqual(["Cut into", "На"]);
  });
});

describe("the strip of a job", () => {
  test("is one piece until it is cut, then has the parts of the cut", () => {
    const start = laid(hours, {}, 298);
    expect([start.pieces, start.done, start.hours]).toEqual([[], [], []]);
    expect(looks(start, hours).get("job")).toBe("Tank | not cut");
    const { pieces, strip, cards } = laid(hours, played(12, 0), 298);
    expect(pieces).toHaveLength(12);
    for (const { width } of pieces) expect(width * 12).toBeCloseTo(strip.width);
    expect(cards.filter(({ on }) => on).map(({ n }) => n)).toEqual([12]);
    expect(laid(first, {}, 298).pieces).toHaveLength(12);
  });

  test("shows what each did, hour by hour, each hour in its frame", () => {
    const l = laid(hours, played(12, 2), 640);
    expect(l.done.map(({ worker }) => worker)).toEqual([0, 0, 0, 1, 0, 0, 0, 1]);
    expect(l.by).toHaveLength(8);
    expect(l.hours.map(({ width }) => Math.round((width * 12) / l.strip.width))).toEqual([4, 4]);
    // The second and the third are told apart by strokes too, not by a colour alone.
    expect(figures(l, "strip-hatch")).toHaveLength(2 + 1);
    const now = looks(l, hours);
    expect(now.get("job")).toBe("Tank | parts: 12, done: 8");
    expect(now.get("job-4")).toBe("part 4 of the job | done by: Second pump");
    expect(now.get("job-9")).toBe("part 9 of the job | not done");
    const all = laid(three, played(30, 1), 640);
    expect(all.done.map(({ worker }) => worker)).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 2, 2]);
    expect(figures(all, "strip-unit job-3")).toHaveLength(1 + 2);
  });

  test("draws those named by their colours in them, on the sample and on the strip", () => {
    const named = namedJob("work-rate-knitted-fair-blanket");
    const l = laid({ ...named, into: 24, hours: true }, { hours: 2 }, 298);
    expect(figures(l, "strip-unit green")).toHaveLength(1 + 2);
    expect(figures(l, "strip-unit yellow")).toHaveLength(1 + 4);
    // The second keeps the strokes of its place, whatever its colour.
    expect(figures(l, "strip-hatch")).toHaveLength(1 + 4);
    expect(figures(l, "strip-unit job-1")).toEqual([]);
  });

  test("takes from the end what one undoes, dashed for the hour it was undone in", () => {
    const l = laid(drain, { hours: 1 }, 298);
    expect(l.done).toHaveLength(2);
    expect(l.undone?.x).toBeCloseTo((l.pieces[2]?.x ?? 0) as number);
    expect(l.undone?.width).toBeCloseTo((l.pieces[2]?.width ?? 0) as number);
    expect(figures(l, "strip-undone")).toHaveLength(1);
    expect(figures(l, "strip-gone")).toHaveLength(1);
    expect(laid(drain, { hours: 0 }, 298).undone).toBeNull();
    // At the end the drain takes what stood past the strip, which has no room to show it.
    expect(laid(drain, { hours: 6 }, 298).undone).toBeNull();
  });

  test("shows nothing of a late one before it starts", () => {
    const workers = (n: number) => laid(late, { hours: n }, 298).done.map(({ worker }) => worker);
    expect(new Set(workers(5))).toEqual(new Set([0]));
    expect(workers(6).slice(-2)).toEqual([1, 1]);
    expect(laid(late, { hours: 8 }, 298).by).toHaveLength(30);
  });
});

describe("hours supposed on a job", () => {
  const supposed = (scene: JobScene, asked: number, more: JobState = {}) =>
    laid(scene, { ...more, supposed: { asked }, chosen: null }, 298);

  test("run past the end of the strip, or leave parts of it, ringed", () => {
    const past = supposed(fork, 12);
    expect(past.broken?.past).toBe(true);
    expect(past.strip.width + (past.broken?.box.width ?? 0)).toBeCloseTo(288);
    expect(looks(past, fork).get("job")).toMatch(/, past the end$/);
    const short = supposed(fork, 5);
    expect(short.broken?.past).toBe(false);
    expect((short.broken?.box.width ?? 0) * 24).toBeCloseTo(288 * 9);
    expect(looks(short, fork).get("job")).toMatch(/, not done in this time$/);
    expect(looks(short, fork).get("asked")).toBe("Hours: | 5, if so");
    const fits = supposed(fork, 8);
    expect([fits.broken, fits.strip.width]).toEqual([null, 288]);
    // Of parts past what the scene ever cuts it reports none.
    expect(looks(fits, fork).has("job-1")).toBe(false);
  });

  test("past what the room shows end open, with dots, and never as a time drawn whole does", () => {
    // Twice the strip on a phone, whose parts would be too narrow to tell apart in more of it.
    const twice = supposed(fork, 16);
    expect([twice.strip.width, twice.broken?.open]).toEqual([144, false]);
    expect(figures(twice, "run")).toEqual([]);
    for (const asked of [18, 36, 10_000]) {
      const l = supposed(fork, asked);
      expect(l.strip.width).toBeCloseTo(136);
      expect(l.broken?.open).toBe(true);
      const { x, width } = (l.broken as { box: Box }).box;
      const dots = figures(l, "run").flatMap(({ drawn }) => (drawn.el === "circle" ? [drawn] : []));
      expect(dots).toHaveLength(3);
      for (const { cx, r } of dots) {
        expect(cx - r).toBeGreaterThan(x + width);
        expect(cx + r).toBeLessThanOrEqual(298 - 5);
      }
    }
  });

  test("show up to four strips where their parts stay wide enough", () => {
    const state = (asked: number): JobState => ({ supposed: { asked }, chosen: null });
    const strips = (asked: number) => {
      const { strip, broken } = laid(fork, state(asked), 640);
      return (strip.width + (broken?.box.width ?? 0)) / strip.width;
    };
    for (const [asked, times] of [
      [18, 2.25],
      [32, 4],
      [36, 4],
    ] as const) {
      expect(strips(asked)).toBeCloseTo(times);
    }
    expect(laid(fork, state(32), 640).broken?.open).toBe(false);
    expect(laid(fork, state(36), 640).broken?.open).toBe(true);
  });

  test("stand on the learner's own cut where everyone does whole parts of it", () => {
    const scene = { ...hours, suppose: true };
    expect(supposed(scene, 3, { cut: null }).pieces).toHaveLength(12);
    expect(supposed(scene, 3, { cut: 8 }).pieces).toHaveLength(12);
    const wide = { ...scene, cuts: [12, 24] };
    expect(supposed(wide, 3, { cut: 24 }).pieces).toHaveLength(24);
    expect(supposed(drain, 3).pieces).toHaveLength(12);
  });
});

describe("a tap on a job", () => {
  test("goes on from the learner's own hours while a time is supposed", () => {
    const spent = (state: JobState) =>
      laid({ ...hours, suppose: true }, state, 298).counter?.steps.map((step) => step.spent);
    expect(spent({ cut: 12, hours: 0, supposed: { asked: 2 } })).toEqual([true, false]);
    expect(spent({ cut: 12, hours: 3, supposed: { asked: 2 } })).toEqual([false, true]);
  });

  test("on a card cuts, on a button plays an hour, faint where there is no going on", () => {
    const targets = jobPanel.targets(laid(three, {}, 298));
    expect(targets.map(({ id, move }) => [id, move])).toEqual([
      ...[6, 10, 15, 20, 30, 36].map((n) => [`slice-${n}`, { slice: n }]),
      ["hour-back", { hour: -1 }],
      ["hour", { hour: 1 }],
      ...[3, 10, 31].map((n) => [`option-${n}`, { choose: `${n}` }]),
    ]);
    for (const { id, move } of targets) {
      if (move !== null) expect(jobPanel.tapped(move)).toEqual([id]);
    }
    expect(jobPanel.tapped({ suppose: { asked: 5 } })).toEqual([]);
    expect(jobPanel.buttons(three)).toHaveLength(8);
    const l = laid(three, {}, 298);
    expect(targets.slice(5, 9).map((target) => jobPanel.echoed(target, l))).toEqual([
      ...["job", "job", "job", "option-3"],
    ]);
    const spent = (n: number) =>
      laid(hours, played(12, n), 298).counter?.steps.map((step) => step.spent);
    expect([spent(0), spent(1), spent(3)]).toEqual([
      [true, false],
      [false, false],
      [false, true],
    ]);
  });

  test("is refused in words that say whose parts are no whole number, each kept room for", () => {
    for (const lang of langs) {
      const all = jobPanel.refusals(three, lang);
      expect(all).toHaveLength(6);
      for (const reason of ["not-cut", "not-begun", "all-done", "not-whole-1", "not-whole-3"]) {
        expect(all).toContain(jobPanel.refusal(reason, lang, three));
      }
      expect(jobPanel.refusals(fork, lang)).toEqual([]);
    }
    expect(jobPanel.refusal("not-whole-2", "en", hours)).toBe(
      "Second pump: not a whole number of parts.",
    );
    expect(jobPanel.refusal("no-option", "en", hours)).toBe("That tap is not allowed.");
    expect(langs.map((lang) => jobPanel.said(lang).panel)).toEqual([
      "A job as one strip, and what each does in it.",
      "Работа одной полоской и доля каждого в ней.",
    ]);
  });
});

describe("what a step hides of a job", () => {
  test("is not laid and moves nothing shown", () => {
    const boxes = new Map(
      jobPanel.reported(laid(three, {}, 298), three, undefined, "en").map((p) => [p.id, p.box]),
    );
    for (const hidden of [["asked"], ["slice-6"], ["hour-back"], ["hours"], ["option-3"]]) {
      const shown = jobPanel.reported(laid(three, {}, 298, hidden), three, undefined, "en");
      expect(shown.map(({ id }) => id)).toEqual(
        [...boxes.keys()].filter((id) => !hidden.includes(id)),
      );
      for (const { id, box } of shown) expect(box).toEqual(boxes.get(id));
    }
    const bare = laid(hours, {}, 298, ["asked"]);
    expect([bare.asked, bare.counter?.words?.text]).toEqual([null, "Hours:"]);
    const buttons = ["slice-4", "slice-8", "slice-12", "slice-16", "hour-back", "hours", "hour"];
    const none = laid(hours, {}, 298, [...buttons, "asked"]);
    expect([none.cards, none.cutWords]).toEqual([[], null]);
    expect(none.height).toBeLessThan(laid(hours, {}, 298).height - 60);
    const hosted = jobLayout(three, {}, 298, { lang: "en", hosted: true });
    expect(jobPanel.targets(hosted).map(({ id }) => id)).toEqual(
      [3, 10, 31].map((n) => `option-${n}`),
    );
    expect(hosted.counter?.count?.n).toBe(0);
  });
});

describe("what the panel of a job says", () => {
  test("is who does it, the buttons, the hours and what is asked, in the unit of the time", () => {
    const now = looks(laid(three, played(30, 2), 640), three);
    expect(now.get("worker-1")).toBe(`${three.workers[0]?.label}: all in 6 min | `);
    expect(now.get("asked")).toBe("Minutes: | asked");
    expect(now.get("slice-30")).toBe("cut the strip into 30 equal parts | stands now");
    expect(now.get("hours")).toBe("the time played | 2");
    expect(now.get("hour")).toBe("one minute on | ");
    expect(now.get("hour-back")).toBe("one minute back | ");
    const asked = (scene: JobScene) =>
      langs.map((lang) => jobLayout(scene, {}, 640, { lang }).asked?.words.text);
    expect(asked(first)).toEqual(["First pump, in an hour of 12:", "First pump, за час из 12:"]);
    expect(asked(both)).toEqual(["Together, in an hour of 12:", "Вместе, за час из 12:"]);
    expect(asked({ ...both, unit: "day" })[1]).toBe("Вместе, за день из 12:");
    const day = {
      ...late,
      workers: [{ label: "A", alone: 1, drains: false, late: 0, color: null }],
    };
    expect(laid(day, {}, 640).workers[0]?.words[0]?.text).toBe("A: all in 1 day");
    expect(looks(laid(drain, {}, 640), drain).get("job")).toBe("the job | parts: 12, done: 0");
  });

  test("is the answer in the place of the one asked", () => {
    for (const scene of [first, both, fork, three]) {
      const shown = modeAnswer(scene, "asked", []) as ModeShowing;
      const l = laid(scene, {}, 298);
      const green = figures(l, "brace-number answer", shown).map(({ drawn }) =>
        "text" in drawn ? drawn.text : "",
      );
      expect(green).toEqual([String(scene.answer)]);
      expect(looks(l, scene, shown).get("asked")).toMatch(
        new RegExp(`asked, the answer: ${scene.answer}$`),
      );
    }
  });
});
