// A long row of things that writes no numbers on a stage too narrow for one line of targets, turned
// ten a line; the words under its ends; and a run of places supposed along it, a ring a line.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line as kind } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { parts } from "../../kinds/line/parts.ts";
import { endWordsLaid } from "./ends.ts";
import { itemStep } from "./gesture.ts";
import {
  between,
  firstPlaces,
  gapFrame,
  layout,
  nearest,
  placeBox,
  SLOT_EDGE,
  TARGET,
  turns,
} from "./layout.ts";
import { picture, placeLabel, stageParts } from "./picture.ts";
import { stageMarks } from "./showing.ts";
import { runLaid } from "./suppose.ts";
import { NAME, wordsWidth } from "./words.ts";

const PHONE = 298;
const IPAD = 630;

const given = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
  ).scene as { line: Record<string, unknown> };
const read = (input: unknown): Scene => {
  const r = kind.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const fork = read(given("ordering-2-fork"));
const hall = read(given("ordering-hall-line-unnumbered"));
const SCENES = ["2-riddle", "2-key", "2-fork", "hall-line-unnumbered", "train-ride-queue-length"]
  .concat("park-walk-crossed-between")
  .map((name) => read(given(`ordering-${name}`)));

describe("a row turned on a narrow stage", () => {
  test("lays ten a line, the thing on place 0 before them, and one line where it fits", () => {
    const l = layout(fork.line, PHONE);
    expect(l.lines?.rows).toEqual([
      [0, 10],
      [11, 20],
    ]);
    // Place 11 stands under place 1, place 20 under place 10; nothing under the bus.
    expect(l.spots[11]?.at.x).toBeCloseTo(l.spots[1]?.at.x as number, 6);
    expect(l.spots[20]?.at.x).toBeCloseTo(l.spots[10]?.at.x as number, 6);
    expect(l.spots.map((spot) => spot.number)).toEqual(Array.from({ length: 21 }, (_, i) => i));
    expect(l.labelled.some(Boolean)).toBe(false);
    expect(layout(hall.line, PHONE).lines?.rows).toEqual([
      [0, 9],
      [10, 16],
    ]);
    for (const scene of SCENES) expect(layout(scene.line, IPAD).lines).toBeUndefined();
  });

  test("keeps every place a target on the stage, and every part on it", () => {
    for (const scene of SCENES) {
      for (const width of [PHONE, IPAD]) {
        const l = layout(scene.line, width);
        const shown = picture(scene, kind.start(scene));
        l.spots.forEach((spot, i) => {
          const box = placeBox(l, i);
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(TARGET);
          expect(nearest(l, spot.at)).toBe(i);
        });
        const laid = stageParts(shown, l, "en");
        for (const { id, box } of laid) {
          expect(box.x, id).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, id).toBeLessThanOrEqual(width);
          if (/^[0-9]+$/.test(id)) expect(box.width, id).toBeGreaterThanOrEqual(TARGET);
        }
        // The parts follow the scene: a turned row names no line of its own.
        expect(laid.map((p) => p.id)).toEqual(parts(scene).map((p) => p.id));
      }
    }
  });

  test("turns only a row that writes no number, plays nothing over it and passes ten", () => {
    const row = (more: object, places = 16) =>
      read({
        line: {
          places,
          first: 1,
          numbers: "none",
          things: { kid: { picture: "boy" } },
          holds: Array(places).fill("kid"),
          ...more,
        },
        operations: {},
      }).line;
    expect(turns(row({}), PHONE)).toBe(true);
    expect(turns(row({ numbers: "front" }), PHONE)).toBe(false);
    expect(turns(row({ numbers: undefined }), PHONE)).toBe(false);
    expect(turns(row({ notebook: true }), PHONE)).toBe(false);
    expect(turns(row({}, 12), PHONE)).toBe(false);
    expect(turns(row({}, 10), 200)).toBe(false);
    // A queue of names writes no numbers of its own accord.
    const queue = { numbers: undefined, things: { kid: { picture: "boy", name: "Bo" } } };
    const named = {
      ...row({}),
      ...{ numbers: null, things: new Map([["kid", queue.things.kid]]) },
    };
    expect(turns(named as never, PHONE)).toBe(true);
    // Posts, cuts and a jumper stand out over a row, which then keeps one line.
    expect(layout(row({}), PHONE, true).lines).toBeUndefined();
    expect(layout(row({ posts: [2] }), PHONE).lines).toBeUndefined();
    const bare = layout(row({}), PHONE);
    expect(bare.names).toBeUndefined();
    expect(bare.lines?.rows).toHaveLength(2);
  });

  test("is laid for the room it may grow into, so nothing moves when it does", () => {
    const row = (places: number, room?: number) =>
      read({
        line: {
          places,
          first: 1,
          numbers: "none",
          things: { kid: { picture: "boy" } },
          holds: Array(places).fill("kid"),
          box: ["kid"],
          ...(room === undefined ? {} : { room }),
        },
        operations: {},
      }).line;
    for (const [few, many] of [
      [9, 18],
      [12, 21],
    ] as const) {
      const [part, whole] = [layout(row(few, many), PHONE), layout(row(many), PHONE)];
      expect(part.spots).toEqual(whole.spots.slice(0, few));
      expect(part.height).toBe(whole.height);
      expect(part.box).toEqual(whole.box);
    }
  });

  test("draws its line a piece a line, its gaps on the stage, and steps by the keys line by line", () => {
    const l = layout(fork.line, PHONE);
    expect(between(l, 0, 20).match(/M/g)).toHaveLength(2);
    const turn = gapFrame(l, 10).box;
    expect(turn.x + turn.width).toBeLessThanOrEqual(PHONE);
    expect(turn.y).toBeCloseTo(gapFrame(l, 9).box.y, 6);
    // Up and Down go to the child over and under, the thing at the front to the first of the next.
    const step = (index: number, key: string) =>
      itemStep("row", 21, 0, index, key, 0, l.lines?.rows, l.lines?.lead);
    for (let place = 1; place <= 10; place++) {
      expect(step(place, "ArrowDown")).toBe(place + 10);
      expect(step(place + 10, "ArrowUp")).toBe(place);
      expect(l.spots[place + 10]?.at.x).toBeCloseTo(l.spots[place]?.at.x as number, 6);
    }
    expect(step(0, "ArrowDown")).toBe(11);
    const cut = firstPlaces(l, 8);
    expect(cut.lines?.rows).toEqual([[0, 7]]);
  });

  test("groups a hint's places a piece a line", () => {
    const l = layout(fork.line, PHONE);
    const shown = picture(fork, kind.start(fork));
    const marks = [9, 10, 11, 12].map((place) => ({ kind: "highlight", id: String(place) }));
    const laid = stageMarks(shown, l, marks);
    expect(laid).toHaveLength(1);
    expect((laid[0] as { outline: string }).outline.match(/M/g)).toHaveLength(2);
  });
});

describe("the words under a row's ends", () => {
  test("stand under its first place and its last, one size, on the stage and off a name", () => {
    for (const scene of SCENES) {
      for (const width of [PHONE, IPAD]) {
        for (const lang of ["en", "ru"] as const) {
          const l = layout(scene.line, width);
          const words = endWordsLaid(scene.line, l, lang);
          expect(words.map((w) => w.text)).toEqual(
            lang === "en" ? ["front", "back"] : ["начало", "конец"],
          );
          expect(new Set(words.map((w) => w.size)).size).toBe(1);
          words.forEach((word, i) => {
            expect(word.size).toBeGreaterThanOrEqual(10);
            expect(word.size).toBeLessThanOrEqual(NAME);
            expect(word.at.x).toBe(l.spots.at(i === 0 ? 0 : -1)?.at.x);
            const half = wordsWidth(word.text, word.size) / 2;
            expect(word.at.x - half).toBeGreaterThanOrEqual(0);
            expect(word.at.x + half).toBeLessThanOrEqual(width);
          });
        }
      }
    }
  });

  test("keep to their slot beside a name, and are none where the scene asks none", () => {
    const things = { boy: { picture: "boy" }, ann: { picture: "girl", name: "Ann" } };
    const row = (end_words: boolean) =>
      read({
        line: { places: 4, first: 1, end_words, things, holds: ["boy", "ann", "boy", "boy"] },
        operations: {},
      }).line;
    const l = layout(row(true), 150);
    const [front, back] = endWordsLaid(row(true), l, "ru");
    expect(front?.room).toBe(l.names?.room);
    expect(back?.room).toBeGreaterThan(front?.room as number);
    expect(endWordsLaid(row(false), layout(row(false), 150), "ru")).toEqual([]);
    expect(l.spots[0]?.at.x).toBeGreaterThan(SLOT_EDGE);
  });

  test("leave a row its numbers where the scene keeps them, and room to a name yet to come", () => {
    const boys = (more: object) =>
      read({
        line: {
          places: 9,
          first: 1,
          end_words: true,
          things: { boy: { picture: "boy" } },
          holds: Array(9).fill("boy"),
          ...more,
        },
        operations: {},
      }).line;
    expect(layout(boys({}), IPAD).labelled.every(Boolean)).toBe(true);
    expect(layout(boys({ numbers: "none" }), IPAD).labelled.some(Boolean)).toBe(false);
    const things = { boy: { picture: "boy" }, ann: { picture: "girl", name: "Ann" } };
    const holds = ["boy", null, ...Array(7).fill("boy")];
    const open = boys({ things, holds });
    const l = layout(open, PHONE);
    const [front, back] = endWordsLaid(open, l, "en");
    expect(front?.room).toBe(l.names?.room);
    expect(back?.room).toBeGreaterThan(front?.room as number);
  });

  test("go with the last place a step hides, and are said in the ends' labels", () => {
    const whole = picture(fork, kind.start(fork));
    expect(placeLabel(whole, 0, "en")).toBe("Place 0: bus, the front of the row");
    expect(placeLabel(whole, 20, "ru")).toBe("Место 20: девочка, конец ряда");
    expect(placeLabel(whole, 7, "en")).toBe("Place 7: girl");
    const cut = picture(fork, kind.start(fork), ["8"]);
    const l = firstPlaces(layout(fork.line, PHONE), cut.line.places);
    expect(endWordsLaid(cut.line, l, "en").map((w) => w.text)).toEqual(["front"]);
    expect(placeLabel(cut, 7, "en")).toBe("Place 7: girl");
  });
});

describe("a run supposed on the stage", () => {
  const shown = (run: readonly [number, number] | null, hidden: string[] = []) =>
    picture(fork, { posts: [], supposed: run === null ? null : { run: [...run] } }, hidden);

  test("is one ring along the row, a piece a line where it turns, round the names too", () => {
    const wide = layout(fork.line, IPAD);
    const one = runLaid(shown([6, 14]), wide);
    expect(one?.outline.match(/M/g)).toHaveLength(1);
    expect(one?.rings).toEqual([]);
    const narrow = layout(fork.line, PHONE);
    expect(runLaid(shown([6, 14]), narrow)?.outline.match(/M/g)).toHaveLength(2);
    expect(runLaid(shown([6, 9]), narrow)?.outline.match(/M/g)).toHaveLength(1);
    const ys = [...(one?.outline.matchAll(/[ML] \S+ (\S+)/g) ?? [])].map((m) => Number(m[1]));
    const { at } = wide.spots[6] as { at: { y: number } };
    expect(Math.max(...ys)).toBeGreaterThan(at.y + (wide.names?.off as number));
    expect(Math.max(...ys)).toBeLessThanOrEqual(at.y + wide.under);
    expect(runLaid(shown(null), wide)).toBeUndefined();
  });

  test("rings each named thing it takes in, and says so", () => {
    const l = layout(fork.line, PHONE);
    const both = shown([5, 15]);
    expect(runLaid(both, l)?.rings.map((ring) => ring.at.x)).toEqual(
      [5, 15].map((i) => l.spots[i]?.at.x),
    );
    expect(placeLabel(both, 15, "en")).toBe("Place 15: Bo, the ring tried takes in a name");
    expect(placeLabel(both, 6, "ru")).toBe("Место 6: мальчик, внутри пробного кольца");
    expect(placeLabel(both, 16, "en")).not.toContain("ring");
    const looks = new Map(stageParts(both, l, "en").map((p) => [p.id, p.look]));
    expect(["4", "5", "6"].map((id) => looks.get(id))).toEqual(["", "break supposed", "supposed"]);
  });

  test("is cut with the row where a step hides its end", () => {
    const cut = shown([6, 14], ["10"]);
    const l = firstPlaces(layout(fork.line, IPAD), cut.line.places);
    expect(runLaid(cut, l)?.outline).toBeDefined();
    expect(runLaid({ ...cut, run: { from: 12, to: 14, named: [] } }, l)).toBeUndefined();
  });
});
