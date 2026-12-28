// A painted cube told from its inside out: the scene gives the small cubes without paint alone, 1, 8
// or 27, themselves a cube, and the panel draws them bare; a learner lays one layer of painted
// cubes round them on every side, and the whole painted cube is known, two small cubes longer along
// each edge. Laid round, it is a painted block like any other: it is sawn apart, and its cubes are
// counted by their painted faces. A goal asks the edge of the bare cubes or of the whole.
import { integer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";
import { isTrue, type Mode, refuse } from "./mode.js";
import type { Scene } from "./scene.js";
import type { Cube } from "./sight.js";

/** The part of the button that lays the layer round the bare cubes and takes it off. */
export const wrapPart = "wrap";

/** How many cubes without paint a scene gives, by the edge of the cube they make. */
export const bareCounts: Readonly<Record<number, number>> = { 1: 1, 8: 2, 27: 3 };
const mostBare = Math.max(...Object.keys(bareCounts).map(Number));

/** The edges a goal asks: of the cubes without paint, or of the whole with the layer round them. */
export const edgeNames = ["inside", "whole"] as const;
export type EdgeName = (typeof edgeNames)[number];

/** The edge of a cube asked; and, for a step, the layer laid round. */
export type EdgeGoal = { readonly edge: EdgeName };
export type WrappedGoal = { readonly wrapped: true };

/** The edge of the cube so many cubes without paint make, or undefined with its error. */
export function readBare(value: unknown, path: string, errors: SceneError[]): number | undefined {
  const count = integer(value, path, errors, 1, mostBare);
  if (count === undefined) return undefined;
  const edge = bareCounts[count];
  if (edge === undefined) errors.push({ path, message: "1, 8 or 27: the cubes of a cube" });
  return edge;
}

/** Whether a cube of the whole is one without paint, by the edge of the bare ones. */
export const isBare = (bare: number, { x, y, z }: Cube): boolean =>
  [x, y, z].every((n) => n >= 1 && n <= bare);

export interface Edged {
  readonly thing: string;
  readonly value: number;
  readonly witness: { readonly inside: number; readonly whole: number };
}

/** The card of the edge of the bare cubes, or of the whole, by the block the whole is. */
export function edgeOf(
  { edge }: EdgeGoal,
  { long }: { readonly long: number },
  cards: readonly Card[],
): Edged | SceneError {
  const witness = { inside: long - 2, whole: long };
  const card = cardOf(cards, witness[edge], `the edge ${edge === "whole" ? "of the whole" : edge}`);
  return "path" in card ? card : { thing: card.id, value: witness[edge], witness };
}

const wraps = (scene: Scene): boolean => scene.block !== null && scene.block.bare !== null;

/** The layer laid round the bare cubes, or taken off, but not once the whole is sawn apart. */
export const wrapping: Mode = {
  start: (scene) => (wraps(scene) ? { wrapped: false } : {}),
  holds: (scene, { wrapped, sawn }) =>
    !wraps(scene) || (typeof wrapped === "boolean" && (wrapped || sawn !== true)),
  acts: {
    wrap: {
      form: isTrue,
      play(scene, state) {
        if (!wraps(scene)) return refuse("op-not-in-scene");
        if (state.sawn === true) return refuse("sawn");
        return { ok: true, state: { ...state, wrapped: state.wrapped !== true } };
      },
    },
  },
  moves: (scene, state) => (wraps(scene) && state.sawn !== true ? [{ wrap: true }] : []),
  meets: ({ goal }, state) => (goal !== null && "wrapped" in goal ? state.wrapped === true : null),
};
