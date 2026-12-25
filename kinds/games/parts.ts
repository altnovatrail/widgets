// The parts of a scene of games, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: whose turn it is; the heap with each of its things and
// how many are left, or the cells of the strip and the counter; the button of each take, or, where
// the turn is the opponent's, the button of its move; the table with its numbers; the log, its
// rounds counted from the left, and in each round what the learner and the opponent took and what
// each left. They follow the scene, and of the state only whose turn it is, never the layout. A
// lesson's step may hide how many are left, the table and the log, each with all it holds, the room
// of each kept while something shown lies under it; and a button by its own part, its room kept.
import { type Turn, turns } from "./game.js";
import { positionOf, type State } from "./kind.js";
import { playsGame, rounds, type Scene } from "./scene.js";

/** The two numbers of a take in the log: how many were taken, and how many it left. */
export const entries = ["took", "left"] as const;
export type Entry = (typeof entries)[number];

export type Part =
  | { readonly id: string; readonly of: "turn" | "left" | "heap" | "counter" | "answer" }
  | { readonly id: string; readonly of: "table" | "log" }
  | { readonly id: string; readonly of: "thing" | "cell" | "take" | "number"; readonly n: number }
  | { readonly id: string; readonly of: "round"; readonly round: number }
  | {
      readonly id: string;
      readonly of: "entry";
      readonly round: number;
      readonly who: Turn;
      readonly entry: Entry;
    };

export const TURN = "turn";
export const LEFT = "left";
export const HEAP = "heap";
export const COUNTER = "counter";
export const ANSWER = "answer";
export const TABLE = "table";
export const LOG = "log";
export const thingPart = (n: number): string => `thing-${n}`;
export const cellPart = (n: number): string => `cell-${n}`;
export const takePart = (n: number): string => `take-${n}`;
export const numberPart = (n: number): string => `number-${n}`;
/** A round of the log, counted from 1 at the left. */
export const roundPart = (round: number): string => `${LOG}.${round}`;
/** A number of a round: what the child or the other took, or what the take left. */
export const entryPart = (round: number, who: Turn, entry: Entry): string =>
  `${roundPart(round)}.${who}-${entry}`;

/** The part of a number the scene shows to mark: of the table, or a cell of the strip. */
export const markPart = (scene: Pick<Scene, "board">, n: number): string =>
  scene.board.of === "heap" ? numberPart(n) : cellPart(n);

const upTo = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i + 1);

function laid(scene: Scene): Part[] {
  const { board } = scene;
  if (board.of === "strip") {
    const cells = upTo(board.cells).map((n): Part => ({ id: cellPart(n), of: "cell", n }));
    return [...cells, { id: COUNTER, of: "counter" }];
  }
  const things = upTo(board.count).map((n): Part => ({ id: thingPart(n), of: "thing", n }));
  const left: Part[] = playsGame(scene) ? [{ id: LEFT, of: "left" }] : [];
  return [...left, { id: HEAP, of: "heap" }, ...things];
}

function played(scene: Scene, state: State): Part[] {
  if (!scene.plays.has("take")) return [];
  const { left, turn } = positionOf(scene, state);
  if (left > 0 && turn === "other") return [{ id: ANSWER, of: "answer" }];
  return scene.rule.take.map((n): Part => ({ id: takePart(n), of: "take", n }));
}

function table({ board }: Scene): Part[] {
  if (board.of === "strip" || board.table === null) return [];
  const numbers = [0, ...upTo(board.table)];
  return [
    { id: TABLE, of: "table" },
    ...numbers.map((n): Part => ({ id: numberPart(n), of: "number", n })),
  ];
}

const log = (scene: Scene): Part[] => [
  { id: LOG, of: "log" },
  ...upTo(rounds(scene)).flatMap((round): Part[] => [
    { id: roundPart(round), of: "round", round },
    ...turns.flatMap((who) =>
      entries.map(
        (entry): Part => ({ id: entryPart(round, who, entry), of: "entry", round, who, entry }),
      ),
    ),
  ]),
];

/** The section a part goes with, by the ID a step hides it by; none for a part no step hides. */
function sectionOf(part: Part): string | undefined {
  if (part.of === "take" || part.of === "answer") return part.id;
  if (part.of === "left") return LEFT;
  if (part.of === "table" || part.of === "number") return TABLE;
  return part.of === "log" || part.of === "round" || part.of === "entry" ? LOG : undefined;
}

/**
 * Every part of the scene at a state, its start where none is given, in its order from the top: the
 * log, whose turn it is and how many are left only where the scene plays the game. The sections the
 * step hides are left out with all they hold, and so is each button it names; any other ID hides
 * nothing.
 */
export function parts(scene: Scene, hidden: readonly string[] = [], state: State = {}): Part[] {
  const all: Part[] = [
    ...(playsGame(scene) ? [{ id: TURN, of: "turn" } as const] : []),
    ...laid(scene),
    ...played(scene, state),
    ...table(scene),
    ...(playsGame(scene) ? log(scene) : []),
  ];
  return all.filter((part) => {
    const section = sectionOf(part);
    return section === undefined || !hidden.includes(section);
  });
}
