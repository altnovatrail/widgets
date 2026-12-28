// Two trains on the panel, with no DOM: each on rails of its own on the one scale, towards each other
// or the same way, till they part; the log of how far each has gone and how much of the two is past
// the other; the length asked, the words of the whole way and what the panel says once they part.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import type { TrainScene } from "../../kinds/moves/scene.ts";
import type { Box } from "../frame.ts";
import { wordsWidth } from "../line/words.ts";
import { barWords } from "./gesture.ts";
import type { Item, Over } from "./items.ts";
import { layout } from "./layout.ts";
import type { Seen } from "./rows.ts";
import { answerShown, NOTHING, type Showing } from "./showings.ts";
import { answered, partsOf, shownItems } from "./shown.ts";
import { alongAt, type LaidTrain } from "./trainLayout.ts";
import { trainFigures } from "./trainPictures.ts";
import {
  noSolver,
  overlap,
  PLAIN,
  rail,
  sceneOf,
  seenOf,
  textsOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const towards = rail("moves-train-passes-train");
const ahead = rail("moves-train-overtakes-train");
const asked = rail("moves-train-other-asked");
const PHONE = 298;
const gone = (scene: TrainScene, n: number) =>
  seenOf(scene, n === 0 ? [] : [{ second: n } satisfies Move]);
const items = (seen: Seen, over: Partial<Over> = {}): Item[] =>
  shownItems(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over });
const part = (seen: Seen, id: string, over: Partial<Over> = {}) =>
  partsOf(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over }).find((p) => p.id === id);
const boxes = (scene: TrainScene, n: number): readonly [Box, Box] => [
  part(gone(scene, n), "train")?.box as Box,
  part(gone(scene, n), "other")?.box as Box,
];
const end = ({ x, width }: Box): number => x + width;
const count = (all: readonly Item[], look: string): number =>
  all.filter((item) => "look" in item && item.look === look).length;

describe("two trains", () => {
  test("stand nose to nose towards each other, and part last carriage by last carriage", () => {
    const [first, other] = boxes(towards, 0);
    expect(end(first)).toBeCloseTo(other.x);
    expect(other.width).toBeCloseTo((first.width * 180) / 120);
    const [past, gone6] = boxes(towards, 6);
    expect(past.x).toBeCloseTo(end(gone6));
  });

  test("go the same way, the first from the other's last carriage till its own is at the other's nose", () => {
    const [first, other] = boxes(ahead, 0);
    expect(end(first)).toBeCloseTo(other.x);
    const [past, gone15] = boxes(ahead, 15);
    expect(past.x).toBeCloseTo(end(gone15));
    expect(gone15.x).toBeGreaterThan(other.x);
  });

  test.each(WIDTHS)(
    "keep within a panel %s wide at every second, one row over the other",
    (width) => {
      for (const scene of [towards, ahead, asked]) {
        const l = layout(scene, width);
        const laid = l.train as LaidTrain;
        expect(overlap(laid.train, laid.other)).toBe(false);
        expect(laid.otherPace.y).toBeGreaterThanOrEqual(
          end({ x: laid.under.y, width: laid.under.height } as Box) - 0.01,
        );
        for (let n = 0; n <= 6; n++) {
          for (const { id, box } of partsOf(gone(scene, n), l, PLAIN)) {
            expect(within(box, { x: 0, y: 0, width, height: l.height }), id).toBe(true);
          }
        }
      }
    },
  );

  test("leave a dot at each nose every second", () => {
    expect(count(items(gone(towards, 0)), "step")).toBe(2);
    expect(count(items(gone(towards, 6)), "step")).toBe(14);
  });

  test("are drawn each with its engine at the end it goes to", () => {
    const box = { x: 0, y: 0, width: 200, height: 32 };
    const engine = (left: boolean) => {
      const figure = trainFigures(box, { left }).find(({ look }) => look === "train-engine");
      return figure?.el === "path" ? Number(/^M([\d.]+)/.exec(figure.d)?.[1]) : Number.NaN;
    };
    expect(engine(false)).toBeGreaterThan(100);
    expect(engine(true)).toBeLessThan(100);
    expect(count(items(gone(towards, 0)), "train-engine other-train")).toBe(1);
    expect(count(trainFigures(box) as Item[], "train-engine other-train")).toBe(0);
  });

  test("have their paces, their lengths and their log", () => {
    const seen = gone(towards, 2);
    expect(textsOf(items(seen), "pace")).toEqual([
      "1st train: 20 m each second →",
      "2nd train: 30 m each second ←",
    ]);
    expect(textsOf(items(gone(ahead, 0), { lang: "ru" }), "pace")).toEqual([
      "1-й поезд: 30 м в секунду →",
      "2-й поезд: 10 м в секунду →",
    ]);
    expect(textsOf(items(seen), "gap")).toEqual(["120 m", "180 m"]);
    expect(textsOf(items(seen), "log-head").slice(1)).toEqual(["1st went", "2nd went", "together"]);
    expect(textsOf(items(gone(ahead, 0)), "log-head").at(-1)).toBe("farther by");
    // Heads too long for a narrow lesson's columns take two lines, each clear of the next column's.
    const narrow = layout(ahead, 250);
    const heads = shownItems(gone(ahead, 0), narrow, { ...PLAIN, lang: "ru" }).flatMap((item) =>
      "roomed" in item && item.roomed.el === "text" && item.roomed.look === "log-head"
        ? [item.roomed]
        : [],
    );
    expect(heads.map(({ text }) => text)).toEqual([
      "с",
      "1-й",
      "прошёл",
      "2-й",
      "прошёл",
      "дальше на",
    ]);
    for (const a of heads) {
      const half = (wordsWidth(a.text, 1) * a.size) / 2;
      for (const b of heads.filter(({ x, y }) => x > a.x && Math.abs(y - a.y) < a.size)) {
        expect(a.x + half + 4, `${a.text} by ${b.text}`).toBeLessThan(
          b.x - (wordsWidth(b.text, 1) * b.size) / 2,
        );
      }
    }
    expect(textsOf(items(seen), "num")).toEqual([
      ...["0", "0", "0"],
      ...["20", "30", "50"],
      ...["40", "60", "100"],
    ]);
    expect(part(seen, "other")).toMatchObject({
      label: "the other train",
      look: "train went 60 m",
    });
    expect(part(seen, "other-length", { lang: "ru" })).toMatchObject({
      label: "длина второго поезда",
      look: "180 м",
    });
  });

  test("have parted at the last second, as the panel says to a tap after it", () => {
    expect(part(gone(towards, 6), "train")?.look).toBe("The trains have passed each other.");
    expect(barWords(ahead, "ru")).toEqual(["Поезд уже обогнал другой целиком."]);
  });
});

describe("the showings of two trains", () => {
  test("lay both lengths as the way, from where the two stand at first", () => {
    const showing = { ...NOTHING, way: true };
    const all = items(gone(towards, 3), { showing });
    expect(textsOf(all, "minute-said")).toEqual(["120 + 180 = 300 m"]);
    const ends = all.filter((item) => "look" in item && item.look === "way-end");
    const l = layout(towards, PHONE).train as LaidTrain;
    expect(ends.map((item) => (item as unknown as Box).x)).toEqual([
      expect.closeTo(alongAt(l, -120)),
      expect.closeTo(alongAt(l, 0)),
    ]);
    expect(textsOf(items(gone(asked, 0), { showing }), "minute-said")).toEqual(["110 + ? = 300 m"]);
  });

  test("write the other's length where it is asked", () => {
    const seen = gone(asked, 4);
    expect(textsOf(items(seen), "asked")).toEqual(["? m"]);
    expect(part(seen, "other-length")?.look).toBe("");
    const showing = answerShown(seen, noSolver) as Showing;
    expect(textsOf(items(seen, { showing }), "gap")).toEqual(["110 m", "190 m"]);
    expect(answered(seen, layout(asked, PHONE), showing)).toEqual(["other-length"]);
  });

  test("lay a riddle's row in place of the button and the log", () => {
    const riddle = sceneOf({
      train: { length: 70, speed: 10, other: { length: 50, speed: 20, goes: "left" } },
      box: [4, 6, 12],
    });
    const l = layout(riddle, PHONE);
    expect([l.train?.button, l.logs.length, l.train?.options.length]).toEqual([null, 0, 3]);
  });
});
