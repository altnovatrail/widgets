// The JSON Schema 2020-12 of the kind balance: its root a scene, and under $defs a move, a state
// and the form of a scene's key, with the parts they share. It follows the conventions of the
// module format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene
// that the kind refuses for a reason a schema cannot say — a thing the scene does not name, a thing
// twice on a pan, balances no weights fit, balls weighed unlike balls, an answer the options lack —
// may still match it.
import { untoldKeySchema } from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import { idPattern, lookForms, maxIdLength } from "../line/things.js";
import {
  balancePictures,
  extremes,
  maxBalances,
  maxCount,
  maxItems,
  maxOptions,
  maxThings,
  minThings,
  odds,
  tilts,
  weighings,
  words,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.1";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/balance/${at}/balance.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const option = (description: string): Schema => ({ description, $ref: "#/$defs/option" });

const number = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxBalances,
});

// A scene whose goal is a count, as a condition on the root.
const countGoal = (description: string): Schema => ({
  properties: {
    goal: { description, $ref: "#/$defs/count-goal", unevaluatedProperties: false },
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

export function balanceSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind balance",
    description:
      "Things, each by an ID of its own; balances, each with things on its two pans and which pan is lower or that it is level; the options a tap chooses the answer among, or the moves a learner makes on the balances; and at most one goal: which thing is the heaviest or the lightest, which ball of like balls is heavier or lighter than the rest, or how many of one thing weigh as much as some things. Under $defs, a move and a state of the kind, and the form of a scene's key.",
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
          "The moves a learner may make on the balances, each once, in place of options: off, one of a thing off both pans; swap, one of a thing put by what weighs as much as it on another level balance, where it lies alone, once; share, every count on both pans shared by a whole number. Each keeps a level balance level.",
        type: "array",
        items: { description: "A move by its name.", enum: [...weighings] },
        minItems: 1,
        maxItems: weighings.length,
        uniqueItems: true,
      },
      goal: {
        description:
          "What the balances are asked: which thing is the heaviest or the lightest, which ball of like balls is heavier or lighter than the rest, or how many of one thing weigh as much as some things.",
        $ref: "#/$defs/goal",
        unevaluatedProperties: false,
      },
    },
    required: ["things", "balances"],
    allOf: [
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
        description: "A goal of a count needs moves.",
        anyOf: [
          { description: "No goal of a count.", not: countGoal("A goal of a count.") },
          {
            description: "Moves.",
            properties: { moves: { description: "The moves that reach the count." } },
            required: ["moves"],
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
          { description: "A goal of a count.", ...countGoal("A goal of a count.") },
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
      balance: {
        description:
          "A balance: the things on each pan, each thing once on a pan, and how it hangs.",
        type: "object",
        properties: {
          left: pan("The things on the left pan."),
          right: pan("The things on the right pan."),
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
      goal: {
        description: "A goal, one of three.",
        oneOf: [
          { description: "The heaviest or the lightest thing.", $ref: "#/$defs/which-goal" },
          { description: "The ball apart.", $ref: "#/$defs/odd-goal" },
          { description: "A count.", $ref: "#/$defs/count-goal" },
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
        description: "A pan of a state, its things in the order of the scene's.",
        type: "array",
        items: {
          description: "A thing on the pan.",
          $ref: "#/$defs/held",
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxItems,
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
            description: "One of a thing off both pans of a balance.",
            type: "object",
            properties: {
              off: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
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
            description: "Every count on both pans of a balance shared by a whole number.",
            type: "object",
            properties: {
              share: {
                description: "The whole number every count is shared by.",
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
            description: "The option chosen.",
            type: "object",
            properties: {
              chosen: {
                description: "The option chosen, or null for none.",
                anyOf: [option("The option."), { description: "None.", type: "null" }],
              },
            },
            required: ["chosen"],
          },
          {
            description:
              "The balances, in the scene's order, each with its tilt the scene's, and the pan of the \"?\" where the goal asks a count.",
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
          "The key of a scene, the form of the kind solver's proof: the part of the option of the thing the balances make the heaviest or the lightest, or of the ball apart; untold, where two sets of weights that fit every balance, or two balls, answer apart; how many of a thing weigh as much as the things asked, the one measure of a goal of a count; or unreachable, where no moves reach it.",
        oneOf: [
          {
            description: "How many of the thing counted, the one measure of the key.",
            type: "array",
            items: {
              description: "How many.",
              type: "integer",
              minimum: 0,
              maximum: Number.MAX_SAFE_INTEGER,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "No state of the scene's state graph meets the goal.",
            const: "unreachable",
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
