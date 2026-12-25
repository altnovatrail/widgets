// The buttons of the panel of solids that make a move, in CSS pixels: the one that saws a painted
// block apart and puts it together, and the two that roll a die back and on, side by side in the
// middle of the panel under its figures. A button whose move the state has none of lies faded and
// takes no tap. Nothing here names the DOM.
import type { Scene, State } from "../../kinds/solids/kind.js";
import { squareOf } from "../../kinds/solids/kind.js";
import { sawPart } from "../../kinds/solids/paint.js";
import { rollBackPart, rollPart } from "../../kinds/solids/track.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { Sizes } from "./sizes.js";
import { buttonLabel, type Language } from "./text.js";

/** The buttons of a scene, by their parts, in the order they lie and the kind names them. */
export function buttonsOf(scene: Scene): readonly string[] {
  if (scene.track !== null) return [rollBackPart, rollPart];
  return scene.block?.saw === true ? [sawPart] : [];
}

export interface PlacedButton {
  readonly id: string;
  readonly box: Box;
}

/** The buttons in the middle of a width from a top. */
export function placeButtons(
  ids: readonly string[],
  s: Sizes,
  width: number,
  top: number,
): PlacedButton[] {
  const { width: own, height, gap } = s.button;
  const all = ids.length * own + (ids.length - 1) * gap;
  return ids.map((id, i) => ({
    id,
    box: { x: (width - all) / 2 + i * (own + gap), y: top, width: own, height },
  }));
}

/** The square the die comes to by a button, or none where the track has no square there. */
export function rollsTo(scene: Scene, state: Pick<State, "square">, id: string): number | null {
  const to = (state.square ?? 1) + (id === rollPart ? 1 : -1);
  return scene.track !== null && to >= 1 && to <= scene.track.squares.length ? to : null;
}

export interface LaidButton extends PlacedButton {
  readonly label: string;
  readonly on: boolean;
}

/** Each button as the state has it: its words, and whether it makes a move now. */
export const layButtons = (
  scene: Scene,
  state: State,
  placed: readonly PlacedButton[],
  lang: Language,
): LaidButton[] =>
  placed.map(({ id, box }) => ({
    id,
    box,
    label: buttonLabel(id, state.sawn === true, lang),
    on: id === sawPart || rollsTo(scene, { square: squareOf(state) }, id) !== null,
  }));

/** The figures of a button. */
export function buttonFigures({ box, label, on }: LaidButton, s: Sizes): Drawn[] {
  const { x, y, width, height } = box;
  const off = on ? "" : " off";
  return [
    rect(`button${off}`, x, y, width, height, height / 2),
    words(`button-face${off}`, x + width / 2, y + height / 2, s.button.size, label),
  ];
}
