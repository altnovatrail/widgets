// The JSON Schema 2020-12 of the kind sums: its root a scene, and under $defs a brick, a move, a
// state and the form of a scene's key. It follows the conventions of the module format's schemas,
// so that a validator in Go reads it as one in JavaScript does; a scene that the kind refuses for
// a reason a schema cannot say — a second "?", a given brick that is not the sum of the two under
// it, a line all given that misses its sum, a goal the figure does not answer or the box cannot
// meet — may still match it.
import type { Json } from "../../cores/kind.js";
import { maxSlots, shapeNames, shapes } from "./magic.js";
import { maxBox, maxSum } from "./scene.js";
import {
  boardPattern,
  maxBoards,
  maxDarts,
  maxLabel,
  maxOptions,
  maxRings,
  maxScore,
  minOptions,
  minRings,
  targetGoalNames,
} from "./targets.js";
import { maxNumber, maxRows } from "./wall.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.3";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/sums/${at}/sums.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

/** A place's part: a brick, by its row from the bottom and its place from the left, or a circle. */
const placePattern = `^(brick-[1-${maxRows}]-[1-${maxRows}]|slot-[1-${maxSlots}])$`;
const placeId = (description: string): Schema => ({
  description,
  type: "string",
  pattern: placePattern,
});

const number = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxNumber,
});

const lineSum = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxSum,
});

/** A row of the wall of a length. */
const row = (length: number, description: string): Schema => ({
  description,
  type: "array",
  items: ref("A brick, from the left.", "brick"),
  minItems: length,
  maxItems: length,
});

/** A wall of rows from the top, the top one brick, each one longer than the one above. */
const wallOf = (rows: number): Schema => ({
  description: `A wall of ${rows} rows.`,
  prefixItems: Array.from({ length: rows }, (_, r) =>
    row(r + 1, r === 0 ? "The top brick." : `Row ${r + 1} from the top, ${r + 1} bricks.`),
  ),
  minItems: rows,
  maxItems: rows,
});

/** A shape of a magic figure: its count of circles and the lines a member sums names. */
const shapeOf = (shape: keyof typeof shapes, description: string): Schema => {
  const { slots, lines } = shapes[shape];
  const names = lines.map(([name]) => name as string);
  return {
    description,
    properties: {
      shape: { description: "The shape.", const: shape },
      slots: { description: `Its ${slots} circles.`, minItems: slots, maxItems: slots },
      sums: {
        description: `Each of its lines, ${names.join(", ")}, with its sum.`,
        properties: Object.fromEntries(
          names.map((name) => [name, { description: `The line ${name}.` }]),
        ),
        required: names,
        unevaluatedProperties: false,
      },
    },
  };
};

/** The magic figure. */
const magic: Schema = {
  description:
    'A magic figure: a triangle of six circles, three on each side, clockwise from the top corner, each corner on two sides — the lines right, bottom and left —; or a cross of five, top, left, middle, right and bottom — the lines row and column, sharing the middle. A circle is the part "slot-<n>", a line "line-<name>", the band along its circles, and its tag, where sums gives it, "sum-<name>". A line all given adds up to its sum.',
  type: "object",
  properties: {
    shape: { description: "The figure's shape.", enum: [...shapeNames] },
    slots: {
      description:
        'Its circles in their order, each a brick\'s form: a number given, null, or the "?", at most one.',
      type: "array",
      items: ref("A circle.", "brick"),
      minItems: shapes.cross.slots,
      maxItems: maxSlots,
    },
    sum: lineSum("One sum for every line, as the statement gives it: no line has a tag."),
    sums: {
      description: "Each line's own sum, by its name, each drawn as the line's tag.",
      type: "object",
      properties: Object.fromEntries(
        shapeNames.flatMap((shape) =>
          shapes[shape].lines.map(([name]) => [name, lineSum(`The sum of the line ${name}.`)]),
        ),
      ),
      minProperties: 2,
      unevaluatedProperties: false,
    },
  },
  required: ["shape", "slots"],
  allOf: [
    {
      description: "The shape fixes the count of circles and the lines.",
      oneOf: [
        shapeOf("triangle", "A triangle of six circles."),
        shapeOf("cross", "A cross of five circles."),
      ],
    },
    {
      description: "One sum for every line, or each line's own.",
      oneOf: [
        {
          description: "One sum.",
          properties: { sum: { description: "The sum." } },
          required: ["sum"],
        },
        {
          description: "Each line's sum.",
          properties: { sums: { description: "The sums." } },
          required: ["sums"],
        },
      ],
    },
  ],
  unevaluatedProperties: false,
};

/** A board of a target. */
const board: Schema = {
  description:
    'A board of a target: its rings scoring from the centre out and its darts given. It is the part "board-<id>", its rings "board-<id>-ring-<n>" from the centre, its darts "board-<id>-dart-<n>" and its total "board-<id>-total".',
  type: "object",
  properties: {
    id: {
      description: `Its ID: small letters and digits from a letter, at most 12, each board's its own.`,
      type: "string",
      pattern: boardPattern.source,
    },
    label: {
      description:
        "The name under it, in the lesson's language, as the statement names it: required where boards are compared.",
      type: "string",
      minLength: 1,
      maxLength: maxLabel,
    },
    rings: {
      description: `Each ring's score from the centre out, ${minRings} or ${maxRings} rings.`,
      type: "array",
      items: { description: "A ring's score.", type: "integer", minimum: 1, maximum: maxNumber },
      minItems: minRings,
      maxItems: maxRings,
    },
    hits: {
      description: `The darts given, each by its ring from 1, the centre, 1 to ${maxDarts}; absent where none hit it.`,
      type: "array",
      items: { description: "A dart's ring.", type: "integer", minimum: 1, maximum: maxRings },
      minItems: 1,
      maxItems: maxDarts,
    },
  },
  required: ["id", "rings"],
  unevaluatedProperties: false,
};

/** A whole number a board's darts may score: a score, a total, an option. */
const score = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxScore,
});

/** The goals a figure's scene may ask, by their names, and the others refused. */
const goalsOf = (names: readonly string[], description: string): Schema => ({
  description,
  propertyNames: { description: "A goal's name.", enum: [...names] },
});

/** A member named in a condition by its description alone, as Ajv's strict mode asks. */
const optionsNamed = { options: { description: "The options." } };
const boxNamed = { box: { description: "The row of options." } };
const impossibleNamed = { impossible: { description: "The darts thrown." } };

/** The kind's scene schema. */
export function sumsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind sums",
    description:
      'The number figure: a wall of number bricks, every brick above the bottom row the sum of the two under it, or a magic triangle or cross of circles, each line\'s numbers adding up to its sum; its places some given, some empty and at most one the "?", the place a task asks; the row of options of number cards under it, whose number a tap puts into a place to fill or chooses, perhaps a pool of cards each to use once; and at most one goal, the number on the "?" or the figure filled. A brick is the part "brick-<row>-<place>", its row from the bottom and its place from the left, the top of a wall of three "brick-3-1"; a circle "slot-<n>"; the row of options "box", a card "box-5", a second card of one number "box-5-2". Or a target of darts: one to four boards, each two or three rings scoring from the centre out and its darts, with the options a task offers, each the part "option-<n>". Under $defs, a brick, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      wall: {
        description: `The wall, its rows from the top, ${maxRows - 1} or ${maxRows}: the top one brick, each row one brick longer than the one above, each brick half over the two under it. A brick given above two given ones is their sum; at most one brick is the "?".`,
        type: "array",
        oneOf: [wallOf(maxRows - 1), wallOf(maxRows)],
      },
      magic,
      targets: {
        description: `A target of darts: 1 to ${maxBoards} boards, in two lines of two where four, each by an ID of its own.`,
        type: "array",
        items: board,
        minItems: 1,
        maxItems: maxBoards,
      },
      options: {
        description: `The numbers a task offers, ${minOptions} to ${maxOptions}, each once, in the order it shows them, only beside a target: a tap chooses one, and the goals score and impossible read them.`,
        type: "array",
        items: score("An option."),
        minItems: minOptions,
        maxItems: maxOptions,
        uniqueItems: true,
      },
      box: {
        description: `Options: 1 to ${maxBox} number cards in the order it shows them, each a number to put into a place as often as asked, or, in a pool, into one place; a number may stand twice.`,
        type: "array",
        items: number(`A card's number, 0 to ${maxNumber}.`),
        minItems: 1,
        maxItems: maxBox,
      },
      once: {
        description:
          "true where the box is a pool of cards, each to go into one place: a card put into a second place leaves the first, and a card in a place is chosen or supposed nowhere else; only beside the box.",
        type: "boolean",
      },
      choose: {
        description:
          'false: a tap on a card with no place chosen chooses none, and the move choose is refused op-not-in-scene, so a state holds the fills alone and the goal value is met by a fill of the "?"; a lesson\'s step that compares the whole state then meets no card chosen by a tap before a place. Only beside the box. Where left out, a card is chosen.',
        const: false,
      },
      goal: {
        description:
          'The goal, one: beside a wall or a magic figure value or fill, only beside the row of options; beside a target score, impossible, most or fewest. value, the number on the "?", the place the member names: its key is the number, read off the figure by the core of constraints, and the box holds it; a state meets it where the "?" holds that number, or, with nothing put there, where its card is chosen. A figure that leaves the "?" two numbers or none is refused. fill, every place to fill filled: true, to the figure\'s one filling; or the places tried, each with a number of the box, and every other place filled by the rules, the bricks above given left as they are. Its key is the number of each place to fill, in the order of their parts, read off the figure by the core of constraints, and the box holds each; a state meets it where every place to fill holds its number. A figure with no one filling, or a try that leaves a place unfilled or passes the numbers a place holds, is refused. In a pool a place takes only the box\'s cards, each once. score, a board with darts by its ID: its key is what its darts score, read off them, and options beside it hold it. impossible, the darts thrown at the target\'s one board, which has none given: its key is the one option no throw of them makes, two darts in one ring allowed, each dart a variable of the core of constraints and the option the total of a constraint sum; options that leave no such option or two are refused. A state meets either where its option is chosen. most and fewest, true: the board whose darts score the most or the fewest, two boards at least, each with its label, by which a task\'s option names it; its key is the board\'s part, no options beside it; a tie is refused.',
        type: "object",
        properties: {
          value: placeId('The "?", by its part.'),
          fill: {
            description: "true, or the places tried, by their parts, each with its number.",
            anyOf: [
              { description: "The figure's one filling.", const: true },
              {
                description: "The places tried.",
                type: "object",
                propertyNames: placeId("A place to fill, by its part."),
                additionalProperties: number("The number tried in it."),
                minProperties: 1,
              },
            ],
          },
          score: {
            description: "A board with darts, by its ID.",
            type: "string",
            pattern: boardPattern.source,
          },
          impossible: {
            description: "The darts thrown at the board.",
            type: "integer",
            minimum: 1,
            maximum: maxDarts,
          },
          most: { description: "The board whose darts score the most.", const: true },
          fewest: { description: "The board whose darts score the fewest.", const: true },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      {
        description: "A wall, with no options.",
        properties: {
          wall: { description: "The wall." },
          goal: goalsOf(["value", "fill"], "A goal of a figure."),
        },
        required: ["wall"],
        dependentRequired: { goal: ["box"] },
        not: { description: "No options.", properties: optionsNamed, required: ["options"] },
      },
      {
        description: "A magic figure, with no options.",
        properties: {
          magic: { description: "The figure." },
          goal: goalsOf(["value", "fill"], "A goal of a figure."),
        },
        required: ["magic"],
        dependentRequired: { goal: ["box"] },
        not: { description: "No options.", properties: optionsNamed, required: ["options"] },
      },
      {
        description: "A target, with no box; the darts the goal impossible throws need options.",
        properties: {
          targets: { description: "The target." },
          goal: goalsOf([...targetGoalNames], "A goal of a target."),
        },
        required: ["targets"],
        not: { description: "No box.", properties: boxNamed, required: ["box"] },
        if: {
          description: "The goal impossible.",
          properties: {
            goal: {
              description: "The goal.",
              required: ["impossible"],
              properties: impossibleNamed,
              unevaluatedProperties: false,
            },
          },
          required: ["goal"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Options beside it.",
          required: ["options"],
          properties: optionsNamed,
        },
      },
    ],
    dependentRequired: { once: ["box"], choose: ["box"] },
    unevaluatedProperties: false,
    $defs: {
      brick: {
        description: `A brick or a circle: a number from 0 to ${maxNumber}, given; null, empty, a place to fill; or "?", the place a task asks, to fill too.`,
        anyOf: [
          number("A number given."),
          { description: "An empty place.", type: "null" },
          { description: "The place asked.", const: "?" },
        ],
      },
      move: {
        description:
          "A number of the box put into a place to fill, a card of the box chosen by its number, or a number supposed in a place.",
        oneOf: [
          {
            description:
              "A tap on a place to fill, then on a card: its number goes there, in place of one put there before; in a pool, a card whose every copy is in a place leaves the first place that holds it.",
            type: "object",
            properties: {
              fill: {
                description: "The place and the number.",
                type: "object",
                properties: {
                  at: placeId('The place, by its part: empty, or the "?".'),
                  number: number("A number of the box."),
                },
                required: ["at", "number"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
          },
          {
            description:
              "A tap on a card with no place chosen, or on an option of a target: it is chosen, another moves the choice, the one chosen again lets it go.",
            type: "object",
            properties: { choose: score("The card or the option, by its number.") },
            required: ["choose"],
          },
          {
            description:
              "A tap on a ring of the board the goal impossible throws at: a dart lands there, up to the darts it names.",
            type: "object",
            properties: {
              throw: {
                description: "The board and the ring.",
                type: "object",
                properties: {
                  board: {
                    description: "The board, by its ID.",
                    type: "string",
                    pattern: boardPattern.source,
                  },
                  ring: {
                    description: "The ring, from 1, the centre.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxRings,
                  },
                },
                required: ["board", "ring"],
                unevaluatedProperties: false,
              },
            },
            required: ["throw"],
          },
          {
            description:
              "A fork's option, which no tap makes: the number is laid faded in the place, with what the rules then force and the ring of the first line or brick that breaks, or of the first place no card can fill, until the next move.",
            type: "object",
            properties: {
              suppose: {
                description: "The place and the number.",
                type: "object",
                properties: {
                  at: placeId('The place, by its part: empty, or the "?".'),
                  number: number("A number of the box."),
                },
                required: ["at", "number"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
        ],
      },
      state: {
        description:
          "On a scene with the row of options, the places filled, the card chosen and, while a supposition stands, the number supposed; on a target, the darts thrown where the scene throws any, and the option chosen where it has options; {} on a scene that plays nothing.",
        type: "object",
        properties: {
          filled: {
            description:
              "The number put into each place to fill, by the place's part, in the order of the parts, a place with none left out, so that two orders of the same fills give one JSON.",
            type: "object",
            propertyNames: placeId("A place, by its part."),
            additionalProperties: number("Its number."),
          },
          darts: {
            description:
              "The rings of the darts thrown, by the board's ID, ascending, so that two orders of the same throws give one JSON; a board none hit yet left out.",
            type: "object",
            propertyNames: {
              description: "A board, by its ID.",
              type: "string",
              pattern: boardPattern.source,
            },
            additionalProperties: {
              description: "Its darts' rings.",
              type: "array",
              items: {
                description: "A ring, from 1, the centre.",
                type: "integer",
                minimum: 1,
                maximum: maxRings,
              },
              minItems: 1,
              maxItems: maxDarts,
            },
          },
          chosen: {
            description: "The card or the option chosen, by its number, or null where none is.",
            anyOf: [score("Its number."), { description: "None.", type: "null" }],
          },
          supposed: {
            description: "The number supposed and its place; absent where none is.",
            type: "object",
            properties: {
              at: placeId("The place, by its part."),
              number: number("The number."),
            },
            required: ["at", "number"],
            unevaluatedProperties: false,
          },
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof, read off the figure by the core of constraints, or off a target's boards: the number on the \"?\" the goal value asks, a board's score, or the total its darts cannot make; the number of each place to fill the goal fill asks, in the order of their parts; or the board that scores the most or the fewest.",
        oneOf: [
          score('The number on the "?", a score or a total.'),
          {
            description: "The board that scores the most or the fewest, by its part.",
            type: "array",
            items: {
              description: "A board's part.",
              type: "string",
              pattern: `^board-${boardPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "The number of each place to fill, in the order of their parts.",
            type: "array",
            items: number("A place's number."),
            minItems: 1,
            maxItems: Math.max((maxRows * (maxRows + 1)) / 2, maxSlots),
          },
        ],
      },
    },
  };
}
