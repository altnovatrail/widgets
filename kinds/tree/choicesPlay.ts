// The moves of the kind tree's mode of places, and what its goals ask. A learner opens the next
// place, open, which leaves one branch drawn for all like it; and, once every place stands open,
// frames the ends that hold one set, same, a second time letting the frame go. A fork's option
// supposes how the ends are counted, suppose, which no tap makes and no goal reads. The state holds
// how many places stand open and the frame, never which choice the branch takes: that is the
// scene's, so that one position is one state. What a goal asks is read off the scene, but the places
// open and the frame, which the fewest taps reach.
import type { Json } from "../../cores/kind.js";
import { type Choices, type Claim, claims, mayFrame } from "./choices.js";
import type { Scene } from "./scene.js";

/** A scene with places. */
export type ChoicesScene = Scene & { readonly choices: Choices };
export const inPlaces = (scene: Scene): scene is ChoicesScene => scene.choices !== null;

/** What a state of the places holds, whatever the scene plays. */
export interface PlacesHeld {
  readonly open: number;
  readonly same: boolean;
  readonly supposed: Claim | null;
  readonly chosen: string | null;
}

/** What a move of the places leads to: what it leaves held, or why it is refused. */
export type PlacesPlayed = PlacesHeld | string;

const member = (state: unknown, name: string): unknown =>
  typeof state === "object" && state !== null
    ? (state as { readonly [name: string]: unknown })[name]
    : undefined;

/** How many places a state holds open: all of them where the scene plays no open. */
export function openOf(scene: ChoicesScene, state: unknown): number {
  const all = scene.choices.places.length;
  if (!scene.open) return all;
  const value = member(state, "open");
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= all
    ? value
    : 1;
}

/** Whether every place stands open, so that the ends are there to frame. */
export const allOpen = (scene: ChoicesScene, state: unknown): boolean =>
  openOf(scene, state) === scene.choices.places.length;

/** Whether a state holds the ends of one set framed. */
export const isFramed = (scene: ChoicesScene, state: unknown): boolean =>
  scene.same && allOpen(scene, state) && member(state, "same") === true;

/** Whether a claim may be made of the places: sets only where its ends can be framed. */
export const mayClaim = (choices: Choices, claim: unknown): claim is Claim =>
  (claims as readonly unknown[]).includes(claim) && (claim !== "sets" || mayFrame(choices));

/** How a state supposes the ends counted, or null. */
export function claimOf(scene: ChoicesScene, state: unknown): Claim | null {
  const value = member(state, "supposed");
  if (!scene.suppose || isFramed(scene, state)) return null;
  return mayClaim(scene.choices, value) ? value : null;
}

/** The state of the places by what it holds: a member for what the scene plays. */
export const placesState = (
  scene: ChoicesScene,
  held: PlacesHeld,
): { readonly [member: string]: Json } => ({
  ...(scene.open ? { open: held.open } : {}),
  ...(scene.same ? { same: held.same } : {}),
  ...(scene.suppose ? { supposed: held.supposed } : {}),
  ...(scene.choose ? { chosen: held.chosen } : {}),
});

export const placesHeld = (
  scene: ChoicesScene,
  state: unknown,
  chosen: string | null,
): PlacesHeld => ({
  open: openOf(scene, state),
  same: isFramed(scene, state),
  supposed: claimOf(scene, state),
  chosen,
});

/**
 * The next place opened, what a fork's option supposed let go. Refused where the scene plays no
 * open, and where every place stands open, `open`.
 */
export function openNext(scene: ChoicesScene, held: PlacesHeld, value: unknown): PlacesPlayed {
  if (!scene.open) return "op-not-in-scene";
  if (value !== true) return "not-a-move";
  if (held.open === scene.choices.places.length) return "open";
  return { ...held, open: held.open + 1, supposed: null };
}

/**
 * The ends of one set framed, or let go, and what a fork's option supposed with it. Refused where
 * the scene plays no same, and while a place is still to open, `not-open`.
 */
export function frameSame(scene: ChoicesScene, held: PlacesHeld, value: unknown): PlacesPlayed {
  if (!scene.same) return "op-not-in-scene";
  if (value !== true) return "not-a-move";
  if (held.open < scene.choices.places.length) return "not-open";
  return { ...held, same: !held.same, supposed: null };
}

/**
 * How the ends are counted, as a fork's option has it, the one supposed again let go; the frame, which
 * is a count of its own, goes with it. Refused where
 * the scene plays no suppose, and for a claim the places cannot make, `no-claim`.
 */
export function claimEnds(scene: ChoicesScene, held: PlacesHeld, value: unknown): PlacesPlayed {
  if (!scene.suppose) return "op-not-in-scene";
  if (typeof value !== "string") return "not-a-move";
  if (!mayClaim(scene.choices, value)) return "no-claim";
  return { ...held, same: false, supposed: held.supposed === value ? null : value };
}

/** Whether a state meets a goal of the places open or of the frame; null for any other goal. */
export function placesMeet(scene: ChoicesScene, state: unknown): boolean | null {
  const { goal } = scene;
  if (goal?.choices === "open") return openOf(scene, state) >= (goal.places as number);
  return goal?.choices === "same" ? isFramed(scene, state) : null;
}
