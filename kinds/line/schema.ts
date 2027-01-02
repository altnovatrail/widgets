// The JSON Schema 2020-12 of the kind line, assembled from the line's own parts and the parts of
// each operation and goal of a registry: its root a scene, and under $defs a move, a state, a
// place, a counter and a key. It follows the conventions of the module format's schemas, so that a
// validator in Go reads it as one in JavaScript does; a scene, a move or a state that the kind's
// reading refuses for a reason a schema cannot say — a place off the line, a counter of an
// operation the scene does not allow — may still match it.
import { untoldKeySchema } from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { bracesRules, bracesSchema } from "./braces.js";
import { cluesSchema } from "./clues.js";
import { eachSchema } from "./each.js";
import { squaresSchema } from "./figure.js";
import { gearsSchema } from "./gears.js";
import { hopsRules, hopsSceneRules, hopsSchema } from "./hops.js";
import { besideBody, besideSquares, maxNumber, maxPlaces, maxSpacing } from "./line.js";
import { linesSchema } from "./lines.js";
import { listsRules, listsSchema } from "./lists.js";
import { lookSchema, maxBodyPlaces } from "./look.js";
import { onwardRules, onwardSchema } from "./onward.js";
import { allows, holding, type Registry, type Schema } from "./operation.js";
import { pairsRules, pairsSchema, signsSchema } from "./pairs.js";
import { lineCounters, ofEveryRow } from "./posts.js";
import { ringRules, ringSchema } from "./ring.js";
import { rowsRules, rowsSceneRules, rowsSchema } from "./rows.js";
import { stepsRules, stepsSchema } from "./steps.js";
import { storySchema } from "./story.js";
import { idPattern, thingsSchema, UNTOLD } from "./things.js";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(version: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/line/${version}/line.schema.json`;
}

const places = (description: string): Schema => ({
  description,
  type: "array",
  items: { description: "A place, by its number.", $ref: "#/$defs/place" },
  uniqueItems: true,
});

/** Clues of which one is of a form, by the member that names it. */
const oneClue = (member: string): Schema => ({
  description: "Clues of which one is of the form.",
  contains: holding("A clue of the form.", member, { description: "Its names." }),
});

export function lineSchema(registry: Registry): Schema {
  const options: Record<string, Json> = {};
  const moves: Record<string, Json> = {};
  const state: Record<string, Json> = {
    posts: places("The places a post stands on now, by their numbers, in ascending order."),
  };
  const counters = Object.entries(lineCounters).map(([name, c]) => `${name}: ${c.description}`);
  const scene: Json[] = [];
  for (const op of registry.operations) {
    options[op.name] = op.schema.options;
    scene.push(...(op.scene ?? []));
    if (op.goalless === true) {
      scene.push({
        description: `No goal where the scene allows ${op.name}, whose moves the search lists none of.`,
        not: {
          properties: {
            operations: allows(op.name),
            goal: { description: "A goal given." },
          },
          required: ["operations", "goal"],
        },
      });
    }
    moves[op.name] = op.schema.move;
    if (op.schema.state !== undefined) {
      state[op.schema.state.member] = op.schema.state.schema;
    }
    for (const [name, c] of Object.entries(op.counters ?? {})) {
      counters.push(`${name}, where the scene allows ${op.name}: ${c.description}`);
    }
  }
  scene.push(
    {
      description: "A value of each cut only where the scene allows cut or suppose.",
      not: {
        properties: {
          line: holding(
            "Naming each cut.",
            "each",
            holding("Each cut.", "cut", { description: "Given." }),
          ),
          operations: {
            description: "Allowing neither cut nor suppose.",
            not: {
              anyOf: ["cut", "suppose"].map((name) =>
                holding(`Allowing ${name}.`, name, { description: "Allowed." }),
              ),
            },
          },
        },
        required: ["line", "operations"],
      },
    },
    {
      description: "Cut, choose and suppose alone on a log or a pole.",
      not: {
        properties: {
          line: holding("Drawn as a log or a pole.", "body", { description: "Given." }),
          operations: {
            description: "Allowing another operation.",
            not: {
              propertyNames: {
                description: "An operation a log plays.",
                enum: ["cut", "choose", "suppose"],
              },
            },
          },
        },
        required: ["line", "operations"],
      },
    },
    {
      description: "Post, fill, choose and suppose alone beside braces.",
      not: {
        properties: {
          line: holding("With braces.", "braces", { description: "Given." }),
          operations: {
            description: "Allowing another operation.",
            not: {
              propertyNames: {
                description: "An operation played beside braces.",
                enum: ["post", "fill", "choose", "suppose"],
              },
            },
          },
        },
        required: ["line", "operations"],
      },
    },
    ...(
      [
        [
          "On a row joined in pairs pair, choose and suppose alone.",
          holding("Joined in pairs.", "pairs", { description: "True.", const: true }),
          ["pair", "choose", "suppose"],
        ],
        [
          "On lists of numbers next, choose and suppose alone.",
          holding("With lists.", "lists", { description: "Given." }),
          ["next", "choose", "suppose"],
        ],
        [
          "On a row whose steps are written step, choose and suppose alone.",
          holding("With steps.", "steps", { description: "Given." }),
          ["step", "choose", "suppose"],
        ],
      ] as const
    ).map(
      ([description, line, plays]): Json => ({
        description,
        not: {
          properties: {
            line,
            operations: {
              description: "Allowing another operation.",
              not: { propertyNames: { description: "An operation it plays.", enum: [...plays] } },
            },
          },
          required: ["line", "operations"],
        },
      }),
    ),
    ...rowsSceneRules(),
    ...hopsSceneRules(),
    {
      description: "Of lists of numbers the goal common alone.",
      not: {
        properties: {
          line: holding("With lists.", "lists", { description: "Given." }),
          goal: {
            description: "Another goal.",
            not: { propertyNames: { description: "The goal of lists.", const: "common" } },
          },
        },
        required: ["line", "goal"],
      },
    },
    ...["unseen", "after"].map(
      (member): Json => ({
        description: `Choose alone where the line has ${member}.`,
        not: {
          properties: {
            line: holding(`A line with ${member}.`, member, { description: "Given." }),
            operations: {
              description: "Allowing another operation.",
              not: { propertyNames: { description: "Choose.", const: "choose" } },
            },
          },
          required: ["line", "operations"],
        },
      }),
    ),
    {
      description: "An order asked only where the scene plays change by passes or swaps alone.",
      not: {
        properties: {
          goal: {
            description: "Asking an order.",
            not: { properties: { sorted: { description: "Not given.", not: {} } } },
          },
          operations: {
            description: "Not playing change by passes or swaps alone.",
            not: holding(
              "Playing change by passes or swaps alone.",
              "change",
              holding("By the forms named.", "forms", {
                description: "Passes or swaps alone.",
                items: { description: "A form.", enum: ["passes", "swaps"] },
              }),
            ),
          },
        },
        required: ["goal", "operations"],
      },
    },
  );
  const names = counters.map((counter) => counter.slice(0, counter.search(/[,:]/)));
  const goals: Record<string, Json> = {};
  for (const goal of registry.goals) {
    goals[goal.name] = goal.schema;
  }
  const things = thingsSchema(maxPlaces);
  const clues = cluesSchema(maxPlaces);
  const story = storySchema();
  const gears = gearsSchema(maxPlaces);

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(registry.version),
    title: "A scene of the widget kind line",
    description:
      "A line of places, the operations a learner may play on it with their parameters, and at most one goal a state may meet. Under $defs, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      line: {
        description: "The line as the scene gives it.",
        $ref: "#/$defs/line",
        unevaluatedProperties: false,
      },
      operations: {
        description:
          "The operations a learner may play on the scene, each by its name with its parameters; none, for a line only to look at.",
        type: "object",
        properties: options,
        unevaluatedProperties: false,
      },
      goal: {
        description: "What a state is to meet, one goal by its name with its parameters.",
        type: "object",
        properties: goals,
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["line", "operations"],
    ...(scene.length > 0 ? { allOf: scene } : {}),
    unevaluatedProperties: false,
    $defs: {
      place: {
        description:
          "A place of the line by its number: the line's first number for its first place, and each next place the next number.",
        type: "integer",
        minimum: 0,
        maximum: maxNumber,
      },
      counter: {
        description: `A counter, a number of a state the widget shows, by its name: ${counters.join(" ")}`,
        enum: names,
      },
      line: {
        description:
          "Places in a row, numbered from the first number on, each a spacing from the next, open or closed into a ring, the posts that stand on them at the start, and the things they hold, with the row of options of things to put on them; and how it looks — the counters shown, the unit, the posts' picture and their rails, or a log —, which no rule reads.",
        type: "object",
        properties: {
          places: {
            description: "The count of places.",
            type: "integer",
            minimum: 2,
            maximum: maxPlaces,
          },
          first: {
            description:
              "The number of the first place, as the statement numbers it — a floor, a page, a post —, so that the last place's number is at most the greatest a place has; 0 where left out.",
            type: "integer",
            minimum: 0,
            maximum: maxNumber,
          },
          spacing: {
            description:
              "The length from a place to the next, in the statement's unit — metres, steps, minutes; 1 where left out.",
            type: "integer",
            minimum: 1,
            maximum: maxSpacing,
          },
          vertical: {
            description:
              "Whether the line is drawn upright, its first place at the bottom, as floors, stairs or a well; it changes no rule, and a ring is never upright. False where left out.",
            type: "boolean",
          },
          closed: {
            description:
              "Whether the line is closed into a ring, its last place next to its first, as bushes round a flowerbed or a fence round a garden: as many gaps as posts, no end to cut at, and a jumper going on round it. False where left out.",
            type: "boolean",
          },
          sides: {
            description:
              "A ring's sides, where it is drawn as a figure with corners, as a square flowerbed or a garden's fence: each side by its count of gaps, the first place a corner and each next corner a side on, the sides' gaps together the ring's places. A round ring where left out; it changes no rule.",
            type: "array",
            items: {
              description: "A side's count of gaps.",
              type: "integer",
              minimum: 1,
              maximum: maxPlaces - 1,
            },
            minItems: 3,
            maxItems: maxPlaces,
          },
          posts: places("The places a post stands on at the scene's start, each once."),
          ...things.members,
          clues: clues.member,
          story: story.member,
          gears: gears.member,
          lines: linesSchema(),
          each: eachSchema(),
          braces: bracesSchema(),
          squares: squaresSchema,
          goes_on: onwardSchema,
          pairs: pairsSchema,
          signs: signsSchema,
          steps: stepsSchema,
          lists: listsSchema(),
          rows: rowsSchema,
          hops: hopsSchema,
          ...lookSchema(),
          ...ringSchema(maxPlaces),
        },
        required: ["places"],
        dependentRequired: {
          sides: ["closed"],
          lines: ["holds"],
          after: ["holds"],
          end_words: ["holds"],
          squares: ["things"],
          goes_on: ["holds"],
          pairs: ["holds"],
          steps: ["holds"],
        },
        allOf: [
          ...ringRules(),
          ...bracesRules(),
          ...onwardRules(),
          ...pairsRules(),
          ...stepsRules(),
          ...listsRules(),
          ...rowsRules(ofEveryRow(registry)),
          ...hopsRules(),
          ...(
            [
              ["closed", { description: "A ring.", const: true }],
              ["vertical", { description: "Upright.", const: true }],
              ["places", { description: "Too many.", minimum: 6 }],
              ...besideSquares.map((member) => [member, { description: "Given." }] as const),
            ] as const
          ).map(([member, given]) => ({
            description: "Squares as parts of a short open row of figures lying flat.",
            not: {
              properties: { [member]: given, squares: { description: "Parts.", const: true } },
              required: [member, "squares"],
            },
          })),
          {
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                vertical: { description: "Upright.", const: true },
              },
              required: ["closed", "vertical"],
            },
          },
          {
            not: {
              properties: {
                closed: { description: "An open line.", const: false },
                sides: { description: "Sides given." },
              },
              required: ["closed", "sides"],
            },
          },
          {
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                room: { description: "Room given." },
              },
              required: ["closed", "room"],
            },
          },
          {
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                notebook: { description: "A notebook's room given." },
              },
              required: ["closed", "notebook"],
            },
          },
          {
            description: "Round a ring no clue of a name in front of another.",
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                clues: oneClue("before"),
              },
              required: ["closed", "clues"],
            },
          },
          ...(["opposite", "not-opposite"] as const).flatMap((member): Json[] => [
            {
              description: "A clue of half the ring on a ring alone.",
              not: {
                properties: {
                  closed: { description: "An open line.", const: false },
                  clues: oneClue(member),
                },
                required: ["clues"],
              },
            },
            {
              description: "A clue of half the ring where the ring's count of places is even.",
              not: {
                properties: {
                  places: { description: "An odd count.", not: { multipleOf: 2 } },
                  clues: oneClue(member),
                },
                required: ["places", "clues"],
              },
            },
          ]),
          {
            description: "No clue of names on a ring with corners.",
            not: {
              properties: {
                sides: { description: "Sides given." },
                clues: { description: "Clues given." },
              },
              required: ["sides", "clues"],
            },
          },
          {
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                story: { description: "A story given." },
              },
              required: ["closed", "story"],
            },
          },
          {
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                gears: { description: "Gears given." },
              },
              required: ["closed", "gears"],
            },
          },
          {
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                lines: { description: "Lines given." },
              },
              required: ["closed", "lines"],
            },
          },
          {
            not: {
              properties: {
                vertical: { description: "Upright.", const: true },
                lines: { description: "Lines given." },
              },
              required: ["vertical", "lines"],
            },
          },
          ...(
            [
              ["gears", { description: "Gears given." }],
              ["clues", { description: "Clues given." }],
              ["story", { description: "A story given." }],
              ["notebook", { description: "A notebook's letters.", const: true }],
            ] as const
          ).map(([member, given]) => ({
            not: {
              properties: { [member]: given, lines: { description: "Lines given." } },
              required: [member, "lines"],
            },
          })),
          ...(
            [
              ["closed", { description: "A ring.", const: true }],
              ["vertical", { description: "Upright.", const: true }],
              ["posts", { description: "Posts given.", type: "array", minItems: 1 }],
              ["gears", { description: "Gears given." }],
              ["story", { description: "A story given." }],
              ["lines", { description: "Lines given." }],
            ] as const
          ).map(([member, given]) => ({
            description: "Words under the ends of an open row of things alone.",
            not: {
              properties: {
                [member]: given,
                end_words: { description: "Words under the ends.", const: true },
              },
              required: [member, "end_words"],
            },
          })),
          ...(
            [
              ["closed", { description: "A ring.", const: true }],
              ["vertical", { description: "Upright.", const: true }],
              ["posts", { description: "Posts given.", type: "array", minItems: 1 }],
              ["places", { description: "Too many.", minimum: maxBodyPlaces + 1 }],
              ...besideBody.map((member) => [member, { description: "Given." }] as const),
            ] as const
          ).map(([member, given]) => ({
            description: "A log or a pole of an open line lying bare.",
            not: {
              properties: { [member]: given, body: { description: "A log or a pole." } },
              required: [member, "body"],
            },
          })),
          {
            description: `The option "It cannot be told" in the row of options where the line's things name it.`,
            not: {
              properties: {
                things: {
                  description: "Naming the option.",
                  not: {
                    description: "Naming no option.",
                    propertyNames: { description: "Another ID.", not: { const: UNTOLD } },
                  },
                },
                box: {
                  description: "A box without it.",
                  not: {
                    description: "Holding the option.",
                    contains: { description: "The option.", const: UNTOLD },
                  },
                },
              },
              required: ["things"],
            },
          },
          {
            description: `The option "It cannot be told" in the row of options only where the line's things name it.`,
            not: {
              properties: {
                box: {
                  description: "Holding the option.",
                  contains: { description: "The option.", const: UNTOLD },
                },
                things: {
                  description: "Things that do not name it.",
                  propertyNames: { description: "Another ID.", not: { const: UNTOLD } },
                },
              },
              required: ["box"],
            },
          },
        ],
      },
      ...things.defs,
      ...clues.defs,
      ...story.defs,
      move: {
        description:
          "A move: one member, named by the operation it plays, holding what a move of the operation holds.",
        type: "object",
        properties: moves,
        minProperties: 1,
        maxProperties: 1,
      },
      state: {
        description:
          "A state: the posts, and a member for each operation of the scene that keeps one.",
        type: "object",
        properties: state,
        required: ["posts"],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: a whole number or unreachable, as the search core proves it; where the goal asks the thing on a row's \"?\" or the name on a place of a queue, that thing's part of the row of options, or of a line with none the first place that gives it; where it asks which gears turn like one, their places' parts, or which way a gear turns, its way's part; or untold, where the clues of a queue, or gears whose driver's way is not told, leave the answer open; or, where the goal asks the end of a way on two lines or the cards at the ends of a row, its two numbers.",
        oneOf: [
          searchKeySchema,
          {
            description:
              "The part of the row of options that holds the thing asked, the one ID of the key.",
            type: "array",
            items: {
              description: 'A part of the box, "box-<id>".',
              type: "string",
              pattern: `^box-${idPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          ...gears.keys,
          {
            description:
              "Two whole numbers in their order: how far across and how far up a way ends, below zero to the left and down, or the smaller of two cards and then the greater.",
            type: "array",
            items: { description: "A whole number.", type: "integer" },
            minItems: 2,
            maxItems: 2,
          },
          untoldKeySchema,
        ],
      },
    },
  };
}
