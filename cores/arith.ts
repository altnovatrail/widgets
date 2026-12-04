import type { SceneError } from "./kind.js";

// The exact arithmetic of a kind's model: fractions and whole numbers with no rounding, so that
// what a kind computes is the same at a module's build and on every device. Every whole number is
// a safe integer, as the canonical key takes it; an operation whose exact result is not one throws
// a RangeError, however large the numbers it passes through on the way, since a result that only
// rounding brought back within bounds would differ from the one a predicate computes.

declare const lowest: unique symbol;

/**
 * A fraction in lowest terms: its sign in the numerator, its denominator 1 or more. Only the core
 * makes one, by fraction or parseFraction, so every operation may take both for granted.
 */
export interface Fraction {
  readonly num: number;
  readonly den: number;
  readonly [lowest]: true;
}

/** A whole number with its remainder, the remainder from 0 to the divisor's size less one. */
export interface Division {
  readonly quotient: number;
  readonly remainder: number;
}

/**
 * The pattern of a fraction as JSON writes it in a scene and a state: the one form module-kit's
 * solver answers in, an integer or `p/q` in lowest terms with the sign before p, as "0", "-3" or
 * "7/2". A module's key may write a fraction in any form of its value, but a scene and a state
 * write it in this one alone, and "2/4" or "3/1" there is an error. The pattern cannot see lowest
 * terms or the bounds of a safe integer; parseFraction does.
 */
export const fractionPattern = "^(0|-?[1-9][0-9]{0,15}(/([2-9]|[1-9][0-9]{1,15}))?)$";

/** The part of a kind's schema for a fraction in a scene or a state. */
export const fractionSchema = {
  type: "string",
  pattern: fractionPattern,
  description:
    'A number, exact: an integer or a fraction in lowest terms with its sign before the numerator, as "0", "-3" or "7/2".',
} as const;

const NOTATION = /^(-?[1-9][0-9]{0,15})(?:\/([1-9][0-9]{0,15}))?$/;

/** The fraction num/den in lowest terms; a denominator of 0 or a part not a safe integer throws. */
export function fraction(num: number, den = 1): Fraction {
  safe(num);
  safe(den);
  if (den === 0) {
    throw new RangeError("a fraction with the denominator 0");
  }
  const divisor = gcd(num, den);
  const sign = den < 0 ? -1 : 1;
  return made((sign * num) / divisor, (sign * den) / divisor);
}

/** a + b. */
export function add(a: Fraction, b: Fraction): Fraction {
  // Over the least common denominator, then reduced by what the numerator still shares with it.
  const shared = gcd(a.den, b.den);
  const left = product(a.num, b.den / shared);
  const right = product(b.num, a.den / shared);
  const den = product(a.den, b.den / shared);
  const num = left === undefined || right === undefined ? undefined : left + right;
  if (den === undefined || num === undefined || !Number.isSafeInteger(num)) {
    return exact(
      BigInt(a.num) * BigInt(b.den) + BigInt(b.num) * BigInt(a.den),
      BigInt(a.den) * BigInt(b.den),
    );
  }
  const divisor = gcd(num, shared);
  return made(num / divisor, den / divisor);
}

/** a − b. */
export function subtract(a: Fraction, b: Fraction): Fraction {
  return add(a, made(-b.num, b.den));
}

/** a · b. */
export function multiply(a: Fraction, b: Fraction): Fraction {
  return times(a, b, "·", b);
}

/** a ÷ b; b of 0 throws. */
export function divide(a: Fraction, b: Fraction): Fraction {
  if (b.num === 0) {
    throw new RangeError("a division by 0");
  }
  const reciprocal = b.num < 0 ? made(-b.den, -b.num) : made(b.den, b.num);
  return times(a, reciprocal, "÷", b);
}

// The operation and its right operand as asked only name them in the error, written only if thrown,
// since the product runs on every edge of a state graph.
function times(a: Fraction, b: Fraction, sign: "·" | "÷", asked: Fraction): Fraction {
  // Each numerator reduced by the other's denominator first, so the product is in lowest terms
  // and no part of it is larger than the result's own.
  const first = gcd(a.num, b.den);
  const second = gcd(b.num, a.den);
  const num = product(a.num / first, b.num / second);
  const den = product(a.den / second, b.den / first);
  if (num === undefined || den === undefined) {
    throw new RangeError(
      `not a safe integer in the result of ${fractionText(a)} ${sign} ${fractionText(asked)}`,
    );
  }
  return made(num, den);
}

/** −1, 0 or 1 as a is less than, equal to or greater than b. */
export function compare(a: Fraction, b: Fraction): -1 | 0 | 1 {
  const left = product(a.num, b.den);
  const right = product(b.num, a.den);
  if (left !== undefined && right !== undefined) {
    return left < right ? -1 : left > right ? 1 : 0;
  }
  const difference = BigInt(a.num) * BigInt(b.den) - BigInt(b.num) * BigInt(a.den);
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

/**
 * The whole quotient of a by b and its remainder, from 0 to |b| − 1 whatever the signs: a place on
 * a ring of b, counted on from any whole number. b of 0 throws.
 */
export function divideWithRemainder(a: number, b: number): Division {
  safe(a);
  safe(b);
  if (b === 0) {
    throw new RangeError("a division by 0");
  }
  // % keeps a's sign; a less its remainder is a multiple of b no larger than a, so it divides exactly.
  const remainder = a % b;
  const quotient = (a - remainder) / b;
  if (remainder >= 0) {
    return { quotient: quotient + 0, remainder: remainder + 0 };
  }
  return b > 0
    ? { quotient: quotient - 1, remainder: remainder + b }
    : { quotient: quotient + 1, remainder: remainder - b };
}

/** The greatest common divisor of a and b, never negative; of 0 and 0, 0. */
export function gcd(a: number, b: number): number {
  safe(a);
  safe(b);
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const rest = x % y;
    x = y;
    y = rest;
  }
  return x;
}

/** The least common multiple of a and b, never negative; 0 where either is 0. */
export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) {
    safe(a);
    safe(b);
    return 0;
  }
  const multiple = product(Math.abs(a) / gcd(a, b), Math.abs(b));
  if (multiple === undefined) {
    throw new RangeError(`not a safe integer: the least common multiple of ${a} and ${b}`);
  }
  return multiple;
}

/** A fraction in the notation of fractionPattern, for a scene or a state. */
export function fractionText(value: Fraction): string {
  return value.den === 1 ? String(value.num) : `${value.num}/${value.den}`;
}

/**
 * The fraction a text writes in the notation of fractionPattern, or undefined where it writes
 * none: a fraction not in lowest terms, with the denominator 1, or a part past a safe integer, the
 * pattern's matches among them. One value has one text, so a state that holds it keys as one.
 */
export function parseFraction(value: string): Fraction | undefined {
  if (value === "0") {
    return made(0, 1);
  }
  const match = NOTATION.exec(value);
  if (match === null) {
    return undefined;
  }
  const num = Number(match[1]);
  const den = match[2] === undefined ? 1 : Number(match[2]);
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) {
    return undefined;
  }
  if (match[2] !== undefined && (den === 1 || gcd(num, den) !== 1)) {
    return undefined;
  }
  return made(num, den);
}

/** A fraction of a scene by fractionSchema, read as the other readers of a scene's JSON are. */
export function readFraction(
  value: unknown,
  path: string,
  errors: SceneError[],
): Fraction | undefined {
  const read = typeof value === "string" ? parseFraction(value) : undefined;
  if (read === undefined) {
    errors.push({
      path,
      message: 'a number as "0", "-3" or "7/2": an integer, or a fraction in lowest terms',
    });
  }
  return read;
}

function safe(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`not a safe integer: ${String(value)}`);
  }
}

// The product of two safe integers, or undefined where it is not one. Past 2^53 the floating-point
// product rounds to 2^53 or more, never back below it, so the check of the result is exact.
function product(a: number, b: number): number | undefined {
  const result = a * b;
  return Number.isSafeInteger(result) ? result : undefined;
}

// The same fraction, reduced in bigint where its parts on the way are past a safe integer.
function exact(num: bigint, den: bigint): Fraction {
  let x = num < 0n ? -num : num;
  let y = den;
  while (y !== 0n) {
    const rest = x % y;
    x = y;
    y = rest;
  }
  const reducedNum = num / x;
  const reducedDen = den / x;
  const top = BigInt(Number.MAX_SAFE_INTEGER);
  if (reducedNum > top || reducedNum < -top || reducedDen > top) {
    throw new RangeError(`not a safe integer in a fraction: ${reducedNum}/${reducedDen}`);
  }
  return made(Number(reducedNum), Number(reducedDen));
}

// -0, which a product or a quotient of 0 by a negative number gives, is 0: JSON writes the two
// alike, and Object.is would part them.
function made(num: number, den: number): Fraction {
  return { num: num + 0, den } as Fraction;
}
