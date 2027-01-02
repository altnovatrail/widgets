// The parts of a scene of games, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: whose turn it is; the heap with each of its things and
// how many are left, or each of two so, its things named after it, "heap-2.thing-1"; or the cells of
// the strip and the counter; the button of each take, beside two heaps the one button that takes the
// things tapped, or, where the turn is the opponent's, the button of its move; the table with its
// numbers; the log, its rounds counted from the left, and in each round what the learner and the
// opponent took and what each left, of two heaps in either. They follow the scene, and of the state
// only whose turn it is, never the layout. A lesson's step may hide how many are left, the table and
// the log, each with all it holds, the room of each kept while something shown lies under it; and a
// button by its own part, its room kept. The parts of a game on places are placesParts.ts's.
import { type Heap, type Turn, total, turns } from "./game.js";
import { positionOf, type State } from "./kind.js";
import { type AnyScene, type AnyState, isPlaces } from "./modes.js";
import type { PlacesState } from "./placesKind.js";
import { type PlacesPart, placesParts } from "./placesParts.js";
import { type Board, buttonTakes, playsGame, rounds, type Scene } from "./scene.js";

/** The numbers of a take in the log: how many were taken, and how many it left, of two heaps in each. */
export type Entry = "took" | "left" | "left-1" | "left-2";
export const entries = ({ of }: Board): readonly Entry[] =>
  of === "heaps" ? ["took", "left-1", "left-2"] : ["took", "left"];

export type Part =
  | { readonly id: string; readonly of: "turn" | "counter" | "answer" | "go" }
  | { readonly id: string; readonly of: "left" | "heap"; readonly heap: Heap }
  | { readonly id: string; readonly of: "table" | "log" }
  | { readonly id: string; readonly of: "thing"; readonly heap: Heap; readonly n: number }
  | { readonly id: string; readonly of: "cell" | "take" | "number"; readonly n: number }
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
/** Beside two heaps: the button that takes the things tapped, and each heap with its own things. */
export const GO = "take";
export const heapPart = (heap: Heap): string => `${HEAP}-${heap}`;
export const leftPart = (heap: Heap): string => `${LEFT}-${heap}`;
export const thingPart = (n: number): string => `thing-${n}`;
export const heapThingPart = (heap: Heap, n: number): string => `${heapPart(heap)}.${thingPart(n)}`;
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
  scene.board.of === "strip" ? cellPart(n) : numberPart(n);

const upTo = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i + 1);

/** The two heaps' numbers, from the first. */
export const HEAPS: readonly Heap[] = [1, 2];

function laid(scene: Scene): Part[] {
  const { board } = scene;
  if (board.of === "heaps") {
    return HEAPS.flatMap((heap): Part[] => [
      ...(playsGame(scene) ? [{ id: leftPart(heap), of: "left", heap } as const] : []),
      { id: heapPart(heap), of: "heap", heap },
      ...upTo(board.counts[heap === 1 ? 0 : 1]).map(
        (n): Part => ({ id: heapThingPart(heap, n), of: "thing", heap, n }),
      ),
    ]);
  }
  if (board.of === "strip") {
    const cells = upTo(board.cells).map((n): Part => ({ id: cellPart(n), of: "cell", n }));
    return [...cells, { id: COUNTER, of: "counter" }];
  }
  const things = upTo(board.count).map(
    (n): Part => ({
      id: thingPart(n),
      of: "thing",
      heap: 1,
      n,
    }),
  );
  const left: Part[] = playsGame(scene) ? [{ id: LEFT, of: "left", heap: 1 }] : [];
  return [...left, { id: HEAP, of: "heap", heap: 1 }, ...things];
}

function played(scene: Scene, state: State): Part[] {
  if (!scene.plays.has("take")) return [];
  const { left, turn } = positionOf(scene, state);
  if (total(left) > 0 && turn === "other") return [{ id: ANSWER, of: "answer" }];
  if (scene.board.of === "heaps") return [{ id: GO, of: "go" }];
  return buttonTakes(scene).map((n): Part => ({ id: takePart(n), of: "take", n }));
}

function table({ board }: Scene): Part[] {
  if (board.of !== "heap" || board.table === null) return [];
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
      entries(scene.board).map(
        (entry): Part => ({ id: entryPart(round, who, entry), of: "entry", round, who, entry }),
      ),
    ),
  ]),
];

/** The section a part goes with, by the ID a step hides it by; none for a part no step hides. */
function sectionOf(part: Part): string | undefined {
  if (part.of === "take" || part.of === "go" || part.of === "answer") return part.id;
  if (part.of === "left") return part.id;
  if (part.of === "table" || part.of === "number") return TABLE;
  return part.of === "log" || part.of === "round" || part.of === "entry" ? LOG : undefined;
}

/** Every part of a scene of games on any board at a state, its start where none is given. */
export const parts = (
  scene: AnyScene,
  hidden: readonly string[] = [],
  state: AnyState = {},
): (Part | PlacesPart)[] =>
  isPlaces(scene)
    ? placesParts(scene, hidden, state as PlacesState)
    : countedParts(scene, hidden, state as State);

/**
 * Every part of a game on one count at a state, in its order from the top: the
 * log, whose turn it is and how many are left only where the scene plays the game. The sections the
 * step hides are left out with all they hold, and so is each button it names; any other ID hides
 * nothing.
 */
export function countedParts(
  scene: Scene,
  hidden: readonly string[] = [],
  state: State = {},
): Part[] {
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
