// The JSON Schema 2020-12 of the kind solids: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — rows of unlike lengths, more cubes than the
// kind's limit, an ID given twice, two things alike, a view given from a side that is not the
// building's from it, a view or a side of the box the words give no caption, a view to look at or a
// goal's view that is not one given from a side, a floor the ground does not tell, a building that
// hides three cubes, a tower's top cube or room for a cube more, a wall the row cannot become, a
// die that shows two faces alike or across, a flat face of a die seen from above alone or given
// twice, the dots across asked of no flat face of "?", a block of more cubes than its limit, a
// painted one with a side of one cube or a face out of sight with no paint and no caption, a
// supposition beside paint of the tint's colour, a track that comes to a square twice or to one the die hides, a tower whose highest die is none, a cut
// past it or out of sight, a layer to lift with no cube, a shape of squares that do not join, a net
// that does not close, two views of no one building or on a floor too large to build on, a tank that
// runs over or holds more than its limit, two blocks of more cubes than theirs, a brick that leaves
// room in its box, a shortest way over a box that is no whole number, a goal no thing of the box
// answers or two do — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { colors, idPattern, maxIdLength, maxWords, pictures } from "../line/things.js";
import {
  cornerNames,
  maxBlock,
  maxCutCubes,
  maxCuts,
  maxHigh,
  maxLong,
  maxSawn,
  maxWhole,
  maxWide,
  tunnels,
} from "./block.js";
import { maxFloor, maxStands, placePattern } from "./build.js";
import { maxWall } from "./count.js";
import { layingPart, layings } from "./cuboid.js";
import {
  cuboidGoalSchemas,
  cuboidMember,
  cuboidState,
  flatMove,
  waySupposed,
} from "./cuboidSchema.js";
import { maxDots, outOfSight } from "./dice.js";
import { maxNetSide, squaresInNet } from "./net.js";
import {
  blockFaces,
  leastPainted,
  maxPainted,
  nearTint,
  paintColors,
  plainPaint,
} from "./paint.js";
import { maxPair, pairNames } from "./pair.js";
import {
  besideIdStart,
  dieIdRefused,
  maxBeside,
  maxBox,
  maxBuilt,
  maxCard,
  maxColumn,
  maxCubes,
  maxDice,
  maxFaces,
  maxPlaces,
  maxRoom,
  maxRows,
  maxTower,
  maxViews,
  roomNames,
  squarePattern,
  viewIdEnd,
} from "./scene.js";
import { maxTank, maxWater } from "./tank.js";
import { leastTower, mostTower } from "./tower.js";
import { dieFaces, maxRolls, trackIdRefused, ways } from "./track.js";
import { froms } from "./views.js";
import { bareCounts, edgeNames } from "./wrap.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.8";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/solids/${at}/solids.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const sides = froms.filter((from) => from !== "top");

// A member named and nothing said of it, for a condition on the root.
const named = (description: string): Schema => ({ description });

// The scene's goal is one of those named.
const goalOf = (description: string, ...goals: readonly string[]) => ({
  description,
  properties: {
    goal: {
      description,
      anyOf: goals.map((goal) => ({
        description: `The goal ${goal}.`,
        $ref: `#/$defs/${goal}-goal`,
      })),
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
});

// A scene that lays one thing alone, and a goal of it where the scene gives one.
const alone = (
  member: string,
  description: string,
  others: readonly string[],
  ...goals: readonly string[]
): Schema => ({
  description,
  properties: {
    [member]: named(`The member ${member}.`),
    goal: {
      description: "A goal of its own.",
      anyOf: goals.map((goal) => ({
        description: `The goal ${goal}.`,
        $ref: `#/$defs/${goal}-goal`,
      })),
    },
  },
  required: [member],
  not: { description: "Another thing beside it.", anyOf: others.map(has) },
});

const words = (description: string): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: maxWords,
  pattern: "\\S",
});

// A member a scene gives, nothing said of it, for a condition that it is there.
const has = (member: string): Schema => ({
  description: `The member ${member}.`,
  properties: { [member]: named(`The member ${member}.`) },
  required: [member],
});

const dots = (description: string): Schema => ({ description, $ref: "#/$defs/dots" });

const dieId: Schema = {
  description:
    "The die's ID, which begins with no face or box, the other parts of its panel, and ends in no face's name, so that no die is another's face.",
  $ref: "#/$defs/id",
  not: { description: "Another part's start, or a face's end.", pattern: dieIdRefused.source },
};
const dieLabel = words("Its caption in the lesson's language, as a task names a die.");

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

/** The things a scene lays alone, and what no scene of one of them lays beside it. */
const aloneNames = ["dice", "tower", "block", "net", "tank", "pair", "cuboid"] as const;
const besideOf = (member: string, ...more: readonly string[]): readonly string[] => [
  ...["building", "views", "build", "room", ...more],
  ...aloneNames.filter((name) => name !== member),
];

// A length in small cubes.
const cubes = (description: string, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum,
});

// A block of the two: its three lengths and its caption.
const solid = (description: string): Schema => ({
  description,
  type: "object",
  properties: {
    size: {
      description: `How many small cubes long, from the left to the right, at most ${maxLong}; wide, from the back to the front, at most ${maxWide}; and high, at most ${maxHigh}.`,
      type: "array",
      items: cubes("Small cubes.", maxLong),
      minItems: 3,
      maxItems: 3,
    },
    label: words("Its caption in the lesson's language."),
  },
  required: ["size"],
  unevaluatedProperties: false,
});

// A place of the floor a learner builds on, by its part.
const place = (description: string): Schema => ({
  description,
  type: "string",
  pattern: placePattern.source,
});

// Heights of a building on the floor the views tell, rows from the back.
const stands = (description: string): Schema => ({
  description,
  type: "array",
  items: {
    description: "A row of towers, places from the left.",
    type: "array",
    items: {
      description: "How many cubes stand on the place.",
      type: "integer",
      minimum: 0,
      maximum: maxStands,
    },
    minItems: 1,
    maxItems: maxFloor,
  },
  minItems: 1,
  maxItems: maxFloor,
});

// The blocks of two taken apart.
const apartList = (description: string, minItems: number): Schema => ({
  description,
  type: "array",
  items: { description: "A block.", enum: [...pairNames] },
  minItems,
  maxItems: pairNames.length,
  uniqueItems: true,
});

// A move that says nothing more than its name.
const plainMove = (move: string, description: string): Schema => ({
  description,
  type: "object",
  properties: { [move]: { description: "The move.", const: true } },
  required: [move],
  maxProperties: 1,
});

// Whole numbers of painted faces of a cube.
const paintedFaces = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxPainted,
});

const squareOfTrack = (description: string, minimum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum: maxRolls + 1,
});

// A form of a cut: the corners of a block, a tunnel through it, or cubes named.
const cutForms = (more: Schema = {}, required: readonly string[] = []): readonly Schema[] => [
  {
    description: "The corners: the four at the top, or all eight.",
    type: "object",
    properties: {
      ...more,
      corners: { description: "Which corners.", enum: [...cornerNames] },
    },
    required: [...required, "corners"],
  },
  {
    description: "A tunnel through the whole block, one cube wide.",
    type: "object",
    properties: {
      ...more,
      tunnel: {
        description:
          "The side it goes in from: the front, through to the back; the right, through to the left; or the top, down to the table.",
        enum: [...tunnels],
      },
      at: {
        description:
          "Its mouth on that side: from the front, the place from the left and the level from the table; from the right, the row from the back and the level; from the top, the place and the row.",
        type: "array",
        items: { description: "Counted from 1.", type: "integer", minimum: 1, maximum: maxLong },
        minItems: 2,
        maxItems: 2,
      },
    },
    required: [...required, "tunnel", "at"],
  },
  {
    description: "Cubes named one by one.",
    type: "object",
    properties: {
      ...more,
      cubes: {
        description: "The cubes.",
        type: "array",
        items: {
          description:
            "A cube: its place from the left, its row from the back and its level from the table, each from 1.",
          type: "array",
          items: { description: "Counted from 1.", type: "integer", minimum: 1, maximum: maxLong },
          minItems: 3,
          maxItems: 3,
        },
        minItems: 1,
        maxItems: maxCutCubes,
        uniqueItems: true,
      },
    },
    required: [...required, "cubes"],
  },
];

// A box whose faces a learner lays flat.
const flatBox: Schema = {
  description: "A box whose faces lie flat.",
  properties: { cuboid: { description: "The box.", anyOf: [has("flat")] } },
  required: ["cuboid"],
};

// A goal of nothing more than its name.
const plainGoal = (goal: string, description: string, asked: string): Schema => ({
  description,
  type: "object",
  properties: { [goal]: { description: asked, const: true } },
  required: [goal],
});

// A goal that needs one of some members of the scene: no scene of that goal without them.
const needs = (goal: string, members: readonly string[], description: string): Schema => ({
  description,
  not: {
    description: `The goal ${goal} with no ${members.join(" or ")}.`,
    properties: {
      goal: {
        description: "The goal.",
        $ref: `#/$defs/${goal}-goal`,
        unevaluatedProperties: false,
      },
    },
    required: ["goal"],
    not: { description: `The member ${members.join(" or ")}.`, anyOf: members.map(has) },
  },
});

export function solidsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind solids",
    description:
      "A building of cubes on a floor of squares, its towers in one, two or three rows with an arrow at the front where the words give one, and a building beside it; the squares the statement names it stands on, and the plan, the floor seen from above, which a learner fills with the numbers of the cards to choose, or which is given with every tower's number in place of the building drawn; the views of it the scene lays — a grid a learner paints, a view asked, a dashed box with \"?\", or a view given —; the row of options, the things a tap chooses among, pictures of the building, sides, buildings and number cards; the scene's words for the arrow and the captions; the sides and the plan the panel keeps room for; the view given that the eye's view is laid beside, where the building may be looked at from a side; or, in place of a building and its views, dice standing still, flat faces beside them, and the supposition of dots on a flat face; one die that rolls along a track of squares, and the supposition of it standing otherwise on the next; a tower of dice; a block of cubes by its three sizes, with cuts a learner takes out and layers, every one or those named, a learner lifts, or with paint on its faces, which a learner saws apart, and the supposition that tints cubes by their painted faces; or a net of six squares, which a learner folds from its bottom; or a painted cube by its small cubes without paint alone, round which a learner lays the painted layer; the floor of a building a learner builds by two or three of its views; a tank of water with a stone to let down and a layer to lift out; two blocks a learner takes apart into layers, or a brick and the box it fills; or a closed box whose faces a learner lays flat two at a time, to draw the way over them; and at most one goal: which picture of the box shows the building from a side or from above, which side names where a view given is seen from, which building gives every view the scene lays, a scene that lays no building of its own, how many cubes there are, the plan filled, how many cubes make the row a wall, the dots across from a face, on the faces in sight or on those out of sight, how many cubes of a block are left or missing to the full box, which of its layers are lifted, the most cubes two views allow, the square of a net across from another, the cube a net makes, the squares of it folded, the shape of the box that folds into a cube, how many cubes of a painted block have so many painted faces, the block sawn apart, what the die shows on a square of its track, the prints it leaves added up, the square it has come to, the dots on the lying faces of a tower, an edge of a painted cube or its layer laid, the fewest cubes the views allow or a building of them, the small cubes of a tank's layer, water or stone, how far a stone lifts the water or how high the water stands in a second tank, the small cubes of one of two blocks, how many of the first fill the second, how many squares or dots a building has outside, the shortest way over a box or the square of a way over two of its faces, or a step that lets a stone down, lifts a layer out, takes a block apart, lays bricks or lays faces flat. Under $defs, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      building: {
        description:
          "The building, with an arrow at its front where the words give one; none where the goal asks which building it is.",
        type: "object",
        properties: {
          rows: { description: "Its towers.", $ref: "#/$defs/rows" },
          label: words("Its caption in the lesson's language, as a task names whose it is."),
        },
        required: ["rows"],
        unevaluatedProperties: false,
      },
      beside: {
        description: `Buildings beside the building, at most ${maxBeside}, as a task lays two: the count counts their cubes too, and a wall may be made like one; each tower of one its part <id>-<row>-<place>.`,
        type: "array",
        items: {
          description: "A building beside, by an ID of its own.",
          type: "object",
          properties: {
            id: {
              description:
                "The building's ID, which begins with no view, box or plan, the other parts of the panel.",
              $ref: "#/$defs/id",
              not: { description: "Another part's start.", pattern: besideIdStart.source },
            },
            rows: { description: "Its towers.", $ref: "#/$defs/rows" },
            label: words("Its caption in the lesson's language."),
          },
          required: ["id", "rows"],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxBeside,
      },
      ground: {
        description:
          'The squares the statement names the building stands on, each holding a cube and no cube elsewhere: "row", every building one row of towers with a cube on each place, or the squares by their towers\' parts. The count and the plan rest on it, and with it a building may hide one cube at most, under a cube in sight.',
        oneOf: [
          { description: "One row of towers.", const: "row" },
          {
            description: "The squares named.",
            type: "array",
            items: { description: "A square, by its tower's part.", $ref: "#/$defs/tower" },
            minItems: 1,
            maxItems: maxRows * maxPlaces,
            uniqueItems: true,
          },
        ],
      },
      plan: {
        description: "The plan: the floor's squares seen from above, the back row at the top.",
        oneOf: [
          {
            description:
              "The plan to fill: the ground framed, each square of it a learner writes a card's number on.",
            const: true,
          },
          {
            description:
              "The plan given in place of the building drawn in depth, as a task's picture gives a building by its plan: every square framed, each tower's number on its square, the arrow under the front row.",
            const: "given",
          },
        ],
      },
      block: {
        description: `A block of cubes by its three sizes, in place of a building, ${maxBlock} cubes at most, or painted ${maxSawn} to saw and ${maxWhole} with nothing to saw or lift: whole, or with cubes gone from the start, with cuts a learner takes out and layers a learner lifts; or the cubes that stand in it so far; or a painted cube by its small cubes without paint alone, bare, round which a learner lays the painted layer by the move wrap, its button's part wrap. Its parts are each layer, layer-<level>, each cube in sight, cube-<place>-<row>-<level>, and each cut, cut-<id>.`,
        type: "object",
        properties: {
          size: {
            description: `How many cubes long, from the left to the right, at most ${maxLong}; wide, from the back to the front, at most ${maxWide}; and high, at most ${maxHigh}.`,
            type: "array",
            items: { description: "Cubes.", type: "integer", minimum: 1, maximum: maxLong },
            minItems: 3,
            maxItems: 3,
          },
          bare: {
            description:
              "How many small cubes without paint the painted cube has inside, themselves a cube, in place of its size, which a learner finds: the panel draws them alone until the painted layer is laid round them on every side, the whole then painted on every face and two small cubes longer along each edge, to saw only then, and none to saw round 27.",
            enum: Object.keys(bareCounts).map(Number),
          },
          label: words("Its caption in the lesson's language."),
          out: {
            description:
              "Cubes gone from the whole block at the start, each form with a cube the whole block shows.",
            type: "array",
            items: {
              description: "What is gone.",
              oneOf: cutForms(),
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxCuts,
          },
          cuts: {
            description:
              "The cuts a learner takes out by the move take, and puts back by it again: each with a cube in sight at the start, and no cube in sight of another; a cube out of sight may be of two, as where two tunnels cross.",
            type: "array",
            items: {
              description: "A cut, by an ID of its own.",
              oneOf: cutForms(
                {
                  id: id("The cut's ID; its part is cut-<id>."),
                  label: words("What it is in the lesson's language, as a reader says it."),
                },
                ["id"],
              ),
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxCuts,
          },
          lift: {
            description:
              "A learner lifts a layer, with those over it, off the one below by the move lift, and lays it back by it again; the panel keeps room for the layers that lift alone.",
            oneOf: [
              { description: "Every layer above the first.", const: true },
              { description: "The layers named.", $ref: "#/$defs/levels" },
            ],
          },
          holds: {
            description:
              "The cubes that stand in the block so far, in place of a whole one: rows from the back, as many as the block is wide, each place from the left how many cubes stand on it.",
            type: "array",
            items: {
              description: "A row of towers.",
              type: "array",
              items: {
                description: "How many cubes stand on the place.",
                type: "integer",
                minimum: 0,
                maximum: maxHigh,
              },
              minItems: 1,
              maxItems: maxLong,
            },
            minItems: 1,
            maxItems: maxWide,
          },
          paint: {
            description: `The faces of the whole block with paint, each once and in this order, a block ${leastPainted} cubes at least along each side; with a face out of sight — the bottom, the back, the left — left out, the block's label tells it. A cube has a painted face for each of them it lies on.`,
            type: "array",
            items: { description: "A face of the block.", enum: [...blockFaces] },
            minItems: 1,
            maxItems: blockFaces.length,
            uniqueItems: true,
          },
          color: {
            description: `The colour of the paint, ${plainPaint} where the scene names none; no ${nearTint.join(" or ")} beside suppose, whose tint is amber.`,
            enum: [...paintColors],
          },
          saw: {
            description:
              "A learner saws the painted block apart by the move saw, every layer laid beside the others as seen from above with the paint of each cube, and puts it together by it again; its button's part is saw.",
            const: true,
          },
          glass: {
            description: "The whole block drawn as a glass box round the cubes that stand in it.",
            const: true,
          },
        },
        oneOf: [
          {
            description: "A block by its size.",
            properties: { size: named("Its size.") },
            required: ["size"],
            dependentRequired: { glass: ["holds"], saw: ["paint"], color: ["paint"] },
          },
          {
            description: "A painted cube by its cubes without paint, its paint on every face.",
            properties: { bare: named("The cubes without paint.") },
            required: ["bare"],
            not: {
              description:
                "A member of a block whose size is given, or a saw where the whole is too large.",
              anyOf: [
                ...["out", "cuts", "lift", "holds", "paint", "glass"].map(has),
                {
                  description: "The largest cube, sawn.",
                  properties: {
                    bare: {
                      description: "The cubes without paint.",
                      minimum: Math.max(...Object.keys(bareCounts).map(Number)),
                    },
                    saw: named("The block sawn."),
                  },
                  required: ["bare", "saw"],
                },
              ],
            },
          },
        ],
        not: {
          description:
            "The cubes that stand beside what is gone or a cut, a layer to lift in a glass box or off a block to saw, or paint on a block not whole.",
          anyOf: [
            {
              description: "A block to saw, and layers to lift.",
              properties: { saw: named("The block sawn."), lift: named("The layers to lift.") },
              required: ["saw", "lift"],
            },
            ...["out", "cuts", "holds"].map((member) => ({
              description: `Paint, and the member ${member}.`,
              properties: { paint: named("The paint."), [member]: named(`The member ${member}.`) },
              required: ["paint", member],
            })),
            {
              description: "Cubes given, and cubes gone.",
              properties: { holds: named("The cubes that stand."), out: named("What is gone.") },
              required: ["holds", "out"],
            },
            {
              description: "Cubes given, and cuts.",
              properties: { holds: named("The cubes that stand."), cuts: named("The cuts.") },
              required: ["holds", "cuts"],
            },
            {
              description: "A glass box, and layers to lift.",
              properties: { glass: named("The glass box."), lift: named("The layers to lift.") },
              required: ["glass", "lift"],
            },
          ],
        },
        unevaluatedProperties: false,
      },
      build: {
        description: `A learner builds the building the views tell, in place of one laid: the floor is as long and as wide as the views, at most ${maxFloor} places by ${maxFloor} rows, no tower higher than the tallest column of a view or than ${maxStands} cubes; the move put puts a cube on a place and remove takes one off, and each view shows what stands over what it tells. Two or three views, one from the front or the back and one from the left or the right. Its parts are the building, stands, each place of the floor seen from above, place-<place>-<row>, the row from the back, and the button that has a tap take a cube off, take-off.`,
        const: true,
      },
      tank: {
        description: `A tank of water, in place of a building, counted in small cubes a unit of length along each edge, ${maxWater} at most under its water's highest line. Its parts are tank, the stone where it has one, stone, the layer lifted out, water-layer, and the buttons sink and lift-out.`,
        type: "object",
        properties: {
          size: {
            description:
              "Its inside: how long and how wide its bottom is, and how high it is, higher than its water.",
            type: "array",
            items: cubes("Units of length.", maxTank),
            minItems: 3,
            maxItems: 3,
          },
          water: cubes("How high the water stands with no stone in it.", maxTank),
          after: cubes(
            "How high the water stands with the stone in it, higher than without: a learner lets the stone down by the move sink, and takes it out by it again. No stone where left out.",
            maxTank,
          ),
          label: words("Its caption in the lesson's language."),
        },
        required: ["size", "water"],
        unevaluatedProperties: false,
      },
      pair: {
        description: `Two blocks of small cubes beside each other, in place of a building, ${maxPair} small cubes at most in the two: a learner takes each apart into its layers by the move apart, and puts it together by it again; or, with brick, a brick and the box it fills. Its parts are block-first and block-second, and with brick the buttons lay and lay-off.`,
        type: "object",
        properties: {
          first: solid("The block at the left, or the brick."),
          second: solid("The block at the right, or the box."),
          brick: {
            description:
              "The first is a brick that a learner lays in the second, a layer at a time, by the move lay: it fills the second as it stands, never turned, each side of the second a side of the brick so many times.",
            const: true,
          },
        },
        required: ["first", "second"],
        unevaluatedProperties: false,
      },
      cuboid: cuboidMember,
      tower: {
        description: `A tower of dice, one on another, in place of a building, ${leastTower} to ${mostTower} of them: each shows its front and its right, and the highest its top. Its parts are tower, each die from the table up tower-<place>, and each face in sight tower-<place>-<face>.`,
        type: "object",
        properties: {
          label: words("Its caption in the lesson's language."),
          dice: {
            description: "The dice from the table up.",
            type: "array",
            items: {
              description: "The faces in sight of a die, not alike and not across.",
              type: "object",
              properties: {
                front: dots("The dots on its front."),
                right: dots("The dots on its right."),
              },
              required: ["front", "right"],
              unevaluatedProperties: false,
            },
            minItems: leastTower,
            maxItems: mostTower,
          },
          top: dots("The dots on the top of the highest die."),
        },
        required: ["dice", "top"],
        unevaluatedProperties: false,
      },
      track: {
        description: `The track the scene's one die in view rolls along over its edges by the move roll, a square at a time, ${maxRolls} rolls at most: its squares have their numbers from 1, where the die stands at the start. Its parts are track, each square track-<number>, and the buttons roll and roll-back.`,
        type: "object",
        properties: {
          ways: {
            description:
              "The way of each roll as the reader sees it, the front toward the reader; no square twice, and none two rows back and one place to the left of the first, which the die hides.",
            type: "array",
            items: { description: "A way.", enum: [...ways] },
            minItems: 1,
            maxItems: maxRolls,
          },
          prints: {
            description:
              "Each square the die has left shows the dots of the face that lay on it. The last square then has none the die left right behind it, nor behind that, nor one place to the left of either, whose print it would hide.",
            const: true,
          },
          log: {
            description:
              "The die is drawn once more for each square it has come to, in a row under the track.",
            const: true,
          },
        },
        required: ["ways"],
        unevaluatedProperties: false,
      },
      net: {
        description:
          "A shape of six squares of paper joined edge to edge, no four round a corner, in place of a building; with its bottom, a learner folds the others up from it by the move fold, the cube drawn beside the sheet. Its parts are net, each square net-<id>, and, where it is folded, the cube, folded.",
        type: "object",
        properties: {
          rows: { description: "Its squares on the page.", $ref: "#/$defs/shape" },
          faces: {
            description:
              "What each square shows, in reading order: six pictures, six colours or six plain faces, no two alike.",
            type: "array",
            items: {
              description: "A face, by an ID of its own.",
              type: "object",
              properties: {
                id: id("The face's ID."),
                picture: {
                  description: "A picture of the vocabulary of things.",
                  enum: [...pictures],
                },
                color: { description: "A colour.", $ref: "#/$defs/color" },
              },
              required: ["id"],
              not: {
                description: "A picture and a colour.",
                properties: { picture: named("A picture."), color: named("A colour.") },
                required: ["picture", "color"],
              },
              unevaluatedProperties: false,
            },
            minItems: squaresInNet,
            maxItems: squaresInNet,
          },
          bottom: id("The face on the table, from which a learner folds the others."),
        },
        required: ["rows", "faces"],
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
              `A view given from above, the building's; ${maxRows} rows at most but where a learner builds.`,
              {
                top: {
                  description: "Its squares.",
                  type: "array",
                  items: { description: "A row of squares.", $ref: "#/$defs/top-row" },
                  minItems: 1,
                  maxItems: maxFloor,
                },
              },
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
          "Options: the things a tap chooses among, in the order the box shows them and a task lays its options, no two alike; each its part box-<id>.",
        type: "array",
        items: {
          description:
            "A picture of a building, a side, a building, a shape of six squares or a cube, by an ID of its own, or a card of a number or a square of the net the scene lays, which need none.",
          oneOf: [
            {
              description: "A view from a side.",
              type: "object",
              properties: {
                id: id("The picture's ID."),
                shows: { description: "Its columns.", $ref: "#/$defs/box-shows" },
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
            {
              description:
                "A card of a number, with no ID of its own: its ID is its number in figures, its part box-<number>.",
              type: "object",
              properties: {
                number: {
                  description: "The number.",
                  type: "integer",
                  minimum: 0,
                  maximum: maxCard,
                },
              },
              required: ["number"],
            },
            {
              description:
                "A square of the net the scene lays, with no ID of its own: its ID is its face's, its part box-<face>.",
              type: "object",
              properties: { face: id("The face, by its ID.") },
              required: ["face"],
            },
            {
              description: "A shape of six squares, which folds into a cube or does not.",
              type: "object",
              properties: {
                id: id("The shape's ID."),
                net: { description: "Its squares on the page.", $ref: "#/$defs/shape" },
              },
              required: ["id", "net"],
            },
            {
              description: "A cube by the three faces in sight, each of a colour of the net.",
              type: "object",
              properties: {
                id: id("The cube's ID."),
                cube: {
                  description: "Its colours, no two alike.",
                  type: "object",
                  properties: {
                    top: { description: "On its top.", $ref: "#/$defs/color" },
                    front: { description: "On its front.", $ref: "#/$defs/color" },
                    right: { description: "On its right.", $ref: "#/$defs/color" },
                  },
                  required: ["top", "front", "right"],
                  unevaluatedProperties: false,
                },
              },
              required: ["id", "cube"],
            },
          ],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxBox,
      },
      words: {
        description:
          "The scene's words in the lesson's language, since the widget knows no language: the arrow's, where the building has an arrow at its front, and the caption of each side or above that a view with no label of its own is seen from.",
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
        unevaluatedProperties: false,
      },
      room: {
        description:
          "The sides and above whose grids the panel keeps room for, and the plan, so that a view or a plan another scene lays there moves no part, each once.",
        type: "array",
        items: { description: "A side, above, or the plan.", enum: [...roomNames] },
        minItems: 1,
        maxItems: maxRoom,
        uniqueItems: true,
      },
      look: {
        description:
          "The view given from a side that the eye's view is laid beside, its first column that differs ringed, once the move look puts the eye at a side; with it the building may be looked at.",
        $ref: "#/$defs/id",
      },
      dice: {
        description: `Dice standing still, in place of a building, at most ${maxDice}: each a standard die, its faces across adding up to 7, in view with its top, front and right in sight, or seen from above alone; its part is its ID, each face in sight <id>-top, <id>-front, <id>-right.`,
        type: "array",
        items: {
          description: "A die, by an ID of its own.",
          oneOf: [
            {
              description: "In view: its three faces in sight, no two alike and no two across.",
              type: "object",
              properties: {
                id: dieId,
                top: dots("The dots on its top."),
                front: dots("The dots on its front."),
                right: dots("The dots on its right."),
                label: dieLabel,
              },
              required: ["id", "top", "front", "right"],
            },
            {
              description: "Seen from above alone.",
              type: "object",
              properties: {
                id: dieId,
                face: dots("The dots on its top, the one face in sight."),
                label: dieLabel,
              },
              required: ["id", "face"],
            },
          ],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxDice,
      },
      faces: {
        description: `Flat faces beside the dice, at most ${maxFaces}: each a face out of sight of a die in view, once, "?" or its dots; its part face-<id>.`,
        type: "array",
        items: {
          description: "A flat face, by an ID of its own.",
          type: "object",
          properties: {
            id: id("The face's ID."),
            of: id("The die's ID."),
            face: { description: "Which face of the die.", enum: [...outOfSight] },
            label: words("Its caption in the lesson's language."),
            dots: {
              description: 'Its dots are laid; "?" stands on it where left out.',
              const: true,
            },
          },
          required: ["id", "of", "face", "label"],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxFaces,
      },
      suppose: {
        description:
          'The move suppose lays dots on a flat face of "?", a tint on the cubes of a painted block with so many painted faces or along its edges, the die standing otherwise on the next square of its track, another building in place of the one a learner builds, so many of the first of two blocks in the second, or a way over a box whose faces a learner lays flat, as a fork\'s options play it, and the next move clears it.',
        const: true,
      },
      goal: {
        description:
          "Which thing of the row of options answers — the picture of a side, the side a view is seen from, or the building of the views —, how many cubes there are or make the row a wall, the plan filled, the layers of a block lifted, the squares of a net folded, how many dots a die has across from a face or on the faces in sight or out of sight, how many cubes of a block are left or missing, the most cubes two views allow, or the square of a net across from another, the cube it makes or the shape that is one, how many cubes of a painted block have so many painted faces, the block sawn apart, what a die shows on a square of its track or leaves on them all, the square it has come to, the dots on the lying faces of a tower, an edge of a painted cube told by its cubes without paint, the fewest cubes two or three views allow, the small cubes of a tank's layer, water or stone or of one of two blocks, how far a stone lifts the water, how high the water stands in a second tank, how many of the first fill the second, how many squares or dots a building has outside, or the shortest way over a box or the square of a way over two of its faces. A thing or a number is read off the scene with no search, and a state meets the goal where that thing, or the card of that number, is chosen, or, for a picture, where a grid of that side is painted as the view shows, for a wall where the cubes added make it, and for the most and the fewest cubes where a building of so many that gives every view is built; the key of the plan, of layers lifted, of squares folded, of a block sawn apart, of a square come to and of every other goal of a step is the fewest moves to them.",
        oneOf: [
          { description: "The picture of a side.", $ref: "#/$defs/view-goal" },
          { description: "The side of a view.", $ref: "#/$defs/side-goal" },
          { description: "The building of the views.", $ref: "#/$defs/building-goal" },
          { description: "How many cubes.", $ref: "#/$defs/count-goal" },
          { description: "The plan filled.", $ref: "#/$defs/plan-goal" },
          { description: "How many cubes make a wall.", $ref: "#/$defs/complete-goal" },
          { description: "What is across from a face.", $ref: "#/$defs/opposite-goal" },
          { description: "The dots in sight.", $ref: "#/$defs/seen-goal" },
          { description: "The dots out of sight.", $ref: "#/$defs/hidden-goal" },
          { description: "The cubes left.", $ref: "#/$defs/left-goal" },
          { description: "The cubes missing.", $ref: "#/$defs/missing-goal" },
          { description: "The layers lifted.", $ref: "#/$defs/lifted-goal" },
          { description: "The most cubes two views allow.", $ref: "#/$defs/most-goal" },
          { description: "The shape that folds.", $ref: "#/$defs/net-goal" },
          { description: "The cube a net makes.", $ref: "#/$defs/cube-goal" },
          { description: "The squares folded.", $ref: "#/$defs/folded-goal" },
          { description: "The cubes with so many painted faces.", $ref: "#/$defs/painted-goal" },
          { description: "The block sawn apart.", $ref: "#/$defs/sawn-goal" },
          { description: "A face of the die on a square.", $ref: "#/$defs/lands-goal" },
          { description: "The prints of the die added up.", $ref: "#/$defs/prints-goal" },
          { description: "The square the die has come to.", $ref: "#/$defs/square-goal" },
          { description: "The lying faces of a tower.", $ref: "#/$defs/lying-goal" },
          { description: "An edge told by the bare cubes.", $ref: "#/$defs/edge-goal" },
          { description: "The painted layer laid round.", $ref: "#/$defs/wrapped-goal" },
          { description: "The fewest cubes the views allow.", $ref: "#/$defs/fewest-goal" },
          { description: "A building of the views.", $ref: "#/$defs/built-goal" },
          { description: "A layer of a tank's water.", $ref: "#/$defs/layer-goal" },
          { description: "The water of a tank.", $ref: "#/$defs/water-goal" },
          { description: "The stone.", $ref: "#/$defs/stone-goal" },
          { description: "How far the water rises.", $ref: "#/$defs/rises-goal" },
          { description: "The water in a second tank.", $ref: "#/$defs/depth-goal" },
          { description: "The stone let down.", $ref: "#/$defs/sunk-goal" },
          { description: "The layer lifted out.", $ref: "#/$defs/out-goal" },
          { description: "The cubes of one of two blocks.", $ref: "#/$defs/cubes-goal" },
          { description: "How many of the first fill the second.", $ref: "#/$defs/fits-goal" },
          { description: "The blocks taken apart.", $ref: "#/$defs/apart-goal" },
          { description: "The layers of bricks laid.", $ref: "#/$defs/laid-goal" },
          { description: "The shortest way over a box.", $ref: "#/$defs/shortest-goal" },
          { description: "The square of a way.", $ref: "#/$defs/over-goal" },
          { description: "A shortest way drawn.", $ref: "#/$defs/best-goal" },
          { description: "The faces laid flat.", $ref: "#/$defs/opened-goal" },
          { description: "The squares outside.", $ref: "#/$defs/surface-goal" },
          { description: "The dots outside.", $ref: "#/$defs/outside-goal" },
        ],
        unevaluatedProperties: false,
      },
    },
    dependentRequired: {
      goal: ["box"],
      look: ["building"],
      beside: ["building"],
      ground: ["building"],
      faces: ["dice"],
      track: ["dice"],
    },
    allOf: [
      {
        description:
          "A supposition lays dots on a flat face, a tint on a painted block, a die on a track, a building, copies of a block or a way over a box.",
        not: {
          description: "A supposition with none of them.",
          ...has("suppose"),
          not: {
            description:
              "A flat face, a track, a floor to build on, two blocks, a painted block or a box to lay flat.",
            anyOf: [
              has("faces"),
              has("track"),
              has("build"),
              has("pair"),
              {
                description: "A painted block.",
                properties: {
                  block: {
                    description: "The block.",
                    anyOf: [has("paint"), has("bare")],
                  },
                },
                required: ["block"],
              },
              flatBox,
            ],
          },
        },
      },
      {
        description: "One die rolls along the track, in view, no part of the track in its ID.",
        not: {
          description: "A track with another die, or one seen from above alone.",
          ...has("track"),
          not: {
            description: "One die in view.",
            properties: {
              dice: {
                description: "The dice.",
                maxItems: 1,
                items: {
                  description: "The die.",
                  allOf: [
                    has("top"),
                    {
                      description: "Its ID.",
                      properties: {
                        id: {
                          description: "No part of the track.",
                          not: { description: "A part's start.", pattern: trackIdRefused.source },
                        },
                      },
                    },
                  ],
                },
              },
            },
            required: ["dice"],
          },
        },
      },
      {
        description: "A track asks what its die does, and no dots of a die that stands still.",
        not: {
          description: "A track with such a goal.",
          ...has("track"),
          anyOf: ["opposite", "seen", "hidden"].map((goal) => goalOf(`The goal ${goal}.`, goal)),
        },
      },
      {
        description: "The plan to fill frames the ground the statement names.",
        not: {
          description: "The plan to fill with no ground.",
          properties: { plan: { description: "The plan to fill.", const: true } },
          required: ["plan"],
          not: has("ground"),
        },
      },
      {
        description: "The plan given stands for the building: no building beside, ground or look.",
        not: {
          description: "The plan given beside a building beside, the ground or a look.",
          properties: { plan: { description: "The plan given.", const: "given" } },
          required: ["plan"],
          anyOf: [has("beside"), has("ground"), has("look")],
        },
      },
      {
        description:
          "The plan given lays the plan, and asks a view or a side: no room for the plan, no goal of the count, the plan or a wall.",
        not: {
          description:
            "The plan given beside room for the plan, or a goal of the count, the plan or a wall.",
          properties: { plan: { description: "The plan given.", const: "given" } },
          required: ["plan"],
          anyOf: [
            {
              description: "Room for the plan.",
              properties: {
                room: {
                  description: "The room kept.",
                  contains: { description: "The plan.", const: "plan" },
                },
              },
              required: ["room"],
            },
            ...["count", "plan", "complete"].map((goal) => ({
              description: `The goal ${goal}.`,
              properties: {
                goal: {
                  description: "The goal.",
                  $ref: `#/$defs/${goal}-goal`,
                  unevaluatedProperties: false,
                },
              },
              required: ["goal"],
            })),
          ],
        },
      },
      needs(
        "count",
        ["ground", "block"],
        "The count rests on the ground the statement names, or on a block.",
      ),
      needs("plan", ["plan"], "The goal of the plan asks the plan laid."),
      needs("opposite", ["dice", "net"], "What is across from a face is a die's or a net's."),
      needs("seen", ["dice"], "The dots in sight are the dice's."),
      needs("hidden", ["dice"], "The dots out of sight are the dice's."),
      needs("left", ["block"], "The cubes left are a block's."),
      needs("missing", ["block"], "The cubes missing are a block's."),
      needs("lifted", ["block"], "The layers lifted are a block's."),
      needs("cube", ["net"], "The cube asked is made of the net."),
      needs("folded", ["net"], "The squares folded are a net's."),
      needs("lands", ["track"], "What a die shows on a square is asked of a track."),
      needs("prints", ["track"], "The prints are left on a track."),
      needs("square", ["track"], "The square the die has come to is a track's."),
      needs("fewest", ["build"], "The fewest cubes are a building's that a learner builds."),
      needs("built", ["build"], "A building of the views is one that a learner builds."),
      ...["shortest", "over"].map((goal) =>
        needs(goal, ["cuboid"], "A way over faces is over those of a box."),
      ),
      ...["surface", "outside"].flatMap((goal) => [
        needs(goal, ["ground", "plan"], "What is outside rests on the floor the scene tells."),
        {
          description: "What is outside is asked of one building.",
          not: {
            description: "Such a goal and a building beside.",
            allOf: [goalOf(`The goal ${goal}.`, goal), has("beside")],
          },
        },
      ]),
      ...["best", "opened"].map((goal) => ({
        description: "A way is drawn over faces laid flat.",
        not: {
          ...goalOf("Such a goal of a box whose faces do not lie flat.", goal),
          not: flatBox,
        },
      })),
      {
        description: "The dots out of sight ask every die in view.",
        not: {
          description: "The goal of the dots out of sight beside a die seen from above alone.",
          properties: {
            goal: {
              description: "The goal.",
              $ref: "#/$defs/hidden-goal",
              unevaluatedProperties: false,
            },
            dice: {
              description: "The dice.",
              contains: { description: "A die seen from above alone.", not: has("top") },
            },
          },
          required: ["goal", "dice"],
        },
      },
    ],
    oneOf: [
      {
        description:
          "A building, and no goal of a building its views stand for or of a shape, and nothing laid alone.",
        properties: { building: named("The building.") },
        required: ["building"],
        not: {
          description: "Such a goal, a floor to build on, or a thing laid alone.",
          anyOf: [
            goalOf("A goal of no building laid.", "building", "most", "net"),
            has("build"),
            ...aloneNames.map(has),
          ],
        },
      },
      alone(
        "dice",
        "Dice in place of a building: no building, views or room, and a goal of dice where the scene gives one.",
        besideOf("dice"),
        ...["opposite", "seen", "hidden", "lands", "prints", "square"],
      ),
      alone(
        "tower",
        "A tower of dice in place of a building, alone, and its goal where the scene gives one.",
        besideOf("tower", "plan", "suppose"),
        "lying",
      ),
      alone(
        "block",
        "A block of cubes in place of a building, alone, and a goal of it where the scene gives one.",
        besideOf("block", "plan"),
        ...["left", "count", "missing", "lifted", "painted", "sawn", "edge", "wrapped"],
      ),
      alone(
        "net",
        "A net in place of a building, alone, and a goal of it where the scene gives one.",
        besideOf("net", "plan", "suppose"),
        ...["opposite", "cube", "folded"],
      ),
      alone(
        "tank",
        "A tank of water in place of a building, alone, and a goal of it where the scene gives one.",
        besideOf("tank", "plan", "suppose"),
        ...["layer", "water", "stone", "rises", "depth", "sunk", "out"],
      ),
      alone(
        "pair",
        "Two blocks in place of a building, alone, and a goal of them where the scene gives one.",
        besideOf("pair", "plan"),
        ...["cubes", "fits", "apart", "laid"],
      ),
      alone(
        "cuboid",
        "A closed box in place of a building, alone, and a goal of it where the scene gives one.",
        besideOf("cuboid", "plan"),
        ...["shortest", "over", "best", "opened"],
      ),
      {
        ...goalOf("Shapes of six squares among the options alone, one of them a net.", "net"),
        not: {
          description: "Another thing laid.",
          anyOf: ["building", "views", "build", "room", "plan", ...aloneNames].map(has),
        },
      },
      {
        description:
          "The goal of a building or of the most cubes, no building, and views each given from a side named or from above, which the building of the box gives, or a building of the most cubes.",
        properties: {
          ...goalOf("A goal the views stand for.", "building", "most").properties,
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
        not: {
          description: "A building, a floor to build on, or a thing laid alone.",
          anyOf: ["building", "build", ...aloneNames].map(has),
        },
      },
      {
        description:
          "A floor a learner builds on, no building laid, and the two or three views given that tell one, each from a side named or from above.",
        properties: {
          build: named("The floor."),
          views: {
            description: "The views told.",
            minItems: 2,
            maxItems: 3,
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
          goal: {
            description: "A goal of what is built.",
            anyOf: ["most", "fewest", "built"].map((goal) => ({
              description: `The goal ${goal}.`,
              $ref: `#/$defs/${goal}-goal`,
            })),
          },
        },
        required: ["build", "views"],
        not: {
          description: "A building or a thing laid alone.",
          anyOf: ["building", "beside", "ground", "plan", "look", ...aloneNames].map(has),
        },
      },
    ],
    unevaluatedProperties: false,
    $defs: {
      id: {
        description: `An ID of a view or of a picture among the options: kebab-case, at most ${maxIdLength} characters.`,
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
        description: `A building's towers: rows from the back, ${maxRows} at most, the front row last, each of as many places from the left, each place how many cubes stand on its square; 1 to ${maxCubes} cubes in all.`,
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
      "count-goal": {
        description:
          "How many cubes the building and the buildings beside it have, or stand in the block, the hidden ones too: met where the card of that number is chosen.",
        type: "object",
        properties: { count: { description: "The count asked.", const: true } },
        required: ["count"],
      },
      "plan-goal": {
        description:
          "The plan filled: met where each square of the ground holds its tower's height, the key the fewest moves to it. No card is chosen on its scene.",
        type: "object",
        properties: { plan: { description: "The plan asked.", const: true } },
        required: ["plan"],
      },
      "complete-goal": {
        description:
          "How many cubes make the building's one row of towers a wall, at least as long as the row and as high as its tallest tower: met where the card of that number is chosen, or where the cubes added make the wall.",
        type: "object",
        properties: {
          complete: {
            description: "The wall: its length and height, or the wall of a building beside.",
            oneOf: [
              {
                description: "A wall of a length and a height.",
                type: "object",
                properties: {
                  length: {
                    description: "How many towers long, a place past the row a tower of its own.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxPlaces,
                  },
                  height: {
                    description: "How many cubes high.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxWall,
                  },
                },
                required: ["length", "height"],
              },
              {
                description: "The wall of a building beside, one row of towers as high each.",
                type: "object",
                properties: { to: id("The building beside, by its ID.") },
                required: ["to"],
              },
            ],
            unevaluatedProperties: false,
          },
        },
        required: ["complete"],
      },
      "opposite-goal": {
        description:
          'How many dots are on a flat face of "?", across from a face of its die in sight, the two adding up to 7, or which square of the net is across from one once it is folded: met where the card of that number, or that square, is chosen.',
        type: "object",
        properties: { opposite: id("The flat face's ID, or the net's face's.") },
        required: ["opposite"],
      },
      "left-goal": plainGoal(
        "left",
        "How many cubes of the block are left once every cut is taken out, a cube two cuts share gone once: met where the card of that number is chosen.",
        "The cubes left asked.",
      ),
      "missing-goal": plainGoal(
        "missing",
        "How many cubes more fill the glass box: met where the card of that number is chosen.",
        "The cubes missing asked.",
      ),
      "lifted-goal": {
        description:
          "These layers of the block lifted off the ones below and no other, as a step of a lesson asks before the count: met whatever is taken or chosen, the key the fewest moves to it.",
        type: "object",
        properties: { lifted: { description: "The layers asked.", $ref: "#/$defs/levels" } },
        required: ["lifted"],
      },
      "edge-goal": {
        description:
          "How many small cubes are along an edge: of the cube the bare ones make, or of the whole painted cube round them: met where the card of that number is chosen.",
        type: "object",
        properties: { edge: { description: "Which cube's edge.", enum: [...edgeNames] } },
        required: ["edge"],
      },
      "wrapped-goal": plainGoal(
        "wrapped",
        "The painted layer laid round the cubes without paint, as a step of a lesson asks before the count: met whatever is chosen, the key the fewest moves to it.",
        "The layer laid asked.",
      ),
      "fewest-goal": plainGoal(
        "fewest",
        "The fewest cubes a building of every view told may have: met where the card of that number is chosen, or where a building of so many that gives them all is built.",
        "The fewest cubes asked.",
      ),
      "built-goal": plainGoal(
        "built",
        "A building that gives every view told, however many cubes it has, as a step of a lesson asks: met whatever is chosen, the key the fewest moves to one.",
        "The building asked.",
      ),
      "layer-goal": plainGoal(
        "layer",
        "How many small cubes one layer of a tank's water has, a unit of length high: met where the card of that number is chosen.",
        "The layer asked.",
      ),
      "water-goal": plainGoal(
        "water",
        "How many small cubes a tank's water has with no stone in it: met where the card of that number is chosen.",
        "The water asked.",
      ),
      "stone-goal": plainGoal(
        "stone",
        "How many small cubes the stone is worth, the layers the water rises by: met where the card of that number is chosen.",
        "The stone asked.",
      ),
      "rises-goal": plainGoal(
        "rises",
        "How far the stone lifts the water, in units of length: met where the card of that number is chosen.",
        "The rise asked.",
      ),
      "depth-goal": {
        description:
          "How high the tank's water, with no stone in it, stands once all of it is poured into a second tank, which the panel does not draw: a whole number of units of length, met where the card of that number is chosen.",
        type: "object",
        properties: {
          depth: {
            description: "The second tank.",
            type: "object",
            properties: {
              into: {
                description: "How long and how wide its bottom is.",
                type: "array",
                items: cubes("Units of length.", maxTank),
                minItems: 2,
                maxItems: 2,
              },
              water: cubes("How high water stands in it before. None where left out.", maxTank),
            },
            required: ["into"],
            unevaluatedProperties: false,
          },
        },
        required: ["depth"],
      },
      "sunk-goal": plainGoal(
        "sunk",
        "The stone let down, as a step of a lesson asks before the question: met whatever is chosen, the key the fewest moves to it.",
        "The stone let down asked.",
      ),
      "out-goal": plainGoal(
        "out",
        "A layer of the water lifted out beside the tank, as a step of a lesson asks before the question: met whatever is chosen, the key the fewest moves to it.",
        "The layer lifted out asked.",
      ),
      "cubes-goal": {
        description:
          "How many small cubes one of the two blocks holds: met where the card of that number is chosen.",
        type: "object",
        properties: { cubes: { description: "Which block.", enum: [...pairNames] } },
        required: ["cubes"],
      },
      "fits-goal": plainGoal(
        "fits",
        "How many of the first block fill the second, never turned: met where the card of that number is chosen.",
        "The count of them asked.",
      ),
      "apart-goal": {
        description:
          "These of the two blocks taken apart into their layers and no other, as a step of a lesson asks before the count: met whatever is chosen, the key the fewest moves to it.",
        type: "object",
        properties: { apart: apartList("The blocks asked.", 1) },
        required: ["apart"],
      },
      "laid-goal": {
        description:
          "So many layers of bricks laid in the box, as a step of a lesson asks before the count: met whatever is chosen, the key the fewest moves to it.",
        type: "object",
        properties: { laid: cubes("How many layers.", maxHigh) },
        required: ["laid"],
      },
      ...cuboidGoalSchemas,
      "most-goal": plainGoal(
        "most",
        "The most cubes a building of two views may have, one from the front or the back and one from the left or the right, or of every view told where a learner builds: met where the card of that number is chosen, or a building of so many is built.",
        "The most cubes asked.",
      ),
      "net-goal": plainGoal(
        "net",
        "Which shape of the box folds into a cube: met where it is chosen.",
        "The shape asked.",
      ),
      "cube-goal": plainGoal(
        "cube",
        "Which cube of the box the net makes with its colours outside, turned any way, its mirror image another cube: met where it is chosen.",
        "The cube asked.",
      ),
      "folded-goal": {
        description:
          "These squares of the net folded up from its bottom and no other, as a step of a lesson asks before the question: met whatever is chosen, the key the fewest moves to it.",
        type: "object",
        properties: {
          folded: {
            description:
              "The squares asked, by their faces' IDs, in reading order, each folded from one that stands.",
            type: "array",
            items: id("A square."),
            minItems: 1,
            maxItems: squaresInNet - 1,
            uniqueItems: true,
          },
        },
        required: ["folded"],
      },
      "painted-goal": {
        description:
          "How many cubes of the painted block have exactly so many painted faces, none of them too: met where the card of that number is chosen.",
        type: "object",
        properties: { painted: paintedFaces("How many painted faces.") },
        required: ["painted"],
      },
      "sawn-goal": plainGoal(
        "sawn",
        "The painted block sawn apart, as a step of a lesson asks before the count: met whatever is chosen, the key the fewest moves to it.",
        "The block sawn asked.",
      ),
      "lands-goal": {
        description:
          "How many dots a face of the die shows on a square of the track, once it has rolled there: met where the card of that number is chosen, wherever the die stands.",
        type: "object",
        properties: {
          lands: {
            description: "The face and the square.",
            type: "object",
            properties: {
              face: {
                description: "The face, as the die stands on the square.",
                enum: [...dieFaces],
              },
              square: squareOfTrack("The square, by its number.", 2),
            },
            required: ["face", "square"],
            unevaluatedProperties: false,
          },
        },
        required: ["lands"],
      },
      "prints-goal": plainGoal(
        "prints",
        "The dots of the lowest face of the die on every square of the track added up, the first and the last too: met where the card of that number is chosen.",
        "The prints asked.",
      ),
      "square-goal": {
        description:
          "The die come to this square of the track, as a step of a lesson asks before the question: met whatever is chosen, the key the fewest moves to it.",
        type: "object",
        properties: { square: squareOfTrack("The square, by its number.", 2) },
        required: ["square"],
      },
      "lying-goal": plainGoal(
        "lying",
        "How many dots the lying faces of the tower's dice have in all, the top and the bottom of each but the top of the highest: met where the card of that number is chosen.",
        "The lying faces asked.",
      ),
      "seen-goal": {
        description:
          "How many dots the faces of the dice in sight have in all: met where the card of that number is chosen.",
        type: "object",
        properties: { seen: { description: "The dots in sight asked.", const: true } },
        required: ["seen"],
      },
      "hidden-goal": {
        description:
          "How many dots the faces of the dice out of sight have in all, each die in view: met where the card of that number is chosen.",
        type: "object",
        properties: { hidden: { description: "The dots out of sight asked.", const: true } },
        required: ["hidden"],
      },
      shape: {
        description: `A shape of ${squaresInNet} squares on the page, rows from the top, "#" a square and "." none, joined edge to edge with nothing empty round it.`,
        type: "array",
        items: {
          description: "A row of the page.",
          type: "string",
          pattern: `^[.#]{1,${maxNetSide}}$`,
        },
        minItems: 1,
        maxItems: maxNetSide,
      },
      color: { description: "A colour of a face.", enum: [...colors] },
      dots: {
        description: "The dots on a face of a die.",
        type: "integer",
        minimum: 1,
        maximum: maxDots,
      },
      tower: {
        description: `A tower's part, a square of a building's floor: back, middle or front — the front alone on a building of one row, the middle between the back and the front on a building of three —, and its place from the left, 1 to ${maxPlaces}.`,
        type: "string",
        pattern: squarePattern.source,
      },
      "card-id": {
        description: "A card's ID: its number in figures.",
        type: "string",
        pattern: `^(0|[1-9][0-9]{0,${String(maxCard).length - 2}}|${maxCard})$`,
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
      "box-shows": {
        description:
          "A picture among the options from a side: how high each column is, from the left, as tall as a line's towers added at most, as a learner who adds them draws it.",
        type: "array",
        items: {
          description: "A column's height in squares.",
          type: "integer",
          minimum: 0,
          maximum: maxColumn,
        },
        minItems: 1,
        maxItems: maxPlaces,
      },
      top: {
        description:
          "A view from above: rows of squares from the back, each of as many from the left, 1 where a tower stands and 0 where none.",
        type: "array",
        items: { description: "A row of squares.", $ref: "#/$defs/top-row" },
        minItems: 1,
        maxItems: maxRows,
      },
      "top-row": {
        description: "A row of squares, from the left.",
        type: "array",
        items: { description: "Whether a tower stands there.", enum: [0, 1] },
        minItems: 1,
        maxItems: maxPlaces,
      },
      square: {
        description:
          "A square of a grid: its column from the left and its level from the floor, from above its row, 1 the front.",
        type: "string",
        pattern: `^[1-${maxPlaces}]-[1-${maxTower}]$`,
      },
      move: {
        description:
          "A tap on a square of a grid to paint, which paints it or empties it, or on a thing among the options, which chooses it, the one chosen again let go; the eye put at a side, on a scene that names a view to look at; a card's number written on a square of the plan; a cube put on a tower of a wall; dots supposed on a flat face; a cut taken out of a block or put back; a layer of it lifted or laid back; a square of a net folded or unfolded; a painted block sawn apart or put together; the die rolled to a square next to its own; the painted layer laid round the cubes without paint; a cube put on a place of the floor or taken off it; a tank's stone let down, or a layer of its water lifted out; one of two blocks taken apart; a layer of bricks laid or taken off; or two faces of a box laid flat, and the straight line over them drawn.",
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
            description: "A tap on a thing among the options.",
            type: "object",
            properties: {
              choose: {
                description: "The thing, by its ID.",
                anyOf: [id("A thing's ID."), { description: "A card's.", $ref: "#/$defs/card-id" }],
              },
            },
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
          {
            description:
              "A tap on a square of the plan and then on a card: its number written there, in place of the one before.",
            type: "object",
            properties: {
              fill: {
                description: "The square and the number.",
                type: "object",
                properties: {
                  at: { description: "The square, by its tower's part.", $ref: "#/$defs/tower" },
                  number: {
                    description: "The card's number.",
                    type: "integer",
                    minimum: 0,
                    maximum: maxBuilt,
                  },
                },
                required: ["at", "number"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
            maxProperties: 1,
          },
          {
            description: "A cube put on a tower of a wall, up to the wall's height.",
            type: "object",
            properties: {
              add: {
                description: "The tower, by its part, a place past the row's end too.",
                type: "string",
                pattern: `^front-[1-${maxPlaces}]$`,
              },
            },
            required: ["add"],
            maxProperties: 1,
          },
          {
            description:
              'What a fork\'s option supposes — dots on a flat face of "?", cubes tinted by their painted faces or along the edges, the die on the next square, another building, copies of a block, a way over a box —, which no tap makes: the same again leaves it, and the next move clears it.',
            type: "object",
            properties: {
              suppose: {
                description: "What is supposed.",
                $ref: "#/$defs/supposed",
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
            maxProperties: 1,
          },
          {
            description: "A tap on a cut of a block: taken out, or put back.",
            type: "object",
            properties: { take: id("The cut, by its ID.") },
            required: ["take"],
            maxProperties: 1,
          },
          {
            description:
              "A tap on a layer of a block: lifted off the one below with those over it, or laid back.",
            type: "object",
            properties: { lift: { description: "The layer.", $ref: "#/$defs/level" } },
            required: ["lift"],
            maxProperties: 1,
          },
          {
            description:
              "A tap on a square of a net: folded up from the one it hangs from, or unfolded with those that hang from it.",
            type: "object",
            properties: { fold: id("The square, by its face's ID.") },
            required: ["fold"],
            maxProperties: 1,
          },
          {
            description: "A tap on the button: the painted block sawn apart, or put together.",
            type: "object",
            properties: { saw: { description: "The block.", const: true } },
            required: ["saw"],
            maxProperties: 1,
          },
          {
            description:
              "A tap on a button: the die rolled over its edge to the next square of the track, or back to the one before.",
            type: "object",
            properties: { roll: squareOfTrack("The square it comes to, by its number.", 1) },
            required: ["roll"],
            maxProperties: 1,
          },
          plainMove(
            "wrap",
            "A tap on the button: the painted layer laid round the cubes without paint, or taken off, but not while the whole is sawn apart.",
          ),
          {
            description:
              "A tap on a place of the floor: a cube put on its tower, up to the tallest the views tell.",
            type: "object",
            properties: { put: place("The place, by its part.") },
            required: ["put"],
            maxProperties: 1,
          },
          {
            description: "A cube taken off the top of a tower.",
            type: "object",
            properties: { remove: place("The place, by its part.") },
            required: ["remove"],
            maxProperties: 1,
          },
          plainMove(
            "sink",
            "A tap on the button: the stone let down into the tank, or taken out of it.",
          ),
          plainMove(
            "layer",
            "A tap on the button: one layer of the water, a unit of length high, lifted out beside the tank, or laid back.",
          ),
          {
            description:
              "A tap on one of two blocks: taken apart into its layers, or put together.",
            type: "object",
            properties: { apart: { description: "The block.", enum: [...pairNames] } },
            required: ["apart"],
            maxProperties: 1,
          },
          {
            description:
              "A tap on a button: bricks laid up to so many layers, one more than lie there or one less.",
            type: "object",
            properties: {
              lay: {
                description: "How many layers lie then.",
                type: "integer",
                minimum: 0,
                maximum: maxHigh,
              },
            },
            required: ["lay"],
            maxProperties: 1,
          },
          flatMove,
          plainMove(
            "way",
            "A tap on the button: the straight line between the two corners drawn over the faces laid flat, or taken away.",
          ),
        ],
      },
      level: {
        description: "A layer of a block by its level from the table; the first lies on it.",
        type: "integer",
        minimum: 2,
        maximum: maxHigh,
      },
      levels: {
        description: "Layers of a block above the first, each once, from the table up.",
        type: "array",
        items: { description: "A layer.", $ref: "#/$defs/level" },
        minItems: 1,
        maxItems: maxHigh - 1,
        uniqueItems: true,
      },
      supposed: {
        description: "What a fork's option supposes.",
        oneOf: [
          {
            description: "Dots on a flat face.",
            type: "object",
            properties: {
              face: id("The flat face's ID."),
              dots: dots("The dots supposed."),
            },
            required: ["face", "dots"],
          },
          {
            description: "A tint on the cubes of a painted block with so many painted faces.",
            type: "object",
            properties: {
              painted: {
                description: "How many painted faces, each number once from the least.",
                type: "array",
                items: paintedFaces("Painted faces."),
                minItems: 1,
                maxItems: maxPainted + 1,
                uniqueItems: true,
              },
              all: {
                description: "Counted as if every face of the block had paint.",
                const: true,
              },
            },
            required: ["painted"],
          },
          {
            description:
              "The die standing otherwise on the next square, its right face told by the two.",
            type: "object",
            properties: {
              top: dots("The dots on its top."),
              front: dots("The dots on its front."),
            },
            required: ["top", "front"],
          },
          {
            description:
              "A tint on the cubes along the edges of a painted block, each edge counted with its corners, so that a corner counts three times.",
            type: "object",
            properties: { edges: { description: "The edges.", const: true } },
            required: ["edges"],
          },
          {
            description: "Another building on the floor in place of the one that stands.",
            type: "object",
            properties: { stands: stands("The building, rows from the back.") },
            required: ["stands"],
          },
          {
            description:
              "So many of the first of two blocks laid in the second, from its floor up, no more than fill it.",
            type: "object",
            properties: { copies: cubes("How many.", maxWhole) },
            required: ["copies"],
          },
          waySupposed,
        ],
      },
      state: {
        description:
          "The squares painted on each grid to paint, the thing chosen and the side the building is looked at from; on a scene that lays the plan, the numbers written on it; on a scene whose goal is a wall, the cubes added; on a scene that names the supposition, the dots supposed; on a block, the cuts taken where it names some and the layers lifted where they lift, or whether a painted one is sawn apart; on a net with a bottom, the squares folded; on a track, the square the die stands on; on a block told by its cubes without paint, whether the painted layer is laid round them; where a learner builds, how many cubes stand on each place; on a tank, whether a layer is lifted out, and its stone, where it has one, let down; on two blocks, those taken apart, or how many layers of bricks are laid; and on a box whose faces lie flat, the pairs laid flat, the one in sight and whether the line over it is drawn.",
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
            description: "The thing of the row of options chosen, or null where none is.",
            anyOf: [
              id("The thing chosen."),
              { description: "The card chosen.", $ref: "#/$defs/card-id" },
              { description: "None.", type: "null" },
            ],
          },
          eye: {
            description:
              "The side the building is looked at from, its view laid beside the scene's; null before any look, the building drawn from the front.",
            enum: [null, ...sides],
          },
          filled: {
            description:
              "The number written on each square of the ground, by its tower's part, in the order of the floor — rows from the back, places from the left —, empty where none is.",
            type: "object",
            propertyNames: { description: "A square.", $ref: "#/$defs/tower" },
            additionalProperties: {
              description: "The number, as high as a tower may be.",
              type: "integer",
              minimum: 1,
              maximum: maxTower,
            },
            maxProperties: maxRows * maxPlaces,
          },
          added: {
            description:
              "The cubes put on each tower of the wall, by its part, in the order of its places, empty where none is.",
            type: "object",
            propertyNames: {
              description: "A tower of the wall.",
              type: "string",
              pattern: `^front-[1-${maxPlaces}]$`,
            },
            additionalProperties: {
              description: "How many cubes.",
              type: "integer",
              minimum: 1,
              maximum: maxWall,
            },
            maxProperties: maxPlaces,
          },
          supposed: {
            description:
              "On a scene that names the supposition, what is supposed, or null where nothing is.",
            anyOf: [
              { description: "What is supposed.", $ref: "#/$defs/supposed" },
              { description: "None.", type: "null" },
            ],
            unevaluatedProperties: false,
          },
          taken: {
            description: "The cuts taken out of the block, by their IDs, in the scene's order.",
            type: "array",
            items: id("A cut."),
            maxItems: maxCuts,
            uniqueItems: true,
          },
          lifted: {
            description: "The layers lifted off the one below, from the table up.",
            type: "array",
            items: { description: "A layer.", $ref: "#/$defs/level" },
            maxItems: maxHigh - 1,
            uniqueItems: true,
          },
          folded: {
            description: "The squares of the net folded, by their faces' IDs, in reading order.",
            type: "array",
            items: id("A square."),
            maxItems: squaresInNet - 1,
            uniqueItems: true,
          },
          sawn: { description: "Whether the painted block is sawn apart.", type: "boolean" },
          square: squareOfTrack("The square of the track the die stands on, by its number.", 1),
          wrapped: {
            description: "Whether the painted layer is laid round the cubes without paint.",
            type: "boolean",
          },
          stands: stands("How many cubes stand on each place of the floor, rows from the back."),
          sunk: { description: "Whether the stone is let down.", type: "boolean" },
          out: { description: "Whether a layer of the water is lifted out.", type: "boolean" },
          apart: apartList("The blocks taken apart into their layers, the first before.", 0),
          laid: {
            description: "How many layers of bricks are laid.",
            type: "integer",
            minimum: 0,
            maximum: maxHigh,
          },
          ...cuboidState,
        },
        required: ["painted", "chosen", "eye"],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the part of the thing among the options that answers the goal, the one ID of the key, or the parts of the pairs of a box's faces with the shortest way; how many cubes there are or make a wall, or are left, missing, the most or the fewest, or any other number a goal asks, read off the scene, or the fewest moves to the plan filled, to the layers lifted, to the squares folded, to the block sawn apart, to the square come to or to what any other goal of a step asks; or unreachable, where no moves reach it.",
        oneOf: [
          // The search core's whole number and its unreachable.
          ...(searchKeySchema as { readonly oneOf: readonly Json[] }).oneOf,
          {
            description: "The part of the thing that answers, the one ID of the key.",
            type: "array",
            items: {
              description: 'A thing\'s part, "box-<id>".',
              type: "string",
              pattern: `^box-${idPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description:
              "The pairs of faces of a box over which the way is shortest, by their parts.",
            type: "array",
            items: { description: "A pair's part.", enum: layings.map(layingPart) },
            minItems: 1,
            maxItems: layings.length,
            uniqueItems: true,
          },
        ],
      },
    },
  };
}
