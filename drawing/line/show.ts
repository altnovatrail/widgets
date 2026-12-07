// The handles of line of the class show: the posts or the gaps counted along the line, which never
// change the state. A module of show handles imports no solver, which a check of the repository's
// imports holds: what a show handle lays, the learner may see in child mode on a task's scene.
import type { Move, Scene } from "../../kinds/line/kind.js";
import file from "../../kinds/line/line.handles.json" with { type: "json" };
import type { State } from "../../kinds/line/line.js";
import type { Handle } from "../../shell/widget.js";
import { specIn } from "../handles.js";
import type { Showings } from "./showing.js";

/** A handle of line, which acts with a drawing that lays the kind's showings. */
export type LineHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of line's handles lists it. */
export const spec = specIn("line", file);

/**
 * Numbers the posts, or the gaps between neighbouring posts, one by one along the line, until
 * clear or the next reply: what it counts the widget's counters show already.
 */
export const showCount: LineHandle = {
  ...spec("show_count"),
  run(args, hand) {
    hand.drawing.count(args.of === "gaps" ? "gaps" : "posts");
    return { ok: true };
  },
};
