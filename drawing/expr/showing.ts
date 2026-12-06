// What the panel of expr shows of the state beside the chain itself, worked out with no DOM: the
// cards put on places, the card chosen, and a fork's supposition run through the chain with the
// part it breaks at; every part with its label and what it shows of the state; the words a state
// writes on the places — a card put there, the "?" of a place asked while nothing covers it, a
// supposition's numbers faded, and over them what a showing of the solver writes there —; and the
// marks on parts — the part a supposition breaks at, the card chosen, the place chosen, a lesson's
// parts and its next tap, the tutor's highlights and the keys' cursor —, each round its part at a
// distance of its own, so that all show at once. The layout reads no state, so a mark lies over the
// panel and no part moves.
import { ASKED, type Card, cardPart, opPart, type Run, tilePart } from "../../kinds/expr/chain.js";
import { chosenOf, filledOf, type Move, type State, supposition } from "../../kinds/expr/kind.js";
import type { Scene } from "../../kinds/expr/scene.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { type Drawn, words } from "../line/shapes.js";
import { allMarks, type Mark } from "../solver.js";
import { type LaidPlace, type Layout, type PanelPart, panelParts } from "./layout.js";
import { holdsWords, type Language, opWritten, said } from "./text.js";

/** What a state shows on the panel: the cards on places, the card chosen, and a supposition. */
export interface Held {
  readonly filled: ReadonlyMap<string, Card>;
  readonly chosen: Card | null;
  readonly supposed: (Run & { readonly number: number }) | null;
}

/** What a state of a scene holds. */
export function heldOf(scene: Scene, state: State): Held {
  return {
    filled: filledOf(scene, state),
    chosen: chosenOf(scene, state),
    supposed: supposition(scene, state),
  };
}

/**
 * The number a supposition lays on each tile the scene does not give, by the tile's part: the tile
 * in and each tile the run reaches; a given tile keeps its own number.
 */
function supposedTiles(scene: Scene, held: Held): ReadonlyMap<string, number> {
  const run = held.supposed;
  if (run === null || scene.mode !== "chain") return new Map();
  return new Map(
    run.tiles.flatMap((n, i) =>
      n === null || typeof scene.tiles[i] === "number" ? [] : [[tilePart(i + 1), n] as const],
    ),
  );
}

/** A part as the panel reports it: its layout's, with what it shows of the state. */
export interface ShownPart extends PanelPart {
  readonly look: string;
}

/**
 * Every part in its layout's order, with its label and what it shows of the state: a place the card
 * it holds, a tile the number a supposition lays on it, the part it breaks at that it does, a card
 * of the box that it is chosen; every other part nothing.
 */
export function shownParts(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
): readonly ShownPart[] {
  const held = heldOf(scene, state);
  const w = said(lang);
  const looks = new Map<string, string>();
  for (const [part, card] of held.filled) looks.set(part, holdsWords(card, lang));
  for (const [part, n] of supposedTiles(scene, held)) {
    if (!held.filled.has(part)) looks.set(part, `${w.supposed} ${n}`);
  }
  const ring = held.supposed?.ring ?? null;
  if (ring !== null) looks.set(ring, [looks.get(ring), w.breaks].filter(Boolean).join(", "));
  if (held.chosen !== null) looks.set(cardPart(held.chosen), w.chosen);
  return panelParts(scene, l, lang).map((p) => ({ ...p, look: looks.get(p.id) ?? "" }));
}

/** What a screen reader is told of the part the keys' cursor reaches: its label, and its look. */
export function cursorSaid(part: ShownPart | undefined): string {
  return part === undefined ? "" : [part.label, part.look].filter((w) => w !== "").join(", ");
}

/**
 * What a showing of the solver writes on a place to fill: a card, and whether it is the run's, the
 * turned machine's or the answer's.
 */
export interface Laid {
  readonly card: Card;
  readonly look: "run" | "turned" | "answer";
}

/** A card as the panel writes it: a number's digits, an operation with a true minus. */
const cardWritten = (card: Card): string =>
  typeof card === "number" ? String(card) : opWritten(Number(card));

/**
 * The words a state writes on the places, each centred on its place: a card put there in the ink;
 * a supposition's number on a tile it reaches, faded; the "?" of a place asked, in the marks'
 * violet, where neither covers it. A given number or operation is the layout's. What a showing of
 * the solver lays on a place is written in their stead, in the solver's green, the run's fainter:
 * it covers a wrong card, and a place that holds the showing's card already is left as it is.
 */
export function written(
  scene: Scene,
  held: Held,
  l: Layout,
  shown: ReadonlyMap<string, Laid> = new Map(),
): readonly Drawn[] {
  const c = l.chain;
  if (scene.mode !== "chain" || c === null) return [];
  const supposed = supposedTiles(scene, held);
  const on = (place: LaidPlace, look: string, text: string): Drawn =>
    words(
      look,
      place.box.x + place.box.width / 2,
      place.box.y + place.box.height / 2,
      c.font,
      text,
    );
  const out: Drawn[] = [];
  for (const place of [...l.tiles, ...l.ops, ...l.turned]) {
    const card = held.filled.get(place.id);
    const laid = shown.get(place.id);
    if (laid !== undefined && laid.card !== card) {
      out.push(on(place, `shown ${laid.look}`, cardWritten(laid.card)));
      continue;
    }
    if (card !== undefined) {
      out.push(on(place, "filled", cardWritten(card)));
      continue;
    }
    const n = supposed.get(place.id);
    if (n !== undefined) {
      out.push(on(place, "supposed", String(n)));
      continue;
    }
    const asked =
      place.id === tilePart(place.n)
        ? scene.tiles[place.n - 1] === ASKED
        : place.id === opPart(place.n) && scene.ops[place.n - 1] === null;
    if (asked) out.push(on(place, "asked", "?"));
  }
  return out;
}

/**
 * The parts a move acts on, as a tap makes it: the place it fills and the card put there, or the
 * card it chooses. A supposition is a fork's option, no tap's, and marks no part.
 */
export function tapped(stage: { readonly move: Move }): readonly string[] {
  const move = stage.move as Readonly<Record<string, unknown>>;
  const fill = move.fill as { readonly at?: unknown; readonly card?: unknown } | undefined;
  if (typeof fill?.at === "string" && isCard(fill.card)) return [fill.at, cardPart(fill.card)];
  if (isCard(move.choose)) return [cardPart(move.choose)];
  return [];
}

const isCard = (value: unknown): value is Card =>
  typeof value === "number" || typeof value === "string";

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the part a
 * supposition breaks at, the card chosen, the place chosen; a lesson's parts, its next tap where
 * the step shows the best path, the tutor's highlights and the keys' cursor.
 */
export function panelMarks(
  held: Held,
  place: string | null,
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  const ring = held.supposed?.ring ?? null;
  return [
    ...(ring === null ? [] : [{ id: ring, kind: "break" }]),
    ...(held.chosen === null ? [] : [{ id: cardPart(held.chosen), kind: "chosen" }]),
    ...(place === null ? [] : [{ id: place, kind: "picked" }]),
    ...allMarks(tapped, lesson, undefined, highlights, cursor),
  ];
}

/**
 * How far out from its part each kind of mark is drawn, each past the stroke of the one inside it,
 * so that every one shows at once: the card chosen and the place chosen hug their part, as the tint
 * of the card that answers does under the ring of the card chosen, the ring of a supposition and
 * the keys' cursor outside them, the tutor's and the lesson's farther out.
 */
const OUT: Readonly<Record<string, number>> = {
  answer: 2,
  chosen: 2,
  picked: 2,
  break: 4,
  cursor: 5,
  highlight: 8,
  lesson: 11,
  hint: 14,
};

/**
 * The rectangle a mark is drawn on, round its part's box, with its corners' radius. A card's cells
 * touch one another, so its marks are drawn 4 CSS px further in, the card chosen within its cell.
 */
export function markBox(id: string, box: Box, kind: string): Box & { readonly r: number } {
  const card = id.startsWith("box-");
  const out = (OUT[kind] ?? 6) - (card ? 4 : 0);
  return {
    x: box.x - out,
    y: box.y - out,
    width: box.width + 2 * out,
    height: box.height + 2 * out,
    r: Math.max(2, 6 + out),
  };
}

/** Half the widest stroke of a mark, which keeps it inside the panel's edge. */
const HALF_STROKE = 1.5;

/**
 * A mark's rectangle kept within the panel, half its stroke inside each edge: the chain fills a
 * phone's panel to 5 CSS px of its sides, so a ring round its first or last tile, drawn farther
 * out, would else lose the side past the edge.
 */
export function inPanel(
  m: Box & { readonly r: number },
  panel: { readonly width: number; readonly height: number },
): Box & { readonly r: number } {
  const x = Math.max(m.x, HALF_STROKE);
  const y = Math.max(m.y, HALF_STROKE);
  const right = Math.min(m.x + m.width, panel.width - HALF_STROKE);
  const bottom = Math.min(m.y + m.height, panel.height - HALF_STROKE);
  return { x, y, width: right - x, height: bottom - y, r: m.r };
}

/** The boxes of every part, by its ID, for the marks and the camera. */
export function partBoxes(scene: Scene, l: Layout, lang: Language): ReadonlyMap<string, Box> {
  return new Map(panelParts(scene, l, lang).map((p) => [p.id, p.box]));
}
