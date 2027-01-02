// The parts of a scene of digits picked with no order, each with its ID: a digit of the row,
// "digit-3"; a place of the number, from the left, "slot-1"; an order a picking may be taken in, by
// its place, "order-2"; the button that writes the number down, "keep"; the list, "list", the line of
// it that begins with a digit, "first-3", and a number in it, "kept-135". A step may hide the list
// whole, with the button.
import { KEEP_PART, keptPart, LIST_PART, type ModePart, without } from "./modeForms.js";
import { mayStand, ordersOf, type SetScene } from "./set.js";

export type SetPart = ModePart & {
  readonly of: "digit" | "slot" | "order" | "keep" | "list" | "first" | "kept";
};

export const digitPart = (digit: number): string => `digit-${digit}`;
/** The part of a place of the number, from 1. */
export const slotPart = (n: number): string => `slot-${n}`;
/** The part of an order of a picking, from 1. */
export const orderPart = (n: number): string => `order-${n}`;
export const firstPart = (digit: string): string => `first-${digit}`;

/** The digits some number begins with, as the lines of the list stand. */
export const firstsOf = ({ found }: Pick<SetScene, "found">): readonly string[] => [
  ...new Set(found.map((text) => text.charAt(0))),
];

/** Whether the scene writes its numbers in a list. */
export const hasList = (scene: SetScene): boolean => scene.keeps || scene.withouts;

/** Every part of a scene of digits, in the order the panel reports them, less what a step hides. */
export function setParts(scene: SetScene, hidden: readonly string[]): SetPart[] {
  const { digits, pick, keeps, orders, found } = scene;
  const all: SetPart[] = [
    ...digits.map((d) => ({ id: digitPart(d), of: "digit" }) as const),
    ...Array.from({ length: pick }, (_, i) => ({ id: slotPart(i + 1), of: "slot" }) as const),
    ...(orders
      ? ordersOf(digits.filter((d) => mayStand(scene, d)).slice(0, pick)).map(
          (_, i) => ({ id: orderPart(i + 1), of: "order" }) as const,
        )
      : []),
    ...(keeps ? [{ id: KEEP_PART, of: "keep" } as const] : []),
    ...(hasList(scene)
      ? [
          { id: LIST_PART, of: "list" } as const,
          ...firstsOf(scene).map((d) => ({ id: firstPart(d), of: "first" }) as const),
          ...found.map((text) => ({ id: keptPart(text), of: "kept" }) as const),
        ]
      : []),
  ];
  return without(all, hidden, [LIST_PART], ({ of }) =>
    of === "first" || of === "kept" || of === "keep" ? LIST_PART : null,
  );
}
