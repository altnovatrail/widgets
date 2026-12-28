// The panel of boxes in any of its modes, with no DOM: a bag is laid by layout.ts and what a state
// lays over it by shown.ts; things shared out and heaps by spreadLayout.ts and heapsLayout.ts and by
// unitsShown.ts. The panel's document and the handles ask this module alone which, so the modes
// never meet in one layout.
import type { Scene, State } from "../../kinds/boxes/kind.js";
import {
  type AnyMove,
  type AnyScene,
  type AnyState,
  isBag,
  isHeaps,
  isSpread,
} from "../../kinds/boxes/modes.js";
import { countsOf, moveButton, PUT, ROUND } from "../../kinds/boxes/parts.js";
import { DRAW } from "../../kinds/boxes/scene.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import { type Target, tapSaid, targets, undoes } from "./gesture.js";
import { heapsLayout } from "./heapsLayout.js";
import { type Layout, layout } from "./layout.js";
import { answerShown, type Showing, unluckyShown } from "./showings.js";
import { partsOf } from "./shown.js";
import { spreadLayout } from "./spreadLayout.js";
import type { Language } from "./text.js";
import type { UnitsLayout } from "./units.js";
import { unitsAnswer, unitsUnlucky } from "./unitsShowings.js";
import {
  type UnitsMove,
  type UnitsScene,
  type UnitsState,
  unitParts,
  unitTargets,
  unitTold,
} from "./unitsShown.js";

/** The panel laid in any mode. */
export type BoxesLayout = Layout | UnitsLayout;

/** What a tap lands on in any mode, with the move it plays. */
export type AnyTarget = Aimed & { readonly move: AnyMove };

/** Whether a layout is of things shared out or of heaps. */
export const isUnits = (l: BoxesLayout): l is UnitsLayout => "mode" in l;

/** The panel laid for a scene at a width, as each mode's layout says of its arguments. */
export function laidFor(
  scene: AnyScene,
  width: number,
  hidden: readonly string[],
  hosted: boolean,
  lang: Language,
): BoxesLayout {
  if (isSpread(scene)) return spreadLayout(scene, width, hidden, hosted);
  if (isHeaps(scene)) return heapsLayout(scene, width, hidden, hosted);
  return layout(scene, width, hidden, hosted, lang);
}

/** Every part the panel reports at a state, in the order of the kind's parts. */
export const partsAt = (
  l: BoxesLayout,
  scene: AnyScene,
  state: AnyState,
  lang: Language,
): StagePart[] =>
  isUnits(l)
    ? unitParts(l, scene as UnitsScene, state as UnitsState, lang)
    : partsOf(l, scene as Scene, state as State, lang);

/** What a tap may land on at a state, in the keys' order. */
export const reachOf = (l: BoxesLayout, scene: AnyScene, state: AnyState): readonly AnyTarget[] =>
  isUnits(l) ? unitTargets(l, scene as UnitsScene) : targets(l, scene as Scene, state as State);

/** The buttons of a scene that make a move, by their parts. */
export function buttonsOf(scene: AnyScene): readonly string[] {
  if (isBag(scene)) return scene.draw === null ? [] : [DRAW];
  if (isSpread(scene)) {
    return [...(scene.round === null ? [] : [ROUND]), ...(scene.put === null ? [] : [PUT])];
  }
  const counts = countsOf(scene);
  return Array.from({ length: scene.boxes }, (_, i) => i + 1).flatMap((place) =>
    (["give", "take"] as const).flatMap((op) =>
      scene[op] ? counts.map((count) => moveButton(op, place, count)) : [],
    ),
  );
}

/** Whether the panel lays the learner's undo and reset over a scene: one on which a tap plays a move. */
export function undoesOver(scene: AnyScene): boolean {
  if (isBag(scene)) return undoes(scene);
  return scene.choose || buttonsOf(scene).length > 0;
}

/** What the panel says after a tap the rules took, on the parts of the state it played to. */
export function toldAfter(
  target: AnyTarget,
  scene: AnyScene,
  before: AnyState,
  after: AnyState,
  parts: readonly StagePart[],
): string {
  if (isBag(scene)) return tapSaid(target as Target, scene, before as State, after as State, parts);
  const id = unitTold(target as Aimed & { readonly move: UnitsMove }, scene, after as UnitsState);
  return cursorSaid(parts.find((part) => part.id === id));
}

/** The worst luck from a state, or why the scene has none to show. */
export const unluckyAt = (scene: AnyScene, state: AnyState): Showing | string =>
  isBag(scene) ? unluckyShown(scene, state as State) : unitsUnlucky(scene, state as UnitsState);

/** The answer from a state, or why it is not to be shown. */
export const answerAt = (scene: AnyScene, state: AnyState): Showing | string =>
  isBag(scene) ? answerShown(scene, state as State) : unitsAnswer(scene, state as UnitsState);
