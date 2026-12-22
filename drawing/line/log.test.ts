// The panel of a log and of a pole, on a phone's sheet and an iPad's: its size, which never steps
// between them; each piece's bark between two cuts, which move nothing; the lines to saw at; the
// cuts supposed with their ring; the strip of a place and a mark round it; and what each part says.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line as kind } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { contrast, themes } from "../boxes.fixture.ts";
import { layout, ROW_LEAST, TARGET } from "./layout.ts";
import { logLaid, logMark, logSize, PATH_OFF } from "./log.ts";
import { picture, placeLabel, raised, stageParts, stillPosts } from "./picture.ts";
import { stageMarks } from "./showing.ts";
import { refusal } from "./text.ts";

/** A phone of 390 CSS px lays the widget 298 wide on its sheet; an iPad's sheet, 630. */
const PHONE_SHEET = 298;
const IPAD_SHEET = 630;

const vector = (name: string): Scene => {
  const file = new URL(`../../kinds/line/vectors/posts-and-gaps-${name}.json`, import.meta.url);
  const read = kind.read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const cuts = (...places: number[]) => places.map((at) => ({ cut: { at } }));
const played = (scene: Scene, moves: readonly unknown[]): State =>
  moves.reduce<State>((state, move) => {
    const next = kind.play(scene, state, move as never, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(next.reason);
    return next.state;
  }, kind.start(scene));
const laid = (scene: Scene, width: number, moves: readonly unknown[] = [], hidden = ["box"]) => {
  const shown = picture(scene, played(scene, moves), hidden);
  const l = layout(scene.line, width, false, false, false, hidden);
  const log = logLaid(shown, l);
  if (log === undefined) throw new Error("no log is laid");
  return { shown, l, log };
};
/** Where a piece's bark begins and its face ends, read from its path's data. */
const span = (piece: { readonly bark: string; readonly face: string }) => {
  const [, from] = /^M ([\d.]+)/.exec(piece.bark) ?? [];
  const [, x, r] = /^M ([\d.]+) [\d.]+ a ([\d.]+)/.exec(piece.face) ?? [];
  return [Number(from), Number(x) + 2 * Number(r)] as const;
};

describe("a log's size", () => {
  test("goes from a phone's to an iPad's with no step, and is held beyond", () => {
    let last = logSize(PHONE_SHEET, "log");
    for (let width = PHONE_SHEET; width <= IPAD_SHEET; width += 1) {
      const size = logSize(width, "log");
      expect(size.high - last.high).toBeLessThan(0.1);
      expect(size.high).toBeGreaterThanOrEqual(last.high);
      last = size;
    }
    expect(logSize(200, "log")).toEqual(logSize(PHONE_SHEET, "log"));
    expect(logSize(900, "log")).toEqual(logSize(IPAD_SHEET, "log"));
    expect(logSize(IPAD_SHEET, "pole").high).toBeLessThan(logSize(PHONE_SHEET, "log").high);
  });

  test.each([PHONE_SHEET, IPAD_SHEET])(
    "gives each line and end a finger's strip at %i",
    (width) => {
      const { shown, l } = laid(vector("2-key"), width);
      for (const { id, box } of stageParts(shown, l, "en")) {
        expect(box.width, id).toBeGreaterThanOrEqual(TARGET);
        expect(box.height, id).toBeGreaterThanOrEqual(TARGET);
        expect(box.x, id).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, id).toBeLessThanOrEqual(width);
      }
    },
  );
});

describe("what the stage lays of a log", () => {
  test("is one bark with a line at each inner place, and nothing sawn", () => {
    const { l, log } = laid(vector("2-key"), IPAD_SHEET);
    expect(log.pieces).toHaveLength(1);
    expect(log.pieces[0]?.grain).not.toBeNull();
    expect(log.lines.map(([top]) => top.x)).toEqual(l.spots.slice(1, -1).map((spot) => spot.at.x));
    expect(log.supposed).toEqual([]);
    expect(log.ring).toBeNull();
  });

  test("parts at each cut by a slit, every piece and line where it lay", () => {
    const { l: whole } = laid(vector("2-key"), PHONE_SHEET);
    const { l, log } = laid(vector("2-key"), PHONE_SHEET, cuts(5, 2));
    expect(l).toEqual(whole);
    expect(log.pieces).toHaveLength(3);
    expect(log.lines).toHaveLength(5);
    const [first, second, third] = log.pieces.map(span) as [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    const at = (index: number) => l.spots[index]?.at.x as number;
    expect((first[1] + at(2)) / 2).toBeLessThan(at(2));
    expect(second[0]).toBeGreaterThan(at(2));
    expect(second[1]).toBeLessThan(at(5));
    expect(third[0]).toBeGreaterThan(at(5));
    expect(third[1]).toBeCloseTo(at(8), 0);
  });

  test("rings the end a supposed cut falls on, or the first line left whole", () => {
    const fork = vector("2-fork");
    const seven = laid(fork, PHONE_SHEET, [{ suppose: { cuts: 7 } }]);
    expect(seven.log.pieces).toHaveLength(1);
    expect(seven.log.supposed).toHaveLength(7);
    expect(seven.log.lines).toEqual([]);
    const end = seven.l.spots[7]?.at.x as number;
    const ring = seven.log.ring;
    if (ring === null) throw new Error("no ring is laid");
    expect(ring.x + ring.width / 2).toBeCloseTo(end);
    expect(ring.x + ring.width).toBeLessThanOrEqual(PHONE_SHEET);
    expect(ring.y).toBeGreaterThanOrEqual(0);

    const six = laid(fork, PHONE_SHEET, [{ suppose: { cuts: 6 } }]);
    expect(six.log.supposed).toHaveLength(6);
    expect(six.log.ring).toBeNull();

    const five = laid(fork, PHONE_SHEET, [{ suppose: { cuts: 5 } }]);
    expect(five.log.supposed).toHaveLength(5);
    expect(five.log.lines).toHaveLength(1);
    expect((five.log.ring?.x ?? 0) + (five.log.ring?.width ?? 0) / 2).toBeCloseTo(
      five.l.spots[6]?.at.x as number,
    );
  });

  test("draws a pole bare, its cuts alone apart, and nothing of a fence", () => {
    const pole = vector("bean-stakes-pole");
    const { shown, l, log } = laid(pole, IPAD_SHEET, cuts(4), []);
    expect(log.lines).toEqual([]);
    expect(log.pieces).toHaveLength(2);
    expect(log.pieces[0]?.grain).toBeNull();
    expect(stageParts(shown, l, "en").map((part) => part.id)).toEqual(["1", "10"]);
    const fence = vector("2-riddle");
    expect(
      logLaid(picture(fence, kind.start(fence)), layout(fence.line, IPAD_SHEET)),
    ).toBeUndefined();
  });

  test("is marked round a line as the line lies, a pole's hidden place too", () => {
    const { shown, l } = laid(vector("2-key"), PHONE_SHEET);
    const [mark] = stageMarks(shown, l, [{ id: "3", kind: "highlight" }]);
    expect(mark).toHaveProperty("frame");
    expect(logMark(l, 3, 20).height).toBeGreaterThan(logMark(l, 3, 14).height);
    // Each mark stays on the stage at either end, and the next kind's stands round the last's.
    for (const width of [PHONE_SHEET, 440, IPAD_SHEET]) {
      const { l } = laid(vector("2-key"), width);
      const size = l.log;
      if (size === undefined) throw new Error("no log is laid");
      const frames = [8, 11, 14, 17, 20].map((ring) => logMark(l, 0, ring));
      const last = frames.at(-1) as (typeof frames)[number];
      expect(last.x).toBeGreaterThanOrEqual(1.5);
      expect(last.y).toBeGreaterThanOrEqual(1.5);
      expect(size.high / 2 + PATH_OFF - 5).toBeGreaterThanOrEqual(last.height / 2 + 1.5);
      expect(PATH_OFF + 5).toBeLessThanOrEqual(size.below);
      frames.slice(1).forEach((frame, i) => {
        expect(frame.height).toBeGreaterThan((frames[i] as (typeof frames)[number]).height);
      });
    }
    const pole = laid(vector("bean-stakes-pole"), PHONE_SHEET, [], []);
    expect(stageMarks(pole.shown, pole.l, [{ id: "3", kind: "best", label: "1" }])).toHaveLength(1);
  });
});

describe("the look of a log", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");

  test("parts a cut supposed, a ring and a line to saw at from their ground, in both themes", () => {
    for (const token of themes(css)) {
      for (const mark of ["--supposed-cut", "--red", "--violet"]) {
        expect(contrast(token(mark), token("--surface")), mark).toBeGreaterThanOrEqual(3);
      }
      expect(contrast(token("--saw-line"), token("--bark"))).toBeGreaterThanOrEqual(3);
    }
  });

  test("lays the shortest pieces a log of twelve places has with no grain, each a bark", () => {
    const log = kind.read({ line: { places: 12, body: "log" }, operations: { cut: {} } });
    if (!log.ok) throw new Error(JSON.stringify(log.errors));
    const { l, log: drawn } = laid(
      log.scene,
      PHONE_SHEET,
      cuts(...[...Array(10).keys()].map((i) => i + 1)),
    );
    expect(l.pitch).toBeGreaterThanOrEqual(TARGET);
    expect(drawn.pieces).toHaveLength(11);
    for (const piece of drawn.pieces) {
      const [from, to] = span(piece);
      expect(to - from).toBeGreaterThan(0);
      const [, a, b] = /^M ([\d.]+) [\d.]+ H ([\d.]+)/.exec(piece.bark) ?? [];
      expect(Number(b)).toBeGreaterThan(Number(a));
    }
    expect(drawn.pieces[5]?.grain).toBeNull();
  });
});

describe("what a log says", () => {
  test("names its lines from the left and its ends, with no count", () => {
    const { shown } = laid(vector("2-key"), IPAD_SHEET, cuts(3));
    expect(placeLabel(shown, 0, "en")).toBe("The left end of the log");
    expect(placeLabel(shown, 3, "en")).toBe("Line 3 of the log: sawn");
    expect(placeLabel(shown, 4, "ru")).toBe("Линия 4 на бревне");
    expect(placeLabel(shown, 8, "ru")).toBe("Правый конец бревна");
  });

  test("says each supposed cut, the line left whole and the end one falls on", () => {
    const fork = vector("2-fork");
    const five = laid(fork, IPAD_SHEET, [{ suppose: { cuts: 5 } }]);
    expect(placeLabel(five.shown, 5, "en")).toBe("Line 5 of the log: a cut tried here");
    expect(placeLabel(five.shown, 6, "en")).toBe(
      "Line 6 of the log: the cuts tried leave it whole",
    );
    const looks = stageParts(five.shown, five.l, "en").map((part) => part.look);
    expect(looks[5]).toContain("supposed");
    expect(looks[6]).toContain("break");
    const seven = laid(fork, IPAD_SHEET, [{ suppose: { cuts: 7 } }]);
    expect(placeLabel(seven.shown, 7, "ru")).toMatch(/^Правый конец бревна: .*отпиливать/);
  });

  test("refuses a cut at its end in its own words, a pole in the pole's", () => {
    expect(refusal("end", "en", "log")).toBe("This is the log's end: nothing to saw off here.");
    expect(refusal("end", "ru", "log")).toBe("Это конец бревна: отпиливать здесь нечего.");
    expect(refusal("end", "en", "pole")).toContain("pole's end");
    expect(refusal("end", "en")).not.toContain("log");
    expect(refusal("cut", "en", "log")).toBe(refusal("cut", "en"));
  });
});

describe("a fence of eleven posts on a phone's sheet", () => {
  test("gives each gap a finger's width, giving up its margin for it", () => {
    const scene = vector("2-riddle");
    const shown = picture(scene, kind.start(scene));
    const l = layout(scene.line, PHONE_SHEET, raised(shown), shown.posted, stillPosts(shown));
    expect(l.pitch).toBeGreaterThanOrEqual(TARGET);
    expect(l.spots[0]?.at.x).toBeGreaterThanOrEqual(ROW_LEAST.margin);
    const gaps = stageParts(shown, l, "en").filter((part) => /^\d+-\d+$/.test(part.id));
    expect(gaps).toHaveLength(10);
    for (const { id, box } of gaps) {
      expect(box.width, id).toBeGreaterThanOrEqual(TARGET);
      expect(box.height, id).toBeGreaterThanOrEqual(TARGET);
    }
  });
});
