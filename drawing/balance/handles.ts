// The handles of balance beside the shell's, all of the class solve: the taps of the panel — an
// option or a number among the options chosen, a thing put on the row of the chain, a number written in
// a shape — as the learner makes them, and the moves a lesson's fork makes by its options — a thing
// supposed, a shape taken off both sides of a row, a shape or a number supposed off one side, a
// shape's number supposed, or what one of each comes to, some of a thing supposed off one pan or put on it —; a row added into the
// new row or taken off it, and half of it taken, or it shared; the moves on the
// balances, a thing or several of it off both pans, put by what weighs
// it or the pans shared, as the learner makes them by taps; a thing put on a pan or beside the balance
// and the pans weighed, where the learner weighs; on a beam at the mean a distance written, the groups
// moved and the pivot put; and
// the solver's showings read off the scene: what the balances tell, the shapes' numbers and the
// answer. The kind has no handle of the class show of its own: the shell's highlight shows a part.
import file from "../../kinds/balance/balance.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import { type End, ends } from "../../kinds/balance/lever.js";
import { isLever, type LeverMove } from "../../kinds/balance/leverKind.js";
import { distancePart, sizePart } from "../../kinds/balance/leverParts.js";
import {
  ASKED,
  buttonPart,
  isRows,
  placePart,
  WEIGH,
  weighsAsked,
} from "../../kinds/balance/parts.js";
import { asksCount, numberPart, optionPart } from "../../kinds/balance/scene.js";
import type { Arguments, Hand, Handle } from "../../shell/widget.js";
import { moveHandle, specIn } from "../handles.js";
import { answerShown, type Showing, type Showings, stepsShown, valuesShown } from "./answer.js";

/** A handle of balance, which acts with a panel that lays the solver's showings. */
export type BalanceHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of balance's handles lists it. */
export const spec = specIn("balance", file);

/**
 * Whether the lesson's step hides the row of the chain: the scene lays one on balances, and the
 * widget's parts, once laid, name no place of it. Parts not laid yet leave it shown.
 */
const rowHidden = (hand: Hand<Scene, State, Move, Showings>): boolean =>
  hand.scene.places > 0 &&
  !isRows(hand.scene) &&
  hand.parts.length > 0 &&
  !hand.parts.includes(placePart(1));

/**
 * Whether a move names an option, a number among the options, the "?" or the new row's button,
 * which the lesson's step hides,
 * which is none of the widget's parts while it stands: one of the scene the panel laid no part of.
 * Before the panel lays its parts the rules alone judge the call. A shape's number supposed names
 * its number by value, no part: a fork whose step hides the row of options supposes one all the
 * same, and the rules hold it to the scene's box.
 */
function namesHidden(hand: Hand<Scene, State, Move, Showings>, move: Move): boolean {
  if (hand.parts.length === 0) return false;
  const { scene } = hand;
  const hides = (id: string) => !hand.parts.includes(id);
  const option = (thing: unknown) =>
    typeof thing === "string" && scene.options.includes(thing) && hides(optionPart(thing));
  const number = (n: unknown) =>
    typeof n === "number" && scene.box.includes(n) && hides(numberPart(n));
  if ("halve" in move || ("share" in move && move.share === true)) {
    return scene.join && hides(buttonPart(scene));
  }
  if ("weigh" in move) return scene.alike !== null && hides(WEIGH);
  if ("choose" in move) return option(move.choose) || number(move.choose);
  if ("order" in move) return option(move.order.thing);
  if ("swap" in move && typeof move.swap !== "string") return number(move.swap.number);
  if ("swap" in move)
    return (
      "balance" in move &&
      move.balance === "?" &&
      asksCount(scene.goal) &&
      weighsAsked(scene) &&
      hides(ASKED)
    );
  if ("suppose" in move && "thing" in move.suppose) return option(move.suppose.thing);
  return false;
}

/**
 * A move of the panel's taps as its handle plays it, refused as `bad-arguments` where it names an
 * option, a number, the "?" or the button the lesson's step hides.
 */
const tapHandle = (name: string, made: (args: Arguments) => Move): BalanceHandle => ({
  ...spec(name),
  run(args, hand) {
    const move = made(args);
    if (namesHidden(hand, move)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(move);
    return taken.ok ? { ok: true } : taken;
  },
});

/**
 * A showing's handle: what it lays, read off the scene, or why it is refused. While the step hides
 * the row, what lies on the row is no part of the widget, so the showing lays none of it, and an
 * answer that is the chain alone, with nothing else to lay, is refused `row-hidden`.
 */
const showing = (name: string, of: (scene: Scene) => Showing | string): BalanceHandle => ({
  ...spec(name),
  run(_args, hand) {
    const laid = of(hand.scene);
    if (typeof laid === "string") return { ok: false, reason: laid };
    if (toldHidden(hand, laid)) return { ok: false, reason: "bad-arguments" };
    if (!rowHidden(hand) || laid.row.length === 0) {
      hand.drawing.shows(laid, hand.version);
      return { ok: true };
    }
    if (laid.pans.length === 0 && laid.options.length === 0) {
      return { ok: false, reason: "row-hidden" };
    }
    hand.drawing.shows({ ...laid, row: [] }, hand.version);
    return { ok: true };
  },
});

/**
 * Puts a thing on a place of the row, as the learner's two taps do; refused as `bad-arguments`
 * while the lesson's step hides the row, whose places are none of the widget's parts, or the
 * thing's option.
 */
const order: BalanceHandle = {
  ...spec("order"),
  run(args, hand) {
    const move: Move = { order: { at: args.at as number, thing: args.thing as string } };
    if (rowHidden(hand) || namesHidden(hand, move)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(move);
    return taken.ok ? { ok: true } : taken;
  },
};

/** What the handle suppose supposes: a thing, a shape's number, one of each together, or some taken off a side or put on. */
function supposed(args: Arguments): Move {
  if (args.together !== undefined) return { suppose: { together: args.together as number } };
  if (args.thing !== undefined) return { suppose: { thing: args.thing as string } };
  if (args.shape !== undefined) {
    return { suppose: { shape: args.shape as string, number: args.number as number } };
  }
  if (args.row !== undefined) {
    const [take, from] = [args.take as string | number, args.from as "left" | "right"];
    return { suppose: { take, from, row: args.row as number } };
  }
  const [balance, count] = [args.balance as number, (args.count ?? 1) as number];
  return args.put === undefined
    ? {
        suppose: {
          take: args.take as string,
          from: args.from as "left" | "right",
          balance,
          count,
        },
      }
    : { suppose: { put: args.put as string, on: args.on as "left" | "right", balance, count } };
}

/** Whether the lesson's step hides what a move on a beam changes: a distance, its number, or the groups. */
function beamHidden(hand: Hand<Scene, State, Move, Showings>, move: LeverMove): boolean {
  const { scene } = hand;
  if (!isLever(scene) || hand.parts.length === 0) return false;
  const hides = (id: string) => !hand.parts.includes(id);
  if ("shift" in move) return ends.some((end) => hides(sizePart(end)));
  if (!("distance" in move) || !scene.lever.plays.has("distance")) return false;
  const { group, number } = move.distance;
  return (
    hides(distancePart(group)) ||
    (scene.lever.numbers.includes(number) && hides(numberPart(number)))
  );
}

/** A move on a beam as its handle plays it, refused as `bad-arguments` where the step hides what it changes. */
const beamHandle = (name: string, made: (args: Arguments) => LeverMove): BalanceHandle => ({
  ...spec(name),
  run(args, hand) {
    const move = made(args);
    if (beamHidden(hand, move)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(move);
    return taken.ok ? { ok: true } : taken;
  },
});

/** Whether a showing of a beam would show what the lesson's step hides: a distance, or how many are in a group. */
const toldHidden = (hand: Hand<Scene, State, Move, Showings>, { lever }: Showing): boolean =>
  lever !== undefined &&
  hand.parts.length > 0 &&
  ends.some(
    (end) =>
      (lever.groups !== undefined && !hand.parts.includes(sizePart(end))) ||
      (lever.distances !== undefined && !hand.parts.includes(distancePart(end))),
  );

/** The handles of balance beside the shell's, in the order of their file. */
export const balanceHandles: readonly BalanceHandle[] = [
  // Their schemas hold each argument to its type, and each of two forms to its members.
  tapHandle("choose", (args) =>
    args.number === undefined
      ? { choose: args.option as string }
      : { choose: args.number as number },
  ),
  order,
  tapHandle(
    "swap",
    (args): Move =>
      args.shape === undefined
        ? {
            swap: args.thing as string,
            balance: args.balance as number | "?",
            by: args.by as number,
          }
        : { swap: { shape: args.shape as string, number: args.number as number } },
  ),
  moveHandle(spec("take"), (args) => ({
    take: { thing: args.thing as string, row: args.row as number },
  })),
  moveHandle(spec("off"), (args) => ({
    off: args.thing as string,
    balance: args.balance as number,
    ...(args.count === undefined ? {} : { count: args.count as number }),
  })),
  tapHandle(
    "share",
    (args): Move =>
      args.balance === undefined
        ? { share: true }
        : { share: args.into as number, balance: args.balance as number },
  ),
  moveHandle(spec("join"), (args) => ({ join: args.row as number })),
  tapHandle("halve", () => ({ halve: true })),
  tapHandle("suppose", supposed),
  moveHandle(spec("put"), (args) => ({
    put: args.thing as number,
    on: args.on as "left" | "right" | "beside",
  })),
  tapHandle(
    "weigh",
    (args): Move =>
      args.left === undefined
        ? { weigh: true }
        : { weigh: { left: args.left as number[], right: args.right as number[] } },
  ),
  beamHandle("distance", (args) => ({
    distance: { group: args.group as End, number: args.number as number },
  })),
  beamHandle("shift", (args) => {
    const group = args.group as End;
    return args.to === undefined
      ? { shift: { group, by: args.by as number } }
      : { shift: { group, to: args.to as number } };
  }),
  beamHandle("place", (args) => ({ place: args.at as number })),
  showing("show_steps", stepsShown),
  showing("show_values", valuesShown),
  showing("show_answer", answerShown),
];
