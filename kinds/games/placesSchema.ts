// What the schema of the kind games says of a scene on places: its members, its branch among the
// boards, its moves, its state's members and its goals.
import type { Json } from "../../cores/kind.js";
import { bys } from "./places.js";
import {
  maxColumns,
  maxRing,
  maxRow,
  maxRows,
  maxSquares,
  minRing,
  minRow,
  minSide,
} from "./placesScene.js";

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const square = (description: string): Schema => whole(description, 1, maxSquares);

const squares = (description: string): Schema => ({
  description,
  type: "array",
  items: square("A square."),
  uniqueItems: true,
});

const by: Schema = {
  description:
    "How the partner lies: turn, half a turn about the middle, in a ring straight across; upright, over the upright line through the middle of a board, left with right; level, over the level line, top with bottom. In a row and a ring, turn alone.",
  enum: [...bys],
};

/** The members of a scene on places that no other scene has. */
export const placesMembers: { readonly [member: string]: Schema } = {
  places: {
    description:
      "The squares two players cover in turn, one each, never one beside a covered square; whoever cannot move loses. Numbered from 1: a row from the left, a ring from its top as a clock goes, a board row by row.",
    type: "object",
    properties: {
      row: whole("So many squares side by side.", minRow, maxRow),
      ring: whole("So many squares round a ring, the last beside the first.", minRing, maxRing),
      board: {
        description: `Squares in rows and columns, ${maxSquares} at most; beside is sharing a side.`,
        type: "object",
        properties: {
          rows: whole("How many rows.", minSide, maxRows),
          columns: whole("How many columns.", minSide, maxColumns),
        },
        required: ["rows", "columns"],
        unevaluatedProperties: false,
      },
    },
    minProperties: 1,
    maxProperties: 1,
    unevaluatedProperties: false,
  },
  covered: {
    ...squares(
      "The squares covered before the scene begins, in the order they were played, the two in turn, the last by the one who does not move now; none beside another, and a square left free. None where left out.",
    ),
    minItems: 1,
  },
};

/** The goals of a scene on places that no other scene has. */
export const placesGoalMembers: { readonly [goal: string]: Schema } = {
  sure: {
    description:
      "On places, every square whose cover is sure to win: a state meets it with any one of them covered, and the key is the list.",
    const: true,
  },
  partner: {
    description: "On places without cover, the partner of a square, tapped by the learner.",
    type: "object",
    properties: { of: square("The square whose partner is asked."), by },
    required: ["of", "by"],
    unevaluatedProperties: false,
  },
};

/** The moves of a scene on places. */
export const placesMoveForms: readonly Schema[] = [
  {
    description:
      "On places, a free square covered, with the opponent's best answer in the same move.",
    type: "object",
    properties: { cover: square("The square.") },
    required: ["cover"],
  },
  {
    description:
      "On places, a square lit with its partner: by how the partner lies, as a fork's option lights it, or with the square a tap names, the same two let go.",
    type: "object",
    properties: {
      partner: {
        description: "The square, and its partner.",
        type: "object",
        properties: {
          of: square("The square."),
          by,
          to: square("The square a tap names."),
        },
        required: ["of"],
        oneOf: [
          {
            description: "By how it lies.",
            properties: { by: { description: "Given." } },
            required: ["by"],
          },
          {
            description: "By its number.",
            properties: { to: { description: "Given." } },
            required: ["to"],
          },
        ],
        unevaluatedProperties: false,
      },
    },
    required: ["partner"],
  },
];

/** The members of a state on places that no other state has. */
export const placesStateMembers: { readonly [member: string]: Schema } = {
  child: squares("On places that play the game, the squares the learner has covered, ascending."),
  other: squares("On places that play the game, those the opponent has covered, ascending."),
  pair: {
    description:
      "On places that play partner, the two squares lit, the one asked of first; empty while none are.",
    type: "array",
    items: square("A square."),
    maxItems: 2,
    uniqueItems: true,
  },
};
