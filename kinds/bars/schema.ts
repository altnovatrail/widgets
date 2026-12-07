// The JSON Schema 2020-12 of the kind bars: its root a scene, and under $defs a move, a state, the
// selection a goal reads and the form of a scene's key, with the parts they share. It follows the
// conventions of the module format's schemas, so that a validator in Go reads it as one in
// JavaScript does; a scene that the kind refuses for a reason a schema cannot say — a group of a
// thing the scene does not name, two groups or two options of one ID, more than 20 things in all,
// a group's room short of its own things, a pair to add twice, of what the scene lacks, past a
// group's kinds or into a group of heads, heads of what the scene lacks or of kinds whose parts do
// not grow, heads in two groups, grow with no heads, a goal that reads a thing or a group the
// scene lacks, a selection that takes no thing or one with no parts, a tie of the most parts, a
// whole no count of the thing or of the heads makes, options none of which is the answer — may
// still match it.
import type { Json } from "../../cores/kind.js";
import { idPattern, maxIdLength, pictures } from "../line/things.js";
import {
  groupPattern,
  holders,
  maxAdds,
  maxGroups,
  maxHeads,
  maxInGroup,
  maxItems,
  maxKinds,
  maxLabel,
  maxOptions,
  maxParts,
  maxWhole,
  minOptions,
  optionPattern,
  partNames,
  reservedGroups,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.2";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/bars/${at}/bars.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const label = (description: string): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: maxLabel,
});

/** The kind's scene schema, assembled from its parts. */
export function barsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind bars",
    description:
      'Strips of parts: things, each a picture with the strip of its legs, wheels or ears under it, in groups side by side, each in its holder; the bar of the whole, a cell for each part the statement tells; the options a tap chooses among; the things the scene lets join a group, or the heads over a fence it lets grow; and at most one goal — the parts of the things a selection takes, the group whose things have the most, how many of a thing a group takes to make the whole, or how many heads are of a kind once the parts make it. A group is the part of its ID, "yard"; a thing of it by its place from 1, its kinds in the order of their IDs, heads grown first, "yard-1"; an option "option-5". Under $defs, a move and a state of the kind, the selection a goal reads and the form of a scene\'s key.',
    type: "object",
    properties: {
      bars: {
        description: "What the panel lays: the things, the groups and the options.",
        type: "object",
        properties: {
          things: {
            description: "The things, each by an ID of its own, with how it looks.",
            type: "object",
            propertyNames: ref("A thing's ID.", "thing"),
            additionalProperties: {
              description: "How the thing looks: its picture and, where it has them, its parts.",
              type: "object",
              properties: {
                picture: { description: "The picture, of the line's set.", enum: [...pictures] },
                parts: {
                  description: "How many parts the thing has, drawn as the strip under it.",
                  type: "integer",
                  minimum: 1,
                  maximum: maxParts,
                },
                part: {
                  description: "What each part is, drawn by the kind as a small figure, no word.",
                  enum: [...partNames],
                },
              },
              required: ["picture"],
              dependentRequired: { parts: ["part"], part: ["parts"] },
              unevaluatedProperties: false,
            },
            minProperties: 1,
            maxProperties: maxKinds,
          },
          groups: {
            description: `The groups, side by side from the left, ${maxItems} things in all at most.`,
            type: "array",
            items: {
              description: "A group: its ID, its holder, its label and the things it holds.",
              type: "object",
              properties: {
                id: ref("The group's ID, which is its part.", "group"),
                holder: {
                  description:
                    "What the group stands in: a yard, a pen, a fence that hides what is behind it, a tree, a plate, a basket or a pond; nothing where left out.",
                  enum: [...holders],
                },
                label: label(
                  "The group's name, in the lesson's language, where the statement names it; none where left out.",
                ),
                items: {
                  description:
                    "Each kind of thing the group holds, by its ID, with how many; they stand in the order of their IDs.",
                  type: "object",
                  propertyNames: ref("A thing of the scene.", "thing"),
                  additionalProperties: {
                    description: "How many of the thing the group holds.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxItems,
                  },
                  maxProperties: maxInGroup,
                },
                room: {
                  description:
                    "The things the group keeps room for, at least its own, so that a group that grows from one scene to the next keeps the bar and the options where they were; it changes no rule. The group's own count where left out.",
                  type: "integer",
                  minimum: 1,
                  maximum: maxItems,
                },
                heads: {
                  description:
                    "Heads over a fence, their things unseen, each of the plain kind at the start and the grown kind's once grow gives it more parts; one group of the scene at most shows heads, and it holds no other thing.",
                  type: "object",
                  properties: {
                    count: {
                      description: "How many heads.",
                      type: "integer",
                      minimum: 1,
                      maximum: maxHeads,
                    },
                    kinds: {
                      description:
                        "The plain kind, then the grown one: things with parts of one name, the grown one with more of them.",
                      type: "array",
                      items: ref("A thing of the scene.", "thing"),
                      minItems: 2,
                      maxItems: 2,
                      uniqueItems: true,
                    },
                  },
                  required: ["count", "kinds"],
                  unevaluatedProperties: false,
                },
              },
              required: ["id", "items"],
              if: {
                description: "A group that shows heads.",
                properties: { heads: { description: "The heads." } },
                required: ["heads"],
              },
              // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
              then: {
                description: "Stands behind a fence and holds no other thing.",
                properties: {
                  holder: { description: "A fence.", const: "fence" },
                  items: { description: "Nothing.", maxProperties: 0 },
                },
                required: ["holder"],
              },
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxGroups,
          },
          whole: {
            description:
              "The bar of the whole under the groups, a cell for each part the statement tells; no bar where left out.",
            type: "integer",
            minimum: 1,
            maximum: maxWhole,
          },
          fill: {
            description:
              "Whether the bar fills from its left by the things, group by group, as they stand; false, kept plain for the pen, where left out.",
            type: "boolean",
          },
          options: {
            description:
              "The options a tap chooses among, pills under the panel, in the order the solver tries them. With a goal, one of them has the answer for its ID: the number in figures, or the group's ID.",
            type: "array",
            items: {
              description: "An option.",
              type: "object",
              properties: {
                id: {
                  description: `The option's ID, its part "option-<id>": kebab-case, at most ${maxIdLength} characters.`,
                  type: "string",
                  pattern: optionPattern.source,
                  maxLength: maxIdLength,
                },
                label: label("The words on the pill, in the lesson's language."),
              },
              required: ["id", "label"],
              unevaluatedProperties: false,
            },
            minItems: minOptions,
            maxItems: maxOptions,
          },
        },
        required: ["things", "groups"],
        dependentRequired: { fill: ["whole"] },
        unevaluatedProperties: false,
      },
      operations: {
        description:
          "The operations the scene plays, by their names; a tap on an option is the scene's wherever it lays options.",
        type: "object",
        properties: {
          add: {
            description:
              "The things the scene lets join a group, each pair a button under its group; a group holds at most 2 kinds with those added.",
            type: "array",
            items: {
              description: "A pair: things of a kind put into a group.",
              type: "object",
              properties: {
                to: ref("The group.", "group"),
                thing: ref("The kind of thing.", "thing"),
              },
              required: ["to", "thing"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxAdds,
          },
          grow: {
            description:
              "The heads of the group that shows them may grow, by the button under it; not beside add.",
            type: "object",
            unevaluatedProperties: false,
          },
        },
        not: {
          description:
            "Not add and grow together: their counts together pass the kind's limit of states.",
          properties: {
            add: { description: "The operation add." },
            grow: { description: "The operation grow." },
          },
          required: ["add", "grow"],
        },
        unevaluatedProperties: false,
      },
      goal: {
        description:
          "The goal, one, its answer read off the scene. Its key is the number or the group; a state meets it where the option chosen is the answer, or, with none chosen, where the things added or the heads grown make the whole.",
        type: "object",
        properties: {
          parts: {
            ...ref(
              "How many parts the things the selection takes have, each with parts.",
              "selection",
            ),
            unevaluatedProperties: false,
          },
          "most-parts": {
            description:
              "The group whose things have the most parts, of two groups or more, each thing with parts, and no tie.",
            type: "object",
            unevaluatedProperties: false,
          },
          reach: {
            description:
              "How many of the thing the group takes so that the parts of every thing make the whole, one or more, within 20 things in all.",
            type: "object",
            properties: {
              thing: ref("The kind of thing added, with parts.", "thing"),
              to: ref("The group it is added to.", "group"),
            },
            required: ["thing", "to"],
            unevaluatedProperties: false,
          },
          heads: {
            description:
              "How many heads of the group are of the kind once the parts of every thing make the whole, of both kinds at least one; the grown kind where the kind is left out.",
            type: "object",
            properties: {
              in: ref("The group that shows heads.", "group"),
              of: ref("One of the heads' two kinds.", "thing"),
            },
            required: ["in"],
            unevaluatedProperties: false,
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["bars"],
    unevaluatedProperties: false,
    $defs: {
      thing: {
        description: `A thing's ID: kebab-case, at most ${maxIdLength} characters.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      group: {
        description: `A group's ID: small letters and digits from a letter, at most ${maxIdLength} characters, and none of the words other parts begin with.`,
        type: "string",
        pattern: groupPattern.source,
        maxLength: maxIdLength,
        not: { description: "A word other parts begin with.", enum: [...reservedGroups] },
      },
      selection: {
        description:
          "The things a goal reads: those of a kind, those of a group, or those of a kind in a group; every thing of the scene where it names neither.",
        type: "object",
        properties: {
          of: ref("The kind of thing.", "thing"),
          in: ref("The group.", "group"),
        },
      },
      move: {
        description: "A tap on an option, things put into a group, or heads grown.",
        oneOf: [
          {
            description: "Things of a kind put into a group, as many as the count.",
            type: "object",
            properties: {
              add: {
                description: "The group, the kind and how many.",
                type: "object",
                properties: {
                  to: ref("The group.", "group"),
                  thing: ref("The kind of thing.", "thing"),
                  count: {
                    description: "How many.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxItems,
                  },
                },
                required: ["to", "thing", "count"],
                unevaluatedProperties: false,
              },
            },
            required: ["add"],
          },
          {
            description:
              "Plain heads of a group given the grown kind's parts, as many as the count.",
            type: "object",
            properties: {
              grow: {
                description: "The group and how many.",
                type: "object",
                properties: {
                  in: ref("The group that shows heads.", "group"),
                  count: {
                    description: "How many.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxHeads,
                  },
                },
                required: ["in", "count"],
                unevaluatedProperties: false,
              },
            },
            required: ["grow"],
          },
          {
            description: "A tap on an option: it is chosen, and the one chosen let go.",
            type: "object",
            properties: {
              choose: {
                description: "The option, by its ID.",
                type: "string",
                pattern: optionPattern.source,
                maxLength: maxIdLength,
              },
            },
            required: ["choose"],
          },
        ],
      },
      state: {
        description: "A member for what the scene plays.",
        type: "object",
        properties: {
          counts: {
            description:
              "On a scene that plays add or grow, each group's count of each kind it holds, shows heads of or the scene lets join it.",
            type: "object",
            propertyNames: ref("A group.", "group"),
            additionalProperties: {
              description: "The group's count of each kind, by the thing's ID.",
              type: "object",
              propertyNames: ref("A kind of thing.", "thing"),
              additionalProperties: {
                description: "How many of the kind.",
                type: "integer",
                minimum: 0,
                maximum: maxItems,
              },
            },
          },
          chosen: {
            description: "On a scene that lays options, the option chosen, or null where none is.",
            anyOf: [
              {
                description: "The option, by its ID.",
                type: "string",
                pattern: optionPattern.source,
                maxLength: maxIdLength,
              },
              { description: "None.", type: "null" },
            ],
          },
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: how many parts the things a selection takes have, how many of a thing a group takes to make the whole, how many heads are of a kind, or the group whose things have the most, by its part.",
        oneOf: [
          {
            description: "How many parts.",
            type: "integer",
            minimum: 1,
            maximum: maxItems * maxParts,
          },
          {
            description: "The group, by its part.",
            type: "array",
            items: {
              description:
                "The group's ID, its length held by the pattern: a form of a key gives no maxLength.",
              type: "string",
              pattern: `^[a-z][a-z0-9]{0,${maxIdLength - 1}}$`,
            },
            minItems: 1,
            maxItems: 1,
          },
        ],
      },
    },
  };
}
