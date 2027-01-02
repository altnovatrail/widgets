// What the learner's touch and keys mean on the panel of tree, with no DOM: a touch that starts and
// ends on the same target is a tap there, and each target plays one move. In the mode of ways a
// node laid and not grown with children to grow, anywhere in its cell, plays grow, where the scene
// plays it; an option plays choose, which the rules let go at a second tap on the option chosen. In
// either mode a target takes a finger a little past its box, where nothing else laid is in its way.
// The root grown, a node grown, a leaf, a tick cell, a group of the choices and its things take no
// tap: they are the pen's, or the state's. The move of a fork's option, grow-all, is no tap: a
// lesson's fork plays it by its view. In the mode of coins a coin of a holder left, any of its
// value, plays take, and a kind of the strip take or guess, as the scene plays them, but for a tray
// full; the button beside the table plays keep once a coin lies in the tray, whatever it makes, so
// that the rules say why it is no payment; a holder an option names, anywhere on its label or frame
// but a coin that takes, and an option play choose. Of places the one button plays open or same; of
// matches a cell plays turn, but one whose result the statement tells. Of equal cases a card, a case,
// a number and a cell play their mode's own moves, and the button joins every pair. A good, its tag
// and the tray take no tap, nor a coin taken or hidden but as part of a holder that chooses. The
// arrows move a cursor along the targets — the nodes top down, then the options; each holder's
// coins and the holder, the strip, the options —, and Enter or Space taps there. What the panel
// says after a tap is the part it acted on as it stands: the node grown, the option or the holder
// chosen or let go, the tray a take fills — the coin taken where the scene has no tray —, the
// hidden coins a guess tries, the line of the table a payment kept becomes, the place a tap opens,
// the match turned.

import { OPEN, placePart, SAME, SET } from "../../kinds/tree/choices.js";
import { inPlaces, isFramed, openOf } from "../../kinds/tree/choicesPlay.js";
import { coinAt, coinPart, HIDDEN, kindPart, TRAY, takenCount } from "../../kinds/tree/coins.js";
import { keptIn, type Move, type Scene, type State, takenIn } from "../../kinds/tree/kind.js";
import { type Matches, matchAt } from "../../kinds/tree/matches.js";
import { inMatches } from "../../kinds/tree/matchesPlay.js";
import { optionPart } from "../../kinds/tree/scene.js";
import { inTable, KEEP, kindsOf, lineOf, wayPart } from "../../kinds/tree/table.js";
import type { Box } from "../frame.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import { casesMoved, casesTaps } from "./casesPanel.js";
import type { CoinsLayout } from "./coinsLayout.js";
import { takenPlaces } from "./coinsShown.js";
import type { Layout } from "./layout.js";
import { cellsOf, matchesTaps } from "./matchesShown.js";
import { isCases, isCoins, partsAt, type TreeLayout } from "./modes.js";
import { placesTaps } from "./placesShown.js";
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
 * kinds, where it plays take and the tray has room, or guess; the button that keeps the tray's
 * payment, where the panel lays it and a coin lies in the tray; and the options, where it plays
 * choose. Each move is one the rules take, but a payment kept that is not the price or stands in
 * the table already.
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
  const line = lineOf(kindsOf(coins), taken);
  const above = keptIn(scene, state).filter((way) => inTable(way, line) < 0).length;
  const keep: Target[] =
    l.keep === null || takenCount(taken) === 0
      ? []
      : [{ id: KEEP, box: l.keep, move: { keep: true }, said: wayPart(above + 1) }];
  const options = scene.choose
    ? l.options.map((o): Target => {
        const id = optionPart(o.option.id);
        return { id, box: o.box, move: { choose: o.option.id } };
      })
    : [];
  return [...holders, ...strip, ...keep, ...options];
}

/**
 * The side a target's reach grows to where nothing else is laid in its way, CSS px: a phone draws a
 * high sheet back to about three quarters, where 60 are the 44 a finger asks.
 */
export const FINGER = 60;

/** The sides of a box, across and down. */
const edgesOf = (b: Box) => ({ x: [b.x, b.x + b.width], y: [b.y, b.y + b.height] }) as const;

/**
 * Each target with its box grown about its middle toward a finger's side, up to halfway to another
 * target and up to the edge of any other part, so that no two reach over one point and a touch on a
 * part that takes no tap plays nothing. A part laid within another — a coin in its holder — is not
 * in its way, nor is the other in the part's; but within another target, a holder that chooses, a
 * coin keeps to its box, since the frame round it is the holder's.
 */
export function reaching(
  aims: readonly Target[],
  parts: readonly Pick<StagePart, "id" | "box">[],
): readonly Target[] {
  const taps = new Map(aims.map((t) => [t.id, t.box] as const));
  const laid = [
    ...[...taps].map(([id, box]) => ({ id, box })),
    ...parts.filter(({ id }) => !taps.has(id)),
  ];
  return aims.map((target): Target => {
    const own = edgesOf(target.box);
    const grown = {
      x: Math.max(0, FINGER - target.box.width) / 2,
      y: Math.max(0, FINGER - target.box.height) / 2,
    };
    const room = { x: [grown.x, grown.x], y: [grown.y, grown.y] };
    for (const { id, box } of laid) {
      if (id === target.id) continue;
      const its = edgesOf(box);
      // How far the other lies off, before (0) or after (1) the target, along each axis.
      const off = (["x", "y"] as const).flatMap((axis) => [
        { axis, side: 0, by: own[axis][0] - its[axis][1] },
        { axis, side: 1, by: its[axis][0] - own[axis][1] },
      ]);
      const away = off.reduce(
        (far, o) => (o.by > far.by ? o : far),
        off[0] as (typeof off)[number],
      );
      // An edge two boxes share comes off a hundredth over or under nothing by the arithmetic.
      if (away.by < -0.01) {
        if (taps.has(id) && box.width > target.box.width) {
          room.x = [0, 0];
          room.y = [0, 0];
        }
        continue;
      }
      const least = Math.max(0, taps.has(id) ? away.by / 2 : away.by);
      const [axis, side] = [room[away.axis], away.side];
      axis[side] = Math.min(axis[side] as number, least);
    }
    const [left, right] = room.x as [number, number];
    const [above, below] = room.y as [number, number];
    const { x, y, width, height } = target.box;
    return {
      ...target,
      box: {
        x: x - left,
        y: y - above,
        width: left + width + right,
        height: above + height + below,
      },
    };
  });
}

/** What a tap may land on at a state, in the layout's mode, by the boxes of its parts. */
export function aimsOf(l: TreeLayout, scene: Scene, state: State): readonly Target[] {
  if (isCases(l)) return casesTaps(l, scene, state);
  if ("places" in l) {
    if (!inPlaces(scene)) return [];
    // The place opened, or the frame laid, says what the tap did; a frame let go, the button.
    const opened = placePart(openOf(scene, state) + 1);
    return placesTaps(l, scene, state).map((tap): Target => {
      if (tap.id === OPEN) return { ...tap, said: opened };
      return tap.id === SAME && !isFramed(scene, state) ? { ...tap, said: SET } : tap;
    });
  }
  if ("teams" in l) return inMatches(scene) ? matchesTaps(l, scene) : [];
  return isCoins(l) ? coinTargets(l, scene, state) : targets(l, scene, state);
}

/** What a tap may land on at a state, in the keys' order, in the layout's mode, as far as it reaches. */
export const reachOf = (l: TreeLayout, scene: Scene, state: State): readonly Target[] =>
  reaching(aimsOf(l, scene, state), partsAt(l, scene, state, "en"));

/** The cells of a match, by either: the one of its first team's row first. */
function bothCells({ matches }: Scene, part: string): readonly string[] {
  const match = matches === null ? undefined : matchAt(matches, part);
  return match === undefined ? [part] : cellsOf(matches as Matches, match.id);
}

/**
 * The parts a move acts on, by their IDs: a lesson's next tap marks them — the node a grow grows,
 * the option a choice chooses, the coin or the kind a take takes, any coin of a holder's value by
 * the first of them, which stays laid while one of its value is left, the kind a guess tries, the
 * button that keeps a payment, opens a place or frames a set, a match by both its cells. A fork's
 * grow-all, a line or a claim it supposes and a table it lays are no taps and mark none.
 */
export function movedParts(stage: { readonly move: Move }, scene?: Scene): readonly string[] {
  const { move } = stage;
  if ("grow" in move) return [move.grow];
  if ("choose" in move) return [optionPart(move.choose)];
  if ("guess" in move) return [kindPart(move.guess)];
  if ("keep" in move) return [KEEP];
  if ("open" in move) return [OPEN];
  if ("same" in move) return [SAME];
  if ("turn" in move) return scene === undefined ? [move.turn] : bothCells(scene, move.turn);
  if (!("take" in move)) return casesMoved(move);
  const coin = scene?.coins ? coinAt(scene.coins, move.take) : null;
  if (coin === null || coin.value === HIDDEN) return [move.take];
  return [coinPart(coin.holder.id, coin.holder.coins.indexOf(coin.value) + 1)];
}

/** What the panel says after a tap: the part it acted on as it stands, by its label and its look. */
export const tapSaid = (
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
): string => cursorSaid(parts.find((part) => part.id === (target.said ?? target.id)));
