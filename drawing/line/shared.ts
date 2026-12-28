// The answer of lists of numbers as the tutor's handle shows it: the option that answers framed, the
// first number in every list or what the goal wants of it, and that number ringed in each list that
// shows it.
import type { CommonOptions } from "../../kinds/line/common.js";
import type { Scene } from "../../kinds/line/kind.js";
import type { State } from "../../kinds/line/line.js";
import { numberOf } from "../../kinds/line/pattern.js";
import { listsShown } from "./lists.js";
import type { Told } from "./showing.js";

/**
 * What the showing lays at a state: null where nothing on the panel shows the number yet, or a count
 * asked has no option, and undefined where the scene asks no number of its lists.
 */
export function commonTold({ line, goal }: Scene, state: State): Told | null | undefined {
  if (goal?.goal.name !== "common" || line.lists === null) return undefined;
  const { number, answer, counts } = goal.options as CommonOptions;
  const box = line.box.filter((id) => numberOf(line.things.get(id))?.number === answer);
  // The number shared, ringed alone, would pass for the answer of a count.
  if (counts !== null && box.length === 0) return null;
  const cells = listsShown(line, state, false, true)?.lists.flatMap((list) => list.cells) ?? [];
  const rings = cells.flatMap((cell, i) =>
    cell.of === "card" && cell.number === number ? [line.first + i] : [],
  );
  return box.length + rings.length === 0 ? null : { laid: [], box, rings };
}
