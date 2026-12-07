// The chess knight: two cells in a line and one to the side, in one jump. It crosses no side of a
// cell on its way, so a wall never stops it, nor a hole it jumps over; it only never lands on one.
import { piece } from "./piece.js";
import type { Sheet } from "./sheet.js";

export const { operation: knight, goal: knightOn } = piece({
  name: "knight",
  description:
    "A chess knight: it jumps two cells in a line and one to the side, over walls, holes and stones, never landing on a hole or a stone.",
  refusal(sheet: Sheet, from: number, to: number) {
    const rows = Math.abs(Math.floor(to / sheet.cols) - Math.floor(from / sheet.cols));
    const cols = Math.abs((to % sheet.cols) - (from % sheet.cols));
    return rows * cols === 2 ? undefined : "not-its-move";
  },
});
