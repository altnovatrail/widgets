// The shell's handles of the class show: they lay or take away what the tutor shows, and never
// change the state. A module of show handles imports no solver, which a check of the repository's
// imports holds: what a show handle lays, the learner may see in child mode on a task's scene.
import type { Json } from "../cores/kind.js";
import file from "./handles.json" with { type: "json" };
import type { Drawing, Handle, HandleSpec } from "./widget.js";

type ShowHandle = Handle<unknown, Json, Json, Drawing<unknown, Json, Json>>;

/** The shell's handle of a name, as its file lists it. */
export function spec(name: string): HandleSpec {
  const found = file.handles.find((handle) => handle.name === name);
  if (found === undefined) throw new Error(`the shell's file of handles has no handle ${name}`);
  return found as HandleSpec;
}

const parts = (args: { readonly [name: string]: Json }): readonly string[] =>
  (args.parts ?? []) as readonly string[];

/** Highlights parts by their IDs; refused where a part is none the widget has. */
export const highlight: ShowHandle = {
  ...spec("highlight"),
  run: (args, hand) =>
    hand.highlight(parts(args)) ? { ok: true } : { ok: false, reason: "bad-arguments" },
};

/** Turns the camera to the parts named, or to the whole widget; refused where a part is none. */
export const camera: ShowHandle = {
  ...spec("camera"),
  run(args, hand) {
    const named = parts(args);
    if (!named.every((id) => hand.parts.includes(id)))
      return { ok: false, reason: "bad-arguments" };
    hand.drawing.camera?.(named);
    return { ok: true };
  },
};

/** Takes away the highlights and the kind's showings. */
export const clear: ShowHandle = {
  ...spec("clear"),
  run(_args, hand) {
    hand.clear();
    return { ok: true };
  },
};
