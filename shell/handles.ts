// The handles a widget has — the shell's and its kind's —, the rights of each class by the mode and
// the place, and the check of a call's arguments by its handle's schema on the device.
import type { Json } from "../cores/kind.js";
import type { Mode } from "../protocol/messages.js";
import { Schemas } from "./schema.js";
import { camera, clear, highlight, spec } from "./show.js";
import type { Drawing, Handle, HandleClass, WidgetKind } from "./widget.js";

/** The shell's codes of a call refused; a kind's handle may refuse with codes of its own. */
export const refusals = {
  /** The widget has no handle of the name. */
  noHandle: "no-handle",
  /** The arguments fail the handle's schema, or name a part the widget does not have. */
  badArguments: "bad-arguments",
  /** The handle's class is not allowed in this mode and place. */
  notAllowed: "not-allowed",
  /** A show handle changed the state. */
  changedState: "changed-state",
  /** A rewind handle reached no state of the history. */
  notInHistory: "not-in-history",
} as const;

/** Where the widget stands: a task's scene — or a worked example's or an explanation's — or a lesson's segment interactive. */
export type Place = "task" | "segment";

/**
 * Whether a class of handles may be called in a mode at a place: on a task's scene in child mode
 * show and rewind alone, since the learner solves the task alone; in grown-up mode, and in a
 * lesson's segment in either mode, every class, since a lesson's scenes are no task's.
 */
export function allowed(handleClass: HandleClass, mode: Mode, place: Place): boolean {
  return handleClass !== "solve" || mode === "grown_up" || place === "segment";
}

type AnyHandle = Handle<unknown, Json, Json, Drawing<unknown, Json, Json>>;

/** Brings back the state before the last change; refused where there is none. */
export const undo: AnyHandle = {
  ...spec("undo"),
  run: (_args, hand) => (hand.undo() ? { ok: true } : { ok: false, reason: refusals.notInHistory }),
};

/** Lays the state the widget started from; done, changing nothing, where it is that already. */
export const reset: AnyHandle = {
  ...spec("reset"),
  run(_args, hand) {
    hand.reset();
    return { ok: true };
  },
};

/** The shell's handles for a kind, camera only where its drawing has one. */
export function shellHandles(withCamera: boolean): readonly AnyHandle[] {
  return [highlight, ...(withCamera ? [camera] : []), clear, undo, reset];
}

// The place the arguments of each handle are read by: its schema under an $id of its own, so that
// a reference inside it resolves within it.
const base = "https://altnovatrail.github.io/widgets/handles/";
const namePattern = /^[a-z][a-z0-9_]{0,63}$/;

/** A widget's handles by their names, each with the check of its arguments. */
export class Handles<Scene, State extends Json, Move extends Json, D> {
  readonly #byName = new Map<string, Handle<Scene, State, Move, D>>();
  readonly #schemas: Schemas;

  /**
   * The shell's handles and the kind's. Throws where a name is given twice or is no snake_case,
   * where a class is none of the three, or where a schema of arguments is no closed object or uses
   * a keyword the shell's reader does not read.
   */
  constructor(
    kind: Pick<WidgetKind<Scene, State, Move>, "camera"> & {
      readonly handles?: readonly Handle<Scene, State, Move, D>[];
    },
  ) {
    const all = [
      ...(shellHandles(kind.camera === true) as readonly Handle<Scene, State, Move, D>[]),
      ...(kind.handles ?? []),
    ];
    const schemas: object[] = [];
    for (const handle of all) {
      if (!namePattern.test(handle.name)) throw new Error(`a handle's name ${handle.name}`);
      if (this.#byName.has(handle.name)) throw new Error(`a handle named twice: ${handle.name}`);
      if (!["show", "rewind", "solve"].includes(handle.class)) {
        throw new Error(`the handle ${handle.name} has no class of rights`);
      }
      const input = handle.inputSchema;
      if (input.type !== "object" || input.unevaluatedProperties !== false) {
        throw new Error(`the arguments of the handle ${handle.name} are no closed object`);
      }
      this.#byName.set(handle.name, handle);
      schemas.push({ ...input, $id: `${base}${handle.name}` });
    }
    this.#schemas = new Schemas(schemas);
  }

  /** The handle of a name, if the widget has one. */
  get(name: string): Handle<Scene, State, Move, D> | undefined {
    return this.#byName.get(name);
  }

  /** Every handle, the shell's first. */
  list(): readonly Handle<Scene, State, Move, D>[] {
    return [...this.#byName.values()];
  }

  /** Whether the arguments pass the schema of the handle of a name. */
  fits(name: string, args: unknown): boolean {
    return this.#schemas.errors(`${base}${name}`, args).length === 0;
  }
}
