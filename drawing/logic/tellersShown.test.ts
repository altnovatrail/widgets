// What a case of the tellers lays over the panel of logic: a supposition's faded signs, its prize
// and the ring of what it breaks, with what the bar and the parts say of it; the solver's step, a
// case of the table, and its answer, every case, the heads that break struck out and what every
// world agrees on beside the tellers; and the words of each in both languages.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/logic/kind.ts";
import { casesOf, type Truth } from "../../kinds/logic/truth.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid, stateMarks } from "./showing.ts";
import { caseShown, truthShown } from "./tellersShown.ts";
import { answerShown, stepShown, toldLaid } from "./told.ts";
import { jsonOf, named, PANEL, sceneOf } from "./vectors.fixture.ts";

const key = named("logic-tellers-key");
const fork = named("logic-tellers-fork");
const truthOf = (scene: Scene): Truth => scene.truth as Truth;
const START = { chosen: null, supposed: null };
const supposing = (scene: Scene, id: string, lang: "en" | "ru" = "en", width = 640) => {
  const state = { ...START, supposed: { case: id } } as never;
  const l = layout(scene, width);
  const held = heldOf(scene, state);
  return {
    held,
    laid: stateLaid(scene, held, l, lang),
    marks: stateMarks(scene, held, l),
    looks: Object.fromEntries(
      shownParts(scene, state, l, lang).flatMap((p) => (p.look === "" ? [] : [[p.id, p.look]])),
    ),
  };
};
const showing = (scene: Scene, n?: number, lang: "en" | "ru" = "en", width = 640) => {
  const shown = n === undefined ? answerShown(scene) : stepShown(scene, n);
  if (typeof shown === "string") throw new Error(shown);
  return toldLaid(scene, heldOf(scene, START as never), layout(scene, width), shown, lang);
};
const looks = (figures: readonly { readonly look: string }[]) => figures.map((f) => f.look);

describe("a case supposed", () => {
  test("lays each sentence's sign in its row and beside its teller, faded, and the prize there", () => {
    const { laid, marks, looks: parts } = supposing(key, "in-b");
    // The three cells of the row, then a disc and a sign by each teller.
    expect(looks(laid.figures)).toEqual([
      "cross supposed",
      "cross supposed",
      "tick supposed",
      ...["cross supposed", "cross supposed", "tick supposed"].flatMap((s) => ["badge", s]),
    ]);
    expect(laid.stamps.map((s) => s.box)).toEqual([layout(key, 640).tellers?.tellers[1]?.prize]);
    expect(laid.written.map((w) => [w.look, w.text])).toEqual([
      ["bar-held", "True: 1, false: 2. All fits."],
    ]);
    expect(marks).toEqual([]);
    expect(parts).toEqual({
      "teller:b": "the prize here, supposed",
      "says:a": "false, supposed",
      "says:b": "false, supposed",
      "says:c": "true, supposed",
      "head:in-b": "supposed",
      "cell:in-b:a": "false, supposed",
      "cell:in-b:b": "false, supposed",
      "cell:in-b:c": "true, supposed",
    });
  });

  test("that breaks the rule rings it and says so, in both languages", () => {
    const { laid, marks, looks: parts } = supposing(key, "in-c", "ru");
    expect(marks).toEqual([{ id: "rule", kind: "break" }]);
    expect(laid.written.map((w) => [w.look, w.text])).toEqual([
      ["bar-said", "Правда: 2, ложь: 1. Правило нарушено."],
    ]);
    expect(parts.rule).toBe("опровергает предположение");
  });

  test("that breaks a sentence rings it and names whose it is", () => {
    const { laid, marks } = supposing(fork, "false-kai");
    const broken = casesOf(truthOf(fork)).map((c) => supposing(fork, c.id).marks);
    expect(broken.flat().every((m) => m.id.startsWith("says:"))).toBe(true);
    expect(broken.filter((m) => m.length === 0)).toHaveLength(1);
    // No prize to lay, and the bar names whose sentence cannot be.
    expect(laid.stamps).toEqual([]);
    expect(marks).toEqual([{ id: "says:mo", kind: "break" }]);
    expect(laid.written.map((w) => w.text)).toEqual(["Does not fit: Mo."]);
    // No table: a sign by each teller alone.
    const { table: _, ...bare } = jsonOf("logic-tellers-fork");
    const alone = supposing(sceneOf(bare), "false-kai");
    expect(alone.laid.figures.every((f) => f.look === "badge" || f.look.includes(" "))).toBe(true);
  });

  test("that leaves a sentence open counts none, so that no count speaks against the rule", () => {
    const says = (id: string, of: object) => ({ id, label: id.toUpperCase(), text: "…", says: of });
    const open = sceneOf({
      truth: {
        look: "people",
        tellers: [
          says("a", { is: "liar", of: "b" }),
          says("b", { is: "liar", of: "a" }),
          says("c", { prize: "here" }),
        ],
        prize: { picture: "key" },
        rule: { is: "one-true", text: "Exactly one of them tells the truth." },
      },
      table: true,
      box: ["a", "b", "c"],
      operations: { suppose: {} },
    });
    const { held, laid } = supposing(open, "in-a");
    expect(held.tried?.truths).toEqual([null, null, false]);
    expect(laid.written.map((w) => w.text)).toEqual(["All fits."]);
    // The two open signs lay nothing: one cell of the row and one disc with its sign.
    expect(laid.figures).toHaveLength(3);
    const broken = supposing(open, "in-c").laid;
    expect(broken.written.map((w) => w.text)).toEqual(["The rule is broken."]);
  });

  test("lays nothing where the state supposes none, or a case the scene lacks", () => {
    for (const id of ["in-z", "true-a"]) {
      const { held, laid } = supposing(key, id);
      expect(held.tried).toBeNull();
      expect(laid).toEqual({ figures: [], stamps: [], written: [] });
    }
  });
});

describe("the solver's showings of tellers", () => {
  test("a step is a case of the table by its row, ringed where it breaks, with its line", () => {
    const steps = [1, 2, 3].map((n) => showing(key, n));
    expect(steps.map((s) => s.line)).toEqual([
      "Step 1. The prize: A. True: 2, false: 1. The rule is broken.",
      "Step 2. The prize: B. True: 1, false: 2. All fits.",
      "Step 3. The prize: C. True: 2, false: 1. The rule is broken.",
    ]);
    expect(stepShown(key, 4)).toBe("no-step");
    expect(showing(named("logic-tellers-try"), 1, "ru").line).toMatch(/^Шаг 1\. Mo: правда\. /);
  });

  test("the answer lays every case, strikes out the heads that break and frames the option", () => {
    const told = showing(key);
    expect(told.line).toBeNull();
    expect(told.marks[0]).toEqual({ id: "box-b", kind: "answer" });
    expect(looks(told.figures).filter((look) => look.startsWith("cross"))).not.toEqual([]);
    const shown = truthShown(truthOf(key));
    expect(shown.cases.map((c) => c.breaks === null)).toEqual([false, true, false]);
    expect(shown.prize).toBe("b");
  });

  test("where the worlds that fit differ, tell only what they agree on", () => {
    const untold = named("true-and-false-rocket-two-fit");
    const shown = truthShown(truthOf(untold));
    expect(shown.truths).toEqual([null, null, false, false]);
    expect(shown.prize).toBeNull();
    const told = showing(untold, undefined, "en", PANEL);
    expect(told.marks).toContainEqual({ id: "box-untold", kind: "answer" });
  });

  test("are none of a case past the table, and refused with no goal", () => {
    expect(caseShown(truthOf(key), 9)).toBeUndefined();
    expect(answerShown(fork)).toBe("no-goal");
    expect(stepShown(fork, 1)).toBe("no-goal");
  });
});
