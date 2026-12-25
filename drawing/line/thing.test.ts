// How a place shows what it holds: every bead, shape, card and picture of the kind's lists drawn
// within its square, each colour's mark apart from the others', a card's figures and dots, the "?"
// and an empty place; the sizes a thing is drawn at; the looks' classes and their tokens in both
// themes; and the names of things in both languages.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { colors, maxCard, maxDots, pictures, shapes, type Thing } from "../../kinds/line/things.ts";
import { PICTURES } from "./pictures.ts";
import { attributes, bounds, type Drawn, ring, VIEW } from "./shapes.ts";
import { heldName, text, thingName } from "./text.ts";
import {
  BOX_THING,
  colourMark,
  dotsOf,
  heldFigures,
  labelOff,
  MARKS,
  PAINTS,
  placed,
  thingFigures,
  thingSize,
} from "./thing.ts";

const every: Thing[] = [
  ...colors.map((bead) => ({ bead })),
  ...shapes.flatMap((shape) => colors.map((color) => ({ shape, color }))),
  ...Array.from({ length: maxCard + 1 }, (_, card) => ({ card, dots: false })),
  ...Array.from({ length: maxDots + 1 }, (_, card) => ({ card, dots: true })),
  ...pictures.map((picture) => ({ picture })),
];

const inside = (drawn: Drawn) => {
  const box = bounds(drawn);
  return box.x0 >= 0 && box.y0 >= 0 && box.x1 <= VIEW && box.y1 <= VIEW;
};

describe("a thing's figures", () => {
  test("lie within the square for every thing of the kind's lists", () => {
    for (const thing of every) {
      const figures = thingFigures(thing);
      expect(figures.length, JSON.stringify(thing)).toBeGreaterThan(0);
      for (const drawn of figures) expect(inside(drawn), JSON.stringify([thing, drawn])).toBe(true);
    }
  });

  test("draw every picture of the set, and no other", () => {
    expect(Object.keys(PICTURES).sort()).toEqual([...pictures].sort());
    const looks = new Set(Object.values(PICTURES).map((figures) => JSON.stringify(figures)));
    expect(looks.size).toBe(pictures.length);
  });

  test("paint a picture with the paints alone", () => {
    const named = new Set(PAINTS.map((p) => `p-${p}`));
    for (const figures of Object.values(PICTURES))
      for (const drawn of figures) expect(named.has(drawn.look), drawn.look).toBe(true);
  });

  test("give a bead its colour, a shine and its colour's mark", () => {
    const red = thingFigures({ bead: "red" });
    expect(red.map((d) => d.look)).toEqual(["p-red", "p-shine", "m-red"]);
    expect(thingFigures({ bead: "white" }).map((d) => d.look)).toEqual(["p-white", "p-shine"]);
  });

  test("give a shape its figure in its colour and its colour's mark on it", () => {
    for (const shape of shapes) {
      const [figure, ...mark] = thingFigures({ shape, color: "blue" });
      expect(figure?.look).toBe("p-blue");
      expect(mark.map((d) => d.look)).toEqual(["m-blue", "m-blue"]);
      const box = bounds(figure as Drawn);
      for (const drawn of mark) {
        const m = bounds(drawn);
        expect(m.x0 >= box.x0 && m.x1 <= box.x1 && m.y0 >= box.y0 && m.y1 <= box.y1).toBe(true);
      }
    }
  });

  test("mark each colour apart from every other, white by none", () => {
    expect(new Set(Object.values(MARKS)).size).toBe(colors.length);
    const drawn = colors.map((color) => JSON.stringify(colourMark(color, 50, 50, 1)));
    expect(new Set(drawn.map((d) => d.replaceAll(/m-[a-z]+/g, "m"))).size).toBe(colors.length);
    expect(colourMark("white", 50, 50, 1)).toEqual([]);
  });

  test("write a card's number in figures, smaller for more digits", () => {
    const size = (card: number) => {
      const figure = thingFigures({ card, dots: false }).find((d) => d.el === "text");
      return figure?.el === "text" ? [figure.text, figure.size] : [];
    };
    const [one, two, three, four] = [size(7), size(42), size(100), size(1000)];
    expect(one?.[0]).toBe("7");
    expect(three?.[0]).toBe("100");
    expect(one?.[1] as number).toBeGreaterThan(two?.[1] as number);
    expect(two?.[1] as number).toBeGreaterThan(three?.[1] as number);
    expect(three?.[1] as number).toBeGreaterThan(four?.[1] as number);
    expect(four?.[1] as number).toBeGreaterThan(size(10_000)[1] as number);
  });

  test("write a card's four digits and five on a wider face, whole within it", () => {
    const face = (card: number) => {
      const figures = thingFigures({ card, dots: false });
      const [on, text] = [figures[0], figures.find((d) => d.el === "text")];
      if (on === undefined || text?.el !== "text") throw new Error("no card");
      return { box: bounds(on), wide: text.text.length * 0.62 * text.size };
    };
    const across = (card: number) => face(card).box.x1 - face(card).box.x0;
    expect(across(1000)).toBeGreaterThan(across(100));
    expect(across(7)).toBe(across(100));
    for (const n of [1000, 9999, 10_000])
      expect(face(n).wide, String(n)).toBeLessThan(across(n) - 8);
  });

  test("lay a card's dots as many as its number, apart from each other", () => {
    for (let n = 0; n <= maxDots; n++) {
      const dots = dotsOf(n);
      expect(dots).toHaveLength(n);
      expect(thingFigures({ card: n, dots: true }).filter((d) => d.look === "pip")).toHaveLength(n);
      for (const [i, [x, y]] of dots.entries())
        for (const [xx, yy] of dots.slice(i + 1))
          expect(Math.hypot(x - xx, y - yy)).toBeGreaterThan(14);
    }
    // From seven, three columns by rows: the outer of three or four, the middle between them.
    const columns = (n: number) =>
      [26, 50, 74].map((x) => dotsOf(n).filter(([c]) => c === x).length);
    expect([7, 8, 9, 10, 11, 12].map(columns)).toEqual([
      [3, 1, 3],
      [3, 2, 3],
      [4, 1, 4],
      [4, 2, 4],
      [4, 3, 4],
      [4, 4, 4],
    ]);
  });

  test("show the asked place as a ? and an empty place as a dashed ring", () => {
    const things = new Map<string, Thing>([["red", { bead: "red" }]]);
    expect(heldFigures("?", things).map((d) => d.look)).toEqual(["asked", "asked-sign"]);
    expect(heldFigures(null, things).map((d) => d.look)).toEqual(["empty"]);
    expect(heldFigures("red", things)).toEqual(thingFigures({ bead: "red" }));
  });
});

describe("the figures as elements", () => {
  test("carry their class and where they lie", () => {
    expect(attributes({ el: "circle", look: "p-red", cx: 1, cy: 2, r: 3 })).toEqual({
      class: "p-red",
      cx: "1",
      cy: "2",
      r: "3",
    });
    expect(attributes({ el: "ellipse", look: "a", cx: 1, cy: 2, rx: 3, ry: 4 })).toMatchObject({
      rx: "3",
      ry: "4",
    });
    expect(
      attributes({ el: "rect", look: "card", x: 1, y: 2, width: 3, height: 4, rx: 5 }),
    ).toMatchObject({ width: "3", height: "4", rx: "5" });
    expect(attributes({ el: "path", look: "a", d: "M0 0 Z" })).toEqual({ class: "a", d: "M0 0 Z" });
    expect(attributes({ el: "text", look: "figure", x: 50, y: 52, size: 60, text: "7" })).toEqual({
      class: "figure",
      x: "50",
      y: "52",
      "font-size": "60",
      "text-anchor": "middle",
      "dominant-baseline": "central",
    });
  });

  test("bound a ring by its outer circle, along its arcs", () => {
    expect(bounds(ring("a", 50, 50, 20, 10))).toEqual({ x0: 30, y0: 30, x1: 70, y1: 70 });
  });

  test("are laid at a size centred on their place", () => {
    expect(placed({ x: 100, y: 80 }, 30)).toBe("translate(85 65) scale(0.3)");
  });
});

describe("the size of a thing", () => {
  test("on a phone's sheet: 30 px in a row of 9, 22 px in a row of 12, 32 px in the box", () => {
    // A phone of 390 CSS px lays its sheet 306 wide, the widget within it 298: a row of 9 places
    // 32 apart, of 12 places 24 apart.
    expect(thingSize(32)).toBe(30);
    expect(thingSize(24)).toBe(22);
    expect(BOX_THING).toBe(32);
  });

  test("grows with the pitch, its gap wider past 32, up to 48", () => {
    expect(thingSize(48)).toBe(38);
    expect(thingSize(64)).toBe(46);
    expect(thingSize(200)).toBe(48);
    expect(thingSize(1)).toBe(0);
  });

  test("puts a place's number clear of the thing", () => {
    expect(labelOff(30, 18)).toBe(24);
    expect(labelOff(4, 18)).toBe(18);
  });
});

describe("the look", () => {
  // The paints of a thing are the shared look of a thing, which the line's own look imports.
  const css = readFileSync(new URL("../things.css", import.meta.url), "utf8");
  const own = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  const tokens = (block: string) =>
    [...block.matchAll(/(--[a-z-]+):/g)].map((m) => m[1] as string).sort();
  const themes = (look: string, end: string) => ({
    light: look.slice(look.indexOf(":root {"), look.indexOf(":root[data-theme")),
    dark: look.slice(look.indexOf(":root[data-theme"), look.indexOf(end)),
  });
  const { light, dark } = themes(css, ".thing {");

  test("gives each token in the dark theme too, the shared look's and the line's own", () => {
    expect(tokens(dark)).toEqual(tokens(light));
    const line = themes(own, "* {");
    expect(tokens(line.dark)).toEqual(tokens(line.light));
    expect(own).toMatch(/^@import "\.\.\/things\.css";$/m);
  });

  test("paints every paint and every colour's mark by a token", () => {
    for (const p of PAINTS) {
      expect(css).toMatch(new RegExp(`\\.thing \\.p-${p} \\{\\s*fill: var\\(--thing-${p}\\)`));
      expect(tokens(light)).toContain(`--thing-${p}`);
    }
    for (const color of colors.filter((c) => MARKS[c] !== "none")) {
      expect(css).toContain(`.thing .m-${color} {`);
      expect(tokens(light)).toContain(`--thing-${color}-mark`);
    }
    for (const look of ["card", "figure", "pip", "asked", "asked-sign", "empty"])
      expect(css).toContain(`.thing .${look} {`);
  });
});

describe("the names of things", () => {
  test("say every thing in both languages, a colour agreeing with its shape in Russian", () => {
    for (const lang of ["en", "ru"] as const)
      for (const thing of every) expect(thingName(thing, lang)).not.toBe("");
    const ru = new Set(pictures.map((picture) => thingName({ picture }, "ru")));
    const en = new Set(pictures.map((picture) => thingName({ picture }, "en")));
    expect([ru.size, en.size]).toEqual([pictures.length, pictures.length]);
    expect(thingName({ bead: "red" }, "en")).toBe("red");
    expect(thingName({ bead: "red" }, "ru")).toBe("красная");
    expect(thingName({ shape: "star", color: "yellow" }, "en")).toBe("yellow star");
    expect(thingName({ shape: "star", color: "yellow" }, "ru")).toBe("жёлтая звезда");
    expect(thingName({ shape: "heart", color: "pink" }, "ru")).toBe("розовое сердце");
    expect(thingName({ shape: "diamond", color: "blue" }, "ru")).toBe("синий ромб");
    expect(thingName({ card: 7, dots: false }, "ru")).toBe("7");
  });

  test("count a card's dots", () => {
    const dots = (card: number, lang: "en" | "ru") => thingName({ card, dots: true }, lang);
    expect([0, 1, 2, 5].map((n) => dots(n, "en"))).toEqual([
      "no dots",
      "1 dot",
      "2 dots",
      "5 dots",
    ]);
    expect([0, 1, 2, 4, 5, 11, 12].map((n) => dots(n, "ru"))).toEqual([
      "без точек",
      "1 точка",
      "2 точки",
      "4 точки",
      "5 точек",
      "11 точек",
      "12 точек",
    ]);
  });

  test("say what a place holds: a thing, the ? or empty", () => {
    const things = new Map<string, Thing>([["b", { bead: "blue" }]]);
    expect(heldName("b", things, "en")).toBe("blue");
    expect(heldName("?", things, "ru")).toBe("?");
    expect(heldName(null, things, "en")).toBe("empty");
    expect(heldName(null, things, "ru")).toBe("пусто");
    expect(text("en").place(3)).toBe("Place 3");
  });

  test("say a queue's name as the scene writes it, and the option by its words", () => {
    const things = new Map<string, Thing>([["nia", { picture: "girl", name: "Nia" }]]);
    expect(heldName("nia", things, "ru")).toBe("Nia");
    expect(thingName({ picture: "girl" }, "en")).toBe("girl");
    expect(heldName("untold", things, "en", "It cannot be told")).toBe("It cannot be told");
    expect(heldName("untold", things, "en")).toBe("?");
  });
});
