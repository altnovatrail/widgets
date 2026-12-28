// Left and right balls on the panel of boxes: the letter of the hand on each ball, faded too, and
// on the tag of its box, in the text language; the words of a row, a box and a pair wanted; and the
// showings over a pair, the box that stays short among them.
import { describe, expect, test } from "vitest";
import type { Drawn } from "../line/shapes.ts";
import { layout } from "./layout.ts";
import { answerShown, type Showing, shownLaid, unluckyShown } from "./showings.ts";
import { partsOf, shownFigures, targetsOf } from "./shown.ts";
import { wantSaid } from "./text.ts";
import { named, PANEL, sceneOf } from "./vectors.fixture.ts";

const gloves = named("sure-to-get-gloves");
const letters = (figures: readonly Drawn[]) =>
  figures.flatMap((f) => (f.el === "text" && f.look.includes("hand-letter") ? [f.text] : []));

describe("the letter of a hand", () => {
  test("stands on every ball in the bag and on its box's tag, in the text language", () => {
    for (const [lang, left, right] of [
      ["en", "L", "R"],
      ["ru", "Л", "П"],
    ] as const) {
      const l = layout(gloves, PANEL, [], false, lang);
      const { stamps } = shownFigures(l, gloves, { out: { "black-left": 1 }, chosen: null });
      const on = stamps.flatMap((s) => letters(s.figures));
      expect(on.filter((text) => text === left)).toHaveLength(5);
      expect(on.filter((text) => text === right)).toHaveLength(5);
      expect(l.stamps.flatMap((s) => letters(s.figures))).toEqual([left, right, left, right]);
    }
  });

  test("stands on no ball of a bag without hands", () => {
    const key = named("boxes-sure-key");
    const { stamps } = shownFigures(layout(key, PANEL), key, { out: {} });
    expect(stamps.flatMap((s) => letters(s.figures))).toEqual([]);
  });
});

describe("the words", () => {
  test("name the hand after the colour, in Russian in its noun's gender", () => {
    const l = layout(gloves, PANEL);
    const labels = (lang: "en" | "ru") =>
      new Map(partsOf(l, gloves, { out: {}, chosen: null }, lang).map((p) => [p.id, p.label]));
    expect(labels("en").get("in-black-left")).toBe("black left row");
    expect(labels("ru").get("in-black-left")).toBe("чёрный левый ряд");
    expect(labels("ru").get("box-white-right")).toBe("белая правая коробка");
  });

  test("say what pair is wanted", () => {
    expect(wantSaid({ pair: null }, "en")).toBe("wanted: a left and a right of one colour");
    expect(wantSaid({ pair: null }, "ru")).toBe("нужно: левый и правый одного цвета");
    expect(wantSaid({ pair: "black" }, "en")).toBe("wanted: a left and a right black");
    expect(wantSaid({ pair: "black" }, "ru")).toBe("нужно: чёрный левый и правый");
  });
});

test("a tap takes a ball of the hand its row holds", () => {
  const l = layout(gloves, PANEL);
  const out = { "black-left": 3 };
  expect(targetsOf(l, gloves, { out, chosen: null }).map((t) => t.id)).toEqual([
    ...["in-black-right", "in-white-left", "in-white-right"],
    ...["option-3", "option-5", "option-6", "option-9"],
  ]);
});

describe("the showings", () => {
  test("lay one hand of each colour and the ball that then must help, six in all", () => {
    const l = layout(gloves, PANEL);
    const answer = answerShown(gloves, { out: { "black-left": 2 }, chosen: null }) as Showing;
    expect(answer.numbered).toHaveLength(6);
    expect(answer.framed).toContain("option-6");
    const laid = shownLaid(l, answer);
    expect(laid.stamps).toHaveLength(4);
    expect(laid.stamps.flatMap((s) => letters(s.figures))).toHaveLength(4);
    const worst = unluckyShown(gloves, { out: {}, chosen: null }) as Showing;
    expect(worst.faded).toHaveLength(6);
    expect(worst.framed).toEqual(worst.faded.slice(-1));
  });

  test("ring every box that stays short where the pair never comes", () => {
    const ball = (color: string, hand: string) => ({ color, hand, count: 1 });
    const never = (pair: unknown) =>
      sceneOf({
        bag: { look: "box", balls: [ball("red", "left"), ball("blue", "right")] },
        moves: ["out"],
        goal: { sure: { pair } },
      });
    expect((unluckyShown(never(true), { out: {} }) as Showing).framed).toEqual([
      "box-red-left",
      "box-blue-right",
    ]);
    expect((unluckyShown(never("red"), { out: {} }) as Showing).framed).toEqual(["box-red-left"]);
  });
});
