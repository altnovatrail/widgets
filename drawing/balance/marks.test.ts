// The panel of the learner's weighing where nobody knows which way the one differs: what each thing
// can still be under its place, by the log, each word in its room; the words hidden by a step with
// their room kept; a weighing the scene gives, on the pans and in the log from the start; the things
// closer where that alone keeps them in one line; and the parts and their words.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import { parts } from "../../kinds/balance/parts.ts";
import { isTrial, type TrialScene } from "../../kinds/balance/trial.ts";
import { overlap, within } from "../boxes.fixture.ts";
import { reckon } from "../cards/picture.ts";
import type { Drawn } from "../line/shapes.ts";
import { answerShown } from "./answer.ts";
import { targets } from "./gesture.ts";
import { layout, panelParts } from "./layout.ts";
import { shownParts } from "./showing.ts";
import type { LaidTrial } from "./trialLayout.ts";

const vector = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`../../kinds/balance/vectors/${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const read = (scene: unknown): Scene & TrialScene => {
  const done = balance.read(scene);
  if (!done.ok || !isTrial(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
};
const alike = (count: number, extra: object = {}) =>
  read({
    alike: {
      look: { picture: "ring" },
      letters: [..."ABCDEFGHIJKL"].slice(0, count),
      odd: "unknown",
      log: 3,
      marks: true,
      ...extra,
    },
  });
const key = read(vector("weighings-5-key"));
const tilted = read(vector("weighings-5-key-tilted"));
const played = (scene: Scene, ...moves: object[]): State =>
  moves.reduce<State>((state, move, version) => {
    const done = balance.play(scene, state, move as Move, { version, seed: "0" });
    if (!done.ok) throw new Error(done.reason);
    return done.state;
  }, balance.start(scene));
const weigh = (left: number[], right: number[]) => ({ weigh: { left, right } });

const laid = (
  scene: Scene,
  state: State = balance.start(scene),
  width = 298,
  lang: "en" | "ru" = "en",
  hidden: readonly string[] = [],
): LaidTrial => layout(scene, width, lang, hidden, state).trial as LaidTrial;
const written = (figures: readonly Drawn[], look: string) =>
  figures.flatMap((f) => (f.el === "text" && f.look.split(" ")[0] === look ? [f] : []));
const marks = (l: LaidTrial) => written(l.figures, "mark-words").map(({ text }) => text);

describe("what each thing can still be", () => {
  test("is under its place by the log, its letter at the place while it lies on a pan", () => {
    expect(marks(laid(key))).toEqual(Array(6).fill("?"));
    const level = laid(key, played(key, weigh([1, 2], [3, 4])));
    expect(level.marks).toEqual(["cleared", "cleared", "cleared", "cleared", "either", "either"]);
    expect(marks(level)).toEqual(["true", "true", "true", "true", "?", "?"]);
    expect(written(level.figures, "place-letter").map(({ text }) => text)).toEqual([..."ABCD"]);
    expect(marks(laid(tilted, undefined, 298, "ru"))).toEqual([
      "тяжелее?",
      "тяжелее?",
      "легче?",
      "легче?",
      "как все",
      "как все",
    ]);
    expect(laid(alike(6, { marks: false })).marks).toEqual([]);
    expect(laid(alike(4, { odd: "lighter" })).marks).toEqual(Array(4).fill("lighter"));
  });

  test.each([298, 306, 634, 760])(
    "keeps every word in its thing's room and the tray, whatever it says, at %i CSS px",
    (width) => {
      for (const lang of ["en", "ru"] as const) {
        for (const count of [3, 6, 8, 12]) {
          // A tilt leaves the longest words of all, "heavier?", on the most things.
          const half = Math.max(1, Math.floor(count / 2) - 1);
          const left = Array.from({ length: half }, (_, i) => i + 1);
          const made = [{ left, right: left.map((n) => n + half), tilt: "left" }];
          const scene = alike(count, { made });
          const l = laid(scene, undefined, width, lang);
          const boxes = written(l.figures, "mark-words").map((f) => {
            const wide = reckon(f.text) * f.size * 0.85;
            return { x: f.x - wide / 2, y: f.y - f.size / 2, width: wide, height: f.size };
          });
          expect(boxes).toHaveLength(count);
          boxes.forEach((box, i) => {
            expect(within(box, l.tray), `${count} ${lang} ${i}`).toBe(true);
            for (const other of boxes.slice(i + 1)) expect(overlap(box, other)).toBe(false);
          });
        }
      }
    },
  );

  test("hides by a step with its room kept, and nothing moves as the log grows", () => {
    const shown = laid(key);
    const hidden = laid(key, undefined, 298, "en", ["marks"]);
    expect(hidden.marks).toEqual([]);
    expect(marks(hidden)).toEqual([]);
    for (const l of [hidden, laid(key, played(key, weigh([1, 2], [3, 4])))]) {
      expect([l.tray, l.log.map(({ box }) => box), l.height, l.button?.box]).toEqual([
        shown.tray,
        shown.log.map(({ box }) => box),
        shown.height,
        shown.button?.box,
      ]);
    }
  });

  test("is a part of its own, with each thing's look in words, in both languages", () => {
    for (const hidden of [[], ["marks"], ["weigh"]]) {
      const l = layout(key, 298, "en", hidden);
      const ids = parts(key, hidden).map(({ id }) => id);
      expect(
        panelParts(key, l, "en")
          .map(({ id }) => id)
          .sort(),
      ).toEqual([...ids].sort());
      expect(ids.includes("marks")).toBe(!hidden.includes("marks"));
    }
    const looks = (lang: "en" | "ru") =>
      Object.fromEntries(
        shownParts(tilted, balance.start(tilted), layout(tilted, 298, lang), lang).map(
          ({ id, look }) => [id, look],
        ),
      );
    expect(looks("en")["thing-1"]).toMatch(/, could be heavier$/);
    expect(looks("en")["thing-6"]).toMatch(/, weighs as the rest do$/);
    expect(looks("ru")["thing-3"]).toMatch(/, может быть легче$/);
  });
});

describe("a weighing the scene gives", () => {
  test("stands on the pans and in the log from the start", () => {
    const l = laid(tilted);
    expect(l.balance.tilt).toBe("left");
    expect(written(l.figures, "log-letters").map(({ text }) => text)).toEqual(["A B", "C D"]);
    expect(l.button?.lit).toBe(false);
    expect(l.things.map(({ on }) => on)).toEqual([
      "left",
      "left",
      "right",
      "right",
      "beside",
      "beside",
    ]);
  });
});

describe("the things beside the balance", () => {
  test("lie a little closer where that keeps them in one line, still a target", () => {
    const lines = (count: number, extra: object, width = 298) =>
      new Set(laid(alike(count, extra), undefined, width).things.map(({ box }) => box.y)).size;
    const plain = { marks: false, odd: "lighter" };
    expect([8, 9, 10, 11, 12].map((n) => lines(n, plain))).toEqual([1, 1, 1, 2, 2]);
    const ten = alike(10, plain);
    for (const { box } of targets(ten, layout(ten, 298, "en"))) {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    }
    expect(lines(12, plain, 634)).toBe(1);
    // An iPad's panel, however narrow, keeps its things' side and lays them in two lines.
    const narrow = laid(alike(12, plain), undefined, 500).things;
    expect(new Set(narrow.map(({ box }) => box.y)).size).toBe(2);
    expect(narrow[0]?.box.width).toBe(40);
    expect(lines(6, {})).toBeLessThanOrEqual(2);
  });

  test("shows no answer that no option gives", () => {
    expect(answerShown(key)).toBe("no-option");
  });
});
