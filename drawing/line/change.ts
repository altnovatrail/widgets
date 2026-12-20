// What a touch means on a queue that changes, as moves of the operation change: a tap on a name of
// the queue chooses it, and a tap then on the place just in front of it is the name passing there;
// while a name is chosen, the button of leaving makes it leave; a tap on the first empty place
// behind the queue chooses that place, and a tap then on a thing among the options is the thing joining.
// The rules judge each move: a tap in front of the first, or a joining thing with no name, is made
// and refused with their code. Nothing here names the DOM.
import type { Move } from "../../kinds/line/kind.js";
import type { changeForms } from "../../kinds/line/story.js";
import type { Tapped } from "./gesture.js";
import type { Picture } from "./picture.js";

/** The part of the button of leaving, which stands under the stage while a name is chosen. */
export const LEAVES = "leaves";

/** A change of the queue: the name and what it does. */
export const changeMove = (form: (typeof changeForms)[number], name: string): Move => ({
  change: { [form]: name },
});

/** The name of the queue that stands on a place now, or undefined where none of it does. */
export function nameOn(shown: Picture, place: number): string | undefined {
  const queue = shown.queue;
  return queue === null || place < queue.front ? undefined : queue.names[place - queue.front];
}

/** The first empty place behind the queue, where a name joins; undefined where the queue is full. */
export function joinPlace(shown: Picture): number | undefined {
  const queue = shown.queue;
  return queue === null || queue.names.length >= queue.room
    ? undefined
    : queue.front + queue.names.length;
}

/** The name chosen to change: the one on the place chosen, if it holds one. */
export const chosenName = (shown: Picture, picked: number | undefined): string | undefined =>
  picked === undefined ? undefined : nameOn(shown, picked);

/**
 * What a tap on a place does on a queue that changes, with the place chosen, if any: the place
 * chosen tapped again is let go; with a name chosen, the place just in front of it — a name, or
 * what stands before the first — is the name passing; another name, or the first empty place
 * behind the queue, is chosen in its stead; any other place lets the one chosen go.
 */
export function changeOnPlace(shown: Picture, place: number, picked: number | undefined): Tapped {
  if (picked === place) return { picked: null };
  const chosen = chosenName(shown, picked);
  if (chosen !== undefined && place === (picked as number) - 1) {
    return { move: changeMove("passes", chosen), picked: null };
  }
  if (nameOn(shown, place) !== undefined || place === joinPlace(shown)) return { picked: place };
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
