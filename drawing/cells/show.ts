// The handles of cells of the class show: switches of what the drawing shows and the turn of its
// eye, which never change the state. A module of show handles imports no solver, which a check of the repository's imports
// holds: what a show handle lays, the learner may see in child mode on a task's scene.
import file from "../../kinds/cells/cells.handles.json" with { type: "json" };
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Handle } from "../../shell/widget.js";
import { specIn } from "../handles.js";
import type { Showings } from "./showing.js";

/** A handle of cells, which acts with a drawing that lays the kind's showings. */
export type CellsHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of cells' handles lists it. */
export const spec = specIn("cells", file);

/**
 * Turns the canvas's eye to a place, then to an azimuth and an elevation given in degrees; it stays
 * there past clear and the next reply, since where the learner looks from is no mark of the tutor's.
 * A scene seen flat has no eye, and the call is refused there: done, it would tell the tutor of a
 * turn nobody saw.
 */
export const turnCamera: CellsHandle = {
  ...spec("turn_camera"),
  run(args, hand) {
    if (hand.scene.view === "flat") return { ok: false, reason: "seen-flat" };
    const radians = (degrees: unknown) =>
      typeof degrees === "number" ? (degrees * Math.PI) / 180 : undefined;
    const place = args.place === "table" || args.place === "above" ? args.place : undefined;
    const azimuth = radians(args.azimuth);
    const elevation = radians(args.elevation);
    hand.drawing.turn({
      ...(place === undefined ? {} : { place }),
      ...(azimuth === undefined ? {} : { azimuth }),
      ...(elevation === undefined ? {} : { elevation }),
    });
    return { ok: true };
  },
};

/** Writes each cell's name in it, until clear or the next reply. */
export const showNames: CellsHandle = {
  ...spec("show_names"),
  run(_args, hand) {
    hand.drawing.names();
    return { ok: true };
  },
};
