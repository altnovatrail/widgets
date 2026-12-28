// A tank of water, in place of a building: its bottom of two lengths, the water so high in it and
// room above; where the scene gives the height the water comes to with a stone in it, the stone,
// which a learner lets down, the water rising, and takes out; and one layer of water a unit of
// length high, which a learner lifts out beside the tank. All of it is counted in small cubes a
// unit of length along each edge: the layer is the bottom, the water the layer as many times as it
// is high, and the stone what the water rose by. The answers are read off the scene.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";
import { isTrue, type Mode, refuse } from "./mode.js";
import { readWords } from "./read.js";

/** The longest side of a tank and the most small cubes under its highest water. */
export const maxTank = 100;
export const maxWater = 10_000;

/** The parts: the tank, the stone, the layer lifted out, and the buttons that move the two. */
export const tankPart = "tank";
export const stonePart = "stone";
export const waterLayerPart = "water-layer";
export const sinkPart = "sink";
export const layerButton = "lift-out";

export interface Tank {
  readonly long: number;
  readonly wide: number;
  readonly high: number;
  readonly water: number;
  /** How high the water stands with the stone in it; null where the scene has no stone. */
  readonly after: number | null;
  readonly label: string | null;
}

/** How many small cubes a layer, the water or the stone is worth; and, for a step, each moved. */
export type TankGoal =
  | { readonly layer: true }
  | { readonly water: true }
  | { readonly stone: true }
  | { readonly sunk: true }
  | { readonly out: true };
export const tankGoals = ["layer", "water", "stone", "sunk", "out"] as const;

/** A tank, or undefined with every error it names. */
export function readTank(value: unknown, errors: SceneError[]): Tank | undefined {
  const path = "/tank";
  const before = errors.length;
  const o = object(value, path, errors, ["size", "water"], ["after", "label"]);
  if (o === undefined) return undefined;
  const at = pointer(path, "size");
  const [long, wide, high] = (array(o.size, at, errors, 3, 3) ?? []).map((n, i) =>
    integer(n, pointer(at, i), errors, 1, maxTank),
  );
  const water = integer(o.water, pointer(path, "water"), errors, 1, maxTank);
  const after =
    o.after === undefined ? null : integer(o.after, pointer(path, "after"), errors, 1, maxTank);
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  if (long === undefined || wide === undefined || high === undefined) return undefined;
  if (water === undefined || after === undefined || errors.length > before) return undefined;
  if (after !== null && after <= water) {
    errors.push({ path: pointer(path, "after"), message: "higher than the water with no stone" });
  }
  const top = after ?? water;
  if (top >= high) {
    errors.push({ path: at, message: "a tank higher than its water, so that none runs over" });
  }
  if (long * wide * top > maxWater) {
    errors.push({ path, message: `${maxWater} small cubes under the water's line at most` });
  }
  return errors.length > before ? undefined : { long, wide, high, water, after, label };
}

export interface Tanked {
  readonly thing: string;
  readonly value: number;
  /** The small cubes of a layer, and how many layers the water is and rises by. */
  readonly witness: { readonly layer: number; readonly water: number; readonly rises?: number };
}

/** The card of a goal of a number of a tank, or what the scene lacks. */
export function tankedOf(goal: TankGoal, tank: Tank, cards: readonly Card[]): Tanked | SceneError {
  const layer = tank.long * tank.wide;
  const rises = tank.after === null ? null : tank.after - tank.water;
  if ("stone" in goal && rises === null) return noStone("stone");
  const [layers, what] =
    "stone" in goal
      ? ([rises ?? 0, "the cubes of the stone"] as const)
      : "water" in goal
        ? ([tank.water, "the cubes of the water"] as const)
        : ([1, "the cubes of a layer"] as const);
  const card = cardOf(cards, layer * layers, what);
  if ("path" in card) return card;
  const witness = { layer, water: tank.water, ...(rises === null ? {} : { rises }) };
  return { thing: card.id, value: layer * layers, witness };
}

/** What a goal of the stone lacks in a tank with none. */
export const noStone = (goal: string): SceneError => ({
  path: "/tank",
  message: `the member "after" is missing: the goal ${goal} asks of a stone`,
});

/** The stone let down or taken out, and a layer lifted out or laid back. */
export const tanking: Mode = {
  start: ({ tank }) =>
    tank === null ? {} : { ...(tank.after === null ? {} : { sunk: false }), out: false },
  holds: ({ tank }, { sunk, out }) =>
    tank === null ||
    (typeof out === "boolean" && (tank.after === null || typeof sunk === "boolean")),
  acts: {
    sink: {
      form: isTrue,
      play: ({ tank }, state) =>
        tank === null || tank.after === null
          ? refuse("op-not-in-scene")
          : { ok: true, state: { ...state, sunk: state.sunk !== true } },
    },
    layer: {
      form: isTrue,
      play: ({ tank }, state) =>
        tank === null
          ? refuse("op-not-in-scene")
          : { ok: true, state: { ...state, out: state.out !== true } },
    },
  },
  moves: ({ tank }) =>
    tank === null
      ? []
      : [...(tank.after === null ? [] : [{ sink: true } as const]), { layer: true }],
  meets({ goal }, state) {
    if (goal === null) return null;
    if ("sunk" in goal) return state.sunk === true;
    return "out" in goal ? state.out === true : null;
  },
};
