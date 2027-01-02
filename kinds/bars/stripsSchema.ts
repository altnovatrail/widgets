// What the schema of bars says of its mode of strips: the root's member, the operations and the
// goals, the moves and the members of a state. A scene the kind refuses for its numbers — a strip
// whose amount none of them gives, two that disagree, an amount of no whole number, more parts than
// a panel shows, a unit's number no number laid is, options none of which is the answer, more
// states than the kind proves — or for a strip a brace, an operation or a goal needs and the scene
// lacks may still match it.
import type { Json } from "../../cores/kind.js";
import { maxIdLength } from "../line/things.js";
import { groupPattern, maxLabel, maxOptions, minOptions, optionPattern } from "./scene.js";
import {
  maxBraces,
  maxCutParts,
  maxCuts,
  maxNumber,
  maxNumbers,
  maxPieces,
  maxStrips,
  maxThin,
  minCutParts,
  reservedStrips,
  SAME,
  SHARE,
  stripColors,
} from "./strips.js";

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const strip = (description: string): Schema => ({ description, $ref: "#/$defs/strip" });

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

const label = (description: string): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: maxLabel,
});

/** One of the forms a strip or a brace has, by the members that make it. */
const form = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: Object.fromEntries(names.map((name) => [name, { description: `The ${name}.` }])),
  required: [...names],
});

/** What stands over what a cut makes alone: what it takes, or one part of it. */
const onCut = (condition: Schema): Schema => ({
  description: "Over what a cut makes alone.",
  if: condition,
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: "What a cut makes.",
    anyOf: [form("What it takes.", ["taken"]), form("One part.", ["one"])],
  },
});

const cuts: Schema = {
  description: `A whole cut into equal parts, some of them taken away, then what is left cut again, ${maxCuts} cuts at most, whose parts multiply to ${maxThin} at most.`,
  type: "array",
  items: closed(
    "A cut: into how many equal parts, and how many of them are taken, 1 where it is left out, one at least left.",
    {
      parts: whole("How many equal parts.", minCutParts, maxCutParts),
      taken: whole("How many are taken.", 1, maxCutParts - 1),
    },
    ["parts"],
  ),
  minItems: 1,
  maxItems: maxCuts,
};

const bar: Schema = {
  ...closed(
    "A strip, by its ID and the name written over it: of units, each equal to every other strip's, and a part of its own number beside them or alone; of a whole cut into equal parts; or cut into pieces of a size.",
    {
      id: strip("Its ID, the scene's own."),
      label: label("The name written over the strip."),
      units: whole("How many equal units.", 1, maxPieces),
      more: {
        description:
          "The part beside the units: its number, or a part whose number no one tells, the same in every strip that has it, found with the unit from the braces.",
        oneOf: [
          whole("Its number.", 1, maxNumber),
          { description: "The part that is the same.", const: SAME },
        ],
      },
      color: {
        description:
          "The colour of the units, where the things they stand for are named by theirs.",
        enum: [...stripColors],
      },
      into: cuts,
      by: whole("The size of a piece; what is left over is less than one.", 1, maxNumber),
    },
    ["id"],
  ),
  oneOf: [
    {
      description: "Units, a part more, or both.",
      anyOf: [form("Units.", ["units"]), form("A part of its own number.", ["more"])],
    },
    form("A whole cut into equal parts.", ["into"]),
    form("Pieces of a size.", ["by"]),
  ],
  dependentRequired: { color: ["units"] },
};

const brace: Schema = {
  ...closed(
    'A brace with its number or a "?": over a strip, or a run of its units; over what a strip has more than another; by all the strips; over what is left of a whole after its cuts, or after one of them; over what a cut takes, or over one part of a cut, the last where none is named; or over the part that is the same.',
    {
      over: strip("The strip."),
      from: whole("The first unit of the run, from 1.", 1, maxPieces),
      to: whole("The last unit of the run.", 1, maxPieces),
      more: strip("The strip that has more."),
      than: strip("The strip that has less."),
      all: { description: "All the strips, two or more.", const: true },
      left: strip("The whole of which this is left."),
      after: whole("After which cut, from 1.", 1, maxCuts),
      taken: strip("The whole it is taken from."),
      cut: whole("By which cut, from 1.", 1, maxCuts),
      one: strip("The whole one part of a cut is of."),
      same: strip("The strip the part that is the same stands in."),
      number: {
        description:
          'The number, or "?" where the scene asks it, one at most; or, over what a cut takes or one part of it, the share of what was cut, as the cut tells it, 3/8.',
        oneOf: [
          whole("The number.", 1, maxNumber),
          { description: "Asked.", const: "?" },
          { description: "The share.", const: SHARE },
        ],
      },
    },
    ["number"],
  ),
  oneOf: [
    form("Over a strip or a run of its units.", ["over"]),
    form("Over what one has more.", ["more"]),
    form("By all the strips.", ["all"]),
    form("Over what is left.", ["left"]),
    form("Over what is taken.", ["taken"]),
    form("Over one part of a cut.", ["one"]),
    form("Over the part that is the same.", ["same"]),
  ],
  allOf: [
    onCut({
      description: "A brace that says a share.",
      properties: { number: { description: "The share.", const: SHARE } },
    }),
    onCut(form("A brace that names a cut.", ["cut"])),
  ],
  dependentRequired: {
    from: ["over", "to"],
    to: ["over", "from"],
    more: ["than"],
    than: ["more"],
    after: ["left"],
  },
};

/** The root's member of the mode of strips. */
export const stripsMember: Schema = closed(
  `The mode of strips: one to ${maxStrips} strips to one scale, each an amount, the braces over them and the options.`,
  {
    bars: {
      description: "The strips, from the top.",
      type: "array",
      items: bar,
      minItems: 1,
      maxItems: maxStrips,
    },
    unit: whole("The number of a unit, told: written in every one.", 1, maxNumber),
    braces: {
      description: "The braces, each over what no other stands over.",
      type: "array",
      items: brace,
      minItems: 1,
      maxItems: maxBraces,
    },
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
  ["bars"],
);

/** The operations of the mode of strips, by their names. */
export const stripsOperations: { readonly [name: string]: Schema } = {
  cut: closed(
    "On strips: the learner cuts each strip of a whole or of pieces, by a button under it: a whole by the cuts the scene names in turn, beside take, or a piece of the size at a time.",
    {},
  ),
  take: closed(
    "On strips: a tap on a whole's parts crosses out the next of the last cut's, and a tap on those crossed out gives the last back.",
    {},
  ),
  write: closed(
    "On strips whose unit is not told, and on a point moved: numbers laid under them, one of them the unit's, or the share's in whole tenths or hundredths, 2 to 6 of them from the least up; a tap on one writes it in every unit, another tap lets it go.",
    {
      numbers: {
        description: `The numbers, 1 to ${maxNumbers}.`,
        type: "array",
        items: whole("A number.", 1, maxNumber),
        minItems: 1,
        maxItems: maxNumbers,
        uniqueItems: true,
      },
    },
  ),
  suppose: closed(
    'On strips, on percents, on two plans, on a job, on pieces that double, on a point moved and on a store that is refilled: a fork\'s option may suppose a number of the unit, where it is not told, or of the "?".',
    {},
  ),
};

/** The goals of the mode of strips, by their names. */
export const stripsGoals: { readonly [name: string]: Schema } = {
  value: closed(
    'On strips: the number of the "?". A state meets it where the option chosen is that number, or, with none chosen, where the working the scene plays is done: the unit\'s number written, each strip the learner cuts cut to its end, the parts the scene tells taken.',
    {},
  ),
  pieces: closed(
    "On strips: how many full pieces of its size a strip is cut into, what is left over counted as one more where rest is true; met as value is.",
    {
      bar: strip("The strip cut by a size."),
      rest: { description: "Whether what is left over counts.", type: "boolean" },
    },
    ["bar"],
  ),
};

const supposed = (description: string): Schema => ({
  ...closed(
    description,
    {
      unit: whole("The number of the unit.", 1, maxNumber),
      asked: whole('The number of the "?".', 1, maxNumber),
    },
    [],
  ),
  oneOf: [form("Of the unit.", ["unit"]), form('Of the "?".', ["asked"])],
});

const member = (description: string, name: string, of: Schema): Schema => ({
  description,
  type: "object",
  properties: { [name]: of },
  required: [name],
});

/** The moves of the mode of strips but a tap on an option, which every mode's is. */
export const stripsMoveForms: readonly Schema[] = [
  member("A strip cut: a whole once, or so many pieces of the size.", "cut", {
    ...closed("The strip and how many cuts.", {
      bar: strip("The strip."),
      count: whole("How many.", 1, maxNumber),
    }),
  }),
  member("Parts of the last cut of a whole crossed out, or given back.", "take", {
    ...closed("The strip and how many parts.", {
      bar: strip("The strip."),
      count: {
        ...whole(
          "How many: crossed out, or given back below 0; never 0.",
          -maxCutParts,
          maxCutParts,
        ),
        not: { description: "No part.", const: 0 },
      },
    }),
  }),
  member(
    "A number laid by the scene written in every unit, or let go where it is the one written.",
    "write",
    whole("The number.", 1, maxNumber),
  ),
  member(
    'A number of the unit or of the "?" supposed: the brace that does not fit is ringed, the next move takes it away.',
    "suppose",
    supposed("The number supposed."),
  ),
];

/** The members of a state of the mode of strips but the option chosen, which every mode's has. */
export const stripsStateMembers: { readonly [name: string]: Schema } = {
  cuts: {
    description:
      "On strips the learner cuts or takes from, by their IDs: how many pieces of the size are cut off, or how many parts are taken at each cut made.",
    type: "object",
    propertyNames: strip("A strip."),
    additionalProperties: {
      description: "The strip's cuts.",
      oneOf: [
        whole("How many pieces are cut off.", 0, maxPieces),
        {
          description: "How many parts are taken at each cut made, in order.",
          type: "array",
          items: whole("How many parts.", 0, maxCutParts),
          maxItems: maxCuts,
        },
      ],
    },
  },
  written: {
    description:
      "On strips and on a point moved that play write, the number written in the units, or null where none is.",
    oneOf: [whole("The number.", 1, maxNumber), { description: "None.", type: "null" }],
  },
  supposed: {
    description: "On a scene that plays suppose, the number supposed, or null where none is.",
    oneOf: [
      member("Of the unit.", "unit", whole("The number.", 1, maxNumber)),
      member('Of the "?".', "asked", whole("The number.", 1, maxNumber)),
      { description: "None.", type: "null" },
    ],
    unevaluatedProperties: false,
  },
};

/** A strip's ID, under $defs. */
export const stripDefinition: Schema = {
  description: `A strip's ID: small letters and digits from a letter, 1 to ${maxIdLength}, and none of the words the parts of the mode begin with.`,
  type: "string",
  pattern: groupPattern.source,
  maxLength: maxIdLength,
  not: { description: "A word of a part.", enum: [...reservedStrips] },
};
