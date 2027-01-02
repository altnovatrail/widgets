// What the panel of balance shows of the state beside the balances themselves, worked out with no
// DOM: what is chosen, the row the places hold, the thing supposed and the balances that break the
// supposition, every part with its label and what it shows of the state, and the marks on parts —
// the option chosen, the thing supposed, a breaking balance, the place chosen, a lesson's parts and
// its next tap, the tutor's highlights and the keys' cursor —, each round its part at a distance
// of its own, so that all show at once. The layout reads no state, so a mark lies over the panel
// and no part moves. On rows of shapes and numbers, what the state shows is rowShowing.ts's.
import { breaksOf, rowOf, supposedOf } from "../../kinds/balance/chain.js";
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import { isWeighed } from "../../kinds/balance/level.js";
import type { End } from "../../kinds/balance/lever.js";
import { isLever } from "../../kinds/balance/leverKind.js";
import {
  ASKED,
  HALVE,
  rowItemsOf,
  SHARE,
  sharePart,
  trialPart,
  WEIGH,
} from "../../kinds/balance/parts.js";
import { asksCount, numberPart, optionPart, type ThingLook } from "../../kinds/balance/scene.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { allMarks, type Mark } from "../solver.js";
import { type Layout, type PanelPart, panelParts } from "./layout.js";
import { chosenEnd, leverTapped } from "./leverGesture.js";
import { leverShownParts } from "./leverShown.js";
import type { Shown } from "./picture.js";
import { rowLooks, rowsHeldOf } from "./rowShowing.js";
import { type Language, said, thingWord } from "./text.js";
import { trialLooks } from "./trialShowing.js";
import type { Held as Picked } from "./weighGesture.js";

/** What a state shows on the panel: what is chosen, the row, the thing supposed and the breaks. */
export interface Held {
  readonly chosen: string | null;
  /** The number chosen beside balances. */
  readonly number: number | null;
  /** Each place of the row, from 1, and the thing it holds. */
  readonly row: ReadonlyMap<number, string>;
  readonly supposed: string | null;
  /** The balances that break the supposition, or that one tips, counted from 1. */
  readonly breaks: readonly number[];
}

/** What a state holds: of a scene of moves, the balance a supposition tips alone. */
export function heldOf(scene: Scene, state: State): Held {
  // A number chosen is no option: beside balances it is marked here, beside rows by rowShowing.ts.
  const given = "chosen" in state && typeof state.chosen === "string" ? state.chosen : null;
  const chosen = given !== null && scene.options.includes(given) ? given : null;
  const row = new Map(
    Object.entries(rowOf(scene, state)).map(([at, thing]) => [Number(at), thing]),
  );
  const supposed = supposedOf(scene, state);
  const tipped = scene.suppose && isWeighed(scene, state) ? state.supposed?.balance : undefined;
  const counts = asksCount(scene.goal);
  const number =
    counts && "chosen" in state && typeof state.chosen === "number" ? state.chosen : null;
  return {
    chosen,
    number: number !== null && scene.box.includes(number) ? number : null,
    row,
    supposed,
    breaks: supposed !== null ? breaksOf(scene, supposed) : tipped === undefined ? [] : [tipped],
  };
}

/** A part as the panel reports it: its layout's, with what it shows of the state. */
export interface ShownPart extends PanelPart {
  readonly look: string;
}

/**
 * Every part in its layout's order, with its label and what it shows of the state: an option that
 * it is chosen or supposed, a place the thing it holds, a balance that it breaks the supposition;
 * every other part nothing.
 */
export function shownParts(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  picked: Picked | null = null,
  end: End | null = null,
): readonly ShownPart[] {
  if (isLever(scene) && l.lever !== null) {
    return leverShownParts(scene, l.lever, lang, chosenEnd(l.lever, end));
  }
  if (l.rows !== null) {
    const looks = rowLooks(scene, l.rows, rowsHeldOf(scene, state), lang);
    return panelParts(scene, l, lang).map((p) => ({ ...p, look: looks.get(p.id) ?? "" }));
  }
  if (l.trial !== null) {
    const looks = trialLooks(l.trial, lang);
    return panelParts(scene, l, lang).map((p) => ({ ...p, look: looks.get(p.id) ?? "" }));
  }
  const held = heldOf(scene, state);
  const w = said(lang);
  const looks = new Map<string, string>();
  if (held.chosen !== null) looks.set(optionPart(held.chosen), w.chosen);
  if (held.number !== null) looks.set(numberPart(held.number), w.chosen);
  if (held.supposed !== null) {
    const id = optionPart(held.supposed);
    looks.set(id, [looks.get(id), w.supposed].filter((x) => x !== undefined).join(", "));
  }
  for (const n of held.breaks) looks.set(`b${n}`, w.breaks);
  for (const id of heldParts(l, picked)) looks.set(id, w.chosen);
  for (const place of l.row?.places ?? []) looks.set(place.id, w.empty);
  for (const [at, thing] of held.row) {
    looks.set(`order-${at}`, `${w.holds} ${thingWord(scene.things.get(thing) as ThingLook, lang)}`);
  }
  return panelParts(scene, l, lang).map((p) => ({ ...p, look: looks.get(p.id) ?? "" }));
}

/**
 * The parts a move acts on, as a tap makes it: the option it chooses or supposes, or the place it
 * fills; on rows, the number of the box chosen, or the first copy of a shape and the number written
 * in it. On a fork a tap on a thing's option supposes it, so a choice of a thing there is the pen's
 * circle, no tap's, and marks no part; a take and a supposition on rows are a fork's option's, no
 * tap's, and mark none either. On the balances, a move off marks both pans of its balance, a swap
 * the balance the thing lies on, or the "?", and the balance that weighs it, and a share its
 * balance's pill: which copy a tap takes is the state's, and a step marks where to tap. On the new row,
 * the row added, taken off or taken out, and its button. Where the learner weighs, the thing put or the
 * button; the pans a fork's option lays and weighs at once are no tap's. On a beam, as leverTapped
 * says, by where the pivot stands.
 */
export const tapped =
  (scene: Scene, pivot?: number) =>
  (stage: { readonly move: Move }): readonly string[] => {
    if (isLever(scene)) return leverTapped(scene, stage.move, pivot);
    const move = stage.move as Readonly<Record<string, unknown>>;
    if (typeof move.choose === "number") return [numberPart(move.choose)];
    if (typeof move.join === "number") return [`row-${move.join}`];
    if (move.halve === true) return [HALVE];
    if (move.share === true) return [SHARE];
    if (move.weigh === true) return [WEIGH];
    if (typeof move.put === "number") return [trialPart(move.put)];
    if (typeof move.off === "string") return [`b${move.balance}-left`, `b${move.balance}-right`];
    if (typeof move.swap === "string") {
      return [move.balance === "?" ? ASKED : `b${move.balance}`, `b${move.by}`];
    }
    if (typeof move.share === "number") return [sharePart(Number(move.balance))];
    const swap = move.swap as { readonly shape?: unknown; readonly number?: unknown } | undefined;
    if (typeof swap?.shape === "string" && typeof swap.number === "number") {
      const shape = swap.shape;
      const first = rowItemsOf(scene).find((it) => "thing" in it.token && it.token.thing === shape);
      return [...(first === undefined ? [] : [first.id]), numberPart(swap.number)];
    }
    if (typeof move.choose === "string") {
      return scene.suppose && scene.things.has(move.choose) ? [] : [optionPart(move.choose)];
    }
    const order = move.order as { readonly at?: unknown } | undefined;
    if (typeof order?.at === "number") return [`order-${order.at}`];
    const suppose = move.suppose as { readonly thing?: unknown } | undefined;
    if (typeof suppose?.thing === "string") return [optionPart(suppose.thing)];
    return [];
  };

/** The copies of the thing chosen on its pan, on a scene of moves, by their parts. */
export function heldParts(l: Layout, picked: Picked | null): readonly string[] {
  if (picked === null) return [];
  const b = l.balances.find((b) => (picked.at === "?" ? b.asked : !b.asked && b.n === picked.at));
  const pan = b?.pans.find((p) => p.side === picked.side);
  return (pan?.things ?? []).filter((t) => t.thing === picked.thing).map((t) => t.id);
}

/** The marks of the thing chosen on a scene of moves, each copy of it on its pan. */
export const heldMarks = (l: Layout, picked: Picked | null): readonly Mark[] =>
  heldParts(l, picked).map((id) => ({ id, kind: "picked" }));

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the balances that
 * break the supposition, the option chosen, the thing supposed, the place chosen; a lesson's parts,
 * its next tap where the step shows the best path, the tutor's highlights and the keys' cursor.
 */
export function panelMarks(
  scene: Scene,
  held: Held,
  place: number | null,
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return [
    ...held.breaks.map((n) => ({ id: `b${n}`, kind: "break" })),
    ...(held.chosen === null ? [] : [{ id: optionPart(held.chosen), kind: "chosen" }]),
    ...(held.number === null ? [] : [{ id: numberPart(held.number), kind: "chosen" }]),
    ...(held.supposed === null ? [] : [{ id: optionPart(held.supposed), kind: "supposed" }]),
    ...(place === null ? [] : [{ id: `order-${place}`, kind: "picked" }]),
    ...allMarks(tapped(scene), lesson, undefined, highlights, cursor),
  ];
}

/**
 * How far out from its part each kind of mark is drawn, each past the stroke of the one inside it,
 * so that every one shows at once: the option chosen and the place chosen hug their part, the keys'
 * cursor and the supposition outside them, the tutor's and the lesson's farther out. The solver's
 * ring of an option that answers lies within its pill, and of a lower pan hugs the pan, within the
 * ring of a balance that breaks a supposition, whose box the pans reach.
 */
const OUT: Readonly<Record<string, number>> = {
  answer: -4,
  lower: 1,
  chosen: 2,
  picked: 2,
  break: 4,
  cursor: 5,
  supposed: 8,
  highlight: 11,
  lesson: 14,
  hint: 17,
};

/**
 * How far out the state's own marks lie on a part of the rows, whose items stand a sign's room
 * apart: a shape supposed is ringed just within its box, inside the ring of a shape chosen, and the
 * "=" of a row that breaks keeps to the sign's room, so neither crosses the next item, the row's
 * number or its beam.
 */
const OUT_ON_ROWS: Readonly<Record<string, number>> = { supposed: -1, break: 1 };

/**
 * How far out a mark lies on a whole row, and on the button, where the scene joins its rows, and on every
 * part where the learner weighs things alike or of a beam, which lie so close that a mark farther out would cross the items of the next.
 */
const OUT_WHERE_JOINED: Readonly<Record<string, number>> = {
  cursor: 0,
  highlight: 1,
  lesson: 2,
  hint: 3,
};

/**
 * The rectangle a mark is drawn on, round its part's box, with its corners' radius: an option's
 * and a number's of the box a pill's, round at its ends, and the button's of the new row, every other
 * part's a rounded box. `joins` says the panel lays the new row, things alike to weigh or a beam.
 */
export function markBox(
  id: string,
  box: Box,
  kind: string,
  joins = false,
): Box & { readonly r: number } {
  const close = joins && !id.startsWith("number-") ? OUT_WHERE_JOINED[kind] : undefined;
  const onRow = id.startsWith("row-") || id.startsWith("sum-") ? OUT_ON_ROWS[kind] : undefined;
  const out = close ?? onRow ?? OUT[kind] ?? 6;
  const pill =
    ["option-", "number-", "distance-", "to-"].some((name) => id.startsWith(name)) ||
    [HALVE, SHARE, WEIGH].includes(id);
  const r = (pill ? box.height / 2 : 6) + out;
  return {
    x: box.x - out,
    y: box.y - out,
    width: box.width + 2 * out,
    height: box.height + 2 * out,
    r,
  };
}

/** The boxes of every part, by its ID, for the marks and the camera. */
export function partBoxes(scene: Scene, l: Layout, lang: Language): ReadonlyMap<string, Box> {
  return new Map(panelParts(scene, l, lang).map((p) => [p.id, p.box]));
}

/**
 * The boxes of the parts as the camera frames them: a row of shapes with the room of the word that
 * it does not fit, whatever the state, since a supposition after the camera moves no frame.
 */
export function framedBoxes(parts: readonly ShownPart[], l: Layout): ReadonlyMap<string, Box> {
  const notes = new Map((l.rows?.rows ?? []).map((row) => [row.id, row.note]));
  return new Map(
    parts.map(({ id, box }) => {
      const note = notes.get(id);
      return note === undefined || note.width === 0
        ? [id, box]
        : [id, { ...box, width: note.x + note.width - box.x }];
    }),
  );
}

/** The thing each place of the row holds, with the box it is drawn in, inset within its place. */
export function rowThings(
  scene: Scene,
  held: Held,
  l: Layout,
): readonly { readonly id: string; readonly shown: Shown; readonly box: Box }[] {
  return (l.row?.places ?? []).flatMap((p, i) => {
    const thing = held.row.get(i + 1);
    const shown = thing === undefined ? undefined : scene.things.get(thing);
    return shown === undefined ? [] : [{ id: p.id, shown, box: inPlace(p.box) }];
  });
}

/** The box a thing is drawn in on a place of the row, inset within the place. */
export function inPlace(place: Box): Box {
  const inset = place.width / 8;
  return {
    x: place.x + inset,
    y: place.y + inset,
    width: place.width - 2 * inset,
    height: place.height - 2 * inset,
  };
}
