// A decimal written from its whole number of parts: the sign between its digits by the language, no
// zero at the end, one before the point, and never the noise of a fraction of the machine's.
import { expect, test } from "vitest";
import { decimalText } from "./decimal.ts";

test.each([
  [15, 1, "1.5", "1,5"],
  [340, 2, "3.4", "3,4"],
  [300, 2, "3", "3"],
  [34, 2, "0.34", "0,34"],
  [5, 2, "0.05", "0,05"],
  [0, 2, "0", "0"],
  [300, 0, "300", "300"],
  [1000, 1, "100", "100"],
  [-15, 1, "−1.5", "−1,5"],
  [123456789, 4, "12345.6789", "12345,6789"],
] as const)("writes %i with %i digits after the point as %s and %s", (count, places, en, ru) => {
  expect(decimalText(count, places, "en")).toBe(en);
  expect(decimalText(count, places, "ru")).toBe(ru);
});

test("writes a sum of tenths as its digits give it", () => {
  expect(decimalText(1 + 2, 1, "en")).toBe("0.3");
});
