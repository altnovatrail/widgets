// The card of the flat panel of cells, worked out with no DOM: "turn the card a quarter, as clock
// hands go". The card is the whole sheet, square, at the panel's top in cells larger than a sheet's,
// laid as the state says it lies: each square on the square it lies on now, its colour with it, each
// dot, band and sign at the place it lies on now, a sign turned with it. A mirror the scene stands is
// a silver bar along its edge, and ⟳ stands beside the card; a tap on ⟳ turns the card a quarter the
// way clock hands go, and a tap on the mirror shows the card as the mirror does. A turn plays as the
// card turning about its centre, a mirror as the card turning over about its middle line along the
// mirror, each in a piece's time. The parts follow the card: a square's box is the square it lies on.
// The solver's result, the card as the goal's turn or mirror leaves it, lies faded beside the card.
import {
  afterMove,
  CARD,
  type CardAs,
  cardAs,
  type Edge,
  type Lie,
  lieOf,
  upright,
} from "../../kinds/cells/card.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { MIRROR_PART, signMarks, signPart, TURN_PART } from "../../kinds/cells/parts.js";
import { cellName, type Sheet, type State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import {
  aboutPoint,
  cellAt,
  isNode,
  laidQuarters,
  markOn,
  PICTURE_SIZES,
  quartersSaid,
  type SheetDrawn,
  SIGN_SHARE,
  sheetFigures,
} from "./flatPictures.js";
import { SLIDE } from "./tablePieces.js";
import { colorName, flatWords, type Language } from "./text.js";

/** The card's parameters as the kind read them, where the scene allows the card. */
export interface CardOf {
  readonly mirror?: Edge;
}

/** The card a scene allows, with its mirror, or none. */
export function cardOf(scene: Scene): CardOf | undefined {
  const found = scene.operations.find(({ op }) => op.name === CARD);
  return found === undefined ? undefined : (found.options as CardOf);
}

/** How the state's card lies; as the scene gives it where the member is no card. */
export const lieIn = (state: State): Lie => lieOf(state) ?? upright;

/**
 * The card's sizes in CSS px, on one device, as the lesson of mirrors and turns measures them: a
 * square of 56 on a phone, so a card of 2 by 2 is 112 across, and 96 on an iPad; ⟳ 40 by 40 and
 * 48 by 48; the mirror's bar and its gap off the card's edge; the gap between the card and ⟳.
 */
export const CARD_SIZES: Readonly<
  Record<
    Device,
    {
      readonly cell: number;
      readonly turn: number;
      readonly bar: number;
      readonly off: number;
      readonly gap: number;
    }
  >
> = {
  phone: { cell: 56, turn: 40, bar: 8, off: 4, gap: 12 },
  ipad: { cell: 96, turn: 48, bar: 10, off: 6, gap: 16 },
};

/** How far a tap on the mirror reaches across its bar: a target of 24 CSS px. */
export const MIRROR_REACH = 24;

/** The card where it lies: its mirror's bar and the part a tap takes on it, and ⟳. */
export interface CardLaid {
  readonly mirror: { readonly edge: Edge; readonly bar: Box; readonly box: Box } | null;
  readonly turn: Box;
}

/**
 * The room the card keeps across, besides its squares: ⟳ and its gap at one side, and as much at
 * the other so the card stays in the middle, a mirror at either side's bar and gap among them.
 */
export const cardAside = (on: Device): number => {
  const s = CARD_SIZES[on];
  return 2 * (s.turn + s.gap + s.bar + s.off);
};

/** How far the part of a sign or a dot reaches across: a target's 24, or a sign's size. */
export const signReach = (side: number): number => Math.max(MIRROR_REACH, side * SIGN_SHARE);

/**
 * The room the card keeps above or under its squares: a mirror's bar and gap at that edge, or
 * half the part of a sign or a dot on the edge, whichever is more, so that neither passes the
 * panel's top and no state changes the room.
 */
export function cardMargin(card: CardOf, on: Device, edge: "top" | "bottom"): number {
  const s = CARD_SIZES[on];
  return Math.max(card.mirror === edge ? s.bar + s.off : 0, Math.ceil(signReach(s.cell) / 2));
}

/**
 * The mirror and ⟳ about the card's squares: the bar along the mirror's edge, off it by a gap, its
 * part the band 24 across about the bar; ⟳ at the card's right, or at its left where the mirror
 * stands at the right, in the middle of the card's height.
 */
export function cardLayout(card: CardOf, sheet: Box, on: Device): CardLaid {
  const s = CARD_SIZES[on];
  const edge = card.mirror;
  let mirror: CardLaid["mirror"] = null;
  if (edge !== undefined) {
    const across = edge === "left" || edge === "right";
    const bar: Box = across
      ? {
          x: edge === "left" ? sheet.x - s.off - s.bar : sheet.x + sheet.width + s.off,
          y: sheet.y,
          width: s.bar,
          height: sheet.height,
        }
      : {
          x: sheet.x,
          y: edge === "top" ? sheet.y - s.off - s.bar : sheet.y + sheet.height + s.off,
          width: sheet.width,
          height: s.bar,
        };
    const grow = (MIRROR_REACH - s.bar) / 2;
    const box: Box = across
      ? { x: bar.x - grow, y: bar.y, width: MIRROR_REACH, height: bar.height }
      : { x: bar.x, y: bar.y - grow, width: bar.width, height: MIRROR_REACH };
    mirror = { edge, bar, box };
  }
  const beyond = s.gap + (edge === "left" || edge === "right" ? s.bar + s.off : 0);
  const left = edge === "right";
  const turn: Box = {
    x: left ? sheet.x - beyond - s.turn : sheet.x + sheet.width + beyond,
    y: sheet.y + Math.round((sheet.height - s.turn) / 2),
    width: s.turn,
    height: s.turn,
  };
  return { mirror, turn };
}

/** What no state changes of the card: the mirror's silver bar, and ⟳ — a button with its arrow. */
export function cardFigures(laid: CardLaid): readonly Drawn[] {
  const { turn: t, mirror } = laid;
  const [cx, cy, r] = [t.x + t.width / 2, t.y + t.height / 2, t.width * 0.27];
  // Three quarters of a circle from the left round over the top, its head pointing down at the
  // right, as clock hands go.
  const head = t.width * 0.12;
  return [
    ...(mirror === null
      ? []
      : [rect("flat-mirror", mirror.bar.x, mirror.bar.y, mirror.bar.width, mirror.bar.height, 2)]),
    rect("flat-turn", t.x, t.y, t.width, t.height, t.width * 0.25),
    path("flat-turn-arrow", `M${cx} ${cy + r} A${r} ${r} 0 1 1 ${cx + r} ${cy}`),
    path(
      "flat-turn-head",
      `M${cx + r - head} ${cy - head / 2} L${cx + r + head} ${cy - head / 2} L${cx + r} ${cy + head} Z`,
    ),
  ];
}

/** The card's own figures as it lies at a state, on its cells' squares as the layout gives them. */
export const cardShown = (scene: Scene, state: State, cells: readonly Box[]): SheetDrawn =>
  sheetFigures(scene.sheet, cells, lieIn(state));

/**
 * The card's parts, in their order: each square by its cell's name, on the square it lies on now,
 * its label its colour or its quarters' as they lie now; each dot, band or sign by `sign-<n>`, its
 * box a square of 24 about where it lies now; the mirror; ⟳. A square's look says nothing: the
 * card's lie is the panel's to say.
 */
export function cardParts(
  scene: Scene,
  state: State,
  cells: readonly Box[],
  laid: CardLaid,
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  const { sheet } = scene;
  const lie = lieIn(state);
  const squares = cells.flatMap((_, cell): StagePart[] => {
    const box = cells[cellAt(sheet, lie, cell)];
    if (box === undefined || sheet.holes.has(cell)) return [];
    const color = sheet.marks.get(cell)?.color;
    // A square cut by its diagonals is said as it lies now, its top the side at the top.
    const said = color === undefined ? quartersSaid(laidQuarters(sheet, lie, cell), lang) : [];
    return [
      {
        id: cellName(sheet, cell),
        label:
          color !== undefined
            ? w.square(colorName(color, lang))
            : said.length === 0
              ? w.empty
              : said.join(", "),
        look: "",
        box,
      },
    ];
  });
  const side = cells[0]?.width ?? 0;
  const reach = signReach(side);
  // A mark of a number alone is no dot, no sign and no letter, and takes no part.
  const signs = signMarks(sheet).flatMap(({ name, mark, n }): StagePart[] => {
    const label = [
      ...(mark.color === undefined ? [] : [w.mark(colorName(mark.color, lang), isNode(name))]),
      ...(mark.sign === undefined ? [] : [w.signs[mark.sign]]),
      ...(mark.letter === undefined ? [] : [w.letter(mark.letter)]),
    ].join(", ");
    if (label === "") return [];
    return [
      {
        id: signPart(n),
        label,
        look: "",
        box: aboutPoint(markOn(sheet, lie, name, mark, cells), reach),
      },
    ];
  });
  return [
    ...squares,
    ...signs,
    ...(laid.mirror === null
      ? []
      : [{ id: MIRROR_PART, label: w.mirror(laid.mirror.edge), look: "", box: laid.mirror.box }]),
    { id: TURN_PART, label: w.turn, look: w.lie(lie.turn, lie.mirrored), box: laid.turn },
  ];
}

/** The moves of the card's targets: ⟳ turns it a quarter, the mirror shows it as it does. */
export const turnMove: Move = { [CARD]: { turn: "clockwise" } };
export const mirrorMove = (edge: Edge): Move => ({ [CARD]: { mirror: edge } });

/** How long the card turns or turns over, in milliseconds: a piece's time on the table. */
export const CARD_MS = SLIDE;

/**
 * How the card moves from one lie to the next: a turn by so many quarters clockwise, a quarter back
 * where it goes three, or a mirror at the left or the right, which turns it over about its upright
 * middle line, or at the top or the bottom, about its level one; none where it lies as it did, or
 * where no one mirror leads from one to the other, as a lesson's step may lay it.
 */
export type CardMotion = { readonly quarters: number } | { readonly across: boolean } | undefined;

/** The motion from a lie to the next, as a move of the card makes it. */
export function cardMotion(from: Lie, to: Lie): CardMotion {
  if (from.turn === to.turn && from.mirrored === to.mirrored) return undefined;
  if (from.mirrored === to.mirrored) {
    const quarters = (to.turn - from.turn + 4) % 4;
    // Three quarters on are one back, as an undo of a tap on ⟳ takes it.
    return { quarters: quarters === 3 ? -1 : quarters };
  }
  if (afterMove(from, { mirror: "right" }).turn === to.turn) return { across: true };
  if (afterMove(from, { mirror: "bottom" }).turn === to.turn) return { across: false };
  return undefined;
}

/**
 * The transform that lays the card, drawn as it lies at the end, where it stands a share of the way
 * through its motion about its centre: turned back by the quarters still to go, or turned over by
 * the part of the way still to go, edge on half way; none at the end or with no motion.
 */
export function cardTransform(
  motion: CardMotion,
  share: number,
  centre: readonly [number, number],
): string | undefined {
  if (motion === undefined || share >= 1) return undefined;
  const e = eased(share);
  const [cx, cy] = centre;
  if ("quarters" in motion) return `rotate(${-(1 - e) * motion.quarters * 90} ${cx} ${cy})`;
  const s = Math.round((2 * e - 1) * 1000) / 1000;
  const [sx, sy] = motion.across ? [s, 1] : [1, s];
  return `translate(${cx} ${cy}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`;
}

/** The centre of the card's squares. */
export const cardCentre = (sheet: Box): readonly [number, number] => [
  sheet.x + sheet.width / 2,
  sheet.y + sheet.height / 2,
];

/**
 * How the goal asks the card to lie, for the solver's showing of the result, or why there is none
 * to show: the scene lies on the table, `not-seen-flat`; it has no goal, `no-goal`; its goal asks
 * no turn, mirror or option's picture of the card, `no-card`.
 */
export function resultShown(scene: Scene): { readonly result: Lie } | string {
  if (scene.view !== "flat") return "not-seen-flat";
  if (scene.goal === null) return "no-goal";
  if (scene.goal.goal.name !== cardAs.name) return "no-card";
  const asked = scene.goal.options as CardAs;
  // A goal that names an option shows the first way the card lies as its picture shows it.
  const result = "lie" in asked ? asked.lie : asked.lies[0];
  return result === undefined ? "no-card" : { result };
}

/** The part of the card the result shows, faded beside the card. */
export const RESULT_PART = "result";

/**
 * The squares of the card a showing lays faded beside the card: at its side away from ⟳, past the
 * mirror where it stands at that side, by the gap ⟳ keeps, as large as a picture's cells or as the
 * room to the panel's edge allows, its middle level with the card's. No other part lies there, so
 * nothing the learner taps is covered.
 */
export function resultCells(
  laid: CardLaid,
  sheet: Box,
  n: number,
  width: number,
  on: Device,
  edge: number,
): readonly Box[] {
  const s = CARD_SIZES[on];
  const left = laid.turn.x > sheet.x;
  const past = s.gap + (laid.mirror?.edge === (left ? "left" : "right") ? s.bar + s.off : 0);
  const room = left ? sheet.x - past - edge : width - edge - (sheet.x + sheet.width + past);
  const cell = Math.max(1, Math.min(PICTURE_SIZES[on].cell, Math.floor(room / n)));
  const size = cell * n;
  const x = left ? sheet.x - past - size : sheet.x + sheet.width + past;
  const y = sheet.y + Math.round((sheet.height - size) / 2);
  return Array.from({ length: n * n }, (_, i) => ({
    x: x + (i % n) * cell,
    y: y + Math.floor(i / n) * cell,
    width: cell,
    height: cell,
  }));
}

/** The box round the squares of a card. */
const aroundCells = (cells: readonly Box[]): Box => {
  const [first, last] = [cells[0], cells.at(-1)];
  if (first === undefined || last === undefined) return { x: 0, y: 0, width: 0, height: 0 };
  return {
    x: first.x,
    y: first.y,
    width: last.x + last.width - first.x,
    height: last.y + last.height - first.y,
  };
};

/**
 * The card as the goal's lie leaves it, faded on its squares beside the card — its squares, tiles,
 * dots and bands, and its signs — in a dashed frame of the solver's green.
 */
export function resultFigures(sheet: Sheet, cells: readonly Box[], lie: Lie): SheetDrawn {
  const drawn = sheetFigures(sheet, cells, lie);
  const faded = (look: string) => `${look} flat-result`;
  const frame = aroundCells(cells);
  return {
    figures: [
      ...drawn.figures.map((figure) => ({ ...figure, look: faded(figure.look) })),
      rect("flat-result-edge", frame.x, frame.y, frame.width, frame.height, 2),
    ],
    stamps: drawn.stamps.map((stamp) => ({ ...stamp, look: faded(stamp.look) })),
  };
}

/** The part of the card shown faded: its box the card's squares, its label how the goal lays it. */
export function resultPart(cells: readonly Box[], lie: Lie, lang: Language): StagePart {
  const w = flatWords(lang);
  return {
    id: RESULT_PART,
    label: w.result(w.lie(lie.turn, lie.mirrored)),
    look: "",
    box: aroundCells(cells),
  };
}
