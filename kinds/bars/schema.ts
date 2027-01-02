// The JSON Schema 2020-12 of the kind bars: its root a scene, and under $defs a move, a state, the
// selection a goal reads and the form of a scene's key, with the parts they share. It follows the
// conventions of the module format's schemas, so that a validator in Go reads it as one in
// JavaScript does; a scene that the kind refuses for a reason a schema cannot say — a group of a
// thing the scene does not name, two groups or two options of one ID, more than 100 things in all
// or 24 a group lays, a pack of ten as one, a group's room short of its own things, a pair to add
// twice, of what the scene lacks, past a group's kinds or into a group of heads, heads of what the
// scene lacks or of kinds whose parts do not grow, heads in two groups, grow with no heads, a goal
// that reads a thing or a group the scene lacks, a selection that takes no thing or one with no
// parts, a tie of the most parts, a whole no count of the thing or of the heads makes, two
// selections of a difference that share a thing or where a does not outnumber b, a tie of the most
// or the fewest things, rows of more than six kinds, a span past its bounds, a way of move of a
// group to itself, ways past one and its way back of more than one kind, beside add or past the
// states the kind proves, past a group's kinds or beside add of more than one kind, packs of ten
// beside another kind in a group, copies under a goal but total, deal into a holder given things,
// pack of a kind in packs, a move a statement tells of a group to itself, of one that shows heads
// or of more things than a group holds then, same of one group twice, of two that hold as many or
// that no way makes as many, options none of which is the answer, a kind of rows by kind of another
// part's ID, pair on rows a fence hides or past the pairings the kind proves, paired of one group
// twice or of two rows that hold as many, year or a goal of ages over a group that is no age, a
// goal of ages out of rows of groups, at a time when someone is not born, of a gap where a is not
// older or of a number no whole years reach — may still match it. The mode of strips is said in
// stripsSchema.ts, that of points in pointsSchema.ts, that of a ratio in ratioSchema.ts, that of
// percents in percentSchema.ts, that of two plans in plansSchema.ts, that of a job in jobSchema.ts,
// that of pieces that double in doublingSchema.ts, that of a point moved in tenfoldSchema.ts, that of
// the least there can be in leastSchema.ts, that of a store that is refilled in storeSchema.ts.
import { fractionSchema } from "../../cores/arith.js";
import type { Json } from "../../cores/kind.js";
import { idPattern, maxIdLength, pictures } from "../line/things.js";
import {
  doublingGoals,
  doublingMember,
  doublingMoveForms,
  doublingOperations,
  doublingStateMembers,
} from "./doublingSchema.js";
import { jobGoals, jobMember, jobMoveForms, jobOperations, jobStateMembers } from "./jobSchema.js";
import {
  leastGoals,
  leastMember,
  leastMoveForms,
  leastOperations,
  leastStateMembers,
} from "./leastSchema.js";
import {
  percentGoals,
  percentMember,
  percentMoveForms,
  percentOperations,
  percentStateMembers,
} from "./percentSchema.js";
import {
  plansGoals,
  plansMember,
  plansMoveForms,
  plansOperations,
  plansStateMembers,
} from "./plansSchema.js";
import {
  headKindDefinition,
  pointsGoals,
  pointsMember,
  pointsMoveForms,
  pointsOperations,
  pointsStateMembers,
} from "./pointsSchema.js";
import {
  ratioGoals,
  ratioMember,
  ratioMoveForms,
  ratioOperations,
  ratioStateMembers,
} from "./ratioSchema.js";
import {
  byNames,
  goalNames,
  groupPattern,
  holders,
  maxAdds,
  maxAfter,
  maxAges,
  maxCopies,
  maxGroups,
  maxHeads,
  maxHeld,
  maxHolders,
  maxInGroup,
  maxItems,
  maxKinds,
  maxLabel,
  maxLine,
  maxOptions,
  maxParts,
  maxSize,
  maxWhole,
  maxYears,
  minLine,
  minOptions,
  minSize,
  optionPattern,
  packOf,
  partNames,
  reservedGroups,
  roundNames,
  rowsNames,
} from "./scene.js";
import {
  storeGoals,
  storeMember,
  storeMoveForms,
  storeOperations,
  storeStateMembers,
} from "./storeSchema.js";
import { maxNumber } from "./strips.js";
import {
  stripDefinition,
  stripsGoals,
  stripsMember,
  stripsMoveForms,
  stripsOperations,
  stripsStateMembers,
} from "./stripsSchema.js";
import {
  tenfoldGoals,
  tenfoldMember,
  tenfoldMoveForms,
  tenfoldOperations,
  tenfoldStateMembers,
} from "./tenfoldSchema.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.21";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/bars/${at}/bars.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const label = (description: string): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: maxLabel,
});

/** A thing's part: its group's ID, a hyphen and its place from 1 to 20 — a place of two figures. */
const thingPartPattern = "^[a-z][a-z0-9]*-[1-9][0-9]?$";

/** Members named in a condition, each by its description alone. */
const named = (names: readonly string[], what: string): Schema =>
  Object.fromEntries(names.map((name) => [name, { description: `${what} ${name}.` }]));

/** The time a goal of ages asks about, in some years or some years ago; now where it gives neither. */
const time = (): Schema =>
  Object.fromEntries(
    (
      [
        ["in", "In so many years."],
        ["ago", "So many years ago."],
      ] as const
    ).map(([name, description]) => [
      name,
      { description, type: "integer", minimum: 1, maximum: maxYears },
    ]),
  );

/** In some years and some years ago at once, which no goal asks. */
const bothTimes = (): Schema => ({
  description: "Both times.",
  properties: { in: { description: "The one." }, ago: { description: "The other." } },
  required: ["in", "ago"],
});

/** A goal of the years to an age or to a sum of ages: one form or the other. */
const yearsTo = (asked: string, reaches: string, make: string): Schema => {
  const number = (description: string): Schema => ({
    description,
    type: "integer",
    minimum: 1,
    maximum: maxItems,
  });
  return {
    description: `${asked} a person ${reaches}, or the ages of some people ${make} the number together: 1 to ${maxYears} whole years, everyone of the scene a year old at least then.`,
    type: "object",
    properties: {
      who: ref("The person, by their group.", "group"),
      age: number("The person's age."),
      sum: ref("The people.", "people"),
      is: number("What the ages of the people make."),
    },
    maxProperties: 2,
    oneOf: [
      {
        description: "One person's age.",
        properties: named(["who", "age"], "The member"),
        required: ["who", "age"],
      },
      {
        description: "A sum of ages.",
        properties: named(["sum", "is"], "The member"),
        required: ["sum", "is"],
      },
    ],
    unevaluatedProperties: false,
  };
};

/** The member of the root that gives each mode. */
const modeMembers = [
  ...["bars", "strips", "points", "ratio", "percent", "plans", "job"],
  ...["doubling", "tenfold", "least", "store"],
];

/** The operations and the goals of things in groups or rows, by their names. */
const thingsOperationNames = ["add", "grow", "move", "pair", "deal", "pack", "year"];

/** A scene of a mode — one that gives the mode's member — plays and asks what the mode has. */
const mode = (member: string, operations: readonly string[], goals: readonly string[]): Schema => ({
  description: `A scene of ${member} plays its operations and asks its goals.`,
  if: {
    description: `A scene of ${member}.`,
    properties: named([member], "The mode"),
    required: [member],
  },
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: `What ${member} plays and asks.`,
    properties: {
      operations: {
        description: "Its operations.",
        properties: named(operations, "The operation"),
        unevaluatedProperties: false,
      },
      goal: {
        description: "Its goal.",
        properties: named(goals, "The goal"),
        unevaluatedProperties: false,
      },
    },
  },
});

/** The kind's scene schema, assembled from its parts. */
export function barsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind bars",
    description:
      'A scene of one of eleven modes. Pieces that double, one strip, and a helper put in front of the first, with which two alike close into one, again and again; its goal the helper, the one piece or the sum of the row. The helper is the part "helper", a piece "piece-3", the last closed into it, a button that closes two "close-1", a helper to pick "help-5". Or a number and what its point moved makes, a short strip of one share and a long one of ten or a hundred to one scale, with their gap or both together told in whole tenths or hundredths; the shares that the number covers painted, a number written on each; its goal how many shares, one share or the long strip. The strips are the parts "one" and "ten", a piece of the long one "ten-3", the number told "told", the shares painted "marked". Or the least there can be, two or three strips of units, each more than so many times the one before, and their total; each made longer or shorter; its goal a least, what is left to place, a length or the most. A strip is the part "row-2", its length "length-2", the least it can be "least-2", the units laid "sum", those still to place "left". Or a store that is refilled, two stories of takers who empty it, each a strip of the pieces taken; what comes in a day set for both at once and laid off their ends, and takers of a last story set apart to take it; its goal what comes in, the store or the days of the last story. A story is the part "story-1", the last "last", the pieces that come in a day "growth", the takers set apart "apart". Or two plans of one sharing out, each a strip of a group for each of those who get, with what is left over or missing at its end; one more who gets, or one fewer, in both at once; its goal how many get, how many things there are, or how many more one or all get in the larger plan. A plan is the part "plan-1", a group of it "plan-1-3", what is left over "left-1", what is missing "short-2", for how many the strips are laid "count". Or a job as one strip, with two or three who do it, each with the time it needs alone; the strip cut into equal parts and the job played by the hour; its goal after how many hours it is done, or how many parts one or all do in an hour. One who does it is the part "worker-1", the strip "job", a part of its cut "job-3", the hours played "hours". Or a ratio of two amounts before a change and after it, each row two strips of equal parts, one thing the same in both; every part of a row cut in as many until all are one size; its goal the number of one part or of an amount. A row is the part "before", a strip "before-red", a button "split-before-2". Or percents, a number as a strip and one or two changes of it, each by a percent of what it is then; the strip of now cut into equal parts, so many of them put on or taken off; its goal the number of a strip, of a change or of one part. A strip is the part "strip-1", a part of its cut "strip-1-2", its number "number-1", a change "change-1". Or heads of two kinds, each kind bringing points or taking some away, all of the first kind at the start, a tap making one the second\'s and back, with the points of all of them now and the total told, or those of each kind and by how many one passes the other, a third kind whose heads the statement counts, or the heads covered; its goal how many heads of a kind make the total. A kind is the part of its ID, "hit"; a head of it "hit-1", a covered one "head-1"; the points now "sum", those of a kind "sum-hen", the number told "total". Or strips of amounts, one to four to one scale: of equal units and a part of its own number, of a whole cut into equal parts of which some are taken, or cut into pieces of a size, with braces that tell a number or ask it; cut, taken from, a number written in every unit or supposed; its goal the number asked, or how many pieces. A strip is the part of its ID, "mia"; a unit or a piece of it "mia-1", its part more "mia-more", what is left over "buns-rest", a part of a cut "beads-1-2"; a brace "brace-1"; a number to write "number-9". Or strips of parts and rows of things: things, each a picture, or a card of its number of parts, in groups, each in its holder — side by side, each thing with the strip of its legs, wheels or ears under it, or, in the mode of rows, a row for each group or each kind, so that things pair one to one, a thing in packs of ten laid as its packs and its ones, and a group standing for copies like it; the bar of the whole, a cell for each part the statement tells; the options a tap chooses among; the things the scene lets join a group, or the heads over a fence it lets grow, and the ways things may go from a row to another, whether two rows pair, the holders things are dealt out into, the boxes drawn round the lines of a group, or the years that pass, each one thing more in every row; and at most one goal — the parts of the things a selection takes, the group whose things have the most parts, how many of a thing a group takes to make the whole, how many heads are of a kind once the parts make it, by how many one selection outnumbers another, or the group that holds the most or the fewest things — both after the moves the statement tells —, the fewest moves that make two groups hold as many, the things of the longer of two rows left over once they pair column by column, the fewest things passed that make every group hold as many, how many more a group takes to hold a number, how many things the groups hold with their copies, how many each holder gets once the things are dealt out, how many boxes of a size the things fill, or, of rows that are ages, how old a person is, by how many years one is older than another, what some ages make together, or in how many years, or how many ago, an age or a sum of ages is a number. A group is the part of its ID, "yard"; a thing of it by its place from 1, its kinds in the order of their IDs, heads grown first, "yard-1"; a pack of ten of it "yard-p1"; a box packed "packed-1"; an option "option-5". Under $defs, a move and a state of the kind, the selection a goal reads and the form of a scene\'s key.',
    type: "object",
    properties: {
      strips: stripsMember,
      points: pointsMember,
      ratio: ratioMember,
      percent: percentMember,
      plans: plansMember,
      job: jobMember,
      doubling: doublingMember,
      tenfold: tenfoldMember,
      least: leastMember,
      store: storeMember,
      bars: {
        description: "What the panel lays: the things, the groups and the options.",
        type: "object",
        properties: {
          things: {
            description: "The things, each by an ID of its own, with how it looks.",
            type: "object",
            propertyNames: ref("A thing's ID.", "thing"),
            additionalProperties: {
              description:
                "How the thing looks: its picture and, where it has them, its parts; or its number of parts alone, a card of the number in place of the picture and the parts plain cells — a chair's 4 legs, a train's 5 carriages —, only for the kinds of heads.",
              type: "object",
              properties: {
                picture: { description: "The picture, of the line's set.", enum: [...pictures] },
                parts: {
                  description: "How many parts the thing has, drawn as the strip under it.",
                  type: "integer",
                  minimum: 1,
                  maximum: maxParts,
                },
                part: {
                  description: "What each part is, drawn by the kind as a small figure, no word.",
                  enum: [...partNames],
                },
                packs: {
                  description: `Whether its things lie in packs of ${packOf} and ones wherever they stand, a pack laid as one thing and moved as one: only in rows, of a thing with no parts, and never beside pair; not in packs where left out.`,
                  type: "boolean",
                },
              },
              dependentRequired: { part: ["parts", "picture"] },
              if: {
                description: "A thing with a picture.",
                properties: { picture: { description: "The picture." } },
                required: ["picture"],
              },
              // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
              then: {
                description: "Its parts named.",
                dependentRequired: { parts: ["part"] },
              },
              else: {
                description: "A card of its number of parts.",
                properties: { parts: { description: "The parts." } },
                required: ["parts"],
              },
              not: {
                description: "Packs of a thing with parts.",
                properties: {
                  packs: { description: "In packs.", const: true },
                  parts: { description: "The parts." },
                },
                required: ["packs", "parts"],
              },
              unevaluatedProperties: false,
            },
            minProperties: 1,
            maxProperties: maxKinds,
          },
          groups: {
            description: `The groups, side by side from the left or as rows, ${maxItems} things in all at most, a group laying ${maxHeld} at most, a pack of ten as one.`,
            type: "array",
            items: {
              description: "A group: its ID, its holder, its label and the things it holds.",
              type: "object",
              properties: {
                id: ref("The group's ID, which is its part.", "group"),
                holder: {
                  description:
                    "What the group stands in: a yard, a pen, a fence that hides what is behind it, a tree, a plate, a basket, a pond, a jar or a box; nothing where left out.",
                  enum: [...holders],
                },
                label: label(
                  "The group's name, in the lesson's language, where the statement names it; none where left out.",
                ),
                items: {
                  description:
                    "Each kind of thing the group holds, by its ID, with how many; they stand in the order of their IDs.",
                  type: "object",
                  propertyNames: ref("A thing of the scene.", "thing"),
                  additionalProperties: {
                    description: "How many of the thing the group holds.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxItems,
                  },
                  maxProperties: maxInGroup,
                },
                room: {
                  description:
                    "The things the group keeps room for, at least those it lays, so that a group that grows from one scene to the next keeps the bar and the options where they were; it changes no rule. What the group lays where left out.",
                  type: "integer",
                  minimum: 1,
                  maximum: maxHeld,
                },
                copies: {
                  description:
                    "How many groups like it the group stands for, itself among them, as five boxes like this one: only in rows of groups, on a scene that plays nothing, beside the goal total or none; one where left out.",
                  type: "integer",
                  minimum: 2,
                  maximum: maxCopies,
                },
                line: {
                  description:
                    "How many of its things a line of the panel holds, on a phone and on an iPad alike, so that the things stand in lines of a box's worth: only in rows of groups that are aligned, of things not in packs of ten. The panel's own line where left out, and a box's size where pack packs the group.",
                  type: "integer",
                  minimum: minLine,
                  maximum: maxLine,
                },
                heads: {
                  description:
                    "Heads over a fence, their things unseen, each of the plain kind at the start and the grown kind's once grow gives it more parts; of two kinds told by cards, the cards, in no holder; one group of the scene at most shows heads, and it holds no other thing.",
                  type: "object",
                  properties: {
                    count: {
                      description: "How many heads.",
                      type: "integer",
                      minimum: 1,
                      maximum: maxHeads,
                    },
                    kinds: {
                      description:
                        "The plain kind, then the grown one: things with parts of one name, or both told by cards, the grown one with more of them.",
                      type: "array",
                      items: ref("A thing of the scene.", "thing"),
                      minItems: 2,
                      maxItems: 2,
                      uniqueItems: true,
                    },
                  },
                  required: ["count", "kinds"],
                  unevaluatedProperties: false,
                },
                span: {
                  ...fractionSchema,
                  description:
                    'The part of the width a spread row of the group\'s things takes, from "3/10" to "1", as an integer or a fraction in lowest terms; the whole where left out. Only where the rows are spread.',
                },
              },
              required: ["id", "items"],
              if: {
                description: "A group that shows heads.",
                properties: { heads: { description: "The heads." } },
                required: ["heads"],
              },
              // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
              then: {
                description: "Stands behind a fence, or in no holder, and holds no other thing.",
                properties: {
                  holder: { description: "A fence.", const: "fence" },
                  items: { description: "Nothing.", maxProperties: 0 },
                },
              },
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxGroups,
          },
          whole: {
            description:
              "The bar of the whole under the groups, a cell for each part the statement tells; no bar where left out.",
            type: "integer",
            minimum: 1,
            maximum: maxWhole,
          },
          fill: {
            description:
              "Whether the bar fills from its left by the things, group by group, as they stand; false, kept plain for the pen, where left out.",
            type: "boolean",
          },
          rows: {
            description:
              "The mode of rows: every row's things in the same columns from the left, aligned; so too, but rows past ten things going on together in bands, each band the next ten of every row, bands; or each group's spread evenly over its span, spread. Its things have no parts and no bar lies under it; the mode of parts where left out.",
            enum: [...rowsNames],
          },
          by: {
            description: `What a row is: a group's things, or a kind's whatever group holds them, ${maxGroups} kinds at most, aligned; a group's where left out. Only beside rows.`,
            enum: [...byNames],
          },
          options: {
            description:
              "The options a tap chooses among, pills under the panel, in the order the solver tries them. With a goal, one of them has the answer for its ID: the number in figures, or the group's ID.",
            type: "array",
            items: {
              description: "An option.",
              type: "object",
              properties: {
                id: {
                  description: `The option's ID, its part "option-<id>": kebab-case, at most ${maxIdLength} characters.`,
                  type: "string",
                  pattern: optionPattern.source,
                  maxLength: maxIdLength,
                },
                label: label("The words on the pill, in the lesson's language."),
              },
              required: ["id", "label"],
              unevaluatedProperties: false,
            },
            minItems: minOptions,
            maxItems: maxOptions,
          },
        },
        required: ["things", "groups"],
        dependentRequired: { fill: ["whole"], by: ["rows"] },
        allOf: [
          {
            description: "In the mode of rows, no bar and no thing with parts.",
            if: {
              description: "A scene of rows.",
              properties: { rows: { description: "The rows." } },
              required: ["rows"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: {
              description: "No bar, and things with no parts.",
              properties: {
                things: {
                  description: "Things with no parts.",
                  additionalProperties: {
                    description: "A thing with no parts.",
                    not: {
                      description: "Parts.",
                      properties: { parts: { description: "The parts." } },
                      required: ["parts"],
                    },
                  },
                },
              },
              not: {
                description: "A bar.",
                properties: { whole: { description: "The bar." } },
                required: ["whole"],
              },
            },
          },
          {
            description: "Rows of kinds lie aligned.",
            if: {
              description: "Rows of kinds.",
              properties: { by: { description: "Of kinds.", const: "kind" } },
              required: ["by"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: {
              description: "Aligned.",
              properties: { rows: { description: "Aligned.", const: "aligned" } },
            },
          },
          {
            description: "A group's span only where the rows are spread.",
            if: {
              description: "Spread rows.",
              properties: { rows: { description: "Spread.", const: "spread" } },
              required: ["rows"],
            },
            else: {
              description: "No group's span.",
              properties: {
                groups: {
                  description: "Groups with no span.",
                  items: {
                    description: "A group with no span.",
                    not: {
                      description: "A span.",
                      properties: { span: { description: "The span." } },
                      required: ["span"],
                    },
                  },
                },
              },
            },
          },
        ],
        unevaluatedProperties: false,
      },
      operations: {
        description:
          "The operations the scene plays, by their names; a tap on an option is the scene's wherever it lays options.",
        type: "object",
        properties: {
          ...stripsOperations,
          ...pointsOperations,
          ...ratioOperations,
          ...percentOperations,
          ...plansOperations,
          ...jobOperations,
          ...doublingOperations,
          ...tenfoldOperations,
          ...leastOperations,
          ...storeOperations,
          add: {
            description:
              "The things the scene lets join a group, each pair a button under its group; a group holds at most 2 kinds with those added.",
            type: "array",
            items: {
              description: "A pair: things of a kind put into a group.",
              type: "object",
              properties: {
                to: ref("The group.", "group"),
                thing: ref("The kind of thing.", "thing"),
                most: {
                  description:
                    "The most things of the kind the pair puts into the group past those the scene gives it, a move past it refused too-many; only where nothing moves.",
                  type: "integer",
                  minimum: 1,
                  maximum: maxItems,
                },
              },
              required: ["to", "thing"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxAdds,
          },
          grow: {
            description:
              "The heads of the group that shows them may grow, by the button under it; not beside add.",
            type: "object",
            unevaluatedProperties: false,
          },
          move: {
            description:
              "The ways things may go from a group's row to another's, by a tap on a thing and one on the other row, none twice: one way, or one and its way back; or, where the scene's things are of one kind and nothing is added, any ways between its groups whose counts, times the options' choices, keep within the kind's limit of states; only in rows of groups. A group holds at most 2 kinds with those moved in; beside add, the things are of one kind and are added only to the groups they move between.",
            type: "array",
            items: {
              description: "A way: things leaving one group for another.",
              type: "object",
              properties: {
                from: ref("The group things leave.", "group"),
                to: ref("The group things join.", "group"),
              },
              required: ["from", "to"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxGroups * (maxGroups - 1),
          },
          pair: {
            description:
              "A thing of one of the two rows may be joined to a thing of the other with a line, by a tap on one and a tap on the other, no two lines crossing, or only to the one in its place; only in two rows of groups, and beside no other operation, as a thing's ID is its place in its row, which they change.",
            type: "object",
            properties: {
              by: {
                description:
                  "Which things pair: place, a thing only with the one in its place in the other row, the first with the first; any two whose line crosses no other where left out.",
                const: "place",
              },
            },
            unevaluatedProperties: false,
          },
          deal: {
            description:
              "The things may be dealt out into the holders, a round at a tap of the button under the rows: a thing for each holder in their order, from every other group that holds things, the first first, each from its row's end; the things of one kind, no fence hiding them; only in rows of groups, and beside no other operation. Its options are the parts a lesson's step marks: no tap chooses one.",
            type: "object",
            properties: {
              to: {
                description: "The holders, groups the scene gives nothing, in their order.",
                type: "array",
                items: ref("A holder.", "group"),
                minItems: 2,
                maxItems: maxHolders,
                uniqueItems: true,
              },
            },
            required: ["to"],
            unevaluatedProperties: false,
          },
          pack: {
            description:
              "The things of a group may be packed where they stand, in lines of a box's worth: a tap of the button under the rows draws a box round the next line, and one beside it takes the last box back; no thing moves. One group holds the kind, and nothing else, no fence hiding it, and fills one box at least; only in rows of groups that are aligned, and beside no other operation. Its options, as deal's, are the parts a lesson's step marks: no tap chooses one.",
            type: "object",
            properties: {
              thing: ref("The kind packed, not in packs of ten.", "thing"),
              size: {
                description: "How many things a box holds, the group's line where it gives one.",
                type: "integer",
                minimum: minSize,
                maximum: maxSize,
              },
              rest: {
                description:
                  "Whether what is left is packed too, in a last box with empty places; refused short where left out.",
                type: "boolean",
              },
            },
            required: ["thing", "size"],
            unevaluatedProperties: false,
          },
          year: {
            description:
              "Years may pass, and go back, by the two buttons under the rows, each row a person's age, a thing for each year: a year puts one more into every row at once, and one gone back takes one from each, never past the first year of the youngest; only in rows of groups, each of things of one kind no fence hides, and beside no other operation.",
            type: "object",
            properties: {
              most: {
                description:
                  "The most years on from now, a year past them refused too-many; as many as the rows hold where left out.",
                type: "integer",
                minimum: 1,
                maximum: maxYears,
              },
            },
            unevaluatedProperties: false,
          },
        },
        allOf: [
          {
            description:
              "Not add and grow together: their counts together pass the kind's limit of states.",
            not: {
              description: "Add and grow.",
              properties: {
                add: { description: "The operation add." },
                grow: { description: "The operation grow." },
              },
              required: ["add", "grow"],
            },
          },
          {
            description: "Pair beside no other operation.",
            if: {
              description: "Operations with pair.",
              properties: { pair: { description: "The operation pair." } },
              required: ["pair"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: { description: "Pair alone.", maxProperties: 1 },
          },
          {
            description: "Deal beside no other operation.",
            if: {
              description: "Operations with deal.",
              properties: { deal: { description: "The operation deal." } },
              required: ["deal"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: { description: "Deal alone.", maxProperties: 1 },
          },
          {
            description: "Pack beside no other operation.",
            if: {
              description: "Operations with pack.",
              properties: { pack: { description: "The operation pack." } },
              required: ["pack"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: { description: "Pack alone.", maxProperties: 1 },
          },
          {
            description: "Year beside no other operation.",
            if: {
              description: "Operations with year.",
              properties: { year: { description: "The operation year." } },
              required: ["year"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: { description: "Year alone.", maxProperties: 1 },
          },
          {
            description:
              "An add's most only where nothing moves: a thing moved in is told from one added by no count.",
            if: {
              description: "Operations with move.",
              properties: { move: { description: "The operation move." } },
              required: ["move"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: {
              description: "Pairs of add with no most.",
              properties: {
                add: {
                  description: "The operation add.",
                  items: {
                    description: "A pair with no most.",
                    not: {
                      description: "A most.",
                      properties: { most: { description: "The most." } },
                      required: ["most"],
                    },
                  },
                },
              },
            },
          },
        ],
        unevaluatedProperties: false,
      },
      goal: {
        description: `The goal, one, its answer read off the scene. Its key is the number, ${maxItems} at most, or the group; a state meets it where the option chosen is the answer, or, with none chosen, where the things added or the heads grown make the whole, the things moved are where the statement's moves put them, the two groups of same or every group of even-out hold as many, the group of to-reach holds its target, the rounds dealt or the boxes packed are the answer, or the years passed are those the question asks or finds.`,
        type: "object",
        properties: {
          parts: {
            ...ref(
              "How many parts the things the selection takes have, each with parts.",
              "selection",
            ),
            unevaluatedProperties: false,
          },
          "most-parts": {
            description:
              "The group whose things have the most parts, of two groups or more, each thing with parts, and no tie.",
            type: "object",
            unevaluatedProperties: false,
          },
          reach: {
            description: `How many of the thing the group takes so that the parts of every thing make the whole, one or more, within ${maxItems} things in all and ${maxHeld} a group.`,
            type: "object",
            properties: {
              thing: ref("The kind of thing added, with parts.", "thing"),
              to: ref("The group it is added to.", "group"),
            },
            required: ["thing", "to"],
            unevaluatedProperties: false,
          },
          heads: {
            description:
              "How many heads of the group are of the kind once the parts of every thing make the whole, of both kinds at least one; the grown kind where the kind is left out.",
            type: "object",
            properties: {
              in: ref("The group that shows heads.", "group"),
              of: ref("One of the heads' two kinds.", "thing"),
            },
            required: ["in"],
            unevaluatedProperties: false,
          },
          difference: {
            description:
              "By how many the things selection a takes outnumber those b takes, one or more, after the moves the statement tells: each of b paired one to one with one of a, the two sharing no thing and taking no head.",
            type: "object",
            properties: {
              a: {
                ...ref("The things that outnumber.", "selection"),
                unevaluatedProperties: false,
              },
              b: { ...ref("The things outnumbered.", "selection"), unevaluatedProperties: false },
              after: ref("The moves the statement tells before its question.", "after"),
            },
            required: ["a", "b"],
            unevaluatedProperties: false,
          },
          most: {
            description:
              "The group that holds the most things, of the kind where it names one, after the moves the statement tells, of two groups or more, and no tie.",
            type: "object",
            properties: {
              of: ref("The kind of thing counted.", "thing"),
              after: ref("The moves the statement tells before its question.", "after"),
            },
            unevaluatedProperties: false,
          },
          fewest: {
            description:
              "The group that holds the fewest things, of the kind where it names one, after the moves the statement tells, of two groups or more, and no tie.",
            type: "object",
            properties: {
              of: ref("The kind of thing counted.", "thing"),
              after: ref("The moves the statement tells before its question.", "after"),
            },
            unevaluatedProperties: false,
          },
          same: {
            description: `The fewest moves that make two groups hold as many things: things moved one at a time from the group of more, half the difference, where the scene lets them go that way and the difference is even; else things added one at a time to the group of fewer, within ${maxItems} things in all.`,
            type: "object",
            properties: {
              a: ref("A group.", "group"),
              b: ref("The other group.", "group"),
            },
            required: ["a", "b"],
            unevaluatedProperties: false,
          },
          paired: {
            description:
              "The things of the longer of two rows left with no pair once each thing of one is paired with the thing in its place in the other, column by column, as far as the shorter goes; on a scene that plays pair, of two rows that do not hold as many. A state meets it where its pairs are exactly those, with no option chosen; no option answers it.",
            type: "object",
            properties: {
              a: ref("A row, by its group.", "group"),
              b: ref("The other row, by its group.", "group"),
            },
            required: ["a", "b"],
            unevaluatedProperties: false,
          },
          "even-out": {
            description:
              "The fewest things passed that make every group of the scene hold as many of the kind, or of every thing where it names none: those each group holds past its share; of two groups or more whose things share out evenly and do not hold as many already.",
            type: "object",
            properties: { of: ref("The kind of thing counted.", "thing") },
            unevaluatedProperties: false,
          },
          "to-reach": {
            description:
              "How many more of the kind, or of any thing, the group takes to hold the target, once the moves the statement tells are made; one or more.",
            type: "object",
            properties: {
              in: ref("The group.", "group"),
              target: {
                description: "How many it is to hold.",
                type: "integer",
                minimum: 1,
                maximum: maxItems,
              },
              of: ref("The kind of thing counted.", "thing"),
              after: ref("The moves the statement tells before its question.", "after"),
            },
            required: ["in", "target"],
            unevaluatedProperties: false,
          },
          total: {
            ...ref(
              "How many things the selection takes, each group's counted once for each copy it stands for.",
              "selection",
            ),
            unevaluatedProperties: false,
          },
          "in-each": {
            description:
              "How many of the kind, or of every thing, each holder gets once they are all dealt out into as many holders a thing each round, the rest left over; as many things as holders at least.",
            type: "object",
            properties: {
              into: {
                description: "How many holders.",
                type: "integer",
                minimum: 2,
                maximum: maxSize,
              },
              of: ref("The kind of thing dealt.", "thing"),
            },
            required: ["into"],
            unevaluatedProperties: false,
          },
          groups: {
            description:
              "How many boxes of the size the things of the kind, or every thing, fill: the full ones alone, rounding down, or one more for the rest, rounding up; one box at least.",
            type: "object",
            properties: {
              size: {
                description: "How many things a box holds.",
                type: "integer",
                minimum: minSize,
                maximum: maxSize,
              },
              round: {
                description: "Down, the full boxes alone; up, a box for every thing.",
                enum: [...roundNames],
              },
              of: ref("The kind of thing.", "thing"),
            },
            required: ["size", "round"],
            unevaluatedProperties: false,
          },
          age: {
            description:
              "How old a person is, the things in their row: now, in some years or some years ago; everyone of the scene a year old at least then.",
            type: "object",
            properties: { who: ref("The person, by their group.", "group"), ...time() },
            required: ["who"],
            not: bothTimes(),
            unevaluatedProperties: false,
          },
          "age-gap": {
            description:
              "By how many years a is older than b, now, in some years or some years ago: the same at every time; a the older.",
            type: "object",
            properties: {
              a: ref("The older person, by their group.", "group"),
              b: ref("The younger person, by their group.", "group"),
              ...time(),
            },
            required: ["a", "b"],
            not: bothTimes(),
            unevaluatedProperties: false,
          },
          "sum-of-ages": {
            description:
              "What the ages of some people make together, now, in some years or some years ago, each a year older a year.",
            type: "object",
            properties: { of: ref("The people.", "people"), ...time() },
            required: ["of"],
            not: bothTimes(),
            unevaluatedProperties: false,
          },
          ...stripsGoals,
          ...pointsGoals,
          ...ratioGoals,
          ...percentGoals,
          ...plansGoals,
          ...jobGoals,
          ...doublingGoals,
          ...tenfoldGoals,
          ...leastGoals,
          ...storeGoals,
          "years-until": yearsTo("In how many years", "reaches the age", "will make"),
          "years-ago": yearsTo("How many years ago", "was the age", "made"),
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    oneOf: modeMembers.map((member) => ({
      description: `A scene that gives ${member}.`,
      properties: named([member], "The mode"),
      required: [member],
    })),
    allOf: [
      mode("bars", thingsOperationNames, goalNames),
      mode("strips", Object.keys(stripsOperations), Object.keys(stripsGoals)),
      mode("points", Object.keys(pointsOperations), Object.keys(pointsGoals)),
      mode("ratio", Object.keys(ratioOperations), Object.keys(ratioGoals)),
      mode("percent", [...Object.keys(percentOperations), "suppose"], Object.keys(percentGoals)),
      mode("plans", [...Object.keys(plansOperations), "suppose"], Object.keys(plansGoals)),
      mode("job", [...Object.keys(jobOperations), "suppose"], Object.keys(jobGoals)),
      mode("doubling", [...Object.keys(doublingOperations), "suppose"], Object.keys(doublingGoals)),
      mode(
        "tenfold",
        [...Object.keys(tenfoldOperations), "write", "suppose"],
        Object.keys(tenfoldGoals),
      ),
      mode("least", Object.keys(leastOperations), Object.keys(leastGoals)),
      mode("store", [...Object.keys(storeOperations), "suppose"], Object.keys(storeGoals)),
      {
        description: "A scene that plays move lays rows of groups.",
        if: {
          description: "A scene that plays move.",
          properties: {
            operations: {
              description: "Operations with move.",
              properties: named(thingsOperationNames, "The operation"),
              required: ["move"],
              unevaluatedProperties: false,
            },
          },
          required: ["operations"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Lays rows of groups, for things to move between.",
          properties: {
            bars: {
              description: "With rows.",
              properties: {
                ...named(["things", "groups", "whole", "fill", "rows", "options"], "The member"),
                by: { description: "Rows of groups.", const: "group" },
              },
              required: ["rows"],
              unevaluatedProperties: false,
            },
          },
        },
      },
      {
        description: "A scene that plays pair lays two rows of groups.",
        if: {
          description: "A scene that plays pair.",
          properties: {
            operations: {
              description: "Operations with pair.",
              properties: named(thingsOperationNames, "The operation"),
              required: ["pair"],
              unevaluatedProperties: false,
            },
          },
          required: ["operations"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Lays two rows of groups, for things to pair between.",
          properties: {
            bars: {
              description: "With two rows.",
              properties: {
                ...named(["things", "whole", "fill", "rows", "options"], "The member"),
                groups: { description: "Two groups.", minItems: 2, maxItems: 2 },
                by: { description: "Rows of groups.", const: "group" },
              },
              required: ["rows"],
              unevaluatedProperties: false,
            },
          },
        },
      },
      ...(["deal", "pack", "year"] as const).map((name) => ({
        description: `A scene that plays ${name} lays rows of groups.`,
        if: {
          description: `A scene that plays ${name}.`,
          properties: {
            operations: {
              description: `Operations with ${name}.`,
              properties: named(thingsOperationNames, "The operation"),
              required: [name],
              unevaluatedProperties: false,
            },
          },
          required: ["operations"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: `Lays rows of groups, to ${name}.`,
          properties: {
            bars: {
              description: "With rows of groups.",
              properties: {
                ...named(["things", "groups", "options"], "The member"),
                rows: { description: "The rows." },
                by: { description: "Rows of groups.", const: "group" },
              },
              required: ["rows"],
              unevaluatedProperties: false,
            },
          },
        },
      })),
    ],
    unevaluatedProperties: false,
    $defs: {
      strip: stripDefinition,
      headKind: headKindDefinition,
      moved: {
        description:
          "Things gone from a group to another, as many as the count: of the kind where it names one, or else the last of the group's row, its kinds in the order of their IDs.",
        type: "object",
        properties: {
          from: ref("The group they leave.", "group"),
          to: ref("The group they join.", "group"),
          count: {
            description: "How many.",
            type: "integer",
            minimum: 1,
            maximum: maxItems,
          },
          thing: ref("The kind of thing.", "thing"),
        },
        required: ["from", "to", "count"],
      },
      after: {
        description: `The moves a statement tells before its question, in its order, ${maxAfter} at most; the goal is read once they are made.`,
        type: "array",
        items: {
          description: "A move the statement tells.",
          type: "object",
          properties: {
            move: {
              ...ref("Things gone from a group to another.", "moved"),
              unevaluatedProperties: false,
            },
          },
          required: ["move"],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxAfter,
      },
      thing: {
        description: `A thing's ID: kebab-case, at most ${maxIdLength} characters.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      group: {
        description: `A group's ID: small letters and digits from a letter, at most ${maxIdLength} characters, and none of the words other parts begin with.`,
        type: "string",
        pattern: groupPattern.source,
        maxLength: maxIdLength,
        not: { description: "A word other parts begin with.", enum: [...reservedGroups] },
      },
      people: {
        description: `People whose ages are added up, each a row by its group, 2 to ${maxAges}, none twice.`,
        type: "array",
        items: ref("A person, by their group.", "group"),
        minItems: 2,
        maxItems: maxAges,
        uniqueItems: true,
      },
      part: {
        description: `A thing of a group, by its part: the group's ID and its place in the row from 1, at most ${maxIdLength + 3} characters.`,
        type: "string",
        pattern: thingPartPattern,
        maxLength: maxIdLength + 3,
      },
      selection: {
        description:
          "The things a goal reads: those of a kind, those of a group, or those of a kind in a group; every thing of the scene where it names neither.",
        type: "object",
        properties: {
          of: ref("The kind of thing.", "thing"),
          in: ref("The group.", "group"),
        },
      },
      move: {
        description:
          "A tap on an option, things put into a group or taken back, heads grown, things gone from a group to another, two things paired, rounds dealt, boxes packed or years passed; on strips, a strip cut, parts taken, a number written or supposed; on points, heads swapped or given back; on a ratio, every part of a row cut; on percents, the strip of now cut and parts of it moved; on two plans, one more who gets laid or one fewer; on a job, its strip cut and hours passed; on pieces that double, a helper put in front and two alike closed; on a point moved, shares painted; on the least there can be, a strip made longer or shorter, or all laid; on a store that is refilled, what comes in a day set and takers set apart.",
        oneOf: [
          ...stripsMoveForms,
          ...pointsMoveForms,
          ...ratioMoveForms,
          ...percentMoveForms,
          ...plansMoveForms,
          ...jobMoveForms,
          ...doublingMoveForms,
          ...tenfoldMoveForms,
          ...leastMoveForms,
          ...storeMoveForms,
          {
            description:
              "Years that pass, each one thing more in every row, or, below 0, go back, one fewer in each.",
            type: "object",
            properties: {
              year: {
                description: "How many years.",
                type: "object",
                properties: {
                  count: {
                    description: "How many, on from the time shown, or back below 0; never 0.",
                    type: "integer",
                    minimum: -maxYears,
                    maximum: maxYears,
                    not: { description: "No year.", const: 0 },
                  },
                },
                required: ["count"],
                unevaluatedProperties: false,
              },
            },
            required: ["year"],
          },
          ...(
            [
              ["deal", "Rounds dealt out, each a thing for every holder, as many as the count."],
              ["pack", "Boxes packed, each round the next line of things, as many as the count."],
            ] as const
          ).map(([name, description]) => ({
            description,
            type: "object",
            properties: {
              [name]: {
                description: "How many.",
                type: "object",
                properties: {
                  count: {
                    description: "How many.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxItems,
                  },
                },
                required: ["count"],
                unevaluatedProperties: false,
              },
            },
            required: [name],
          })),
          {
            description:
              "Two things of the two rows joined by a line, or parted where they are a pair; a thing paired leaves its pair.",
            type: "object",
            properties: {
              pair: {
                description: "The two things.",
                type: "object",
                properties: {
                  things: {
                    description: "The two things, one of each row, in either order.",
                    type: "array",
                    items: ref("A thing, by its part.", "part"),
                    minItems: 2,
                    maxItems: 2,
                    uniqueItems: true,
                  },
                },
                required: ["things"],
                unevaluatedProperties: false,
              },
            },
            required: ["pair"],
          },
          {
            description:
              "The last things of a kind added to a group taken back, as many as the count, never one the scene gave.",
            type: "object",
            properties: {
              take: {
                description: "The group, the kind and how many.",
                type: "object",
                properties: {
                  from: ref("The group.", "group"),
                  thing: ref("The kind of thing.", "thing"),
                  count: {
                    description: "How many.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxItems,
                  },
                },
                required: ["from", "thing", "count"],
                unevaluatedProperties: false,
              },
            },
            required: ["take"],
          },
          {
            description:
              "Things gone along a way the scene gives, from the end of one row to the end of the other.",
            type: "object",
            properties: {
              move: {
                ...ref("The groups, how many and the kind.", "moved"),
                unevaluatedProperties: false,
              },
            },
            required: ["move"],
          },
          {
            description: "Things of a kind put into a group, as many as the count.",
            type: "object",
            properties: {
              add: {
                description: "The group, the kind and how many.",
                type: "object",
                properties: {
                  to: ref("The group.", "group"),
                  thing: ref("The kind of thing.", "thing"),
                  count: {
                    description: "How many.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxItems,
                  },
                },
                required: ["to", "thing", "count"],
                unevaluatedProperties: false,
              },
            },
            required: ["add"],
          },
          {
            description:
              "Plain heads of a group given the grown kind's parts, as many as the count, or, below 0, the last heads grown gone back to the plain kind's.",
            type: "object",
            properties: {
              grow: {
                description: "The group and how many.",
                type: "object",
                properties: {
                  in: ref("The group that shows heads.", "group"),
                  count: {
                    description: "How many: to grow, or to go back below 0; never 0.",
                    type: "integer",
                    minimum: -maxHeads,
                    maximum: maxHeads,
                    not: { description: "No head.", const: 0 },
                  },
                },
                required: ["in", "count"],
                unevaluatedProperties: false,
              },
            },
            required: ["grow"],
          },
          {
            description: "A tap on an option: it is chosen, and the one chosen let go.",
            type: "object",
            properties: {
              choose: {
                description: "The option, by its ID.",
                type: "string",
                pattern: optionPattern.source,
                maxLength: maxIdLength,
              },
            },
            required: ["choose"],
          },
        ],
      },
      state: {
        description: "A member for what the scene plays.",
        type: "object",
        properties: {
          ...stripsStateMembers,
          ...pointsStateMembers,
          ...ratioStateMembers,
          ...percentStateMembers,
          ...plansStateMembers,
          ...jobStateMembers,
          ...doublingStateMembers,
          ...tenfoldStateMembers,
          ...leastStateMembers,
          ...storeStateMembers,
          counts: {
            description:
              "On a scene that plays add, grow or move, each group's count of each kind it holds, shows heads of or the scene lets join it.",
            type: "object",
            propertyNames: ref("A group.", "group"),
            additionalProperties: {
              description: "The group's count of each kind, by the thing's ID.",
              type: "object",
              propertyNames: ref("A kind of thing.", "thing"),
              additionalProperties: {
                description: "How many of the kind.",
                type: "integer",
                minimum: 0,
                maximum: maxItems,
              },
            },
          },
          pairs: {
            description:
              "On a scene that plays pair, each pair under its lower thing's part, the upper thing's part its value.",
            type: "object",
            propertyNames: ref("The lower thing.", "part"),
            additionalProperties: ref("The upper thing.", "part"),
          },
          dealt: {
            description: "On a scene that plays deal, how many rounds are dealt.",
            type: "integer",
            minimum: 0,
            maximum: maxItems,
          },
          packed: {
            description: "On a scene that plays pack, how many boxes are packed.",
            type: "integer",
            minimum: 0,
            maximum: maxItems,
          },
          years: {
            description: "On a scene that plays year, the years passed from now, back below 0.",
            type: "integer",
            minimum: -maxYears,
            maximum: maxYears,
          },
          chosen: {
            description:
              "On a scene that lays options and plays neither deal nor pack, the option chosen, or null where none is.",
            anyOf: [
              {
                description: "The option, by its ID.",
                type: "string",
                pattern: optionPattern.source,
                maxLength: maxIdLength,
              },
              { description: "None.", type: "null" },
            ],
          },
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: how many parts the things a selection takes have, how many of a thing a group takes to make the whole, how many heads are of a kind, by how many one selection outnumbers another, the fewest moves that make two groups hold as many, the fewest things passed that make every group hold as many, how many more a group takes, how many things in all, in each holder or how many boxes, how old a person is, how much older or what ages make together, or how many years; the group whose things have the most parts, or that holds the most or the fewest things, by its part; or the things of a row left over, by their parts.",
        oneOf: [
          {
            description:
              "How many parts, things or years, the number a scene of a mode but heads and things asks — of a point moved in its tenths or hundredths, so that no key has a point —, or how many heads of a kind make the total.",
            type: "integer",
            minimum: 1,
            maximum: maxNumber,
          },
          {
            description: "The group, by its part.",
            type: "array",
            items: {
              description:
                "The group's ID, its length held by the pattern: a form of a key gives no maxLength.",
              type: "string",
              pattern: `^[a-z][a-z0-9]{0,${maxIdLength - 1}}$`,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "The things left over, by their parts, sorted.",
            type: "array",
            items: {
              description:
                "A thing's part, its length held by the pattern: a form of a key gives no maxLength.",
              type: "string",
              pattern: `^[a-z][a-z0-9]{0,${maxIdLength - 1}}-[1-9][0-9]?$`,
            },
            minItems: 1,
            maxItems: maxItems,
            uniqueItems: true,
          },
        ],
      },
    },
  };
}
