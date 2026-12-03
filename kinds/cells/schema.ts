// The JSON Schema 2020-12 of the kind cells, assembled from the sheet's own parts and the parts of
// each operation and goal of a registry: its root a scene, and under $defs a move and a state.
// It follows the conventions of the module format's schemas, so that a validator in Go reads it as
// one in JavaScript does; a scene, a move or a state that the kind's reading refuses for a reason
// a schema cannot say — a cell off the sheet, a mark on a hole — may still match it.
import type { Json } from "../../cores/kind.js";
import type { Registry, Schema } from "./operation.js";
import { cellPattern, colors, maxFirst, maxSide } from "./sheet.js";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(version: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/cells/${version}/cells.schema.json`;
}

const cell = (description: string): Schema => ({ description, $ref: "#/$defs/cell" });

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
  }
  const goals: Record<string, Json> = {};
  for (const goal of registry.goals) {
    goals[goal.name] = goal.schema;
  }

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(registry.version),
    title: "A scene of the widget kind cells",
    description:
      "A sheet of cells, the operations a learner may play on it with their parameters, and at most one goal a state may meet. Under $defs, a move and a state of the kind.",
    type: "object",
    properties: {
      sheet: {
        description: "The sheet as the scene gives it.",
        $ref: "#/$defs/sheet",
        unevaluatedProperties: false,
      },
      operations: {
        description:
          "The operations a learner may play on the scene, each by its name with its parameters; none, for a sheet only to look at.",
        type: "object",
        properties: options,
        unevaluatedProperties: false,
      },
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
    unevaluatedProperties: false,
    $defs: {
      cell: {
        description:
          "A cell by its name: its row by a letter from the top, A to Z, and its column by a number from the left, 1 to 26.",
        type: "string",
        pattern: cellPattern.source,
      },
      mark: {
        description: "What a cell carries: a colour, a whole number written in it, or both.",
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
          "Rows and columns of cells, the cells cut out, the walls between cells, and the marks the cells carry.",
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
          marks: {
            description: "The marks the cells carry at the scene's start, none on a hole.",
            $ref: "#/$defs/marks",
          },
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
        },
        required: ["rows", "cols"],
      },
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
          "A state: the cells' marks, and a member for each operation of the scene that keeps one.",
        type: "object",
        properties: state,
        required: ["marks"],
      },
    },
  };
}
