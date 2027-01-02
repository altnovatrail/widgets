// The buttons of the panel of solids that make a move, in CSS pixels: the one that lays the layer
// of paint round the cubes without it, the one that saws a painted block apart and puts it
// together, the two that roll a die back and on, the one that lets a tank's stone down, the one
// that lifts a layer of its water out, the two that take a layer of bricks off and lay one, and the
// one that draws the straight line over the faces of a box laid flat;
// and, where a learner builds, the one that makes no move of its own and has a tap on a place take
// a cube off. They stand side by side in the middle of the panel under its figures. A button whose
// move the state has none of lies faded and takes no tap. Nothing here names the DOM.
import { offPart } from "../../kinds/solids/build.js";
import { layingPart, layings, wayPart } from "../../kinds/solids/cuboid.js";
import type { Move, Scene, State } from "../../kinds/solids/kind.js";
import { squareOf } from "../../kinds/solids/kind.js";
import { sawPart } from "../../kinds/solids/paint.js";
import { layersOf, layOffPart, layPart } from "../../kinds/solids/pair.js";
import { layerButton, sinkPart } from "../../kinds/solids/tank.js";
import { rollBackPart, rollPart } from "../../kinds/solids/track.js";
import { wrapPart } from "../../kinds/solids/wrap.js";
import { usual } from "../cards/task.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { Sizes } from "./sizes.js";
import { BUTTON_STATES, buttonLabel, type Language } from "./text.js";

/** The buttons of a scene, by their parts, in the order they lie and the kind names them. */
export function buttonsOf(scene: Scene): readonly string[] {
  if (scene.track !== null) return [rollBackPart, rollPart];
  if (scene.build !== null) return [offPart];
  if (scene.tank !== null) return [...(scene.tank.after === null ? [] : [sinkPart]), layerButton];
  if (scene.pair !== null) return scene.pair.brick ? [layOffPart, layPart] : [];
  if (scene.cuboid !== null) return scene.cuboid.flat ? [wayPart] : [];
  if (scene.block === null) return [];
  return [...(scene.block.bare === null ? [] : [wrapPart]), ...(scene.block.saw ? [sawPart] : [])];
}

/** What of a scene is pressed to make a move: its buttons, and the pairs of a box's faces. */
export const pressesOf = (scene: Scene): readonly string[] => [
  ...buttonsOf(scene),
  ...(scene.cuboid?.flat === true ? layings.map(layingPart) : []),
];

export interface PlacedButton {
  readonly id: string;
  readonly box: Box;
  /** The type of its words, one for the buttons of a panel. */
  readonly size: number;
}

/** The least room beside the buttons and between them, on a panel that has no room for their sizes. */
const EDGE = 4;
const LEAST_GAP = 6;

/** How much wider a button's bold words run than the usual width of their letters. */
const BOLD = 1.06;

/** The widest a button's words are, in their type's size, whatever its press makes of them. */
const widest = (id: string, lang: Language): number =>
  Math.max(...BUTTON_STATES.map((state) => usual(buttonLabel(id, state, lang)))) * BOLD;

/**
 * The buttons in the middle of a width from a top, alike where the words of each fit; else each as
 * wide as its words at any press and the room beside them, nearer each other and then in smaller
 * type where the width is short, so that no press moves or widens one.
 */
export function placeButtons(
  ids: readonly string[],
  s: Sizes,
  width: number,
  top: number,
  lang: Language,
): PlacedButton[] {
  const { height, pad } = s.button;
  const n = ids.length;
  const room = width - 2 * EDGE - (n - 1) * LEAST_GAP;
  const words = ids.map((id) => widest(id, lang));
  const least = words.reduce((sum, each) => sum + each, 0);
  const size = Math.min(s.button.size, (room - 2 * n * pad) / least);
  const needs = words.map((each) => each * size + 2 * pad);
  const alike = Math.min(s.button.width, room / n);
  const spare = Math.max(0, n * alike - (least * size + 2 * n * pad)) / n;
  const wide = needs.every((need) => need <= alike)
    ? needs.map(() => alike)
    : needs.map((need) => need + spare);
  const own = wide.reduce((sum, each) => sum + each, 0);
  const gap = n < 2 ? 0 : Math.min(s.button.gap, LEAST_GAP + (room - own) / (n - 1));
  let x = (width - own - (n - 1) * gap) / 2;
  return ids.map((id, i) => {
    const box = { x, y: top, width: wide[i] as number, height };
    x += box.width + gap;
    return { id, box, size };
  });
}

/** The square the die comes to by a button, or none where the track has no square there. */
export function rollsTo(scene: Scene, state: Pick<State, "square">, id: string): number | null {
  const to = (state.square ?? 1) + (id === rollPart ? 1 : -1);
  return scene.track !== null && to >= 1 && to <= scene.track.squares.length ? to : null;
}

/** What the buttons read of a state. */
export type Pressed = Partial<Pick<State, "square" | "sawn" | "wrapped" | "laid" | "shown">>;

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
    case wayPart:
      return (state.shown ?? null) === null ? null : { way: true };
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
  placed.map(({ id, box, size }) => ({
    id,
    box,
    size,
    label: buttonLabel(id, state, lang),
    on: id === offPart || buttonMove(scene, { ...state, square: squareOf(state) }, id) !== null,
    pressed: id === pressed,
  }));

/** The figures of a button. */
export function buttonFigures({ box, label, on, pressed, size }: LaidButton): Drawn[] {
  const { x, y, width, height } = box;
  const look = `${on ? "" : " off"}${pressed ? " pressed" : ""}`;
  return [
    rect(`button${look}`, x, y, width, height, height / 2),
    words(`button-face${look}`, x + width / 2, y + height / 2, size, label),
  ];
}

/** The room a button's words keep within it, by their middle, whatever face the system lays them in. */
export const faceRoom = (placed: readonly PlacedButton[], x: number, s: Sizes): number =>
  Math.max(
    ...placed.flatMap(({ box }) =>
      Math.abs(box.x + box.width / 2 - x) < 1 ? [box.width - 2 * s.button.pad] : [],
    ),
  );
