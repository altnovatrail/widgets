// What a touch and a key mean on the panel of bars over strips, worked out with no DOM: the targets
// — the parts left of a whole's last cut, a tap on any of which crosses out the next, those crossed
// out, a tap on any of which gives the last back, the buttons, the numbers and the options —, the
// move each makes, the parts of a move a lesson marks, and why the rules refused a tap.

import { optionPart } from "../../kinds/bars/parts.js";
import type { StripsMove, StripsScene, StripsState } from "../../kinds/bars/stripsKind.js";
import { piecesIn } from "../../kinds/bars/stripsKind.js";
import { cutButton, cutPiece, numberPart } from "../../kinds/bars/stripsParts.js";
import type { Aimed } from "../panel.js";
import type { StripsLayout } from "./strips.js";
import { type Language, shortSaid, stripsRefusal } from "./stripsText.js";

/** A target: what a tap on it plays, or null for the button that takes a move back. */
export interface StripsTarget extends Aimed {
  readonly move: StripsMove | null;
  /** What it does, by which the keys' cursor finds it again once a move has renamed its part. */
  readonly role: string;
}

/** The targets of the panel, in the order the keys walk them. */
export function stripsTargets(l: StripsLayout): StripsTarget[] {
  const taps = l.strips.flatMap(({ strip, taps }): StripsTarget[] => {
    const { next = null, last = null } = taps ?? {};
    const one = (at: typeof next, count: 1 | -1): StripsTarget[] =>
      at === null
        ? []
        : [{ ...at, move: { take: { bar: strip.id, count } }, role: `take ${strip.id} ${count}` }];
    return [...one(last, -1), ...one(next, 1)];
  });
  return [
    ...taps,
    ...l.buttons.map(({ id, box, strip }): StripsTarget => {
      const move = strip === null ? null : { cut: { bar: strip, count: 1 } };
      return { id, box, move, role: id };
    }),
    ...l.numbers.map(({ option: { n }, box }): StripsTarget => {
      const id = numberPart(n);
      return { id, box, move: { write: n }, role: id };
    }),
    ...l.options.map(({ option, box }): StripsTarget => {
      const id = optionPart(option.id);
      return { id, box, move: { choose: option.id }, role: id };
    }),
  ];
}

/**
 * The parts a move's taps land on, which a lesson's next tap marks: the button that cuts, the last part
 * taken, or the first given back, the number, the option; of a number supposed, which no tap plays,
 * none.
 */
export function movedParts(stage: {
  readonly move: StripsMove;
  readonly state: StripsState;
}): readonly string[] {
  const { move, state } = stage;
  if ("cut" in move) return [cutButton(move.cut.bar)];
  if ("take" in move) {
    const { bar, count } = move.take;
    const taken = state.cuts?.[bar];
    if (typeof taken !== "object") return [bar];
    return [cutPiece(bar, taken.length, (taken.at(-1) ?? 0) + (count < 0 ? 1 : 0))];
  }
  if ("write" in move) return [numberPart(move.write)];
  if ("choose" in move) return [optionPart(move.choose)];
  return [];
}

/** Why a tap was refused: what is left over by its number, any other reason in its own words. */
export function refusedSaid(
  scene: StripsScene,
  target: StripsTarget,
  reason: string,
  lang: Language,
): string {
  const { move } = target;
  if (reason !== "short" || move === null || !("cut" in move)) return stripsRefusal(reason, lang);
  const strip = scene.strips.find((one) => one.id === move.cut.bar);
  if (strip?.form !== "by") return stripsRefusal(reason, lang);
  return shortSaid(piecesIn(scene, strip).rest, strip.size, lang);
}

/** Whether the rules may refuse a tap on a scene: a cut past the last, or one too early. */
export const mayRefuse = (scene: StripsScene): boolean => scene.cut;

/** Every refusal a tap on a scene may bring, for the room their line keeps. */
export function refusals(scene: StripsScene, lang: Language): string[] {
  const shorts = scene.strips.flatMap((strip) =>
    strip.form === "by" ? [shortSaid(piecesIn(scene, strip).rest, strip.size, lang)] : [],
  );
  const said = ["take-first", "all-cut", "none-left", "empty", "no-undo"];
  return [...new Set([...shorts, ...said.map((reason) => stripsRefusal(reason, lang))])];
}
