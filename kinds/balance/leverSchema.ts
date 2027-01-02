// The parts of the schema of balance that a beam at the mean of all takes: the member lever of a
// scene, the forms of its goal, its moves and its state, which schema.ts lays among the kind's.
import type { Json } from "../../cores/kind.js";
import {
  ends,
  leverOperations,
  maxGroup,
  maxMean,
  maxName,
  maxNumbers,
  maxUnit,
  minNumbers,
  minTotal,
} from "./lever.js";

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const text = (description: string, most: number): Schema => ({
  description: `${description}, 1 to ${most} characters, not only spaces.`,
  type: "string",
  minLength: 1,
  maxLength: most,
  pattern: "\\S",
});

const end = (description: string): Schema => ({ description, enum: [...ends] });

const group = (description: string): Schema => ({
  description,
  type: "object",
  properties: {
    name: text(
      'Its name as its block says it under its number, in the lesson\'s language, as "girls"',
      maxName,
    ),
    mean: whole("Its mean.", 0, maxMean),
    count: whole("How many are in it, where the scene tells it.", 1, maxGroup),
  },
  required: ["name", "mean"],
  unevaluatedProperties: false,
});

/** The same number for each end, as an object of a state. */
const ofEach = (description: string, left: Schema, right: Schema): Schema => ({
  description,
  type: "object",
  properties: { left, right },
  required: [...ends],
  unevaluatedProperties: false,
});

const flag = (member: string, description: string, asked: string): Schema => ({
  description,
  type: "object",
  properties: { [member]: { description: asked, const: true } },
  required: [member],
});

/** The member lever of a scene. */
export const leverSchema: Schema = {
  description:
    'Two groups, each at its own mean, standing on the ends of a beam whose pivot is at the mean of all, in place of the scene\'s things and balances: an arm is as long as its group\'s mean is far from the mean of all, and a group turns the beam by how many are in it times that distance, so that the groups as they are level it. How many there are is told in one way of four: "total", in all; "count" of one group; "count" of both, with no "mean", which "place" then asks; or not at all, where a goal per alone is asked. Groups that no whole numbers level are refused. With "total" the learner begins with the two groups alike, or as near as levels nothing; beside one group told the other begins empty; the pivot begins in the middle. A group is the part "group-left" or "group-right", how many are in it "size-left", "size-right", the distances "distance-left", "distance-right", what a side turns the beam by "turning-left", "turning-right", the pivot with the mean of all "pivot", how many in all "total".',
  type: "object",
  properties: {
    left: group("The group of the lower mean, on the left."),
    right: group("The group of the higher mean, on the right."),
    mean: whole(
      "The mean of all, between the two groups' means. Left out where both groups are told how many.",
      0,
      maxMean,
    ),
    total: whole(
      "How many are in all. Left out where a group is told how many, or nothing is.",
      minTotal,
      maxGroup,
    ),
    distances: {
      description:
        "Whether the panel tells how far each group's mean is from the mean of all, and what each side turns the beam by; no move distance then. False where left out.",
      type: "boolean",
    },
    moves: {
      description:
        'What the learner does, each once: "distance", one of the numbers written as how far a group\'s mean is from the mean of all, right or wrong, the beam turning by the true one; "shift", one or more moved from a group to the other where "total" is told, or put into the group not told and taken out of it; "place", the pivot put at another mean, where the mean of all is not told, and only there. None where left out: the beam stands as told.',
      type: "array",
      items: { description: "What the learner does.", enum: [...leverOperations] },
      minItems: 1,
      maxItems: leverOperations.length,
      uniqueItems: true,
    },
    numbers: {
      description: `The numbers a distance is written from, beside the move "distance" and only there, in the order shown, each once, both distances among them: ${minNumbers} to ${maxNumbers} numbers, each the part "number-<number>".`,
      type: "array",
      items: whole("A number.", 1, maxMean),
      minItems: minNumbers,
      maxItems: maxNumbers,
      uniqueItems: true,
    },
    unit: text('What a mean is measured in, written after it, as "%" or "kg"', maxUnit),
    amount: text('What a group is measured in, written after how many, as "l"', maxUnit),
  },
  required: [...ends],
  unevaluatedProperties: false,
};

/** The goals of a beam, by their names under $defs. */
export const leverGoalSchemas: Readonly<Record<string, Schema>> = {
  "group-goal": {
    description:
      'How many are in a group that the scene does not tell, beside "total" or the other group\'s "count". The key is that number, read off the scene with no search. A state meets it where the learner\'s groups level the beam and no distance stands written wrong.',
    type: "object",
    properties: { group: end("The group.") },
    required: ["group"],
  },
  "per-goal": {
    description:
      'How many of the other group there are for one of the group named, a whole number. The key is that number, read off the scene with no search, whether or not the scene tells how many there are. A state meets it where the learner\'s groups level the beam and no distance stands written wrong, which only a scene that plays "shift" has.',
    type: "object",
    properties: { per: end("The group of the one.") },
    required: ["per"],
  },
  "mean-goal": flag(
    "mean",
    "The mean of all of two groups whose sizes are told. The key is that number, read off the scene with no search. A state meets it where the pivot stands at it, the beam level.",
    "The mean of all.",
  ),
  "distances-goal": flag(
    "distances",
    "Both distances written. A state meets it where each group's is how far its mean is from the mean of all; the key is the fewest moves to it.",
    "Both distances.",
  ),
};

const shift = (description: string, member: string, number: Schema): Schema => ({
  description,
  type: "object",
  properties: { group: end("The group."), [member]: number },
  required: ["group", member],
});

/** The moves on a beam. */
export const leverMoves: readonly Schema[] = [
  {
    description:
      "One of the scene's numbers written as a group's distance, in place of the one there; the same number again is taken back.",
    type: "object",
    properties: {
      distance: {
        description: "The group and the number.",
        type: "object",
        properties: { group: end("The group."), number: whole("The number.", 1, maxMean) },
        required: ["group", "number"],
        unevaluatedProperties: false,
      },
    },
    required: ["distance"],
  },
  {
    description:
      'A group grown or shrunk, or set at once, as a fork sets it. Where the scene gives "total" the other group is the rest of it; else only the group not told changes.',
    type: "object",
    properties: {
      shift: {
        description: "The group, and by how many it grows or to how many it is set.",
        oneOf: [
          shift("Grown by so many, or shrunk.", "by", {
            ...whole("How many come in; below 0, how many go out.", -maxGroup, maxGroup),
            not: { description: "No move.", const: 0 },
          }),
          shift("Set to so many.", "to", whole("How many there are then.", 0, maxGroup)),
        ],
        unevaluatedProperties: false,
      },
    },
    required: ["shift"],
  },
  {
    description: "The pivot put at a mean between the two groups'.",
    type: "object",
    properties: { place: whole("The mean.", 1, maxMean - 1) },
    required: ["place"],
  },
];

const written = (description: string): Schema => ({
  description,
  anyOf: [whole("The number written.", 1, maxMean), { description: "None.", type: "null" }],
});

const size = (description: string): Schema => whole(description, 0, maxGroup);

/** The state of a beam: a member for what the scene plays, and none where it plays nothing. */
export const leverState: Schema = {
  description:
    "Where two groups stand on a beam, what the scene's moves have made: the distances written, how many are in each group, and the mean at which the pivot stands, each only where the scene plays its move.",
  type: "object",
  properties: {
    distances: ofEach(
      "The distances written.",
      written("The left group's."),
      written("The right group's."),
    ),
    groups: ofEach(
      "How many are in each group.",
      size("In the left one."),
      size("In the right one."),
    ),
    pivot: whole("The mean at which the pivot stands.", 1, maxMean - 1),
  },
  // A state of any other scene has a member more, so that one state is of one form.
  propertyNames: {
    description: "What a beam's moves make.",
    enum: ["distances", "groups", "pivot"],
  },
};
