// The figure not like the others: five pieces cut from squared paper, four of one shape lying
// different ways. Each of a task's options lays one figure, the one shape its operation polyomino
// gives, and the options are told together: the one that fits is of a shape no other is, where
// every other is of one shape. Two figures are of one shape where they may lie in the same ways,
// turned and turned over as each one's polyomino allows.
import { object } from "../../cores/json.js";
import type { Goal } from "./operation.js";
import { formKey, type PolyominoOptions } from "./polyomino.js";

/** What the goal reads of an option: the ways its figure may lie, as one key. */
export interface Odd {
  readonly ways: string;
}

export const oddShape: Goal<Odd> = {
  name: "odd_shape",
  schema: {
    description:
      "Beside a task's options, each of which gives the operation polyomino one shape, its figure: the option that leads to the goal is the one whose figure is of a shape no other option's is, every other option's figure of one shape, two others at least. Two figures are of one shape where they may lie in the same ways, turned and turned over as each one's polyomino allows. The scene gives options.",
    type: "object",
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    const figure = operations.get("polyomino") as PolyominoOptions | undefined;
    if (!operations.has("polyomino")) {
      errors.push({
        path,
        message: "the scene allows no operation polyomino, so no figure is given",
      });
    } else if (figure !== undefined && figure.shapes !== 1) {
      errors.push({
        path,
        message: "the operation polyomino gives one shape, the figure an option shows",
      });
    }
    if (errors.length > before || figure === undefined) return undefined;
    return {
      ways: figure.forms
        .map(formKey)
        .sort((a, b) => Number(a > b) - Number(a < b))
        .join("|"),
    };
  },
  // The kind reads this goal beside options alone, where the option chosen meets it.
  meets: () => false,
  fitsAmong(_sheet, each) {
    const count = new Map<string, number>();
    for (const option of each) count.set(option.ways, (count.get(option.ways) ?? 0) + 1);
    return each.map((option) => {
      const alike = (count.get(option.ways) as number) - 1;
      return { fits: alike === 0 && count.size === 2 && each.length > 2, witness: { alike } };
    });
  },
};
