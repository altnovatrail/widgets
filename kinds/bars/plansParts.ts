// The parts of a scene of two plans, each with its ID: a plan by its place, "plan-1", with its
// strip; a group of it by its place from the left, "plan-1-3", as far as it lies on what there is;
// what is left over, "left-1", or missing, "short-2"; the place of the number the goal asks, "asked";
// for how many the strips are laid, "count", between the buttons "fewer" and "more"; an option,
// "option-7". They follow the scene alone: a group no strip lays now is a part the panel lays none of
// then. A step may hide a button, the count, the place of the number asked and an option.
import { hiddenSection } from "../hidden.js";
import { maxWho, type PlansScene, untoldFirst } from "./plans.js";
import { ASKED_PART } from "./ratioParts.js";

export type PlansPart =
  | { readonly id: string; readonly of: "plan"; readonly plan: string }
  | { readonly id: string; readonly of: "share"; readonly plan: string }
  | { readonly id: string; readonly of: "over"; readonly plan: string }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The part of a plan by its place from 1, of a group of it, and of what is left over or missing. */
export const planPart = (plan: number): string => `plan-${plan}`;
export const sharePart = (plan: number, n: number): string => `plan-${plan}-${n}`;
export const overPart = (plan: number, over: number): string =>
  `${over > 0 ? "left" : "short"}-${plan}`;
export const FEWER_PART = "fewer";
export const COUNT_PART = "count";
export const MORE_PART = "more";

/** Every part of a scene of two plans, in the order the panel reports them, less what a step hides. */
export function plansParts(scene: PlansScene, hidden: readonly string[]): PlansPart[] {
  const options = (scene.options ?? []).map((o) => ({ id: `option-${o.id}`, option: o.id }));
  const mayHide = [ASKED_PART, FEWER_PART, COUNT_PART, MORE_PART];
  const gone = new Set([
    ...hidden.filter((id) => mayHide.includes(id)),
    ...hiddenSection(
      null,
      options.map(({ id }) => id),
      hidden,
    ).members,
  ]);
  // With no one counted the panel names the first groups alone.
  const most = scene.groups || scene.suppose ? maxWho : untoldFirst;
  const all: PlansPart[] = [
    ...scene.shares.flatMap(({ over }, i): PlansPart[] => {
      const plan = planPart(i + 1);
      return [
        { id: plan, of: "plan", plan },
        ...Array.from(
          { length: most },
          (_, n): PlansPart => ({ id: sharePart(i + 1, n + 1), of: "share", plan }),
        ),
        ...(over === 0 ? [] : [{ id: overPart(i + 1, over), of: "over", plan } as const]),
      ];
    }),
    ...(scene.goal === null ? [] : [{ id: ASKED_PART, of: "number" } as const]),
    ...(scene.groups
      ? ([
          { id: FEWER_PART, of: "button" },
          { id: COUNT_PART, of: "number" },
          { id: MORE_PART, of: "button" },
        ] as const)
      : []),
    ...options.map(({ id, option }): PlansPart => ({ id, of: "option", option })),
  ];
  return all.filter(({ id }) => !gone.has(id));
}
