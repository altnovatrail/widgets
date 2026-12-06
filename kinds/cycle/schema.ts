// The JSON Schema 2020-12 of the kind cycle: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — an ID two clocks share, hands swapped at 12:00,
// a row or a choice of a clock the dial lacks, a clock in two rows or in none, a goal that reads a
// clock with no time to read or with minutes that are neither 00 nor 30, clocks to choose of which
// none or more than one shows the time a goal asks — may still match it.
import type { Json } from "../../cores/kind.js";
import {
  asked,
  faces,
  hourTimePattern,
  idPattern,
  maxClocks,
  maxInRow,
  maxLabel,
  maxRows,
  minClocks,
  timePattern,
} from "./dial.js";
import { goalNames, minAmong, operationNames } from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.0";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/cycle/${at}/cycle.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

/** The members of a place a `not` names, each by its name alone, as Ajv's strict mode asks. */
const named = (names: readonly string[], what: string): Schema =>
  Object.fromEntries(names.map((name) => [name, { description: `${what} ${name}.` }]));

/** The kind's scene schema, assembled from its parts. */
export function cycleSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind cycle",
    description:
      'A dial: clocks in rows, each a round face of twelve hours with a short hour hand and a long minute hand, the operation the scene plays and at most one goal — the time a clock shows, or the clock to choose that shows a time. A clock is the part of its ID, "A"; an hour of it "A-9"; the gap from an hour to the next "A-9-10", round past 12 "A-12-1"; its hands "A-short" and "A-long". Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      dial: {
        description: "The dial: its face, its clocks and the rows they stand in.",
        type: "object",
        properties: {
          face: {
            description:
              "How every face writes its twelve hours: numbers, each of them; quarters, only 12, 3, 6 and 9; ticks, marks alone.",
            enum: [...faces],
          },
          clocks: {
            description: "The clocks, each with an ID of its own.",
            type: "array",
            items: {
              description: "A clock.",
              type: "object",
              properties: {
                id: ref("The clock's ID, which is its part.", "clock"),
                time: {
                  description: `The time the clock shows, or "${asked}": a face with no hands and a "${asked}" at its hub, the asked clock of a row. A clock a goal reads is on the hour or at half past; a clock only to look at or to choose may show any minute.`,
                  oneOf: [
                    ref("A time.", "time"),
                    { description: "The clock asked.", const: asked },
                  ],
                },
                label: {
                  description:
                    "The words under the clock, in the lesson's language; none where left out.",
                  type: "string",
                  minLength: 1,
                  maxLength: maxLabel,
                },
                swapped: {
                  description:
                    "Whether the hands are drawn swapped, the short one where the minutes point and the long one where the hour does: a wrong option of a task, which shows no time. Not at 12:00, where both hands point one way.",
                  type: "boolean",
                },
              },
              required: ["id", "time"],
              not: {
                description: `A clock with a "${asked}" and its hands swapped: it has no hands.`,
                properties: {
                  time: { description: "The clock asked.", const: asked },
                  swapped: { description: "Swapped.", const: true },
                },
                required: ["time", "swapped"],
              },
              unevaluatedProperties: false,
            },
            minItems: minClocks,
            maxItems: maxClocks,
          },
          rows: {
            description:
              "The rows the clocks stand in, from the top, each clock of the dial in one row, once.",
            type: "array",
            items: {
              description: "A row: its clocks from the left.",
              type: "array",
              items: ref("A clock of the row.", "clock"),
              minItems: 1,
              maxItems: maxInRow,
              uniqueItems: true,
            },
            minItems: 1,
            maxItems: maxRows,
          },
        },
        required: ["face", "clocks", "rows"],
        unevaluatedProperties: false,
      },
      operations: {
        description: "The operations the scene plays, by their names; none where it plays none.",
        type: "object",
        properties: {
          choose: {
            description:
              "A tap on a clock chooses it, another moving the choice, and on the one chosen lets it go.",
            type: "object",
            properties: {
              among: {
                description:
                  "The clocks a tap chooses among, in the order the solver tries them. With a goal, one of them, and no more, shows the time the goal asks.",
                type: "array",
                items: ref("A clock to choose.", "clock"),
                minItems: minAmong,
                maxItems: maxClocks,
                uniqueItems: true,
              },
            },
            required: ["among"],
            unevaluatedProperties: false,
          },
        },
        unevaluatedProperties: false,
      },
      goal: {
        description:
          "The goal, one: a time asked. Its key is the time, or on a scene that plays choose the clock that shows it; a state meets it where the clock chosen shows the time.",
        type: "object",
        properties: {
          read: {
            description: "The time a clock shows.",
            type: "object",
            properties: {
              clock: ref(
                "The clock: one with a time on the hour or at half past, its hands not swapped.",
                "clock",
              ),
            },
            required: ["clock"],
            unevaluatedProperties: false,
          },
          which: {
            description: "The clock to choose that shows a time; the scene plays choose.",
            type: "object",
            properties: {
              time: {
                description: "The time, on the hour or at half past.",
                type: "string",
                pattern: hourTimePattern,
              },
            },
            required: ["time"],
            unevaluatedProperties: false,
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["dial"],
    allOf: [
      {
        description: "The goal which needs the operation choose, whose clocks it asks among.",
        not: {
          description: "The goal which with no operation choose.",
          properties: {
            goal: {
              description: "The goal, which.",
              properties: named(goalNames, "The goal"),
              required: ["which"],
              unevaluatedProperties: false,
            },
          },
          required: ["goal"],
          not: {
            description: "The operation choose.",
            properties: {
              operations: {
                description: "The operations, choose among them.",
                properties: named(operationNames, "The operation"),
                required: ["choose"],
                unevaluatedProperties: false,
              },
            },
            required: ["operations"],
          },
        },
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      clock: {
        description: "A clock's ID: 1 to 12 letters and digits.",
        type: "string",
        pattern: idPattern,
      },
      time: {
        description: 'A time, "H:MM": the hour from 1 to 12, the minutes in two digits.',
        type: "string",
        pattern: timePattern,
      },
      move: {
        description: "A tap on a clock.",
        oneOf: [
          {
            description: "A tap on a clock to choose: it is chosen, and the one chosen let go.",
            type: "object",
            properties: { choose: ref("The clock.", "clock") },
            required: ["choose"],
          },
        ],
      },
      state: {
        description: "A member for the operation the scene plays.",
        type: "object",
        properties: {
          chosen: {
            description: "On a scene that plays choose, the clock chosen, or null where none is.",
            anyOf: [ref("The clock.", "clock"), { description: "None.", type: "null" }],
          },
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the time the goal asks, or, on a scene that plays choose, the clock that shows it.",
        oneOf: [
          {
            description: "A time: its hour, then its minutes.",
            type: "array",
            prefixItems: [
              { description: "The hour.", type: "integer", minimum: 1, maximum: 12 },
              { description: "The minutes: on the hour or at half past.", enum: [0, 30] },
            ],
            minItems: 2,
            maxItems: 2,
          },
          {
            description: "The clock to choose that shows the time asked, by its part.",
            type: "array",
            items: ref("The clock.", "clock"),
            minItems: 1,
            maxItems: 1,
          },
        ],
      },
    },
  };
}
