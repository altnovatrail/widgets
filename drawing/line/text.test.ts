// The words of the row of options in both languages: no name of a character stands in them, and a
// thing chosen among the options says so.
import { describe, expect, test } from "vitest";
import { language, refusal, text } from "./text.ts";

describe("the row of options", () => {
  test("names a thing among the options, and says when it is chosen", () => {
    expect(text("en").boxThing("Cat", false)).toBe("Options: Cat");
    expect(text("en").boxThing("Cat", true)).toBe("Options: Cat, chosen");
    expect(text("ru").boxThing("Кот", false)).toBe("Варианты: Кот");
    expect(text("ru").boxThing("Кот", true)).toBe("Варианты: Кот, выбрано");
  });

  test("leads from a place to the options, in the text language", () => {
    expect(text("en").picked("Place 2")).toBe("Place 2. Now tap a thing among the options.");
    expect(text("ru").picked("Место 2")).toBe("Место 2. Теперь нажми на вещь среди вариантов.");
    expect(text(language("ru-RU")).pickFirst).toBe(
      "Сначала нажми на место, потом на вещь среди вариантов.",
    );
    expect(text(language("en-GB")).box).toBe("Options");
  });

  test("refuses a thing that is not one of the options", () => {
    expect(refusal("not-in-box", "en")).toBe("That is not one of the options.");
    expect(refusal("not-hidden", "ru")).toBe("Такого спрятанного имени среди вариантов нет.");
  });

  test("names no character", () => {
    for (const lang of ["en", "ru"] as const) {
      const words = text(lang);
      const all = [
        words.box,
        words.boxThing("x", true),
        words.picked("x"),
        words.pickFirst,
        words.boxKeys,
        words.changeKeys({ passes: true, swaps: true, leaves: true }, true),
      ];
      for (const line of all) expect(line).not.toMatch(/Pip|Пип/);
    }
  });
});
