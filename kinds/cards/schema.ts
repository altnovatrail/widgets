// The JSON Schema 2020-12 of the kind cards: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind's reading refuses for a reason a schema cannot say — an ID given twice, a sign or a value
// the scene does not name, a card that leaves a sign out — may still match it. The modes with a root
// member of their own are said in modesSchema.ts.
import { untoldKeySchema } from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import {
  modeGoals,
  modeMembers,
  modeMoves,
  modeOperations,
  modeStateMembers,
  modeUses,
} from "./modesSchema.js";
import {
  circleIds,
  countForms,
  dominoForms,
  hidden,
  holders,
  layouts,
  maxBox,
  maxCards,
  maxChain,
  maxCircleLabel,
  maxColumns,
  maxCount,
  maxDots,
  maxEach,
  maxGroups,
  maxJoined,
  maxLabel,
  maxMissLabel,
  maxNumber,
  maxOptions,
  maxSigns,
  maxText,
  maxTotals,
  maxValues,
  maxWays,
  minRing,
  nameId,
  partId,
  regionIds,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.7";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/cards/${at}/cards.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const label = (description: string, max = maxLabel): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: max,
});

/** A way the parts of the circles are supposed: a count for each part it names. */
const way = (description: string): Schema => ({
  description,
  type: "object",
  propertyNames: { description: "A part, by its ID.", enum: [...regionIds] },
  additionalProperties: {
    description: "The count.",
    type: "integer",
    minimum: 0,
    maximum: maxCount,
  },
  minProperties: 1,
});

/** A total of a circle, of parts together or of the box round them: a whole number, or a ? asked. */
const total = (what: string, left = true): Schema => ({
  description: `${what}: a whole number, or a ? asked${left ? "; none written where left out" : ""}.`,
  oneOf: [
    { description: "The total.", type: "integer", minimum: 0, maximum: maxCount },
    { description: "Asked.", const: "?" },
  ],
});

const groupIds = (description: string): Schema => ({
  description,
  type: "array",
  items: { description: "A group, by its ID.", $ref: "#/$defs/id" },
  minItems: 1,
  maxItems: maxGroups,
  uniqueItems: true,
});

/**
 * The names under $defs of a sign's and a value's ID and of a condition, so that a kind whose
 * scene holds cards of signs, as logic's, takes the definitions under names of its own.
 */
export interface SignDefs {
  readonly name: string;
  readonly condition: string;
}

const cardsDefs: SignDefs = { name: "name", condition: "condition" };

const sign = (description: string, defs = cardsDefs): Schema => ({
  description,
  $ref: `#/$defs/${defs.name}`,
});

/** A sign and one of its values, as a literal of a condition and a column of the table give them. */
const literal = (what: string, defs = cardsDefs): Schema[] => [
  {
    description: `${what} where a card gives the sign this value.`,
    properties: {
      sign: sign("The sign, by its ID.", defs),
      is: sign("The value, by its ID.", defs),
    },
    required: ["sign", "is"],
  },
  {
    description: `${what} where a card gives the sign any value but this one.`,
    properties: {
      sign: sign("The sign, by its ID.", defs),
      not: sign("The value, by its ID.", defs),
    },
    required: ["sign", "not"],
  },
];

const joined = (join: "all" | "any", description: string, defs: SignDefs): Schema => ({
  description,
  properties: {
    [join]: {
      description: "The conditions joined.",
      type: "array",
      items: {
        description: "A condition.",
        $ref: `#/$defs/${defs.condition}`,
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxJoined,
    },
  },
  required: [join],
});

/** The definition of a sign ID, of a value's too: kebab-case, with no colon. */
export const signIdSchema: Schema = {
  description: "The ID of a sign, a value or a column, in kebab-case.",
  type: "string",
  pattern: nameId.source,
};

/** The definition of a sign, its label and its values. */
export const signSchema = (defs = cardsDefs): Schema => ({
  description: "A sign, its label and its values.",
  type: "object",
  properties: {
    id: sign("The sign's ID, each once in the scene.", defs),
    label: label("The sign's name, as colour."),
    values: {
      description: "The values a card may give the sign.",
      type: "array",
      items: {
        description: "A value.",
        type: "object",
        properties: {
          id: sign("The value's ID, each once in its sign.", defs),
          label: label("The value's words, as blue or two eyes."),
        },
        required: ["id", "label"],
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxValues,
    },
  },
  required: ["id", "label", "values"],
});

/** The definition of a condition of signs, literals joined by all or any. */
export const conditionSchema = (defs = cardsDefs): Schema => ({
  description:
    "A condition of signs: a sign has a value, or any other; or conditions joined, all of them or any.",
  type: "object",
  oneOf: [
    ...literal("A literal that holds", defs),
    joined("all", "Every condition holds.", defs),
    joined("any", "At least one condition holds.", defs),
  ],
});

/** A member present, named under properties beside required, as a strict validator asks. */
const has = (...names: string[]): Schema => ({
  properties: Object.fromEntries(
    names.map((name) => [name, { description: `The member ${name}.` }]),
  ),
  required: names,
});

/** Not two of the members together, each pair a not of its own. */
const apart = (names: readonly string[]): Schema[] =>
  names.flatMap((a, i) =>
    names.slice(i + 1).map((b) => ({ description: `Not ${a} and ${b} together.`, not: has(a, b) })),
  );

const condition = (description: string): Schema => ({
  description,
  $ref: "#/$defs/condition",
  unevaluatedProperties: false,
});

/** The members of a goal of counts and what each asks. */
const countGoals: Readonly<Record<(typeof countForms)[number], string>> = {
  count: "A condition: the key is how many cards of the range meet it.",
  kinds:
    "A sign, by its ID: the key is how many of its values the cards of the range give, of those that meet the condition of, where it names one.",
  parts:
    "A sign, by its ID: the key is the sum over the cards of the range of the number each names for the card's value, a value it does not name counting none.",
  most: "A sign, by its ID: the key is the option that names the values the most cards of the range give, of those that meet the condition of, where it names one.",
  fewest:
    "A sign, by its ID: the key is the option that names the values the fewest cards of the range give, of those that meet the condition of, where it names one, a value no card gives left out.",
  "group-most":
    "A condition: the key is the option that names the groups of the range with the most cards that meet it.",
  "group-fewest":
    "A condition: the key is the option that names the groups of the range with the fewest cards that meet it.",
  "group-holds":
    "A condition: the key is the option that names the groups of the range with exactly number cards that meet it, none where no group has.",
};

const modeNames = Object.keys(modeUses) as readonly (keyof typeof modeUses)[];

/** A scene of a mode with a root member of its own: what it plays and asks. */
const ofMode = (mode: keyof typeof modeUses): Schema => ({
  description: `A scene that gives ${mode}, with its operations and its goal.`,
  properties: {
    [mode]: { description: "The mode." },
    operations: {
      description: "Its operations.",
      ...has(...modeUses[mode].operations),
      required: [],
      unevaluatedProperties: false,
    },
    goal: {
      description: "Its goal.",
      ...has(modeUses[mode].goal),
      unevaluatedProperties: false,
    },
  },
  required: [mode],
});

export function cardsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind cards",
    description:
      "Cards in groups, each giving a value to every sign the scene names, or domino tiles laid in a row, a chain or a ring; two or three circles that overlap, the cards of a group laid in their parts by their signs; options to choose among; how a tap chooses; a table of signs, its rows the cards and its columns conditions of signs; where a tap lays a tile in a gap; and at most one goal, whose answer is the cards that meet it, a count of them, what the tiles' dots tell or the count in parts of the circles. Or a mode with a member of its own: number cards laid in heaps, digits picked with no order, or digits laid in the places of a date or a time, with what a tap does and a goal. Under $defs, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      signs: {
        description:
          "The signs the cards give values to, each with its values: a colour, a pattern, eyes, a hat, or any other the scene names; none where left out, as for tiles.",
        type: "array",
        items: {
          description: "A sign.",
          $ref: "#/$defs/sign",
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxSigns,
      },
      groups: {
        description:
          "The groups of cards, in the order they are drawn: the examples a goal learns from, the cards to choose among, the cards to mark with the pen.",
        type: "array",
        items: {
          description: "A group.",
          $ref: "#/$defs/group",
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxGroups,
      },
      options: {
        description:
          "Options to choose among that are no cards, each a label, as an answer that the learner does not know yet; a tap chooses them wherever the scene lets a tap choose, but an option that lays a count, which a tap lays. An option may name the answer it is: a number, groups or values of a sign, as a goal of counts finds its key.",
        type: "array",
        items: {
          description: "An option.",
          type: "object",
          properties: {
            id: { description: "The option's ID, its part's.", $ref: "#/$defs/id" },
            label: label("The option's words."),
            number: {
              description: "The whole number the option names, as a count's answer.",
              type: "integer",
              minimum: 0,
              maximum: maxNumber,
            },
            groups: {
              ...groupIds(
                "The groups the option names, as the answer of a goal of groups: none, as none of them, or every one, as they all hold the same.",
              ),
              minItems: 0,
            },
            sign: sign("The sign whose values the option names, by its ID."),
            values: {
              description:
                "The values of the sign the option names, as the answer of a goal of the most or the fewest: one, or every one that ties.",
              type: "array",
              items: { description: "A value, by its ID.", $ref: "#/$defs/name" },
              minItems: 1,
              maxItems: maxValues,
              uniqueItems: true,
            },
            count: {
              description:
                "The count a tap on the option lays on the cards, in place of choosing it.",
              $ref: "#/$defs/count",
              unevaluatedProperties: false,
            },
            try: {
              description:
                "A tile of a row of tiles that show their dots, by its card's ID, which a tap on the option tries in the one gap of the scene, faded, in place of choosing it: the way round its first half meets the half on the gap's left where one way does, else as it lies. A tile is tried by one option at most, and not where a tap lays tiles.",
              $ref: "#/$defs/id",
            },
          },
          required: ["id", "label"],
          dependentRequired: { sign: ["values"], values: ["sign"] },
          allOf: apart(["number", "groups", "values", "count", "try"]),
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxOptions,
      },
      choose: {
        description:
          "How a tap chooses, where it does: none where left out, a scene only to look at and mark with the pen.",
        type: "object",
        properties: {
          many: {
            description:
              "Whether a tap adds to what is chosen; where false or left out, a tap chooses one and lets the one before go.",
            type: "boolean",
          },
          from: {
            ...groupIds(
              "The groups whose cards a tap chooses; every group where left out, and none where empty, so that a tap chooses only the options. The options are chosen whatever it names, unless options is false.",
            ),
            minItems: 0,
          },
          number: {
            description:
              "Whether the panel writes on each card chosen its number in the scene's order, group by group; false where left out. A scene whose options lay a count takes none.",
            type: "boolean",
          },
          options: {
            description:
              "Whether a tap chooses the options that lay no count; true where left out, and false to leave them for the pen.",
            type: "boolean",
          },
          regions: {
            description:
              "Whether a tap chooses a part of the circles, by its ID, as a card or an option; false where left out. Only on circles.",
            type: "boolean",
          },
        },
        unevaluatedProperties: false,
      },
      table: {
        description:
          "The table of signs: a row for each card of the groups named, a column for each condition, and an empty cell where they cross, for the pen to tick or cross. A tap fills no cell.",
        type: "object",
        properties: {
          rows: groupIds("The groups whose cards are the rows; every group where left out."),
          columns: {
            description: "The columns, in order.",
            type: "array",
            items: {
              description: "A column: its ID, its heading and the condition it asks of a card.",
              type: "object",
              properties: {
                id: { description: "The column's ID.", $ref: "#/$defs/name" },
                label: label("The column's heading, as horns or no hat."),
              },
              required: ["id", "label"],
              oneOf: literal("A column that holds"),
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxColumns,
          },
        },
        required: ["columns"],
        unevaluatedProperties: false,
      },
      goal: {
        description:
          "What a card is to meet, over the cards of the groups it ranges over: a condition of signs, the values every card of a group shares, or a difference from every other card by the signs named. The answer is the cards that meet it, and a state meets the goal where it holds them chosen. Or a count of the cards of the range, its answer a whole number, the cards counted held chosen or numbered by a count laid; or a value of a sign or groups the count finds, its answer the option that names them, held chosen.",
        type: "object",
        properties: {
          signs: {
            description: "A condition of signs, which a card meets.",
            $ref: "#/$defs/condition",
            unevaluatedProperties: false,
          },
          like: {
            description:
              "A group, by its ID, whose cards' shared values a card must give, every one: the group teaches its rule by example.",
            $ref: "#/$defs/id",
          },
          differs: {
            description:
              "The signs a card must differ by from every other card of the range, at least one of them for each other card: the odd one out by those signs, the others left out.",
            type: "array",
            items: sign("A sign, by its ID."),
            minItems: 1,
            maxItems: maxSigns,
            uniqueItems: true,
          },
          ...Object.fromEntries(
            countForms.map((form) => [
              form,
              form === "kinds" || form === "parts" || form === "most" || form === "fewest"
                ? sign(countGoals[form])
                : condition(countGoals[form]),
            ]),
          ),
          of: condition(
            "The condition a card of the range meets to be counted, for a goal of kinds, of the most or of the fewest; every card where left out.",
          ),
          each: {
            description:
              "For a goal of parts, the number each value of its sign counts for, by the value's ID, as 2 for a hen's legs.",
            type: "object",
            propertyNames: { description: "A value's ID.", $ref: "#/$defs/name" },
            additionalProperties: {
              description: "The number the value counts for.",
              type: "integer",
              minimum: 1,
              maximum: maxEach,
            },
            minProperties: 1,
          },
          number: {
            description: "For a goal of a group that holds so many, how many.",
            type: "integer",
            minimum: 0,
            maximum: maxNumber,
          },
          domino: {
            description:
              "A goal of tiles, read off their dots: most or fewest, the tiles of the range with the most or the fewest dots; odd-total, the tiles whose total no other tile of the range shares; half, the dots of the one hidden half of the range, by the half of a chain or a ring it touches, a whole number; fits, the tiles of the range that fill the one gap either way round; cloud, the dots under one cloud, by the total of every tile of the range, a whole number.",
            enum: [...dominoForms],
          },
          total: {
            description:
              "For a goal of a cloud, the dots of every tile of the range together, the hidden ones too.",
            type: "integer",
            minimum: 0,
            maximum: maxNumber,
          },
          same: {
            description:
              "For a goal of a cloud, whether every cloud hides as many dots, as it must where more than one does; false where left out.",
            type: "boolean",
          },
          regions: {
            description:
              "A goal of the count in parts of the circles: the parts whose counts it adds, each once, in any order; the key is their count together, as the totals given tell it, or untold where the givens leave it open.",
            type: "array",
            items: { description: "A part, by its ID.", enum: [...regionIds] },
            minItems: 1,
            maxItems: regionIds.length,
            uniqueItems: true,
          },
          bound: {
            description:
              "For a goal of parts, the least or the most count the parts can hold together where the givens leave it open; the key is that count.",
            enum: ["least", "most"],
          },
          misses: {
            description:
              "A goal of how many are outside some circles, added up: the circles, each once, in any order; the key is their count together, one outside two circles counted twice. A state meets it once a tap has written how many are outside each of them. Only where a tap writes them.",
            type: "array",
            items: { description: "A circle, by its ID.", enum: [...circleIds] },
            minItems: 1,
            maxItems: circleIds.length,
            uniqueItems: true,
          },
          among: groupIds(
            "The groups whose cards the goal ranges over; where left out, every group but the one it learns from, and for a goal of tiles every group, or for fits every row of tiles.",
          ),
          ...modeGoals,
        },
        oneOf: [
          "signs",
          "like",
          "differs",
          ...countForms,
          "domino",
          "regions",
          "misses",
          ...Object.keys(modeGoals),
        ].map((form) => ({
          description: `A goal of the form ${form}.`,
          properties: { [form]: { description: `The goal's ${form}.` } },
          required: [form],
        })),
        dependentRequired: {
          total: ["domino"],
          same: ["total"],
          each: ["parts"],
          parts: ["each"],
          number: ["group-holds"],
          "group-holds": ["number"],
          bound: ["regions"],
        },
        allOf: (
          [
            "signs",
            "like",
            "differs",
            "count",
            "parts",
            "group-most",
            "group-fewest",
            "group-holds",
            "domino",
            "regions",
            "misses",
          ] as const
        )
          .map(
            (form): Schema => ({
              description: `No condition of beside the goal's ${form}: only a goal of kinds, of the most or of the fewest names one.`,
              not: has("of", form),
            }),
          )
          .concat([
            {
              description: "A goal of parts ranges over no groups.",
              not: has("among", "regions"),
            },
            {
              description: "A goal of those outside the circles ranges over no groups.",
              not: has("among", "misses"),
            },
            {
              description: "A goal of a cloud names its total.",
              anyOf: [
                {
                  description: "No goal of a cloud.",
                  not: {
                    properties: { domino: { description: "A cloud.", const: "cloud" } },
                    required: ["domino"],
                  },
                },
                { description: "Its total.", ...has("total") },
              ],
            },
            {
              description: "No other goal of tiles names a total.",
              not: {
                properties: {
                  domino: {
                    description: "Another goal of tiles.",
                    enum: dominoForms.filter((form) => form !== "cloud"),
                  },
                  total: { description: "A total." },
                },
                required: ["domino", "total"],
              },
            },
          ]),
        unevaluatedProperties: false,
      },
      place: {
        description:
          'Where a tap lays a tile in a gap of a chain or a ring, a tile of two halves of "?": the row of tiles it takes them from, the row of options, each tile showing its dots; a tap then turns the tile laid round. None where left out.',
        type: "object",
        properties: {
          box: { description: "The row of tiles, by its group's ID.", $ref: "#/$defs/id" },
        },
        required: ["box"],
        unevaluatedProperties: false,
      },
      circles: {
        description:
          "Two or three circles that overlap, each with its label and its total, and a box round them for the outside where it is named: the cards of a group laid in the parts their signs put them in, a count or a ? written in a part, the totals of some parts together, the parts and totals a tap fills with a number of the box of numbers, and the ways a fork supposes the parts. Its parts are named by the circles they lie in and no other: in-1, only in the first circle, in-1-2, in both, in-2, only in the second; of three circles in-1-2, in the first two and not the third, in-1-2-3, in all three, and in-3, in-1-3 and in-2-3 alike; and out, in the box outside every circle.",
        type: "object",
        properties: {
          sets: {
            description:
              "The circles, two or three: the first on the left, the second on the right, the third under them.",
            type: "array",
            items: {
              description: "A circle.",
              type: "object",
              properties: {
                label: label("The circle's label, as a cat or has a 2.", maxCircleLabel),
                total: total("The circle's total, the count of all its parts"),
                of: condition(
                  "The condition a card of the circles meets to lie in the circle; only where the circles lay cards, and then on each circle.",
                ),
              },
              required: ["label"],
              unevaluatedProperties: false,
            },
            minItems: 2,
            maxItems: circleIds.length,
          },
          outside: {
            description:
              "The box round the circles, and the part outside every circle inside it; none where left out.",
            type: "object",
            properties: {
              label: label("The box's label, as 20 children.", maxCircleLabel),
              total: total("The count of every part, the box's whole"),
            },
            unevaluatedProperties: false,
          },
          cards: {
            description:
              "The group whose cards the circles lay, by its ID, each a thing or a number card in the part inside each circle whose condition it meets, at most 6 in a part of two circles, and of three 4 in one circle alone or in none and 3 in two or all three; the group has no section of its own.",
            $ref: "#/$defs/id",
          },
          regions: {
            description:
              "What a part that holds no cards shows written in it: its count, or a ? asked. A part left out shows nothing; where the circles lay no cards its count is not told.",
            type: "object",
            propertyNames: { description: "A part, by its ID.", enum: [...regionIds] },
            additionalProperties: {
              description: "The count, or a ?.",
              oneOf: [
                { description: "The count.", type: "integer", minimum: 0, maximum: maxCount },
                { description: "Asked.", const: "?" },
              ],
            },
          },
          totals: {
            description:
              "The totals of some parts together, or of one, told in words of their own, as those in two of three circles, in all three or in exactly one: each written with its words under the circles and a given of the goal, no parts twice.",
            type: "array",
            items: {
              description: "A total of parts.",
              type: "object",
              properties: {
                label: label("Its words, as draw and sing or in exactly two.", maxCircleLabel),
                regions: {
                  description: "The parts it adds, each once, in any order.",
                  type: "array",
                  items: { description: "A part, by its ID.", enum: [...regionIds] },
                  minItems: 1,
                  maxItems: regionIds.length,
                  uniqueItems: true,
                },
                total: total("The count of those parts together", false),
              },
              required: ["label", "regions", "total"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxTotals,
          },
          fill: {
            description:
              "The parts and the circles' totals a tap fills with a number of the box: a part that holds no cards and no count, a circle whose total is not written.",
            type: "object",
            properties: {
              at: {
                description: "The slots, by their IDs: a part, or a circle for its total.",
                type: "array",
                items: {
                  description: "A slot.",
                  enum: [...circleIds, ...regionIds],
                },
                minItems: 1,
                maxItems: circleIds.length + regionIds.length,
                uniqueItems: true,
              },
              numbers: {
                description: "The numbers of the box, in the order it lays them.",
                type: "array",
                items: {
                  description: "A number.",
                  type: "integer",
                  minimum: 0,
                  maximum: maxCount,
                },
                minItems: 1,
                maxItems: maxBox,
                uniqueItems: true,
              },
            },
            required: ["at", "numbers"],
            unevaluatedProperties: false,
          },
          suppose: {
            description:
              "The ways a fork supposes the parts, each once: a count for each part it names, a part that holds no cards, no count and no slot. A way laid shows its counts in the parts and marks each circle, each total of parts, and the box, whose parts then do not add up to its total.",
            type: "array",
            items: way("A way."),
            minItems: 1,
            maxItems: maxWays,
            uniqueItems: true,
          },
          miss: {
            description:
              "A tap on a circle's name writes beside it how many are outside it, the box's total less the circle's; none where left out. Only where the box's total and every circle's are told, no circle's more than the box's.",
            type: "object",
            properties: {
              label: label("The words before the count, as cannot in cannot: 6.", maxMissLabel),
            },
            required: ["label"],
            unevaluatedProperties: false,
          },
        },
        required: ["sets"],
        dependentRequired: { miss: ["outside"] },
        unevaluatedProperties: false,
      },
      ...modeMembers,
      operations: {
        description:
          "What a tap does on a scene of heaps, of digits picked with no order or of places, and what a fork's option supposes there; only there.",
        type: "object",
        properties: modeOperations,
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      {
        description: "Groups of cards, circles, or both.",
        anyOf: [
          { description: "Groups of cards.", ...has("groups") },
          { description: "Circles, which may hold no group.", ...has("circles") },
        ],
      },
      ...modeNames.map(ofMode),
    ],
    not: {
      description: "No tile tried where a tap lays tiles.",
      properties: {
        place: { description: "A box to lay from." },
        options: {
          description: "Options, one of them a try.",
          // A try, said as no option without one, so the item is no place a schema closes.
          contains: { description: "A try.", not: { description: "No try.", not: has("try") } },
        },
      },
      required: ["place", "options"],
    },
    unevaluatedProperties: false,
    $defs: {
      id: {
        description:
          "The ID of a card, a group or an option, the ID of its part: each once in the scene.",
        type: "string",
        pattern: partId.source,
      },
      name: signIdSchema,
      sign: signSchema(),
      half: {
        description:
          "A half of a tile: its dots, 0 for a blank half, or hidden, as ? or under a cloud.",
        oneOf: [
          { description: "Its dots.", type: "integer", minimum: 0, maximum: maxDots },
          { description: "Hidden.", enum: [...hidden] },
        ],
      },
      card: {
        description:
          "A card: a creature drawn from its signs, the card of a task, its statement's text, a thing, its picture, or a domino tile, its two halves.",
        type: "object",
        properties: {
          id: { description: "The card's ID, its part's.", $ref: "#/$defs/id" },
          text: label("The statement of a task, drawn in place of a creature.", maxText),
          picture: {
            description:
              "A thing's picture, by its name in the set of pictures the kinds share, drawn small with no ID under it; a name the set lacks draws no picture.",
            $ref: "#/$defs/name",
          },
          tile: {
            description:
              "A domino tile: its halves, left then right, or top then bottom where it stands; a tile of two halves of ? in a chain or a ring is a gap.",
            type: "array",
            items: { description: "A half.", $ref: "#/$defs/half" },
            minItems: 2,
            maxItems: 2,
          },
          number: {
            description:
              "A number card of the circles, its whole number drawn on a small card; only in the group the circles lay.",
            type: "integer",
            minimum: 0,
            maximum: maxCount,
          },
          signs: {
            description:
              "The value the card gives each sign of the scene, every one, by its ID; left out in a scene of no signs.",
            type: "object",
            propertyNames: { description: "A sign's ID.", $ref: "#/$defs/name" },
            additionalProperties: { description: "The value's ID.", $ref: "#/$defs/name" },
          },
        },
        required: ["id"],
        allOf: apart(["text", "picture", "tile", "number"]),
      },
      group: {
        description: "A group of cards, with its heading and its holder where it has them.",
        type: "object",
        properties: {
          id: { description: "The group's ID, its part's.", $ref: "#/$defs/id" },
          label: label("The group's heading, as Bips or A."),
          holder: {
            description:
              "What the group's things stand in, drawn behind them; none where left out.",
            enum: [...holders],
          },
          layout: {
            description: `How a group of tiles lays them, every card a tile: apart in a row, as where left out; end to end in a chain, 2 to ${maxChain} tiles; or end to end round a ring, ${minRing} to ${maxChain} tiles, each tile's first half the one met first going round, the last tile's second half touching the first tile's first.`,
            enum: [...layouts],
          },
          upright: {
            description: "Whether a row of tiles stands them up; false where left out.",
            type: "boolean",
          },
          cards: {
            description: "The group's cards, in the order they are drawn.",
            type: "array",
            items: {
              description: "A card.",
              $ref: "#/$defs/card",
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxCards,
          },
        },
        required: ["id", "cards"],
        allOf: [
          {
            description: "Every card a tile, or none, and a layout only of tiles.",
            anyOf: [
              {
                description: "Tiles.",
                properties: {
                  cards: {
                    description: "Every card a tile.",
                    items: {
                      description: "A tile.",
                      not: { description: "No tile.", not: has("tile") },
                    },
                  },
                },
              },
              {
                description: "No tiles, and no layout.",
                properties: {
                  cards: {
                    description: "No card a tile.",
                    items: { description: "No tile.", not: has("tile") },
                  },
                },
                not: { description: "A layout.", anyOf: [has("layout"), has("upright")] },
              },
            ],
          },
          {
            description: "Tiles upright only in a row.",
            not: {
              properties: {
                upright: { description: "Upright.", const: true },
                layout: { description: "A chain or a ring.", enum: ["chain", "ring"] },
              },
              required: ["upright", "layout"],
            },
          },
          ...(["chain", "ring"] as const).map(
            (layout): Schema => ({
              description: `The tiles of a ${layout}.`,
              anyOf: [
                {
                  description: `No ${layout}.`,
                  not: {
                    properties: { layout: { description: `A ${layout}.`, const: layout } },
                    required: ["layout"],
                  },
                },
                {
                  description: `${layout === "ring" ? minRing : 2} to ${maxChain} tiles.`,
                  properties: {
                    cards: {
                      description: "The tiles.",
                      minItems: layout === "ring" ? minRing : 2,
                      maxItems: maxChain,
                    },
                  },
                },
              ],
            }),
          ),
        ],
      },
      condition: conditionSchema(),
      count: {
        description:
          "A count laid on the cards of every group: running numbers on each card that meets the condition of, every card where left out; or, by kinds, on the first card of each value of the sign among them, the others of that value faded.",
        type: "object",
        properties: {
          by: {
            description: "What is counted: things, or kinds of the sign.",
            enum: ["things", "kinds"],
          },
          sign: sign("The sign whose kinds are counted, by its ID; only by kinds."),
          of: condition("The condition a card meets to be counted."),
        },
        required: ["by"],
        oneOf: [
          {
            description: "By things, with no sign.",
            properties: { by: { description: "By things.", const: "things" } },
            not: has("sign"),
          },
          {
            description: "By kinds of the sign.",
            properties: {
              by: { description: "By kinds.", const: "kinds" },
              sign: { description: "The sign." },
            },
            required: ["sign"],
          },
        ],
      },
      move: {
        description:
          "A tap on a card or an option, by its ID; a tap that lays the count an option names; a tile of the box laid in a gap as it lies; the tile in a gap turned round; a tile an option tries in the gap; a number filled in a slot of the circles; a tap on a circle's name, which writes how many are outside it; or the circles' parts supposed. Or a move of a mode with a member of its own.",
        type: "object",
        properties: {
          choose: { description: "The card or the option, by its ID.", $ref: "#/$defs/id" },
          count: {
            description: "The count, as the option names it.",
            $ref: "#/$defs/count",
            unevaluatedProperties: false,
          },
          place: {
            description: "The gap and the tile of the box laid there, by their IDs.",
            type: "object",
            properties: {
              at: { description: "The gap.", $ref: "#/$defs/id" },
              card: { description: "The tile of the box.", $ref: "#/$defs/id" },
            },
            required: ["at", "card"],
            unevaluatedProperties: false,
          },
          turn: {
            description: "The gap whose tile is turned round, by its ID.",
            type: "object",
            properties: { at: { description: "The gap.", $ref: "#/$defs/id" } },
            required: ["at"],
            unevaluatedProperties: false,
          },
          try: {
            description: "The tile tried, by its card's ID.",
            type: "object",
            properties: { card: { description: "The tile.", $ref: "#/$defs/id" } },
            required: ["card"],
            unevaluatedProperties: false,
          },
          fill: {
            description:
              "A number of the box filled in a slot of the circles, in place of the one there; the same number again takes it back.",
            type: "object",
            properties: {
              at: { description: "The slot.", enum: [...circleIds, ...regionIds] },
              number: {
                description: "The number of the box.",
                type: "integer",
                minimum: 0,
                maximum: maxCount,
              },
            },
            required: ["at", "number"],
            unevaluatedProperties: false,
          },
          miss: {
            description:
              "The circle beside which how many are outside it is written; written already, it stays.",
            enum: [...circleIds],
          },
          suppose: way(
            "The parts of the circles supposed, by a way of the scene, in place of the way before; the same way again takes it back.",
          ),
        },
        oneOf: [
          { description: "A tap that chooses.", ...has("choose") },
          { description: "A tap that counts.", ...has("count") },
          { description: "A tap that lays a tile.", ...has("place") },
          { description: "A tap that turns a tile.", ...has("turn") },
          { description: "A tap that tries a tile.", ...has("try") },
          { description: "A tap that fills a slot.", ...has("fill") },
          { description: "A tap on a circle's name.", ...has("miss") },
          { description: "A fork's option that supposes.", ...has("suppose") },
          ...modeMoves,
        ],
      },
      state: {
        description:
          "What is chosen; the count laid where a tap has laid one; the tiles laid in gaps where any is; the tile tried where one is; the numbers filled in the circles where any is; the circles beside which how many are outside them is written, where any is; and the way their parts are supposed where one is. On digits picked with no order and on places, the list in place of what is chosen; and of every mode with a member of its own, its members.",
        type: "object",
        properties: {
          chosen: {
            description: "The cards and options chosen, by their IDs sorted by UTF-16 code units.",
            type: "array",
            items: { description: "A card or an option, by its ID.", $ref: "#/$defs/id" },
            uniqueItems: true,
          },
          counted: {
            description: "The count laid, as the option names it; left out where none is.",
            $ref: "#/$defs/count",
            unevaluatedProperties: false,
          },
          laid: {
            description:
              "The tile of the box laid in each gap that holds one, by the gap's ID; left out where none is.",
            type: "object",
            propertyNames: { description: "A gap's ID.", $ref: "#/$defs/id" },
            additionalProperties: {
              description: "The tile laid and whether it is turned round, its halves swapped.",
              type: "object",
              properties: {
                card: { description: "The tile of the box, by its ID.", $ref: "#/$defs/id" },
                turned: { description: "Whether it is turned round.", type: "boolean" },
              },
              required: ["card", "turned"],
              unevaluatedProperties: false,
            },
            minProperties: 1,
          },
          tried: {
            description: "The tile tried in the gap, by its card's ID; left out where none is.",
            $ref: "#/$defs/id",
          },
          filled: {
            description:
              "The number filled in each slot of the circles that holds one, by the slot's ID; left out where none is.",
            type: "object",
            propertyNames: {
              description: "A slot's ID.",
              enum: [...circleIds, ...regionIds],
            },
            additionalProperties: {
              description: "The number.",
              type: "integer",
              minimum: 0,
              maximum: maxCount,
            },
            minProperties: 1,
          },
          missed: {
            description:
              "The circles beside which how many are outside them is written, in their order; left out where none is.",
            type: "array",
            items: { description: "A circle.", enum: [...circleIds] },
            minItems: 1,
            maxItems: circleIds.length,
            uniqueItems: true,
          },
          supposed: way(
            "The way the parts of the circles are supposed, as the scene names it; left out where none is.",
          ),
          ...modeStateMembers,
        },
        oneOf: [
          { description: "Of groups, circles or heaps.", ...has("chosen") },
          { description: "Of digits picked with no order or of places.", ...has("kept") },
        ],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the IDs of the cards that meet the goal, sorted by UTF-16 code units, each once, none where no card meets it; for a goal of a count, its whole number; for a goal of the most, the fewest or a group, the option that names the answer; for a goal of tiles, the tiles it chooses, or the dots of a hidden half or a cloud; for a goal of parts of the circles, their count, or untold; for a goal of those outside some circles, their count; for a goal of a mode with a member of its own, a whole number.",
        oneOf: [
          {
            description: "The cards that meet the goal, or the option that names the answer.",
            type: "array",
            items: { description: "A card or an option, by its ID.", $ref: "#/$defs/id" },
            uniqueItems: true,
          },
          { description: "A count's whole number.", type: "integer", minimum: 0 },
          untoldKeySchema,
        ],
      },
    },
  };
}
