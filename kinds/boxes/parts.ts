// The parts of a scene of boxes, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name. Of a bag: the bag; a colour's row in it, or a hand's of
// a colour, and each of its balls from the left; its box on the table and each of its slots; the
// button. Of things shared out: the hand, where the scene gives its things, else the line that says
// how many are laid; each box by its place; the buttons of a round and of one thing. Of heaps: the
// line that says how many things are laid; each box by its place from the emptiest, with its
// buttons. Of each, the options. They follow the scene alone, never the layout, so a part keeps its
// ID on an iPad and on a phone. A lesson's step may hide an option, by its ID, and every option once
// each is named; nothing else of the kind hides.
import { hiddenSection } from "../hidden.js";
import { FIVE, type HeapsScene } from "./heaps.js";
import { type AnyScene, isHeaps, isSpread } from "./modes.js";
import {
  ballName,
  boxPart,
  type Color,
  DRAW,
  type Hand,
  type Option,
  optionPart,
  placePart,
  rowPart,
  type Scene,
} from "./scene.js";
import type { SpreadScene } from "./spread.js";

export type Part =
  | {
      readonly id: string;
      readonly of: "bag" | "draw" | "hand" | "laid" | "round" | "put" | "give" | "take";
    }
  | {
      readonly id: string;
      readonly of: "row" | "box";
      readonly color: Color;
      readonly hand?: Hand;
    }
  | {
      readonly id: string;
      readonly of: "ball" | "slot";
      readonly color: Color;
      readonly hand?: Hand;
      readonly place: number;
    }
  | { readonly id: string; readonly of: "heap"; readonly place: number }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The bag's part. */
export const BAG = "bag";
/** The things not in a box yet, and the two buttons that share them out. */
export const HAND = "hand";
export const ROUND = "round";
export const PUT = "put";
/** The line that says how many things are laid, and over heaps of how many. */
export const LAID = "laid";

/** A box by its place from 1, among things shared out and among heaps. */
export const heapPart = (place: number): string => `box-${place}`;
/** The button that puts so many things into a box or takes them out: "give-2", "take5-2". */
export const moveButton = (op: "give" | "take", place: number, count: number): string =>
  `${op}${count === 1 ? "" : count}-${place}`;

/** How many things each button of a box moves: one, and five where the scene lets it. */
export const countsOf = (scene: Pick<HeapsScene, "fives">): readonly number[] =>
  scene.fives ? [1, FIVE] : [1];

type Optioned = { readonly options: readonly Option[] | null };

/** The options a lesson's step hides, by their parts: each one named, every one where all are. */
export const hiddenOptions = (scene: Optioned, hidden: readonly string[]): ReadonlySet<string> =>
  hiddenSection(
    null,
    (scene.options ?? []).map((o) => optionPart(o.id)),
    hidden,
  ).members;

/** The bag, each row with its balls, each box with its slots, a slot for each ball, the button. */
function bagParts(scene: Pick<Scene, "balls" | "draw">): Part[] {
  const all: Part[] = [{ id: BAG, of: "bag" }];
  for (const of of ["row", "box"] as const) {
    for (const { count, ...ball } of scene.balls) {
      const name = ballName(ball);
      const part = of === "row" ? rowPart(name) : boxPart(name);
      all.push({ id: part, of, ...ball });
      for (let place = 1; place <= count; place++) {
        all.push({
          id: placePart(part, place),
          of: of === "row" ? "ball" : "slot",
          ...ball,
          place,
        });
      }
    }
  }
  if (scene.draw !== null) all.push({ id: DRAW, of: "draw" });
  return all;
}

const heapParts = (boxes: number): Part[] =>
  Array.from({ length: boxes }, (_, i) => ({ id: heapPart(i + 1), of: "heap", place: i + 1 }));

const spreadParts = (scene: SpreadScene): Part[] => [
  scene.things === null ? { id: LAID, of: "laid" } : { id: HAND, of: "hand" },
  ...heapParts(scene.boxes),
  ...(scene.round === null ? [] : [{ id: ROUND, of: "round" } as const]),
  ...(scene.put === null ? [] : [{ id: PUT, of: "put" } as const]),
];

const heapsParts = (scene: HeapsScene): Part[] => [
  { id: LAID, of: "laid" },
  ...heapParts(scene.boxes).flatMap((box, i): Part[] => [
    box,
    ...(["give", "take"] as const).flatMap((op) =>
      scene[op]
        ? countsOf(scene).map((count): Part => ({ id: moveButton(op, i + 1, count), of: op }))
        : [],
    ),
  ]),
];

/**
 * Every part of the scene, in its order: what the mode lays, as above, then the options but those
 * the step's hidden parts hide. Any other ID hides nothing.
 */
export function parts(scene: AnyScene, hidden: readonly string[] = []): Part[] {
  let all: Part[];
  if (isSpread(scene)) all = spreadParts(scene);
  else all = isHeaps(scene) ? heapsParts(scene) : bagParts(scene);
  const gone = hiddenOptions(scene, hidden);
  for (const option of scene.options ?? []) {
    const id = optionPart(option.id);
    if (!gone.has(id)) all.push({ id, of: "option", option: option.id });
  }
  return all;
}

/** The options in words, that a task's own buttons say already, by their parts. */
export const offered = (scene: Optioned): readonly string[] =>
  (scene.options ?? []).map((option) => optionPart(option.id));
