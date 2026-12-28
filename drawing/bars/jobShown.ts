// What the panel of a job of bars draws and says at a state, worked out with no DOM: the figures back
// to front — each who does it with a sample of the look its parts have, a colour and strokes of its
// own; the strip with its parts, those done, an hour's in one frame, what was undone dashed, and what
// hours supposed leave over ringed —, the number asked, the cards, the hours and the options; every
// part it reports with its label and its look; and the panel the drawing plays.
import type { JobMove, JobScene, JobState } from "../../kinds/bars/job.js";
import {
  HOUR_BACK_PART,
  HOUR_PART,
  HOURS_PART,
  JOB_PART,
  jobParts,
  jobPiece,
  slicePart,
  workerPart,
} from "../../kinds/bars/jobParts.js";
import { optionPart } from "../../kinds/bars/parts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import type { StagePart } from "../panel.js";
import { askFigures, askPart, counterFigures } from "./counter.js";
import { type JobLayout, jobLayout, jobTargets } from "./job.js";
import {
  brokenLook,
  hoursLabel,
  jobLabel,
  jobLook,
  jobRefusal,
  jobRefusals,
  jobSaid,
  pieceLabel,
  pieceLook,
  sliceLabel,
  stepLabel,
} from "./jobText.js";
import {
  boxed,
  cardFigures,
  type Figure,
  lineFigure,
  looked,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  plain,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";
import { lookOf, optionLooks } from "./percentText.js";
import { hatch } from "./ratioShown.js";

/** What runs past the strip's end, ringed; where it goes on past what is drawn, open there, with dots. */
function brokenFigures({ box, open }: NonNullable<JobLayout["broken"]>): Drawn[] {
  if (!open) return [boxed("strip-broken", box)];
  const { x, y, width, height } = box;
  const end = x + width;
  return [
    path("strip-broken", `M${end} ${y} H${x} V${y + height} H${end}`),
    ...[4, 9, 14].map((n) => circle("run", end + n, y + height / 2, 1.75)),
  ];
}

/** A stroke along the middle of what the third does, which tells it apart with no colour. */
const along = ({ x, y, width, height }: Box): Drawn =>
  path("strip-hatch", `M${x} ${y + height / 2} H${x + width}`);

/** What was undone, clear of the borders of its parts, so that its dashes show. */
const inset = ({ x, y, width, height }: Box): Box => ({
  x: x + 2.5,
  y: y + 2.5,
  width: Math.max(1, width - 5),
  height: height - 5,
});

/**
 * What one does, by the place from 0: the colour it is named by, or its place's, and strokes of its
 * own beside the first's none.
 */
function doneFigures(l: JobLayout, worker: number, box: Box): Drawn[] {
  const own = boxed(`strip-unit ${l.workers[worker]?.color ?? `job-${worker + 1}`}`, box);
  if (worker === 0) return [own];
  return [own, worker === 1 ? hatch(box) : along(box)];
}

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function jobFigures(l: JobLayout, showing: ModeShowing | undefined): Figure[] {
  const s = PERCENT_SIZES[l.device];
  const { title, undone, broken, asked, counter } = l;
  return [
    ...l.workers.flatMap(({ at, drains, swatch, words }) => [
      ...(drains ? [boxed("strip-gone", swatch)] : doneFigures(l, at - 1, swatch)).map(plain),
      ...words.map((line) => lineFigure("row-words", line)),
    ]),
    ...(title === null ? [] : [lineFigure("row-words", title)]),
    ...[
      boxed("strip-bare", l.strip),
      ...l.pieces.map((piece) => boxed("strip-bare", piece)),
      ...l.done.flatMap(({ worker, box }) => doneFigures(l, worker, box)),
      ...(undone === null ? [] : [boxed("strip-undone", inset(undone))]),
      ...l.hours.map((hour) => boxed("strip-bound", hour)),
      boxed("strip-edge", l.strip),
      ...(broken === null ? [] : brokenFigures(broken)),
    ].map(plain),
    ...(asked === null ? [] : askFigures(asked, showing)),
    ...(l.cutWords === null ? [] : [lineFigure("row-words quiet mover", l.cutWords)]),
    ...l.cards
      .flatMap((one) => cardFigures(one, Math.min(s.card.face, one.box.width / 2)))
      .map(plain),
    ...(counter === null ? [] : counterFigures(counter, s)),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function jobReported(
  l: JobLayout,
  scene: JobScene,
  showing: ModeShowing | undefined,
  lang: Language,
): StagePart[] {
  const { asked, counter, broken, pieces, by } = l;
  const into = pieces.length === 0 ? null : pieces.length;
  const most = scene.into ?? Math.max(0, ...(scene.cuts ?? []));
  return [
    ...l.workers.map(({ at, words, box }) => ({
      id: workerPart(at),
      label: words.map(({ text }) => text).join(", "),
      look: "",
      box,
    })),
    {
      id: JOB_PART,
      label: jobLabel(scene.label, lang),
      look: looked(
        jobLook(into, by.length, lang),
        broken !== null && brokenLook(broken.past, lang),
      ),
      box: l.strip,
    },
    // Hours supposed on a strip the scene never cuts lay parts of no name.
    ...pieces.slice(0, most).map((box, i) => {
      const worker = by[i];
      const name = worker === undefined ? null : (scene.workers[worker]?.label ?? null);
      return {
        id: jobPiece(i + 1),
        label: pieceLabel(i + 1, lang),
        look: pieceLook(name, lang),
        box,
      };
    }),
    ...(asked === null ? [] : [askPart(ASKED_PART, asked, showing, lang)]),
    ...l.cards.map(({ id, n, on, box }) => ({
      id,
      label: sliceLabel(n, lang),
      look: on ? lookOf("stands", lang) : "",
      box,
    })),
    ...(counter === null
      ? []
      : [
          ...counter.steps.map(({ id, by: step, box }) => ({
            id,
            label: stepLabel(step, scene.unit, lang),
            look: "",
            box,
          })),
          ...(counter.count === null
            ? []
            : [
                {
                  id: HOURS_PART,
                  label: hoursLabel(lang),
                  look: String(counter.count.n),
                  box: counter.count.box,
                },
              ]),
        ].sort((x, y) => x.box.x - y.box.x)),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The parts a move's tap lands on; none, for hours supposed, which no tap makes. */
function tapped(move: JobMove): readonly string[] {
  if ("slice" in move) return [slicePart(move.slice)];
  if ("hour" in move) return [move.hour > 0 ? HOUR_PART : HOUR_BACK_PART];
  return "choose" in move ? [optionPart(move.choose)] : [];
}

/** The panel of a scene of a job, as the drawing of a mode plays it. */
export const jobPanel: ModePanel<JobScene, JobState, JobMove, JobLayout> = {
  layout: jobLayout,
  reported: jobReported,
  targets: jobTargets,
  figures: jobFigures,
  tapped,
  // A cut and an hour say what the strip comes to.
  echoed: ({ id, move }) => (move !== null && !("choose" in move) ? JOB_PART : id),
  buttons: (scene) => jobParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: jobSaid,
  refusals: (scene, lang) => (scene.hours ? jobRefusals(scene, lang) : []),
  refusal: jobRefusal,
};
