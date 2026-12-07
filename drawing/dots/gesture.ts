// What the learner's touch and keys mean on the panel of dots, with no DOM: a touch that starts
// and ends on the same target is a tap there, and each target plays one move. A piece, anywhere in
// its shape, plays pick, which shades it or lets it go, where the layout lets a finger tap every
// piece; a band, anywhere in its shape, plays check of that band alone, which lays its sides and
// corners in place of any band checked before, or lets it go where it is the one checked, where
// the layout lets a finger tap every band; an empty place of sticks, anywhere in its band, plays
// lay, where the layout lets a finger tap every place, and a place laid says why it is refused; a
// number of Pip's box plays choose, where the scene
// plays it; the empty copy plays keep, and a copy kept plays drop, which lets it go. A point, a
// stretch of a line, a band's side, a stick the scene gives, a cell, Pip's box and the line of
// copies take no tap: they are the pen's. The arrows move a cursor along the targets in the
// panel's order, top to bottom — the pieces, the bands or the empty places, the box, the copies —,
// and Enter or Space taps there. What the panel says
// after a tap is the part it acted on as it stands, or, where the rules refuse the move, why.

import { bandPart } from "../../kinds/dots/bands.js";
import { copiesPart, copyPart, newCopyPart } from "../../kinds/dots/copies.js";
import type { Move, Scene } from "../../kinds/dots/kind.js";
import { inside } from "../../kinds/dots/pieces.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import type { Box, Point } from "../frame.js";
import { cursorSaid, inBox, type StagePart, tappedOn } from "../panel.js";
import type { CopiesLaid } from "./copies.js";
import type { Layout } from "./layout.js";
import { type Language, refusal } from "./text.js";

/**
 * What a tap lands on: its part, the box the keys' cursor and the tests take it by — a piece's or
 * a band's largest upright square, a place's band's box, a number's cell, a copy's place —, a
 * piece's or a band's shape, or a place's band, which a touch lands in, and the move it plays.
 */
export interface Target {
  readonly id: string;
  readonly box: Box;
  readonly shape?: readonly Point[];
  readonly move: Move;
}

/**
 * What a tap may land on, in the keys' order: the pieces, where the layout lets a finger tap them;
 * the bands, where it lets a finger tap them; the empty places of sticks, laid or not, top to
 * bottom and left to right, where it lets a finger tap them; the numbers of Pip's box, where the scene plays
 * choose; and the places of the line of copies, the empty copy first.
 */
export function targets(scene: Scene, l: Layout, copies: CopiesLaid | null): readonly Target[] {
  return [
    ...(l.picks
      ? l.pieces.map((piece) => ({
          id: piecePart(piece.number),
          box: piece.square,
          shape: piece.shape,
          move: { pick: piece.number },
        }))
      : []),
    ...(l.checks
      ? (l.lattice?.bands ?? []).map((b) => ({
          id: bandPart(b.id),
          box: b.square,
          shape: b.corners,
          move: { check: [b.id] },
        }))
      : []),
    // A place laid stays a target, so a tap there says why no stick is laid twice.
    ...(l.lays
      ? (l.sticks?.places ?? [])
          .filter((place) => !place.given)
          .map((place) => ({
            id: place.name,
            box: place.box,
            shape: place.band,
            move: { lay: place.name },
          }))
      : []),
    ...(scene.plays.has("choose")
      ? l.items.map((item) => ({
          id: boxPart(item.number),
          box: item.box,
          move: { choose: item.number },
        }))
      : []),
    ...(copies?.places ?? []).map((place) => ({
      id: place.id,
      box: place.box,
      move: place.copy === null ? { keep: {} } : { drop: place.copy },
    })),
  ];
}

/**
 * Whether a point of the stage lies on a target: within a piece's or a band's shape, or within the
 * box of any other.
 */
export const holds = (target: Target, p: Point): boolean =>
  target.shape === undefined ? inBox(p, target.box) : inside(p, target.shape);

/** The target under a point of the stage, if any. */
export const hit = (list: readonly Target[], p: Point): Target | undefined =>
  list.find((target) => holds(target, p));

/** The target a touch pressed at one point of the stage and lifted at another taps; none off one. */
export const tap = (list: readonly Target[], from: Point, to: Point): Target | undefined =>
  tappedOn(list, from, to, holds);

/** The parts a move acts on, by their IDs: a lesson's next tap marks them. */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("pick" in move) return [piecePart(move.pick)];
  if ("choose" in move) return [boxPart(move.choose)];
  if ("keep" in move) return [newCopyPart];
  if ("check" in move) return move.check.map(bandPart);
  if ("lay" in move) return [move.lay];
  return "drop" in move ? [copyPart(move.drop)] : [];
}

/**
 * What the panel says after a tap: why, where the rules refused its move; else the part it acted
 * on as it stands now, by its label and its look — a piece shaded or let go, a band checked, a
 * number chosen —, or, for a copy kept or let go, the line of copies and how many it keeps.
 */
export function tapSaid(
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
): string {
  if (refused !== undefined) return refusal(refused, lang);
  const copies = "keep" in target.move || "drop" in target.move;
  const id = copies ? copiesPart : target.id;
  return cursorSaid(parts.find((part) => part.id === id));
}
