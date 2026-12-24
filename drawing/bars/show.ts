// The handle of bars of the class show: a row's things numbered from 1, which never changes the
// state. A module of show handles imports no solver, which a check of the repository's imports
// holds: what a show handle lays, the learner may see in child mode on a task's scene.
import file from "../../kinds/bars/bars.handles.json" with { type: "json" };
import { type AnyMove, type AnyScene, type AnyState, isStrips } from "../../kinds/bars/modes.js";
import type { Handle } from "../../shell/widget.js";
import { type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { countShown, type Showing } from "./showings.js";
import type { StripsShowing } from "./stripsShown.js";

/** What the tutor shows on a scene of either mode. */
export type AnyShowing = Showing | StripsShowing;

/** A handle of bars, which acts with a panel that lays the solver's showings. */
export type BarsHandle = Handle<AnyScene, AnyState, AnyMove, SceneShowings<AnyShowing>>;

/** The handle of a name, as the file of bars' handles lists it. */
export const spec = specIn("bars", file);

/** Numbers a row's things from 1, what the row shows already, until clear or the next reply. */
export const showCount: BarsHandle = sceneHandle(
  spec("show_count"),
  (scene: AnyScene, args, state: AnyState) =>
    isStrips(scene) ? "no-rows" : countShown(scene, state, args.row as string),
);
