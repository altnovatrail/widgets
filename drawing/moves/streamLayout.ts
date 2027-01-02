// Where the panel of moves lays a river with its stream, in CSS pixels, from the scene and the
// width: the switch of the two views, the line of the stream's pace, the river between its banks
// with a lane for each boat and for what floats, under it the line of how far from the bridge they
// meet and that of the minutes, then the button that runs them, the undo and reset beside it, or a
// riddle's row. Both views are on one scale, wide enough for every minute of either, so nothing but
// what goes along the river moves as they are changed.
import { streamTold } from "../../kinds/moves/parts.js";
import type { StreamScene } from "../../kinds/moves/scene.js";
import { carried, rowed } from "../../kinds/moves/stream.js";
import type { Box, Point } from "../frame.js";
import type { LaidPill } from "../panel.js";
import { type Foot, footUnder } from "./foot.js";
import type { Numbered } from "./layout.js";

/** The sizes of a river with its stream, in CSS px. */
export interface StreamSizes {
  readonly widest: number;
  /** The switch of the two views: its height and the widest it is laid. */
  readonly views: number;
  readonly viewsWidth: number;
  /** A line of words, its type, and the type of its numbers. */
  readonly line: number;
  readonly size: number;
  readonly numberSize: number;
  /** A lane, the picture on it, the line of a boat's name over it, and a bank. */
  readonly lane: number;
  readonly mover: number;
  readonly name: number;
  readonly bank: number;
  /** The arrow beside a boat that says where it rows. */
  readonly arrow: number;
  /** The room between the parts, and over the button. */
  readonly gap: number;
  readonly above: number;
}

export interface LaidStream {
  readonly mode: "stream";
  /** The strip of the two views, each a half of it; none where the river is seen from the bank alone. */
  readonly views: Box | null;
  /** Whether a tap changes the view. */
  readonly switches: boolean;
  readonly pace: Box | null;
  /** The water, and the banks over it and under it. */
  readonly water: Box;
  readonly banks: readonly [Box, Box];
  /** The lane of each boat, in the scene's order, and of what floats. */
  readonly boats: readonly Box[];
  readonly floats: Box | null;
  /** Where the bridge stands on the bank's view, and how many pixels a metre is. */
  readonly start: number;
  readonly scale: number;
  /** The line of how far from the bridge they meet; none where the panel does not write it. */
  readonly metres: Box | null;
  readonly minutes: Box;
  readonly button: Box | null;
  readonly undo: Point | null;
  readonly options: readonly LaidPill<Numbered>[];
}

/** Whether the river is ever seen from the water. */
const fromWater = ({ from, moves }: StreamScene): boolean =>
  from.view === "water" || moves.includes("view");

/** The metres either view reaches, from the left: all on the river at every minute, and the bridge. */
function reach(scene: StreamScene): readonly [number, number] {
  const { stream, meeting } = scene;
  const places = [0];
  for (let minute = 0; minute <= meeting; minute++) {
    const far = carried(stream, minute);
    const all = [...(stream.floats ? [0] : [])];
    for (const boat of stream.boats) all.push(rowed(boat, stream.turns, minute));
    places.push(...all.map((place) => place + far));
    if (fromWater(scene)) places.push(-far, ...all);
  }
  return [Math.min(...places), Math.max(...places)];
}

/** The river from a top, and under it what `foot` lays. */
export function layStream(
  scene: StreamScene,
  width: number,
  top: number,
  edge: number,
  s: StreamSizes,
  hosted: boolean,
  foot: (y: number) => Foot,
): { laid: LaidStream; bottom: number } {
  const all = Math.min(width - 2 * edge, s.widest);
  const x = (width - all) / 2;
  let y = top;
  const row = (height: number): Box => {
    const box = { x, y, width: all, height };
    y += height;
    return box;
  };
  const told = new Set(streamTold(scene));
  const across = Math.min(all, s.viewsWidth);
  const strip = fromWater(scene) ? row(s.views + s.gap) : null;
  const views = strip && { x: (width - across) / 2, y: strip.y, width: across, height: s.views };
  const pace = told.has("pace") ? row(s.line) : null;
  const upper = row(s.bank);
  const first = y;
  const named = scene.stream.boats.some(({ name }) => name !== null);
  const lane = (own: number): Box => {
    const box = row(s.lane + own);
    return { ...box, y: box.y + own, height: s.lane };
  };
  // What floats goes between two boats, beside either as they come back to it.
  const boats = [lane(named ? s.name : 0)];
  const floats = scene.floats === null ? null : lane(0);
  for (const _ of scene.stream.boats.slice(1)) boats.push(lane(named ? s.name : 0));
  const water = { x, y: first, width: all, height: y - first };
  const lower = row(s.bank);
  y += s.gap;
  const metres = told.has("metres") ? row(s.line + 6) : null;
  const minutes = row(s.line);
  const pad = s.mover / 2 + s.arrow + 2;
  const [low, high] = reach(scene);
  const scale = (all - 2 * pad) / (high - low);
  const { button, undo, options, bottom } = footUnder(y, s.above, foot);
  return {
    laid: {
      mode: "stream",
      views,
      switches: scene.moves.includes("view") && !hosted,
      pace,
      water,
      banks: [upper, lower],
      boats,
      floats,
      start: x + pad - low * scale,
      scale,
      metres,
      minutes,
      button,
      undo,
      options,
    },
    bottom,
  };
}
