// The JSON Schema 2020-12 of the kind expr: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — tiles not one more than the boxes, given numbers
// that do not tell every tile or disagree, a number in or out of a box past 0 to 10,000, a division
// that leaves something over, a box asked that would do nothing, a row of options holding two cards
// that do what the box asked does, a turned box given that is not the opposite of its box or a
// turned row not as long as the chain, more places to fill than a chain fills, two "?", a fork whose
// tile in is given or whose box is asked, one that supposes a number that stops at a box or, on a
// chain past numbers to 100, numbers it does not name, a goal of a tile or a box
// that is not the one asked or whose answer the box lacks; of rule cards and of a walk, a thing the
// scene does not name, two cards of one thing, a row past 20 things after the steps, a strip the
// box lacks, a state named twice, an arrow to itself or to no state, a state the walk never
// reaches, a stop the box lacks; with a letter, what readLetterScene names — may still match it.
import type { Json } from "../../cores/kind.js";
import { idPattern } from "../line/things.js";
import {
  factorPattern,
  maxFactor,
  maxNumber,
  maxStep,
  minFactor,
  minNumber,
  opPattern,
  opWords,
} from "./chain.js";
import {
  exprDef,
  letterGoalMembers,
  letterKey,
  letterMember,
  letterMoves,
  letterPart,
  letterPut,
  letterState,
} from "./letterSchema.js";
import { maxCards, maxSteps, minCards } from "./rules.js";
import { maxOps, maxToFill, maxUnnamed, minOps } from "./scene.js";
import { maxBox, maxPut, maxStart, maxTo, thingsSchema } from "./things.js";
import { maxHops, maxStates, minStates } from "./walk.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.14";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/expr/${at}/expr.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

// A goal of the member asks another member of the scene: no such goal without it.
const goalNeeds = (goal: string, member: string, description: string): Schema => ({
  description,
  not: {
    description: `The goal ${goal} with no ${member}.`,
    properties: {
      goal: {
        description: "The goal.",
        properties: { [goal]: { description: `The member ${goal}.` } },
        required: [goal],
        unevaluatedProperties: false,
      },
    },
    required: ["goal"],
    not: {
      description: `The member ${member}.`,
      properties: { [member]: { description: `The member ${member}.` } },
      required: [member],
    },
  },
});

// A goal of the member that a scene of another member cannot ask.
const goalApart = (goal: string, member: string): Schema => ({
  description: `No goal ${goal} beside the member ${member}.`,
  not: {
    description: `The goal ${goal} beside the member ${member}.`,
    properties: {
      goal: {
        description: "The goal.",
        properties: { [goal]: { description: `The member ${goal}.` } },
        required: [goal],
        unevaluatedProperties: false,
      },
      [member]: { description: `The member ${member}.` },
    },
    required: ["goal", member],
  },
});

// Two members a scene never gives together.
const apart = (one: string, other: string): Schema => ({
  description: `No member ${other} beside the member ${one}.`,
  not: {
    description: `The members ${one} and ${other} together.`,
    properties: {
      [one]: { description: `The member ${one}.` },
      [other]: { description: `The member ${other}.` },
    },
    required: [one, other],
  },
});

// A box beside the member that holds no item of a form.
const boxHolds = (member: string, description: string, item: Schema): Schema => ({
  description,
  not: {
    description: `The member ${member} with a box that holds such an item.`,
    properties: {
      [member]: { description: `The member ${member}.` },
      box: { description: "The box.", contains: item },
    },
    required: [member, "box"],
  },
});

// The member that says what a scene is: a chain, rule cards, a walk or a letter.
const one = (member: string, description: string): Schema => ({
  description,
  properties: { [member]: { description: `The member ${member}.` } },
  required: [member],
});

// Whether a box of the chain, a turned box or a card is of a form.
const writes = (description: string, item: Schema): Schema => {
  const holds = (name: string): Schema => ({
    [name]: { description: "Its items.", contains: item },
  });
  return {
    description,
    anyOf: [
      {
        description: "On a box of the chain.",
        properties: {
          chain: {
            description: "The chain.",
            properties: { ...holds("ops"), tiles: { description: "Its tiles." } },
            required: ["ops"],
            unevaluatedProperties: false,
          },
        },
        required: ["chain"],
      },
      ...["turned", "box"].map((member) => ({
        description: `On an item of ${member}.`,
        properties: holds(member),
        required: [member],
      })),
    ],
  };
};

const steps = (description: string): Schema => ({
  description: `${description}, 1 to ${maxSteps}.`,
  type: "integer",
  minimum: 1,
  maximum: maxSteps,
});

const places = maxOps + 1;
const things = thingsSchema();

/** The kind's scene schema, assembled from its parts. */
export function exprSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind expr",
    description:
      'A number machine, rule cards, a walk along arrows or a letter in place of a number, by one member. A number machine: the chain from the left, tiles and boxes in turn, each box adding or taking away a number, multiplying or dividing by one, doubling or halving; the machine turned round, a box under each box; the row of options of number cards and operation cards; the numbers a fork\'s option lays in the tile in; and at most one goal: the number of a tile left to fill, asked or empty, what the box asked does, the turned machine filled, or every empty tile filled. A tile is the part "tile-<n>", a box "op-<n>", a turned box "turn-op-<n>", counted from the left. Rule cards and a walk: the things they draw; the cards and the row they start from, or the states and the start; the row of options of things, and strips beside rule cards; and at most one goal: which strip is the row after the steps, its length or a count of a thing, or where the walk stops. With a letter: a row, a wall or two machines whose boxes hold ones and letters, the numbers that may stand in the letter\'s place, and at most one goal: the letter\'s number, what a box holds, or the number it comes to. Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      chain: {
        description: `The chain: its boxes, and its tiles, one more than the boxes, a tile before each box and one after the last. The numbers given and the known boxes tell every tile, every number in or out of a box from ${minNumber} to ${maxNumber} and no division leaving something over; one tile or box at most is asked, by "?".`,
        type: "object",
        properties: {
          ops: {
            description:
              'The boxes, in order from the left: an operation, or "?" where it is asked.',
            type: "array",
            items: {
              description: "A box.",
              anyOf: [
                ref("What the box does.", "op"),
                { description: "The box asked.", const: "?" },
              ],
            },
            minItems: minOps,
            maxItems: maxOps,
          },
          tiles: {
            description:
              'The tiles, in order from the left, the tile in first and the tile out last: a number, "?" where it is asked, or null, empty.',
            type: "array",
            items: {
              description: "A tile.",
              anyOf: [
                ref("The number on the tile.", "number"),
                { description: "The tile asked.", const: "?" },
                { description: "An empty tile.", type: "null" },
              ],
            },
            minItems: minOps + 1,
            maxItems: places,
          },
        },
        required: ["ops", "tiles"],
        unevaluatedProperties: false,
      },
      letter: letterMember,
      turned: {
        description:
          "The machine turned round, read from the tile out back to the tile in: a box under each box, in order from the left, empty, null, or given, the opposite of the box above it.",
        type: "array",
        items: {
          description: "A turned box.",
          anyOf: [
            ref("What the turned box does.", "op"),
            { description: "An empty turned box.", type: "null" },
          ],
        },
        minItems: minOps,
        maxItems: maxOps,
      },
      box: {
        description: `The row of options, its items each once. Beside a chain, the cards a learner puts on a place or chooses, the numbers laid on a line and the operations on a line of their own under them, each in the order given, each its part, "box-15" for a number, "box-add-3" and "box-take-3" for "+3" and "-3", "box-times-3" and "box-divide-3" for "×3" and "÷3", "box-double" and "box-halve" for the boxes' words. Beside rule cards or a walk, things by their IDs, each its part "box-<id>", at most ${maxPut} a learner puts; beside rule cards, strips too, each the row a task's picture option draws, its part "box-a" for the first strip, "box-b" for the second. With a letter, number cards alone, each a number that may stand in its place.`,
        type: "array",
        items: {
          description: "A card, a thing or a strip.",
          anyOf: [ref("A card.", "card"), ref("A thing.", "thing-id"), ref("A strip.", "row")],
        },
        minItems: 1,
        maxItems: maxBox,
        uniqueItems: true,
      },
      suppose: {
        description: `The numbers a fork's option may lay in the tile in and run through the boxes, the move suppose, which no tap makes, each one the boxes keep whole and from ${minNumber} to ${maxNumber}; or true, on a chain of numbers to ${maxUnnamed}, any from 0 to the ten at or above the greatest number it tells, 20 at least. The tile in is asked or empty, and every box known. With a letter, the numbers a fork's option puts in its place, named.`,
        anyOf: [
          { description: "Whether the fork supposes the numbers of its range.", type: "boolean" },
          {
            description: "The numbers the fork supposes, each once.",
            type: "array",
            items: ref("A number.", "number"),
            minItems: 1,
            maxItems: maxBox,
            uniqueItems: true,
          },
        ],
      },
      goal: {
        description:
          "The goal, by one member. Of a chain: the number of a tile left to fill, asked or empty, by its part; what the box asked does, by its part; every turned box the opposite of its box; or every tile the scene leaves to fill holding its number. Of rule cards: which strip is the row after the steps, how long that row is, or how many of a thing it holds. Of a walk: where it stops after the hops.",
        type: "object",
        properties: {
          tile: {
            description:
              "A tile left to fill, asked or empty, by its part; with a letter, a box the scene neither gives nor tells, whose number the key is.",
            type: "string",
            pattern: letterPart,
          },
          op: {
            description: "The box asked, by its part.",
            type: "string",
            pattern: `^op-[1-${maxOps}]$`,
          },
          ...letterGoalMembers,
          turned: { description: "Every turned box filled with its opposite.", const: true },
          run: { description: "Every empty tile filled with its number.", const: true },
          after: {
            description: `Of rule cards, which strip of the row of options is the row after so many steps, 1 to ${maxSteps}; of a walk, which thing of the box it stops at after so many hops.`,
            type: "integer",
            minimum: 1,
            maximum: maxHops,
          },
          length: steps("How many things the row holds after so many steps"),
          count: {
            description: "How many of a thing the row holds after so many steps.",
            type: "object",
            properties: {
              thing: ref("The thing counted.", "thing-id"),
              after: steps("The steps"),
            },
            required: ["thing", "after"],
            unevaluatedProperties: false,
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
      things: things.things,
      rules: {
        description: `Rule cards: each turns one thing into one to ${maxTo}, and a step turns every thing of the row at once, a thing no card names staying; the row the cards start from. A learner writes each row again underneath with the move put.`,
        type: "object",
        properties: {
          cards: {
            description: `The cards, ${minCards} to ${maxCards}, each changing a thing no other card changes.`,
            type: "array",
            items: {
              description: "A card.",
              type: "object",
              properties: {
                from: ref("The thing the card changes.", "thing-id"),
                to: {
                  description: "The things it turns into, in their order.",
                  type: "array",
                  items: ref("A thing.", "thing-id"),
                  minItems: 1,
                  maxItems: maxTo,
                },
              },
              required: ["from", "to"],
              unevaluatedProperties: false,
            },
            minItems: minCards,
            maxItems: maxCards,
          },
          row: {
            description: `The row the cards start from, 1 to ${maxStart} things, the first from the left first.`,
            type: "array",
            items: ref("A thing.", "thing-id"),
            minItems: 1,
            maxItems: maxStart,
          },
        },
        required: ["cards", "row"],
        unevaluatedProperties: false,
      },
      walk: {
        description:
          "A walk along arrows: its states, each a thing with one arrow out to another, round a ring or with a tail into it, every one reached from the start; the walker hops along the arrows with the move hop.",
        type: "object",
        properties: {
          states: {
            description: `The states, ${minStates} to ${maxStates}, in the order the walk is drawn round, each a thing once.`,
            type: "array",
            items: {
              description: "A state.",
              type: "object",
              properties: {
                thing: ref("Its thing.", "thing-id"),
                to: ref("The thing of the state its arrow points to, another state.", "thing-id"),
              },
              required: ["thing", "to"],
              unevaluatedProperties: false,
            },
            minItems: minStates,
            maxItems: maxStates,
          },
          start: ref("The thing of the state the walk starts at.", "thing-id"),
        },
        required: ["states", "start"],
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      one("chain", "A number machine."),
      one("rules", "Rule cards."),
      one("walk", "A walk along arrows."),
      one("letter", "A letter in place of a number."),
    ],
    dependentRequired: { rules: ["things"], walk: ["things"] },
    allOf: [
      {
        description: "A goal of a tile of a chain needs the box, which holds its answer.",
        anyOf: [
          one("letter", "A letter, whose boxes' numbers no card need hold."),
          goalNeeds("tile", "box", "A goal of a tile needs the box."),
        ],
      },
      goalNeeds("op", "box", "A goal of a box needs the box, which holds its answer."),
      goalNeeds("turned", "turned", "A goal of the turned machine needs it."),
      goalNeeds("length", "rules", "A goal of a row's length needs rule cards."),
      goalNeeds("count", "rules", "A goal of a count of a thing needs rule cards."),
      goalNeeds("after", "box", "A goal of where a row or a walk ends needs the box."),
      goalNeeds(
        "length",
        "box",
        "A goal of a row's length needs the box the rows are written from.",
      ),
      goalNeeds("count", "box", "A goal of a count needs the box the rows are written from."),
      {
        description: `Rule cards ask at most ${maxSteps} steps of the goal after.`,
        not: {
          description: "Rule cards with a goal after past their steps.",
          properties: {
            rules: { description: "The member rules." },
            goal: {
              description: "The goal.",
              properties: {
                after: { description: "Past the steps.", type: "integer", minimum: maxSteps + 1 },
              },
              required: ["after"],
              unevaluatedProperties: false,
            },
          },
          required: ["rules", "goal"],
        },
      },
      boxHolds("walk", "A walk's box holds no strip.", {
        description: "A strip.",
        type: "array",
      }),
      boxHolds("chain", "A chain's box holds cards alone.", {
        description: "A thing that is no card, or a strip.",
        anyOf: [
          {
            description: "A thing's ID that is no card's word.",
            $ref: "#/$defs/thing-id",
            not: ref("A card.", "card"),
          },
          { description: "A strip.", type: "array" },
        ],
      }),
      ...["op", "turned", "run"].map((goal) =>
        goalNeeds(goal, "chain", `The goal ${goal} needs a chain.`),
      ),
      ...["rules", "walk"].map((mode) => goalApart("tile", mode)),
      {
        description: "A chain's goal of a tile names one of its tiles.",
        not: {
          description: "A chain with a goal of a box it does not have.",
          properties: {
            chain: { description: "The member chain." },
            goal: {
              description: "The goal.",
              properties: {
                tile: {
                  description: "No tile of a chain.",
                  not: {
                    description: "A tile of a chain.",
                    type: "string",
                    pattern: `^tile-[1-${places}]$`,
                  },
                },
              },
              required: ["tile"],
              unevaluatedProperties: false,
            },
          },
          required: ["chain", "goal"],
        },
      },
      ...["letter", "expr"].map((goal) =>
        goalNeeds(goal, "letter", `The goal ${goal} needs a letter.`),
      ),
      ...["things", "turned"].map((member) => apart("letter", member)),
      goalApart("after", "letter"),
      boxHolds("letter", "With a letter the box holds numbers alone.", {
        description: "No number.",
        not: { description: "A number.", type: "integer" },
      }),
      {
        description: "With a letter a fork names its numbers.",
        not: {
          description: "A letter with a fork of its range.",
          properties: {
            letter: { description: "The member letter." },
            suppose: { description: "The range, or none.", type: "boolean" },
          },
          required: ["letter", "suppose"],
        },
      },
      apart("chain", "things"),
      ...["rules", "walk"].flatMap((mode) => [apart(mode, "turned"), apart(mode, "suppose")]),
      goalApart("after", "chain"),
      {
        description:
          'A double or a half is written one way in a scene, by its word or as "×2" and "÷2".',
        not: {
          description: "Both ways in one scene.",
          allOf: [
            writes("By its word.", { description: "A word.", enum: [...opWords] }),
            writes("By its sign.", { description: "Its sign and 2.", enum: ["×2", "÷2"] }),
          ],
        },
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      ...things.defs,
      expr: exprDef,
      number: {
        description: `A number a tile holds, from ${minNumber} to ${maxNumber}.`,
        type: "integer",
        minimum: minNumber,
        maximum: maxNumber,
      },
      op: {
        description: `An operation: "+1" to "+${maxStep}" adds, "-1" to "-${maxStep}" takes away, the sign always written; "×${minFactor}" to "×${maxFactor}" multiplies and "÷${minFactor}" to "÷${maxFactor}" divides; "${opWords[0]}" doubles and "${opWords[1]}" halves, the panel writing each in the interface's words.`,
        anyOf: [
          {
            description: "A box that adds or takes away.",
            type: "string",
            pattern: opPattern.source,
          },
          {
            description: "A box that multiplies or divides.",
            type: "string",
            pattern: factorPattern.source,
          },
          { description: "A box that doubles or halves.", enum: [...opWords] },
        ],
      },
      card: {
        description: "A card of the row of options: a number, or an operation.",
        anyOf: [ref("A number card.", "number"), ref("An operation card.", "op")],
      },
      choice: {
        description:
          "What a tap on the row of options chooses: a card beside a chain; a thing by its ID, or a strip by its letter, beside rule cards or a walk.",
        anyOf: [ref("A card.", "card"), ref("A thing's ID or a strip's letter.", "thing-id")],
      },
      place: {
        description:
          'A place to fill, by its part: a tile the scene leaves empty or asks, "tile-<n>"; the box asked, "op-<n>"; an empty turned box, "turn-op-<n>".',
        type: "string",
        pattern: `^(tile-[1-${places}]|op-[1-${maxOps}]|turn-op-[1-${maxOps}])$`,
      },
      move: {
        description:
          "A card put on a place, a tap on the place and then on the card; a tap on an item of the box with no place chosen; a number supposed in the tile in, which no tap makes; a thing put at the end of the row being written; a hop along the arrow; or, with a letter, a box named, two boxes added, a machine's next box made, or a number put in the letter's place.",
        oneOf: [
          ...letterMoves,
          {
            description:
              "A card of the box put on a place, in place of the one there: a number on a tile, an operation on a box.",
            type: "object",
            properties: {
              fill: {
                description: "The place and the card.",
                type: "object",
                properties: {
                  at: ref("The place.", "place"),
                  card: ref("The card.", "card"),
                },
                required: ["at", "card"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
          },
          {
            description:
              "A tap on an item of the box with no place chosen: the one chosen tapped again is let go.",
            type: "object",
            properties: { choose: ref("The item.", "choice") },
            required: ["choose"],
          },
          {
            description:
              "A number laid in the tile in and run through the boxes, as a fork's option shows it; the next move clears it.",
            type: "object",
            properties: {
              suppose: {
                description: "The number.",
                type: "object",
                properties: { number: ref("The number in the tile in.", "number") },
                required: ["number"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description:
              "A thing of the box put at the end of the row being written, or at the start of a new row once the one above is written whole; or a number put in place of the letter.",
            type: "object",
            properties: {
              put: {
                description: "The thing or the number.",
                oneOf: [
                  {
                    description: "The thing.",
                    type: "object",
                    properties: { thing: ref("The thing put.", "thing-id") },
                    required: ["thing"],
                  },
                  letterPut,
                ],
                unevaluatedProperties: false,
              },
            },
            required: ["put"],
          },
          {
            description: "A hop of the walker along the arrow out of the state it stands at.",
            type: "object",
            properties: {
              hop: {
                description: "Nothing: the arrow is the state's.",
                type: "object",
                unevaluatedProperties: false,
              },
            },
            required: ["hop"],
          },
        ],
      },
      state: {
        description:
          "Of a chain, the cards put on places, and on a scene that names the supposition the number supposed; of rule cards, the rows written; of a walk, the hops made; and the item of the box chosen; with a letter, the box named, what the boxes made hold and the number put.",
        type: "object",
        properties: {
          filled: {
            description:
              "The cards put on places, by the places' parts, along the chain from the left and then along the turned machine; empty where none is.",
            type: "object",
            propertyNames: ref("A place.", "place"),
            additionalProperties: ref("The card on it.", "card"),
            maxProperties: maxToFill,
          },
          chosen: {
            description: "The item chosen, or null where none is.",
            anyOf: [ref("The item.", "choice"), { description: "None.", type: "null" }],
          },
          supposed: {
            description:
              "On a scene that names the supposition, the number supposed in the tile in, or null where none is.",
            anyOf: [ref("The number.", "number"), { description: "None.", type: "null" }],
          },
          rows: {
            description:
              "The rows written under the row the cards start from, the first step's first, each but the last written whole; none where none is.",
            type: "array",
            items: ref("A row written.", "row"),
            maxItems: maxSteps,
          },
          hops: {
            description: `The hops the walker has made from the start, 0 to ${maxHops}.`,
            type: "integer",
            minimum: 0,
            maximum: maxHops,
          },
          ...letterState,
        },
        oneOf: [
          one("filled", "A state of a chain."),
          one("rows", "A state of rule cards."),
          one("hops", "A state of a walk."),
          one("built", "A state with a letter."),
        ],
        dependentRequired: {
          filled: ["chosen"],
          rows: ["chosen"],
          hops: ["chosen"],
          supposed: ["filled"],
          named: ["built"],
          put: ["built"],
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the number of the tile a goal names, or what the box asked does, its sign the operation's, -3 for \"-3\", read off the scene, or the part of its card where it multiplies, divides, doubles or halves; the length of a row or the count of a thing after the steps; the part of the row of options that holds the strip or the thing a row or a walk ends at; the fewest moves to the turned machine or every empty tile filled; with a letter, its number or a box's, or a box's ones and letters; or unreachable, where no moves reach it.",
        oneOf: [
          {
            description:
              "A whole number: a tile's number, an operation's signed number, a row's length, a count, or the fewest moves.",
            type: "integer",
            minimum: -maxStep,
            maximum: Number.MAX_SAFE_INTEGER,
          },
          {
            description:
              "The part of the row of options that holds the card of the box asked where it multiplies, divides, doubles or halves, or the strip or the thing a row or a walk ends at, the one ID of the key.",
            type: "array",
            items: {
              description: 'A part of the box, "box-<id>" or "box-<letter>".',
              type: "string",
              pattern: `^box-${idPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          letterKey,
          {
            description: "No state of the scene's state graph meets the goal.",
            const: "unreachable",
          },
        ],
      },
    },
  };
}
