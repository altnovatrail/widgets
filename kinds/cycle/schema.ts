// The JSON Schema 2020-12 of the kind cycle: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — an ID two clocks share, a clock's own face that
// is the dial's, hands swapped at 12:00, a row, a hop or a choice of a clock the dial lacks, a
// clock in two rows or in none, a clock that turns or that a goal reads with no time to read or
// with minutes that count in no fives, a clock both to turn and to choose, steps of a goal that
// pass a whole turn together, a count that its clock cannot hop, clocks to choose of which none or
// more than one shows the time a goal asks, how long between clocks that show one time, or to a
// clock that turns, a row asked that the dial lacks, that moves on by no one step or that holds a
// clock that turns — may still match it; and so may a wheel refused for an ID or a name
// two days share, a today, a start or a sheet's day that is no day of the wheel, a start or a
// sheet further from today than a day, a date asked that is today's, past the peg's reach of it or
// the other way from it than the goal counts, a mark of a date reached beside a day with a sheet or
// another mark, a goal whose day the peg that hops starts on or cannot reach, or a day to choose
// beside a peg that hops past a month; and so may a page or a strip refused for an ID or a name two
// days share, a day of the 1st or a day hidden that is no day of the page, a strip of fewer than 2
// dates or more than 14, a mark, a blot, a date asked, a start or a goal's date that is no date
// laid, a date that is two of marked, blotted and asked, the n-th day of a name where the month has
// fewer, days that end past the last date, a goal whose date the peg that hops starts on, days a
// month of 28 has five times, or days that leave the 1st no day, more than one, or the one it
// starts under. And so may two clocks that part refused for a time asked that is no whole hour of
// theirs, for minutes they never come to be apart, or for two wrong ones that go alike; and a ring
// refused for a jump of a whole round, a size offered twice, more jumps than its sizes go, or a
// goal its jumps do not lay.
import type { Json } from "../../cores/kind.js";
import { colors, pictures } from "../line/things.js";
import {
  asked,
  faces,
  five,
  fiveTimePattern,
  hourMinutes,
  idPattern,
  maxClocks,
  maxInRow,
  maxLabel,
  maxRows,
  maxTurn,
  minClocks,
  minShown,
  timePattern,
  turnMinutes,
} from "./dial.js";
import { driftWays, maxDrift, maxDriftHours, minDriftHours } from "./drift.js";
import { driftGoalNames, driftOperationNames, maxApart } from "./driftScene.js";
import {
  dateKeyPattern,
  maxAskDays,
  maxAway,
  maxBlots,
  maxMarks,
  maxNth,
  maxStrip,
  minLength,
  minStrip,
  pageMemberNames,
  stripMemberNames,
} from "./page.js";
import { pageGoalNames, pageOperationNames, stripGoalNames, timesNames } from "./pageScene.js";
import {
  maxCounted,
  maxDigits,
  maxPlaces,
  maxTaken,
  maxTimes,
  minPlaces,
  minTimes,
} from "./ring.js";
import { maxClaim, maxJumps, maxSizes, ringGoalNames, ringOperationNames } from "./ringScene.js";
import {
  bothFives,
  bothHops,
  bothHours,
  goalNames,
  keptHour,
  maxByMinutes,
  maxMinuteSteps,
  maxSteps,
  maxTurning,
  minAmong,
  nearHours,
  operationNames,
} from "./scene.js";
import {
  dayPattern,
  maxDate,
  maxHops,
  maxId,
  maxName,
  maxReached,
  maxSheets,
  maxShort,
  maxTag,
  monthHops,
  nearHops,
  reserved,
  type Unit,
  weekDays,
  yearMonths,
} from "./wheel.js";
import { wheelGoalNames } from "./wheelScene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.12";

/** The most hops a clock stands turned from its start in any scene: a whole turn by five minutes. */
const mostHops = turnMinutes / five;

/** The minutes past an hour that count in fives, from none, of a count of how long. */
const minutesOfHour: readonly number[] = Array.from(
  { length: hourMinutes / five },
  (_, i) => i * five,
);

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

/** A goal that counts whole hours from a clock, in so many steps at most, or minutes. */
const counted = (description: string, steps: number): Schema => ({
  description,
  type: "object",
  properties: {
    from: ref(
      "The clock the count starts from: one with a time whose minutes count in fives, its hands not swapped.",
      "clock",
    ),
    hours: {
      description: `The steps, each whole hours, counted one after another: ${maxTurn} together at most, a whole turn.`,
      type: "array",
      items: { description: "A step: its hours.", type: "integer", minimum: 1, maximum: maxTurn },
      minItems: 1,
      maxItems: steps,
    },
    minutes: {
      description: `The steps, each minutes that count in fives, counted one after another, as 80 for 1 hour 20 minutes: ${turnMinutes} together at most, a whole turn. In place of the hours, on a clock that turns by minutes or only shows.`,
      type: "array",
      items: {
        description: "A step: its minutes.",
        type: "integer",
        minimum: five,
        maximum: turnMinutes,
        multipleOf: five,
      },
      minItems: 1,
      maxItems: maxMinuteSteps,
    },
  },
  required: ["from"],
  oneOf: [
    {
      description: "The steps in hours.",
      properties: named(["hours"], "The member"),
      required: ["hours"],
    },
    {
      description: "The steps in minutes.",
      properties: named(["minutes"], "The member"),
      required: ["minutes"],
    },
  ],
  unevaluatedProperties: false,
});

/** A scene with the goal and the operation named, each among its own names, as a `not` holds it. */
const beside = (description: string, goal: string, operation: string): Schema => ({
  description,
  properties: {
    goal: {
      description: `The goal, ${goal}.`,
      properties: named(goalNames, "The goal"),
      required: [goal],
      unevaluatedProperties: false,
    },
    operations: {
      description: `The operations, ${operation} among them.`,
      properties: named(operationNames, "The operation"),
      required: [operation],
      unevaluatedProperties: false,
    },
  },
  required: ["goal", "operations"],
});

/** A text of the scene, in the lesson's language, of so many characters at most. */
const text = (description: string, max: number): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: max,
});

/** The members of a sheet, and of the wheel. */
const sheetMembers = ["at", "tag", "day"] as const;
const wheelMembers = ["days", "months", "today", "start", "sheets", "marks", "dates"] as const;

/**
 * A sheet that gives the members named. At a place — an item of the sheets — it names every
 * member a sheet has and is closed, as the conventions ask of an object there.
 */
const sheetWith = (description: string, required: readonly string[], place: boolean): Schema => ({
  description,
  properties: named(place ? sheetMembers : required, "The member"),
  required: [...required],
  ...(place ? { unevaluatedProperties: false } : {}),
});

/** The sheet asked: one beside no day. */
const askedSheet: Schema = {
  description: "A sheet asked: one beside no day.",
  not: sheetWith("A sheet beside a day.", ["at"], false),
};

/** The sheet a date is counted from. */
const datedSheet = sheetWith("A sheet beside a day with its date.", ["at", "day"], true);

/** The seven days of a wheel or of a page, or the twelve months of a wheel, each with its words. */
const places = (description: string, short: string, unit: Unit, count: number): Schema => ({
  description,
  type: "array",
  items: {
    description: `A ${unit}.`,
    type: "object",
    properties: {
      id: ref(`The ${unit}'s ID, which is its part.`, "day"),
      label: text(
        `The ${unit}'s name in the lesson's language, as a task's option writes it.`,
        maxName,
      ),
      short: text(short, maxShort),
    },
    required: ["id", "label", "short"],
    unevaluatedProperties: false,
  },
  minItems: count,
  maxItems: count,
});
const sevenDays = (description: string, short: string): Schema =>
  places(description, short, "day", weekDays);

/** What a page and a strip lay on their dates, and the peg's start. */
const dated = (what: string): Schema => ({
  marks: {
    description: `The marks, each under its date as the member's name: ${maxMarks} at most, each on a date of ${what} that no blot covers and no "?" stands for.`,
    type: "object",
    propertyNames: { description: "A date.", type: "string", pattern: dateKeyPattern },
    additionalProperties: { ...ref("The date's mark.", "mark"), unevaluatedProperties: false },
    maxProperties: maxMarks,
  },
  blots: {
    description: `The dates under a blot, each once: the blot hides the date's number. Each is a date of ${what}.`,
    type: "array",
    items: ref("A date under a blot.", "date"),
    maxItems: maxBlots,
    uniqueItems: true,
  },
  ask: {
    description: `The date drawn as a "?" in place of its number, a date of ${what} under no blot and with no mark; none where null or left out.`,
    oneOf: [ref("The date.", "date"), { description: "None.", type: "null" }],
  },
  start: ref(
    `The date the peg starts on, a date of ${what}; ${what} has no peg where left out. A scene that plays hop gives it.`,
    "date",
  ),
});

/** The month's page: its days, the day of the 1st, its length and what lies on its dates. */
const page: Schema = {
  description:
    "The month's page: the dates from the 1st to the month's last in rows of weeks, under seven columns headed by the days.",
  type: "object",
  properties: {
    days: sevenDays(
      "The seven days over the columns, from the left, each with an ID and a name of its own.",
      "The name written over the column.",
    ),
    first: ref(
      "The day of the 1st: the column the dates start under. Left out only where the scene plays begin: a learner lays it. Beside begin, where the dates start before the first tap.",
      "day",
    ),
    length: {
      description: "The days of the month.",
      type: "integer",
      minimum: minLength,
      maximum: maxDate,
    },
    ...dated("the page"),
    askDays: {
      description: `The days whose columns are headed by a "?" in place of the name, each once: ${maxAskDays} at most, so that one name at least is left to count the others from.`,
      type: "array",
      items: ref("A day of the page.", "day"),
      maxItems: maxAskDays,
      uniqueItems: true,
    },
  },
  required: ["days", "length"],
  unevaluatedProperties: false,
};

/** The strip: its first date and its last, and what lies on its dates. */
const strip: Schema = {
  description: `The strip: ${minStrip} to ${maxStrip} dates of one month in a row, with no day of the week.`,
  type: "object",
  properties: {
    first: ref("The first date of the strip.", "date"),
    last: ref(
      `The last date of the strip, ${minStrip - 1} to ${maxStrip - 1} days after the first.`,
      "date",
    ),
    ...dated("the strip"),
  },
  required: ["first", "last"],
  unevaluatedProperties: false,
};

/** The wheel: its days, the day it stands on, the peg's start and its sheets. */
const wheel: Schema = {
  description:
    "The wheel: the seven days of the week round a circle, or in their place the twelve months of the year, the day the scene stands on, the peg's start and the torn-off sheets. On a wheel of the months each of these names a month where it says a day; it writes no dates and has no sheet asked.",
  type: "object",
  properties: {
    days: sevenDays(
      "The seven days, from the top of the wheel and on clockwise, each with an ID and a name of its own.",
      "The name written on the wheel.",
    ),
    months: places(
      "The twelve months, from the top of the wheel and on clockwise, each with an ID and a name of its own.",
      "The name written on the wheel.",
      "month",
      yearMonths,
    ),
    today: ref("The day the scene stands on, which a goal counts from.", "day"),
    start: ref(
      "The day the peg starts on: today, the day before it or the day after; today where left out.",
      "day",
    ),
    sheets: {
      description: "The torn-off sheets: one beside a day at most, and one asked at most.",
      type: "array",
      items: {
        description:
          "A sheet: beside the day the task names, or, with no day to stand beside, the sheet asked, whose day is the answer.",
        type: "object",
        properties: {
          at: ref(
            "The day the sheet stands beside: today, the day before it or the day after. Left out on the sheet asked.",
            "day",
          ),
          tag: text("The words on the sheet, as today or yesterday.", maxTag),
          day: {
            description:
              "The date on the sheet; none where left out. The sheet asked has one, counted from the date on the sheet beside a day.",
            type: "integer",
            minimum: 1,
            maximum: maxDate,
          },
        },
        required: ["tag"],
        anyOf: [
          {
            description: "A sheet beside a day.",
            properties: named(["at"], "The member"),
            required: ["at"],
          },
          {
            description: "The sheet asked, with its date.",
            properties: named(["day"], "The member"),
            required: ["day"],
          },
        ],
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxSheets,
      allOf: [
        {
          description: "One sheet stands beside a day, and no more.",
          not: {
            description: "Two sheets beside days.",
            minItems: 2,
            items: sheetWith("A sheet beside a day.", ["at"], true),
          },
        },
        {
          description: "One sheet is asked, and no more.",
          not: { description: "Two sheets asked.", minItems: 2, items: askedSheet },
        },
        {
          description:
            "The date of the sheet asked is counted from the date on the sheet beside a day.",
          if: { description: "A sheet asked among them.", contains: askedSheet },
          // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
          then: { description: "A dated sheet beside a day among them.", contains: datedSheet },
        },
      ],
    },
    marks: {
      description:
        "On a wheel of the days: the marks of dates the count reaches on its way, as the same date a month on, each a tag beside the day its days come to, which the wheel finds itself; a day with a sheet or another mark takes none. A lesson's step may hide one, its room kept.",
      type: "array",
      items: {
        description: "A mark of a date reached.",
        type: "object",
        properties: {
          days: {
            description:
              "The days it lies from today, on above 0 and back below, as 31 for the same date after a month of 31 days.",
            type: "integer",
            minimum: -maxHops,
            maximum: maxHops,
            not: { description: "Today itself.", const: 0 },
          },
          tag: text("The words on the mark, as the date.", maxTag),
        },
        required: ["days", "tag"],
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxReached,
    },
    dates: {
      description:
        "Whether the peg and the strip write the date each hop reaches, counted from the date on the sheet beside a day; false where left out.",
      type: "boolean",
    },
  },
  required: ["today"],
  oneOf: [
    {
      description: "A wheel of the days.",
      properties: named(["days"], "The member"),
      required: ["days"],
    },
    {
      description: "A wheel of the months, with no dates, each of its sheets beside a month.",
      properties: {
        ...named(["months"], "The member"),
        sheets: {
          description: "The sheets.",
          items: {
            description: "A sheet beside a month.",
            properties: named(sheetMembers, "The member"),
            required: ["at"],
            unevaluatedProperties: false,
          },
        },
      },
      required: ["months"],
      not: {
        description: "Dates, or marks of dates.",
        anyOf: [
          {
            description: "Dates.",
            properties: named(["dates"], "The member"),
            required: ["dates"],
          },
          {
            description: "Marks of dates.",
            properties: named(["marks"], "The member"),
            required: ["marks"],
          },
        ],
      },
    },
  ],
  allOf: [
    {
      description: "The dates written are counted from the date on the sheet beside a day.",
      if: {
        description: "A wheel that writes dates.",
        properties: { dates: { description: "Written.", const: true } },
        required: ["dates"],
      },
      // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
      then: {
        description: "A dated sheet beside a day among its sheets.",
        properties: { sheets: { description: "The sheets.", contains: datedSheet } },
        required: ["sheets"],
      },
    },
  ],
  unevaluatedProperties: false,
};

/** The minutes a wrong clock goes ahead in an hour, or falls behind. */
const driftWay = {
  gains: {
    description: "The minutes the wrong clock goes ahead of the true time in an hour.",
    type: "integer",
    minimum: 1,
    maximum: maxDrift,
  },
  loses: {
    description: "The minutes the wrong clock falls behind the true time in an hour.",
    type: "integer",
    minimum: 1,
    maximum: maxDrift,
  },
} as const satisfies Record<(typeof driftWays)[number], Schema>;

/** The one of the two a wrong clock gives. */
const oneWay: readonly Schema[] = driftWays.map((way) => ({
  description: `The wrong clock ${way} time.`,
  properties: named([way], "The member"),
  required: [way],
}));

/** Two clocks that go together, one of them wrong or both, and the table of their hours. */
const drift: Schema = {
  description:
    "Two clocks set alike at the start, the right one and a wrong one, which goes ahead or falls behind by as many minutes in every hour, or two wrong ones, each by its own; under them, or beside, a table with a line for each hour gone: the hours, what each clock shows, and of two wrong ones how many minutes apart they are.",
  type: "object",
  properties: {
    face: ref("How both faces write their twelve hours.", "face"),
    start: ref("The time both clocks show at the start, when a wrong one was right.", "time"),
    ...driftWay,
    clocks: {
      description:
        'Two wrong clocks, in place of one beside a right one: the first, whose part is "first", then the second, "second"; what the two do in an hour is not the same.',
      type: "array",
      items: {
        description: "A wrong clock, by what it does in an hour.",
        type: "object",
        properties: driftWay,
        oneOf: [...oneWay],
        unevaluatedProperties: false,
      },
      minItems: 2,
      maxItems: 2,
    },
    told: {
      description:
        'Beside two wrong clocks: the true time told, in a column of the table. Not where the goal asks it; there the column is laid with a "?" in each line.',
      const: true,
    },
    within: {
      description: `The most hours the clocks go on from the start, and the lines of the table after its first; ${maxDriftHours} where left out.`,
      type: "integer",
      minimum: minDriftHours,
      maximum: maxDriftHours,
    },
  },
  required: ["face", "start"],
  oneOf: [
    ...oneWay,
    {
      description: "Two wrong clocks.",
      properties: named(["clocks"], "The member"),
      required: ["clocks"],
    },
  ],
  dependentRequired: { told: ["clocks"] },
  unevaluatedProperties: false,
};

/** The times two wrong clocks show at once. */
const facesAt: Schema = {
  description: "The times the two wrong clocks show at once, the first's before the second's.",
  type: "array",
  items: ref("A clock's time.", "time"),
  minItems: 2,
  maxItems: 2,
};

/** The ring: its places, or the digit whose last digits come round on it. */
const ring: Schema = {
  description:
    "The ring, places in a round. Of rests, 3 to 12 places from 0 at the top, so that a count laid on it stops at what it leaves over by as many. Or of last digits, those a number has taken as a factor once, twice and on, until the first comes again.",
  type: "object",
  properties: {
    places: {
      description: "Of rests: how many places the ring has.",
      type: "integer",
      minimum: minPlaces,
      maximum: maxPlaces,
    },
    times: {
      description: "Of last digits: the last digit of the number taken as a factor.",
      type: "integer",
      minimum: minTimes,
      maximum: maxTimes,
    },
    taken: {
      description: `Of last digits: how many times the number is taken; ${maxCounted} at most where the scene plays jump.`,
      type: "integer",
      minimum: 1,
      maximum: maxTaken,
    },
  },
  oneOf: [
    {
      description: "A ring of rests.",
      properties: named(["places"], "The member"),
      required: ["places"],
    },
    {
      description: "A ring of last digits.",
      properties: named(["times"], "The member"),
      required: ["times"],
    },
  ],
  dependentRequired: { taken: ["times"] },
  unevaluatedProperties: false,
};

/** The jumps of a ring of rests. */
const jump: Schema = {
  description: `On a ring. Of rests, the token jumps on by a number of places, past the last to 0, a button for each size. Of last digits, the token counts the times taken once the ring is closed: by whole rounds, one, ten or a hundred at once, and by single places; the operation then has no member.`,
  type: "object",
  properties: {
    by: {
      description:
        "Of rests, and there required: the sizes of the jumps, each less than a whole round.",
      type: "array",
      items: {
        description: "A size: its places.",
        type: "integer",
        minimum: 1,
        maximum: maxPlaces - 1,
      },
      minItems: 1,
      maxItems: maxSizes,
      uniqueItems: true,
    },
    within: {
      description: `Of rests: the most jumps, each with its room on the strip; ${maxJumps.join(", ")} at most with one size, two and three, and so many where left out.`,
      type: "integer",
      minimum: 1,
      maximum: maxJumps[0],
    },
  },
  unevaluatedProperties: false,
};

/** The goal of a ring of rests: what a sum, or so many jumps alike, leaves over. */
const rest: Schema = {
  description:
    "On a ring of rests: what the jumps leave over, a sum, so many alike or a chain of both, by as many as the ring has places.",
  type: "object",
  properties: {
    jumps: {
      description: "The jumps, term by term, each one the scene offers.",
      type: "array",
      items: {
        description: "A term: a jump, taken once or more.",
        type: "object",
        properties: {
          by: {
            description: "The places of the jump, less than a whole round.",
            type: "integer",
            minimum: 1,
            maximum: maxPlaces - 1,
          },
          times: {
            description: "How many times it is taken; once where left out.",
            type: "integer",
            minimum: 1,
            maximum: maxJumps[0],
          },
        },
        required: ["by"],
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxJumps[0],
    },
  },
  required: ["jumps"],
  unevaluatedProperties: false,
};

/** The members of two clocks that part and of a ring, of the goals and the operations of each. */
const placed = {
  drift: {
    drift: ["face", "start", ...driftWays, "clocks", "told", "within"],
    operations: driftOperationNames,
    goal: driftGoalNames,
  },
  ring: {
    ring: ["places", "times", "taken"],
    operations: ringOperationNames,
    goal: ringGoalNames,
  },
} as const satisfies Record<string, Record<string, readonly string[]>>;

/** A scene of the mode named whose member at a place gives a member of its own. */
const giving = <M extends keyof typeof placed>(
  description: string,
  of: M,
  member: string & keyof (typeof placed)[M],
  name: string,
): Schema => ({
  description,
  properties: {
    [member]: {
      description: `The ${member}.`,
      properties: named(
        (placed[of] as Record<string, readonly string[]>)[member] ?? [],
        "The member",
      ),
      required: [name],
      unevaluatedProperties: false,
    },
  },
  required: [member],
});

/** A goal of two clocks that part: the time of one, asked by the other's. */
const byTime = (description: string, time: string): Schema => ({
  description,
  type: "object",
  properties: { time: ref(time, "time") },
  required: ["time"],
  unevaluatedProperties: false,
});

/** Days of the month that come so many times, of the goal first. */
const comes = (times: number): Schema => ({
  description: `The days that come ${times} times, each once.`,
  type: "array",
  items: ref("A day of the page.", "day"),
  maxItems: weekDays,
  uniqueItems: true,
});

/** A goal of a wheel: a day so many days from today, or a month so many months from it. */
const days = (description: string): Schema => ({
  description,
  type: "object",
  properties: {
    days: {
      description:
        "The days. Left out where a sheet is asked, whose date counts them from today's.",
      type: "integer",
      minimum: 1,
      maximum: maxHops,
    },
    months: {
      description: "On a wheel of the months, the months, in place of the days.",
      type: "integer",
      minimum: 1,
      maximum: nearHops,
    },
  },
  unevaluatedProperties: false,
});

/** A scene of a wheel of the months. */
const ofMonths: Schema = {
  description: "A wheel of the months.",
  properties: {
    wheel: {
      description: "The wheel.",
      properties: named(wheelMembers, "The member"),
      required: ["months"],
      unevaluatedProperties: false,
    },
  },
  required: ["wheel"],
};

/** How the goals of a wheel give their days: each of them in the form given, where it is asked. */
const counts = (description: string, form: Schema): Schema => ({
  description,
  properties: {
    goal: {
      description: "The goal.",
      properties: {
        ...named([...goalNames, ...pageGoalNames, ...driftGoalNames, ...ringGoalNames], "The goal"),
        ...Object.fromEntries(
          wheelGoalNames.map((name) => [name, { description: `The goal ${name}.`, ...form }]),
        ),
      },
      unevaluatedProperties: false,
    },
  },
});

/** A scene of a mode: one that gives the mode's member. */
const of = (name: string): Schema => ({
  description: `A scene that gives ${name}.`,
  properties: named([name], "The mode"),
  required: [name],
});

/**
 * What a mode's scene plays and asks: its operations, each with its own members, and its goals,
 * each by its name alone or in the form given.
 */
const mode = (
  what: string,
  operations: { readonly [name: string]: Schema },
  goals: readonly string[],
  forms: Schema = {},
): Schema => ({
  description: `On ${what}.`,
  properties: {
    operations: {
      description: `The operations of ${what}.`,
      properties: Object.fromEntries(
        Object.entries(operations).map(([name, form]) => [
          name,
          { description: `The operation ${name} of ${what}.`, ...(form as Schema) },
        ]),
      ),
      unevaluatedProperties: false,
    },
    goal: {
      description: `The goal of ${what}.`,
      properties: { ...named(goals, "The goal"), ...forms },
      unevaluatedProperties: false,
    },
  },
});

/** An operation with no member. */
const bare: Schema = { maxProperties: 0 };

/** What a ring of either form plays and asks beside the other. */
const ringForms: Schema = {
  description: "The two forms of a ring.",
  if: giving("A ring of rests.", "ring", "ring", "places"),
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: mode(
    "a ring of rests",
    {
      jump: {
        properties: named(["by", "within"], "The member"),
        required: ["by"],
        unevaluatedProperties: false,
      },
      suppose: { maxProperties: 0 },
    },
    ["rest"],
  ),
  else: {
    ...mode("a ring of last digits", { jump: bare, times: bare, suppose: bare }, [
      "last-digit",
      "length",
    ]),
    if: {
      description: "The times taken counted, or asked.",
      anyOf: [
        giving("The operation jump.", "ring", "operations", "jump"),
        giving("The goal last-digit.", "ring", "goal", "last-digit"),
      ],
    },
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: giving("The times taken.", "ring", "ring", "taken"),
  },
};

/** A supposition needs the jumps beside it, and a goal whose answer is a place. */
const ringSupposes: Schema = {
  description: "What a supposition of a ring stands beside.",
  if: giving("A supposition.", "ring", "operations", "suppose"),
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: "The jumps, and a goal whose answer is a place.",
    allOf: [
      giving("The operation jump.", "ring", "operations", "jump"),
      {
        description: "The goal.",
        anyOf: ["rest", "last-digit"].map((name) =>
          giving(`The goal ${name}.`, "ring", "goal", name),
        ),
      },
    ],
  },
};

/** A page's scene whose operations include one named. */
const pagePlays = (name: string): Schema => ({
  description: `A scene that plays ${name}.`,
  properties: {
    operations: {
      description: `The operations, ${name} among them.`,
      properties: named(pageOperationNames, "The operation"),
      required: [name],
      unevaluatedProperties: false,
    },
  },
  required: ["operations"],
});

/** What a page is and asks where a learner lays its 1st, and where the scene gives it. */
const begun = (description: string, more: Schema, goals: readonly string[]): Schema => ({
  description,
  properties: {
    page: {
      description: "The page.",
      properties: named(pageMemberNames, "The member"),
      ...more,
      unevaluatedProperties: false,
    },
    goal: {
      description: "The goal.",
      properties: named(goals, "The goal"),
      unevaluatedProperties: false,
    },
  },
});

/** The hop of a peg: whether a week is hopped at once, and no other member. */
const pegHop: Schema = { properties: named(["week"], "The member"), unevaluatedProperties: false };

/**
 * A page or a strip whose peg hops has the date the peg starts on: the rule of a mode of dates,
 * beside what the mode plays and asks.
 */
const hopped = (name: string, members: readonly string[]): Schema => ({
  if: {
    description: "A scene that plays hop.",
    properties: {
      operations: {
        description: "The operations, hop among them.",
        properties: named(pageOperationNames, "The operation"),
        required: ["hop"],
        unevaluatedProperties: false,
      },
    },
    required: ["operations"],
  },
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: "The date the peg starts on.",
    properties: {
      [name]: {
        description: `The ${name}, with the peg's start.`,
        properties: named(members, "The member"),
        required: ["start"],
        unevaluatedProperties: false,
      },
    },
  },
});

/** The kind's scene schema, assembled from its parts. */
export function cycleSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind cycle",
    description:
      'A scene of one of six modes. A dial: clocks in rows, each a round face of twelve hours with a short hour hand and a long minute hand, the operations the scene plays — a clock that turns by whole hours, by five minutes or by both, a clock chosen by a tap, a clock supposed turned with its hour kept — and at most one goal: the time a clock shows, the time some hours or minutes later or earlier than a clock\'s, the clock to choose that shows a time, how long it is from a clock\'s time to another\'s, or the time on the "?" that closes a row of clocks. A clock is the part of its ID, "A"; an hour of it "A-9"; the gap from an hour to the next "A-9-10", round past 12 "A-12-1"; its hands "A-short" and "A-long". A wheel: the seven days of the week round a circle with a peg, the operations — the peg hopped by whole days, a day chosen by a tap — and at most one goal: the day so many days after today, or before it. Or the twelve months of the year in place of the days, hopped, chosen and asked alike. A day is the part of its ID, "sat"; the gap from a day to the next "sat-sun"; the sheet beside a day "sheet-sat" and the sheet asked "sheet-asked"; the mark of a date reached "date-tue"; the peg "peg"; the buttons "back", "on" and "week"; a cell of the strip of the days counted "count-1". A page: the dates of a month in rows of weeks under the seven days, with a peg, an operation — the peg hopped from date to date, the 1st laid under a day by a tap, or the month supposed to have another length — and at most one goal: the day of the week of a date, how many dates stand under a day, the date so many days after a date, the days that come five times, or the day of the 1st by the days that come five times and four. A strip: a few dates in a row, with the peg, its hop and the goal of the date after a date. A date is the part of its number, "18"; the heading of a column "head-thu"; a row of weeks of a page "week-3"; the peg and the buttons as on a wheel. Two clocks that part: a right one and a wrong one that goes ahead or falls behind by some minutes in every hour, with a table of the hours, the operations — both hopped an hour on or back, the wrong one supposed to show a time — and at most one goal: what the wrong clock shows at a time, what time it is when the wrong clock shows one, how many minutes apart they are after some hours, or after how many hours they are so many minutes apart; or two wrong ones, which may also ask the hours or the true time by their two faces. The clocks are the parts "right" and "wrong", or "first" and "second", their hands "wrong-short" and "wrong-long", the lines of the table "line-0" and on, the buttons "back" and "on". A ring: places in a round, of what is left over or of the last digits that come round, the operations — a token that jumps on, the next last digit written, an answer supposed — and at most one goal: what a sum or so many jumps alike leaves over, the last digit of a number taken so many times as a factor, or how many places the digits take to come round. A place of rests is the part "place-0" and on, by what is left over, and one of digits "place-1" and on, by its order; the strip of the jumps "jumps"; the buttons "jump-6", "times", "round", "round-10", "round-100" and "on". Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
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
                  description: `The time the clock shows, or "${asked}": a face with no hands and a "${asked}" at its hub, the asked clock of a row. The minutes of a clock that turns or that a goal reads count in fives; a clock only to look at or to choose may show any minute.`,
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
      wheel,
      page,
      strip,
      drift,
      ring,
      operations: {
        description: "The operations the scene plays, by their names; none where it plays none.",
        type: "object",
        properties: {
          hop: {
            description: `On a dial, a clock that turns hops whole hours: its short hand a number for each hour, past 12 to 1 and back past 1 to 12, its long hand a whole turn, so half past stays half past; never past a whole turn from its start, either way. Or, where the scene gives minutes, five minutes: its long hand a number for each hop, its short hand a twelfth as far, so that past 12 the hour goes on; never past the hours within, from its start, either way. Or both, whole hours and five minutes, each by a hop of its own and counted apart: never past the hours within by the first, nor past ${bothFives} hops, an hour, by the second. On a wheel, the peg hops whole days round it, past the last day to the first; never more than ${nearHops} days from its start, either way, or ${monthHops} where the goal counts further than ${nearHops}, or ${maxHops} where it counts further than ${monthHops}. On a page or a strip, the peg hops whole days from date to date, a week a row down the page; never off the dates laid. On two clocks that part, both hop an hour, never before their start nor past the table.`,
            type: "object",
            properties: {
              clocks: {
                description:
                  "On a dial, and there required: the clocks that turn, in the order the solver tries them: each with a time whose minutes count in fives, its hands not swapped, and none of them a clock to choose. One alone where it turns by minutes.",
                type: "array",
                items: ref("A clock that turns.", "clock"),
                minItems: 1,
                maxItems: maxTurning,
                uniqueItems: true,
              },
              minutes: {
                description:
                  "On a dial: the minutes a hop takes, from a number of the face to the next; an hour where left out. Or a list of both hops, the hour first, on a clock that turns by either.",
                oneOf: [
                  { description: "Five minutes a hop.", const: five },
                  {
                    description: "A hop of an hour and one of five minutes, counted apart.",
                    type: "array",
                    prefixItems: [
                      { description: "The hour.", const: bothHops[0] },
                      { description: "The five minutes.", const: bothHops[1] },
                    ],
                    minItems: bothHops.length,
                    maxItems: bothHops.length,
                  },
                ],
              },
              within: {
                description: `On a dial whose clock turns by minutes: the most whole hours it stands turned from its start, either way; ${nearHours} where left out. Where it turns by both hops, the most it stands turned by the hop of an hour; ${bothHours} where left out.`,
                type: "integer",
                minimum: 1,
                maximum: maxTurn,
              },
              week: {
                description:
                  "On a wheel, a page or a strip: whether a week is hopped at once, by a button of its own; false where left out.",
                type: "boolean",
              },
            },
            unevaluatedProperties: false,
          },
          jump,
          times: {
            description:
              "On a ring of last digits: the last digit is multiplied on, and the last digit of that laid on the next place, until the first comes again and closes the ring. A ring whose scene does not play it is given whole.",
            type: "object",
            unevaluatedProperties: false,
          },
          suppose: {
            description:
              "What a fork's option may suppose, the next move taking it away and no goal met. On two clocks that part, that the wrong one shows a time so many hours on, or that two wrong ones are so many minutes apart then. On a ring, that the answer of its goal is a number. On a page, that the month has another length, 28 to 31 days. On a dial whose clock turns by minutes, the clock turned with its hour kept, the long hand moved on or back and the short hand left where it stood: hands no time gives, which meet no goal. Where the clock turns by both hops, the hour kept is the one its whole hours brought it to.",
            type: "object",
            properties: {
              hour: { description: "What becomes of the hour: it is kept.", const: keptHour },
            },
            unevaluatedProperties: false,
          },
          begin: {
            description:
              "On a page: a tap on a day's heading lays the 1st of the month under it, the dates following it, and a tap on another moves it there. The page then hides no name of a day and has no peg, and a goal asks the day of the 1st.",
            type: "object",
            unevaluatedProperties: false,
          },
          choose: {
            description: `A tap on a clock of a dial, or on a day of a wheel, chooses it, another moving the choice, and on the one chosen lets it go. On a wheel it has no member: every day is one to tap; and none is beside a peg that hops further than ${monthHops} days.`,
            type: "object",
            properties: {
              among: {
                description:
                  "On a dial, and there required: the clocks a tap chooses among, in the order the solver tries them, none of them a clock that turns. With a goal, one of them, and no more, shows the time the goal asks.",
                type: "array",
                items: ref("A clock to choose.", "clock"),
                minItems: minAmong,
                maxItems: maxClocks,
                uniqueItems: true,
              },
            },
            unevaluatedProperties: false,
          },
        },
        unevaluatedProperties: false,
      },
      goal: {
        description:
          "The goal, one. On a dial, a time asked: its key is the time, or on a scene that plays choose the clock that shows it; a state meets it where the clock a goal counts from stands turned by that count — one that turns by both hops by its whole hours and then the fives past them —, or, that clock at its start, where the clock chosen shows the time; a wrong clock chosen meets none, and nor does a clock supposed turned. Or, on a dial, how long: its key is the hours, a number, or the hours and the minutes where the count is not of whole hours, and a state meets it where the clock it is counted from stands turned on by it. On a wheel, a day asked: its key is the day; a state meets it where the peg stands hopped from its start by the very days the goal counts, those to today and the goal's own, or, the peg at its start, where the day chosen is the day asked; a wrong day chosen meets none. On a page, the day of a date: its key is the day, and no state meets it; or how many dates stand under a day: its key is that number, and no state meets it. On a page or a strip, the date after a date: its key is the date, a number, and a state meets it where the peg stands on that date. On a page, the days that come five times: its key is those days, and no state meets it; or the day of the 1st: its key is the day, and a state meets it where the 1st is laid under it. On two clocks that part, a time, its key that time, or the hours, a number: a state meets it where the clocks have gone the hours it counts, and a supposition meets none; or the minutes they are apart, a number, met there too. On a ring, a number: a state meets it where the very jumps of the goal are made, in any order, where the times taken are counted whole, or where the ring of last digits is closed.",
        type: "object",
        properties: {
          read: {
            description: "The time a clock shows.",
            type: "object",
            properties: {
              clock: ref(
                "The clock: one with a time whose minutes count in fives, its hands not swapped.",
                "clock",
              ),
            },
            required: ["clock"],
            unevaluatedProperties: false,
          },
          later: counted(
            "The time so many hours, or so many minutes, on from the time a clock shows, a step after a step.",
            maxSteps.later,
          ),
          earlier: counted(
            "The time so many hours, or so many minutes, back from the time a clock shows, minutes a step after a step.",
            maxSteps.earlier,
          ),
          which: {
            description: "The clock to choose that shows a time; the scene plays choose.",
            type: "object",
            properties: {
              time: {
                description: "The time, its minutes counting in fives.",
                type: "string",
                pattern: fiveTimePattern,
              },
            },
            required: ["time"],
            unevaluatedProperties: false,
          },
          "how-long": {
            description: `How long: from the time a clock shows on to the time another shows, round past 12: whole hours, 1 to ${maxTurn - 1}, or hours and minutes. The two show two times: clocks that show one time are no time apart and a whole turn apart alike. The scene plays no choose.`,
            type: "object",
            properties: {
              from: ref(
                "The clock the count starts from: one with a time whose minutes count in fives, its hands not swapped.",
                "clock",
              ),
              to: ref(
                "The clock it is counted to: one with such a time too, which does not turn.",
                "clock",
              ),
            },
            required: ["from", "to"],
            unevaluatedProperties: false,
          },
          next: {
            description: `The time on the "${asked}" that closes a row of clocks: the row's last clock, and that one alone, has a "${asked}"; the ${minShown} clocks or more before it each show a time whose minutes count in fives and move on by one step, the same from each to the next, of whole hours or of minutes; none of them turns.`,
            type: "object",
            properties: {
              row: {
                description: "The row, by its place among the rows from the top, counted from 1.",
                type: "integer",
                minimum: 1,
                maximum: maxRows,
              },
            },
            required: ["row"],
            unevaluatedProperties: false,
          },
          after: days(
            "On a wheel: the day so many days after today, or the month so many months after it, counted from today wherever the peg starts.",
          ),
          before: days(
            "On a wheel: the day so many days before today, or the month so many months before it, counted from today wherever the peg starts.",
          ),
          weekday: {
            description:
              "On a page: the day of the week a date stands under, whether its column's name is written or hidden.",
            type: "object",
            properties: { date: ref("The date, one of the page.", "date") },
            required: ["date"],
            unevaluatedProperties: false,
          },
          "how-many": {
            description:
              "On a page: how many dates of the month stand under a day, 4 or 5, whether its column's name is written or hidden.",
            type: "object",
            properties: { day: ref("The day, one of the page.", "day") },
            required: ["day"],
            unevaluatedProperties: false,
          },
          "five-times": {
            description:
              "On a page of 29 days or more: the days of the week the month has five times, those of the dates past four whole weeks.",
            type: "object",
            unevaluatedProperties: false,
          },
          first: {
            description:
              "On a page that plays begin: the day of the 1st, told by days of the week the month has five times and days it has four, which leave the 1st one day alone.",
            type: "object",
            properties: { five: comes(timesNames.five), four: comes(timesNames.four) },
            minProperties: 1,
            unevaluatedProperties: false,
          },
          "wrong-at": byTime(
            "On two clocks that part: what the wrong clock shows at a time.",
            "The time, by the right clock: a whole number of hours on from the start.",
          ),
          "right-at": {
            description:
              "On two clocks that part: what time it is when the wrong clock shows a time, or when two wrong ones show theirs.",
            type: "object",
            properties: {
              time: ref(
                "The time the wrong clock shows, at one whole hour after the start alone.",
                "time",
              ),
              times: facesAt,
            },
            minProperties: 1,
            maxProperties: 1,
            unevaluatedProperties: false,
          },
          "hours-gone": {
            description:
              "On two wrong clocks: how many whole hours after the start they show two times, at one such hour alone.",
            type: "object",
            properties: { times: facesAt },
            required: ["times"],
            unevaluatedProperties: false,
          },
          gap: {
            description:
              "On two clocks that part: how many minutes apart they are after so many hours.",
            type: "object",
            properties: {
              hours: {
                description: "The hours, no more than the clocks go.",
                type: "integer",
                minimum: 1,
                maximum: maxDriftHours,
              },
            },
            required: ["hours"],
            unevaluatedProperties: false,
          },
          rest,
          "last-digit": {
            description:
              "On a ring of last digits: the last digit of the number taken as a factor as many times as the ring says.",
            type: "object",
            unevaluatedProperties: false,
          },
          length: {
            description:
              "On a ring of last digits: how many places the digits take until the first comes again.",
            type: "object",
            unevaluatedProperties: false,
          },
          apart: {
            description:
              "On two clocks that part: after how many whole hours they are so many minutes apart.",
            type: "object",
            properties: {
              minutes: {
                description: "The minutes.",
                type: "integer",
                minimum: 1,
                maximum: maxApart,
              },
            },
            required: ["minutes"],
            unevaluatedProperties: false,
          },
          "date-after": {
            description:
              "On a page or a strip: the date so many days after a date, which lies on the dates laid, wherever the peg starts.",
            type: "object",
            properties: {
              from: {
                description:
                  "The date counted from: a date laid, or, on a page, the n-th day of a name, as the second Sunday.",
                oneOf: [
                  ref("A date.", "date"),
                  {
                    description: "The n-th day of a name of the month.",
                    type: "object",
                    properties: {
                      day: ref("The day, one of the page.", "day"),
                      nth: {
                        description: "Which of the month's days of that name, from 1.",
                        type: "integer",
                        minimum: 1,
                        maximum: maxNth,
                      },
                    },
                    required: ["day", "nth"],
                  },
                ],
                unevaluatedProperties: false,
              },
              days: {
                description: "The days.",
                type: "integer",
                minimum: 1,
                maximum: maxAway,
              },
            },
            required: ["from", "days"],
            unevaluatedProperties: false,
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    oneOf: [of("dial"), of("wheel"), of("page"), of("strip"), of("drift"), of("ring")],
    allOf: [
      {
        description:
          "A dial plays and asks what a dial has: its clocks that turn, by hours or one of them by minutes or by both, its clocks to choose among, its hour kept and a goal of a time or of how long.",
        if: of("dial"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: mode(
          "a dial",
          {
            hop: {
              properties: {
                clocks: { description: "The member clocks." },
                ...named(["minutes", "within"], "The member"),
              },
              required: ["clocks"],
              dependentRequired: { within: ["minutes"] },
              if: {
                description: "A hop of minutes.",
                properties: named(["minutes"], "The member"),
                required: ["minutes"],
              },
              // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
              then: {
                description: "One clock alone.",
                properties: {
                  clocks: { description: "The clock.", type: "array", maxItems: maxByMinutes },
                },
              },
              unevaluatedProperties: false,
            },
            suppose: {
              properties: named(["hour"], "The member"),
              required: ["hour"],
              unevaluatedProperties: false,
            },
            choose: {
              properties: named(["among"], "The member"),
              required: ["among"],
              unevaluatedProperties: false,
            },
          },
          goalNames,
        ),
      },
      {
        description:
          "A wheel plays and asks what a wheel has: its week, a choice with no member and a goal of a day.",
        if: of("wheel"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: mode("a wheel", { hop: pegHop, choose: { maxProperties: 0 } }, wheelGoalNames),
      },
      {
        description:
          "A page plays and asks what a page has: one operation at most, the peg's hop, the 1st laid or a length supposed, and no choice, and a goal of a day or of a date; its peg that hops has a start.",
        if: of("page"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          ...mode("a page", { hop: pegHop, begin: bare, suppose: bare }, pageGoalNames),
          ...hopped("page", pageMemberNames),
        },
      },
      {
        description: "A page plays one operation at most.",
        if: of("page"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "One operation at most.",
          properties: { operations: { description: "The operations.", maxProperties: 1 } },
        },
      },
      {
        description:
          "A page whose 1st a learner lays hides no name and has no peg, and asks the 1st alone; any other gives its 1st, and never asks it.",
        if: of("page"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The two pages.",
          if: pagePlays("begin"),
          // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
          then: begun(
            "The 1st is a learner's to lay.",
            {
              not: {
                description: "Names hidden, or a peg.",
                anyOf: ["askDays", "start"].map((name) => ({
                  description: `The member ${name}.`,
                  properties: named([name], "The member"),
                  required: [name],
                })),
              },
            },
            ["first"],
          ),
          else: begun(
            "The scene gives the 1st.",
            { required: ["first"] },
            pageGoalNames.filter((name) => name !== "first"),
          ),
        },
      },
      {
        description:
          "Two clocks that part play and ask what they have: the hop of both, and beside it alone a time supposed, and a goal of a time or of the hours.",
        if: of("drift"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          ...mode("two clocks that part", { hop: bare, suppose: bare }, driftGoalNames),
          not: {
            description: "A time supposed beside no hop.",
            properties: {
              operations: {
                description: "The operations.",
                properties: named(driftOperationNames, "The operation"),
                required: ["suppose"],
                not: {
                  description: "The hop.",
                  properties: named(["hop"], "The operation"),
                  required: ["hop"],
                },
                unevaluatedProperties: false,
              },
            },
            required: ["operations"],
          },
        },
      },
      {
        description:
          "The goals of two wrong clocks give the times of both, those of one the time of one; the true time told is not asked.",
        if: of("drift"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The clocks of the goal.",
          if: giving("Two wrong clocks.", "drift", "drift", "clocks"),
          // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
          then: mode(
            "two wrong clocks",
            { hop: bare, suppose: bare },
            driftGoalNames.filter((name) => name !== "wrong-at"),
            {
              "right-at": {
                description: "The goal right-at.",
                properties: named(["times"], "The member"),
                required: ["times"],
                unevaluatedProperties: false,
              },
            },
          ),
          else: mode(
            "a right clock and a wrong one",
            { hop: bare, suppose: bare },
            driftGoalNames.filter((name) => name !== "hours-gone"),
            {
              "right-at": {
                description: "The goal right-at.",
                properties: named(["time"], "The member"),
                required: ["time"],
                unevaluatedProperties: false,
              },
            },
          ),
          not: {
            description: "The true time told and asked.",
            allOf: [
              giving("The true time told.", "drift", "drift", "told"),
              giving("The goal right-at.", "drift", "goal", "right-at"),
            ],
          },
        },
      },
      {
        description: "A ring plays and asks what a ring of its form has.",
        if: of("ring"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          ...mode(
            "a ring",
            Object.fromEntries(ringOperationNames.map((name) => [name, {}])),
            ringGoalNames,
          ),
          allOf: [ringForms, ringSupposes],
        },
      },
      {
        description: "A token that counts goes no further than it can.",
        if: {
          description: "A ring whose times taken a token counts.",
          allOf: [
            giving("The times taken.", "ring", "ring", "taken"),
            giving("The operation jump.", "ring", "operations", "jump"),
          ],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The times taken.",
          properties: {
            ring: {
              description: "The ring.",
              properties: {
                ...named(placed.ring.ring, "The member"),
                taken: { description: "The times taken.", type: "integer", maximum: maxCounted },
              },
              unevaluatedProperties: false,
            },
          },
        },
      },
      {
        description:
          "A strip plays and asks what a strip has: the peg's hop and no choice, and the goal of a date counted from a date; its peg that hops has a start.",
        if: of("strip"),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          ...mode("a strip", { hop: pegHop }, stripGoalNames, {
            "date-after": {
              description: "The goal date-after, counted from a date.",
              properties: {
                from: { description: "A date: a strip has no days.", type: "integer" },
                days: { description: "The days." },
              },
              unevaluatedProperties: false,
            },
          }),
          ...hopped("strip", stripMemberNames),
        },
      },
      {
        description:
          "A goal of a wheel gives its days, or the date of the sheet asked counts them, never both; of a wheel of the months, its months.",
        if: {
          description: "A wheel with a sheet asked.",
          properties: {
            wheel: {
              description: "The wheel.",
              properties: {
                ...named(wheelMembers, "The member"),
                sheets: { description: "The sheets, one of them asked.", contains: askedSheet },
              },
              required: ["sheets"],
              unevaluatedProperties: false,
            },
          },
          required: ["wheel"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: counts("Beside a sheet asked, no days.", { maxProperties: 0 }),
        else: {
          description: "With no sheet asked, the days, or the months of a wheel of them.",
          if: ofMonths,
          // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
          then: counts("The months.", {
            properties: named(["months"], "The member"),
            required: ["months"],
            unevaluatedProperties: false,
          }),
          else: counts("The days.", {
            properties: named(["days"], "The member"),
            required: ["days"],
            unevaluatedProperties: false,
          }),
        },
      },
      {
        description: "A wheel of the months hops no week.",
        if: ofMonths,
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "A hop with no member.",
          properties: {
            operations: {
              description: "The operations.",
              properties: {
                ...named(operationNames, "The operation"),
                hop: { description: "The hop of a month.", maxProperties: 0 },
              },
              unevaluatedProperties: false,
            },
          },
        },
      },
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
      {
        description:
          "The goal how-long stands beside no operation choose: how long it is, no clock shows.",
        not: beside("The goal how-long beside the operation choose.", "how-long", "choose"),
      },
      {
        description: "An hour is kept on a clock that hops by minutes alone.",
        if: {
          description: "A scene of a dial that supposes the hour kept.",
          properties: {
            dial: { description: "The dial." },
            operations: {
              description: "The operations, suppose among them.",
              properties: named(operationNames, "The operation"),
              required: ["suppose"],
              unevaluatedProperties: false,
            },
          },
          required: ["dial", "operations"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "A hop of minutes among its operations.",
          properties: {
            operations: {
              description: "The operations, the hop of minutes among them.",
              properties: {
                ...named(operationNames, "The operation"),
                hop: {
                  description: "The hop, of minutes.",
                  properties: named(["clocks", "minutes", "within"], "The member"),
                  required: ["minutes"],
                  unevaluatedProperties: false,
                },
              },
              required: ["hop"],
              unevaluatedProperties: false,
            },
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
      day: {
        description: `A day's ID: a letter, then up to ${maxId - 1} letters and digits, and no name of another part of the wheel.`,
        type: "string",
        pattern: dayPattern,
        not: {
          description: "A name of another part of the wheel, or the head of one.",
          enum: [...reserved],
        },
      },
      date: {
        description: "A date: a day of a month, by its number.",
        type: "integer",
        minimum: 1,
        maximum: maxDate,
      },
      mark: {
        description:
          "A mark on a date: a picture drawn on it, or a colour its cell is filled with.",
        oneOf: [
          { description: "A picture of the one set.", enum: [...pictures] },
          {
            description: "A colour.",
            type: "object",
            properties: { color: { description: "The colour.", enum: [...colors] } },
            required: ["color"],
          },
        ],
      },
      move: {
        description:
          "A hop of a clock that turns, a hop of the peg of a wheel, a page or a strip, or of two clocks that part, a tap on a clock or on a day, the 1st of a page laid under a day, or what a fork's option supposes: a clock turned, a time of the wrong clock, two wrong ones some minutes apart, a month's length or the answer of a ring; or on a ring a jump of the token or the next last digits.",
        oneOf: [
          {
            description:
              "A hop: the clock turns by so many of its hops, whole hours or five minutes each, on where the count is above 0 and back where it is below.",
            type: "object",
            properties: {
              hop: {
                description: "The clock and the hops.",
                type: "object",
                properties: {
                  clock: ref("The clock: one that turns.", "clock"),
                  by: {
                    description: `The hops: a button makes 1 or −1, a handle any count but 0 that the clock goes, ${maxTurn} at most by whole hours.`,
                    type: "integer",
                    minimum: -mostHops,
                    maximum: mostHops,
                    not: { description: "No hop.", const: 0 },
                  },
                  minutes: {
                    description:
                      "On a clock that turns by both hops, and there required: the minutes of the hop, an hour's or five. On any other clock left out.",
                    enum: [...bothHops],
                  },
                },
                required: ["clock", "by"],
                unevaluatedProperties: false,
              },
            },
            required: ["hop"],
          },
          {
            description:
              "A hop of the peg: round a wheel, or from date to date of a page or a strip, by whole days, on where the count is above 0 and back where it is below; or of two clocks that part, both by whole hours.",
            type: "object",
            properties: {
              hop: {
                description: "The days, or the hours.",
                type: "object",
                properties: {
                  by: {
                    description:
                      "The days, or the hours: a button hops 1, −1 or a week, 7, a handle any count but 0.",
                    type: "integer",
                    minimum: -maxHops,
                    maximum: maxHops,
                    not: { description: "No hop.", const: 0 },
                  },
                },
                required: ["by"],
                unevaluatedProperties: false,
              },
            },
            required: ["hop"],
          },
          {
            description:
              "A tap on a clock to choose, or on a day of a wheel: it is chosen, and the one chosen let go.",
            type: "object",
            properties: {
              choose: ref("The clock, or the day: a day's ID is of a clock's form.", "clock"),
            },
            required: ["choose"],
          },
          {
            description:
              "A clock that turns by minutes supposed turned from its start with its hour kept, the turn taking its long hand past 12: the next move takes it away.",
            type: "object",
            properties: {
              suppose: {
                ...ref("The clock supposed turned.", "supposed"),
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description:
              "On two clocks that part: the wrong clock supposed to show a time so many hours after the start, the right one gone those hours.",
            type: "object",
            properties: {
              suppose: {
                description: "The hours and the time.",
                type: "object",
                properties: {
                  by: {
                    description: "The hours from the start.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxDriftHours,
                  },
                  time: ref("The time the wrong clock is supposed to show.", "time"),
                },
                required: ["by", "time"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description:
              "On two wrong clocks: the two supposed so many minutes apart so many hours after the start.",
            type: "object",
            properties: {
              suppose: {
                description: "The hours and the minutes.",
                type: "object",
                properties: {
                  by: {
                    description: "The hours from the start.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxDriftHours,
                  },
                  apart: ref("The minutes apart supposed.", "minutesApart"),
                },
                required: ["by", "apart"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description:
              "On a ring: the answer of its goal supposed, the token at the end of the goal's count.",
            type: "object",
            properties: {
              suppose: {
                description: "The answer.",
                type: "object",
                properties: { answer: ref("The number supposed.", "claim") },
                required: ["answer"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description:
              "On a ring: the token jumps on, by so many places, on a ring of rests a size the scene offers; or, on a closed ring of last digits, by so many whole rounds.",
            type: "object",
            properties: {
              jump: {
                description: "The places, or the rounds.",
                type: "object",
                properties: {
                  by: {
                    description: "The places.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxCounted,
                  },
                  rounds: {
                    description: "The whole rounds.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxCounted,
                  },
                },
                minProperties: 1,
                maxProperties: 1,
                unevaluatedProperties: false,
              },
            },
            required: ["jump"],
          },
          {
            description:
              "On a ring of last digits: so many of the next last digits written, the last of them the first come again.",
            type: "object",
            properties: {
              times: {
                description: "The digits: a button writes one.",
                type: "integer",
                minimum: 1,
                maximum: maxDigits + 1,
              },
            },
            required: ["times"],
          },
          {
            description: "On a page: the month supposed to have so many days.",
            type: "object",
            properties: {
              suppose: {
                description: "The length.",
                type: "object",
                properties: { length: ref("The days of the month supposed.", "length") },
                required: ["length"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description: "On a page: the 1st of the month laid under a day.",
            type: "object",
            properties: { begin: ref("The day.", "day") },
            required: ["begin"],
          },
        ],
      },
      minutesApart: {
        description: "The minutes two wrong clocks are supposed apart.",
        type: "integer",
        minimum: 0,
        maximum: maxApart,
      },
      claim: {
        description: "The answer a ring is supposed to give.",
        type: "integer",
        minimum: 0,
        maximum: maxClaim,
      },
      length: {
        description: "The days of a month.",
        type: "integer",
        minimum: minLength,
        maximum: maxDate,
      },
      supposed: {
        description: "A clock supposed turned with its hour kept: hands no time gives.",
        type: "object",
        properties: {
          clock: ref("The clock: one that turns.", "clock"),
          by: {
            description: "The hops from its start, on above 0 and back below.",
            type: "integer",
            minimum: -mostHops,
            maximum: mostHops,
            not: { description: "No hop.", const: 0 },
          },
          hour: { description: "What becomes of the hour: it is kept.", const: keptHour },
        },
        required: ["clock", "by", "hour"],
      },
      state: {
        description: "A member for each operation the scene plays.",
        type: "object",
        properties: {
          hops: {
            description: "On a scene that plays hop, how far what hops stands from its start.",
            oneOf: [
              {
                description:
                  "On a dial, each clock that turns with the hops it stands turned from its start, whole hours or five minutes each, on above 0 and back below, 0 at its start; a clock that turns by both hops with the two counts, by the minutes of each.",
                type: "object",
                propertyNames: { description: "A clock that turns.", $ref: "#/$defs/clock" },
                additionalProperties: {
                  description: "The hops.",
                  oneOf: [
                    {
                      description: "Of one hop.",
                      type: "integer",
                      minimum: -mostHops,
                      maximum: mostHops,
                    },
                    {
                      description: "Of both, each by the minutes of its hop.",
                      type: "object",
                      properties: {
                        "60": {
                          description: "The whole hours.",
                          type: "integer",
                          minimum: -maxTurn,
                          maximum: maxTurn,
                        },
                        "5": {
                          description: "The hops of five minutes.",
                          type: "integer",
                          minimum: -bothFives,
                          maximum: bothFives,
                        },
                      },
                      required: ["60", "5"],
                    },
                  ],
                  unevaluatedProperties: false,
                },
              },
              {
                description: `On a wheel, a page or a strip, the whole days the peg stands hopped from its start, on above 0 and back below, 0 at its start: within ${maxHops} days on a wheel, and on a date laid on a page or a strip. On two clocks that part, the hours both have gone from the start, 0 to ${maxDriftHours}.`,
                type: "integer",
                minimum: -maxHops,
                maximum: maxHops,
              },
            ],
          },
          jumps: {
            description:
              "On a ring of rests that plays jump, the sizes of the jumps made, in their order.",
            type: "array",
            items: {
              description: "A jump: its places.",
              type: "integer",
              minimum: 1,
              maximum: maxPlaces - 1,
            },
            maxItems: maxJumps[0],
          },
          times: {
            description:
              "On a ring of last digits that plays times, the digits written, one more once the first has come again.",
            type: "integer",
            minimum: 0,
            maximum: maxDigits + 1,
          },
          count: {
            description: "On a ring of last digits that plays jump, the times taken counted.",
            type: "integer",
            minimum: 0,
            maximum: maxCounted,
          },
          chosen: {
            description:
              "On a scene that plays choose, the clock chosen, or on a wheel the day, or null where none is.",
            anyOf: [ref("The clock, or the day.", "clock"), { description: "None.", type: "null" }],
          },
          first: {
            description:
              "On a page that plays begin, the day the 1st stands under, or null while it stands under none.",
            anyOf: [ref("The day.", "day"), { description: "None.", type: "null" }],
          },
          supposed: {
            description:
              "On a scene that plays suppose, the clock supposed turned, its hops then 0; on two clocks that part the time the wrong one is supposed to show, or the minutes two wrong ones are supposed apart, on a ring the answer supposed, on a page the days the month is supposed to have; or null where nothing is supposed.",
            anyOf: [
              ref("The clock supposed turned.", "supposed"),
              ref("The time of the wrong clock.", "time"),
              ref("The length of the month.", "length"),
              ref("The minutes apart of two wrong clocks.", "minutesApart"),
              ref("The answer of a ring.", "claim"),
              { description: "None.", type: "null" },
            ],
            unevaluatedProperties: false,
          },
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: on a dial the time the goal asks, or, on a scene that plays choose, the clock that shows it, or the hours a goal of how long asks, with the minutes where they are not whole; on a wheel the day the goal asks; on a page the day of a date or how many dates stand under a day; on a page or a strip the date after a date; on a page the days that come five times, or the day of the 1st; on two clocks that part a time, the hours, or the minutes apart; on a ring the place left over, the last digit or the length of the round.",
        oneOf: [
          {
            description: `A number: how long, the whole hours from a clock's time to another's, 1 to ${maxTurn - 1}; how many dates stand under a day; the date after a date; the hours after which two clocks are some minutes apart, or the minutes they are apart; or the answer of a ring, which may be 0.`,
            type: "integer",
            minimum: 0,
            maximum: maxApart,
          },
          {
            description:
              "A time: its hour, then its minutes. Or how long, where it is an hour or more and not whole hours: the hours, then the minutes.",
            type: "array",
            prefixItems: [
              { description: "The hour, or the hours.", type: "integer", minimum: 1, maximum: 12 },
              {
                description:
                  "The minutes, which count in fives, but for the time of two clocks that part.",
                type: "integer",
                minimum: 0,
                maximum: hourMinutes - 1,
              },
            ],
            minItems: 2,
            maxItems: 2,
          },
          {
            description: "How long, where it is less than an hour: no hours, then the minutes.",
            type: "array",
            prefixItems: [
              { description: "No hours.", const: 0 },
              { description: "The minutes, which count in fives.", enum: minutesOfHour.slice(1) },
            ],
            minItems: 2,
            maxItems: 2,
          },
          {
            description:
              "The clock to choose that shows the time asked, or the day asked of a wheel or of a page, by its ID; or the days a page has five times, three at most.",
            type: "array",
            items: ref("The clock, or the day: a day's ID is of a clock's form.", "clock"),
            minItems: 1,
            maxItems: maxDate - minLength,
            uniqueItems: true,
          },
        ],
      },
    },
  };
}
