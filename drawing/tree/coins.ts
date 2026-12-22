// A coin of tree as a thing is drawn, in a square of 100 by 100 the drawing scales to a coin's
// size: a disc of brass with its number and no currency's name or sign, larger for 10, 20 and 50
// as the topic draws them; a hidden coin a "?" in the dashed violet ring of an asked thing; and a coin
// taken, the empty ring it leaves in its holder, so a coin taken and a coin left keep their places.
// Its looks are those of a thing, `drawing/things.css`. Nothing here names the DOM.

import { type Coin, HIDDEN } from "../../kinds/tree/coins.js";
import { circle, type Drawn, words } from "../line/shapes.js";

/** The radius of a coin's disc in the square: 48 for a coin of 10, 20 or 50, 40 for the others. */
export const coinRadius = (coin: Coin): number => (coin !== HIDDEN && coin >= 10 ? 48 : 40);

/** A coin's figures, or, where it is taken, the empty ring of its size. */
export function coinFigures(coin: Coin, taken = false): readonly Drawn[] {
  const r = coinRadius(coin);
  if (taken) return [circle("empty", 50, 50, r)];
  if (coin === HIDDEN) return [circle("asked", 50, 50, r), words("asked-sign", 50, 53, 48, "?")];
  const number = String(coin);
  return [
    circle("coin", 50, 50, r),
    circle("coin-rim", 50, 50, r - 7),
    words("coin-value", 50, 52, number.length === 1 ? 46 : 40, number),
  ];
}

/**
 * The hidden coins with a value tried on them: the asked thing's dashed violet ring of a hidden
 * coin's size, the value in it in violet, so a guess reads as a value tried, not a coin shown.
 */
export function guessedFigures(value: number): readonly Drawn[] {
  const number = String(value);
  return [
    circle("asked", 50, 50, coinRadius(HIDDEN)),
    words("asked-sign", 50, 52, number.length === 1 ? 46 : 38, number),
  ];
}
