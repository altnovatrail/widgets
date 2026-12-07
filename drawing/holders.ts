// What a group of things stands in, drawn behind its things as light figures in the group's box,
// shared by every kind that lays a holder — the things of a card in their basket, box, bush, jar,
// plate, pond or tree, a group of bars in its yard, pen, behind its fence, or in any of the others,
// the coins of tree in a hand, a purse or a piggy bank, and the balls of boxes in their jar, box or
// basket —, so one holder is drawn alike wherever a kind lays it, and the same figures in a small
// square are a row's holder at its left. Each figure names the look that paints it, `h-<holder>`
// and `h-<holder>-…`, of `drawing/holders.css`. Nothing here names the DOM: the drawing lays the
// figures.

import type { Holder as BarsHolder } from "../kinds/bars/scene.js";
import type { Look as BagLook } from "../kinds/boxes/scene.js";
import type { Holder as CardsHolder } from "../kinds/cards/scene.js";
import type { HolderLook } from "../kinds/tree/coins.js";
import type { Box } from "./frame.js";
import { circle, type Drawn, path, rect } from "./line/shapes.js";

/** Every holder a kind lays; a holder of coins with no frame, `none`, lays none. */
export type Holder = BarsHolder | BagLook | CardsHolder | Exclude<HolderLook, "none">;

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
 * rails between its posts, a fence of planks that hides what stands behind it, its rails across
 * and its "?" in the middle, an open hand, a purse with its clasp and a piggy bank; none where the
 * group names no holder. A hand's fingers, a purse's clasp and a piggy bank's ears take a band
 * along the top of the box, and its legs one along the bottom, so its coins lie between.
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
    case "hand": {
      // An open hand from above, its coins on the palm: four fingers along the top, a shade darker
      // so they read apart from the palm, and the thumb out at the left. The fingers keep together,
      // a little longer than wide, right of the palm's middle however wide a hand of coins is.
      const finger = Math.min(h / 4, w / 6);
      const thumb = Math.min(w / 6, h / 3);
      const palm = { x: x + thumb / 2, y: y + finger };
      const pitch = Math.min((x + w - palm.x) / 4, (finger * 0.9) / 0.84);
      const from = palm.x + (x + w - palm.x - 4 * pitch) * 0.6;
      return [
        rect(
          "h-hand-edge",
          x,
          round(y + h * 0.3),
          round(thumb + soft),
          round(Math.min(h * 0.4, thumb * 2)),
          round(thumb / 2),
        ),
        ...[0, 1, 2, 3].map((i) =>
          rect(
            "h-hand-edge",
            round(from + i * pitch + pitch * 0.08),
            y,
            round(pitch * 0.84),
            round(finger + soft),
            round(Math.min(pitch * 0.42, finger)),
          ),
        ),
        rect("h-hand", palm.x, palm.y, x + w - palm.x, y + h - palm.y, soft),
      ];
    }
    case "purse": {
      // A purse with its clasp open: the body, the clasp's frame along its top and its two knobs.
      const knob = Math.min(edge, h / 10, w / 10);
      const top = y + 2 * knob;
      return [
        rect("h-purse", x, top, w, y + h - top, soft),
        rect("h-purse-edge", round(x + w * 0.06), top, round(w * 0.88), edge, edge / 2),
        circle("h-purse-edge", round(x + w / 2 - 1.2 * knob), round(y + knob), knob),
        circle("h-purse-edge", round(x + w / 2 + 1.2 * knob), round(y + knob), knob),
      ];
    }
    case "piggy": {
      // A piggy bank from the side, its coins inside its body: two ears on top, two legs below, the
      // snout at the right and the slot on its back.
      const ear = Math.min(h / 6, w / 8);
      const leg = Math.min(h / 8, w / 8);
      const snout = Math.min(w / 10, h / 4);
      const top = y + ear;
      const height = h - ear - leg;
      const ears = [0.5, 0.64].map((at) => {
        const left = round(x + w * at);
        return path(
          "h-piggy",
          `M${left} ${round(top + ear)} L${round(left + ear)} ${round(y)} L${round(left + ear * 2)} ${round(top + ear)} Z`,
        );
      });
      const legs = [0.16, 0.66].map((at) =>
        rect("h-piggy", round(x + w * at), y + h - leg - soft, round(w * 0.1), leg + soft, 1),
      );
      return [
        ...ears,
        ...legs,
        rect("h-piggy", x, top, round(w - snout / 2), height, round(Math.min(height, w) / 2.5)),
        rect(
          "h-piggy-edge",
          x + w - snout * 1.2,
          round(top + height * 0.33),
          snout * 1.2,
          round(height * 0.34),
          round(snout / 2),
        ),
        rect("h-piggy-slot", round(x + w * 0.3), round(top + edge), round(w * 0.2), edge, edge / 2),
      ];
    }
  }
}
