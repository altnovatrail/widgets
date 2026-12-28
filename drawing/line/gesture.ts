// What the learner's touches and keys on the line mean, as moves of the kind: a tap on a place
// puts a post there where the scene allows posts, else cuts there, else crosses it out, else, where
// the jumper would land on it, jumps there; a stroke across the line at a place cuts it; the jumps'
// buttons jump; the arrows move the keys' cursor along the places; Shift with Enter cuts. On a line
// with the row of options a tap on a place to fill chooses it, and a tap on a thing of the box then
// puts the thing there, or with no place chosen is the choice of the thing. On a queue that
// changes, the taps on its places and its box are the changes', as change.ts has them; on a line of
// gears, the taps on its gears and its panel of ways are the marks', as turn.ts has them; on a row
// joined in pairs, the taps on its cards are the pairs', as pairs.ts has them, and on lists of
// numbers those past a list's last number lay its next, as lists.ts has them; on a row whose steps are
// written those from the next step's gap on write it, as steps.ts has them. Nothing here names the DOM.
import { toFill } from "../../kinds/line/box.js";
import type { Move } from "../../kinds/line/kind.js";
import { lastPlace, placeOn } from "../../kinds/line/line.js";
import { cellAt } from "./box.js";
import { changeOnBox, changeOnPlace } from "./change.js";
import { crossed, type Layout, nearest, type Point, type Shape } from "./layout.js";
import { nextOnPlace } from "./lists.js";
import { pairOnPlace } from "./pairs.js";
import type { Picture } from "./picture.js";
import { stepOnPlace } from "./steps.js";
import { turnOnGear, turnOnWay } from "./turn.js";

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
 * allows cuts, else its cross, put or taken back, where it lets places be crossed out, else a jump
 * of the jumper that lands there, forward first; none on a line only to look at.
 */
export function tapMove(shown: Picture, place: number): Move | undefined {
  if (shown.post) return { post: { at: place } };
  if (shown.cut) return cutMove(place);
  if (shown.cross) return { cross_out: { at: place } };
  if (shown.jumper === undefined) return undefined;
  if (landing(shown, "forward") === place) return jumpMove("forward");
  if (shown.jumper.back && landing(shown, "back") === place) return jumpMove("back");
  return undefined;
}

/**
 * What Enter does on a place, for the canvas's words: a post, a cut, a cross, a pair, a list's next
 * number, a row's next step, or a jump where the jumper lands there; none on a line only to look at, or on a queue
 * that changes.
 */
export function enterDoes(
  shown: Picture,
): "post" | "cut" | "cross" | "jump" | "pair" | "next" | "step" | undefined {
  // On a queue that changes, Enter on a place is a change's, as a tap there is.
  if (shown.queue !== null) return undefined;
  if (shown.post) return "post";
  if (shown.cut) return "cut";
  if (shown.cross) return "cross";
  if (shown.pair) return "pair";
  if (shown.next) return "next";
  if (shown.step) return "step";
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
 * The item the keys' cursor goes to on a line with the row of options, its things counted past the
 * places — or under gears the panel of ways, its ways counted so —: on the line as `cursorStep` has
 * it — but a row's or a ring's Down and an upright line's Right go down to the box, a ring's Up
 * nowhere, and a row's Right goes on from its last place into it —; in the box Left and Right along
 * it, Up back to the place the cursor left, `back`; Home and End to the ends of the line or of the
 * box, where the cursor is. On a row laid in lines, `rows`, each by the indices of its first place
 * and its last, Down and Up go a line shown on or back, to the place under or over, the line's last
 * where it is shorter, and Down from the last line to the box; the first line has `lead` places
 * before the slot the next lines start at. Undefined for another key.
 */
export function itemStep(
  shape: Shape,
  places: number,
  box: number,
  index: number,
  key: string,
  back: number,
  rows: readonly (readonly [number, number])[] = [],
  lead = 0,
): number | undefined {
  const by = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
  const on = by === 0 ? -1 : rows.findIndex(([first, last]) => index >= first && index <= last);
  const next = on < 0 ? undefined : rows[on + by];
  if (next !== undefined) {
    // The place of a line that stands in its first slot under the line before it.
    const start = (i: number) => (rows[i] as readonly [number, number])[0] + (i === 0 ? lead : 0);
    return Math.min(next[1], Math.max(next[0], start(on + by) + index - start(on)));
  }
  if (box === 0) return cursorStep(shape, places, index, key);
  if (index < places) {
    const down = shape === "upright" ? key === "ArrowRight" : key === "ArrowDown";
    const onward = shape === "row" && key === "ArrowRight" && index === places - 1;
    if (down || onward) return places;
    if ((shape === "round" || shape === "figure") && key === "ArrowUp") return undefined;
    return cursorStep(shape, places, index, key);
  }
  const at = index - places;
  if (key === "ArrowUp") return back;
  if (key === "Home") return places;
  if (key === "End") return places + box - 1;
  if (key === "ArrowRight") return places + Math.min(box - 1, at + 1);
  if (key === "ArrowLeft") return places + Math.max(0, at - 1);
  return undefined;
}

/** What a tap, or Enter, on a place or a thing among the options does. */
export interface Tapped {
  readonly move?: Move;
  /** The place now chosen for a fill, by its number, or null where none is; left out where it stays. */
  readonly picked?: number | null;
  /** Whether the bar is to say to tap a place first: a thing of the box tapped with none chosen. */
  readonly pickFirst?: true;
}

/**
 * What a tap does on an item of the keys' sequence — a place by its index, or past the places a
 * thing of the box —, with the place chosen for a fill, if any: a place to fill where the scene
 * plays fills is chosen, and tapped again, let go, with the move a tap makes there; a thing of the
 * box goes on the place chosen, or with none is the choice of it where the scene plays choices;
 * any other place makes the move a tap makes. On a queue that changes, a tap is the changes' alone,
 * so a fill there is its handle's; on a line of gears, the marks', the items past the gears the
 * ways of the panel.
 */
export function tapItem(shown: Picture, index: number, picked: number | undefined): Tapped {
  const places = shown.line.places;
  if (shown.gears !== null) {
    if (index < places) return turnOnGear(shown, shown.line.first + index, picked);
    const way = shown.panel[index - places];
    return way === undefined ? {} : turnOnWay(shown, way, picked);
  }
  const changing = shown.queue !== null;
  if (index >= places) {
    const thing = shown.box[index - places];
    if (thing === undefined) return {};
    if (changing) return changeOnBox(shown, thing, picked);
    if (picked !== undefined && shown.fill)
      return { move: { fill: { at: picked, thing } }, picked: null };
    if (shown.choose) return { move: { choose: thing } };
    return shown.fill ? { pickFirst: true } : {};
  }
  const place = shown.line.first + index;
  if (changing) return changeOnPlace(shown, place, picked);
  if (shown.pair) return pairOnPlace(shown, place, picked);
  if (shown.lists !== null) return nextOnPlace(shown, shown.lists, place);
  if (shown.step) return stepOnPlace(shown, place);
  const move = tapMove(shown, place);
  if (picked === place) return move === undefined ? { picked: null } : { move, picked: null };
  if (shown.fill && toFill(shown.line, place)) return { picked: place };
  return move === undefined ? {} : { move };
}

/**
 * What a press released means, from where it went down to where it came up on the stage, at the
 * stage's scale on the screen: a tap on a thing of the box or a way of the panel under gears, or on
 * the nearest place, as `tapItem`
 * has it; or a stroke, which cuts the place it crosses where the scene allows cuts, and else, where
 * a tap would put a post, says how to cut. `focus` is the item's index a tap moves the keys' cursor
 * to, a thing of the box's past the places.
 */
export function release(
  shown: Picture,
  l: Layout,
  from: Point,
  to: Point,
  scale: number,
  picked?: number,
): Tapped & { readonly focus?: number; readonly cutHow?: true } {
  if (Math.hypot(to.x - from.x, to.y - from.y) * scale > DRIFT) {
    const index = crossed(l, from, to);
    if (index !== undefined && shown.cut)
      return { move: cutMove(l.spots[index]?.number as number) };
    return shown.cut && shown.post ? { cutHow: true } : {};
  }
  const panel = l.box ?? l.ways;
  const cell = panel === undefined ? undefined : cellAt(panel, to);
  const index = cell === undefined ? nearest(l, to) : l.spots.length + cell;
  if (index === undefined) return {};
  return { ...tapItem(shown, index, picked), focus: index };
}

/**
 * What Enter or Space does on an item of the keys' sequence, as `tapItem` has it, but Shift with
 * either on a place cuts there where the scene allows cuts.
 */
export function keyTap(
  shown: Picture,
  index: number,
  shift: boolean,
  picked: number | undefined,
): Tapped {
  if (shift && shown.cut && index < shown.line.places) {
    return { move: cutMove(shown.line.first + index) };
  }
  return tapItem(shown, index, picked);
}
