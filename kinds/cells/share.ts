// Which of two colours covers more of a sheet, or whether they cover the same: a square card of
// paper pieces, a flag, a tile, each piece a whole cell or quarters of cells. A colour's share is
// counted in quarters — a cell of the colour four, a quarter of it one —, so a large triangle and
// three small ones compare as a statement's solution lays the small on the large. Nothing moves:
// the key is read off the sheet, which a scene that allows an operation could paint or fold.
import { array, object, pointer, string } from "../../cores/json.js";
import type { Goal, Schema } from "./operation.js";
import { isQuarterHole, quarterColor } from "./quarter.js";
import { type Color, colors, type Sheet } from "./sheet.js";

/** The part of a colour on the widget, which the key names, and that of "the same". */
export const colorPart = (color: Color): string => `color-${color}`;
export const samePart = "color-same";

export interface MoreOptions {
  /** The two colours, as the scene names them. */
  readonly colors: readonly [Color, Color];
  /** The quarters each covers, in the same order. */
  readonly quarters: readonly [number, number];
}

/** The quarters of paper each colour covers, by colour. */
function quartersOf(sheet: Sheet): Map<Color, number> {
  const counts = new Map<Color, number>();
  for (let q = 0; q < sheet.rows * sheet.cols * 4; q++) {
    const color = isQuarterHole(sheet, q) ? undefined : quarterColor(sheet, q);
    if (color !== undefined) counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  return counts;
}

const moreKey: Schema = {
  description:
    'The part of the colour that covers more of the sheet, "color-<colour>", or "color-same" where the two cover the same.',
  type: "array",
  items: {
    description: "The part of a colour, or of the same.",
    enum: [...colors.map(colorPart), samePart],
  },
  minItems: 1,
  maxItems: 1,
};

/** The colour of two that covers more of the sheet, or the same; the key is its part. */
export const colorMore: Goal<MoreOptions> = {
  name: "color_more",
  schema: {
    description:
      'Met by every state; the key is the part of the colour of the two that covers more of the sheet, counted in quarters of cells, "color-<colour>", or "color-same" where they cover the same. Each colour covers a quarter at least, and the scene allows no operation.',
    type: "object",
    properties: {
      colors: {
        description: "The two colours compared, in the order the statement names them.",
        type: "array",
        items: { description: "A colour, by its name.", enum: [...colors] },
        minItems: 2,
        maxItems: 2,
        uniqueItems: true,
      },
    },
    required: ["colors"],
    unevaluatedProperties: false,
  },
  key: moreKey,
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["colors"]);
    const at = pointer(path, "colors");
    const list = o === undefined ? undefined : array(o.colors, at, errors, 2, 2);
    const named = (list ?? []).map((item, i) =>
      string(item, pointer(at, i), errors, colors, `one of ${colors.join(", ")}`),
    ) as Color[];
    if (named.length === 2 && named[0] !== undefined && named[0] === named[1]) {
      errors.push({ path: at, message: "two colours, not one twice" });
    }
    if (operations.size > 0) {
      errors.push({
        path,
        message: `the scene allows ${[...operations.keys()].join(", ")}: the colours are the sheet's own, which no move changes`,
      });
    }
    const counts = quartersOf(sheet);
    const quarters = named.map((color) => counts.get(color) ?? 0) as [number, number];
    named.forEach((color, i) => {
      if (color !== undefined && quarters[i] === 0) {
        errors.push({
          path: pointer(at, i),
          message: `no cell or quarter of the sheet carries ${color}, so it is compared with nothing`,
        });
      }
    });
    return errors.length > before ? undefined : { colors: named as [Color, Color], quarters };
  },
  meets: () => true,
  asks(_sheet, goal) {
    const [a, b] = goal.quarters;
    const part = a === b ? samePart : colorPart(goal.colors[a > b ? 0 : 1]);
    return {
      key: "parts",
      parts: [part],
      witness: {
        quarters: { [goal.colors[0]]: a, [goal.colors[1]]: b },
      },
    };
  },
};
