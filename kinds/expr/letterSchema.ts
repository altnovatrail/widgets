// What the schema of the kind expr says of a scene with a letter: its member, its goal's parts, its
// moves and its state's members.
import type { Json } from "../../cores/kind.js";
import { forms, letters, maxCount, maxTold } from "./letter.js";
import {
  letterOpPatterns,
  machines,
  maxMachineOps,
  maxRow,
  maxRows,
  minRow,
  minRows,
} from "./letterScene.js";

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum,
});

const part = (description: string, pattern: string): Schema => ({
  description,
  type: "string",
  pattern,
});

const tile = `tile-[1-${maxRow}]`;
const brick = `brick-[1-${maxRows}]-[1-${maxRows}]`;
const machine = `tile-[1-${machines}]-[1-${maxMachineOps + 1}]`;

/** A box of a picture with a letter, by its part. */
export const letterPart = `^(${tile}|${brick}|${machine})$`;

/** The member a scene with a letter gives. */
export const letterMember: Schema = {
  description: `A letter in place of a number that is not known, by one picture whose boxes hold so many ones and so many letters, 5 + 2x: one amount is said two ways, and one whole number from 0 to ${maxTold} makes the two the same. No box holds more than ${maxCount} ones or ${maxCount} letters, or less than nothing.`,
  type: "object",
  properties: {
    row: {
      description:
        "A row of boxes from the left, each from the third on the two before it together: of the first two one is the letter's, empty or given, and the other a number or the letter too; the last is told, a number; those between are null.",
      type: "array",
      items: {
        description: "A box.",
        anyOf: [
          whole("A number.", maxTold),
          { description: "The letter.", enum: [...letters] },
          { description: "An empty box.", type: "null" },
        ],
      },
      minItems: minRow,
      maxItems: maxRow,
    },
    wall: {
      description:
        "A wall of bricks, its rows from the top, each brick the two it rests on together: the top told, a number; the bottom row numbers and the letter's brick, empty or the letter; the rows between null.",
      type: "array",
      items: {
        description: "A row of the wall.",
        type: "array",
        items: {
          description: "A brick.",
          anyOf: [
            whole("A number.", maxTold),
            { description: "The letter.", enum: [...letters] },
            { description: "An empty brick.", type: "null" },
          ],
        },
        minItems: 1,
        maxItems: maxRows,
      },
      minItems: minRows,
      maxItems: maxRows,
    },
    machines: {
      description:
        "Two machines, each taking one letter through boxes of its own, both to one amount.",
      type: "array",
      items: {
        description: "A machine: its boxes from the left.",
        type: "array",
        items: {
          description: "A box: it adds or takes away ones, or multiplies.",
          anyOf: [
            part(`Ones added or taken away, 1 to ${maxCount}.`, letterOpPatterns.step),
            part("A factor.", letterOpPatterns.factor),
          ],
        },
        minItems: 1,
        maxItems: maxMachineOps,
      },
      minItems: machines,
      maxItems: machines,
    },
    as: {
      description: "The letter's name; x where none is given.",
      enum: [...letters],
    },
  },
  oneOf: forms.map((form) => ({
    description: `The picture ${form}.`,
    properties: { [form]: { description: `The member ${form}.` } },
    required: [form],
  })),
  unevaluatedProperties: false,
};

/** The goals of a scene with a letter that no other scene has. */
export const letterGoalMembers: { readonly [member: string]: Schema } = {
  letter: {
    description: "With a letter: the number it stands for, put in its place.",
    const: true,
  },
  expr: part(
    "With a letter: what a box made of others holds, by its part, its key the ones and the letters.",
    letterPart,
  ),
};

/** What a box holds, as a state gives it. */
export const exprDef: Schema = {
  description: "What a box holds: so many ones and so many letters, 5 + 2x.",
  type: "object",
  properties: {
    ones: whole("The ones.", maxCount),
    letters: whole("The letters.", maxCount),
  },
  required: ["ones", "letters"],
};

const move = (name: string, description: string, value: Schema): Schema => ({
  description,
  type: "object",
  properties: { [name]: value },
  required: [name],
});

/** The moves of a scene with a letter, but for the put that shares its name with rule cards'. */
export const letterMoves: readonly Schema[] = [
  move(
    "name",
    "With a letter: an empty box called by it, before any is made; the same box again lets the letter go.",
    part("The box.", letterPart),
  ),
  move(
    "add",
    "With a letter: two boxes of a row or a wall added, ones with ones and letters with letters; the sum lands on the first empty box after both, or on the brick over them.",
    {
      description: "The two boxes.",
      type: "array",
      items: part("A box that holds something.", letterPart),
      minItems: 2,
      maxItems: 2,
      uniqueItems: true,
    },
  ),
  move(
    "build",
    "With a letter: the next box of a machine, what the box before it gives.",
    part("The box.", `^${machine}$`),
  ),
];

/** What a put says with a letter: the number in its place. */
export const letterPut: Schema = {
  description:
    "With a letter: a number in its place, in every box at once; the same number again takes it out.",
  type: "object",
  properties: { number: whole("The number.", maxTold) },
  required: ["number"],
};

/** The members of the state of a scene with a letter. */
export const letterState: { readonly [member: string]: Schema } = {
  named: {
    description:
      "With a letter, where the scene leaves a box to name: the box called by it, or null.",
    anyOf: [part("The box.", letterPart), { description: "None.", type: "null" }],
  },
  built: {
    description: "With a letter: what each box made holds, by its part, right or wrong.",
    type: "object",
    propertyNames: part("A box.", letterPart),
    additionalProperties: {
      description: "What it holds.",
      $ref: "#/$defs/expr",
      unevaluatedProperties: false,
    },
  },
  put: {
    description:
      "With a letter, where the scene has numbers to put in its place: the one put, or null.",
    anyOf: [whole("The number.", maxTold), { description: "None.", type: "null" }],
  },
};

/** The key of a goal of a box: its ones and its letters. */
export const letterKey: Schema = {
  description: "With a letter: what a box holds, its ones and then its letters.",
  type: "array",
  items: whole("So many.", maxCount),
  minItems: 2,
  maxItems: 2,
};
