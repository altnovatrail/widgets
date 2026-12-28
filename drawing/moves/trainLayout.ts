// Where the panel of moves lays a train, in CSS pixels, from the scene and the width: the line of its
// pace, the train on its rails with the bridge under them or the post beside them, or the tunnel
// round them, or another train on the rails under its own with its pace, all on one scale, each
// length on its own arrow, and under them the room for the tutor's words on the whole way and the
// button that runs a second or a riddle's row of numbers.
// The flags hang over the train to the right of their poles, so that a train whose front has come to
// one keeps its nose and its length's arrow clear of it. The metres drawn go from the
// last carriage at first to the front once the train is off, and beside another train over all its
// way too, so no train ever leaves the panel.
import { type Other, otherAt, type Train } from "../../kinds/moves/train.js";
import { drawnOf, type TrainScene } from "../../kinds/moves/trainScene.js";
import type { Box } from "../frame.js";
import type { LaidPill } from "../panel.js";
import type { Numbered } from "./layout.js";
import type { LaidButton } from "./sidesLayout.js";

/** The sizes of a train, in CSS px. */
export interface TrainSizes {
  /** The room at the road's two ends, and past a flag's at the right one. */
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
  /** The rock of a tunnel over the train, and the air under it. */
  readonly roof: number;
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
  /** The rows of the train's length, of a tunnel's roof, of the train, of the bridge, of its length
   * or a tree's crown, and of the way. */
  readonly over: Box;
  readonly roof: Box;
  readonly train: Box;
  readonly bridge: Box;
  readonly under: Box;
  /**
   * The other train's row, within the bridge's, and the line of its pace; of no height without it.
   */
  readonly other: Box;
  readonly otherPace: Box;
  readonly note: Box;
  /** The numbers of a riddle's row. */
  readonly options: readonly LaidPill<Numbered>[];
}

/** From the top of the first train's rail to the other train's row, and the rail under that one. */
const RAIL = 6;
const RAIL_UNDER = 5;

/** From a flag's pole to its part, so that a ring round the part is past the pole. */
export const POLE = 4;

/** What stands under the picture from a top, a riddle's row or the button, and its foot. */
export type Under = (y: number) => Partial<LaidButton> & {
  readonly options?: readonly LaidPill<Numbered>[];
  readonly bottom: number;
};

/** Where so many metres from the front's first place lie. */
export const alongAt = ({ start, scale }: LaidTrain, metres: number): number =>
  start + metres * scale;

/**
 * The train and what it passes from a top and, under them, what `under` lays from the top it is
 * given.
 */
export function layTrain(
  { train }: TrainScene,
  width: number,
  top: number,
  s: TrainSizes,
  under: Under,
): { laid: LaidTrain; bottom: number } {
  const right = train.places.length === 0 ? s.ends : Math.max(s.ends, 2 * POLE + s.flag);
  const all = Math.min(width - s.ends - right, s.widest);
  const from = s.ends + (width - s.ends - right - all) / 2;
  const [drawnFrom, drawnTo] = drawnOf(train);
  const scale = all / (drawnTo - drawnFrom);
  const beside = train.other !== null;
  let y = top;
  const line = (height: number): Box => {
    const box = { x: from, y, width: all, height };
    y += height;
    return box;
  };
  const rows = {
    pace: { ...line(s.pace), x: 0, width },
    over: line(s.length),
    roof: line(train.look === "tunnel" ? s.roof : 0),
    train: line(s.train),
    bridge: line(beside ? RAIL + s.train + RAIL_UNDER : s.bridge),
    under: line(train.look === "post" && !beside ? 0 : s.length),
    otherPace: { ...line(beside ? s.pace : 0), x: 0, width },
    note: line(s.note),
  };
  const other = { ...rows.bridge, y: rows.bridge.y + RAIL, height: beside ? s.train : 0 };
  const run = under(y);
  return {
    laid: {
      start: from - drawnFrom * scale,
      scale,
      ...rows,
      other,
      button: run.button ?? null,
      undo: run.undo ?? null,
      options: run.options ?? [],
    },
    bottom: run.bottom,
  };
}

/** A stretch of the way in a row, from so many metres to so many. */
export const stretch = (l: LaidTrain, row: Box, from: number, to: number): Box => ({
  ...row,
  x: alongAt(l, from),
  width: (to - from) * l.scale,
});

/** Another train in its row at a second, whole or a part of one. */
export function otherBox(l: LaidTrain, other: Other, second: number): Box {
  const [from, to] = otherAt(other, second);
  return stretch(l, l.other, from, to);
}

/** The train in its row once its front has gone so many metres. */
export const trainBox = (l: LaidTrain, { length }: Train, front: number): Box =>
  stretch(l, l.train, front - length, front);
