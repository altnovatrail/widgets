// What the learner's touch and keys mean on the panel of sums, with no DOM: a touch that starts and
// ends on the same target is a tap there, and what it plays depends on the place chosen. On a wall
// or a magic figure a tap on a place to fill — an empty brick or circle, or the "?" — chooses it,
// and on the place chosen, or on another cell of the letter chosen, lets it go; a tap on a card,
// with a place chosen, puts the card's number there, the move fill, or, where the place holds that
// very number, takes it out, the move take, and with none chooses the card, the move choose, which
// the rules let go at a second tap on the card chosen — on a scene that takes no choice it plays
// nothing and says, on the line under the panel, that a place comes first. In a pool a card spent
// in a place is a target too: a fill moves it, and a choice of it, its every card spent, the rules
// refuse. A tap on the line under a product takes its result apart, once, the move take-apart. A
// given brick or circle, a line, a tag and the box take no tap: they are the pen's. A fork's
// supposition is no tap. On a target a tap on a ring of the board the darts are thrown at throws a
// dart there, the move throw, and a tap on an option chooses it, the move choose, a second tap
// letting it go; once every dart is thrown the rings stay targets and the rules refuse the throw. A
// board, a dart and a total take no tap: which board scores the most is the task's option, outside
// the widget, and the total the child's own sum. The arrows move a cursor along the targets — the
// places in the kind's order, then the cards; or the rings from the centre out, then the options —,
// and Enter or Space taps there. What a tap on a picture of its own means its module says, target by
// target.

import { dartsOf } from "../../kinds/sums/darts.js";
import type { Move, State } from "../../kinds/sums/kind.js";
import { cardPart } from "../../kinds/sums/parts.js";
import type { Alone } from "../../kinds/sums/pictures.js";
import { WORKING } from "../../kinds/sums/product.js";
import type { Scene } from "../../kinds/sums/scene.js";
import { optionPart, ringPart } from "../../kinds/sums/targets.js";
import type { Point } from "../frame.js";
import { type Aimed, cursorSaid, inAimed, type StagePart } from "../panel.js";
import { aloneMoveParts } from "./alone.js";
import type { PictureTarget } from "./alonePicture.js";
import { aloneRefusals } from "./aloneText.js";
import type { Layout } from "./layout.js";
import { ofDigits, targetsOf } from "./shown.js";
import { type Language, said } from "./text.js";

/** A ring a tap throws a dart into: its board's ID, its number from 1, the centre, and its edges. */
export interface Ring {
  readonly board: string;
  readonly ring: number;
  readonly centre: Point;
  readonly inner: number;
  readonly outer: number;
}

/**
 * What a tap lands on: a place to fill, by its part, or a card among the options, with its number; on a
 * product, the line that takes its result apart; on a target, a ring of the board the darts are
 * thrown at, or an option, with its number.
 */
export type Target = Aimed &
  (
    | { readonly place: true }
    | { readonly apart: true }
    | { readonly card: number }
    | { readonly ring: Ring }
    | { readonly option: number }
  );

/** What a tap lands on: of a figure or a target of darts, or of a picture of its own. */
export type PanelTarget = Target | PictureTarget;

/** The targets of a target of darts: the rings of the board thrown at, from the centre, then the options. */
function targetTargets(l: Layout, scene: Scene): Target[] {
  const t = l.target;
  if (t === null) return [];
  const thrown = scene.throws > 0 ? t.boards[0] : undefined;
  const rings = (thrown?.rings ?? []).map(
    (r): Target => ({
      id: r.id,
      box: r.box,
      ring: {
        board: thrown?.board.id as string,
        ring: r.ring,
        centre: thrown?.centre as Point,
        inner: r.inner,
        outer: r.outer,
      },
    }),
  );
  const options = t.options.map(
    (o): Target => ({ id: optionPart(o.option.number), box: o.box, option: o.option.number }),
  );
  return [...rings, ...options];
}

/**
 * What a tap may land on, in the keys' order: each place to fill, the line that takes a product's
 * result apart, but where it already is, then each card; or a target's.
 */
export function targets(l: Layout, scene: Scene, apart = false): readonly Target[] {
  if (l.target !== null) return targetTargets(l, scene);
  const cards = new Map(l.cards.map((card) => [card.id, card.number] as const));
  return targetsOf(l, scene, apart).map((aimed): Target => {
    if (aimed.id === WORKING) return { ...aimed, apart: true };
    const card = cards.get(aimed.id);
    return card === undefined ? { ...aimed, place: true } : { ...aimed, card };
  });
}

/**
 * Whether a point of the stage lies on a target: on a ring between its inner edge and its outer,
 * so a ring's box, which holds the rings within it, takes no tap of theirs; on any other by its box.
 */
export function holds(target: PanelTarget, p: Point): boolean {
  if (!("ring" in target)) return inAimed(target, p);
  const { centre, inner, outer } = target.ring;
  const d = Math.hypot(p.x - centre.x, p.y - centre.y);
  return d >= inner && d <= outer;
}

/**
 * What a tap does: the move it plays, if any, and the place left chosen after it; `picked` where
 * the tap chose a place; `placeFirst` where it played nothing on a card, the scene taking no choice.
 */
export interface Tap {
  readonly move?: Move;
  readonly place: string | null;
  readonly picked?: true;
  readonly placeFirst?: true;
}

/**
 * What a tap on a target does, with a place chosen, by its part, or none, on a scene that takes a
 * choice of a card or not; `held` is the number put into the place chosen, or null, and `together`
 * the places marked chosen with it, each cell of a letter.
 */
export function tapOn(
  target: Target,
  place: string | null,
  chooses = true,
  held: number | null = null,
  together: readonly string[] = [],
): Tap {
  if ("ring" in target) {
    return { move: { throw: { board: target.ring.board, ring: target.ring.ring } }, place: null };
  }
  if ("option" in target) return { move: { choose: target.option }, place: null };
  // The place chosen waits for its card still.
  if ("apart" in target) return { move: { "take-apart": true }, place };
  if ("place" in target) {
    return target.id === place || together.includes(target.id)
      ? { place: null }
      : { place: target.id, picked: true };
  }
  if (place === null) {
    return chooses
      ? { move: { choose: target.card }, place: null }
      : { place: null, placeFirst: true };
  }
  const put = { at: place, number: target.card };
  return { move: held === target.card ? { take: put } : { fill: put }, place: null };
}

/** Whether a 0 of the box may be tapped into a number's first place, which the rules refuse. */
const mayStartWithZero = ({ number, places, box }: Scene): boolean =>
  number !== null && typeof places[0]?.holds !== "number" && box?.includes(0) === true;

/**
 * Whether a tap on a scene may be refused, on the line under the panel that only such a scene keeps:
 * by the rules, a choice of a card of a pool whose every card is in a place, a 0 first in a number,
 * or a throw once every dart is thrown; by the panel, a card tapped with no place chosen where the
 * scene takes no choice. A picture of its own may always refuse one.
 */
export const mayRefuse = (scene: Scene): boolean =>
  scene.alone !== null ||
  scene.once ||
  mayStartWithZero(scene) ||
  scene.throws > 0 ||
  (scene.box !== null && !scene.chooses);

/** The words a tap on a scene may bring to the line under the panel, by what may be refused there. */
export function refusalWords(scene: Scene, lang: Language): readonly string[] {
  if (!mayRefuse(scene)) return [];
  if (scene.alone !== null) return aloneRefusals(lang);
  const w = said(lang);
  return [
    ...(scene.once ? [w.used] : []),
    ...(mayStartWithZero(scene) ? [w.firstZero] : []),
    ...(scene.throws > 0 ? [w.noDart] : []),
    ...(scene.box !== null && !scene.chooses
      ? [ofDigits(scene) ? w.placeFirstDigit : w.placeFirst]
      : []),
    w.refused,
  ];
}

/** Why the rules refused a tap's move, or undefined where it played or played no move. */
export const refusalOf = (
  taken: { readonly ok: true } | { readonly ok: false; readonly reason: string } | undefined,
): string | undefined => (taken === undefined || taken.ok ? undefined : taken.reason);

/** The place chosen after a tap: a refused move keeps the one chosen before, for the next card. */
export const chosenAfter = (tap: Tap, before: string | null, refused: string | undefined) =>
  refused === undefined ? tap.place : before;

/**
 * The parts a move acts on, as a tap makes it: the place a fill fills or a take empties and its
 * number's first card, the line under a product that takes it apart, the ring a throw throws into,
 * or the card a choice chooses — on a target, the option —; a lesson's next tap marks them. A
 * supposition is a fork's option, no tap's: it marks none. Of a picture of its own, the parts its
 * module names.
 */
export function movedParts(
  stage: { readonly move: Move },
  onTarget = false,
  alone: Alone | null = null,
): readonly string[] {
  const move = stage.move;
  if (alone !== null) return aloneMoveParts(alone, move);
  if ("fill" in move) return [move.fill.at, cardPart(move.fill.number, 1)];
  if ("take" in move) return [move.take.at, cardPart(move.take.number, 1)];
  if ("throw" in move) return [ringPart(move.throw.board, move.throw.ring)];
  if ("take-apart" in move) return [WORKING];
  if ("choose" in move) return [onTarget ? optionPart(move.choose) : cardPart(move.choose, 1)];
  return [];
}

/** The darts still to throw at a state: those the scene throws, less those thrown. */
export const dartsLeft = (scene: Scene, state: State): number =>
  Math.max(0, scene.throws - dartsOf(scene, state).length);

/**
 * What the panel says after a tap: the place it chose and that a card tapped goes there, and, where
 * a number was put there, that the same card again takes it out; that a
 * place comes first, where the scene takes no choice; why the rules refused its move — a card
 * spent, a 0 first in a number, every dart thrown, or another reason —; or the part it
 * acted on as it stands, the place a fill filled or a take emptied, the card or option a choice chose or let go; after
 * a throw its ring and the darts left, which no later throw renumbers as it does the darts' parts;
 * nothing where it let a place go. Beside a column, and a number with digits given, the cards are digits, and it says so.
 */
export function tapSaid(
  tap: Tap,
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
  left = 0,
  digits = false,
): string {
  const w = said(lang);
  if (refused !== undefined) {
    if (refused === "used") return w.used;
    if (refused === "first-zero") return w.firstZero;
    return refused === "no-dart" ? w.noDart : w.refused;
  }
  if (tap.placeFirst) return digits ? w.placeFirstDigit : w.placeFirst;
  const part = (id: string | null | undefined) => parts.find((p) => p.id === id);
  if (tap.picked) {
    const at = part(tap.place);
    // A number put there is what the place shows, a supposition's in words of its own.
    const put = /^\d+$/.test(at?.look ?? "") ? (at?.look as string) : null;
    const empties = digits ? w.pickedFilledDigit : w.pickedFilled;
    const plain = digits ? w.pickedDigit : w.picked;
    return `${at?.label ?? ""}: ${put === null ? plain : empties(put)}`;
  }
  if (tap.move === undefined) return "";
  if ("fill" in tap.move) return cursorSaid(part(tap.move.fill.at));
  if ("take" in tap.move) return cursorSaid(part(tap.move.take.at));
  if ("throw" in tap.move) return `${part(target.id)?.label ?? ""}: ${w.thrown(left)}`;
  if ("option" in target || "apart" in target) return cursorSaid(part(target.id));
  // A tap on a spent card of a pool chooses the first card of its number left, which is said.
  const first = cardPart("choose" in tap.move ? tap.move.choose : 0, 1);
  const chosen = parts.find(
    (p) => (p.id === first || p.id.startsWith(`${first}-`)) && p.look === w.chosen,
  );
  return cursorSaid(chosen ?? part(target.id));
}
