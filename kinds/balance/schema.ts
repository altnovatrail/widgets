// The JSON Schema 2020-12 of the kind balance: its root a scene, and under $defs a move, a state
// and the form of a scene's key, with the parts they share. It follows the conventions of the
// module format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene
// that the kind refuses for a reason a schema cannot say — a thing the scene does not name, a thing
// twice on a pan, balances no weights fit, an answer the options lack — may still match it.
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
  tilts,
  words,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.0";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/balance/${at}/balance.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const option = (description: string): Schema => ({ description, $ref: "#/$defs/option" });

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
      "Things, each by an ID of its own; balances, each with things on its two pans and which pan is lower or that it is level; the options a tap chooses the answer among; and at most one goal, which thing is the heaviest or the lightest. Under $defs, a move and a state of the kind, and the form of a scene's key.",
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
      goal: {
        description:
          'What the balances are asked: which thing is the heaviest, heavier than every other, or the lightest. Its answer is read off the scene with no search, a thing\'s option or "untold" where two sets of weights that fit every balance answer apart, and a state meets the goal where that option is chosen.',
        type: "object",
        properties: {
          which: { description: "The heaviest or the lightest.", enum: [...extremes] },
        },
        required: ["which"],
        unevaluatedProperties: false,
      },
    },
    required: ["things", "balances"],
    dependentRequired: { goal: ["options"] },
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
      move: {
        description: "A tap on an option, by its ID: the option chosen tapped again is let go.",
        type: "object",
        properties: { choose: option("The option.") },
        required: ["choose"],
      },
      state: {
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
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the part of the option of the thing the balances make the heaviest or the lightest, or untold, where two sets of weights that fit every balance answer apart.",
        oneOf: [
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
