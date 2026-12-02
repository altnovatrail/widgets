// The generator against the module format's vectors of spec, copied by just random-vectors from
// the format's file of spec's release into format/: each vector by its schema, the words its seed
// and names derive, and every value of every function it calls, in order.
import { Buffer } from "node:buffer";
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { place, placeAt, placeWords, type Stream, streamFrom, type Words } from "./random.ts";

type Draw =
  | { readonly integer: { readonly value: string } }
  | { readonly below: { readonly bound: string; readonly value: string } }
  | { readonly between: { readonly from: string; readonly to: string; readonly value: string } }
  | { readonly fraction: { readonly value: number } }
  | { readonly permutation: { readonly count: number; readonly value: readonly number[] } };

interface Vector {
  readonly seed?: string;
  readonly names?: readonly string[];
  readonly state: { readonly high: string; readonly low: string };
  readonly draws: readonly Draw[];
}

const format = new URL("../format/", import.meta.url);
const schema = JSON.parse(
  readFileSync(new URL("schemas/random-vector.schema.json", format), "utf8"),
) as object;
const valid = new Ajv2020({ strict: true, strictTypes: false, allErrors: true }).compile(schema);
const folder = new URL("vectors/random/", format);
const files = readdirSync(folder)
  .filter((file) => file.endsWith(".yaml"))
  .sort();

/** What a draw gives, as the vector writes it. */
function drawn(stream: Stream, draw: Draw): unknown {
  if ("integer" in draw) return String(stream.integer());
  if ("below" in draw) return String(stream.below(BigInt(draw.below.bound)));
  if ("between" in draw) {
    return String(stream.between(BigInt(draw.between.from), BigInt(draw.between.to)));
  }
  if ("fraction" in draw) return stream.fraction();
  return stream.permutation(draw.permutation.count);
}

test("spec's vectors of the generator are there", () => {
  expect(files.length).toBeGreaterThan(0);
});

describe.each(files)("the vector %s", (file) => {
  const vector = parse(readFileSync(new URL(file, folder), "utf8")) as Vector;

  test("is valid by its schema", () => {
    expect(valid(vector), JSON.stringify(valid.errors)).toBe(true);
  });

  test("its seed and names derive its words", () => {
    if (vector.seed === undefined || vector.names === undefined) return;
    const words = placeWords(vector.seed, vector.names);
    expect({ high: String(words.high), low: String(words.low) }).toEqual(vector.state);
  });

  test("each function gives its value", () => {
    const stream = streamFrom({ high: BigInt(vector.state.high), low: BigInt(vector.state.low) });
    for (const draw of vector.draws) {
      const [name, call] = Object.entries(draw)[0] as [string, { value: unknown }];
      expect(drawn(stream, draw), name).toEqual(call.value);
    }
  });

  test("the place of its seed and names gives the same values", () => {
    if (vector.seed === undefined || vector.names === undefined) return;
    const stream = place(vector.seed, vector.names);
    for (const draw of vector.draws) {
      expect(drawn(stream, draw)).toEqual((Object.values(draw)[0] as { value: unknown }).value);
    }
  });
});

describe("a place of randomness", () => {
  // FNV-1a of 64 bits over the bytes Node's own encoder gives, as a second code of the hash.
  const fnv = (text: string): bigint => {
    let hash = 0xcbf29ce484222325n;
    for (const byte of Buffer.from(text, "utf8")) {
      hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
    }
    return hash;
  };

  test.each([
    ["ASCII", ["cells", "answer"]],
    ["two bytes", ["шаг", "é"]],
    ["three bytes", ["€", "中文"]],
    ["four bytes", ["😀", "𝄞"]],
  ])("hashes names of %s as UTF-8", (_, names) => {
    expect(placeWords("2026", names)).toEqual({
      high: fnv(`2026|${names.join("|")}`),
      low: 2026n,
    });
  });

  test.each(["", "01", "-1", "1.5", " 1", "18446744073709551616", "99999999999999999999"])(
    "refuses the seed %j",
    (seed) => {
      expect(() => placeWords(seed, ["a"])).toThrow(RangeError);
    },
  );

  test("refuses a number where a seed or a name, a string, goes", () => {
    const untyped = placeWords as unknown as (seed: unknown, names: unknown[]) => Words;
    expect(() => untyped(42, ["a"])).toThrow(TypeError);
    expect(() => untyped("42", ["a", 7])).toThrow(TypeError);
  });

  test("takes the greatest seed", () => {
    expect(placeWords("18446744073709551615", ["a"]).low).toBe((1n << 64n) - 1n);
  });

  test.each([
    ["no names", []],
    ["an empty name", ["a", ""]],
    ["a name with |", ["a|b"]],
    ["a lone surrogate", ["\ud800"]],
  ])("refuses %s", (_, names) => {
    expect(() => placeWords("1", names)).toThrow(RangeError);
  });

  test("at a move ends with the version", () => {
    const at = placeAt({ seed: "42", version: 3 }, ["cells", "answer"]);
    const named = place("42", ["cells", "answer", "3"]);
    expect([at.integer(), at.integer()]).toEqual([named.integer(), named.integer()]);
    expect(placeAt({ seed: "42", version: 0 }, ["cells"]).integer()).toBe(
      place("42", ["cells", "0"]).integer(),
    );
  });

  test("at a move refuses no names before the version", () => {
    expect(() => placeAt({ seed: "1", version: 0 }, [])).toThrow(RangeError);
  });

  test.each([-1, 1.5, Number.NaN, 2 ** 53])("refuses the version %d", (version) => {
    expect(() => placeAt({ seed: "1", version }, ["cells"])).toThrow(RangeError);
  });
});

describe("a stream", () => {
  const stream = (): Stream => streamFrom({ high: 1n, low: 2n });

  test.each([
    ["high", { high: -1n, low: 0n }],
    ["low", { high: 0n, low: 1n << 64n }],
  ])("refuses a %s word that is no u64", (_, words) => {
    expect(() => streamFrom(words)).toThrow(RangeError);
  });

  test("refuses a number where a bigint goes", () => {
    const untyped = stream() as unknown as {
      below(bound: unknown): bigint;
      between(from: unknown, to: unknown): bigint;
    };
    expect(() => untyped.below(6)).toThrow(TypeError);
    expect(() => untyped.between(-10, 10n)).toThrow(TypeError);
    expect(() => untyped.between(-10n, 10)).toThrow(TypeError);
    expect(() => streamFrom({ high: 1, low: 2n } as unknown as Words)).toThrow(TypeError);
  });

  test("takes the greatest words", () => {
    const max = (1n << 64n) - 1n;
    expect(typeof streamFrom({ high: max, low: max }).integer()).toBe("bigint");
  });

  test.each([0n, -1n, 1n << 64n])("refuses the bound %s", (bound) => {
    expect(() => stream().below(bound)).toThrow(RangeError);
  });

  test("keeps every value below a bound that is no power of two", () => {
    const drawing = stream();
    for (let i = 0; i < 200; i++) {
      const value = drawing.below(7n);
      expect(value >= 0n && value < 7n).toBe(true);
    }
  });

  test.each([
    ["the least above the greatest", 1n, 0n],
    ["a least below 64 bits", -(1n << 63n) - 1n, 0n],
    ["a greatest above 64 bits", 0n, 1n << 63n],
    ["more than 2^63 − 1 integers", -(1n << 63n), 0n],
  ])("refuses %s", (_, from, to) => {
    expect(() => stream().between(from, to)).toThrow(RangeError);
  });

  test("draws between the widest bounds it takes", () => {
    const value = stream().between(-(1n << 63n), -2n);
    expect(value >= -(1n << 63n) && value <= -2n).toBe(true);
  });

  test.each([-1, 1.5, 2 ** 31])("refuses the count %d", (count) => {
    expect(() => stream().permutation(count)).toThrow(RangeError);
  });

  test("orders every integer below the count once", () => {
    expect([...stream().permutation(50)].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 50 }, (_, index) => index),
    );
  });

  test("gives fractions from 0 up to 1", () => {
    const drawing = stream();
    for (let i = 0; i < 100; i++) {
      const value = drawing.fraction();
      expect(value >= 0 && value < 1).toBe(true);
    }
  });
});
