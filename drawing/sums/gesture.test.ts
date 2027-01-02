// What a tap means on the panel of sums: the targets in the keys' order, a place chosen and let go,
// a card put there or chosen, every move of every vector a tap a lesson's next tap marks, the words
// after a tap in both languages; and the marks over the panel, each drawn round its part.
import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import { heldAt, type Move, type State } from "../../kinds/sums/kind.ts";
import { supposition } from "../../kinds/sums/suppose.ts";
import type { Lesson } from "../../shell/widget.ts";
import { vectorsWithStart } from "../handles.fixture.ts";
import {
  chosenAfter,
  dartsLeft,
  holds,
  mayRefuse,
  movedParts,
  refusalOf,
  refusalWords,
  type Target,
  tapOn,
  tapSaid,
  targets,
} from "./gesture.ts";
import { layout, panelLayout } from "./layout.ts";
import { markShape, panelMarks, widened } from "./marks.ts";
import { partsOf } from "./shown.ts";
import { targetParts } from "./targetShown.ts";
import { said } from "./text.ts";
import { named, PANEL, WIDTHS } from "./vectors.fixture.ts";

const key = named("sums-key");
const fork = named("sums-fork");
const nadia = named("number-puzzles-nadia-two-darts");
const folder = new URL("../../kinds/sums/vectors/", import.meta.url);
const AT = { version: 0, seed: "0" };

/** The state a step of a vector's sequence is played from: the last played to, or the start. */
const stateBefore = (
  sequence: readonly { readonly state?: State }[],
  index: number,
  start: State,
): State => sequence.slice(0, index).reduce((last, step) => step.state ?? last, start);

const targetOf = (reach: readonly Target[], id: string): Target => {
  const target = reach.find((t) => t.id === id);
  if (target === undefined) throw new Error(`no target ${id}`);
  return target;
};

describe("the targets", () => {
  test("the key's places to fill, the \"?\" first in the kind's order, then each card", () => {
    const reach = targets(layout(key, PANEL), key);
    expect(reach.map((t) => t.id)).toEqual([
      "brick-1-2",
      "brick-2-1",
      "brick-2-2",
      ...[2, 3, 4, 5, 6, 7, 9, 10, 12].map((n) => `box-${n}`),
    ]);
    expect(targetOf(reach, "brick-1-2")).toMatchObject({ place: true });
    expect(targetOf(reach, "box-5")).toMatchObject({ card: 5 });
  });

  test("a figure with no box, and a target with no darts to throw and no options, take no tap", () => {
    expect(targets(layout(named("sums-look"), PANEL), named("sums-look"))).toEqual([]);
    const darts = sums.read({ targets: [{ id: "a", rings: [3, 1], hits: [1] }] });
    if (!darts.ok) throw new Error("no scene");
    expect(targets(panelLayout(darts.scene, PANEL), darts.scene)).toEqual([]);
    const most = named("number-puzzles-most-points");
    expect(targets(panelLayout(most, PANEL), most)).toEqual([]);
  });

  test("on a target, the rings of the board thrown at from the centre, then each option", () => {
    const reach = targets(panelLayout(nadia, PANEL), nadia);
    expect(reach.map((t) => t.id)).toEqual([
      "board-nadia-ring-1",
      "board-nadia-ring-2",
      "board-nadia-ring-3",
      ...[2, 5, 8, 9, 12].map((n) => `option-${n}`),
    ]);
    expect(targetOf(reach, "board-nadia-ring-2")).toMatchObject({
      ring: { board: "nadia", ring: 2 },
    });
    expect(targetOf(reach, "option-9")).toMatchObject({ option: 9 });
    // A board of a score takes no throw: its options alone are targets.
    const kai = named("number-puzzles-kai-two-darts");
    expect(targets(panelLayout(kai, PANEL), kai).map((t) => t.id)).toEqual(
      [2, 4, 5, 6, 7].map((n) => `option-${n}`),
    );
  });

  test("a ring holds a touch between its edges alone, an option by its box", () => {
    const l = panelLayout(nadia, PANEL);
    const reach = targets(l, nadia);
    const board = l.target?.boards[0];
    if (board === undefined) throw new Error("no board");
    const { x, y } = board.centre;
    const at = (d: number) => ({ x: x + d, y });
    const holding = (p: { x: number; y: number }) =>
      reach.filter((t) => holds(t, p)).map((t) => t.id);
    const [first, second, third] = board.rings;
    expect(holding({ x, y })).toEqual(["board-nadia-ring-1"]);
    expect(holding(at(((first?.outer ?? 0) + (second?.outer ?? 0)) / 2))).toEqual([
      "board-nadia-ring-2",
    ]);
    expect(holding(at(-((second?.outer ?? 0) + (third?.outer ?? 0)) / 2))).toEqual([
      "board-nadia-ring-3",
    ]);
    // The corner of the rings' box lies on none of them.
    expect(holding({ x: x + board.radius - 1, y: y + board.radius - 1 })).toEqual([]);
    const option = targetOf(reach, "option-9");
    expect(holding({ x: option.box.x + 2, y: option.box.y + 2 })).toEqual(["option-9"]);
  });
});

describe("a tap", () => {
  const reach = targets(layout(key, PANEL), key);

  test("on a place chooses it, on the place chosen lets it go, on another moves the choice", () => {
    const place = targetOf(reach, "brick-1-2");
    expect(tapOn(place, null)).toEqual({ place: "brick-1-2", picked: true });
    expect(tapOn(place, "brick-1-2")).toEqual({ place: null });
    // Another cell of the letter chosen lets it go too, as each is marked.
    expect(tapOn(place, "cell-2-1", true, null, ["brick-1-2", "cell-2-1"])).toEqual({
      place: null,
    });
    expect(tapOn(targetOf(reach, "brick-2-1"), "brick-1-2")).toEqual({
      place: "brick-2-1",
      picked: true,
    });
  });

  test("on a card puts its number into the place chosen, or chooses it with none", () => {
    const card = targetOf(reach, "box-5");
    expect(tapOn(card, "brick-1-2")).toEqual({
      move: { fill: { at: "brick-1-2", number: 5 } },
      place: null,
    });
    expect(tapOn(card, null)).toEqual({ move: { choose: 5 }, place: null });
  });

  test("on the card of the number the place chosen holds takes it out, on another replaces it", () => {
    const put = { at: "brick-1-2", number: 5 };
    const card = targetOf(reach, "box-5");
    expect(tapOn(card, "brick-1-2", false, 5)).toEqual({ move: { take: put }, place: null });
    expect(tapOn(card, "brick-1-2", false, 7)).toEqual({
      move: { fill: { ...put, number: 5 } },
      place: null,
    });
  });

  test("on a card with no place chosen plays nothing where the scene takes no choice, and says a place comes first", () => {
    const card = targetOf(reach, "box-5");
    expect(key.chooses).toBe(false);
    expect(tapOn(card, "brick-1-2", key.chooses)).toEqual({
      move: { fill: { at: "brick-1-2", number: 5 } },
      place: null,
    });
    const tap = tapOn(card, null, key.chooses);
    expect(tap).toEqual({ place: null, placeFirst: true });
    const parts = partsOf(layout(key, PANEL), key, sums.start(key), "en");
    expect(tapSaid(tap, card, parts, undefined, "en")).toBe("Tap a place first, then a card.");
    expect(tapSaid(tap, card, parts, undefined, "ru")).toBe(
      "Сначала нажми на место, потом на карточку.",
    );
  });

  test("marks for a lesson's next tap the place a fill fills and its card, the card a choice chooses, nothing else", () => {
    expect(movedParts({ move: { fill: { at: "brick-2-1", number: 7 } } })).toEqual([
      "brick-2-1",
      "box-7",
    ]);
    expect(movedParts({ move: { take: { at: "brick-2-1", number: 7 } } })).toEqual([
      "brick-2-1",
      "box-7",
    ]);
    expect(movedParts({ move: { choose: 5 } })).toEqual(["box-5"]);
    expect(movedParts({ move: { suppose: { at: "slot-2", number: 4 } } })).toEqual([]);
    expect(movedParts({ move: { throw: { board: "a", ring: 1 } } })).toEqual(["board-a-ring-1"]);
    expect(movedParts({ move: { choose: 9 } }, true)).toEqual(["option-9"]);
  });

  test("on a ring throws a dart into it, on an option chooses it, with no place chosen after", () => {
    const reach = targets(panelLayout(nadia, PANEL), nadia);
    expect(tapOn(targetOf(reach, "board-nadia-ring-3"), null)).toEqual({
      move: { throw: { board: "nadia", ring: 3 } },
      place: null,
    });
    expect(tapOn(targetOf(reach, "option-9"), null)).toEqual({ move: { choose: 9 }, place: null });
  });

  test("plays every move of every target's vector by a tap on the part it marks, every ring and option 24 across and more", {
    timeout: 60_000,
  }, () => {
    let played = 0;
    for (const { name, vector } of vectorsWithStart<unknown, State, Move>(folder)) {
      const read = sums.read(vector.scene);
      if (!read.ok || read.scene.targets === null) continue;
      for (const width of WIDTHS) {
        const l = panelLayout(read.scene, width);
        const at = targets(l, read.scene);
        for (const t of at) {
          const across = "ring" in t ? t.ring.outer - t.ring.inner : t.box.height;
          expect(across, `${name} ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.width, `${name} ${t.id}`).toBeGreaterThanOrEqual(24);
        }
        for (const step of vector.sequences.flat()) {
          if (step.state === undefined) continue;
          const [id] = movedParts(step, true);
          expect(tapOn(targetOf(at, id as string), null).move, name).toEqual(step.move);
          played += 1;
        }
      }
    }
    expect(played).toBeGreaterThan(20);
  });

  test("plays every move of every vector the panel draws by the taps on the parts it marks, each 24 by 24 and more", {
    timeout: 60_000,
  }, () => {
    let played = 0;
    for (const { name, vector } of vectorsWithStart<unknown, State, Move>(folder)) {
      const read = sums.read(vector.scene);
      if (!read.ok || read.scene.targets !== null || read.scene.alone !== null) continue;
      for (const width of WIDTHS) {
        const at = targets(layout(read.scene, width), read.scene);
        for (const t of at) {
          expect(t.box.width, `${name} ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${name} ${t.id}`).toBeGreaterThanOrEqual(24);
        }
        for (const [step, before] of vector.sequences.flatMap((sequence) =>
          sequence.map(
            (s, i) =>
              [s, stateBefore(sequence, i, (vector.start as { state: State }).state)] as const,
          ),
        )) {
          if (step.state === undefined || "suppose" in step.move) continue;
          let place: string | null = null;
          let move: Move | undefined;
          for (const id of movedParts(step)) {
            const held = place === null ? null : heldAt(read.scene, before, place);
            const tap = tapOn(targetOf(at, id), place, true, held);
            place = tap.place;
            move = tap.move;
          }
          expect(move, `${name} ${JSON.stringify(step.move)}`).toEqual(step.move);
          played += 1;
        }
      }
    }
    expect(played).toBeGreaterThan(100);
  });
});

describe("a refusal", () => {
  test("may come only on a scene with a pool, with darts to throw or that takes no choice", () => {
    expect(mayRefuse(named("sums-pool-cases"))).toBe(true);
    expect(mayRefuse(nadia)).toBe(true);
    expect(mayRefuse(key)).toBe(true);
    expect(mayRefuse(named("sums-riddle"))).toBe(false);
    expect(mayRefuse(named("number-puzzles-kai-two-darts"))).toBe(false);
  });

  test("is the reason of a move the rules refused, none of a move played or of no move", () => {
    expect(refusalOf({ ok: false, reason: "used" })).toBe("used");
    expect(refusalOf({ ok: true })).toBeUndefined();
    expect(refusalOf(undefined)).toBeUndefined();
  });

  test("has the words of each one the scene may bring, room for which is kept from the start", () => {
    const refused = "That tap is not allowed.";
    expect(refusalWords(named("sums-riddle"), "en")).toEqual([]);
    expect(refusalWords(nadia, "en")).toEqual([
      "Every dart is thrown: undo a throw to throw it again.",
      refused,
    ]);
    expect(refusalWords(key, "ru")).toEqual([said("ru").placeFirst, said("ru").refused]);
    expect(refusalWords(named("sums-column-carry"), "ru")).toEqual([
      said("ru").placeFirstDigit,
      said("ru").refused,
    ]);
    expect(refusalWords(named("sums-pool-cases"), "en")).toContain(said("en").used);
  });

  test("keeps the place chosen where the shell refuses its fill, and lets it go where the fill plays", () => {
    const fill = { move: { fill: { at: "slot-2", number: 3 } }, place: null } as const;
    expect(chosenAfter(fill, "slot-2", "failed")).toBe("slot-2");
    expect(chosenAfter(fill, "slot-2", undefined)).toBeNull();
    expect(chosenAfter({ place: "slot-4", picked: true }, "slot-2", undefined)).toBe("slot-4");
  });
});

describe("what the panel says after a tap", () => {
  const l = layout(key, PANEL);
  const reach = targets(l, key);
  const start = sums.start(key);

  test("a place chosen, and that a card goes there; nothing once it is let go", () => {
    const parts = partsOf(l, key, start, "en");
    const place = targetOf(reach, "brick-1-2");
    expect(tapSaid(tapOn(place, null), place, parts, undefined, "en")).toBe(
      "Row 1, brick 2: ?: tap a card among the options to put it there.",
    );
    expect(tapSaid(tapOn(place, "brick-1-2"), place, parts, undefined, "en")).toBe("");
    const ru = partsOf(l, key, start, "ru");
    expect(tapSaid(tapOn(place, null), place, ru, undefined, "ru")).toBe(
      "Ряд 1, кирпич 2: ?: нажми на карточку среди вариантов, чтобы поставить её сюда.",
    );
  });

  test("a place that holds a number chosen: that its card again empties it; and the place empty after it", () => {
    const state = { filled: { "brick-1-2": 5 }, chosen: null };
    const place = targetOf(reach, "brick-1-2");
    const said = (lang: "en" | "ru") =>
      tapSaid(tapOn(place, null), place, partsOf(l, key, state, lang), undefined, lang);
    expect(said("en")).toBe(
      "Row 1, brick 2: ?: tap a card among the options to put it there, or card 5 again to empty the place.",
    );
    expect(said("ru")).toBe(
      "Ряд 1, кирпич 2: ?: нажми на карточку среди вариантов, чтобы поставить её сюда, или ещё раз на карточку 5, чтобы освободить место.",
    );
    const card = targetOf(reach, "box-5");
    const tap = tapOn(card, "brick-1-2", key.chooses, heldAt(key, state, "brick-1-2"));
    const played = sums.play(key, state, tap.move as Move, AT);
    if (!played.ok) throw new Error(played.reason);
    expect(played.state).toEqual(start);
    expect(tapSaid(tap, card, partsOf(l, key, played.state, "en"), undefined, "en")).toBe(
      "Row 1, brick 2: ?",
    );
    // A supposition's number is not one put there; on a column the cards are digits.
    const supposed = { ...start, supposed: { at: "brick-1-2", number: 5 } };
    const under = partsOf(l, key, supposed, "en");
    expect(tapSaid(tapOn(place, null), place, under, undefined, "en")).toBe(
      "Row 1, brick 2: ?: tap a card among the options to put it there.",
    );
    const column = named("digits-2-key-ones");
    const lc = layout(column, PANEL);
    const cell = targetOf(targets(lc, column), "cell-3-2");
    const seven = { filled: { "cell-3-2": 7 }, chosen: null };
    const digit = (lang: "en" | "ru") => {
      const parts = partsOf(lc, column, seven, lang);
      return tapSaid(tapOn(cell, null, false), cell, parts, undefined, lang, 0, true);
    };
    expect(digit("en")).toMatch(/or digit 7 again to empty the place\.$/);
    expect(digit("ru")).toMatch(/или ещё раз на цифру 7, чтобы освободить место\.$/);
  });

  test("the place a fill filled and the card a choice chose, as they stand", () => {
    const card = targetOf(reach, "box-5");
    const filled = partsOf(l, key, { filled: { "brick-1-2": 5 }, chosen: null }, "en");
    expect(tapSaid(tapOn(card, "brick-1-2"), card, filled, undefined, "en")).toBe(
      "Row 1, brick 2: ?, 5",
    );
    // A choice on the riddle, whose scene takes one; the key's holds no card chosen.
    const riddle = named("sums-riddle");
    const lr = layout(riddle, PANEL);
    const five = targetOf(targets(lr, riddle), "box-5");
    const chosen = partsOf(lr, riddle, { filled: {}, chosen: 5 }, "en");
    expect(tapSaid(tapOn(five, null), five, chosen, undefined, "en")).toBe("Card 5, chosen");
    expect(
      tapSaid(tapOn(five, null), five, partsOf(lr, riddle, start, "en"), undefined, "en"),
    ).toBe("Card 5");
    expect(
      tapSaid(
        tapOn(card, null),
        card,
        partsOf(l, key, { filled: {}, chosen: 5 }, "en"),
        undefined,
        "en",
      ),
    ).toBe("Card 5");
  });

  test("the first card of a pool's number left chosen where its spent card is tapped", () => {
    const pool = named("sums-pool-cases");
    const lp = layout(pool, PANEL);
    const spent = targets(lp, pool).find((t) => t.id === "box-5") as Target;
    const state = sums.play(pool, sums.start(pool), { fill: { at: "slot-1", number: 5 } }, AT);
    if (!state.ok) throw new Error(state.reason);
    const chose = sums.play(pool, state.state, { choose: 5 }, AT);
    if (!chose.ok) throw new Error(chose.reason);
    const parts = partsOf(lp, pool, chose.state, "en");
    expect(tapSaid(tapOn(spent, null), spent, parts, undefined, "en")).toBe("Card 5, chosen");
  });

  test("why the rules refused it: a card spent, or another reason", () => {
    const card = targetOf(reach, "box-5");
    const parts = partsOf(l, key, start, "en");
    expect(tapSaid(tapOn(card, null), card, parts, "used", "en")).toBe(
      "That card is in a place already: choose a place first to move it there.",
    );
    expect(tapSaid(tapOn(card, null), card, parts, "not-a-move", "ru")).toBe("Так нажать нельзя.");
  });

  test("on a target, the ring a throw landed in and the darts left, the option chosen, and that every dart is thrown", () => {
    const l = panelLayout(nadia, PANEL);
    const t = l.target;
    if (t === null) throw new Error("no target");
    const reach = targets(l, nadia);
    const ring = targetOf(reach, "board-nadia-ring-3");
    const one = { darts: { nadia: [3] }, chosen: null };
    const state = { darts: { nadia: [2, 3] }, chosen: null };
    expect(dartsLeft(nadia, { darts: {}, chosen: null })).toBe(2);
    expect(dartsLeft(nadia, one)).toBe(1);
    expect(dartsLeft(nadia, state)).toBe(0);
    const en = targetParts(t, nadia, state, "en");
    expect(tapSaid(tapOn(ring, null), ring, en, undefined, "en", 1)).toBe(
      "Board Nadia, ring 3: scores 1: a dart thrown, 1 dart left",
    );
    expect(tapSaid(tapOn(ring, null), ring, en, undefined, "en", 2)).toBe(
      "Board Nadia, ring 3: scores 1: a dart thrown, 2 darts left",
    );
    expect(tapSaid(tapOn(ring, null), ring, en, undefined, "en", 0)).toBe(
      "Board Nadia, ring 3: scores 1: a dart thrown, none left",
    );
    const ru = targetParts(t, nadia, state, "ru");
    expect(tapSaid(tapOn(ring, null), ring, ru, undefined, "ru", 1)).toBe(
      "Мишень Nadia, кольцо 3: даёт 1: дротик брошен, осталось 1",
    );
    expect(tapSaid(tapOn(ring, null), ring, ru, undefined, "ru")).toBe(
      "Мишень Nadia, кольцо 3: даёт 1: дротик брошен, больше не осталось",
    );
    expect(tapSaid(tapOn(ring, null), ring, en, "no-dart", "en")).toBe(
      "Every dart is thrown: undo a throw to throw it again.",
    );
    expect(tapSaid(tapOn(ring, null), ring, ru, "no-dart", "ru")).toBe(
      "Все дротики брошены: отмени бросок, чтобы бросить снова.",
    );
    const option = targetOf(reach, "option-9");
    const chosen = targetParts(t, nadia, { ...state, chosen: 9 }, "en");
    expect(tapSaid(tapOn(option, null), option, chosen, undefined, "en")).toBe("Option 9, chosen");
    expect(tapSaid(tapOn(option, null), option, en, undefined, "en")).toBe("Option 9");
  });
});

describe("the marks", () => {
  const lesson = (parts: string[], best: Move[] = []): Lesson<State, Move> =>
    ({
      step: 0,
      parts,
      solver: { shows: ["best_path"], best },
    }) as unknown as Lesson<State, Move>;

  test("the ring of a supposition, the place chosen, a lesson's parts and next tap, highlights and the cursor, in order", () => {
    const laid = supposition(fork, { ...sums.start(fork), supposed: { at: "slot-2", number: 4 } });
    const marks = panelMarks(
      laid,
      ["slot-3"],
      lesson(["line-left"], [{ move: { fill: { at: "slot-3", number: 6 } } }] as never),
      ["slot-1"],
      "box-3",
    );
    expect(marks).toEqual([
      { id: "line-bottom", kind: "break" },
      { id: "slot-3", kind: "picked" },
      { id: "line-left", kind: "lesson" },
      { id: "slot-3", kind: "hint" },
      { id: "box-6", kind: "hint" },
      { id: "slot-1", kind: "highlight" },
      { id: "box-3", kind: "cursor" },
    ]);
    expect(panelMarks(null, [], undefined, [], undefined)).toEqual([]);
  });

  test("a line's band widened, a circle and a tag round, a brick and a card closer in, all within the panel", () => {
    const l = layout(fork, PANEL);
    const parts = new Map(partsOf(l, fork, sums.start(fork), "en").map((p) => [p.id, p]));
    const line = markShape(
      { id: "line-left", kind: "highlight" },
      parts.get("line-left") as never,
      l,
    );
    expect("polygon" in line && line.polygon.length).toBe(4);
    const slot = markShape({ id: "slot-2", kind: "picked" }, parts.get("slot-2") as never, l);
    expect("rect" in slot && slot.rect.r).toBeCloseTo(
      ((parts.get("slot-2")?.box.width ?? 0) + 4) / 2,
    );
    const wall = layout(key, PANEL);
    const bricks = new Map(partsOf(wall, key, sums.start(key), "en").map((p) => [p.id, p]));
    const brick = bricks.get("brick-2-1") as never as { box: { x: number; width: number } };
    const lessonMark = markShape({ id: "brick-2-1", kind: "lesson" }, brick as never, wall);
    expect("rect" in lessonMark && lessonMark.rect.x).toBe(brick.box.x - 12);
    const cursor = markShape({ id: "box-2", kind: "cursor" }, bricks.get("box-2") as never, wall);
    expect("rect" in cursor && cursor.rect.r).toBe(6);
    const edge = markShape(
      { id: "box-2", kind: "hint" },
      { id: "box-2", box: { x: 0, y: 0, width: 46, height: 40 } },
      wall,
    );
    expect("rect" in edge && edge.rect.x).toBe(1.5);
  });

  test("on a target, a lesson's next tap marks the ring of a throw and the option of a choice", () => {
    const next = lesson([], [{ move: { choose: 9 } }] as never);
    expect(panelMarks(null, [], next, [], undefined, true)).toEqual([
      { id: "option-9", kind: "hint" },
    ]);
    const thrown = lesson([], [{ move: { throw: { board: "nadia", ring: 2 } } }] as never);
    expect(panelMarks(null, [], thrown, [], "option-2", true)).toEqual([
      { id: "board-nadia-ring-2", kind: "hint" },
      { id: "option-2", kind: "cursor" },
    ]);
  });

  test("a ring's and a dart's mark a circle round them, an option's a pill, a board's a rectangle", () => {
    const l = panelLayout(nadia, PANEL);
    const t = l.target;
    if (t === null) throw new Error("no target");
    const state = { darts: { nadia: [1] }, chosen: null };
    const parts = new Map(targetParts(t, nadia, state, "en").map((p) => [p.id, p]));
    const shape = (id: string, kind = "cursor") =>
      markShape({ id, kind }, parts.get(id) as never, l);
    const ring = shape("board-nadia-ring-3");
    const outer = t.boards[0]?.rings[2]?.outer ?? 0;
    expect("rect" in ring && ring.rect).toMatchObject({ width: 2 * outer + 12, r: outer + 6 });
    const dart = shape("board-nadia-dart-1");
    expect("rect" in dart && dart.rect.r).toBeCloseTo(
      (parts.get("board-nadia-dart-1")?.box.width ?? 0) / 2 + 6,
    );
    const option = shape("option-9", "hint");
    if (!("rect" in option)) throw new Error("no rectangle");
    expect(option.rect.r).toBeCloseTo(option.rect.height / 2);
    const board = shape("board-nadia");
    expect("rect" in board && board.rect.r).toBe(10);
  });

  test("keeps a line's mark within the panel", () => {
    const band = [
      { x: 2, y: 2 },
      { x: 50, y: 2 },
      { x: 50, y: 20 },
      { x: 2, y: 20 },
    ];
    const shape = markShape(
      { id: "line-left", kind: "hint" },
      { id: "line-left", box: { x: 2, y: 2, width: 48, height: 18 }, outline: [band] },
      { width: 60, height: 30 },
    );
    expect("polygon" in shape && shape.polygon).toEqual([
      { x: 1.5, y: 1.5 },
      { x: 58.5, y: 1.5 },
      { x: 58.5, y: 28.5 },
      { x: 1.5, y: 28.5 },
    ]);
  });

  test("widens a rectangle's corners out by the distance from both its sides", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(widened(square, 2)).toEqual([
      { x: -2, y: -2 },
      { x: 12, y: -2 },
      { x: 12, y: 12 },
      { x: -2, y: 12 },
    ]);
  });
});
