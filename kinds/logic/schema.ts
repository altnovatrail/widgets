// The JSON Schema 2020-12 of the kind logic: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — groups of different sizes, an ID in both groups,
// a pair given or a clue of a name or a thing the groups lack, a thing given twice, a clue's ID
// twice, a clue of a table's form on a row or of a row's on a table, a place past the row, a box of
// members of both groups or of a member the groups lack, the slots of the box's own group to fill,
// a goal of a member the groups lack or of the other's form, clues no match fits, and a box that
// lacks the answer — may still match it. Cards of creatures take the definitions of a sign and of a
// condition of the kind cards, under names of this schema's own.
import { untoldKeySchema } from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import { maxSigns } from "../cards/scene.js";
import { conditionSchema, type SignDefs, signIdSchema, signSchema } from "../cards/schema.js";
import { clueIdSchema } from "../line/clues.js";
import { idPattern, lookForms, maxIdLength, maxName, maxWords, pictures } from "../line/things.js";
import {
  cardPattern,
  maxBox,
  maxClues,
  maxMembers,
  minClues,
  minMembers,
  NONE,
  rowForms,
  wordIds,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.9";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/logic/${at}/logic.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const nameText = (description: string): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: maxName,
  pattern: "\\S",
});

// The box holds the word where the scene's words name it, and only there.
const wordInBox = (word: string): Schema[] => {
  const naming: Schema = {
    description: `Words that do not name "${word}".`,
    propertyNames: { description: "Another ID.", not: { const: word } },
  };
  const holding: Schema = {
    description: `Holding "${word}".`,
    contains: { description: "The word.", const: word },
  };
  return [
    {
      description: `The row of options holds "${word}" where the scene's words name it.`,
      not: {
        description: "Words that name it beside a box without it.",
        properties: {
          words: { description: "Words that name it.", not: naming },
          box: { description: "A box without it.", not: holding },
        },
        required: ["words"],
      },
    },
    {
      description: `The row of options holds "${word}" only where the scene's words name it.`,
      not: {
        description: "A box that holds it beside words that do not name it.",
        properties: { box: holding, words: naming },
        required: ["box"],
      },
    },
  ];
};

const clue = (form: string, description: string, member: Schema): Schema => ({
  description,
  type: "object",
  properties: {
    id: ref(
      "The clue's ID, which a step of the derivation, the bar and a hint name it by.",
      "clue-id",
    ),
    who: ref("The name, by its ID.", "member-id"),
    [form]: member,
  },
  required: ["id", "who", form],
});

const places = (description: string): Schema => ({
  description,
  type: "array",
  items: ref("A place, by its number.", "place"),
  minItems: 1,
  maxItems: maxMembers,
  uniqueItems: true,
});

/** Any of the members present. */
const present = (description: string, members: readonly string[]): Schema => ({
  description,
  anyOf: members.map((name) => ({
    description: `"${name}".`,
    properties: { [name]: { description: `The member ${name}.` } },
    required: [name],
  })),
});

/** The names under $defs of a sign's and a value's ID and of a condition of signs. */
const signDefs: SignDefs = { name: "sign-id", condition: "condition" };

/** Cards of creatures as what, whose members are its cards. */
const cardsWhat = (description: string): Schema => ({
  ...present(description, ["cards"]),
  not: { description: "Things.", type: "array" },
});

/** On things or on cards, the table's goal and a box with no card of a number, and no clue of other forms. */
const tableOf = (description: string, what: Schema, others: readonly string[]): Schema => ({
  description,
  properties: {
    what,
    clues: {
      description: "No clue of other forms.",
      items: { description: "A clue.", not: present("A clue of another form.", others) },
    },
    goal: {
      description: "No goal of a row.",
      properties: {
        match: {
          description: "A question of a table.",
          not: present("A question of a row.", ["at", "place-of"]),
        },
      },
      unevaluatedProperties: false,
    },
    box: {
      description: "No card of a number.",
      items: {
        description: "An item.",
        not: { description: "A card.", type: "string", pattern: cardPattern.source },
      },
    },
  },
  required: ["what"],
});

/**
 * The clues and the goal of the form of a row, of a table of things or of cards of creatures, and
 * the cards of numbers a table's box lacks.
 */
const rowOrTable: Schema = {
  description:
    "On a row, its clues and its goal; on a table of things or of cards, its clues, its goal and a box with no card of a number.",
  oneOf: [
    {
      description: "A row of places, with the clues and the goal of a row.",
      properties: {
        what: {
          description: "A row.",
          not: {
            description: "Things or cards.",
            anyOf: [{ description: "Things.", type: "array" }, present("Cards.", ["cards"])],
          },
        },
        clues: {
          description: "No clue of a table or of cards.",
          items: {
            description: "A clue.",
            not: present("A clue of a table or of cards.", ["has", "not", "signs"]),
          },
        },
        goal: {
          description: "No goal of a table.",
          properties: {
            match: {
              description: "A question of a row.",
              not: present("A question of a table.", ["whose", "what"]),
            },
          },
          unevaluatedProperties: false,
        },
      },
      required: ["what"],
    },
    tableOf(
      "Things, with the clues, the goal and the box of a table.",
      { description: "Things.", type: "array" },
      [...rowForms, "signs"],
    ),
    tableOf(
      "Cards of creatures, with the clues of a table and of signs, the goal and the box of a table.",
      cardsWhat("Cards of creatures."),
      rowForms,
    ),
  ],
};

// A supposition is no move the search lists, so a scene that plays it has no goal.
const noGoalBesideSuppose: Schema = {
  description: "No goal where the scene plays suppose, whose moves the search lists none of.",
  not: {
    description: "Suppose beside a goal.",
    properties: {
      operations: {
        description: "Allowing suppose.",
        not: { properties: { suppose: { description: "suppose left out.", not: {} } } },
      },
      goal: { description: "A goal given." },
    },
    required: ["operations", "goal"],
  },
};

const pairs = (description: string): Schema => ({
  description,
  type: "object",
  propertyNames: ref("A name.", "member-id"),
  additionalProperties: ref("Its thing or place.", "member"),
  minProperties: 1,
  maxProperties: maxMembers,
});

/** The kind's scene schema. */
export function logicSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind logic",
    description:
      'Two groups of the same size matched one to one by the clues of a statement: the names, who, and the things they have, the cards of creatures they drew or the places of a row they live on, what; the pairs the scene gives; the clues; whether the panel draws the table of names and things; the row of options, with the words of its options "It cannot be told" and "Nobody" or "Nothing"; whether a learner fills the line of pairs, or a fork supposes pairs, with no goal; and at most one goal, on a table whose a thing is or what a name has, on a row who is at a place or a name\'s place, its answer the core of constraints\'. Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      who: {
        description: `The names, ${minMembers} to ${maxMembers}, in the order the table lays them down its left side.`,
        type: "array",
        items: { description: "A name.", $ref: "#/$defs/name", unevaluatedProperties: false },
        minItems: minMembers,
        maxItems: maxMembers,
      },
      what: {
        description:
          "The things, as many as the names, in the order the table lays them along its top; cards of creatures by their signs; or a row of places, as many as the names, where next to and an end mean something.",
        oneOf: [
          {
            description: "The things.",
            type: "array",
            items: {
              description: "A thing.",
              $ref: "#/$defs/thing",
              unevaluatedProperties: false,
            },
            minItems: minMembers,
            maxItems: maxMembers,
          },
          {
            description:
              'A row of places, houses or tents in a row, each a member of what by its number from the left, "1" to the count: the clues on it are "at", "not-at", "next-to" and "not-next-to", and its goal "at" or "place-of".',
            type: "object",
            properties: {
              row: {
                description: "The row.",
                type: "object",
                properties: {
                  picture: { description: "The picture each place is.", enum: [...pictures] },
                  count: {
                    description: "The number of places.",
                    type: "integer",
                    minimum: minMembers,
                    maximum: maxMembers,
                  },
                },
                required: ["picture", "count"],
                unevaluatedProperties: false,
              },
            },
            required: ["row"],
          },
          {
            description:
              'Cards of creatures, the cards of the kind cards labelled by names, each giving a value to every sign the scene names: the clues on them are "has", "not" and "signs", a condition of signs its card meets, and its goal "whose" or "what".',
            type: "object",
            properties: {
              signs: {
                description:
                  "The signs the cards give values to, each with its values, as the kind cards names them: a colour, a pattern, eyes, horns, a hat, legs, a tail.",
                type: "array",
                items: {
                  description: "A sign.",
                  $ref: "#/$defs/sign",
                  unevaluatedProperties: false,
                },
                minItems: 1,
                maxItems: maxSigns,
              },
              cards: {
                description: `The cards, as many as the names, ${minMembers} to ${maxMembers}, in the order the table lays them along its top.`,
                type: "array",
                items: {
                  description: "A card.",
                  $ref: "#/$defs/creature",
                  unevaluatedProperties: false,
                },
                minItems: minMembers,
                maxItems: maxMembers,
              },
            },
            required: ["signs", "cards"],
          },
        ],
        unevaluatedProperties: false,
      },
      given: {
        description:
          "The pairs the scene gives, each by the name's ID with the thing's or the place's, each once: laid, and no move changes them. None where left out.",
        type: "object",
        propertyNames: ref("A name.", "member-id"),
        additionalProperties: ref("Its thing or place.", "member"),
        maxProperties: maxMembers,
      },
      clues: {
        description: `The clues of the statement, ${minClues} to ${maxClues}, in its order, each by an ID of its own: on a table, the name has the thing, or has it not; on cards, also a card whose signs meet a condition; on a row, the name lives at one of the places or at none, next to another name or not.`,
        type: "array",
        items: {
          description: "A clue.",
          oneOf: [
            clue(
              "has",
              "On a table: the name has the thing.",
              ref("The thing it has, by its ID.", "member-id"),
            ),
            clue(
              "not",
              "On a table: the name has not the thing.",
              ref("The thing it has not, by its ID.", "member-id"),
            ),
            clue(
              "at",
              'On a row: the name lives at one of the places, "at the left end" ["1"], "at an end" ["1", "4"].',
              places("The places, by their numbers."),
            ),
            clue(
              "not-at",
              "On a row: the name lives at none of the places.",
              places("The places, by their numbers."),
            ),
            clue(
              "next-to",
              "On a row: the name lives next to the other.",
              ref("The other name, by its ID.", "member-id"),
            ),
            clue(
              "not-next-to",
              "On a row: the name does not live next to the other.",
              ref("The other name, by its ID.", "member-id"),
            ),
            clue(
              "signs",
              "On cards of creatures: the name's card meets a condition of its signs.",
              {
                description:
                  'The condition, as the kind cards gives one: a literal, {"sign": "horns", "is": "no"}, or literals joined, "stripes but no tail" an all of two.',
                $ref: "#/$defs/condition",
                unevaluatedProperties: false,
              },
            ),
          ],
          unevaluatedProperties: false,
        },
        minItems: minClues,
        maxItems: maxClues,
      },
      table: {
        description:
          "Whether the panel draws the table of names and things, its cells empty for the pen; it changes no rule. False where left out.",
        type: "boolean",
      },
      words: {
        description:
          'The words of the box\'s options, in the lesson\'s language, by their IDs: "untold", "It cannot be told", and "none", "Nobody" or "Nothing", which is never an answer. The row of options holds each one named.',
        type: "object",
        properties: Object.fromEntries(
          wordIds.map((id) => [
            id,
            {
              description: `The words of "${id}", 1 to ${maxWords} characters, not only spaces.`,
              type: "string",
              minLength: 1,
              maxLength: maxWords,
              pattern: "\\S",
            },
          ]),
        ),
        unevaluatedProperties: false,
      },
      box: {
        description: `The row of options, in the order it shows its items, each once, each its part "box-<id>": members of one group, who or what, by their IDs — beside a row, names or cards of numbers —, and the words the scene's words name. A tap on an item with no slot chosen chooses it; fill puts a member in a slot.`,
        type: "array",
        items: ref("An item.", "item"),
        minItems: 1,
        maxItems: maxBox,
        uniqueItems: true,
      },
      operations: {
        description: "The moves the scene plays beyond choose, which every scene plays.",
        type: "object",
        properties: {
          fill: {
            description:
              "A tap on a slot of the line of pairs, then on a member among the options, which goes in the slot: the slots are those of the group into, the other than the box's, each but the members of a pair the scene gives.",
            type: "object",
            properties: {
              into: {
                description:
                  "The group whose members have the slots: what, a slot under each thing for a name, or who, a slot beside each name for a thing.",
                enum: ["who", "what"],
              },
            },
            required: ["into"],
            unevaluatedProperties: false,
          },
          suppose: {
            description:
              "The move of a fork's option, which supposes pairs and changes nothing else: the panel lays them faded with the pairs the core of constraints derives from them, and rings the places or cells of the first clue, in the statement's order, that the supposition breaks or that leaves a name with no thing or place. No parameters, and no goal beside it.",
            type: "object",
            unevaluatedProperties: false,
          },
        },
        unevaluatedProperties: false,
      },
      goal: {
        description: "The goal, a match asked by one member.",
        type: "object",
        properties: {
          match: {
            description:
              'A question of the match the clues decide, its answer read off the scene with no search by the core of constraints: on a table, "whose", the name that has a thing, or "what", the thing a name has; on a row, "at", the name at a place, or "place-of", the place of a name. The key is the answer\'s part of the row of options, which the box holds, or for "place-of" the place\'s number, whose card the box holds; "untold" where two matches that fit the clues answer apart, the box then holding "untold". A state meets it where the item chosen is the answer, or where every name has its thing or place and every clue holds, the answer told.',
            type: "object",
            properties: {
              whose: ref("The thing whose name the goal asks, by its ID.", "member-id"),
              what: ref("The name whose thing the goal asks, by its ID.", "member-id"),
              at: ref("The place whose name the goal asks, by its number.", "place"),
              "place-of": ref("The name whose place the goal asks, by its ID.", "member-id"),
            },
            minProperties: 1,
            maxProperties: 1,
            unevaluatedProperties: false,
          },
        },
        required: ["match"],
        unevaluatedProperties: false,
      },
    },
    required: ["who", "what", "clues", "box"],
    allOf: [...wordIds.flatMap(wordInBox), rowOrTable, noGoalBesideSuppose],
    unevaluatedProperties: false,
    $defs: {
      "member-id": {
        description: `The ID of a member of who or what: kebab-case, at most ${maxIdLength} characters, once in both groups, never "untold" or "${NONE}", which the words keep; its part in the row of options is "box-<id>".`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
        not: { description: "The words' IDs.", enum: [...wordIds] },
      },
      "clue-id": clueIdSchema,
      place: {
        description: `A place of a row, by its number from the left, "1" to "${maxMembers}".`,
        type: "string",
        pattern: `^(${Array.from({ length: maxMembers }, (_, i) => i + 1).join("|")})$`,
      },
      member: {
        description: "A member of who or what by its ID, or a place of a row by its number.",
        anyOf: [ref("A member.", "member-id"), ref("A place.", "place")],
      },
      name: {
        description:
          "A name: its ID, the name in the lesson's language, which the table writes at the head of its row, and a picture or none.",
        type: "object",
        properties: {
          id: ref("The name's ID.", "member-id"),
          name: nameText('The name, as "Kit", not only spaces.'),
          picture: { description: "A picture beside the name.", enum: [...pictures] },
        },
        required: ["id", "name"],
      },
      creature: {
        description:
          "A card of a creature: its ID, the name it is labelled by, and the value it gives each sign of the scene, every one.",
        type: "object",
        properties: {
          id: ref("The card's ID.", "member-id"),
          name: nameText('The name the card is labelled by, as "A" or "Zog", not only spaces.'),
          signs: {
            description: "The value the card gives each sign of the scene, by the sign's ID.",
            type: "object",
            propertyNames: ref("A sign's ID.", "sign-id"),
            additionalProperties: ref("The value's ID.", "sign-id"),
          },
        },
        required: ["id", "name", "signs"],
      },
      "sign-id": signIdSchema,
      sign: signSchema(signDefs),
      condition: conditionSchema(signDefs),
      thing: {
        description:
          "A thing: its ID, and how it looks — a bead, a shape, a card with a number or a picture —, as line's things look.",
        properties: { id: ref("The thing's ID.", "member-id") },
        required: ["id"],
        oneOf: lookForms(pictures),
      },
      item: {
        description:
          "An item of the row of options: a member by its ID, beside a row a card of a number by the number, or words by their ID.",
        anyOf: [
          ref("A member.", "member-id"),
          {
            description: "A card of a number, the option of a place's number.",
            type: "string",
            pattern: cardPattern.source,
          },
          { description: "The words of the box.", enum: [...wordIds] },
        ],
      },
      move: {
        description:
          "A member of the row of options put in a slot, a tap on the slot and then on the member; a tap on an item of the box with no slot chosen; or pairs supposed, the move of a fork's option.",
        oneOf: [
          {
            description:
              "A member of the box put in a slot, in place of the one there; the member leaves the slot it was in, so the pairs stay one to one.",
            type: "object",
            properties: {
              fill: {
                description: "The slot and the member.",
                type: "object",
                properties: {
                  at: ref("The slot, by the ID of the member it stands for.", "member"),
                  thing: ref("The member of the box.", "member-id"),
                },
                required: ["at", "thing"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
          },
          {
            description:
              "A tap on an item of the box with no slot chosen: the one chosen tapped again is let go.",
            type: "object",
            properties: { choose: ref("The item.", "item") },
            required: ["choose"],
          },
          {
            description:
              "Pairs supposed, the move of a fork's option, in place of those supposed before; it changes nothing else.",
            type: "object",
            properties: {
              suppose: {
                description: "The pairs.",
                type: "object",
                properties: {
                  pairs: pairs(
                    "One or more pairs, each by the name's ID with the thing's or the place's, no member of a pair the scene gives and no thing or place twice.",
                  ),
                },
                required: ["pairs"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
        ],
      },
      state: {
        description:
          "The pairs fill made, where the scene plays fill, the item of the box chosen, and the pairs supposed, where the scene plays suppose.",
        type: "object",
        properties: {
          pairs: {
            description:
              "The pairs fill made, each by the name's ID with the thing's, the names sorted; none of a pair the scene gives.",
            type: "object",
            propertyNames: ref("A name.", "member-id"),
            additionalProperties: ref("Its thing or place.", "member"),
            maxProperties: maxMembers,
          },
          chosen: {
            description: "The item chosen, or null where none is.",
            anyOf: [ref("The item.", "item"), { description: "None.", type: "null" }],
          },
          supposed: {
            description:
              "Where the scene plays suppose, the pairs supposed last, or null where none are.",
            oneOf: [
              {
                description: "The pairs supposed.",
                type: "object",
                properties: { pairs: pairs("The pairs, the names sorted.") },
                required: ["pairs"],
              },
              { description: "None.", type: "null" },
            ],
            unevaluatedProperties: false,
          },
        },
        required: ["chosen"],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the part of the row of options that answers, read off the scene by the core of constraints, or the number of a name's place; or untold, where two matches that fit the clues answer apart.",
        oneOf: [
          {
            description: "The number of the place the goal asks of a name, from the left.",
            type: "integer",
            minimum: 1,
            maximum: maxMembers,
          },
          {
            description:
              "The part of the row of options that holds the answer, the one ID of the key.",
            type: "array",
            items: {
              description: 'A part of the box, "box-<id>".',
              type: "string",
              pattern: `^box-${idPattern.source.slice(1)}`,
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
