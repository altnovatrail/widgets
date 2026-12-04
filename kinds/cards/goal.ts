// The solver of the kind cards: which cards of a scene meet its goal, read off the cards' signs
// with no search, and the witness a hint and a walkthrough read — the rule the goal reads, a group's
// shared values where it learns from a group, and for each card of the range how it fares by it.
import type { Json } from "../../cores/kind.js";
import {
  type Card,
  type Condition,
  type Group,
  type Literal,
  type Scene,
  shared,
} from "./scene.js";

/** The cards a goal ranges over, in the scene's order. */
export function range(scene: Scene, among: readonly string[]): Card[] {
  return scene.groups.filter((group) => among.includes(group.id)).flatMap((group) => group.cards);
}

/** Whether a card meets a literal: has the value it names, or any other. */
export function fits(card: Card, literal: Literal): boolean {
  const value = card.signs.get(literal.sign);
  return "is" in literal ? value === literal.is : value !== literal.not;
}

function holds(card: Card, condition: Condition): boolean {
  if ("all" in condition) return condition.all.every((c) => holds(card, c));
  if ("any" in condition) return condition.any.some((c) => holds(card, c));
  return fits(card, condition);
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

/** The answer of a scene with a goal: the sorted IDs of the cards that meet it, and its witness. */
export interface Answer {
  readonly parts: readonly string[];
  readonly witness: { readonly [member: string]: Json };
}

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The cards of the goal's range that meet it, by their IDs sorted by UTF-16 code units, and the
 * witness: the rule — the condition the goal names, the values the group shares as an all of them,
 * or the signs a card must differ by — and a row for each card of the range in the scene's order,
 * with whether it fits each literal of the rule, depth first, or the first other card it does not
 * differ from, none for a card that differs from every other.
 */
export function answer(scene: Scene): Answer | null {
  const goal = scene.goal;
  if (goal === null) return null;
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
  return { parts: parts.sort(byCodeUnits), witness: { rule: conditionJson(condition), rows } };
}

/** A condition as the scene's JSON gives it. */
export function conditionJson(condition: Condition): Json {
  if ("all" in condition) return { all: condition.all.map(conditionJson) };
  if ("any" in condition) return { any: condition.any.map(conditionJson) };
  return "is" in condition
    ? { sign: condition.sign, is: condition.is }
    : { sign: condition.sign, not: condition.not };
}
