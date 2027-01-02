// What the schema of moves says of a usual day and of today beside it: what is told of the two days,
// the goals, the move and the state.
import { timePattern } from "./clock.js";
import { maxDrive, maxOff, minDrive } from "./daysScene.js";
import { maxLabel, movers } from "./movers.js";
import { closed, type Schema, whole, words } from "./schemaParts.js";

const picture = (description: string): Schema => ({ description, enum: [...movers] });

const time = (description: string): Schema => ({
  description,
  type: "string",
  pattern: timePattern.source,
});

const meet = (description: string): Schema => whole(description, 0, maxDrive - 1);

export const daysSchema: Schema = closed(
  "Two roads one under the other, a usual day and today. Every day a car drives from home to a school, takes somebody there and turns back at once; today it met them on the road and turned there, so the piece of road it did not drive, there and back, is all that it won. How long the way is and how fast anybody goes is told nowhere.",
  {
    way: whole(
      "How long the whole way is as the panel draws it, in minutes of the car's; it writes that nowhere.",
      minDrive,
      maxDrive,
    ),
    usual: time(
      "When the car is at the school on a usual day, written there; no time of day stands on the panel where left out.",
    ),
    walks: time(
      "When the one on foot set out from the school today, only beside usual; not told where left out.",
    ),
    late: whole("How many minutes late the car set out today; none where left out.", 0, maxOff),
    sooner: whole(
      "How many minutes sooner than usual they were home today, below nought for later. With late it is the time the car won, which is even. Not told where left out, and the scene then has no goal.",
      -maxOff,
      maxOff,
    ),
    car: picture("Who drives; a car where left out."),
    walker: picture(
      "Who walks towards the car; a girl where left out beside walks, and nobody without it.",
    ),
    ends: {
      description:
        "What the home and the other end are called, in the lesson's language, written under them; the panel's own words where left out.",
      type: "array",
      items: words("A name.", maxLabel),
      minItems: 2,
      maxItems: 2,
    },
    meet: meet(
      "Where the place they met stands at first, in minutes of the car's short of the school; left out, at the school where a tap moves it, else where what is told puts it.",
    ),
  },
  ["way"],
);

const asked = (description: string): Schema => ({ description, const: true });

export const daysGoalSchemas: { readonly [goal: string]: Schema } = {
  clock: asked(
    "What time it was where they met, where usual is told; the key is the hour and the minutes.",
  ),
  foot: asked("How many minutes the one met was on foot, where walks is told."),
  won: asked("How many minutes the car won today, there and back."),
};

export const meetSchema: Schema = {
  description:
    "The place two meet today moved to so many of the car's minutes short of the school.",
  type: "object",
  properties: { meet: meet("How many minutes short of it.") },
  required: ["meet"],
};

export const daysStateSchemas: { readonly [member: string]: Schema } = {
  meet: meet("Of two days, how many of the car's minutes short of the school they meet today."),
};
