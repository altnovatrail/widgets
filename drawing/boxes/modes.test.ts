// The panel of boxes in the modes of things shared out and of heaps, with no DOM: what a state lays
// and says, in both languages, the buttons the rules would refuse and the words that say why, what
// the panel says after a tap, the parts a lesson's next tap marks, the undo's bar, and the solver's
// showings, laid over the state or refused; and that a bag keeps its own of each.
import { describe, expect, test } from "vitest";
import { boxes } from "../../kinds/boxes/index.ts";
import type { AnyMove, AnyScene, AnyState } from "../../kinds/boxes/modes.ts";
import type { Drawn } from "../line/shapes.ts";
import { readBy } from "../vectors.fixture.ts";
import { movedParts, taps } from "./gesture.ts";
import {
  type AnyTarget,
  answerAt,
  buttonsOf,
  isUnits,
  laidFor,
  partsAt,
  reachOf,
  toldAfter,
  undoesOver,
  unluckyAt,
} from "./modes.ts";
import { joined, NOTHING, type Showing, shownSaid } from "./showings.ts";
import { type Language, laidSaid, refusals, refusedSaid, shownLook } from "./text.ts";
import type { LaidMove, UnitsLayout } from "./units.ts";
import { isQuiet, unitFigures } from "./unitsShown.ts";
import { named, PANEL, unitsNamed } from "./vectors.fixture.ts";

const at = { version: 0, seed: "0" };
const key = unitsNamed("sure-to-get-5-key");
const enough = unitsNamed("sure-to-get-5-key-enough");
const fork = unitsNamed("sure-to-get-5-fork");
const heaps = unitsNamed("largest-smallest-5-key");
const row = unitsNamed("largest-smallest-5-fork");
const riddle = unitsNamed("largest-smallest-5-riddle");

const layoutOf = (scene: AnyScene): UnitsLayout => {
  const l = laidFor(scene, PANEL, [], false, "en");
  if (!isUnits(l)) throw new Error("a bag's layout");
  return l;
};
const count = (figures: readonly Drawn[], look: string) =>
  figures.filter((f) => f.look === look).length;
const text = (figures: readonly Drawn[], look: string) =>
  figures.flatMap((f) => (f.el === "text" && f.look === look ? [f.text] : []));
const looks = (scene: AnyScene, state: AnyState, lang: Language = "en") =>
  new Map(partsAt(layoutOf(scene), scene, state, lang).map((p) => [p.id, `${p.label}: ${p.look}`]));
const quiet = (scene: typeof key, state: AnyState) =>
  layoutOf(scene)
    .buttons.filter((button: LaidMove) => isQuiet(scene, state as never, button))
    .map(({ id }) => id);

describe("a state of things shared out", () => {
  test("lays the things left in the hand, a ring for each taken, and the ones in the boxes", () => {
    const figures = unitFigures(layoutOf(key), key, { rounds: 3, more: 1 }, "en");
    expect(count(figures, "unit")).toBe(22);
    expect(count(figures, "unit gone")).toBe(19);
    expect(count(figures, "unit asked")).toBe(0);
    const at = looks(key, { rounds: 3, more: 1 });
    expect(at.get("hand")).toBe("things left: 3 things");
    expect(at.get("box-1")).toBe("box 1: 4 things");
    expect(at.get("box-6")).toBe("box 6: 3 things");
    expect(at.get("round")).toBe("One into every box: not now");
    expect(at.get("put")).toBe("One more: ");
    expect(quiet(key, { rounds: 3, more: 1 })).toEqual(["round"]);
    expect(quiet(key, { rounds: 3, more: 4 })).toEqual(["round", "put"]);
  });

  test("says how many are laid where the scene gives no things", () => {
    const state = { rounds: 4, more: 1, chosen: "25" };
    const l = layoutOf(enough);
    expect(l.hand).toBeNull();
    expect(text(unitFigures(l, enough, state, "en"), "laid-line")).toEqual(["Laid: 25"]);
    expect(text(unitFigures(l, enough, state, "ru"), "laid-line")).toEqual(["Разложено: 25"]);
    expect(count(unitFigures(l, enough, state, "en"), "option-chosen")).toBe(1);
    expect(looks(enough, state).get("laid")).toBe("things laid: Laid: 25");
    expect(looks(enough, state).get("option-25")).toBe("25: chosen");
  });

  test("lays dashed in the first box what a number says it holds and no thing is there for", () => {
    const seven = { rounds: 6, more: 0, supposed: 7 };
    expect(count(unitFigures(layoutOf(fork), fork, seven, "en"), "unit asked")).toBe(1);
    expect(looks(fork, seven).get("box-1")).toBe("box 1, Mon: 6 things, would hold 7");
    expect(looks(fork, seven, "ru").get("box-1")).toBe("ящик 1, Mon: вещей: 6, должно стать 7");
    const six = { rounds: 6, more: 0, supposed: 6 };
    expect(count(unitFigures(layoutOf(fork), fork, six, "en"), "unit asked")).toBe(0);
    expect(looks(fork, six).get("box-1")).toBe("box 1, Mon: 6 things");
  });
});

describe("a state of heaps", () => {
  test("lays each box's things and its number, two alike ringed, and the line of the total", () => {
    const l = layoutOf(heaps);
    const state = { heaps: [0, 5, 7, 7, 9] };
    const figures = unitFigures(l, heaps, state, "en");
    expect(count(figures, "unit")).toBe(28);
    expect(count(figures, "alike")).toBe(2);
    expect(text(figures, "heap-count")).toEqual(["0", "5", "7", "7", "9"]);
    expect(text(figures, "laid-line")).toEqual(["Laid 28 of 31, two alike"]);
    const at = looks(heaps, state);
    expect(at.get("laid")).toBe("things laid: Laid 28 of 31, two alike");
    expect(at.get("box-3")).toBe("box 3: 7 things, as many as beside it");
    expect(at.get("give-1")).toBe("put 1 into box 1: ");
    expect(at.get("take5-2")).toBe("take 5 out of box 2: ");
    expect(at.get("give5-5")).toBe("put 5 into box 5: not now");
    const ru = looks(heaps, state, "ru");
    expect(ru.get("give-1")).toBe("положить 1 в ящик 1: ");
    expect(ru.get("take5-1")).toBe("вынуть 5 из ящика 1: сейчас нельзя");
    expect(quiet(heaps, { heaps: [4, 5, 6, 7, 9] })).toEqual(
      expect.arrayContaining(["give-1", "give5-5"]),
    );
  });

  test("lays a row past the total and says how many are too many", () => {
    const six = { heaps: [6, 7, 8, 9] };
    const figures = unitFigures(layoutOf(row), row, six, "en");
    expect(count(figures, "unit")).toBe(30);
    expect(text(figures, "laid-line")).toEqual(["Laid 30 of 26, 4 too many"]);
    expect(laidSaid({ laid: 30, of: 26, alike: false }, "ru")).toBe("Разложено 30 из 26, лишних 4");
    expect(laidSaid({ laid: 4, of: 26, alike: true }, "ru")).toBe(
      "Разложено 4 из 26, есть одинаковые",
    );
  });

  test("says the total alone, and no number in a box, where nothing is laid by the learner", () => {
    const figures = unitFigures(layoutOf(riddle), riddle, { chosen: null }, "en");
    expect(text(figures, "laid-line")).toEqual(["In all: 10"]);
    expect(count(figures, "heap-count")).toBe(0);
    expect(text(unitFigures(layoutOf(riddle), riddle, {}, "ru"), "laid-line")).toEqual([
      "Всего: 10",
    ]);
  });
});

describe("a tap", () => {
  const told = (scene: typeof key, state: AnyState, move: AnyMove): string => {
    const l = layoutOf(scene);
    const [id] = movedParts({ move });
    const target = reachOf(l, scene, state).find((t) => t.id === id) as AnyTarget;
    expect(target.move).toEqual(move);
    const played = boxes.play(scene, state, target.move, at);
    if (!played.ok) return played.reason;
    const parts = partsAt(l, scene, played.state, "en");
    return toldAfter(target, scene, state, played.state, parts);
  };

  test("says the box, the hand or the line it changed, as it stands", () => {
    expect(told(key, { rounds: 0, more: 0 }, { round: 1 })).toBe("things left, 16 things");
    expect(told(key, { rounds: 3, more: 0 }, { put: 1 })).toBe("box 1, 4 things");
    expect(told(key, { rounds: 2, more: 5 }, { put: 1 })).toBe("box 6, 3 things");
    expect(told(enough, { rounds: 0, more: 0, chosen: null }, { round: 1 })).toBe(
      "things laid, Laid: 6",
    );
    expect(told(enough, { rounds: 0, more: 0, chosen: null }, { choose: "25" })).toBe("25, chosen");
    const none = { heaps: [0, 0, 0, 0, 0] };
    expect(told(heaps, none, { give: { box: 5, count: 5 } })).toBe("box 5, 5 things");
    expect(told(heaps, { heaps: [0, 0, 0, 0, 2] }, { take: { box: 5, count: 1 } })).toBe(
      "box 5, 1 thing",
    );
  });

  test("on a quiet button is refused, with its words under the panel in both languages", () => {
    expect(told(key, { rounds: 3, more: 1 }, { round: 1 })).toBe("not-enough");
    expect(told(heaps, { heaps: [0, 0, 0, 0, 2] }, { give: { box: 4, count: 5 } })).toBe("order");
    expect(refusedSaid("not-enough", "en")).toBe("Not enough left for every box.");
    expect(refusedSaid("order", "ru")).toBe("Слева — меньше, справа — больше.");
    expect(refusedSaid("op-not-in-scene", "en")).toBe("");
    for (const lang of ["en", "ru"] as const) {
      expect(refusals("spread", lang)).toEqual(
        ["none-left", "not-enough"].map((r) => refusedSaid(r, lang)),
      );
      expect(refusals("heaps", lang)).toEqual(
        ["none-left", "empty", "order"].map((r) => refusedSaid(r, lang)),
      );
    }
  });

  test("marks its button; rounds and things more are so many taps, a number supposed none", () => {
    expect(movedParts({ move: { round: 3 } })).toEqual(["round"]);
    expect(movedParts({ move: { put: 4 } })).toEqual(["put"]);
    expect(movedParts({ move: { give: { box: 2, count: 5 } } })).toEqual(["give5-2"]);
    expect(movedParts({ move: { take: { box: 1, count: 1 } } })).toEqual(["take-1"]);
    expect(movedParts({ move: { suppose: { fullest: 6 } } })).toEqual([]);
    expect([taps({ round: 3 }), taps({ put: 4 })]).toEqual([3, 4]);
    expect(taps({ give: { box: 2, count: 5 } })).toBe(1);
  });

  test("lays the undo's bar where it plays a move, and none where a fork alone does", () => {
    for (const scene of [key, enough, heaps, riddle, named("boxes-sure-key")]) {
      expect(undoesOver(scene)).toBe(true);
    }
    for (const scene of [fork, row, named("boxes-look"), unitsNamed("boxes-heaps-look")]) {
      expect(undoesOver(scene)).toBe(false);
      expect(buttonsOf(scene)).toEqual([]);
    }
    expect(buttonsOf(named("boxes-sure-key"))).toEqual(["draw"]);
  });
});

describe("the solver's showings", () => {
  const read = (input: unknown): AnyScene => readBy(boxes, input);

  test("lay the even sharing over the things laid, the box that must hold enough ringed", () => {
    expect(unluckyAt(key, { rounds: 1, more: 0 })).toEqual({
      ...NOTHING,
      heaps: [4, 4, 4, 4, 3, 3],
      framed: ["box-1"],
    });
    const showing = answerAt(enough, { rounds: 0, more: 0, chosen: null }) as Showing;
    expect(showing).toEqual({
      ...NOTHING,
      heaps: [5, 4, 4, 4, 4, 4],
      framed: ["box-1", "option-25"],
    });
    const figures = unitFigures(
      layoutOf(enough),
      enough,
      { rounds: 1, more: 0, chosen: null },
      "en",
      showing.heaps,
    );
    expect([count(figures, "unit"), count(figures, "unit faded")]).toEqual([6, 19]);
    expect(text(figures, "laid-line")).toEqual(["Laid: 25"]);
    const parts = partsAt(layoutOf(enough), enough, { rounds: 1, more: 0 }, "en");
    const said = new Map(shownSaid(parts, showing, "en").map((p) => [p.id, p.look]));
    expect(said.get("box-1")).toBe("1 thing, would hold 5, answer");
    expect(said.get("option-25")).toBe("answer");
  });

  test("of whole rounds pass the things past them, and of the fewest are lost past it", () => {
    const rounds = unitsNamed("sure-to-get-5-key-rounds");
    expect(answerAt(rounds, { rounds: 3, more: 2 })).toEqual({
      ...NOTHING,
      heaps: [4, 4, 3, 3, 3, 3],
      framed: [],
    });
    expect(unluckyAt(rounds, { rounds: 3, more: 2 })).toBe("no-answer");
    expect(answerAt(enough, { rounds: 5, more: 0 })).toBe("other-handful");
    expect(unluckyAt(enough, { rounds: 5, more: 0 })).toBe("no-answer");
    expect(unluckyAt(key, { rounds: 3, more: 4 })).toBe("no-answer");
  });

  test("lay the heaps that show the answer from those laid, the box asked of ringed", () => {
    const state = { heaps: [0, 0, 6, 7, 8] };
    const showing = answerAt(heaps, state) as Showing;
    expect(showing).toEqual({ ...NOTHING, heaps: [1, 6, 7, 8, 9], framed: ["box-5"] });
    const figures = unitFigures(layoutOf(heaps), heaps, state, "en", showing.heaps);
    expect(text(figures, "heap-count shown")).toEqual(["1", "6", "7", "8", "9"]);
    expect(answerAt(heaps, { heaps: [0, 0, 0, 0, 10] })).toBe("other-handful");
    expect(answerAt(row, {})).toMatchObject({ framed: ["box-1"] });
    expect(answerAt(riddle, { chosen: null })).toMatchObject({ framed: ["box-3", "option-5"] });
    const seven = unitsNamed("largest-smallest-5-key-seven");
    expect(answerAt(seven, { heaps: [0, 0, 0, 0, 0] })).toMatchObject({
      heaps: [3, 4, 5, 6, 7],
      framed: ["laid", "option-25"],
    });
    const used = unitsNamed("largest-smallest-how-many-make-50");
    expect((answerAt(used, {}) as Showing).framed).toEqual([
      ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((place) => `box-${place}`),
      "option-9",
    ]);
  });

  test("are refused with no goal, and the worst luck on heaps", () => {
    const look = read({ spread: { things: 9, boxes: 3 } });
    expect([unluckyAt(look, {}), answerAt(look, {})]).toEqual(["no-goal", "no-goal"]);
    expect(answerAt(unitsNamed("boxes-heaps-look"), {})).toBe("no-goal");
    expect(unluckyAt(heaps, { heaps: [0, 0, 0, 0, 0] })).toBe("op-not-in-scene");
    expect(unluckyAt(named("boxes-look"), {})).toBe("no-goal");
    expect(answerAt(named("boxes-look"), {})).toBe("no-goal");
  });

  test("of one version stand together, the later's boxes over the earlier's", () => {
    const first = { ...NOTHING, heaps: [1, 2], framed: ["box-1"] };
    const later = { ...NOTHING, heaps: [2, 3], framed: ["option-3"] };
    expect(joined(first, later)).toEqual({ ...later, framed: ["box-1", "option-3"] });
    expect(joined(first, NOTHING).heaps).toEqual([1, 2]);
    expect(shownLook({ comes: false, holds: 4, answer: false }, "ru")).toBe("должно стать 4");
  });
});
