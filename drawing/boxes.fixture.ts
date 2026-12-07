// What the Node tests of the panels share: whether one box lies within another, and whether two
// overlap, each to a hundredth of a pixel, which a layout's halves and thirds come to; and how far
// two colours of a look stand apart, by WCAG 2.2's contrast ratio.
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

// The relative luminance of a colour of the look, #rrggbb, by WCAG 2.2's formula.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast ratio of two colours of the look, #rrggbb, from 1 to 21. */
export const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * A look's light theme and its dark one — its text before `:root[data-theme="dark"]` and after —,
 * each read for a token's colour, #rrggbb, by the token's name.
 */
export function themes(css: string): readonly ((token: string) => string)[] {
  const parts = css.split(':root[data-theme="dark"]');
  if (parts.length !== 2) throw new Error("a look with one dark theme after its light one");
  return parts.map((theme) => (token: string) => {
    const found = theme.match(new RegExp(`(?<![\\w-])${token}: (#[0-9a-f]{6});`));
    if (found === null) throw new Error(`no colour of ${token}`);
    return found[1] as string;
  });
}
