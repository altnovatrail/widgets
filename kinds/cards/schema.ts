// The JSON Schema 2020-12 of the kind cards: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind's reading refuses for a reason a schema cannot say — an ID given twice, a sign or a value the
// scene does not name, a card that leaves a sign out — may still match it.
import type { Json } from "../../cores/kind.js";
import {
  countForms,
  holders,
  maxCards,
  maxColumns,
  maxEach,
  maxGroups,
  maxJoined,
  maxLabel,
  maxNumber,
  maxOptions,
  maxSigns,
  maxText,
  maxValues,
  nameId,
  partId,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.1";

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

const groupIds = (description: string): Schema => ({
  description,
  type: "array",
  items: { description: "A group, by its ID.", $ref: "#/$defs/id" },
  minItems: 1,
  maxItems: maxGroups,
  uniqueItems: true,
});

const sign = (description: string): Schema => ({ description, $ref: "#/$defs/name" });

/** A sign and one of its values, as a literal of a condition and a column of the table give them. */
const literal = (what: string): Schema[] => [
  {
    description: `${what} where a card gives the sign this value.`,
    properties: {
      sign: sign("The sign, by its ID."),
      is: { description: "The value, by its ID.", $ref: "#/$defs/name" },
    },
    required: ["sign", "is"],
  },
  {
    description: `${what} where a card gives the sign any value but this one.`,
    properties: {
      sign: sign("The sign, by its ID."),
      not: { description: "The value, by its ID.", $ref: "#/$defs/name" },
    },
    required: ["sign", "not"],
  },
];

const joined = (join: "all" | "any", description: string): Schema => ({
  description,
  properties: {
    [join]: {
      description: "The conditions joined.",
      type: "array",
      items: {
        description: "A condition.",
        $ref: "#/$defs/condition",
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxJoined,
    },
  },
  required: [join],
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

export function cardsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind cards",
    description:
      "Cards in groups, each giving a value to every sign the scene names; options to choose among; how a tap chooses; a table of signs, its rows the cards and its columns conditions of signs; and at most one goal, whose answer is the cards that meet it or a count of them. Under $defs, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      signs: {
        description:
          "The signs the cards give values to, each with its values: a colour, a pattern, eyes, a hat, or any other the scene names.",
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
          },
          required: ["id", "label"],
          dependentRequired: { sign: ["values"], values: ["sign"] },
          allOf: apart(["number", "groups", "values", "count"]),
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
          among: groupIds(
            "The groups whose cards the goal ranges over; where left out, every group but the one it learns from.",
          ),
        },
        oneOf: (["signs", "like", "differs", ...countForms] as const).map((form) => ({
          description: `A goal of the form ${form}.`,
          properties: { [form]: { description: `The goal's ${form}.` } },
          required: [form],
        })),
        dependentRequired: {
          each: ["parts"],
          parts: ["each"],
          number: ["group-holds"],
          "group-holds": ["number"],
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
          ] as const
        ).map((form) => ({
          description: `No condition of beside the goal's ${form}: only a goal of kinds, of the most or of the fewest names one.`,
          not: has("of", form),
        })),
        unevaluatedProperties: false,
      },
    },
    required: ["signs", "groups"],
    unevaluatedProperties: false,
    $defs: {
      id: {
        description:
          "The ID of a card, a group or an option, the ID of its part: each once in the scene.",
        type: "string",
        pattern: partId.source,
      },
      name: {
        description: "The ID of a sign, a value or a column, in kebab-case.",
        type: "string",
        pattern: nameId.source,
      },
      sign: {
        description: "A sign, its label and its values.",
        type: "object",
        properties: {
          id: { description: "The sign's ID, each once in the scene.", $ref: "#/$defs/name" },
          label: label("The sign's name, as colour."),
          values: {
            description: "The values a card may give the sign.",
            type: "array",
            items: {
              description: "A value.",
              type: "object",
              properties: {
                id: { description: "The value's ID, each once in its sign.", $ref: "#/$defs/name" },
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
      },
      card: {
        description:
          "A card: a creature drawn from its signs, the card of a task, its statement's text, or a thing, its picture.",
        type: "object",
        properties: {
          id: { description: "The card's ID, its part's.", $ref: "#/$defs/id" },
          text: label("The statement of a task, drawn in place of a creature.", maxText),
          picture: {
            description:
              "A thing's picture, by its name in the set of pictures the kinds share, drawn small with no ID under it; a name the set lacks draws no picture.",
            $ref: "#/$defs/name",
          },
          signs: {
            description: "The value the card gives each sign of the scene, every one, by its ID.",
            type: "object",
            propertyNames: { description: "A sign's ID.", $ref: "#/$defs/name" },
            additionalProperties: { description: "The value's ID.", $ref: "#/$defs/name" },
          },
        },
        required: ["id", "signs"],
        not: has("text", "picture"),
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
      },
      condition: {
        description:
          "A condition of signs: a sign has a value, or any other; or conditions joined, all of them or any.",
        type: "object",
        oneOf: [
          ...literal("A literal that holds"),
          joined("all", "Every condition holds."),
          joined("any", "At least one condition holds."),
        ],
      },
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
          "A tap on a card or an option, by its ID; or a tap that lays the count an option names.",
        type: "object",
        properties: {
          choose: { description: "The card or the option, by its ID.", $ref: "#/$defs/id" },
          count: {
            description: "The count, as the option names it.",
            $ref: "#/$defs/count",
            unevaluatedProperties: false,
          },
        },
        oneOf: [
          { description: "A tap that chooses.", ...has("choose") },
          { description: "A tap that counts.", ...has("count") },
        ],
      },
      state: {
        description: "What is chosen, and the count laid where a tap has laid one.",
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
        },
        required: ["chosen"],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the IDs of the cards that meet the goal, sorted by UTF-16 code units, each once, none where no card meets it; for a goal of a count, its whole number; for a goal of the most, the fewest or a group, the option that names the answer.",
        oneOf: [
          {
            description: "The cards that meet the goal, or the option that names the answer.",
            type: "array",
            items: { description: "A card or an option, by its ID.", $ref: "#/$defs/id" },
            uniqueItems: true,
          },
          { description: "A count's whole number.", type: "integer", minimum: 0 },
        ],
      },
    },
  };
}
