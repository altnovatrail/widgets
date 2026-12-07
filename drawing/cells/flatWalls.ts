// The walls of the flat panel of cells, worked out with no DOM: a band on each side between two
// cells that a wall stands on, as the table draws it — an eighth of a cell wide with round ends, an
// end inside the sheet reaching half its width past the side's end, so that walls that meet read as
// one, an end at the sheet's border kept within the sheet. A sheet of rooms has a wall on every
// side but a door, so a door is a side with no band.
import type { Sheet } from "../../kinds/cells/sheet.js";
import type { Box } from "../frame.js";
import { type Drawn, rect } from "../line/shapes.js";

/** The width of a wall's band, as a share of a cell's side, and the least it is, in CSS px. */
export const WALL = { share: 0.125, least: 3 } as const;

/** How wide a wall's band is on cells of a side, in whole CSS px. */
export const wallWidth = (side: number): number =>
  Math.max(WALL.least, Math.round(side * WALL.share));

/**
 * The band of each wall of a sheet on its cells' squares, in the order of the walls' cells: along
 * the side the two cells share, as long as the side and half the band's width more at each end
 * inside the sheet.
 */
export function wallFigures(sheet: Sheet, cells: readonly Box[], area: Box): readonly Drawn[] {
  const pairs = [...sheet.walls]
    .map((key) => key.split("|").map(Number) as [number, number])
    .sort(([a, b], [c, d]) => a - c || b - d);
  return pairs.flatMap(([a, b]) => {
    const [first, second] = [cells[Math.min(a, b)], cells[Math.max(a, b)]];
    if (first === undefined || second === undefined) return [];
    const wide = wallWidth(first.width);
    const half = wide / 2;
    // A band runs down between two cells of one row, and across between two of one column.
    const down = second.y === first.y;
    const from = down ? first.y : first.x;
    const to = from + (down ? first.height : first.width);
    const [least, most] = down ? [area.y, area.y + area.height] : [area.x, area.x + area.width];
    const start = Math.max(least, from - half);
    const end = Math.min(most, to + half);
    return [
      down
        ? rect("flat-wall", second.x - half, start, wide, end - start, half)
        : rect("flat-wall", start, second.y - half, end - start, wide, half),
    ];
  });
}
