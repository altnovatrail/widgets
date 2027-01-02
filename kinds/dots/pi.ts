// Lengths and areas of round lines in a scene of dots, exactly: a fraction, and a fraction of π
// beside it. π stays its sign, in the state, in a proof and on the picture alike, and is never a
// decimal.
import { add, type Fraction, fraction, fractionText } from "../../cores/arith.js";

export const PI = "π";

/** A number with its part of π, as 36 − 2π. */
export interface WithPi {
  readonly whole: Fraction;
  readonly pi: Fraction;
}

export const withPi = (whole: Fraction, pi: Fraction): WithPi => ({ whole, pi });

/** So many π as they are written: 6π, π, 3π/2. */
export function piText({ num, den }: Fraction): string {
  if (num === 0) return "0";
  const size = num < 0 ? -num : num;
  const sign = num < 0 ? "−" : "";
  return `${sign}${size === 1 ? "" : size}${PI}${den === 1 ? "" : `/${den}`}`;
}

/** A number with its part of π as it is written: 36 − 2π, and either of the two alone. */
export function withPiText({ whole, pi }: WithPi): string {
  if (pi.num === 0) return fractionText(whole);
  return whole.num === 0 ? piText(pi) : signed(fractionText(whole), pi);
}

/** So many π written after what stands before them, by their sign. */
export function signed(before: string, pi: Fraction): string {
  const less = pi.num < 0;
  const size = less ? fraction(-pi.num, pi.den) : pi;
  return `${before} ${less ? "−" : "+"} ${piText(size)}`;
}

export const sumOf = (terms: readonly Fraction[]): Fraction =>
  terms.reduce((all, one) => add(all, one), fraction(0));
