// What the schema of moves says of a train: its length, its pace and what it passes, its goals, its
// move and its state, and what holds between their members.
import { closed, type Schema, whole } from "./schemaParts.js";
import { maxSeconds } from "./train.js";
import { longs, maxPace, maxPlaces, maxTimes, maxWay, minPlaces } from "./trainScene.js";

export const trainSchema: Schema = closed(
  "A train that passes a bridge or a post, its front at it at first. It is long: its last carriage is off the bridge once the front has gone the bridge and the train's own length.",
  {
    length: whole("The train's own length, in metres.", 1, maxWay),
    speed: whole(
      `How many metres it goes each second; its last carriage is off at a whole second, ${maxSeconds} at most.`,
      1,
      maxPace,
    ),
    bridge: whole(
      `The bridge's length, in metres; a post, which has none, where left out. Neither it nor the train is over ${maxTimes} times as long as the other.`,
      1,
      maxWay,
    ),
    places: {
      description:
        "Places on the way to pick one among, each in metres from where the front stands at first, drawn as flags with no number; none where left out. They are the parts place-1, place-2, … from the left, whatever order they are given in.",
      type: "array",
      items: whole("A place, no farther than the front goes.", 1, maxWay),
      minItems: minPlaces,
      maxItems: maxPlaces,
      uniqueItems: true,
    },
  },
  ["length", "speed"],
);

export const trainGoalSchemas: { readonly [goal: string]: Schema } = {
  off: { description: "The last carriage is off the bridge, or past the post.", const: true },
  length: {
    description:
      "How long the bridge or the train is, in metres, which the panel writes as a question mark.",
    enum: [...longs],
  },
};

export const secondSchema: Schema = {
  description:
    "Seconds run one after another, one by a tap; several at once as a fork's option plays them, taken back whole by one undo.",
  type: "object",
  properties: { second: whole("How many seconds.", 1, maxSeconds) },
  required: ["second"],
};

export const trainStateSchemas: { readonly [member: string]: Schema } = {
  second: whole("Of a train, how many seconds it has gone.", 0, maxSeconds),
};
