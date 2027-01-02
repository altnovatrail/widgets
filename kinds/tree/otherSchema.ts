// What the schema of the kind tree says of its two modes with no tree and no coins: the places, each
// with its choices, one branch drawn for all like it, and the table of matches of a tournament; the
// goals of each, the forms of a claim, of a match's part and of a table's results, and what may
// stand beside each. A scene the kind refuses for a reason a schema cannot say — a place that has
// more choices on some branches than on others, a place with none left, ways that are sets where
// the places differ, more ends than maxEnds, a thing in no place, a team the scene does not name, a
// match by another part, a total no table comes to or that the draws told do not leave, points that
// no table gives or that the asked team has not on every table — may still match it.
import type { Json } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { allCasesClaims } from "./casesForms.js";
import { casesMoveNames } from "./casesSchema.js";
import { choicesAsks, claims, maxChoices, maxEnds, maxPlaces, minPlaces } from "./choices.js";
import { DRAW, matchesAsks, maxTeamName, maxTeams, minTeams, wins } from "./matches.js";
import { matchesMoves, placesMoves } from "./otherScenes.js";
import { moveNames, wayNames } from "./scene.js";

type Schema = { readonly [keyword: string]: Json };

const maxMatches = (maxTeams * (maxTeams - 1)) / 2;
const maxWin = Math.max(...wins);

const named = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const flag = (description: string): Schema => ({ description, type: "boolean" });

/** The choices of a place, or of every place: things, or a count. */
const from = (description: string): Schema => ({
  description,
  type: "array",
  items: named("A thing of the scene.", "thing-id"),
  minItems: 1,
  maxItems: maxChoices,
  uniqueItems: true,
});

const count = (description: string): Schema => whole(description, 1, maxChoices);

/** Never both the choices and their count. */
const oneRow: Schema = {
  description: "The choices and their count together.",
  properties: { from: { description: "from." }, count: { description: "count." } },
  required: ["from", "count"],
};

/** The mode of places. */
export const choicesSchema: Schema = {
  description: `In place of the levels, one group or the roads, the places a way fills one after another, one branch drawn for all the branches like it: the ends are counted by multiplying, at most ${maxEnds}, and never listed. Every place has as many choices whatever the places before it took, so that one with a rule of its own, as a number's first digit, comes first.`,
  type: "object",
  properties: {
    from: from(
      "The choices of every place that gives none of its own, by their things' IDs, in the order they lie.",
    ),
    count: count(
      "In place of from, how many choices such a place has, drawn as numbers from 1: players or things that need no picture.",
    ),
    once: flag(
      "Whether a choice taken at one place is used up for the places after it; false where left out.",
    ),
    ways: {
      description:
        "What a way is: lists, every end, where left out; sets, the ends that hold the same choices in any order, only where every place has the same choices, each used up.",
      enum: [...wayNames],
    },
    places: {
      description: `The places in the order they are filled, ${minPlaces} to ${maxPlaces}, a place the part "place-1" and a choice of it "place-1.red", or "place-1.3" where it is a number.`,
      type: "array",
      items: {
        description: "A place.",
        type: "object",
        properties: {
          label: {
            description: "What the place is, in the module's language; none where left out.",
            type: "string",
            minLength: 1,
            maxLength: 24,
          },
          from: from("Its own choices."),
          count: count("How many choices it has of its own."),
        },
        not: oneRow,
        unevaluatedProperties: false,
      },
      minItems: minPlaces,
      maxItems: maxPlaces,
    },
  },
  required: ["places"],
  not: oneRow,
  unevaluatedProperties: false,
};

/** The goal of the places. */
export const choicesGoalSchema: Schema = {
  description: "What the goal asks of the places.",
  type: "object",
  properties: {
    ask: {
      description:
        "count, how many ways there are, the ends, shared by the orders of one set where a way is a set; ends, the ends whatever a way is; orders, in how many orders one set stands, only where every place has the same choices, each used up; each read off the scene and met where the option chosen is the number. open, so many places opened, and same, the ends of one set framed, each by the fewest taps, only where the scene plays the move.",
      enum: [...choicesAsks],
    },
    places: whole("With open alone, how many places stand open.", minPlaces, maxPlaces),
  },
  required: ["ask"],
  if: {
    description: "open.",
    properties: { ask: { description: "open.", const: "open" } },
    required: ["ask"],
  },
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: "How many places.",
    properties: { places: { description: "places." } },
    required: ["places"],
  },
  else: {
    description: "No count of places.",
    not: {
      description: "A count of places.",
      properties: { places: { description: "places." } },
      required: ["places"],
    },
  },
  unevaluatedProperties: false,
};

/** The mode of a table of matches. */
export const matchesSchema: Schema = {
  description: `In place of the choices, the table of a tournament where each team plays each other once: a row and a column for each team, a match the two cells of its teams, and each team's points and the points of all written beside them. A cell is the part of its row's team and its column's, "bee.cat".`,
  type: "object",
  properties: {
    teams: {
      description: `The teams, ${minTeams} to ${maxTeams}, every thing of the scene, in the order of the rows; none by the ID ${DRAW}, and none a name alone of more than ${maxTeamName} characters.`,
      type: "array",
      items: {
        ...named("A thing of the scene.", "thing-id"),
        not: { description: "A match drawn.", const: DRAW },
      },
      minItems: minTeams,
      maxItems: maxTeams,
      uniqueItems: true,
    },
    win: {
      description: "The points of a win; a draw gives each of the two teams 1, and a loss none.",
      enum: [...wins],
    },
    won: flag(
      "Whether every match the statement does not tell begins won by its first team, and none is ever without a result, as a table that supposes no draw; false where left out, each such match open.",
    ),
    results: named("The results the statement tells, which no move changes.", "results"),
    told: {
      description:
        "What the statement tells beside the results, all of it kept by one table, written in a column of its own; the drawing rings what a full table does not keep.",
      type: "object",
      properties: {
        total: whole("The points of all the teams together.", 0, maxMatches * maxWin),
        draws: whole("How many matches were drawn.", 0, maxMatches),
        points: {
          description: "The points of teams, by their IDs.",
          type: "object",
          propertyNames: named("A team.", "thing-id"),
          additionalProperties: whole("The team's points.", 0, (maxTeams - 1) * maxWin),
        },
      },
      unevaluatedProperties: false,
    },
  },
  required: ["teams", "win"],
  unevaluatedProperties: false,
};

/** A goal of matches of the asks given that names none of the members given. */
const without = (asks: readonly string[], names: readonly string[]): Schema => ({
  description: `${asks.join(" or ")}, with no ${names.join(" and no ")}.`,
  properties: { ask: { description: `${asks.join(" or ")}.`, enum: [...asks] } },
  required: ["ask"],
  not: {
    description: "A member another ask names.",
    anyOf: names.map((name) => ({
      description: `${name}.`,
      properties: { [name]: { description: `${name}.` } },
      required: [name],
    })),
  },
});

/** The goal of the matches. */
export const matchesGoalSchema: Schema = {
  description: "What the goal asks of the matches.",
  type: "object",
  properties: {
    ask: {
      description:
        "matches, how many there are; total, the points of all with the draws the goal names, or those told, or with any where a win gives 2; draws, how many were drawn, from the points told, of all or of every team, where a win gives 3; points, the points of a team, one number on every table that keeps what is told; each read off the scene and met where the option chosen is the number. fill, a full table, with the draws or the points of all the goal names, or, where it names neither, one that keeps all that is told, by the fewest taps, only where the scene plays turn.",
      enum: [...matchesAsks],
    },
    team: named("With points alone, the team, whose points are not told.", "thing-id"),
    draws: whole("With total or fill, how many matches are drawn.", 0, maxMatches),
    total: whole("With fill alone, the points of all.", 0, maxMatches * maxWin),
  },
  required: ["ask"],
  oneOf: [
    without(["matches", "draws"], ["team", "draws", "total"]),
    without(["total"], ["team", "total"]),
    {
      ...without(["points"], ["draws", "total"]),
      properties: {
        ask: { description: "points.", const: "points" },
        team: { description: "team." },
      },
      required: ["ask", "team"],
    },
    without(["fill"], ["team", "total"]),
    {
      ...without(["fill"], ["team", "draws"]),
      properties: {
        ask: { description: "fill.", const: "fill" },
        total: { description: "total." },
      },
      required: ["ask", "total"],
    },
  ],
  unevaluatedProperties: false,
};

const thing = idPattern.source.slice(1, -1);

/** The forms both modes add under $defs. */
export const otherDefs: { readonly [name: string]: Schema } = {
  claim: {
    description:
      "How a fork's option counts the ends of the places: added, the choices of the places put together; ends, every end a way; sets, the ends of one set one way, only where a set stands in several orders, those of three places at most. Or how it counts equal cases: of partners every, every card, half, half of them, and pairs, half of those that have a partner, with the throws of two alike where the rule keeps them; of pairs of roads twice, each from both its roads, and roads, each road once; of cases first, the first alone, and cases, all put together; of a table of throws cases, the lucky of all, others, the rest of all, rest, the lucky beside the rest, kinds, each sum or each two in any order as often as another, and either, lucky or not as often.",
    enum: [...claims, ...allCasesClaims],
  },
  match: {
    description:
      "A match, by the part of a cell of it: its two teams' IDs joined by a dot, in their order in the scene for the match itself.",
    type: "string",
    pattern: `^${thing}\\.${thing}$`,
    maxLength: 2 * maxIdLength + 1,
  },
  results: {
    description: `The results of matches, each match by its two teams in the scene's order, "bee.cat": the ID of the team that won, or ${DRAW}.`,
    type: "object",
    propertyNames: named("A match.", "match"),
    additionalProperties: named(`The winner, or ${DRAW}.`, "thing-id"),
    maxProperties: maxMatches,
  },
};

/** The moves both modes add. */
export const otherMovesSchema: readonly Schema[] = [
  {
    description: "A tap on the button that opens the next place, one branch drawn on to it.",
    type: "object",
    properties: { open: { description: "True, the move alone.", const: true } },
    required: ["open"],
  },
  {
    description:
      "A tap on the button that frames the ends of one set, once every place stands open; the frame already laid let go.",
    type: "object",
    properties: { same: { description: "True, the move alone.", const: true } },
    required: ["same"],
  },
  {
    description:
      "A tap on a match: open, then won by its first team, drawn, won by its second and open again, or on a table that begins won, won by its first again.",
    type: "object",
    properties: { turn: named("The match, by either of its cells.", "match") },
    required: ["turn"],
  },
  {
    description:
      "A whole table laid at once, as a fork's option has it, in place of the learner's results; a match it leaves out as the scene begins it.",
    type: "object",
    properties: { lay: named("The results, none of a match the statement tells.", "results") },
    required: ["lay"],
  },
];

/** The members both modes add to a state. */
export const otherState: { readonly [member: string]: Schema } = {
  open: whole("On a scene of places that plays open, how many stand open, from 1.", 1, maxPlaces),
  same: flag("On a scene that plays same, whether the ends of one set are framed."),
  results: named(
    "On a scene of matches that plays turn or lay, the results of the matches the statement does not tell, none for one open.",
    "results",
  ),
};

const having = (name: string): Schema => ({
  description: `${name}.`,
  properties: { [name]: { description: `${name}.` } },
  required: [name],
});

/** What a scene of a mode may hold: its own goal and moves, and options that show no things. */
function ownMode(mode: "choices" | "matches", own: readonly string[]): Schema {
  return {
    description: `Beside ${mode}, a goal of ${mode}, its own moves, and options that show no things.`,
    if: having(mode),
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      description: "The mode's own goal, moves and options.",
      properties: {
        goal: {
          description: `Of ${mode}.`,
          properties: { [mode]: { description: `${mode}.` } },
          required: [mode],
          unevaluatedProperties: false,
        },
        moves: {
          description: "The mode's own.",
          items: { description: "A move of the mode.", enum: [...own] },
        },
        options: {
          description: "With no things.",
          items: { description: "An option of words.", not: having("things") },
        },
      },
    },
    else: {
      description: "No goal of the mode, nor a move of its own alone.",
      properties: {
        goal: { description: "Of another mode.", not: having(mode) },
        moves: {
          description: "Those of other modes.",
          items: {
            description: "A move of another mode.",
            enum: [
              ...moveNames.filter(
                (name) => !own.includes(name) || name === "choose" || name === "suppose",
              ),
              ...casesMoveNames,
            ],
          },
        },
      },
    },
  };
}

/** A goal of a mode that asks one of what only a move reaches, and the move it needs. */
const asksMove = (
  mode: "choices" | "matches",
  ask: string,
  move: string,
  beside: readonly string[],
): Schema => ({
  description: `${ask} asked only where the scene plays ${move}.`,
  if: {
    description: `A goal of ${ask}.`,
    properties: {
      goal: {
        description: `Of ${ask}.`,
        properties: {
          [mode]: {
            description: `Of ${ask}.`,
            properties: {
              ask: { description: `${ask}.`, const: ask },
              ...Object.fromEntries(beside.map((name) => [name, { description: `${name}.` }])),
            },
            required: ["ask"],
            unevaluatedProperties: false,
          },
        },
        required: [mode],
        unevaluatedProperties: false,
      },
    },
    required: ["goal"],
  },
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: `${move} played.`,
    properties: {
      moves: {
        description: `With ${move}.`,
        contains: { description: `${move}.`, const: move },
      },
    },
    required: ["moves"],
  },
});

/** What the schema's conditions say of the two modes. */
export const otherConditions: readonly Schema[] = [
  ownMode("choices", placesMoves),
  ownMode("matches", matchesMoves),
  asksMove("choices", "open", "open", ["places"]),
  asksMove("choices", "same", "same", []),
  asksMove("matches", "fill", "turn", ["draws", "total"]),
];

/** The members of the other modes that stand beside neither. */
export const besideNeither = [
  "levels",
  "from",
  "roads",
  "coins",
  "grown",
  "grows",
  "ticks",
  "rules",
] as const;
