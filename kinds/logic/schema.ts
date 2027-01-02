// The JSON Schema 2020-12 of the kind logic: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — groups of different sizes, an option of the list
// the goal asks about on three, an ID in both groups, a pair given or a clue of a name or a thing
// the groups lack, a thing given twice, a clue's ID twice, a clue of a table's form on a row or of
// a row's on a table, a place past the row, a box of members of two groups or of a member the
// groups lack, a clue of two things of one list, the slots of the box's own group to fill, a goal
// of a member the groups lack or of the other's form, clues no match fits, a teller a sentence, a
// set or the box names that the scene lacks, a sentence about a prize none hides, sentences no
// world fits, a condition its name always or never meets, a name to suppose that the scene gives or
// lacks, a count of true sentences past all but two of the tellers, and a box that lacks the answer
// — may still match it. Cards of creatures take the
// definitions of a sign and of a condition of the kind cards, under names of this schema's own.
import { untoldKeySchema } from "../../cores/constraints.js";
import type { Json } from "../../cores/kind.js";
import { maxSigns } from "../cards/scene.js";
import { conditionSchema, type SignDefs, signIdSchema, signSchema } from "../cards/schema.js";
import { clueIdSchema } from "../line/clues.js";
import { idPattern, lookForms, maxIdLength, maxName, maxWords, pictures } from "../line/things.js";
import { caseAtSchema, largestSum } from "./heard.js";
import { goalsAlone, type PictureName, pictureNames, schemaAlone } from "./pictures.js";
import {
  conditionForm,
  consequence,
  countPattern,
  joinedForms,
  maxBox,
  maxCards,
  maxClues,
  maxMembers,
  maxSecond,
  maxThingWords,
  maxThird,
  minClues,
  minMembers,
  NONE,
  placeForms,
  rowForms,
  tableForms,
  wordIds,
} from "./scene.js";
import { answers } from "./ties.js";
import {
  HALF_TRUE,
  joints,
  maxHalf,
  maxHalfTellers,
  maxRule,
  maxSentence,
  maxTellers,
  minTellers,
  neighbourTerms,
  prizeAt,
  prizeHere,
  sorts,
  TRUE_COUNT,
  tellerLooks,
  truthRules,
} from "./truth.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.15";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/logic/${at}/logic.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const nameText = (description: string): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: maxName,
  pattern: "\\S",
});

// The box holds the word where the scene's words name it, and only there.
const wordInBox = (word: string): Schema[] => {
  const naming: Schema = {
    description: `Words that do not name "${word}".`,
    propertyNames: { description: "Another ID.", not: { const: word } },
  };
  const holding: Schema = {
    description: `Holding "${word}".`,
    contains: { description: "The word.", const: word },
  };
  return [
    {
      description: `The row of options holds "${word}" where the scene's words name it.`,
      not: {
        description: "Words that name it beside a box without it.",
        properties: {
          words: { description: "Words that name it.", not: naming },
          box: { description: "A box without it.", not: holding },
        },
        required: ["words"],
      },
    },
    {
      description: `The row of options holds "${word}" only where the scene's words name it.`,
      not: {
        description: "A box that holds it beside words that do not name it.",
        properties: { box: holding, words: naming },
        required: ["box"],
      },
    },
  ];
};

const clueId = ref(
  "The clue's ID, which a step of the derivation, the bar and a hint name it by.",
  "clue-id",
);

const clue = (
  form: string,
  description: string,
  member: Schema,
  subject: readonly [member: string, description: string] = ["who", "The name, by its ID."],
): Schema => ({
  description,
  type: "object",
  properties: {
    id: clueId,
    [subject[0]]: ref(subject[1], "member-id"),
    [form]: member,
  },
  required: ["id", subject[0], form],
});

/** A clue of two things, each of a list of its own, which names nobody. */
const joined = (form: string, description: string): Schema =>
  clue(form, description, ref("The thing of another list, by its ID.", "member-id"), [
    "thing",
    "A thing of any list, by its ID.",
  ]);

/** One of several things, from two of them to all but one. */
const several: Schema = {
  description: "The things, by their IDs, on several lists all of one.",
  type: "array",
  items: ref("A thing, by its ID.", "member-id"),
  minItems: 2,
  maxItems: maxMembers - 1,
  uniqueItems: true,
};

/** What a condition says of a name, or gives it: one form of a table's or of a row's. */
const placing = (description: string): Schema => {
  const said = (form: string, member: Schema): Schema => ({
    description: `"${form}".`,
    type: "object",
    properties: { who: ref("The name, by its ID.", "member-id"), [form]: member },
    required: ["who", form],
  });
  return {
    description,
    oneOf: [
      said("has", ref("The thing it has, by its ID.", "member-id")),
      said("not", ref("The thing it has not, by its ID.", "member-id")),
      said("one-of", several),
      ...placeForms.map((form) => said(form, places("The places, by their numbers."))),
    ],
    unevaluatedProperties: false,
  };
};

const places = (description: string): Schema => ({
  description,
  type: "array",
  items: ref("A place, by its number.", "place"),
  minItems: 1,
  maxItems: maxMembers,
  uniqueItems: true,
});

const sentence = (description: string, max = maxSentence): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength: max,
  pattern: "\\S",
});

/** A form of what a sentence says: its members, every one required. */
const saying = (description: string, properties: Schema): Schema => ({
  description,
  type: "object",
  properties,
  required: Object.keys(properties),
});

/** Any of the members present. */
const present = (description: string, members: readonly string[]): Schema => ({
  description,
  anyOf: members.map((name) => ({
    description: `"${name}".`,
    properties: { [name]: { description: `The member ${name}.` } },
    required: [name],
  })),
});

/** The names under $defs of a sign's and a value's ID and of a condition of signs. */
const signDefs: SignDefs = { name: "sign-id", condition: "condition" };

/** A clue of the forms, one of them in the condition of an "if", or in what it gives, too. */
const clueOf = (description: string, forms: readonly string[]): Schema => {
  const inside = (member: string): Schema => ({
    description: `A form of them in "${member}".`,
    properties: { [member]: present("One of the forms.", forms) },
    required: [member],
  });
  return {
    description,
    anyOf: [present(description, forms), ...[conditionForm, consequence].map(inside)],
  };
};

/** Cards of creatures as what, whose members are its cards. */
const cardsWhat = (description: string): Schema => ({
  ...present(description, ["cards"]),
  not: { description: "Things.", type: "array" },
});

/** On things or on cards, the table's goal and a box with no card of a number, and no clue of other forms. */
const tableOf = (description: string, what: Schema, others: readonly string[]): Schema => ({
  description,
  properties: {
    who: { description: "The names." },
    what,
    clues: {
      description: "No clue of other forms.",
      items: { description: "A clue.", not: clueOf("A clue of another form.", others) },
    },
    goal: {
      description: "No goal of a row.",
      properties: {
        match: {
          description: "A question of a table.",
          not: present("A question of a row.", ["at", "place-of"]),
        },
      },
      unevaluatedProperties: false,
    },
    box: {
      description: "No card of a number.",
      items: {
        description: "An item.",
        not: { description: "A card.", type: "string", pattern: countPattern.source },
      },
    },
  },
  required: ["who", "what", "clues", "box"],
  not: present("Tellers, or a picture of its own.", ["truth", ...pictureNames]),
});

/** The goals a picture of its own alone asks. */
const ownGoals = (name: PictureName): readonly string[] => Object.keys(schemaAlone(name).goals);

/** Tellers, with none of the members of a match. */
const tellersAlone: Schema = {
  description: "Tellers, with a goal of tellers, and no name, thing, clue or slot.",
  properties: {
    truth: { description: "The tellers." },
    operations: {
      description: "No slot to fill.",
      not: present("Slots to fill.", ["fill"]),
    },
    goal: {
      description: "No goal of a match or of a picture of its own.",
      not: present("A goal of either.", ["match", ...pictureNames.flatMap(ownGoals)]),
    },
    box: { description: "The row of options." },
  },
  required: ["truth", "box"],
  not: present("A member of a match, or a picture of its own.", [
    "who",
    "what",
    "second",
    "third",
    "given",
    "clues",
    ...pictureNames,
  ]),
};

/** A picture of its own, which stands beside its goal alone. */
const aloneScene = (name: PictureName, description: string): Schema => ({
  description,
  properties: {
    [name]: { description: "The picture." },
    goal: {
      description: "A goal of it.",
      properties: Object.fromEntries(
        goalsAlone(name).map((goal) => [goal, { description: "The goal." }]),
      ),
      unevaluatedProperties: false,
    },
  },
  required: [name],
  not: present("Any other member.", [
    "who",
    "what",
    "second",
    "third",
    "given",
    "clues",
    "truth",
    "table",
    "words",
    "box",
    "operations",
    ...pictureNames.filter((other) => other !== name),
  ]),
});

/** What a branch asks of a part that the scene's own schema closes. */
const part = (description: string, asked: Schema): Schema => ({ description, allOf: [asked] });

/**
 * Where each teller says two sentences, one of them true, those of a prize alone, and no liar or
 * knight to ask of; under any other rule one sentence of each teller.
 */
const halfTrue: Schema = {
  description:
    "Under the rule that each teller says one true thing and one false, two sentences of a teller or none, a prize hidden and no goal of liars or knights; under any other, or with no tellers, one sentence of each.",
  oneOf: [
    {
      description: "One true and one false of each teller.",
      properties: {
        truth: part("Tellers of two sentences.", {
          properties: {
            rule: part("The rule.", {
              properties: { is: { description: "Half true.", const: HALF_TRUE } },
              required: ["is"],
            }),
            tellers: {
              description: "Tellers of two sentences or none, one at least of two.",
              type: "array",
              maxItems: maxHalfTellers,
              items: {
                description: "A teller.",
                not: present("One sentence.", ["text", "says"]),
              },
              contains: present("A teller who speaks.", ["sentences"]),
            },
            prize: { description: "What is hidden." },
          },
          required: ["rule", "prize"],
        }),
        goal: {
          description: "Where the prize is.",
          not: present("Liars or knights.", ["which", "how-many"]),
        },
      },
      required: ["truth"],
    },
    {
      description: "One sentence of each teller, or no tellers.",
      properties: {
        truth: part("Tellers of one sentence.", {
          properties: {
            rule: part("Another rule.", {
              properties: { is: { description: "Not half true.", not: { const: HALF_TRUE } } },
            }),
            tellers: {
              description: "Tellers of one sentence.",
              items: part("A teller.", {
                properties: {
                  text: { description: "The sentence." },
                  says: { description: "What it says." },
                },
                required: ["text", "says"],
                not: present("Two sentences.", ["sentences"]),
              }),
            },
          },
        }),
      },
    },
  ],
};

/** The count of its rule under that rule alone, and counts to suppose among knights and liars alone. */
const countRules: Schema = {
  description:
    "Under the rule of a count of true sentences its count, on four tellers or more, and under no other; and counts of liars to suppose only among knights and liars, with no prize, no try and no table.",
  properties: {
    truth: part("The tellers.", {
      allOf: [
        {
          description: "The count of its rule alone.",
          oneOf: [
            {
              description: "So many true, of four tellers or more.",
              properties: {
                rule: part("The rule.", {
                  properties: {
                    is: { description: "A count.", const: TRUE_COUNT },
                    count: { description: "The count." },
                  },
                  required: ["is", "count"],
                }),
                tellers: { description: "Four or more.", type: "array", minItems: 4 },
              },
            },
            {
              description: "Another rule, with no count.",
              properties: {
                rule: part("The rule.", {
                  properties: { is: { description: "Another.", not: { const: TRUE_COUNT } } },
                  not: present("A count.", ["count"]),
                }),
              },
            },
          ],
        },
        {
          description: "Counts to suppose among knights and liars.",
          anyOf: [
            { description: "None.", not: present("Counts.", ["counts"]) },
            {
              description: "Knights and liars.",
              properties: {
                rule: part("The rule.", {
                  properties: { is: { description: "Theirs.", const: "knights-liars" } },
                }),
              },
              not: present("A prize or a teller to try.", ["prize", "try"]),
            },
          ],
        },
      ],
    }),
  },
  not: {
    description: "Counts beside a table.",
    properties: {
      truth: part("Tellers with counts.", present("Counts.", ["counts"])),
      table: { description: "The table.", const: true },
    },
    required: ["truth", "table"],
  },
};

/**
 * The clues and the goal of the form of a row, of a table of things or of cards of creatures, and
 * the cards of numbers a table's box lacks; or tellers; or a picture of its own.
 */
const rowOrTable: Schema = {
  description:
    "On a row, its clues and its goal; on a table of things or of cards, its clues, its goal and a box with no card of a number; or tellers, with none of these; or a picture of its own, beside its goal alone.",
  oneOf: [
    {
      description: "A row of places, with the clues and the goal of a row.",
      properties: {
        who: { description: "The names." },
        what: {
          description: "A row.",
          not: {
            description: "Things or cards.",
            anyOf: [{ description: "Things.", type: "array" }, present("Cards.", ["cards"])],
          },
        },
        clues: {
          description: "No clue of a table or of cards.",
          items: {
            description: "A clue.",
            not: clueOf("A clue of a table or of cards.", [...tableForms, ...joinedForms, "signs"]),
          },
        },
        box: {
          description: "No card of nought.",
          items: { description: "An item.", not: { description: "The card.", const: "0" } },
        },
        goal: {
          description: "No goal of a table.",
          properties: {
            match: {
              description: "A question of a row.",
              not: present("A question of a table.", ["whose", "what", "with"]),
            },
          },
          unevaluatedProperties: false,
        },
      },
      required: ["who", "what", "clues", "box"],
      not: present("Tellers, or a picture of its own.", ["truth", ...pictureNames]),
    },
    tableOf(
      "Things, with the clues, the goal and the box of a table.",
      { description: "Things.", type: "array" },
      [...rowForms, "signs"],
    ),
    tableOf(
      "Cards of creatures, with the clues of a table and of signs, the goal and the box of a table.",
      cardsWhat("Cards of creatures."),
      rowForms,
    ),
    tellersAlone,
    aloneScene("ties", "Ties between tellers, beside their goal alone."),
    aloneScene("heard", "The cases a sentence heard crosses out, beside their goal alone."),
  ],
};

/** A second list beside a list of things and their table, a third beside a second, and what a scene of one list has not. */
const secondList: Schema = {
  description:
    "Beside a second list, a list of things, their table drawn, no pair given and no slot to fill; without one, no clue of two things and no goal of what goes with a thing.",
  oneOf: [
    {
      description: "Two lists, or three.",
      properties: {
        second: { description: "The second list." },
        what: { description: "Things.", type: "array" },
        table: { description: "The table drawn.", const: true },
        operations: {
          description: "No slot to fill.",
          not: present("Slots to fill.", ["fill"]),
        },
      },
      required: ["second", "table"],
      not: present("A pair given.", ["given"]),
    },
    {
      description: "One list, a row, cards or tellers.",
      properties: {
        clues: {
          description: "No clue of two things.",
          items: {
            description: "A clue.",
            not: present("A clue of two things.", [...joinedForms]),
          },
        },
        goal: {
          description: "No goal of what goes with a thing.",
          not: {
            description: "What goes with a thing.",
            properties: { match: present("What goes with a thing.", ["with"]) },
            required: ["match"],
          },
        },
      },
      not: present("A second or a third list.", ["second", "third"]),
    },
  ],
};

// A supposition of pairs is no move the search lists, so a scene that plays it has no goal; a case
// of tellers reads as none in the graph, so a goal stands beside it.
const noGoalBesideSuppose: Schema = {
  description:
    "No goal where a match plays suppose, whose moves the search lists none of; tellers may have one.",
  not: {
    description: "Suppose beside a goal.",
    properties: {
      operations: {
        description: "Allowing suppose.",
        not: { properties: { suppose: { description: "suppose left out.", not: {} } } },
      },
      goal: { description: "A goal given." },
    },
    required: ["operations", "goal"],
    not: present("Tellers.", ["truth"]),
  },
};

/** The learner's own supposition stands on a row filled by taps, and beside no fork's. */
const assumeOnRow: Schema = {
  description:
    "A name to assume only on a row of places filled with names, and never beside suppose.",
  anyOf: [
    {
      description: "No name to assume.",
      properties: {
        operations: { description: "Without it.", not: present("It.", ["assume"]) },
      },
    },
    {
      description: "A row, its places filled.",
      properties: {
        what: part("A row.", present("A row.", ["row"])),
        operations: part("Slots to fill, and no fork's supposition.", {
          properties: { fill: { description: "The slots." } },
          required: ["fill"],
          not: present("A fork's supposition.", ["suppose"]),
        }),
      },
      required: ["what"],
    },
  ],
};

const pairs = (description: string): Schema => ({
  description,
  type: "object",
  propertyNames: ref("A name.", "member-id"),
  additionalProperties: ref("Its thing or place.", "member"),
  minProperties: 1,
  maxProperties: maxMembers,
});

const supposedPairs = (description: string): Schema => ({
  description: "Pairs of a name with a thing or a place.",
  type: "object",
  properties: { pairs: pairs(description) },
  required: ["pairs"],
});

const supposedCase: Schema = {
  description: "A case of the tellers.",
  type: "object",
  properties: { case: ref("The case, by its row of the table or its count.", "case-id") },
  required: ["case"],
};

/** The kind's scene schema. */
export function logicSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind logic",
    description:
      'Two groups of the same size matched one to one by the clues of a statement: the names, who, and the things they have, the cards of creatures they drew or the places of a row they live on, what; the pairs the scene gives; the clues, a condition, "if Ana is first, Cy is third", among them; whether the panel draws the table of names and things; the row of options, with the words of its options "It cannot be told" and "Nobody" or "Nothing"; whether a learner fills the line of pairs, supposing a name at a place and taking it back, or a fork supposes pairs, with no goal; and at most one goal, on a table whose a thing is or what a name has, on a row who is at a place or a name\'s place, its answer the core of constraints\'. Beside the things a scene may have a second list, second, each name one thing of each list, with a table of its own beside the first: a clue may then join two things and name nobody, and the goal ask what goes with a thing. Beside a second list a scene of two or three names may have a third, third. Or, in place of the names, the things and the clues, tellers: boxes, doors or chests with a sign on each, or people who each say one sentence, or two of which one is true, with the rule of which sentences are true and a goal of where the prize is, which are liars or knights, or how many. Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      who: {
        description: `The names, ${minMembers} to ${maxMembers}, in the order the table lays them down its left side.`,
        type: "array",
        items: { description: "A name.", $ref: "#/$defs/name", unevaluatedProperties: false },
        minItems: minMembers,
        maxItems: maxMembers,
      },
      what: {
        description:
          "The things, as many as the names, in the order the table lays them along its top; cards of creatures by their signs; or a row of places, as many as the names, where next to and an end mean something.",
        oneOf: [
          {
            description: "The things.",
            type: "array",
            items: {
              description: "A thing.",
              $ref: "#/$defs/thing",
              unevaluatedProperties: false,
            },
            minItems: minMembers,
            maxItems: maxMembers,
          },
          {
            description:
              'A row of places, houses or tents in a row, each a member of what by its number from the left, "1" to the count: the clues on it are "at", "not-at", "next-to", "not-next-to", "right-after" and "after", and its goal "at" or "place-of".',
            type: "object",
            properties: {
              row: {
                description: "The row.",
                type: "object",
                properties: {
                  picture: { description: "The picture each place is.", enum: [...pictures] },
                  count: {
                    description: "The number of places.",
                    type: "integer",
                    minimum: minMembers,
                    maximum: maxMembers,
                  },
                },
                required: ["picture", "count"],
                unevaluatedProperties: false,
              },
            },
            required: ["row"],
          },
          {
            description:
              'Cards of creatures, the cards of the kind cards labelled by names, each giving a value to every sign the scene names: the clues on them are "has", "not", "one-of" and "signs", a condition of signs its card meets, and its goal "whose" or "what".',
            type: "object",
            properties: {
              signs: {
                description:
                  "The signs the cards give values to, each with its values, as the kind cards names them: a colour, a pattern, eyes, horns, a hat, legs, a tail.",
                type: "array",
                items: {
                  description: "A sign.",
                  $ref: "#/$defs/sign",
                  unevaluatedProperties: false,
                },
                minItems: 1,
                maxItems: maxSigns,
              },
              cards: {
                description: `The cards, as many as the names, ${minMembers} to ${maxCards}, in the order the table lays them along its top.`,
                type: "array",
                items: {
                  description: "A card.",
                  $ref: "#/$defs/creature",
                  unevaluatedProperties: false,
                },
                minItems: minMembers,
                maxItems: maxCards,
              },
            },
            required: ["signs", "cards"],
          },
        ],
        unevaluatedProperties: false,
      },
      second: {
        description: `A second list of things, as many as the names, which are then at most ${maxSecond}, beside a list of things: each name has one thing of each list. The panel lays its table beside the first one's, a row of a name running through both; the scene then draws the table, gives no pair and plays no fill.`,
        type: "array",
        items: { description: "A thing.", $ref: "#/$defs/thing", unevaluatedProperties: false },
        minItems: minMembers,
        maxItems: maxSecond,
      },
      third: {
        description: `A third list of things, as many as the names, which are then at most ${maxThird}, beside a second: a table of its own beside the two. The places of a queue are such a list as any, cards of their numbers.`,
        type: "array",
        items: { description: "A thing.", $ref: "#/$defs/thing", unevaluatedProperties: false },
        minItems: minMembers,
        maxItems: maxThird,
      },
      given: {
        description:
          "The pairs the scene gives, each by the name's ID with the thing's or the place's, each once: laid, and no move changes them. None where left out.",
        type: "object",
        propertyNames: ref("A name.", "member-id"),
        additionalProperties: ref("Its thing or place.", "member"),
        maxProperties: maxMembers,
      },
      clues: {
        description: `The clues of the statement, ${minClues} to ${maxClues}, in its order, each by an ID of its own: on a table, the name has the thing, has it not, or has one of several; on several lists, also two things, each of a list of its own, that go together or never do, or one that goes with one of several; on cards, also a card whose signs meet a condition; on a row, the name lives at one of the places or at none, next to another name or not, right after it or anywhere after; and on any, where one of these holds of a name, another does too.`,
        type: "array",
        items: {
          description: "A clue.",
          oneOf: [
            clue(
              "has",
              "On a table: the name has the thing.",
              ref("The thing it has, by its ID.", "member-id"),
            ),
            clue(
              "not",
              "On a table: the name has not the thing.",
              ref("The thing it has not, by its ID.", "member-id"),
            ),
            clue(
              "one-of",
              'On a table: the name has one of the things, "green or yellow", from two of them to all but one.',
              several,
            ),
            joined(
              "with",
              'On several lists: one name has both things, "the turtle lives in the green house".',
            ),
            joined(
              "not-with",
              'On several lists: no name has both things, "the star is not on the green notebook".',
            ),
            clue(
              "with-one-of",
              "On several lists: the name that has the thing has one of the several, \"the kite is Tuesday's or Friday's\", from two of them to all but one.",
              { ...several, description: "The things of another list, by their IDs, all of one." },
              ["thing", "A thing of any list, by its ID."],
            ),
            clue(
              "at",
              'On a row: the name lives at one of the places, "at the left end" ["1"], "at an end" ["1", "4"].',
              places("The places, by their numbers."),
            ),
            clue(
              "not-at",
              "On a row: the name lives at none of the places.",
              places("The places, by their numbers."),
            ),
            clue(
              "next-to",
              "On a row: the name lives next to the other.",
              ref("The other name, by its ID.", "member-id"),
            ),
            clue(
              "not-next-to",
              "On a row: the name does not live next to the other.",
              ref("The other name, by its ID.", "member-id"),
            ),
            clue(
              "right-after",
              "On a row: the name lives at the place right after the other's.",
              ref("The other name, by its ID.", "member-id"),
            ),
            clue(
              "after",
              "On a row: the name lives at a place after the other's, right after it or farther.",
              ref("The other name, by its ID.", "member-id"),
            ),
            {
              description:
                'On things, cards or a row: where the first holds of its name, the second holds of its own, "if Ana is first, Cy is third"; where the first does not, the clue says nothing.',
              type: "object",
              properties: {
                id: clueId,
                [conditionForm]: placing("The condition."),
                [consequence]: placing("What it gives."),
              },
              required: ["id", conditionForm, consequence],
            },
            clue(
              "signs",
              "On cards of creatures: the name's card meets a condition of its signs.",
              {
                description:
                  'The condition, as the kind cards gives one: a literal, {"sign": "horns", "is": "no"}, or literals joined, "stripes but no tail" an all of two.',
                $ref: "#/$defs/condition",
                unevaluatedProperties: false,
              },
            ),
          ],
          unevaluatedProperties: false,
        },
        minItems: minClues,
        maxItems: maxClues,
      },
      truth: {
        description:
          "The tellers, in place of who, what and clues: two to five in a row, two to four where each says two sentences, each with one sentence, true or false, or two of which one is true; what is hidden in one of them; and the rule of which sentences are true.",
        type: "object",
        properties: {
          look: {
            description:
              "What the tellers are drawn as: boxes, doors or chests, a sign on each, or people, who say their sentences.",
            enum: [...tellerLooks],
          },
          tellers: {
            description: `The tellers, ${minTellers} to ${maxTellers}, from left to right.`,
            type: "array",
            items: {
              description: "A teller.",
              $ref: "#/$defs/teller",
              unevaluatedProperties: false,
            },
            minItems: minTellers,
            maxItems: maxTellers,
          },
          prize: {
            description: "What is hidden in one of the tellers. Nothing where left out.",
            type: "object",
            properties: { picture: { description: "Its picture.", enum: [...pictures] } },
            required: ["picture"],
            unevaluatedProperties: false,
          },
          rule: {
            description: "The rule of which sentences are true.",
            type: "object",
            properties: {
              is: {
                description:
                  '"all-false", every sentence is false, on a scene that hides a prize; "one-true" or "one-false", exactly one is; "knights-liars", each teller\'s is one or the other, and the sentences alone decide; "half-true", each teller who speaks says two sentences, one true and one false, on a scene that hides a prize, and none is a liar or a knight; "true-count", exactly so many as count are, of four tellers or more. A liar is a teller whose sentence is false, a knight one whose sentence is true, whatever the tellers are.',
                enum: [...truthRules],
              },
              text: sentence(
                `The rule in the lesson's language, 1 to ${maxRule} characters, not only spaces, which the panel writes at its top.`,
                maxRule,
              ),
              count: {
                description:
                  'Under "true-count": how many sentences are true, from 2 to all but 2; one and all but one are rules of their own.',
                type: "integer",
                minimum: 2,
                maximum: maxTellers - 2,
              },
            },
            required: ["is", "text"],
            unevaluatedProperties: false,
          },
          try: ref(
            "Among knights and liars or under a count of true sentences, with no prize, the teller whose two cases, its sentence true and false, the table tries. The first where left out.",
            "member-id",
          ),
          sets: {
            description:
              'Several tellers as one option, "Kai and Lia", where the goal asks which are liars or knights.',
            type: "array",
            items: {
              description: "A set of tellers.",
              type: "object",
              properties: {
                id: ref("The set's ID, which the box names; no teller's.", "member-id"),
                of: {
                  description: "The tellers, by their IDs.",
                  type: "array",
                  items: ref("A teller, by its ID.", "member-id"),
                  minItems: 2,
                  maxItems: maxTellers,
                  uniqueItems: true,
                },
                words: {
                  description: `The option's words, 1 to ${maxWords} characters, not only spaces.`,
                  type: "string",
                  minLength: 1,
                  maxLength: maxWords,
                  pattern: "\\S",
                },
              },
              required: ["id", "of", "words"],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxTellers,
          },
          marks: {
            description:
              'A square for each sentence, its part "mark:<id>", or "mark:<id>:1" and "mark:<id>:2" of a teller\'s two, where a lesson\'s step puts a tick or a cross with the teller and the sentence left clear; it changes no rule. Not beside the table, whose cells take the marks. None where left out.',
            const: true,
          },
          counts: {
            description:
              "Among knights and liars with no prize, the cases a supposition tries are how many of the tellers lie, \"lie-0\" to all of them, in place of a teller's two: each sentence of a count is true or false by the count supposed, the rest follow, and the count is held against the liars they make. No table beside it, and no try. A teller's two cases where left out.",
            const: true,
          },
        },
        required: ["look", "tellers", "rule"],
        unevaluatedProperties: false,
      },
      ...Object.fromEntries(pictureNames.map((name) => [name, schemaAlone(name).options])),
      table: {
        description:
          "Whether the panel draws the table of names and things, or of the tellers' cases — a row for each teller with the prize, or, with none, for each teller as the one whose sentence is true or false by the rule, or the two cases of the teller tried —, a column to each sentence, its cells empty for the pen; it changes no rule. False where left out.",
        type: "boolean",
      },
      words: {
        description:
          'The words of the box\'s options, in the lesson\'s language, by their IDs: "untold", "It cannot be told", and "none", "Nobody" or "Nothing", the answer only where a goal asks which tellers are liars or knights and none is. The row of options holds each one named.',
        type: "object",
        properties: Object.fromEntries(
          wordIds.map((id) => [
            id,
            {
              description: `The words of "${id}", 1 to ${maxWords} characters, not only spaces.`,
              type: "string",
              minLength: 1,
              maxLength: maxWords,
              pattern: "\\S",
            },
          ]),
        ),
        unevaluatedProperties: false,
      },
      box: {
        description: `The row of options, in the order it shows its items, each once, each its part "box-<id>": members of one group, who, what, second or third, by their IDs — beside a row, names or cards of numbers —, or tellers and sets of them or cards of numbers, and the words the scene's words name. A tap on an item with no slot chosen chooses it; fill puts a member in a slot.`,
        type: "array",
        items: ref("An item.", "item"),
        minItems: 1,
        maxItems: maxBox,
        uniqueItems: true,
      },
      operations: {
        description: "The moves the scene plays beyond choose, which every scene plays.",
        type: "object",
        properties: {
          fill: {
            description:
              "A tap on a slot of the line of pairs, then on a member among the options, which goes in the slot: the slots are those of the group into, the other than the box's, each but the members of a pair the scene gives.",
            type: "object",
            properties: {
              into: {
                description:
                  "The group whose members have the slots: what, a slot under each thing for a name, or who, a slot beside each name for a thing.",
                enum: ["who", "what"],
              },
            },
            required: ["into"],
            unevaluatedProperties: false,
          },
          suppose: {
            description:
              "The move of a fork's option, which supposes pairs and changes nothing else: the panel lays them faded with the pairs the core of constraints derives from them, and rings the places or cells of the first clue, in the statement's order, that the supposition breaks or that leaves a name with no thing or place. On tellers it supposes a case of the table: the panel lays a tick or a cross for each sentence and rings the rule, the sentence or the two of a teller that breaks. No parameters; on names and things, no goal beside it.",
            type: "object",
            unevaluatedProperties: false,
          },
          assume: {
            description:
              'The learner\'s own supposition, on a row of places filled with names: a tap on the button, its part "assume", and then on a place puts the name there as supposed, every fill after it stands on it, and a tap on the button again takes them all back and leaves the place crossed for the name. A goal may stand beside it; suppose may not.',
            type: "object",
            properties: {
              who: ref("The name supposed, by its ID; none the scene gives.", "member-id"),
            },
            required: ["who"],
            unevaluatedProperties: false,
          },
        },
        unevaluatedProperties: false,
      },
      goal: {
        description:
          "The goal: a match asked by one member, or on tellers where the prize is, which are liars or knights, or how many.",
        type: "object",
        properties: {
          match: {
            description:
              'A question of the match the clues decide, its answer read off the scene with no search by the core of constraints: on a table, "whose", the name that has a thing, or "what", the thing a name has, on several lists of the one the row of options is of; on several also "with", the thing that goes with a thing, of the other list or, on three, of the one the row of options is of, told even where its name is not; on a row, "at", the name at a place, or "place-of", the place of a name. The key is the answer\'s part of the row of options, which the box holds, or for "place-of" the place\'s number, whose card the box holds; "untold" where two matches that fit the clues answer apart, the box then holding "untold". A state meets it where the item chosen is the answer, or where every name has its thing or place and every clue holds, the answer told.',
            type: "object",
            properties: {
              whose: ref("The thing whose name the goal asks, by its ID.", "member-id"),
              what: ref("The name whose thing the goal asks, by its ID.", "member-id"),
              with: ref(
                "The thing for which the goal asks what of another list goes with it, by its ID.",
                "member-id",
              ),
              at: ref("The place whose name the goal asks, by its number.", "place"),
              "place-of": ref("The name whose place the goal asks, by its ID.", "member-id"),
            },
            minProperties: 1,
            maxProperties: 1,
            unevaluatedProperties: false,
          },
          where: {
            description:
              'On tellers: which of them the prize is in. The key is the teller\'s part of the row of options, or "untold".',
            const: "prize",
          },
          which: {
            description:
              'On tellers: which of them are liars, their sentences false, or knights, their sentences true. The key is the part of the row of options of the one teller, of the set of those tellers, or of "none" where none is, or "untold". Of ties, where one way alone fits, the key is the parts of those tellers.',
            enum: [...sorts],
          },
          "how-many": {
            description:
              'On tellers: how many of them are liars or knights. The key is the number, whose card the box holds, or "untold". Of ties, the key is the number, or each of the numbers there can be, from the least.',
            enum: [...sorts],
          },
          ...Object.assign({}, ...pictureNames.map((name) => schemaAlone(name).goals)),
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    allOf: [
      ...wordIds.flatMap(wordInBox),
      rowOrTable,
      secondList,
      halfTrue,
      countRules,
      noGoalBesideSuppose,
      assumeOnRow,
    ],
    dependentRequired: { third: ["second"] },
    unevaluatedProperties: false,
    $defs: {
      "member-id": {
        description: `The ID of a member of who, what, second or third: kebab-case, at most ${maxIdLength} characters, once in all groups, never "untold" or "${NONE}", which the words keep; its part in the row of options is "box-<id>".`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
        not: { description: "The words' IDs.", enum: [...wordIds] },
      },
      teller: {
        description:
          "A teller: its ID, its label, its sentence in the lesson's language, and what the sentence says in the kind's terms, which alone decide; or, where each teller says one true thing and one false, its two sentences, or none where it says nothing.",
        type: "object",
        properties: {
          id: ref(
            'The teller\'s ID; its part is "teller:<id>", its sentence\'s or its two sentences\' together "says:<id>", and each of the two "says:<id>:1" and "says:<id>:2".',
            "member-id",
          ),
          label: nameText('What the teller is labelled by, as "A" or "Kai", not only spaces.'),
          picture: {
            description:
              "A person's picture; the kind's own person where left out. People alone have one.",
            enum: [...pictures],
          },
          text: sentence(`The sentence, 1 to ${maxSentence} characters, not only spaces.`),
          says: {
            description: "What the sentence says: a plain thing, or two joined.",
            oneOf: [
              ref("A plain thing.", "plain"),
              ...joints.map((joint) =>
                saying(
                  joint === "and"
                    ? 'Two plain things joined by "and", true where both are.'
                    : 'Two plain things joined by "or", true where one at least is, or both.',
                  {
                    [joint]: {
                      description: "The two.",
                      type: "array",
                      items: {
                        description: "A plain thing.",
                        $ref: "#/$defs/plain",
                        unevaluatedProperties: false,
                      },
                      minItems: 2,
                      maxItems: 2,
                    },
                  },
                ),
              ),
            ],
            unevaluatedProperties: false,
          },
          sentences: {
            description:
              'The two sentences, one true and one false, in place of text and says, under the rule "half-true" alone; none where the teller says nothing.',
            type: "array",
            items: {
              description: "A sentence.",
              type: "object",
              properties: {
                text: sentence(`Its words, 1 to ${maxHalf} characters, not only spaces.`, maxHalf),
                says: {
                  description: "What it says, a plain thing of the prize.",
                  $ref: "#/$defs/plain",
                  properties: { prize: { description: "Of the prize." } },
                  required: ["prize"],
                  unevaluatedProperties: false,
                },
              },
              required: ["text", "says"],
              unevaluatedProperties: false,
            },
            minItems: 2,
            maxItems: 2,
          },
        },
        required: ["id", "label"],
      },
      plain: {
        description: "What a plain sentence says, or a part of one of two.",
        oneOf: [
          saying("Where the prize is from the teller itself.", {
            prize: {
              description:
                "In this one, not in this one, in one anywhere to its left or to its right, or in one next to it.",
              enum: [...prizeHere],
            },
          }),
          saying("Whether the prize is in the teller named.", {
            prize: { description: "In it, or not in it.", enum: [...prizeAt] },
            at: ref("The teller named, by its ID.", "member-id"),
          }),
          saying("What a teller is, itself among them.", {
            is: { description: "A liar or a knight.", enum: ["liar", "knight"] },
            of: ref("The teller, by its ID.", "member-id"),
          }),
          saying("What the tellers next to it are.", {
            neighbours: {
              description:
                "All of them liars, all knights, at least one a liar, at least one a knight, or some of each.",
              enum: [...neighbourTerms],
            },
          }),
          ...sorts.map((sort) =>
            saying(`How many of all the tellers, itself among them, are ${sort}.`, {
              [sort]: {
                description: "Exactly so many.",
                type: "integer",
                minimum: 0,
                maximum: maxTellers,
              },
            }),
          ),
          saying("The least count of all the tellers, itself among them, of a sort.", {
            "at-least": {
              description: "So many or more.",
              oneOf: sorts.map((sort) =>
                saying(`Of ${sort}.`, {
                  [sort]: {
                    description: "The least.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxTellers,
                  },
                }),
              ),
              unevaluatedProperties: false,
            },
          }),
        ],
      },
      "case-id": {
        description:
          'A case of the tellers\' table, by its row: "in-<id>", the prize in the teller; "true-<id>" and "false-<id>", the teller\'s sentence true or false. Or, where the scene supposes counts, "lie-<n>", so many of the tellers lie.',
        type: "string",
        pattern: `^((in|true|false)-${idPattern.source.slice(1, -1)}|lie-[0-${maxTellers}])$`,
        maxLength: maxIdLength + "false-".length,
      },
      "clue-id": clueIdSchema,
      place: {
        description: `A place of a row, by its number from the left, "1" to "${maxMembers}".`,
        type: "string",
        pattern: `^(${Array.from({ length: maxMembers }, (_, i) => i + 1).join("|")})$`,
      },
      member: {
        description:
          "A member of who, what, second or third by its ID, or a place of a row by its number.",
        anyOf: [ref("A member.", "member-id"), ref("A place.", "place")],
      },
      name: {
        description:
          "A name: its ID, the name in the lesson's language, which the table writes at the head of its row, and a picture or none.",
        type: "object",
        properties: {
          id: ref("The name's ID.", "member-id"),
          name: nameText('The name, as "Kit", not only spaces.'),
          picture: { description: "A picture beside the name.", enum: [...pictures] },
        },
        required: ["id", "name"],
      },
      creature: {
        description:
          "A card of a creature: its ID, the name it is labelled by, and the value it gives each sign of the scene, every one.",
        type: "object",
        properties: {
          id: ref("The card's ID.", "member-id"),
          name: nameText('The name the card is labelled by, as "A" or "Zog", not only spaces.'),
          signs: {
            description: "The value the card gives each sign of the scene, by the sign's ID.",
            type: "object",
            propertyNames: ref("A sign's ID.", "sign-id"),
            additionalProperties: ref("The value's ID.", "sign-id"),
          },
        },
        required: ["id", "name", "signs"],
      },
      "sign-id": signIdSchema,
      sign: signSchema(signDefs),
      condition: conditionSchema(signDefs),
      thing: {
        description:
          "A thing: its ID, and how it looks — a bead, a shape, a card with a number or a picture —, as line's things look; or its words alone, a day or a shelf.",
        properties: { id: ref("The thing's ID.", "member-id") },
        required: ["id"],
        oneOf: [
          ...lookForms(pictures),
          {
            description: "Words, which the table writes at the head of the thing's column.",
            type: "object",
            properties: {
              words: {
                description: `The words, 1 to ${maxThingWords} characters, not only spaces.`,
                type: "string",
                minLength: 1,
                maxLength: maxThingWords,
                pattern: "\\S",
              },
            },
            required: ["words"],
          },
        ],
      },
      item: {
        description:
          "An item of the row of options: a member, a teller or a set of tellers by its ID, a card of a number by the number, or words by their ID.",
        anyOf: [
          ref("A member, a teller or a set of tellers.", "member-id"),
          {
            description:
              "A card of a number, the option of a place's number or of a count of tellers.",
            type: "string",
            pattern: countPattern.source,
          },
          { description: "The words of the box.", enum: [...wordIds] },
        ],
      },
      move: {
        description:
          "A member of the row of options put in a slot, a tap on the slot and then on the member; a tap on an item of the box with no slot chosen; pairs or a case supposed, the move of a fork's option; or the scene's name supposed at a place by the learner, and that taken back.",
        oneOf: [
          {
            description:
              "A member of the box put in a slot, in place of the one there; the member leaves the slot it was in, so the pairs stay one to one.",
            type: "object",
            properties: {
              fill: {
                description: "The slot and the member.",
                type: "object",
                properties: {
                  at: ref("The slot, by the ID of the member it stands for.", "member"),
                  thing: ref("The member of the box.", "member-id"),
                },
                required: ["at", "thing"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
          },
          {
            description:
              "A tap on an item of the box with no slot chosen: the one chosen tapped again is let go.",
            type: "object",
            properties: { choose: ref("The item.", "item") },
            required: ["choose"],
          },
          {
            description:
              "Pairs or a case supposed, the move of a fork's option, in place of what was supposed before; it changes nothing else.",
            type: "object",
            properties: {
              suppose: {
                description: "The pairs, or the case.",
                oneOf: [
                  supposedPairs(
                    "One or more pairs, each by the name's ID with the thing's, on several lists of any, or the place's, no member of a pair the scene gives and no thing or place twice.",
                  ),
                  supposedCase,
                ],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          {
            description:
              "The scene's name supposed at a place of the row, in place of the one there: a tap on the button and then on the place. While it stands every fill stands on it, and none moves the name.",
            type: "object",
            properties: {
              assume: {
                description: "The place.",
                type: "object",
                properties: { at: ref("The place, by its number.", "place") },
                required: ["at"],
                unevaluatedProperties: false,
              },
            },
            required: ["assume"],
          },
          {
            description:
              "The supposition taken back with every name put after it, the place crossed for its name: a tap on the button.",
            type: "object",
            properties: {
              drop: { description: "Nothing.", type: "object", unevaluatedProperties: false },
            },
            required: ["drop"],
          },
          ...pictureNames.map((name) => ({
            description: `A move of ${name}, on a scene of it alone.`,
            type: "object",
            properties: { [name]: schemaAlone(name).move },
            required: [name],
          })),
        ],
      },
      state: {
        description:
          "The pairs fill made, where the scene plays fill, the item of the box chosen, the pairs or the case supposed, where the scene plays suppose, and the learner's own supposition, where the scene plays assume; of a picture of its own, what it holds, under its name alone.",
        type: "object",
        properties: {
          pairs: {
            description:
              "The pairs fill made, each by the name's ID with the thing's, the names sorted; none of a pair the scene gives.",
            type: "object",
            propertyNames: ref("A name.", "member-id"),
            additionalProperties: ref("Its thing or place.", "member"),
            maxProperties: maxMembers,
          },
          chosen: {
            description: "The item chosen, or null where none is.",
            anyOf: [ref("The item.", "item"), { description: "None.", type: "null" }],
          },
          supposed: {
            description:
              "Where the scene plays suppose, the pairs or the case supposed last, or null where none is.",
            oneOf: [
              supposedPairs("The pairs, the names sorted."),
              supposedCase,
              { description: "None.", type: "null" },
            ],
            unevaluatedProperties: false,
          },
          assumed: {
            description:
              "Where the scene plays assume, the names whose pairs stand on the supposition, sorted, the scene's name among them, or null while nothing is supposed.",
            oneOf: [
              {
                description: "The names.",
                type: "array",
                items: ref("A name.", "member-id"),
                minItems: 1,
                maxItems: maxMembers,
                uniqueItems: true,
              },
              { description: "None.", type: "null" },
            ],
          },
          crossed: {
            description:
              "Where the scene plays assume, the places crossed for the name, each a supposition taken back, in the row's order; one the name is put at again is crossed no more.",
            type: "array",
            items: ref("A place.", "place"),
            maxItems: maxMembers,
            uniqueItems: true,
          },
        },
        oneOf: [
          {
            description: "Of any scene but a picture of its own.",
            properties: { chosen: { description: "The item." } },
            required: ["chosen"],
            not: present("A picture's.", pictureNames),
          },
          ...pictureNames.map((name) => ({
            description: `Of ${name}, alone.`,
            properties: { [name]: schemaAlone(name).state },
            required: [name],
            not: present("Of any other scene.", [
              "pairs",
              "chosen",
              "supposed",
              "assumed",
              "crossed",
              ...pictureNames.filter((other) => other !== name),
            ]),
          })),
        ],
      },
      "case-at": caseAtSchema,
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the part of the row of options that answers, read off the scene by the core of constraints, or the number of a name's place, or of the liars or the knights; or untold, where two matches that fit the clues, or two worlds that fit the sentences, answer apart. Of a picture of its own, its parts that answer, its number, or the numbers there can be.",
        oneOf: [
          {
            description:
              "The number of the place the goal asks of a name, from the left, or of the tellers of the sort it asks; of a picture of its own, a number of moves or of cases, or the card or the sum left.",
            type: "integer",
            minimum: 0,
            maximum: largestSum,
          },
          {
            description: "The numbers of liars, or of knights, there can be among ties.",
            type: "array",
            items: { description: "A number.", type: "integer", minimum: 0, maximum: maxTellers },
            minItems: 2,
          },
          {
            description:
              "The tellers of ties, or the cases left by a sentence heard, by their parts.",
            type: "array",
            items: {
              description: "A part.",
              type: "string",
              pattern: `^(teller:${idPattern.source.slice(1, -1)}|case:${caseAtSchema.pattern.slice(1, -1)})$`,
            },
            minItems: 1,
          },
          {
            description:
              "Whether the sentences of ties can all be said, by the button that says so.",
            type: "array",
            items: { description: "The button's part.", enum: [...answers] },
            minItems: 1,
            maxItems: 1,
          },
          {
            description:
              "The part of the row of options that holds the answer, the one ID of the key.",
            type: "array",
            items: {
              description: 'A part of the box, "box-<id>".',
              type: "string",
              pattern: `^box-${idPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          untoldKeySchema,
        ],
      },
    },
  };
}
