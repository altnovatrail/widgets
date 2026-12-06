// The JSON Schema 2020-12 of the kind cycle: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — an ID two clocks share, a clock's own face that
// is the dial's, hands swapped at 12:00, a row, a hop or a choice of a clock the dial lacks, a
// clock in two rows or in none, a clock that turns or that a goal reads with no time to read or
// with minutes that are neither 00 nor 30, a clock both to turn and to choose, hours of a goal
// that pass a whole turn together, clocks to choose of which none or more than one shows the time
// a goal asks — may still match it.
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
  maxTurn,
  minClocks,
  timePattern,
} from "./dial.js";
import { goalNames, maxSteps, maxTurning, minAmong, operationNames } from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.1";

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

/** A goal that counts whole hours from a clock, in so many steps at most. */
const counted = (description: string, steps: number): Schema => ({
  description,
  type: "object",
  properties: {
    from: ref(
      "The clock the hours are counted from: one with a time on the hour or at half past, its hands not swapped.",
      "clock",
    ),
    hours: {
      description: `The steps, each whole hours, counted one after another: ${maxTurn} together at most, a whole turn.`,
      type: "array",
      items: { description: "A step: its hours.", type: "integer", minimum: 1, maximum: maxTurn },
      minItems: 1,
      maxItems: steps,
    },
  },
  required: ["from", "hours"],
  unevaluatedProperties: false,
});

/** The kind's scene schema, assembled from its parts. */
export function cycleSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind cycle",
    description:
      'A dial: clocks in rows, each a round face of twelve hours with a short hour hand and a long minute hand, the operations the scene plays — a clock that turns by whole hours, a clock chosen by a tap — and at most one goal: the time a clock shows, the time some hours later or earlier than a clock\'s, or the clock to choose that shows a time. A clock is the part of its ID, "A"; an hour of it "A-9"; the gap from an hour to the next "A-9-10", round past 12 "A-12-1"; its hands "A-short" and "A-long". Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      dial: {
        description: "The dial: its face, its clocks and the rows they stand in.",
        type: "object",
        properties: {
          face: ref(
            "How every face writes its twelve hours, but a clock with a face of its own.",
            "face",
          ),
          clocks: {
            description: "The clocks, each with an ID of its own.",
            type: "array",
            items: {
              description: "A clock.",
              type: "object",
              properties: {
                id: ref("The clock's ID, which is its part.", "clock"),
                face: ref(
                  "How this clock's face writes its hours, another way than the dial's: a task's clock with marks alone beside options with numbers.",
                  "face",
                ),
                time: {
                  description: `The time the clock shows, or "${asked}": a face with no hands and a "${asked}" at its hub, the asked clock of a row. A clock that turns or that a goal reads is on the hour or at half past; a clock only to look at or to choose may show any minute.`,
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
          hop: {
            description:
              "A clock that turns hops whole hours: its short hand a number for each hour, past 12 to 1 and back past 1 to 12, its long hand a whole turn, so half past stays half past; never past a whole turn from its start, either way.",
            type: "object",
            properties: {
              clocks: {
                description:
                  "The clocks that turn, in the order the solver tries them: each with a time on the hour or at half past, its hands not swapped, and none of them a clock to choose.",
                type: "array",
                items: ref("A clock that turns.", "clock"),
                minItems: 1,
                maxItems: maxTurning,
                uniqueItems: true,
              },
            },
            required: ["clocks"],
            unevaluatedProperties: false,
          },
          choose: {
            description:
              "A tap on a clock chooses it, another moving the choice, and on the one chosen lets it go.",
            type: "object",
            properties: {
              among: {
                description:
                  "The clocks a tap chooses among, in the order the solver tries them, none of them a clock that turns. With a goal, one of them, and no more, shows the time the goal asks.",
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
          "The goal, one: a time asked. Its key is the time, or on a scene that plays choose the clock that shows it. A state meets it where the clock a goal counts its hours from stands turned by those hours, or, that clock at its start, where the clock chosen shows the time; a wrong clock chosen meets none.",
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
          later: counted(
            "The time so many hours on from the time a clock shows, a step after a step.",
            maxSteps.later,
          ),
          earlier: counted(
            "The time so many hours back from the time a clock shows.",
            maxSteps.earlier,
          ),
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
      face: {
        description:
          "How a face writes its twelve hours: numbers, each of them; quarters, only 12, 3, 6 and 9; ticks, marks alone.",
        enum: [...faces],
      },
      time: {
        description: 'A time, "H:MM": the hour from 1 to 12, the minutes in two digits.',
        type: "string",
        pattern: timePattern,
      },
      move: {
        description: "A hop of a clock that turns, or a tap on a clock.",
        oneOf: [
          {
            description:
              "A hop: the clock turns by whole hours, on where the count is above 0 and back where it is below.",
            type: "object",
            properties: {
              hop: {
                description: "The clock and the hours.",
                type: "object",
                properties: {
                  clock: ref("The clock: one that turns.", "clock"),
                  by: {
                    description: "The hours: a button hops 1 or −1, a handle any count but 0.",
                    type: "integer",
                    minimum: -maxTurn,
                    maximum: maxTurn,
                    not: { description: "No hop.", const: 0 },
                  },
                },
                required: ["clock", "by"],
                unevaluatedProperties: false,
              },
            },
            required: ["hop"],
          },
          {
            description: "A tap on a clock to choose: it is chosen, and the one chosen let go.",
            type: "object",
            properties: { choose: ref("The clock.", "clock") },
            required: ["choose"],
          },
        ],
      },
      state: {
        description: "A member for each operation the scene plays.",
        type: "object",
        properties: {
          hops: {
            description:
              "On a scene that plays hop, each clock that turns with the whole hours it stands turned from its start, on above 0 and back below, 0 at its start.",
            type: "object",
            propertyNames: { description: "A clock that turns.", $ref: "#/$defs/clock" },
            additionalProperties: {
              description: "The hours.",
              type: "integer",
              minimum: -maxTurn,
              maximum: maxTurn,
            },
          },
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
