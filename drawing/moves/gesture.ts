// What the learner's touch and keys mean on the panel of moves, with no DOM. On jugs a move is two
// taps, where the water comes from and where it goes: the tap and then a jug fills it, a jug and then
// the sink empties it, a jug and then another pours the one into the other; the jug first and the tap
// after it fill it too, for water comes from the tap alone. The part tapped first stays chosen, and
// tapped again it is let go. On two ways a tap on a log not filled yet lays its way whole; on a road
// a tap on the button runs a minute, and one on a number of a riddle's row chooses it. What the panel says after a tap is what to tap next, why the
// rules took no move, that the log had the line already, or the line the move wrote.
import type { Water } from "../../kinds/moves/jugs.js";
import type { Move } from "../../kinds/moves/kind.js";
import {
  jugPart,
  linePart,
  MINUTE,
  optionPart,
  SINK,
  TAP,
  wayPart,
} from "../../kinds/moves/parts.js";
import type { Scene } from "../../kinds/moves/scene.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import type { LaidLog } from "./logLayout.js";
import { followed, repeated, type Seen, written } from "./rows.js";
import { waterParts } from "./showings.js";
import {
  jugFirstSaid,
  jugsSaid,
  jugWords,
  type Language,
  refusalSaid,
  repeatedSaid,
  roadWords,
  said,
} from "./text.js";

/** A part a tap lands on. */
export type Target = Aimed;

/** What a tap does: plays a move, or chooses a part for the next tap, none to let it go. */
export type Act =
  { readonly move: Move } | { readonly choose: string | undefined; readonly says: string };

const jugOf = (scene: Scene, part: string): string | undefined =>
  scene.mode === "jugs" ? scene.jugs.find(({ id }) => jugPart(id) === part)?.id : undefined;

/** What a tap on a part does with a part chosen before it or none. */
export function act(scene: Scene, part: string, chosen: string | undefined, lang: Language): Act {
  if (scene.mode === "road") {
    const n = scene.box?.find((number) => optionPart(number) === part);
    return { move: n === undefined ? { minute: 1 } : { choose: n } };
  }
  const way = scene.ways?.find(({ id }) => wayPart(id) === part);
  if (way !== undefined) return { move: { lay: way.id } };
  const w = jugsSaid(scene, lang);
  if (part === chosen) return { choose: undefined, says: "" };
  const [jug, before] = [
    jugOf(scene, part),
    chosen === undefined ? undefined : jugOf(scene, chosen),
  ];
  if (part === TAP) {
    return before === undefined ? { choose: TAP, says: w.fillWhich } : { move: { fill: before } };
  }
  if (part === SINK) {
    return before === undefined
      ? { choose: undefined, says: w.chooseFirst }
      : { move: { empty: before } };
  }
  if (jug !== undefined && chosen === TAP) return { move: { fill: jug } };
  if (jug !== undefined && before !== undefined && scene.moves.includes("pour")) {
    return { move: { pour: { from: before, to: jug } } };
  }
  return { choose: part, says: jugFirstSaid(scene, lang) };
}

/** The parts a move's taps land on, in their order, which a lesson's next tap marks. */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("minute" in move) return [MINUTE];
  if ("choose" in move) return [optionPart(move.choose)];
  if ("lay" in move) return [wayPart(move.lay)];
  return waterParts(move as Water);
}

/** How many states a move is made by: a minute each, every other move one. */
export const states = (move: Move): number => ("minute" in move ? move.minute : 1);

/**
 * What the panel says after a move a tap made: that the log held its line already, or that the
 * moves told have another one there — both said for the eye too —; else the line it wrote.
 */
export function movedSaid(
  seen: Seen,
  log: LaidLog,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  lang: Language,
): { readonly words: string; readonly seen: boolean } {
  const { scene } = seen;
  if (scene.mode === "jugs" && scene.ways === null) {
    const told = scene.goal?.asks === "after";
    if (told && followed(seen) === undefined) {
      return { words: said(lang).otherMove, seen: true };
    }
    const line = told ? undefined : repeated(seen);
    if (line !== undefined) return { words: repeatedSaid(line, lang), seen: true };
  }
  const slot = Math.min(written(seen), log.rows.length) - 1;
  const id = log.way === null ? linePart(slot) : wayPart(log.way);
  return { words: cursorSaid(parts.find((part) => part.id === id)), seen: false };
}

/**
 * Whether the panel lays the learner's undo and reset over a scene: one whose learner plays moves of
 * their own. A way of the scene's, laid whole, is no such move, and its log is there to be compared.
 */
export const undoes = (scene: Scene): boolean =>
  scene.mode === "road" ? scene.minute : scene.moves.length > 0;

/** The words a tap on a scene may bring to the line under the panel; none on two ways. */
export function barWords(scene: Scene, lang: Language): readonly string[] {
  if (scene.mode === "road") return scene.minute ? roadWords(scene.unit, lang) : [];
  return scene.moves.length > 0 ? jugWords(scene, lang) : [];
}

/** Why the rules refused a move. */
export const refused = (scene: Scene, reason: string, lang: Language): string =>
  refusalSaid(scene, reason, lang);
