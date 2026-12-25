// The rules of a row of things alike that stand one of two ways, turned over exactly so many at a
// move: a thing turned over stands the other way. How many stand up is all a state says, for which
// of things alike they are changes nothing of what can come, and a move says how many of those
// turned over stood up and how many did not.

/** What stands in the row, each a picture with an upper and a lower side of its own. */
export const looks = ["cup", "card", "lamp", "disc"] as const;
export type Look = (typeof looks)[number];

export interface Things {
  readonly look: Look;
  readonly count: number;
  /** The places, from 1 at the left, of those that stand up at first, in their order. */
  readonly up: readonly number[];
  /** How many are turned over at a move. */
  readonly turn: number;
}

/** The things of a move: how many of them stood up before it, and how many did not. */
export type Turned = { readonly up: number; readonly down: number };

/**
 * How many stand up after a move, or why it is none: not-so-many, more or fewer turned over than a
 * move turns; not-there, more than stand so.
 */
export function turnOver({ count, turn }: Things, up: number, move: Turned): number | string {
  if (move.up + move.down !== turn) return "not-so-many";
  if (move.up > up || move.down > count - up) return "not-there";
  return up - move.up + move.down;
}

/** Every move from so many standing up, those that bring the most up first. */
export const turns = (things: Things, up: number): readonly Turned[] =>
  Array.from({ length: things.turn + 1 }, (_, n) => ({ up: n, down: things.turn - n })).filter(
    (move) => typeof turnOver(things, up, move) !== "string",
  );

/**
 * The numbers that can stand up after exactly so many moves, or after any number of them, none
 * among them, where `moves` is null: each with a way of moves to it, the shortest of any number.
 */
export function reached(
  things: Things,
  moves: number | null,
): ReadonlyMap<number, readonly Turned[]> {
  const kept = new Map<number, readonly Turned[]>();
  let now: ReadonlyMap<number, readonly Turned[]> = new Map([[things.up.length, []]]);
  // Past as many moves as there are numbers no new one comes.
  for (let made = 0; made <= (moves ?? things.count); made++) {
    if (made > 0) {
      const next = new Map<number, readonly Turned[]>();
      for (const [up, way] of now) {
        for (const move of turns(things, up)) {
          const left = turnOver(things, up, move) as number;
          if (!next.has(left)) next.set(left, [...way, move]);
        }
      }
      now = next;
    }
    if (moves === null) for (const [up, way] of now) if (!kept.has(up)) kept.set(up, way);
  }
  return moves === null ? kept : now;
}
