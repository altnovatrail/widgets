// How the panel of games goes from one state to the next over the time of a move, in Node.
import { expect, test } from "vitest";
import { MOST_MS, momentAt, motion, TAKE_MS } from "./motion.ts";
import { named, seenOf } from "./vectors.fixture.ts";

const key = named("games-heap-8");
const fork = named("games-fork-10");

test("a move goes take by take, and a mark, an undo and the same state at once", () => {
  const start = seenOf(key);
  const one = seenOf(key, [{ take: 2 }]);
  expect(motion(start, one)).toEqual({ takes: 2, ms: 2 * TAKE_MS });
  expect(motion(one, seenOf(key, [{ take: 2 }, { mark: 3 }]))).toBeUndefined();
  expect(motion(one, start)).toBeUndefined();
  const supposed = motion(seenOf(fork), seenOf(fork, [{ suppose: 2 }]));
  expect(supposed).toEqual({ takes: 3, ms: 3 * TAKE_MS });
  // Another option of the fork begins again from ten: every take of it runs, the first among them.
  const [three, two] = [seenOf(fork, [{ suppose: 3 }]), seenOf(fork, [{ suppose: 2 }])];
  expect(motion(three, two)?.takes).toBe(3);
  expect(motion(two, three)?.takes).toBe(2);
  expect(motion(two, seenOf(fork))).toBeUndefined();
  // A take of two heaps is told by its heap and its count, not by the object it stands in.
  const heaps = named("games-heaps-named");
  const [first, second] = [1, 2].map((heap) =>
    seenOf(heaps, [{ take: { heap: heap as 1 | 2, count: 1 } }]),
  ) as [ReturnType<typeof seenOf>, ReturnType<typeof seenOf>];
  expect(motion(seenOf(heaps), first)?.takes).toBe(2);
  expect(motion(first, seenOf(heaps, [{ take: { heap: 1, count: 1 } }]))).toBeUndefined();
  expect(motion(first, second)?.takes).toBe(2);
  const many = motion(start, seenOf(named("games-heap-36"), Array(5).fill({ take: 1 })));
  expect(many).toEqual({ takes: 10, ms: MOST_MS });
});

test("a moment tells the take on its way and those not begun", () => {
  const two = { takes: 2, ms: 1200 };
  expect(momentAt(two, 0)).toEqual({ back: 1, part: 0 });
  expect(momentAt(two, 0.25)).toEqual({ back: 1, part: 0.5 });
  expect(momentAt(two, 0.75)).toEqual({ back: 0, part: 0.5 });
  expect(momentAt(two, 1)).toEqual({ back: 0, part: 1 });
  expect(momentAt(two, 2)).toEqual({ back: 0, part: 1 });
});
