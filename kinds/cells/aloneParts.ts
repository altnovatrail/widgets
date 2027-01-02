// The parts of the pictures that take the whole flat panel, by the names a handle, a mark and a
// lesson's step give them. Of a rectangle with strips: "inside", "strip-right", "strip-bottom" and
// "corner", the sides "across" and "up", the buttons "turn-corner" and "turn-strip", and a pair of
// factors by its shorter side, "pair-7". Of a slanting square among triangles: "slant", "hole", the
// legs "leg-short" and "leg-long", the buttons "lay-triangles" and "move-triangles", and, as the
// state lays them, "triangle-1" to "triangle-4" and the squares "square-short" and "square-long". Of
// a square pulled: "rectangle", "outline", the sides "across" and "up", and the buttons at each, as
// "across-more" and "up-less". Of a triangle of small ones: each by its name, "B2", and the sides two
// share where diamonds are laid, "side-B2-B3". Of a table with a ball: "ball", "way", the corners, as
// "upper-left", and the buttons "run", "unfold" and "back". Of a board of shots: its squares by their
// names, "A1". No lesson's step hides one of them.
import { type AloneName, aloneNames } from "./alone.js";
import { namesOf } from "./boards.js";
import { BOUNCE, type BounceOptions, corners } from "./bounce.js";
import { boardOfField } from "./boxes.js";
import type { Scene } from "./kind.js";
import type { Part } from "./parts.js";
import { PINWHEEL, type PinwheelOptions, pinwheelOf, pinwheelStart } from "./pinwheel.js";
import { PULL, pullSides } from "./pull.js";
import type { State } from "./sheet.js";
import { SHOTS, type ShotsOptions } from "./shots.js";
import { type Pair, STRIPS, type StripsOptions, sidePairs, wholeOf } from "./strips.js";
import { placesOf, sidePart, smallOf, TRIANGLES, type TrianglesOptions } from "./triangles.js";

const pictures = (...ids: readonly string[]): readonly Part[] =>
  ids.map((id) => ({ id, of: "picture" }));
const buttons = (...ids: readonly string[]): readonly Part[] =>
  ids.map((id) => ({ id, of: "button" }));

/** The part of a pair of factors among the buttons. */
export const pairPart = ([short]: Pair): string => `pair-${short}`;

/** The button that pulls a side a step longer, or shorter. */
export const pullPart = (side: string, longer: boolean): string =>
  `${side}-${longer ? "more" : "less"}`;

/** The pairs of factors that stand as buttons under a rectangle with strips. */
export const pairsShown = (options: StripsOptions): readonly Pair[] =>
  options.pairs === true ? sidePairs(wholeOf(options)) : [];

function pinwheelParts(options: PinwheelOptions, state: State): readonly Part[] {
  const { laid, moved } = pinwheelOf(state) ?? pinwheelStart(options);
  return [
    ...pictures("slant", ...(options.inside === true ? ["hole"] : [])),
    ...pictures("leg-short", "leg-long"),
    ...buttons("lay-triangles", "move-triangles"),
    ...pictures(...(laid ? [1, 2, 3, 4].map((n) => `triangle-${n}`) : [])),
    ...pictures(...(moved ? ["square-short", "square-long"] : [])),
  ];
}

/** The squares of a board by their names, in reading order. */
export const squaresOf = (options: ShotsOptions): readonly string[] =>
  namesOf(
    boardOfField(options),
    Array.from({ length: options.rows * options.cols }, (_, cell) => cell),
  );

const table: Readonly<Record<AloneName, (options: unknown, state: State) => readonly Part[]>> = {
  [STRIPS]: (options) => [
    ...pictures("inside", "strip-right", "strip-bottom", "corner", "across", "up"),
    ...buttons("turn-corner", "turn-strip"),
    ...buttons(...pairsShown(options as StripsOptions).map(pairPart)),
  ],
  [PINWHEEL]: (options, state) => pinwheelParts(options as PinwheelOptions, state),
  [PULL]: () => [
    ...pictures("rectangle", "outline", "across", "up"),
    ...buttons(...pullSides.flatMap((side) => [pullPart(side, false), pullPart(side, true)])),
  ],
  [TRIANGLES]: (options) => {
    const { side, lay } = options as TrianglesOptions;
    return [
      ...pictures(...smallOf(side).map(({ id }) => id)),
      ...buttons(...(lay === true ? placesOf(side).flat().map(sidePart) : [])),
    ];
  },
  [BOUNCE]: (options) => [
    ...pictures("ball", "way", ...corners),
    ...buttons("run", ...((options as BounceOptions).unfold === true ? ["unfold"] : []), "back"),
  ],
  [SHOTS]: (options) => pictures(...squaresOf(options as ShotsOptions)),
};

/** The scene's operation with a picture of its own, by its name and its parameters, if it has one. */
export function aloneOf(
  scene: Scene,
): { readonly name: AloneName; readonly options: unknown } | undefined {
  for (const { op, options } of scene.operations) {
    const name = aloneNames.find((alone) => alone === op.name);
    if (name !== undefined) return { name, options };
  }
  return undefined;
}

/** The parts of the picture that takes the scene's panel at a state; undefined where none does. */
export function aloneParts(scene: Scene, state: State): readonly Part[] | undefined {
  const alone = aloneOf(scene);
  return alone === undefined ? undefined : table[alone.name](alone.options, state);
}
