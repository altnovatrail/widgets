// The signs of a code key: every sign the schema takes drawn within its square; a shape the line's
// thing, two colours of one shape apart by their marks and not by hue alone; a digit the line's
// card; four arrows, a dot and a dash apart by their figures; a smudge a grey blot; the looks'
// classes and their tokens in both themes; and every sign's name in both languages.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { SMUDGE } from "../../kinds/cipher/goals.ts";
import { arrows, marks, type Sign } from "../../kinds/cipher/signs.ts";
import { colors, shapes } from "../../kinds/line/things.ts";
import { contrast, themes } from "../boxes.fixture.ts";
import { bounds, type Drawn, VIEW } from "../line/shapes.ts";
import { thingFigures } from "../line/thing.ts";
import {
  arrowFigure,
  codedFigures,
  DASH,
  DOT,
  SIGN_LOOK,
  SMUDGE_FIGURES,
  SMUDGE_LOOK,
  signFigures,
} from "./signs.ts";
import { codedName, language, signName } from "./text.ts";

const every: Sign[] = [
  ...shapes.flatMap((shape) => colors.map((color) => ({ shape, color }))),
  ...arrows.map((arrow) => ({ arrow })),
  ...Array.from({ length: 10 }, (_, digit) => ({ digit })),
  ...marks.map((mark) => ({ mark })),
];

const inside = (drawn: Drawn) => {
  const box = bounds(drawn);
  return box.x0 >= 0 && box.y0 >= 0 && box.x1 <= VIEW && box.y1 <= VIEW;
};

// A sign's figures with their paints left out: what a child who cannot tell the hues apart sees.
const outline = (figures: readonly Drawn[]): string =>
  JSON.stringify(figures.map(({ look: _, ...rest }) => rest));

const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");

describe("a sign's figures", () => {
  test("lie within the square for every sign the schema takes, and a smudge's too", () => {
    for (const sign of every) {
      const figures = signFigures(sign);
      expect(figures.length, JSON.stringify(sign)).toBeGreaterThan(0);
      for (const f of figures) expect(inside(f), `${JSON.stringify(sign)} ${f.look}`).toBe(true);
    }
    for (const f of SMUDGE_FIGURES) expect(inside(f)).toBe(true);
  });

  test("of a shape are the line's thing, two colours of one shape apart by more than hue", () => {
    for (const shape of shapes) {
      for (const color of colors)
        expect(signFigures({ shape, color })).toEqual(thingFigures({ shape, color }));
      const seen = new Set(colors.map((color) => outline(signFigures({ shape, color }))));
      expect(seen.size, shape).toBe(colors.length);
    }
  });

  test("of a digit are the line's card of its number", () => {
    for (let digit = 0; digit <= 9; digit++)
      expect(signFigures({ digit })).toEqual(thingFigures({ card: digit, dots: false }));
  });

  test("of an arrow point its four ways, a dot and a dash apart, in the ink", () => {
    const drawn = [...arrows.map((arrow) => arrowFigure(arrow)), DOT, DASH];
    expect(new Set(drawn.map((f) => outline([f]))).size).toBe(arrows.length + 2);
    for (const f of drawn) expect(f.look).toBe(SIGN_LOOK);
    const tip = (arrow: (typeof arrows)[number]) => bounds(arrowFigure(arrow));
    expect(tip("right").x1).toBe(90);
    expect(tip("left").x0).toBe(10);
    expect(tip("up").y0).toBe(10);
    expect(tip("down").y1).toBe(90);
    expect(signFigures({ arrow: "up" })).toEqual([arrowFigure("up")]);
    expect(signFigures({ mark: "dot" })).toEqual([DOT]);
    expect(signFigures({ mark: "dash" })).toEqual([DASH]);
    const dash = bounds(DASH);
    const dot = bounds(DOT);
    expect(dash.x1 - dash.x0).toBeGreaterThanOrEqual(2 * (dot.x1 - dot.x0));
  });

  test("of a smudge are a grey blot with its drops, apart from every sign", () => {
    expect(SMUDGE_FIGURES.every((f) => f.look === SMUDGE_LOOK)).toBe(true);
    const blot = bounds(SMUDGE_FIGURES[0] as Drawn);
    expect(blot.x1 - blot.x0).toBeGreaterThan(70);
    const outlines = new Set(every.map((sign) => outline(signFigures(sign))));
    expect(outlines.has(outline(SMUDGE_FIGURES))).toBe(false);
  });

  test("of a code's sign by its ID: the scene's sign, or the blot where rain smudged it", () => {
    const signs = new Map<string, Sign>([
      ["left", { arrow: "left" }],
      ["heart-red", { shape: "heart", color: "red" }],
    ]);
    expect(codedFigures("left", signs)).toEqual([arrowFigure("left")]);
    expect(codedFigures("heart-red", signs)).toEqual(
      thingFigures({ shape: "heart", color: "red" }),
    );
    expect(codedFigures(SMUDGE, signs)).toBe(SMUDGE_FIGURES);
    expect(() => codedFigures("heart-rd", signs)).toThrow('no sign "heart-rd"');
  });
});

describe("the signs' look", () => {
  test("paints the ink's signs and the smudge, and gives the shared look of a thing its tokens", () => {
    expect(css).toContain('@import "../things.css";');
    for (const look of [SIGN_LOOK, SMUDGE_LOOK]) expect(css).toContain(`.thing .${look} {`);
    for (const token of themes(css))
      for (const name of ["--stage", "--surface", "--ink", "--track", "--violet", "--smudge"])
        expect(token(name)).toMatch(/^#[0-9a-f]{6}$/);
  });

  test("lays the smudge and the ink on the stage at 3 to 1 at least in either theme", () => {
    for (const token of themes(css))
      for (const ground of ["--stage", "--surface"]) {
        expect(contrast(token("--smudge"), token(ground))).toBeGreaterThanOrEqual(3);
        expect(contrast(token("--ink"), token(ground))).toBeGreaterThanOrEqual(4.5);
      }
  });
});

describe("a sign's name", () => {
  test("says every sign in English and in Russian, no two alike", () => {
    for (const lang of ["en", "ru"] as const) {
      const names = every.map((sign) => signName(sign, lang));
      expect(new Set(names).size, lang).toBe(every.length);
    }
    expect(signName({ shape: "heart", color: "red" }, "en")).toBe("red heart");
    expect(signName({ shape: "heart", color: "red" }, "ru")).toBe("красное сердце");
    expect(signName({ digit: 3 }, "ru")).toBe("3");
    expect(signName({ arrow: "left" }, "en")).toBe("arrow left");
    expect(signName({ arrow: "down" }, "ru")).toBe("стрелка вниз");
    expect(signName({ mark: "dot" }, "ru")).toBe("точка");
    expect(signName({ mark: "dash" }, "en")).toBe("dash");
  });

  test("of a code's sign by its ID, a smudged one in either language", () => {
    const signs = new Map<string, Sign>([["up", { arrow: "up" }]]);
    expect(codedName("up", signs, "en")).toBe("arrow up");
    expect(codedName(SMUDGE, signs, "en")).toBe("smudged");
    expect(codedName(SMUDGE, signs, language("ru-RU"))).toBe("смазан");
    expect(() => codedName("left", signs, "en")).toThrow('no sign "left"');
  });
});
