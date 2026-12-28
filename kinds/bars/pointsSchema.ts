// What the schema of bars says of its mode of points: the root's member, the operation and the goal,
// the move and the member of a state. A scene the kind refuses for its numbers — kinds of heads that
// bring as much, points below zero with every head of the first kind, a total heads of both kinds do
// not make, options none of which is the answer —, for heads swapped or added up while covered, for
// apart beside a total or a kind that takes away, or for a goal with neither or of a kind it does not
// count may still match it.
import type { Json } from "../../cores/kind.js";
import { maxIdLength } from "../line/things.js";
import {
  maxCounted,
  maxKindLabel,
  maxPoints,
  maxWorth,
  minHeads,
  mostHeads,
  reservedKinds,
} from "./points.js";
import { groupPattern, maxLabel, maxOptions, minOptions, optionPattern } from "./scene.js";

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const closed = (
  description: string,
  properties: Schema,
  required: readonly string[] = Object.keys(properties),
): Schema => ({
  description,
  type: "object",
  properties,
  ...(required.length === 0 ? {} : { required: [...required] }),
  unevaluatedProperties: false,
});

const label = (description: string, longest = maxLabel): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: longest,
});

const flag = (description: string): Schema => ({ description, type: "boolean" });
const kindRef = (description: string): Schema => ({ description, $ref: "#/$defs/headKind" });

const kindMembers: Schema = {
  id: kindRef("Its ID, the scene's own."),
  label: label("Its name, written over its heads.", maxKindLabel),
  worth: whole(
    "The points a head of it brings, or, below 0, takes away; 0 brings nothing. The panel writes no number below zero: it says what is taken away.",
    -maxWorth,
    maxWorth,
  ),
};

/** The root's member of the mode of points. */
export const pointsMember: Schema = closed(
  "The mode of points: heads of two kinds, all of the first at the start, each bringing points or taking some away, and the points of all of them.",
  {
    heads: whole("How many heads in all, those of a third kind among them.", minHeads, mostHeads),
    kinds: {
      description:
        "The two kinds, which bring different points: the first, of which every head is at the start, and the second, which a swap makes.",
      type: "array",
      items: closed("A kind of heads.", kindMembers),
      minItems: 2,
      maxItems: 2,
    },
    kept: closed(
      "A third kind, whose heads the statement counts and no swap changes, as the questions left out.",
      {
        ...kindMembers,
        count: whole("How many of the heads are of it.", 1, mostHeads - minHeads),
      },
    ),
    covered: flag(
      "Whether the heads of the first two kinds lie covered, so that no one tells which is which: a riddle's.",
    ),
    label: label(
      'What is counted, written before the points now, as "Points"; "In all" where it is left out; none beside apart.',
      maxCounted,
    ),
    sum: flag(
      "Whether the panel lays the points of all the heads as they stand now, or, beside apart, those of each of the two kinds.",
    ),
    total: whole("The points of all the heads in the end, told.", 1, maxPoints),
    apart: closed(
      "Told in place of the total: by how many the points of all the heads of one of the first two kinds pass the other's in the end; neither of the two takes points away.",
      {
        of: kindRef("The kind that has more points."),
        by: whole("How many more.", 1, maxPoints),
      },
    ),
    options: {
      description: `The options a tap chooses among, ${minOptions} to ${maxOptions}; on a scene with a goal the ID of one is the answer in figures.`,
      type: "array",
      items: closed("An option.", {
        id: {
          description: "Its ID, the scene's own.",
          type: "string",
          pattern: optionPattern.source,
          maxLength: maxIdLength,
        },
        label: label("What it says."),
      }),
      minItems: minOptions,
      maxItems: maxOptions,
    },
  },
  ["heads", "kinds"],
);

/** The operations of the mode of points, by their names. */
export const pointsOperations: { readonly [name: string]: Schema } = {
  swap: closed(
    "On points: a tap on a head of the first kind makes it one of the second, and a tap there gives it back.",
    {},
  ),
};

/** The goals of the mode of points, by their names. */
export const pointsGoals: { readonly [name: string]: Schema } = {
  count: closed(
    "On points: how many heads are of a kind once all of them make the total, or the points of the two kinds are as far apart as told, at least one of each. A state meets it where the option chosen is that number, or, with none chosen, where so many heads are swapped.",
    { of: kindRef("The kind, the first or the second.") },
  ),
};

/** The moves of the mode of points but a tap on an option, which every mode's is. */
export const pointsMoveForms: readonly Schema[] = [
  {
    description: "Heads of the first kind made the second's, or given back.",
    type: "object",
    properties: {
      swap: closed("How many heads.", {
        count: {
          ...whole("How many: swapped, or given back below 0; never 0.", -mostHeads, mostHeads),
          not: { description: "No head.", const: 0 },
        },
      }),
    },
    required: ["swap"],
  },
];

/** The members of a state of the mode of points but the option chosen, which every mode's has. */
export const pointsStateMembers: { readonly [name: string]: Schema } = {
  swapped: whole("On points that play swap, how many heads are of the second kind.", 0, mostHeads),
};

/** The ID of a kind of heads, under $defs. */
export const headKindDefinition: Schema = {
  description: `The ID of a kind of heads: small letters and digits from a letter, 1 to ${maxIdLength}, and none of the words the parts of the mode begin with.`,
  type: "string",
  pattern: groupPattern.source,
  maxLength: maxIdLength,
  not: { description: "A word of a part.", enum: [...reservedKinds] },
};
