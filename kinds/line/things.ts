// The things a line's places hold — beads on a string, shapes in a row, cards with a number,
// pictures of toys and animals, figures of squares — and the row of options, the things a learner
// may put on a place. A scene names each thing once, by an ID of its own, with how it looks; a
// place holds a thing the scene gives by its ID, the asked "?", or nothing, an empty place, and the
// box lists the IDs of the things it holds, each the part "box-<id>" on the widget. Things change
// no rule of posts, cuts or a jumper: a goal reads them, and the box's operations put them on
// places.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Figure, figureForm, oneScale, readFigure } from "./figure.js";
import type { Schema } from "./operation.js";

/** The colours a bead or a shape has. */
export const colors = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "white",
] as const;
export type Color = (typeof colors)[number];

/** The shapes a thing of a row of shapes has. */
export const shapes = ["circle", "square", "triangle", "diamond", "star", "moon", "heart"] as const;
export type Shape = (typeof shapes)[number];

/**
 * The pictures a thing may be: the toys, the garland, the band, the clothes, the fruit, the animals,
 * the children and the things at the front of a queue that the rows of the topics of patterns,
 * order and alternation draw; the food, clothes, toys, animals and things of a desk that the
 * balances of the topic balance weigh; and the fruit, the food, the flowers, the balls, the birds
 * and the animals of a pond and a farm that the cards of the topic of counting are; and the treats,
 * the clothes, the toys, the flowers, the turtle and the places of a row that the tables of the
 * topic who has what match; and the vegetables of a bed, the bread, the plants, the penguin and the
 * snail that the sheets of the lessons of positions and paths hold; and the berries, the food, the
 * stickers of the sky, the animals of the sea, the clothes, the things of a cupboard, the trees and
 * the landmarks of a map that the sheets of the topics of positions, paths and rows and columns
 * hold, with the cherry and the nut on the parts of a cake and a chocolate bar to share, the log
 * a frog hops by, the star and the envelope that mark a date of a month's page or a strip, and the
 * chestnut, the flower and the saucer of the rows of the topic of comparing groups, the daisy
 * of the topic of ways, the medal, the magnet, the die, the scissors and the orange that the
 * balances of grade 2 weigh beside its log, biscuit, socks and lorry, and the train, the hockey
 * stick and the glass of water of grade 4's tables of three lists: the one set of every kind that
 * draws a picture, as one drawing draws each.
 */
export const pictures = [
  ...["balloon", "bell", "bicycle", "boat", "bus", "car", "drum", "flag", "gift"],
  ...["helicopter", "kite", "robot", "ship", "teddy-bear", "tractor", "trophy", "trumpet"],
  ...["dress", "t-shirt", "lemon", "pear", "maple-leaf", "rock", "shell", "house", "tent"],
  ...["juice-box", "girl", "boy", "bear", "camel", "chick", "cow", "crab", "duck", "elephant"],
  ...["fox", "frog", "giraffe", "goat", "grasshopper", "hedgehog", "kangaroo", "koala"],
  ...["monkey", "owl", "panda", "pig", "rabbit", "sheep", "tiger", "zebra"],
  ...["egg", "cake", "pie", "apple", "banana", "peach", "strawberry", "hat", "boot", "scarf"],
  ...["rocket", "nesting-doll", "guitar", "basketball", "brick", "cat", "mouse"],
  ...["alarm-clock", "paperclip", "key", "pencil", "crayon", "ruler"],
  ...["carrot", "pineapple", "teapot", "cup", "spoon", "basket", "melon", "potato"],
  ...["cucumber", "onion", "book", "notebook"],
  ...["green-apple", "kiwi", "mango", "watermelon", "tomato", "croissant", "doughnut", "rose"],
  ...["football", "volleyball", "tennis-ball", "scooter", "bee", "bird", "butterfly", "fish"],
  ...["hen", "horse", "parrot", "swan"],
  ...["cupcake", "lollipop", "umbrella", "cap", "yo-yo", "turtle", "tulip", "sunflower"],
  ...["castle", "island", "mountain"],
  ...["aubergine", "broccoli", "corn", "garlic", "mushroom", "pepper", "bread", "clover"],
  ...["cactus", "penguin", "snail"],
  ...["blueberries", "cherries", "coconut", "grapes", "biscuit", "cheese", "honey"],
  ...["milk", "pizza", "cloud", "fir-tree", "rainbow", "snowflake", "sun", "dog", "dolphin"],
  ...["octopus", "whale", "gloves", "socks", "lion", "bucket", "candle"],
  ...["crown", "lantern", "lorry", "ladybird", "palm-tree", "puzzle-piece", "tree"],
  ...["snowman", "moon", "glasses", "shoe", "backpack", "ring", "button", "aeroplane"],
  ...["cherry", "nut", "log", "star", "envelope", "chestnut", "flower", "saucer"],
  ...["daisy", "medal", "magnet", "die", "scissors", "orange"],
  ...["train", "hockey-stick", "water"],
] as const;
export type Picture = (typeof pictures)[number];

/** What a place holds that the scene asks about: the "?" of "what goes here?". */
export const ASKED = "?";

/**
 * The ID kept for the option "It cannot be told" of the row of options, a thing of the box alone: no place
 * holds it, and it is no thing of a part or a name of a queue. Its part is "box-untold".
 */
export const UNTOLD = "untold";

/**
 * The longest words of the option "It cannot be told", in characters: two lines of its cell, which
 * the panel draws as the words.
 */
export const maxWords = 32;

/** The most things a scene names. */
export const maxThings = 24;

/** The most things the row of options holds. */
export const maxBox = 10;

/** The longest name of a thing, in characters: a child's or an animal's in a queue, as "Eva". */
export const maxName = 24;

/** The greatest number a card shows in figures. */
export const maxCard = 100;

/**
 * The greatest number a card of a line shows in figures: a rule of a row and a run of gaps come to
 * more than the hundred that the other kinds' cards go to.
 */
export const maxLineCard = 10_000;

/** The greatest number a card shows in dots, which a child counts at a glance. */
export const maxDots = 12;

/**
 * The longest ID of a thing. A state names the things put on places by their IDs, and the search
 * core's work counts a state's length: with IDs this long, the lesson's largest row to fill, six
 * empty places and a box of three, stays within the kind's limit of work.
 */
export const maxIdLength = 12;

/** An ID of a thing: kebab-case, as the cards' signs and values are named. */
export const idPattern = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/**
 * How a thing looks: a bead of a colour, a shape of a colour, a card of a number, a picture of a
 * set, which may carry a name — a child or an animal in a queue, "a girl (Eva)" —, in the module's
 * language. The set of pictures is a parameter of the type and of its reading, and every kind gives
 * the line's: no kind lists a picture of its own, so that each one a scene may name is drawn.
 */
export type Look<P extends string> =
  | { readonly bead: Color }
  | { readonly shape: Shape; readonly color: Color }
  | { readonly card: number; readonly dots: boolean }
  | { readonly picture: P; readonly name?: string };

/**
 * A thing of a line: a look whose picture is of the line's set, or a figure of squares, and the
 * letter a notebook writes it by, in the lesson's language, where the scene gives one.
 */
export type Thing = (Look<Picture> | Figure) & { readonly letter?: string };

/** The longest letter of a thing, in characters: one letter, or two where a lesson writes so. */
export const maxLetter = 2;

/** What a place holds as the scene gives it: a thing by its ID, the asked "?", or null, empty. */
export type Held = string | null;

/** The things of a line, as its scene gives them. */
export interface Things {
  /** Every thing the scene names, by its ID. */
  readonly things: ReadonlyMap<string, Thing>;
  /**
   * What each place holds at the start, in the order of the places, the first place's first; null
   * where the line names none, its places then empty.
   */
  readonly holds: readonly Held[] | null;
  /**
   * The IDs of the things among the options, in the order it shows them; none where it has no box. The
   * option "It cannot be told" is UNTOLD here, a thing of the box that `things` does not hold.
   */
  readonly box: readonly string[];
  /**
   * The words of the option "It cannot be told", in the lesson's language, where the scene names
   * the thing UNTOLD, which then stands in the box; null where it does not.
   */
  readonly untold: string | null;
  /**
   * The places an open row keeps room for, so that a row that grows from one scene to the next keeps
   * its places where they were: its own count of places where left out. It changes no rule.
   */
  readonly room: number;
  /**
   * Whether an open row keeps room under its numbers for a notebook's letters whose things have none
   * yet, so that a row whose next scene writes them keeps the row of options where it was: false where left
   * out. It changes no rule.
   */
  readonly notebook: boolean;
}

const colorOf = (value: unknown, path: string, errors: SceneError[]) =>
  string(value, path, errors, colors, `one of ${colors.join(", ")}`) as Color | undefined;

/**
 * A thing as a scene describes it, its picture of the set given, or undefined with its errors added;
 * a value of none of the forms adds no error, so that a kind with a form more reads it first. The
 * greatest number of a card in figures is `most`.
 */
export function readLook<P extends string>(
  value: unknown,
  path: string,
  errors: SceneError[],
  set: readonly P[],
  most = maxCard,
): Look<P> | undefined {
  const before = errors.length;
  const has = (name: string) => isObject(value) && Object.hasOwn(value, name);
  if (has("bead")) {
    const o = object(value, path, errors, ["bead"]);
    const bead = colorOf(o?.bead, pointer(path, "bead"), errors);
    return bead === undefined || errors.length > before ? undefined : { bead };
  }
  if (has("shape")) {
    const o = object(value, path, errors, ["shape", "color"]);
    if (o === undefined) return undefined;
    const shape = string(
      o.shape,
      pointer(path, "shape"),
      errors,
      shapes,
      `one of ${shapes.join(", ")}`,
    );
    const color = colorOf(o.color, pointer(path, "color"), errors);
    return shape === undefined || color === undefined || errors.length > before
      ? undefined
      : { shape: shape as Shape, color };
  }
  if (has("card")) {
    const o = object(value, path, errors, ["card"], ["dots"]);
    if (o === undefined) return undefined;
    const dots = o.dots === undefined ? false : o.dots;
    if (typeof dots !== "boolean") {
      errors.push({ path: pointer(path, "dots"), message: "true or false" });
      return undefined;
    }
    const card = integer(o.card, pointer(path, "card"), errors, 0, dots ? maxDots : most);
    return card === undefined || errors.length > before ? undefined : { card, dots };
  }
  if (has("picture")) {
    const o = object(value, path, errors, ["picture"], ["name"]);
    const picture = string(
      o?.picture,
      pointer(path, "picture"),
      errors,
      set,
      "a picture of the set",
    );
    // A name's length is in characters, as the schema's maxLength counts them.
    const name = o?.name;
    if (
      name !== undefined &&
      (typeof name !== "string" || !/\S/.test(name) || [...name].length > maxName)
    ) {
      errors.push({
        path: pointer(path, "name"),
        message: `a name of 1 to ${maxName} characters, not only spaces`,
      });
    }
    if (picture === undefined || errors.length > before) return undefined;
    return typeof name === "string" ? { picture: picture as P, name } : { picture: picture as P };
  }
  return undefined;
}

/**
 * A thing of a line as a scene describes it, its letter beside its look, or undefined with its
 * errors added. A letter is the lesson's, in its language, so the kind reads only its length.
 */
function readThing(value: unknown, path: string, errors: SceneError[]): Thing | undefined {
  const before = errors.length;
  let look = value;
  let letter: string | undefined;
  if (isObject(value) && Object.hasOwn(value, "letter")) {
    const { letter: given, ...rest } = value;
    look = rest;
    if (typeof given === "string" && /\S/.test(given) && [...given].length <= maxLetter) {
      letter = given;
    } else {
      errors.push({
        path: pointer(path, "letter"),
        message: `a letter of 1 to ${maxLetter} characters, not only spaces`,
      });
    }
  }
  const thing =
    isObject(look) && Object.hasOwn(look, "figure")
      ? readFigure(look, path, errors)
      : readLook(look, path, errors, pictures, maxLineCard);
  if (thing === undefined && errors.length === before) {
    errors.push({ path, message: "a thing: a bead, a shape, a card, a picture or a figure" });
  }
  if (thing === undefined || errors.length > before) return undefined;
  return letter === undefined ? thing : { ...thing, letter };
}

/** The ID of a thing the scene names, or undefined with its error added. */
function readId(
  things: ReadonlyMap<string, Thing>,
  value: unknown,
  path: string,
  errors: SceneError[],
): string | undefined {
  if (typeof value !== "string" || !things.has(value)) {
    errors.push({ path, message: "the ID of a thing of the line's things" });
    return undefined;
  }
  return value;
}

/** The words of the option "It cannot be told", or undefined with their error added. */
function readWords(value: unknown, path: string, errors: SceneError[]): string | undefined {
  const o = object(value, path, errors, ["words"]);
  if (o === undefined) return undefined;
  const words = o.words;
  if (typeof words === "string" && /\S/.test(words) && [...words].length <= maxWords) return words;
  errors.push({
    path: pointer(path, "words"),
    message: `words of 1 to ${maxWords} characters, not only spaces`,
  });
  return undefined;
}

/**
 * The things a line's scene names, by their IDs, and the words of the option "It cannot be told",
 * or undefined with their errors added.
 */
function readCatalogue(value: unknown, path: string, errors: SceneError[]) {
  const before = errors.length;
  const things = new Map<string, Thing>();
  let untold: string | null = null;
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return undefined;
  }
  const ids = Object.keys(value);
  if (ids.length === 0 || ids.length > maxThings) {
    errors.push({ path, message: `1 to ${maxThings} things` });
  }
  for (const id of ids) {
    const at = pointer(path, id);
    if (id.search(idPattern) === -1 || id.length > maxIdLength) {
      errors.push({ path: at, message: `an ID in kebab-case, at most ${maxIdLength} characters` });
      continue;
    }
    if (id === UNTOLD) {
      untold = readWords(value[id], at, errors) ?? null;
      continue;
    }
    if (isObject(value[id]) && Object.hasOwn(value[id], "words")) {
      errors.push({ path: at, message: `words only of the thing "${UNTOLD}"` });
      continue;
    }
    const thing = readThing(value[id], at, errors);
    if (thing !== undefined) things.set(id, thing);
  }
  oneScale(things);
  return errors.length > before ? undefined : { things, untold };
}

/**
 * The things of a line — its members things, holds, box, room and notebook —, or undefined with
 * their errors added: `o` is the line's object, and `line` its count of places, whether it is a ring and the
 * most places a line has, which a row keeps room for at most.
 */
export function readThings(
  o: { readonly [member: string]: unknown },
  line: { readonly places: number; readonly closed: boolean; readonly most: number },
  path: string,
  errors: SceneError[],
): Things | undefined {
  const { places, closed, most } = line;
  const before = errors.length;
  const catalogue =
    o.things === undefined
      ? { things: new Map<string, Thing>(), untold: null }
      : readCatalogue(o.things, pointer(path, "things"), errors);
  if (catalogue === undefined) return undefined;
  const { things, untold } = catalogue;

  let holds: Held[] | null = null;
  if (o.holds !== undefined) {
    const at = pointer(path, "holds");
    const items = array(o.holds, at, errors);
    if (items !== undefined && items.length !== places) {
      errors.push({ path: at, message: `as many items as the line's places, ${places}` });
    }
    holds = [];
    items?.forEach((item, i) => {
      if (item === null || item === ASKED) holds?.push(item);
      else if (item === UNTOLD) {
        holds?.push(null);
        errors.push({
          path: pointer(at, i),
          message: `a thing a place holds, never "${UNTOLD}", which stands in the row of options alone`,
        });
      } else holds?.push(readId(things, item, pointer(at, i), errors) ?? null);
    });
  }

  const box: string[] = [];
  if (o.box !== undefined) {
    const at = pointer(path, "box");
    array(o.box, at, errors, 1, maxBox)?.forEach((item, i) => {
      const id =
        item === UNTOLD && untold !== null ? UNTOLD : readId(things, item, pointer(at, i), errors);
      if (id !== undefined && box.includes(id)) {
        errors.push({ path: pointer(at, i), message: "a thing named twice" });
      } else if (id !== undefined) {
        box.push(id);
      }
    });
  }

  let room = places;
  if (o.room !== undefined && closed) {
    errors.push({
      path: pointer(path, "room"),
      message: "room only of an open line, never a ring",
    });
  } else if (o.room !== undefined) {
    room = integer(o.room, pointer(path, "room"), errors, places, most) ?? places;
  }
  let notebook = false;
  if (o.notebook !== undefined && closed) {
    errors.push({
      path: pointer(path, "notebook"),
      message: "a notebook's letters only under an open row, never a ring",
    });
  } else if (o.notebook !== undefined) {
    if (typeof o.notebook === "boolean") notebook = o.notebook;
    else errors.push({ path: pointer(path, "notebook"), message: "true or false" });
  }
  if (untold !== null && !box.includes(UNTOLD)) {
    errors.push({
      path: pointer(path, "box"),
      message: `the row of options, holding the thing "${UNTOLD}" the line's things name`,
    });
  }
  return errors.length > before ? undefined : { things, holds, box, untold, room, notebook };
}

const id = (description: string): Schema => ({ description, $ref: "#/$defs/thing-id" });

/**
 * A form of a look in a kind's schema, an object of the members given. Each form is closed where a
 * thing stands, by unevaluatedProperties beside its $ref there, which sees the members of the one
 * form that matched.
 */
export const lookForm = (
  description: string,
  properties: Record<string, Schema>,
  required: string[],
): Schema => ({ description, type: "object", properties, required });

/**
 * The forms of a look in a kind's schema, its pictures of the set given and the greatest number of
 * a card in figures, for a oneOf.
 */
export function lookForms(set: readonly string[], most = maxCard): Schema[] {
  const color = { description: "The colour.", enum: [...colors] };
  return [
    lookForm("A bead of a colour.", { bead: color }, ["bead"]),
    lookForm(
      "A shape of a colour.",
      { shape: { description: "The shape.", enum: [...shapes] }, color },
      ["shape", "color"],
    ),
    lookForm(
      "A card with a number in figures.",
      {
        card: { description: "The number.", type: "integer", minimum: 0, maximum: most },
        dots: { description: "Not in dots; the same where left out.", const: false },
      },
      ["card"],
    ),
    lookForm(
      "A card with a number in dots, at most what a child counts at a glance.",
      {
        card: { description: "The number.", type: "integer", minimum: 0, maximum: maxDots },
        dots: { description: "In dots.", const: true },
      },
      ["card", "dots"],
    ),
    lookForm(
      "A picture of the set, with a name where it is a child or an animal of a queue.",
      {
        picture: { description: "The picture.", enum: [...set] },
        name: {
          description:
            'The name under the picture, in the module\'s language, as "Eva", not only spaces; none where left out.',
          type: "string",
          minLength: 1,
          maxLength: maxName,
          pattern: "\\S",
        },
      },
      ["picture"],
    ),
  ];
}

/** The parts of the kind's schema that things make: under $defs, and the line's members. */
export function thingsSchema(maxPlaces: number): {
  readonly defs: Readonly<Record<string, Schema>>;
  readonly members: Readonly<Record<string, Schema>>;
} {
  return {
    defs: {
      "thing-id": {
        description: `The ID of a thing the line's things name: kebab-case, at most ${maxIdLength} characters, so that a state that names it keeps within the limit of work; its part in the row of options is "box-<id>".`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      untold: {
        description: `The option "It cannot be told" of the row of options: its words, in the lesson's language, which the panel draws in its cell, 1 to ${maxWords} characters, not only spaces. No place holds it; a tap with no place chosen chooses it, and a goal of a queue whose key is untold is met by it alone.`,
        type: "object",
        properties: {
          words: {
            description: 'The words, as "It cannot be told".',
            type: "string",
            minLength: 1,
            maxLength: maxWords,
            pattern: "\\S",
          },
        },
        required: ["words"],
      },
      thing: {
        description:
          "How a thing looks — a bead, a shape, a card with a number, a picture or a figure of squares —, and the letter a notebook writes it by, where the lesson gives one.",
        properties: {
          letter: {
            description: `The letter a notebook writes the thing by, in the lesson's language, as "R" for a red bead: 1 to ${maxLetter} characters, not only spaces; the widget lays it under each place of a row that holds the thing. None where left out.`,
            type: "string",
            minLength: 1,
            maxLength: maxLetter,
            pattern: "\\S",
          },
        },
        oneOf: [...lookForms(pictures, maxLineCard), figureForm],
      },
    },
    members: {
      things: {
        description: `The things the line's places and the row of options hold, each by an ID of its own, with how it looks; two things alike are one thing for a goal only where they are one ID. The ID "${UNTOLD}" is kept for the option "It cannot be told", which the row of options then holds.`,
        type: "object",
        properties: {
          [UNTOLD]: {
            description: 'The option "It cannot be told".',
            $ref: "#/$defs/untold",
            unevaluatedProperties: false,
          },
        },
        propertyNames: { $ref: "#/$defs/thing-id" },
        additionalProperties: {
          description: "How the thing looks.",
          $ref: "#/$defs/thing",
          unevaluatedProperties: false,
        },
        minProperties: 1,
        maxProperties: maxThings,
      },
      holds: {
        description:
          'What each place holds at the start, in the order of the places, as many items as places: a thing by its ID, "?" for the place a task asks about, or null for an empty place. A place with a thing is given; "?" and empty places are filled. The places are empty where left out.',
        type: "array",
        items: {
          description: 'A thing by its ID, "?", or null.',
          oneOf: [
            {
              description: `A thing the scene gives on the place, never "${UNTOLD}".`,
              $ref: "#/$defs/thing-id",
              not: { description: `The option "It cannot be told".`, const: UNTOLD },
            },
            { description: "The place a task asks about.", const: ASKED },
            { description: "An empty place.", type: "null" },
          ],
        },
        minItems: 2,
        maxItems: maxPlaces,
      },
      box: {
        description: `Options: the things a learner may put on a place or choose, by their IDs, in the order the box shows them; each its part "box-<id>". It holds "${UNTOLD}" where the line's things name it.`,
        type: "array",
        items: id("A thing of the box."),
        minItems: 1,
        maxItems: maxBox,
        uniqueItems: true,
      },
      room: {
        description:
          "The places an open row keeps room for, at least its own, so that a row that grows from one scene to the next keeps its places where they were; it changes no rule, and a ring has none. The row's own count of places where left out.",
        type: "integer",
        minimum: 2,
        maximum: maxPlaces,
      },
      notebook: {
        description:
          "Whether an open row keeps room under its numbers for a notebook's row of letters, so that a row whose next scene gives its things letters keeps the row of options where it was; a row whose things have letters keeps it anyway. It changes no rule, and a ring has none. False where left out.",
        type: "boolean",
      },
    },
  };
}
