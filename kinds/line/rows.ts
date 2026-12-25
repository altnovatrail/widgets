// How many rows alike the statement has, of which the line is one: the trees of both sides of a road,
// the cuts of five logs, a string of lanterns over each of two paths. The line stays one and so do its
// moves and its state; what a goal counts of the whole statement — the posts, the gaps, the cuts, the
// pieces, what they take together — it counts over every row, while a length stays that of one. The
// trap is to join the rows into one long one, or to stop at the first.
import { pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Count, Counter, Schema } from "./operation.js";
import { holding } from "./operation.js";

/** The most rows alike a statement has. */
export const maxRows = 10;

/** The operations a line that stands for several rows plays: those whose counters the rows multiply. */
export const onRows: ReadonlySet<string> = new Set(["post", "cut", "choose", "suppose"]);

/** A counter's number of a state as a goal reads it: of every row, or of the line alone. */
export const overRows = (rows: number, counter: Counter<never>, count: Count): Count =>
  rows > 1 && counter.rows === true ? (state) => rows * count(state) : count;

/** Adds the error of a goal that would answer for one row alone. */
export function rowsAsked(
  goal: { readonly name: string; readonly measures: boolean } | null,
  errors: SceneError[],
): void {
  if (goal === null || (goal.name === "counters" && goal.measures)) return;
  errors.push({
    path: pointer("/goal", goal.name),
    message:
      "of several rows alike no goal, or counters with max or min: any other answers for one row",
  });
}

/** The member of the line's schema this module reads. */
export const rowsSchema: Schema = {
  description: `How many rows alike the statement has, 2 to ${maxRows}, of which the line is one — two sides of a road, five logs —; one where left out. A goal's counters posts, gaps, total, cuts and pieces then count all of them together, and length stays of one. The panel draws one row alone and says nothing of the rest, nor shows a counter that counts them all, which shown may not name. Only post, cut, choose and suppose play on it, and it has no goal, or counters with max or min, since the fewest moves would be those of one row. It changes no move.`,
  type: "integer",
  minimum: 2,
  maximum: maxRows,
};

const withRows = holding("Of several rows alike.", "rows", { description: "Given." });

/** What the schema refuses of a scene beside several rows alike, for its allOf. */
export const rowsSceneRules = (): Schema[] => [
  {
    description: "Post, cut, choose and suppose alone on several rows alike.",
    not: {
      properties: {
        line: withRows,
        operations: {
          description: "Allowing another operation.",
          not: { propertyNames: { description: "An operation it plays.", enum: [...onRows] } },
        },
      },
      required: ["line", "operations"],
    },
  },
  {
    description: "Of several rows alike the goal counters alone, with max or min.",
    not: {
      properties: {
        line: withRows,
        goal: {
          description: "Another goal, or the fewest moves.",
          not: holding("Counters.", "counters", {
            description: "With max or min.",
            anyOf: ["max", "min"].map((name) =>
              holding(`With ${name}.`, name, { description: "A counter." }),
            ),
          }),
        },
      },
      required: ["line", "goal"],
    },
  },
];

/** What the schema refuses of a line of several rows alike, for its allOf, by the counters of all. */
export const rowsRules = (counters: readonly string[]): Schema[] => [
  {
    description: "No counter shown that counts several rows alike together.",
    not: {
      properties: {
        rows: { description: "Several rows." },
        shown: {
          description: "Showing one of them.",
          contains: { description: "A counter of all the rows.", enum: [...counters] },
        },
      },
      required: ["rows", "shown"],
    },
  },
];
