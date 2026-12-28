// A ring of places on the panel of cycle: the ring, its buttons, and the strip of the jumps or the
// line of the rounds laid within a phone's panel and an iPad's, every target a finger's, every text
// in its box in both languages; four rooms for the last digits, however many there are; the arcs,
// the digits and the count a state shows; an answer supposed; the token on its way; the taps; and
// what the solver's showings lay.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/cycle/kind.ts";
import { HOP_MS } from "../line/layout.ts";
import type { Drawn } from "../line/shapes.ts";
import { movedParts, reachIn, ringTargets, tapSaid } from "./gesture.ts";
import { TARGET } from "./layout.ts";
import { ringMarkFigures } from "./marks.ts";
import { laysRing, type RingLayout, ringLayout, ringWords } from "./ring.ts";
import {
  type RingHeld,
  ringHeldOf,
  ringLaid,
  ringMotionOf,
  ringMovingAt,
  ringShownLaid,
  ringShownParts,
  ringUnder,
} from "./ringShowing.ts";
import { answerShown, wayShown } from "./shown.ts";
import { ringRefusals } from "./text.ts";
import {
  expectOutlines,
  namedRing,
  overlap,
  PANEL,
  ringOf,
  rings,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const LANGUAGES = ["en", "ru"] as const;
/** The room of a phone's sheet for a panel with its statement read, in CSS px. */
const SIGHT = 280;

const texts = (drawn: readonly Drawn[], look: string): string[] =>
  drawn.flatMap((f) => (f.el === "text" && f.look === look ? [f.text] : []));
const looks = (drawn: readonly Drawn[], look: string) => drawn.filter((f) => f.look === look);
const panelOf = (l: RingLayout) => ({ x: 0, y: 0, width: l.width, height: l.height });
const lookOf = (l: RingLayout, held: RingHeld, lang: "en" | "ru") =>
  new Map(ringShownParts(l, held, lang).map((part) => [part.id, part.look]));

const sum = namedRing("cycle-ring-key-sum");
const product = namedRing("cycle-ring-key-product");
const fork = namedRing("cycle-ring-fork");
const digits = namedRing("cycle-digits-key");
const nines = namedRing("cycle-digits-nines");
const digitsFork = namedRing("cycle-digits-fork");
const rests = (...jumps: number[]): RingHeld => ({ jumps, written: 0, count: 0, claim: null });
const counted = (written: number, count = 0): RingHeld => ({
  jumps: [],
  written,
  count,
  claim: null,
});

describe("the panel of a ring of places", () => {
  test("lays the places from the top and on clockwise, the buttons at the ring's right", () => {
    const l = ringLayout(sum, PANEL);
    expect(laysRing(l)).toBe(true);
    expect(l.height).toBeLessThanOrEqual(SIGHT);
    expect(l.places.map(({ place }) => place)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(l.places[0]?.at.x).toBeCloseTo(l.centre.x);
    expect(l.places[0]?.at.y).toBeLessThan(l.centre.y);
    expect(l.places[2]?.at.x).toBeGreaterThan(l.centre.x);
    for (const { box } of l.buttons) expect(box.x).toBeGreaterThan(l.centre.x + l.radius + l.place);
    expect(ringLayout(sum, 640).place).toBeGreaterThan(l.place);
  });

  test("keeps the same rooms for the last digits however many there are, and tells no more parts than the ring has", () => {
    const four = ringLayout(digits, PANEL);
    const two = ringLayout(nines, PANEL);
    expect(two.places).toEqual(four.places);
    expect(looks(ringLaid(two, counted(0), "en"), "place empty")).toHaveLength(4);
    expect(looks(ringLaid(two, counted(2), "en"), "place empty")).toHaveLength(2);
    // Closed, the ring has its two digits and no room more.
    expect(looks(ringLaid(two, counted(3), "en"), "place empty")).toHaveLength(0);
    const placed = ringShownParts(two, counted(0), "en").filter(({ id }) => id.startsWith("place"));
    expect(placed).toHaveLength(2);
  });

  test("steps nowhere as the width grows from a phone's panel past an iPad's", () => {
    for (const scene of [sum, digits]) {
      let before = ringLayout(scene, PANEL);
      for (let width = PANEL + 1; width <= 800; width++) {
        const l = ringLayout(scene, width);
        expect(Math.abs(l.height - before.height), `${width}`).toBeLessThan(0.6);
        expect(Math.abs(l.radius - before.radius), `${width}`).toBeLessThan(0.5);
        before = l;
      }
    }
  });

  test("lays no buttons and no room for them where the host takes the touches", () => {
    for (const scene of [sum, digits]) {
      const hosted = ringLayout(scene, PANEL, true);
      expect(hosted.buttons).toEqual([]);
      expect(hosted.caption).toBeNull();
      expect(ringTargets(hosted)).toEqual([]);
      expect(hosted.centre.x).toBeCloseTo(PANEL / 2);
    }
  });

  test.each(rings.map(({ file, scene, states }) => [file, scene, states] as const))(
    "keeps every part of %s within the panel and apart, its targets a finger's",
    (_, scene, states) => {
      for (const width of [...WIDTHS, 1024]) {
        const l = ringLayout(scene, width);
        const targets = ringTargets(l);
        const ring = {
          x: l.centre.x - l.radius - l.place,
          y: l.centre.y - l.radius - l.place,
          width: 2 * (l.radius + l.place),
          height: 2 * (l.radius + l.place),
        };
        expect(within(ring, panelOf(l))).toBe(true);
        const boxes = [
          ring,
          ...targets.map(({ box }) => box),
          ...[l.caption, l.strip, l.line].filter((b) => b !== null),
        ];
        for (const [i, one] of boxes.entries()) {
          expect(within(one, panelOf(l)), `${width} ${i}`).toBe(true);
          for (const two of boxes.slice(i + 1)) expect(overlap(one, two)).toBe(false);
        }
        for (const { box } of targets) {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(TARGET);
        }
        for (const lang of LANGUAGES) {
          for (const state of states) {
            const parts = ringShownParts(l, ringHeldOf(scene, state), lang);
            expectOutlines(parts, `${width}`);
            for (const part of parts) expect(within(part.box, panelOf(l)), part.id).toBe(true);
          }
        }
      }
    },
  );

  test("writes its words in both languages at a size that is read", { timeout: 60_000 }, () => {
    for (const width of WIDTHS) {
      for (const { scene, states } of rings) {
        const l = ringLayout(scene, width);
        for (const lang of LANGUAGES) {
          for (const state of states) {
            for (const f of ringLaid(l, ringHeldOf(scene, state), lang)) {
              if (f.el === "text") expect(f.size, `${f.text} ${width}`).toBeGreaterThanOrEqual(10);
            }
          }
        }
      }
    }
    const l = ringLayout(digits, PANEL);
    expect(texts(ringWords(l, "en"), "caption rounds-caption")).toEqual(["Rounds"]);
    expect(texts(ringWords(l, "ru"), "caption rounds-caption")).toEqual(["Круги"]);
    expect(texts(ringWords(l, "ru"), "button-face")).toEqual(["× 7", "1", "+1"]);
  });
});

describe("a state of a ring of rests", () => {
  const l = ringLayout(sum, PANEL);

  test("draws an arc a jump in the colour of its size and writes what each leaves over", () => {
    expect(looks(ringLaid(l, rests(), "en"), "place now")).toHaveLength(1);
    const both = ringLaid(l, rests(7, 5), "en");
    expect(texts(both, "place-text now")).toEqual(["3"]);
    expect(looks(both, "jump-arc jump-0")).toHaveLength(1);
    expect(looks(both, "jump-arc jump-1")).toHaveLength(1);
    expect(texts(both, "jump-text jump-0")).toEqual(["+7"]);
    expect(texts(both, "jump-land")).toEqual(["7", "3"]);
    const said = lookOf(l, rests(7, 5), "en");
    expect(said.get("jumps")).toBe("+7 to 7, +5 to 3");
    expect([...said.values()].filter((look) => look === "the count stops here")).toHaveLength(1);
    const labels = ringShownParts(l, rests(), "ru").map(({ label }) => label);
    expect(labels).toContain("остаток 3");
    expect(labels).toContain("Прыжок на 7");
  });

  test("lays five jumps alike on the places they land on, none over another", () => {
    const on = ringLayout(product, PANEL);
    const laid = ringLaid(on, rests(7, 7, 7, 7, 7), "en");
    expect(texts(laid, "jump-land")).toEqual(["7", "5", "3", "1", "8"]);
    const arcs = looks(laid, "jump-arc jump-0").map((f) => (f.el === "path" ? f.d : ""));
    expect(new Set(arcs).size).toBe(5);
  });

  test("dips a jump to a neighbour in under both places, one way deeper than the other", () => {
    const twelve = ringOf({ ring: { places: 12 }, operations: { jump: { by: [11, 1] } } });
    const on = ringLayout(twelve, PANEL);
    const arcs = ringLaid(on, rests(11, 1), "en").filter((f) => f.look.startsWith("jump-arc"));
    const [back, forth] = arcs.map((f) => {
      const over = f.el === "path" ? / Q([-\d.]+) ([-\d.]+) /.exec(f.d) : null;
      return Math.hypot(Number(over?.[1]) - on.centre.x, Number(over?.[2]) - on.centre.y);
    });
    const least = on.radius - 2 * on.place;
    expect(back).toBeLessThan(least);
    expect(forth).toBeLessThan(least);
    expect(Math.abs((back ?? 0) - (forth ?? 0))).toBeGreaterThan(4);
  });

  test("marks an answer supposed that fails on its place, or on a tag where the ring has none", () => {
    const on = ringLayout(fork, PANEL);
    const held = (answer: number) =>
      ringHeldOf(fork, { jumps: [4, 3, 4], supposed: answer } as unknown as State);
    const fits = ringLaid(on, held(1), "en");
    expect(looks(fits, "off-rim")).toHaveLength(0);
    expect(looks(fits, "off-tag")).toHaveLength(0);
    const two = ringLaid(on, held(2), "en");
    expect(looks(two, "off-rim")).toHaveLength(1);
    const eleven = ringLaid(on, held(11), "en");
    expect(texts(eleven, "off-text")).toEqual(["11"]);
    expect(lookOf(on, held(11), "en").get("jumps")).toContain("11 doesn’t fit");
    expect([...lookOf(on, held(2), "ru").values()]).toContain("не сходится");
    // The solver's showing takes the place of a claim that fails, and leaves a true one.
    const answer = answerShown(fork);
    expect(ringUnder(held(2), answer).claim).toBeNull();
    const one = held(1);
    expect(ringUnder(one, answer)).toBe(one);
    expect(ringUnder(held(2), undefined).claim).not.toBeNull();
  });

  test("runs the token along each jump's arc in turn, what has landed laid behind it", () => {
    expect(ringMotionOf(sum, rests(), rests(7, 5))).toBe(2 * HOP_MS);
    expect(ringMotionOf(sum, rests(7), rests())).toBe(0);
    expect(ringMotionOf(sum, rests(7), rests(5, 5))).toBe(0);
    const start = ringMovingAt(l, rests(), rests(7, 5), 0);
    expect(start.held.jumps).toEqual([]);
    expect(start.token).toEqual(l.places[0]?.at);
    const half = ringMovingAt(l, rests(), rests(7, 5), 0.5);
    expect(half.held.jumps).toEqual([7]);
    expect(half.token?.x).toBeCloseTo(l.places[7]?.at.x ?? 0);
    const on = ringLaid(l, half.held, "en", half.token);
    expect(looks(on, "token")).toHaveLength(1);
    // No place is filled while the token is on its way.
    expect(looks(on, "place now")).toHaveLength(0);
    expect(ringMovingAt(l, rests(), rests(7), 1)).toEqual({ held: rests(7) });
    expect(ringMovingAt(l, rests(7), rests(7), 0.5)).toEqual({ held: rests(7) });
  });
});

describe("a state of a ring of last digits", () => {
  const l = ringLayout(digits, PANEL);

  test("writes the digits and joins each to the next, the last to the first once it comes again", () => {
    expect(texts(ringLaid(l, counted(3), "en"), "place-text")).toEqual(["7", "9", "3"]);
    expect(looks(ringLaid(l, counted(1), "en"), "round-arc")).toHaveLength(0);
    expect(looks(ringLaid(l, counted(3), "en"), "round-arc")).toHaveLength(2);
    expect(looks(ringLaid(l, counted(5), "en"), "round-arc")).toHaveLength(4);
    // Two digits come round by a half ring each.
    const two = ringLaid(ringLayout(nines, PANEL), counted(3), "en");
    const arcs = looks(two, "round-arc").map((f) => (f.el === "path" ? f.d : ""));
    expect(arcs.map((d) => / 0 (\d) 1 /.exec(d)?.[1])).toEqual(["0", "1"]);
  });

  test("says how many times are counted, and stands on the place of the last", () => {
    const at = counted(5, 35);
    const laid = ringLaid(l, at, "ru");
    expect(texts(laid, "count-now")).toEqual(["35"]);
    expect(texts(laid, "caption")).toContain("из 35");
    expect(texts(laid, "place-text now")).toEqual(["3"]);
    expect([...lookOf(l, at, "en").values()]).toContain("3, the count stops here, 35 of 35");
    expect(texts(ringLaid(l, counted(5), "en"), "place-text now")).toEqual([]);
  });

  test("marks a digit supposed on its place, or beside the count where the ring has none such", () => {
    const on = ringLayout(digitsFork, PANEL);
    const held = (answer: number): RingHeld => ({
      ...counted(5, 20),
      claim: { answer, fits: answer === 6 },
    });
    expect(looks(ringLaid(on, held(8), "en"), "off-rim")).toHaveLength(1);
    expect(looks(ringLaid(on, held(6), "en"), "off-rim")).toHaveLength(0);
    const none = ringLaid(on, held(5), "en");
    expect(texts(none, "off-text")).toEqual(["5"]);
    expect(lookOf(on, held(5), "en").get("place-4")).toBe(
      "6, the count stops here, 20 of 20, 5 doesn’t fit",
    );
  });

  test("runs a digit to the next place, a place at a time, and whole rounds as one", () => {
    expect(ringMotionOf(digits, counted(0), counted(1))).toBe(HOP_MS);
    expect(ringMotionOf(digits, counted(5), counted(5, 32))).toBe(2 * HOP_MS);
    expect(ringMotionOf(digits, counted(5, 32), counted(5, 35))).toBe(3 * HOP_MS);
    expect(ringMotionOf(digits, counted(5, 35), counted(5, 32))).toBe(0);
    expect(ringMovingAt(l, counted(0), counted(1), 0.5)).toEqual({ held: counted(0) });
    const next = ringMovingAt(l, counted(1), counted(2), 0.5);
    expect(next.held.written).toBe(1);
    expect(next.token?.y).toBeCloseTo(l.centre.y - l.radius * Math.SQRT1_2);
    expect(looks(ringLaid(l, next.held, "en", next.token), "token")).toHaveLength(1);
    // Whole rounds go round once, from the last place to it again: half the way is the second.
    const round = ringMovingAt(l, counted(5, 4), counted(5, 32), 0.5);
    expect(round.token?.x).toBeCloseTo(l.places[1]?.at.x ?? 0);
    expect(round.token?.y).toBeCloseTo(l.places[1]?.at.y ?? 0);
    const same = ringMovingAt(l, counted(5, 4), counted(5, 4), 0.5);
    expect(same).toEqual({ held: counted(5, 4) });
  });
});

describe("the taps", () => {
  const parts = (l: RingLayout, held: RingHeld) => ringShownParts(l, held, "en");

  test("jump by a size, write a digit, and count on by rounds and by one", () => {
    expect(ringTargets(ringLayout(sum, PANEL)).map(({ move }) => move)).toEqual([
      { jump: { by: 7 } },
      { jump: { by: 5 } },
    ]);
    // Buttons of ten rounds and of a hundred only where the times taken hold as many.
    const ids = (file: string) =>
      ringTargets(ringLayout(namedRing(file), PANEL)).map(({ id }) => id);
    expect(ids("cycle-digits-key")).toEqual(["times", "round", "on"]);
    expect(ids("cycle-digits-year")).toEqual(["times", "round", "round-10", "round-100", "on"]);
    expect(movedParts({ move: { jump: { by: 7 } }, state: { jumps: [7] } })).toEqual(["jump-7"]);
    expect(movedParts({ move: { times: 2 } })).toEqual(["times"]);
    const state = { times: 5, count: 32, supposed: null };
    expect(movedParts({ move: { jump: { by: 3 } }, state })).toEqual(["on"]);
    for (const [rounds, button] of [
      [8, "round"],
      [32, "round-10"],
      [250, "round-100"],
    ] as const) {
      expect(movedParts({ move: { jump: { rounds } }, state })).toEqual([button]);
    }
  });

  test("say why the rules refuse one, in the panel's language", () => {
    const l = ringLayout(digits, PANEL);
    const [times, round] = ringTargets(l);
    if (times === undefined || round === undefined) throw new Error("the buttons");
    const at = parts(l, counted(5));
    expect(tapSaid(times, at, "closed", "en")).toContain("the ring is closed");
    expect(tapSaid(round, at, "not-closed", "ru")).toContain("пока первая не повторится");
    expect(reachIn(digits, round.move)).toEqual({ taken: 35 });
    expect(tapSaid(round, at, "too-far", "ru", { taken: 35 })).toBe("Это больше, чем 35.");
    expect(reachIn(sum, { jump: { by: 7 } })).toEqual({ jumps: 2 });
    expect(tapSaid(times, at, "too-far", "en", { jumps: 2 })).toBe(
      "There is no room for one more jump.",
    );
  });

  test("keep room for every refusal a scene's buttons may bring, and for no other", () => {
    const own = (file: string) => ringRefusals(namedRing(file), "en");
    expect(own("cycle-ring-key-sum")).toEqual(["There is no room for one more jump."]);
    expect(own("cycle-ring-look")).toEqual([]);
    expect(own("cycle-digits-key-length")).toHaveLength(1);
    expect(own("cycle-digits-key")).toHaveLength(3);
    expect(own("cycle-digits-fork")).toEqual(["That goes past 20."]);
  });

  test("name every button by its move, one round and more", () => {
    const labels = (lang: "en" | "ru") =>
      ringShownParts(ringLayout(namedRing("cycle-digits-year"), PANEL), counted(5), lang)
        .slice(-5)
        .map(({ label }) => label);
    expect(labels("en")).toEqual([
      "Times 2: the next last digit",
      "1 whole round on",
      "10 whole rounds on",
      "100 whole rounds on",
      "1 place on",
    ]);
    expect(labels("ru").slice(1)).toEqual([
      "на 1 целый круг вперёд",
      "на 10 целых кругов вперёд",
      "на 100 целых кругов вперёд",
      "на 1 место вперёд",
    ]);
  });
});

describe("the solver's showings", () => {
  const shown = (l: RingLayout, held: RingHeld, showing: ReturnType<typeof wayShown>) => {
    if (typeof showing === "string") throw new Error(showing);
    return ringShownLaid(l, held, showing);
  };

  test("write a goal's jumps in the strip, and ring the place it stops at", () => {
    const l = ringLayout(product, PANEL);
    const way = shown(l, rests(), wayShown(product));
    expect(texts(way.figures, "way-hop")).toEqual([
      ...["+7", "7", "+7", "5", "+7", "3", "+7", "1", "+7", "8"],
    ]);
    expect(way.marks).toHaveLength(5);
    const strip = (showing: ReturnType<typeof wayShown>) =>
      ringShownParts(l, rests(7), "en", typeof showing === "string" ? undefined : showing).find(
        ({ id }) => id === "jumps",
      )?.look;
    expect(strip(wayShown(product))).toBe("+7 to 7, +7 to 5, +7 to 3, +7 to 1, +7 to 8");
    expect(strip(answerShown(product))).toBe("+7 to 7");
    const answer = shown(l, rests(), answerShown(product));
    expect(answer.figures).toEqual([]);
    expect(answer.marks).toHaveLength(1);
    const rings = ringMarkFigures(answer.marks, ringShownParts(l, rests(), "en"), l);
    expect(rings.map(({ el }) => el)).toEqual(["circle"]);
    // A mark of a button is round its box, and one of no part is none.
    const others = [
      { id: "jump-7", kind: "highlight" },
      { id: "none", kind: "highlight" },
    ] as const;
    expect(ringMarkFigures(others, ringShownParts(l, rests(), "en"), l)).toHaveLength(1);
  });

  test("write the digits not written yet, with the rounds in the times taken", () => {
    const l = ringLayout(digits, PANEL);
    const way = shown(l, counted(2), wayShown(digits));
    expect(texts(way.figures, "way-hop")).toEqual(["3", "1", "35 = 8 × 4 + 3"]);
    const answer = shown(l, counted(0), answerShown(digits));
    expect(texts(answer.figures, "way-hop")).toEqual(["3"]);
    // A digit the showing writes is said, and no other.
    const said = (showing: ReturnType<typeof wayShown>) =>
      ringShownParts(l, counted(0), "en", typeof showing === "string" ? undefined : showing)
        .filter(({ id }) => id.startsWith("place"))
        .map(({ look }) => look);
    expect(said(answerShown(digits))).toEqual(["", "", "3", ""]);
    expect(said(wayShown(digits))).toEqual(["7", "9", "3", "1"]);
    const length = namedRing("cycle-digits-key-length");
    const every = shown(ringLayout(length, PANEL), counted(5), answerShown(length));
    expect(every.marks).toHaveLength(4);
    expect(every.figures).toEqual([]);
  });

  test("are none of a ring with no goal", () => {
    const none = ringOf({ ring: { places: 5 } });
    expect(wayShown(none)).toBe("no-goal");
    expect(answerShown(none)).toBe("no-goal");
    const l = ringLayout(none, PANEL);
    expect(l.strip).toBeNull();
    expect(looks(ringLaid(l, ringHeldOf(none, {}), "en"), "place now")).toHaveLength(0);
  });
});
