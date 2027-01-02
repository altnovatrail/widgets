// What the schema of bars says of its mode of a point moved: the root's member, the operation and the
// goal, the move and the member of a state. A scene the kind refuses for its numbers — a told number
// that is no whole number of shares, numbers to write or options none of which is right — or for a
// supposition where shares are asked may still match it.
import { closed, label, move, type Schema, whole } from "./forms.js";
import { maxOptions, minOptions } from "./scene.js";
import { maxNumber } from "./strips.js";
import { maxTenfoldLabel, shiftedAsks } from "./tenfold.js";

const told = (description: string): Schema => whole(description, 1, maxNumber);

/** The root's member of the mode of a point moved. */
export const tenfoldMember: Schema = {
  ...closed(
    "The mode of a point moved: a number as one share, and under it, to one scale, the number its point moved to the right makes, ten such shares or a hundred. Every number of the scene is whole and counts tenths or hundredths, 306 for 30.6 in tenths; the widget alone writes the point, or the comma of Russian.",
    {
      names: {
        description: "The names of the two strips, the short one first.",
        type: "array",
        items: label("A strip's name.", maxTenfoldLabel),
        minItems: 2,
        maxItems: 2,
      },
      places: whole(
        "How many digits after the point: 1, the numbers count tenths; 2, hundredths.",
        1,
        2,
      ),
      by: whole("How many places the point moves, 1 where it is left out.", 1, 2),
      gap: told("By how much the long strip passes the short one."),
      both: told("What the two strips make together."),
      options: {
        description: `The options a tap chooses among, ${minOptions} to ${maxOptions}, numbers alone, which the widget writes.`,
        type: "array",
        items: closed("An option.", {
          id: {
            description:
              "The number in figures with no point, of the scene's tenths or hundredths, or of shares where they are asked.",
            type: "string",
            pattern: "^[1-9][0-9]{0,4}$",
          },
        }),
        minItems: minOptions,
        maxItems: maxOptions,
      },
    },
    ["names", "places"],
  ),
  oneOf: ["gap", "both"].map((name) => ({
    description: `With ${name} told.`,
    properties: { [name]: { description: "The number told." } },
    required: [name],
  })),
};

/** The operation of the mode of a point moved, by its name; write and suppose are the strips' too. */
export const tenfoldOperations: { readonly [name: string]: Schema } = {
  mark: closed(
    "On a point moved: a tap on a share paints what the told number covers, of the gap from that share to the end of the long strip, of both from the short strip to that share; the same again paints none.",
    {},
  ),
};

/** The goal of the mode of a point moved, by its name. */
export const tenfoldGoals: { readonly [name: string]: Schema } = {
  shifted: closed(
    "On a point moved: how many shares the told number covers, the number of one share, or that of the long strip. A state meets it where the option chosen is that number, or, with none chosen, where so many shares are painted or the number of a share is written.",
    {
      of: {
        description:
          'What is asked: "shares", how many the told number covers; "one", a share; "ten", the long strip.',
        enum: [...shiftedAsks],
      },
    },
  ),
};

/** The move of the mode of a point moved but a tap on an option, write and suppose. */
export const tenfoldMoveForms: readonly Schema[] = [
  move("Shares painted on a point moved, or none by the same number.", "mark", {
    ...whole("How many shares are painted.", 1, 101),
  }),
];

/** The member of a state of the mode but what is written, supposed and chosen. */
export const tenfoldStateMembers: { readonly [name: string]: Schema } = {
  marked: whole("On a point moved that plays mark, how many shares are painted.", 0, 101),
};
