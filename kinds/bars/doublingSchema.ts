// What the schema of bars says of its mode of pieces that double: the root's member, the operations,
// the goal, the moves and the members of a state. A scene the kind refuses for its numbers — a last
// piece too large, helpers out of order or none of which closes the row, options none of which is the
// answer —, for parts whose first is not the least, or for an operation without what it stands beside
// may still match it.
import {
  doubledAsks,
  maxDoubles,
  maxHelpers,
  maxLast,
  maxParted,
  minDoubles,
  minHelpers,
} from "./doubling.js";
import { closed, label, move, options, type Schema, whole } from "./forms.js";
import { maxNumber } from "./strips.js";

/** The root's member of the mode of pieces that double. */
export const doublingMember: Schema = closed(
  "The mode of pieces that double: one strip, not to scale, of pieces each twice the one before.",
  {
    label: label("What the pieces are, written over the strip."),
    first: whole("The first piece.", 1, maxLast),
    count: whole("How many pieces.", minDoubles, maxDoubles),
    parts: {
      description: `That the pieces, ${maxParted} at most, are parts of one whole, which they make with a helper as large as the first: every number of the scene then counts the least part, the first, and is written as a fraction of the whole.`,
      const: true,
    },
    options,
  },
  ["first", "count"],
);

/** The operations of the mode of pieces that double, by their names; suppose is the strips' too. */
export const doublingOperations: { readonly [name: string]: Schema } = {
  help: closed(
    "On pieces that double: a tap on a number puts a piece of it in front of the first as a helper, or takes it back.",
    {
      numbers: {
        description: "The helpers offered, from the least up, one of them as large as the first.",
        type: "array",
        items: whole("A helper.", 1, maxNumber),
        minItems: minHelpers,
        maxItems: maxHelpers,
        uniqueItems: true,
      },
    },
  ),
  close: closed(
    "On pieces that double, beside help: a tap between two neighbours that are alike closes them into one.",
    {},
  ),
};

/** The goal of the mode of pieces that double, by its name. */
export const doublingGoals: { readonly [name: string]: Schema } = {
  doubled: closed(
    "On pieces that double: the helper, the one piece or the sum of the row. A state meets it where the option chosen is that number, or, with none chosen, where the helper stands in front, for the other two with every piece closed into it.",
    {
      of: {
        description:
          'What is asked: "helper", the helper that closes the row; "piece", the one piece it closes into; "sum", the pieces without the helper.',
        enum: [...doubledAsks],
      },
    },
  ),
};

/** The moves of the mode of pieces that double but a tap on an option and suppose. */
export const doublingMoveForms: readonly Schema[] = [
  move(
    "A helper put in front of pieces that double, or taken back by the same number.",
    "help",
    whole("The helper.", 1, maxNumber),
  ),
  move(
    "Two neighbours of pieces that double closed into one.",
    "close",
    whole("The piece at the right of the two, by its place from 1.", 1, maxDoubles),
  ),
];

/** The members of a state of the mode but the sum supposed and the option chosen. */
export const doublingStateMembers: { readonly [name: string]: Schema } = {
  helper: {
    description: "On pieces that double that play help, the helper in front, or null for none.",
    anyOf: [whole("The helper.", 1, maxNumber), { description: "None.", type: "null" }],
  },
  closed: whole(
    "On pieces that double that play close, how many of them are closed into the helper.",
    0,
    maxDoubles,
  ),
};
