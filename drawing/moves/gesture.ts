// What the learner's touch and keys mean on the panel of moves, with no DOM. On jugs a move is two
// taps, where the water comes from and where it goes: the tap and then a jug fills it, a jug and
// then the sink empties it, a jug and then another pours the one into the other; the jug first and
// the tap after it fill it too, for water comes from the tap alone. The part tapped first stays
// chosen, and tapped again it is let go. On two ways a tap on a log not filled yet lays its way
// whole; on a road a tap on the button runs a minute, and one on a number of a riddle's row chooses
// it; of a train one on its button runs a second, and one on a number chooses it too. A river and a
// row of things turned over are sidesGesture.ts's, a board of numbers board.ts's. What the panel
// says after a tap is what to tap next, why the rules took no move, that the log had the line
// already, or the line the move wrote.
import { type Move, type State, standingOf } from "../../kinds/moves/kind.js";
import {
  CROSS,
  jugPart,
  linePart,
  MINUTE,
  optionPart,
  SECOND,
  SINK,
  TAP,
  TURN,
  wayPart,
} from "../../kinds/moves/parts.js";
import type { JugScene, RoadScene, Scene, TrainScene } from "../../kinds/moves/scene.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import { boardRows } from "./board.js";
import { boardSaid } from "./boardText.js";
import type { LaidLog } from "./logLayout.js";
import { panelOf } from "./own.js";
import { isOwn } from "./ownPanel.js";
import { followed, repeated, type Seen, written } from "./rows.js";
import { waterParts } from "./showings.js";
import { onSides } from "./sides.js";
import { sideRows, stoodBefore } from "./sidesRows.js";
import { sidesRefusal, sidesWords } from "./sidesText.js";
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
import { trainSaid } from "./trainText.js";

/** A part a tap lands on. */
export type Target = Aimed;

/** What a tap does: plays a move, or chooses a part for the next tap, none to let it go. */
export type Act =
  { readonly move: Move } | { readonly choose: string | undefined; readonly says: string };

const jugOf = (scene: Scene, part: string): string | undefined =>
  scene.mode === "jugs" ? scene.jugs.find(({ id }) => jugPart(id) === part)?.id : undefined;

/** What a tap on a part does with a part chosen before it or none. */
export function act(
  scene: JugScene | RoadScene | TrainScene,
  part: string,
  chosen: string | undefined,
  lang: Language,
): Act {
  if (scene.mode === "train" || scene.mode === "road") {
    const n = scene.box?.find((number) => optionPart(number) === part);
    if (n !== undefined) return { move: { choose: n } };
    return { move: scene.mode === "train" ? { second: 1 } : { minute: 1 } };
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

/**
 * The parts a move's taps land on, in their order, which a lesson's next tap marks; of a crossing
 * and of things turned over the button alone, for who goes hangs on where each one stands, as which
 * numbers of a board are tapped does.
 */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("minute" in move) return [MINUTE];
  if ("second" in move) return [SECOND];
  if ("choose" in move) return [optionPart(move.choose)];
  if ("lay" in move) return [wayPart(move.lay)];
  if ("cross" in move) return [CROSS];
  // A mode whose drawing has files of its own says it with the scene.
  if ("change" in move || "rest" in move || "meet" in move || "view" in move) return [];
  if ("wipe" in move) return [];
  return "turn" in move ? [TURN] : waterParts(move);
}

/**
 * How many states a move is made by: a minute or a second each, every other move one. On a stream,
 * whose button runs as many at once as its step, a move is one state too.
 */
export function states(move: Move): number {
  if ("minute" in move) return move.minute;
  return "second" in move ? move.second : 1;
}

/** How many lines a view has written in a log. */
function linesOf(seen: Seen, log: LaidLog): number {
  const { scene } = seen;
  if (scene.mode === "board") return boardRows(scene, seen, log).length;
  if (onSides(scene)) return sideRows(scene, seen, log, {}).length;
  return isOwn(scene) ? 0 : written({ ...seen, scene });
}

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
    const first = written({ ...seen, scene }) - log.rows.length;
    if (line !== undefined) return { words: repeatedSaid(line, line < first, lang), seen: true };
  }
  if (onSides(scene)) {
    const line = stoodBefore(scene, seen);
    const first = sideRows(scene, seen, log, {})[0]?.n ?? 0;
    if (line !== undefined) return { words: repeatedSaid(line, line < first, lang), seen: true };
  }
  const slot = Math.min(linesOf(seen, log), log.rows.length) - 1;
  const id = log.way === null ? linePart(slot) : wayPart(log.way);
  return { words: cursorSaid(parts.find((part) => part.id === id)), seen: false };
}

/**
 * Whether the panel lays the learner's undo and reset over a scene: one whose learner plays moves of
 * their own. A way of the scene's, laid whole, is no such move, and its log is there to be compared.
 */
export function undoes(scene: Scene): boolean {
  if (isOwn(scene)) return panelOf(scene).plays(scene);
  if (scene.mode === "boat") return scene.cross;
  if (scene.mode === "things") return scene.turn;
  if (scene.mode === "train") return scene.second;
  if (scene.mode === "board") return scene.wipe;
  return scene.mode === "road" ? scene.minute : scene.moves.length > 0;
}

/** The words a tap on a scene may bring to the line under the panel; none on two ways. */
export function barWords(scene: Scene, lang: Language): readonly string[] {
  if (isOwn(scene)) return panelOf(scene).words(scene, lang);
  if (scene.mode === "road") return scene.minute ? roadWords(scene.unit, lang) : [];
  if (scene.mode === "train") return scene.second ? [trainSaid(scene.train, lang).off] : [];
  if (scene.mode === "board") return scene.wipe ? [boardSaid(scene, lang).second] : [];
  if (onSides(scene)) {
    const words = sidesWords(scene, lang);
    return scene.mode === "boat" && scene.cross ? [...words, repeatedSaid(88, false, lang)] : words;
  }
  return scene.moves.length > 0 ? jugWords(scene, lang) : [];
}

/**
 * Why the rules refused a move, of a boat too heavy by what those aboard weigh, of two who may not
 * be left together by where all stand at a state.
 */
export function refused(
  scene: Scene,
  reason: string,
  lang: Language,
  move?: Move,
  state: State = {},
): string {
  if (isOwn(scene)) return panelOf(scene).refused(scene, reason, lang);
  if (scene.mode === "train") return reason === "off" ? trainSaid(scene.train, lang).off : "";
  // A tap on a board takes two numbers that stand there.
  if (scene.mode === "board") return "";
  if (!onSides(scene)) return refusalSaid(scene, reason, lang);
  const aboard = move !== undefined && "cross" in move ? move.cross : {};
  const at = scene.mode === "boat" ? standingOf(scene, state) : undefined;
  return sidesRefusal(scene, reason, aboard, lang, at);
}
