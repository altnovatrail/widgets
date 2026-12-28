// The buttons of the panel of solids that make a move, in CSS pixels: the one that lays the layer
// of paint round the cubes without it, the one that saws a painted block apart and puts it
// together, the two that roll a die back and on, the one that lets a tank's stone down, the one
// that lifts a layer of its water out, and the two that take a layer of bricks off and lay one;
// and, where a learner builds, the one that makes no move of its own and has a tap on a place take
// a cube off. They stand side by side in the middle of the panel under its figures. A button whose
// move the state has none of lies faded and takes no tap. Nothing here names the DOM.
import { offPart } from "../../kinds/solids/build.js";
import type { Move, Scene, State } from "../../kinds/solids/kind.js";
import { squareOf } from "../../kinds/solids/kind.js";
import { sawPart } from "../../kinds/solids/paint.js";
import { layersOf, layOffPart, layPart } from "../../kinds/solids/pair.js";
import { layerButton, sinkPart } from "../../kinds/solids/tank.js";
import { rollBackPart, rollPart } from "../../kinds/solids/track.js";
import { wrapPart } from "../../kinds/solids/wrap.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { Sizes } from "./sizes.js";
import { buttonLabel, type Language } from "./text.js";

/** The buttons of a scene, by their parts, in the order they lie and the kind names them. */
export function buttonsOf(scene: Scene): readonly string[] {
  if (scene.track !== null) return [rollBackPart, rollPart];
  if (scene.build !== null) return [offPart];
  if (scene.tank !== null) return [...(scene.tank.after === null ? [] : [sinkPart]), layerButton];
  if (scene.pair !== null) return scene.pair.brick ? [layOffPart, layPart] : [];
  if (scene.block === null) return [];
  return [...(scene.block.bare === null ? [] : [wrapPart]), ...(scene.block.saw ? [sawPart] : [])];
}

export interface PlacedButton {
  readonly id: string;
  readonly box: Box;
}

/** The least room beside the buttons and between them, on a panel that has no room for their sizes. */
const EDGE = 4;
const LEAST_GAP = 6;

/** The buttons in the middle of a width from a top, nearer each other and then narrower where it is short. */
export function placeButtons(
  ids: readonly string[],
  s: Sizes,
  width: number,
  top: number,
): PlacedButton[] {
  const { height } = s.button;
  const n = ids.length;
  const room = width - 2 * EDGE;
  const own = Math.min(s.button.width, (room - (n - 1) * LEAST_GAP) / n);
  const gap = Math.min(s.button.gap, n < 2 ? 0 : (room - n * own) / (n - 1));
  const all = n * own + (n - 1) * gap;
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

/** What the buttons read of a state. */
export type Pressed = Partial<Pick<State, "square" | "sawn" | "wrapped" | "laid">>;

/** The move a button makes in a state, or none where it has none now. */
export function buttonMove(scene: Scene, state: Pressed, id: string): Move | null {
  switch (id) {
    case sawPart:
      return state.wrapped === false ? null : { saw: true };
    case wrapPart:
      return state.sawn === true ? null : { wrap: true };
    case sinkPart:
      return { sink: true };
    case layerButton:
      return { layer: true };
    case layPart:
    case layOffPart: {
      const to = (state.laid ?? 0) + (id === layPart ? 1 : -1);
      const most = scene.pair === null ? 0 : layersOf(scene.pair);
      return to >= 0 && to <= most ? { lay: to } : null;
    }
    default: {
      const roll = rollsTo(scene, state, id);
      return roll === null ? null : { roll };
    }
  }
}

export interface LaidButton extends PlacedButton {
  readonly label: string;
  readonly on: boolean;
  /** Whether it is pressed, and stays so until the next press. */
  readonly pressed: boolean;
}

/**
 * Each button as the state has it: its words, and whether it makes a move now; the one that has a
 * tap take a cube off, pressed or not.
 */
export const layButtons = (
  scene: Scene,
  state: State,
  placed: readonly PlacedButton[],
  lang: Language,
  pressed: string | null = null,
): LaidButton[] =>
  placed.map(({ id, box }) => ({
    id,
    box,
    label: buttonLabel(id, state, lang),
    on: id === offPart || buttonMove(scene, { ...state, square: squareOf(state) }, id) !== null,
    pressed: id === pressed,
  }));

/** The figures of a button. */
export function buttonFigures({ box, label, on, pressed }: LaidButton, s: Sizes): Drawn[] {
  const { x, y, width, height } = box;
  const look = `${on ? "" : " off"}${pressed ? " pressed" : ""}`;
  return [
    rect(`button${look}`, x, y, width, height, height / 2),
    words(`button-face${look}`, x + width / 2, y + height / 2, s.button.size, label),
  ];
}
