// A pile of leaves of paper on the flat panel of cells, worked out with no DOM: "which leaf was put
// down second". Each leaf lies over its box of the sheet's cells in its shape and colour, a little
// inside the box so that two leaves side by side read apart, on a bare table with no line of a cell,
// and the leaves are drawn from the bottom up, so the picture shows which lies on which as the
// scene's clues say. A leaf is a part and a tap's target by its own shape, not its box: a tap lands
// on the leaf on top there, and the part's outline is what of it is in sight. A tap chooses the
// leaf, or, where the scene asks, lifts it off, puts it in the row of the order or lifts it off
// into the row — a row of places under the sheet, the bottom one first, each with its number, under
// them which end came first, a leaf in it drawn small; a tap on the place filled last takes its
// leaf back. "It cannot be told" lies under them as a button, where the scene lays it and the
// lesson's step does not hide it.
import type { Scene } from "../../kinds/cells/kind.js";
import { leafPart, placePart, UNTOLD_PART } from "../../kinds/cells/parts.js";
import {
  chosenOf,
  type Leaf,
  liftedOf,
  liftsToRow,
  PILE,
  type PileOptions,
  rowOf,
  tapOf,
  UNTOLD,
} from "../../kinds/cells/pile.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, ellipse, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { edgesInSight, inSight } from "./flatSight.js";
import { flatWords, type Language } from "./text.js";

/** The scene's pile, where it allows one. */
export const pileOf = (scene: Scene): PileOptions | undefined =>
  scene.operations.find(({ op }) => op.name === PILE)?.options as PileOptions | undefined;

/**
 * The sizes of the row of places and of "It cannot be told", in CSS px, on one device: a place's
 * side, the gap between two, the room of its number under it and of the row's caption under the
 * numbers, with the caption's type, and the button's height, width and type; and how tall the table
 * may stand, over which its cells are smaller, so that the row stays in sight under it. Six places
 * of 40 with gaps of 8 are 280 wide, the phone's sheet of seven cells.
 */
export const PILE_SIZES: Readonly<
  Record<
    Device,
    {
      readonly place: number;
      readonly gap: number;
      readonly number: number;
      readonly caption: number;
      readonly said: number;
      readonly button: number;
      readonly wide: number;
      readonly type: number;
      readonly table: number;
    }
  >
> = {
  phone: {
    ...{ place: 40, gap: 8, number: 18, caption: 18, said: 12 },
    ...{ button: 40, wide: 200, type: 15, table: 240 },
  },
  ipad: {
    ...{ place: 48, gap: 12, number: 22, caption: 22, said: 14 },
    ...{ button: 48, wide: 240, type: 17, table: 340 },
  },
};

/** The corners of the table the leaves lie on, in CSS px. */
const TABLE_R = 8;

/** The most a cell's side is on a pile's sheet of rows, by how tall the table may stand. */
export const pileCell = (rows: number, on: Device): number =>
  Math.floor(PILE_SIZES[on].table / rows);

/** The table a pile lies on: the whole of its sheet, with no cell drawn. */
export const tableFigure = (sheet: Box): Drawn =>
  rect("flat-table", sheet.x, sheet.y, sheet.width, sheet.height, TABLE_R);

/** How far a leaf stands inside its box of cells, in CSS px, and its corners' radius. */
export const LEAF_INSET = 3;
const LEAF_R = 3;

/** How many sides a circle's leaf has as a polygon a tap is tried against. */
const ROUND = 32;

/** A leaf where it lies: its part, its box on the stage and its shape, a convex polygon. */
export interface LaidLeaf {
  readonly leaf: Leaf;
  readonly part: string;
  readonly box: Box;
  readonly shape: readonly Point[];
}

export interface PileLaid {
  /** The leaves in the scene's order. */
  readonly leaves: readonly LaidLeaf[];
  /** The leaves' indexes in the order they are drawn, the bottom one first. */
  readonly order: readonly number[];
  /** The places of the row, the bottom one first; none where the scene has no row. */
  readonly places: readonly Box[];
  /** The room of a place's number under it. */
  readonly number: number;
  /** Which end of the row came first, said under the numbers: its room and its type; none with no row. */
  readonly caption: { readonly box: Box; readonly type: number } | null;
  /** "It cannot be told", where the scene lays it. */
  readonly untold: Box | null;
  readonly type: number;
  /** Where the pile's room under the sheet ends. */
  readonly bottom: number;
}

/**
 * The leaves in an order they may lie in from the bottom: each after every leaf it lies on, two
 * that neither lies on in the scene's order. A drawing lays them so.
 */
function bottomUp(pile: PileOptions): readonly number[] {
  const order: number[] = [];
  const placed = new Set<number>();
  while (order.length < pile.leaves.length) {
    const next = pile.leaves.findIndex(
      (_, i) =>
        !placed.has(i) && pile.on.every(([upper, lower]) => upper !== i || placed.has(lower)),
    );
    // A pile whose clues fit no order is refused by its goal; the drawing then lays the rest as given.
    const at = next === -1 ? pile.leaves.findIndex((_, i) => !placed.has(i)) : next;
    order.push(at);
    placed.add(at);
  }
  return order;
}

/** A leaf's shape within its box, clockwise from its top. */
export function leafShape(shape: string, b: Box): readonly Point[] {
  const [x0, y0, x1, y1] = [b.x, b.y, b.x + b.width, b.y + b.height];
  const [cx, cy] = [b.x + b.width / 2, b.y + b.height / 2];
  if (shape === "circle") {
    return Array.from({ length: ROUND }, (_, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / ROUND;
      return { x: cx + (b.width / 2) * Math.cos(a), y: cy + (b.height / 2) * Math.sin(a) };
    });
  }
  if (shape === "diamond") {
    return [
      { x: cx, y: y0 },
      { x: x1, y: cy },
      { x: cx, y: y1 },
      { x: x0, y: cy },
    ];
  }
  if (shape === "hexagon") {
    const q = b.width / 4;
    return [
      { x: x0 + q, y: y0 },
      { x: x1 - q, y: y0 },
      { x: x1, y: cy },
      { x: x1 - q, y: y1 },
      { x: x0 + q, y: y1 },
      { x: x0, y: cy },
    ];
  }
  if (shape === "triangle") {
    return [
      { x: cx, y: y0 },
      { x: x1, y: y1 },
      { x: x0, y: y1 },
    ];
  }
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}

/** The box of a leaf's cells on the stage, a little inside them. */
function leafBox(leaf: Leaf, cells: readonly Box[], cols: number): Box {
  const first = cells[leaf.rows[0] * cols + leaf.cols[0]] as Box;
  const last = cells[leaf.rows[1] * cols + leaf.cols[1]] as Box;
  return {
    x: first.x + LEAF_INSET,
    y: first.y + LEAF_INSET,
    width: last.x + last.width - first.x - 2 * LEAF_INSET,
    height: last.y + last.height - first.y - 2 * LEAF_INSET,
  };
}

/**
 * The pile laid on the sheet's cells, and under the sheet from a height down its row of places,
 * each number under its place and the row's caption under the numbers, and "It cannot be told"
 * under them unless a lesson's step hides it, all centred on a panel of a width.
 */
export function pileLayout(
  pile: PileOptions,
  cells: readonly Box[],
  cols: number,
  width: number,
  top: number,
  on: Device,
  hidden = false,
): PileLaid {
  const s = PILE_SIZES[on];
  const leaves = pile.leaves.map((leaf): LaidLeaf => {
    const box = leafBox(leaf, cells, cols);
    return { leaf, part: leafPart(leaf.id), box, shape: leafShape(leaf.shape, box) };
  });
  const n = pile.row === true ? pile.leaves.length : 0;
  const left = Math.floor((width - (n * s.place + (n - 1) * s.gap)) / 2);
  const places = Array.from(
    { length: n },
    (_, i): Box => ({ x: left + i * (s.place + s.gap), y: top, width: s.place, height: s.place }),
  );
  const numbered = top + s.place + s.number;
  const caption =
    n === 0 ? null : { box: { x: 0, y: numbered, width, height: s.caption }, type: s.said };
  const rowEnd = n === 0 ? top : numbered + s.caption;
  const untold =
    pile.untold === true && !hidden
      ? {
          x: Math.floor((width - s.wide) / 2),
          y: n === 0 ? top : rowEnd + s.gap,
          width: s.wide,
          height: s.button,
        }
      : null;
  return {
    leaves,
    order: bottomUp(pile),
    places,
    number: s.number,
    caption,
    untold,
    type: s.type,
    bottom: untold === null ? rowEnd : untold.y + untold.height,
  };
}

/** A leaf's figure in a look: its shape, a circle as an ellipse and a rectangle a little round. */
function leafFigure(look: string, leaf: Leaf, b: Box, shape: readonly Point[]): Drawn {
  if (leaf.shape === "circle") {
    return ellipse(look, b.x + b.width / 2, b.y + b.height / 2, b.width / 2, b.height / 2);
  }
  if (leaf.shape === "rectangle" || leaf.shape === "square") {
    return rect(look, b.x, b.y, b.width, b.height, LEAF_R);
  }
  const d = shape.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
  return path(look, `${d} Z`);
}

/** How far a leaf drawn in a place stands inside it, in CSS px. */
const PLACE_INSET = 6;

/** A leaf drawn small in a place of the row, its shape in the place's middle as its box is. */
function placed(leaf: Leaf, place: Box): Drawn {
  const [w, h] = [leaf.cols[1] - leaf.cols[0] + 1, leaf.rows[1] - leaf.rows[0] + 1];
  const room = place.width - 2 * PLACE_INSET;
  const unit = room / Math.max(w, h);
  const box = {
    x: place.x + (place.width - w * unit) / 2,
    y: place.y + (place.height - h * unit) / 2,
    width: w * unit,
    height: h * unit,
  };
  return leafFigure(`flat-leaf ${leaf.color}`, leaf, box, leafShape(leaf.shape, box));
}

/**
 * What the pile lays that no state changes: each place of the row, dashed, with its number under
 * it, and the button of "It cannot be told", whose words the drawing writes in its language.
 */
export function pileFigures(laid: PileLaid): readonly Drawn[] {
  return [
    ...laid.places.flatMap((box, i) => [
      rect("flat-place", box.x, box.y, box.width, box.height, 4),
      words(
        "flat-place-number",
        box.x + box.width / 2,
        box.y + box.height + laid.number / 2,
        Math.round(laid.number * 0.7),
        String(i + 1),
      ),
    ]),
    ...(laid.untold === null
      ? []
      : [
          rect(
            "flat-untold",
            laid.untold.x,
            laid.untold.y,
            laid.untold.width,
            laid.untold.height,
            laid.untold.height / 2,
          ),
        ]),
  ];
}

/** The words the pile writes in a language: the row's caption, and "It cannot be told" on its button. */
export function pileWords(laid: PileLaid | null, lang: Language): readonly Drawn[] {
  const w = flatWords(lang);
  const middle = (look: string, b: Box, type: number, said: string): Drawn =>
    words(look, b.x + b.width / 2, b.y + b.height / 2, type, said);
  return [
    ...(laid === null || laid.caption === null
      ? []
      : [middle("flat-row-caption", laid.caption.box, laid.caption.type, w.rowCaption)]),
    ...(laid === null || laid.untold === null
      ? []
      : [middle("flat-untold-words", laid.untold, laid.type, w.untold)]),
  ];
}

/** The leaves still lying at a state, from the bottom up. */
const lying = (pile: PileOptions, laid: PileLaid, state: State | undefined): readonly number[] => {
  const lifted = state === undefined ? new Set<number>() : liftedOf(pile, state);
  return laid.order.filter((i) => !lifted.has(i));
};

/** What a state lays of the pile: the leaves lying, from the bottom up, and each leaf of the row. */
export function pileShown(pile: PileOptions, laid: PileLaid, state: State): readonly Drawn[] {
  const row = rowOf(pile, state);
  return [
    ...lying(pile, laid, state).flatMap((i) => {
      const at = laid.leaves[i];
      return at === undefined
        ? []
        : [leafFigure(`flat-leaf ${at.leaf.color}`, at.leaf, at.box, at.shape)];
    }),
    ...row.flatMap((i, place) => {
      const leaf = pile.leaves[i ?? -1];
      const box = laid.places[place];
      return leaf === undefined || box === undefined ? [] : [placed(leaf, box)];
    }),
  ];
}

/** The shapes lying over a leaf, by its index, among the leaves still lying, from the bottom up. */
const shapesOver = (laid: PileLaid, still: readonly number[], i: number) =>
  still.slice(still.indexOf(i) + 1).map((j) => laid.leaves[j]?.shape ?? []);

/** The look of the band under a leaf's ring or mark, which parts it from a leaf of its colour. */
const LEAF_HALO = "flat-leaf-halo";

/** The look of the ring of the leaf chosen. */
export const LEAF_CHOSEN = "flat-leaf-chosen";

/** How many rings of a leaf are drawn at once, each wider under the one after it. */
const RINGS = 3;

/**
 * Rings of a leaf by their looks along the edges of what of it is in sight, each on its band and
 * the last the innermost, so that a mark leaves the ring of the leaf chosen to be seen round it.
 */
export function leafRings(
  looks: readonly string[],
  loops: readonly (readonly Point[])[],
): readonly Drawn[] {
  if (loops.length === 0) return [];
  const d = loops.map((loop) => `M${loop.map(({ x, y }) => `${x} ${y}`).join(" L")} Z`).join(" ");
  const drawn = [...new Set(looks)].slice(-RINGS);
  return drawn.flatMap((look, i) => {
    const under = drawn.length - 1 - i;
    const wide = under === 0 ? "" : ` wide-${under}`;
    return [path(`${LEAF_HALO}${wide}`, d), path(`${look}${wide}`, d)];
  });
}

/**
 * The edges of what of each leaf lying on the table is in sight, by its part, read off the parts
 * the panel lays: a leaf lifted off or hidden whole, which has no outline, hides nothing that the
 * leaves over it do not.
 */
export function leafEdges(
  laid: PileLaid,
  parts: readonly StagePart[],
): ReadonlyMap<string, readonly (readonly Point[])[]> {
  const seen = new Set(parts.flatMap((p) => (p.outline === undefined ? [] : [p.id])));
  const still = laid.order.filter((i) => seen.has(laid.leaves[i]?.part ?? ""));
  return new Map(
    still.map((i) => {
      const at = laid.leaves[i] as LaidLeaf;
      return [at.part, edgesInSight(at.shape, shapesOver(laid, still, i))] as const;
    }),
  );
}

/** The ring of the leaf chosen round what of it is in sight, never over a leaf on it, or of "It cannot be told" round its button. */
export function pileRing(pile: PileOptions, laid: PileLaid, state: State): readonly Drawn[] {
  const chosen = chosenOf(pile, state);
  const still = lying(pile, laid, state);
  const at = laid.leaves[chosen];
  if (at !== undefined && still.includes(chosen)) {
    return leafRings([LEAF_CHOSEN], edgesInSight(at.shape, shapesOver(laid, still, chosen)));
  }
  const b = laid.untold;
  return state[PILE] === UNTOLD && b !== null
    ? [rect("flat-chosen", b.x - 3, b.y - 3, b.width + 6, b.height + 6, b.height / 2 + 3)]
    : [];
}

/** A tap's target of the pile: its part, its box, the shape it is tried against, and its move. */
export interface PileTarget {
  readonly id: string;
  readonly box: Box;
  readonly shape?: readonly Point[];
  readonly move: { readonly pile: { readonly [tap: string]: string } };
}

/**
 * What a tap may land on of the pile at a state, or at its start where none is given: each leaf
 * still lying, the top one first, so that a tap where two lie lands on the upper; the place of the
 * row filled last, which takes its leaf back or lays it on the pile again, and each other filled,
 * which the rules refuse; and "It cannot be told".
 */
export function pileTargets(
  pile: PileOptions,
  laid: PileLaid,
  state: State | undefined,
): readonly PileTarget[] {
  const tap = tapOf(pile);
  const leaves = [...lying(pile, laid, state)].reverse().flatMap((i): PileTarget[] => {
    const at = laid.leaves[i];
    return at === undefined
      ? []
      : [{ id: at.part, box: at.box, shape: at.shape, move: { pile: { [tap]: at.leaf.id } } }];
  });
  const row = state === undefined ? [] : rowOf(pile, state);
  const places = row.flatMap((i, place): PileTarget[] => {
    const box = laid.places[place];
    const id = pile.leaves[i ?? -1]?.id;
    const move = { pile: { [liftsToRow(pile) ? "lift" : "row"]: id ?? "" } };
    return box === undefined || id === undefined ? [] : [{ id: placePart(place + 1), box, move }];
  });
  const untold: PileTarget[] =
    laid.untold === null
      ? []
      : [{ id: UNTOLD_PART, box: laid.untold, move: { pile: { leaf: UNTOLD } } }];
  return [...leaves, ...places, ...untold];
}

/**
 * The pile's parts in their order: each leaf in the scene's order, its label its colour, its shape
 * and which leaves still lying it lies on and under, its look that it is chosen, lifted off, in the
 * row at its place, or the answer the tutor shows, its outline what of it is in sight — a leaf
 * lifted into the row has its place's box —; each place of the row, its look the leaf in it; and
 * "It cannot be told", its look that it is chosen or the answer.
 */
export function pileParts(
  pile: PileOptions,
  laid: PileLaid,
  state: State,
  lang: Language,
  answer?: string,
): readonly StagePart[] {
  const w = flatWords(lang);
  const lifted = liftedOf(pile, state);
  const row = rowOf(pile, state);
  const chosen = chosenOf(pile, state);
  const still = lying(pile, laid, state);
  const name = (leaf: Leaf) => w.leaf(leaf.color, leaf.shape);
  // The leaves still lying that a leaf still lying lies on, or that lie on it, as the clues say.
  const named = (i: number, mine: 0 | 1): readonly string[] =>
    pile.on.flatMap((pair) => {
      const other = pair[mine === 0 ? 1 : 0];
      const leaf = pile.leaves[other];
      const lies = pair[mine] === i && !lifted.has(i) && !lifted.has(other);
      return lies && leaf !== undefined ? [name(leaf)] : [];
    });
  const leaves = laid.leaves.map((at, i): StagePart => {
    const outline = still.includes(i) ? inSight(at.shape, at.box, shapesOver(laid, still, i)) : [];
    const place = row.indexOf(i);
    const [below, above] = [named(i, 0), named(i, 1)];
    return {
      id: at.part,
      // The leaves round it stand in the label, not the look: the look is the leaf's own, and a
      // leaf lifted off another changes no highlight of that one.
      label: [
        name(at.leaf),
        ...(below.length === 0 ? [] : [w.liesOn(below)]),
        ...(above.length === 0 ? [] : [w.liesUnder(above)]),
      ].join(", "),
      look: [
        ...(i === chosen ? [w.chosen] : []),
        ...(lifted.has(i) && place === -1 ? [w.lifted] : []),
        ...(place === -1 ? [] : [w.inRow(place + 1)]),
        ...(at.part === answer ? [w.answer] : []),
      ].join(", "),
      box: (lifted.has(i) ? laid.places[place] : undefined) ?? at.box,
      ...(outline.length === 0 ? {} : { outline }),
    };
  });
  const places = laid.places.map((box, place): StagePart => {
    const leaf = pile.leaves[row[place] ?? -1];
    return {
      id: placePart(place + 1),
      label: w.place(place + 1),
      look: leaf === undefined ? w.empty : name(leaf),
      box,
    };
  });
  const untold: StagePart[] =
    laid.untold === null
      ? []
      : [
          {
            id: UNTOLD_PART,
            label: w.untold,
            look: [
              ...(state[PILE] === UNTOLD ? [w.chosen] : []),
              ...(answer === UNTOLD_PART ? [w.answer] : []),
            ].join(", "),
            box: laid.untold,
          },
        ];
  return [...leaves, ...places, ...untold];
}
