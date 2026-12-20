// The JSON Schema 2020-12 of the kind cipher: its root a scene, and under $defs a sign, a code, a
// code of the note, a move, a state and the form of a scene's key. It follows the conventions of
// the module format's schemas, so that a validator in Go reads it as one in JavaScript does; a
// scene that the kind refuses for a reason a schema cannot say — a sign no ID names, two signs
// alike, two lines of one value or one code, a letter of the word the key lacks, two things of the
// box of one ID or alike, a sign to count no ID names, a goal the note or the box does not answer,
// a note to mend with no code no line has or two — may still match it.
import type { Json } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { maxBox, maxCode, maxCodes, maxLines, maxText } from "./scene.js";
import { maxSignId, maxSigns, minSigns, signForms } from "./signs.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.3";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/cipher/${at}/cipher.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const thingId = (description: string): Schema => ({
  description,
  type: "string",
  pattern: idPattern.source,
  maxLength: maxIdLength,
});

const linePart: Schema = {
  description: 'A line of the key by its part, "key-1" the first.',
  type: "string",
  pattern: `^key-[1-${maxLines}]$`,
};

const codes = (description: string, of = "code"): Schema => ({
  description,
  type: "array",
  items: ref("A code.", of),
  minItems: 1,
  maxItems: maxCodes,
});

const signId: Schema = {
  description: "A sign of the scene's signs, by its ID.",
  type: "string",
  pattern: idPattern.source,
  maxLength: maxSignId,
};

/** A code of signs, each by an item schema, 1 to maxCode. */
const codeOf = (description: string, item: Schema): Schema => ({
  description,
  type: "array",
  items: item,
  minItems: 1,
  maxItems: maxCode,
});

/** The note and a box of words beside it, which a goal on the note's word needs. */
const noteAndWords = (note: Schema): Schema => ({
  description: "A note and a box of words.",
  properties: {
    note,
    box: {
      description: "The box, of words.",
      items: {
        description: "A word.",
        properties: {
          id: { description: "Its ID." },
          text: { description: "Its text." },
        },
        required: ["text"],
        unevaluatedProperties: false,
      },
    },
  },
  required: ["note", "box"],
});

/** A row of slots in a state: the line in each slot filled, by the slot's number. */
const slots = (description: string): Schema => ({
  description,
  type: "object",
  propertyNames: {
    description: "The slot's number, from 1.",
    type: "string",
    pattern: `^[1-${maxCodes}]$`,
  },
  additionalProperties: linePart,
  maxProperties: maxCodes,
});

/** A scene whose goal is the one named. */
const goalIs = (name: string): Schema => ({
  description: `A scene with the goal ${name}.`,
  properties: {
    goal: {
      description: "The goal.",
      properties: { [name]: { description: `${name}.` } },
      required: [name],
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
});

/** The kind's scene schema, assembled from its parts. */
export function cipherSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind cipher",
    description:
      'The code key: the signs a code is written in; the key, lines each a value — a letter or a digit — and its code of signs; a note of codes to read by it, a sign of a code smudged where rain hid it, and a word to write by it, each with a slot under each code or letter where the scene lays them, which a tap fills from a line of the key; the row of options of words or strips under them, a tap choosing one unless the box only stands to be seen, a fork\'s option supposing a word under the note; and at most one goal, the word the note says, could say where smudged or says once mended, the strip that writes the word, the slots filled or the signs the word\'s code takes. The key is the part "key", its lines "key-1", …; the note "note", its codes "note-1", …, a code\'s signs "note-1-1", …, the slot under a code "read-1"; the word "word", its letters "word-1", …, the slot under a letter "write-1"; the row of options "box", a thing "box-<id>". Under $defs, a sign, a code, a code of the note, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      signs: {
        description: `The signs codes are written in, ${minSigns} to ${maxSigns}, each by an ID of its own with how it looks; no two look alike, since a code is read by its signs' looks.`,
        type: "object",
        propertyNames: {
          description: `A sign's ID: kebab-case, at most ${maxSignId} characters.`,
          type: "string",
          pattern: idPattern.source,
          maxLength: maxSignId,
        },
        additionalProperties: {
          description: "How the sign looks.",
          $ref: "#/$defs/sign",
          unevaluatedProperties: false,
        },
        minProperties: minSigns,
        maxProperties: maxSigns,
      },
      key: {
        description: `The key, 1 to ${maxLines} lines in the order the widget lays them, no two of one value or of one code.`,
        type: "array",
        items: {
          description: "A line: a value and its code.",
          type: "object",
          properties: {
            value: {
              description:
                "The value, one character, as a capital letter or a digit, in the lesson's language.",
              type: "string",
              minLength: 1,
              maxLength: 1,
              pattern: "\\S",
            },
            code: ref("Its code.", "code"),
          },
          required: ["value", "code"],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxLines,
      },
      note: codes(
        `The note to read by the key: its codes from the left, 1 to ${maxCodes}, a sign of a code "?" where it is smudged, like any sign of its place; a code the key lacks is no line's.`,
        "noted",
      ),
      word: {
        description: `A word to write by the key, 1 to ${maxCodes} letters, each a value of a line of the key.`,
        type: "string",
        minLength: 1,
        maxLength: maxCodes,
        pattern: "^\\S+$",
      },
      read: {
        description:
          "Whether a slot lies under each code of the note, which a tap fills with a line's value; only beside the note. None where left out.",
        type: "boolean",
      },
      write: {
        description:
          "Whether a slot lies under each letter of the word, which a tap fills with a line's code; only beside the word. None where left out.",
        type: "boolean",
      },
      box: {
        description: `Options: 1 to ${maxBox} things in the order it shows them, all words or all strips, a tap choosing one; each the part "box-<id>".`,
        oneOf: [
          {
            description: "Words.",
            type: "array",
            items: {
              description: "A word.",
              type: "object",
              properties: {
                id: thingId(`The word's ID: kebab-case, at most ${maxIdLength} characters.`),
                text: {
                  description: `The word, in the lesson's language, 1 to ${maxText} characters, not only spaces.`,
                  type: "string",
                  minLength: 1,
                  maxLength: maxText,
                  pattern: "\\S",
                },
              },
              required: ["id", "text"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxBox,
          },
          {
            description: "Strips.",
            type: "array",
            items: {
              description: "A strip of codes, as a word is written in the key's code.",
              type: "object",
              properties: {
                id: thingId(`The strip's ID: kebab-case, at most ${maxIdLength} characters.`),
                strip: codes(`Its codes from the left, 1 to ${maxCodes}.`),
              },
              required: ["id", "strip"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxBox,
          },
        ],
      },
      choose: {
        description:
          "false: a tap on a thing among the options chooses none, the box only standing to be seen, as a lesson's step that writes in slots lays the strips a step before it rang, and the move choose is refused op-not-in-scene, so the state's chosen stays null. Only beside the box and slots under the note or the word, and beside no goal a thing of the box answers. Where left out, a thing is chosen.",
        const: false,
      },
      goal: {
        description:
          "The goal, one, each true. decode, the word among the options the note says, beside a note and a box of words: the core of constraints reads the note, each code held to the line of its code, and a note a code of which is no line's, or a box that holds no word it says, is refused; its key is the word's part, and a state meets it where the word is chosen. read, every slot under the note filled with the line of its code, beside read true; write, every slot under the word filled with the line of its letter, beside write true: the key is each slot's line by its number from 1, in the order of the slots, read off the scene by the core of constraints, and a state meets it where every slot holds its line. encode, the strip among the options that writes the word, beside a word and a box of strips: each letter held to the line of its value, a strip writes it where it has a code for each letter and each code is its letter's line's; a box that holds no strip that writes it, or two, is refused; its key is the strip's part, and a state meets it where the strip is chosen. length, how many signs the word's code takes, beside a word: true, every sign, or {\"of\": a sign's ID}, those of that sign alone; its key is the count, read off the lines the core of constraints fixes for the letters, and no state meets it, the count being written on the sheet. could-be, the word among the options a note with a smudged sign could say, beside such a note and a box of words: a smudged sign is like any, and a box that holds no word that reads the note, or two, is refused. mend, the word among the options the note says once its one code no line has is mended, beside a note and a box of words: that code is held to the lines whose code differs from it by one sign, and a note with no such code or two, a code no line is one sign from, a note that reads two ways once mended, or a box that holds no word it then says, or two, is refused. Each keyed and met as decode.",
        type: "object",
        properties: {
          decode: { description: "The word the note says.", const: true },
          encode: { description: "The strip that writes the word.", const: true },
          "could-be": { description: "The word a smudged note could say.", const: true },
          mend: { description: "The word the note says once mended.", const: true },
          read: { description: "The slots under the note filled.", const: true },
          write: { description: "The slots under the word filled.", const: true },
          length: {
            description: "The signs the word's code takes: every one, or those of one sign.",
            oneOf: [
              { description: "Every sign.", const: true },
              {
                description: "Those of one sign.",
                type: "object",
                properties: {
                  of: {
                    description: "The sign, by its ID.",
                    type: "string",
                    pattern: idPattern.source,
                    maxLength: maxSignId,
                  },
                },
                required: ["of"],
              },
            ],
            unevaluatedProperties: false,
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["signs", "key"],
    dependentRequired: { read: ["note"], write: ["word"], choose: ["box"] },
    allOf: [
      {
        description:
          "A box that takes no tap beside slots under the note or the word, and beside no goal a thing of it answers: decode, could-be, mend or encode.",
        if: {
          description: "A box that takes no tap.",
          properties: { choose: { description: "Given, false." } },
          required: ["choose"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Slots, and no goal of a thing.",
          anyOf: [
            {
              description: "The slots under the note.",
              properties: { read: { description: "Laid.", const: true } },
              required: ["read"],
            },
            {
              description: "The slots under the word.",
              properties: { write: { description: "Laid.", const: true } },
              required: ["write"],
            },
          ],
          not: {
            description: "A goal of a thing.",
            anyOf: ["decode", "could-be", "mend", "encode"].map(goalIs),
          },
        },
      },
      {
        description: "decode only beside a note and a box of words.",
        if: goalIs("decode"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: noteAndWords({ description: "The note." }),
      },
      {
        description: "could-be only beside a note with a smudged sign and a box of words.",
        if: goalIs("could-be"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: noteAndWords({
          description: "The note, a code of it with a smudged sign.",
          contains: {
            description: "A code with a smudged sign.",
            contains: { description: "A smudged sign.", const: "?" },
          },
        }),
      },
      {
        description: "mend only beside a note and a box of words.",
        if: goalIs("mend"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: noteAndWords({ description: "The note." }),
      },
      {
        description: "encode only beside a word and a box of strips.",
        if: goalIs("encode"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "A word and a box of strips.",
          properties: {
            word: { description: "The word." },
            box: {
              description: "The box, of strips.",
              items: {
                description: "A strip.",
                properties: {
                  id: { description: "Its ID." },
                  strip: { description: "Its codes." },
                },
                required: ["strip"],
                unevaluatedProperties: false,
              },
            },
          },
          required: ["word", "box"],
        },
      },
      {
        description: "length only beside a word.",
        if: goalIs("length"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "A word.",
          properties: { word: { description: "The word." } },
          required: ["word"],
        },
      },
      {
        description: "read only beside the slots under the note.",
        if: goalIs("read"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The slots under the note.",
          properties: { read: { description: "Laid.", const: true } },
          required: ["read"],
        },
      },
      {
        description: "write only beside the slots under the word.",
        if: goalIs("write"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The slots under the word.",
          properties: { write: { description: "Laid.", const: true } },
          required: ["write"],
        },
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      sign: {
        description:
          "How a sign looks: a shape of a colour, as a row of shapes of the kind line has it, an arrow, a digit, or a dot or a dash.",
        oneOf: signForms(),
      },
      code: codeOf(`A code: its signs from the left, 1 to ${maxCode}, each by its ID.`, signId),
      noted: codeOf(
        `A code of the note: its signs from the left, 1 to ${maxCode}, each by its ID or "?" where it is smudged.`,
        {
          description: "A sign, or a smudged one.",
          anyOf: [signId, { description: "A smudged sign.", const: "?" }],
        },
      ),
      move: {
        description:
          "A tap on a slot, then on a line of the key, which fills the slot; or a tap on a thing among the options, which chooses it; or a fork's option, a word supposed under the note.",
        oneOf: [
          {
            description:
              "A line put into a slot, in place of the one there: under a code its value, under a letter its code.",
            type: "object",
            properties: {
              fill: {
                description: "The slot and the line.",
                type: "object",
                properties: {
                  at: {
                    description:
                      'The slot by its part, "read-1" under a code, "write-1" under a letter.',
                    type: "string",
                    pattern: `^(read|write)-[1-${maxCodes}]$`,
                  },
                  line: linePart,
                },
                required: ["at", "line"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
          },
          {
            description:
              "A thing of the box chosen, another moving the choice, the same again letting it go.",
            type: "object",
            properties: { choose: thingId("The thing, by its ID.") },
            required: ["choose"],
          },
          {
            description:
              "A word of the box supposed under the note, a fork's option: each letter's code faded under its code, the first code it does not fit rung; the next move takes it away.",
            type: "object",
            properties: { suppose: thingId("The word, by its ID.") },
            required: ["suppose"],
          },
        ],
      },
      state: {
        description:
          "A member for each row of slots the scene lays and for the row of options, and the word supposed while a supposition stands.",
        type: "object",
        properties: {
          read: slots(
            "Where the scene lays slots under the note, the line in each slot filled, by the slot's number, in their order, so that two orders of the same fills give one JSON.",
          ),
          written: slots(
            "Where the scene lays slots under the word, the line in each slot filled, by the slot's number, in their order.",
          ),
          chosen: {
            description: "Where the scene has a box, the thing chosen, or null where none is.",
            anyOf: [thingId("The thing, by its ID."), { description: "None.", type: "null" }],
          },
          supposed: thingId("The word supposed under the note, only while the supposition stands."),
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof, read off the scene by the core of constraints: the word of the box the note says or the strip that writes the word, by its part; the line in each slot, by its number from 1, in the order of the slots; or the signs the word's code takes.",
        oneOf: [
          {
            description: "The signs the word's code takes, or those of one sign.",
            type: "integer",
            minimum: 0,
            maximum: maxCodes * maxCode,
          },
          {
            description: "The word or the strip of the box, by its part.",
            type: "array",
            items: {
              description: "A thing's part.",
              type: "string",
              pattern: `^box-${idPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "The line in each slot, by its number from 1.",
            type: "array",
            items: {
              description: "A line's number.",
              type: "integer",
              minimum: 1,
              maximum: maxLines,
            },
            minItems: 1,
            maxItems: maxCodes,
          },
        ],
      },
    },
  };
}
