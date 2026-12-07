// What a group of things stands in, drawn behind its things as light figures in the group's box,
// shared by every kind that lays a holder — the things of a card in their basket, box, bush, jar,
// plate, pond or tree, a group of bars in its yard, pen, behind its fence, or in any of the others —
// so one holder is drawn alike wherever a kind lays it, and the same figures in a small square are a
// row's holder at its left. Each figure names the look that paints it, `h-<holder>` and
// `h-<holder>-…`, of `drawing/holders.css`. Nothing here names the DOM: the drawing lays the figures.

import type { Holder as BarsHolder } from "../kinds/bars/scene.js";
import type { Holder as CardsHolder } from "../kinds/cards/scene.js";
import type { Box } from "./frame.js";
import { type Drawn, path, rect } from "./line/shapes.js";

/** Every holder a kind lays. */
export type Holder = BarsHolder | CardsHolder;

/** The sizes a holder takes from its kind's layout, in stage pixels. */
export interface HolderSizes {
  /** The width of a rim, a lid, a rail or a ground's edge. */
  readonly edge: number;
  /** How far a tree's trunk reaches below its crown, inside the box. */
  readonly trunk: number;
}

const round = (value: number): number => Math.round(value * 10) / 10;

// A fence's planks with their pointed tops, side by side across a box with a hair between two and
// none at its ends: as many as keep each plank about a quarter of the fence's height wide, two at
// least.
function planks(box: Box, edge: number): string {
  const { x, y, width: w, height: h } = box;
  const count = Math.max(2, Math.round(w / Math.max(4 * edge, h / 4)));
  const pitch = w / count;
  const hair = Math.min(1.5, pitch / 6);
  const point = Math.min(pitch / 2, h / 5);
  return Array.from({ length: count }, (_, i) => {
    const left = round(x + i * pitch + (i === 0 ? 0 : hair / 2));
    const right = round(x + (i + 1) * pitch - (i === count - 1 ? 0 : hair / 2));
    const bottom = round(y + h);
    return `M${left} ${bottom} L${left} ${round(y + point)} L${round((left + right) / 2)} ${round(y)} L${right} ${round(y + point)} L${right} ${bottom} Z`;
  }).join(" ");
}

/**
 * A holder's figures behind its things in their box, back to front: a basket wider at its rim, a
 * box with its lid's edge, a green bush, a jar with its lid, a plate with its rim, a pond, a tree's
 * crown with its trunk below it, a yard of grass with its ground along the bottom, a pen of two
 * rails between its posts, and a fence of planks that hides what stands behind it, its rails across
 * and its "?" in the middle; none where the group names no holder.
 */
export function holderFigures(
  holder: Holder | null,
  box: Box,
  sizes: HolderSizes,
): readonly Drawn[] {
  if (holder === null) return [];
  const { x, y, width: w, height: h } = box;
  // A rim, a rail or a ground keeps within a small box, as a row's holder at its left is.
  const edge = Math.min(sizes.edge, h / 4, w / 4);
  // Soft corners, not round ends: a holder of lines of things keeps its corners behind its cards.
  const soft = Math.min(16, Math.min(w, h) / 4);
  switch (holder) {
    case "basket": {
      const inset = round(Math.min(w * 0.06, 10));
      return [
        path(
          "h-basket",
          `M${round(x)} ${round(y)} L${round(x + w)} ${round(y)} L${round(x + w - inset)} ${round(y + h)} L${round(x + inset)} ${round(y + h)} Z`,
        ),
        rect("h-basket-edge", x, y, w, edge, edge / 2),
      ];
    }
    case "box":
      return [rect("h-box", x, y, w, h, 2), rect("h-box-edge", x, y, w, edge, 2)];
    case "bush":
      return [rect("h-bush", x, y, w, h, soft)];
    case "jar":
      return [rect("h-jar", x, y, w, h, Math.min(12, soft)), rect("h-jar-edge", x, y, w, edge, 2)];
    case "plate":
      return [
        rect("h-plate", x, y, w, h, soft),
        rect(
          "h-plate-edge",
          x + edge,
          y + edge,
          w - 2 * edge,
          h - 2 * edge,
          Math.max(0, soft - edge),
        ),
      ];
    case "pond":
      return [rect("h-pond", x, y, w, h, soft)];
    case "tree": {
      const trunk = Math.min(sizes.trunk, h / 3);
      const crown = h - trunk;
      const stem = Math.max(6, round(w * 0.14));
      return [
        rect("h-tree-edge", x + (w - stem) / 2, y + crown - edge, stem, trunk + edge, 1),
        rect("h-tree", x, y, w, crown, Math.min(16, Math.min(w, crown) / 4)),
      ];
    }
    case "yard":
      return [
        rect("h-yard", x, y, w, h, soft),
        rect("h-yard-edge", x, y + h - 2 * edge, w, 2 * edge, Math.min(soft, edge)),
      ];
    case "pen": {
      // The rails lie behind the things, at a third and two thirds of the pen's height.
      const rails = [1, 2].map((n) => round(y + (h * n) / 3 - edge / 2));
      return [
        rect("h-pen", x, y, w, h, Math.min(4, soft)),
        ...rails.map((top) => rect("h-pen-edge", x, top, w, edge, edge / 2)),
        rect("h-pen-edge", x, y, 1.5 * edge, h, edge / 2),
        rect("h-pen-edge", x + w - 1.5 * edge, y, 1.5 * edge, h, edge / 2),
      ];
    }
    case "fence": {
      const ask = round(Math.min(h * 0.55, w * 0.6));
      return [
        path("h-fence", planks(box, edge)),
        ...[0.4, 0.8].map((at) =>
          rect("h-fence-edge", x, round(y + h * at - edge / 2), w, edge, 0),
        ),
        {
          el: "text",
          look: "h-fence-ask",
          x: round(x + w / 2),
          y: round(y + h * 0.55),
          size: ask,
          text: "?",
        },
      ];
    }
  }
}
