// The solver's showings on a dial of cycle: what the way and the answer read off each goal, and
// their refusals; two showings of one version together; what they lay — the way's numbers out from
// the rim at the hours' angles, clear of every gap's number, the answer's hands faded, the marks —
// on every scene vector of a dial at every width, within the panel; and what the parts say of them
// in both languages, with no part moved.
import { describe, expect, test } from "vitest";
import { hourPart } from "../../kinds/cycle/dial.ts";
import { cycle } from "../../kinds/cycle/index.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import { layout } from "./layout.ts";
import { markFigures } from "./marks.ts";
import { heldOf, shownParts } from "./showing.ts";
import {
  answerShown,
  joined,
  NOTHING,
  type Showing,
  shownLaid,
  shownSaid,
  wayShown,
} from "./shown.ts";
import { dialOf, named, PANEL, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const shownOf = (value: Showing | string): Showing => {
  if (typeof value === "string") throw new Error(`refused: ${value}`);
  return value;
};

describe("the way", () => {
  test("rings each hour the hand lands on from the start of the clock the goal counts from", () => {
    expect(wayShown(named("cycle-lesson-riddle"))).toEqual({
      ...NOTHING,
      way: [
        { clock: "R", hour: 11, hop: 1, each: 60 },
        { clock: "R", hour: 12, hop: 2, each: 60 },
        { clock: "R", hour: 1, hop: 3, each: 60 },
      ],
    });
    // Back from 2, round past 1 to 12.
    expect(shownOf(wayShown(named("cycle-lesson-fork"))).way.map((r) => r.hour)).toEqual([
      1, 12, 11,
    ]);
    // How long: from A at half past 10 to B at half past 2.
    expect(shownOf(wayShown(named("clocks-band-plays-how-long"))).way.map((r) => r.hour)).toEqual([
      11, 12, 1, 2,
    ]);
    // A row: from its last clock shown, by its step.
    expect(wayShown(named("clocks-lamb-feeds-row"))).toEqual({
      ...NOTHING,
      way: [
        { clock: "c", hour: 9, hop: 1, each: 60 },
        { clock: "c", hour: 10, hop: 2, each: 60 },
      ],
    });
  });

  test("rings each number the long hand lands on by the minutes so far, round its first whole turn", () => {
    const way = shownOf(wayShown(named("cycle-minutes-key"))).way;
    expect(way.map((r) => [r.clock, r.hour, r.hop, r.each])).toEqual([
      ["A", 10, 5, 5],
      ["A", 11, 10, 5],
      ["A", 12, 15, 5],
      ["A", 1, 20, 5],
      ["A", 2, 25, 5],
    ]);
    // A row from its last clock shown; and back, past 12.
    const row = shownOf(wayShown(named("clocks-pony-rides-row"))).way;
    expect(row.map((r) => [r.clock, r.hour, r.hop])).toEqual([
      ["c", 11, 5],
      ["c", 12, 10],
      ["c", 1, 15],
    ]);
    const kite = shownOf(wayShown(named("clocks-kite-went-up"))).way;
    expect(kite.map((r) => r.hour)).toEqual([12, 11, 10, 9, 8, 7, 6]);
    // An hour and 45 minutes: the first hour's numbers, each once.
    const walk = shownOf(wayShown(named("clocks-woods-walk-how-long"))).way;
    expect(walk).toHaveLength(12);
    expect(walk.at(-1)).toMatchObject({ hour: 7, hop: 60 });
  });

  test("is refused with no goal, and a goal that counts no hours or counts them from a clock to choose", () => {
    expect(wayShown(named("cycle-cases"))).toBe("no-goal");
    expect(wayShown(named("clocks-read-eight"))).toBe("no-hops");
    expect(wayShown(named("cycle-swapped"))).toBe("no-hops");
    const fromChosen = dialOf({
      dial: {
        face: "numbers",
        clocks: [
          { id: "A", time: "9:00" },
          { id: "x", time: "12:00" },
        ],
        rows: [["A", "x"]],
      },
      operations: { choose: { among: ["A", "x"] } },
      goal: { later: { from: "A", hours: [3] } },
    });
    expect(wayShown(fromChosen)).toBe("no-hops");
  });
});

describe("the answer", () => {
  test("lays the time asked on a clock that turns and rings the clock to choose", () => {
    expect(answerShown(named("cycle-lesson-key"))).toEqual({
      ...NOTHING,
      hands: { clock: "A", time: [1, 30] },
      framed: ["y"],
    });
    expect(answerShown(named("cycle-lesson-fork"))).toEqual({
      ...NOTHING,
      hands: { clock: "T", time: [11, 0] },
    });
    expect(answerShown(named("clocks-seeds-water-later"))).toEqual({
      ...NOTHING,
      hands: { clock: "A", time: [12, 30] },
    });
  });

  test("rings the clock alone where the clock counted from neither turns nor answers", () => {
    expect(answerShown(named("cycle-lesson-riddle"))).toEqual({ ...NOTHING, framed: ["p"] });
    expect(answerShown(named("cycle-swapped"))).toEqual({ ...NOTHING, framed: ["b"] });
    expect(answerShown(named("cycle-read-choose"))).toEqual({ ...NOTHING, framed: ["q"] });
    expect(answerShown(named("clocks-read-eight"))).toEqual({ ...NOTHING, framed: ["A"] });
  });

  test('lays the time on the "?" of a row, and of how long the end on the clock counted from with the count', () => {
    expect(answerShown(named("clocks-lamb-feeds-row"))).toEqual({
      ...NOTHING,
      hands: { clock: "d", time: [10, 30] },
    });
    expect(answerShown(named("cycle-next-choose"))).toEqual({
      ...NOTHING,
      hands: { clock: "d", time: [3, 30] },
      framed: ["y"],
    });
    expect(answerShown(named("clocks-band-plays-how-long"))).toEqual({
      ...NOTHING,
      way: [{ clock: "A", hour: 2, hop: 4, each: 60 }],
      hands: { clock: "A", time: [2, 30] },
      framed: [],
    });
    // By minutes the hands alone, whose long one points where the last hop lands.
    expect(answerShown(named("clocks-woods-walk-how-long"))).toEqual({
      ...NOTHING,
      hands: { clock: "A", time: [10, 20] },
    });
  });

  test("is refused with no goal", () => {
    expect(answerShown(named("cycle-cases"))).toBe("no-goal");
  });
});

test("two showings of one version lie together, each hour and clock once", () => {
  const key = named("cycle-lesson-key");
  const way = shownOf(wayShown(key));
  const answer = shownOf(answerShown(key));
  expect(joined(way, answer)).toEqual({ ...way, hands: answer.hands, framed: answer.framed });
  expect(joined(joined(way, answer), way)).toEqual(joined(way, answer));
  const band = named("clocks-band-plays-how-long");
  expect(joined(shownOf(wayShown(band)), shownOf(answerShown(band))).way).toHaveLength(4);
});

describe("what a showing lays", () => {
  const texts = (drawn: readonly Drawn[], look: string) =>
    drawn.flatMap((f) => (f.el === "text" && f.look === look ? [f] : []));

  test("writes each hop's number out from the rim at its hour, clear of the gaps' numbers, and the answer's hands faded", () => {
    const scene = named("cycle-lesson-key");
    const l = layout(scene, PANEL);
    const a = l.clocks[0];
    const both = joined(shownOf(wayShown(scene)), shownOf(answerShown(scene)));
    const { figures, marks } = shownLaid(l, both, "en");
    const numbers = texts(figures, "way-hop");
    expect(numbers.map((f) => f.text)).toEqual(["1", "2", "3", "4"]);
    for (const f of numbers) {
      for (const gap of a?.gaps ?? []) {
        expect(Math.hypot(f.x - gap.hop.x, f.y - gap.hop.y)).toBeGreaterThan(f.size);
      }
    }
    expect(figures.filter((f) => f.look === "hand-short answer-hand")).toHaveLength(1);
    expect(figures.filter((f) => f.look === "hand-long answer-hand")).toHaveLength(1);
    expect(figures.filter((f) => f.look === "hub")).toEqual([]);
    expect(marks).toEqual([
      { id: "A-10", kind: "way" },
      { id: "A-11", kind: "way" },
      { id: "A-12", kind: "way" },
      { id: "A-1", kind: "way" },
      { id: "y", kind: "answer" },
    ]);
  });

  test("writes the way's numbers clear of the rings round its hours, on every face", {
    timeout: 60_000,
  }, () => {
    let count = 0;
    for (const { file, scene } of vectors) {
      const way = wayShown(scene);
      if (typeof way === "string") continue;
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const { figures, marks } = shownLaid(l, way, "en");
        const parts = shownParts(l, heldOf(scene, cycle.start(scene)), "en");
        const rings = markFigures(marks, parts, l).map(bounds);
        for (const drawn of figures) {
          if (drawn.el !== "text") continue;
          // A digit is 0.57 of its size wide and 0.72 high; a ring turns its corners round, so
          // a pixel past the middle of its line clears the digits there too.
          const [half, high] = [0.285 * drawn.text.length * drawn.size, 0.36 * drawn.size];
          for (const ring of rings) {
            const apart = Math.max(
              ring.x0 - (drawn.x + half),
              drawn.x - half - ring.x1,
              ring.y0 - (drawn.y + high),
              drawn.y - high - ring.y1,
            );
            expect(apart, `${file} at ${width}: ${drawn.text}`).toBeGreaterThan(1);
            count++;
          }
        }
      }
    }
    expect(count).toBeGreaterThan(0);
  });

  test("lays nothing on a clock the dial lacks", () => {
    const l = layout(named("cycle-lesson-key"), PANEL);
    const elsewhere: Showing = {
      way: [{ clock: "Q", hour: 3, hop: 1, each: 60 }],
      hours: { clock: "Q", by: 2 },
      hands: { clock: "Q", time: [3, 0] },
      framed: [],
      landed: [],
    };
    expect(shownLaid(l, elsewhere, "en").figures).toEqual([]);
  });

  test("keeps within the panel on every vector of a dial at every width", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      const shown = [wayShown(scene), answerShown(scene)].filter(
        (s): s is Showing => typeof s !== "string",
      );
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        for (const showing of shown) {
          for (const drawn of shownLaid(l, showing, "en").figures) {
            const b = bounds(drawn);
            const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(box, panel), `${file} at ${width}: ${drawn.look}`).toBe(true);
          }
        }
      }
    }
  });
});

describe("what the parts say", () => {
  test("say the way and the answer after the state, in both languages, with no part moved", () => {
    const scene = named("cycle-lesson-key");
    const l = layout(scene, PANEL);
    const held = heldOf(scene, { hops: { A: 4 }, chosen: "y" });
    const both = joined(shownOf(wayShown(scene)), shownOf(answerShown(scene)));
    for (const [lang, a, y, hour] of [
      ["en", "now 1:30, answer 1:30", "chosen, answer", "hop shown 3"],
      ["ru", "сейчас 1:30, ответ 1:30", "выбраны, ответ", "показан прыжок 3"],
    ] as const) {
      const parts = shownParts(l, held, lang);
      const said = shownSaid(parts, both, lang);
      expect(said.map(({ id, box }) => ({ id, box }))).toEqual(
        parts.map(({ id, box }) => ({ id, box })),
      );
      const look = (id: string) => said.find((p) => p.id === id)?.look;
      expect(look("A")).toBe(a);
      expect(look("y")).toBe(y);
      expect(look(hourPart("A", 12))).toBe(hour);
      expect(look("x")).toBe("");
    }
  });

  test("say the way by its minutes where the clock counts them", () => {
    const scene = named("cycle-minutes-key");
    const l = layout(scene, PANEL);
    const parts = shownParts(l, heldOf(scene, { hops: { A: 0 }, chosen: null }), "en");
    const look = (lang: "en" | "ru") =>
      shownSaid(parts, shownOf(wayShown(scene)), lang).find((p) => p.id === "A-11")?.look;
    expect(look("en")).toBe("hop shown 10 minutes");
    expect(look("ru")).toBe("показан прыжок 10 минут");
  });
});
