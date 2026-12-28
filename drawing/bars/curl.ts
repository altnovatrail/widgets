// The curly brace of a panel of bars, as the path of its curve.
import type { Box } from "../frame.js";

/** A curly brace from one end of its box to the other, its point halfway on the side away from what it counts. */
export function curl({ x, y, width, height }: Box, side: "over" | "under" | "beside"): string {
  // Drawn along an axis, and across it from the strip's side to the point's.
  const beside = side === "beside";
  const [length, deep] = beside ? [height, width] : [width, height];
  const half = deep / 2;
  const r = Math.min(half, length / 4);
  const at = (along: number, across: number): string => {
    if (beside) return `${x + across} ${y + along}`;
    return `${x + along} ${side === "under" ? y + across : y + height - across}`;
  };
  const middle = length / 2;
  return [
    `M${at(0.75, 0)}`,
    `Q${at(0.75, half)} ${at(r, half)}`,
    `L${at(middle - r, half)}`,
    `Q${at(middle, half)} ${at(middle, deep)}`,
    `Q${at(middle, half)} ${at(middle + r, half)}`,
    `L${at(length - r, half)}`,
    `Q${at(length - 0.75, half)} ${at(length - 0.75, 0)}`,
  ].join(" ");
}
