// What the schema of moves says of a train: its length, its pace and what it passes, its goals, its
// move and its state, and what holds between their members.

import { ways } from "./road.js";
import { closed, having, named, partly, type Schema, whole, words } from "./schemaParts.js";
import { longLooks, maxSeconds, pointLooks } from "./train.js";
import {
  leastShare,
  longs,
  maxPace,
  maxPlaces,
  maxTimes,
  maxWay,
  minPlaces,
} from "./trainScene.js";

export const trainSchema: Schema = closed(
  "A train that passes a bridge, a post or another train, its front at it at first. It is long: its last carriage is off the bridge once the front has gone the bridge and the train's own length.",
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
    other: closed(
      `Another train on the rails beside, in place of a bridge or a post, with no look, no letters and no places: the two part once both lengths have gone past each other. Neither is under a ${leastShare}th of the road the two go while they do.`,
      {
        length: whole("Its length, in metres.", 1, maxWay),
        speed: whole(
          "How many metres it goes each second; less than the train that passes it where both go one way.",
          1,
          maxPace,
        ),
        goes: {
          description:
            "left, towards the train, nose to nose with it at first; right, the same way, the train's front at its last carriage at first.",
          enum: [...ways],
        },
      },
      ["length", "speed", "goes"],
    ),
    look: {
      description:
        "What it passes, as the panel draws and names it: a bridge or a tunnel where the scene gives the length bridge, the first where left out; else a post or a tree, the first where left out. The parts, the goals and the length keep the names of a bridge and of a post.",
      enum: [...longLooks, ...pointLooks],
    },
    letters: {
      description:
        "The letters a task names the place by, in the lesson's language, written beside it: the two ends of the bridge or the tunnel, the one the train comes to first, or the one of the post or the tree; none where left out.",
      type: "array",
      items: words("A letter.", 1),
      minItems: 1,
      maxItems: 2,
      uniqueItems: true,
    },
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
  off: {
    description: "The last carriage is off the bridge or past the post, or the two trains part.",
    const: true,
  },
  length: {
    description:
      "How long the bridge, the train or the other train is, in metres, which the panel writes as a question mark.",
    enum: [...longs],
  },
};

/** What the condition says of what the train passes: its looks and how many letters it has. */
const passed = (description: string, looks: readonly string[], letters: number): Schema => ({
  description,
  properties: {
    train: partly({
      description,
      properties: {
        look: { description: "Its look.", enum: [...looks] },
        letters: { description: "Its letters.", minItems: letters, maxItems: letters },
      },
    }),
  },
});

export const trainRules: readonly Schema[] = [
  {
    description:
      "Another train stands in place of a bridge or a post and all that is told of them.",
    properties: {
      train: partly({
        description: "The train.",
        properties: named(["other"]),
        not: {
          description: "Another train beside what stands on the way.",
          ...having("Another train.", ["other"]),
          anyOf: ["bridge", "look", "letters", "places"].map((name) =>
            having(`With ${name}.`, [name]),
          ),
        },
      }),
    },
  },
  {
    description:
      "A bridge and a tunnel have a length and two ends; a post and a tree have neither.",
    if: {
      description: "A train that passes what has a length.",
      properties: { train: partly(having("With a length to go over.", ["bridge"])) },
      required: ["train"],
    },
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: passed("A bridge or a tunnel.", longLooks, 2),
    else: passed("A post or a tree.", pointLooks, 1),
  },
];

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
