// What a touch means on a queue that changes, as moves of the operation change, by the forms the
// scene plays: a tap on a name of the queue chooses it, and a tap then on the place just in front of
// it is the name passing there, or on another name the two swapping; while a name is chosen, the
// button of leaving makes it leave; a tap on the first empty place behind the queue chooses that
// place, and a tap then on a thing among the options is the thing joining.
// The rules judge each move: a tap in front of the first, or a joining thing with no name, is made
// and refused with their code. Nothing here names the DOM.
import type { Move } from "../../kinds/line/kind.js";
import type { Change } from "../../kinds/line/story.js";
import type { Tapped } from "./gesture.js";
import type { Picture } from "./picture.js";
import type { Can } from "./text.js";

/** The part of the button of leaving, which stands under the stage while a name is chosen. */
export const LEAVES = "leaves";

/** A change of the queue: the name, or a swap's two, and what it does. */
export const changeMove = (
  form: Change["form"],
  name: string | readonly [string, string],
): Move => ({
  change: { [form]: typeof name === "string" ? name : [...name] },
});

/** Whether the scene plays a form of a change on the queue the picture shows. */
export const plays = (shown: Picture, form: Change["form"]): boolean =>
  shown.queue?.forms.includes(form) === true;

/** The changes a name chosen may make, by the forms the scene plays. */
export const canChange = (shown: Picture): Can => ({
  passes: plays(shown, "passes"),
  swaps: plays(shown, "swaps"),
  leaves: plays(shown, "leaves"),
});

/** The name of the queue that stands on a place now, or undefined where none of it does. */
export function nameOn(shown: Picture, place: number): string | undefined {
  const queue = shown.queue;
  return queue === null || place < queue.front ? undefined : queue.names[place - queue.front];
}

/** The first empty place behind the queue, where a name joins; undefined where the queue is full. */
export function joinPlace(shown: Picture): number | undefined {
  const queue = shown.queue;
  return queue === null || queue.names.length >= queue.room || !plays(shown, "joins")
    ? undefined
    : queue.front + queue.names.length;
}

/** The name chosen to change: the one on the place chosen, if it holds one. */
export const chosenName = (shown: Picture, picked: number | undefined): string | undefined =>
  picked === undefined ? undefined : nameOn(shown, picked);

/**
 * What a tap on a place does on a queue that changes, with the place chosen, if any: the place
 * chosen tapped again is let go; with a name chosen, the place just in front of it — a name, or
 * what stands before the first — is the name passing, where the scene plays passes; another name is
 * the two swapping, where it plays swaps, else chosen in its stead, as the first empty place behind
 * the queue is; any other place lets the one chosen go.
 */
export function changeOnPlace(shown: Picture, place: number, picked: number | undefined): Tapped {
  if (picked === place) return { picked: null };
  const chosen = chosenName(shown, picked);
  const other = nameOn(shown, place);
  if (chosen !== undefined && place === (picked as number) - 1 && plays(shown, "passes")) {
    return { move: changeMove("passes", chosen), picked: null };
  }
  if (chosen !== undefined && other !== undefined && plays(shown, "swaps")) {
    return { move: changeMove("swaps", [chosen, other]), picked: null };
  }
  // A name is chosen only where the scene plays a change it makes.
  const can = canChange(shown);
  const changes = can.passes || can.swaps || can.leaves;
  if ((other !== undefined && changes) || place === joinPlace(shown)) return { picked: place };
  return picked === undefined ? {} : { picked: null };
}

/**
 * What a tap on a thing among the options does on a queue that changes: with the place a name joins on
 * chosen, the thing joining; else, the name chosen let go, the choice of the thing where the scene
 * plays choices, word to tap that place first where the queue has room for one more, or the thing
 * joining where it has none, which the rules refuse and the bar says why.
 */
export function changeOnBox(shown: Picture, thing: string, picked: number | undefined): Tapped {
  const room = joinPlace(shown);
  if (picked !== undefined && picked === room) {
    return { move: changeMove("joins", thing), picked: null };
  }
  const letGo = picked === undefined ? {} : { picked: null };
  if (shown.choose) return { move: { choose: thing }, ...letGo };
  return room === undefined
    ? { move: changeMove("joins", thing), picked: null }
    : { pickFirst: true, ...letGo };
}
