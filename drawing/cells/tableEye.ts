// The eye over the sheet on the canvas, worked out apart from the document: the place it stands at —
// first by the sheet's size and the canvas's width —, its move to the other place, its turn by a
// drag begun off the sheet or by the tutor, and the framing, which glides to the one wanted. Time is
// the caller's, in milliseconds.
import type { TurnTo } from "./showing.js";
import {
  type Area,
  type Camera,
  cameraOf,
  easeFit,
  eyeOf,
  type Fit,
  framing,
  leastSide,
  MOVE,
  orbit,
  PRESETS,
  type Preset,
  presetAt,
  TAP_SLOP,
  turned,
  type Vec2,
} from "./table.js";

/** Where the eye stands: on the table, as the prototype has it, or straight above the sheet. */
export type Position = keyof typeof PRESETS;

/**
 * The longer side, in cells, from which a sheet is first seen from above at any width: on the
 * table, at a phone's width, the far row of a larger sheet is laid smaller than a word at the
 * drawing's least size. A frame takes as long from either place, so its time sets no bound of its
 * own.
 */
export const ABOVE_FROM = 10;

/** The canvas's width to its height, the prototype's, which the widget asks the host for. */
export const RATIO = 16 / 10;

/** The least side of a pointer's target that WCAG 2.2 asks, in CSS pixels. */
export const TARGET = 24;

/**
 * Where the eye first stands over a sheet: above a large one; above a smaller one too where, on a
 * canvas of the width in CSS pixels and the proportion the widget asks, the table lays a cell
 * under a pointer's target and above lays none, so that a narrow widget gives a finger cells it
 * can take; on the table otherwise, and wherever the width is not known yet. The proportion, not
 * the canvas's height as it is: until the host gives the widget the height it asks, the canvas
 * fills whatever room the host first gave.
 */
export function firstPosition(rows: number, cols: number, width = 0): Position {
  if (Math.max(rows, cols) >= ABOVE_FROM) return "above";
  if (width <= 0) return "table";
  const least = (p: Position) => leastSide(rows, cols, PRESETS[p], width, width / RATIO);
  return least("table") < TARGET && least("above") >= TARGET ? "above" : "table";
}

/** The canvas's box in CSS pixels, and its pixels to a CSS pixel. */
export interface CanvasSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

/** A fit this near the one wanted is taken for it: a hundredth of a percent of its scale, a twentieth of a pixel. */
function near(a: Fit, b: Fit): boolean {
  return (
    Math.abs(a.f - b.f) <= 1e-4 * b.f &&
    Math.abs(a.cx - b.cx) * b.f <= 0.05 &&
    Math.abs(a.cy - b.cy) * b.f <= 0.05
  );
}

/** The eye over a sheet whose size size gives, as the play has it at the time. */
export class TableEye {
  readonly #size: () => { readonly rows: number; readonly cols: number };
  #position: Position;
  // Whether the eye's place is held: once the learner presses or keys in the widget, a move is
  // shown, the switch moves the eye, a drag or the tutor turns it, or a place was given. Until then
  // each width the canvas takes stands it again, so that a host that lays the iframe at a
  // provisional width first, or grows it in, gets the place of the width it settles at.
  #held: boolean;
  // The eye turned off its place, by a drag or the tutor; none while it stands at its place.
  #turn?: Preset;
  #move?: { readonly from: Preset; readonly began: number };
  // A pointer pressed off the sheet and off the tabs: where it was last, and whether it has gone
  // far enough to turn the eye.
  #spin?: { last: Vec2; readonly at: Vec2; turning: boolean };
  #fit?: Fit;
  // Whether the framing drawn last is still on its way to the one wanted.
  #gliding = true;
  #areas: readonly Area[] = [];
  #screen: CanvasSize = { width: 0, height: 0, dpr: 1 };

  /** The eye first stands at the place given, or where the sheet and the canvas's width put it. */
  constructor(size: () => { readonly rows: number; readonly cols: number }, position?: Position) {
    this.#size = size;
    const { rows, cols } = size();
    this.#position = position ?? firstPosition(rows, cols);
    this.#held = position !== undefined;
  }

  /** The place the eye stands at, goes to while it moves, or was turned off. */
  get position(): Position {
    return this.#position;
  }

  /** Whether the eye stands, or goes, off its place, turned by a drag or the tutor. */
  get turned(): boolean {
    return this.#turn !== undefined;
  }

  /**
   * The canvas's size in CSS pixels; each with a width stands the eye where the sheet and that
   * width put it, at once, its framing too, until its place is held.
   */
  resize(screen: CanvasSize): void {
    this.#screen = screen;
    this.#gliding = true;
    if (this.#held || screen.width <= 0) return;
    const { rows, cols } = this.#size();
    const position = firstPosition(rows, cols, screen.width);
    if (position === this.#position) return;
    this.#position = position;
    // The framing drawn for the other place is no start to glide from.
    this.#fit = undefined;
  }

  /**
   * Holds the eye's place at every later width until the next scene: the learner has touched the
   * widget, or a move has been shown, where it stands.
   */
  hold(): void {
    this.#held = true;
  }

  /** A new scene: the framing and the eye's turn go, and it stands where the sheet's size and the canvas's width put it. */
  restart(): void {
    this.#areas = [];
    this.#fit = undefined;
    this.#gliding = true;
    this.#move = undefined;
    this.#turn = undefined;
    this.#spin = undefined;
    this.#held = false;
    const { rows, cols } = this.#size();
    this.#position = firstPosition(rows, cols, this.#screen.width);
  }

  /**
   * Sends the eye to the other place, or, turned, back to the place it was turned off: in half a
   * second, eased, or at once with reduced motion.
   */
  toggle(now: number, reduced: boolean): void {
    const from = this.#preset(now);
    this.#held = true;
    if (this.#turn === undefined) this.#position = this.#position === "table" ? "above" : "table";
    this.#turn = undefined;
    this.#move = reduced ? undefined : { from, began: now };
  }

  /**
   * Turns the eye as the tutor asks: to the place named, then to the azimuth and the elevation
   * given, each kept from where the eye stands, or from the place named, where not given; in half
   * a second, eased, or at once with reduced motion. Angles that a place has are that place.
   */
  turnTo(to: TurnTo, now: number, reduced: boolean): void {
    const from = this.#preset(now);
    this.#held = true;
    if (to.place !== undefined) {
      this.#position = to.place;
      this.#turn = undefined;
    }
    const base = this.#turn ?? PRESETS[this.#position];
    const azimuth = to.azimuth ?? base.azimuth;
    const elevation = to.elevation ?? base.elevation;
    // The same angle, a whole turn apart or not, as degrees in radians come out.
    const same = (a: number, b: number) => Math.abs(Math.sin((a - b) / 2)) < 1e-9;
    const place = (Object.keys(PRESETS) as Position[]).find(
      (p) => same(PRESETS[p].azimuth, azimuth) && same(PRESETS[p].elevation, elevation),
    );
    if (place !== undefined) {
      this.#position = place;
      this.#turn = undefined;
    } else this.#turn = turned(azimuth, elevation);
    this.#move = reduced ? undefined : { from, began: now };
  }

  /** Frames the areas of the plane given, the whole sheet where there are none. */
  frame(areas: readonly Area[]): void {
    this.#areas = areas;
    this.#gliding = true;
  }

  /** A pointer goes down off the sheet and off the tabs: the start of a drag that turns the eye. */
  press(point: Vec2): void {
    this.#spin = { last: point, at: point, turning: false };
  }

  /** The pointer pressed off the sheet goes up, or is lost: the eye stays where its drag turned it. */
  release(): void {
    this.#spin = undefined;
  }

  /**
   * The pointer pressed off the sheet moves: past a tap's drift it turns the eye, and the sheet
   * follows the finger. Whether the eye turned; undefined where no pointer is pressed off the sheet.
   */
  spin(point: Vec2, now: number): boolean | undefined {
    const spin = this.#spin;
    if (spin === undefined) return undefined;
    if (!spin.turning && Math.hypot(point[0] - spin.at[0], point[1] - spin.at[1]) < TAP_SLOP) {
      return false;
    }
    spin.turning = true;
    this.#held = true;
    this.#turn = orbit(this.#preset(now), point[0] - spin.last[0], point[1] - spin.last[1]);
    this.#move = undefined;
    // The sheet follows the finger: the next frame takes its framing at once, with no glide.
    this.#fit = undefined;
    spin.last = point;
    return true;
  }

  /** Whether a drag begun off the sheet is turning the eye. */
  get spinning(): boolean {
    return this.#spin?.turning === true;
  }

  /**
   * Whether the eye moves by itself, and wants frames: going to its place, the framing gliding, or
   * a canvas with no width yet. An eye turned by a drag moves only as the pointer does.
   */
  get going(): boolean {
    return this.#move !== undefined || this.#gliding || this.#screen.width <= 0;
  }

  /** The canvas's size in CSS pixels, and its pixels to a CSS pixel. */
  get screen(): CanvasSize {
    return this.#screen;
  }

  // Where the eye stands at a time; once its move is over, the place it went to.
  #preset(now: number): Preset {
    const move = this.#move;
    const to = this.#turn ?? PRESETS[this.#position];
    if (move === undefined) return to;
    if (now - move.began >= MOVE) {
      this.#move = undefined;
      return to;
    }
    return presetAt(move.from, to, now - move.began);
  }

  // The eye, and the framing wanted, at a time, in CSS pixels.
  #wanted(now: number): { readonly eye: ReturnType<typeof eyeOf>; readonly fit: Fit } {
    const { rows, cols } = this.#size();
    const { width, height } = this.#screen;
    const eye = eyeOf(rows, cols, this.#preset(now));
    return { eye, fit: framing(eye, rows, cols, this.#areas, width, height) };
  }

  /** The camera in CSS pixels as the canvas last drew it, the wanted one where it drew none. */
  camera(now: number): Camera {
    const { eye, fit } = this.#wanted(now);
    return cameraOf(eye, this.#fit ?? fit, this.#screen.width, this.#screen.height);
  }

  /**
   * The camera of a frame drawn at a time, in the canvas's own pixels: the eye goes on along its
   * move, the framing a step toward the one wanted — at once with reduced motion, on the first
   * frame or while the eye moves. A canvas with no room, in a frame hidden or collapsed, takes no
   * framing and has no camera: the next resize draws it, and the first framing it takes is then
   * laid at once.
   */
  draw(now: number, reduced: boolean): Camera | undefined {
    const { eye, fit } = this.#wanted(now);
    const { width, height, dpr } = this.#screen;
    // The eye's move is eased already: the framing keeps to it, and glides only after a resize or
    // a new framing.
    const eased = reduced || this.#move !== undefined ? fit : easeFit(this.#fit, fit);
    const drawn = near(eased, fit) ? fit : eased;
    if (!(width > 0 && height > 0)) return undefined;
    this.#fit = drawn;
    this.#gliding = drawn !== fit;
    return cameraOf(
      eye,
      { ...drawn, f: drawn.f * dpr },
      Math.round(width * dpr),
      Math.round(height * dpr),
    );
  }
}
