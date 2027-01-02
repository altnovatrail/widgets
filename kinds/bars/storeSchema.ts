// What the schema of bars says of its mode of a store that is refilled: the root's member, the
// operations and the goal, the moves and the members of a state. A scene the kind refuses for its
// numbers — stories of no one growth, a last story of no whole number of days, options none of which
// is the answer —, for a growth or a store told where the stories tell it, or for an operation without
// what it stands beside may still match it.
import { closed, label, move, options, type Schema, whole } from "./forms.js";
import { timeUnits } from "./job.js";
import { maxDays, maxGrowth, maxTaken, maxTakers, maxTakersLabel, supplyAsks } from "./store.js";

/** The root's member of the mode of a store that is refilled. */
export const storeMember: Schema = closed(
  "The mode of a store that is refilled: takers take one piece a day each, or an hour or a minute, until nothing is left of a store and of the pieces that come in every day. Two stories tell the growth and the store; one story tells the store beside a growth told; with no story both are told.",
  {
    label: label('The takers, written before how many they are, as "Pumps".', maxTakersLabel),
    unit: {
      description: 'What the time is counted in, "day" where it is left out.',
      enum: [...timeUnits],
    },
    stories: {
      description: "The stories told, the upper first.",
      type: "array",
      items: closed(`A story, of ${maxTaken} pieces at most.`, {
        who: whole("How many takers.", 1, maxTakers),
        days: whole("In how many days nothing is left.", 1, maxDays),
      }),
      minItems: 1,
      maxItems: 2,
    },
    growth: whole("How many pieces come in a day, beside one story at most.", 0, maxGrowth),
    first: whole("The store at first, in pieces, beside no story.", 1, maxTaken),
    who: whole("How many takers the last story has, whose days the goal may ask.", 1, maxTakers),
    options,
  },
  ["label"],
);

/** The operations of the mode of a store that is refilled, by their names; suppose is the strips' too. */
export const storeOperations: { readonly [name: string]: Schema } = {
  growth: closed(
    "On a store that is refilled, whose growth two stories tell: a tap on a button sets a piece more or fewer that come in a day, whose days are laid off the end of every story's strip.",
    {},
  ),
  takers: closed(
    "On a store that is refilled, beside the takers of a last story: a tap on a button sets one more or one fewer of them apart to take what comes in, and the rest take the store.",
    {},
  ),
};

/** The goal of the mode of a store that is refilled, by its name. */
export const storeGoals: { readonly [name: string]: Schema } = {
  supply: closed(
    "On a store that is refilled: the pieces that come in a day, the store at first, or the days of the last story. A state meets it where the option chosen is that number, or, with none chosen, where the growth is set that leaves one store of both stories, and, for the days, as many takers are set apart.",
    {
      of: {
        description:
          'What is asked: "growth", the pieces that come in a day; "store", the pieces at first; "days", how long the last takers need.',
        enum: [...supplyAsks],
      },
    },
  ),
};

const change = (description: string, most: number): Schema => ({
  ...whole(description, -most, most),
  not: { description: "None.", const: 0 },
});

/** The moves of the mode of a store that is refilled but a tap on an option and suppose. */
export const storeMoveForms: readonly Schema[] = [
  move(
    "So many pieces more that come in a day, or, below 0, fewer.",
    "growth",
    change("How many; never 0.", maxTakers),
  ),
  move(
    "So many takers more of the last story set apart, or, below 0, fewer.",
    "takers",
    change("How many; never 0.", maxTakers),
  ),
];

/** The members of a state of the mode but the days supposed and the option chosen. */
export const storeStateMembers: { readonly [name: string]: Schema } = {
  growth: whole(
    "On a store that is refilled that plays growth, how many pieces come in a day as the learner set it.",
    0,
    maxGrowth,
  ),
  apart: whole(
    "On a store that is refilled that plays takers, how many takers of the last story are set apart.",
    0,
    maxTakers - 1,
  ),
};
