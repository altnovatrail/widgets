// What the learner's touch means where they weigh things alike: a tap on a thing beside the balance
// puts it on the pan with fewer things, the left where both hold as many, and on a thing on a pan
// takes it off; once the pans are weighed a tap on any thing begins the next weighing with it, the
// others off the pans; and a tap on the button weighs what lies there. The balance, the things' room
// and the log take no tap. Nothing here names the DOM.
import type { Move } from "../../kinds/balance/kind.js";
import { lighterPan, type TrialScene, trialOf } from "../../kinds/balance/trial.js";
import type { Box } from "../frame.js";
import type { LaidTrial } from "./trialLayout.js";

/** What a tap lands on: a thing, by its place among the letters from 1, or the button that weighs. */
export type TrialTarget = { readonly id: string; readonly box: Box } & (
  | { readonly alike: number }
  | { readonly weigh: true }
);

/** What may be tapped, in the keys' order: the things by their letters, then the button. */
export const trialTargets = (l: LaidTrial): readonly TrialTarget[] => [
  ...l.things.map(({ id, box, n }) => ({ id, box, alike: n })),
  ...(l.button === null ? [] : [{ id: l.button.id, box: l.button.box, weigh: true } as const]),
];

/** The move a tap on a target makes at a state. */
export function trialTapOn(scene: TrialScene, state: unknown, target: TrialTarget): Move {
  if ("weigh" in target) return { weigh: true };
  const trial = trialOf(scene, state);
  const n = target.alike;
  const lies = trial.left.includes(n) || trial.right.includes(n);
  return lies && !trial.weighed ? { put: n, on: "beside" } : { put: n, on: lighterPan(trial) };
}
