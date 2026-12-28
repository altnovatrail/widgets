// What the schema of bars says of its mode of percents: the root's member, the operation and the
// goal, the moves and the member of a state. A scene the kind refuses for its numbers — one that is
// no whole number, options none of which is the answer —, or for a strip told, found or asked twice,
// may still match it.
import { closed, having, label, move, options, type Schema, whole } from "./forms.js";
import { intos, maxChanges, maxNumbered, percents } from "./percent.js";
import { maxNumber } from "./strips.js";

const by = (description: string, most: number): Schema => ({
  description,
  enum: percents.filter((percent) => percent <= most),
});

const strip = (description: string): Schema => whole(description, 1, maxChanges + 1);

/** The root's member of the mode of percents. */
export const percentMember: Schema = {
  ...closed(
    "The mode of percents: a number as a strip, and one or two changes in order, each by a percent of what the number is then.",
    {
      label: label("What the number is of, written over the first strip.", maxNumbered),
      changes: {
        description: "The changes, in order.",
        type: "array",
        items: {
          ...closed(
            "A change, up or down.",
            {
              up: by("By how many percent up.", 100),
              down: by("By how many percent down.", 99),
            },
            [],
          ),
          oneOf: [having("Up.", ["up"]), having("Down.", ["down"])],
        },
        minItems: 1,
        maxItems: maxChanges,
      },
      first: whole("The number before the changes, told.", 1, maxNumber),
      last: whole("The number after them, told in place of the first.", 1, maxNumber),
      found: {
        description:
          "The strips whose number a lesson has found already, written over them, by their places from the first.",
        type: "array",
        items: strip("A strip."),
        minItems: 1,
        maxItems: maxChanges,
        uniqueItems: true,
      },
      options,
    },
    ["changes"],
  ),
  oneOf: [having("The first number.", ["first"]), having("The last.", ["last"])],
};

/** The operation of the mode of percents, by its name; suppose is the strips' too. */
export const percentOperations: { readonly [name: string]: Schema } = {
  divide: closed(
    "On percents: the learner cuts the strip of now into 2, 4, 5 or 10 equal parts and puts so many of them on or takes them off, by the buttons under the strips, which lays the next strip.",
    {},
  ),
};

/** The goal of the mode of percents, by its name. */
export const percentGoals: { readonly [name: string]: Schema } = {
  worth: closed(
    "On percents: the number of a strip, of what a change puts on or takes off, or of one part of the fewest that make a change. A state meets it where the option chosen is that number, or, with none chosen, where the changes up to it are made.",
    {
      of: { description: "What is asked.", enum: ["strip", "change", "part"] },
      at: strip("Which strip, or which change, by its place from 1."),
    },
  ),
};

const into = (description: string): Schema => ({ description, enum: [...intos] });

/** The moves of the mode of percents but a tap on an option and suppose. */
export const percentMoveForms: readonly Schema[] = [
  move(
    "The strip of now cut into so many equal parts, or whole again by the same.",
    "divide",
    into("How many parts."),
  ),
  move(
    "Parts of the last cut put on or taken off, as its change goes.",
    "shift",
    whole("How many parts.", 1, Math.max(...intos)),
  ),
];

/** The member of a state of the mode of percents but the number supposed and the option chosen. */
export const percentStateMembers: { readonly [name: string]: Schema } = {
  steps: {
    description: "On percents that play divide, each cut so far with the parts moved.",
    type: "array",
    items: closed("A cut.", {
      into: into("Into how many parts."),
      parts: whole("How many of them are put on or taken off.", 0, Math.max(...intos)),
    }),
    maxItems: maxChanges,
  },
};
