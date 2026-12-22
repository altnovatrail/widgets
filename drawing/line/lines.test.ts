// A long row of things laid in lines: the lines one under another, each line's last place numbered,
// the lines left out one mark of dots, the gap at a line's end, each line a part, the targets and
// boxes on a phone's sheet, at a phone's width, at the test host's and on an iPad's sheet.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line as kind } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { parts } from "../../kinds/line/parts.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import {
  ABOVE,
  between,
  firstPlaces,
  GAP_LEAST,
  gapFrame,
  isOmitted,
  layout,
  loop,
  nearest,
  pastOmitted,
  placeBox,
  rowsOf,
  TARGET,
  track,
} from "./layout.ts";
import { picture, stageParts } from "./picture.ts";
import { ruleLaid } from "./rule.ts";
import { stageMarks } from "./showing.ts";
import { supposedLaid } from "./suppose.ts";

const PHONE_SHEET = 298;
const IPAD_SHEET = 630;
const WIDTHS = [PHONE_SHEET, PHONE_WIDTH, PAGE_WIDTH, IPAD_SHEET];

const sceneOf = (name: string): Scene => {
  const vector = JSON.parse(
    readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
  ) as { scene: unknown };
  const read = kind.read(vector.scene);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const copies = sceneOf("lines-copies");
const ten = sceneOf("lines-ten-turns");

describe("a row laid in lines", () => {
  test("lays its lines one under another, a copy a line, the lines left out one mark between", () => {
    const l = layout(copies.line, PHONE_SHEET);
    expect(l.lines?.rows).toEqual([
      [0, 2],
      [3, 5],
      [21, 23],
      [24, 26],
    ]);
    const ys = [0, 3, 21, 24].map((i) => l.spots[i]?.at.y as number);
    expect(ys[0]).toBe(ABOVE + l.thing / 2);
    expect(ys[1]).toBeGreaterThan(ys[0] as number);
    // The mark of the lines left out takes less room than a line.
    expect((ys[2] as number) - (ys[1] as number)).toBeGreaterThan(
      (ys[1] as number) - (ys[0] as number),
    );
    expect((ys[2] as number) - (ys[1] as number)).toBeLessThan(
      2 * ((ys[1] as number) - (ys[0] as number)),
    );
    const mark = l.lines?.omitted;
    expect(mark).toMatchObject({ from: 6, to: 20 });
    expect(mark?.at.y).toBeGreaterThan(ys[1] as number);
    expect(mark?.at.y).toBeLessThan(ys[2] as number);
    // A line's places side by side, each line starting where the others do.
    expect(l.spots[3]?.at.x).toBe(l.spots[0]?.at.x);
    expect((l.spots[1]?.at.x as number) - (l.spots[0]?.at.x as number)).toBe(l.pitch);
    expect(isOmitted(l, 6)).toBe(true);
    expect(isOmitted(l, 5)).toBe(false);
    expect(l.box?.box.y).toBeGreaterThan(ys[3] as number);
    expect(l.height).toBe(l.box?.bottom);
  });

  test("numbers each line's last place alone, and none it leaves out", () => {
    const l = layout(copies.line, PHONE_SHEET);
    const numbered = l.spots.flatMap((spot, i) => (l.labelled[i] ? [spot.number] : []));
    expect(numbered).toEqual([3, 6, 24, 27]);
    const tens = layout(ten.line, PHONE_SHEET);
    expect(tens.spots.flatMap((spot, i) => (tens.labelled[i] ? [spot.number] : []))).toEqual([
      10, 20, 25,
    ]);
  });

  test("draws a hairline under each line, and a run of places as an outline on each line it passes", () => {
    const l = layout(ten.line, PAGE_WIDTH);
    expect(rowsOf(l, 8, 12)).toEqual([
      [8, 9],
      [10, 12],
    ]);
    expect(rowsOf(layout(ten.line, PAGE_WIDTH), 12, 8)).toEqual([
      [8, 9],
      [10, 12],
    ]);
    expect(track(l).match(/M /g)).toHaveLength(3);
    expect(between(l, 8, 12).match(/M /g)).toHaveLength(2);
    expect(loop(l, 8, 12, 10, 10, 6)?.match(/M /g)).toHaveLength(2);
    // A run within the places left out outlines nothing.
    expect(loop(layout(copies.line, PAGE_WIDTH), 8, 12, 10, 10, 6)).toBeUndefined();
  });

  test("frames the gap from a line's end in the half slot past it, as wide as the gaps between places", () => {
    for (const width of WIDTHS) {
      const l = layout(ten.line, width);
      const end = gapFrame(l, 9);
      const inner = gapFrame(l, 8);
      expect(end.along, `${width}`).toBeGreaterThanOrEqual(GAP_LEAST);
      expect(end.box.y).toBe(inner.box.y);
      expect(end.box.x).toBeGreaterThan(l.spots[9]?.at.x as number);
      expect(end.box.x + end.box.width, `${width}`).toBeLessThanOrEqual(width);
    }
  });

  test("gives each place shown a target 24 by 24, and none to a place left out", () => {
    for (const scene of [copies, ten]) {
      for (const width of WIDTHS) {
        const l = layout(scene.line, width);
        l.spots.forEach((spot, i) => {
          if (isOmitted(l, i)) return;
          const box = placeBox(l, i);
          expect(Math.min(box.width, box.height), `${width} ${i}`).toBeGreaterThanOrEqual(TARGET);
          expect(nearest(l, spot.at)).toBe(i);
        });
      }
    }
    const l = layout(copies.line, PHONE_SHEET);
    expect(nearest(l, l.lines?.omitted?.at ?? { x: 0, y: 0 })).toBeUndefined();
  });

  test("keeps its lines when a step hides its end, the line the end cuts kept to its places shown", () => {
    const l = firstPlaces(layout(copies.line, PHONE_SHEET), 25);
    expect(l.lines?.rows).toEqual([
      [0, 2],
      [3, 5],
      [21, 23],
      [24, 24],
    ]);
    expect(firstPlaces(l, 30)).toBe(l);
    // A view cut before the lines left out, or within them, lays no mark of them.
    expect(firstPlaces(layout(copies.line, PHONE_SHEET), 5).lines?.omitted).toBeNull();
    expect(firstPlaces(layout(copies.line, PHONE_SHEET), 12).lines?.omitted).toBeNull();
    expect(firstPlaces(layout(copies.line, PHONE_SHEET), 22).lines?.omitted).toMatchObject({
      from: 6,
      to: 20,
    });
    expect(firstPlaces(layout(sceneOf("patterns-key").line, PHONE_SHEET), 3).lines).toBeUndefined();
  });
});

describe("the parts of a row laid in lines", () => {
  test("are the kind's, each line's box round its things, at every width", () => {
    for (const scene of [copies, ten]) {
      for (const width of WIDTHS) {
        const l = layout(scene.line, width);
        const shown = picture(scene, kind.start(scene));
        const laid = stageParts(shown, l, "en");
        expect(laid.map((part) => part.id).sort()).toEqual(
          parts(scene)
            .map((part) => part.id)
            .sort(),
        );
        for (const part of laid) {
          expect(part.box.x, `${part.id} at ${width}`).toBeGreaterThanOrEqual(0);
          expect(part.box.x + part.box.width, `${part.id} at ${width}`).toBeLessThanOrEqual(width);
          expect(Math.max(part.box.width, part.box.height), part.id).toBeGreaterThanOrEqual(TARGET);
        }
      }
    }
    const l = layout(copies.line, PHONE_SHEET);
    const shown = picture(copies, kind.start(copies));
    const line = stageParts(shown, l, "ru").find((part) => part.id === "line-25-27");
    expect(line?.label).toBe("Строка мест с 25 по 27");
    expect(line?.box.y).toBeLessThan(l.spots[24]?.at.y as number);
    expect(line?.box.x).toBeLessThan(l.spots[24]?.at.x as number);
  });

  test("keep a line the step's hidden end cuts, by the whole line's places", () => {
    const shown = picture(copies, kind.start(copies), ["26"]);
    const l = firstPlaces(layout(copies.line, PHONE_SHEET), shown.line.places);
    const ids = stageParts(shown, l, "en").map((part) => part.id);
    expect(ids).toContain("line-25-27");
    expect(ids).not.toContain("26");
  });

  test("take a mark round a line, and none on a line left out or of another part", () => {
    const l = layout(copies.line, PHONE_SHEET);
    const shown = picture(copies, kind.start(copies));
    const marks = stageMarks(shown, l, [
      { id: "line-25-27", kind: "lesson" },
      { id: "line-10-12", kind: "lesson" },
      { id: "line-x", kind: "lesson" },
      { id: "10", kind: "lesson" },
    ]);
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject({ kind: "lesson", outline: expect.stringMatching(/^M /) });
  });
});

describe("what a row laid in lines shows", () => {
  test("lays no supposition and no count's number on a place left out", () => {
    const scene = sceneOf("lines-suppose");
    const l = layout(scene.line, PHONE_SHEET);
    const state = { posts: [], supposed: { part: ["red", "blue", "yellow"] } };
    const laid = supposedLaid(picture(scene, state), l);
    expect(laid.things.length).toBeGreaterThan(0);
    for (const thing of laid.things) {
      expect(thing.at.y).not.toBe(l.lines?.omitted?.at.y);
    }
    const shown = picture(ten, kind.start(ten));
    const counted = ruleLaid(shown, layout(ten.line, PHONE_SHEET), [], {
      places: [],
      box: [],
      counted: [1, 3, 5],
    });
    expect(counted.numbers.map((n) => n.text)).toEqual(["1", "2", "3"]);
    const omittedCount = ruleLaid(
      picture(copies, kind.start(copies)),
      layout(copies.line, PHONE_SHEET),
      [],
      {
        places: [],
        box: [],
        counted: [1, 10, 22],
      },
    );
    expect(omittedCount.numbers.map((n) => n.text)).toEqual(["1", "3"]);
  });

  test("lets the keys' cursor step over the places left out", () => {
    const l = layout(copies.line, PHONE_SHEET);
    expect(pastOmitted(l, 5, 6)).toBe(21);
    expect(pastOmitted(l, 21, 20)).toBe(5);
    expect(pastOmitted(l, 3, 4)).toBe(4);
    expect(pastOmitted(l, 26, 27)).toBe(27);
    expect(pastOmitted(layout(ten.line, PHONE_SHEET), 9, 10)).toBe(10);
    // A view that ends within the places left out keeps the cursor where it is.
    const cut = { ...l, spots: l.spots.slice(0, 12) };
    expect(pastOmitted(cut, 5, 6)).toBe(5);
  });
});
