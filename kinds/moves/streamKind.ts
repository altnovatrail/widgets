// How a river with its stream is played: minutes run, and the river looked at from the bank or from
// the water; or a number of a riddle's row chosen. What the kind asks of a mode of its own file.
import { isObject } from "../../cores/json.js";
import { choose, type Move, type Rules, refuse, type State } from "./state.js";
import { type ViewFrom, views } from "./stream.js";
import { foundOf, type StreamScene } from "./streamScene.js";

/** The minute of a state and from where the river is seen; from outside, what is none is the start. */
export function streamAt(
  { from, meeting }: StreamScene,
  state: State,
): { readonly minute: number; readonly view: ViewFrom } {
  const given: { minute?: unknown; view?: unknown } = isObject(state) ? state : {};
  const { minute } = given;
  const reads =
    typeof minute === "number" && Number.isInteger(minute) && minute >= 0 && minute <= meeting;
  return {
    minute: reads ? minute : from.minute,
    view: views.find((name) => name === given.view) ?? from.view,
  };
}

/** How many minutes a tap runs: the scene's step, or fewer to the turn or to the meeting. */
export function stepFrom({ stream, step, meeting }: StreamScene, minute: number): number {
  const { turns } = stream;
  const next = turns !== null && minute < turns ? turns : meeting;
  return Math.min(step, next - minute);
}

export const streamRules: Rules<StreamScene> = {
  start: ({ box, from }) => (box === null ? { ...from } : { chosen: null }),

  play(scene, state, move) {
    if (Object.hasOwn(move, "choose")) return choose(scene, state, move.choose);
    const now = streamAt(scene, state);
    if (Object.hasOwn(move, "view")) {
      const view = views.find((name) => name === move.view);
      if (view === undefined) return refuse("not-a-move");
      if (!scene.moves.includes("view")) return refuse("op-not-in-scene");
      return view === now.view ? refuse("same") : { ok: true, state: { ...now, view } };
    }
    const { minute } = move;
    if (typeof minute !== "number" || !Number.isInteger(minute) || minute < 1) {
      return refuse("not-a-move");
    }
    if (!scene.moves.includes("minute")) return refuse("op-not-in-scene");
    const at = now.minute + minute;
    return at > scene.meeting ? refuse("met") : { ok: true, state: { ...now, minute: at } };
  },

  moves(scene, state) {
    const now = streamAt(scene, state);
    const minute = stepFrom(scene, now.minute);
    const other = views.find((name) => name !== now.view) as ViewFrom;
    return [
      ...(scene.moves.includes("minute") && minute > 0 ? [{ minute } satisfies Move] : []),
      ...(scene.moves.includes("view") ? [{ view: other } satisfies Move] : []),
    ];
  },

  meets(scene, state) {
    const { goal, meeting } = scene;
    if (goal === null) return false;
    const now = streamAt(scene, state);
    if (goal.asks !== "seen") return now.minute === meeting;
    return now.view === goal.view && (goal.minute === null || goal.minute === now.minute);
  },

  asks(scene) {
    if (scene.goal?.asks !== "finds") return { key: "fewest" };
    const { meeting, goal } = scene;
    return { key: "value", value: foundOf(scene, goal.of), witness: { minute: meeting } };
  },
};
