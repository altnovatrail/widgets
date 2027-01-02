// The handles of bars beside the shell's: the taps of the panel — things of a kind put into a
// group or taken back, plain heads of a fence grown, things moved from a row to another, two things
// of two rows paired, rounds dealt out, boxes packed, years passed, an option chosen — as the
// learner makes them, any count as a fork's option makes it, all of the class solve; the solver's
// showings, the count in steps, the answer and the pairs of two rows, read off the scene with no
// search, of the class solve too; on strips a strip cut, its parts taken, a number written or
// supposed, on points heads swapped, on a ratio every part of a row cut, on percents a strip cut and
// its parts moved, on two plans one more who gets laid, on a job its strip cut and its hours played,
// on pieces that double a helper put in front and two closed, on a point moved shares painted, on the
// least there can be a strip longer or shorter or all laid, on a store that is refilled what comes in
// and who is set apart, of the same class; and a row's things numbered, of the class show, from the
// module of show handles. The shell's highlight shows a part.
import { closedOf } from "../../kinds/bars/doubling.js";
import { closePart, helpPart } from "../../kinds/bars/doublingParts.js";
import { HOUR_BACK_PART, HOUR_PART, slicePart } from "../../kinds/bars/jobParts.js";
import type { Move, Scene, State } from "../../kinds/bars/kind.js";
import { longerPart, shorterPart } from "../../kinds/bars/leastParts.js";
import {
  type AnyMove,
  type AnyScene,
  type AnyState,
  isDoubling,
  isJob,
  isLeast,
  isPercent,
  isPlans,
  isPoints,
  isRatio,
  isStore,
  isStrips,
  isTenfold,
  isThings,
} from "../../kinds/bars/modes.js";
import { DEAL_PART, growPart, optionPart, PACK_PART, YEAR_PART } from "../../kinds/bars/parts.js";
import { dividePart, SHIFT_PART } from "../../kinds/bars/percentParts.js";
import { FEWER_PART, MORE_PART } from "../../kinds/bars/plansParts.js";
import { type Row, splitsOf } from "../../kinds/bars/ratio.js";
import { ASKED_PART, splitPart } from "../../kinds/bars/ratioParts.js";
import { headsGroup } from "../../kinds/bars/scene.js";
import { APART_PARTS, GROWTH_PARTS } from "../../kinds/bars/storeParts.js";
import type { StripsScene, StripsState } from "../../kinds/bars/stripsKind.js";
import { cutButton, numberPart } from "../../kinds/bars/stripsParts.js";
import { moveHandle, sceneHandle } from "../handles.js";
import { modeAnswer } from "./modePanel.js";
import { askedPart } from "./percentShown.js";
import { pointsAnswer } from "./pointsShown.js";
import { type AnyShowing, type BarsHandle, showCount, spec } from "./show.js";
import { answerShown, pairsShown, stepsShown } from "./showings.js";
import { stripsAnswer } from "./stripsShown.js";

/**
 * Chooses an option as the learner's tap does; refused as `bad-arguments` on an option the lesson's
 * step hides, which is none of the widget's parts while it stands. Before the panel lays its parts
 * the rules alone judge the call.
 */
const choose: BarsHandle = {
  ...spec("choose"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const option = args.option as string;
    const hidden =
      hand.parts.length > 0 &&
      !hand.parts.includes(optionPart(option)) &&
      (hand.scene.options ?? []).some((o) => o.id === option);
    if (hidden) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ choose: option });
    return taken.ok ? { ok: true } : taken;
  },
};

/**
 * A handle that plays a move by a button a lesson's step may hide: refused as `bad-arguments` where
 * the scene plays it and the button is not among the panel's parts, so that nothing is done that
 * the learner has no way to take back.
 */
const byButton = (
  plays: BarsHandle,
  scenePlays: (scene: AnyScene, args: Parameters<BarsHandle["run"]>[0], state: AnyState) => boolean,
  button: (args: Parameters<BarsHandle["run"]>[0]) => string,
): BarsHandle => ({
  ...plays,
  run(args, hand) {
    const hidden =
      hand.parts.length > 0 &&
      scenePlays(hand.scene, args, hand.state) &&
      !hand.parts.includes(button(args));
    return hidden ? { ok: false, reason: "bad-arguments" } : plays.run(args, hand);
  },
});

/** What a scene of things says, or a scene of strips; a scene of any other mode says no. */
const eachMode =
  (
    things: (scene: Scene, args: Parameters<BarsHandle["run"]>[0]) => boolean,
    strips: (scene: StripsScene, args: Parameters<BarsHandle["run"]>[0]) => boolean,
  ) =>
  (scene: AnyScene, args: Parameters<BarsHandle["run"]>[0]): boolean => {
    if (isStrips(scene)) return strips(scene, args);
    return isThings(scene) && things(scene, args);
  };

const never = (): boolean => false;

/** Shows the answer of the scene's goal: in every mode but things, on the parts the step does not hide. */
const showAnswer: BarsHandle = {
  ...spec("show_answer"),
  run: (args, hand) =>
    sceneHandle(spec("show_answer"), (scene: AnyScene, _args, state: AnyState) => {
      if (isPoints(scene)) return pointsAnswer(scene, hand.parts);
      if (isPercent(scene)) return modeAnswer(scene, askedPart(scene), hand.parts);
      if (isStrips(scene)) return stripsAnswer(scene, state as StripsState, hand.parts);
      return isThings(scene)
        ? answerShown(scene, state as State)
        : modeAnswer(scene, ASKED_PART, hand.parts);
    }).run(args, hand),
};

/** Deals rounds or packs boxes as the learner's button does. */
const rounds = (name: "deal" | "pack", button: string): BarsHandle =>
  byButton(
    moveHandle(
      spec(name),
      (args): Move =>
        name === "deal"
          ? { deal: { count: args.count as number } }
          : { pack: { count: args.count as number } },
    ),
    eachMode((scene) => scene[name] !== null, never),
    () => button,
  );

/** The handles of bars beside the shell's, in the order of their file. */
export const barsHandles: readonly BarsHandle[] = [
  // Their schemas hold each argument to its type: a group, a thing and an option by the kind's
  // patterns of their IDs, a count a whole number within the kind's limits.
  moveHandle(
    spec("add"),
    (args): Move => ({
      add: { to: args.to as string, thing: args.thing as string, count: args.count as number },
    }),
  ),
  moveHandle(
    spec("take"),
    (args): Move => ({
      take: { from: args.from as string, thing: args.thing as string, count: args.count as number },
    }),
  ),
  // Of a group that shows no heads the rules refuse, in their own words.
  byButton(
    moveHandle(
      spec("grow"),
      (args): Move => ({
        grow: { in: args.in as string, count: args.count as number },
      }),
    ),
    eachMode((scene, args) => scene.grow && headsGroup(scene.groups)?.id === args.in, never),
    (args) => growPart(args.in as string),
  ),
  moveHandle(
    spec("move"),
    (args): Move => ({
      move: {
        from: args.from as string,
        to: args.to as string,
        count: args.count as number,
        ...(typeof args.thing === "string" ? { thing: args.thing } : {}),
      },
    }),
  ),
  moveHandle(
    spec("pair"),
    (args): Move => ({ pair: { things: args.things as readonly [string, string] } }),
  ),
  rounds("deal", DEAL_PART),
  rounds("pack", PACK_PART),
  byButton(
    moveHandle(spec("year"), (args): Move => ({ year: { count: args.count as number } })),
    eachMode((scene) => scene.year !== null, never),
    () => YEAR_PART,
  ),
  // Of a strip the learner does not cut, and of a number the scene does not lay, the rules refuse.
  byButton(
    moveHandle(
      spec("cut"),
      (args): AnyMove => ({ cut: { bar: args.bar as string, count: args.count as number } }),
    ),
    eachMode(
      never,
      (scene, args) =>
        scene.cut && scene.strips.some((one) => one.id === args.bar && one.form !== "units"),
    ),
    (args) => cutButton(args.bar as string),
  ),
  moveHandle(
    spec("take_parts"),
    (args): AnyMove => ({ take: { bar: args.bar as string, count: args.count as number } }),
  ),
  byButton(
    moveHandle(spec("write"), (args): AnyMove => ({ write: args.number as number })),
    (scene, args) =>
      (isStrips(scene) || isTenfold(scene)) &&
      scene.numbers?.includes(args.number as number) === true,
    (args) => numberPart(args.number as number),
  ),
  moveHandle(spec("suppose"), (args): AnyMove => {
    const n = args.number as number;
    return { suppose: args.of === "unit" ? { unit: n } : { asked: n } };
  }),
  moveHandle(spec("swap"), (args): AnyMove => ({ swap: { count: args.count as number } })),
  byButton(
    moveHandle(
      spec("split"),
      (args): AnyMove => ({ split: { row: args.row as Row, into: args.into as number } }),
    ),
    (scene, args) =>
      isRatio(scene) &&
      scene.cuts &&
      splitsOf(scene, args.row as Row).includes(args.into as number),
    (args) => splitPart(args.row as Row, args.into as number),
  ),
  byButton(
    moveHandle(spec("divide"), (args): AnyMove => ({ divide: args.into as number })),
    (scene) => isPercent(scene) && scene.divides,
    (args) => dividePart(args.into as number),
  ),
  byButton(
    moveHandle(spec("shift"), (args): AnyMove => ({ shift: args.count as number })),
    (scene) => isPercent(scene) && scene.divides,
    () => SHIFT_PART,
  ),
  byButton(
    moveHandle(spec("group"), (args): AnyMove => ({ group: args.count as number })),
    (scene) => isPlans(scene) && scene.groups,
    (args) => ((args.count as number) > 0 ? MORE_PART : FEWER_PART),
  ),
  byButton(
    moveHandle(spec("slice"), (args): AnyMove => ({ slice: args.into as number })),
    (scene, args) => isJob(scene) && scene.cuts?.includes(args.into as number) === true,
    (args) => slicePart(args.into as number),
  ),
  byButton(
    moveHandle(spec("hour"), (args): AnyMove => ({ hour: args.count as number })),
    (scene) => isJob(scene) && scene.hours,
    (args) => ((args.count as number) > 0 ? HOUR_PART : HOUR_BACK_PART),
  ),
  byButton(
    moveHandle(spec("help"), (args): AnyMove => ({ help: args.number as number })),
    (scene, args) => isDoubling(scene) && scene.helpers?.includes(args.number as number) === true,
    (args) => helpPart(args.number as number),
  ),
  // Of two already closed, whose button is gone, the rules refuse in their own words.
  byButton(
    moveHandle(spec("close"), (args): AnyMove => ({ close: args.piece as number })),
    (scene, args, state) =>
      isDoubling(scene) &&
      scene.closes &&
      (args.piece as number) <= scene.doubles.length &&
      (args.piece as number) > closedOf(scene, state),
    (args) => closePart(args.piece as number),
  ),
  moveHandle(spec("mark"), (args): AnyMove => ({ mark: args.count as number })),
  byButton(
    moveHandle(
      spec("lengthen"),
      (args): AnyMove => ({
        lengthen: { row: args.row as number, count: args.count as number },
      }),
    ),
    (scene, args) =>
      isLeast(scene) && scene.lengthens && (args.row as number) <= scene.lines.length,
    (args) => ((args.count as number) > 0 ? longerPart : shorterPart)(args.row as number),
  ),
  moveHandle(spec("lay"), (args): AnyMove => ({ lay: args.lengths as readonly number[] })),
  byButton(
    moveHandle(spec("growth"), (args): AnyMove => ({ growth: args.count as number })),
    (scene) => isStore(scene) && scene.grows,
    (args) => GROWTH_PARTS[(args.count as number) > 0 ? 2 : 0],
  ),
  byButton(
    moveHandle(spec("takers"), (args): AnyMove => ({ takers: args.count as number })),
    (scene) => isStore(scene) && scene.sets,
    (args) => APART_PARTS[(args.count as number) > 0 ? 2 : 0],
  ),
  choose,
  sceneHandle(spec("show_steps"), (scene: AnyScene): AnyShowing | string =>
    isThings(scene) ? stepsShown(scene) : "no-steps",
  ),
  showAnswer,
  sceneHandle(spec("show_pairs"), (scene: AnyScene, args, state: AnyState): AnyShowing | string =>
    isThings(scene)
      ? pairsShown(scene, state as State, args.rows as readonly string[] | undefined)
      : "no-rows",
  ),
  showCount,
];
