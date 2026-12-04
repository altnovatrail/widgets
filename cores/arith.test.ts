import { describe, expect, test } from "vitest";
import {
  add,
  compare,
  divide,
  divideWithRemainder,
  type Fraction,
  fraction,
  fractionPattern,
  fractionSchema,
  fractionText,
  gcd,
  lcm,
  multiply,
  parseFraction,
  readFraction,
  subtract,
} from "./arith.ts";
import { canonicalKey } from "./key.ts";
import type { SceneError } from "./kind.ts";

const MAX = Number.MAX_SAFE_INTEGER;
const f = (value: string): Fraction => {
  const read = parseFraction(value);
  if (read === undefined) throw new Error(`no fraction: ${value}`);
  return read;
};
const t = fractionText;

describe("fraction", () => {
  test("is in lowest terms, its sign in the numerator", () => {
    expect(fraction(6, 4)).toEqual({ num: 3, den: 2 });
    expect(fraction(6, -4)).toEqual({ num: -3, den: 2 });
    expect(fraction(-6, -4)).toEqual({ num: 3, den: 2 });
    expect(fraction(5)).toEqual({ num: 5, den: 1 });
  });

  test("makes 0 one value, whatever its denominator and sign", () => {
    for (const value of [fraction(0, 7), fraction(0, -7), fraction(-0, 1)]) {
      expect(value).toEqual({ num: 0, den: 1 });
      expect(Object.is(value.num, 0)).toBe(true);
    }
  });

  test("throws on the denominator 0 and on a part that is no safe integer", () => {
    expect(() => fraction(1, 0)).toThrow(RangeError);
    expect(() => fraction(MAX + 1, 1)).toThrow(RangeError);
    expect(() => fraction(1, 0.5)).toThrow(RangeError);
    expect(() => fraction(Number.NaN)).toThrow(RangeError);
  });
});

describe("the four operations", () => {
  test("add and subtract over the least common denominator, in lowest terms", () => {
    expect(t(add(f("1/6"), f("1/4")))).toBe("5/12");
    expect(t(add(f("1/2"), f("1/2")))).toBe("1");
    expect(t(add(f("1/2"), f("-1/2")))).toBe("0");
    expect(t(add(f("3/10"), f("1/5")))).toBe("1/2");
    expect(t(subtract(f("1/3"), f("1/2")))).toBe("-1/6");
    expect(t(subtract(f("-7"), f("-7")))).toBe("0");
  });

  test("multiply and divide, the result in lowest terms", () => {
    expect(t(multiply(f("2/3"), f("9/4")))).toBe("3/2");
    expect(t(multiply(f("-2/3"), f("3/2")))).toBe("-1");
    expect(t(multiply(f("0"), f("-5/3")))).toBe("0");
    expect(Object.is(multiply(f("0"), f("-5/3")).num, 0)).toBe(true);
    expect(t(divide(f("3/4"), f("-3/8")))).toBe("-2");
    expect(t(divide(f("-1/2"), f("-1/4")))).toBe("2");
    expect(t(divide(f("0"), f("-1/4")))).toBe("0");
  });

  test("divide by 0 throws", () => {
    expect(() => divide(f("1"), f("0"))).toThrow(RangeError);
  });

  test("give the exact result where the parts on the way pass a safe integer", () => {
    // MAX · 3 on the way, the result MAX/6.
    expect(t(add(fraction(MAX, 2), fraction(-MAX, 3)))).toBe(`${MAX}/6`);
    // Numerators each safe whose sum is not, the result reduced back to MAX.
    expect(t(add(fraction(MAX, 2), fraction(MAX, 2)))).toBe(String(MAX));
    expect(t(subtract(fraction(-MAX, 2), fraction(MAX, 2)))).toBe(String(-MAX));
    // 1/p + 1/q over coprime p and q near 2^30: the denominator passes 2^53 and stays there.
    const big = 2 ** 30;
    expect(() => add(fraction(1, big + 1), fraction(1, big - 1))).toThrow(RangeError);
    expect(() => add(fraction(MAX), fraction(1))).toThrow(RangeError);
  });

  test("throw where the result itself is past a safe integer", () => {
    expect(() => multiply(fraction(MAX), fraction(2))).toThrow(RangeError);
    expect(() => multiply(fraction(1, MAX), fraction(1, 3))).toThrow(RangeError);
    expect(() => divide(fraction(MAX), fraction(1, 2))).toThrow(`${MAX} ÷ 1/2`);
    expect(() => multiply(fraction(MAX), fraction(2))).toThrow(`${MAX} · 2`);
    expect(() => add(fraction(1, MAX), fraction(1, MAX - 1))).toThrow(RangeError);
  });

  test("multiply a part reduced first, so no product on the way passes the result's", () => {
    expect(t(multiply(fraction(MAX, 2), fraction(2, MAX)))).toBe("1");
  });
});

describe("compare", () => {
  test("orders fractions by value", () => {
    expect(compare(f("1/3"), f("1/2"))).toBe(-1);
    expect(compare(f("-1/2"), f("-1/3"))).toBe(-1);
    expect(compare(f("2/3"), f("2/3"))).toBe(0);
    expect(compare(f("7"), f("13/2"))).toBe(1);
  });

  test("is exact where the cross products pass a safe integer", () => {
    expect(compare(fraction(MAX - 1, MAX), fraction(MAX - 2, MAX - 1))).toBe(1);
    expect(compare(fraction(MAX - 2, MAX - 1), fraction(MAX - 1, MAX))).toBe(-1);
    expect(compare(fraction(MAX, 2), fraction(MAX, 2))).toBe(0);
    expect(compare(fraction(MAX, 3), fraction(MAX, 3))).toBe(0);
  });
});

describe("divideWithRemainder", () => {
  test("gives a remainder from 0 to the divisor's size less one, whatever the signs", () => {
    expect(divideWithRemainder(17, 5)).toEqual({ quotient: 3, remainder: 2 });
    expect(divideWithRemainder(-17, 5)).toEqual({ quotient: -4, remainder: 3 });
    expect(divideWithRemainder(17, -5)).toEqual({ quotient: -3, remainder: 2 });
    expect(divideWithRemainder(-17, -5)).toEqual({ quotient: 4, remainder: 3 });
    expect(divideWithRemainder(-15, 5)).toEqual({ quotient: -3, remainder: 0 });
  });

  test("gives 0, never -0", () => {
    for (const [a, b] of [
      [0, -3],
      [-6, 3],
      [2, -5],
    ] as const) {
      const { quotient, remainder } = divideWithRemainder(a, b);
      expect(Object.is(quotient + 0, quotient) && Object.is(remainder + 0, remainder)).toBe(true);
    }
  });

  test("is exact at the ends of the safe integers", () => {
    expect(divideWithRemainder(-MAX, 2)).toEqual({ quotient: -(MAX + 1) / 2, remainder: 1 });
    expect(divideWithRemainder(MAX, 10)).toEqual({ quotient: 900719925474099, remainder: 1 });
  });

  test("throws on 0 and on a number that is no safe integer", () => {
    expect(() => divideWithRemainder(1, 0)).toThrow(RangeError);
    expect(() => divideWithRemainder(1.5, 2)).toThrow(RangeError);
    expect(() => divideWithRemainder(2, MAX + 1)).toThrow(RangeError);
  });
});

describe("gcd and lcm", () => {
  test("are never negative", () => {
    expect(gcd(12, -18)).toBe(6);
    expect(gcd(-7, 0)).toBe(7);
    expect(gcd(0, 0)).toBe(0);
    expect(lcm(-4, 6)).toBe(12);
    expect(lcm(0, 5)).toBe(0);
    expect(lcm(5, 0)).toBe(0);
  });

  test("throw on a number that is no safe integer, and lcm on a result that is none", () => {
    expect(() => gcd(0.5, 2)).toThrow(RangeError);
    expect(() => gcd(2, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => lcm(0, 0.5)).toThrow(RangeError);
    expect(() => lcm(0.5, 0)).toThrow(RangeError);
    expect(() => lcm(MAX, MAX - 1)).toThrow(RangeError);
    expect(lcm(MAX, MAX)).toBe(MAX);
  });
});

describe("the notation of a fraction", () => {
  const pattern = new RegExp(fractionPattern, "u");

  test("writes an integer bare and a fraction as p/q", () => {
    expect(fractionText(fraction(-7, 2))).toBe("-7/2");
    expect(fractionText(fraction(14, 2))).toBe("7");
    expect(fractionText(fraction(0, 3))).toBe("0");
    expect(fractionText(fraction(-MAX, MAX - 1))).toBe(`-${MAX}/${MAX - 1}`);
  });

  test("reads back every text it writes, and one value keys as one", () => {
    for (const value of [fraction(0), fraction(-3), fraction(7, 2), fraction(-MAX, 2)]) {
      const written = fractionText(value);
      expect(written).toMatch(pattern);
      expect(parseFraction(written)).toEqual(value);
    }
    expect(canonicalKey(fractionText(fraction(2, 4)))).toBe(canonicalKey(fractionText(f("1/2"))));
  });

  // A text, whether the pattern takes it, and whether parseFraction does: it refuses some that
  // the pattern takes, never the reverse.
  const samples: readonly (readonly [string, boolean, boolean])[] = [
    ["0", true, true],
    ["7", true, true],
    ["-3", true, true],
    ["7/2", true, true],
    ["-7/2", true, true],
    ["1/10", true, true],
    [String(MAX), true, true],
    [`-1/${MAX}`, true, true],
    ["2/4", true, false],
    ["9007199254740992", true, false],
    [`1/${MAX + 1}`, true, false],
    ["-0", false, false],
    ["0/5", false, false],
    ["3/1", false, false],
    ["+3", false, false],
    ["07", false, false],
    ["3/-4", false, false],
    ["3 / 4", false, false],
    ["1.5", false, false],
    ["3/0", false, false],
    ["12345678901234567", false, false],
    ["", false, false],
  ];

  test.each(samples)("%s: the pattern %s, the reading %s", (value, matches, reads) => {
    expect(pattern.test(value)).toBe(matches);
    expect(parseFraction(value) !== undefined).toBe(reads);
  });

  test("its part of a schema is a string by the pattern, with a description", () => {
    expect(fractionSchema).toMatchObject({ type: "string", pattern: fractionPattern });
    expect(fractionSchema.description.length).toBeGreaterThan(0);
  });
});

describe("readFraction", () => {
  test("reads a fraction of a scene, or names where it is wrong", () => {
    const errors: SceneError[] = [];
    expect(readFraction("-7/2", "/start", errors)).toEqual({ num: -7, den: 2 });
    expect(errors).toEqual([]);
    expect(readFraction("2/4", "/start", errors)).toBeUndefined();
    expect(readFraction(0.5, "/end", errors)).toBeUndefined();
    expect(errors.map((error) => error.path)).toEqual(["/start", "/end"]);
  });
});
