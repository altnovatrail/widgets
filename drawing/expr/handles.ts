// The handles of expr beside the shell's, all of the class solve: the taps of the panel on a chain
// — a card of Pip's box put on a place to fill, a card chosen — as the learner makes them; a number
// supposed in the tile in, which a lesson's fork plays by its option and no tap makes; and the
// solver's showings read off the chain: its run, the machine turned round and the answer. The kind
// has no handle of the class show of its own: the shell's highlight shows a part. The moves of rule
// cards and of a walk get their handles once the panel draws them.
import type { Card } from "../../kinds/expr/chain.js";
import file from "../../kinds/expr/expr.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
import type { Handle, HandleSpec } from "../../shell/widget.js";
import { moveHandle, sceneHandle } from "../handles.js";
import { answerShown, runShown, type Showing, type Showings, turnedShown } from "./answer.js";

/** A handle of expr, which acts with a panel that lays the solver's showings. */
export type ExprHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of expr's handles lists it. */
export function spec(name: string): HandleSpec {
  // The file is JSON by the schema of handles, which its test holds; TypeScript reads it as a union.
  const listed = file.handles as readonly unknown[] as readonly HandleSpec[];
  const found = listed.find((handle) => handle.name === name);
  if (found === undefined) throw new Error(`the file of handles of expr has no handle ${name}`);
  return found;
}

/** A showing's handle: what it lays, read off the scene, or why it is refused. */
const showing = (name: string, of: (scene: Scene) => Showing | string): ExprHandle =>
  sceneHandle(spec(name), of);

/** The handles of expr beside the shell's, in the order of their file. */
export const exprHandles: readonly ExprHandle[] = [
  // Their schemas hold each argument to its type: a place's part, a card, a number.
  moveHandle(spec("fill"), (args) => ({
    fill: { at: args.at as string, card: args.card as Card },
  })),
  moveHandle(spec("choose"), (args) => ({ choose: args.card as Card })),
  moveHandle(spec("suppose"), (args) => ({ suppose: { number: args.number as number } })),
  showing("show_run", runShown),
  showing("show_turned", turnedShown),
  showing("show_answer", answerShown),
];
