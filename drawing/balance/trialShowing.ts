// What the panel of the learner's own weighing reports and marks, worked out with no DOM: every part
// with its label, a thing's by its letter; what each shows of the state — where a thing lies and what
// it can still be, how the
// pans answered, whether the button weighs now, what a weighing of the log compared and its answer —;
// and what the panel says once the pans are weighed.

import { MARKS, TRAY } from "../../kinds/balance/parts.js";
import type { Weighing } from "../../kinds/balance/trial.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import type { PanelPart } from "./layout.js";
import { type Language, said, thingWord, trialPanLabel } from "./text.js";
import type { LaidTrial } from "./trialLayout.js";

/** Every part of the learner's weighing in its order, with its label in the text language. */
export function trialPanelParts(l: LaidTrial, lang: Language): PanelPart[] {
  const w = said(lang);
  return [
    ...l.things.map((t) => ({
      id: t.id,
      label: `${thingWord(t.look as Look<Picture>, lang)} ${t.letter}`,
      box: t.box,
    })),
    { id: TRAY, label: w.beside, box: l.tray },
    ...(l.marks.length === 0 ? [] : [{ id: MARKS, label: w.canBe, box: l.tray }]),
    { id: l.balance.id, label: w.balance, box: l.balance.box },
    ...l.balance.pans.map((pan) => ({
      id: pan.id,
      label: trialPanLabel(pan.side, lang),
      box: pan.box,
    })),
    ...(l.button === null ? [] : [{ id: l.button.id, label: w.weigh, box: l.button.box }]),
    ...l.log.map((row) => ({ id: row.id, label: `${w.weighing} ${row.n}`, box: row.box })),
  ];
}

/** What each part shows of the state, by its ID; none for a part that shows nothing of it. */
export function trialLooks(l: LaidTrial, lang: Language): ReadonlyMap<string, string> {
  const w = said(lang);
  const letter = (n: number) => l.things[n - 1]?.letter ?? "";
  const letters = (pan: readonly number[]) => pan.map(letter).join(" ");
  const told = (made: Weighing) =>
    `${letters(made.left)} ${w.against} ${letters(made.right)}: ${w.tilts[made.tilt]}`;
  const on = { left: w.onPan.left, right: w.onPan.right, beside: w.beside };
  const last = l.shown;
  const held = (side: "left" | "right") =>
    l.things
      .filter((t) => t.on === side)
      .map((t) => t.letter)
      .join(" ") || w.empty;
  return new Map([
    ...l.things.map((t, i) => {
      const mark = l.marks[i];
      return [t.id, mark === undefined ? on[t.on] : `${on[t.on]}, ${w.marksSaid[mark]}`] as const;
    }),
    ...(last === undefined ? [] : [[l.balance.id, w.tilts[last.tilt]] as const]),
    ...l.balance.pans.map((pan) => [pan.id, held(pan.side)] as const),
    ...(l.button === null || l.button.lit ? [] : [[l.button.id, w.notNow] as const]),
    ...l.log.map((row) => [row.id, row.made === null ? w.empty : told(row.made)] as const),
  ]);
}

/** What the panel says after a tap the rules took: once the pans are weighed, what they answered. */
export const trialSaid = (l: LaidTrial, weighed: boolean, lang: Language): string => {
  const made = weighed ? l.shown : undefined;
  return made === undefined ? "" : `${said(lang).tilts[made.tilt]}.`;
};
