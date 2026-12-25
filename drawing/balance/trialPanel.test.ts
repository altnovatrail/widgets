// The panel of the learner's own weighing with no DOM: each thing at its place beside the balance or
// on a pan, nothing else moving as it goes; the button and the log within a phone's sheet; what a tap
// on a thing plays, by where it lies and whether the pans are weighed; what each part shows of the
// state; and the marks and words of the panel, in English and in Russian.
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import { isTrial, type TrialScene } from "../../kinds/balance/trial.ts";
import { overlap, within } from "../boxes.fixture.ts";
import type { Drawn } from "../line/shapes.ts";
import { answerShown, stepsShown, valuesShown } from "./answer.ts";
import { tap, targets } from "./gesture.ts";
import { layout, panelParts, placed } from "./layout.ts";
import { letteredFigures } from "./picture.ts";
import { markBox, shownParts, tapped } from "./showing.ts";
import { refusedSaid, trialWords } from "./text.ts";
import { type TrialTarget, trialTapOn, trialTargets } from "./trialGesture.ts";
import { buttonWords, type LaidTrial } from "./trialLayout.ts";
import { trialSaid } from "./trialShowing.ts";

const LETTERS = [..."ABCDEFGHIJKL"];

const alike = (count: number, extra: object = {}): Scene & TrialScene => {
  const r = balance.read({
    alike: {
      look: { picture: "ring" },
      letters: LETTERS.slice(0, count),
      odd: "lighter",
      log: 2,
      ...extra,
    },
    goal: { possible: 1 },
  });
  if (!r.ok || !isTrial(r.scene)) throw new Error(JSON.stringify(r));
  return r.scene;
};

const played = (scene: Scene, moves: readonly Move[]): State =>
  moves.reduce((state, move, version) => {
    const r = balance.play(scene, state, move, { version, seed: "0" });
    if (!r.ok) throw new Error(r.reason);
    return r.state;
  }, balance.start(scene));

const weigh = (left: number[], right: number[]): Move => ({ weigh: { left, right } });
const put = (n: number, on: "left" | "right" | "beside"): Move => ({ put: n, on });
const nine = alike(9);
const three = weigh([1, 2, 3], [4, 5, 6]);

const trialOn = (
  scene: Scene,
  width: number,
  state: State = balance.start(scene),
  lang: "en" | "ru" = "ru",
  hidden: readonly string[] = [],
  hosted = false,
): LaidTrial => {
  const l = layout(scene, width, lang, hidden, state, false, hosted);
  if (l.trial === null) throw new Error("no trial");
  expect(l.height).toBe(l.trial.height);
  expect([l.balances, l.options, l.numbers, placed(l)]).toEqual([[], [], [], []]);
  return l.trial;
};

const texts = (figures: readonly Drawn[], look: string): string[] =>
  figures.flatMap((f) => (f.el === "text" && f.look === look ? [f.text] : []));

describe("the panel laid", () => {
  test.each([276, 298, 306, 634, 1024])(
    "holds every part of 3 to 12 things, each to tap apart and of a finger's size, at %i CSS px",
    (width) => {
      for (const count of [3, 4, 6, 9, 12]) {
        const half = Math.floor(count / 2);
        const all = Array.from({ length: 2 * half }, (_, i) => i + 1);
        const scene = alike(count, { odd: "heavier", log: 4 });
        for (const state of [
          balance.start(scene),
          played(scene, [weigh(all.slice(0, half), all.slice(half))]),
        ]) {
          const l = layout(scene, width, "ru", [], state);
          const panel = { x: 0, y: 0, width, height: l.height };
          for (const p of panelParts(scene, l, "ru")) {
            expect(within(p.box, panel), `${count} ${p.id}`).toBe(true);
          }
          const reach = targets(scene, l);
          expect(reach).toHaveLength(count + 1);
          reach.forEach((t, i) => {
            expect(t.box.width).toBeGreaterThanOrEqual(26);
            expect(t.box.height).toBeGreaterThanOrEqual(26);
            for (const other of reach.slice(i + 1)) expect(overlap(t.box, other.box)).toBe(false);
          });
        }
      }
    },
  );

  test("carries the thing put and moves nothing else, its place beside the balance left empty", () => {
    const before = trialOn(nine, 298);
    const state = played(nine, [put(2, "left")]);
    const after = trialOn(nine, 298, state);
    expect(after.things[1]).toMatchObject({ letter: "B", on: "left" });
    expect(within(after.things[1]?.box ?? after.tray, after.balance.pans[0].box)).toBe(true);
    expect(after.figures).toContainEqual(
      expect.objectContaining({ look: "place", ...before.things[1]?.box }),
    );
    const rest = (l: LaidTrial) => l.things.filter((t) => t.n !== 2);
    expect(rest(after)).toEqual(rest(before));
    for (const part of ["tray", "button", "log", "height"] as const) {
      expect(after[part], part).toEqual(before[part]);
    }
    expect(after.balance.box).toEqual(before.balance.box);
  });

  test("tilts as the weighing answered until the next thing is put, and keeps the log", () => {
    const eight = alike(8);
    const heaps = [weigh([1, 2, 3, 4], [5, 6, 7, 8])];
    const tipped = trialOn(eight, 298, played(eight, heaps));
    expect(tipped.balance.tilt).toBe("left");
    expect(texts(tipped.figures, "log-letters")).toEqual(["A B C D", "E F G H"]);
    expect(texts(tipped.figures, "log-words")).toEqual(["Левая чаша ниже"]);
    expect(texts(tipped.figures, "number")).toEqual([]);
    const next = trialOn(eight, 298, played(eight, [...heaps, put(5, "left")]));
    expect(next.balance.tilt).toBe("level");
    expect(next.things.filter((t) => t.on !== "beside").map((t) => t.letter)).toEqual(["E"]);
    expect(texts(next.figures, "log-letters")).toEqual(["A B C D", "E F G H"]);
  });

  test("lays the pans just weighed anew with no answer till they are weighed again", () => {
    const anew = [weigh([1], [2]), put(1, "left"), put(2, "right")];
    const again = trialOn(nine, 298, played(nine, anew));
    expect(again.shown).toBeUndefined();
    expect(again.button?.lit).toBe(true);
    const more = trialOn(nine, 298, played(nine, [...anew, put(3, "left"), put(4, "right")]));
    expect(more.things.filter((t) => t.on === "left").map((t) => t.letter)).toEqual(["A", "C"]);
  });

  test("writes the answer beside the letters where the width allows, else under them", () => {
    const words = (width: number, lang: "en" | "ru") => {
      const l = trialOn(nine, width, played(nine, [three]), lang);
      const of = (look: string) => l.figures.find((f) => f.el === "text" && f.look === look);
      return [of("log-letters"), of("log-words")].map((f) => (f?.el === "text" ? f.y : 0));
    };
    const [letters, answer] = words(634, "en");
    expect(answer).toBe(letters);
    const [above, under] = words(298, "ru") as [number, number];
    expect(under).toBeGreaterThan(above);
  });

  test("lights the button once the pans can be weighed; a step hides it with its room, a hosted task lays none", () => {
    const empty = trialOn(nine, 298);
    expect(empty.button?.lit).toBe(false);
    expect(texts(buttonWords(empty, "ru"), "halve-words cannot")).toEqual(["Взвесить"]);
    const even = played(nine, [put(1, "left"), put(4, "right")]);
    const lit = trialOn(nine, 298, even);
    expect(lit.button?.lit).toBe(true);
    expect(texts(buttonWords(lit, "ru"), "halve-words")).toEqual(["Взвесить"]);
    const hidden = trialOn(nine, 298, even, "ru", ["weigh"]);
    expect(hidden.button).toBeNull();
    expect(buttonWords(hidden, "ru")).toEqual([]);
    expect([hidden.balance, hidden.height]).toEqual([lit.balance, lit.height]);
    const hosted = trialOn(nine, 298, even, "ru", [], true);
    expect(hosted.button).toBeNull();
    expect(hosted.balance.pivot.x).toBe(298 / 2);
  });
});

describe("a tap", () => {
  const thing = (n: number): TrialTarget => ({
    id: `thing-${n}`,
    box: { x: 0, y: 0, width: 1, height: 1 },
    alike: n,
  });

  test("puts a thing on the pan with fewer, takes it off, and after a weighing begins the next", () => {
    const at = (moves: readonly Move[], n: number) =>
      trialTapOn(nine, played(nine, moves), thing(n));
    expect(at([], 5)).toEqual(put(5, "left"));
    expect(at([put(5, "left")], 6)).toEqual(put(6, "right"));
    expect(at([put(5, "left")], 5)).toEqual(put(5, "beside"));
    expect(at([three], 7)).toEqual(put(7, "left"));
    expect(at([three], 2)).toEqual(put(2, "left"));
  });

  test("on the button weighs, and lands on the things and the button alone", () => {
    const l = layout(nine, 298, "en");
    const reach = trialTargets(l.trial as LaidTrial);
    expect(reach.map((t) => t.id)).toEqual([
      ...nine.alike.letters.map((_, i) => `thing-${i + 1}`),
      "weigh",
    ]);
    expect(trialTapOn(nine, undefined, reach.at(-1) as TrialTarget)).toEqual({ weigh: true });
    const p = { x: (reach[0]?.box.x ?? 0) + 5, y: (reach[0]?.box.y ?? 0) + 5 };
    // The taps of options and rows know nothing of the weighing's.
    expect(tap(nine, l, p, p, null)).toBeUndefined();
  });
});

describe("what the panel tells", () => {
  const told = (state: State, lang: "en" | "ru") =>
    new Map(
      shownParts(nine, state, layout(nine, 298, lang, [], state), lang).map((p) => [
        p.id,
        `${p.label}: ${p.look}`,
      ]),
    );

  test("is where each thing lies, what the pans hold and answer, and the log", () => {
    const start = told(balance.start(nine), "en");
    expect(start.get("thing-1")).toBe("ring A: Beside the balance");
    expect(start.get("b1")).toBe("Balance: ");
    expect(start.get("b1-left")).toBe("Balance, left pan: empty");
    expect(start.get("weigh")).toBe("Weigh: not now");
    expect(start.get("log-1")).toBe("Weighing 1: empty");
    const state = played(nine, [three]);
    const weighed = told(state, "ru");
    expect(weighed.get("thing-4")).toMatch(/ D: на правой чаше$/);
    expect(weighed.get("b1")).toBe("Весы: Поровну");
    expect(weighed.get("b1-right")).toBe("Весы, правая чаша: D E F");
    expect(weighed.get("log-1")).toBe("Взвешивание 1: A B C против D E F: Поровну");
    const lit = told(played(nine, [put(1, "left"), put(2, "right")]), "en");
    expect(lit.get("weigh")).toBe("Weigh: ");
    const l = layout(nine, 298, "en", [], state).trial as LaidTrial;
    expect(trialSaid(l, true, "en")).toBe("Level.");
    expect(trialSaid(l, false, "en")).toBe("");
  });

  test("marks the thing or the button a step's next tap acts on, close round it, and no pans laid at once", () => {
    const of = tapped(nine);
    expect(of({ move: put(3, "left") })).toEqual(["thing-3"]);
    expect(of({ move: { weigh: true } })).toEqual(["weigh"]);
    expect(of({ move: three })).toEqual([]);
    const box = { x: 10, y: 10, width: 28, height: 28 };
    expect(markBox("thing-3", box, "lesson", true).x).toBe(8);
    expect(markBox("weigh", box, "cursor", true).r).toBe(14);
  });

  test("says in both languages why a tap is refused, each in words of its own", () => {
    for (const lang of ["en", "ru"] as const) {
      const words = ["pan-full", "pans-empty", "unlike-pans", "weighed-already", "log-full"].map(
        (reason) => refusedSaid(reason, lang),
      );
      expect(trialWords(lang)).toEqual(words);
      expect(new Set([...words, refusedSaid("not-a-move", lang)]).size).toBe(6);
    }
  });

  test("shows nothing of the solver's: no step, no number, no option that answers", () => {
    expect(stepsShown(nine)).toBe("no-steps");
    expect(valuesShown(nine)).toBe("no-values");
    expect(answerShown(nine)).toBe("no-option");
  });
});

describe("a letter on a thing", () => {
  const letter = (look: Parameters<typeof letteredFigures>[0], text: string) => {
    const last = letteredFigures(look, text).at(-1);
    if (last?.el !== "text") throw new Error("no letter");
    return last;
  };

  test("stands at its middle, in the hole of a ring, smaller where it is two characters", () => {
    const bead = letter({ bead: "yellow" }, "A");
    expect([bead.x, bead.y, bead.look]).toEqual([50, 50, "written"]);
    expect(letter({ picture: "ring" }, "A").y).toBe(64);
    expect(letter({ picture: "apple" }, "A").y).toBe(50);
    expect(letter({ shape: "circle", color: "blue" }, "A").text).toBe("A");
    expect(letter({ bead: "yellow" }, "A1").size).toBeLessThan(bead.size + 0.01);
    expect(letter({ bead: "yellow" }, "ЖШ").size).toBeLessThan(bead.size);
  });
});
