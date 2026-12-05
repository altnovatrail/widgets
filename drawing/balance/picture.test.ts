// How a thing of balance is drawn: as the line draws its looks, a number on a pan as a card of its
// figures; and its words in English and Russian.
import { describe, expect, test } from "vitest";
import { PICTURES } from "../line/pictures.ts";
import { thingFigures } from "../line/thing.ts";
import { shownFigures } from "./picture.ts";
import { hangOf, language, optionWords, thingWord } from "./text.ts";

describe("a thing's figures", () => {
  test("are the line's for its looks", () => {
    expect(shownFigures({ picture: "drum", name: "drum" })).toEqual([...PICTURES.drum]);
    expect(shownFigures({ bead: "red" })).toEqual(thingFigures({ bead: "red" }));
    expect(shownFigures({ shape: "star", color: "green" })).toEqual(
      thingFigures({ shape: "star", color: "green" }),
    );
  });

  test("of a number are a card with its figures", () => {
    expect(shownFigures({ number: 14 })).toEqual(thingFigures({ card: 14, dots: false }));
  });
});

describe("the panel's words", () => {
  test("name a thing by its name, else by what it is in the interface language", () => {
    expect(thingWord({ picture: "teddy-bear", name: "teddy" }, "ru")).toBe("teddy");
    expect(thingWord({ picture: "drum" }, "en")).toBe("drum");
    expect(thingWord({ bead: "red" }, "en")).toBe("red");
    expect(thingWord({ picture: "alarm-clock" }, "ru")).toBe("будильник");
    expect(thingWord({ picture: "alarm-clock", name: "clock" }, "en")).toBe("clock");
  });

  test("say how a pan hangs", () => {
    expect(hangOf("left", "left")).toBe("lower");
    expect(hangOf("right", "left")).toBe("higher");
    expect(hangOf("right", "level")).toBe("level");
  });

  test("fall back to English for a language they lack", () => {
    expect(language("ru-RU")).toBe("ru");
    expect(language("de")).toBe("en");
    expect(optionWords("untold", "ru")).toBe("Сказать нельзя");
    expect(optionWords("same", "en")).toBe("They weigh the same");
  });
});
