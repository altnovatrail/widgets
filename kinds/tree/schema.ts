// The JSON Schema 2020-12 of the kind tree: its root a scene, and under $defs a thing's ID and
// look, a node's ID, a move, a state and the form of a scene's key. It follows the conventions of
// the module format's schemas, so that a validator in Go reads it as one in JavaScript does; a
// scene that the kind refuses for a reason a schema cannot say — a level's or the group's thing the
// scene does not name, a thing two levels lay or none does, a pick past the group, a tree of more
// leaves than the panel lays, a node grown at the start that the tree lacks, that is a leaf or
// whose parent is not grown, two options of one ID, a count none of whose options is the count —
// may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { idPattern, lookForm, lookForms, maxIdLength, maxName, pictures } from "../line/things.js";
import {
  askNames,
  maxFrom,
  maxInLevel,
  maxLabel,
  maxLeaves,
  maxLevels,
  maxOptions,
  maxPick,
  maxThings,
  minFrom,
  minOptions,
  minPick,
  moveNames,
  optionPattern,
  orderNames,
  ROOT,
  reservedIds,
  reservedPrefixes,
  wayNames,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.1";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/tree/${at}/tree.schema.json`;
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

const thingIdSource = idPattern.source.slice(1, -1);

const orderSchema = (description: string): Schema => ({ description, enum: [...orderNames] });

/** A scene that names the members given, each by its name alone. */
const naming = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: Object.fromEntries(names.map((name) => [name, { description: `${name}.` }])),
  required: [...names],
});

/** A scene whose moves hold one of the names given. */
const playing = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: {
    moves: {
      description: `With ${names.join(" or ")}.`,
      contains: { description: `${names.join(" or ")}.`, enum: [...names] },
    },
  },
  required: ["moves"],
});

/** The kind's scene schema, assembled from its parts. */
export function treeSchema(): Schema {
  const looks = lookForms(pictures).filter((form) => {
    const properties = form.properties as Record<string, Json>;
    return !Object.hasOwn(properties, "card");
  });
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind tree",
    description:
      'Choices step by step, the mode of ways: the choices, each level a group of things or one group a way takes two or three of, and under them the tree laid from its root, a branch for each choice, its leaves the ways in order; the nodes grown at the start; the options a tap chooses among; what a tap plays, grow a node, grow every node of one group in an order, or choose an option; and at most one goal — how many ways there are, or the tree grown whole. The root is the part "root"; a node the part of its branch, its things\' IDs from the root joined by dots, "bus.kite"; an option "option-6". Under $defs, a thing\'s ID and look, a node\'s ID, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      things: {
        description: `The things of the choices, 1 to ${maxThings}, each by an ID of its own, with how it looks; each stands in one level, or in the one group.`,
        type: "object",
        propertyNames: ref("A thing's ID.", "thing-id"),
        additionalProperties: {
          description: "How the thing looks.",
          $ref: "#/$defs/thing",
          unevaluatedProperties: false,
        },
        minProperties: 1,
        maxProperties: maxThings,
      },
      levels: {
        description: `The levels of the choices, from the first a branch takes, ${maxLevels} at most: a way is one thing of each, and the tree grown whole has ${maxLeaves} leaves at most.`,
        type: "array",
        items: {
          description: "A level: its things, left to right, and its label.",
          type: "object",
          properties: {
            label: label(
              "The level's name above its things, in the module's language; none where left out.",
            ),
            things: {
              description: `The level's things, by their IDs, 1 to ${maxInLevel}, in the order their branches stand.`,
              type: "array",
              items: ref("A thing of the scene.", "thing-id"),
              minItems: 1,
              maxItems: maxInLevel,
              uniqueItems: true,
            },
          },
          required: ["things"],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxLevels,
      },
      from: {
        description: `In place of the levels, one group: its things, by their IDs, ${minFrom} to ${maxFrom}, in their order, every thing of the scene; a way takes pick of them, no thing twice on a branch, and the tree grown whole in the order any has ${maxLeaves} leaves at most.`,
        type: "array",
        items: ref("A thing of the scene.", "thing-id"),
        minItems: minFrom,
        maxItems: maxFrom,
        uniqueItems: true,
      },
      pick: {
        description: `With from, how many of its things a way takes, ${minPick} or ${maxPick}, at most as many as it holds.`,
        type: "integer",
        minimum: minPick,
        maximum: maxPick,
      },
      ways: {
        description:
          "With from, what a way is: sets, its things whatever their order, so that a leaf whose things a leaf above it holds is the same way and counts as none; lists, its things in their order.",
        enum: [...wayNames],
      },
      order: orderSchema(
        "With from, the order the tree starts in: any, a node grows every thing its branch lacks; after, only those after its own in from's order. any where left out.",
      ),
      grown: {
        description: `The nodes grown at the start, each a node of the tree in the scene's order whose parent is grown too, none a leaf: ["${ROOT}"] where left out, [] for the root alone.`,
        type: "array",
        items: ref("A node.", "node-id"),
        uniqueItems: true,
      },
      ticks: {
        description:
          "Whether a tick cell stands beside each leaf, for the pen's ticks and crosses; none where left out. It changes no rule.",
        type: "boolean",
      },
      options: {
        description:
          "The options a tap chooses among, pills under the tree, in the order the solver tries them. With a goal that counts, one of them has the count for its ID, in figures.",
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
      moves: {
        description:
          "What a tap plays: grow, a tap on a node laid lays its children; grow-all, only with from, every node grown in an order, as a fork's option lays the tree; choose, a tap on an option; none where left out, a scene only to look at and mark with the pen.",
        type: "array",
        items: { description: "A move.", enum: [...moveNames] },
        minItems: 1,
        maxItems: moveNames.length,
        uniqueItems: true,
      },
      goal: {
        description:
          "The goal, one: how many ways there are, read off the scene, met where the option chosen is the count; or the tree grown whole, the fewest taps that grow it.",
        type: "object",
        properties: {
          ways: {
            description: "What the goal asks of the ways.",
            type: "object",
            properties: {
              ask: {
                description:
                  "count, how many ways, one thing of each level, or the sets or lists of one group; grown, every node with children grown in the state's order, only where the scene plays grow or grow-all.",
                enum: [...askNames],
              },
            },
            required: ["ask"],
            unevaluatedProperties: false,
          },
        },
        required: ["ways"],
        unevaluatedProperties: false,
      },
    },
    required: ["things"],
    oneOf: [
      naming("A scene of levels.", ["levels"]),
      naming("A scene of one group.", ["from", "pick", "ways"]),
    ],
    not: { ...naming("The levels and one group together.", ["levels", "from"]) },
    dependentRequired: { pick: ["from"], ways: ["from"], order: ["from"] },
    allOf: [
      {
        description: "grow-all only where the scene has one group.",
        if: playing("A scene that plays grow-all.", ["grow-all"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: naming("One group.", ["from"]),
      },
      {
        description: "choose only where the scene lays options.",
        if: {
          description: "A scene that plays choose.",
          properties: {
            moves: {
              description: "With choose.",
              contains: { description: "choose.", const: "choose" },
            },
          },
          required: ["moves"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Options.",
          properties: { options: { description: "The options." } },
          required: ["options"],
        },
      },
      {
        description: "grown asked only where the scene plays grow or grow-all.",
        if: {
          description: "A goal of the tree grown whole.",
          properties: {
            goal: {
              description: "grown.",
              properties: {
                ways: {
                  description: "grown.",
                  properties: { ask: { description: "grown.", const: "grown" } },
                  required: ["ask"],
                  unevaluatedProperties: false,
                },
              },
              required: ["ways"],
              unevaluatedProperties: false,
            },
          },
          required: ["goal"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: playing("A scene that plays grow or grow-all.", ["grow", "grow-all"]),
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      "thing-id": {
        description: `A thing's ID: kebab-case, at most ${maxIdLength} characters, and none of the words other parts are or begin with.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
        not: {
          description: "A word another part is or begins with.",
          anyOf: [
            { description: "The root or the group.", enum: [...reservedIds] },
            {
              description: "A level's group or an option.",
              pattern: `^(${reservedPrefixes.map((prefix) => prefix.slice(0, -1)).join("|")})-`,
            },
          ],
        },
      },
      thing: {
        description:
          "How a thing looks: a picture of the line's set, with a name where it is a friend; a name tag alone; a shape of a colour; or a bead, a colour alone.",
        oneOf: [
          ...looks,
          {
            ...lookForm(
              "A name tag, where the task gives the thing no picture.",
              {
                name: {
                  description:
                    'The name on the tag, in the module\'s language, as "Ada", not only spaces.',
                  type: "string",
                  minLength: 1,
                  maxLength: maxName,
                  pattern: "\\S",
                },
              },
              ["name"],
            ),
            maxProperties: 1,
          },
        ],
      },
      "node-id": {
        description: `A node's ID, its part: "${ROOT}", or the things of its branch from the root joined by dots, at most ${maxLevels}.`,
        type: "string",
        pattern: `^(${ROOT}|${thingIdSource}(\\.${thingIdSource}){0,${maxLevels - 1}})$`,
        maxLength: maxLevels * (maxIdLength + 1) - 1,
      },
      move: {
        description:
          "A tap on a node, which grows it; every node of one group grown in an order; or a tap on an option, which chooses it.",
        oneOf: [
          {
            description: "A tap on a node laid and not grown: its children are laid.",
            type: "object",
            properties: { grow: ref("The node, by its ID.", "node-id") },
            required: ["grow"],
          },
          {
            description:
              "Every node grown, the tree laid anew in the order named, as a fork's option lays it.",
            type: "object",
            properties: {
              "grow-all": {
                description: "The order.",
                type: "object",
                properties: {
                  order: orderSchema("The order the tree is laid in; the scene's where left out."),
                },
                unevaluatedProperties: false,
              },
            },
            required: ["grow-all"],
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
          grown: {
            description:
              "On a scene that plays grow or grow-all, the nodes grown, sorted by UTF-16 code units, so that two orders of taps give one JSON.",
            type: "array",
            items: ref("A node.", "node-id"),
            uniqueItems: true,
          },
          order: orderSchema("On a scene that plays grow-all, the order the tree is laid in."),
          chosen: {
            description: "On a scene that plays choose, the option chosen, or null where none is.",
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
      key: searchKeySchema,
    },
  };
}
