// The room the scene's own words take on the stage of line: a text's width reckoned from its
// characters, the size a name is written at within its room, and the cell of the option "It cannot
// be told" on one line or two, as the lesson of ordering's brief lays it.
import { describe, expect, test } from "vitest";
import { LEAST_NAME, NAME, nameSize, UNTOLD, untoldCell, wordsWidth } from "./words.ts";

describe("the width of words", () => {
  test("reckons each character by its share of an em, at a size", () => {
    expect(wordsWidth("", NAME)).toBe(0);
    expect(wordsWidth("il", 10)).toBeCloseTo(5.6, 9);
    expect(wordsWidth("rt", 10)).toBeCloseTo(7, 9);
    expect(wordsWidth("mЖ", 10)).toBeCloseTo(17, 9);
    expect(wordsWidth("Ab", 10)).toBeCloseTo(12.3, 9);
    expect(wordsWidth("7\u00a0a\u202fb", 10)).toBe(wordsWidth("7 a b", 10));
    expect(wordsWidth("Kangaroo", 24)).toBeCloseTo(2 * wordsWidth("Kangaroo", 12), 9);
  });

  test("gives the brief's cell of about 104 px to the words of the option on a phone", () => {
    const cell = untoldCell("It cannot be told");
    expect(cell.lines).toEqual(["It cannot be told"]);
    expect(cell.width).toBe(Math.ceil(wordsWidth("It cannot be told", UNTOLD.size) + 16));
    expect(cell.width).toBeGreaterThanOrEqual(100);
    expect(cell.width).toBeLessThanOrEqual(108);
  });
});

describe("a name", () => {
  test("is written at 12 px where it fits its room, a name of eight letters in a phone's slot", () => {
    expect(nameSize("Nia", 55)).toBe(NAME);
    expect(nameSize("Kangaroo", 55)).toBe(NAME);
  });

  test("shrinks as far as it needs to fit, down to the least", () => {
    const size = nameSize("Hedgehog", 50);
    expect(size).toBeLessThan(NAME);
    expect(size).toBeGreaterThanOrEqual(LEAST_NAME);
    expect(wordsWidth("Hedgehog", size)).toBeLessThanOrEqual(50);
    expect(nameSize("Bartholomew-Alexander", 30)).toBe(LEAST_NAME);
  });

  test("is written at a size of its panel's where it fits, as a table's name on an iPad", () => {
    expect(nameSize("Nia", 55, 15)).toBe(15);
    const size = nameSize("Kangaroo", 55, 15);
    expect(size).toBeLessThan(15);
    expect(wordsWidth("Kangaroo", size)).toBeLessThanOrEqual(55);
    expect(nameSize("Bartholomew-Alexander", 30, 15)).toBe(LEAST_NAME);
  });
});

describe("the option's cell", () => {
  test("goes on two lines past its widest, split where the longer line is shortest", () => {
    const cell = untoldCell("We cannot tell who it is");
    expect(cell.width).toBe(UNTOLD.most);
    expect(cell.lines).toEqual(["We cannot", "tell who it is"]);
    for (const line of cell.lines) {
      expect(wordsWidth(line, UNTOLD.size)).toBeLessThanOrEqual(UNTOLD.most - 2 * UNTOLD.pad);
    }
    const russian = untoldCell("Нельзя узнать по условию");
    expect(russian.lines).toHaveLength(2);
  });

  test("grows with a panel's larger type, and with it the width past which the words take two lines", () => {
    const one = untoldCell("It cannot be told", 15);
    expect(one.lines).toEqual(["It cannot be told"]);
    expect(one.width).toBe(Math.ceil(wordsWidth("It cannot be told", 15) + 2 * UNTOLD.pad));
    const two = untoldCell("We cannot tell who it is", 15);
    expect(two).toEqual({ lines: ["We cannot", "tell who it is"], width: UNTOLD.most * 1.25 });
  });

  test("keeps words with no space on one line in its widest cell", () => {
    expect(untoldCell("Unknowable-by-every-clue-given")).toEqual({
      lines: ["Unknowable-by-every-clue-given"],
      width: UNTOLD.most,
    });
  });
});
