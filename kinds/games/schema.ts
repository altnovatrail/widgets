// The JSON Schema 2020-12 of the kind games: its root a scene on a heap, two heaps, a
// strip or places, and under $defs
// a move, a state and the form of a scene's key. It follows the conventions of the module format's
// schemas, so that a validator in Go reads it as one in JavaScript does; a scene the kind refuses
// for a reason a schema cannot say — a counter past its strip, a first move where two are sure to
// win, numbers of which none is bad — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { colors, lookForm, pictures, shapes } from "../line/things.js";
import { turns } from "./game.js";
import { placesGoals, placesOperations } from "./placesScene.js";
import {
  placesGoalMembers,
  placesMembers,
  placesMoveForms,
  placesStateMembers,
} from "./placesSchema.js";
import {
  ANY,
  goals,
  lasts,
  maxAmong,
  maxCells,
  maxHeap,
  maxOfTwo,
  maxTake,
  maxTakes,
  minAmong,
  minCells,
  minHeap,
  operations,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.2";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/games/${at}/games.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const closed = (
  description: string,
  properties: { readonly [member: string]: Schema },
  required: readonly string[],
): Schema => ({
  description,
  type: "object",
  properties,
  required,
  unevaluatedProperties: false,
});

const having = (description: string, members: readonly string[]): Schema => ({
  description,
  properties: Object.fromEntries(
    members.map((name) => [name, { description: `The member ${name}.` }]),
  ),
  required: members,
});

/** A take of the learner's: so many, or beside two heaps so many from the one named. */
const takeForm = (description: string): Schema => ({
  description,
  oneOf: [
    whole("How many, from the one heap or along the strip.", 1, maxTake),
    {
      description: "So many from one of two heaps.",
      type: "object",
      properties: {
        heap: { description: "Which heap, from the first.", enum: [1, 2] },
        count: whole("How many.", 1, maxOfTwo),
      },
      required: ["heap", "count"],
    },
  ],
  unevaluatedProperties: false,
});

/** A scene whose goal is the one named. */
const asking = (goal: string): Schema => ({
  description: `A scene with the goal ${goal}.`,
  properties: {
    goal: {
      description: "The goal.",
      properties: { [goal]: { description: `${goal}.` } },
      required: [goal],
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
});

/** A scene that plays an operation. */
const playing = (operation: string): Schema => ({
  description: `A scene that plays ${operation}.`,
  properties: {
    moves: {
      description: `With ${operation}.`,
      contains: { description: `${operation}.`, const: operation },
    },
  },
  required: ["moves"],
});

/** A scene on a board where the rule names its numbers: of one heap any number ends the game. */
const onBoard = (description: string, board: string): Schema => ({
  description,
  properties: {
    [board]: { description: `The member ${board}.` },
    take: { description: "Numbers named.", type: "array" },
  },
  required: [board, "take"],
});

const provided = (description: string, given: Schema, then: Schema): Schema => ({
  description,
  if: given,
  then,
});

const childStarts: Schema = {
  description: "The learner starts.",
  properties: { starts: { description: "No other.", const: "child" } },
};

const color: Schema = { description: "The colour.", enum: [...colors] };

/** The moves a scene may play on one count and on places. */
const allOperations = [...operations, ...placesOperations];

/** The goals one count has and places have not, and the other way round. */
const countedAlone = goals.filter((goal) => !(placesGoals as readonly string[]).includes(goal));
const placesAlone = placesGoals.filter((goal) => !(goals as readonly string[]).includes(goal));

/** The members of a game on one count that places take none of, and the other way round. */
const countedMembers = ["heap", "heaps", "strip", "table", "thing", "take", "last"];
const placesOnly = Object.keys(placesMembers);

/** A scene that gives, plays or asks what belongs to the game on the other board. */
const foreignTo = (
  members: readonly string[],
  played: readonly string[],
  asked: readonly string[],
): readonly Schema[] => [
  ...members.map((name) => having(`A scene that gives ${name}.`, [name])),
  ...played.map(playing),
  ...asked.map(asking),
];
const notCounted = foreignTo(placesOnly, placesOperations, placesAlone);

/** The kind's scene schema, assembled from its parts. */
export function gamesSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind games",
    description:
      'A game of two in which the opponent answers every move of the learner at once with its best. On places, where the two cover a square each in turn, never beside a covered one, and whoever cannot move loses; or on one of three boards: a heap of things, from which one takes so many at a time, with a table of numbers under it or none; two heaps, from either of which, but never both, one takes so many or any number at a time; or a strip of cells along which both move one counter towards the last cell. Whoever takes the last one, or brings the counter to the last cell, wins, or loses. A number is bad where whoever finds it cannot be sure to win. At most one goal: the one first move sure to win; on places every such move, or the partner of a square; the bad numbers; the one bad number of some, the heap to give the other; or the game won. The parts: whose turn it is, "turn"; the heap "heap", its things "thing-1", … and how many are left "left", of two heaps "heap-1" and "heap-2", their things "heap-1.thing-1", … and "left-1" and "left-2", or the cells "cell-1", … and the counter "counter"; a button "take-2", beside two heaps the one button "take" of the things tapped, or "answer" where the turn is the opponent\'s; the table "table", its numbers "number-0", …; the log "log", a round "log.1" and its numbers "log.1.child-took", "log.1.child-left", "log.1.other-took" and "log.1.other-left", of two heaps "log.1.child-left-1", …; on places the squares "square-1", …, and those nobody may cover, "out". Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      heap: whole("How many things the heap has at first.", minHeap, maxHeap),
      table: whole(
        "The greatest number of a table laid under the heap, a row of numbers from 0 to mark bad; none where left out. 0 is the end of the game and takes no mark.",
        1,
        maxHeap,
      ),
      heaps: {
        description:
          "How many things each of two heaps has at first. A turn takes from one of them alone, and the last one is the last of both.",
        type: "array",
        items: whole("How many.", 1, maxOfTwo),
        minItems: 2,
        maxItems: 2,
      },
      strip: closed(
        "The strip: a row of cells numbered from 1, the last the end of the game, and the counter both move on. The cells ahead of the counter are what is left; the cells themselves are marked bad.",
        {
          cells: whole("How many cells.", minCells, maxCells),
          at: whole(
            "The cell the counter stands on at first, before the last; the first where left out.",
            1,
            maxCells - 1,
          ),
        },
        ["cells"],
      ),
      thing: {
        description:
          "How every thing of the heap or of the two looks, or the counter on the strip; a rock, or a frog on a strip, where left out.",
        type: "object",
        oneOf: [
          lookForm("A bead of a colour.", { bead: color }, ["bead"]),
          lookForm(
            "A shape of a colour.",
            { shape: { description: "The shape.", enum: [...shapes] }, color },
            ["shape", "color"],
          ),
          lookForm(
            "A picture of the line's set.",
            { picture: { description: "The picture.", enum: [...pictures] } },
            ["picture"],
          ),
        ],
        unevaluatedProperties: false,
      },
      ...placesMembers,
      take: {
        description: "How many one may take at a time, or how many cells one may move the counter.",
        oneOf: [
          {
            description: "Each number once and 1 among them, so that a move is always left.",
            type: "array",
            items: whole("A number.", 1, maxTake),
            contains: { description: "One at a time.", const: 1 },
            minItems: 1,
            maxItems: maxTakes,
            uniqueItems: true,
          },
          { description: "Any number, from one of two heaps.", const: ANY },
        ],
      },
      last: {
        description: "What the last one brings to whoever takes it; wins where left out.",
        enum: [...lasts],
      },
      starts: {
        description:
          "Who moves first: child, the learner, where left out; other, the opponent, whose first take is a move of its own, made by its button.",
        enum: [...turns],
      },
      moves: {
        description:
          "What the scene plays: take, the learner's takes, each answered at once; mark, a number of the table or a cell of the strip marked bad; suppose, a first take a lesson's fork plays as its option, made by no tap; on places cover, the learner's covers, each answered at once, and partner, a square lit with its partner, by a lesson's fork or, where the goal asks it, by a tap. None where left out, a scene only to look at and mark with the pen.",
        type: "array",
        items: { description: "A move.", enum: allOperations },
        minItems: 1,
        maxItems: operations.length,
        uniqueItems: true,
      },
      goal: {
        description:
          "The goal, one: first, how many to take first to be sure to win, where one first take alone is; bad, the bad numbers up to a bound, or every bad cell ahead of the counter; give, the one number of some that is bad for whoever begins; win, the game won, its key the learner's moves against the best answers, or unreachable where the opponent can always win. On places first is the one square sure to win, and sure and partner are theirs alone.",
        type: "object",
        properties: {
          first: { description: "The one first take sure to win.", const: true },
          bad: {
            description: "The bad numbers.",
            oneOf: [
              {
                description: "On a heap, those from 1 up to a bound.",
                type: "object",
                properties: { to: whole("The bound, a number of the table.", 1, maxHeap) },
                required: ["to"],
              },
              {
                description: "On a strip, the cells ahead of the counter but the last.",
                const: true,
              },
            ],
            unevaluatedProperties: false,
          },
          give: closed(
            "The heap to give the other to begin with.",
            {
              among: {
                description:
                  "The numbers to choose among, of the table, of which one alone is bad.",
                type: "array",
                items: whole("A number.", 1, maxHeap),
                minItems: minAmong,
                maxItems: maxAmong,
                uniqueItems: true,
              },
            },
            ["among"],
          ),
          win: { description: "The game won.", const: true },
          ...placesGoalMembers,
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      {
        ...onBoard("A game on a heap.", "heap"),
        not: {
          description: "A scene that gives two heaps or a strip.",
          anyOf: [
            ...["heaps", "strip"].map((name) => having(`A scene that gives ${name}.`, [name])),
            ...notCounted,
          ],
        },
      },
      {
        ...having("A game on two heaps.", ["heaps", "take"]),
        not: {
          description: "A scene that gives heap, strip or table, or plays mark.",
          anyOf: [
            ...["heap", "strip", "table"].map((name) =>
              having(`A scene that gives ${name}.`, [name]),
            ),
            playing("mark"),
            ...notCounted,
          ],
        },
      },
      {
        ...onBoard("A game on a strip.", "strip"),
        not: {
          description: "A scene that gives heap, two heaps or table, or the goal give.",
          anyOf: [
            ...["heap", "heaps", "table"].map((name) =>
              having(`A scene that gives ${name}.`, [name]),
            ),
            asking("give"),
            ...notCounted,
          ],
        },
      },
      {
        ...having("A game on places.", ["places"]),
        not: {
          description: "A scene that gives, plays or asks what another board has.",
          anyOf: foreignTo(countedMembers, operations, countedAlone),
        },
      },
    ],
    allOf: [
      provided(
        "A heap's numbers are marked on its table.",
        {
          description: "A heap that plays mark.",
          allOf: [having("A heap.", ["heap"]), playing("mark")],
        },
        having("The table.", ["table"]),
      ),
      provided("A supposition is the learner's first take.", playing("suppose"), childStarts),
      provided("A first move asked is the learner's.", asking("first"), childStarts),
      provided("A square sure to win is the learner's.", asking("sure"), childStarts),
      ...goals.map((goal) => {
        const needs = goal === "bad" || goal === "give" ? "mark" : "take";
        const shared = (placesGoals as readonly string[]).includes(goal);
        return provided(
          shared
            ? `The goal ${goal}, only where the scene plays ${needs}, or on places cover.`
            : `The goal ${goal}, only where the scene plays ${needs}.`,
          asking(goal),
          shared
            ? { description: "One of the two.", anyOf: [playing(needs), playing("cover")] }
            : playing(needs),
        );
      }),
      provided(
        "The goal sure, only where the scene plays cover.",
        asking("sure"),
        playing("cover"),
      ),
      provided(
        "The goal partner, only where the scene plays partner and not cover.",
        asking("partner"),
        {
          description: "Partners, and no cover.",
          allOf: [playing("partner")],
          not: playing("cover"),
        },
      ),
    ],
    unevaluatedProperties: false,
    $defs: {
      move: {
        description:
          "A take, the opponent's turn, a mark, or a first take supposed; on places a cover, the opponent's turn, or a square lit with its partner.",
        oneOf: [
          {
            description:
              "So many taken, or cells moved, with the opponent's best answer in the same move.",
            type: "object",
            properties: { take: takeForm("How many, and of two heaps from which.") },
            required: ["take"],
          },
          {
            description:
              "The opponent takes, where the turn is its own: at the start of a game it begins, or after a supposition.",
            type: "object",
            properties: { answer: { description: "Its one take.", const: 1 } },
            required: ["answer"],
          },
          {
            description: "A number of the table, or a cell, marked bad; one marked is let go.",
            type: "object",
            properties: { mark: whole("The number.", 1, maxHeap) },
            required: ["mark"],
          },
          {
            description:
              "A take supposed, as a fork's option plays it: the take, the opponent's best answer and, where one is sure to win, the learner's reply to it, so that the option ends at the number one of the two is left with; taken back whole by one undo.",
            type: "object",
            properties: { suppose: takeForm("How many, and of two heaps from which.") },
            required: ["suppose"],
          },
          ...placesMoveForms,
        ],
      },
      state: {
        description:
          "A state: how many are left and whose turn it is, and the marks; never what each took, which the panel writes from the moves made. On places the squares each has covered, whose turn it is and the two squares lit.",
        type: "object",
        properties: {
          left: {
            description: "On a heap that plays the game, how many are left, of two in each.",
            oneOf: [
              whole("Of one heap.", 0, maxHeap),
              {
                description: "Of two heaps, from the first.",
                type: "array",
                items: whole("Of one of them.", 0, maxOfTwo),
                minItems: 2,
                maxItems: 2,
              },
            ],
          },
          at: whole("On a strip that plays the game, the counter's cell.", 1, maxCells),
          turn: {
            description:
              "Whose turn it is; once nothing is left, the turn of the one who did not make the last move.",
            enum: [...turns],
          },
          bad: {
            description:
              "Where the scene plays mark, the numbers of the table or the cells marked bad, ascending.",
            type: "array",
            items: whole("A number.", 1, maxHeap),
            uniqueItems: true,
          },
          ...placesStateMembers,
        },
      },
      key: {
        description:
          "The key of a scene: a whole number, how many to take first, the heap to give or the learner's moves to a win; unreachable, where the opponent can always win; or the bad numbers, ascending. On places the one square sure to win or the partner asked, the learner's covers to a win, unreachable, or the squares sure to win, ascending.",
        oneOf: [
          ...((searchKeySchema as { readonly oneOf: readonly Schema[] }).oneOf ?? []),
          {
            description:
              "The bad numbers of the goal bad, or the squares of the goal sure, ascending.",
            type: "array",
            items: whole("A bad number, or a square.", 1, maxHeap),
            minItems: 1,
            uniqueItems: true,
          },
        ],
      },
    },
  };
}
