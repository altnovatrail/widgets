// How a thing of balance is drawn: as the line draws its looks; on a row, a shape with its number
// written in it, a number and the "?"; and its words in English and Russian.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import { PICTURES } from "../line/pictures.ts";
import { thingFigures } from "../line/thing.ts";
import { layout } from "./layout.ts";
import { FIGURE, rowFigures, shownFigures, WRITTEN } from "./picture.ts";
import { hangOf, language, optionWords, thingWord } from "./text.ts";

describe("a thing's figures", () => {
  test("are the line's for its looks", () => {
    expect(shownFigures({ picture: "drum", name: "drum" })).toEqual([...PICTURES.drum]);
    expect(shownFigures({ bead: "red" })).toEqual(thingFigures({ bead: "red" }));
    expect(shownFigures({ shape: "star", color: "green" })).toEqual(
      thingFigures({ shape: "star", color: "green" }),
    );
  });
});

describe("an item of a row's figures", () => {
  test("are a shape with no mark of its colour, whose plus or cross would read as a sign of the row", () => {
    const look = { shape: "square", color: "green" } as const;
    expect(rowFigures({ look, written: null })).toEqual(thingFigures(look).slice(0, 1));
  });

  test("keep the mark of a shape that its colour alone tells from another, until a number is written in it", () => {
    const look = { shape: "star", color: "yellow" } as const;
    expect(rowFigures({ look, written: null, marked: true })).toEqual(thingFigures(look));
    expect(rowFigures({ look, written: 7, marked: true })).toEqual(
      rowFigures({ look, written: 7 }),
    );
  });

  test("are any other thing's as the line draws it while no number is written on it", () => {
    expect(rowFigures({ look: { picture: "drum" }, written: null })).toEqual([...PICTURES.drum]);
    expect(rowFigures({ look: { bead: "red" }, written: null })).toEqual(
      thingFigures({ bead: "red" }),
    );
  });

  test("are a shape with no mark and its number written in the mark's place, low in a triangle", () => {
    const triangle = rowFigures({ look: { shape: "triangle", color: "blue" }, written: 4 });
    expect(triangle).toHaveLength(2);
    expect(triangle[0]?.look).toBe("p-blue");
    expect(triangle[1]).toMatchObject({ el: "text", look: "written", x: 50, y: 60, text: "4" });
    expect(triangle[1]).toMatchObject({ size: WRITTEN });
    // 12 CSS px in a shape of 28, as the brief writes it on a phone.
    expect((WRITTEN * 28) / 100).toBeCloseTo(12, 0);
  });

  test("keep any other thing's look, its number over the middle", () => {
    const drum = rowFigures({ look: { picture: "drum" }, written: 7 });
    expect(drum.slice(0, -1)).toEqual([...PICTURES.drum]);
    expect(drum.at(-1)).toMatchObject({ look: "written", x: 50, y: 50, text: "7" });
  });

  test("are smaller from three digits up, in a shape at four again, where on a row the item is wider", () => {
    const sizeOf = (shown: Parameters<typeof rowFigures>[0]) => {
      const last = rowFigures(shown).at(-1);
      return last !== undefined && "size" in last ? last.size : 0;
    };
    const look = { shape: "square", color: "green" } as const;
    const row = (number: number) => sizeOf({ number });
    expect(row(410)).toBeLessThan(row(17));
    for (const n of [1000, 10_000]) expect(row(n)).toBeCloseTo(row(410), 9);
    const inShape = (written: number) => sizeOf({ look, written });
    expect(inShape(410)).toBeLessThan(inShape(17));
    expect(inShape(1000)).toBeLessThan(inShape(410));
  });

  test('are a number\'s figures and the "?" with no card', () => {
    expect(rowFigures({ number: 11 })).toEqual([
      { el: "text", look: "row-figure", x: 50, y: 50, size: FIGURE, text: "11" },
    ]);
    expect(rowFigures({ asked: true })).toEqual([
      { el: "text", look: "row-asked", x: 50, y: 50, size: FIGURE, text: "?" },
    ]);
  });
});

describe("the panel's words", () => {
  test("name a thing by its name, else by what it is in the text language", () => {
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

describe("the look", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  const tokens = (block: string) =>
    [...block.matchAll(/(--[a-z-]+):/g)].map((m) => m[1] as string).sort();
  const light = css.slice(css.indexOf(":root {"), css.indexOf(":root[data-theme"));
  const dark = css.slice(css.indexOf(":root[data-theme"), css.indexOf("* {"));

  test("gives each token in the dark theme too, those the shared look of a thing reads among them", () => {
    expect(tokens(dark)).toEqual(tokens(light));
    for (const token of ["--surface", "--ink", "--track", "--violet"]) {
      expect(tokens(light)).toContain(token);
    }
    expect(css).toMatch(/^@import "\.\.\/things\.css";$/m);
  });

  test("paints every figure the panel lays and every mark", () => {
    const read = balance.read({
      things: { a: { picture: "drum", name: "drum" }, b: { bead: "red" } },
      balances: [{ left: [{ thing: "a" }], right: [{ thing: "b" }], tilt: "left" }],
      options: ["a", "b", "untold"],
      order: { places: 2 },
      goal: { which: "heaviest" },
    });
    if (!read.ok) throw new Error("no scene");
    const l = layout(read.scene, 640, "en");
    const looks = new Set([
      ...l.figures.map((f) => f.look),
      ...l.options.flatMap((o) => o.lines.map((f) => f.look)),
    ]);
    for (const look of looks) expect(css, look).toMatch(new RegExp(`\\.${look}[\\s,{]`));
    const marks = [
      "chosen",
      "supposed",
      "break",
      "picked",
      "lesson",
      "hint",
      "highlight",
      "cursor",
    ];
    for (const mark of marks) expect(css).toContain(`.mark.${mark} {`);
  });
});
