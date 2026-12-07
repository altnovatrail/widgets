// The pictures of boxes: a ball of each of the eleven colours within its square, the line's eight
// the line's beads, every colour's mark apart from the others' and standing out on its ball in
// either theme; the ring of a ball taken; the bag's three looks; a box of every count within the
// room at the brief's sizes, its colour's ball at its left end; and the button with its hidden ball.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { colors, looks } from "../../kinds/boxes/scene.ts";
import { colors as lineColors } from "../../kinds/line/things.ts";
import type { Box } from "../frame.ts";
import { bounds, type Drawn, VIEW } from "../line/shapes.ts";
import { PAINTS, thingFigures } from "../line/thing.ts";
import {
  BALL_MARKS,
  BALL_PAINTS,
  BUTTON,
  bagFigures,
  ballAt,
  ballFigures,
  buttonWidth,
  EMPTY_BALL,
  HIDDEN_BALL,
  layButton,
  layTray,
  TRAY,
} from "./pictures.ts";

const css = readFileSync(new URL("../things.css", import.meta.url), "utf8");
const [light, dark] = css.split(':root[data-theme="dark"]') as [string, string];
const token = (theme: string, name: string): string =>
  (theme.match(new RegExp(`--thing-${name}: (#[0-9a-f]{6});`)) as RegExpMatchArray)[1] as string;

const within = (inner: Box | ReturnType<typeof bounds>, outer: Box): boolean => {
  const b = "x0" in inner ? inner : bounds({ el: "rect", look: "", ...inner, rx: 0 });
  return (
    b.x0 >= outer.x - 0.01 &&
    b.y0 >= outer.y - 0.01 &&
    b.x1 <= outer.x + outer.width + 0.01 &&
    b.y1 <= outer.y + outer.height + 0.01
  );
};
const square: Box = { x: 0, y: 0, width: VIEW, height: VIEW };

// The relative luminance of a colour of the look, by WCAG 2.2's formula.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("a ball", () => {
  test("of each colour lies within its square, its body in a paint of the thing's look", () => {
    for (const color of colors) {
      const figures = ballFigures(color);
      for (const f of figures) expect(within(bounds(f), square), `${color} ${f.look}`).toBe(true);
      expect(figures[0]?.look).toBe(`p-${BALL_PAINTS[color]}`);
      expect(PAINTS).toContain(BALL_PAINTS[color]);
      expect(figures.slice(2).every((f) => f.look === `m-${color}`)).toBe(true);
    }
  });

  test("of a line's colour is the line's bead", () => {
    for (const bead of lineColors) expect(ballFigures(bead)).toEqual(thingFigures({ bead }));
  });

  test("carries a mark apart from every other colour's, white none", () => {
    expect(new Set(Object.values(BALL_MARKS)).size).toBe(colors.length);
    const marks = colors.map((c) =>
      JSON.stringify(ballFigures(c).slice(2)).replaceAll(/m-[a-z]+/g, "m"),
    );
    expect(new Set(marks).size).toBe(colors.length);
    expect(colors.filter((c) => ballFigures(c).length === 2)).toEqual(["white"]);
    expect([BALL_MARKS.brown, BALL_MARKS.black, BALL_MARKS.gray]).toEqual([
      "slash",
      "three dots",
      "triangle",
    ]);
  });

  test("of the three colours more keeps its mark inside its body, read on it in either theme", () => {
    for (const color of ["brown", "black", "gray"] as const) {
      const mark = ballFigures(color).slice(2) as Drawn[];
      expect(mark.length).toBeGreaterThan(0);
      for (const f of mark)
        expect(within(bounds(f), { x: 28, y: 28, width: 44, height: 44 }), color).toBe(true);
      expect(css).toContain(`.thing .m-${color} {`);
      for (const theme of [light, dark])
        expect(
          contrast(token(theme, BALL_PAINTS[color]), token(theme, `${color}-mark`)),
          color,
        ).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("taken leaves the dashed ring of its size, and a slot with none shows it too", () => {
    const body = ballFigures("red")[0] as Drawn;
    const [ring] = EMPTY_BALL as [Drawn];
    expect(ring.look).toBe("empty");
    expect(bounds(ring)).toEqual(bounds(body));
    const box = { x: 4, y: 6, width: 22, height: 22 };
    expect(ballAt(box, null)).toEqual({ look: "thing", box, figures: EMPTY_BALL });
    expect(ballAt(box, "gray").figures).toEqual(ballFigures("gray"));
    for (const look of ["empty", "asked", "asked-sign"]) expect(css).toContain(`.thing .${look} {`);
  });
});

describe("the bag", () => {
  test("of each look is its shared holder within its box", () => {
    const box = { x: 8, y: 10, width: 288, height: 90 };
    for (const look of looks) {
      const figures = bagFigures(look, box, 4);
      expect(figures.length, look).toBeGreaterThan(0);
      for (const f of figures) {
        expect(f.look.startsWith(`h-${look}`), f.look).toBe(true);
        expect(within(bounds(f), box), `${look} ${f.look}`).toBe(true);
      }
    }
  });
});

describe("a box on the table", () => {
  test("of every count keeps within a phone's stage at the brief's slots, twelve at 23", () => {
    const s = TRAY.phone;
    for (let count = 1; count <= 12; count++) {
      const tray = layTray("blue", count, { x: 0, y: 40 }, s, 298);
      expect(tray.slots).toHaveLength(count);
      expect(tray.box.x + tray.box.width, `${count}`).toBeLessThanOrEqual(298);
      expect(tray.box.height).toBe(26);
      const pitch = count > 1 ? (tray.slots[1] as Box).x - (tray.slots[0] as Box).x : 24;
      expect(pitch, `${count}`).toBe(count === 12 ? 23 : 24);
      for (const slot of tray.slots) {
        expect(slot.width).toBe(22);
        expect(within(slot, tray.box)).toBe(true);
      }
    }
  });

  test("lays its colour's ball small at its left end, before its first slot", () => {
    for (const s of [TRAY.phone, TRAY.ipad]) {
      const tray = layTray("white", 3, { x: 10, y: 0 }, s, 640);
      expect(tray.chip.figures).toEqual(ballFigures("white"));
      expect(tray.chip.box.width).toBe(s.chip);
      expect(tray.chip.box.width).toBeLessThan(s.slot);
      expect(within(tray.chip.box, tray.box)).toBe(true);
      expect(tray.chip.box.x + tray.chip.box.width).toBeLessThan((tray.slots[0] as Box).x);
      expect(tray.figures).toEqual([
        {
          el: "rect",
          look: "tray",
          ...tray.box,
          rx: s.height / 2,
        },
      ]);
    }
  });

  test("of twelve on an iPad keeps the brief's 40 between slots of 36", () => {
    const tray = layTray("red", 12, { x: 0, y: 0 }, TRAY.ipad, 640);
    expect((tray.slots[11] as Box).x - (tray.slots[10] as Box).x).toBe(40);
    expect(tray.box.width).toBeLessThanOrEqual(640);
  });

  test("never narrows its slots past touching, however small the room", () => {
    const tray = layTray("red", 12, { x: 0, y: 0 }, TRAY.phone, 100);
    expect((tray.slots[1] as Box).x - (tray.slots[0] as Box).x).toBe(22);
  });

  test("takes its room from its left, however far it stands from the stage's edge", () => {
    const tray = layTray("red", 12, { x: 2, y: 0 }, TRAY.phone, 296);
    expect(tray.box.x + tray.box.width).toBeLessThanOrEqual(298);
  });
});

describe("the button", () => {
  test("holds the brief's words at its size on a phone and on an iPad, its hidden ball first", () => {
    for (const [device, room] of [
      ["phone", 298],
      ["ipad", 640],
    ] as const) {
      const s = BUTTON[device];
      const button = layButton("Take one without looking", { x: 0, y: 0 }, s, room);
      expect(button.box.height).toBe(s.height);
      expect(button.box.width).toBeLessThanOrEqual(room);
      const [frame, face] = button.figures as [Drawn, Drawn];
      expect([frame.look, face.look]).toEqual(["button", "button-face"]);
      expect(face.el === "text" && face.size).toBe(s.words);
      expect(within(bounds(face), button.box)).toBe(true);
      expect(button.icon.figures).toEqual(HIDDEN_BALL);
      expect(within(button.icon.box, button.box)).toBe(true);
      expect(button.icon.box.x + button.icon.box.width).toBeLessThan(bounds(face).x0);
    }
  });

  test("keeps its own width whatever its words, wider only where long words pass it", () => {
    for (const device of ["phone", "ipad"] as const) {
      const s = BUTTON[device];
      for (const label of ["Go", "Take one without looking"]) {
        expect(buttonWidth(label, s, 640), `${device} ${label}`).toBe(s.width);
        expect(layButton(label, { x: 0, y: 0 }, s, 640).box.width).toBe(s.width);
      }
    }
    expect(buttonWidth("Вытаскивай шарик вслепую", BUTTON.ipad, 640)).toBeGreaterThan(400);
    expect(buttonWidth("Вытаскивай шарик вслепую", BUTTON.ipad, 420)).toBe(420);
  });

  test("writes its words smaller where the room is narrower, keeping within it", () => {
    const button = layButton("Take one without looking", { x: 0, y: 0 }, BUTTON.phone, 180);
    const face = button.figures[1] as Drawn;
    expect(face.el === "text" && face.size).toBeLessThan(BUTTON.phone.words);
    expect(button.box.width).toBeLessThanOrEqual(180);
    expect(within(bounds(face), button.box)).toBe(true);
  });

  test("keeps its hidden ball within it where the room is too narrow for words", () => {
    const button = layButton("Take one without looking", { x: 5, y: 0 }, BUTTON.phone, 40);
    const face = button.figures[1] as Drawn;
    expect(face.el === "text" && face.size).toBe(0);
    expect(within(button.icon.box, button.box)).toBe(true);
  });
});
