// The solver's showings on a wheel of days, a month's page and a strip of dates of cycle: what the
// way and the answer read off each goal, whatever the state and with no peg, and their refusals;
// what they lay — each number where a hop along the way writes its own, none where the state
// writes one, each day or date ringed once — on every scene vector of a wheel, a page or a strip at
// every width and every state its sequences reach, within the panel and apart; and what the parts
// say of them in both languages, with no part moved.
import { describe, expect, test } from "vitest";
import { bounds, type Drawn } from "../line/shapes.ts";
import { jsonIn } from "../vectors.fixture.ts";
import {
  daysMarks,
  pageAnswer,
  pageShownLaid,
  pageWay,
  wheelAnswer,
  wheelShownLaid,
  wheelWay,
} from "./daysShown.ts";
import { pageLayout } from "./page.ts";
import { pageHeldOf, pageShownParts } from "./pageShowing.ts";
import { answerShown, joined, NOTHING, type Showing, shownSaid, wayShown } from "./shown.ts";
import {
  namedPage,
  namedWheel,
  overlap,
  PANEL,
  pageOf,
  pages,
  WIDTHS,
  wheelOf,
  wheels,
  within,
} from "./vectors.fixture.ts";
import { wheelLayout } from "./wheel.ts";
import { wheelHeldOf, wheelShownParts } from "./wheelShowing.ts";

const shownOf = (value: Showing | string): Showing => {
  if (typeof value === "string") throw new Error(`refused: ${value}`);
  return value;
};

const numbers = (drawn: readonly Drawn[]) =>
  drawn.flatMap((f) => (f.el === "text" && f.look === "way-hop" ? [f.text] : []));

const boxOf = (drawn: Drawn) => {
  const b = bounds(drawn);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};

const parts = (...ids: string[]) => ids.map((part, i) => ({ part, hop: i + 1 }));

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);

/** A vector's scene with no goal, read by the kind. */
function goalless<Scene>(name: string, of: (input: unknown) => Scene): Scene {
  const { goal: _, ...rest } = jsonIn(folder, name);
  return of(rest);
}

describe("the way on a wheel", () => {
  test("rings each day a hop lands on from today, numbered in turn, laps and all", () => {
    expect(wheelWay(namedWheel("cycle-wheel-key"))).toEqual({
      landed: parts("sun", "mon", "tue", "wed", "thu", "fri", "sat", "sun", "mon", "tue"),
      framed: [],
    });
    // From today, Tuesday, where the peg starts on yesterday's sheet.
    expect(wheelWay(namedWheel("cycle-wheel-fork"))).toEqual({
      landed: parts("wed", "thu"),
      framed: [],
    });
    // Back from today, Thursday, to the fair's sheet six days before.
    expect(wheelWay(namedWheel("cycle-wheel-asked-before"))).toEqual({
      landed: parts("wed", "tue", "mon", "sun", "sat", "fri"),
      framed: [],
    });
  });

  test("of a count past twenty days, rings today at each whole week and the days left after them", () => {
    expect(wheelWay(namedWheel("cycle-wheel-weeks-key"))).toEqual({
      landed: [
        { part: "fri", hop: 7 },
        { part: "fri", hop: 14 },
        { part: "fri", hop: 21 },
        { part: "sat", hop: 22 },
        { part: "sun", hop: 23 },
        { part: "mon", hop: 24 },
        { part: "tue", hop: 25 },
      ],
      framed: [],
    });
  });

  test("is laid on a wheel whose peg does not hop, and refused with no goal", () => {
    expect(shownOf(wayShown(namedWheel("cycle-wheel-riddle"))).landed).toHaveLength(8);
    expect(wayShown(goalless("cycle-wheel-key", wheelOf))).toBe("no-goal");
    expect(answerShown(goalless("cycle-wheel-key", wheelOf))).toBe("no-goal");
  });
});

describe("the way on a page or a strip", () => {
  test("rings each date on from the date counted from, with or without a peg", () => {
    expect(pageWay(namedPage("calendar-fish-feed-one-row"))).toEqual({
      landed: parts("12", "13", "14", "15", "16", "17", "18"),
      framed: [],
    });
    expect(pageWay(namedPage("calendar-kite-fair-date"))).toEqual({
      landed: parts("13", "14", "15", "16", "17"),
      framed: [],
    });
  });

  test("of the day of a date, rings the dates over it up its column, from the nearest", () => {
    expect(pageWay(namedPage("calendar-cousin-red-day"))).toEqual({
      landed: parts("11", "4"),
      framed: [],
    });
    expect(pageWay(namedPage("calendar-hidden-names-twentieth"))).toEqual({
      landed: parts("13", "6"),
      framed: [],
    });
  });

  test("of how many times a day comes, rings its dates down the column, the last the count", () => {
    expect(pageWay(namedPage("calendar-drum-lessons-fridays"))).toEqual({
      landed: parts("7", "14", "21", "28"),
      framed: [],
    });
  });

  test("is refused with no goal, and on a date of the first row, with none over it", () => {
    const input = jsonIn(folder, "calendar-cousin-red-day") as {
      goal: unknown;
    };
    input.goal = { weekday: { date: 4 } };
    expect(wayShown(pageOf(input))).toBe("no-hops");
    expect(wayShown(goalless("calendar-cousin-red-day", pageOf))).toBe("no-goal");
    expect(answerShown(goalless("calendar-cousin-red-day", pageOf))).toBe("no-goal");
  });
});

describe("the answer on a wheel, a page and a strip", () => {
  test("rings the day asked, or the date asked with its column's heading on a page", () => {
    expect(wheelAnswer(namedWheel("cycle-wheel-key"))).toEqual({ landed: [], framed: ["tue"] });
    expect(wheelAnswer(namedWheel("cycle-wheel-asked-before"))).toEqual({
      landed: [],
      framed: ["fri"],
    });
    expect(pageAnswer(namedPage("calendar-fish-feed-one-row"))).toEqual({
      landed: [],
      framed: ["18", "head-sun"],
    });
    expect(pageAnswer(namedPage("calendar-hidden-names-twentieth"))).toEqual({
      landed: [],
      framed: ["20", "head-fri"],
    });
    expect(pageAnswer(namedPage("calendar-kite-fair-date"))).toEqual({
      landed: [],
      framed: ["17"],
    });
    expect(pageAnswer(namedPage("calendar-drum-lessons-fridays"))).toEqual({
      landed: [],
      framed: ["head-fri", "7", "14", "21", "28"],
    });
  });

  test("is a showing of the panel beside a dial's, and joins the way of its version", () => {
    const key = namedWheel("cycle-wheel-key");
    const both = joined(shownOf(wayShown(key)), shownOf(answerShown(key)));
    expect(both).toEqual({ ...NOTHING, landed: shownOf(wayShown(key)).landed, framed: ["tue"] });
    expect(joined(both, shownOf(wayShown(key)))).toEqual(both);
  });
});

describe("what a showing lays", () => {
  test("rings each day or date once, the answer's parts besides", () => {
    const key = namedWheel("cycle-wheel-key");
    const marks = daysMarks(joined(shownOf(wayShown(key)), shownOf(answerShown(key))));
    expect(marks.filter((m) => m.kind === "way").map((m) => m.id)).toEqual([
      "sun",
      "mon",
      "tue",
      "wed",
      "thu",
      "fri",
      "sat",
    ]);
    expect(marks.filter((m) => m.kind === "answer").map((m) => m.id)).toEqual(["tue"]);
  });

  test("on a wheel, writes each number where the state writes none", () => {
    const scene = namedWheel("cycle-wheel-key");
    const l = wheelLayout(scene, PANEL);
    const way = shownOf(wayShown(scene));
    const at = (hops: number) =>
      numbers(wheelShownLaid(scene, l, wheelHeldOf(scene, { hops, chosen: null }), way).figures);
    expect(at(0)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
    // Ten hops on write the way's own numbers: none is written again.
    expect(at(10)).toEqual([]);
    // Three hops back write 1 to 3 in the gaps the way's 7, 6 and 5 cross.
    expect(at(-3)).toEqual(["1", "2", "3", "4", "8", "9", "10"]);
  });

  test("on a wheel that folds the weeks, writes the last whole week at the gap into today and the days left on from it", () => {
    const scene = namedWheel("cycle-wheel-weeks-key");
    const l = wheelLayout(scene, PANEL);
    const way = shownOf(wayShown(scene));
    const at = (hops: number) =>
      wheelShownLaid(scene, l, wheelHeldOf(scene, { hops }), way).figures;
    expect(numbers(at(0))).toEqual(["21", "22", "23", "24", "25"]);
    const boxes = at(0).map(boxOf);
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) expect(overlap(a, b)).toBe(false);
    }
    // The peg on the answer writes 22 to 25 itself.
    expect(numbers(at(26))).toEqual(["21"]);
  });

  test("on a page, writes each number at its date where the trail writes none", () => {
    const scene = namedPage("calendar-fish-feed-one-row");
    const l = pageLayout(scene, PANEL);
    const way = shownOf(wayShown(scene));
    const at = (hops: number) =>
      numbers(pageShownLaid(scene, l, pageHeldOf(scene, { hops }), way).figures);
    expect(at(0)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    expect(at(7)).toEqual([]);
    expect(at(3)).toEqual(["4", "5", "6", "7"]);
    // A date the panel does not lay takes no number.
    const past = { ...way, landed: [{ part: "40", hop: 1 }] };
    expect(numbers(pageShownLaid(scene, l, pageHeldOf(scene, {}), past).figures)).toEqual([]);
  });

  test("keeps within the panel and apart on every vector of a wheel, a page or a strip, at every width and state", {
    timeout: 60_000,
  }, () => {
    const laid = (
      file: string,
      showings: readonly Showing[],
      width: number,
      lay: (showing: Showing) => readonly Drawn[],
      panel: { width: number; height: number },
    ) => {
      for (const showing of showings) {
        const boxes = lay(showing).map(boxOf);
        for (const box of boxes) {
          expect(within(box, { x: 0, y: 0, ...panel }), `${file} at ${width}`).toBe(true);
        }
        boxes.forEach((a, i) => {
          for (const b of boxes.slice(i + 1)) {
            expect(overlap(a, b), `${file} at ${width}`).toBe(false);
          }
        });
      }
    };
    const shownIn = (scene: Parameters<typeof wayShown>[0]) =>
      [wayShown(scene), answerShown(scene)].filter((s): s is Showing => typeof s !== "string");
    let checked = 0;
    for (const { file, scene, states } of wheels) {
      for (const width of WIDTHS) {
        const l = wheelLayout(scene, width);
        for (const state of states) {
          const held = wheelHeldOf(scene, state);
          laid(file, shownIn(scene), width, (s) => wheelShownLaid(scene, l, held, s).figures, l);
          checked++;
        }
      }
    }
    for (const { file, scene, states } of pages) {
      for (const width of WIDTHS) {
        const l = pageLayout(scene, width);
        for (const state of states) {
          const held = pageHeldOf(scene, state);
          laid(file, shownIn(scene), width, (s) => pageShownLaid(scene, l, held, s).figures, l);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
  });
});

describe("what the parts say", () => {
  test("on a wheel, say each hop of the way and the answer after the state, with no part moved", () => {
    const scene = namedWheel("cycle-wheel-hop-and-choose");
    const l = wheelLayout(scene, PANEL);
    const held = wheelHeldOf(scene, { hops: 0, chosen: "tue" });
    const both = joined(shownOf(wayShown(scene)), shownOf(answerShown(scene)));
    for (const [lang, sun, tue] of [
      ["en", "hop shown 1, hop shown 8", "chosen, hop shown 3, hop shown 10, answer"],
      [
        "ru",
        "показан прыжок 1, показан прыжок 8",
        "выбран, показан прыжок 3, показан прыжок 10, ответ",
      ],
    ] as const) {
      const before = wheelShownParts(scene, l, held, lang);
      const said = shownSaid(before, both, lang);
      expect(said.map(({ id, box }) => ({ id, box }))).toEqual(
        before.map(({ id, box }) => ({ id, box })),
      );
      const look = (id: string) => said.find((p) => p.id === id)?.look;
      expect(look("sun")).toBe(sun);
      expect(look("tue")).toBe(tue);
      expect(look("sat-sun")).toBe("");
    }
  });

  test("on a page, say the dates up the column and the date and heading of the answer", () => {
    const scene = namedPage("calendar-hidden-names-twentieth");
    const l = pageLayout(scene, PANEL);
    const both = joined(shownOf(wayShown(scene)), shownOf(answerShown(scene)));
    const said = shownSaid(pageShownParts(scene, l, pageHeldOf(scene, {}), "en"), both, "en");
    const look = (id: string) => said.find((p) => p.id === id)?.look;
    expect([look("13"), look("6"), look("20"), look("head-fri"), look("27")]).toEqual([
      "hop shown 1",
      "hop shown 2",
      "answer",
      "answer",
      "",
    ]);
  });
});
