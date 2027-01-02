// What the solver's showings of expr lay, read off the chain with no search, worked out with no
// DOM: the run, the number of every tile the scene leaves empty; the machine turned round, the
// opposite of each box; and the answer, the number of the tile asked or the operation of the box
// asked, with its card of the row of options while a tap on it answers. A showing is the scene's, so it
// shows on a chain past the kind's limits; it covers what the learner put on a place, so the panel
// lets it go once it lays another version. The turned machine is written in the turned boxes the
// panel lays, and laid whole in the row's room, kept under every chain, where it lays none: where
// the scene turns no machine, or under a box whose turned box a lesson's step hides.
import {
  ASKED,
  type Card,
  cardPart,
  type Op,
  opPart,
  opposite,
  opText,
  tilePart,
  turnedPart,
} from "../../kinds/expr/chain.js";
import { answerOf, type Scene } from "../../kinds/expr/scene.js";
import type { SceneShowings } from "../handles.js";
import { type Drawn, words } from "../line/shapes.js";
import type { Mark } from "../solver.js";
import { type Layout, turnedBox, writtenSize } from "./layout.js";
import { bothShown, type LetterShowing, letterAnswer, letterRun } from "./letterShowings.js";
import type { Laid } from "./showing.js";
import { opWritten } from "./text.js";

/**
 * What a showing lays: the run's numbers, by their tiles' parts; what each box of the machine
 * turned round does, from the left, or null where it is not shown; and the place asked, by its
 * part, with the card that answers it, or null; with a letter, what it lays there.
 */
export interface Showing {
  readonly run: ReadonlyMap<string, number>;
  readonly turned: readonly Op[] | null;
  readonly answer: { readonly part: string; readonly card: Card } | null;
  readonly letter?: LetterShowing;
}

/** A panel that lays the solver's showings. */
export type Showings = SceneShowings<Showing>;

const NOTHING: Showing = { run: new Map(), turned: null, answer: null };

/**
 * The machine's run: the number of every tile the scene leaves empty, as the chain tells it —
 * forward from the tile in, or back from the tile out where the tile in is asked. The tile asked
 * is the answer's. With a letter, what every box holds. Refused on a scene of rule cards or of a
 * walk, and where no tile is empty.
 */
export function runShown(scene: Scene): Showing | "no-chain" | "no-run" {
  if (scene.mode === "letter") return { ...NOTHING, letter: letterRun(scene) };
  if (scene.mode !== "chain") return "no-chain";
  const run = new Map(
    scene.tiles.flatMap((tile, i) =>
      tile === null ? [[tilePart(i + 1), scene.told.tiles[i] as number] as const] : [],
    ),
  );
  return run.size === 0 ? "no-run" : { ...NOTHING, run };
}

/**
 * The machine turned round: the opposite of each box, from the left. Refused on a scene of rule
 * cards or of a walk; where a box is asked, since its opposite would say what it does and the way
 * back goes through boxes one knows; and where the scene gives every turned box.
 */
export function turnedShown(scene: Scene): Showing | "no-chain" | "no-turned" {
  if (scene.mode !== "chain") return "no-chain";
  const given = scene.turned?.every((box) => box !== null) === true;
  if (scene.ops.includes(null) || given) return "no-turned";
  return { ...NOTHING, turned: scene.told.ops.map(opposite) };
}

/**
 * The answer: the number of the tile the goal names, asked or left empty, or the operation of the
 * box asked; with no goal of a tile or a box, the number of the tile asked or the operation of the
 * box asked, so it shows on a fork, whose scene has none. Refused on a scene of rule cards or of a
 * walk, and where the chain asks no tile and no box and the goal names none. With a letter, its
 * number, or what the goal asks of a box.
 */
export function answerShown(scene: Scene): Showing | "no-chain" | "no-asked" {
  if (scene.mode === "letter") return { ...NOTHING, letter: letterAnswer(scene) };
  if (scene.mode !== "chain") return "no-chain";
  const goal = scene.goal;
  const answer = answerOf(scene);
  if (goal !== null && answer !== null && ("tile" in goal || "op" in goal)) {
    return { ...NOTHING, answer: { part: "tile" in goal ? goal.tile : goal.op, card: answer } };
  }
  const tile = scene.tiles.indexOf(ASKED);
  if (tile >= 0) {
    return {
      ...NOTHING,
      answer: { part: tilePart(tile + 1), card: scene.told.tiles[tile] as number },
    };
  }
  const op = scene.ops.indexOf(null);
  if (op < 0) return "no-asked";
  return {
    ...NOTHING,
    answer: { part: opPart(op + 1), card: opText(scene.told.ops[op] as Op) },
  };
}

/** Two showings of one version as one: the runs of both, the turned machine and the answer of either. */
export function joined(a: Showing, b: Showing): Showing {
  const letter = bothShown(a.letter, b.letter);
  return {
    run: new Map([...a.run, ...b.run]),
    turned: b.turned ?? a.turned,
    answer: b.answer ?? a.answer,
    ...(letter === undefined ? {} : { letter }),
  };
}

/**
 * What a showing writes on the places to fill, by their parts, in place of what the state holds
 * there: the run's number on each empty tile, the answer on the place asked, and the opposite of
 * its box on each turned box the scene leaves empty.
 */
export function shownOn(scene: Scene, showing: Showing | undefined): ReadonlyMap<string, Laid> {
  const laid = new Map<string, Laid>();
  if (showing === undefined || scene.mode !== "chain") return laid;
  for (const [part, n] of showing.run) laid.set(part, { card: n, look: "run" });
  (scene.turned ?? []).forEach((box, i) => {
    const op = showing.turned?.[i];
    if (box === null && op !== undefined) {
      laid.set(turnedPart(i + 1), { card: opText(op), look: "turned" });
    }
  });
  if (showing.answer !== null) {
    laid.set(showing.answer.part, { card: showing.answer.card, look: "answer" });
  }
  return laid;
}

/**
 * The turned machine a showing lays whole where the panel lays no turned box: in the row's room, a
 * frame under each such box with the opposite of the box written in it, and the arrows pointing
 * left beside it — under every box where the scene turns no machine, under a box whose turned box
 * a lesson's step hides where it does. They are no parts, and no tap fills them.
 */
export function laidTurned(
  scene: Scene,
  l: Layout,
  showing: Showing | undefined,
): readonly Drawn[] {
  const turned = showing?.turned ?? null;
  const c = l.chain;
  if (turned === null || c === null || scene.mode !== "chain") return [];
  const laid = new Set(l.turned.map((place) => place.id));
  return l.room.flatMap((place, i) => {
    const op = turned[i];
    if (op === undefined || laid.has(place.id)) return [];
    const { box } = place;
    return [
      ...turnedBox(l, box, "op laid", "arrow laid"),
      words(
        "shown turned",
        box.x + box.width / 2,
        box.y + box.height / 2,
        writtenSize(c, opText(op), box.width),
        opWritten(op, l.lang),
      ),
    ];
  });
}

/**
 * The marks a showing lays: the answer's card of the row of options, where the goal asks that tile or box,
 * while a tap on the card gives the answer or the answer stands. With no place chosen the tap is the
 * choice of the card, which a wrong card on the place asked outweighs; with a place chosen it puts
 * the card there, the answer only on the place asked. So it takes the cards on places and the place
 * chosen, by its part, or none.
 */
export function showingMarks(
  scene: Scene,
  showing: Showing | undefined,
  filled: ReadonlyMap<string, Card>,
  place: string | null,
): readonly Mark[] {
  const answer = showing?.answer ?? null;
  if (answer === null || scene.mode !== "chain" || answerOf(scene) !== answer.card) return [];
  const there = filled.get(answer.part);
  // With the place asked chosen, its own card tapped again would take the answer off.
  const answers =
    place === null
      ? there === undefined || there === answer.card
      : place === answer.part && there !== answer.card;
  return answers ? [{ id: cardPart(answer.card), kind: "answer" }] : [];
}
