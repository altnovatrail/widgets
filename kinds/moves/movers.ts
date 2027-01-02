// Who may go along a road of moves, and how long a name of the panel's pictures is: what its modes
// of a road, of two days and of a stream share.
import type { Picture } from "../line/things.js";

/** The longest name of a jug or a mover, in characters. */
export const maxLabel = 8;

/** The pictures of the line's set a mover may be: those that go along a road. */
export const movers = [
  ...["turtle", "snail", "hedgehog", "mouse", "horse", "elephant", "camel", "dog", "cat"],
  ...["rabbit", "fox", "girl", "boy", "bicycle", "scooter", "car", "bus", "lorry", "tractor"],
  ...["bear", "frog"],
] as const satisfies readonly Picture[];
export type MoverPicture = (typeof movers)[number];
