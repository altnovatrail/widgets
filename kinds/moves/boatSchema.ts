// What the schema of moves says of a boat on a river: the boat with its riders, its goals, its move
// and its state, and what holds between their members.
import { pictures } from "../line/things.js";
import { banks, maxGone, vessels } from "./boat.js";
import {
  maxApart,
  maxCrossing,
  maxLoad,
  maxRiders,
  maxSeats,
  maxSorts,
  maxTimedRiders,
} from "./boatScene.js";
import { maxTold } from "./reading.js";
import { closed, having, partly, ref, type Schema, whole } from "./schemaParts.js";

const picture: Schema = { description: "A picture of the line's set.", enum: [...pictures] };

export const boatSchema: Schema = closed(
  "The boat and those it takes over a river, all on the near bank at first, which is drawn on the left. A crossing takes at most as many as there are seats for and no more than the boat carries, and somebody aboard rows, back too.",
  {
    seats: whole("How many seats the boat has.", 1, maxSeats),
    carries: whole(
      "How many kilograms the boat carries at most, every rider then with a weight; no bound where left out.",
      1,
      maxLoad,
    ),
    look: {
      description:
        "How the vessel looks and what the panel calls it: a boat, where left out, or a raft of logs. The rules are the same.",
      enum: [...vessels],
    },
    apart: {
      description:
        "Who may not be left together: pairs of sorts, none of whom rows. The boat may not leave a bank where two of a pair stay with nobody who rows. The panel draws the pairs under the river.",
      type: "array",
      items: {
        description: "Two sorts by their IDs.",
        type: "array",
        items: ref("A sort that does not row, of one picture.", "id"),
        minItems: 2,
        maxItems: 2,
        uniqueItems: true,
      },
      minItems: 1,
      maxItems: maxApart,
    },
    riders: {
      description: `Those who cross, by their sorts, at most ${maxRiders} in all and of ${maxSorts} sorts where no minutes are told, each sort with an ID of its own and somebody among them who rows. Riders of one sort are alike: a state counts them.`,
      type: "array",
      items: closed(
        "A sort of riders.",
        {
          id: ref('The sort\'s ID, a rider\'s part "rider-<id>-1", "rider-<id>-2", ….', "id"),
          picture: {
            description: "How they look: one picture for all, or some dealt to them in turn.",
            oneOf: [
              { ...picture },
              {
                description: "The pictures, dealt in turn.",
                type: "array",
                items: { ...picture },
                minItems: 1,
                maxItems: maxRiders,
              },
            ],
          },
          count: whole("How many there are; one where left out.", 1, maxRiders),
          takes: whole("How many seats each takes; one where left out.", 1, maxSeats),
          weighs: whole(
            "How many kilograms each weighs, only where the boat carries so much.",
            1,
            maxLoad,
          ),
          minutes: whole(
            `How many minutes each needs to cross, written under it: a crossing takes as many as the slowest aboard, and the log adds them up. Every sort has them or none, ${maxTimedRiders} riders in all at most then.`,
            1,
            maxCrossing,
          ),
          rows: {
            description:
              "Whether each of them can row; they can where left out. Where some cannot, an oar is drawn by those who can.",
            type: "boolean",
          },
        },
        ["id", "picture"],
      ),
      minItems: 1,
      maxItems: maxTimedRiders,
      contains: {
        description: "A sort that rows.",
        not: {
          description: "A sort that cannot row.",
          type: "object",
          properties: { rows: { description: "It cannot.", const: false } },
          required: ["rows"],
        },
      },
    },
  },
  ["seats", "riders"],
);

const counts = (description: string, minimum: number): Schema => ({
  description,
  type: "object",
  propertyNames: ref("A sort of riders.", "id"),
  additionalProperties: whole("How many of them.", minimum, maxRiders),
  maxProperties: maxTimedRiders,
});

const bank = (description: string): Schema => ({ description, enum: [...banks] });

const gone = (description: string): Schema => whole(description, 1, maxGone);

export const boatGoalSchemas: { readonly [goal: string]: Schema } = {
  across: {
    description: "All on the far bank, in the fewest crossings.",
    oneOf: [
      { description: "However long it takes.", const: true },
      {
        description:
          "After just so many minutes, where the riders' are told, as a plan that is not the quickest takes.",
        type: "object",
        properties: { minutes: gone("The minutes of all the crossings.") },
        required: ["minutes"],
      },
    ],
    unevaluatedProperties: false,
  },
  quickest: {
    description:
      "All on the far bank in the fewest minutes, where the riders' are told; the key is the minutes.",
    const: true,
  },
  stands: closed(
    "All standing as told, a place on the way.",
    {
      far: counts("How many of each sort are on the far bank; none of a sort left out.", 0),
      boat: bank("The bank the boat is at."),
      minutes: gone(
        "How many minutes have gone by, where the riders' are told; any number where left out.",
      ),
    },
    ["far", "boat"],
  ),
  breaks: closed(
    "Which of the crossings told, counted from 1, is the first that breaks a rule: nobody who rows aboard, more than the seats, more than the boat carries, or two left together who may not be. The log lists them, and the scene plays no moves.",
    {
      moves: {
        description: "The crossings told, from the scene as given.",
        type: "array",
        items: { ...ref("A crossing.", "aboard"), unevaluatedProperties: false },
        minItems: 1,
        maxItems: maxTold,
      },
    },
    ["moves"],
  ),
};

export const aboardSchema: Schema = {
  description: "The boat taken over to the other bank with those aboard.",
  type: "object",
  properties: { cross: counts("How many of each sort are aboard, by its ID.", 1) },
  required: ["cross"],
};

export const boatStateSchemas: { readonly [member: string]: Schema } = {
  far: {
    ...counts("On a river, how many riders of each sort are on the far bank, by its ID.", 0),
    minProperties: 1,
  },
  boat: bank("On a river, the bank the boat is at."),
  minutes: whole(
    "On a river whose riders are told by their minutes, how many have gone by.",
    0,
    maxGone,
  ),
};

/** A scene of a boat whose every sort of riders, or none, has a weight. */
const weighed = (all: boolean): Schema => {
  const sort = having("A sort with a weight.", ["weighs"]);
  return partly({
    description: "The boat.",
    type: "object",
    properties: {
      riders: {
        description: "The riders.",
        items: partly(all ? sort : { description: "A sort with no weight.", not: sort }),
      },
    },
  });
};

/** A river of more sorts than one with no minutes takes. */
const manySorts: Schema = {
  description: "More sorts.",
  properties: {
    boat: partly({
      description: "The boat.",
      type: "object",
      properties: { riders: { description: "The riders.", minItems: maxSorts + 1 } },
    }),
  },
  required: ["boat"],
};

export const boatRules: readonly Schema[] = [
  {
    description: `More than ${maxSorts} sorts only where their minutes are told.`,
    if: manySorts,
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      description: "Minutes.",
      properties: {
        boat: partly({
          description: "The boat.",
          type: "object",
          properties: {
            riders: {
              description: "The riders.",
              items: partly(having("A sort with its minutes.", ["minutes"])),
            },
          },
        }),
      },
    },
  },
  {
    description: "The riders have weights where the boat carries so much, and only there.",
    if: {
      description: "A boat that carries so much.",
      properties: { boat: partly({ type: "object", ...having("The boat.", ["carries"]) }) },
      required: ["boat"],
    },
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: { description: "Weights.", properties: { boat: weighed(true) } },
    else: { description: "No weights.", properties: { boat: weighed(false) } },
  },
  {
    description: "Crossings told to find the one that breaks a rule stand beside no moves.",
    not: {
      description: "Such crossings beside moves.",
      properties: {
        moves: { description: "Moves." },
        goal: partly({ type: "object", ...having("The goal breaks.", ["breaks"]) }),
      },
      required: ["moves", "goal"],
    },
  },
];
