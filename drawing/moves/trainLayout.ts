// Where the panel of moves lays a train, in CSS pixels, from the scene and the width: the line of its
// pace, the train on its rails with the bridge under them or the post beside them, all on one scale,
// each length on its own arrow, and under them the room for the tutor's words on the whole way and
// the button that runs a second. The metres drawn go from the last carriage at first to the front
// once the train is off, so the train never leaves the panel.
import type { Train } from "../../kinds/moves/train.js";
import { drawnOf, type TrainScene } from "../../kinds/moves/trainScene.js";
import type { Box } from "../frame.js";
import type { LaidButton } from "./sidesLayout.js";

/** The sizes of a train, in CSS px. */
export interface TrainSizes {
  /** The room at the road's two ends, half a flag's at least. */
  readonly ends: number;
  /** The widest the road is drawn. */
  readonly widest: number;
  /** The line of the pace, and its type. */
  readonly pace: number;
  readonly size: number;
  /** A length over the train or under the bridge with its arrow, its type and the room it takes. */
  readonly length: number;
  readonly lengthSize: number;
  readonly lengthRoom: number;
  readonly train: number;
  readonly bridge: number;
  /** The side of a flag's head. */
  readonly flag: number;
  /** The line of the tutor's words on the way, with the way's arrow. */
  readonly note: number;
}

export interface LaidTrain extends LaidButton {
  /** Where the front stands at first, and how many pixels a metre is. */
  readonly start: number;
  readonly scale: number;
  readonly pace: Box;
  /** The rows of the train's length, of the train, of the bridge, of its length and of the way. */
  readonly over: Box;
  readonly train: Box;
  readonly bridge: Box;
  readonly under: Box;
  readonly note: Box;
}

/** Where so many metres from the front's first place lie. */
export const alongAt = ({ start, scale }: LaidTrain, metres: number): number =>
  start + metres * scale;

/**
 * The train and what it passes from a top and, under them, the button where a tap runs a second,
 * laid by `button` from the top it is given.
 */
export function layTrain(
  { train }: TrainScene,
  width: number,
  top: number,
  s: TrainSizes,
  button: ((y: number) => LaidButton & { readonly bottom: number }) | null,
): { laid: LaidTrain; bottom: number } {
  const all = Math.min(width - 2 * s.ends, s.widest);
  const from = (width - all) / 2;
  const scale = all / drawnOf(train);
  let y = top;
  const line = (height: number): Box => {
    const box = { x: from, y, width: all, height };
    y += height;
    return box;
  };
  const rows = {
    pace: { ...line(s.pace), x: 0, width },
    over: line(s.length),
    train: line(s.train),
    bridge: line(s.bridge),
    under: line(train.bridge === null ? 0 : s.length),
    note: line(s.note),
  };
  const run = button === null ? null : button(y);
  return {
    laid: {
      start: from + train.length * scale,
      scale,
      ...rows,
      button: run?.button ?? null,
      undo: run?.undo ?? null,
    },
    bottom: run?.bottom ?? y,
  };
}

/** A stretch of the way in a row, from so many metres to so many. */
export const stretch = (l: LaidTrain, row: Box, from: number, to: number): Box => ({
  ...row,
  x: alongAt(l, from),
  width: (to - from) * l.scale,
});

/** The train in its row once its front has gone so many metres. */
export const trainBox = (l: LaidTrain, { length }: Train, front: number): Box =>
  stretch(l, l.train, front - length, front);
