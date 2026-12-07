// The solver of the one ball apart: like balls, each weighing the same but one, which is heavier or
// lighter than the rest, and which one it is by what the balances show. It stands on the core of
// constraints: one variable, the ball apart among the scene's things, and each balance a constraint
// on it — a level balance keeps it off both pans, a tipped one puts it on the lower pan where it is
// heavier and on the higher where it is lighter. The steps are the core's derivation balance by
// balance, as a task's solution reads them: "Balance 1 is level, so neither A nor B is the heavy
// ball".
import { type Constraint, constraintsLimit, derive } from "../../cores/constraints.js";
import type { Balance, Odd, Scene } from "./scene.js";
import type { Refusal } from "./weights.js";

/** What one balance tells of the ball apart: the balls it rules out and those still left. */
export interface OddStep {
  /** The balance, counted from 1 in the scene's order, as a task's solution names it. */
  readonly balance: number;
  readonly lost: readonly string[];
  readonly left: readonly string[];
}

/** The ball apart, told by the steps, or untold where the last step leaves two or more. */
export interface OddAnswer {
  readonly steps: readonly OddStep[];
  readonly told: string | null;
}

/**
 * Whether a balance weighs like balls as the goal reads them: each ball once on it, never on both
 * pans, as many on each pan, so that the pan of the ball apart is the heavier or the lighter.
 */
function weighsBalls(balance: Balance): boolean {
  const items = [...balance.left, ...balance.right];
  return (
    items.every((item) => item.count === 1) &&
    new Set(items.map((item) => item.thing)).size === items.length &&
    balance.left.length === balance.right.length
  );
}

/** A balance as a constraint on the ball apart, each thing by its index in the scene's order. */
function constraintOf(balance: Balance, odd: Odd, ids: readonly string[]): Constraint {
  const at = (pan: Balance["left"]) => pan.map((item) => ids.indexOf(item.thing));
  if (balance.tilt === "level") {
    return { kind: "out", variable: 0, values: [...at(balance.left), ...at(balance.right)] };
  }
  const lower = balance.tilt === "left" ? balance.left : balance.right;
  const higher = balance.tilt === "left" ? balance.right : balance.left;
  return { kind: "in", variable: 0, values: at(odd === "heavier" ? lower : higher) };
}

/**
 * The ball apart and the steps that tell it, or why the scene is refused: at /balances, balances
 * that do not weigh like balls, or that no ball apart fits.
 */
export function oddOf(scene: Scene, odd: Odd): OddAnswer | Refusal {
  if (!scene.balances.every(weighsBalls)) {
    return {
      path: "/balances",
      message: "balances of like balls: each once on a balance, as many on each pan",
    };
  }
  const ids = [...scene.things.keys()];
  const constraints = scene.balances.map((balance) => constraintOf(balance, odd, ids));
  const domains = [ids.map((_, i) => i)];
  const steps: OddStep[] = [];
  let before = domains[0] as readonly number[];
  let work = 0;
  for (let n = 1; n <= constraints.length; n += 1) {
    const derived = derive(
      { domains, constraints: constraints.slice(0, n) },
      constraintsLimit - work,
    );
    work += derived.work;
    // One variable of at most eight values, checked by at most six constraints, is far within it.
    if ("undecided" in derived) throw new RangeError("the ball apart passed the core's limit");
    const left = derived.domains[0] as readonly number[];
    steps.push({
      balance: n,
      lost: before.filter((i) => !left.includes(i)).map((i) => ids[i] as string),
      left: left.map((i) => ids[i] as string),
    });
    before = left;
  }
  if (before.length === 0) {
    return { path: "/balances", message: `balances that one ${odd} ball fits` };
  }
  return { steps, told: before.length === 1 ? (ids[before[0] as number] as string) : null };
}
