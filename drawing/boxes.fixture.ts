// What the Node tests of the panels' layouts share of boxes: whether one lies within another, and
// whether two overlap, each to a hundredth of a pixel, which a layout's halves and thirds come to.
import type { Box } from "./frame.ts";

/** Whether a box lies within another, to a slack. */
export const within = (inner: Box, outer: Box, slack = 0.01): boolean =>
  inner.x >= outer.x - slack &&
  inner.y >= outer.y - slack &&
  inner.x + inner.width <= outer.x + outer.width + slack &&
  inner.y + inner.height <= outer.y + outer.height + slack;

/** Whether two boxes overlap by more than a hundredth of a pixel. */
export const overlap = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width - 0.01 &&
  b.x < a.x + a.width - 0.01 &&
  a.y < b.y + b.height - 0.01 &&
  b.y < a.y + a.height - 0.01;
