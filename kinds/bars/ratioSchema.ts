// What the schema of bars says of its mode of a ratio: the root's member, the operation and the
// goal, the move and the member of a state. A scene the kind refuses for its numbers — two ratios
// that come to one size of part by no small cut or by too many parts, a gap that turns round, a
// change that is no whole number in a part, options none of which is the answer —, or for a word
// that names none of its two, may still match it.
import { maxIdLength } from "../line/things.js";
import { closed, label, move, options, type Schema, whole } from "./forms.js";
import { maxRatio, maxSideLabel, maxSplit, reservedSides, rows } from "./ratio.js";
import { groupPattern } from "./scene.js";
import { maxNumber, stripColors } from "./strips.js";

const word = (description: string): Schema => ({
  description,
  type: "string",
  pattern: groupPattern.source,
  maxLength: maxIdLength,
});

const pair = (description: string): Schema => ({
  description,
  type: "array",
  items: whole("How many equal parts.", 1, maxRatio),
  minItems: 2,
  maxItems: 2,
});

const row = (description: string): Schema => ({ description, enum: [...rows] });

/** The root's member of the mode of a ratio. */
export const ratioMember: Schema = closed(
  "The mode of a ratio: two amounts as strips of equal parts before a change and after it, the ratio of each time told, with what stays the same and by how many the rest changes.",
  {
    kinds: {
      description: "The two amounts, in the order the ratio names them.",
      type: "array",
      items: closed(
        "One of the two.",
        {
          id: {
            ...word("Its ID, the scene's own, none of the words the mode's parts go by."),
            not: { description: "A word of the mode.", enum: [...reservedSides] },
          },
          label: label("Its name.", maxSideLabel),
          color: {
            description:
              "The colour of its strips, where the things are named by theirs: each of the two its own, or neither one.",
            enum: [...stripColors],
          },
        },
        ["id", "label"],
      ),
      minItems: 2,
      maxItems: 2,
    },
    before: pair("The ratio before the change: [2, 3] is 2 : 3."),
    after: pair("The ratio after the change."),
    stays: word(
      'What the change leaves as it was: one of the two, by its ID; "both", the two together, as some pass from one to the other; "gap", how many more one is than the other, as both change by as many.',
    ),
    change: whole(
      "By how many the other changes, how many pass over, or by how many each changes; which way, the ratios say.",
      1,
      maxNumber,
    ),
    options,
  },
  ["kinds", "before", "after", "stays", "change"],
);

/** The operation of the mode of a ratio, by its name. */
export const ratioOperations: { readonly [name: string]: Schema } = {
  split: closed(
    `On a ratio: the learner cuts every part of a row into 1 to ${maxSplit}, by the buttons under it; once what stays has as many parts in both rows, both are drawn to one scale.`,
    {},
  ),
};

/** The goal of the mode of a ratio, by its name. */
export const ratioGoals: { readonly [name: string]: Schema } = {
  amount: closed(
    "On a ratio: the number of one part, once every part is one size, or of an amount of a row. A state meets it where the option chosen is that number, or, with none chosen, where every part is one size.",
    {
      of: word(
        'What is asked: one of the two, by its ID; "both", the two together; "gap", how many more one is; "part", one part.',
      ),
      at: row("The row, for every amount but one part's."),
    },
    ["of"],
  ),
};

/** The move of the mode of a ratio but a tap on an option, which every mode's is. */
export const ratioMoveForms: readonly Schema[] = [
  move(
    "Every part of a row cut into as many.",
    "split",
    closed("The row and the cut.", {
      row: row("The row."),
      into: whole("Into how many each part of the row is cut, 1 for none.", 1, maxSplit),
    }),
  ),
];

/** The member of a state of the mode of a ratio but the option chosen, which every mode's has. */
export const ratioStateMembers: { readonly [name: string]: Schema } = {
  split: closed("On a ratio that plays split, into how many each part of a row is cut.", {
    before: whole("Before the change.", 1, maxSplit),
    after: whole("After it.", 1, maxSplit),
  }),
};
