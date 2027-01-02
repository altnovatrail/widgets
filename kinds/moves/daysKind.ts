// How a usual day and today are played: the place they meet moved to so many of the car's minutes
// short of the school, or a number of a riddle's row chosen. What the kind asks of a mode of its own
// file.
import { isObject } from "../../cores/json.js";
import { timeWritten } from "./clock.js";
import { metAt, soonerAt, unmet } from "./days.js";
import { type DaysScene, daysKey } from "./daysScene.js";
import { choose, type Move, type Rules, refuse, type State } from "./state.js";

/** Where they meet at a state; from outside, what no road reaches is where the scene begins. */
export function meetOf({ days, from }: DaysScene, state: State): number {
  const meet: unknown = isObject(state) ? state.meet : undefined;
  const reads = typeof meet === "number" && Number.isInteger(meet) && meet >= 0;
  return reads && unmet(days, meet) === undefined ? meet : from;
}

export const daysRules: Rules<DaysScene> = {
  start: ({ box, from }) => (box === null ? { meet: from } : { chosen: null }),

  play(scene, state, move) {
    if (Object.hasOwn(move, "choose")) return choose(scene, state, move.choose);
    const { meet } = move;
    if (typeof meet !== "number" || !Number.isInteger(meet) || meet < 0) {
      return refuse("not-a-move");
    }
    if (!scene.meet) return refuse("op-not-in-scene");
    const why = unmet(scene.days, meet) ?? (meet === meetOf(scene, state) ? "same" : undefined);
    return why === undefined ? { ok: true, state: { meet } } : refuse(why);
  },

  // A minute of the road either way, as the two buttons move the place.
  moves(scene, state) {
    if (!scene.meet) return [];
    const now = meetOf(scene, state);
    return [now + 1, now - 1]
      .filter((meet) => meet >= 0 && unmet(scene.days, meet) === undefined)
      .map((meet): Move => ({ meet }));
  },

  meets: (scene, state) => scene.goal !== null && meetOf(scene, state) === scene.answer,

  asks(scene) {
    if (scene.goal === null) return { key: "fewest" };
    const meet = scene.answer as number;
    const at = metAt(scene.days, meet);
    const witness = {
      meet,
      sooner: soonerAt(scene.days, meet),
      ...(at === null ? {} : { clock: timeWritten(at) }),
    };
    const key = daysKey(scene);
    return typeof key === "number"
      ? { key: "value", value: key, witness }
      : { key: "values", values: key, witness };
  },
};
