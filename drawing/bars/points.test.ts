// The panel of bars over points in Node, at every state the scene vectors reach and at the widths a
// panel is tried at: the parts it reports are the kind's, less the heads the state does not hold;
// everything lies within the panel and a swap moves nothing but the cards; every target is a
// finger's size and no two overlap; what a tap plays and where the keys come back to; what a step
// hides; the answer; and the words in both languages, in which no number stands below zero.
import { describe, expect, test } from "vitest";
import { bars } from "../../kinds/bars/index.ts";
import type { AnyMove } from "../../kinds/bars/modes.ts";
import { parts } from "../../kinds/bars/parts.ts";
import type { PointsMove, PointsScene, PointsState } from "../../kinds/bars/points.ts";
import {
  keptTarget,
  mayFall,
  movedIn,
  type PointsLayout,
  pointsLayout,
  pointsTargets,
} from "./points.ts";
import {
  type PointsShowing,
  pointsAnswer,
  pointsFigures,
  pointsMarks,
  pointsReported,
  pointsWords,
} from "./pointsShown.ts";
import { kindSaid, pointsRefusal, pointsSaid } from "./pointsText.ts";
import { LEAST } from "./strips.ts";
import { namedPoints, overlap, pointsVectors, WIDTHS, within } from "./vectors.fixture.ts";

const langs = ["en", "ru"] as const;
const laid = (scene: PointsScene, state: PointsState, width: number, hidden: string[] = []) =>
  pointsLayout(scene, state, width, { lang: "en", hidden });
const ids = (l: PointsLayout, scene: PointsScene) =>
  pointsReported(l, scene, undefined, "en").map(({ id }) => id);
const every = pointsVectors.flatMap(({ file, scene, states }) =>
  WIDTHS.map((width) => [file, width, scene, states] as const),
);
const key = namedPoints("legs-and-ears-4-key");
const quiz = namedPoints("points-quiz-left-out");
const riddle = namedPoints("legs-and-ears-4-riddle");

describe("the panel of points", () => {
  test.each(every)(
    "reports the kind's parts, within itself, of %s at %i",
    (_f, width, scene, states) => {
      const order = parts(scene);
      for (const state of states) {
        const l = laid(scene, state, width);
        const reported = pointsReported(l, scene, undefined, "en");
        const now = reported.map(({ id }) => id);
        expect(order.map(({ id }) => id).filter((id) => now.includes(id))).toEqual(now);
        const always = order.filter(({ of }) => of !== "head").map(({ id }) => id);
        expect(now).toEqual(expect.arrayContaining(always));
        const cards = reported.filter(({ id }) => /-\d+$/.test(id) && !id.startsWith("option"));
        expect(cards).toHaveLength(scene.free + (scene.kept?.count ?? 0));
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        for (const { id, box, label } of reported) {
          expect(within(box, panel), `${id} ${JSON.stringify(box)}`).toBe(true);
          expect(label, id).not.toMatch(/[{}]|undefined/);
        }
      }
    },
  );

  test.each(every)(
    "moves nothing but the cards as the learner plays %s at %i",
    (_f, width, scene, states) => {
      const fixed = (state: PointsState) => {
        const l = laid(scene, state, width);
        const trays = l.kinds.map(({ box, tray, name }) => ({ box, tray, name }));
        const numbers = l.numbers.map(({ box, frame }) => ({ box, frame }));
        return { height: l.height, trays, numbers, options: l.options.map(({ box }) => box) };
      };
      const start = fixed(bars.start(scene) as PointsState);
      for (const state of states) expect(fixed(state)).toEqual(start);
    },
  );

  test.each(every)(
    "gives every target a finger's size, apart, in %s at %i",
    (_f, width, scene, states) => {
      for (const state of states) {
        const targets = pointsTargets(laid(scene, state, width));
        targets.forEach(({ id, box }, i) => {
          expect(box.width, id).toBeGreaterThanOrEqual(LEAST - 0.001);
          expect(box.height, id).toBeGreaterThanOrEqual(LEAST);
          for (const other of targets.slice(i + 1)) {
            const inner = { ...box, x: box.x + 0.01, width: box.width - 0.02 };
            expect(overlap(inner, other.box), `${id} ${other.id}`).toBe(false);
          }
        });
      }
    },
  );

  test("writes the longest name of what is counted beside both numbers within the panel", () => {
    for (const label of ["Summed coins", "Всего очков", "WWWWWWWWWWWW", null]) {
      for (const [sum, total] of [
        [true, 98],
        [true, null],
        [false, 108],
      ] as const) {
        const scene: PointsScene = { ...key, label, sum, total };
        for (const width of WIDTHS) {
          for (const lang of langs) {
            const { numbers } = pointsLayout(scene, {}, width, { lang });
            const last = numbers.at(-1)?.frame ?? { x: width, width: 0 };
            const said = `${label} ${total} ${lang} ${width}`;
            expect(last.x + last.width, said).toBeLessThanOrEqual(width - 5 + 1e-6);
          }
        }
      }
    }
  });

  test("keeps the key within what a phone shows under a statement, and its words within the panel", {
    timeout: 60_000,
  }, () => {
    expect(laid(key, {}, 298).height).toBeLessThan(230);
    for (const lang of langs) {
      for (const { scene } of pointsVectors) {
        for (const width of WIDTHS) {
          const l = pointsLayout(scene, {}, width, { lang });
          for (const { drawn, room } of pointsWords(l)) {
            expect("x" in drawn && drawn.x + room, JSON.stringify(drawn)).toBeLessThanOrEqual(
              width,
            );
          }
          const line = l.numbers.at(-1);
          expect((line?.box.x ?? 0) + (line?.box.width ?? 0)).toBeLessThanOrEqual(width);
        }
      }
    }
  });
});

describe("a tap on points", () => {
  test("on a card of the first row swaps one, on one of the second gives it back, on a kept one nothing", () => {
    const l = laid(quiz, { swapped: 2, chosen: null }, 298);
    const move = (id: string) => pointsTargets(l).find((target) => target.id === id)?.move;
    expect(move("right-1")).toEqual({ swap: { count: 1 } });
    expect(move("right-8")).toEqual({ swap: { count: 1 } });
    expect(move("wrong-1")).toEqual({ swap: { count: -1 } });
    expect(move("none-1")).toBeUndefined();
    expect(move("option-8")).toEqual({ choose: "8" });
    const told = namedPoints("points-told");
    expect(pointsTargets(laid(told, {}, 298))).toEqual([]);
    expect(pointsTargets(laid(riddle, {}, 298)).map(({ id }) => id)).toEqual(
      ["1", "2", "3", "4"].map((n) => `option-${n}`),
    );
  });

  test("brings the keys back to a card that does the same", () => {
    const at = (swapped: number) => pointsTargets(laid(key, { swapped }, 298));
    const swap = { id: "hit-12", role: "swap 1" };
    expect(keptTarget(at(1), swap)?.id).toBe("hit-11");
    expect(keptTarget(at(1), { ...swap, id: "hit-3" })?.id).toBe("hit-3");
    expect(keptTarget(at(0), { id: "miss-1", role: "swap -1" })).toBeUndefined();
  });

  test("marks the card a move takes, by the state it leads to", () => {
    const moved = (move: PointsMove, swapped: number) => {
      const done = bars.play(key, { swapped }, move as AnyMove, { version: 0, seed: "0" });
      if (!done.ok) throw new Error(done.reason);
      return movedIn(key)({ move, state: done.state as PointsState });
    };
    expect(moved({ swap: { count: 1 } }, 0)).toEqual(["hit-12"]);
    expect(moved({ swap: { count: 3 } }, 2)).toEqual(["hit-10"]);
    expect(moved({ swap: { count: -1 } }, 3)).toEqual(["miss-3"]);
    expect(movedIn(key)({ move: { choose: "9" }, state: {} })).toEqual(["option-9"]);
  });

  test("may be refused only where the points could fall below zero", () => {
    expect(mayFall(key)).toBe(true);
    expect(mayFall(namedPoints("points-both-bring"))).toBe(false);
    expect(mayFall(riddle)).toBe(false);
    expect(pointsRefusal("below-zero", "en")).toMatch(/not enough left/);
    expect(pointsRefusal("below-zero", "ru")).toMatch(/Отнимать больше/);
    expect(pointsRefusal("no-heads", "ru")).toBe("Так нажать нельзя.");
  });
});

describe("what a step hides of points", () => {
  test("is not laid and moves nothing shown", () => {
    for (const width of WIDTHS) {
      const boxes = new Map(
        pointsReported(laid(quiz, {}, width), quiz, undefined, "en").map((p) => [p.id, p.box]),
      );
      for (const hidden of [["sum"], ["total"], ["sum", "total"], ["option-6"]]) {
        const l = laid(quiz, {}, width, hidden);
        expect(ids(l, quiz)).toEqual([...boxes.keys()].filter((id) => !hidden.includes(id)));
        for (const part of pointsReported(l, quiz, undefined, "en")) {
          expect(part.box).toEqual(boxes.get(part.id));
        }
      }
    }
  });
});

describe("what the panel of points says", () => {
  test("is what a kind gives or takes away, in words, and never a number below zero", {
    timeout: 60_000,
  }, () => {
    const [hit, miss] = key.kinds;
    expect(langs.map((lang) => kindSaid(hit, lang))).toEqual(["Hit: gives 5", "Hit: даёт 5"]);
    expect(langs.map((lang) => kindSaid(miss, lang))).toEqual([
      "Miss: takes away 1",
      "Miss: отнимает 1",
    ]);
    expect(langs.map((lang) => quiz.kept && kindSaid(quiz.kept, lang))).toEqual([
      "Left out: gives nothing",
      "Left out: ничего не даёт",
    ]);
    for (const { scene, states } of pointsVectors) {
      for (const lang of langs) {
        for (const state of states) {
          const l = pointsLayout(scene, state, 298, { lang });
          const drawn = [...pointsFigures(l, undefined), ...pointsWords(l).map((one) => one.drawn)];
          const said = [
            ...drawn.flatMap((one) => ("text" in one ? [one.text] : [])),
            ...pointsReported(l, scene, undefined, lang).flatMap(({ label, look }) => [
              label,
              look,
            ]),
          ];
          for (const one of said) expect(one).not.toMatch(/[-−–]\s*\d/);
        }
      }
    }
    expect(langs.map((lang) => pointsSaid(lang).panel)).toEqual([
      "Heads of two kinds and their points.",
      "Карточки двух видов и их очки.",
    ]);
  });

  test("is the cards of each kind, the points now and the total", () => {
    const looks = (scene: PointsScene, state: PointsState, showing?: PointsShowing) =>
      new Map(
        pointsReported(laid(scene, state, 298), scene, showing, "en").map((p) => [
          p.id,
          `${p.label} | ${p.look}`,
        ]),
      );
    const three = looks(key, { swapped: 3 });
    expect(three.get("hit")).toBe("Hit: gives 5 | cards: 9");
    expect(three.get("miss-3")).toBe("Miss, card 3 | ");
    expect(three.get("sum")).toBe("Points | 42");
    expect(three.get("total")).toBe("must be | 42");
    expect(looks(riddle, {}).get("head-1")).toBe("covered card 1 | ");
    expect(looks(riddle, {}).get("hit")).toBe("Hit: gives 3 | ");
    expect(looks(namedPoints("points-both-bring"), {}).get("sum")).toBe("In all | 16");
    const shown = pointsAnswer(quiz, []) as PointsShowing;
    const answered = looks(quiz, { chosen: "8" }, shown);
    expect(answered.get("right")).toBe("Right: gives 4 | cards: 10, the answer: 8");
    expect(answered.get("option-8")).toBe("8 | chosen, the answer");
  });

  test("shows the answer by the kind asked, ringing the option the step shows", () => {
    expect(pointsAnswer(quiz, [])).toEqual({ kind: "right", number: 8, framed: ["option-8"] });
    expect(pointsAnswer(quiz, ["right"])).toEqual({ kind: "right", number: 8, framed: [] });
    expect(pointsAnswer(key, [])).toEqual({ kind: "hit", number: 9, framed: [] });
    expect(pointsAnswer(namedPoints("points-told"), [])).toBe("no-goal");
    const shown = pointsAnswer(quiz, []) as PointsShowing;
    const l = laid(quiz, {}, 298);
    const added = pointsFigures(l, shown).filter((one) => one.look === "brace-number answer");
    expect(added).toMatchObject([{ text: "8" }]);
    const marks = pointsMarks(quiz, shown, undefined, ["wrong"], "option-2");
    expect(marks.map(({ id, kind }) => `${kind} ${id}`)).toEqual([
      "answer option-8",
      "highlight wrong",
      "cursor option-2",
    ]);
  });
});
