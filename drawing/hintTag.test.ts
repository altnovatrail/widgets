// Where the tag «Hint» stands: by the outline of the part shown, clear of the words and the other
// parts where the panel has such a place, and told as not free where it has none.
import { describe, expect, test } from "vitest";
import type { Box } from "./frame.ts";
import { hintWord, outlineOf, type TagRoom, tagPlace } from "./hintTag.ts";

const box = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height });
const TAG = { width: 60, height: 18 };
const panel = box(0, 0, 300, 200);
const part = box(120, 80, 50, 40);
const room = (over: Partial<TagRoom> = {}): TagRoom => ({
  panel,
  named: [part],
  shown: [part],
  words: [],
  parts: [],
  ...over,
});
const meets = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test("the tag speaks the text language", () => {
  expect([hintWord("en"), hintWord("ru")]).toEqual(["Hint", "Подсказка"]);
});

describe("the outline round a part", () => {
  test("is the smallest mark that holds it, one round a run of parts too", () => {
    const run = box(110, 70, 200, 60);
    const own = box(114, 74, 62, 52);
    expect(outlineOf(part, [box(0, 0, 9, 9), run, own])).toEqual(own);
    expect(outlineOf(part, [run])).toEqual(run);
  });

  test("is the part with an outline's air where no mark holds it", () => {
    expect(outlineOf(part, [box(0, 0, 9, 9)])).toEqual(box(117, 77, 56, 46));
  });
});

describe("the tag", () => {
  test("sits in the middle of the outline's top, and nowhere where nothing is shown", () => {
    expect(tagPlace(TAG, room())).toEqual({ box: box(115, 60.5, 60, 18), free: true });
    expect(tagPlace(TAG, room({ shown: [] }))).toBeUndefined();
  });

  test("names a part in sight, and none the camera has left off the panel", () => {
    const off = box(-400, 100, 40, 40);
    expect(tagPlace(TAG, room({ named: [off], shown: [off] }))).toBeUndefined();
    expect(tagPlace(TAG, room({ named: [off, part], shown: [off, part] }))?.box).toEqual(
      box(115, 60.5, 60, 18),
    );
  });

  test("leaves a part smaller than itself in sight", () => {
    const small = [box(100, 1, 30, 30)];
    const place = tagPlace({ width: 70, height: 18 }, room({ named: small, shown: small }));
    expect(place).toEqual({ box: box(80, 32.5, 70, 18), free: true });
  });

  test("leaves the top to words written there for the foot", () => {
    const words = [box(100, 64, 90, 14)];
    const place = tagPlace(TAG, room({ words }));
    expect(place).toEqual({ box: box(115, 121.5, 60, 18), free: true });
  });

  test("stands astride the edge where words leave no room outside it", () => {
    const words = [box(0, 50, 300, 18), box(0, 130, 300, 18)];
    expect(tagPlace(TAG, room({ words }))).toEqual({ box: box(115, 71, 60, 18), free: true });
  });

  test("covers no other part while another place is clear, and a row that holds the part is none", () => {
    const above = box(100, 40, 90, 36);
    // No higher than the part, so that the outline stands out of it.
    const row = box(0, 80, 300, 40);
    const inside = box(130, 90, 10, 10);
    const shown = [box(117, 77, 56, 46)];
    const place = tagPlace(TAG, room({ shown, parts: [above, row, inside, part] }));
    expect(place?.free).toBe(true);
    expect(place?.box.y).toBe(124.5);
  });

  test("goes a little further off where every place by the outline is taken", () => {
    const words = [box(40, 50, 210, 100)];
    const place = tagPlace(TAG, room({ words }));
    expect(place?.free).toBe(true);
    expect(meets(place?.box as Box, words[0] as Box)).toBe(false);
  });

  test("stands half on a neighbour's edge rather than far off, as in a table", () => {
    const cells = [0, 1, 2, 3, 4, 5].flatMap((col) =>
      [0, 1, 2, 3, 4].map((row) => box(col * 50, row * 40, 50, 40)),
    );
    const cell = box(100, 80, 50, 40);
    const place = tagPlace(TAG, room({ named: [cell], shown: [cell], parts: cells }));
    expect(place).toEqual({ box: box(95, 71, 60, 18), free: true });
  });

  test("leaves the part in sight: where its top is at the panel's, for its foot", () => {
    const high = [box(120, 2, 60, 30)];
    const place = tagPlace(TAG, room({ named: high, shown: high }));
    expect(place).toEqual({ box: box(120, 33.5, 60, 18), free: true });
  });

  test("covers a neighbour rather than words where nothing is clear of both", () => {
    const words = [box(0, 0, 300, 90), box(0, 110, 300, 90)];
    const parts = [box(0, 90, 110, 20), box(180, 90, 120, 20)];
    const narrow = tagPlace({ width: 60, height: 16 }, room({ words, parts }));
    expect(narrow?.free).toBe(true);
    expect(words.some((each) => meets(narrow?.box as Box, each))).toBe(false);
  });

  test("is told as not free where words fill the panel, and covers the fewest of them", () => {
    const place = tagPlace(TAG, room({ words: [panel] }));
    expect(place?.free).toBe(false);
    expect(place?.box).toEqual(box(115, 60.5, 60, 18));
  });

  test("stays within the panel, and at its middle where the panel is the narrower", () => {
    const corner = tagPlace(
      TAG,
      room({ named: [box(0, 0, 20, 20)], shown: [box(0, 0, 20, 20)] }),
    )?.box;
    expect(corner).toEqual(box(1, 21.5, 60, 18));
    const small = [box(5, 50, 30, 30)];
    const thin = tagPlace(TAG, room({ panel: box(0, 0, 40, 200), named: small, shown: small }));
    expect(thin?.box.x).toBe(-10);
  });

  test("stays where it stood while that covers no words", () => {
    const was = box(115, 111, 60, 18);
    expect(tagPlace(TAG, room(), was)?.box).toEqual(was);
    expect(tagPlace(TAG, room({ words: [was] }), was)?.box.y).toBe(60.5);
  });
});
