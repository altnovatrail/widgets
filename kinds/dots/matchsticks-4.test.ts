// Two sticks moved at once that make a sum true: each sum found here is found again stick by
// stick, by every two moves of the rules one after the other, with no reading of the kind's search
// of two; and the two sticks given of it are two moves the rules play, in the order given.
import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import {
  type Digits,
  given,
  type Layout,
  moveStick,
  placePart,
  readText,
  sumHolds,
  textAt,
} from "./digits.ts";
import { pairOf, twoMoves } from "./twoSticks.ts";

const digitsOf = (text: string): Digits => {
  const errors: SceneError[] = [];
  const digits = readText(text, "/text", errors, true);
  if (digits === undefined) throw new Error(JSON.stringify(errors));
  return digits;
};

const partsOf = (digits: Digits, layout: Layout) => {
  const all = digits.symbols.flatMap((symbol, i) =>
    symbol.places.map((place) => ({
      part: placePart(symbol, place),
      lies: (layout[i] as readonly string[]).includes(place),
    })),
  );
  const names = (lies: boolean) => all.filter((one) => one.lies === lies).map((one) => one.part);
  return { lying: names(true), empty: names(false) };
};

/** Every true sum by two sticks of the text, one move and then another of another stick. */
function byHand(digits: Digits): Set<string> {
  const start = given(digits);
  const found = new Set<string>();
  const { lying, empty } = partsOf(digits, start);
  for (const a of lying) {
    for (const b of lying) {
      if (a >= b) continue;
      for (const c of empty) {
        for (const d of empty) {
          if (c >= d) continue;
          const layout = digits.symbols.map((symbol, i) =>
            symbol.places.filter((place) => {
              const part = placePart(symbol, place);
              const held = (start[i] as readonly string[]).includes(place);
              return held ? part !== a && part !== b : part === c || part === d;
            }),
          );
          const text = textAt(digits, layout);
          if (text !== null && sumHolds(text)) found.add(text);
        }
      }
    }
  }
  return found;
}

describe("two sticks moved", () => {
  test.each(["3+4=3", "1+1=0", "3+3=2", "0+0=2", "9-4=7", "7=1", "6+5=2", "8-8=8", "12-5=3"])(
    "make of %s every true sum any two of its sticks make, and no other",
    { timeout: 60_000 },
    (text) => {
      const digits = digitsOf(text);
      const made = twoMoves(digits);
      expect(made.map((one) => one.text).sort()).toEqual([...byHand(digits)].sort());
      for (const one of made) {
        let layout = given(digits);
        for (const { from, to } of one.moves) {
          const moved = moveStick(digits, layout, from, to);
          if (!moved.ok) throw new Error(moved.reason);
          layout = moved.layout;
        }
        expect(textAt(digits, layout)).toBe(one.text);
      }
    },
  );

  test("are paired so that a stick which can stay in its own symbol does", () => {
    const [made] = twoMoves(digitsOf("3+4=3"));
    expect(made?.moves).toEqual([
      { from: "s2:upright", to: "s1:upper-left" },
      { from: "s5:upper-right", to: "s5:upper-left" },
    ]);
  });

  test("are no pair where one stick, or none, lies elsewhere", () => {
    const digits = digitsOf("3+4=3");
    expect(pairOf(digits, given(digits), given(digits))).toBeUndefined();
  });
});
