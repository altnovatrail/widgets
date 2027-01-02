// The JSON Schema 2020-12 of the kind balance: its root a scene, and under $defs a move, a state
// and the form of a scene's key, with the parts they share. It follows the conventions of the
// module format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene
// that the kind refuses for a reason a schema cannot say — a thing the scene does not name, a thing
// twice on a pan, a pan's numbers past their sum, balances no weights fit, balls weighed unlike
// balls, things asked whose number the balances leave open, an answer the options lack, a chain the
// steps leave open, words of an option the scene lacks, places past its things, rows that tell no
// shape one at a time, a count the balances leave open, an answer the box lacks, a pan that only
// takes away, more things asked on a pan than half of those alike, a shape that stands on the rows
// more often than another where their sum is shared, weighings made that no thing fits, groups that no
// whole numbers level on a beam — may still
// match it.
import { untoldKeySchema } from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import {
  idPattern,
  lookForms,
  maxIdLength,
  maxLetter,
  maxWords,
  pictures,
} from "../line/things.js";
import { alikeGoals, maxAlike } from "./alike.js";
import { alikeGoalSchemas, alikeMoves, alikeSchema, alikeState } from "./alikeSchema.js";
import { leverGoals } from "./lever.js";
import { leverGoalSchemas, leverMoves, leverSchema, leverState } from "./leverSchema.js";
import {
  extremes,
  maxBalances,
  maxBox,
  maxCount,
  maxHalves,
  maxItems,
  maxNumber,
  maxOptions,
  maxPlaces,
  maxRowCount,
  maxRowNumber,
  maxShared,
  maxThings,
  minBox,
  minJoined,
  minPlaces,
  minShared,
  minThings,
  minThingsChosen,
  odds,
  orders,
  tilts,
  weighings,
  words,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.23";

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

// A term of a row taken away, which a pan that adds another may hold beside a box.
const minus = (description: string): Schema => ({ description, const: true });

const boxNumber = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxRowNumber,
});

const number = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxBalances,
});

// The goals of a weighing of the learner's own, and those of a beam, by their names under $defs.
const alikeForms = alikeGoals.map((goal) => `${goal}-goal`);
const leverForms = leverGoals.map((goal) => `${goal}-goal`);

// A scene whose goal is of the forms named, as a condition on the root.
const goalOf = (description: string, ...forms: readonly string[]): Schema => ({
  properties: {
    goal: {
      description,
      anyOf: forms.map((form) => ({ description: `A goal ${form}.`, $ref: `#/$defs/${form}` })),
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
});

// The rows a state of the new row names, each once.
const rowsList = (description: string, most = maxBalances): Schema => ({
  description,
  type: "array",
  items: number("A row."),
  maxItems: most,
  uniqueItems: true,
});

// An item taken away, as a condition on it.
const taken: Schema = {
  description: "Taken away.",
  properties: { minus: { description: "Taken away.", const: true } },
  required: ["minus"],
};

// A scene that gives a member, or does not, as a condition on the root.
const has = (member: string, description: string): Schema => ({
  description,
  properties: { [member]: { description } },
  required: [member],
});
const lacks = (member: string, description: string): Schema => ({
  description,
  not: { properties: { [member]: { description } }, required: [member] },
});

// A scene whose goal asks no count, and one whose box stands beside rows, or none, as conditions on
// the root: the box of a count stands beside balances of things.
const noCount: Schema = {
  description: "No goal of a count.",
  not: goalOf("A goal of a count.", "count-goal"),
};
const rowsBox = (description: string): Schema => ({
  description,
  allOf: [has("box", "The box."), noCount],
});
const noRowsBox = (description: string): Schema => ({
  description,
  anyOf: [lacks("box", "No box."), goalOf("A goal of a count.", "count-goal")],
});

const thingCount = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxCount,
});

// The members of a scene that stand beside its things and balances, with them.
const besideBalances = [
  ...["things", "balances", "options", "moves", "fixed", "box"],
  ...["words", "order", "suppose", "join"],
];

// A scene whose one member stands in place of things and balances, its goal one of its own.
const inPlace = (member: string, description: string, forms: readonly string[]): Schema => ({
  ...has(member, description),
  allOf: [
    {
      description: "No member of balances the scene lays.",
      not: {
        description: "One of them.",
        anyOf: besideBalances.map((name) => has(name, `The member ${name}.`)),
      },
    },
    {
      description: "A goal of its own, or none.",
      anyOf: [lacks("goal", "No goal."), goalOf("Such a goal.", ...forms)],
    },
  ],
});

// Two members a scene never gives together.
const apart = (a: string, b: string, description: string): Schema => ({
  description,
  not: {
    properties: {
      [a]: { description: `The member ${a}.` },
      [b]: { description: `The member ${b}.` },
    },
    required: [a, b],
  },
});

// An item of a pan, a thing or a number, closed at its place, with what more it holds.
const panItem = (description: string, more: Schema): Schema => ({
  description,
  anyOf: [
    { description: "A thing.", $ref: "#/$defs/item" },
    { description: "A number.", $ref: "#/$defs/number" },
  ],
  ...more,
  unevaluatedProperties: false,
});

// A balance, closed at its place, whose pans are as given.
const balanceWith = (description: string, pans: Schema): Schema => ({
  description,
  $ref: "#/$defs/balance",
  ...pans,
  unevaluatedProperties: false,
});

// A scene whose goal's things hold an item of a form, as a condition on the root.
const onAsked = (description: string, item: Schema): Schema => ({
  properties: {
    goal: {
      description,
      $ref: "#/$defs/weight-goal",
      properties: { weight: { description: "The things asked.", contains: item } },
      required: ["weight"],
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
});

// A number past the most of a scene whose balances move.
const pastNumber = (): Schema =>
  panItem("A number past what a pan holds.", {
    properties: { number: { description: `Past ${maxNumber}.`, minimum: maxNumber + 1 } },
    required: ["number"],
  });

// A scene that lays the place of a new row, as a condition on the root.
const joins: Schema = {
  description: "The place of a new row.",
  properties: { join: { description: "The place of a new row.", enum: [true, "less", "share"] } },
  required: ["join"],
};

// A scene that supposes what one of each shape comes to together, as a condition on the root.
const supposesTogether: Schema = {
  description: "One of each together supposed.",
  properties: { suppose: { description: "So supposed.", const: "together" } },
  required: ["suppose"],
};

// A scene some pan of whose balances holds an item of a form, as a condition on the root.
const onSomePan = (description: string, item: Schema): Schema => ({
  description,
  properties: {
    balances: {
      description: "The balances.",
      contains: {
        description: "A balance with such an item.",
        allOf: [{ description: "A balance.", $ref: "#/$defs/balance" }],
        anyOf: (["left", "right"] as const).map((side) => ({
          description: `Its ${side} pan holds one.`,
          properties: { [side]: { description: `The ${side} pan.`, contains: item } },
          required: [side],
        })),
        unevaluatedProperties: false,
      },
    },
  },
  required: ["balances"],
});

// A scene whose every pan holds at most so many of a thing, as a condition on the root.
const countsUpTo = (most: number, description: string): Schema => {
  const side = (name: string): Schema => ({
    description: `The ${name} pan.`,
    items: panItem("An item.", {
      properties: { count: { description: `At most ${most}.`, maximum: most } },
    }),
  });
  return {
    description,
    properties: {
      balances: {
        description: "The balances.",
        items: balanceWith("A balance.", {
          properties: { left: side("left"), right: side("right") },
        }),
      },
    },
  };
};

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
      "Things, each by an ID of its own; balances, each with things on its two pans and which pan is lower or that it is level; the options a tap chooses the answer among, with their words, the row of the chain a tap fills and a supposition, the moves a learner makes on the balances, or the row of options of numbers beside rows of shapes, each a level balance, with a supposition or the place of a new row they are joined into, where a thing may be a small letter, or beside balances asked a count, with moves or none; and at most one goal: which thing is the heaviest or the lightest, the row of the chain heaviest first, which ball of like balls is heavier or lighter than the rest, how many of one thing weigh as much as some things, which number some things stand for, or one of each of them together, the shapes' numbers written, or the shapes the new row holds, where the pans of a scene of moves or of the box, and the things a number asks, may hold numbers, each a weight of its own; or things alike that the learner weighs, or two groups on a beam whose pivot is at the mean of all, in place of things and balances. Under $defs, a move and a state of the kind, and the form of a scene's key.",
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
      fixed: {
        description:
          'Whether the balances stay as laid, so that a swap, the scene\'s one move, lays only on the pan of the "?" of a goal of a count; false where left out.',
        type: "boolean",
      },
      box: {
        description: `The row of options of numbers, in place of options, in the order shown, each once: ${minBox} to ${maxBox} numbers, each the part "number-<n>". A tap on one answers which number some shapes stand for, or writes it in a shape chosen; or, beside balances asked a count, how many. There a scene may give moves too, and a tap on a number then changes no state.`,
        type: "array",
        items: boxNumber("A number."),
        minItems: minBox,
        maxItems: maxBox,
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
          'Whether a tap on a thing\'s option supposes it the heaviest, or the lightest, by the goal, as a fork plays it, where each balance whose step puts another thing over it, or under it, breaks the supposition; beside a box, whether a fork\'s option supposes a shape or a number taken off one side of a row, which tips it, or, "number", a shape\'s number, a number of the box, which breaks each row it does not keep level, or, "together", beside the place of a new row and under the goal together, what one of each shape comes to, a number of the box, which the new row holds against its own number; beside moves and a box, whether some of a thing are supposed taken off one pan of a balance or put on it, which tips it. It changes the state alone; false where left out.',
        oneOf: [
          { description: "Whether a thing, or a take, is supposed.", type: "boolean" },
          { description: "A shape's number is supposed, beside a box.", const: "number" },
          {
            description: "One of each together is supposed, beside a new row.",
            const: "together",
          },
        ],
      },
      join: {
        description: `Whether the scene lays the place of a new row between its rows and the "?" row, the part "sum", with the button "Half", the part "halve": beside a box of ${minJoined} rows or more, each shapes added on its left and numbers added on its right. A tap on a row adds it to the new row, and a second takes it out; the button takes half of the new row where its every count and number is even, and where they are not gives every half taken back; and a tap on a row takes it off the half, a second gives it back. All the rows together hold at most ${maxItems} shapes, ${maxRowCount} of each and ${maxRowNumber}. "less", a row less a row: the first row tapped is the new row, and tapped again leaves it empty; any other row it holds whole comes off it, with no half before, and off already goes back; and the button, there "Share", the part "share", leaves one of the one shape left, with its share of the number, and once more gives the share back. "share", the sum of the rows shared: rows are added as before, each shape on all the rows together as often as the others, ${minShared} to ${maxShared} times; the button is "Share", which shares the new row by how often each shape stands in it, where they stand there equally often, so that one of each is left, and once more gives the share back; and a tap on a row then takes it off that one of each. No number is written in a shape beside a new row, and nothing supposed but one of each together. False where left out.`,
        oneOf: [
          { description: "Whether rows are added in it, and halved.", type: "boolean" },
          { description: "A row comes off a row in it.", const: "less" },
          { description: "Rows are added in it, and their sum shared.", const: "share" },
        ],
      },
      goal: {
        description:
          "What the balances are asked: which thing is the heaviest or the lightest, the row of the chain, which ball of like balls is heavier or lighter than the rest, how many of one thing weigh as much as some things, which number some things stand for, or one of each of them together, the shapes' numbers written, or the shapes the new row holds; or, of a weighing of the learner's own, things laid on the pans, how many can still be the one, the one found, whether it is lighter or heavier, which can still be the one, or how many things so many weighings serve.",
        $ref: "#/$defs/goal",
        unevaluatedProperties: false,
      },
      alike: alikeSchema,
      lever: leverSchema,
    },
    dependentRequired: { words: ["options"], order: ["options"] },
    allOf: [
      {
        description:
          "Things and balances with what stands beside them, things alike with what their weighing is asked, or a beam with what it is asked.",
        anyOf: [
          {
            description: "Things and balances.",
            properties: {
              things: { description: "The things." },
              balances: { description: "The balances." },
            },
            required: ["things", "balances"],
            not: {
              description: "What a weighing of the learner's own takes, or a beam.",
              anyOf: [
                has("alike", "Things alike."),
                has("lever", "A beam."),
                goalOf("A goal of either.", ...alikeForms, ...leverForms),
              ],
            },
          },
          inPlace("alike", "Things alike alone.", alikeForms),
          inPlace("lever", "A beam alone.", leverForms),
        ],
      },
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
        description: "A supposition stands beside options or a box.",
        anyOf: [
          lacks("suppose", "No supposition."),
          has("options", "The options."),
          has("box", "The box."),
        ],
      },
      {
        description: "A term is taken away only on a row beside a box.",
        anyOf: [
          rowsBox("The box beside rows."),
          {
            description: "No term taken away.",
            not: onSomePan(
              "A term taken away.",
              panItem("An item taken away.", {
                properties: { minus: { description: "Taken away.", const: true } },
                required: ["minus"],
              }),
            ),
          },
        ],
      },
      {
        description: `A row beside a box or of numbers holds at most ${maxRowCount} of a thing.`,
        anyOf: [
          {
            description: "No box beside rows and no number.",
            allOf: [
              noRowsBox("No box beside rows."),
              {
                description: "No number on a pan.",
                not: onSomePan(
                  "A number on a pan.",
                  panItem("A number.", {
                    properties: { number: { description: "Its number." } },
                    required: ["number"],
                  }),
                ),
              },
            ],
          },
          countsUpTo(maxRowCount, `Each pan at most ${maxRowCount} of a thing.`),
        ],
      },
      {
        description: "A letter stands for a thing only on a row beside a box.",
        anyOf: [
          rowsBox("The box beside rows."),
          {
            description: "No letter alone.",
            properties: {
              things: {
                description: "The things.",
                additionalProperties: {
                  description: "A thing that is no letter alone.",
                  $ref: "#/$defs/thing",
                  not: { description: "A letter alone.", $ref: "#/$defs/letter" },
                  unevaluatedProperties: false,
                },
              },
            },
          },
        ],
      },
      {
        description: "One of each together is supposed under its goal, beside a sum of rows.",
        anyOf: [
          { description: "No such supposition.", not: supposesTogether },
          {
            ...goalOf("The goal of one of each together.", "together-goal"),
            description: "The goal and the place of a new row that rows are added into.",
            allOf: [
              {
                description: "The place.",
                properties: { join: { description: "Rows added.", enum: [true, "share"] } },
                required: ["join"],
              },
            ],
          },
        ],
      },
      {
        description: "A shape's number is supposed from a box.",
        anyOf: [
          {
            description: "No supposition of a number.",
            not: {
              properties: { suppose: { description: "A number supposed.", const: "number" } },
              required: ["suppose"],
            },
          },
          rowsBox("The box beside rows the number is supposed from."),
        ],
      },
      {
        description: "A supposition beside a box asked a count needs moves.",
        anyOf: [
          {
            description: "No supposition.",
            not: {
              properties: { suppose: { description: "A supposition.", const: true } },
              required: ["suppose"],
            },
          },
          lacks("box", "No box."),
          noCount,
          has("moves", "The moves."),
        ],
      },
      {
        description: "Balances stay as laid only under a goal of a count, the swap its one move.",
        anyOf: [
          {
            description: "Balances that change.",
            not: {
              properties: { fixed: { description: "Balances that stay.", const: true } },
              required: ["fixed"],
            },
          },
          {
            ...goalOf("A goal of a count.", "count-goal"),
            description: "A goal of a count and the swap alone.",
            allOf: [
              {
                description: "The swap alone.",
                properties: { moves: { description: "The swap.", const: ["swap"] } },
                required: ["moves"],
              },
            ],
          },
        ],
      },
      {
        description: "Things asked that stay, a step on the way, need moves.",
        anyOf: [
          {
            description: "No goal that keeps some of the things asked.",
            not: {
              properties: {
                goal: {
                  description: "A goal that keeps some of the things asked.",
                  $ref: "#/$defs/count-goal",
                  properties: { beside: { description: "The things that stay." } },
                  required: ["beside"],
                  unevaluatedProperties: false,
                },
              },
              required: ["goal"],
            },
          },
          has("moves", "The moves that reach the step."),
        ],
      },
      {
        description: "A supposition beside options needs the goal of the heaviest or the lightest.",
        anyOf: [
          {
            description: "No supposition.",
            not: {
              properties: { suppose: { description: "A supposition.", const: true } },
              required: ["suppose"],
            },
          },
          has("box", "A box, beside which a supposition takes off a shape or a number."),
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
      apart(
        "options",
        "moves",
        "Options or moves, not both: a tap chooses the answer, or the learner changes the balances.",
      ),
      apart("box", "options", "A box or options, not both."),
      {
        description: "A box beside moves only where the goal asks a count.",
        anyOf: [
          apart("box", "moves", "A box or moves, not both."),
          goalOf("A goal of a count.", "count-goal"),
        ],
      },
      {
        description: "A goal of a count needs moves or a box.",
        anyOf: [
          noCount,
          has("moves", "The moves that reach the count."),
          has("box", "The box whose number answers it."),
        ],
      },
      {
        description: "One of each together is asked beside a box of rows.",
        anyOf: [
          {
            description: "No such goal.",
            not: goalOf("A goal of one of each together.", "together-goal"),
          },
          rowsBox("The box whose number answers it."),
        ],
      },
      {
        description: "A goal of a number needs moves or a box.",
        anyOf: [
          {
            description: "No goal of a number.",
            not: goalOf("A goal of a number.", "weight-goal"),
          },
          has("moves", "The moves that reach the number."),
          has("box", "The box whose number answers it."),
        ],
      },
      {
        description:
          "Rows are joined beside a box of rows, with nothing supposed but one of each together and no number written.",
        anyOf: [
          { description: "No place of a new row.", not: joins },
          {
            description: "The box beside rows to be joined.",
            allOf: [
              rowsBox("The box beside rows."),
              {
                description: "Nothing supposed but one of each together.",
                properties: {
                  suppose: { description: "No other supposition.", enum: [false, "together"] },
                },
              },
              {
                description: "No goal of the shapes' numbers.",
                not: goalOf("A goal of the shapes' numbers.", "values-goal"),
              },
              {
                description: "Rows of shapes on the left and numbers on the right.",
                properties: {
                  balances: {
                    description: "The rows.",
                    minItems: minJoined,
                    items: balanceWith("A row to be joined.", {
                      properties: {
                        left: {
                          description: "Shapes added.",
                          items: panItem("A shape added.", {
                            required: ["thing"],
                            properties: { thing: { description: "The shape." } },
                            not: taken,
                          }),
                        },
                        right: {
                          description: "Numbers added.",
                          items: panItem("A number added.", {
                            required: ["number"],
                            properties: { number: { description: "The number." } },
                            not: taken,
                          }),
                        },
                      },
                    }),
                  },
                },
              },
            ],
          },
        ],
      },
      {
        description: "A goal of the new row needs its place.",
        anyOf: [
          {
            description: "No goal of the new row.",
            not: goalOf("A goal of the new row.", "joined-goal"),
          },
          joins,
        ],
      },
      {
        description: `A number past ${maxNumber} lies only on a row beside a box.`,
        anyOf: [
          rowsBox("The box beside rows."),
          {
            description: "Numbers a pan of moves holds.",
            allOf: [
              { description: "On the pans.", not: onSomePan("A greater number.", pastNumber()) },
              {
                description: 'Beside the "?".',
                not: onAsked("A goal of a greater number.", pastNumber()),
              },
            ],
          },
        ],
      },
      {
        description: "A goal of the shapes' numbers needs a box.",
        anyOf: [
          {
            description: "No goal of the shapes' numbers.",
            not: goalOf("A goal of the shapes' numbers.", "values-goal"),
          },
          has("box", "The box whose numbers are written in the shapes."),
        ],
      },
      {
        description: "The rows beside a box are level.",
        anyOf: [
          noRowsBox("No box beside rows."),
          {
            description: "Level rows.",
            properties: {
              balances: {
                description: "The rows.",
                items: {
                  description: "A level row.",
                  properties: {
                    left: { description: "Its left side." },
                    right: { description: "Its right side." },
                    tilt: { description: "Level.", const: "level" },
                  },
                  unevaluatedProperties: false,
                },
              },
            },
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
        description: "Numbers on the pans need moves with no box, or a box beside rows.",
        anyOf: [
          {
            description: "Moves on the balances, with no box.",
            allOf: [has("moves", "The moves on the balances."), lacks("box", "No box.")],
          },
          rowsBox("The box beside rows."),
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
            ...goalOf(
              "A goal of a count, a number, the shapes' numbers, the new row, things alike or a beam.",
              "count-goal",
              "weight-goal",
              "together-goal",
              "values-goal",
              "joined-goal",
              ...alikeForms,
              ...leverForms,
            ),
            description:
              "A goal of a count, a number, the shapes' numbers, the new row, things alike or a beam.",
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
        description:
          "How a thing looks: a bead, a shape, a card with a number or a picture; on a row beside a box, or a small letter in place of a shape.",
        oneOf: [...lookForms(pictures), { description: "A letter.", $ref: "#/$defs/letter" }],
      },
      letter: {
        description:
          'A letter that stands for a number on the rows, as "x" of "x + y = 14", each letter one thing\'s.',
        type: "object",
        properties: {
          letter: {
            description: `The letter, 1 to ${maxLetter} characters, not only spaces.`,
            type: "string",
            minLength: 1,
            maxLength: maxLetter,
            pattern: "\\S",
          },
        },
        required: ["letter"],
        maxProperties: 1,
      },
      item: {
        description: `A thing on a pan, so many of it, at most ${maxRowCount} on a row beside a box or by numbers; on a row beside a box, taken away where minus.`,
        type: "object",
        properties: {
          thing: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
          count: {
            description: "How many of it lie on the pan; one where left out.",
            type: "integer",
            minimum: 1,
            maximum: maxCount,
          },
          minus: minus("The thing is taken away, as the circle of square − circle."),
        },
        required: ["thing"],
      },
      number: {
        description: `A number on a pan, a weight of its own, as many on a pan as the scene lays: a pan's numbers weigh as their sum, those it adds at most ${maxNumber} where the balances move and ${maxRowNumber} on a row beside a box. Only a scene of moves or of a box lays them; on a row beside a box, taken away where minus.`,
        type: "object",
        properties: {
          number: boxNumber("The number."),
          minus: minus("The number is taken away, as the 3 of square − 3."),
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
          'How many of one thing weigh as much as some things, which stand on a pan of their own against a "?". A state meets it where a level balance holds those things on one pan and only the thing counted on the other, or the pan of the "?" holds only the thing counted; the key is how many, the same on every such state. Where some of the things asked stay beside it, a step on the way, a state meets it where the pan of the "?" holds just those and the thing counted, and the key is how many that is. With a box and no moves, the number is read off the balances with no search, and a state meets it where that number of the box is chosen.',
        type: "object",
        properties: {
          count: { description: "The thing counted, by its ID.", $ref: "#/$defs/thing-id" },
          as: pan(
            'The things asked, on the pan against the "?", one of them at least another than the thing counted.',
          ),
          beside: pan(
            'Those of the things asked that stay on the pan of the "?" as the rest of them are weighed by the thing counted: a step on the way, in a scene of moves. None is the thing counted, and one thing asked at least is left.',
          ),
        },
        required: ["count", "as"],
      },
      "weight-goal": {
        description:
          'Which number some things stand for together, with the numbers beside them, as a row of shapes and numbers asks it of a shape or of "a star + 5", the things on a pan of their own against a "?". With moves, a state meets it where a level balance holds that pan on one side and only a number on the other, or the pan of the "?" holds only a number; the key is that number, the same on every such state. With a box, the number is read off the rows, each shape told by the first row with one shape unknown, or where none has one by rows joined, their sum, or else one row less another, shared into equal parts and a row taken off a part or a part off a row, and a state meets it where that number of the box is chosen.',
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
      "together-goal": {
        description:
          'What one of each thing of the scene comes to together, asked against a "?" beside a box of rows, each shapes added on its left and numbers on its right, every shape on all the rows together as often as the others. The number is read off the sum of every row, shared by how often each shape stands there, though no row or rows may tell a shape alone; a state meets it where that number of the box is chosen.',
        type: "object",
        properties: { together: { description: "One of each together.", const: true } },
        required: ["together"],
      },
      "values-goal": {
        description:
          'The shapes\' numbers written from the box, beside a "?" of the things on a pan of their own. A state meets it where one shape at least holds a number and each holds the number the rows tell, one at a time or joined, as a goal of a number reads them; the key is the fewest moves to it.',
        type: "object",
        properties: {
          values: pan('The things on the pan of the "?".'),
        },
        required: ["values"],
      },
      "joined-goal": {
        description:
          'The shapes the new row holds, so many of each and no other, as "one triangle, one circle and one square". A state meets it where the new row holds just those, whatever number they come to; the key is the fewest moves to it, or "unreachable". No number is chosen on such a scene.',
        type: "object",
        properties: {
          joined: pan("The shapes the new row holds, none taken away."),
        },
        required: ["joined"],
      },
      ...alikeGoalSchemas,
      ...leverGoalSchemas,
      goal: {
        description: "A goal, one of nineteen.",
        oneOf: [
          { description: "The heaviest or the lightest thing.", $ref: "#/$defs/which-goal" },
          { description: "The chain, heaviest first.", $ref: "#/$defs/order-goal" },
          { description: "The ball apart.", $ref: "#/$defs/odd-goal" },
          { description: "A count.", $ref: "#/$defs/count-goal" },
          { description: "A number.", $ref: "#/$defs/weight-goal" },
          { description: "One of each together.", $ref: "#/$defs/together-goal" },
          { description: "The shapes' numbers.", $ref: "#/$defs/values-goal" },
          { description: "The new row.", $ref: "#/$defs/joined-goal" },
          { description: "Things alike laid on the pans.", $ref: "#/$defs/laid-goal" },
          { description: "How many can still be the one.", $ref: "#/$defs/weighed-goal" },
          { description: "The one found.", $ref: "#/$defs/possible-goal" },
          { description: "Lighter or heavier.", $ref: "#/$defs/kind-goal" },
          { description: "Which it is, and lighter or heavier.", $ref: "#/$defs/told-goal" },
          { description: "Which can still be the one.", $ref: "#/$defs/still-goal" },
          { description: "How many things weighings serve.", $ref: "#/$defs/most-goal" },
          { description: "How many are in a group on a beam.", $ref: "#/$defs/group-goal" },
          { description: "How many for one of a group on a beam.", $ref: "#/$defs/per-goal" },
          { description: "The mean of all.", $ref: "#/$defs/mean-goal" },
          { description: "The distances on a beam.", $ref: "#/$defs/distances-goal" },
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
          "A pan of a state, its things by ID in UTF-16 order, then its numbers as one, their sum.",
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
          "A tap on an option, by its ID, or on a number of the box: the one chosen tapped again is let go; a move on the balances; a move of the box; a move of the learner's own weighing; or a move on a beam.",
        oneOf: [
          ...alikeMoves,
          ...leverMoves,
          {
            description: "A tap on an option, or on a number of the box.",
            type: "object",
            properties: {
              choose: {
                description: "The option, or the number.",
                anyOf: [option("The option."), boxNumber("The number.")],
              },
            },
            required: ["choose"],
          },
          {
            description:
              "A number of the box written in a shape, in every copy of it, in place of one written before.",
            type: "object",
            properties: {
              swap: {
                description: "The shape and the number.",
                type: "object",
                properties: {
                  shape: { description: "The shape, by its ID.", $ref: "#/$defs/thing-id" },
                  number: boxNumber("The number."),
                },
                required: ["shape", "number"],
                unevaluatedProperties: false,
              },
            },
            required: ["swap"],
          },
          {
            description: "One of a thing taken off both sides of a row beside the box, struck.",
            type: "object",
            properties: {
              take: {
                description: "The thing and the row.",
                type: "object",
                properties: {
                  thing: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
                  row: number("The row, counted from 1."),
                },
                required: ["thing", "row"],
                unevaluatedProperties: false,
              },
            },
            required: ["take"],
          },
          {
            description:
              "A row beside the box added to the new row, or taken out where it is in; once the new row is halved, taken off the half, or given back. Where a row comes off a row, the row the new one begins as, or a row taken off it or given back.",
            type: "object",
            properties: { join: number("The row, counted from 1.") },
            required: ["join"],
          },
          {
            description:
              "Half of the new row, whose every count and number is even, taken; where one is odd, every half taken given back.",
            type: "object",
            properties: { halve: { description: "Its half.", const: true } },
            required: ["halve"],
          },
          {
            description:
              "Where a row comes off a row, what is left of the new row, one shape, shared among its copies, so that one is left with its number; or where the sum of the rows is shared, the new row shared by how often each of its shapes stands in it. Shared already, the share given back.",
            type: "object",
            properties: { share: { description: "Its share.", const: true } },
            required: ["share"],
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
            description:
              "A thing supposed the heaviest, or the lightest, by the goal; beside a box, a thing or a number supposed taken off one side of a row, or what one of each shape comes to; or some of a thing supposed off one pan of a balance or put on it.",
            type: "object",
            properties: {
              suppose: {
                description: "The thing, or what is taken off.",
                oneOf: [
                  {
                    description: "The thing.",
                    type: "object",
                    properties: {
                      thing: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
                    },
                    required: ["thing"],
                  },
                  { description: "What is taken off.", $ref: "#/$defs/supposition" },
                  { description: "A shape's number.", $ref: "#/$defs/guess" },
                  { description: "What is taken off one pan.", $ref: "#/$defs/pan-take" },
                  { description: "What is put on one pan.", $ref: "#/$defs/pan-put" },
                  { description: "One of each together.", $ref: "#/$defs/together" },
                ],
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
            not: {
              description: "How many, which a move of several gives.",
              properties: { count: { description: "How many." } },
              required: ["count"],
            },
          },
          {
            description: "So many of a thing at once off both pans of a balance.",
            type: "object",
            properties: {
              off: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
              balance: number("The balance, counted from 1."),
              count: thingCount("How many of it come off each pan."),
            },
            required: ["off", "balance", "count"],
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
        description:
          "The option chosen, the balances as the learner's moves leave them, the learner's own weighings, or what the moves on a beam have made.",
        oneOf: [
          alikeState,
          leverState,
          {
            description:
              "The option or the number of the box chosen, and where the scene lays them, the row of the chain, the numbers written, what is taken off and the supposition.",
            type: "object",
            properties: {
              chosen: {
                description: "The option, or the number of the box, chosen, or null for none.",
                anyOf: [
                  option("The option."),
                  boxNumber("The number."),
                  { description: "None.", type: "null" },
                ],
              },
              values: {
                description:
                  "The number written in each shape, by its ID, in the scene's order of things.",
                type: "object",
                propertyNames: { description: "A shape.", $ref: "#/$defs/thing-id" },
                additionalProperties: boxNumber("The number written in it."),
                maxProperties: maxThings,
              },
              taken: {
                description:
                  'How many of each thing are taken off both sides, by row, "1" first, each thing in the scene\'s order; a row of none left out.',
                type: "object",
                propertyNames: {
                  description: "A row, counted from 1.",
                  pattern: `^(${Array.from({ length: maxBalances }, (_, i) => i + 1).join("|")})$`,
                },
                additionalProperties: {
                  description: "The things taken off the row.",
                  type: "object",
                  propertyNames: { description: "A thing.", $ref: "#/$defs/thing-id" },
                  additionalProperties: {
                    description: "How many of it.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxCount,
                  },
                  minProperties: 1,
                  maxProperties: maxItems,
                },
                maxProperties: maxBalances,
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
                description:
                  "The thing supposed, by its ID, or beside a box what is supposed taken off, or null for none.",
                anyOf: [
                  { description: "The thing.", $ref: "#/$defs/thing-id" },
                  { description: "What is taken off.", $ref: "#/$defs/supposition" },
                  { description: "A shape's number.", $ref: "#/$defs/guess" },
                  { description: "None.", type: "null" },
                ],
                unevaluatedProperties: false,
              },
            },
            required: ["chosen"],
            ...lacks("joined", "The new row, where the rows are joined."),
          },
          {
            description: "Where the rows are joined, the number of the box chosen and the new row.",
            type: "object",
            properties: {
              chosen: {
                description: "The number of the box chosen, or null for none.",
                anyOf: [boxNumber("The number."), { description: "None.", type: "null" }],
              },
              joined: {
                description: "The new row.",
                oneOf: [
                  {
                    description:
                      "The rows in the new row, how many times it was halved, and the rows taken off the half, none while it was not halved.",
                    type: "object",
                    properties: {
                      rows: rowsList("The rows in it, counted from 1, in order."),
                      halves: {
                        description: "How many times it was halved.",
                        type: "integer",
                        minimum: 0,
                        maximum: maxHalves,
                      },
                      off: rowsList("The rows off the half, counted from 1, in order."),
                    },
                    required: ["rows", "halves", "off"],
                  },
                  {
                    description:
                      "Where a row comes off a row: the row the new one begins as, the rows off it, and into how many equal parts the one shape left is shared, by the number of its copies, 1 for the whole. Where the sum of the rows is shared: the rows in the new one, the rows off one part, none while it is whole, and into how many equal parts it is shared.",
                    type: "object",
                    properties: {
                      rows: rowsList(
                        "The row it begins as, or the rows added, counted from 1, in order, or none.",
                      ),
                      off: rowsList("The rows off it, counted from 1, in order."),
                      shared: {
                        description: "Into how many equal parts it is shared.",
                        type: "integer",
                        minimum: 1,
                        maximum: maxRowCount,
                      },
                    },
                    required: ["rows", "off", "shared"],
                  },
                ],
                unevaluatedProperties: false,
              },
              supposed: {
                description:
                  "Where the scene lays such a supposition, what one of each shape is supposed to come to, or null.",
                anyOf: [
                  { description: "The number supposed.", $ref: "#/$defs/together" },
                  { description: "None.", type: "null" },
                ],
                unevaluatedProperties: false,
              },
            },
            required: ["chosen", "joined"],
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
              supposed: {
                description: "What is supposed off one pan or put on it, its count given, or null.",
                anyOf: [
                  {
                    description: "What is taken off.",
                    $ref: "#/$defs/pan-take",
                    properties: { count: { description: "How many of it." } },
                    required: ["count"],
                  },
                  {
                    description: "What is put on.",
                    $ref: "#/$defs/pan-put",
                    properties: { count: { description: "How many of it." } },
                    required: ["count"],
                  },
                  { description: "None.", type: "null" },
                ],
                unevaluatedProperties: false,
              },
            },
            required: ["balances"],
          },
        ],
      },
      supposition: {
        description:
          "A shape, by its ID, or a number, supposed taken off one side of a row beside the box, which tips the row, its other side lower.",
        type: "object",
        properties: {
          take: {
            description: "The shape, or the number.",
            anyOf: [{ description: "A shape.", $ref: "#/$defs/thing-id" }, boxNumber("A number.")],
          },
          from: { description: "The side.", enum: ["left", "right"] },
          row: number("The row, counted from 1."),
        },
        required: ["take", "from", "row"],
      },
      "pan-take": {
        description:
          "Some of a thing supposed taken off one pan of a level balance, which tips it, the other pan lower.",
        type: "object",
        properties: {
          take: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
          from: { description: "The pan.", enum: ["left", "right"] },
          balance: number("The balance, counted from 1."),
          count: thingCount("How many of it, one where a move leaves it out."),
        },
        required: ["take", "from", "balance"],
      },
      "pan-put": {
        description:
          "Some of a thing supposed put on one pan of a level balance, which tips it, that pan lower.",
        type: "object",
        properties: {
          put: { description: "The thing, by its ID.", $ref: "#/$defs/thing-id" },
          on: { description: "The pan.", enum: ["left", "right"] },
          balance: number("The balance, counted from 1."),
          count: thingCount("How many of it, one where a move leaves it out."),
        },
        required: ["put", "on", "balance"],
      },
      guess: {
        description:
          "A shape's number supposed, a number of the box beside the rows: it breaks each row that holds the shape and that, with it and every other shape's number as the rows tell it, is not level.",
        type: "object",
        properties: {
          shape: { description: "The shape, by its ID.", $ref: "#/$defs/thing-id" },
          number: boxNumber("The number supposed."),
        },
        required: ["shape", "number"],
      },
      together: {
        description:
          "What one of each shape is supposed to come to together, a number of the box: so many times as each stands in the new row, it is held against the new row's number.",
        type: "object",
        properties: { together: boxNumber("The number supposed.") },
        required: ["together"],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the part of the option of the thing the balances make the heaviest or the lightest, or of the ball apart; untold, where two sets of weights that fit every balance, or two balls, answer apart; the fewest moves to the row of the chain, to the shapes' numbers written or to the new row asked; the number of the box the rows tell; how many of a thing weigh as much as the things asked, or the number they stand for, the one measure of a goal of a count or a number; of things alike the learner weighs, the fewest moves that lay so many on each pan, how many can still be the one after a weighing, the fewest weighings that are sure whatever the balance answers, how many things so many weighings serve, or the parts of those that can still be the one; of a beam, how many are in a group, how many of one for one of the other, or the mean of all, read off the scene, and the fewest moves to the distances written; or unreachable, where no moves reach it.",
        oneOf: [
          // The search core's whole number — the fewest moves, or a number read off the rows — and
          // its unreachable.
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
          {
            description: "The parts of the things alike that can still be the one, in order.",
            type: "array",
            items: {
              description: 'A thing\'s part, "thing-<n>".',
              type: "string",
              pattern: `^thing-(${Array.from({ length: maxAlike }, (_, i) => i + 1).join("|")})$`,
            },
            minItems: 1,
            maxItems: maxAlike,
            uniqueItems: true,
          },
          untoldKeySchema,
        ],
      },
    },
  };
}
