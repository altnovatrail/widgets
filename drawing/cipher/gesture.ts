// What the learner's touch and keys mean on the panel of cipher, with no DOM: a touch that starts
// and ends on the same line of the key, slot or thing of the row of options is a tap there, and what it plays
// depends on the slot chosen. A tap on a slot — under a code of the note or a letter of the word —
// chooses it, on the slot chosen lets it go, on another moves the choice; a tap on a line of the key
// with a slot chosen fills the slot with the line, the move fill, and with none plays nothing but
// says that a slot comes first; a tap on a word or a strip of the box chooses it, the move choose,
// which the rules let go at a second tap on the thing chosen, and lets a slot chosen go as every
// move does — where the scene's box takes no tap, it plays nothing, keeps the slot chosen and says
// what comes next. A code, a sign, a letter, the key and the box take no tap: they are the pen's. A
// fork's supposition is no tap. The arrows move a cursor along the targets — the key's lines, the
// slots under the note, then under the word, then the box's things —, and Enter or Space taps there.

import { thingPart } from "../../kinds/cipher/goals.js";
import type { Move, State } from "../../kinds/cipher/kind.js";
import type { Scene } from "../../kinds/cipher/scene.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { type Aimed, cursorSaid, markBox, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import type { Layout } from "./layout.js";
import { targetsOf } from "./shown.js";
import { type Language, said } from "./text.js";

/**
 * What a tap lands on: a slot, a line of the key by its part, or a thing among the options by its ID,
 * `still` where the box takes no tap.
 */
export type Target = Aimed &
  (
    | { readonly slot: true }
    | { readonly line: true }
    | { readonly thing: string; readonly still?: true }
  );

/** What a tap may land on, in the keys' order: the key's lines, the slots, then the box's things. */
export function targets(l: Layout, scene: Scene): readonly Target[] {
  const things = new Map(l.things.map((thing) => [thing.id, thing.thing] as const));
  const lines = new Set(l.lines.map((line) => line.id));
  return targetsOf(l, scene).map((aimed): Target => {
    const thing = things.get(aimed.id);
    if (thing !== undefined) {
      return scene.choose ? { ...aimed, thing } : { ...aimed, thing, still: true };
    }
    return lines.has(aimed.id) ? { ...aimed, line: true } : { ...aimed, slot: true };
  });
}

/**
 * What a tap does: the move it plays, if any, and the slot left chosen after it; `picked` where the
 * tap chose a slot, `first` where it fell on a line, or on a thing of a box that takes no tap, with
 * no slot chosen, `next` where on such a thing with a slot chosen.
 */
export interface Tap {
  readonly move?: Move;
  readonly slot: string | null;
  readonly picked?: true;
  readonly first?: true;
  readonly next?: true;
}

/** What a tap on a target does, with a slot chosen, by its part, or none. */
export function tapOn(target: Target, slot: string | null): Tap {
  if ("slot" in target) {
    return target.id === slot ? { slot: null } : { slot: target.id, picked: true };
  }
  if ("thing" in target) {
    if (target.still !== true) return { move: { choose: target.thing }, slot: null };
    return slot === null ? { slot, first: true } : { slot, next: true };
  }
  if (slot === null) return { slot: null, first: true };
  return { move: { fill: { at: slot, line: target.id } }, slot: null };
}

/**
 * The parts a move acts on, as a tap makes it: the slot a fill fills and the line it fills it with,
 * or the thing a choice chooses; a lesson's next tap marks them. A supposition is a fork's option,
 * no tap's: it marks none.
 */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const move = stage.move;
  if ("fill" in move) return [move.fill.at, move.fill.line];
  if ("choose" in move) return [thingPart(move.choose)];
  return [];
}

/**
 * What the panel says after a tap: the slot it chose, or kept chosen past a thing of a box that
 * takes no tap, and that a line tapped fills it; the line or such a thing tapped with no slot chosen
 * and that a slot comes first; or the part a move acted on as it stands, the slot a fill filled or
 * the thing a choice chose or let go; nothing where it let a slot go or where its move was not
 * played.
 */
export function tapSaid(
  tap: Tap,
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  played: boolean,
  lang: Language,
): string {
  const w = said(lang);
  const part = (id: string | undefined) => parts.find((p) => p.id === id);
  if (tap.picked || tap.next) return `${part(tap.slot ?? undefined)?.label ?? ""}: ${w.picked}`;
  if (tap.first) return `${part(target.id)?.label ?? ""}: ${w.first}`;
  if (tap.move === undefined || !played) return "";
  if ("fill" in tap.move) return cursorSaid(part(tap.move.fill.at));
  return cursorSaid(part(target.id));
}

/**
 * What the line under the panel says after a tap, in a child's words: that a slot comes first, at a
 * line or a thing of a box that takes no tap tapped with none chosen; that a line of the key comes
 * next, at such a thing tapped with a slot chosen; nothing after any other tap.
 */
export function tapBar(tap: Tap, lang: Language): string {
  const w = said(lang);
  if (tap.first) return w.barFirst;
  return tap.next ? w.barNext : "";
}

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the slot chosen, a
 * lesson's parts and its next tap where the step shows the best path, the tutor's highlights and the
 * keys' cursor.
 */
export function panelMarks(
  slot: string | null,
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return [
    ...(slot === null ? [] : [{ id: slot, kind: "picked" }]),
    ...allMarks(movedParts, lesson, undefined, highlights, cursor),
  ];
}

/**
 * The rectangle of a mark round its part, as the shared panel draws one round a box, but round a
 * word of the row of options, a pill, round at its ends as the pill is.
 */
export function markRound(mark: Mark, box: Box, l: Layout): Box & { readonly r: number } {
  const m = markBox(mark, box, l);
  const word = l.things.some((thing) => thing.id === mark.id && thing.form === "word");
  return word ? { ...m, r: m.height / 2 } : m;
}
