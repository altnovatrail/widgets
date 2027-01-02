// What the schema of bars says of its mode of the least there can be: the root's member, the
// operation and the goal, the moves and the member of a state. A scene the kind refuses for its
// numbers — a total short of the least of every strip, or that leaves the strip asked more than one
// length, strips that may be laid in too many ways, options none of which is the answer — may still
// match it.
import { closed, having, label, move, options, type Schema, whole } from "./forms.js";
import {
  boundAsks,
  maxFrom,
  maxLineLabel,
  maxLines,
  maxTimes,
  maxTotal,
  minLines,
  minTimes,
  minTotal,
  SLACK,
} from "./least.js";

const name = label("What the strip counts.", maxLineLabel);

/** The root's member of the mode of the least there can be. */
export const leastMember: Schema = closed(
  "The mode of the least there can be: two or three strips of whole units to one scale, the first at least so many, each next one more than so many times the one before.",
  {
    rows: {
      description: "The strips, the first on top.",
      type: "array",
      items: {
        ...closed(
          "A strip: the first with the least it can be, each next with how many times the one before it passes.",
          {
            label: name,
            from: whole("Of the first, the least it can be.", 1, maxFrom),
            times: whole(
              "Of a next one: it is more than so many times the strip before.",
              minTimes,
              maxTimes,
            ),
          },
          ["label"],
        ),
        oneOf: [having("The first strip.", ["from"]), having("A next strip.", ["times"])],
      },
      minItems: minLines,
      maxItems: maxLines,
    },
    total: whole("How many units the strips have in all.", minTotal, maxTotal),
    options,
  },
  ["rows", "total"],
);

/** The operation of the mode of the least there can be, by its name. */
export const leastOperations: { readonly [name: string]: Schema } = {
  lengthen: closed(
    `On the least there can be: a tap on a button makes a strip a unit longer or shorter. The strips begin at exactly so many times the one before, which is not more yet, and are laid up to ${SLACK} units past the total.`,
    {},
  ),
};

const row = (description: string): Schema => whole(description, 1, maxLines);

/** The goal of the mode of the least there can be, by its name. */
export const leastGoals: { readonly [name: string]: Schema } = {
  bound: {
    ...closed(
      "On the least there can be: a number read off every way to place the total. A state meets it where the option chosen is that number, or, with none chosen, where the strips lie so: each at its least, for the least in all and for what is left; the whole total placed by the rules, for a strip's length and for the most it can be. The least of one strip alone is met by its option alone.",
      {
        of: {
          description:
            'What is asked: "least", the least a strip can be, or all of them together where no row is given; "left", how many are still to place once each is at its least; "row", how long a strip is once the total is placed; "most", the most a strip can be.',
          enum: [...boundAsks],
        },
        row: row("The strip, by its place from 1."),
      },
      ["of"],
    ),
    oneOf: [
      {
        description: "Of a strip.",
        properties: {
          of: { description: "A length or a least.", enum: ["row", "most", "least"] },
          row: { description: "The strip." },
        },
        required: ["row"],
      },
      {
        description: "Of all of them.",
        properties: { of: { description: "The least or what is left.", enum: ["least", "left"] } },
        not: having("With a strip.", ["row"]),
      },
    ],
  },
};

/** The moves of the mode of the least there can be but a tap on an option. */
export const leastMoveForms: readonly Schema[] = [
  move("A strip made longer, or, below 0, shorter.", "lengthen", {
    ...closed("The strip and by how many units.", {
      row: row("The strip, by its place from 1."),
      count: {
        ...whole("How many units; never 0.", -maxTotal, maxTotal),
        not: { description: "No unit.", const: 0 },
      },
    }),
  }),
  move("Every strip laid at once, as a fork's option lays them; no tap makes it.", "lay", {
    description: "How long each strip is, the first on top.",
    type: "array",
    items: whole("How many units.", 1, maxTotal + SLACK),
    minItems: minLines,
    maxItems: maxLines,
  }),
];

/** The member of a state of the mode but the option chosen. */
export const leastStateMembers: { readonly [name: string]: Schema } = {
  lengths: {
    description: "On the least there can be that plays lengthen, how long each strip is.",
    type: "array",
    items: whole("How many units.", 1, maxTotal + SLACK),
    minItems: minLines,
    maxItems: maxLines,
  },
};
