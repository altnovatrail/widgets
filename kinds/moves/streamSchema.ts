// What the schema of moves says of a river with its stream: the stream, what floats on it, the boats,
// the goals, the move that turns the view and the state.
import { maxLabel } from "./movers.js";
import { closed, ref, type Schema, whole, words } from "./schemaParts.js";
import { courses, maxRun, views } from "./stream.js";
import {
  boatPictures,
  finds,
  floating,
  maxBoats,
  maxOff,
  maxPace,
  maxRowed,
  maxStep,
  tolds,
} from "./streamScene.js";

const view = (description: string): Schema => ({ description, enum: [...views] });

export const streamSchema: Schema = closed(
  `A river whose stream runs to the right and carries all that is on it. A thing that floats goes with the stream alone, from under a bridge; one boat or two row at a pace of their own up it or down it, turn round at once at a minute told, and are all together again at a whole minute, ${maxRun} at most.`,
  {
    pace: whole("How many metres the stream goes each minute.", 1, maxPace),
    floats: {
      description:
        "What floats, a picture of the line's set or a raft; nothing where left out, and no bridge then.",
      enum: [...floating],
    },
    boats: {
      description: "The boats, each in a lane of its own; two where nothing floats.",
      type: "array",
      items: closed(
        "A boat.",
        {
          id: ref('The boat\'s ID, its part "boat-<id>".', "id"),
          picture: { description: "Its picture; a boat where left out.", enum: [...boatPictures] },
          name: words("Its name in the lesson's language; its picture's where left out.", maxLabel),
          at: whole(
            "Where it stands at first, in metres down the stream from the bridge; at the bridge where left out.",
            0,
            maxOff,
          ),
          speed: whole(
            "How many metres it rows each minute on still water, more than the stream goes. The panel draws it and writes it nowhere.",
            1,
            maxRowed,
          ),
          goes: {
            description: "Which way it rows at first: up the stream or down it.",
            enum: [...courses],
          },
        },
        ["id", "speed", "goes"],
      ),
      minItems: 1,
      maxItems: maxBoats,
    },
    turns: whole(
      "The minute the boats turn round at; they never do where left out.",
      1,
      maxRun / 2,
    ),
    told: {
      description:
        "What the panel writes of the river: pace, the metres the stream goes each minute; metres, how far from the bridge they meet. Both where left out. What the goal asks it writes as a question mark.",
      type: "array",
      items: { description: "A number.", enum: [...tolds] },
      maxItems: tolds.length,
      uniqueItems: true,
    },
    step: whole(
      "How many minutes a tap runs, fewer to the turn or to the meeting; one where left out.",
      1,
      maxStep,
    ),
    minute: whole("The minute the scene begins with; 0 where left out.", 0, maxRun),
    view: view("From where the river is seen at first; from the bank where left out."),
  },
  ["pace", "boats"],
);

export const streamGoalSchemas: { readonly [goal: string]: Schema } = {
  seen: closed(
    "The river seen from the place told.",
    {
      view: view("From where."),
      minute: whole("At which minute; at any where left out.", 0, maxRun),
    },
    ["view"],
  ),
  finds: {
    description:
      "What number the meeting comes to: back, the minutes from the turn to it; all, the minutes from the start; metres, how far from the bridge it is; pace, the metres the stream goes each minute.",
    enum: [...finds],
  },
};

export const viewSchema: Schema = {
  description: "The river seen from the other place: the bank, or the water.",
  type: "object",
  properties: { view: view("From where.") },
  required: ["view"],
};

export const streamStateSchemas: { readonly [member: string]: Schema } = {
  view: view("On a river with its stream, from where it is seen."),
};
