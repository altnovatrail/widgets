// The JSON Schema 2020-12 of the kind balance: its root a scene, and under $defs a move, a state
// and the form of a scene's key, with the parts they share. It follows the conventions of the
// module format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene
// that the kind refuses for a reason a schema cannot say — a thing the scene does not name, a thing
// twice on a pan, a pan's numbers past their sum, balances no weights fit, balls weighed unlike
// balls, things asked whose number the balances leave open, an answer the options lack, a chain the
// steps leave open, words of an option the scene lacks, places past its things — may still match it.
import { untoldKeySchema } from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { idPattern, lookForms, maxIdLength, maxWords } from "../line/things.js";
import {
  balancePictures,
  extremes,
  maxBalances,
  maxCount,
  maxItems,
  maxNumber,
  maxOptions,
  maxPlaces,
  maxThings,
  minPlaces,
  minThings,
  minThingsChosen,
  odds,
  orders,
  tilts,
  weighings,
  words,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.4";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/balance/${at}/balance.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const wordsOf = (example: string): Schema => ({
  description: `The words, as "${example}", 1 to ${maxWords} characters, not only spaces.`,
  type: "string",
  minLength: 1,
  maxLength: maxWords,
  pattern: "\\S",
});

const option = (description: string): Schema => ({ description, $ref: "#/$defs/option" });

const number = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxBalances,
});

// A scene whose goal is a count or a number, which moves reach, as a condition on the root.
const measuredGoal = (description: string): Schema => ({
  properties: {
    goal: {
      description,
      anyOf: [
        { description: "A count.", $ref: "#/$defs/count-goal" },
        { description: "A number.", $ref: "#/$defs/weight-goal" },
      ],
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
});

const pan = (description: string): Schema => ({
  description,
  type: "array",
  items: { description: "A thing on the pan.", $ref: "#/$defs/item", unevaluatedProperties: false },
  minItems: 1,
  maxItems: maxItems,
});

// An item of a pan that is a thing, never a number.
const thingAlone: Schema = {
  description: "A thing.",
  $ref: "#/$defs/item",
  unevaluatedProperties: false,
};

// A pan of a balance: things, and in a scene of moves numbers too.
const scalePan = (description: string): Schema => ({
  description,
  type: "array",
  items: {
    description: "A thing on the pan, or a number.",
    oneOf: [
      { description: "A thing.", $ref: "#/$defs/item" },
      { description: "A number.", $ref: "#/$defs/number" },
    ],
    unevaluatedProperties: false,
  },
  minItems: 1,
  maxItems: maxItems,
});

export function balanceSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind balance",
    description:
      "Things, each by an ID of its own; balances, each with things on its two pans and which pan is lower or that it is level; the options a tap chooses the answer among, with their words, the row of the chain a tap fills and a supposition, or the moves a learner makes on the balances; and at most one goal: which thing is the heaviest or the lightest, the row of the chain heaviest first, which ball of like balls is heavier or lighter than the rest, how many of one thing weigh as much as some things, or which number some things stand for, where the pans of a scene of moves, and the things a number asks, may hold numbers, each a weight of its own. Under $defs, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      things: {
        description:
          "The things the balances weigh, each by an ID of its own, with how it looks; a thing weighs the same wherever it lies.",
        type: "object",
        propertyNames: {
          description: "A thing's ID, never same or untold, the options' words.",
          $ref: "#/$defs/thing-id",
          not: { description: "The options' words.", enum: [...words] },
        },
        additionalProperties: {
          description: "How the thing looks.",
          $ref: "#/$defs/thing",
          unevaluatedProperties: false,
        },
        minProperties: minThings,
        maxProperties: maxThings,
      },
      balances: {
        description: "The balances, in the order they are drawn and a task's solution counts them.",
        type: "array",
        items: { description: "A balance.", $ref: "#/$defs/balance", unevaluatedProperties: false },
        minItems: 1,
        maxItems: maxBalances,
      },
      options: {
        description:
          'The options a tap chooses the answer among, in the order they are shown, each once: a thing by its ID, "same" for "They weigh the same" and "untold" for "It cannot be told"; each the part "option-<id>".',
        type: "array",
        items: option("An option."),
        minItems: 2,
        maxItems: maxOptions,
        uniqueItems: true,
      },
      moves: {
        description:
          "The moves a learner may make on the balances, each once, in place of options: off, one of a thing off both pans, or the numbers of one pan off both; swap, one of a thing put by what weighs as much as it on another level balance, where it lies alone, once; share, every count and number on both pans shared by a whole number. Each keeps a level balance level.",
        type: "array",
        items: { description: "A move by its name.", enum: [...weighings] },
        minItems: 1,
        maxItems: weighings.length,
        uniqueItems: true,
      },
      words: {
        description:
          "The words of the options that are no thing, in the lesson's language, which the panel draws as the option: one for each such option the scene lays, and none for an option it does not.",
        type: "object",
        properties: {
          same: wordsOf("They weigh the same"),
          untold: wordsOf("It cannot be told"),
        },
        minProperties: 1,
        unevaluatedProperties: false,
      },
      order: {
        description: `The row of the chain under the options, its places counted from 1 with a ">" between, each filled by a tap on a place, then on a thing's option: ${minPlaces} to ${maxPlaces} places, at most one for each thing, and one for each thing where the goal asks the chain.`,
        type: "object",
        properties: {
          places: {
            description: "How many places the row has.",
            type: "integer",
            minimum: minPlaces,
            maximum: maxPlaces,
          },
        },
        required: ["places"],
        unevaluatedProperties: false,
      },
      suppose: {
        description:
          "Whether a tap on a thing's option supposes it the heaviest, or the lightest, by the goal, as a fork plays it, where each balance whose step puts another thing over it, or under it, breaks the supposition. It changes the state alone; false where left out.",
        type: "boolean",
      },
      goal: {
        description:
          "What the balances are asked: which thing is the heaviest or the lightest, the row of the chain, which ball of like balls is heavier or lighter than the rest, how many of one thing weigh as much as some things, or which number some things stand for.",
        $ref: "#/$defs/goal",
        unevaluatedProperties: false,
      },
    },
    required: ["things", "balances"],
    dependentRequired: { words: ["options"], order: ["options"], suppose: ["options"] },
    allOf: [
      {
        description: "A goal of the chain needs the row.",
        anyOf: [
          {
            description: "No goal of the chain.",
            not: {
              properties: {
                goal: {
                  description: "A goal of the chain.",
                  $ref: "#/$defs/order-goal",
                  unevaluatedProperties: false,
                },
              },
              required: ["goal"],
            },
          },
          {
            description: "The row.",
            properties: { order: { description: "The row of the chain." } },
            required: ["order"],
          },
        ],
      },
      {
        description: "A supposition needs the goal of the heaviest or the lightest.",
        anyOf: [
          {
            description: "No supposition.",
            not: {
              properties: { suppose: { description: "A supposition.", const: true } },
              required: ["suppose"],
            },
          },
          {
            description: "The goal of the heaviest or the lightest.",
            properties: {
              goal: {
                description: "The goal.",
                $ref: "#/$defs/which-goal",
                unevaluatedProperties: false,
              },
            },
            required: ["goal"],
          },
        ],
      },
      {
        description:
          "Options or moves, not both: a tap chooses the answer, or the learner changes the balances.",
        not: {
          properties: {
            options: { description: "The options." },
            moves: { description: "The moves." },
          },
          required: ["options", "moves"],
        },
      },
      {
        description: "A goal of a count or a number needs moves.",
        anyOf: [
          {
            description: "No goal of a count or a number.",
            not: measuredGoal("A goal of a count or a number."),
          },
          {
            description: "Moves.",
            properties: { moves: { description: "The moves that reach the count or the number." } },
            required: ["moves"],
          },
        ],
      },
      {
        description: "Options need two things at least to choose among.",
        anyOf: [
          {
            description: "No options.",
            not: {
              properties: { options: { description: "The options." } },
              required: ["options"],
            },
          },
          {
            description: "Two things at least.",
            properties: {
              things: { description: "The things.", minProperties: minThingsChosen },
            },
          },
        ],
      },
      {
        description: "Numbers on the pans need moves.",
        anyOf: [
          {
            description: "Moves.",
            properties: { moves: { description: "The moves on the balances." } },
            required: ["moves"],
          },
          {
            description: "Balances of things alone.",
            properties: {
              balances: {
                description: "The balances.",
                items: {
                  description: "A balance of things alone.",
                  properties: {
                    left: { description: "Things alone.", items: thingAlone },
                    right: { description: "Things alone.", items: thingAlone },
                    tilt: { description: "How it hangs." },
                  },
                  unevaluatedProperties: false,
                },
              },
            },
          },
        ],
      },
      {
        description: "Any other goal needs options.",
        anyOf: [
          {
            description: "No goal.",
            not: { properties: { goal: { description: "A goal." } }, required: ["goal"] },
          },
          {
            description: "A goal of a count or a number.",
            ...measuredGoal("A goal of a count or a number."),
          },
          {
            description: "Options.",
            properties: { options: { description: "The options a tap chooses the answer among." } },
            required: ["options"],
          },
        ],
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      "thing-id": {
        description: `The ID of a thing: kebab-case, at most ${maxIdLength} characters.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      thing: {
        description: "How a thing looks: a bead, a shape, a card with a number or a picture.",
        oneOf: lookForms(balancePictures),
      },
      item: {
        description: "A thing on a pan, so many of it.",
        type: "object",
        properties: {
          thing: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
          count: {
            description: "How many of it lie on the pan; one where left out.",
            type: "integer",
            minimum: 1,
            maximum: maxCount,
          },
        },
        required: ["thing"],
      },
      number: {
        description: `A number on a pan, a weight of its own, as many on a pan as the scene lays: a pan's numbers weigh as their sum, at most ${maxNumber}. Only a scene of moves lays them.`,
        type: "object",
        properties: {
          number: {
            description: "The number.",
            type: "integer",
            minimum: 1,
            maximum: maxNumber,
          },
        },
        required: ["number"],
      },
      balance: {
        description:
          "A balance: the things on each pan, each thing once on a pan, and its numbers, and how it hangs.",
        type: "object",
        properties: {
          left: scalePan("The things and numbers on the left pan."),
          right: scalePan("The things and numbers on the right pan."),
          tilt: {
            description: "The pan that is lower, its things heavier together, or level.",
            enum: [...tilts],
          },
        },
        required: ["left", "right", "tilt"],
      },
      option: {
        description: 'An option: a thing by its ID, "same" or "untold".',
        anyOf: [
          { description: "A thing, by its ID.", $ref: "#/$defs/thing-id" },
          { description: "The options' words.", enum: [...words] },
        ],
      },
      "which-goal": {
        description:
          'Which thing is the heaviest, heavier than every other, or the lightest. Its answer is read off the scene with no search, a thing\'s option or "untold" where two sets of weights that fit every balance answer apart, and a state meets the goal where that option is chosen.',
        type: "object",
        properties: {
          which: { description: "The heaviest or the lightest.", enum: [...extremes] },
        },
        required: ["which"],
      },
      "order-goal": {
        description:
          "The row of the chain, each thing of the scene on a place of it in the order the balances' steps and their chains tell, heaviest first. A state meets it where the row holds that chain; the key is the fewest moves to it.",
        type: "object",
        properties: {
          order: { description: "The order asked: heaviest first.", enum: [...orders] },
        },
        required: ["order"],
      },
      "odd-goal": {
        description:
          'Which ball, of like balls each once on a balance and as many on each pan, is the one heavier, or lighter, than the rest, which weigh the same. Its answer is read off the scene with no search, the ball\'s option or "untold" where the balances leave two, and a state meets the goal where that option is chosen.',
        type: "object",
        properties: {
          odd: { description: "Heavier or lighter than the rest.", enum: [...odds] },
        },
        required: ["odd"],
      },
      "count-goal": {
        description:
          'How many of one thing weigh as much as some things, which stand on a pan of their own against a "?". A state meets it where a level balance holds those things on one pan and only the thing counted on the other, or the pan of the "?" holds only the thing counted; the key is how many, the same on every such state.',
        type: "object",
        properties: {
          count: { description: "The thing counted, by its ID.", $ref: "#/$defs/thing-id" },
          as: pan(
            'The things asked, on the pan against the "?", one of them at least another than the thing counted.',
          ),
        },
        required: ["count", "as"],
      },
      "weight-goal": {
        description:
          'Which number some things stand for together, with the numbers beside them, as a row of shapes and numbers asks it of a shape or of "a star + 5", the things on a pan of their own against a "?". A state meets it where a level balance holds that pan on one side and only a number on the other, or the pan of the "?" holds only a number; the key is that number, the same on every such state.',
        type: "object",
        properties: {
          weight: {
            ...scalePan(
              'The things asked and the numbers beside them, on the pan against the "?".',
            ),
            contains: thingAlone,
          },
        },
        required: ["weight"],
      },
      goal: {
        description: "A goal, one of five.",
        oneOf: [
          { description: "The heaviest or the lightest thing.", $ref: "#/$defs/which-goal" },
          { description: "The chain, heaviest first.", $ref: "#/$defs/order-goal" },
          { description: "The ball apart.", $ref: "#/$defs/odd-goal" },
          { description: "A count.", $ref: "#/$defs/count-goal" },
          { description: "A number.", $ref: "#/$defs/weight-goal" },
        ],
      },
      held: {
        description: "A thing on a pan of a state, so many of it, its count always given.",
        type: "object",
        properties: {
          thing: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
          count: {
            description: "How many of it lie on the pan.",
            type: "integer",
            minimum: 1,
            maximum: maxCount,
          },
        },
        required: ["thing", "count"],
      },
      "held-pan": {
        description:
          "A pan of a state, its things in the order of the scene's, then its numbers as one, their sum.",
        type: "array",
        items: {
          description: "A thing on the pan, or the pan's numbers.",
          oneOf: [
            { description: "A thing.", $ref: "#/$defs/held" },
            { description: "The numbers' sum.", $ref: "#/$defs/number" },
          ],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxItems + 1,
      },
      move: {
        description:
          "A tap on an option, by its ID: the option chosen tapped again is let go; or a move on the balances.",
        oneOf: [
          {
            description: "A tap on an option.",
            type: "object",
            properties: { choose: option("The option.") },
            required: ["choose"],
          },
          {
            description:
              "A thing put on a place of the row of the chain, in place of the one there.",
            type: "object",
            properties: {
              order: {
                description: "The place and the thing.",
                type: "object",
                properties: {
                  at: {
                    description: "The place, counted from 1.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxPlaces,
                  },
                  thing: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
                },
                required: ["at", "thing"],
                unevaluatedProperties: false,
              },
            },
            required: ["order"],
          },
          {
            description: "A thing supposed the heaviest, or the lightest, by the goal.",
            type: "object",
            properties: {
              suppose: {
                description: "The thing.",
                type: "object",
                properties: {
                  thing: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
                },
                required: ["thing"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description:
              "One of a thing off both pans of a balance, or a number off both: the whole of one pan's numbers, and as much of the other's.",
            type: "object",
            properties: {
              off: {
                description: "The thing, by its ID, or the number.",
                anyOf: [
                  { description: "A thing.", $ref: "#/$defs/thing-id" },
                  { description: "A number.", type: "integer", minimum: 1, maximum: maxNumber },
                ],
              },
              balance: number("The balance, counted from 1."),
            },
            required: ["off", "balance"],
          },
          {
            description:
              'One of a thing on a balance, or on the pan of the "?", put by the other pan of balance by, where it lies alone, once, and the pans are level.',
            type: "object",
            properties: {
              swap: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
              balance: {
                description: 'The balance it lies on, counted from 1, or the "?".',
                anyOf: [number("A balance."), { description: 'The "?".', const: "?" }],
              },
              by: number("The balance that weighs the thing, counted from 1."),
            },
            required: ["swap", "balance", "by"],
          },
          {
            description:
              "Every count and number on both pans of a balance shared by a whole number.",
            type: "object",
            properties: {
              share: {
                description: "The whole number every count and number is shared by.",
                type: "integer",
                minimum: 2,
                maximum: maxCount,
              },
              balance: number("The balance, counted from 1."),
            },
            required: ["share", "balance"],
          },
        ],
      },
      state: {
        description: "The option chosen, or the balances as the learner's moves leave them.",
        oneOf: [
          {
            description:
              "The option chosen, and where the scene lays them, the row of the chain and the thing supposed.",
            type: "object",
            properties: {
              chosen: {
                description: "The option chosen, or null for none.",
                anyOf: [option("The option."), { description: "None.", type: "null" }],
              },
              order: {
                description:
                  'What the row holds, by place, "1" first: a thing by its ID; a place left out is empty.',
                type: "object",
                propertyNames: {
                  description: "A place, counted from 1.",
                  pattern: `^[1-${maxPlaces}]$`,
                },
                additionalProperties: {
                  description: "The thing on the place, by its ID.",
                  $ref: "#/$defs/thing-id",
                },
                maxProperties: maxPlaces,
              },
              supposed: {
                description: "The thing supposed, by its ID, or null for none.",
                anyOf: [
                  { description: "The thing.", $ref: "#/$defs/thing-id" },
                  { description: "None.", type: "null" },
                ],
              },
            },
            required: ["chosen"],
          },
          {
            description:
              "The balances, in the scene's order, each with its tilt the scene's, and the pan of the \"?\" where the goal asks a count or a number.",
            type: "object",
            properties: {
              balances: {
                description: "The balances' pans.",
                type: "array",
                items: {
                  description: "A balance's two pans.",
                  type: "object",
                  properties: {
                    left: { description: "The left pan.", $ref: "#/$defs/held-pan" },
                    right: { description: "The right pan.", $ref: "#/$defs/held-pan" },
                  },
                  required: ["left", "right"],
                  unevaluatedProperties: false,
                },
                minItems: 1,
                maxItems: maxBalances,
              },
              asked: { description: 'The pan of the "?".', $ref: "#/$defs/held-pan" },
            },
            required: ["balances"],
          },
        ],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the part of the option of the thing the balances make the heaviest or the lightest, or of the ball apart; untold, where two sets of weights that fit every balance, or two balls, answer apart; the fewest moves to the row of the chain; how many of a thing weigh as much as the things asked, or the number they stand for, the one measure of a goal of a count or a number; or unreachable, where no moves reach it.",
        oneOf: [
          // The search core's whole number, the fewest moves to the chain, and its unreachable.
          ...(searchKeySchema as { readonly oneOf: readonly Json[] }).oneOf,
          {
            description:
              "How many of the thing counted, or the number, the one measure of the key.",
            type: "array",
            items: {
              description: "How many, or the number.",
              type: "integer",
              minimum: 0,
              maximum: Number.MAX_SAFE_INTEGER,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "The part of the thing's option, the one ID of the key.",
            type: "array",
            items: {
              description: 'An option\'s part, "option-<id>".',
              type: "string",
              pattern: `^option-${idPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          untoldKeySchema,
        ],
      },
    },
  };
}
