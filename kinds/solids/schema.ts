// The JSON Schema 2020-12 of the kind solids: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — rows of unlike lengths, more cubes than the
// kind's limit, an ID given twice, two things alike, a view given from a side that is not the
// building's from it, a view or a side of the box the words give no caption, a view to look at or
// a goal's view that is not one given from a side, a goal no thing of the box answers or two do —
// may still match it.
import type { Json } from "../../cores/kind.js";
import { idPattern, maxIdLength, maxWords } from "../line/things.js";
import { maxBox, maxPlaces, maxRoom, maxRows, maxTower, maxViews, viewIdEnd } from "./scene.js";
import { froms } from "./views.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.1";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/solids/${at}/solids.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const sides = froms.filter((from) => from !== "top");

// A member named and nothing said of it, for a condition on the root.
const named = (description: string): Schema => ({ description });

// The scene's goal is the goal of a building.
const goalOfBuilding = {
  properties: {
    goal: {
      description: "The goal of a building.",
      $ref: "#/$defs/building-goal",
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
} as const;

const words = (description: string): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: maxWords,
  pattern: "\\S",
});

const id = (description: string): Schema => ({ description, $ref: "#/$defs/id" });
const from = (description: string): Schema => ({ description, $ref: "#/$defs/from" });

// A view the scene lays, of one form: its members beside the ID and the label every form has.
const view = (
  description: string,
  properties: Schema,
  required: readonly string[],
  more: Schema = {},
): Schema => ({
  description,
  type: "object",
  properties: {
    id: {
      description:
        "The view's ID; its part is view-<id>, each square of its grid view-<id>-<column>-<level>.",
      $ref: "#/$defs/view-id",
    },
    ...properties,
    label: words(
      "The view's caption in the lesson's language, in place of the scene's words for its side.",
    ),
  },
  required: ["id", ...required],
  ...more,
});

const label = words("The view's caption.");

export function solidsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind solids",
    description:
      "A building of cubes on a floor of squares, its towers in one or two rows with an arrow at the front; the views of it the scene lays — a grid a learner paints, a view asked, a dashed box with \"?\", or a view given —; Pip's box, the things a tap chooses among, pictures of the building, sides and buildings; the scene's words for the arrow and the captions; the sides the panel keeps room for; the view given that the eye's view is laid beside, where the building may be looked at from a side; and at most one goal: which picture of the box shows the building from a side or from above, which side names where a view given is seen from, or which building gives every view the scene lays, a scene that lays no building of its own. Under $defs, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      building: {
        description:
          "The building, with an arrow at its front; none where the goal asks which building it is.",
        type: "object",
        properties: { rows: { description: "Its towers.", $ref: "#/$defs/rows" } },
        required: ["rows"],
        unevaluatedProperties: false,
      },
      views: {
        description:
          "The views the scene lays beside the building, in the order the panel lays them.",
        type: "array",
        items: {
          description: "A view, by an ID of its own.",
          oneOf: [
            view(
              "An empty grid a learner paints, one column for each place or row as the eye meets them, as high as the building's tallest tower, or from above a row of squares for each row of the building, 1 the front.",
              {
                from: from("Where the view is seen from."),
                paint: { description: "The grid is to paint.", const: true },
              },
              ["from", "paint"],
            ),
            view(
              'A view asked, a dashed box with "?", only to look at.',
              {
                from: from("Where the view is seen from."),
                ask: { description: "The view is asked.", const: true },
              },
              ["from", "ask"],
            ),
            view(
              "A view given from a side, its side named or not; one named is the building's view from it, and one not named has a label, its only caption.",
              {
                from: {
                  description: "The side it is seen from, where the scene names it.",
                  enum: sides,
                },
                shows: { description: "Its columns.", $ref: "#/$defs/shows" },
              },
              ["shows"],
              {
                anyOf: [
                  {
                    description: "Its side named.",
                    properties: { from: { description: "The side.", enum: sides } },
                    required: ["from"],
                  },
                  {
                    description: "A label of its own.",
                    properties: { label },
                    required: ["label"],
                  },
                ],
              },
            ),
            view(
              "A view given from above, the building's.",
              { top: { description: "Its squares.", $ref: "#/$defs/top" } },
              ["top"],
            ),
          ],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxViews,
      },
      box: {
        description:
          "Pip's box: the things a tap chooses among, in the order the box shows them and a task lays its options, no two alike; each its part box-<id>.",
        type: "array",
        items: {
          description: "A picture of a building, a side or a building, by an ID of its own.",
          oneOf: [
            {
              description: "A view from a side.",
              type: "object",
              properties: {
                id: id("The picture's ID."),
                shows: { description: "Its columns.", $ref: "#/$defs/shows" },
              },
              required: ["id", "shows"],
            },
            {
              description: "A view from above.",
              type: "object",
              properties: {
                id: id("The picture's ID."),
                top: { description: "Its squares.", $ref: "#/$defs/top" },
              },
              required: ["id", "top"],
            },
            {
              description: "A side, or above, in words: its label, or the scene's caption of it.",
              type: "object",
              properties: {
                id: id("The side's ID."),
                side: from("The side, or above."),
                label: words("The side's words in the lesson's language."),
              },
              required: ["id", "side"],
            },
            {
              description: "A building.",
              type: "object",
              properties: {
                id: id("The building's ID."),
                rows: { description: "Its towers.", $ref: "#/$defs/rows" },
                front: {
                  description:
                    "Where its front is drawn: at the left, as a task's pictures may lay a building; at the bottom where left out.",
                  const: "left",
                },
              },
              required: ["id", "rows"],
            },
          ],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxBox,
      },
      words: {
        description:
          "The scene's words in the lesson's language, since the widget knows no language: the arrow's, and the caption of each side or above that a view with no label of its own is seen from.",
        type: "object",
        properties: {
          arrow: words("The word at the arrow, at the front."),
          ...Object.fromEntries(
            froms.map((f) => [
              f,
              words(`The caption of a view ${f === "top" ? "from above" : `from the ${f}`}.`),
            ]),
          ),
        },
        required: ["arrow"],
        unevaluatedProperties: false,
      },
      room: {
        description:
          "The sides and above whose grids the panel keeps room for, so that a view another scene lays there moves no part, each once.",
        type: "array",
        items: from("A side, or above."),
        minItems: 1,
        maxItems: maxRoom,
        uniqueItems: true,
      },
      look: {
        description:
          "The view given from a side that the eye's view is laid beside, its first column that differs ringed, once the move look puts the eye at a side; with it the building may be looked at.",
        $ref: "#/$defs/id",
      },
      goal: {
        description:
          "Which thing of Pip's box answers: the picture of a side, the side a view is seen from, or the building of the views. Its answer is read off the scene with no search, and a state meets the goal where that thing is chosen, or, for a picture, where a grid of that side is painted as the view shows.",
        oneOf: [
          { description: "The picture of a side.", $ref: "#/$defs/view-goal" },
          { description: "The side of a view.", $ref: "#/$defs/side-goal" },
          { description: "The building of the views.", $ref: "#/$defs/building-goal" },
        ],
        unevaluatedProperties: false,
      },
    },
    required: ["words"],
    dependentRequired: { goal: ["box"], look: ["building"] },
    oneOf: [
      {
        description: "A building, and no goal of a building.",
        properties: { building: named("The building.") },
        required: ["building"],
        not: goalOfBuilding,
      },
      {
        description:
          "The goal of a building, no building, and views each given from a side named or from above, which the building of the box gives.",
        properties: {
          ...goalOfBuilding.properties,
          views: {
            description: "The views given.",
            items: {
              description: "A view given from a side named or from above.",
              anyOf: [
                {
                  description: "From a side named.",
                  properties: { shows: named("Its columns."), from: named("Its side.") },
                  required: ["shows", "from"],
                },
                {
                  description: "From above.",
                  properties: { top: named("Its squares.") },
                  required: ["top"],
                },
              ],
            },
          },
        },
        required: ["goal", "views"],
        not: { properties: { building: named("The building.") }, required: ["building"] },
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      id: {
        description: `An ID of a view or of a picture of Pip's box: kebab-case, at most ${maxIdLength} characters.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      "view-id": {
        description:
          "A view's ID: an ID that does not end in two numbers, so that no view's part is a square's of another view.",
        $ref: "#/$defs/id",
        not: { description: "Two numbers at the end.", pattern: viewIdEnd.source },
      },
      from: {
        description: "Where a view is seen from: a side of the building, or above it.",
        enum: [...froms],
      },
      rows: {
        description: `A building's towers: rows from the back, ${maxRows} at most, the front row last, each of as many places from the left, each place how many cubes stand on its square; 1 to 10 cubes in all.`,
        type: "array",
        items: {
          description: "A row of towers, places from the left.",
          type: "array",
          items: {
            description: "How many cubes stand on the place's square.",
            type: "integer",
            minimum: 0,
            maximum: maxTower,
          },
          minItems: 1,
          maxItems: maxPlaces,
        },
        minItems: 1,
        maxItems: maxRows,
      },
      "view-goal": {
        description:
          "Which picture of the box shows the building from a side or from above: met where it is chosen, or where a grid of that side is painted as the view shows.",
        type: "object",
        properties: { view: from("The side, or above.") },
        required: ["view"],
      },
      "side-goal": {
        description:
          "Which side of the box names where a view given with no side named is seen from: met where it is chosen.",
        type: "object",
        properties: { side: id("The view's ID.") },
        required: ["side"],
      },
      "building-goal": {
        description:
          "Which building of the box gives every view the scene lays: met where it is chosen.",
        type: "object",
        properties: { building: { description: "The building asked.", const: true } },
        required: ["building"],
      },
      shows: {
        description:
          "A view from a side: how high each column is, from the left as the eye sees it.",
        type: "array",
        items: {
          description: "A column's height in squares.",
          type: "integer",
          minimum: 0,
          maximum: maxTower,
        },
        minItems: 1,
        maxItems: maxPlaces,
      },
      top: {
        description:
          "A view from above: rows of squares from the back, each of as many from the left, 1 where a tower stands and 0 where none.",
        type: "array",
        items: {
          description: "A row of squares, from the left.",
          type: "array",
          items: { description: "Whether a tower stands there.", enum: [0, 1] },
          minItems: 1,
          maxItems: maxPlaces,
        },
        minItems: 1,
        maxItems: maxRows,
      },
      square: {
        description:
          "A square of a grid: its column from the left and its level from the floor, from above its row, 1 the front.",
        type: "string",
        pattern: `^[1-${maxPlaces}]-[1-${maxTower}]$`,
      },
      move: {
        description:
          "A tap on a square of a grid to paint, which paints it or empties it, or on a thing of Pip's box, which chooses it, the one chosen again let go; or the eye put at a side, on a scene that names a view to look at.",
        oneOf: [
          {
            description: "A tap on a square of a grid to paint.",
            type: "object",
            properties: {
              paint: {
                description: "The square's part, view-<id>-<column>-<level>.",
                type: "string",
                pattern: `^view-${idPattern.source.slice(1, -1)}-[1-${maxPlaces}]-[1-${maxTower}]$`,
                maxLength: "view-".length + maxIdLength + "-1-1".length,
              },
            },
            required: ["paint"],
            maxProperties: 1,
          },
          {
            description: "A tap on a thing of Pip's box.",
            type: "object",
            properties: { choose: id("The thing, by its ID.") },
            required: ["choose"],
            maxProperties: 1,
          },
          {
            description: "The eye put at a side.",
            type: "object",
            properties: { look: { description: "The side.", enum: sides } },
            required: ["look"],
            maxProperties: 1,
          },
        ],
      },
      state: {
        description:
          "The squares painted on each grid to paint, the thing chosen and the side the building is looked at from.",
        type: "object",
        properties: {
          painted: {
            description:
              "For each grid to paint, by its view's ID, the squares painted, by column and then by level.",
            type: "object",
            propertyNames: { description: "A view's ID.", $ref: "#/$defs/id" },
            additionalProperties: {
              description: "The squares painted.",
              type: "array",
              items: { description: "A square.", $ref: "#/$defs/square" },
              maxItems: maxPlaces * maxTower,
              uniqueItems: true,
            },
            maxProperties: maxViews,
          },
          chosen: {
            description: "The thing of Pip's box chosen, or null where none is.",
            anyOf: [id("The thing chosen."), { description: "None.", type: "null" }],
          },
          eye: {
            description:
              "The side the building is looked at from, its view laid beside the scene's; null before any look, the building drawn from the front.",
            enum: [null, ...sides],
          },
        },
        required: ["painted", "chosen", "eye"],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the part of the thing of Pip's box that answers the goal, the one ID of the key.",
        type: "array",
        items: {
          description: 'A thing\'s part, "box-<id>".',
          type: "string",
          pattern: `^box-${idPattern.source.slice(1)}`,
        },
        minItems: 1,
        maxItems: 1,
      },
    },
  };
}
