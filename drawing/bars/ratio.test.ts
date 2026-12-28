// The panel of a ratio of bars in Node, at every state the scene vectors reach and at the widths a
// panel is tried at: the parts it reports are the kind's; everything lies within the panel and a
// cut moves nothing but the strips; every target is a finger's size and no two overlap; the parts
// of the two rows are as wide until they are one size, and to one scale from then on; what a tap
// plays; what a step hides and the host's touches leave out; the answer; and the words in both
// languages, a change of every way.
import { describe, expect, test } from "vitest";
import { parts } from "../../kinds/bars/parts.ts";
import type { RatioScene, RatioState } from "../../kinds/bars/ratio.ts";
import { reckon } from "../cards/picture.ts";
import { type ModeShowing, modeAnswer, modeMarks } from "./modePanel.ts";
import { type RatioLayout, ratioLayout } from "./ratio.ts";
import { hatch, ratioPanel } from "./ratioShown.ts";
import { changeText } from "./ratioText.ts";
import { LEAST } from "./strips.ts";
import { namedRatio, overlap, ratioVectors, WIDTHS, within } from "./vectors.fixture.ts";

const langs = ["en", "ru"] as const;
const laid = (scene: RatioScene, state: RatioState, width: number, hidden: string[] = []) =>
  ratioLayout(scene, state, width, { lang: "en", hidden });
const at = (before: number, after: number): RatioState => ({ split: { before, after } });
const every = ratioVectors.flatMap(({ file, scene, states }) =>
  WIDTHS.map((width) => [file, width, scene, states] as const),
);
const looks = (l: RatioLayout, scene: RatioScene, showing?: ModeShowing) =>
  new Map(
    ratioPanel.reported(l, scene, showing, "en").map((p) => [p.id, `${p.label} | ${p.look}`]),
  );
const key = namedRatio("ratio-sharing-5-key-part");
const all = namedRatio("ratio-sharing-5-key-all");
const fork = namedRatio("ratio-sharing-5-fork");
const gap = namedRatio("ratio-gap");
const fewer = namedRatio("ratio-fewer");

describe("the panel of a ratio", () => {
  test.each(every)(
    "reports the kind's parts, within itself, of %s at %i",
    (_f, width, scene, states) => {
      const order = parts(scene).map(({ id }) => id);
      const panel = { x: 0, y: 0, width, height: 0 };
      for (const state of states) {
        for (const lang of langs) {
          const l = ratioLayout(scene, state, width, { lang });
          const reported = ratioPanel.reported(l, scene, undefined, lang);
          expect(reported.map(({ id }) => id)).toEqual(order);
          for (const { id, box, label, look } of reported) {
            expect(within(box, { ...panel, height: l.height }), id).toBe(true);
            expect(`${label} ${look}`, id).not.toMatch(/[{}]|undefined/);
          }
          for (const { drawn, room } of ratioPanel.figures(l, undefined)) {
            if (!("text" in drawn)) continue;
            expect(drawn.text).not.toMatch(/[{}]|undefined/);
            if (room === undefined) continue;
            const end = drawn.look.includes("end") ? drawn.x - room : drawn.x + room;
            expect(end, drawn.text).toBeGreaterThanOrEqual(0);
            expect(end, drawn.text).toBeLessThanOrEqual(width);
            // No line is squeezed by more than a sixth in the widest face.
            expect(reckon(drawn.text) * drawn.size * 0.85).toBeLessThanOrEqual(room + 1e-6);
          }
        }
      }
    },
  );

  test.each(every)(
    "moves nothing but the strips as the learner cuts %s at %i",
    (_f, width, scene, states) => {
      const fixed = (state: RatioState) => {
        const l = laid(scene, state, width);
        return {
          height: l.height,
          rows: l.rows.map(({ title, box, sides, cards }) => ({
            title,
            box,
            sides: sides.map(({ box: { y, height } }) => ({ y, height })),
            cards: cards.map(({ id, box: card }) => ({ id, card })),
          })),
          asked: l.asked,
          note: l.note.y,
          options: l.options,
        };
      };
      for (const state of states) expect(fixed(state)).toEqual(fixed(at(1, 1)));
    },
  );

  test.each(every)("gives every target a finger's size, apart, in %s at %i", (_f, width, scene) => {
    const targets = ratioPanel.targets(laid(scene, {}, width));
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
    for (const { file, scene } of ratioVectors) {
      expect(laid(scene, {}, 298).height, file).toBeLessThanOrEqual(400);
      expect(laid(scene, {}, 640).height, file).toBeLessThanOrEqual(510);
    }
  });
});

describe("the rows of a ratio", () => {
  const wide = (l: RatioLayout, row: number, side: number) =>
    l.rows[row]?.sides[side]?.box.width ?? 0;

  test("lay a part as wide in both until every part is one size, and to one scale from then on", () => {
    for (const width of WIDTHS) {
      const apart = laid(key, at(1, 1), width);
      const part = wide(apart, 0, 0) / 2;
      expect(wide(apart, 0, 1)).toBeCloseTo(3 * part);
      expect(wide(apart, 1, 0)).toBeCloseTo(5 * part);
      expect(apart.brace).toBeNull();
      expect(apart.note.text).toMatch(/may differ/);
      // A cut makes the parts smaller and leaves the strips as they are.
      const thirds = laid(key, at(3, 1), width);
      expect(wide(thirds, 0, 0)).toBeCloseTo(2 * part);
      expect(thirds.rows[0]?.sides[0].cells).toHaveLength(6);
      const even = laid(key, at(2, 1), width);
      expect(even.note.text).toBe("All the parts are equal.");
      expect(wide(even, 0, 1)).toBeCloseTo(wide(even, 1, 1));
      expect(wide(even, 0, 0)).toBeCloseTo((wide(even, 1, 0) * 4) / 5);
    }
  });

  test("tell what came, went or passed over, under one brace with the number told", () => {
    const changed = (scene: RatioScene, state: RatioState) => {
      const l = laid(scene, state, 298);
      const after = l.rows[1]?.sides ?? [];
      return {
        is: after.map(({ cells }) => cells.map((cell) => cell.is[0]).join("")),
        brace: [l.brace?.side, l.brace?.text, l.brace?.curve.width],
        before: l.rows[0]?.sides.every(({ cells }) => cells.every(({ is }) => is === "kept")),
        cell: after[0]?.cells[0]?.box.width ?? 0,
      };
    };
    const came = changed(key, at(2, 1));
    expect(came).toMatchObject({ is: ["kkkkc", "kkkkkk"], before: true });
    expect(came.brace).toEqual(["over", "8", came.cell]);
    // At a cut twice as fine, twice as many came.
    const finer = changed(key, at(4, 2));
    expect(finer.is).toEqual(["kkkkkkkkcc", "kkkkkkkkkkkk"]);
    expect(finer.brace[2]).toBeCloseTo(2 * finer.cell);
    const passed = changed(fork, at(1, 2));
    expect(passed.is).toEqual(["kkkk", "ck"]);
    expect(passed.brace.slice(0, 2)).toEqual(["over", "12"]);
    const each = changed(gap, {});
    expect(each.is).toEqual(["kkccc", "kkkkkccc"]);
    const went = changed(fewer, at(2, 1));
    expect(went.is).toEqual(["kk", "kkkkkggg"]);
    expect(went.brace.slice(0, 2)).toEqual(["under", "18"]);
    expect(went.brace[2]).toBeCloseTo(3 * went.cell);
    // Passed over the other way, it stands at the end of the first.
    const back = { ...fork, before: [2, 1], after: [5, 1], moved: 1 } as const;
    const made = {
      cells: { before: [4, 2], after: [5, 1] },
      split: { before: 2, after: 1 },
    } as const;
    expect(changed({ ...back, ...made }, at(2, 1)).is).toEqual(["kkkkc", "k"]);
  });

  test("say the change in words, whatever way it goes", () => {
    const said = (scene: RatioScene, members: Partial<RatioScene> = {}) =>
      langs.map((lang) => changeText({ ...scene, ...members }, lang));
    expect(said(key)).toEqual(["Red: 8 more", "Red: прибавилось 8"]);
    expect(said(fewer)).toEqual(["Cards: 18 fewer", "Cards: убавилось 18"]);
    expect(said(gap)).toEqual(["Ada, Bo: 9 more each", "Ada, Bo: прибавилось по 9"]);
    expect(said(gap, { moved: -3 })).toEqual(["Ada, Bo: 9 fewer each", "Ada, Bo: убавилось по 9"]);
    expect(said(fork)[0]).toBe("Left box → Right box: 12");
    expect(said(fork, { moved: 1 })[0]).toBe("Right box → Left box: 12");
  });

  test("hatch a part within it", () => {
    for (const box of [
      { x: 5, y: 9, width: 6, height: 30 },
      { x: 0, y: 0, width: 90, height: 22 },
    ]) {
      const drawn = hatch(box);
      const numbers = ("d" in drawn ? drawn.d : "").match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      expect(numbers.length).toBeGreaterThan(8);
      numbers.forEach((n, i) => {
        const [from, long] = i % 2 === 0 ? [box.x, box.width] : [box.y, box.height];
        expect(n).toBeGreaterThanOrEqual(from - 1e-6);
        expect(n).toBeLessThanOrEqual(from + long + 1e-6);
      });
    }
  });
});

describe("a tap on a ratio", () => {
  test("on a card cuts its row, on an option chooses it", () => {
    const targets = ratioPanel.targets(laid(all, {}, 298));
    const move = (id: string) => targets.find((target) => target.id === id)?.move;
    expect(move("split-before-2")).toEqual({ split: { row: "before", into: 2 } });
    expect(move("split-after-1")).toEqual({ split: { row: "after", into: 1 } });
    expect(move("option-80")).toEqual({ choose: "80" });
    expect(ratioPanel.buttons(all)).toHaveLength(10);
    for (const { id, box, move: made } of targets) {
      if (made === null) throw new Error(id);
      expect(ratioPanel.tapped(made)).toEqual([id]);
      const said = ratioPanel.echoed({ id, box, move: made }, laid(all, {}, 298));
      expect(said).toBe("split" in made ? made.split.row : id);
    }
  });

  test("needs no words where the cut stands already, and no line for them", () => {
    expect(ratioPanel.refusals(all, "en")).toEqual([]);
    expect(ratioPanel.refusal("cut-so", "en")).toBe("");
    expect(ratioPanel.refusal("no-undo", "ru")).toBe("Так нажать нельзя.");
    expect(langs.map((lang) => ratioPanel.said(lang).panel)).toEqual([
      "Two amounts in equal parts, before a change and after it.",
      "Два количества в равных частях: было и стало.",
    ]);
  });
});

describe("what a step hides of a ratio", () => {
  test("is not laid and moves nothing shown, its room given back at the foot alone", () => {
    const boxes = new Map(
      ratioPanel.reported(laid(all, {}, 298), all, undefined, "en").map((p) => [p.id, p.box]),
    );
    for (const hidden of [["change"], ["asked"], ["split-before-3"], ["option-40"]]) {
      const l = laid(all, {}, 298, hidden);
      const shown = ratioPanel.reported(l, all, undefined, "en");
      expect(shown.map(({ id }) => id)).toEqual(
        [...boxes.keys()].filter((id) => !hidden.includes(id)),
      );
      for (const { id, box } of shown) expect(box).toEqual(boxes.get(id));
    }
    const cards = [1, 2, 3, 4, 5].map((n) => `split-before-${n}`);
    expect(laid(all, {}, 298, cards).rows[0]?.words).toEqual([]);
    const whole = laid(key, {}, 298);
    expect(laid(key, {}, 298, ["asked"]).height).toBeLessThan(whole.height);
  });

  test("is every card where the host takes the touches, with their room", () => {
    const hosted = ratioLayout(all, {}, 298, { lang: "en", hosted: true });
    expect(ratioPanel.targets(hosted).map(({ id }) => id)).toEqual([
      ...["option-40", "option-80", "option-88"],
    ]);
    expect(hosted.height).toBeLessThan(laid(all, {}, 298).height - 60);
  });
});

describe("what the panel of a ratio says", () => {
  test("is each row's ratio and cut, each strip's parts, and what is asked", () => {
    const even = looks(laid(all, { ...at(2, 1), chosen: "88" }, 298), all);
    expect(even.get("before")).toBe("Before | 2 : 3, every part cut in 2");
    expect(even.get("after")).toBe("After | 5 : 6");
    expect(even.get("before-red")).toBe("Before, Red | parts: 4");
    expect(even.get("after-red")).toBe("After, Red | parts: 5, parts that came: 1");
    expect(even.get("change")).toBe("the change | Red: 8 more");
    expect(even.get("asked")).toBe("in all: | asked");
    expect(even.get("split-before-2")).toBe("Before: cut every part in 2 | stands now");
    expect(even.get("split-after-1")).toBe("After: cut no part | stands now");
    expect(even.get("split-after-3")).toBe("After: cut every part in 3 | ");
    expect(even.get("option-88")).toBe("88 | chosen");
    expect(looks(laid(fewer, at(2, 1), 298), fewer).get("after-cards")).toBe(
      "After, Cards | parts: 5, parts that went: 3",
    );
    expect(looks(laid(fewer, {}, 298), fewer).get("asked")).toBe("Cards: | asked");
    const wide = { ...all, goal: { of: "gap", at: "after" } } as const;
    expect(looks(laid(wide, {}, 298), wide).get("asked")).toBe("difference: | asked");
  });

  test("is the answer in the place of the one asked, the option ringed", () => {
    const shown = modeAnswer(all, "asked", []) as ModeShowing;
    expect(shown).toEqual({ number: 80, framed: ["option-80"] });
    expect(modeAnswer(all, "asked", ["asked"])).toEqual({ number: 80, framed: [] });
    expect(modeAnswer(all, "asked", ["option-80"])).toEqual({
      number: null,
      framed: ["option-80"],
    });
    expect(modeAnswer(all, "asked", ["before"])).toBe("no-answer");
    expect(modeAnswer(namedRatio("ratio-cases"), "asked", [])).toBe("no-goal");
    const l = laid(all, {}, 298);
    expect(looks(l, all, shown).get("asked")).toBe("in all: | asked, the answer: 80");
    expect(looks(l, all, shown).get("option-80")).toBe("80 | the answer");
    const texts = (showing?: ModeShowing) =>
      ratioPanel
        .figures(l, showing)
        .flatMap(({ drawn }) =>
          "text" in drawn && drawn.look.startsWith("brace-number")
            ? [`${drawn.look} ${drawn.text}`]
            : [],
        );
    expect(texts()).toEqual(["brace-number asked ?"]);
    expect(texts(shown)).toEqual(["brace-number answer 80"]);
    const marks = modeMarks(ratioPanel.tapped, shown, undefined, ["before"], "option-40");
    expect(marks.map(({ id, kind }) => `${kind} ${id}`)).toEqual([
      ...["answer option-80", "highlight before", "cursor option-40"],
    ]);
  });
});
