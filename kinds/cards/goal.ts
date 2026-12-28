// The solver of the kind cards: which cards of a scene meet its goal, read off the cards' signs
// with no search, and the witness a hint and a walkthrough read — the rule the goal reads, a
// group's shared values where it learns from a group, and for each card of the range how it fares
// by it; a goal of counts is answered by counts.ts, a goal of tiles by tiles.ts, a goal of parts of
// circles by circles.ts, and one of those outside them from their totals.
import type { Json } from "../../cores/kind.js";
import { circlesAnswer, missOf } from "./circles.js";
import { conditionJson, holds, numberOption, tally } from "./counts.js";
import {
  type Card,
  type Circles,
  type Condition,
  type Group,
  type Literal,
  type Scene,
  shared,
} from "./scene.js";
import { dominoes } from "./tiles.js";

/** The cards a goal ranges over, in the scene's order. */
export function range(scene: Scene, among: readonly string[]): Card[] {
  return scene.groups.filter((group) => among.includes(group.id)).flatMap((group) => group.cards);
}

/** Whether a card meets a literal: has the value it names, or any other. */
export function fits(card: Card, literal: Literal): boolean {
  return holds(card, literal);
}

/** A condition's literals, depth first, in the order the witness gives a card's fits. */
export function literals(condition: Condition): Literal[] {
  if ("all" in condition) return condition.all.flatMap(literals);
  if ("any" in condition) return condition.any.flatMap(literals);
  return [condition];
}

/** Whether two cards give the same value to every sign named. */
const same = (a: Card, b: Card, signs: readonly string[]): boolean =>
  signs.every((sign) => a.signs.get(sign) === b.signs.get(sign));

/**
 * The answer of a scene with a goal: the sorted IDs a state holds to meet it — the cards that meet
 * it, the cards a count counts, or the option that names the answer of a kind or a group —, the whole number a
 * goal of counts asks where it asks one, null where the key is the IDs, the option that names the
 * answer where one does, and its witness.
 */
export interface Answer {
  readonly parts: readonly string[];
  readonly value: number | null;
  /** The option that names the answer, where one does. */
  readonly option: string | null;
  readonly witness: { readonly [member: string]: Json };
  /** A goal of parts whose count the givens leave open: two ways count them apart. */
  readonly untold?: true;
}

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The cards of the goal's range that meet it, by their IDs sorted by UTF-16 code units, and the
 * witness: the rule — the condition the goal names, the values the group shares as an all of them,
 * or the signs a card must differ by — and a row for each card of the range in the scene's order,
 * with whether it fits each literal of the rule, depth first, or the first other card it does not
 * differ from, none for a card that differs from every other. A goal of counts gives its tally,
 * or the message why the scene cannot answer it.
 */
export function answer(scene: Scene): Answer | { readonly refused: string } | null {
  const goal = scene.goal;
  if (goal === null) return null;
  if ("counts" in goal) return tally(scene, goal.counts, goal.among);
  if ("domino" in goal) return dominoes(scene, goal.domino, goal.among);
  if ("regions" in goal) {
    const found = circlesAnswer(scene, goal);
    if ("refused" in found) return found;
    if ("untold" in found) return { parts: [], value: null, option: null, ...found };
    const named = numberOption(scene, found.value);
    if ("refused" in named) return named;
    return {
      parts: [],
      value: found.value,
      option: named.option,
      witness: named.option === null ? found.witness : { ...found.witness, option: named.option },
    };
  }
  if ("misses" in goal) {
    const circles = scene.circles as Circles;
    const each = goal.misses.map((at) => [at, missOf(circles, at)] as const);
    const value = each.reduce((sum, [, n]) => sum + n, 0);
    const named = numberOption(scene, value);
    if ("refused" in named) return named;
    const witness = { misses: Object.fromEntries(each) };
    return {
      parts: [],
      value,
      option: named.option,
      witness: named.option === null ? witness : { ...witness, option: named.option },
    };
  }
  const cards = range(scene, goal.among);
  if ("differs" in goal) {
    const rows = cards.map((card): Json => {
      const twin = cards.find((other) => other !== card && same(card, other, goal.differs));
      return twin === undefined ? { card: card.id } : { card: card.id, same: twin.id };
    });
    const parts = cards
      .filter((card) => !cards.some((other) => other !== card && same(card, other, goal.differs)))
      .map((card) => card.id);
    return {
      parts: parts.sort(byCodeUnits),
      value: null,
      option: null,
      witness: { rule: { differs: [...goal.differs] }, rows },
    };
  }
  const condition: Condition =
    "signs" in goal
      ? goal.signs
      : // The reading takes only a group of the scene for the one a goal learns from.
        { all: shared(scene.groups.find((group) => group.id === goal.like) as Group, scene.signs) };
  const each = literals(condition);
  const rows = cards.map(
    (card): Json => ({ card: card.id, fits: each.map((literal) => fits(card, literal)) }),
  );
  const parts = cards.filter((card) => holds(card, condition)).map((card) => card.id);
  return {
    parts: parts.sort(byCodeUnits),
    value: null,
    option: null,
    witness: { rule: conditionJson(condition), rows },
  };
}
