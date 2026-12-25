// The JSON Schema 2020-12 of the kind cells, assembled from the sheet's own parts and the parts of
// each operation and goal of a registry: its root a scene, and under $defs a move, a state and the
// form of a key. It follows the conventions of the module format's schemas, so that a validator in
// Go reads it as one in JavaScript does; a scene, a move or a state that the kind's reading refuses
// for a reason a schema cannot say — a cell off the sheet, a mark on a hole — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { PIECES_LINE, views } from "./kind.js";
import type { Registry, Schema } from "./operation.js";
import { having, OPTION, optionsSchema } from "./options.js";
import { cellSignsSchema } from "./overlay.js";
import { punchSchema } from "./punch.js";
import { quartersSchema } from "./quarter.js";
import { cellPattern, colors, maxFirst, maxSide, signLetters, signs } from "./sheet.js";
import { nodePattern, sidePattern } from "./side.js";
import { squareSchema } from "./square.js";
import { cellThingsSchema } from "./things.js";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(version: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/cells/${version}/cells.schema.json`;
}

const cell = (description: string): Schema => ({ description, $ref: "#/$defs/cell" });

/** The marks of the places a name of the pattern def names, as the sheet gives them. */
const placeMarks = (description: string, def: string): Schema => ({
  description,
  type: "object",
  propertyNames: { $ref: `#/$defs/${def}` },
  additionalProperties: {
    description: "The mark of the place.",
    $ref: "#/$defs/place-mark",
    unevaluatedProperties: false,
  },
});

/**
 * The form of the kind's key: the search core's, and beside it the part of an option, and the form
 * of each goal whose key is no one number — measures, or the part of a thing —, as the goal gives
 * it. The kind's forms are one choice of the core's oneOf, under anyOf: two goals may give one
 * form, or forms that overlap, and oneOf would refuse a key that fits both.
 */
function keySchema(registry: Registry): Json {
  // Goals that ask the same form share one object of it, listed once.
  const own = [
    ...new Set(registry.goals.flatMap((goal) => (goal.key === undefined ? [] : [goal.key]))),
    optionsSchema.key,
  ];
  const core = searchKeySchema as {
    readonly [keyword: string]: Json;
    readonly oneOf: readonly Json[];
  };
  return {
    ...core,
    description:
      "The key of a scene, the form of the kind solver's proof: a whole number — the fewest moves, a count, a maximum or a minimum —, unreachable, where no state meets the goal, the measures a goal asks of a state that meets it, the part of the thing in a cell a goal asks, in the goal's own form, or the part of the option that leads to the goal.",
    oneOf: [...core.oneOf, { description: "A key in the kind's own form.", anyOf: own }],
  };
}

export function cellsSchema(registry: Registry): Schema {
  const options: Record<string, Json> = {};
  const moves: Record<string, Json> = {};
  const state: Record<string, Json> = {
    marks: { description: "The marks the cells carry now.", $ref: "#/$defs/marks" },
  };
  for (const op of registry.operations) {
    options[op.name] = op.schema.options;
    moves[op.name] = op.schema.move;
    if (op.schema.state !== undefined) {
      state[op.schema.state.member] = op.schema.state.schema;
    }
    if (op.schema.state?.beside !== undefined) {
      state[op.schema.state.beside.member] = op.schema.state.beside.schema;
    }
    for (const more of op.schema.state?.more ?? []) state[more.member] = more.schema;
  }
  // A tap on an option, after the operations.
  moves[OPTION] = optionsSchema.move;
  state[OPTION] = optionsSchema.state;
  // Each pair of operations a scene may not allow together, which the kind refuses too. The pair
  // is named under properties beside required, as a strict validator asks of a required member.
  const apart = registry.operations.flatMap((op) =>
    (op.apart ?? []).map(
      (other): Json => ({
        description: `Not ${op.name} and ${other.name} together: ${other.why}.`,
        not: {
          properties: Object.fromEntries(
            [op.name, other.name].map((name) => [name, { description: `The operation ${name}.` }]),
          ),
          required: [op.name, other.name],
        },
      }),
    ),
  );
  // Each operation a scene allows only beside another, which the kind refuses without it. It is
  // said of the scene's own operations: an option's stand beside the scene's, which may hold it.
  const needs = Object.fromEntries(
    registry.operations.flatMap((op) =>
      op.needs === undefined ? [] : [[op.name, op.needs.map((other) => other.name)]],
    ),
  );
  // The operations a scene seen flat may allow, an option's too, which the kind refuses any other
  // beside; none where the registry has none.
  const flat = registry.operations.filter((op) => op.flat === true).map((op) => op.name);
  const flatOperations = (description: string): Schema =>
    flat.length === 0
      ? { description, maxProperties: 0 }
      : {
          description,
          propertyNames: { description: "An operation the flat panel lays.", enum: flat },
        };
  // Each pair of operations a scene seen flat may not allow together, which the kind refuses too.
  const flatApart = registry.operations.flatMap((op) =>
    (op.flatApart ?? []).map(
      (other): Json => ({
        description: `Not ${op.name} and ${other.name} together on a scene seen flat: ${other.why}.`,
        not: {
          properties: Object.fromEntries(
            [op.name, other.name].map((name) => [name, { description: `The operation ${name}.` }]),
          ),
          required: [op.name, other.name],
        },
      }),
    ),
  );
  // Parameters of an operation a scene on the table may not give, which the operation refuses too.
  const flatOptions = Object.fromEntries(
    registry.operations.flatMap((op) =>
      op.schema.flatOptions === undefined
        ? []
        : [
            [
              op.name,
              {
                description: `The operation ${op.name} of a scene on the table.`,
                not: op.schema.flatOptions,
              },
            ],
          ],
    ),
  );
  // The operations that read the whole scene, which are the scene's own to allow: the kind refuses
  // one among an option's, which are never played.
  const whole = registry.operations.filter((op) => op.bind !== undefined).map((op) => op.name);
  const option: Schema =
    whole.length === 0
      ? optionsSchema.def
      : {
          ...optionsSchema.def,
          properties: {
            ...optionsSchema.def.properties,
            operations: {
              ...optionsSchema.def.properties.operations,
              propertyNames: {
                description:
                  "No operation that reads the whole scene: it is the scene's own to allow, and an option's operations are never played.",
                not: { description: "An operation of the scene's own.", enum: whole },
              },
            },
          },
        };
  const goals: Record<string, Json> = {};
  for (const goal of registry.goals) {
    goals[goal.name] = goal.schema;
  }
  const things = cellThingsSchema();
  const quarters = quartersSchema(colors);

  // A scene seen flat allows the operations the flat panel lays alone, as the kind's reading has
  // it. An option's are named under allOf: the option is closed where the scene lists it.
  const seenFlat: Record<string, Json> = {
    if: {
      properties: { view: { description: "A scene seen flat.", const: "flat" } },
      required: ["view"],
    },
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      properties: {
        operations: {
          ...flatOperations("The operations of a scene seen flat."),
          ...(flatApart.length === 0 ? {} : { allOf: flatApart }),
        },
        options: {
          description: "The options of a scene seen flat.",
          items: {
            description: "An option of a scene seen flat.",
            allOf: [
              {
                properties: {
                  operations: flatOperations("The operations of an option of a scene seen flat."),
                },
              },
            ],
          },
        },
      },
    },
  };

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(registry.version),
    title: "A scene of the widget kind cells",
    description:
      "A sheet of cells, the operations a learner may play on it with their parameters, at most one goal a state may meet, and a task's options, each with operations of its own or a sheet it shows. Under $defs, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      sheet: {
        description:
          "The sheet as the scene gives it, with no holes punched, which only an option's picture shows: paper punches the scene's.",
        $ref: "#/$defs/sheet",
        not: {
          properties: { punches: { description: "The holes punched." } },
          required: ["punches"],
        },
        unevaluatedProperties: false,
      },
      view: {
        description:
          "How the sheet is seen: flat, from straight above and still, its cells square, as a lesson's panel lays it under the learner's marks; a scene seen flat allows only the operations the flat panel lays. Where left out, the sheet lies on the table.",
        enum: [...views],
      },
      [PIECES_LINE]: {
        description:
          "true: the pieces of a scene seen flat, the figures of its polyomino or of its options, lie in one line under the sheet, so that a phone holds the board and every piece in sight together; where they pass one line even at the least cell a finger takes, they are drawn smaller than the board's cells. No rule and no goal reads it. Where left out, the pieces are drawn at the board's cells, in as many lines as they take.",
        const: true,
      },
      operations: {
        description:
          "The operations a learner may play on the scene, each by its name with its parameters; none, for a sheet only to look at.",
        $ref: "#/$defs/operations",
        ...(Object.keys(needs).length === 0 ? {} : { dependentRequired: needs }),
        unevaluatedProperties: false,
      },
      options: optionsSchema.member,
      options_tap: optionsSchema.tap,
      goal: {
        description: "What a state is to meet, one goal by its name with its parameters.",
        type: "object",
        properties: goals,
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["sheet", "operations"],
    dependentRequired: { options_tap: ["options"], [PIECES_LINE]: ["view"] },
    ...seenFlat,
    ...(Object.keys(flatOptions).length === 0
      ? {}
      : {
          else: {
            properties: {
              operations: {
                description: "The operations of a scene on the table.",
                allOf: [{ description: "What the table lays of each.", properties: flatOptions }],
              },
            },
          },
        }),
    unevaluatedProperties: false,
    $defs: {
      operations: {
        description: "Operations, each by its name with its parameters.",
        type: "object",
        properties: options,
        ...(apart.length === 0 ? {} : { allOf: apart }),
      },
      option,
      cell: {
        description:
          "A cell by its name: its row by a letter from the top, A to Z, and its column by a number from the left, 1 to 26.",
        type: "string",
        pattern: cellPattern.source,
      },
      side: {
        description:
          "A side of a cell by its line and the row or column it lies beside: v0 to v26 the vertical lines from the sheet's left edge, a side on one named by its row's letter, as v2:B between B2 and B3; h0 to h26 the horizontal lines from its top edge, a side on one named by its column's number, as h1:3 between A3 and B3.",
        type: "string",
        pattern: sidePattern.source,
      },
      node: {
        description:
          "A node of the grid, where a vertical line crosses a horizontal one, by the two lines, as v2:h1, the corner A2, A3, B2 and B3 share; v0 is the sheet's left edge, h0 its top edge.",
        type: "string",
        pattern: nodePattern.source,
      },
      mark: {
        description:
          "What a cell, a node or a side carries: a colour, a whole number written in it, or both.",
        type: "object",
        properties: {
          color: { description: "A colour, by its name.", enum: [...colors] },
          number: {
            description: "A whole number written in the cell.",
            type: "integer",
            minimum: Number.MIN_SAFE_INTEGER,
            maximum: Number.MAX_SAFE_INTEGER,
          },
        },
        minProperties: 1,
      },
      "place-mark": {
        description:
          "What a node or a side carries: a cell's mark, or a sign or a letter beside it or alone, upright where it is neither turned nor mirrored.",
        type: "object",
        properties: {
          color: { description: "A colour, by its name.", enum: [...colors] },
          number: {
            description: "A whole number written at the place.",
            type: "integer",
            minimum: Number.MIN_SAFE_INTEGER,
            maximum: Number.MAX_SAFE_INTEGER,
          },
          sign: { description: "A sign, by its name.", enum: [...signs] },
          letter: {
            description:
              "A letter of the scene's language in place of a sign, laid as a sign is: one a mirror at its side leaves as it is.",
            enum: [...signLetters],
          },
          turned: {
            description:
              "Quarter turns clockwise of the sign or the letter, after its mirror; upright where left out.",
            type: "integer",
            minimum: 0,
            maximum: 3,
          },
          mirrored: {
            description:
              "Whether the sign or the letter is mirrored, its left and right changed, before its turn.",
            type: "boolean",
          },
        },
        anyOf: [
          having("color", "A mark with a colour."),
          having("number", "A mark with a number."),
          having("sign", "A mark with a sign."),
          having("letter", "A mark with a letter."),
        ],
        allOf: [
          {
            description: "Only a sign or a letter is turned or mirrored.",
            anyOf: [
              having("sign", "A mark with a sign, which may be turned or mirrored."),
              having("letter", "A mark with a letter, which may be turned or mirrored."),
              {
                description: "A mark neither turned nor mirrored.",
                not: {
                  anyOf: [
                    having("turned", "A mark turned."),
                    having("mirrored", "A mark mirrored."),
                  ],
                },
              },
            ],
          },
          {
            description: "A sign or a letter, not both.",
            not: {
              properties: {
                sign: { description: "The member sign." },
                letter: { description: "The member letter." },
              },
              required: ["sign", "letter"],
            },
          },
        ],
      },
      marks: {
        description:
          "The marks of cells, each by the cell's name; a cell with no mark is left out.",
        type: "object",
        propertyNames: { $ref: "#/$defs/cell" },
        additionalProperties: {
          description: "The mark of the cell.",
          $ref: "#/$defs/mark",
          unevaluatedProperties: false,
        },
      },
      sheet: {
        description:
          "Rows and columns of cells, the cells cut out, the walls between cells, the marks the cells, the nodes of the grid and the sides of cells carry, the things the cells hold, the cell asked and the frames of a sum of a square to fill, and the colours of quarters of cells and the quarters cut out.",
        type: "object",
        properties: {
          rows: {
            description: "The count of rows.",
            type: "integer",
            minimum: 1,
            maximum: maxSide,
          },
          cols: {
            description: "The count of columns.",
            type: "integer",
            minimum: 1,
            maximum: maxSide,
          },
          holes: {
            description:
              "The cells cut out, never every cell: nothing lies on them, and nothing passes through them.",
            type: "array",
            items: cell("A cell cut out."),
            uniqueItems: true,
          },
          walls: {
            description:
              "The walls, each between two cells that share a side, neither of them a hole: nothing passes through a wall.",
            type: "array",
            items: {
              description: "A wall, by the two cells it stands between.",
              type: "array",
              prefixItems: [cell("A cell on one side."), cell("The cell on the other side.")],
              minItems: 2,
              maxItems: 2,
            },
          },
          doors: {
            description:
              "The sheet as rooms, in place of walls: a wall stands on every side between two cells but a door, as a statement draws each cell a room with gaps in its walls.",
            type: "array",
            items: {
              description: "A door, by the two cells it stands between, which share a side.",
              type: "array",
              prefixItems: [cell("A cell on one side."), cell("The cell on the other side.")],
              minItems: 2,
              maxItems: 2,
            },
            minItems: 1,
          },
          marks: {
            description: "The marks the cells carry at the scene's start, none on a hole.",
            $ref: "#/$defs/marks",
          },
          node_marks: placeMarks(
            "The marks the scene gives nodes of the grid, each by the node's name, none at a node with only holes beside it; no move changes them.",
            "node",
          ),
          side_marks: placeMarks(
            "The marks the scene gives sides of cells, each by the side's name, none on a side with only holes beside it; no move changes them.",
            "side",
          ),
          numbers: {
            description:
              "The sheet as a table of numbers: its cells numbered in reading order, A1 the first number, each next cell the next number, a hole too, though nothing lies on it; a row of the table is a row of the sheet.",
            type: "object",
            properties: {
              first: {
                description: "The number A1 holds.",
                type: "integer",
                minimum: 0,
                maximum: maxFirst,
              },
            },
            required: ["first"],
            unevaluatedProperties: false,
          },
          ...things.members,
          ...squareSchema(),
          ...quarters.members,
          punches: {
            description:
              "The holes punched through cells, each by the cell's name, none on a hole: what a picture of paper punched and opened shows, an option's sheet alone.",
            type: "object",
            propertyNames: { $ref: "#/$defs/cell" },
            additionalProperties: {
              description: "The hole punched through the cell.",
              $ref: "#/$defs/punch",
              unevaluatedProperties: false,
            },
          },
          signs: {
            ...cellSignsSchema(),
            description:
              "The shapes in the middle of squares, each by the cell's name, none on a hole nor in a square with a colour of its own: what a clear card and its picture show, the scene's own sheet only where it allows overlay, as card 1.",
          },
        },
        required: ["rows", "cols"],
        not: {
          description:
            "Not walls and doors together: a sheet of rooms has a wall on every side but a door.",
          properties: {
            walls: { description: "The walls." },
            doors: { description: "The doors." },
          },
          required: ["walls", "doors"],
        },
      },
      ...things.defs,
      ...quarters.defs,
      punch: punchSchema,
      move: {
        description:
          "A move: one member, named by the operation it plays, holding what a move of the operation holds.",
        type: "object",
        properties: moves,
        minProperties: 1,
        maxProperties: 1,
      },
      state: {
        description:
          "A state: the cells' marks, and a member for each operation of the scene that keeps one, with a second beside it where the scene's parameters of the operation ask for it.",
        type: "object",
        properties: state,
        required: ["marks"],
      },
      key: keySchema(registry),
    },
  };
}
