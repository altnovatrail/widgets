import { expect, test } from "vitest";
import { keyLetter } from "./keys.ts";

test("by a key's letter, the one it types or, in a layout of no Latin letters, its place's", () => {
  expect(keyLetter("R", "KeyR")).toBe("r");
  expect(keyLetter("к", "KeyR")).toBe("r");
  expect(keyLetter("я", "KeyZ")).toBe("z");
  // A layout of Latin letters keeps its own: Dvorak's R lies where a US keyboard has O.
  expect(keyLetter("r", "KeyO")).toBe("r");
  expect(keyLetter("p", "KeyR")).toBe("p");
  // Turkish F's ı and Dvorak's semicolon lie where a US keyboard has R and Z.
  expect(keyLetter("ı", "KeyR")).toBeUndefined();
  expect(keyLetter(";", "KeyZ")).toBeUndefined();
  expect(keyLetter("Process", "KeyR")).toBeUndefined();
  expect(keyLetter("Dead", "KeyF")).toBeUndefined();
  expect(keyLetter("Enter", "Enter")).toBeUndefined();
  expect(keyLetter("1", "Digit1")).toBeUndefined();
  expect(keyLetter("Unidentified", "")).toBeUndefined();
});
