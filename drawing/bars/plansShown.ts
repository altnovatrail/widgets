// What the panel of two plans of bars draws and says at a state, worked out with no DOM: the figures
// back to front — each strip's groups, what is left over in a colour of its own, what is missing
// dashed, the line through both ends, what lies between them ringed under a number supposed —, the
// number asked, the count and the options; every part it reports with its label and its look; and
// the panel the drawing plays.
import { optionPart } from "../../kinds/bars/parts.js";
import type { PlansMove, PlansScene, PlansState } from "../../kinds/bars/plans.js";
import {
  COUNT_PART,
  FEWER_PART,
  MORE_PART,
  overPart,
  planPart,
  plansParts,
  sharePart,
} from "../../kinds/bars/plansParts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import { circle, type Drawn, path, words } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import type { StagePart } from "../panel.js";
import { askFigures, askPart, counterFigures } from "./counter.js";
import {
  boxed,
  type Figure,
  inBoxed,
  lineFigure,
  looked,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  plain,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";
import { optionLooks } from "./percentText.js";
import {
  type LaidPlan,
  type LaidRun,
  type PlansLayout,
  plansLayout,
  plansTargets,
} from "./plans.js";
import {
  endsLook,
  overLabel,
  planLabel,
  planLook,
  plansRefusal,
  plansRefusals,
  plansSaid,
  shareLabel,
  stepLabel,
} from "./plansText.js";

const numberIn = ({ box, text, size }: LaidRun): Drawn[] =>
  text === null ? [] : [inBoxed("strip-number", box, size, text)];

/** A strip: its groups as far as there are things, what is missing of them dashed, and the rest. */
function planFigures({ plan, shares, over, gap, there }: LaidPlan): Drawn[] {
  const middle = there.y + there.height / 2;
  return [
    ...shares.flatMap((share) => [
      ...(share.box.width < share.whole.width - 1e-6 ? [boxed("strip-gone", share.whole)] : []),
      ...(share.box.width > 0 ? [boxed("strip-unit", share.box), ...numberIn(share)] : []),
    ]),
    ...(over === null
      ? []
      : [boxed(plan.over > 0 ? "strip-more" : "strip-missing", over.box), ...numberIn(over)]),
    ...(gap === null
      ? []
      : [-1, 0, 1].map((n) => circle("run", (gap[0] + gap[1]) / 2 + 7 * n, middle, 2))),
  ];
}

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function plansFigures(l: PlansLayout, showing: ModeShowing | undefined): Figure[] {
  const s = PERCENT_SIZES[l.device];
  const { even, broken, asked, counter } = l;
  return [
    ...l.plans.flatMap((plan) => [
      lineFigure("row-words", plan.title),
      ...planFigures(plan).map(plain),
    ]),
    ...(even?.runs ?? []).map(([from, to]) =>
      plain(path("plan-even", `M${even?.x} ${from} V${to}`)),
    ),
    ...(broken === null
      ? []
      : [
          plain(boxed("strip-broken", broken.box)),
          plain(words("plan-apart", broken.x, broken.y, s.line.number, String(l.apart))),
        ]),
    ...(asked === null ? [] : askFigures(asked, showing)),
    ...(counter === null ? [] : counterFigures(counter, s)),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function plansReported(
  l: PlansLayout,
  scene: PlansScene,
  showing: ModeShowing | undefined,
  lang: Language,
): StagePart[] {
  const { asked, counter, laid } = l;
  return [
    ...l.plans.flatMap(({ at, plan, title, shares, over, box }): StagePart[] => [
      {
        id: planPart(at),
        label: planLabel(at, title.text, lang),
        look: looked(planLook(laid, lang), laid !== null && endsLook(l.apart, lang)),
        box,
      },
      ...shares.flatMap(({ n, box: share }) =>
        n === null || share.width <= 0
          ? []
          : [{ id: sharePart(at, n), label: shareLabel(at, n, lang), look: "", box: share }],
      ),
      ...(over === null
        ? []
        : [
            {
              id: overPart(at, plan.over),
              label: overLabel(at, plan.over, lang),
              look: String(Math.abs(plan.over)),
              box: over.reach,
            },
          ]),
    ]),
    ...(asked === null ? [] : [askPart(ASKED_PART, asked, showing, lang)]),
    ...(counter === null
      ? []
      : [
          ...counter.steps.map(({ id, by, box }) => ({
            id,
            label: stepLabel(by, scene.who, lang),
            look: "",
            box,
          })),
          ...(counter.count === null
            ? []
            : [
                {
                  id: COUNT_PART,
                  label: scene.who,
                  look: String(counter.count.n),
                  box: counter.count.box,
                },
              ]),
        ].sort((x, y) => x.box.x - y.box.x)),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The parts a move's tap lands on; none, for a number supposed, which no tap makes. */
function tapped(move: PlansMove): readonly string[] {
  if ("group" in move) return [move.group > 0 ? MORE_PART : FEWER_PART];
  return "choose" in move ? [optionPart(move.choose)] : [];
}

/** The panel of a scene of two plans, as the drawing of a mode plays it. */
export const plansPanel: ModePanel<PlansScene, PlansState, PlansMove, PlansLayout> = {
  layout: plansLayout,
  reported: plansReported,
  targets: plansTargets,
  // What is left over or missing by a few things is drawn narrower than a finger, and a mark wider
  // than the piece would make its strip look longer than the other.
  ringed: (l) =>
    new Map(
      l.plans.flatMap(({ at, plan, over }) =>
        over === null ? [] : [[overPart(at, plan.over), over.box] as const],
      ),
    ),
  figures: plansFigures,
  tapped,
  // One more who gets, or one fewer, says what the first strip comes to.
  echoed: ({ id, move }) => (move !== null && "group" in move ? planPart(1) : id),
  buttons: (scene) => plansParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: plansSaid,
  refusals: (scene, lang) => (scene.groups ? plansRefusals(lang) : []),
  refusal: plansRefusal,
};
