// The chess bishop: any number of cells along a diagonal, in one move. It goes from cell to cell by
// their corners and crosses no side, so a wall never stops it; a hole or a stone on its diagonal
// does, as nothing passes through a hole or steps on a stone.
import { piece } from "./piece.js";
import { isStone, type Sheet } from "./sheet.js";

export const {
  operation: bishop,
  goal: bishopOn,
  reach: bishopReach,
} = piece({
  name: "bishop",
  description:
    "A chess bishop: it goes any number of cells along a diagonal, past walls, but never onto or past a hole or a stone.",
  refusal(sheet: Sheet, from: number, to: number) {
    const [r0, c0] = [Math.floor(from / sheet.cols), from % sheet.cols];
    const rows = Math.floor(to / sheet.cols) - r0;
    const cols = (to % sheet.cols) - c0;
    if (Math.abs(rows) !== Math.abs(cols)) {
      return "not-its-move";
    }
    for (let k = 1; k < Math.abs(rows); k++) {
      const passed = (r0 + k * Math.sign(rows)) * sheet.cols + c0 + k * Math.sign(cols);
      if (sheet.holes.has(passed) || isStone(sheet, passed)) {
        return "blocked";
      }
    }
    return undefined;
  },
});
