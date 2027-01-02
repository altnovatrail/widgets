// The kind cards as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { cardsKind } from "./kind.js";
import { withModes } from "./modes.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * same as the kind cells'. A scene whose taps choose one card has a state for each
 * card and option and one with none; one whose taps choose many has every set of them, so eleven
 * cards and options to choose take 2,048 states, and twelve pass the limit. Heaps, a list of numbers and a list of dates or times
 * are led to by one way, whatever the order of the taps, so the largest of them hold 1,024, the
 * cards a tap writes under.
 */
export const limit = 3_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the same as
 * the kind cells'. A state of cards is a short list of IDs, so a graph within the
 * limit of states takes a small part of it.
 */
export const workLimit = 6_000_000;

/** The kind's cards in groups and circles alone, which a test of them takes with its types. */
export const things = cardsKind(limit, workLimit);

export const cards = withModes(things);
