// The figures of a river with its stream, worked out with no DOM: a raft in a square of 100 by 100,
// the other things and the boats being the line's set; the tufts of its banks and the ripples of its
// water, which show what stands still as the view is changed; and the bridge across it.
import type { Floating } from "../../kinds/moves/streamScene.js";
import { RAFT } from "../../kinds/moves/streamScene.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { PICTURES } from "../line/pictures.js";
import { type Drawn, path, rect } from "../line/shapes.js";

const LOGS = [44, 54, 64, 74];

const RAFT_FIGURES: readonly Drawn[] = [
  ...LOGS.map((y) => rect("raft-log", 6, y, 88, 11, 5)),
  rect("p-dark", 24, 42, 6, 46, 2),
  rect("p-dark", 70, 42, 6, 46, 2),
];

/** What floats, in its box. */
export const floatsAt = (box: Box, floats: Floating): Stamp => ({
  look: "thing",
  box,
  figures: floats === RAFT ? RAFT_FIGURES : PICTURES[floats],
});

const round = (value: number): number => Math.round(value * 10) / 10;

/** The places so far apart within a box, moved along by so much. */
function spread({ x, width }: Box, apart: number, by: number): readonly number[] {
  const first = (((by % apart) + apart) % apart) + 4;
  const count = Math.max(0, Math.floor((width - 12 - first) / apart) + 1);
  return Array.from({ length: count }, (_, i) => round(x + first + i * apart));
}

/** The tufts of a bank, moved along by so much. */
export function tuftFigures(bank: Box, apart: number, by: number): Drawn[] {
  const y = round(bank.y + bank.height * 0.75);
  const high = round(bank.height * 0.45);
  return spread(bank, apart, by).map((x) =>
    path("tuft", `M${x} ${y} l-3 ${-high} M${x} ${y} l0 ${-high - 1} M${x} ${y} l3 ${-high}`),
  );
}

/** The ripples of the water, every other line of them between those of the one over it. */
export function rippleFigures(water: Box, apart: number, by: number): Drawn[] {
  const lines = Math.max(1, Math.round(water.height / 24));
  return Array.from({ length: lines }, (_, i) => {
    const y = round(water.y + ((i + 0.5) * water.height) / lines);
    return spread(water, apart, by + (i % 2) * (apart / 2)).map((x) =>
      path("ripple", `M${x} ${y} q3 -3 6 0`),
    );
  }).flat();
}

/** The bridge across the river about its middle, from bank to bank. */
export function crossingFigures(x: number, water: Box, bank: number, wide: number): Drawn[] {
  const box = { y: water.y - bank / 2, height: water.height + bank };
  return [
    rect("crossing", x - wide / 2, box.y, wide, box.height, 1),
    rect("crossing-rail", x - wide / 2, box.y, 2, box.height, 0),
    rect("crossing-rail", x + wide / 2 - 2, box.y, 2, box.height, 0),
  ];
}
