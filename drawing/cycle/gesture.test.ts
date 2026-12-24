// What the learner's touch and keys mean on the panel of cycle: the targets in the keys' order — on
// a dial a clock to choose and the two buttons of a clock that turns, on a wheel the days to choose
// and «−1», «+1» and «+7», on a page or a strip those buttons alone —, each with its move; a
// lesson's next tap on the part its move acts on; what the panel says after a tap and at a
// refusal; and every target a finger's size on every scene vector of a dial, a wheel, a page and a
// strip at every width.
import { describe, expect, test } from "vitest";
import { tapIn } from "../panel.ts";
import { movedParts, pageTargets, reachIn, tapSaid, targets, wheelTargets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { datePegBox, laidDate, pageLayout } from "./page.ts";
import { pageHeldOf, pageShownParts } from "./pageShowing.ts";
import { heldOf, shownParts } from "./showing.ts";
import { refusal } from "./text.ts";
import {
  named,
  namedPage,
  namedWheel,
  PANEL,
  pages,
  vectors,
  WIDTHS,
  wheels,
} from "./vectors.fixture.ts";
import { wheelLayout } from "./wheel.ts";
import { wheelHeldOf, wheelShownParts } from "./wheelShowing.ts";

/** A hop on, which the scenes of one hop reach alike whatever it is. */
const oneOn = { hop: { by: 1 } };

describe("the key of the lesson", () => {
  const scene = named("cycle-lesson-key");
  const l = layout(scene, PANEL);

  test("taps A's two buttons, then the three clocks to choose, in the order of the rows", () => {
    const list = targets(l);
    expect(list.map((t) => [t.id, t.move])).toEqual([
      ["A-back", { hop: { clock: "A", by: -1 } }],
      ["A-on", { hop: { clock: "A", by: 1 } }],
      ["x", { choose: "x" }],
      ["y", { choose: "y" }],
      ["z", { choose: "z" }],
    ]);
    const y = l.clocks.find((c) => c.clock.id === "y");
    const middle = { x: y?.centre.x ?? 0, y: y?.centre.y ?? 0 };
    expect(tapIn(list, middle, middle)?.id).toBe("y");
    // An hour of A is the pen's: a touch there taps nothing.
    const nine = l.clocks[0]?.hours.find((h) => h.hour === 9)?.at ?? { x: 0, y: 0 };
    expect(tapIn(list, nine, nine)).toBeUndefined();
  });

  test("takes no tap nor cursor on a clock to choose the step hides", () => {
    const hiding = layout(scene, PANEL, ["y"]);
    expect(targets(hiding).map((t) => t.id)).toEqual(["A-back", "A-on", "x", "z"]);
    const y = l.clocks.find((c) => c.clock.id === "y");
    const middle = { x: y?.centre.x ?? 0, y: y?.centre.y ?? 0 };
    expect(tapIn(targets(hiding), middle, middle)).toBeUndefined();
    expect(targets(layout(scene, PANEL, ["x", "y", "z"])).map((t) => t.id)).toEqual([
      "A-back",
      "A-on",
    ]);
  });

  test("says the clock a tap acted on as it stands, or why the rules refused it", () => {
    const on = targets(l).find((t) => t.id === "A-on");
    if (on === undefined) throw new Error("A-on");
    const turnedOn = shownParts(l, heldOf(scene, { hops: { A: 1 }, chosen: null }), "en");
    expect(tapSaid(on, turnedOn, undefined, "en")).toBe("Clock A, 9:30, now 10:30");
    const chosen = shownParts(l, heldOf(scene, { hops: { A: 0 }, chosen: "y" }), "ru");
    const y = targets(l).find((t) => t.id === "y");
    if (y === undefined) throw new Error("y");
    expect(tapSaid(y, chosen, undefined, "ru")).toBe("Часы y, 1:30, выбраны");
    const reach = reachIn(scene, oneOn);
    expect(reach).toEqual({ hours: 12 });
    expect(tapSaid(on, turnedOn, "too-far", "en", reach)).toBe(
      "A whole turn from the start is as far as the clock goes.",
    );
    expect(tapSaid(on, turnedOn, "too-far", "ru", reach)).toBe(
      "Дальше целого оборота от начала часы не идут.",
    );
    expect(tapSaid(on, turnedOn, "not-turning", "en", reach)).toBe("That tap is not allowed.");
  });

  test("says of a clock that turns by minutes how far its scene lets it, in both languages", () => {
    const minutes = named("cycle-minutes-key");
    const [back, on] = targets(layout(minutes, PANEL));
    expect([back?.move, on?.move]).toEqual([
      { hop: { clock: "A", by: -1 } },
      { hop: { clock: "A", by: 1 } },
    ]);
    if (on === undefined) throw new Error("A-on");
    const near = reachIn(minutes, oneOn);
    expect(near).toEqual({ hours: 2 });
    expect(tapSaid(on, [], "too-far", "en", near)).toBe(
      "The clock goes no further than 2 hours from its start.",
    );
    expect(tapSaid(on, [], "too-far", "ru", near)).toBe(
      "Дальше двух часов от начала часы не идут.",
    );
    expect(refusal("too-far", "en", reachIn(named("cycle-minutes-within"), oneOn))).toBe(
      "The clock goes no further than 4 hours from its start.",
    );
    expect(refusal("too-far", "en", { hours: 1 })).toBe(
      "The clock goes no further than 1 hour from its start.",
    );
    expect(refusal("too-far", "ru", { hours: 1 })).toBe(
      "Дальше одного часа от начала часы не идут.",
    );
    expect(refusal("too-far", "ru", { hours: 11 })).toBe(
      "Дальше одиннадцати часов от начала часы не идут.",
    );
    expect(refusal("too-far", "en", { hours: 12 })).toBe(
      "A whole turn from the start is as far as the clock goes.",
    );
  });

  test("marks for a lesson's next tap the clock chosen, or the button that hops the way the clock turns", () => {
    expect(movedParts({ move: { choose: "y" } })).toEqual(["y"]);
    expect(movedParts({ move: { hop: { clock: "A", by: 4 } } })).toEqual(["A-on"]);
    expect(movedParts({ move: { hop: { clock: "T", by: -3 } } })).toEqual(["T-back"]);
    // A supposition is a fork's option's, no tap's.
    expect(movedParts({ move: { suppose: { clock: "T", by: -6, hour: "kept" } } })).toEqual([]);
  });
});

describe("a wheel that hops the peg and chooses a day, the key's scene with a tap on a day", () => {
  const scene = namedWheel("cycle-wheel-hop-and-choose");
  const l = wheelLayout(scene, PANEL);

  test("taps the days from the top, clockwise, then «−1», «+1» and «+7»", () => {
    const list = wheelTargets(scene, l);
    expect(list.map((t) => [t.id, t.move])).toEqual([
      ["mon", { choose: "mon" }],
      ["tue", { choose: "tue" }],
      ["wed", { choose: "wed" }],
      ["thu", { choose: "thu" }],
      ["fri", { choose: "fri" }],
      ["sat", { choose: "sat" }],
      ["sun", { choose: "sun" }],
      ["back", { hop: { by: -1 } }],
      ["on", { hop: { by: 1 } }],
      ["week", { hop: { by: 7 } }],
    ]);
    const tue = l.days[1]?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    const middle = { x: tue.x + tue.width / 2, y: tue.y + tue.height / 2 };
    expect(tapIn(list, middle, middle)?.id).toBe("tue");
    // A gap and the peg are the pen's: a touch there taps nothing.
    const peg = l.days[5]?.peg ?? { x: 0, y: 0 };
    expect(tapIn(list, peg, peg)).toBeUndefined();
  });

  test("says the peg after a hop, the day after a choice, or why the rules refused the hop", () => {
    const [week, on] = [9, 8].map((i) => wheelTargets(scene, l)[i]);
    if (week === undefined || on === undefined) throw new Error("buttons");
    const hopped = wheelShownParts(scene, l, wheelHeldOf(scene, { hops: 10, chosen: null }), "en");
    expect(tapSaid(on, hopped, undefined, "en")).toBe("Peg, Tuesday");
    const tue = wheelTargets(scene, l)[1];
    if (tue === undefined) throw new Error("tue");
    const chosen = wheelShownParts(scene, l, wheelHeldOf(scene, { hops: 0, chosen: "tue" }), "ru");
    expect(tapSaid(tue, chosen, undefined, "ru")).toBe("Tuesday, выбран");
    const reach = reachIn(scene, oneOn);
    expect(tapSaid(week, hopped, "too-far", "en", reach)).toBe(
      "Twenty days from the start is as far as the peg goes.",
    );
    expect(tapSaid(week, hopped, "too-far", "ru", reach)).toBe(
      "Дальше двадцати дней от начала прищепка не идёт.",
    );
    const month = reachIn(namedWheel("cycle-wheel-weeks-key"), oneOn);
    expect(tapSaid(week, hopped, "too-far", "en", month)).toBe(
      "No further than 31 days from the start.",
    );
    expect(tapSaid(week, hopped, "too-far", "ru", month)).toBe("Дальше 31 дня от начала нельзя.");
    const year = reachIn(namedWheel("calendar-boat-seventeen-months"), oneOn);
    expect(year).toEqual({ months: 20 });
    expect(tapSaid(week, hopped, "too-far", "en", year)).toBe(
      "Twenty months from the start is as far as the peg goes.",
    );
    expect(tapSaid(week, hopped, "too-far", "ru", year)).toBe(
      "Дальше двадцати месяцев от начала прищепка не идёт.",
    );
    expect(tapSaid(tue, chosen, "no-day", "en")).toBe("That tap is not allowed.");
  });

  test("marks for a lesson's next tap the day chosen, «+7» for a week where the scene has it, else the button of a day", () => {
    expect(movedParts({ move: { choose: "tue" } })).toEqual(["tue"]);
    expect(movedParts({ move: { hop: { by: 1 } } }, true)).toEqual(["on"]);
    expect(movedParts({ move: { hop: { by: 3 } } }, true)).toEqual(["on"]);
    expect(movedParts({ move: { hop: { by: -1 } } }, true)).toEqual(["back"]);
    expect(movedParts({ move: { hop: { by: -7 } } }, true)).toEqual(["back"]);
    expect(movedParts({ move: { hop: { by: 7 } } }, true)).toEqual(["week"]);
    expect(movedParts({ move: { hop: { by: 10 } } }, true)).toEqual(["week"]);
    expect(movedParts({ move: { hop: { by: 7 } } })).toEqual(["on"]);
  });

  test("gives no day to tap where the scene plays no choose, and no button where it plays no hop", () => {
    const fork = namedWheel("cycle-wheel-fork");
    expect(wheelTargets(fork, wheelLayout(fork, PANEL)).map((t) => t.id)).toEqual(["back", "on"]);
    // The lesson's key: a tap on a day there would choose it beside step 4's hops.
    const key = namedWheel("cycle-wheel-key");
    expect(wheelTargets(key, wheelLayout(key, PANEL)).map((t) => t.id)).toEqual([
      "back",
      "on",
      "week",
    ]);
    const riddle = namedWheel("cycle-wheel-riddle");
    expect(wheelTargets(riddle, wheelLayout(riddle, PANEL)).map((t) => t.id)).toEqual([
      "mon",
      "tue",
      "wed",
      "thu",
      "fri",
      "sat",
      "sun",
    ]);
    const look = namedWheel("cycle-wheel-look");
    expect(wheelTargets(look, wheelLayout(look, PANEL))).toEqual([]);
  });
});

test("gives no target on a clock only to look at, nor on a scene that plays nothing", () => {
  expect(targets(layout(named("clocks-lamb-feeds-row"), PANEL))).toEqual([]);
});

describe("every scene vector of a wheel", () => {
  for (const { file, scene } of wheels) {
    test(`${file}: every target a finger's size, at every width`, () => {
      for (const width of WIDTHS) {
        for (const t of wheelTargets(scene, wheelLayout(scene, width))) {
          expect(t.box.width, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    });
  }
});

describe("the fish's page", () => {
  const scene = namedPage("calendar-fish-feed-one-row");
  const l = pageLayout(scene, PANEL);

  test("taps «−1», «+1» and «+7» alone: a date, a heading and the peg are the pen's", () => {
    const list = pageTargets(l);
    expect(list.map((t) => [t.id, t.acts, t.move])).toEqual([
      ["back", "peg", { hop: { by: -1 } }],
      ["on", "peg", { hop: { by: 1 } }],
      ["week", "peg", { hop: { by: 7 } }],
    ]);
    const eleven = laidDate(l, 11).box;
    const middle = { x: eleven.x + eleven.width / 2, y: eleven.y + eleven.height / 2 };
    expect(tapIn(list, middle, middle)).toBeUndefined();
    const peg = datePegBox(l, 11);
    expect(tapIn(list, peg, peg)).toBeUndefined();
  });

  test("says the peg and what its date shows after a hop, or that it stays on the dates", () => {
    const [, on, week] = pageTargets(l);
    if (on === undefined || week === undefined) throw new Error("buttons");
    const parts = (hops: number) => pageShownParts(scene, l, pageHeldOf(scene, { hops }), "en");
    expect(tapSaid(week, parts(7), undefined, "en")).toBe("Peg, blot");
    expect(tapSaid(on, parts(1), undefined, "en")).toBe("Peg, 12");
    expect(tapSaid(week, parts(20), "off-page", "en")).toBe("The peg stays on the dates.");
    expect(tapSaid(week, parts(20), "off-page", "ru")).toBe("Прищепка не уходит с дат.");
  });

  test("gives no button where the scene plays no hop", () => {
    const red = namedPage("calendar-cousin-red-day");
    expect(pageTargets(pageLayout(red, PANEL))).toEqual([]);
  });
});

describe("every scene vector of a page or a strip", () => {
  for (const { file, scene } of pages) {
    test(`${file}: every target a finger's size, at every width`, () => {
      for (const width of WIDTHS) {
        for (const t of pageTargets(pageLayout(scene, width))) {
          expect(t.box.width, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    });
  }
});

describe("every scene vector of a dial", () => {
  for (const { file, scene } of vectors) {
    test(`${file}: every target a finger's size, at every width`, () => {
      for (const width of WIDTHS) {
        for (const t of targets(layout(scene, width))) {
          expect(t.box.width, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    });
  }
});
