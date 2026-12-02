import { describe, expect, test } from "vitest";
import { canonicalKey } from "./key.ts";
import type { Json } from "./kind.ts";

describe("canonicalKey", () => {
  test("ignores the order of an object's members", () => {
    expect(canonicalKey({ b: 1, a: [2, { d: null, c: true }] })).toBe(
      canonicalKey({ a: [2, { c: true, d: null }], b: 1 }),
    );
    expect(canonicalKey({ b: 1, a: "x" })).toBe('{"a":"x","b":1}');
  });

  test("keeps the order of an array", () => {
    expect(canonicalKey([1, 2])).not.toBe(canonicalKey([2, 1]));
    expect(canonicalKey([[], {}, ""])).toBe('[[],{},""]');
  });

  test("sorts members by code units, not by a locale", () => {
    expect(canonicalKey({ b: 0, B: 0, ä: 0, a: 0 })).toBe('{"B":0,"a":0,"b":0,"ä":0}');
  });

  test("escapes strings as JSON does", () => {
    expect(canonicalKey({ 'a"b': 'c"\n' })).toBe('{"a\\"b":"c\\"\\n"}');
    for (const text of ["", "a\\b", "\u001f", "~", "\u007f", "é", "\ud800", "plain_A1"]) {
      expect(canonicalKey(text)).toBe(JSON.stringify(text));
      expect(canonicalKey({ [text]: true })).toBe(`{${JSON.stringify(text)}:true}`);
    }
  });

  test("gives one key for members in order and out of it", () => {
    const names = ["A1", "A10", "A2", "B1"];
    const inOrder = Object.fromEntries(names.map((name) => [name, 1]));
    const reversed = Object.fromEntries([...names].reverse().map((name) => [name, 1]));
    expect(canonicalKey(inOrder)).toBe('{"A1":1,"A10":1,"A2":1,"B1":1}');
    expect(canonicalKey(reversed)).toBe(canonicalKey(inOrder));
    expect(canonicalKey(false)).toBe("false");
    expect(canonicalKey(null)).toBe("null");
  });

  test("takes -0 for 0", () => {
    expect(canonicalKey(-0)).toBe(canonicalKey(0));
  });

  test.each([0.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])(
    "refuses %s, which is no safe integer",
    (value) => {
      expect(() => canonicalKey([value])).toThrow(RangeError);
    },
  );

  test("refuses an array with a hole, which would key as a shorter one", () => {
    expect(() => canonicalKey(new Array(1) as Json)).toThrow(RangeError);
    const holed: number[] = [1, 2];
    delete holed[0];
    expect(() => canonicalKey(holed)).toThrow(RangeError);
  });

  test("refuses an object that is no plain one, and takes one with no prototype", () => {
    for (const value of [new Map([[1, 2]]), new Set([1]), new Date(0), new (class {})()]) {
      expect(() => canonicalKey(value as unknown as Json)).toThrow(RangeError);
    }
    const bare = Object.assign(Object.create(null) as Record<string, Json>, { a: 1 });
    expect(canonicalKey(bare)).toBe('{"a":1}');
  });

  test("refuses what is no JSON value", () => {
    expect(() => canonicalKey({ a: undefined } as unknown as Json)).toThrow(RangeError);
    expect(() => canonicalKey((() => 1) as unknown as Json)).toThrow(RangeError);
  });
});
