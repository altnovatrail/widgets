// The panel of a beam at the mean of all with no DOM: every part within the panel and apart, at every
// state, width and language; the beam that leans by the groups and lies level while one is not
// shown; what a tap plays; what a step hides, what the host's touches take away, the showings, the
// marks, and the words, in English and in Russian.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import type { End } from "../../kinds/balance/lever.ts";
import { isLever, type LeverScene } from "../../kinds/balance/leverKind.ts";
import { overlap, within } from "../boxes.fixture.ts";
import { reckon } from "../cards/picture.ts";
import { bounds } from "../line/shapes.ts";
import { answerShown, joined, stepsShown, valuesShown } from "./answer.ts";
import { tap, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { chosenEnd, type LeverTarget, leverTapOn, leverTapped } from "./leverGesture.ts";
import { type LaidLever, layLever, leverNow } from "./leverLayout.ts";
import { type LeverTold, leverFigures, leverShownParts, toldNow } from "./leverShown.ts";
import { leverRefused } from "./leverText.ts";
import { markBox, shownParts, tapped } from "./showing.ts";

const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
type Beam = Scene & LeverScene;
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8"));
    const read = balance.read(vector.scene);
    if (!read.ok || !isLever(read.scene)) return [];
    const steps = (vector.sequences as { state?: State }[][]).flat();
    const states = steps.flatMap(({ state }) => (state === undefined ? [] : [state]));
    return [{ file, scene: read.scene as Beam, states: [balance.start(read.scene), ...states] }];
  });
// The longest words a scene may hold, in the wider letters of Russian, a group growing beside another.
const long = { name: "второклассники", mean: 90 };
for (const [file, lever] of [
  [
    "long, in all.json",
    { left: long, right: { ...long, mean: 100 }, mean: 95, total: 100, unit: "км/ч" },
  ],
  [
    "long, growing.json",
    { left: long, right: { ...long, mean: 100, count: 99 }, mean: 99, moves: ["shift"] },
  ],
] as const) {
  const read = balance.read({ lever: { ...lever, amount: "руб." } });
  if (!read.ok || !isLever(read.scene)) throw new Error(JSON.stringify(read));
  vectors.push({ file, scene: read.scene, states: [balance.start(read.scene)] });
}
const sceneOf = (name: string): Beam =>
  vectors.find(({ file }) => file === `${name}.json`)?.scene as Beam;
const key = sceneOf("averages-6-key");
const box = sceneOf("averages-6-box");
const fork = sceneOf("averages-6-fork");
const mean = sceneOf("balance-lever-mean");

const played = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => {
    const next = balance.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(next.reason);
    return next.state;
  }, balance.start(scene));

interface Given {
  readonly width?: number;
  readonly lang?: "en" | "ru";
  readonly hidden?: readonly string[];
  readonly hosted?: boolean;
}
const laidOf = (scene: Beam, state?: State, given: Given = {}): LaidLever => {
  const { width = 288, lang = "ru", hidden = [], hosted = false } = given;
  return layout(scene, width, lang, hidden, state, false, hosted).lever as LaidLever;
};
const texts = (scene: Beam, laid: LaidLever, look: string, told: LeverTold = {}) =>
  leverFigures(scene, laid, "ru", told).flatMap((f) =>
    f.el === "text" && f.look.split(" ").includes(look) ? [f.text.replaceAll("\u00a0", " ")] : [],
  );

const SIZES_HIDDEN = ["size-left", "size-right", "turning-left", "turning-right"];
const BUTTONS = ["to-left-5", "to-left-1", "to-right-1", "to-right-5"];
const NUMBERS = ["number-2", "number-3", "number-4", "number-6"];

describe("the panel of a beam", () => {
  test.each([276, 288, 306, 390, 640, 744, 1024])(
    "holds every figure and text within it and apart, whatever the state, at %i CSS px",
    { timeout: 60_000 },
    (width) => {
      expect(vectors.length).toBeGreaterThan(12);
      for (const { file, scene, states } of vectors) {
        for (const lang of ["en", "ru"] as const) {
          for (const hosted of [false, true]) {
            const heights = new Set<number>();
            for (const state of states) {
              const laid = laidOf(scene, state, { width, lang, hosted });
              const name = `${file} ${lang} ${JSON.stringify(state)}`;
              heights.add(laid.height);
              const panel = { x: 0, y: 0, width, height: laid.height };
              const figures = leverFigures(scene, laid, lang);
              const lines = figures.flatMap((f) => {
                if (f.el !== "text") {
                  const { x0, y0, x1, y1 } = bounds(f);
                  const own = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
                  expect(within(own, panel), `${name}: ${f.look}`).toBe(true);
                  return [];
                }
                const wide = reckon(f.text) * f.size;
                expect(wide, `${name}: ${f.text}`).toBeLessThanOrEqual((f.room ?? 0) + 0.01);
                // The text of a phone is never below what a child reads; the longest a scene may
                // hold is a little less on the narrowest.
                expect(f.size, `${name}: ${f.text}`).toBeGreaterThan(width < 288 ? 8.5 : 9);
                const high = f.size * 0.75;
                return [{ x: f.x - wide / 2, y: f.y - high / 2, width: wide, height: high }];
              });
              for (const [i, line] of lines.entries()) {
                expect(within(line, panel), name).toBe(true);
                for (const other of lines.slice(i + 1))
                  expect(overlap(line, other), name).toBe(false);
              }
              // No block reaches the other, and none its own beam, at any lean.
              expect(overlap(laid.blocks.left, laid.blocks.right), name).toBe(false);
              const { ends: at, pivot } = laid.beam;
              for (const end of ["left", "right"] as const) {
                const inner = laid.sizes.block.width / 2;
                const arm = Math.abs(pivot.x - at[end].x);
                const rise = ((at[end].y - pivot.y) * Math.min(inner, arm)) / Math.max(arm, 1e-9);
                const foot = laid.blocks[end].y + laid.blocks[end].height;
                expect(foot, name).toBeLessThan(at[end].y - Math.max(0, rise));
              }
            }
            // No move grows the panel.
            expect(heights.size, file).toBe(1);
          }
        }
      }
    },
  );

  test("leans to the side that turns it more, and lies level at the answer and while a group is not shown", () => {
    const tilt = (scene: Beam, state?: State, given?: Given) =>
      laidOf(scene, state, given).beam.tilt;
    expect(tilt(key)).toBe("right");
    expect(tilt(key, played(key, { shift: { group: "left", by: 5 } }))).toBe("level");
    expect(tilt(key, played(key, { shift: { group: "left", to: 21 } }))).toBe("left");
    // A distance written wrong does not turn it.
    const wrong = played(key, { distance: { group: "right", number: 2 } });
    expect(laidOf(key, wrong).beam).toEqual(laidOf(key).beam);
    expect(tilt(key, undefined, { hidden: ["size-left"] })).toBe("level");
    expect(tilt(sceneOf("averages-6-own-adults"))).toBe("level");
    expect(tilt(mean)).toBe("left");
    // One too many leans it enough to be seen.
    const near = laidOf(key, played(key, { shift: { group: "left", to: 21 } }));
    expect(near.beam.ends.left.y - near.beam.ends.right.y).toBeGreaterThan(6);
  });

  test("marks the beam in units where they stand apart, and not where they crowd", () => {
    expect(laidOf(key).units).toHaveLength(5);
    expect(laidOf(sceneOf("balance-lever-largest")).units).toEqual([]);
    const [first] = laidOf(key).units;
    const at = laidOf(key).beam.ends;
    expect(first).toBeCloseTo(at.left.x + (at.right.x - at.left.x) / 6);
  });

  test("stands at the height the lesson has room for", () => {
    expect(laidOf(key).height).toBeLessThanOrEqual(350);
    expect(laidOf(key, undefined, { hidden: NUMBERS }).height).toBeLessThanOrEqual(310);
    expect(laidOf(fork).height).toBeLessThanOrEqual(310);
    expect(laidOf(key, undefined, { width: 800 }).height).toBeLessThanOrEqual(510);
    expect(laidOf(fork, undefined, { width: 800 }).height).toBeLessThanOrEqual(470);
  });
});

describe("what a step hides on a beam", () => {
  test("moves no part shown, and takes no room at the bottom alone", () => {
    const whole = laidOf(key);
    const first = laidOf(key, undefined, { hidden: [...SIZES_HIDDEN, ...BUTTONS] });
    expect(first.height).toBe(whole.height);
    expect(first.chips).toEqual(whole.chips);
    expect(first.numbers).toEqual(whole.numbers);
    expect(first.total).toEqual(whole.total);
    expect(first.steps).toEqual([]);
    expect(first.turnings).toEqual({ left: null, right: null });
    expect(texts(key, first, "group-size")).toEqual(["?", "?"]);
    const last = laidOf(key, undefined, { hidden: NUMBERS });
    expect(last.height).toBeLessThan(whole.height);
    expect(last.hair).toBeNull();
    expect(last.steps).toEqual(whole.steps);
    // One number hidden leaves its room, and the rest where they stand.
    const some = laidOf(key, undefined, { hidden: ["number-3"] });
    expect(some.numbers).toEqual(whole.numbers.filter(({ n }) => n !== 3));
    // Beside one group told its name goes with the buttons.
    const names = ["to-left-10", "to-left-1", "to-right-1", "to-right-10"];
    expect(laidOf(box, undefined, { hidden: names }).total).toBeNull();
  });

  test("and a child's task of the host's touches lays neither a button nor what no one has moved", () => {
    const own = laidOf(key, undefined, { hosted: true });
    expect([own.steps, own.numbers]).toEqual([[], []]);
    expect(texts(key, own, "group-size")).toEqual(["?", "?"]);
    expect(own.beam.tilt).toBe("level");
    const moved = laidOf(key, played(key, { shift: { group: "left", by: 1 } }), { hosted: true });
    expect(texts(key, moved, "group-size")).toEqual(["16", "14"]);
    expect(texts(mean, laidOf(mean, undefined, { hosted: true }), "all-mean")).toEqual([
      "среднее всех ?",
    ]);
  });
});

describe("the words of a beam", () => {
  test("are its groups, its mean, its distances and what each side turns it by", () => {
    const state = played(key, { distance: { group: "left", number: 2 } });
    const laid = laidOf(key, state);
    expect(texts(key, laid, "all-mean")).toEqual(["среднее всех 16"]);
    expect(texts(key, laid, "group-mean")).toEqual(["среднее 14", "среднее 20"]);
    expect(texts(key, laid, "chip-words")).toEqual(["на 2 ниже", "на ? выше"]);
    expect(texts(key, laid, "turning")).toEqual(["15 × 2 = 30", "15 × ?"]);
    expect(texts(key, laid, "in-all")).toEqual(["всего 30"]);
    expect(texts(key, laid, "button-face")).toEqual([
      "← 5",
      "← 1",
      "1 →",
      "5 →",
      "2",
      "3",
      "4",
      "6",
    ]);
    expect(texts(box, laidOf(box), "button-face").slice(0, 4)).toEqual(["−10", "−1", "+1", "+10"]);
    // A percent is the strength itself, and a number stands with its unit.
    expect(texts(fork, laidOf(fork), "group-mean")).toEqual(["5 %", "30 %"]);
    expect(texts(fork, laidOf(fork), "all-mean")).toEqual(["вместе 15 %"]);
    expect(texts(fork, laidOf(fork), "group-size")).toEqual(["10 l", "10 l"]);
  });

  test("keep what each side turns it by in one type, and a mean at the edge within the panel", () => {
    const laid = laidOf(fork, played(fork, { shift: { group: "right", to: 12 } }), { lang: "en" });
    const sizes = leverFigures(fork, laid, "en").flatMap((f) =>
      f.el === "text" && f.look === "turning" ? [f.size] : [],
    );
    expect(sizes[0]).toBe(sizes[1]);
    const edge = leverFigures(
      sceneOf("averages-6-own-adults"),
      laidOf(sceneOf("averages-6-own-adults")),
      "en",
    );
    const all = edge.find((f) => f.look === "all-mean");
    expect(all?.el === "text" ? all.x - (all.room ?? 0) / 2 : 0).toBeGreaterThanOrEqual(8);
  });

  test("tell a screen reader each part, what it shows, and what a button does", () => {
    const state = played(key, { distance: { group: "left", number: 2 } });
    const shown = (scene: Beam, lang: "en" | "ru", end: End | null = null, at?: State) => {
      const l = layout(scene, 288, lang, [], at);
      const parts = shownParts(scene, at ?? balance.start(scene), l, lang, null, end);
      return new Map(
        parts.map((p) => [p.id, [p.label, p.look].join("|").replaceAll("\u00a0", " ")]),
      );
    };
    const en = shown(key, "en", null, state);
    expect([...en.values()]).toEqual([
      "Left group: girls, mean 14|",
      "Right group: boys, mean 20|",
      "girls, how many|15",
      "boys, how many|15",
      "Beam|its right side is lower",
      "Pivot|mean of all 16",
      "girls, how far from the mean of all|2 below",
      "boys, how far from the mean of all|not known, chosen",
      "girls, turns the beam by|15 × 2 = 30",
      "boys, turns the beam by|15 × ?",
      "How many in all|30 in all",
      "5 to the left|",
      "1 to the left|",
      "1 to the right|",
      "5 to the right|",
      ...["2|", "3|", "4|", "6|"],
    ]);
    const ru = shown(box, "ru");
    expect(ru.get("to-left-1")).toBe("на 1 меньше|сейчас нельзя");
    expect(ru.get("to-right-10")).toBe("на 10 больше|");
    const quiet = layout(sceneOf("averages-6-riddle"), 288, "ru").lever as LaidLever;
    const riddle = leverShownParts(sceneOf("averages-6-riddle"), quiet, "ru", null);
    expect(riddle.find(({ id }) => id === "size-left")?.look).toBe("неизвестно");
    expect(riddle.find(({ id }) => id === "beam")?.look).toBe("");
  });

  test("say why a move is refused in a beam's own words", () => {
    const why = ["none-left", "too-many", "off-the-beam", "group-told"];
    expect(why.map((reason) => leverRefused(reason, "en"))).toEqual([
      "There are not so many to take away.",
      "A group holds at most a hundred.",
      "The mean of all lies between the two means.",
      "That move does not work here.",
    ]);
    for (const reason of why) expect(leverRefused(reason, "ru")).toMatch(/^[А-Я][^a-z]+\.$/);
  });

  test("tell no distance a step hides by the product under it, nor a name too long to be read", () => {
    const at = { hidden: ["distance-left"] };
    expect(texts(fork, laidOf(fork, undefined, at), "turning")).toEqual([
      "10 × ?",
      "10 × 15 = 150",
    ]);
    const grown = sceneOf("long, growing");
    expect(texts(grown, laidOf(grown), "in-all")).toEqual([]);
    expect(texts(box, laidOf(box), "in-all")).toEqual(["small ones"]);
  });
});

describe("a tap on a beam", () => {
  const target = (scene: Beam, state: State | undefined, id: string): LeverTarget => {
    const found = targets(scene, layout(scene, 288, "en", [], state)).find((t) => t.id === id);
    if (found === undefined) throw new Error(`no target ${id}`);
    return found as LeverTarget;
  };
  const on = (scene: Beam, id: string, state?: State, chosen: End | null = null) =>
    leverTapOn(scene, laidOf(scene, state), target(scene, state, id), chosen);

  test("writes a number beside the first distance not written, or the one chosen", () => {
    expect(on(key, "number-2")).toEqual({ move: { distance: { group: "left", number: 2 } } });
    const one = played(key, { distance: { group: "left", number: 2 } });
    expect(on(key, "number-4", one)).toEqual({ move: { distance: { group: "right", number: 4 } } });
    expect(on(key, "distance-left", one)).toEqual({ chosen: "left" });
    expect(on(key, "number-3", one, "left")).toEqual({
      move: { distance: { group: "left", number: 3 } },
    });
    const two = played(
      key,
      ...[2, 4].map(
        (number, i): Move => ({
          distance: { group: i === 0 ? "left" : "right", number },
        }),
      ),
    );
    expect(on(key, "number-3", two)).toEqual({ said: "first" });
    expect(chosenEnd(laidOf(key, undefined, { hidden: NUMBERS }), "left")).toBeNull();
    expect(chosenEnd(laidOf(key, undefined, { hidden: ["distance-left"] }), "left")).toBe("right");
  });

  test("moves so many to the button's side, or the group that grows, or the pivot", () => {
    expect(on(key, "to-left-5")).toEqual({ move: { shift: { group: "left", by: 5 } } });
    expect(on(key, "to-right-1")).toEqual({ move: { shift: { group: "right", by: 1 } } });
    expect(on(box, "to-right-10")).toEqual({ move: { shift: { group: "left", by: 10 } } });
    expect(on(box, "to-left-1")).toEqual({ move: { shift: { group: "left", by: -1 } } });
    expect(on(mean, "to-left-1")).toEqual({ move: { place: 6 } });
  });

  test("lights the buttons the rules take alone", { timeout: 60_000 }, () => {
    for (const { scene, states } of vectors) {
      for (const state of states) {
        const laid = laidOf(scene, state);
        for (const step of laid.steps) {
          const tapped = leverTapOn(scene, laid, { ...step }, null) as { move: Move };
          const ok = balance.play(scene, state, tapped.move, { version: 0, seed: "0" }).ok;
          expect(step.lit, `${JSON.stringify(state)}: ${step.id}`).toBe(ok);
        }
      }
    }
  });

  test("is no tap of options or rows, and a step's move marks what a tap would touch", () => {
    const l = layout(key, 288, "en");
    const { box: at } = target(key, undefined, "number-2");
    const middle = { x: at.x + at.width / 2, y: at.y + at.height / 2 };
    expect(tap(key, l, middle, middle, null)).toBeUndefined();
    expect(tapped(key)({ move: { distance: { group: "right", number: 4 } } })).toEqual([
      "distance-right",
      "number-4",
    ]);
    expect(leverTapped(key, { shift: { group: "left", by: 5 } })).toEqual(["to-left-5"]);
    expect(leverTapped(key, { shift: { group: "left", by: -5 } })).toEqual(["to-right-5"]);
    expect(leverTapped(key, { shift: { group: "left", by: 3 } })).toEqual([]);
    expect(leverTapped(fork, { shift: { group: "right", to: 8 } })).toEqual([]);
    expect(leverTapped(box, { shift: { group: "left", by: 1 } })).toEqual(["to-right-1"]);
    expect(leverTapped(mean, { place: 6 })).toEqual([]);
    expect(tapped(mean, 7)({ move: { place: 6 } })).toEqual(["to-left-1"]);
    expect(tapped(mean, 7)({ move: { place: 8 } })).toEqual(["to-right-1"]);
    expect(tapped(mean, 7)({ move: { place: 9 } })).toEqual([]);
    expect(markBox("distance-left", at, "cursor", true).r).toBe(at.height / 2);
  });
});

describe("the solver's showings on a beam", () => {
  const shownAs = (scene: Beam, told: LeverTold): LaidLever =>
    layLever(scene, 288, "phone", toldNow(leverNow(scene, undefined, [], false), told), []);

  test("lay the distances, the groups or the mean that answer, on a level beam, in their colour", () => {
    expect(valuesShown(key)).toMatchObject({ lever: { distances: { left: 2, right: 4 } } });
    const answer = answerShown(key);
    if (typeof answer === "string") throw new Error(answer);
    expect(answer.lever).toEqual({
      groups: { left: 20, right: 10 },
      distances: { left: 2, right: 4 },
    });
    // A wrong distance the learner wrote makes no product of the solver's.
    const told = answer.lever as LeverTold;
    const wrong = played(key, { distance: { group: "left", number: 3 } });
    const laid = layLever(key, 288, "phone", toldNow(leverNow(key, wrong, [], false), told));
    expect(laid.beam.tilt).toBe("level");
    expect(texts(key, laid, "turning", told)).toEqual(["20 × 2 = 40", "10 × 4 = 40"]);
    expect(texts(key, laid, "told", told)).toHaveLength(6);
    const alone = answerShown(fork);
    if (typeof alone === "string") throw new Error(alone);
    expect(alone.lever).toEqual({ groups: { left: 12, right: 8 } });
    expect(joined(valuesShown(key) as never, answer).lever).toEqual(told);
    expect(answerShown(mean)).toMatchObject({ lever: { pivot: 6 } });
    expect(texts(mean, shownAs(mean, { pivot: 6 }), "told", { pivot: 6 })).toEqual([
      "среднее всех 6",
    ]);
    expect(answerShown(sceneOf("averages-6-riddle"))).toMatchObject({
      lever: { groups: { left: 4, right: 1 } },
    });
    expect(answerShown(sceneOf("averages-6-key-distances"))).toMatchObject({
      lever: { distances: { left: 2, right: 4 } },
    });
  });

  test("are refused where there is nothing to show", () => {
    expect(stepsShown(key)).toBe("no-steps");
    expect(valuesShown(sceneOf("averages-6-riddle"))).toBe("no-values");
    expect(answerShown(sceneOf("balance-lever-free"))).toBe("no-goal");
  });
});
