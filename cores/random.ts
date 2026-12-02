import type { At } from "./kind.js";

// The module format's one generator and its places of randomness, so that a kind draws the same
// numbers as module-kit and every other code of the platform: PCG of 128 bits with the output
// DXSM, the generator PCG of Go's math/rand/v2, and its functions, each Go's method of that
// package. Every value of 64 bits is a bigint, since a number holds 53 bits; the operator ** is
// refused in the layer, so powers of two are shifts.

/** The two words of 64 bits a stream starts from, its state read as high · 2^64 + low. */
export interface Words {
  readonly high: bigint;
  readonly low: bigint;
}

/** A stream of numbers. Each function draws as many integers of the stream as Go's does. */
export interface Stream {
  /** The next integer of the stream, from 0 to 2^64 − 1. */
  integer(): bigint;
  /** An integer from 0 to bound − 1, for a bound from 1 to 2^64 − 1. */
  below(bound: bigint): bigint;
  /** An integer from `from` to `to`, both signed of 64 bits, at most 2^63 − 1 of them. */
  between(from: bigint, to: bigint): bigint;
  /** A number from 0 up to 1, never 1: a multiple of 2^-53, exact as a number. */
  fraction(): number;
  /** An order of the integers from 0 to count − 1, for a count from 0 to 2^31 − 1. */
  permutation(count: number): number[];
}

const U64 = (1n << 64n) - 1n;
const I64_MIN = -(1n << 63n);
const I64_MAX = (1n << 63n) - 1n;
const MULTIPLIER = 0x2360ed051fc65da44385df649fccf645n;
const INCREMENT = 0x5851f42d4c957f2d14057b7ef767814fn;
const DXSM = 0xda942042e4dd58b5n;
const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const FRACTION_BITS = (1n << 53n) - 1n;
const FRACTION_SCALE = 9007199254740992; // 2^53
const PERMUTATION_MAX = 2147483647; // 2^31 − 1

/** A seed as a text writes it: decimal digits, no leading zero, up to 2^64 − 1. */
const SEED = /^(0|[1-9][0-9]{0,19})$/;

/**
 * The words of the place of randomness of a seed and its names: the high word FNV-1a of 64 bits of
 * the UTF-8 bytes of the seed's digits and then `|` and each name, the low word the seed. Throws a
 * RangeError on a seed that is no u64 in decimal digits, on no names, and on a name that is empty,
 * holds `|` or is not well-formed Unicode.
 */
export function placeWords(seed: string, names: readonly string[]): Words {
  const low = readSeed(seed);
  if (names.length === 0) throw new RangeError("a place of randomness has at least one name");
  let hash = FNV_OFFSET;
  const add = (text: string): void => {
    for (const byte of utf8(text)) hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * FNV_PRIME);
  };
  add(seed);
  for (const name of names) {
    stringOnly(name, "a name of a place");
    if (name === "" || name.includes("|")) {
      throw new RangeError(
        `a name of a place is not empty and holds no |: ${JSON.stringify(name)}`,
      );
    }
    add(`|${name}`);
  }
  return { high: hash, low };
}

/** The stream of the place of randomness of a seed and its names. */
export function place(seed: string, names: readonly string[]): Stream {
  return streamFrom(placeWords(seed, names));
}

/**
 * The stream a kind draws from at a move: the place of the widget's seed under the kind's names —
 * its own name first, then what the draw is for — and, last, the version the move is played at, so
 * that a widget resumed at a version and a repeat from the scene draw the same numbers.
 */
export function placeAt(at: At, names: readonly string[]): Stream {
  if (names.length === 0) {
    throw new RangeError("a kind's place is named by the kind before its version");
  }
  if (!Number.isSafeInteger(at.version) || at.version < 0) {
    throw new RangeError(`a version is a whole number: ${String(at.version)}`);
  }
  return place(at.seed, [...names, String(at.version)]);
}

/** The generator started from two words, which it takes as its state as they are. */
export function streamFrom(words: Words): Stream {
  let state = (readWord(words.high, "high") << 64n) | readWord(words.low, "low");

  const integer = (): bigint => {
    state = BigInt.asUintN(128, state * MULTIPLIER + INCREMENT);
    let high = state >> 64n;
    const low = state & U64;
    high ^= high >> 32n;
    high = BigInt.asUintN(64, high * DXSM);
    high ^= high >> 48n;
    return BigInt.asUintN(64, high * (low | 1n));
  };

  const below = (bound: bigint): bigint => {
    bigintOnly(bound, "a bound");
    if (bound < 1n || bound > U64) throw new RangeError(`a bound is from 1 to 2^64 − 1: ${bound}`);
    if ((bound & (bound - 1n)) === 0n) return integer() & (bound - 1n);
    let product = integer() * bound;
    if ((product & U64) < bound) {
      const threshold = ((1n << 64n) - bound) % bound;
      while ((product & U64) < threshold) product = integer() * bound;
    }
    return product >> 64n;
  };

  return {
    integer,
    below,
    between(from, to) {
      bigintOnly(from, "the least integer");
      bigintOnly(to, "the greatest integer");
      if (from < I64_MIN || to > I64_MAX || from > to || to - from + 1n > I64_MAX) {
        throw new RangeError(`no integers of 64 bits between ${from} and ${to} that it can draw`);
      }
      return from + below(to - from + 1n);
    },
    fraction() {
      return Number(integer() & FRACTION_BITS) / FRACTION_SCALE;
    },
    permutation(count) {
      if (!Number.isInteger(count) || count < 0 || count > PERMUTATION_MAX) {
        throw new RangeError(`a count is from 0 to 2^31 − 1: ${String(count)}`);
      }
      const order = Array.from({ length: count }, (_, index) => index);
      for (let i = count - 1; i > 0; i--) {
        const j = Number(below(BigInt(i + 1)));
        const item = order[i] as number;
        order[i] = order[j] as number;
        order[j] = item;
      }
      return order;
    },
  };
}

function readSeed(seed: string): bigint {
  stringOnly(seed, "a seed");
  const value = SEED.test(seed) ? BigInt(seed) : -1n;
  if (value < 0n || value > U64) {
    throw new RangeError(`a seed is a u64 in decimal digits: ${JSON.stringify(seed)}`);
  }
  return value;
}

// A number mixed with a bigint would throw a TypeError of the engine's own wording, from JavaScript
// that has no types to stop it.
function bigintOnly(value: unknown, name: string): void {
  if (typeof value !== "bigint") throw new TypeError(`${name} is a bigint: ${String(value)}`);
}

// A seed read from YAML or JSON as a number would pass the pattern as its digits and then throw in
// the engine's own wording.
function stringOnly(value: unknown, name: string): void {
  if (typeof value !== "string") throw new TypeError(`${name} is a string: ${String(value)}`);
}

function readWord(word: bigint, name: string): bigint {
  bigintOnly(word, `the ${name} word`);
  if (word < 0n || word > U64) throw new RangeError(`the ${name} word is no u64: ${word}`);
  return word;
}

// The layer's library has no TextEncoder, which the DOM and Node give.
function utf8(text: string): number[] {
  const bytes: number[] = [];
  for (const char of text) {
    const point = char.codePointAt(0) as number;
    if (point >= 0xd800 && point <= 0xdfff) {
      throw new RangeError(`a name of a place is not well-formed Unicode: ${JSON.stringify(text)}`);
    }
    if (point < 0x80) {
      bytes.push(point);
    } else if (point < 0x800) {
      bytes.push(0xc0 | (point >> 6), 0x80 | (point & 0x3f));
    } else if (point < 0x10000) {
      bytes.push(0xe0 | (point >> 12), 0x80 | ((point >> 6) & 0x3f), 0x80 | (point & 0x3f));
    } else {
      bytes.push(
        0xf0 | (point >> 18),
        0x80 | ((point >> 12) & 0x3f),
        0x80 | ((point >> 6) & 0x3f),
        0x80 | (point & 0x3f),
      );
    }
  }
  return bytes;
}
