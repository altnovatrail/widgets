// The JSON Schema 2020-12 of the kind boxes: its root a scene, and under $defs a colour, what a
// goal wants, a move, a state and the form of a scene's key. It follows the conventions of the
// module format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene
// that the kind refuses for a reason a schema cannot say — a colour two balls of the bag have,
// more balls in all than the bag holds, a colour of a goal the bag lacks, two parts of a goal of
// one colour, two options of one ID — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { maxIdLength } from "../line/things.js";
import {
  colors,
  looks,
  maxBalls,
  maxColors,
  maxCount,
  maxLabel,
  maxOptions,
  maxParts,
  minOptions,
  minParts,
  moveNames,
  optionPattern,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.2";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/boxes/${at}/boxes.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const optionId = (description: string): Schema => ({
  description,
  type: "string",
  pattern: optionPattern.source,
  maxLength: maxIdLength,
});

/** A member a scene's moves contain. */
const plays = (name: string): Schema => ({
  description: `A scene that plays ${name}.`,
  properties: {
    moves: {
      description: `With ${name}.`,
      contains: { description: `${name}.`, const: name },
    },
  },
  required: ["moves"],
});

/** The kind's scene schema, assembled from its parts. */
export function boxesSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind boxes",
    description:
      'A bag of balls by colours — a jar, a box or a basket — and under it the table, a box for each colour, where a ball taken out of the bag goes; the button that draws a ball without looking; the options a tap chooses among; what a tap plays, a ball of a colour taken out, a ball drawn, which the bag gives against the goal, or an option chosen; and at most one goal, what the child wants from the bag, the most balls the table can hold without it or the fewest drawn that make it sure. The bag is the part "bag"; a colour\'s row in it "in-red", and its balls from the left "in-red.1", …; a colour\'s box "box-red", and its slots "box-red.1", …; the button "draw"; an option "option-7". Under $defs, a colour, what a goal wants, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      bag: {
        description: "The bag: how it looks and its balls.",
        type: "object",
        properties: {
          look: {
            description: "How the bag is drawn; it changes no rule.",
            enum: [...looks],
          },
          balls: {
            description: `The bag's balls by colour, 1 to ${maxColors} colours, each once, in the order the rows of the bag and the boxes of the table stand; at most ${maxBalls} balls in all.`,
            type: "array",
            items: {
              description: "The balls of one colour.",
              type: "object",
              properties: {
                color: ref("Their colour.", "color"),
                count: {
                  description: `How many, 1 to ${maxCount}.`,
                  type: "integer",
                  minimum: 1,
                  maximum: maxCount,
                },
              },
              required: ["color", "count"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxColors,
          },
        },
        required: ["look", "balls"],
        unevaluatedProperties: false,
      },
      draw: {
        description:
          "The button that draws a ball without looking, under the table, where the scene plays draw.",
        type: "object",
        properties: {
          label: {
            description: "The words on the button, in the lesson's language.",
            type: "string",
            minLength: 1,
            maxLength: maxLabel,
          },
        },
        required: ["label"],
        unevaluatedProperties: false,
      },
      options: {
        description:
          "The options a tap chooses among, pills under the table, in the order the solver tries them.",
        type: "array",
        items: {
          description: "An option.",
          type: "object",
          properties: {
            id: optionId(
              `The option's ID, its part "option-<id>": kebab-case, at most ${maxIdLength} characters.`,
            ),
            label: {
              description: "The words on the pill, in the lesson's language.",
              type: "string",
              minLength: 1,
              maxLength: maxLabel,
            },
          },
          required: ["id", "label"],
          unevaluatedProperties: false,
        },
        minItems: minOptions,
        maxItems: maxOptions,
      },
      moves: {
        description:
          "What a tap plays: out, a tap on a row of the bag takes a ball of its colour out, chosen by the child; draw, a tap on the button takes a ball without looking, the colour that keeps what the goal wants farthest away, the first in the bag's order where several are as far; choose, a tap on an option; none where left out, a scene only to look at and mark with the pen.",
        type: "array",
        items: { description: "A move.", enum: [...moveNames] },
        minItems: 1,
        maxItems: moveNames.length,
        uniqueItems: true,
      },
      goal: {
        description:
          "The goal, one: unlucky, the most balls the table can hold without what is wanted, met where it lacks it, only where the scene plays out; or sure, the fewest balls drawn that hold it whatever the bag gives, or unreachable where the bag can keep it away to the last ball, met where the table holds it.",
        type: "object",
        properties: {
          unlucky: { ...ref("What the child wants.", "want"), unevaluatedProperties: false },
          sure: { ...ref("What the child wants.", "want"), unevaluatedProperties: false },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["bag"],
    allOf: [
      {
        description: "choose only where the scene lays options.",
        if: plays("choose"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Options.",
          properties: { options: { description: "The options." } },
          required: ["options"],
        },
      },
      {
        description:
          "draw only beside the button's words and a goal, which the bag answers against.",
        if: plays("draw"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The button and a goal.",
          properties: {
            draw: { description: "The button." },
            goal: { description: "The goal." },
          },
          required: ["draw", "goal"],
        },
      },
      {
        description: "The button's words only where the scene plays draw.",
        if: {
          description: "A scene with the button.",
          properties: { draw: { description: "The button." } },
          required: ["draw"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: plays("draw"),
      },
      {
        description: "unlucky only where the scene plays out.",
        if: {
          description: "A scene with the goal unlucky.",
          properties: {
            goal: {
              description: "The goal.",
              properties: { unlucky: { description: "unlucky." } },
              required: ["unlucky"],
              unevaluatedProperties: false,
            },
          },
          required: ["goal"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: plays("out"),
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      color: {
        description:
          "A ball's colour: the line's eight, and brown, black and gray, which the topic's balls add.",
        enum: [...colors],
      },
      want: {
        description: `What the child wants on the table: k balls of the colour of, or of any one colour where of is left out; one ball of each colour each names, every colour of the bag where it is true; or all its parts at once, each so many balls of a colour, as 2 red and 3 blue.`,
        oneOf: [
          {
            description: "k balls of one colour.",
            type: "object",
            properties: {
              k: {
                description: `How many balls of one colour, 1 to ${maxCount}.`,
                type: "integer",
                minimum: 1,
                maximum: maxCount,
              },
              of: ref("The colour, one of the bag's; any where left out.", "color"),
            },
            required: ["k"],
          },
          {
            description: "A ball of each colour.",
            type: "object",
            properties: {
              each: {
                description:
                  "true, every colour of the bag; or the colours named, each of the bag's.",
                anyOf: [
                  { description: "Every colour of the bag.", const: true },
                  {
                    description: `The colours, 1 to ${maxColors}, each once.`,
                    type: "array",
                    items: ref("A colour.", "color"),
                    minItems: 1,
                    maxItems: maxColors,
                    uniqueItems: true,
                  },
                ],
              },
            },
            required: ["each"],
          },
          {
            description: "Parts, every one of them at once.",
            type: "object",
            properties: {
              all: {
                description: `The parts, ${minParts} to ${maxParts}, each of a colour of its own.`,
                type: "array",
                items: {
                  description: "A part: k balls of a colour.",
                  type: "object",
                  properties: {
                    k: {
                      description: `How many balls of the colour, 1 to ${maxCount}.`,
                      type: "integer",
                      minimum: 1,
                      maximum: maxCount,
                    },
                    of: ref("The colour, one of the bag's.", "color"),
                  },
                  required: ["k", "of"],
                  unevaluatedProperties: false,
                },
                minItems: minParts,
                maxItems: maxParts,
              },
            },
            required: ["all"],
          },
        ],
      },
      move: {
        description:
          "A tap on a row of the bag, which takes a ball of its colour out; balls drawn without looking, one by a tap on the button; or a tap on an option, which chooses it.",
        oneOf: [
          {
            description: "A tap on a row: a ball of its colour goes to its box on the table.",
            type: "object",
            properties: { out: ref("The colour.", "color") },
            required: ["out"],
          },
          {
            description:
              "Balls drawn one after another, each the colour the bag gives against the goal, to its box; undo takes them back whole.",
            type: "object",
            properties: {
              draw: {
                description: `How many, 1 to ${maxBalls}.`,
                type: "integer",
                minimum: 1,
                maximum: maxBalls,
              },
            },
            required: ["draw"],
          },
          {
            description: "A tap on an option: it is chosen, and the one chosen let go.",
            type: "object",
            properties: { choose: optionId("The option, by its ID.") },
            required: ["choose"],
          },
        ],
      },
      state: {
        description: "A member for what the scene plays.",
        type: "object",
        properties: {
          out: {
            description:
              "On a scene that plays out or draw, how many balls of each colour are out, in the scene's order of colours, a colour with none out left out, so that two orders of the same balls give one JSON.",
            type: "object",
            propertyNames: ref("A colour.", "color"),
            additionalProperties: {
              description: "How many balls of the colour are out.",
              type: "integer",
              minimum: 1,
              maximum: maxCount,
            },
            maxProperties: maxColors,
          },
          chosen: {
            description: "On a scene that plays choose, the option chosen, or null where none is.",
            anyOf: [optionId("The option, by its ID."), { description: "None.", type: "null" }],
          },
        },
      },
      key: searchKeySchema,
    },
  };
}
