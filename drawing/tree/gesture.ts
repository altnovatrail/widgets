// What the learner's touch and keys mean on the panel of tree, with no DOM: a touch that starts and
// ends on the same target is a tap there, and each target plays one move. In the mode of ways a
// node laid and not grown with children to grow, anywhere in its cell, plays grow, where the scene
// plays it; an option plays choose, which the rules let go at a second tap on the option chosen.
// The root grown, a node grown, a leaf, a tick cell, a group of the choices and its things take no
// tap: they are the pen's, or the state's. The move of a fork's option, grow-all, is no tap: a
// lesson's fork plays it by its view. In the mode of coins a coin of a holder left, any of its
// value, plays take, and a kind of the strip take or guess, as the scene plays them, but for a tray
// full; a holder an option names, anywhere on its label or frame but a coin that takes, and an
// option play choose. A good, its tag and the tray take no tap, nor a coin taken or hidden but as
// part of a holder that chooses. The arrows move a cursor along the targets
// — the nodes top down, then the options; each holder's coins and the holder, the strip, the
// options —, and Enter or Space taps there. What the panel says after a tap is the part it acted
// on as it stands: the node grown, the option or the holder chosen or let go, the tray a take fills
// — the coin taken where the scene has no tray —, the hidden coins a guess tries.

import { coinAt, coinPart, HIDDEN, kindPart, takenCount } from "../../kinds/tree/coins.js";
import { type Move, type Scene, type State, takenIn } from "../../kinds/tree/kind.js";
import { optionPart } from "../../kinds/tree/scene.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import { type CoinsLayout, TRAY } from "./coinsLayout.js";
import { takenPlaces } from "./coinsShown.js";
import type { Layout } from "./layout.js";
import { isCoins, type TreeLayout } from "./modes.js";
import { targetsOf } from "./shown.js";

/**
 * What a tap lands on: its part, its box, the move it plays, and the part whose words the panel
 * says after it, where that is another than its own.
 */
export interface Target extends Aimed {
  readonly move: Move;
  readonly said?: string;
}

/**
 * What a tap may land on at a state of ways, in the keys' order: each node laid and not grown with
 * children to grow, top to bottom, where the scene plays grow; the options, where it plays choose.
 */
export function targets(l: Layout, scene: Scene, state: State): readonly Target[] {
  const options = new Map(l.options.map((o) => [optionPart(o.option.id), o.option.id] as const));
  return targetsOf(l, scene, state).map((aimed): Target => {
    const option = options.get(aimed.id);
    return { ...aimed, move: option === undefined ? { grow: aimed.id } : { choose: option } };
  });
}

/**
 * What a tap may land on at a state of coins, in the keys' order: where the scene plays take and
 * the tray has room, each coin of a holder not taken and not hidden, in its place; each holder an
 * option names, where it plays choose, after its coins, so a tap on a coin takes it; the strip's
 * kinds, where it plays take and the tray has room, or guess; and the options, where it plays
 * choose. Each move is one the rules take.
 */
export function coinTargets(l: CoinsLayout, scene: Scene, state: State): readonly Target[] {
  const coins = scene.coins;
  if (coins === null) return [];
  const taken = takenIn(coins, state);
  const take = scene.take && (coins.tray === null || takenCount(taken) < coins.tray);
  const named = new Set(scene.choose ? (scene.options ?? []).map((o) => o.id) : []);
  const hidden = l.holders.flatMap((h) => h.coins).find((c) => c.coin === HIDDEN);
  const holders = l.holders.flatMap((h): Target[] => {
    const list = taken.get(h.holder.id) ?? [];
    const gone = takenPlaces(h.holder, list);
    const coinsLeft = take
      ? h.coins
          .filter((c) => c.coin !== HIDDEN && !gone.has(c.place))
          .map((c): Target => {
            const next = takenPlaces(h.holder, [...list, c.coin as number]);
            const place = [...next].find((p) => !gone.has(p)) as number;
            const ring = h.coins[place - 1]?.id as string;
            return { id: c.id, box: c.box, move: { take: c.id }, said: l.tray ? TRAY : ring };
          })
      : [];
    const chosen: Target[] = named.has(h.holder.id)
      ? [{ id: h.id, box: h.box, move: { choose: h.holder.id } }]
      : [];
    return [...coinsLeft, ...chosen];
  });
  const strip = l.strip.flatMap((k): Target[] => {
    if (take) return [{ id: k.id, box: k.box, move: { take: k.id }, said: TRAY }];
    if (scene.guess) return [{ id: k.id, box: k.box, move: { guess: k.value }, said: hidden?.id }];
    return [];
  });
  const options = scene.choose
    ? l.options.map((o): Target => {
        const id = optionPart(o.option.id);
        return { id, box: o.box, move: { choose: o.option.id } };
      })
    : [];
  return [...holders, ...strip, ...options];
}

/** What a tap may land on at a state, in the keys' order, in the layout's mode. */
export const reachOf = (l: TreeLayout, scene: Scene, state: State): readonly Target[] =>
  isCoins(l) ? coinTargets(l, scene, state) : targets(l, scene, state);

/**
 * The parts a move acts on, by their IDs: a lesson's next tap marks them — the node a grow grows,
 * the option a choice chooses, the coin or the kind a take takes, any coin of a holder's value by
 * the first of them, which stays laid while one of its value is left, the kind a guess tries. A
 * fork's grow-all is no tap and marks none.
 */
export function movedParts(stage: { readonly move: Move }, scene?: Scene): readonly string[] {
  const { move } = stage;
  if ("grow" in move) return [move.grow];
  if ("choose" in move) return [optionPart(move.choose)];
  if ("guess" in move) return [kindPart(move.guess)];
  if (!("take" in move)) return [];
  const coin = scene?.coins ? coinAt(scene.coins, move.take) : null;
  if (coin === null || coin.value === HIDDEN) return [move.take];
  return [coinPart(coin.holder.id, coin.holder.coins.indexOf(coin.value) + 1)];
}

/** What the panel says after a tap: the part it acted on as it stands, by its label and its look. */
export const tapSaid = (
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
): string => cursorSaid(parts.find((part) => part.id === (target.said ?? target.id)));
