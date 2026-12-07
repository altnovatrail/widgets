// How a sign of a code key is drawn, worked out from the scene's sign alone, as figures in a square
// of 100 by 100 whose looks are classes of the style: a shape of a colour is the line's thing, its
// colour's mark on it, so that two hearts of two colours differ by more than their hue; a digit is
// the line's card of a number, so that a code of digits is never read as the letters beside it; an
// arrow, a dot and a dash are the code key's own, in the ink; a sign rain smudged is a grey blot.
// Nothing here names the DOM: the drawing lays each in a group of the look of a thing.

import { SMUDGE } from "../../kinds/cipher/goals.js";
import type { Arrow, Sign } from "../../kinds/cipher/signs.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";

/** The look that paints an arrow, a dot and a dash: the ink of the stage. */
export const SIGN_LOOK = "sign";

/** The look that paints a smudge: a grey that stands out on the stage in either theme. */
export const SMUDGE_LOOK = "smudge";

// One tenth of a unit is finer than a pixel at every size a sign is drawn.
const at = (x: number, y: number) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;

// The outline of an arrow pointing right: a shaft and a head more than three times as wide, so that
// at a sign's least size its head still reads as a point.
const RIGHT: readonly (readonly [number, number])[] = [
  [12, 40],
  [54, 40],
  [54, 16],
  [90, 50],
  [54, 84],
  [54, 60],
  [12, 60],
];

/** Each way an arrow points, as its outline pointing right is turned about the square's middle. */
const TURN: Readonly<Record<Arrow, (x: number, y: number) => readonly [number, number]>> = {
  right: (x, y) => [x, y],
  left: (x, y) => [100 - x, y],
  up: (x, y) => [y, 100 - x],
  down: (x, y) => [100 - y, x],
};

/** An arrow's figure, pointing its way. */
export function arrowFigure(arrow: Arrow): Drawn {
  const turned = RIGHT.map(([x, y]) => at(...TURN[arrow](x, y)));
  return path(SIGN_LOOK, `M${turned.join(" L")} Z`);
}

/** A dot: a round spot in the middle. */
export const DOT: Drawn = circle(SIGN_LOOK, 50, 50, 17);

/** A dash: a bar across the middle, longer than two dots are wide, with round ends. */
export const DASH: Drawn = rect(SIGN_LOOK, 14, 40, 72, 20, 10);

// The blot's edge, as far from its middle at each twelfth of a turn: lobes and dents, so that it
// reads as a spill and never as a shape of the line's.
const BLOT = [42, 34, 45, 32, 28, 29, 44, 30, 46, 33, 27, 28] as const;

/**
 * A sign rain smudged: a grey blot of a sign's size, its edge smoothed through the midpoints of
 * its lobes, and two drops beside it.
 */
export const SMUDGE_FIGURES: readonly Drawn[] = (() => {
  const points = BLOT.map((r, i): [number, number] => {
    const a = (i * Math.PI) / 6;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  });
  const mid = (i: number) => {
    const [x0, y0] = points[i % points.length] as [number, number];
    const [x1, y1] = points[(i + 1) % points.length] as [number, number];
    return at((x0 + x1) / 2, (y0 + y1) / 2);
  };
  const curves = points.map((_, i) => {
    const [x, y] = points[(i + 1) % points.length] as [number, number];
    return `Q${at(x, y)} ${mid(i + 1)}`;
  });
  return [
    path(SMUDGE_LOOK, `M${mid(0)} ${curves.join(" ")} Z`),
    circle(SMUDGE_LOOK, 16, 86, 7),
    circle(SMUDGE_LOOK, 86, 16, 6),
  ];
})();

/** The figures of a sign: a shape of a colour, a digit, an arrow, a dot or a dash. */
export function signFigures(sign: Sign): Drawn[] {
  if ("shape" in sign) return thingFigures(sign);
  if ("digit" in sign) return thingFigures({ card: sign.digit, dots: false });
  if ("arrow" in sign) return [arrowFigure(sign.arrow)];
  return [sign.mark === "dot" ? DOT : DASH];
}

/**
 * A sign of a code by its ID among the scene's signs, or the smudge, "?". An ID the scene lacks,
 * which the kind's reading of the scene refuses, throws: it is no smudge.
 */
export function codedSign(id: string, signs: ReadonlyMap<string, Sign>): Sign | typeof SMUDGE {
  if (id === SMUDGE) return SMUDGE;
  const sign = signs.get(id);
  if (sign === undefined) throw new Error(`no sign "${id}" in the scene`);
  return sign;
}

/** The figures of a sign of a code by its ID among the scene's signs, a smudged one a blot. */
export function codedFigures(id: string, signs: ReadonlyMap<string, Sign>): readonly Drawn[] {
  const sign = codedSign(id, signs);
  return sign === SMUDGE ? SMUDGE_FIGURES : signFigures(sign);
}
