// What the schema of bars says of its mode of a job: the root's member, the operations and the goals,
// the moves and the members of a state. A scene the kind refuses for its numbers — times that go into
// no small number of parts, a job done at no whole hour, a cut of which someone does no whole number
// in an hour, options none of which is the answer —, for colours told of some alone, twice or of one
// who undoes, for a cut of the scene's beside slice, hour with no cut, or a supposition where the
// time is not asked may still match it.
import { closed, label, move, options, type Schema, whole } from "./forms.js";
import {
  maxAlone,
  maxCuts,
  maxInto,
  maxTogether,
  maxWorkerLabel,
  maxWorkers,
  minAlone,
  minCuts,
  minWorkers,
  timeUnits,
} from "./job.js";
import { stripColors } from "./strips.js";

const into = (description: string): Schema => whole(description, 2, maxInto);

/** The root's member of the mode of a job. */
export const jobMember: Schema = closed(
  "The mode of a job: one strip, the whole job, no number on it, and two or three who do it, each with the time it needs alone.",
  {
    label: label("What the job is, written over the strip."),
    unit: {
      description: 'What the time is counted in, "hour" where it is left out.',
      enum: [...timeUnits],
    },
    workers: {
      description: "Those who do the job, in the order their parts lie in an hour.",
      type: "array",
      items: closed(
        "One who does the job.",
        {
          label: label("Its name.", maxWorkerLabel),
          alone: whole("How long it needs for the whole job alone.", minAlone, maxAlone),
          drains: {
            description:
              "That it undoes the job in that time, as an open drain empties a tank; one of them at most.",
            const: true,
          },
          late: whole("How much later than the first it starts.", 1, maxTogether - 1),
          color: {
            description:
              "The colour of its sample and its parts, where it is named by its colour: each of those who do the job its own, or none one; whoever undoes it has none.",
            enum: [...stripColors],
          },
        },
        ["label", "alone"],
      ),
      minItems: minWorkers,
      maxItems: maxWorkers,
    },
    into: into("Into how many equal parts the strip is cut already."),
    options,
  },
  ["workers"],
);

/** The operations of the mode of a job, by their names; suppose is the strips' too. */
export const jobOperations: { readonly [name: string]: Schema } = {
  slice: closed(
    "On a job: a tap on a number under the strip cuts it into so many equal parts, or makes it whole again.",
    {
      into: {
        description:
          "The numbers offered, from the least up, one at least of whose parts everyone does a whole number in an hour.",
        type: "array",
        items: into("Into how many parts."),
        minItems: minCuts,
        maxItems: maxCuts,
        uniqueItems: true,
      },
    },
  ),
  hour: closed(
    "On a job: a tap on a button passes an hour, or a minute or a day as the scene counts, on or back, and colours the parts each does in it.",
    {},
  ),
};

/** The goals of the mode of a job, by their names. */
export const jobGoals: { readonly [name: string]: Schema } = {
  together: closed(
    "On a job: after how many hours it is done. A state meets it where the option chosen is that number, or, with none chosen, where so many are played.",
    {},
  ),
  rate: closed(
    "On a job: how many parts of a cut one does in an hour, or all of them together, what is undone taken off. A state meets it where the option chosen is that number, or, with none chosen, where the learner has made that cut.",
    {
      worker: whole("Who, by the place from 1; all together where it is left out.", 1, maxWorkers),
      into: into("The cut whose parts are counted."),
    },
    ["into"],
  ),
};

/** The moves of the mode of a job but a tap on an option and suppose. */
export const jobMoveForms: readonly Schema[] = [
  move(
    "The strip of a job cut into so many parts, or whole again by the same.",
    "slice",
    into("How many parts."),
  ),
  move("Hours of a job passed, or, below 0, gone back.", "hour", {
    ...whole("How many; never 0.", -maxTogether, maxTogether),
    not: { description: "No hour.", const: 0 },
  }),
];

/** The members of a state of the mode of a job but the number supposed and the option chosen. */
export const jobStateMembers: { readonly [name: string]: Schema } = {
  cut: {
    description: "On a job that plays slice, into how many parts the strip is cut, null for none.",
    anyOf: [into("How many parts."), { description: "None.", type: "null" }],
  },
  hours: whole("On a job that plays hour, how many are played.", 0, maxTogether),
};
