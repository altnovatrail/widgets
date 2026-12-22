// The room the balances of a count are laid in — those a learner moves, and those whose numbers
// answer the count —, from the scene alone, so that no move changes a size or moves a balance: the
// most things each pan can come to hold, how many balances stand in a line, how many things in a
// line of a pan and how large a thing is drawn. Nothing here names the DOM.
import { type Pan, startOf, type Weighed, weigh, weighsFrom } from "../../kinds/balance/level.js";
import type { Scene } from "../../kinds/balance/scene.js";
import { BESIDE_LINE, beamFor, type Sizes } from "./sizes.js";

/** The most balances in a line, and the most lines of things on a pan where balances share one. */
const IN_LINE = 3;
const LINES = 3;

/**
 * Past so many things on a pan, or with so many balances, an iPad draws a thing smaller, so that
 * three lines hold the things and one line the balances.
 */
const MANY = 12;
const SEVERAL = 3;

/** Both pans of a balance, the most things each can come to hold. */
export interface PanRoom {
  readonly left: number;
  readonly right: number;
}

/**
 * The states the learner's moves are followed to for the room: the scenes of the course hold a few
 * dozen, and one that holds more is laid by the first of them, its pans growing where a later one
 * holds more.
 */
const maxFollowed = 500;

/** The most things each pan comes to hold, the scene's balances and the pan the "?" is answered on. */
interface Followed {
  readonly balances: readonly PanRoom[];
  readonly asked: number;
}

const things = (pan: Pan): number =>
  pan.reduce((sum, item) => sum + ("thing" in item ? item.count : 0), 0);

const followed = new WeakMap<Scene, Followed>();

/** The states the moves reach, followed breadth first by the kind's rules, once a scene. */
function follow(scene: Scene): Followed {
  const known = followed.get(scene);
  if (known !== undefined) return known;
  // What a fork supposes changes no pan.
  const plain = { ...scene, suppose: false };
  const start = startOf(plain);
  const states = [start];
  const seen = new Set([JSON.stringify(start)]);
  for (const state of states) {
    for (const move of weighsFrom(plain, state)) {
      const played = weigh(plain, state, move);
      if (!played.ok || states.length >= maxFollowed) continue;
      const key = JSON.stringify(played.state);
      if (!seen.has(key)) states.push(played.state);
      seen.add(key);
    }
  }
  const most = (pan: (state: Weighed) => Pan) =>
    states.reduce((max, state) => Math.max(max, things(pan(state))), 0);
  const room: Followed = {
    balances: scene.balances.map((_, i) => ({
      left: most((state) => state.balances[i]?.left ?? []),
      right: most((state) => state.balances[i]?.right ?? []),
    })),
    asked: most((state) => state.asked ?? []),
  };
  followed.set(scene, room);
  return room;
}

/**
 * The room of each balance's pans: the most the moves leave on it, and where the scene supposes as
 * many more as the other pan comes to hold, put on it.
 */
export const roomsOf = (scene: Scene): readonly PanRoom[] =>
  follow(scene).balances.map(({ left, right }) =>
    scene.suppose ? { left: left + right, right: left + right } : { left, right },
  );

/** The most things the swaps leave on the pan of the "?" they lay on. */
export const askedRoom = (scene: Scene): number => follow(scene).asked;

/** The sizes a scene is drawn at, by the most things on a pan and how many balances it lays. */
export const sizesFor = (s: Sizes, most: number, balances: number): Sizes =>
  most > MANY || balances >= SEVERAL ? { ...s, ...s.small } : s;

/** How the balances stand: so many in a line, each a beam with so many things in a line of a pan. */
export interface Arranged {
  readonly inLine: number;
  readonly perLine: number;
}

/** The fewest things in a line of a pan, two at least, that keep it to two lines, as the width allows. */
export function perLineFor(s: Sizes, most: number, width: number): number {
  let fit = 1;
  while (beamFor(s, fit + 1) <= width) fit += 1;
  return Math.min(fit, Math.max(BESIDE_LINE, Math.ceil(most / 2)));
}

/**
 * The balances in lines of three, two or one, whichever leaves the panel the lowest and no pan a
 * stack: at most three lines of things, and at most one more than things in a line. One in a line
 * takes any number. Four stand two and two.
 */
export function arrange(s: Sizes, rooms: readonly PanRoom[], inner: number): Arranged {
  const most = Math.max(...rooms.flatMap((r) => [r.left, r.right]));
  const count = rooms.length;
  let best: Arranged & { height: number } = { inLine: 1, perLine: 1, height: Infinity };
  for (let inLine = Math.min(count, IN_LINE); inLine >= 1; inLine -= 1) {
    if (count === 4 && inLine === 3) continue;
    const column = (inner - (inLine - 1) * s.between) / inLine;
    if (inLine > 1 && beamFor(s, 1) > column) continue;
    const perLine = perLineFor(s, most, column);
    const lines = Math.ceil(most / perLine);
    if (inLine > 1 && lines > Math.min(LINES, perLine + 1)) continue;
    const stand = s.beamWidth + s.drop + s.clear + s.dish + s.foot.gap + s.foot.height + s.section;
    const height = Math.ceil(count / inLine) * (lines * (s.thing + s.gap) + stand);
    if (height < best.height) best = { inLine, perLine, height };
  }
  return { inLine: best.inLine, perLine: best.perLine };
}
