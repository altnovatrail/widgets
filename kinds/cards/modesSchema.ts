// What the schema of cards says of its modes with a root member of their own: the members, the
// operations and the goals of each, their moves and the members of their states. A scene the kind
// refuses for its numbers — cards that fall into no such heaps or answer the goal two ways, digits
// that make too many numbers, or no date —, for two operations of one tap, or for an operation or a
// goal that the rest of the scene has no use for may still match it.
import { closed, label, move, type Schema, whole } from "../bars/forms.js";
import {
  heapsAsks,
  heapsBy,
  maxHeapCards,
  maxHeapNumber,
  maxHeaps,
  maxLeave,
  maxShare,
  minHeapCards,
} from "./heaps.js";
import { keeps, maxName } from "./modeForms.js";
import type { ModeName } from "./modes.js";
import { pairs, placeCount, placesOf, slotNames } from "./places.js";
import { maxDigits, maxOrdered, maxPick, minDigits, minPick, setAsks, setOrders } from "./set.js";

type Members = { readonly [name: string]: Schema };

const digit = (description: string): Schema => whole(description, 0, 9);
const card = (description: string): Schema => whole(description, 1, maxHeapNumber.sum);
const list = (
  description: string,
  items: Schema,
  [minItems, maxItems]: readonly [number, number],
  uniqueItems = true,
): Schema => ({
  description,
  type: "array",
  items,
  minItems,
  maxItems,
  ...(uniqueItems ? { uniqueItems } : {}),
});

/** The member of the root of each mode. */
export const modeMembers: Readonly<Record<ModeName, Schema>> = {
  heaps: closed(
    "The mode of heaps: number cards, of which one or two go, and the rest fall into two or three heaps that make one product, or sums in the shares told.",
    {
      cards: list(
        `The numbers of the cards, in the order they are laid; of a product ${maxHeapNumber.product} at most.`,
        card("A number."),
        [minHeapCards, maxHeapCards],
      ),
      by: {
        description: "What a heap makes of its cards: their product or their sum.",
        enum: [...heapsBy],
      },
      shares: list(
        "How many equal shares each heap is, from the first, with no number above 1 that goes into them all; two heaps of one share each where left out, and of a product one share every heap.",
        whole("The shares of a heap.", 1, maxShare),
        [2, maxHeaps],
        false,
      ),
      leave: whole("How many cards go; one where left out.", 0, maxLeave),
      names: list(
        "The names of the heaps, from the first, written over them; numbered where left out.",
        label("A name.", maxName),
        [2, maxHeaps],
        false,
      ),
      written: {
        description:
          "Whether what settles each card stands under it from the start: the primes of its number, or what is left of it over the number of all shares. False where left out; not beside write.",
        type: "boolean",
      },
    },
    ["cards", "by"],
  ),
  set: closed(
    "The mode of digits picked with no order: a few digits of a row, each once, which stand in a number rising or falling, so that every picking is one number.",
    {
      digits: list("The digits of the row, in its order.", digit("A digit."), [
        minDigits,
        maxDigits,
      ]),
      pick: whole("How many of them a number takes, fewer than there are.", minPick, maxPick),
      order: { description: "How they stand in the number.", enum: [...setOrders] },
    },
  ),
  places: closed(
    "The mode of digits laid in places: four digit cards, each laid once, and the places of a date, the day and then the month of a year of 365 days, or of a time of day, the hours from 00 to 23 and then the minutes.",
    {
      digits: list(
        "The digits of the cards, in the order they are laid; a digit as often as it has cards.",
        digit("A digit."),
        [placeCount, placeCount],
        false,
      ),
      of: { description: "What the places make.", enum: [...placesOf] },
      only: {
        description:
          "The pair of places asked alone: each way to fill it that the other cards can complete.",
        enum: [...pairs],
      },
      given: {
        description: "How the other pair stands already, in two digits; only beside only.",
        type: "string",
        pattern: "^[0-9]{2}$",
      },
    },
    ["digits", "of"],
  ),
};

const plain = (description: string): Schema => closed(description, {});

/** The operations of each mode: what a tap does, and what a fork's option supposes with no tap. */
const operations: Readonly<Record<ModeName, Members>> = {
  heaps: {
    write: closed(
      "On heaps: a tap on a card writes under it the primes of its number, for a product, or what is left of it over the number of all shares, for a sum. Not beside put or choose.",
      {
        of: list(
          "The cards a tap writes under, every other written from the start; every card where left out.",
          card("A card, by its number."),
          [1, maxHeapCards],
        ),
      },
      [],
    ),
    put: plain("On heaps: a tap on a card and then on a heap lays it there, or takes it back."),
    choose: plain("On heaps: a tap chooses the card that goes, or lets it go."),
    aside: plain("On heaps: a fork's option supposes which card goes, or that none does; no tap."),
  },
  set: {
    pick: plain("On digits picked with no order: a tap on a digit picks it, or lets it go."),
    orders: plain(
      `On digits picked with no order, ${maxOrdered} at most: a fork's option shows one picking in every order; no tap.`,
    ),
    without: plain(
      "On digits picked with no order: a fork's option shows the list with a digit forgotten; no tap.",
    ),
  },
  places: {
    lay: plain("On places: a tap on a card and then on a place lays it there, or takes it back."),
    guess: plain("On places: a fork's option lays the cards in any order; no tap."),
  },
};

const keep = plain(
  "On digits picked with no order and on places: a button writes the number, the date or the time that stands into a list.",
);

/** Every operation of the modes, by its name. */
export const modeOperations: Members = {
  ...operations.heaps,
  ...operations.set,
  ...operations.places,
  keep,
};

const nth = (what: string): Schema => whole(what, 1, maxHeaps);

/** The goals of the modes, by their names. */
export const modeGoals: Members = {
  heaps_value: closed(
    "On heaps: left, the number of the card that goes, of two their sum; or heap, what a heap makes. A state meets it where that card is chosen, or the cards are laid right.",
    {
      of: { description: "What is asked.", enum: [...heapsAsks] },
      heap: nth("The heap asked, from 1, the first where left out; only for heap."),
    },
    ["of"],
  ),
  set_value: closed(
    "On digits picked with no order: count, how many numbers there are, or first, how many begin with a digit. A state meets it where the list holds them all and no other.",
    {
      of: { description: "What is asked.", enum: [...setAsks] },
      digit: digit("The first digit; only for first."),
    },
    ["of"],
  ),
  places_value: closed(
    "On places: count, how many dates or times there are, or ways to fill the pair asked alone. A state meets it where the list holds them all.",
    { of: { description: "What is asked.", const: "count" } },
  ),
};

/** What each mode plays and asks, by the names. */
export const modeUses: Readonly<
  Record<ModeName, { readonly operations: readonly string[]; readonly goal: string }>
> = {
  heaps: { operations: Object.keys(operations.heaps), goal: "heaps_value" },
  set: { operations: [...Object.keys(operations.set), "keep"], goal: "set_value" },
  places: { operations: [...Object.keys(operations.places), "keep"], goal: "places_value" },
};

const slot = (description: string): Schema => ({ description, enum: slotNames });
const digits = (description: string, bounds: readonly [number, number], once = true): Schema =>
  list(description, digit("A digit."), bounds, once);

/** The moves of the modes but choose, which is the cards' in groups too. */
export const modeMoves: readonly Schema[] = [
  move(
    "What stands under a card written there; written already, it stays.",
    "write",
    card("The card, by its number."),
  ),
  move(
    "A card laid in a heap, or taken back.",
    "put",
    closed("The card and the heap.", {
      card: card("The card, by its number."),
      to: whole("The heap, from 1, or 0 back to its place.", 0, maxHeaps),
    }),
  ),
  move(
    "Which card goes, supposed: where the rest fall into the heaps they lie there, and where they do not, what stands in the way is ringed. The same again takes it back.",
    "aside",
    whole("The card, by its number, or 0 for none.", 0, maxHeapNumber.sum),
  ),
  move("A digit picked, or let go.", "pick", digit("The digit.")),
  move("What stands written into the list, or everything there is, as a fork's option.", "keep", {
    description: "What stands, or all.",
    enum: [...keeps],
  }),
  move(
    "One picking shown in every order of its digits; the same again takes it back.",
    "orders",
    digits("The digits of the picking, in any order.", [minPick, maxOrdered]),
  ),
  move(
    "The list shown with a digit forgotten; the same again takes it back.",
    "without",
    digit("The digit."),
  ),
  move(
    "A digit's card laid in a place: the card there goes to the place this one leaves, or back.",
    "lay",
    closed("The digit and the place.", { digit: digit("The digit."), at: slot("The place.") }),
  ),
  move("The card of a place taken back.", "back", slot("The place.")),
  move(
    "The cards laid in any order, what is wrong in it ringed; the same again takes it back.",
    "guess",
    digits("The digits, from the first place.", [placeCount, placeCount], false),
  ),
];

/** The members of the modes' states but chosen, each on a scene of its mode alone. */
export const modeStateMembers: Members = {
  written: list(
    "On heaps: the cards written under by a tap; left out where none is.",
    card("A card, by its number."),
    [1, maxHeapCards],
  ),
  heaps: list(
    "On heaps: of each heap, from the first, the cards laid in it; left out where none is.",
    {
      description: "The cards of a heap, in the order of the scene's.",
      type: "array",
      items: card("A card, by its number."),
      maxItems: maxHeapCards,
      uniqueItems: true,
    },
    [2, maxHeaps],
    false,
  ),
  aside: whole("On heaps: the card supposed to go, 0 for none.", 0, maxHeapNumber.sum),
  kept: {
    description:
      "On digits picked with no order and on places: what the list holds, in the list's order.",
    type: "array",
    items: {
      description: "A number, a date or a time, or the two digits of a pair.",
      type: "string",
      pattern: "^[0-9]{2,4}$|^[0-9]{2}[.:][0-9]{2}$",
    },
    uniqueItems: true,
  },
  picked: digits(
    "On digits picked with no order: those picked, as the number has them; left out where none is.",
    [1, maxPick],
  ),
  orders: digits("On digits picked with no order: a picking shown in every order.", [
    minPick,
    maxOrdered,
  ]),
  without: digit("On digits picked with no order: the digit forgotten."),
  stands: {
    description: "On places: the digit laid in each place that holds one; left out where none is.",
    type: "object",
    propertyNames: slot("A place."),
    additionalProperties: digit("The digit."),
    minProperties: 1,
  },
  guess: digits(
    "On places: the cards as a fork's option lays them, from the first place.",
    [placeCount, placeCount],
    false,
  ),
};
