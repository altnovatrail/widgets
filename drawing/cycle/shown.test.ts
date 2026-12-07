// The solver's showings on a dial of cycle: what the way and the answer read off each goal, and
// their refusals; two showings of one version together; what they lay — the way's numbers out from
// the rim at the hours' angles, clear of every gap's number, the answer's hands faded, the marks —
// on every scene vector of a dial at every width, within the panel; and what the parts say of them
// in both languages, with no part moved.
import { describe, expect, test } from "vitest";
import { hourPart } from "../../kinds/cycle/dial.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import { layout } from "./layout.ts";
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
import { dialOf, named, namedWheel, PANEL, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const shownOf = (value: Showing | string): Showing => {
  if (typeof value === "string") throw new Error(`refused: ${value}`);
  return value;
};

describe("the way", () => {
  test("rings each hour the hand lands on from the start of the clock the goal counts from", () => {
    expect(wayShown(named("cycle-lesson-riddle"))).toEqual({
      ...NOTHING,
      way: [
        { clock: "R", hour: 11, hop: 1 },
        { clock: "R", hour: 12, hop: 2 },
        { clock: "R", hour: 1, hop: 3 },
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
        { clock: "c", hour: 9, hop: 1 },
        { clock: "c", hour: 10, hop: 2 },
      ],
    });
  });

  test("is refused with no dial, no goal, and a goal that counts no hours or counts them from a clock to choose", () => {
    expect(wayShown(namedWheel("cycle-wheel-key"))).toBe("no-dial");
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
      way: [],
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
      way: [{ clock: "A", hour: 2, hop: 4 }],
      hands: { clock: "A", time: [2, 30] },
      framed: [],
    });
  });

  test("is refused with no dial and no goal", () => {
    expect(answerShown(namedWheel("cycle-wheel-key"))).toBe("no-dial");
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
    const { figures, marks } = shownLaid(l, both);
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

  test("lays nothing on a clock the dial lacks", () => {
    const l = layout(named("cycle-lesson-key"), PANEL);
    const elsewhere: Showing = {
      way: [{ clock: "Q", hour: 3, hop: 1 }],
      hands: { clock: "Q", time: [3, 0] },
      framed: [],
    };
    expect(shownLaid(l, elsewhere).figures).toEqual([]);
  });

  test("keeps within the panel on every vector of a dial at every width", () => {
    for (const { file, scene } of vectors) {
      const shown = [wayShown(scene), answerShown(scene)].filter(
        (s): s is Showing => typeof s !== "string",
      );
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        for (const showing of shown) {
          for (const drawn of shownLaid(l, showing).figures) {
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
});
