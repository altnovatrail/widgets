// The JSON Schema 2020-12 of the kind tree: its root a scene, and under $defs a thing's ID and
// look, a node's ID, a move, a state and the form of a scene's key. It follows the conventions of
// the module format's schemas, so that a validator in Go reads it as one in JavaScript does; a
// scene that the kind refuses for a reason a schema cannot say — a level's or the group's thing the
// scene does not name, a thing two levels lay or none does, a pick past the group whose things
// stand once, a tree of more leaves than the panel lays, a node grown at the start, or one that
// grows alone, that the tree lacks, that is a leaf or whose parent is not grown, two options of one
// ID, a count none of whose options is the count, two things apart of one level, a rule of a place
// past the pick, a rule of two things of an order where the pick leaves a thing out or a thing may
// repeat, a thing beside itself or left of it, an option's thing the scene lacks, ways shown that
// the tree does not count or that miss other than one, options none or two of which show the way
// missing, a road's place the scene lacks, two roads between the same two places, a thing no road
// reaches, the end at the start, the place to pass at either, a map whose tree passes the leaves or
// the places of a walk the panel lays; of coins, a holder's coins past maxMoney, two holders or two
// goods of one ID, a goal's good the scene lacks, an option that names things, a money no value of
// the hidden coins alike makes with the coins shown, a strip a guess cannot give that value from,
// options none of which is it, a goal's holder the scene lacks, a and b one holder, two holders
// tied for the most or the least, a with no more money than b, coins paid short of the price,
// options none of which answers a goal read off the holders — may still match it. What the schema says
// of places and of a table of matches is of kinds/tree/otherSchema.ts, and of equal cases of
// kinds/tree/casesSchema.ts.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { idPattern, lookForm, lookForms, maxIdLength, maxName, pictures } from "../line/things.js";
import { casesModes } from "./casesForms.js";
import {
  casesConditions,
  casesDefs,
  casesGoals,
  casesMoveNames,
  casesMovesSchema,
  casesSchemas,
  casesState,
} from "./casesSchema.js";
import {
  coinAskNames,
  countedAsks,
  HIDDEN,
  holderLooks,
  holderMembers,
  holderPattern,
  maxCoin,
  maxCoins,
  maxCoinsIn,
  maxGoods,
  maxHolderId,
  maxHolders,
  maxKinds,
  maxMoney,
  maxPrice,
  maxTray,
  maxTrayBeside,
  reservedHolders,
  STRIP,
} from "./coins.js";
import {
  besideNeither,
  choicesGoalSchema,
  choicesSchema,
  matchesGoalSchema,
  matchesSchema,
  otherConditions,
  otherDefs,
  otherMovesSchema,
  otherState,
} from "./otherSchema.js";
import { maxPlaceId, maxRoads, maxRoute } from "./roads.js";
import { ends, maxRules, ofIs, placeIs } from "./rules.js";
import {
  askNames,
  maxBranch,
  maxFrom,
  maxInLevel,
  maxLabel,
  maxLeaves,
  maxLevels,
  maxOptions,
  maxPick,
  maxThings,
  minFrom,
  minOptions,
  minPick,
  moveNames,
  optionPattern,
  orderNames,
  ROOT,
  reservedIds,
  reservedPrefixes,
  wayNames,
} from "./scene.js";
import { maxColumns, maxTable, maxWays, minTable, TABLE } from "./table.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.14";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/tree/${at}/tree.schema.json`;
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

const thingIdSource = idPattern.source.slice(1, -1);

const orderSchema = (description: string): Schema => ({ description, enum: [...orderNames] });

/** A scene that names the members given, each by its name alone. */
const naming = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: Object.fromEntries(names.map((name) => [name, { description: `${name}.` }])),
  required: [...names],
});

/** A scene whose moves hold one of the names given. */
const playing = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: {
    moves: {
      description: `With ${names.join(" or ")}.`,
      contains: { description: `${names.join(" or ")}.`, enum: [...names] },
    },
  },
  required: ["moves"],
});

/** A list of 1 to max of the scene's things, each once. */
const thingList = (description: string, min: number, max: number, once = true): Schema => ({
  description,
  type: "array",
  items: ref("A thing of the scene.", "thing-id"),
  minItems: min,
  maxItems: max,
  ...(once ? { uniqueItems: true } : {}),
});

/** A rule of the statement: two things apart, a rule of a place, or one of two things of an order. */
const ruleSchema: Schema = {
  description: "A rule of the statement, which takes away each way that breaks it.",
  type: "object",
  oneOf: [
    {
      description: "Two things never on one branch: of two levels, or of the one group.",
      properties: { apart: thingList("The two things.", 2, 2) },
      required: ["apart"],
    },
    {
      description:
        "A thing at a place of the list, or not at it, only where a way is a list of one group's things: an end, or a place counted from 1 at the left. A list that leaves the thing out breaks at and keeps not-at.",
      properties: {
        who: ref("The thing.", "thing-id"),
        is: { description: "At the place, or not at it.", enum: [...placeIs] },
        place: {
          description: "The place: an end, or a place of the list, at most the pick.",
          oneOf: [
            { description: "An end.", enum: [...ends] },
            { description: "A place in figures.", type: "integer", minimum: 1, maximum: maxPick },
          ],
        },
      },
      required: ["who", "is", "place"],
    },
    {
      description:
        "A thing beside another, not beside it, somewhere left of it or somewhere right of it, only where a way orders every thing of one group, each once.",
      properties: {
        who: ref("The thing.", "thing-id"),
        is: { description: "How it stands to the other.", enum: [...ofIs] },
        of: ref("The other thing.", "thing-id"),
      },
      required: ["who", "is", "of"],
    },
  ],
  unevaluatedProperties: false,
};

/**
 * A thing's ID in a key, its length held by the pattern: a letter, then up to maxIdLength - 1 more
 * that end in no hyphen. A pattern with no lookahead, as Go's validator reads, cannot also keep two
 * hyphens apart; the kind gives only its leaves' IDs.
 */
const keyThing = `[a-z]([a-z0-9-]{0,${maxIdLength - 2}}[a-z0-9])?`;

/** A road of a map: between two places both ways, or one way from a place to another. */
const roadSchema: Schema = {
  description: "A road of the map, by the places it joins.",
  type: "object",
  oneOf: [
    {
      description: "A road both ways between two places.",
      properties: { between: thingList("The two places.", 2, 2) },
      required: ["between"],
    },
    {
      description: "A road one way, where the statement's arrow points, from a place to another.",
      properties: {
        from: ref("The place it leaves.", "thing-id"),
        to: ref("The place it leads to.", "thing-id"),
      },
      required: ["from", "to"],
    },
  ],
  unevaluatedProperties: false,
};

/** A goal of the tree grown. */
const grownGoal: Schema = {
  description: "A goal of the tree grown.",
  properties: {
    goal: {
      description: "grown.",
      properties: {
        ways: {
          description: "grown.",
          properties: { ask: { description: "grown.", const: "grown" } },
          required: ["ask"],
          unevaluatedProperties: false,
        },
      },
      required: ["ways"],
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
};

/** A goal of the way missing. */
const missingGoal: Schema = {
  description: "A goal of the way missing.",
  properties: {
    goal: {
      description: "missing.",
      properties: {
        ways: {
          description: "missing.",
          properties: {
            ask: { description: "missing.", const: "missing" },
            shown: { description: "shown." },
          },
          required: ["ask"],
          unevaluatedProperties: false,
        },
      },
      required: ["ways"],
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
};

/** A price: a whole number of the topic's prices. */
const price = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxPrice,
});

/** A coin's value. */
const coinValue: Schema = {
  description: "A coin's value, a disc with its number.",
  type: "integer",
  minimum: 1,
  maximum: maxCoin,
};

/**
 * An object of the members named, each by its name alone but those given what they must hold,
 * which it requires; closed at its place, as the format's schemas keep a member's object.
 */
const closed = (
  description: string,
  names: readonly string[],
  held: { readonly [name: string]: Schema },
): Schema => ({
  description,
  properties: Object.fromEntries(
    names.map((name) => [name, held[name] ?? { description: `${name}.` }]),
  ),
  required: Object.keys(held),
  unevaluatedProperties: false,
});

/** A scene whose member coins holds what is given. */
const coinsHolding = (description: string, held: { readonly [name: string]: Schema }): Schema => ({
  description,
  properties: {
    coins: closed(description, ["holders", "goods", "strip", "tray", "table"], held),
  },
  required: ["coins"],
});

/** The members a goal of coins may name. */
const coinGoalNames = ["ask", "good", "price", "total", ...holderMembers];

/** A scene with a goal of coins that asks one of what is given. */
const asking = (description: string, asks: readonly string[]): Schema => ({
  description,
  properties: {
    goal: closed(`${asks.join(" or ")}.`, ["coins"], {
      coins: closed(`${asks.join(" or ")}.`, coinGoalNames, {
        ask: { description: `${asks.join(" or ")}.`, enum: [...asks] },
      }),
    }),
  },
  required: ["goal"],
});

/** A goal of coins of the asks given: the members it requires beside ask, and those it may name. */
const coinGoal = (
  asks: readonly string[],
  required: readonly string[],
  optional: readonly string[] = [],
): Schema => ({
  description: `${asks.join(" or ")}${required.length > 0 ? `, with ${required.join(" and ")}` : ""}.`,
  properties: {
    ask: { description: `${asks.join(" or ")}.`, enum: [...asks] },
    ...Object.fromEntries(required.map((name) => [name, { description: `${name}.` }])),
  },
  required: ["ask", ...required],
  not: {
    description: "A member another ask names.",
    anyOf: coinGoalNames
      .filter((name) => name !== "ask" && !required.includes(name) && !optional.includes(name))
      .map((name) => naming(`${name}.`, [name])),
  },
});

/** A scene of coins one of whose holders has a hidden coin. */
const hiddenHeld = coinsHolding("A holder with a hidden coin.", {
  holders: {
    description: "With a hidden coin.",
    contains: closed("A holder with a hidden coin.", ["id", "look", "label", "coins"], {
      coins: {
        description: "With a hidden coin.",
        contains: { description: "A hidden coin.", const: HIDDEN },
      },
    }),
  },
});

/** A scene of coins with the tray, and one with the table of ways. */
const trayed = coinsHolding("The tray.", { tray: { description: "tray." } });
const tabled = coinsHolding("The table.", { table: { description: "table." } });

/** A line of the table: how many coins of each kind a way to pay takes. */
const lineSchema: Schema = {
  description: `A way to pay: how many coins of each kind the scene shows, the kinds biggest first, 0 where it takes none, as [3, 2] of 10 and 5; at most ${maxTrayBeside} coins, a slot of the tray each.`,
  type: "array",
  items: {
    description: "How many coins of the kind.",
    type: "integer",
    minimum: 0,
    maximum: maxTrayBeside,
  },
  minItems: 1,
  maxItems: maxColumns,
};

/** A scene of coins with a strip. */
const stripped = coinsHolding("A scene with a strip.", { strip: { description: "strip." } });

/** A holder of coins, at most as many as its look holds. */
const holderSchema: Schema = {
  description: "A holder of coins: its ID, its look, its label and its coins.",
  type: "object",
  properties: {
    id: ref('The holder\'s ID, its part "holder-<id>".', "holder-id"),
    look: {
      description: "How it looks: an open hand, a purse, a piggy bank, or no frame.",
      enum: [...holderLooks],
    },
    label: label("The words above the holder, in the module's language; none where left out."),
    coins: {
      description: `Its coins in the order they lie, a coin the part "<holder>.<place>", from 1; at most ${maxCoinsIn.hand} in a hand, ${maxCoinsIn.piggy} in a piggy bank, ${maxCoins} in a purse or with no frame; those shown make at most ${maxMoney}.`,
      type: "array",
      items: {
        description: `A coin's value, a disc with its number, or "${HIDDEN}", a hidden coin, a "${HIDDEN}" in a dashed ring.`,
        anyOf: [coinValue, { description: "A hidden coin.", const: HIDDEN }],
      },
      minItems: 1,
      maxItems: maxCoins,
    },
  },
  required: ["id", "look", "coins"],
  allOf: (["hand", "piggy"] as const).map((look) => ({
    description: `At most ${maxCoinsIn[look]} coins in a ${look === "hand" ? "hand" : "piggy bank"}.`,
    if: {
      description: `A ${look}.`,
      properties: { look: { description: `${look}.`, const: look } },
      required: ["look"],
    },
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      description: `At most ${maxCoinsIn[look]}.`,
      properties: { coins: { description: "The coins.", maxItems: maxCoinsIn[look] } },
    },
  })),
  unevaluatedProperties: false,
};

/** The mode of coins. */
const coinsSchema: Schema = {
  description:
    "In place of the things and their choices, the mode of coins: the holders of coins, the goods on the shelf with their prices, the strip of coin kinds, the tray, where the coins taken lie, biggest first, and the table of the ways to pay; the holders or the strip, one at least.",
  type: "object",
  properties: {
    holders: {
      description: `The holders, 1 to ${maxHolders}, each by an ID of its own, side by side; none where left out, the strip alone giving coins.`,
      type: "array",
      items: holderSchema,
      minItems: 1,
      maxItems: maxHolders,
    },
    goods: {
      description: `The goods on the shelf, 0 to ${maxGoods}, each by an ID of its own; none where left out.`,
      type: "array",
      items: {
        description: 'A good, its part "good-<id>", its price tag "tag-<id>".',
        type: "object",
        properties: {
          id: {
            description: `The good's ID: kebab-case, at most ${maxIdLength} characters.`,
            type: "string",
            pattern: idPattern.source,
            maxLength: maxIdLength,
          },
          picture: { description: "Its picture, of the line's set.", enum: [...pictures] },
          price: price("Its price, the number on its tag."),
        },
        required: ["id", "picture", "price"],
        unevaluatedProperties: false,
      },
      maxItems: maxGoods,
    },
    strip: {
      description: `The strip of coin kinds, each once, in the order they lie, a kind the part "${STRIP}-<value>": as many coins of each as a payment needs, where the scene plays take, and the values a guess puts on the hidden coins, where it plays guess; none where left out.`,
      type: "array",
      items: coinValue,
      minItems: 1,
      maxItems: maxKinds,
      uniqueItems: true,
    },
    tray: {
      description: `The slots of the tray, 1 to ${maxTray}, or to ${maxTrayBeside} beside the table, the most coins a payment may hold, the parts "tray" and "tray.1" …; none where left out, the coins taken shown by the rings they leave. Where take plays the strip, required: it alone bounds the coins the strip gives.`,
      type: "integer",
      minimum: 1,
      maximum: maxTrayBeside,
    },
    table: {
      description: `The lines of the table of ways, ${minTable} to ${maxTable}, one for each way to pay the goal's price at least, the part "${TABLE}", a line "way-1" …: a column for each kind of coin, at most ${maxColumns} kinds, biggest first, and in a line how many coins of each a payment kept takes; the lines in order, from the most coins of the biggest kind down. Only where the goal asks the ways and no coin is hidden; none where left out. More lines than ways keep the count from the learner.`,
      type: "integer",
      minimum: minTable,
      maximum: maxTable,
    },
  },
  anyOf: [naming("The holders.", ["holders"]), naming("The strip.", ["strip"])],
  if: {
    description: "No table.",
    not: naming("The table.", ["table"]),
  },
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: `At most ${maxTray} slots.`,
    properties: { tray: { description: "The slots.", maximum: maxTray } },
  },
  unevaluatedProperties: false,
};

/**
 * The key's form: a whole number of the search core, or read off the scene; or the leaf of the way
 * missing, or the holder of the most or the least money, by its part.
 */
const keySchema: Schema = {
  description:
    "The key of a scene, the form of the kind solver's proof: a whole number from 0 — the count of ways, the fewest taps, or a number read off the coins, the places or the matches — or unreachable; or the leaf of the one way a picture misses, by its ID, or the holder of the most or the least money, by its part; or a chance, by its fraction's two numbers.",
  oneOf: [
    ...((searchKeySchema as Schema).oneOf as Json[]),
    {
      description: "The leaf of the way missing, or the holder of the most or the least money.",
      type: "array",
      items: {
        description:
          "The leaf's ID, its things' IDs joined by dots, or the holder's part, each one's length held by the pattern: a form of a key gives no maxLength.",
        type: "string",
        anyOf: [
          {
            description: "A leaf.",
            pattern: `^${keyThing}(\\.${keyThing}){0,${maxBranch - 1}}$`,
          },
          {
            description: "A holder's part.",
            pattern: `^holder-([A-Z]|[a-z]([a-z0-9-]{0,${maxHolderId - 2}}[a-z0-9])?)$`,
          },
        ],
      },
      minItems: 1,
      maxItems: 1,
    },
    {
      description:
        "The chance a table of throws gives, a fraction's two numbers in lowest terms, as [1, 6].",
      type: "array",
      items: { description: "The part, then the whole.", type: "integer", minimum: 1 },
      minItems: 2,
      maxItems: 2,
    },
  ],
};

/** The kind's scene schema, assembled from its parts. */
export function treeSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind tree",
    description:
      "Choices step by step, the mode of ways: the choices, each level a group of things, one group a way takes two to four of, or the roads of a map a walk takes from its start to its end, and under them the tree laid from its root, a branch for each choice, its leaves the ways in order; the rules of the statement, which take ways away; the nodes grown at the start, and those that grow, where not every one does; the options a tap chooses among; what a tap plays, grow a node, grow every node of one group in an order, or choose an option; and at most one goal — how many ways there are, the one way a picture misses, or the tree grown whole. Or, in place of the things and their choices, the mode of coins: holders of coins, some hidden, goods with their prices, the strip of coin kinds and the tray, a tap taking a coin to the tray or putting a kind on the hidden coins, and the goal of the fewest coins that pay a price exactly, of the hidden coins' value, or, read off the holders' coins, of their money, the holder of the most or the least, a difference or change. Or the mode of places: two to four places filled one after another, one branch drawn for all like it, a tap opening the next place and framing the ends of one set. Or the mode of a table of matches: each team against each, a tap turning a match to its next result. Or one of the modes of equal cases: partners, every order of a few names or every throw of two dice, joined with the one an exchange makes of it; middle, cases by the middle digit or town, each of a number of ways of its own; throws, a table of two throws, its lucky cells a share of all. The root is the part \"root\"; a node the part of its branch, its things' IDs from the root joined by dots, \"bus.kite\"; a coin the part of its holder's ID and its place, \"purse.3\"; a kind of the strip \"strip-5\"; an option \"option-6\". Under $defs, a thing's ID and look, a node's ID, a holder's ID, a coin's part, a kind's part, a move and a state of the kind, and the form of a scene's key.",
    type: "object",
    properties: {
      things: {
        description: `The things of the choices, 1 to ${maxThings}, each by an ID of its own, with how it looks; each stands in one level, or in the one group.`,
        type: "object",
        propertyNames: ref("A thing's ID.", "thing-id"),
        additionalProperties: {
          description: "How the thing looks.",
          $ref: "#/$defs/thing",
          unevaluatedProperties: false,
        },
        minProperties: 1,
        maxProperties: maxThings,
      },
      levels: {
        description: `The levels of the choices, from the first a branch takes, ${maxLevels} at most: a way is one thing of each, and the tree grown whole has ${maxLeaves} leaves at most.`,
        type: "array",
        items: {
          description: "A level: its things, left to right, and its label.",
          type: "object",
          properties: {
            label: label(
              "The level's name above its things, in the module's language; none where left out.",
            ),
            things: {
              description: `The level's things, by their IDs, 1 to ${maxInLevel}, in the order their branches stand.`,
              type: "array",
              items: ref("A thing of the scene.", "thing-id"),
              minItems: 1,
              maxItems: maxInLevel,
              uniqueItems: true,
            },
          },
          required: ["things"],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxLevels,
      },
      from: {
        description: `In place of the levels, one group: its things, by their IDs, ${minFrom} to ${maxFrom}, in their order, every thing of the scene; a way takes pick of them, no thing twice on a branch but where repeat is true, and the tree grown whole in the order any has ${maxLeaves} leaves at most.`,
        type: "array",
        items: ref("A thing of the scene.", "thing-id"),
        minItems: minFrom,
        maxItems: maxFrom,
        uniqueItems: true,
      },
      pick: {
        description: `With from, how many of its things a way takes, ${minPick} to ${maxPick}, at most as many as it holds but where repeat is true.`,
        type: "integer",
        minimum: minPick,
        maximum: maxPick,
      },
      repeat: {
        description:
          "With from, whether a thing may stand on a branch more than once, as a digit of a lock does: a node grows every thing of from, under after its own again and those after it; false where left out.",
        type: "boolean",
      },
      ways: {
        description:
          "With from, what a way is: sets, its things whatever their order, so that a leaf whose things a leaf above it holds is the same way and counts as none; lists, its things in their order.",
        enum: [...wayNames],
      },
      order: orderSchema(
        "With from, the order the tree starts in: any, a node grows every thing its branch lacks; after, only those after its own in from's order. any where left out.",
      ),
      roads: {
        description: `In place of the levels or one group, the roads of a map, 1 to ${maxRoads}, in the order a node lays the places they lead to; no two between the same two places. Every thing of the scene is a place a road reaches, by an ID of at most ${maxPlaceId} characters. A node grows the places a road leads on to that its branch has not passed, and a branch ends at the end or where no road leads on: the tree of every walk that passes no place twice, the start the root's one child, ${maxLeaves} leaves at most, a branch of ${maxRoute} places at most. A way is a leaf at the end that passed via.`,
        type: "array",
        items: roadSchema,
        minItems: 1,
        maxItems: maxRoads,
      },
      start: ref("With the roads, the place a walk starts at.", "thing-id"),
      end: ref("With the roads, the place a walk ends at, other than the start.", "thing-id"),
      via: ref(
        "With the roads, a place a way must pass, other than the start and the end; none where left out.",
        "thing-id",
      ),
      rules: {
        description: `The statement's rules, 1 to ${maxRules}, in the forms of the topic's solver: a way that breaks one is taken away from the ways counted. Two things apart, of any scene; a rule of a place only where a way is a list of one group's things; a rule of two things of an order only where a way orders every thing of the group once, lists of a pick of all of them with no repeat. The drawing shows none.`,
        type: "array",
        items: ruleSchema,
        minItems: 1,
        maxItems: maxRules,
      },
      grown: {
        description: `The nodes grown at the start, each a node of the tree in the scene's order whose parent is grown too, none a leaf: ["${ROOT}"] where left out, [] for the root alone.`,
        type: "array",
        items: ref("A node.", "node-id"),
        uniqueItems: true,
      },
      grows: {
        description:
          "The nodes alone that grow may grow, with those grown at the start all the tree that is ever drawn, by which the panel keeps its rows: each a node of the tree in the scene's order not grown at the start, whose parent is grown or among them, none a leaf; every node may grow where left out. With grow, never beside grow-all, or on a scene that plays nothing, whose pen draws them.",
        type: "array",
        items: ref("A node.", "node-id"),
        minItems: 1,
        uniqueItems: true,
      },
      ticks: {
        description:
          "Whether a tick cell stands beside each leaf, for the pen's ticks and crosses; none where left out. It changes no rule.",
        type: "boolean",
      },
      options: {
        description:
          "The options a tap chooses among, pills under the tree, in the order the solver tries them. With a goal that counts, one of them has the count for its ID, in figures.",
        type: "array",
        items: {
          description: "An option.",
          type: "object",
          properties: {
            id: {
              description: `The option's ID, its part "option-<id>": kebab-case, at most ${maxIdLength} characters, or a capital letter, a holder's that answers.`,
              type: "string",
              pattern: optionPattern.source,
              maxLength: maxIdLength,
            },
            label: label("The words on the pill, in the lesson's language."),
            things: thingList(
              `The things the option's picture shows, 1 to ${maxBranch}: a way, or what a trap shows in its place; each once, but where a thing may repeat. With a goal of the way missing, one option alone shows it.`,
              1,
              maxBranch,
              false,
            ),
          },
          required: ["id", "label"],
          unevaluatedProperties: false,
        },
        minItems: minOptions,
        maxItems: maxOptions,
      },
      coins: coinsSchema,
      choices: choicesSchema,
      matches: matchesSchema,
      ...casesSchemas,
      moves: {
        description:
          "What a tap plays: grow, a tap on a node laid lays its children, of the nodes grows names alone where the scene gives it; grow-all, only with from, every node grown in an order, as a fork's option lays the tree; take, only with coins, a tap on a coin or a kind of the strip takes one of its value to the tray; guess, only with a strip and a hidden coin, never beside take, a tap on a kind of the strip puts its value on every hidden coin; keep, only with the table, the tray and take, a tap on its button keeps the tray's payment as a line of the table and empties the tray; suppose, only with the tray, at most four kinds of coins and a goal of the ways to pay, a line laid on the tray as a fork's option has it, whether or not the holders have its coins; open, only with choices, a tap on the button opens the next place; same, only with choices where every one of two or three places has the same, each used up, a tap on the button frames the ends of one set; suppose beside choices, the ends counted as a fork's option has it; turn, only with matches, a tap on a match gives it its next result; lay, only with matches, a whole table laid as a fork's option has it; choose, a tap on an option; of equal cases, each mode its own, which only it plays: of partners swap, a tap joins a card with its partner, and all, a button joins every one; of the middle case, a tap opens a case, and ends, a tap writes how many choices its ends have; of throws lucky, a tap marks a cell, and sum, every cell of one sum, as a lesson's view has it; and of each suppose, the cases counted as a fork's option has it; none where left out, a scene only to look at and mark with the pen.",
        type: "array",
        items: { description: "A move.", enum: [...moveNames, ...casesMoveNames] },
        minItems: 1,
        maxItems: moveNames.length,
        uniqueItems: true,
      },
      goal: {
        description:
          "The goal, one: of ways, how many ways there are, read off the scene, met where the option chosen is the count, or the tree grown, whole or every node grows names, the fewest taps that grow it; of coins, the fewest coins that pay a price exactly, how many ways pay it, the hidden coins' value, or, read off the holders' coins, their money, the holder of the most or the least, a difference or change.",
        type: "object",
        properties: {
          choices: choicesGoalSchema,
          matches: matchesGoalSchema,
          ...casesGoals,
          coins: {
            description:
              "What the goal asks of the coins, and what it names: of fewest, ways and missing a good's price, or of fewest and ways a price of its own, of missing a total, one; of total the holder it counts, or none for all; of difference a and b; of change the good and the holder that pays.",
            type: "object",
            properties: {
              ask: {
                description: `fewest, the fewest coins from the holders and the strip that pay the price exactly, the fewest taps by the search, met where the tray's money is the price, only where the scene plays take; ways, how many ways there are to pay the price exactly, two that take as many coins of each kind one way, read off the scene, 1 to ${maxWays}, met where the option chosen is the count or, with none chosen and keep played, where the table holds every way, only where no coin is hidden; missing, the value of the hidden coins, all alike, that makes the money with the coins shown, read off the scene, met where the option chosen is it or, with none chosen, where the guess is it, only where a holder has a hidden coin and the scene plays guess or choose. Read off the holders' coins, only where the scene has holders and no coin is hidden, each met where the option chosen answers, its ID the number in figures or the holder's: total, the money of the holder in, or of every holder; most and least, the holder of the most or the least money, over two holders at least, one alone; difference, how much more money a has than b; change, what all the coins of the holder paid get back for the good, they making its price at least, met too, where no option is chosen and the scene plays take, by the tray, whose coins added to the price make the money paid.`,
                enum: [...coinAskNames],
              },
              good: {
                description: "The good whose price is paid, by its ID.",
                type: "string",
                pattern: idPattern.source,
                maxLength: maxIdLength,
              },
              price: price("With fewest and ways, the price, where the goal names no good."),
              total: price("With missing, what all the coins make, where the goal names no good."),
              in: ref(
                "With total, the holder it counts; every holder where left out.",
                "holder-id",
              ),
              a: ref("With difference, the holder with more money.", "holder-id"),
              b: ref("With difference, the holder with less money, other than a.", "holder-id"),
              paid: ref(
                "With change, the holder all of whose coins pay for the good.",
                "holder-id",
              ),
            },
            required: ["ask"],
            oneOf: [
              coinGoal(["fewest", "ways"], ["good"]),
              coinGoal(["fewest", "ways"], ["price"]),
              coinGoal(["missing"], ["good"]),
              coinGoal(["missing"], ["total"]),
              coinGoal(["total"], [], ["in"]),
              coinGoal(["most", "least"], []),
              coinGoal(["difference"], ["a", "b"]),
              coinGoal(["change"], ["good", "paid"]),
            ],
            unevaluatedProperties: false,
          },
          ways: {
            description: "What the goal asks of the ways.",
            type: "object",
            properties: {
              ask: {
                description:
                  "count, how many ways, one thing of each level, the sets or lists of one group, the rules kept, or the walks on the roads; grown, every node with children grown in the state's order, or every one of grows where the scene names them, only where the scene plays grow or grow-all; missing, the one way the ways shown lack, met where the option chosen shows it.",
                enum: [...askNames],
              },
              shown: {
                description: `With missing alone, the ways a picture shows, by their leaves, 1 to ${maxLeaves - 1}: each a way the tree counts, every one of them but one.`,
                type: "array",
                items: ref("A leaf.", "node-id"),
                minItems: 1,
                maxItems: maxLeaves - 1,
                uniqueItems: true,
              },
            },
            required: ["ask"],
            if: {
              description: "missing.",
              properties: { ask: { description: "missing.", const: "missing" } },
              required: ["ask"],
            },
            // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
            then: {
              description: "The ways shown.",
              properties: { shown: { description: "shown." } },
              required: ["shown"],
            },
            else: {
              description: "No ways shown.",
              not: {
                description: "The ways shown.",
                properties: { shown: { description: "shown." } },
                required: ["shown"],
              },
            },
            unevaluatedProperties: false,
          },
        },
        oneOf: [
          naming("Of ways.", ["ways"]),
          naming("Of coins.", ["coins"]),
          naming("Of places.", ["choices"]),
          naming("Of matches.", ["matches"]),
          ...casesModes.map((mode) => naming(`Of ${mode}.`, [mode])),
        ],
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      naming("A scene of levels.", ["things", "levels"]),
      naming("A scene of one group.", ["things", "from", "pick", "ways"]),
      naming("A scene of roads.", ["things", "roads", "start", "end"]),
      naming("A scene of coins.", ["coins"]),
      naming("A scene of places.", ["choices"]),
      naming("A scene of matches.", ["things", "matches"]),
      ...casesModes.map((mode) => naming(`A scene of ${mode}.`, [mode])),
    ],
    not: {
      description: "Two of the choices together.",
      anyOf: [
        naming("The levels and one group.", ["levels", "from"]),
        naming("The levels and the roads.", ["levels", "roads"]),
        naming("One group and the roads.", ["from", "roads"]),
        naming("The things and the coins.", ["things", "coins"]),
        naming("The places and the matches.", ["choices", "matches"]),
        ...besideNeither.flatMap((name) => [
          naming(`The places and ${name}.`, ["choices", name]),
          naming(`The matches and ${name}.`, ["matches", name]),
        ]),
      ],
    },
    dependentRequired: {
      pick: ["from"],
      repeat: ["from"],
      ways: ["from"],
      order: ["from"],
      start: ["roads"],
      end: ["roads"],
      via: ["roads"],
      grown: ["things"],
      grows: ["things"],
      ticks: ["things"],
      rules: ["things"],
    },
    allOf: [
      {
        description: "take only beside coins.",
        if: playing("A scene that plays take.", ["take"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: naming("Coins.", ["coins"]),
      },
      {
        description: "grow only beside things.",
        if: playing("A scene that plays grow.", ["grow"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: naming("Things.", ["things"]),
      },
      {
        description:
          "grows beside moves only where the scene plays grow, never beside grow-all; and where it plays nothing.",
        if: naming("The nodes that grow and the moves.", ["grows", "moves"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          ...playing("A scene that plays grow.", ["grow"]),
          not: playing("A scene that plays grow-all.", ["grow-all"]),
        },
      },
      {
        description: "A goal of coins only beside coins.",
        if: {
          description: "A goal of coins.",
          properties: { goal: { ...naming("Of coins.", ["coins"]), unevaluatedProperties: false } },
          required: ["goal"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: naming("Coins.", ["coins"]),
      },
      {
        description: "fewest only where the scene plays take.",
        if: asking("A goal of the fewest coins.", ["fewest"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: playing("A scene that plays take.", ["take"]),
      },
      {
        description:
          "missing only where a holder has a hidden coin and the scene plays guess or choose, which answer it.",
        if: asking("A goal of the hidden coins' value.", ["missing"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "A hidden coin, and guess or choose played.",
          allOf: [hiddenHeld, playing("A scene that plays guess or choose.", ["guess", "choose"])],
        },
      },
      {
        description:
          "A goal read off the holders' coins only where the scene has holders and no coin is hidden.",
        if: asking("A goal read off the holders' coins.", countedAsks),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Holders, and no coin hidden.",
          ...coinsHolding("Holders.", { holders: { description: "holders." } }),
          not: hiddenHeld,
        },
      },
      {
        description: "most and least only over two holders at least.",
        if: asking("A goal of the most or the least money.", ["most", "least"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: coinsHolding("Two holders at least.", {
          holders: { description: "Two at least.", minItems: 2 },
        }),
      },
      {
        description: "guess only beside a strip and a hidden coin, and never beside take.",
        if: playing("A scene that plays guess.", ["guess"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "A strip and a hidden coin, and no take.",
          allOf: [stripped, hiddenHeld],
          not: playing("A scene that plays take.", ["take"]),
        },
      },
      {
        description: "The tray, where take plays the strip.",
        if: {
          description: "A strip, and take played.",
          allOf: [stripped, playing("A scene that plays take.", ["take"])],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: trayed,
      },
      {
        description: "The table of ways only where the goal asks them.",
        if: tabled,
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: asking("A goal of the ways to pay.", ["ways"]),
      },
      {
        description: "The ways to pay asked only where no coin is hidden.",
        if: asking("A goal of the ways to pay.", ["ways"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: { description: "No hidden coin.", not: hiddenHeld },
      },
      {
        description: "keep only beside the table, the tray and take.",
        if: playing("A scene that plays keep.", ["keep"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The table, the tray and take.",
          allOf: [tabled, trayed, playing("A scene that plays take.", ["take"])],
        },
      },
      {
        description:
          "suppose only beside the tray, where the goal asks the ways, or beside places or equal cases.",
        if: {
          ...playing("A scene that plays suppose.", ["suppose"]),
          not: {
            description: "Places or equal cases.",
            anyOf: ["choices", ...casesModes].map((mode) => naming(`${mode}.`, [mode])),
          },
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The tray and a goal of the ways to pay.",
          allOf: [trayed, asking("A goal of the ways to pay.", ["ways"])],
        },
      },
      {
        description: "A goal of ways only beside things.",
        if: {
          description: "A goal of ways.",
          properties: { goal: { ...naming("Of ways.", ["ways"]), unevaluatedProperties: false } },
          required: ["goal"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: naming("Things.", ["things"]),
      },
      {
        description: `Beside the roads, places of IDs of at most ${maxPlaceId} characters, no rules and no way missing.`,
        if: naming("A scene of roads.", ["roads"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Places, no rules and no way missing.",
          properties: {
            things: {
              description: "Places.",
              propertyNames: {
                description: `A place's ID, at most ${maxPlaceId} characters.`,
                maxLength: maxPlaceId,
              },
            },
          },
          not: {
            description: "Rules or the way missing.",
            anyOf: [naming("Rules.", ["rules"]), missingGoal],
          },
        },
      },
      {
        description: "A rule of a list's places only where a way is a list of one group's things.",
        if: {
          description: "A scene with a rule of a list's places.",
          properties: {
            rules: {
              description: "With a rule of a list's places.",
              contains: {
                description: "A rule of a list's places.",
                properties: Object.fromEntries(
                  ["who", "is", "place", "of"].map((name) => [name, { description: `${name}.` }]),
                ),
                required: ["who"],
                unevaluatedProperties: false,
              },
            },
          },
          required: ["rules"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "One group in lists.",
          properties: {
            from: { description: "from." },
            ways: { description: "lists.", const: "lists" },
          },
          required: ["from", "ways"],
        },
      },
      {
        description: "grow-all only where the scene has one group.",
        if: playing("A scene that plays grow-all.", ["grow-all"]),
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: naming("One group.", ["from"]),
      },
      {
        description: "choose only where the scene lays options.",
        if: {
          description: "A scene that plays choose.",
          properties: {
            moves: {
              description: "With choose.",
              contains: { description: "choose.", const: "choose" },
            },
          },
          required: ["moves"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Options.",
          properties: { options: { description: "The options." } },
          required: ["options"],
        },
      },
      {
        description: "grown asked only where the scene plays grow or grow-all.",
        if: grownGoal,
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: playing("A scene that plays grow or grow-all.", ["grow", "grow-all"]),
      },
      ...otherConditions,
      ...casesConditions([...besideNeither, "choices", "matches", "options"]),
    ],
    unevaluatedProperties: false,
    $defs: {
      "thing-id": {
        description: `A thing's ID: kebab-case, at most ${maxIdLength} characters, and none of the words other parts are or begin with.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
        not: {
          description: "A word another part is or begins with.",
          anyOf: [
            { description: "The root or the group.", enum: [...reservedIds] },
            {
              description: "A level's group or an option.",
              pattern: `^(${reservedPrefixes.map((prefix) => prefix.slice(0, -1)).join("|")})-`,
            },
          ],
        },
      },
      thing: {
        description:
          "How a thing looks: a picture of the line's set, with a name where it is a friend; a name tag alone; a shape of a colour; a bead, a colour alone; or a card with a number in figures or in dots, as a digit card a number is laid from.",
        oneOf: [
          ...lookForms(pictures),
          {
            ...lookForm(
              "A name tag, where the task gives the thing no picture.",
              {
                name: {
                  description:
                    'The name on the tag, in the module\'s language, as "Ada", not only spaces.',
                  type: "string",
                  minLength: 1,
                  maxLength: maxName,
                  pattern: "\\S",
                },
              },
              ["name"],
            ),
            maxProperties: 1,
          },
        ],
      },
      "node-id": {
        description: `A node's ID, its part: "${ROOT}", or the things of its branch from the root joined by dots, at most ${maxBranch}, or on roads the places of a walk, at most ${maxRoute}.`,
        type: "string",
        pattern: `^(${ROOT}|${thingIdSource}(\\.${thingIdSource}){0,${maxRoute - 1}})$`,
        maxLength: Math.max(maxBranch * (maxIdLength + 1), maxRoute * (maxPlaceId + 1)) - 1,
      },
      "holder-id": {
        description: `A holder's ID: a capital letter of the statement, or kebab-case of at most ${maxHolderId} characters, neither ${reservedHolders.join(" nor ")}.`,
        type: "string",
        pattern: holderPattern.source,
        maxLength: maxHolderId,
        not: { description: "The tray or the strip.", enum: [...reservedHolders] },
      },
      "coin-part": {
        description:
          "A coin's part: its holder's ID, a dot and its place in the holder in figures, from 1.",
        type: "string",
        pattern: `^(${holderPattern.source.slice(1, -1)})\\.([1-9]|1[0-9]|20)$`,
        maxLength: maxHolderId + 3,
        not: {
          description: "A slot of the tray, or of the strip.",
          pattern: `^(${reservedHolders.join("|")})\\.`,
        },
      },
      "kind-part": {
        description: `A kind's part on the strip: "${STRIP}-" and its value.`,
        type: "string",
        pattern: `^${STRIP}-[1-9][0-9]{0,${String(maxCoin).length - 1}}$`,
        maxLength: STRIP.length + 1 + String(maxCoin).length,
      },
      line: lineSchema,
      ...otherDefs,
      ...casesDefs,
      move: {
        description:
          "A tap on a node, which grows it; every node of one group grown in an order; a tap on a coin or a kind of the strip, which takes one of its value; a kind put on the hidden coins; the tray's payment kept as a line of the table; a line supposed on the tray, or a way to count the ends of the places; the next place opened; the ends of one set framed; a match given its next result; a table of matches laid whole; a tap on a card, a case, a number or a cell of equal cases; or a tap on an option, which chooses it.",
        oneOf: [
          {
            description:
              "A tap on a coin of a holder, or on a kind of the strip: one coin of its value is taken to the tray.",
            type: "object",
            properties: {
              take: {
                description: "The coin, or the kind, by its part.",
                anyOf: [
                  ref("A coin of a holder.", "coin-part"),
                  ref("A kind of the strip.", "kind-part"),
                ],
              },
            },
            required: ["take"],
          },
          {
            description:
              "A tap on a kind of the strip: its value is put on every hidden coin, and the guess before let go; the kind on them already let go.",
            type: "object",
            properties: { guess: coinValue },
            required: ["guess"],
          },
          {
            description:
              "A tap on the button that keeps the tray's payment: it is written as a line of the table, and the tray is emptied.",
            type: "object",
            properties: { keep: { description: "True, the move alone.", const: true } },
            required: ["keep"],
          },
          {
            description:
              "A line laid on the tray in place of the coins there, or the ends of the places or the equal cases counted, as a fork's option has it; the one there already let go.",
            type: "object",
            properties: {
              suppose: {
                description: "The line, or on places and equal cases the way they are counted.",
                anyOf: [ref("The line.", "line"), ref("The way they are counted.", "claim")],
              },
            },
            required: ["suppose"],
          },
          ...otherMovesSchema,
          ...casesMovesSchema,
          {
            description: "A tap on a node laid and not grown: its children are laid.",
            type: "object",
            properties: { grow: ref("The node, by its ID.", "node-id") },
            required: ["grow"],
          },
          {
            description:
              "Every node grown, the tree laid anew in the order named, as a fork's option lays it.",
            type: "object",
            properties: {
              "grow-all": {
                description: "The order.",
                type: "object",
                properties: {
                  order: orderSchema("The order the tree is laid in; the scene's where left out."),
                },
                unevaluatedProperties: false,
              },
            },
            required: ["grow-all"],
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
          grown: {
            description:
              "On a scene that plays grow or grow-all, the nodes grown, sorted by UTF-16 code units, so that two orders of taps give one JSON.",
            type: "array",
            items: ref("A node.", "node-id"),
            uniqueItems: true,
          },
          order: orderSchema("On a scene that plays grow-all, the order the tree is laid in."),
          taken: {
            description:
              "On a scene that plays take, the coins taken, by their holder's ID in the scene's order, then the strip's, a holder with none left out, each list biggest first, so that one payment in any order of taps is one JSON.",
            type: "object",
            propertyNames: {
              description: "A holder, or the strip.",
              anyOf: [ref("A holder.", "holder-id"), { description: "The strip.", const: STRIP }],
            },
            additionalProperties: {
              description: "The values taken from the holder, biggest first.",
              type: "array",
              items: coinValue,
              minItems: 1,
              maxItems: maxCoins,
            },
          },
          kept: {
            description:
              "On a scene that plays keep, the ways kept, each once, from the most coins of the biggest kind down, so that two orders of keeping them give one JSON.",
            type: "array",
            items: ref("A line.", "line"),
            maxItems: maxTable,
            uniqueItems: true,
          },
          supposed: {
            description:
              "On a scene that plays suppose, the line supposed on the tray, none beside coins taken, or on places and equal cases the way they are counted; or null.",
            anyOf: [
              ref("The line.", "line"),
              ref("The way the ends are counted.", "claim"),
              { description: "None.", type: "null" },
            ],
          },
          ...otherState,
          ...casesState,
          guess: {
            description: "On a scene that plays guess, the value on the hidden coins, or null.",
            anyOf: [coinValue, { description: "None.", type: "null" }],
          },
          chosen: {
            description: "On a scene that plays choose, the option chosen, or null where none is.",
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
      key: keySchema,
    },
  };
}
