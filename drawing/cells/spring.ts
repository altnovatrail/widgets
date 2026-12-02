// How a flap moves, worked out apart from the document, by the prototype's damped spring: it lays
// the flap down on the other side of its line, the paint passes once the spring has settled there,
// the flap is held pressed a moment, and the spring opens it again; a drag the learner lets go
// short of half springs back. The frames are the caller's — the time since the last one —, and
// each is cut into steps of a 240th of a second, so the motion is the same at any frame rate.
import type { GridLine } from "./geometry.js";
import type { Side } from "./gesture.js";
import { type Chosen, clamp } from "./table.js";

/** The spring and its timings, as the prototype has them. */
export const SPRING = {
  /** The stiffness, per second squared. */
  stiffness: 55,
  /** The damping, as a part of the critical. */
  damping: 0.5,
  /** The part of its speed the flap keeps, turned back, where it strikes the sheet or the table. */
  bounce: 0.2,
  /** The longest step of the integration, in seconds. */
  step: 1 / 240,
  /** The longest frame, in seconds: a longer pause plays as this much. */
  frame: 0.05,
  /** Settled: this near its target, in radians, and slower than `still`, in radians a second. */
  near: 0.015,
  still: 0.5,
  /** How long the flap is held down once it has settled there, in seconds. */
  press: 0.45,
  /** The fastest the flap leaves a drag, in radians a second. */
  release: 12,
  /** How long paint takes to come onto a cell, in milliseconds. */
  ink: 450,
} as const;

/**
 * What a flap is doing: followed by a drag; laid down; held pressed; opened again after a fold;
 * or sent back after a drag let go short of half.
 */
export type Phase = "drag" | "fold" | "press" | "open" | "cancel";

/** A flap's turn: its angle phi, 0 flat, π down on the other side, its speed and where it goes. */
export interface Turn {
  readonly phi: number;
  readonly om: number;
  readonly target: number;
  readonly phase: Phase;
  /** The time left to hold it pressed, in seconds. */
  readonly hold: number;
  /** Whether it has been pressed: the fold took place and its paint passed. */
  readonly folded: boolean;
  /** The flap stays where it is laid, as folded paper does: it is over once it settles there. */
  readonly stays?: boolean;
}

/**
 * A flap laid over by a tab, a key or a handle: flat, still, on its way down; one that stays is
 * over once laid.
 */
export function folding(stays = false): Turn {
  const turn: Turn = { phi: 0, om: 0, target: Math.PI, phase: "fold", hold: 0, folded: false };
  return stays ? { ...turn, stays } : turn;
}

/** What one step or one frame did: the turn after it, undefined once over, and whether the flap was pressed in it. */
export interface Stepped {
  readonly turn: Turn | undefined;
  readonly pressed: boolean;
}

/**
 * One step of the turn, dt seconds: the spring pulls the flap toward its target, the sheet and the
 * table turn it back with a part of its speed, and where it has settled on its way down it is
 * pressed — the paint passes then —, or is over where it stays, and on its way back it is over.
 */
export function step(turn: Turn, dt: number): Stepped {
  if (turn.phase === "drag") return { turn, pressed: false };
  if (turn.phase === "press") {
    const hold = turn.hold - dt;
    return {
      turn: hold <= 0 ? { ...turn, hold, phase: "open", target: 0 } : { ...turn, hold },
      pressed: false,
    };
  }
  const k = SPRING.stiffness;
  const c = 2 * Math.sqrt(k) * SPRING.damping;
  let om = turn.om + (k * (turn.target - turn.phi) - c * turn.om) * dt;
  let phi = turn.phi + om * dt;
  if (phi > Math.PI) {
    phi = Math.PI;
    if (om > 0) om = -om * SPRING.bounce;
  }
  if (phi < 0) {
    phi = 0;
    if (om < 0) om = -om * SPRING.bounce;
  }
  if (Math.abs(turn.target - phi) < SPRING.near && Math.abs(om) < SPRING.still) {
    if (turn.phase === "fold" && turn.stays === true) return { turn: undefined, pressed: true };
    if (turn.phase === "fold") {
      return {
        turn: {
          ...turn,
          phi: turn.target,
          om: 0,
          phase: "press",
          hold: SPRING.press,
          folded: true,
        },
        pressed: true,
      };
    }
    return { turn: undefined, pressed: false };
  }
  return { turn: { ...turn, phi, om }, pressed: false };
}

/**
 * One frame of the turn, elapsed seconds since the last, cut into equal steps no longer than a
 * 240th of a second; a frame longer than a twentieth of a second plays as one that long.
 */
export function advance(turn: Turn, elapsed: number): Stepped {
  const dt = Math.min(SPRING.frame, elapsed);
  const n = Math.ceil(dt / SPRING.step);
  let now: Turn | undefined = turn;
  let pressed = false;
  for (let i = 0; i < n && now !== undefined; i++) {
    const stepped = step(now, dt / n);
    now = stepped.turn;
    pressed ||= stepped.pressed;
  }
  return { turn: now, pressed };
}

/**
 * The turn as the learner lets the drag go: laid down where it has turned past half, sent back
 * where it has not, with the speed the drag gave it, no faster than the release allows.
 */
export function release(turn: Turn): Turn {
  const om = clamp(turn.om, -SPRING.release, SPRING.release);
  return turn.phi > Math.PI / 2
    ? { ...turn, om, phase: "fold", target: Math.PI }
    : { ...turn, om, phase: "cancel", target: 0 };
}

/** How far paint has come onto a cell, from 0 to 1, a time in milliseconds after it passed. */
export function inkProgress(elapsed: number): number {
  return clamp(elapsed / SPRING.ink, 0, 1);
}

/** A flap: the line it turns about, the side laid over and its turn. */
export interface Flap {
  readonly line: GridLine;
  readonly side: Side;
  readonly turn: Turn;
}

/** What a drag's move did to the flap: the flap now, and whether the drag turned it, so that its time starts anew. */
export interface Dragged {
  readonly flap: Flap | undefined;
  readonly moved: boolean;
}

/**
 * A drag's move as the flap follows it, `chosen` the fold it now points at and `seconds` the time
 * since the drag last turned the flap. A drag that points at no line lays a dragged flap flat and
 * still; one that points at another line takes the flap to it while it has turned less than 0.6
 * of a radian, from flat; otherwise the flap's angle follows the drag's progress, its speed the
 * angle over the time, a time under 8 ms taken as 8 ms. A flap the drag laid flat, or took to
 * another line, starts still: the speed it had was another flap's, and a release would fling it.
 * A flap that is no longer dragged is left alone.
 */
export function dragFlap(
  flap: Flap | undefined,
  chosen: Chosen | undefined,
  seconds: number,
): Dragged {
  if (chosen === undefined) {
    if (flap?.turn.phase === "drag")
      return { flap: { ...flap, turn: { ...flap.turn, phi: 0, om: 0 } }, moved: false };
    return { flap, moved: false };
  }
  let now = flap;
  const other =
    now !== undefined &&
    now.turn.phase === "drag" &&
    now.line.name !== chosen.line.name &&
    now.turn.phi < 0.6;
  if (now === undefined || other) {
    now = {
      line: chosen.line,
      side: chosen.side,
      turn: { phi: 0, om: 0, target: Math.PI, phase: "drag", hold: 0, folded: false },
    };
  }
  if (now.turn.phase !== "drag" || now.line.name !== chosen.line.name)
    return { flap: now, moved: false };
  const phi = Math.PI * clamp(chosen.progress, 0, 1);
  const om = other ? 0 : (phi - now.turn.phi) / Math.max(0.008, seconds);
  return { flap: { ...now, turn: { ...now.turn, phi, om } }, moved: true };
}
