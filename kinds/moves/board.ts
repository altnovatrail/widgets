// The rules of a board of whole numbers: a move wipes two of them and writes in their place their
// difference, or their sum and so many more, until one is left. The numbers left are all a state says, each as often as it stands
// there and from the least, for where on the board a number is written changes nothing of what can
// come.

/** The numbers left, from the least. */
export type Left = readonly number[];

/** The two a move wipes, in either order. */
export type Wiped = readonly [number, number];

export const inOrder = (numbers: readonly number[]): Left => [...numbers].sort((a, b) => a - b);

export const sumOf = (left: Left): number => left.reduce((sum, n) => sum + n, 0);

/** What two become: their difference where null, else their sum and so many more, or fewer. */
export type Sum = number | null;

/** What two numbers become. */
export const becomes = ([a, b]: Wiped, sum: Sum): number =>
  sum === null ? Math.abs(a - b) : a + b + sum;

/**
 * The numbers left after a move, or why it is none: not-there, one of the two does not stand there.
 */
export function wipe(left: Left, two: Wiped, sum: Sum): Left | string {
  const kept = [...left];
  for (const n of two) {
    const at = kept.indexOf(n);
    if (at < 0) return "not-there";
    kept.splice(at, 1);
  }
  return inOrder([...kept, becomes(two, sum)]);
}

/** Every two numbers a move can wipe, those alike once, the greater of two first. */
export function pairs(left: Left): readonly Wiped[] {
  const found = new Map<string, Wiped>();
  left.forEach((b, i) => {
    for (const a of left.slice(i + 1)) found.set(`${a} ${b}`, [a, b]);
  });
  return [...found.values()];
}

/** Every number that can be the last one, with a way of moves to it. */
export function lastOnes(left: Left, sum: Sum): ReadonlyMap<number, readonly Wiped[]> {
  type Way = { readonly left: Left; readonly moves: readonly Wiped[] };
  let now: readonly Way[] = [{ left, moves: [] }];
  // Each move leaves one number fewer, so every board of a layer is as long as the others.
  for (let more = left.length; more > 1; more--) {
    const next = new Map<string, Way>();
    for (const at of now) {
      for (const two of pairs(at.left)) {
        const after = wipe(at.left, two, sum) as Left;
        const key = after.join(" ");
        if (!next.has(key)) next.set(key, { left: after, moves: [...at.moves, two] });
      }
    }
    now = [...next.values()];
  }
  return new Map(now.map((way) => [way.left[0] as number, way.moves]));
}

/**
 * The least and the greatest number sums can write: any of the numbers may have come together by
 * then, and so many together are always one number, whatever the order.
 */
export function sumsWithin(numbers: readonly number[], sum: number): readonly [number, number] {
  // What each few of the numbers become, none of them at first: the next number joins them or not.
  let few: readonly { readonly of: number; readonly is: number }[] = [{ of: 0, is: 0 }];
  for (const n of numbers) {
    few = [...few, ...few.map(({ of, is }) => ({ of: of + 1, is: of === 0 ? n : is + n + sum }))];
  }
  const written = few.filter(({ of }) => of > 1).map(({ is }) => is);
  return [Math.min(...written), Math.max(...written)];
}
