// What the learner's touches and keys on the line mean, as moves of the kind: a tap on a place
// puts a post there where the scene allows posts, else cuts there, else, where the jumper would
// land on it, jumps there; a stroke across the line at a place cuts it; the jumps' buttons jump;
// the arrows move the keys' cursor along the places; Shift with Enter cuts. Nothing here names the DOM.
import type { Move } from "../../kinds/line/kind.js";
import { lastPlace, placeOn } from "../../kinds/line/line.js";
import { crossed, type Layout, nearest, type Point, type Shape } from "./layout.js";
import type { Picture } from "./picture.js";

/** The place a jump of the jumper lands on, or undefined where it would leave an open line. */
export function landing(shown: Picture, way: "forward" | "back"): number | undefined {
  const jumper = shown.jumper;
  if (jumper === undefined) return undefined;
  const line = shown.line;
  const to = placeOn(line, jumper.at, way === "forward" ? jumper.step : -jumper.step);
  return to < line.first || to > lastPlace(line) ? undefined : to;
}

/** A jump of the jumper. */
export const jumpMove = (way: "forward" | "back"): Move => ({ jump: way });

/** A cut at a place. */
export const cutMove = (place: number): Move => ({ cut: { at: place } });

/**
 * The move a tap on a place makes: a post where the scene allows posts, else a cut where it
 * allows cuts, else a jump of the jumper that lands there, forward first; none on a line only to
 * look at.
 */
export function tapMove(shown: Picture, place: number): Move | undefined {
  if (shown.post) return { post: { at: place } };
  if (shown.cut) return cutMove(place);
  if (shown.jumper === undefined) return undefined;
  if (landing(shown, "forward") === place) return jumpMove("forward");
  if (shown.jumper.back && landing(shown, "back") === place) return jumpMove("back");
  return undefined;
}

/**
 * What Enter does on a place, for the canvas's words: a post, a cut, or a jump where the jumper
 * lands there; none on a line only to look at.
 */
export function enterDoes(shown: Picture): "post" | "cut" | "jump" | undefined {
  if (shown.post) return "post";
  if (shown.cut) return "cut";
  return shown.jumper === undefined ? undefined : "jump";
}

/**
 * The place the keys' cursor goes to from a place, by its index, at a key: along a row by Left
 * and Right, up an upright line by Up and Down, round a ring by either pair, Right and Down
 * forward, going on round it; Home and End to the first and the last. Undefined for another key.
 */
export function cursorStep(
  shape: Shape,
  places: number,
  index: number,
  key: string,
): number | undefined {
  if (key === "Home") return 0;
  if (key === "End") return places - 1;
  const forward =
    shape === "row"
      ? { ArrowRight: 1, ArrowLeft: -1 }
      : shape === "upright"
        ? { ArrowUp: 1, ArrowDown: -1 }
        : { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  const by = (forward as Record<string, number>)[key];
  if (by === undefined) return undefined;
  if (shape === "round" || shape === "figure") return (index + by + places) % places;
  return Math.min(places - 1, Math.max(0, index + by));
}

/** How far a pointer may drift, in CSS pixels on the screen, and still tap. */
export const DRIFT = 10;

/**
 * What a press released means, from where it went down to where it came up on the stage, at the
 * stage's scale on the screen: a tap on the nearest place, its move where it makes one; or a
 * stroke, which cuts the place it crosses where the scene allows cuts, and else, where a tap
 * would put a post, says how to cut. `focus` is the place's index a tap moves the keys' cursor to.
 */
export function release(
  shown: Picture,
  l: Layout,
  from: Point,
  to: Point,
  scale: number,
): { readonly move?: Move; readonly focus?: number; readonly cutHow?: true } {
  if (Math.hypot(to.x - from.x, to.y - from.y) * scale > DRIFT) {
    const index = crossed(l, from, to);
    if (index !== undefined && shown.cut)
      return { move: cutMove(l.spots[index]?.number as number) };
    return shown.cut && shown.post ? { cutHow: true } : {};
  }
  const index = nearest(l, to);
  if (index === undefined) return {};
  const move = tapMove(shown, l.spots[index]?.number as number);
  return move === undefined ? { focus: index } : { move, focus: index };
}

/** The move Enter or Space makes on a place: Shift with either cuts where the scene allows cuts. */
export const keyMove = (shown: Picture, place: number, shift: boolean): Move | undefined =>
  shift && shown.cut ? cutMove(place) : tapMove(shown, place);
